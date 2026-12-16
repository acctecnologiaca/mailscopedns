import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { SEO_GUIDES } from '../data/guides';
import { CopyCodeBlock } from '../components/CopyCodeBlock';
import { PartnerCard } from '../components/PartnerCard';
import { PARTNERS } from '../config/monetization';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function GuideDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const guide = SEO_GUIDES.find((g) => g.slug === slug);

  const [quickDomain, setQuickDomain] = useState('');

  useDocumentMeta({
    title: guide ? `${guide.title} — MailScopeDNS` : 'Guide Not Found — MailScopeDNS',
    description: guide?.metaDescription ?? 'MailScopeDNS email deliverability guide.',
    jsonLd: guide
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: guide.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        }
      : null,
  });

  if (!guide) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Guide Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The guide you requested does not exist.
        </p>
        <Link
          to="/guides"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all guides
        </Link>
      </div>
    );
  }

  const handleAuditSubmit = (e: FormEvent) => {
    e.preventDefault();
    const target = quickDomain.trim() || guide.defaultAuditDomain;
    navigate(`/audit/${encodeURIComponent(target)}`);
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        to="/guides"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Deliverability Guides
      </Link>

      <header className="mt-4 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">
            {guide.badge}
          </span>
          <span className="text-slate-400">{guide.readTime}</span>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          {guide.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">{guide.intro}</p>
      </header>

      {/* Embedded Quick Audit */}
      <form
        onSubmit={handleAuditSubmit}
        className="mt-6 flex flex-col gap-2 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:flex-row sm:items-center"
      >
        <div className="flex-1 text-xs font-semibold text-blue-900">
          Check your domain right now before editing DNS:
        </div>
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={quickDomain}
              onChange={(e) => setQuickDomain(e.target.value)}
              placeholder="yourdomain.com"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="h-10 shrink-0 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Run Free Audit
          </button>
        </div>
      </form>

      {/* Steps */}
      <section className="mt-8 space-y-6">
        {guide.steps.map((step) => (
          <div key={step.heading} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">{step.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
          </div>
        ))}
      </section>

      {/* Copy-paste DNS records */}
      <section className="mt-8 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Copy-Paste DNS Templates</h2>
        {guide.records.map((rec) => (
          <CopyCodeBlock
            key={rec.label}
            label={rec.label}
            recordType={rec.type}
            host={rec.host}
            ttl="3600"
            value={rec.value}
          />
        ))}
      </section>

      <div className="mt-8">
        <PartnerCard partner={PARTNERS.deliverabilityWarmup} />
      </div>

      {/* FAQs */}
      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900">Frequently Asked Questions</h2>
        <div className="mt-4 space-y-3">
          {guide.faqs.map((faq) => (
            <div key={faq.question} className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
