import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Sliders } from 'lucide-react';
import { SPF_PROVIDERS } from '../data/spfProviders';
import { CopyCodeBlock } from '../components/CopyCodeBlock';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function GeneratorPage() {
  useDocumentMeta({
    title: 'Interactive SPF & DMARC Record Generator — MailScopeDNS',
    description:
      'Build syntax-error-free SPF and DMARC DNS records. Select your email tools (Google Workspace, Microsoft 365, Shopify, Klaviyo) and monitor the 10-lookup budget live.',
  });

  // SPF Builder State
  const [selectedIds, setSelectedIds] = useState<string[]>(['google-workspace']);
  const [customIncludes, setCustomIncludes] = useState('');
  const [customIps, setCustomIps] = useState('');
  const [allPolicy, setAllPolicy] = useState<'~all' | '-all'>('~all');

  // DMARC Builder State
  const [dmarcDomain, setDmarcDomain] = useState('yourdomain.com');
  const [dmarcPolicy, setDmarcPolicy] = useState<'none' | 'quarantine' | 'reject'>('quarantine');
  const [subPolicy, setSubPolicy] = useState<'same' | 'none' | 'quarantine' | 'reject'>('same');
  const [pct, setPct] = useState(100);
  const [ruaEmail, setRuaEmail] = useState('dmarc@yourdomain.com');
  const [adkim, setAdkim] = useState<'r' | 's'>('r');
  const [aspf, setAspf] = useState<'r' | 's'>('r');

  const toggleProvider = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const spfOutput = useMemo(() => {
    const selected = SPF_PROVIDERS.filter((p) => selectedIds.includes(p.id));
    const extraIncludes = customIncludes
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.startsWith('include:') ? s : `include:${s}`));

    const ips = customIps
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((ip) => (ip.includes(':') ? `ip6:${ip}` : `ip4:${ip}`));

    const tokens = [
      'v=spf1',
      ...selected.map((p) => p.include),
      ...extraIncludes,
      ...ips,
      allPolicy,
    ];

    const estimatedLookups =
      selected.reduce((sum, p) => sum + p.estimatedLookups, 0) + extraIncludes.length;

    return {
      record: tokens.join(' '),
      estimatedLookups,
    };
  }, [selectedIds, customIncludes, customIps, allPolicy]);

  const dmarcOutput = useMemo(() => {
    const cleanDomain = dmarcDomain.trim() || 'yourdomain.com';
    const parts = [`v=DMARC1`, `p=${dmarcPolicy}`];
    if (subPolicy !== 'same') parts.push(`sp=${subPolicy}`);
    if (pct < 100) parts.push(`pct=${pct}`);
    if (ruaEmail.trim()) {
      const addr = ruaEmail.trim().startsWith('mailto:')
        ? ruaEmail.trim()
        : `mailto:${ruaEmail.trim()}`;
      parts.push(`rua=${addr}`);
    } else if (cleanDomain) {
      // keep clean if user cleared it
    }
    if (adkim === 's') parts.push('adkim=s');
    if (aspf === 's') parts.push('aspf=s');
    return parts.join('; ');
  }, [dmarcDomain, dmarcPolicy, subPolicy, pct, ruaEmail, adkim, aspf]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <Sliders className="h-3.5 w-3.5" />
          Syntax-Safe DNS Builders
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          Interactive SPF & DMARC Generator
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Select the platforms that send email on behalf of your domain and generate clean,
          copy-paste TXT records without exceeding the 10-DNS-lookup limit.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* SPF Builder */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">1. SPF Record Builder</h2>
              <p className="text-xs text-slate-500">
                Estimated lookup budget:{' '}
                <strong
                  className={
                    spfOutput.estimatedLookups > 10
                      ? 'text-rose-600'
                      : spfOutput.estimatedLookups >= 8
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                  }
                >
                  ~{spfOutput.estimatedLookups} / 10 lookups
                </strong>
              </p>
            </div>
            {spfOutput.estimatedLookups <= 10 ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-rose-500" />
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SPF_PROVIDERS.map((provider) => {
              const active = selectedIds.includes(provider.id);
              return (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => toggleProvider(provider.id)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                    active
                      ? 'border-blue-500 bg-blue-50/70 text-blue-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="font-semibold">{provider.name}</div>
                    <div className="text-[11px] text-slate-500">{provider.category}</div>
                  </div>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                    ~{provider.estimatedLookups}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Custom Includes (comma-separated)
              </label>
              <input
                type="text"
                value={customIncludes}
                onChange={(e) => setCustomIncludes(e.target.value)}
                placeholder="spf.othertool.com"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Static IPs (0 lookups each)
              </label>
              <input
                type="text"
                value={customIps}
                onChange={(e) => setCustomIps(e.target.value)}
                placeholder="198.51.100.10, 203.0.113.0/24"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-700">Fail Policy:</span>
            <button
              type="button"
              onClick={() => setAllPolicy('~all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                allPolicy === '~all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              ~all (SoftFail — Recommended)
            </button>
            <button
              type="button"
              onClick={() => setAllPolicy('-all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                allPolicy === '-all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              -all (HardFail)
            </button>
          </div>

          {spfOutput.estimatedLookups > 10 && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              Warning: Estimated lookups ({spfOutput.estimatedLookups}) exceed the RFC 7208 limit of
              10. Move marketing tools to a subdomain (e.g., <code>mail.yourdomain.com</code>).
            </div>
          )}

          <div className="mt-5">
            <CopyCodeBlock
              label="Generated SPF Record"
              recordType="TXT"
              host="@"
              ttl="3600"
              value={spfOutput.record}
            />
          </div>
        </section>

        {/* DMARC Builder */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">2. DMARC Policy Builder</h2>
            <p className="text-xs text-slate-500">
              Publish at <code className="font-mono text-slate-700">_dmarc</code> to protect your
              domain from spoofing.
            </p>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Primary Policy (p=)
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['none', 'quarantine', 'reject'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setDmarcPolicy(p)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition ${
                      dmarcPolicy === p
                        ? 'border-blue-500 bg-blue-50 text-blue-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {dmarcPolicy === 'none'
                  ? 'Monitor only — collects reports without blocking mail.'
                  : dmarcPolicy === 'quarantine'
                    ? 'Sends unauthenticated mail to spam/quarantine (recommended after monitoring).'
                    : 'Blocks unauthenticated mail completely (strongest protection).'}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Your Domain (for reference)
                </label>
                <input
                  type="text"
                  value={dmarcDomain}
                  onChange={(e) => {
                    setDmarcDomain(e.target.value);
                    if (ruaEmail.endsWith('@yourdomain.com')) {
                      setRuaEmail(`dmarc@${e.target.value || 'yourdomain.com'}`);
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Aggregate Report Email (rua)
                </label>
                <input
                  type="email"
                  value={ruaEmail}
                  onChange={(e) => setRuaEmail(e.target.value)}
                  placeholder="dmarc@yourdomain.com"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Subdomain Policy (sp=)
                </label>
                <select
                  value={subPolicy}
                  onChange={(e) =>
                    setSubPolicy(e.target.value as 'same' | 'none' | 'quarantine' | 'reject')
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                >
                  <option value="same">Inherit primary policy</option>
                  <option value="none">none</option>
                  <option value="quarantine">quarantine</option>
                  <option value="reject">reject</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Policy Percentage (pct={pct}%)
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={10}
                  value={pct}
                  onChange={(e) => setPct(Number(e.target.value))}
                  className="mt-3 w-full accent-blue-600"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  DKIM Alignment (adkim)
                </label>
                <select
                  value={adkim}
                  onChange={(e) => setAdkim(e.target.value as 'r' | 's')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                >
                  <option value="r">Relaxed (r) — Default</option>
                  <option value="s">Strict (s)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  SPF Alignment (aspf)
                </label>
                <select
                  value={aspf}
                  onChange={(e) => setAspf(e.target.value as 'r' | 's')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                >
                  <option value="r">Relaxed (r) — Default</option>
                  <option value="s">Strict (s)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <CopyCodeBlock
              label="Generated DMARC Record"
              recordType="TXT"
              host="_dmarc"
              ttl="3600"
              value={dmarcOutput}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
