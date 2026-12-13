import type { ReactNode } from 'react';

export type StationAccent = 'cyan' | 'amber' | 'indigo' | 'emerald';

/** Clases estáticas por acento (Tailwind necesita literales para generarlas). */
const ACCENT: Record<
  StationAccent,
  {
    icon: string;
    badge: string;
    borderLeft: string;
    computedBox: string;
    computedText: string;
    computedAutoPill: string;
  }
> = {
  cyan: {
    icon: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25',
    badge: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-400',
    borderLeft: 'border-l-cyan-500',
    computedBox: 'border-cyan-500/40 bg-cyan-500/[0.04]',
    computedText: 'text-cyan-400',
    computedAutoPill: 'bg-cyan-500/15 text-cyan-400',
  },
  amber: {
    icon: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    badge: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
    borderLeft: 'border-l-amber-500',
    computedBox: 'border-amber-500/40 bg-amber-500/[0.04]',
    computedText: 'text-amber-400',
    computedAutoPill: 'bg-amber-500/15 text-amber-400',
  },
  indigo: {
    icon: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
    badge: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-400',
    borderLeft: 'border-l-indigo-500',
    computedBox: 'border-indigo-500/40 bg-indigo-500/[0.04]',
    computedText: 'text-indigo-400',
    computedAutoPill: 'bg-indigo-500/15 text-indigo-400',
  },
  emerald: {
    icon: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    badge: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
    borderLeft: 'border-l-emerald-500',
    computedBox: 'border-emerald-500/40 bg-emerald-500/[0.04]',
    computedText: 'text-emerald-400',
    computedAutoPill: 'bg-emerald-500/15 text-emerald-400',
  },
};

interface SectionCardProps {
  accent: StationAccent;
  icon: ReactNode;
  title: string;
  subtitle?: string;
  badge?: string;
  ariaLabel: string;
  className?: string;
  children: ReactNode;
}

/** Tarjeta unificada estilo Mapeo por Ventana: glass-panel, borde izquierdo de acento, cabecera con subtítulo y divisor. */
export function SectionCard({
  accent,
  icon,
  title,
  subtitle,
  badge,
  ariaLabel,
  className = '',
  children,
}: SectionCardProps) {
  const a = ACCENT[accent];
  return (
    <section
      aria-label={ariaLabel}
      className={`lgg-section-card glass-panel flex flex-col relative overflow-hidden rounded-2xl border border-navy-800 bg-navy-950/25 border-l-4 ${a.borderLeft} p-4 sm:p-5 shadow-lg ${className}`}
    >
      <div className="space-y-4">
        <header className="flex items-center justify-between gap-2.5 border-b border-navy-800/80 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`p-2 rounded-lg border shrink-0 ${a.icon}`}>{icon}</span>
            <div className="min-w-0">
              <h3 className="text-xs font-black text-slate-100 uppercase tracking-widest truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-slate-400 font-medium truncate mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          {badge && (
            <span className={`px-2.5 py-0.5 rounded-md border text-xs font-black tracking-wide shrink-0 ${a.badge}`}>
              {badge}
            </span>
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

/** Campo autocalculado (solo lectura) con el patrón visual de Mapeo: badge AUTO + borde discontinuo. */
export function ComputedField({ accent, label, value, unit, tone = 'normal', title }: ComputedFieldProps) {
  const a = ACCENT[accent];
  const danger = tone === 'danger';
  return (
    <div className="flex flex-col gap-1 min-w-0" title={title}>
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate">
          {label}
        </span>
        <span
          className={`px-1.5 py-0.5 rounded-full text-xs font-black tracking-wider select-none shrink-0 ${
            danger ? 'bg-red-500/15 text-red-400' : a.computedAutoPill
          }`}
        >
          AUTO
        </span>
      </div>
      <div
        aria-readonly="true"
        className={`rounded-lg border border-dashed px-3 py-1.5 min-h-[38px] flex items-center justify-center gap-1 font-mono select-text ${
          danger ? 'border-red-500/50 bg-red-500/[0.06]' : a.computedBox
        }`}
      >
        <span className={`text-sm font-black tabular-nums ${danger ? 'text-red-400' : a.computedText}`}>
          {value}
        </span>
        {unit && <span className="text-xs font-semibold text-slate-400 font-sans">{unit}</span>}
      </div>
    </div>
  );
}

/** Etiqueta de sub-bloque interno dentro de cada tarjeta. */
export function SubBlockHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 pb-1">
      <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{title}</span>
      {right}
    </div>
  );
}
