import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { SEO_GUIDES } from '../data/guides';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function GuidesIndexPage() {
  useDocumentMeta({
    title: 'Email Deliverability & DNS Setup Guides — MailScopeDNS',
    description:
      'Step-by-step SPF, DKIM, and DMARC setup guides for Google Workspace, Microsoft 365, Shopify, GoDaddy, and Cloudflare.',
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <BookOpen className="h-3.5 w-3.5" />
          Step-by-Step Playbooks
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          Email Authentication & DNS Setup Guides
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Practical, copy-paste tutorials to fix SPF lookup limits, enable DKIM, and enforce DMARC
          on your mail provider and DNS host.
        </p>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {SEO_GUIDES.map((guide) => (
          <Link
            key={guide.slug}
            to={`/guides/${guide.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">
                  {guide.badge}
                </span>
                <span className="text-slate-400">{guide.readTime}</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900 group-hover:text-blue-600">
                {guide.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{guide.intro}</p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
              Read guide <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
