import { useState, type FormEvent } from 'react';
import { CheckCircle2, Globe2, Loader2, Search, AlertTriangle } from 'lucide-react';
import { queryAllResolvers, type DnsRecordType, type DohQueryResult } from '../lib/doh';
import { sanitizeDomain } from '../lib/domain';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

const RECORD_TYPES: Array<{ label: string; type: DnsRecordType; prefix?: string }> = [
  { label: 'A', type: 'A' },
  { label: 'AAAA', type: 'AAAA' },
  { label: 'MX', type: 'MX' },
  { label: 'TXT', type: 'TXT' },
  { label: 'DMARC (_dmarc)', type: 'TXT', prefix: '_dmarc.' },
  { label: 'CNAME', type: 'CNAME' },
  { label: 'NS', type: 'NS' },
  { label: 'CAA', type: 'CAA' },
  { label: 'SOA', type: 'SOA' },
];

export function DnsCheckerPage() {
  useDocumentMeta({
    title: 'Live Multi-Resolver DNS Propagation Checker — MailScopeDNS',
    description:
      'Compare live DNS records across Google Public DNS, Cloudflare 1.1.1.1, and Alibaba DNS in real time to verify SPF, DMARC, MX, and A record propagation.',
  });

  const [domainInput, setDomainInput] = useState('cloudflare.com');
  const [selectedIdx, setSelectedIdx] = useState(2); // MX default
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<DohQueryResult[] | null>(null);
  const [queriedHost, setQueriedHost] = useState<string | null>(null);

  const runLookup = async (e?: FormEvent) => {
    e?.preventDefault();
    const clean = sanitizeDomain(domainInput);
    if (!clean) {
      setError('Please enter a valid domain name.');
      return;
    }

    const spec = RECORD_TYPES[selectedIdx];
    const target = spec.prefix ? `${spec.prefix}${clean}` : clean;

    setError(null);
    setLoading(true);
    setQueriedHost(target);

    try {
      const data = await queryAllResolvers(target, spec.type);
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'DNS lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const consensusStatus = (() => {
    if (!results) return null;
    const valid = results.filter((r) => !r.error);
    if (valid.length < 2) return 'partial';
    const signatures = valid.map((r) =>
      r.answers
        .map((a) => a.data)
        .sort()
        .join('|')
    );
    return new Set(signatures).size === 1 ? 'synced' : 'propagating';
  })();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <Globe2 className="h-3.5 w-3.5" />
          Real-Time Global DoH Resolvers
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          Live DNS & Propagation Checker
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Query Google (8.8.8.8), Cloudflare (1.1.1.1), and Alibaba Public DNS simultaneously to
          confirm whether your new SPF, DMARC, or MX changes have propagated.
        </p>
      </div>

      <form
        onSubmit={runLookup}
        className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="example.com"
            className="h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 font-mono text-sm outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={selectedIdx}
          onChange={(e) => setSelectedIdx(Number(e.target.value))}
          className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500"
        >
          {RECORD_TYPES.map((rt, idx) => (
            <option key={rt.label} value={idx}>
              {rt.label}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check Resolvers'}
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {results && queriedHost && (
        <div className="mt-6 space-y-4">
          {consensusStatus === 'synced' && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              All responding resolvers agree on <code className="font-mono">{queriedHost}</code>.
              Propagation is consistent.
            </div>
          )}
          {consensusStatus === 'propagating' && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Resolvers returned different answers for <code className="font-mono">{queriedHost}</code>
              . DNS propagation may still be in progress.
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            {results.map((res) => (
              <div
                key={res.resolverId}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{res.resolverName}</div>
                    <div className="text-[11px] text-slate-400">
                      Status: {res.error ? 'Error' : res.status === 0 ? 'NOERROR' : `RCODE ${res.status}`}
                    </div>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                    {res.latencyMs} ms
                  </span>
                </div>

                <div className="mt-3 flex-1 space-y-2">
                  {res.error ? (
                    <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">
                      {res.error}
                    </div>
                  ) : res.answers.length === 0 ? (
                    <div className="text-xs italic text-slate-400">No records returned.</div>
                  ) : (
                    res.answers.map((ans, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 font-mono text-xs"
                      >
                        <div className="break-all text-slate-800">{ans.data}</div>
                        <div className="mt-1 text-[10px] text-slate-400">TTL {ans.TTL}s</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
