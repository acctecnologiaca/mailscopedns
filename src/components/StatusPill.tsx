import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { CheckStatus } from '../lib/spfParser';

interface StatusPillProps {
  status: CheckStatus;
  label?: string;
}

export function StatusPill({ status, label }: StatusPillProps) {
  if (status === 'pass') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {label ?? 'Pass'}
      </span>
    );
  }

  if (status === 'warn') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
        <AlertTriangle className="h-3.5 w-3.5" />
        {label ?? 'Warning'}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
      <XCircle className="h-3.5 w-3.5" />
      {label ?? 'Fail'}
    </span>
  );
}
