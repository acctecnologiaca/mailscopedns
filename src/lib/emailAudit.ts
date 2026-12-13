import { queryDns } from './doh';
import { sanitizeDomain } from './domain';
import { analyzeSpf, type CheckStatus, type SpfAnalysisResult } from './spfParser';
import { parseDmarc, type DmarcAnalysisResult } from './dmarcParser';

export interface MxRecordInfo {
  priority: number;
  exchange: string;
}

export interface DkimCheckResult {
  status: CheckStatus;
  foundSelectors: Array<{ selector: string; record: string }>;
  checkedSelectors: string[];
  summary: string;
}

export interface HardeningCheckResult {
  mtaSts: { present: boolean; record: string | null };
  tlsRpt: { present: boolean; record: string | null };
  bimi: { present: boolean; record: string | null };
  caa: { present: boolean; records: string[] };
  score: number;
  maxScore: 10;
}

export interface DnsFixRecord {
  id: string;
  title: string;
  severity: 'critical' | 'recommended' | 'optional';
  recordType: 'TXT' | 'MX' | 'CNAME';
  host: string;
  value: string;
  ttl: string;
  reason: string;
}

export interface DomainAuditResult {
  domain: string;
  auditedAt: string;
  score: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  mailProvider: string;
  dnsHost: string;
  mx: {
    status: CheckStatus;
    records: MxRecordInfo[];
    summary: string;
  };
  spf: SpfAnalysisResult;
  dmarc: DmarcAnalysisResult;
  dkim: DkimCheckResult;
  hardening: HardeningCheckResult;
  nsRecords: string[];
  fixes: DnsFixRecord[];
  scoreBreakdown: {
    mx: number;
    spf: number;
    dmarc: number;
    dkim: number;
    hardening: number;
  };
}

const COMMON_DKIM_SELECTORS = [
  'google',
  'selector1',
  'selector2',
  'default',
  'dkim',
  'mail',
  'k1',
  's1',
  's2',
  'zmail',
  'protonmail',
  'fm1',
  'mandrill',
];

export function detectMailProvider(mxRecords: MxRecordInfo[], spfServices: string[]): string {
  const hosts = mxRecords.map((m) => m.exchange.toLowerCase()).join(' ');

  if (/google\.com|googlemail\.com|aspmx\.l\.google\.com/.test(hosts)) return 'Google Workspace';
  if (/protection\.outlook\.com|mail\.eo\.outlook\.com/.test(hosts)) return 'Microsoft 365';
  if (/zoho\.(com|eu|in)/.test(hosts)) return 'Zoho Mail';
  if (/protonmail\.ch/.test(hosts)) return 'Proton Mail';
  if (/messagingengine\.com/.test(hosts)) return 'Fastmail';
  if (/mx\.cloudflare\.net/.test(hosts)) return 'Cloudflare Email Routing';
  if (/icloud\.com/.test(hosts)) return 'iCloud Custom Domain';
  if (/mimecast\.com/.test(hosts)) return 'Mimecast Gateway';
  if (/pphosted\.com/.test(hosts)) return 'Proofpoint';
  if (/amazonses\.com/.test(hosts)) return 'Amazon SES';
  if (/secureserver\.net/.test(hosts)) return 'GoDaddy Email';
  if (/privateemail\.com/.test(hosts)) return 'Namecheap PrivateEmail';
  if (/migadu\.com/.test(hosts)) return 'Migadu';

  if (spfServices.length > 0) {
    return spfServices[0];
  }

  return mxRecords.length > 0 ? 'Custom / Self-Hosted Mail Server' : 'No Mail Server Detected';
}

