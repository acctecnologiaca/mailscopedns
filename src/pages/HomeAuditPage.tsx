import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Globe,
  Loader2,
  Mail,
  Search,
  Server,
  Shield,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { auditDomain, type DomainAuditResult } from '../lib/emailAudit';
import { sanitizeDomain } from '../lib/domain';
import type { SpfLookupNode } from '../lib/spfParser';
import { ScoreGauge } from '../components/ScoreGauge';
import { StatusPill } from '../components/StatusPill';
import { CopyCodeBlock } from '../components/CopyCodeBlock';
import { PartnerCard } from '../components/PartnerCard';
import { FREE_FIX_KIT_ZIP_URL, PARTNERS } from '../config/monetization';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

const SAMPLE_DOMAINS = ['google.com', 'shopify.com', 'github.com', 'stripe.com'];
const HISTORY_KEY = 'mailscope_recent_audits_v1';

type DnsProviderTab = 'Generic' | 'Cloudflare' | 'GoDaddy' | 'Namecheap' | 'Route 53';
const DNS_TABS: DnsProviderTab[] = ['Generic', 'Cloudflare', 'GoDaddy', 'Namecheap', 'Route 53'];

function formatHostForProvider(host: string, domain: string, provider: DnsProviderTab): string {
  if (provider === 'Route 53') {
    return host === '@' ? domain : `${host}.${domain}`;
  }
  return host;
}

function getProviderHint(provider: DnsProviderTab, domain: string): string {
  switch (provider) {
    case 'Cloudflare':
      return 'Cloudflare: Paste "@" for root records and "_dmarc" for DMARC. Keep any DKIM CNAMEs set to DNS Only (grey cloud).';
    case 'GoDaddy':
      return `GoDaddy: Use "@" or "_dmarc" in the Name box — do NOT append ".${domain}" or GoDaddy will duplicate it.`;
    case 'Namecheap':
      return 'Namecheap: Advanced DNS → Add New Record. Use "@" for root domain and "_dmarc" for DMARC.';
    case 'Route 53':
      return `AWS Route 53: Always use the full record name (e.g., "${domain}" or "_dmarc.${domain}") and wrap TXT values in double quotes.`;
    default:
      return 'Standard DNS Zone: Use "@" for your root domain and "_dmarc" for DMARC.';
  }
}

