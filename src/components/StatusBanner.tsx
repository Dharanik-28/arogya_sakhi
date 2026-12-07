import React from 'react';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';

interface StatusBannerProps {
  variant: 'warning' | 'danger' | 'info';
  title: string;
  body: string;
  action?: React.ReactNode;
}

export function StatusBanner({ variant, title, body, action }: StatusBannerProps) {
  const styles =
    variant === 'danger'
      ? 'bg-red-50 border-red-300 text-red-950'
      : variant === 'warning'
        ? 'bg-amber-50 border-amber-300 text-amber-950'
        : 'bg-blue-50 border-blue-200 text-slate-900';

  const Icon =
    variant === 'danger' ? ShieldAlert : variant === 'warning' ? AlertTriangle : Info;
  const iconColor =
    variant === 'danger'
      ? 'text-red-600'
      : variant === 'warning'
        ? 'text-amber-700'
        : 'text-blue-700';

  return (
    <div className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-start gap-3 ${styles}`}>
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm leading-snug">{title}</p>
        <p className="text-sm mt-1 opacity-90 leading-relaxed">{body}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
