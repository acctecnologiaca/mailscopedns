interface ScoreGaugeProps {
  score: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
}

export function ScoreGauge({ score, grade }: ScoreGaugeProps) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 85
      ? 'stroke-emerald-500'
      : clamped >= 65
        ? 'stroke-amber-500'
        : 'stroke-rose-500';

  const badgeClasses =
    clamped >= 85
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
      : clamped >= 65
        ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
        : 'bg-rose-50 text-rose-700 ring-rose-600/20';

  return (
    <div className="flex items-center gap-4">
      <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
        <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112">
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            strokeWidth="10"
            className="stroke-slate-100"
          />
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`${strokeColor} transition-all duration-700 ease-out`}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-2xl font-extrabold tracking-tight text-slate-900">{clamped}</span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            / 100
          </span>
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Deliverability Grade
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-lg px-2.5 py-1 text-lg font-extrabold ring-1 ring-inset ${badgeClasses}`}
          >
            {grade}
          </span>
          <span className="text-sm font-medium text-slate-600">
            {clamped >= 85
              ? 'Strong inbox readiness'
              : clamped >= 65
                ? 'Needs authentication tuning'
                : 'High spam / bounce risk'}
          </span>
        </div>
      </div>
    </div>
  );
}