function LookupTreeBranch({ node, depth = 0 }: { node: SpfLookupNode; depth?: number }) {
  return (
    <div className={depth > 0 ? 'ml-4 border-l border-slate-200 pl-3' : ''}>
      <div className="flex flex-wrap items-center justify-between gap-2 py-1 text-xs">
        <div className="flex items-center gap-2 font-mono">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
            {node.mechanism}
          </span>
          {node.error && <span className="font-sans text-rose-600">{node.error}</span>}
        </div>
        <span className="font-mono text-[11px] font-semibold text-slate-500">
          +{node.cost} {node.cost === 1 ? 'lookup' : 'lookups'}
        </span>
      </div>
      {node.children.map((child, idx) => (
        <LookupTreeBranch key={`${child.domain}-${idx}`} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}

function buildMarkdownReport(audit: DomainAuditResult): string {
  const lines: string[] = [
    `# MailScopeDNS Email Deliverability Audit: ${audit.domain}`,
    `- **Score:** ${audit.score}/100 (Grade ${audit.grade})`,
    `- **Mail Provider:** ${audit.mailProvider}`,
    `- **DNS Host:** ${audit.dnsHost}`,
    `- **Audited At:** ${audit.auditedAt}`,
    '',
    `## MX Records (${audit.mx.status.toUpperCase()})`,
    ...audit.mx.records.map((m) => `- ${m.priority} ${m.exchange}`),
    '',
    `## SPF (${audit.spf.status.toUpperCase()} — ${audit.spf.totalLookups}/10 lookups)`,
    `Record: \`${audit.spf.primaryRecord ?? 'None'}\``,
    ...audit.spf.issues.map((i) => `- Issue: ${i}`),
    '',
    `## DMARC (${audit.dmarc.status.toUpperCase()} — p=${audit.dmarc.policy})`,
    `Record: \`${audit.dmarc.primaryRecord ?? 'None'}\``,
    ...audit.dmarc.issues.map((i) => `- Issue: ${i}`),
    '',
    `## DKIM (${audit.dkim.status.toUpperCase()})`,
    audit.dkim.summary,
  ];

  if (audit.fixes.length > 0) {
    lines.push('', '## Recommended DNS Fixes');
    for (const fix of audit.fixes) {
      lines.push(`- **${fix.title}** (${fix.recordType} \`${fix.host}\`): \`${fix.value}\``);
    }
  }
  return lines.join('\n');
}

export function HomeAuditPage() {
  const { domain: routeDomain } = useParams<{ domain?: string }>();
  const navigate = useNavigate();

  const [input, setInput] = useState(routeDomain ?? '');
  const [customSelector, setCustomSelector] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audit, setAudit] = useState<DomainAuditResult | null>(null);
  const [dnsTab, setDnsTab] = useState<DnsProviderTab>('Generic');
  const [showSpfTree, setShowSpfTree] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [history, setHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useDocumentMeta({
    title: audit
      ? `${audit.domain} Email Audit (${audit.score}/100) — MailScopeDNS`
      : 'MailScopeDNS — Free Email Deliverability, SPF, DKIM, DMARC & DNS Audit',
    description:
      'Instant email deliverability and domain DNS health check. Audit SPF recursive lookups, DMARC policies, DKIM selectors, MX records, and get copy-paste DNS fixes in seconds.',
  });

  const runAudit = async (target: string, selector?: string, pushRoute = true) => {
    const clean = sanitizeDomain(target);
    if (!clean) {
      setError('Please enter a valid domain name (e.g., yourcompany.com).');
      return;
    }

    setInput(clean);
    setError(null);
    setLoading(true);

    if (pushRoute && routeDomain !== clean) {
      navigate(`/audit/${encodeURIComponent(clean)}`, { replace: false });
    }

    try {
      const result = await auditDomain(clean, selector);
      setAudit(result);

      if (result.dnsHost === 'Cloudflare') setDnsTab('Cloudflare');
      else if (result.dnsHost === 'GoDaddy') setDnsTab('GoDaddy');
      else if (result.dnsHost === 'Namecheap') setDnsTab('Namecheap');
      else if (result.dnsHost === 'AWS Route 53') setDnsTab('Route 53');
      else setDnsTab('Generic');

      setHistory((prev) => {
        const next = [clean, ...prev.filter((d) => d !== clean)].slice(0, 6);
        try {
          localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete DNS audit.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeDomain) {
      setInput(routeDomain);
      void runAudit(routeDomain, customSelector, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeDomain]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runAudit(input, customSelector, true);
  };

  const handleCopyMarkdown = async () => {
    if (!audit) return;
    await navigator.clipboard.writeText(buildMarkdownReport(audit));
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 1800);
  };

  const activePartner =
    audit && (audit.dmarc.policy === 'none' || audit.dmarc.policy === 'missing')
      ? PARTNERS.dmarcMonitoring
      : audit && audit.mailProvider === 'No Mail Server Detected'
        ? PARTNERS.googleWorkspace
        : PARTNERS.deliverabilityWarmup;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Hero / Search Section */}
      <section className="no-print mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <Activity className="h-3.5 w-3.5" />
          Live DNS-over-HTTPS • Zero Sign-Up Required
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Fix Why Your Emails Land in Spam
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Run an instant <strong className="font-semibold text-slate-800">SPF, DKIM, DMARC & MX</strong>{' '}
          health audit. Get a plain-English score, recursive 10-lookup check, and exact copy-paste
          DNS fixes for your registrar.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter any domain (e.g., shopify.com or you@domain.com)"
              className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm font-medium text-slate-900 shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Auditing...
              </>
            ) : (
              'Audit Domain'
            )}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
          <span>Try sample:</span>
          {SAMPLE_DOMAINS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => void runAudit(sample, customSelector, true)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
            >
              {sample}
            </button>
          ))}
        </div>

        {history.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            <span>Recent:</span>
            {history.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => void runAudit(item, customSelector, true)}
                className="font-mono text-slate-500 underline decoration-slate-300 underline-offset-2 hover:text-blue-600"
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </section>

      {/* Audit Dashboard */}
      {audit && (
        <div className="mt-10 space-y-6">
          {/* Top Overview Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <ScoreGauge score={audit.score} grade={audit.grade} />

              <div className="grid flex-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Globe className="h-3.5 w-3.5" />
                    Domain
                  </div>
                  <div className="mt-1 truncate font-mono text-sm font-bold text-slate-900">
                    {audit.domain}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Mail className="h-3.5 w-3.5" />
                    Mail Provider
                  </div>
                  <div className="mt-1 truncate text-sm font-bold text-slate-900">
                    {audit.mailProvider}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Server className="h-3.5 w-3.5" />
                    DNS Host
                  </div>
                  <div className="mt-1 truncate text-sm font-bold text-slate-900">
                    {audit.dnsHost}
                  </div>
                </div>
              </div>

              <div className="no-print flex flex-wrap gap-2 lg:flex-col">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  {copiedMd ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied Markdown
                    </>
                  ) : (
                    <>
                      <FileText className="h-3.5 w-3.5" />
                      Copy Report
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Score Breakdown Bar */}
            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-xs sm:grid-cols-5">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="text-slate-500">MX Routing</span>
                <span className="font-mono font-bold text-slate-800">{audit.scoreBreakdown.mx}/15</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="text-slate-500">SPF Auth</span>
                <span className="font-mono font-bold text-slate-800">{audit.scoreBreakdown.spf}/30</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="text-slate-500">DMARC Policy</span>
                <span className="font-mono font-bold text-slate-800">{audit.scoreBreakdown.dmarc}/35</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="text-slate-500">DKIM Key</span>
                <span className="font-mono font-bold text-slate-800">{audit.scoreBreakdown.dkim}/10</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 col-span-2 sm:col-span-1">
                <span className="text-slate-500">Hardening</span>
                <span className="font-mono font-bold text-slate-800">
                  {audit.scoreBreakdown.hardening}/10
                </span>
              </div>
            </div>
          </div>

          {/* Copy-Paste DNS Fixes Panel */}
          {audit.fixes.length > 0 && (
            <section className="print-break-inside-avoid rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <Wrench className="h-5 w-5 text-amber-600" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Exact DNS Fixes ({audit.fixes.length})
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Copy and paste these records into your DNS provider to raise your deliverability
                    score.
                  </p>
                </div>

                <div className="no-print flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
                  {DNS_TABS.map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setDnsTab(tab)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        dnsTab === tab
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 rounded-lg bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-800">
                {getProviderHint(dnsTab, audit.domain)}
              </div>

              <div className="mt-4 space-y-4">
                {audit.fixes.map((fix) => (
                  <div key={fix.id} className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                          fix.severity === 'critical'
                            ? 'bg-rose-100 text-rose-700'
                            : fix.severity === 'recommended'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {fix.severity}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">{fix.title}</h3>
                    </div>
                    <p className="text-xs text-slate-600">{fix.reason}</p>
                    <CopyCodeBlock
                      recordType={fix.recordType}
                      host={formatHostForProvider(fix.host, audit.domain, dnsTab)}
                      ttl={fix.ttl}
                      value={fix.value}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Contextual Partner Card */}
          <PartnerCard partner={activePartner} />

          {/* Detailed Protocol Cards */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* SPF Card */}
            <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">SPF (Sender Policy Framework)</h3>
                  <p className="mt-1 text-xs text-slate-600">{audit.spf.summary}</p>
                </div>
                <StatusPill status={audit.spf.status} />
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600">RFC 7208 DNS Lookup Budget</span>
                  <span
                    className={`font-mono font-bold ${
                      audit.spf.totalLookups > 10
                        ? 'text-rose-600'
                        : audit.spf.totalLookups >= 8
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                    }`}
                  >
                    {audit.spf.totalLookups} / 10 lookups
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full transition-all ${
                      audit.spf.totalLookups > 10
                        ? 'bg-rose-500'
                        : audit.spf.totalLookups >= 8
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, (audit.spf.totalLookups / 10) * 100)}%` }}
                  />
                </div>
              </div>

              {audit.spf.primaryRecord && (
                <div className="mt-4">
                  <CopyCodeBlock label="Published SPF TXT" value={audit.spf.primaryRecord} />
                </div>
              )}

              {audit.spf.issues.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-xs text-rose-700">
                  {audit.spf.issues.map((issue, idx) => (
                    <li key={idx} className="flex items-start gap-2 rounded-lg bg-rose-50 p-2.5">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              )}

              {audit.spf.lookupTree.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowSpfTree((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    {showSpfTree ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                    {showSpfTree ? 'Hide' : 'Inspect'} Recursive SPF Lookup Tree
                  </button>
                  {showSpfTree && (
                    <div className="mt-2 rounded-lg border border-slate-100 bg-slate-50 p-3">
                      {audit.spf.lookupTree.map((node, i) => (
                        <LookupTreeBranch key={`${node.domain}-${i}`} node={node} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* DMARC Card */}
            <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">DMARC Policy</h3>
                  <p className="mt-1 text-xs text-slate-600">{audit.dmarc.summary}</p>
                </div>
                <StatusPill status={audit.dmarc.status} />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-slate-500">Policy (p=)</div>
                  <div className="mt-0.5 font-mono font-bold text-slate-900">
                    {audit.dmarc.policy}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-slate-500">Reporting (rua)</div>
                  <div className="mt-0.5 font-mono font-bold text-slate-900">
                    {audit.dmarc.hasReporting ? 'Configured' : 'Missing'}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-slate-500">Alignment</div>
                  <div className="mt-0.5 font-mono font-bold text-slate-900">
                    {audit.dmarc.tags.adkim === 's' || audit.dmarc.tags.aspf === 's'
                      ? 'Strict'
                      : 'Relaxed'}
                  </div>
                </div>
              </div>

              {audit.dmarc.primaryRecord && (
                <div className="mt-4">
                  <CopyCodeBlock
                    label="Published _dmarc TXT"
                    value={audit.dmarc.primaryRecord}
                  />
                </div>
              )}

              {audit.dmarc.issues.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-xs text-amber-800">
                  {audit.dmarc.issues.map((issue, idx) => (
                    <li key={idx} className="flex items-start gap-2 rounded-lg bg-amber-50 p-2.5">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* DKIM Card */}
            <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">DKIM Signatures</h3>
                  <p className="mt-1 text-xs text-slate-600">{audit.dkim.summary}</p>
                </div>
                <StatusPill status={audit.dkim.status} />
              </div>

              <div className="no-print mt-4 flex gap-2">
                <input
                  type="text"
                  value={customSelector}
                  onChange={(e) => setCustomSelector(e.target.value)}
                  placeholder="Test custom selector (e.g., k2, sendgrid, cm)"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => void runAudit(audit.domain, customSelector, false)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Check Selector
                </button>
              </div>

              {audit.dkim.foundSelectors.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {audit.dkim.foundSelectors.map((sel) => (
                    <CopyCodeBlock
                      key={sel.selector}
                      label={`Selector: ${sel.selector}._domainkey`}
                      value={sel.record}
                    />
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-500">
                  Checked common selectors:{' '}
                  <span className="font-mono">{audit.dkim.checkedSelectors.join(', ')}</span>.
                </p>
              )}
            </div>

            {/* MX & Hardening Card */}
            <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">MX Routing & Security</h3>
                  <p className="mt-1 text-xs text-slate-600">{audit.mx.summary}</p>
                </div>
                <StatusPill status={audit.mx.status} />
              </div>

              {audit.mx.records.length > 0 && (
                <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Priority</th>
                        <th className="px-3 py-2 font-semibold">Mail Exchange Host</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {audit.mx.records.map((mx, i) => (
                        <tr key={`${mx.exchange}-${i}`}>
                          <td className="px-3 py-2 text-slate-600">{mx.priority}</td>
                          <td className="px-3 py-2 text-slate-900">{mx.exchange}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-medium text-slate-600">MTA-STS</span>
                  <span
                    className={`font-semibold ${
                      audit.hardening.mtaSts.present ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    {audit.hardening.mtaSts.present ? 'Active' : 'Not set'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-medium text-slate-600">TLS-RPT</span>
                  <span
                    className={`font-semibold ${
                      audit.hardening.tlsRpt.present ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    {audit.hardening.tlsRpt.present ? 'Active' : 'Not set'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-medium text-slate-600">CAA</span>
                  <span
                    className={`font-semibold ${
                      audit.hardening.caa.present ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    {audit.hardening.caa.present ? 'Active' : 'Not set'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-medium text-slate-600">BIMI</span>
                  <span
                    className={`font-semibold ${
                      audit.hardening.bimi.present ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    {audit.hardening.bimi.present ? 'Active' : 'Not set'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Free Fix Kit Banner */}
          <div className="no-print flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                Free Resource • No Sign-Up Required
              </div>
              <h3 className="mt-1 text-lg font-bold">
                Free Agency Email Deliverability Fix Kit
              </h3>
              <p className="mt-1 max-w-2xl text-xs text-slate-300">
                Download client audit templates, Cloudflare/GoDaddy/Namecheap checklists, 30-day
                DMARC rollout SOPs, and a domain warmup CSV schedule.
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link
                to="/kit"
                className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                View Files
              </Link>
              <a
                href={FREE_FIX_KIT_ZIP_URL}
                download="MailScope-Email-Deliverability-Fix-Kit.zip"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                <Download className="h-3.5 w-3.5" />
                Download .ZIP
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Feature Strip when no audit yet */}
      {!audit && !loading && (
        <section className="mt-14 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Shield className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Recursive 10-Lookup SPF Check
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Other tools miss nested includes. MailScopeDNS walks every include and redirect to warn
              you before you hit the RFC 7208 10-lookup PermError limit.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Wrench className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Provider-Aware Copy-Paste Fixes
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Automatically detects Cloudflare, GoDaddy, Namecheap, or Route 53 and formats your
              Host and TXT values so you never paste a broken record.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Activity className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Complete Deliverability Toolkit
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Build clean{' '}
              <Link to="/generator" className="font-semibold text-blue-600 hover:underline">
                SPF & DMARC records
              </Link>
              , inspect raw{' '}
              <Link to="/headers" className="font-semibold text-blue-600 hover:underline">
                email headers
              </Link>
              , or verify global{' '}
              <Link to="/dns" className="font-semibold text-blue-600 hover:underline">
                DNS propagation
              </Link>
              .
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
