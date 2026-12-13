import { queryDns } from './doh';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface SpfLookupNode {
  domain: string;
  mechanism: string;
  cost: number;
  record?: string;
  error?: string;
  children: SpfLookupNode[];
}

export interface SpfAnalysisResult {
  status: CheckStatus;
  rawRecords: string[];
  primaryRecord: string | null;
  totalLookups: number;
  maxLookups: 10;
  allQualifier: '-all' | '~all' | '?all' | '+all' | 'none';
  lookupTree: SpfLookupNode[];
  issues: string[];
  summary: string;
  detectedServices: string[];
}

export type TxtFetcher = (domain: string) => Promise<string[]>;

const defaultTxtFetcher: TxtFetcher = async (domain: string) => {
  const res = await queryDns(domain, 'TXT');
  return res.answers.map((a) => a.data);
};

const SPF_SERVICE_HINTS: Array<{ pattern: RegExp; name: string }> = [
  { pattern: /_spf\.google\.com/i, name: 'Google Workspace' },
  { pattern: /spf\.protection\.outlook\.com/i, name: 'Microsoft 365' },
  { pattern: /zoho\.(com|eu|in)/i, name: 'Zoho Mail' },
  { pattern: /sendgrid\.net/i, name: 'SendGrid' },
  { pattern: /mcsv\.net|mailchimp/i, name: 'Mailchimp' },
  { pattern: /shops\.shopify\.com/i, name: 'Shopify' },
  { pattern: /amazonses\.com/i, name: 'Amazon SES' },
  { pattern: /mailgun\.org/i, name: 'Mailgun' },
  { pattern: /spf\.mtasv\.net/i, name: 'Postmark' },
  { pattern: /hubspotemail\.net/i, name: 'HubSpot' },
  { pattern: /klaviyo/i, name: 'Klaviyo' },
  { pattern: /sendinblue\.com|brevo\.com/i, name: 'Brevo' },
  { pattern: /zendesk\.com/i, name: 'Zendesk' },
  { pattern: /protonmail\.ch/i, name: 'Proton Mail' },
  { pattern: /messagingengine\.com/i, name: 'Fastmail' },
  { pattern: /salesforce\.com/i, name: 'Salesforce' },
  { pattern: /freshdesk\.com/i, name: 'Freshdesk' },
];

export function extractSpfRecords(txtRecords: string[]): string[] {
  return txtRecords.filter((r) => /^v=spf1(\s|$)/i.test(r.trim()));
}

/**
 * Analyzes a domain's SPF record and recursively counts RFC 7208 DNS-querying mechanisms
 * against the strict 10-DNS-lookup limit.
 */
