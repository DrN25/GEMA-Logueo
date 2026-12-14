import type { CSSProperties, ReactNode } from 'react';
import { CircleDashed } from 'lucide-react';

export type StationAccent = 'cyan' | 'amber' | 'indigo' | 'emerald' | 'teal' | 'slate';

const ACCENT_HEX: Record<StationAccent, string> = {
  cyan: '#06b6d4',
  amber: '#f59e0b',
  indigo: '#6366f1',
  emerald: '#10b981',
  teal: '#02a49d',
  slate: '#0ea5e9',
};

/** Clases estáticas por acento (Tailwind necesita literales para generarlas). */
const ACCENT: Record<
  StationAccent,
  {
    icon: string;
    badge: string;
    borderLeft: string;
    computedCls: string;
  }
> = {
  cyan: {
    icon: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/35',
    badge: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-400',
    borderLeft: 'border-l-cyan-500',
    computedCls: 'lgg-computed-cyan',
  },
  amber: {
    icon: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
    badge: 'border-amber-500/45 bg-amber-500/15 text-amber-400',
    borderLeft: 'border-l-amber-500',
    computedCls: 'lgg-computed-amber',
  },
  indigo: {
    icon: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/35',
    badge: 'border-indigo-500/45 bg-indigo-500/15 text-indigo-400',
    borderLeft: 'border-l-indigo-500',
    computedCls: 'lgg-computed-indigo',
  },
  emerald: {
    icon: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
    badge: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-400',
    borderLeft: 'border-l-emerald-500',
    computedCls: 'lgg-computed-emerald',
  },
  teal: {
    icon: 'bg-teal-500/15 text-teal-400 border-teal-500/35',
    badge: 'border-teal-500/45 bg-teal-500/15 text-teal-400',
    borderLeft: 'border-l-teal-500',
    computedCls: 'lgg-computed-cyan',
  },
  slate: {
    icon: 'bg-sky-500/15 text-sky-400 border-sky-500/35',
    badge: 'border-sky-500/45 bg-sky-500/15 text-sky-400',
    borderLeft: 'border-l-sky-500',
    computedCls: 'lgg-computed-slate',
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
      className={`lgg-section-card glass-panel flex flex-col relative rounded-2xl border border-navy-800 bg-navy-950/25 border-l-4 ${a.borderLeft} p-3.5 sm:p-4 shadow-md ${className}`}
    >
      {customTintBg && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl transition-colors duration-300"
          style={{ backgroundColor: customTintBg }}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1 rounded-l-2xl transition-colors duration-300"
        style={{ backgroundColor: customLeftAccent || ACCENT_HEX[accent] }}
      />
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

export type ComputedTone = 'normal' | 'excellent' | 'good' | 'warning' | 'orange' | 'danger';

interface ComputedFieldProps {
  accent: StationAccent;
  label: string;
  value: string;
  unit?: string;
  /** Tono semántico para colorear según estado geotécnico o límite físico. */
  tone?: ComputedTone;
  title?: string;
  boxStyle?: CSSProperties;
  textStyle?: CSSProperties;
  compact?: boolean;
}

const TONE_CLASS: Record<Exclude<ComputedTone, 'normal'>, string> = {
  excellent: 'lgg-computed-emerald',
  good: 'lgg-computed-cyan',
  warning: 'lgg-computed-amber',
  orange: 'lgg-computed-orange',
  danger: 'lgg-computed-red',
};

/** Campo autocalculado (solo lectura): fondo semántico vívido, borde discontinuo y altura alineada al input. */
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
  const hasSemanticTone = tone !== 'normal';
  const surfaceCls = hasSemanticTone
    ? TONE_CLASS[tone]
    : boxStyle
      ? ''
      : a.computedCls;

  return (
    <div className="flex flex-col gap-1 min-w-0" title={title}>
      <span className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider truncate flex items-center">
        {label}
      </span>
      <div
        aria-readonly="true"
        style={hasSemanticTone ? undefined : boxStyle}
        className={`rounded-lg border-[1.5px] border-dashed px-2 ${
          compact ? 'h-[34px]' : 'h-[38px]'
        } flex items-center justify-center gap-1 font-mono select-text cursor-default transition-colors ${surfaceCls}`}
      >
        <span
          style={hasSemanticTone ? undefined : textStyle}
          className="text-sm font-black tabular-nums truncate"
        >
          {value}
        </span>
        {unit && <span className="text-xs font-bold opacity-80 font-sans shrink-0">{unit}</span>}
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
  tabIndex?: number;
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
  tabIndex,
  className = '',
}: SiButtonProps) {
  const sizeCls =
    size === 'xs'
      ? 'h-[22px] px-1.5 text-xs rounded-md gap-1 leading-none'
      : 'px-2.5 py-1.5 text-xs rounded-xl gap-1.5 min-h-[34px]';
  return (
    <button
      type="button"
      tabIndex={tabIndex ?? (size === 'xs' ? -1 : 0)}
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
