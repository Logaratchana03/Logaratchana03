import type { ReactNode } from 'react';

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'danger' | 'warning' | 'success' | 'info' | 'gold' }) {
  const tones: Record<string, string> = {
    neutral: 'bg-slate-700/40 text-slate-300 border-slate-600/50',
    danger: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    info: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    gold: 'bg-amber-400/10 text-amber-300 border-amber-400/40',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-800 bg-ink-850/80 shadow-card ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ icon, title, subtitle }: { icon?: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3">
      {icon && <div className="mt-0.5 text-lex-400">{icon}</div>}
      <div>
        <h3 className="text-sm font-semibold tracking-wide text-slate-100">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
    </div>
  );
}

export function riskTone(risk: string): 'danger' | 'warning' | 'info' | 'success' {
  if (risk === 'critical') return 'danger';
  if (risk === 'high') return 'warning';
  if (risk === 'medium') return 'info';
  return 'success';
}
