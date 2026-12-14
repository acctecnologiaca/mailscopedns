import { CheckCircle2, Mail, Megaphone, ShieldCheck, Sparkles } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

const CONTACT_EMAIL = 'contact@mailscopedns.com';

export function SponsorPage() {
  useDocumentMeta({
    title: 'Contact & Sponsorships — MailScopeDNS',
    description:
      'Contact the MailScopeDNS team for bug reports, feature requests, or B2B sponsorship placements reaching IT admins, agencies, and e-commerce founders.',
  });

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <Mail className="h-3.5 w-3.5" />
          Direct Contact & B2B Partnerships
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          Contact & Sponsorships
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Have a question about an audit result, want to report an edge case, or interested in
          sponsoring MailScopeDNS? Reach us directly by email.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {/* Direct Contact Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">General Contact & Support</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Report DNS parsing edge cases, suggest a new email provider for our SPF builder, or
              request a technical guide.
            </p>
            <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-800">
              {CONTACT_EMAIL}
            </div>
          </div>

          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('MailScopeDNS Inquiry')}`}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            <Mail className="h-4 w-4 text-blue-600" />
            Send Email
          </a>
        </section>

        {/* Partner & Sponsor Placements Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white shadow-sm">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              Partner & Sponsor Placements
            </div>
            <h2 className="mt-2 text-lg font-bold">Reach High-Intent Email & DNS Buyers</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              MailScopeDNS serves small businesses, marketing agencies, e-commerce store owners,
              and IT administrators actively fixing deliverability, DNS, and domain security.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-200">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>Contextual partner cards inside live audit results</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>Featured placements on setup &amp; troubleshooting guides</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>Clean, transparent native integration (no intrusive popups)</span>
              </li>
            </ul>
          </div>

          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Sponsorship Inquiry — MailScopeDNS')}`}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-500"
          >
            <Megaphone className="h-4 w-4" />
            Inquire About Sponsorship
          </a>
        </section>
      </div>
    </div>
  );
}