export function detectDnsHost(nsRecords: string[]): string {
  const ns = nsRecords.map((n) => n.toLowerCase()).join(' ');
  if (!ns) return 'Unknown DNS Host';
  if (/cloudflare\.com/.test(ns)) return 'Cloudflare';
  if (/domaincontrol\.com/.test(ns)) return 'GoDaddy';
  if (/registrar-servers\.com/.test(ns)) return 'Namecheap';
  if (/awsdns/.test(ns)) return 'AWS Route 53';
  if (/digitalocean\.com/.test(ns)) return 'DigitalOcean';
  if (/squarespacedns\.com/.test(ns)) return 'Squarespace';
  if (/googledomains\.com|ns-cloud/.test(ns)) return 'Google Cloud DNS';
  if (/netlify\.com/.test(ns)) return 'Netlify DNS';
  if (/vercel-dns\.com/.test(ns)) return 'Vercel DNS';
  if (/hetzner/.test(ns)) return 'Hetzner';
  return 'External / Custom DNS';
}

export function computeScoreAndGrade(params: {
  mxCount: number;
  spf: SpfAnalysisResult;
  dmarc: DmarcAnalysisResult;
  dkimFoundCount: number;
  hardeningScore: number;
}): {
  score: number;
  grade: DomainAuditResult['grade'];
  breakdown: DomainAuditResult['scoreBreakdown'];
} {
  const mxScore = params.mxCount > 0 ? 15 : 0;

  let spfScore = 0;
  if (params.spf.primaryRecord) {
    if (params.spf.status === 'pass') spfScore = 30;
    else if (params.spf.status === 'warn') spfScore = 20;
    else spfScore = 8;
  }

  let dmarcScore = 0;
  if (params.dmarc.primaryRecord) {
    if (params.dmarc.policy === 'reject') dmarcScore = 35;
    else if (params.dmarc.policy === 'quarantine') dmarcScore = 30;
    else if (params.dmarc.policy === 'none') dmarcScore = 18;
    else dmarcScore = 5;

    if (!params.dmarc.hasReporting && dmarcScore > 5) {
      dmarcScore = Math.max(5, dmarcScore - 4);
    }
  }

  const dkimScore = params.dkimFoundCount > 0 ? 10 : 0;
  const hardeningScore = Math.min(10, params.hardeningScore);

  const total = Math.min(100, mxScore + spfScore + dmarcScore + dkimScore + hardeningScore);

  let grade: DomainAuditResult['grade'] = 'F';
  if (total >= 95) grade = 'A+';
  else if (total >= 85) grade = 'A';
  else if (total >= 72) grade = 'B';
  else if (total >= 55) grade = 'C';
  else if (total >= 35) grade = 'D';

  return {
    score: total,
    grade,
    breakdown: {
      mx: mxScore,
      spf: spfScore,
      dmarc: dmarcScore,
      dkim: dkimScore,
      hardening: hardeningScore,
    },
  };
}

