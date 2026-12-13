import type { ReactNode } from 'react';
import { Calculator } from 'lucide-react';

export type StationAccent = 'cyan' | 'amber' | 'indigo' | 'emerald';

/** Clases estáticas por acento (Tailwind necesita literales para generarlas). */
const ACCENT: Record<
  StationAccent,
  { icon: string; badge: string; bar: string; computedBox: string; computedText: string; computedLabel: string }
> = {
  cyan: {
    icon: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    badge: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-400',
    bar: 'bg-cyan-500',
    computedBox: 'border-cyan-500/45 bg-cyan-500/10',
    computedText: 'text-cyan-400',
    computedLabel: 'text-cyan-400',
  },
  amber: {
    icon: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    badge: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
    bar: 'bg-amber-500',
    computedBox: 'border-amber-500/45 bg-amber-500/10',
    computedText: 'text-amber-400',
    computedLabel: 'text-amber-400',
  },
  indigo: {
    icon: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    badge: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-400',
    bar: 'bg-indigo-500',
    computedBox: 'border-indigo-500/45 bg-indigo-500/10',
    computedText: 'text-indigo-400',
    computedLabel: 'text-indigo-400',
  },
  emerald: {
    icon: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    badge: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
    bar: 'bg-emerald-500',
    computedBox: 'border-emerald-500/45 bg-emerald-500/10',
    computedText: 'text-emerald-400',
    computedLabel: 'text-emerald-400',
  },
};

interface SectionCardProps {
  accent: StationAccent;
  icon: ReactNode;
  title: string;
  badge?: string;
  ariaLabel: string;
  className?: string;
  children: ReactNode;
}

/** Tarjeta de sección con barra de acento superior, icono tintado e insignia: una identidad cromática por dominio. */
export function SectionCard({ accent, icon, title, badge, ariaLabel, className = '', children }: SectionCardProps) {
  const a = ACCENT[accent];
  return (
    <section
      aria-label={ariaLabel}
      className={`lgg-fade-up h-full flex flex-col justify-between relative overflow-hidden rounded-xl border border-navy-800 bg-navy-900/55 p-4 pt-5 space-y-3.5 shadow-sm ${className}`}
    >
      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${a.bar}`} />
      <div className="space-y-3.5">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border shrink-0 ${a.icon}`}>
            {icon}
          </span>
          <h3 className="text-sm font-black text-slate-100 truncate">{title}</h3>
        </div>
        {badge && (
          <span className={`px-2 py-0.5 rounded-md border text-xs font-bold shrink-0 ${a.badge}`}>{badge}</span>
        )}
      </header>
      {children}
      </div>
    </section>
  );
}

interface ComputedFieldProps {
  accent: StationAccent;
  label: string;
  value: string;
  unit?: string;
  /** 'danger' fuerza tono rojo (valor fuera de rango). */
  tone?: 'normal' | 'danger';
  title?: string;
}

/**
 * Campo calculado (solo lectura): fondo tintado + borde discontinuo + icono de calculadora.
 * Es visualmente distinto de un input editable para que no se confunda con un campo de captura.
 */
export function ComputedField({ accent, label, value, unit, tone = 'normal', title }: ComputedFieldProps) {
  const a = ACCENT[accent];
  const danger = tone === 'danger';
  return (
    <div className="flex flex-col gap-1 min-w-0" title={title}>
      <span
        className={`text-xs font-bold uppercase tracking-wide inline-flex items-center gap-1 ${
          danger ? 'text-red-400' : a.computedLabel
        }`}
      >
        <Calculator size={11} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </span>
      <div
        aria-readonly="true"
        className={`rounded-lg border border-dashed px-3 py-2 min-h-[38px] flex items-baseline justify-end gap-1 select-text ${
          danger ? 'border-red-500/60 bg-red-500/10' : a.computedBox
        }`}
      >
        <span className={`text-base font-black tabular-nums ${danger ? 'text-red-400' : a.computedText}`}>
          {value}
        </span>
        {unit && <span className="text-xs font-semibold text-slate-400">{unit}</span>}
      </div>
    </div>
  );
}
