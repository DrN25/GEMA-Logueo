import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Ban } from 'lucide-react';
import {
  confirmNumericWithSpec,
  getFieldSpec,
  roundHalfUp,
  sanitizeNumericTyping,
  parseScalarState,
} from '../../../utils/numericCell';
import type { ValidationAlert } from '../../../types/validation';
import { formatValueForInput, isBlockingSeverity } from './interactiveHelpers';

interface PolicyNumericFieldProps {
  id: string;
  label: string;
  unit?: string;
  field: string;
  value: unknown;
  onCommit: (nextValue: number | '') => void;
  alerts?: ValidationAlert[];
  step?: number;
  showStepper?: boolean;
  readOnly?: boolean;
  helperText?: string;
  compact?: boolean;
}

export default function PolicyNumericField({
  id,
  label,
  unit,
  field,
  value,
  onCommit,
  alerts = [],
  step = 0.05,
  showStepper = false,
  readOnly = false,
  helperText,
  compact = false,
}: PolicyNumericFieldProps) {
  const spec = useMemo(() => getFieldSpec('lgg', field), [field]);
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
  const blockingAlerts = alerts.filter((a) => isBlockingSeverity(a.type));
  const warningAlerts = alerts.filter((a) => !isBlockingSeverity(a.type));
  const primaryAlert = blockingAlerts[0] ?? warningAlerts[0] ?? null;

  const commitDraft = (rawText: string) => {
    if (!spec) {
      onCommit(rawText.trim() === '' ? '' : (Number(rawText) as number));
      return;
    }
    const res = confirmNumericWithSpec(rawText, spec);
    if (!res.ok) {
      setTypingHint(res.message || 'Valor fuera de especificación.');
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
    const nextRaw = e.target.value;
    if (!spec) {
      setDraft(nextRaw);
      return;
    }
    const check = sanitizeNumericTyping(nextRaw, spec);
    if (!check.accepted) {
      setTypingHint(check.message || 'Entrada no permitida.');
      return;
    }
    setTypingHint(null);
    setDraft(check.value);
  };

  const handleToggleNoData = () => {
    if (readOnly || !spec?.allow_minus_one) return;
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
    if (readOnly || !spec) return;
    setTypingHint(null);
    const decimals = spec.decimals ?? 2;
    const currentValid =
      scalar.status === 'VALID' && scalar.value !== null ? scalar.value : null;
    const base = currentValid !== null ? currentValid : 0;
    const candidate =
      currentValid === null && direction > 0 && spec.strict_int
        ? 1
        : roundHalfUp(base + direction * step, decimals);

    const minBound = spec.min ?? 0;
    if (candidate < minBound) {
      setDraft(String(minBound));
      onCommit(minBound);
      return;
    }
    if (spec.max !== undefined && candidate > spec.max) {
      setTypingHint(`El máximo permitido es ${spec.max}.`);
      return;
    }
    setDraft(String(candidate));
    onCommit(candidate);
  };

  const borderTone = blockingAlerts.length > 0 || typingHint
    ? 'border-red-500/80 ring-1 ring-red-500/30'
    : warningAlerts.length > 0
      ? 'border-amber-500/80 ring-1 ring-amber-500/25'
      : isNoData
        ? 'border-slate-500/70'
        : 'border-navy-700 focus-within:border-cyan-500 focus-within:ring-1 focus-within:ring-cyan-500/30';

  return (
    <div className="flex flex-col gap-1 min-w-0">
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <label
          htmlFor={id}
          className="text-xs font-bold text-slate-300 uppercase tracking-wide truncate"
        >
          {label}
          {unit && <span className="ml-1 font-semibold text-slate-400 normal-case">({unit})</span>}
        </label>
        {spec?.allow_minus_one && !readOnly && (
          <button
            type="button"
            onClick={handleToggleNoData}
            aria-pressed={isNoData}
            title={isNoData ? 'Quitar marcador Sin Información (-1)' : 'Marcar Sin Información (-1)'}
            className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold border transition-colors cursor-pointer ${
              isNoData
                ? 'bg-[#475569] text-white border-[#334155]'
                : 'bg-navy-900/70 text-slate-400 border-navy-700 hover:border-slate-500 hover:text-slate-200'
            }`}
          >
            <Ban size={11} />
            <span>S/I</span>
          </button>
        )}
      </div>

      <div
        className={`flex items-stretch rounded-lg border bg-navy-950/75 overflow-hidden transition-colors ${borderTone}`}
      >
        {showStepper && !readOnly && (
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label={`Disminuir ${label}`}
            className="px-2.5 flex items-center justify-center border-r border-navy-800 text-slate-300 hover:bg-navy-800/80 active:scale-95 transition-colors cursor-pointer shrink-0"
          >
            <Minus size={13} />
          </button>
        )}

        <input
          id={id}
          type="text"
          inputMode={spec?.strict_int || spec?.decimals === 0 ? 'numeric' : 'decimal'}
          readOnly={readOnly}
          value={draft}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            if (!readOnly) commitDraft(draft);
          }}
          onChange={handleInputChange}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !readOnly) {
              e.currentTarget.blur();
            } else if (e.key === 'Escape') {
              setDraft(formatValueForInput(value));
              setTypingHint(null);
              e.currentTarget.blur();
            }
          }}
          onWheel={(e) => e.currentTarget.blur()}
          aria-invalid={blockingAlerts.length > 0 || Boolean(typingHint)}
          aria-describedby={typingHint || primaryAlert ? `${id}-msg` : undefined}
          placeholder={isNoData ? '-1' : 'Vacío'}
          className={`w-full min-w-0 bg-transparent px-2.5 ${
            compact ? 'py-1.5 text-sm' : 'py-2 text-sm'
          } font-bold tabular-nums text-slate-100 placeholder-slate-500 focus:outline-none ${
            showStepper ? 'text-center' : 'text-left'
          } ${readOnly ? 'opacity-80 cursor-default' : ''}`}
        />

        {showStepper && !readOnly && (
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label={`Aumentar ${label}`}
            className="px-2.5 flex items-center justify-center border-l border-navy-800 text-slate-300 hover:bg-navy-800/80 active:scale-95 transition-colors cursor-pointer shrink-0"
          >
            <Plus size={13} />
          </button>
        )}
      </div>

      {typingHint ? (
        <p id={`${id}-msg`} aria-live="polite" className="text-xs font-semibold text-red-500 leading-snug">
          {typingHint}
        </p>
      ) : primaryAlert ? (
        <p
          id={`${id}-msg`}
          aria-live="polite"
          className={`text-xs font-semibold leading-snug ${
            blockingAlerts.length > 0 ? 'text-red-500' : 'text-amber-500'
          }`}
        >
          {primaryAlert.message}
        </p>
      ) : helperText ? (
        <p className="text-xs text-slate-400 leading-snug">{helperText}</p>
      ) : null}
    </div>
  );
}
