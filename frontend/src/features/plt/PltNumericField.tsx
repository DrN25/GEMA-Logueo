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

function canPrefixLeadToRange(
  prefix: string,
  min: number | undefined,
  max: number | undefined,
  intDigits: number,
  decDigits: number
): boolean {
  if (min === undefined && max === undefined) return true;
  if (!prefix) return true;

  if (prefix.includes('.')) {
    const [iPart, fPart = ''] = prefix.split('.');
    const minPossible = Number(prefix);
    const rem = Math.max(0, decDigits - fPart.length);
    const maxPossible = Number((prefix.endsWith('.') ? `${iPart}.` : prefix) + '9'.repeat(rem));
    if (!Number.isFinite(minPossible) || !Number.isFinite(maxPossible)) return false;
    return (
      (min === undefined || maxPossible + 1e-6 >= min) &&
      (max === undefined || minPossible - 1e-6 <= max)
    );
  }

  const n = Number(prefix);
  if (!Number.isFinite(n)) return false;
  if (max !== undefined && n > max + 1e-6) return false;

  const maxExtraDigits = Math.max(0, intDigits - prefix.length);
  const decTail = decDigits > 0 ? 1 - Math.pow(10, -decDigits) : 0;
  for (let k = 0; k <= maxExtraDigits; k++) {
    if (k > 0 && prefix === '0') break;
    const factor = 10 ** k;
    const lo = n * factor;
    const hi = lo + (factor - 1) + decTail;
    if (
      (min === undefined || hi + 1e-6 >= min) &&
      (max === undefined || lo - 1e-6 <= max)
    ) {
      return true;
    }
  }
  return false;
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
  const [typingHint, setTypingHint] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  const effectiveMin = min ?? limits.min;
  const effectiveMax = max ?? limits.max;

  useEffect(() => {
    if (!focused) {
      setDraft(formatInitial(value));
      setTypingHint(null);
    }
  }, [value, focused]);

  const commitText = (raw: string) => {
    const trimmed = raw.trim().replace(',', '.');
    if (!trimmed) {
      setTypingHint(null);
      setDraft('');
      if (value !== null && value !== undefined && value !== '') {
        onCommit(null);
      }
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setTypingHint('Formato numérico inválido');
      setDraft(formatInitial(value));
      return;
    }
    const rounded = Number(parsed.toFixed(limits.decDigits));
    if (
      (effectiveMin !== undefined && rounded < effectiveMin - 1e-6) ||
      (effectiveMax !== undefined && rounded > effectiveMax + 1e-6)
    ) {
      setTypingHint(
        effectiveMin !== undefined && effectiveMax !== undefined
          ? `Fuera de corrida (${effectiveMin.toFixed(2)} – ${effectiveMax.toFixed(2)})`
          : effectiveMin !== undefined
          ? `Mín. permitido: ${effectiveMin}`
          : `Máx. permitido: ${effectiveMax}`
      );
      setDraft(formatInitial(value));
      return;
    }
    setTypingHint(null);
    setDraft(String(rounded));
    const prevNum = value === null || value === undefined || value === '' ? null : Number(value);
    if (prevNum !== rounded) {
      onCommit(rounded);
    }
  };

  const applyStep = (delta: number) => {
    if (readOnly || disabled) return;
    setTypingHint(null);
    const curValid = Number(String(draft || value || '').replace(',', '.'));
    const lowerBound = effectiveMin;
    const upperBound = effectiveMax;
    const base = Number.isFinite(curValid) && String(draft || value || '').trim() !== ''
      ? curValid
      : lowerBound !== undefined
      ? lowerBound
      : 0;
    let next = Number((base + delta).toFixed(limits.decDigits));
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

  const outOfRangeMsg = useMemo(() => {
    if (numericCurrent === null) return null;
    if (effectiveMin !== undefined && numericCurrent < effectiveMin) return `Mín. ${effectiveMin}`;
    if (effectiveMax !== undefined && numericCurrent > effectiveMax) return `Máx. ${effectiveMax}`;
    return null;
  }, [numericCurrent, effectiveMin, effectiveMax]);

  const effectiveError = error || typingHint || outOfRangeMsg;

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
        <div className="flex h-4 items-center justify-between gap-1">
          {label && (
            <label
              htmlFor={id}
              className="truncate text-[11px] font-bold leading-none uppercase tracking-wide text-slate-400"
            >
              {label}
            </label>
          )}
          {unit && (
            <span className="shrink-0 font-mono text-[10px] font-bold leading-none text-slate-500">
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
            const rawVal = e.target.value;
            const sanitized = sanitizePltDecimal(
              rawVal,
              limits.intDigits,
              limits.decDigits
            );
            if (!sanitized) {
              setTypingHint(null);
              setDraft('');
              onCommit(null);
              return;
            }
            const isBackspaceOfInvalid =
              rawVal.length < draft.length &&
              draft.startsWith(rawVal) &&
              !canPrefixLeadToRange(
                draft,
                effectiveMin,
                effectiveMax,
                limits.intDigits,
                limits.decDigits
              );
            if (
              !isBackspaceOfInvalid &&
              !canPrefixLeadToRange(
                sanitized,
                effectiveMin,
                effectiveMax,
                limits.intDigits,
                limits.decDigits
              )
            ) {
              setTypingHint(
                effectiveMin !== undefined && effectiveMax !== undefined
                  ? `Permitido: ${effectiveMin.toFixed(2)} – ${effectiveMax.toFixed(2)}`
                  : effectiveMax !== undefined
                  ? `Máx. permitido: ${effectiveMax}`
                  : `Mín. permitido: ${effectiveMin}`
              );
              return;
            }
            if (!sanitized.endsWith('.')) {
              const n = Number(sanitized);
              if (Number.isFinite(n)) {
                const inRange =
                  (effectiveMin === undefined || n >= effectiveMin - 1e-6) &&
                  (effectiveMax === undefined || n <= effectiveMax + 1e-6);
                setDraft(sanitized);
                if (inRange) {
                  setTypingHint(null);
                  onCommit(n);
                } else {
                  setTypingHint(
                    effectiveMin !== undefined && effectiveMax !== undefined
                      ? `Rango: ${effectiveMin.toFixed(2)} – ${effectiveMax.toFixed(2)}`
                      : null
                  );
                }
                return;
              }
            }
            setTypingHint(null);
            setDraft(sanitized);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !readOnly && !disabled) {
              e.currentTarget.blur();
            } else if (e.key === 'Escape') {
              setTypingHint(null);
              setDraft(formatInitial(value));
              e.currentTarget.blur();
            }
          }}
          onWheel={(e) => e.currentTarget.blur()}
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