function buildFixes(
  domain: string,
  mailProvider: string,
  spf: SpfAnalysisResult,
  dmarc: DmarcAnalysisResult,
  dkimFoundCount: number,
  hardening: HardeningCheckResult
): DnsFixRecord[] {
  const fixes: DnsFixRecord[] = [];

  if (!spf.primaryRecord) {
    let defaultInclude = 'include:_spf.google.com';
    if (mailProvider === 'Microsoft 365') defaultInclude = 'include:spf.protection.outlook.com';
    else if (mailProvider === 'Zoho Mail') defaultInclude = 'include:zoho.com';
    else if (mailProvider === 'Proton Mail') defaultInclude = 'include:_spf.protonmail.ch';

    fixes.push({
      id: 'add-spf',
      title: 'Publish an SPF Record',
      severity: 'critical',
      recordType: 'TXT',
      host: '@',
      value: `v=spf1 ${defaultInclude} ~all`,
      ttl: '3600',
      reason: `Without an SPF record, receiving servers cannot verify which servers are allowed to send mail for ${domain}.`,
    });
  } else if (spf.totalLookups > 10) {
    fixes.push({
      id: 'fix-spf-lookups',
      title: 'Reduce SPF Lookups Below 10',
      severity: 'critical',
      recordType: 'TXT',
      host: '@',
      value: `${spf.primaryRecord.replace(/\s+[+?~-]?all$/i, '')} ~all`,
      ttl: '3600',
      reason: `Your SPF currently triggers ${spf.totalLookups} DNS lookups (RFC 7208 max is 10). Remove unused includes or flatten static IPs.`,
    });
  } else if (spf.allQualifier === '+all' || spf.allQualifier === '?all') {
    fixes.push({
      id: 'harden-spf-all',
      title: 'Replace Permissive SPF Qualifier',
      severity: 'critical',
      recordType: 'TXT',
      host: '@',
      value: spf.primaryRecord.replace(/[+?]?all$/i, '~all'),
      ttl: '3600',
      reason: 'Using +all or ?all weakens spoofing protection. Switch to ~all (SoftFail) or -all (HardFail).',
    });
  }

  if (!dmarc.primaryRecord) {
    fixes.push({
      id: 'add-dmarc',
      title: 'Add a DMARC Policy Record',
      severity: 'critical',
      recordType: 'TXT',
      host: '_dmarc',
      value: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; adkim=r; aspf=r; pct=100`,
      ttl: '3600',
      reason: 'Google, Yahoo, and Microsoft require DMARC for reliable inbox placement and spoofing protection.',
    });
  } else if (dmarc.policy === 'none') {
    fixes.push({
      id: 'upgrade-dmarc',
      title: 'Upgrade DMARC from Monitoring (p=none) to Enforcement',
      severity: 'recommended',
      recordType: 'TXT',
      host: '_dmarc',
      value: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; pct=100`,
      ttl: '3600',
      reason: 'p=none only monitors traffic. Upgrading to p=quarantine or p=reject blocks spoofed emails.',
    });
  }

  if (dkimFoundCount === 0) {
    fixes.push({
      id: 'enable-dkim',
      title: 'Enable DKIM Signing in Your Mail Provider',
      severity: 'recommended',
      recordType: 'TXT',
      host: 'google._domainkey',
      value: 'Paste the 2048-bit DKIM public key generated by your mail provider',
      ttl: '3600',
      reason: 'No common DKIM selector was detected. Note: providers using custom selectors (e.g. s123._domainkey) can be tested manually above.',
    });
  }

  if (!hardening.tlsRpt.present) {
    fixes.push({
      id: 'add-tls-rpt',
      title: 'Enable SMTP TLS Reporting (TLS-RPT)',
      severity: 'optional',
      recordType: 'TXT',
      host: '_smtp._tls',
      value: `v=TLSRPTv1; rua=mailto:tls-reports@${domain}`,
      ttl: '3600',
      reason: 'Receive daily reports if external mail servers encounter TLS encryption failures when delivering to you.',
    });
  }

  return fixes;
}

