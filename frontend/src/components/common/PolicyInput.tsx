import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  confirmNumericWithSpec,
  getFieldSpec,
  resolveGridNumericCommit,
  sanitizeNumericTyping,
  sanitizeTextTyping,
  type NumericFieldSpec,
  type PolicyModuleKey,
} from '../../utils/numericCell';

export interface PolicyInputProps {
  id?: string;
  policyModule?: PolicyModuleKey;
  policyField?: string;
  specOverride?: NumericFieldSpec;
  mode?: 'number' | 'text';
  value: unknown;
  onValueChange: (nextVal: any) => void;
  onBlur?: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  'aria-label'?: string;
}

const formatExternalValue = (val: unknown): string => {
  if (val === undefined || val === null || val === '') return '';
  return String(val);
};

/**
 * Input controlado regido por SSOT (`LOGUEO_POLICY.field_specs`).
 * Bloquea al tipear caracteres inválidos, decimales excesivos, signos prohibidos,
 * longitudes mayores al límite o valores fuera de rango, con feedback visual inmediato.
 */
export default function PolicyInput({
  id,
  policyModule,
  policyField,
  specOverride,
  mode,
  value,
  onValueChange,
  onBlur,
  onKeyDown,
  placeholder,
  className = '',
  required,
  readOnly,
  disabled,
  'aria-label': ariaLabel,
}: PolicyInputProps) {
  const resolvedSpec = useMemo<NumericFieldSpec | null>(() => {
    if (specOverride) return specOverride;
    if (policyModule && policyField) {
      return getFieldSpec(policyModule, policyField);
    }
    return null;
  }, [specOverride, policyModule, policyField]);

  const inputModeKind: 'number' | 'text' =
    mode ??
    (resolvedSpec && (resolvedSpec.kind === 'decimal' || resolvedSpec.kind === 'integer' || resolvedSpec.kind === 'catalog_int')
      ? 'number'
      : 'text');

  const [draft, setDraft] = useState<string>(() => formatExternalValue(value));
  const [isFocused, setIsFocused] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isFocused) {
      setDraft(formatExternalValue(value));
    }
  }, [value, isFocused]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const showWarning = (msg: string | null) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setWarning(msg);
    if (msg) {
      timerRef.current = window.setTimeout(() => {
        setWarning(null);
        timerRef.current = null;
      }, 2400);
    }
  };

  const handleChange = (rawNext: string) => {
    if (inputModeKind === 'number' && resolvedSpec) {
      const check = sanitizeNumericTyping(rawNext, resolvedSpec);
      if (!check.accepted) {
        showWarning(check.message || 'Valor inválido.');
        return;
      }
      setDraft(check.value);

      if (check.value === '') {
        showWarning(null);
        onValueChange('');
        return;
      }

      if (check.value === '-' || check.value.endsWith('.')) {
        showWarning(null);
        return;
      }

      const confirm = confirmNumericWithSpec(check.value, resolvedSpec);
      if (confirm.ok && confirm.value !== null) {
        showWarning(null);
        onValueChange(confirm.value);
      } else if (!confirm.ok) {
        showWarning(confirm.message || null);
      }
      return;
    }

    const textCheck = sanitizeTextTyping(rawNext, resolvedSpec);
    if (!textCheck.accepted) {
      showWarning(textCheck.message || 'Texto inválido.');
      return;
    }
    showWarning(textCheck.message || null);
    setDraft(textCheck.value);
    onValueChange(textCheck.value);
  };

  const handleBlurInternal = () => {
    setIsFocused(false);
    if (inputModeKind === 'number' && resolvedSpec) {
      const decision = resolveGridNumericCommit(draft, resolvedSpec, value);
      if (decision.accepted) {
        const nextStr = decision.nextValue === '' ? '' : String(decision.nextValue);
        setDraft(nextStr);
        if (nextStr !== formatExternalValue(value)) {
          onValueChange(decision.nextValue);
        }
      } else {
        setDraft(formatExternalValue(value));
        showWarning(decision.rejectionMessage || 'Valor inválido.');
      }
    } else if (inputModeKind === 'text') {
      const trimmed = draft.trim();
      if (trimmed !== draft) {
        setDraft(trimmed);
        onValueChange(trimmed);
      }
    }
    onBlur?.();
  };

  return (
    <div className="relative w-full">
      <input
        id={id}
        type="text"
        inputMode={inputModeKind === 'number' ? 'decimal' : undefined}
        maxLength={inputModeKind === 'text' ? resolvedSpec?.max_length : undefined}
        aria-label={ariaLabel}
        value={draft}
        required={required}
        readOnly={readOnly}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={() => setIsFocused(true)}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlurInternal}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && inputModeKind === 'number') {
            e.preventDefault();
            e.currentTarget.blur();
          }
          onKeyDown?.(e);
        }}
        onWheel={(e) => e.currentTarget.blur()}
        className={`${className} ${warning ? '!border-rose-500 ring-2 ring-rose-500/30' : ''}`}
      />
      {warning && (
        <div
          data-testid="policy-input-tooltip"
          className="absolute top-full left-0 mt-1 px-2.5 py-1 text-xs font-medium rounded-md shadow-xl whitespace-nowrap max-w-[320px] truncate z-50 pointer-events-none border bg-rose-50 dark:bg-rose-950/95 border-rose-500 text-rose-950 dark:text-rose-100"
        >
          {warning}
        </div>
      )}
    </div>
  );
}
