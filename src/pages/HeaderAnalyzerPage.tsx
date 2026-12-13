import { useMemo, useState } from 'react';
import { AlertCircle, Clock, Lock, LockOpen, MailCheck, ShieldAlert } from 'lucide-react';
import {
  parseEmailHeaders,
  SAMPLE_EMAIL_HEADER,
  type AuthVerdict,
} from '../lib/headerParser';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

function VerdictBadge({ label, verdict }: { label: string; verdict: AuthVerdict }) {
  const color =
    verdict === 'pass'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : verdict === 'fail' || verdict === 'softfail' || verdict === 'permerror'
        ? 'border-rose-200 bg-rose-50 text-rose-700'
        : 'border-slate-200 bg-slate-50 text-slate-600';

  return (
    <div className={`rounded-xl border p-3.5 ${color}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wider opacity-80">{label}</div>
      <div className="mt-1 font-mono text-lg font-extrabold uppercase">{verdict}</div>
    </div>
  );
}

export function HeaderAnalyzerPage() {
  useDocumentMeta({
    title: 'Private Email Header Analyzer (SPF, DKIM, DMARC & Hop Trace) — MailScopeDNS',
    description:
      'Analyze raw email headers 100% locally in your browser. Inspect SPF, DKIM, DMARC verdicts, From/Return-Path spoofing mismatches, and hop-by-hop SMTP delays.',
  });

  const [rawHeaders, setRawHeaders] = useState('');

  const parsed = useMemo(() => {
    if (!rawHeaders.trim()) return null;
    return parseEmailHeaders(rawHeaders);
  }, [rawHeaders]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Lock className="h-3.5 w-3.5" />
            100% Client-Side • Zero Data Leaves Your Browser
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            Email Header Analyzer
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Paste raw email headers (from Gmail "Show original" or Outlook "View message source") to
            trace every server hop, delivery delay, and authentication verdict.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRawHeaders(SAMPLE_EMAIL_HEADER)}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Load Sample Header
          </button>
          {rawHeaders && (
            <button
              type="button"
              onClick={() => setRawHeaders('')}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="mt-6">
        <textarea
          rows={8}
          value={rawHeaders}
          onChange={(e) => setRawHeaders(e.target.value)}
          placeholder="Paste raw email headers here (Authentication-Results, Received, DKIM-Signature, From, Return-Path)..."
          className="w-full rounded-2xl border border-slate-300 bg-white p-4 font-mono text-xs text-slate-800 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
        />
      </div>

      {parsed && (
        <div className="mt-8 space-y-6">
          {/* Authentication Verdicts */}
          <div className="grid gap-4 sm:grid-cols-4">
            <VerdictBadge label="SPF Verdict" verdict={parsed.auth.spf} />
            <VerdictBadge label="DKIM Verdict" verdict={parsed.auth.dkim} />
            <VerdictBadge label="DMARC Verdict" verdict={parsed.auth.dmarc} />
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Total Transit Time
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-lg font-extrabold text-slate-900">
                <Clock className="h-4 w-4 text-blue-600" />
                {parsed.totalTransitSeconds !== null ? `${parsed.totalTransitSeconds}s` : 'N/A'}
              </div>
            </div>
          </div>

          {/* Warnings */}
          {parsed.warnings.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Diagnostics & Alignment Warnings
              </div>
              <ul className="space-y-1.5 text-xs text-amber-800">
                {parsed.warnings.map((w, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Key Metadata */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <MailCheck className="h-5 w-5 text-blue-600" />
              Message Metadata & Alignment
            </h2>
            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3">
                <dt className="font-semibold text-slate-500">From</dt>
                <dd className="mt-0.5 break-all font-mono text-slate-900">
                  {parsed.metadata.from ?? '—'}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <dt className="font-semibold text-slate-500">Return-Path (Bounce Domain)</dt>
                <dd className="mt-0.5 break-all font-mono text-slate-900">
                  {parsed.metadata.returnPath ?? '—'}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <dt className="font-semibold text-slate-500">Subject</dt>
                <dd className="mt-0.5 break-all text-slate-900">
                  {parsed.metadata.subject ?? '—'}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <dt className="font-semibold text-slate-500">DKIM Signing Identity</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {parsed.auth.dkimDomain
                    ? `${parsed.auth.dkimDomain} (selector: ${parsed.auth.dkimSelector ?? 'unknown'})`
                    : '—'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Hop-by-hop Waterfall */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Delivery Hop Trace ({parsed.hops.length} hops, chronological)
            </h2>
            {parsed.hops.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No <code>Received:</code> headers found in the pasted text.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">From</th>
                      <th className="px-3 py-2">By</th>
                      <th className="px-3 py-2">Protocol / TLS</th>
                      <th className="px-3 py-2">Delay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsed.hops.map((hop) => (
                      <tr key={hop.index} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-mono font-bold text-slate-500">
                          {hop.index}
                        </td>
                        <td className="max-w-xs break-all px-3 py-2.5 font-mono text-slate-800">
                          {hop.from}
                          {hop.ip && (
                            <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                              {hop.ip}
                            </span>
                          )}
                        </td>
                        <td className="max-w-xs break-all px-3 py-2.5 font-mono text-slate-800">
                          {hop.by}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              hop.encrypted
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {hop.encrypted ? (
                              <Lock className="h-3 w-3" />
                            ) : (
                              <LockOpen className="h-3 w-3" />
                            )}
                            {hop.protocol}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono">
                          {hop.delaySeconds === null ? (
                            <span className="text-slate-400">—</span>
                          ) : (
                            <span
                              className={
                                hop.delaySeconds > 5
                                  ? 'font-bold text-rose-600'
                                  : 'text-slate-700'
                              }
                            >
                              +{hop.delaySeconds}s
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