export async function auditDomain(
  rawInput: string,
  customDkimSelector?: string
): Promise<DomainAuditResult> {
  const domain = sanitizeDomain(rawInput);
  if (!domain) {
    throw new Error('Please enter a valid domain name (e.g., example.com).');
  }

  const selectorsToCheck = [...COMMON_DKIM_SELECTORS];
  const cleanedCustom = customDkimSelector?.trim().toLowerCase();
  if (cleanedCustom && !selectorsToCheck.includes(cleanedCustom)) {
    selectorsToCheck.unshift(cleanedCustom);
  }

  const [mxRes, nsRes, caaRes, mtaStsRes, tlsRptRes, bimiRes, dmarcRes, spfResult, ...dkimResults] =
    await Promise.all([
      queryDns(domain, 'MX'),
      queryDns(domain, 'NS'),
      queryDns(domain, 'CAA'),
      queryDns(`_mta-sts.${domain}`, 'TXT'),
      queryDns(`_smtp._tls.${domain}`, 'TXT'),
      queryDns(`default._bimi.${domain}`, 'TXT'),
      queryDns(`_dmarc.${domain}`, 'TXT'),
      analyzeSpf(domain),
      ...selectorsToCheck.map(async (selector) => {
        const res = await queryDns(`${selector}._domainkey.${domain}`, 'TXT');
        const dkimTxt = res.answers
          .map((a) => a.data)
          .find((t) => /v=DKIM1|k=rsa|p=/i.test(t));
        return dkimTxt ? { selector, record: dkimTxt } : null;
      }),
    ]);

  const mxRecords: MxRecordInfo[] = mxRes.answers
    .map((a) => {
      const parts = a.data.trim().split(/\s+/);
      const priority = Number(parts[0]);
      const exchange = (parts[1] ?? a.data).replace(/\.$/, '');
      return {
        priority: Number.isNaN(priority) ? 10 : priority,
        exchange,
      };
    })
    .sort((a, b) => a.priority - b.priority);

  const nsRecords = nsRes.answers.map((a) => a.data.replace(/\.$/, ''));
  const dmarcResult = parseDmarc(dmarcRes.answers.map((a) => a.data));
  const foundDkim = dkimResults.filter((item): item is { selector: string; record: string } => item !== null);

  const mtaStsRecord =
    mtaStsRes.answers.map((a) => a.data).find((t) => /v=STSv1/i.test(t)) ?? null;
  const tlsRptRecord =
    tlsRptRes.answers.map((a) => a.data).find((t) => /v=TLSRPTv1/i.test(t)) ?? null;
  const bimiRecord =
    bimiRes.answers.map((a) => a.data).find((t) => /v=BIMI1/i.test(t)) ?? null;
  const caaRecords = caaRes.answers.map((a) => a.data);

  let hardeningScore = 0;
  if (mtaStsRecord) hardeningScore += 3;
  if (tlsRptRecord) hardeningScore += 3;
  if (caaRecords.length > 0) hardeningScore += 2;
  if (bimiRecord) hardeningScore += 2;

  const hardening: HardeningCheckResult = {
    mtaSts: { present: Boolean(mtaStsRecord), record: mtaStsRecord },
    tlsRpt: { present: Boolean(tlsRptRecord), record: tlsRptRecord },
    bimi: { present: Boolean(bimiRecord), record: bimiRecord },
    caa: { present: caaRecords.length > 0, records: caaRecords },
    score: hardeningScore,
    maxScore: 10,
  };

  const mailProvider = detectMailProvider(mxRecords, spfResult.detectedServices);
  const dnsHost = detectDnsHost(nsRecords);

  const { score, grade, breakdown } = computeScoreAndGrade({
    mxCount: mxRecords.length,
    spf: spfResult,
    dmarc: dmarcResult,
    dkimFoundCount: foundDkim.length,
    hardeningScore,
  });

  const fixes = buildFixes(
    domain,
    mailProvider,
    spfResult,
    dmarcResult,
    foundDkim.length,
    hardening
  );

  return {
    domain,
    auditedAt: new Date().toISOString(),
    score,
    grade,
    mailProvider,
    dnsHost,
    mx: {
      status: mxRecords.length > 0 ? 'pass' : 'fail',
      records: mxRecords,
      summary:
        mxRecords.length > 0
          ? `${mxRecords.length} MX record(s) found (${mailProvider}).`
          : 'No MX records found. Domain cannot receive email.',
    },
    spf: spfResult,
    dmarc: dmarcResult,
    dkim: {
      status: foundDkim.length > 0 ? 'pass' : 'warn',
      foundSelectors: foundDkim,
      checkedSelectors: selectorsToCheck,
      summary:
        foundDkim.length > 0
          ? `Found ${foundDkim.length} active DKIM selector(s): ${foundDkim.map((d) => d.selector).join(', ')}.`
          : 'No common DKIM selector detected. Test a custom selector if your provider uses a unique prefix.',
    },
    hardening,
    nsRecords,
    fixes,
    scoreBreakdown: breakdown,
  };
}
