import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyCodeBlockProps {
  label?: string;
  recordType?: string;
  host?: string;
  value: string;
  ttl?: string;
}

export function CopyCodeBlock({ label, recordType, host, value, ttl }: CopyCodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900 text-slate-100">
      {(label || recordType || host) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/60 px-3.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {label && <span className="font-medium text-slate-300">{label}</span>}
            {recordType && (
              <span className="rounded bg-blue-500/20 px-1.5 py-0.5 font-mono font-semibold text-blue-300">
                {recordType}
              </span>
            )}
            {host && (
              <span className="font-mono text-slate-400">
                Host: <strong className="text-slate-200">{host}</strong>
              </span>
            )}
            {ttl && (
              <span className="font-mono text-slate-500">TTL: {ttl}</span>
            )}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Value</span>
              </>
            )}
          </button>
        </div>
      )}
      <div className="flex items-start justify-between gap-3 px-3.5 py-3">
        <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-emerald-300 sm:text-sm">
          {value}
        </pre>
        {!label && !recordType && !host && (
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 rounded-md bg-slate-800 p-1.5 text-slate-300 transition hover:bg-slate-700"
            title="Copy to clipboard"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
