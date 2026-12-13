import { CheckCircle2, Download, FileSpreadsheet, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import { FREE_FIX_KIT_ZIP_URL, PARTNERS } from '../config/monetization';
import { PartnerCard } from '../components/PartnerCard';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

const KIT_FILES = [
  {
    name: '01-Client-Email-Deliverability-Audit-Template.md',
    title: 'Client Email Deliverability Audit Report Template',
    description: 'Clean Markdown report template covering Score, MX, SPF lookup budget, DMARC, DKIM, and action plan.',
    href: '/kit/01-Client-Email-Deliverability-Audit-Template.md',
  },
  {
    name: '02-DNS-Registrar-Setup-Checklists.md',
    title: 'DNS Registrar Setup Checklists',
    description: 'Step-by-step instructions for Cloudflare (grey-cloud rule), GoDaddy, Namecheap, and AWS Route 53.',
    href: '/kit/02-DNS-Registrar-Setup-Checklists.md',
  },
  {
    name: '03-30-Day-DMARC-Rollout-SOP.md',
    title: 'Safe 30-Day DMARC Rollout SOP',
    description: 'Step-by-step transition from p=none to p=quarantine and p=reject without blocking legitimate mail.',
    href: '/kit/03-30-Day-DMARC-Rollout-SOP.md',
  },
  {
    name: '04-SPF-10-Lookup-Flattening-Cheat-Sheet.md',
    title: 'SPF 10-Lookup Flattening & Cleanup Cheat Sheet',
    description: 'RFC 7208 lookup cost table, subdomain delegation patterns, and PermError fixes.',
    href: '/kit/04-SPF-10-Lookup-Flattening-Cheat-Sheet.md',
  },
  {
    name: '05-30-Day-Domain-Warmup-Schedule.csv',
    title: '30-Day Domain Warmup Schedule (CSV / Excel)',
    description: 'Day-by-day sending volume, reply targets, and deliverability checkpoints ready for Google Sheets or Excel.',
    href: '/kit/05-30-Day-Domain-Warmup-Schedule.csv',
  },
];

export function FixKitPage() {
  useDocumentMeta({
    title: 'Free Agency Email Deliverability Fix Kit — MailScopeDNS',
    description:
      'Download our free 5-file Email Deliverability Fix Kit: client audit templates, registrar DNS checklists, 30-day DMARC SOP, SPF cheat sheet, and warmup schedule.',
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Sparkles className="h-3.5 w-3.5" />
          100% Free Download • No Sign-Up Required
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Free Agency Email Deliverability Fix Kit
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Built for freelancers, IT admins, and marketing agencies who fix SPF, DKIM, and DMARC
          issues. Download all 5 templates, checklists, and SOPs in one click.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
            <FileSpreadsheet className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 text-base font-bold text-slate-900">What’s Inside (5 Files)</h2>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-700">
              {KIT_FILES.map((item) => (
                <li key={item.name} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item.title}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Free Community Resource
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-emerald-400">Free</span>
                <span className="text-xs text-slate-400">ZIP bundle (Markdown + CSV)</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                Use these templates and SOPs across unlimited personal or client domains. No email
                gate, no account required.
              </p>
            </div>

            <a
              href={FREE_FIX_KIT_ZIP_URL}
              download="MailScope-Email-Deliverability-Fix-Kit.zip"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              <Download className="h-4 w-4" />
              Download Complete Kit (.ZIP)
            </a>
          </div>
        </div>

        {/* Individual file downloads */}
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h3 className="text-sm font-bold text-slate-900">Or Download Individual Files</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {KIT_FILES.map((file) => (
              <a
                key={file.name}
                href={file.href}
                download={file.name}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <FileText className="h-3.5 w-3.5 text-blue-600" />
                    {file.title}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-500">{file.description}</p>
                </div>
                <Download className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <PartnerCard partner={PARTNERS.dmarcMonitoring} />
    </div>
  );
}
