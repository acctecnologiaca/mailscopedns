import { ArrowUpRight, Sparkles } from 'lucide-react';
import { AFFILIATE_DISCLOSURE, type PartnerRecommendation } from '../config/monetization';

interface PartnerCardProps {
  partner: PartnerRecommendation;
}

export function PartnerCard({ partner }: PartnerCardProps) {
  return (
    <div className="no-print rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-50/70 to-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700">
            <Sparkles className="h-3 w-3" />
            {partner.badge}
          </span>
          <h4 className="text-sm font-bold text-slate-900">{partner.title}</h4>
          <p className="max-w-2xl text-xs leading-relaxed text-slate-600">{partner.description}</p>
        </div>

        <a
          href={partner.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          {partner.ctaLabel}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
      <p className="mt-2.5 text-[11px] text-slate-400">{AFFILIATE_DISCLOSURE}</p>
    </div>
  );
}
