import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Lock, Wand2 } from 'lucide-react';
import {
  confirmNumericWithSpec,
  getFieldSpec,
  roundHalfUp,
  sanitizeNumericTyping,
  parseScalarState,
  type NumericFieldSpec,
  type PolicyModuleKey,
} from '../../../utils/numericCell';
import type { ValidationAlert } from '../../../types/validation';
import { formatValueForInput, partitionRunAlerts } from './sharedInteractiveHelpers';
import { SiButton } from './stationUi';

interface PolicyNumericFieldProps {
  id: string;
  label: string;
  unit?: string;
  policyModule?: PolicyModuleKey;
  field: string;
  value: unknown;
  onCommit: (nextValue: number | '') => void;
  alerts?: ValidationAlert[];
  step?: number;
  showStepper?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  dynamicMin?: number;
  dynamicMax?: number;
  lockedValue?: number;
  lockReason?: string;
  fixValue?: number;
  fixLabel?: string;
  rejectBetween?: { gt: number; lt: number; message: string };
  allowMinusOneOverride?: boolean;
  helperText?: string;
  compact?: boolean;
  highlightHero?: boolean;
}

export default function PolicyNumericField({
  id,
  label,
  unit,
  policyModule = 'lgg',
  field,
  value,
  onCommit,
  alerts = [],
  step = 0.05,
  showStepper = false,
  readOnly = false,
  disabled = false,
  disabledReason,
  dynamicMin,
  dynamicMax,
  lockedValue,
  lockReason,
  fixValue,
  fixLabel,
  rejectBetween,
  allowMinusOneOverride,
  helperText,
  compact = false,
  highlightHero = false,
}: PolicyNumericFieldProps) {
  const baseSpec = useMemo(() => getFieldSpec(policyModule, field), [policyModule, field]);
  const effectiveSpec = useMemo<NumericFieldSpec | null>(() => {
    if (!baseSpec) return null;
    const min =
      dynamicMin !== undefined
        ? Math.max(baseSpec.min ?? -Infinity, dynamicMin)
        : baseSpec.min;
    const max =
      dynamicMax !== undefined
        ? Math.min(baseSpec.max ?? Infinity, dynamicMax)
        : baseSpec.max;
    const allowMinusOne =
      allowMinusOneOverride !== undefined ? allowMinusOneOverride : baseSpec.allow_minus_one;
    return { ...baseSpec, min, max, allow_minus_one: allowMinusOne };
  }, [baseSpec, dynamicMin, dynamicMax, allowMinusOneOverride]);

  const [draft, setDraft] = useState<string>(() => formatValueForInput(value));
  const [typingHint, setTypingHint] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatValueForInput(value));
      setTypingHint(null);
    }
  }, [value, focused]);

  const scalar = useMemo(() => parseScalarState(draft), [draft]);
  const isNoData = scalar.status === 'NO_DATA';
  const { critical: criticalAlerts, warning: warningAlerts, vacio: vacioAlerts } = useMemo(
    () => partitionRunAlerts(alerts),
    [alerts]
  );
  const primaryAlert = criticalAlerts[0] ?? vacioAlerts[0] ?? warningAlerts[0] ?? null;
  const effectiveReadOnly = readOnly || disabled || lockedValue !== undefined;

  const commitDraft = (rawText: string) => {
    if (!effectiveSpec) {
      onCommit(rawText.trim() === '' ? '' : (Number(rawText) as number));
      return;
    }
    const res = confirmNumericWithSpec(rawText, effectiveSpec);
    if (!res.ok) {
      setTypingHint(res.message || 'Valor fuera de especificación.');
      setDraft(formatValueForInput(value));
      return;
    }
    if (
      rejectBetween &&
      res.status === 'VALID' &&
      res.value !== null &&
      res.value > rejectBetween.gt &&
      res.value < rejectBetween.lt
    ) {
      setTypingHint(rejectBetween.message);
      setDraft(formatValueForInput(value));
      return;
    }
    setTypingHint(null);
    if (res.status === 'EMPTY' || res.value === null) {
      setDraft('');
      onCommit('');
    } else {
      const formatted = String(res.value);
      setDraft(formatted);
      onCommit(res.value);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (effectiveReadOnly) return;
    const nextRaw = e.target.value;
    if (!effectiveSpec) {
      setDraft(nextRaw);
      return;
    }
    const check = sanitizeNumericTyping(nextRaw, effectiveSpec);
    if (!check.accepted) {
      setTypingHint(check.message || 'Entrada no permitida.');
      return;
    }
    setTypingHint(null);
    setDraft(check.value);
  };

  const handleToggleNoData = () => {
    if (effectiveReadOnly || !effectiveSpec?.allow_minus_one) return;
    setTypingHint(null);
    if (isNoData) {
      setDraft('');
      onCommit('');
    } else {
      setDraft('-1');
      onCommit(-1);
    }
  };

  const handleStep = (direction: -1 | 1) => {
    if (effectiveReadOnly || !effectiveSpec) return;
    setTypingHint(null);
    const decimals = effectiveSpec.decimals ?? 2;
    const currentValid =
      scalar.status === 'VALID' && scalar.value !== null ? scalar.value : null;
    const minBound = effectiveSpec.min ?? 0;
    const maxBound = effectiveSpec.max;
    const base = currentValid !== null ? currentValid : minBound;
    let candidate =
      currentValid === null && direction > 0 && effectiveSpec.strict_int
        ? Math.max(1, minBound)
        : currentValid === null && minBound > 0
          ? minBound
          : roundHalfUp(base + direction * step, decimals);

    if (
      rejectBetween &&
      candidate > rejectBetween.gt &&
      candidate < rejectBetween.lt
    ) {
      candidate = direction > 0 ? rejectBetween.lt : rejectBetween.gt;
    }

    if (candidate < minBound) {
      const clampedMin = roundHalfUp(minBound, decimals);
      setDraft(String(clampedMin));
      onCommit(clampedMin);
      return;
    }
    if (maxBound !== undefined && candidate > maxBound) {
      const clampedMax = roundHalfUp(maxBound, decimals);
      setTypingHint(`El máximo permitido aquí es ${clampedMax}.`);
      setDraft(String(clampedMax));
      onCommit(clampedMax);
      return;
    }
    setDraft(String(candidate));
    onCommit(candidate);
  };

  const borderTone =
    criticalAlerts.length > 0 || typingHint
      ? 'border-red-500/80 ring-1 ring-red-500/30'
      : vacioAlerts.length > 0
        ? 'border-violet-500/75 ring-1 ring-violet-500/25'
        : warningAlerts.length > 0
          ? 'border-amber-500/80 ring-1 ring-amber-500/25'
          : isNoData
            ? 'border-slate-500/80'
            : lockedValue !== undefined
              ? 'border-[1.5px] border-dashed'
              : 'border-navy-800 focus-within:border-cyan-500 focus-within:ring-1 focus-within:ring-cyan-500/30';

  const inputSurfaceClass =
    lockedValue !== undefined
      ? 'lgg-computed-cyan'
      : isNoData
        ? 'lgg-input-surface opacity-90'
        : 'lgg-input-surface';

  return (
    <div className={`flex flex-col gap-1 min-w-0 ${disabled ? 'opacity-55' : ''}`}>
      <div className="min-h-[22px] flex items-center justify-between gap-1.5 min-w-0">
        <label
          htmlFor={id}
          className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate flex items-center gap-1"
        >
          <span className="truncate">{label}</span>
          {unit && <span className="font-semibold text-slate-500 normal-case">({unit})</span>}
          {lockedValue !== undefined && <Lock size={11} className="text-cyan-400 shrink-0" />}
        </label>
        {effectiveSpec?.allow_minus_one && !effectiveReadOnly && (
          <SiButton
            size="xs"
            active={isNoData}
            onClick={handleToggleNoData}
            title={isNoData ? 'Quitar Sin Información (-1)' : 'Marcar Sin Información (-1)'}
          />
        )}
      </div>

      <div
        title={disabled ? disabledReason : lockedValue !== undefined ? lockReason : undefined}
        className={`${inputSurfaceClass} ${compact ? 'h-[34px]' : highlightHero ? '' : 'h-[38px]'} flex items-stretch rounded-lg border overflow-hidden transition-colors ${borderTone}`}
      >
        {showStepper && !effectiveReadOnly && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => handleStep(-1)}
            aria-label={`Disminuir ${label}`}
            className={`${compact ? 'px-1.5' : 'px-2'} flex items-center justify-center border-r border-navy-800 text-slate-300 hover:bg-navy-800/80 active:scale-95 transition-colors cursor-pointer shrink-0`}
          >
            <Minus size={13} />
          </button>
        )}

        <input
          id={id}
          type="text"
          tabIndex={lockedValue !== undefined ? -1 : undefined}
          inputMode={effectiveSpec?.strict_int || effectiveSpec?.decimals === 0 ? 'numeric' : 'decimal'}
          readOnly={effectiveReadOnly}
          disabled={disabled}
          value={isNoData && !focused ? 'S/I (-1)' : draft}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            if (!effectiveReadOnly) commitDraft(draft);
          }}
          onChange={handleInputChange}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !effectiveReadOnly) {
              e.currentTarget.blur();
            } else if (e.key === 'Escape') {
              setDraft(formatValueForInput(value));
              setTypingHint(null);
              e.currentTarget.blur();
            } else if (e.key === 'ArrowUp' && showStepper && !effectiveReadOnly) {
              e.preventDefault();
              handleStep(1);
            } else if (e.key === 'ArrowDown' && showStepper && !effectiveReadOnly) {
              e.preventDefault();
              handleStep(-1);
            }
          }}
          onWheel={(e) => e.currentTarget.blur()}
          aria-invalid={criticalAlerts.length > 0 || Boolean(typingHint)}
          aria-describedby={typingHint || primaryAlert ? `${id}-msg` : undefined}
          placeholder={disabled ? 'Bloq.' : isNoData ? '-1' : 'Vacío'}
          className={`w-full min-w-0 bg-transparent ${compact ? 'px-1.5' : 'px-2.5'} font-mono ${
            highlightHero ? 'py-2 text-lg font-black' : compact ? 'py-1 text-sm font-bold leading-none' : 'py-1.5 text-sm font-bold leading-none'
          } tabular-nums text-center text-slate-100 placeholder-slate-500 focus:outline-none ${effectiveReadOnly ? 'cursor-default' : ''}`}
        />

        {showStepper && !effectiveReadOnly && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => handleStep(1)}
            aria-label={`Aumentar ${label}`}
            className={`${compact ? 'px-1.5' : 'px-2'} flex items-center justify-center border-l border-navy-800 text-slate-300 hover:bg-navy-800/80 active:scale-95 transition-colors cursor-pointer shrink-0`}
          >
            <Plus size={13} />
          </button>
        )}
      </div>

      {fixValue !== undefined && fixLabel && (
        <button
          type="button"
          onClick={() => {
            setTypingHint(null);
            onCommit(fixValue);
          }}
          className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-amber-500/15 border border-amber-500/45 text-amber-400 hover:bg-amber-500/25 text-xs font-bold cursor-pointer transition-colors"
        >
          <Wand2 size={11} />
          <span>{fixLabel}</span>
        </button>
      )}

      {typingHint ? (
        <p id={`${id}-msg`} aria-live="polite" className="text-xs font-semibold text-red-500 leading-snug">
          {typingHint}
        </p>
      ) : primaryAlert ? (
        <p
          id={`${id}-msg`}
          aria-live="polite"
          className={`text-xs font-semibold leading-snug ${
            criticalAlerts.length > 0
              ? 'text-red-500'
              : vacioAlerts.length > 0
                ? 'text-violet-400'
                : 'text-amber-500'
          }`}
        >
          {primaryAlert.message}
        </p>
      ) : disabled && disabledReason ? (
        <p className="text-xs text-slate-400 leading-snug">{disabledReason}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-400 leading-snug">{helperText}</p>
      ) : null}
    </div>
  );
}
