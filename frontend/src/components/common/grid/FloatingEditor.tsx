import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  confirmNumericWithSpec,
  resolveGridNumericCommit,
} from '../../../utils/numericCell';
import {
  normalizeSelectOptions,
  resolveNumericSpecForColumn,
  type NavigationDirection,
} from './gridUtils';
import type { FloatingEditorPosition, GridColumn } from './types';

export interface CommitResult {
  nextValue: unknown;
  accepted: boolean;
  rejectionMessage?: string;
}

interface FloatingEditorProps<T> {
  position: FloatingEditorPosition;
  column: GridColumn<T>;
  row: T;
  rowIndex: number;
  idPrefix: string;
  initialDraft?: string | null;
  alertMessage?: string;
  alertSeverity?: string;
  darkMode?: boolean;
  onCommit: (result: CommitResult, navDirection: NavigationDirection | null) => void;
  onCancel: () => void;
}

export function FloatingEditor<T>({
  position,
  column,
  row,
  rowIndex,
  idPrefix,
  initialDraft,
  alertMessage,
  alertSeverity,
  darkMode = true,
  onCommit,
  onCancel,
}: FloatingEditorProps<T>) {
  const baselineValue = useMemo(
    () =>
      column.getValue
        ? column.getValue(row, rowIndex)
        : (row as Record<string, unknown>)[column.key as string],
    [column, row, rowIndex]
  );

  const hasInitialDraft = initialDraft !== undefined && initialDraft !== null;
  const [draft, setDraft] = useState<string>(() => {
    if (hasInitialDraft) return initialDraft;
    if (baselineValue === undefined || baselineValue === null) return '';
    return String(baselineValue);
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const finishedRef = useRef(false);

  const isSelect = column.type === 'select';

  const selectOptions = useMemo(() => {
    if (!isSelect) return [];
    const dynamicOpts = column.getOptions ? column.getOptions(row, rowIndex) : column.options;
    return normalizeSelectOptions(dynamicOpts, draft || baselineValue, column.formatOptionLabel);
  }, [isSelect, column, row, rowIndex, draft, baselineValue]);

  const numericSpec = useMemo(() => {
    if (column.type !== 'number') return null;
    return resolveNumericSpecForColumn(column, idPrefix);
  }, [column, idPrefix]);

  const liveNumericFeedback = useMemo(() => {
    if (column.type !== 'number' || !numericSpec) return null;
    const trimmed = draft.trim();
    if (trimmed === '' || trimmed === '-' || trimmed.endsWith('.')) return null;
    const check = confirmNumericWithSpec(trimmed, numericSpec);
    if (!check.ok) {
      return check.message || 'Valor inválido.';
    }
    return null;
  }, [column.type, numericSpec, draft]);

  useEffect(() => {
    finishedRef.current = false;
    if (isSelect && selectRef.current) {
      selectRef.current.focus({ preventScroll: true });
      return;
    }
    if (inputRef.current) {
      inputRef.current.focus({ preventScroll: true });
      if (column.type !== 'date') {
        if (hasInitialDraft) {
          const len = inputRef.current.value.length;
          try {
            inputRef.current.setSelectionRange(len, len);
          } catch {
            // input types without selectionRange ignore safely
          }
        } else {
          inputRef.current.select();
        }
      }
    }
  }, [isSelect, column.type, hasInitialDraft, rowIndex, column.key]);

  const resolveAndCommit = (navDirection: NavigationDirection | null, rawOverride?: string) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const valueToCommit = rawOverride !== undefined ? rawOverride : draft;

    if (column.type === 'number' && numericSpec) {
      const decision = resolveGridNumericCommit(valueToCommit, numericSpec, baselineValue);
      const formatted =
        decision.accepted && column.formatCommitValue && decision.nextValue !== ''
          ? column.formatCommitValue(String(decision.nextValue), row)
          : decision.nextValue;
      onCommit(
        {
          nextValue: formatted,
          accepted: decision.accepted,
          rejectionMessage: decision.rejectionMessage,
        },
        navDirection
      );
      return;
    }

    const nextValue = column.formatCommitValue
      ? column.formatCommitValue(valueToCommit, row)
      : valueToCommit;
    onCommit({ nextValue, accepted: true }, navDirection);
  };

  const handleCancel = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCancel();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      resolveAndCommit(e.shiftKey ? 'tab-prev' : 'tab-next');
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      resolveAndCommit(e.shiftKey ? 'tab-prev' : 'tab-next');
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleCancel();
      return;
    }
    if (!isSelect && column.type !== 'date') {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        resolveAndCommit('down');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        resolveAndCommit('up');
      }
    }
  };

  const tooltipText = liveNumericFeedback || alertMessage;
  const isCriticalTooltip =
    Boolean(liveNumericFeedback) ||
    alertSeverity === 'CRITICA' ||
    alertSeverity === 'CRITICAL' ||
    alertSeverity === 'ALERTA' ||
    alertSeverity === 'VACIO';

  const borderClass = liveNumericFeedback
    ? 'border-rose-500 ring-2 ring-rose-500/30'
    : isCriticalTooltip && alertMessage
      ? 'border-rose-400 ring-2 ring-rose-400/25'
      : alertMessage
        ? 'border-amber-400 ring-2 ring-amber-400/25'
        : 'border-cyan-400 ring-2 ring-cyan-400/25';

  const surfaceClass = darkMode
    ? 'bg-[#0b1629] text-[#f1f5f9]'
    : 'bg-[#ffffff] text-[#0f172a]';

  const optionStyle: React.CSSProperties = {
    backgroundColor: darkMode ? '#0b1629' : '#ffffff',
    color: darkMode ? '#f1f5f9' : '#0f172a',
  };

  return (
    <div
      data-testid="floating-editor-wrapper"
      style={{
        position: 'absolute',
        top: `${position.top}px`,
        left: `${position.left}px`,
        width: `${Math.max(position.width, 64)}px`,
        height: `${position.height}px`,
        zIndex: 45,
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {isSelect ? (
        <select
          ref={selectRef}
          data-testid="floating-select"
          aria-label={column.label}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => resolveAndCommit(null)}
          onKeyDown={handleKeyDown}
          className={`w-full h-full px-1.5 text-center text-xs font-bold rounded-sm border-2 ${borderClass} ${surfaceClass} shadow-xl outline-none cursor-pointer`}
        >
          {selectOptions.map((opt) => (
            <option
              key={opt.value || '__empty__'}
              value={opt.value}
              style={optionStyle}
              className={darkMode ? 'bg-[#0b1629] text-[#f1f5f9]' : 'bg-[#ffffff] text-[#0f172a]'}
            >
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          ref={inputRef}
          data-testid="floating-input"
          aria-label={column.label}
          type={column.type === 'date' ? 'date' : 'text'}
          inputMode={column.type === 'number' ? 'decimal' : undefined}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => resolveAndCommit(null)}
          onKeyDown={handleKeyDown}
          onWheel={column.type === 'number' ? (e) => e.currentTarget.blur() : undefined}
          className={`w-full h-full px-2 text-center text-xs font-bold rounded-sm border-2 ${borderClass} ${surfaceClass} shadow-xl outline-none`}
        />
      )}

      {tooltipText && (
        <div
          data-testid="floating-editor-tooltip"
          className={`absolute top-full left-0 mt-1 px-2.5 py-1 text-xs font-medium rounded-md shadow-2xl whitespace-nowrap max-w-[340px] truncate z-50 pointer-events-none border ${
            isCriticalTooltip
              ? 'bg-rose-950/95 border-rose-500 text-rose-100'
              : 'bg-amber-950/95 border-amber-500 text-amber-100'
          }`}
        >
          {tooltipText}
        </div>
      )}
    </div>
  );
}
