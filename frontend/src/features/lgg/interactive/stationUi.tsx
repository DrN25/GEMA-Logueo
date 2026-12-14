import type { CSSProperties, ReactNode } from 'react';
import { CircleDashed } from 'lucide-react';

export type StationAccent = 'cyan' | 'amber' | 'indigo' | 'emerald' | 'slate';

/** Clases estáticas por acento (Tailwind necesita literales para generarlas). */
const ACCENT: Record<
  StationAccent,
  {
    icon: string;
    badge: string;
    borderLeft: string;
    computedBox: string;
    computedText: string;
  }
> = {
  cyan: {
    icon: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25',
    badge: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-400',
    borderLeft: 'border-l-cyan-500',
    computedBox: 'border-cyan-500/45 bg-cyan-500/[0.06]',
    computedText: 'text-cyan-400',
  },
  amber: {
    icon: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    badge: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
    borderLeft: 'border-l-amber-500',
    computedBox: 'border-amber-500/45 bg-amber-500/[0.06]',
    computedText: 'text-amber-400',
  },
  indigo: {
    icon: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
    badge: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-400',
    borderLeft: 'border-l-indigo-500',
    computedBox: 'border-indigo-500/45 bg-indigo-500/[0.06]',
    computedText: 'text-indigo-400',
  },
  emerald: {
    icon: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    badge: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
    borderLeft: 'border-l-emerald-500',
    computedBox: 'border-emerald-500/45 bg-emerald-500/[0.06]',
    computedText: 'text-emerald-400',
  },
  slate: {
    icon: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
    badge: 'border-sky-500/35 bg-sky-500/10 text-sky-400',
    borderLeft: 'border-l-sky-500',
    computedBox: 'border-sky-500/45 bg-sky-500/[0.06]',
    computedText: 'text-sky-400',
  },
};

interface SectionCardProps {
  accent: StationAccent;
  icon: ReactNode;
  title: string;
  subtitle?: string;
  badge?: string;
  headerRight?: ReactNode;
  ariaLabel: string;
  className?: string;
  customStyle?: CSSProperties;
  iconStyle?: CSSProperties;
  badgeStyle?: CSSProperties;
  children: ReactNode;
}

/** Tarjeta unificada estilo GEMA: glass-panel, borde izquierdo de acento (o litológico), cabecera limpia y divisor. */
export function SectionCard({
  accent,
  icon,
  title,
  subtitle,
  badge,
  headerRight,
  ariaLabel,
  className = '',
  customStyle,
  iconStyle,
  badgeStyle,
  children,
}: SectionCardProps) {
  const a = ACCENT[accent];
  const {
    backgroundColor: customTintBg,
    borderLeftColor: customLeftAccent,
    ...restCustomStyle
  } = customStyle || {};

  return (
    <section
      aria-label={ariaLabel}
      style={Object.keys(restCustomStyle).length > 0 ? restCustomStyle : undefined}
      className={`lgg-section-card glass-panel flex flex-col relative overflow-hidden rounded-2xl border border-navy-800 bg-navy-950/25 border-l-4 ${a.borderLeft} p-3.5 sm:p-4 shadow-md ${className}`}
    >
      {customTintBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-colors duration-300"
          style={{ backgroundColor: customTintBg }}
        />
      )}
      {customLeftAccent && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1 transition-colors duration-300"
          style={{ backgroundColor: customLeftAccent }}
        />
      )}
      <div className="relative z-10 space-y-3">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800/80 pb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              style={iconStyle}
              className={`p-1.5 sm:p-2 rounded-lg border shrink-0 ${iconStyle ? '' : a.icon}`}
            >
              {icon}
            </span>
            <div className="min-w-0">
              <h3 className="text-xs font-black text-slate-100 uppercase tracking-widest truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-slate-400 font-medium truncate mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerRight}
            {badge && (
              <span
                style={badgeStyle}
                className={`px-2.5 py-0.5 rounded-md border text-xs font-black tracking-wide shrink-0 ${
                  badgeStyle ? '' : a.badge
                }`}
              >
                {badge}
              </span>
            )}
          </div>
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
  /** 'danger' fuerza tono rojo (valor fuera de rango), 'warning' tono ámbar. */
  tone?: 'normal' | 'warning' | 'danger';
  title?: string;
  boxStyle?: CSSProperties;
  textStyle?: CSSProperties;
  compact?: boolean;
}

/** Campo autocalculado (solo lectura): borde discontinuo tintado, sin etiqueta AUTO. */
export function ComputedField({
  accent,
  label,
  value,
  unit,
  tone = 'normal',
  title,
  boxStyle,
  textStyle,
  compact = false,
}: ComputedFieldProps) {
  const a = ACCENT[accent];
  const danger = tone === 'danger';
  const warning = tone === 'warning';
  const boxCls = danger
    ? 'border-red-500/55 bg-red-500/[0.08]'
    : warning
      ? 'border-amber-500/55 bg-amber-500/[0.08]'
      : boxStyle
        ? ''
        : a.computedBox;
  const txtCls = danger
    ? 'text-red-400'
    : warning
      ? 'text-amber-400'
      : textStyle
        ? ''
        : a.computedText;

  return (
    <div className="flex flex-col gap-1 min-w-0" title={title}>
      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate block">
        {label}
      </span>
      <div
        aria-readonly="true"
        style={danger || warning ? undefined : boxStyle}
        className={`rounded-lg border border-dashed px-2.5 ${
          compact ? 'py-1 min-h-[34px]' : 'py-1.5 min-h-[38px]'
        } flex items-center justify-center gap-1 font-mono select-text cursor-default ${boxCls}`}
      >
        <span
          style={danger || warning ? undefined : textStyle}
          className={`text-sm font-black tabular-nums truncate ${txtCls}`}
        >
          {value}
        </span>
        {unit && <span className="text-xs font-semibold text-slate-400 font-sans shrink-0">{unit}</span>}
      </div>
    </div>
  );
}

interface SiButtonProps {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  title?: string;
  label?: string;
  size?: 'xs' | 'md';
  className?: string;
}

/** Botón uniforme y expresivo para marcar Sin Información (-1). */
export function SiButton({
  active,
  disabled = false,
  onClick,
  title,
  label = 'S/I',
  size = 'md',
  className = '',
}: SiButtonProps) {
  const sizeCls =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-xs rounded-md gap-1'
      : 'px-2.5 py-1.5 text-xs rounded-xl gap-1.5 min-h-[34px]';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      title={
        title ||
        (active
          ? 'Marcado Sin Información (-1). Clic para volver a elegir/editar.'
          : 'Marcar Sin Información (-1) cuando no hay dato o no aplica')
      }
      className={`lgg-si-btn border font-black inline-flex items-center justify-center shrink-0 transition-all active:scale-95 ${sizeCls} ${
        active ? 'active' : ''
      } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      <CircleDashed size={size === 'xs' ? 11 : 13} className="shrink-0" />
      <span>{label}</span>
    </button>
  );
}

/** Etiqueta de sub-bloque interno dentro de cada tarjeta. */
export function SubBlockHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
      <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{title}</span>
      {right}
    </div>
  );
}
