import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { getPltFieldLimits, sanitizePltDecimal } from './pltFormulas';

export type PltNumericAccent = 'slate' | 'sky' | 'cyan' | 'emerald' | 'amber' | 'rose';

interface PltNumericFieldProps {
  id?: string;
  field: string;
  label?: string;
  unit?: string;
  value: unknown;
  onCommit: (next: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  showStepper?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  compact?: boolean;
  placeholder?: string;
  hint?: string;
  error?: string | null;
  warning?: string | null;
  accent?: PltNumericAccent;
  align?: 'left' | 'right' | 'center';
}

function formatInitial(v: unknown): string {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || v === -1) return '';
    return String(v);
  }
  const s = String(v).trim();
  return s === '-1' ? '' : s;
}

export default function PltNumericField({
  id,
  field,
  label,
  unit,
  value,
  onCommit,
  min,
  max,
  step = 0.5,
  showStepper = false,
  readOnly = false,
  disabled = false,
  compact = false,
  placeholder = '—',
  hint,
  error,
  warning,
  accent = 'slate',
  align = 'right',
}: PltNumericFieldProps) {
  const limits = useMemo(() => getPltFieldLimits(field), [field]);
  const [draft, setDraft] = useState<string>(() => formatInitial(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatInitial(value));
    }
  }, [value, focused]);

  const commitText = (raw: string) => {
    const trimmed = raw.trim().replace(',', '.');
    if (!trimmed) {
      setDraft('');
      onCommit(null);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setDraft(formatInitial(value));
      return;
    }
    const rounded = Number(parsed.toFixed(limits.decDigits));
    setDraft(String(rounded));
    onCommit(rounded);
  };

  const applyStep = (delta: number) => {
    if (readOnly || disabled) return;
    const base = Number(String(draft || value || '0').replace(',', '.'));
    const cur = Number.isFinite(base) ? base : 0;
    let next = Number((cur + delta).toFixed(limits.decDigits));
    const lowerBound = min ?? limits.min;
    const upperBound = max ?? limits.max;
    if (lowerBound !== undefined && next < lowerBound) next = lowerBound;
    if (upperBound !== undefined && next > upperBound) next = upperBound;
    const nextStr = sanitizePltDecimal(String(next), limits.intDigits, limits.decDigits);
    const committed = nextStr ? Number(nextStr) : null;
    setDraft(committed !== null ? String(committed) : '');
    onCommit(committed);
  };

  const numericCurrent = useMemo(() => {
    const s = draft.trim().replace(',', '.');
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }, [draft]);

  const effectiveMin = min ?? limits.min;
  const effectiveMax = max ?? limits.max;

  const outOfRangeMsg = useMemo(() => {
    if (numericCurrent === null) return null;
    if (effectiveMin !== undefined && numericCurrent < effectiveMin) return `Mín. ${effectiveMin}`;
    if (effectiveMax !== undefined && numericCurrent > effectiveMax) return `Máx. ${effectiveMax}`;
    return null;
  }, [numericCurrent, effectiveMin, effectiveMax]);

  const effectiveError = error || outOfRangeMsg;

  const borderCls = effectiveError
    ? '!border-rose-500/80 ring-1 ring-rose-500/30'
    : warning
    ? '!border-amber-500/80 ring-1 ring-amber-500/25'
    : accent === 'rose'
    ? 'focus-within:!border-rose-500'
    : accent === 'amber'
    ? 'focus-within:!border-amber-500'
    : accent === 'sky'
    ? 'focus-within:!border-sky-500'
    : accent === 'cyan'
    ? 'focus-within:!border-cyan-500'
    : accent === 'emerald'
    ? 'focus-within:!border-emerald-500'
    : 'focus-within:!border-cyan-500';

  const alignCls =
    align === 'center' ? 'text-center' : align === 'left' ? 'text-left' : 'text-right';

  return (
    <div className="min-w-0 space-y-1">
      {(label || unit) && (
        <div className="flex items-center justify-between gap-1">
          {label && (
            <label
              htmlFor={id}
              className="truncate text-[11px] font-bold uppercase tracking-wide text-slate-400"
            >
              {label}
            </label>
          )}
          {unit && (
            <span className="shrink-0 font-mono text-[10px] font-bold text-slate-500">
              {unit}
            </span>
          )}
        </div>
      )}

      <div
        className={`plt-input-surface flex items-stretch overflow-hidden rounded-lg border transition-colors ${borderCls} ${
          disabled ? 'opacity-50' : ''
        }`}
      >
        {showStepper && !readOnly && (
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={() => applyStep(-step)}
            aria-label={`Disminuir ${label || field}`}
            className="flex shrink-0 items-center justify-center border-r border-navy-800 px-2 text-slate-400 transition-colors hover:bg-navy-800/50 hover:text-slate-100 disabled:pointer-events-none cursor-pointer"
          >
            <Minus size={12} />
          </button>
        )}

        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          readOnly={readOnly}
          disabled={disabled}
          value={draft}
          placeholder={placeholder}
          title={hint || `${limits.intDigits} ent. · máx. ${limits.decDigits} dec.`}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            const sanitized = sanitizePltDecimal(
              e.target.value,
              limits.intDigits,
              limits.decDigits
            );
            setDraft(sanitized);
            if (!sanitized) {
              onCommit(null);
            } else if (!sanitized.endsWith('.')) {
              const n = Number(sanitized);
              if (Number.isFinite(n)) onCommit(n);
            }
          }}
          onBlur={() => {
            setFocused(false);
            commitText(draft);
          }}
          className={`min-w-0 w-full bg-transparent font-mono font-semibold placeholder:font-sans placeholder:font-normal placeholder:normal-case focus:outline-none ${alignCls} ${
            compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-xs'
          }`}
        />

        {showStepper && !readOnly && (
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={() => applyStep(step)}
            aria-label={`Aumentar ${label || field}`}
            className="flex shrink-0 items-center justify-center border-l border-navy-800 px-2 text-slate-400 transition-colors hover:bg-navy-800/50 hover:text-slate-100 disabled:pointer-events-none cursor-pointer"
          >
            <Plus size={12} />
          </button>
        )}
      </div>

      {(effectiveError || warning) && (
        <p
          className={`text-[10px] font-semibold leading-tight ${
            effectiveError
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        >
          {effectiveError || warning}
        </p>
      )}
    </div>
  );
}