export async function analyzeSpf(
  domain: string,
  fetcher: TxtFetcher = defaultTxtFetcher
): Promise<SpfAnalysisResult> {
  const txtRecords = await fetcher(domain);
  const spfRecords = extractSpfRecords(txtRecords);

  if (spfRecords.length === 0) {
    return {
      status: 'fail',
      rawRecords: [],
      primaryRecord: null,
      totalLookups: 0,
      maxLookups: 10,
      allQualifier: 'none',
      lookupTree: [],
      issues: ['No SPF (v=spf1) TXT record found on this domain.'],
      summary: 'Missing SPF record. Receiving servers cannot verify authorized sending IPs.',
      detectedServices: [],
    };
  }

  const issues: string[] = [];
  if (spfRecords.length > 1) {
    issues.push(
      `Multiple SPF records detected (${spfRecords.length}). RFC 7208 requires a single v=spf1 record; multiple records cause a PermError.`
    );
  }

  const primaryRecord = spfRecords[0];
  const visited = new Set<string>([domain.toLowerCase()]);
  let fetchCount = 0;
  const MAX_FETCHES = 25;
  const MAX_DEPTH = 6;

  async function walkRecord(
    currentDomain: string,
    record: string,
    depth: number
  ): Promise<{ lookups: number; children: SpfLookupNode[]; services: string[] }> {
    const tokens = record.trim().split(/\s+/).slice(1); // skip v=spf1
    let lookups = 0;
    const children: SpfLookupNode[] = [];
    const services: string[] = [];

    for (const token of tokens) {
      if (!token) continue;
      const lower = token.toLowerCase();

      // Strip optional qualifier (+, -, ~, ?)
      const bare = /^[+\-~?]/.test(lower) ? lower.slice(1) : lower;

      for (const hint of SPF_SERVICE_HINTS) {
        if (hint.pattern.test(bare) && !services.includes(hint.name)) {
          services.push(hint.name);
        }
      }

      // ip4, ip6, all, exp do not count toward the 10-lookup limit
      if (
        bare.startsWith('ip4:') ||
        bare.startsWith('ip6:') ||
        bare === 'all' ||
        bare.startsWith('exp=')
      ) {
        continue;
      }

      if (bare.startsWith('include:')) {
        const target = bare.slice('include:'.length);
        lookups += 1;

        if (!target) {
          children.push({
            domain: currentDomain,
            mechanism: token,
            cost: 1,
            error: 'Empty include target',
            children: [],
          });
          continue;
        }

        if (visited.has(target)) {
          children.push({
            domain: target,
            mechanism: token,
            cost: 1,
            error: 'Circular include reference detected',
            children: [],
          });
          continue;
        }

        if (depth >= MAX_DEPTH || fetchCount >= MAX_FETCHES) {
          children.push({
            domain: target,
            mechanism: token,
            cost: 1,
            error: 'Recursion/fetch cap reached',
            children: [],
          });
          continue;
        }

        visited.add(target);
        fetchCount += 1;
        const targetTxts = await fetcher(target);
        const targetSpfs = extractSpfRecords(targetTxts);

        if (targetSpfs.length === 0) {
          children.push({
            domain: target,
            mechanism: token,
            cost: 1,
            error: 'No SPF record found at included domain',
            children: [],
          });
        } else {
          const nested = await walkRecord(target, targetSpfs[0], depth + 1);
          lookups += nested.lookups;
          for (const s of nested.services) {
            if (!services.includes(s)) services.push(s);
          }
          children.push({
            domain: target,
            mechanism: token,
            cost: 1 + nested.lookups,
            record: targetSpfs[0],
            children: nested.children,
          });
        }
        continue;
      }

      if (bare.startsWith('redirect=')) {
        const target = bare.slice('redirect='.length);
        lookups += 1;
        if (target && !visited.has(target) && depth < MAX_DEPTH && fetchCount < MAX_FETCHES) {
          visited.add(target);
          fetchCount += 1;
          const targetTxts = await fetcher(target);
          const targetSpfs = extractSpfRecords(targetTxts);
          if (targetSpfs.length > 0) {
            const nested = await walkRecord(target, targetSpfs[0], depth + 1);
            lookups += nested.lookups;
            for (const s of nested.services) {
              if (!services.includes(s)) services.push(s);
            }
            children.push({
              domain: target,
              mechanism: token,
              cost: 1 + nested.lookups,
              record: targetSpfs[0],
              children: nested.children,
            });
          } else {
            children.push({
              domain: target,
              mechanism: token,
              cost: 1,
              error: 'Redirect target has no SPF record',
              children: [],
            });
          }
        }
        continue;
      }

      // a, mx, ptr, exists mechanisms each cost 1 DNS lookup
      if (
        bare === 'a' ||
        bare.startsWith('a:') ||
        bare.startsWith('a/') ||
        bare === 'mx' ||
        bare.startsWith('mx:') ||
        bare.startsWith('mx/') ||
        bare === 'ptr' ||
        bare.startsWith('ptr:') ||
        bare.startsWith('exists:')
      ) {
        lookups += 1;
        if (bare === 'ptr' || bare.startsWith('ptr:')) {
          issues.push('Deprecated "ptr" mechanism used in SPF record (slow and discouraged by RFC 7208).');
        }
        children.push({
          domain: currentDomain,
          mechanism: token,
          cost: 1,
          children: [],
        });
      }
    }

    return { lookups, children, services };
  }

  const walked = await walkRecord(domain, primaryRecord, 0);

  // Detect trailing `all` qualifier
  const tokens = primaryRecord.trim().split(/\s+/);
  let allQualifier: SpfAnalysisResult['allQualifier'] = 'none';
  for (const t of tokens) {
    const l = t.toLowerCase();
    if (l === '-all') allQualifier = '-all';
    else if (l === '~all') allQualifier = '~all';
    else if (l === '?all') allQualifier = '?all';
    else if (l === '+all' || l === 'all') allQualifier = '+all';
  }

  if (allQualifier === '+all') {
    issues.push('Dangerous "+all" qualifier allows ANY server on the internet to send email as your domain.');
  } else if (allQualifier === '?all') {
    issues.push('Neutral "?all" qualifier offers no spoofing protection. Use "~all" or "-all".');
  } else if (allQualifier === 'none' && !primaryRecord.toLowerCase().includes('redirect=')) {
    issues.push('SPF record does not end with an "all" mechanism (~all or -all).');
  }

  if (walked.lookups > 10) {
    issues.push(
      `SPF requires ${walked.lookups} DNS lookups, exceeding the RFC 7208 limit of 10. Receivers will return a PermError and fail SPF.`
    );
  } else if (walked.lookups >= 9) {
    issues.push(
      `SPF uses ${walked.lookups} of 10 allowed DNS lookups. Adding one more sending tool will break SPF.`
    );
  }

  let status: CheckStatus = 'pass';
  if (spfRecords.length > 1 || walked.lookups > 10 || allQualifier === '+all') {
    status = 'fail';
  } else if (issues.length > 0 || allQualifier === 'none') {
    status = 'warn';
  }

  const summary =
    status === 'pass'
      ? `Valid SPF record using ${walked.lookups}/10 DNS lookups (${allQualifier}).`
      : status === 'warn'
        ? `SPF is present (${walked.lookups}/10 lookups) with ${issues.length} warning(s).`
        : `SPF has critical issues (${walked.lookups}/10 lookups) that can cause spam placement or bounces.`;

  return {
    status,
    rawRecords: spfRecords,
    primaryRecord,
    totalLookups: walked.lookups,
    maxLookups: 10,
    allQualifier,
    lookupTree: walked.children,
    issues,
    summary,
    detectedServices: walked.services,
  };
}
