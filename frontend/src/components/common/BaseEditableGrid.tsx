import React, { memo, useCallback, useMemo, useState, useEffect, useRef } from 'react';
import type { ValidationAlert } from '../../types/validation';
import {
  confirmNumericWithSpec,
  getFieldSpec,
  resolveGridNumericCommit,
  stepToDecimals,
  type NumericFieldSpec,
  type PolicyModuleKey,
} from '../../utils/numericCell';

export interface GridColumn<T> {
  key: keyof T | 'id' | 'accion';
  label: string;
  width: string;
  type: 'text' | 'number' | 'select' | 'readonly';
  options?: string[];
  step?: string;
  min?: number;
  max?: number;
  policyModule?: PolicyModuleKey;
  policyField?: string;
  numericSpec?: NumericFieldSpec;
  isSticky?: boolean;
  stickyLeft?: number;
  isStickyRight?: boolean;
  stickyRight?: number;
  headerBgClass?: string;
  cellClassName?: string;
  renderCell?: (row: T, index: number, isSelected: boolean) => React.ReactNode;
}

interface BaseEditableGridProps<T> {
  data: T[];
  columns: GridColumn<T>[];
  selectedRowIndex: number | null;
  onSelectRow: (index: number) => void;
  onCellChange: (index: number, field: keyof T, value: any) => void;
  alerts: ValidationAlert[];
  idPrefix: string;
  onAddRow?: () => void;
  onDeleteRow?: (index: number) => void;
  getRowKey: (row: T, index: number) => string | number;
  editableFields: (keyof T)[];
  darkMode?: boolean;
  minWidth?: string;
  getAlertRowIndex?: (row: T, displayIndex: number) => number;
}

const EMPTY_ALERTS: ValidationAlert[] = [];

const focusAndCursorAtEnd = (el: HTMLInputElement | HTMLSelectElement) => {
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  el.focus({ preventScroll: true });
  if (el.tagName === 'INPUT') {
    const input = el as HTMLInputElement;
    const len = input.value?.length || 0;
    try {
      input.setSelectionRange(len, len);
    } catch (e) { }
  }
};

function getCellTdStyle(
  colKey: string,
  isSticky: boolean,
  stickyLeft: number | undefined,
  isStickyRight: boolean,
  stickyRight: number | undefined,
  isSelected: boolean,
  rowAlerts: ValidationAlert[],
  alertRowIndex: number,
  idPrefix: string,
  cellClassName?: string
): React.CSSProperties {
  let alert: ValidationAlert | undefined;

  // El motor QA/QC SSOT emite fieldIds con el formato `${idPrefix}-${colKey}-${rowIndex}`
  // (coincide con el id del input). Se conserva el formato legado como fallback.
  const newId = `${idPrefix}-${colKey}-${alertRowIndex}`;
  const legacyId = `${idPrefix}-${alertRowIndex}-${colKey}`;
  if (idPrefix === 'lgg-cell') {
    alert = rowAlerts.find(
      a => a.fieldId === newId || a.fieldId === legacyId || a.field === colKey || a.field === `${colKey}-${alertRowIndex}`
    );
  } else if (idPrefix === 'struct-cell') {
    alert = rowAlerts.find(
      a => a.fieldId === newId || a.fieldId === legacyId || a.field === colKey || a.field === `struct-${colKey}-${alertRowIndex}`
    );
  } else if (idPrefix === 'plt-cell') {
    alert = rowAlerts.find(a => a.fieldId === newId || a.field === `plt-${colKey}-${alertRowIndex}`);
  } else {
    alert = rowAlerts.find(a =>
      a.fieldId === newId ||
      a.field === `${idPrefix}-${colKey}-${alertRowIndex}` ||
      a.field === `${colKey}-${alertRowIndex}`
    );
  }

  const actualStickyRight = isStickyRight || colKey === 'accion';
  const isStickyAny = isSticky || actualStickyRight;
  let borderShadow = 'inset -1px 0 0 0 rgba(255, 255, 255, 0.04), inset 0 -1px 0 0 rgba(255, 255, 255, 0.04)';

  const stickyStyle: React.CSSProperties = {};
  
  if (isSticky) {
    borderShadow = 'inset -1px 0 0 0 rgba(255, 255, 255, 0.08), inset 0 -1px 0 0 rgba(255, 255, 255, 0.04), 1px 0 0 0 rgba(255, 255, 255, 0.08)';
    Object.assign(stickyStyle, { position: 'sticky', left: stickyLeft ?? 0, zIndex: 10 });
  } else if (actualStickyRight) {
    borderShadow = 'inset 1px 0 0 0 rgba(255, 255, 255, 0.08), inset 0 -1px 0 0 rgba(255, 255, 255, 0.04), -1px 0 0 0 rgba(255, 255, 255, 0.08)';
    Object.assign(stickyStyle, { position: 'sticky', right: stickyRight ?? 0, zIndex: 10 });
  }

  let baseBg = isStickyAny ? 'rgb(var(--navy-950))' : undefined;

  if (cellClassName && isStickyAny) {
    if (cellClassName.includes('bg-amber') || cellClassName.includes('bg-yellow')) {
      baseBg = 'linear-gradient(rgba(245, 158, 11, 0.06), rgba(245, 158, 11, 0.06)), rgb(var(--navy-950))';
    } else if (cellClassName.includes('bg-fuchsia') || cellClassName.includes('bg-purple')) {
      baseBg = 'linear-gradient(rgba(217, 70, 239, 0.06), rgba(217, 70, 239, 0.06)), rgb(var(--navy-950))';
    }
  }

  if (isSelected) {
    baseBg = baseBg
      ? `linear-gradient(rgba(6, 182, 212, 0.12), rgba(6, 182, 212, 0.12)), ${baseBg}`
      : 'rgba(6, 182, 212, 0.08)';
  }

  const style: React.CSSProperties = { ...stickyStyle };
  let background: string | undefined;

  if (alert) {
    const isCritical =
      alert.type === 'CRITICA' || alert.type === 'CRITICAL' || alert.type === 'ALERTA';
    const alertColor = isCritical ? 'rgba(239, 68, 68, 0.85)' : 'rgba(245, 158, 11, 0.75)';
    const alertBg = isCritical ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.12)';

    style.outline = `2px solid ${alertColor}`;
    style.outlineOffset = '-2px';
    background = baseBg ? `linear-gradient(${alertBg}, ${alertBg}), ${baseBg}` : alertBg;
  } else if (baseBg) {
    background = baseBg;
  }

  if (borderShadow) style.boxShadow = borderShadow;
  if (background) style.background = background;
  return style;
}

function getHeaderStyle<T>(col: GridColumn<T>): React.CSSProperties {
  const isStickyAny = !!col.isSticky || !!col.isStickyRight || col.key === 'accion';
  const borderShadow = 'inset -1px 0 0 0 rgba(255, 255, 255, 0.08), inset 0 -1px 0 0 rgba(255, 255, 255, 0.08)';

  const style: React.CSSProperties = { boxShadow: borderShadow };

  if (col.isSticky) {
    Object.assign(style, { position: 'sticky', left: col.stickyLeft ?? 0, zIndex: 30 });
  } else if (col.isStickyRight || col.key === 'accion') {
    Object.assign(style, { position: 'sticky', right: col.stickyRight ?? 0, zIndex: 30 });
  }

  if (isStickyAny && !col.headerBgClass) {
    style.backgroundColor = 'rgb(var(--navy-900))';
  }

  return style;
}

interface GridRowProps<T> {
  row: T;
  rowIndex: number;
  totalRows: number;
  columns: GridColumn<T>[];
  isSelected: boolean;
  rowAlerts: ValidationAlert[];
  alertRowIndex: number;
  idPrefix: string;
  editableFields: (keyof T)[];
  onSelect: (index: number) => void;
  onCellChange: (index: number, field: keyof T, value: any) => void;
  onAddRow?: () => void;
}

function GridRowInner<T>({
  row,
  rowIndex,
  totalRows,
  columns,
  isSelected,
  rowAlerts,
  alertRowIndex,
  idPrefix,
  editableFields,
  onSelect,
  onCellChange,
  onAddRow,
}: GridRowProps<T>) {

  const [editing, setEditing] = useState<Record<string, string>>({});
  const editingRef = useRef(editing);
  editingRef.current = editing;
  const baselineRef = useRef<Record<string, unknown>>({});
  const [rejectedHint, setRejectedHint] = useState<{ field: string; message: string } | null>(null);

  useEffect(() => {
    setEditing({});
    baselineRef.current = {};
    setRejectedHint(null);
  }, [isSelected, rowIndex]);

  const getDisplayVal = (field: keyof T): string => {
    const k = String(field);
    if (k in editing) return editing[k];
    const val = row[field];
    return val !== undefined && val !== null ? String(val) : '';
  };

  const resolveNumericSpec = useCallback((colDef: GridColumn<T>): NumericFieldSpec => {
    const colKeyStr = String(colDef.key);
    if (colDef.numericSpec) return colDef.numericSpec;
    if (colDef.policyModule && colDef.policyField) {
      const fromMod = getFieldSpec(colDef.policyModule, colDef.policyField);
      if (fromMod) return fromMod;
    }
    const inferredModule: PolicyModuleKey | null =
      idPrefix === 'lgg-cell' ? 'lgg' : idPrefix === 'struct-cell' ? 'est' : null;
    if (inferredModule) {
      const fromPolicy = getFieldSpec(inferredModule, colKeyStr);
      if (fromPolicy) return fromPolicy;
    }
    return {
      kind: 'decimal',
      decimals: stepToDecimals(colDef.step),
      min: colDef.min,
      max: colDef.max,
      allow_minus_one: colDef.min === undefined || colDef.min <= -1,
    };
  }, [idPrefix]);

  const commitField = useCallback((field: keyof T, domValueOverride?: string) => {
    const k = String(field);
    const strVal = domValueOverride !== undefined
      ? domValueOverride
      : k in editingRef.current
        ? editingRef.current[k]
        : null;

    if (strVal === null) return;

    const colDef = columns.find(c => c.key === field);
    if (colDef?.type === 'number') {
      const spec = resolveNumericSpec(colDef);
      const prevVal = k in baselineRef.current ? baselineRef.current[k] : row[field];
      const decision = resolveGridNumericCommit(strVal, spec, prevVal);
      onCellChange(rowIndex, field, decision.nextValue);
      if (!decision.accepted && decision.rejectionMessage) {
        setRejectedHint({ field: k, message: decision.rejectionMessage });
      } else {
        setRejectedHint(prev => (prev?.field === k ? null : prev));
      }
    } else {
      onCellChange(rowIndex, field, strVal);
    }

    setEditing(prev => {
      if (!(k in prev)) return prev;
      const next = { ...prev };
      delete next[k];
      return next;
    });
    delete baselineRef.current[k];
  }, [rowIndex, row, onCellChange, columns, resolveNumericSpec]);

  const handleKeyDown = useCallback((
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    field: keyof T
  ) => {
    const colIndex = editableFields.indexOf(field);
    if (colIndex === -1) return;

    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) return;

    let targetRow = rowIndex;
    let targetColIndex = colIndex;

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (rowIndex <= 0) return;
      targetRow = rowIndex - 1;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (rowIndex >= totalRows - 1) return;
      targetRow = rowIndex + 1;
    } else if (e.key === 'ArrowLeft') {
      const target = e.target as HTMLInputElement;
      if (e.currentTarget.tagName === 'SELECT' || target.selectionStart === 0) {
        e.preventDefault();
        if (colIndex <= 0) return;
        targetColIndex = colIndex - 1;
      } else {
        return;
      }
    } else if (e.key === 'ArrowRight') {
      const target = e.target as HTMLInputElement;
      if (e.currentTarget.tagName === 'SELECT' || target.selectionEnd === target.value.length) {
        e.preventDefault();
        if (colIndex >= editableFields.length - 1) return;
        targetColIndex = colIndex + 1;
      } else {
        return;
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const currentVal = e.currentTarget.tagName === 'INPUT'
        ? (e.currentTarget as HTMLInputElement).value
        : undefined;
      commitField(field, currentVal);

      if (colIndex === editableFields.length - 1) {
        if (onAddRow) {
          onAddRow();
          setTimeout(() => {
            const firstFieldName = editableFields[0];
            const nextEl = document.getElementById(`${idPrefix}-${totalRows}-${String(firstFieldName)}`);
            if (nextEl) focusAndCursorAtEnd(nextEl as HTMLInputElement);
          }, 100);
        }
        return;
      }
      targetColIndex = colIndex + 1;
      const targetFieldKey = editableFields[targetColIndex];
      const nextId = `${idPrefix}-${targetRow}-${String(targetFieldKey)}`;
      setTimeout(() => {
        const el = document.getElementById(nextId) as HTMLInputElement | null;
        if (el) focusAndCursorAtEnd(el);
      }, 10);
      return;
    }

    const currentDomVal = e.currentTarget.tagName === 'INPUT'
      ? (e.currentTarget as HTMLInputElement).value
      : undefined;
    commitField(field, currentDomVal);

    const targetFieldKey = editableFields[targetColIndex];
    const nextId = `${idPrefix}-${targetRow}-${String(targetFieldKey)}`;
    setTimeout(() => {
      const el = document.getElementById(nextId) as HTMLInputElement | null;
      if (el) focusAndCursorAtEnd(el);
    }, 10);
  }, [editableFields, rowIndex, totalRows, onAddRow, idPrefix, commitField]);

  return (
    <tr
      onClick={() => onSelect(rowIndex)}
      onFocus={() => onSelect(rowIndex)}
      className={`geotech-table-row border-b border-navy-900/60 hover:bg-cyan-500/15 transition-all text-slate-100 font-medium h-8 ${isSelected ? 'bg-cyan-500/5' : ''
        }`}
    >
      {columns.map((col) => {
        const colKeyStr = String(col.key);
        const colIdx = editableFields.indexOf(col.key as keyof T);
        const isStickyAny = !!col.isSticky || !!col.isStickyRight || col.key === 'accion';

        const cellStyle = getCellTdStyle(
          colKeyStr,
          !!col.isSticky, col.stickyLeft,
          !!col.isStickyRight, col.stickyRight,
          isSelected, rowAlerts, alertRowIndex, idPrefix,
          col.cellClassName
        );

        if (col.renderCell) {
          return (
            <td key={colKeyStr} className={`relative ${col.cellClassName || ''}`} style={cellStyle}>
              {col.renderCell(row, rowIndex, isSelected)}
            </td>
          );
        }

        return (
          <td
            key={colKeyStr}
            id={`${idPrefix}-td-${alertRowIndex}-${colKeyStr}`}
            className={`relative ${isStickyAny ? 'text-center' : 'px-1'} ${col.cellClassName || ''}`}
            style={cellStyle}
            onClick={() => {
              if (colIdx !== -1) {
                if (!isSelected) {
                  onSelect(rowIndex);
                }
                setTimeout(() => {
                  const inputId = `${idPrefix}-${alertRowIndex}-${colKeyStr}`;
                  const inputEl = document.getElementById(inputId);
                  if (inputEl) focusAndCursorAtEnd(inputEl as HTMLInputElement);
                }, 40);
              }
            }}
          >
            {col.type === 'readonly' ? (
              <span className="text-slate-400 font-medium select-all block text-center truncate">
                {String(row[col.key as keyof T] ?? '')}
              </span>
            ) : !isSelected ? (
              <span className="text-slate-200 block text-center truncate py-0.5 font-semibold select-all">
                {String(row[col.key as keyof T] ?? '') === '-1' ? '-' : String(row[col.key as keyof T] ?? '')}
              </span>
            ) : col.type === 'select' ? (
              <select
                id={`${idPrefix}-${alertRowIndex}-${colKeyStr}`}
                value={String(row[col.key as keyof T] ?? '')}
                onChange={(e) => onCellChange(rowIndex, col.key as keyof T, e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, col.key as keyof T)}
                className={`w-full bg-transparent border-0 text-center focus:outline-none focus:ring-1 focus:ring-blue-500 rounded py-0.5 ${isSelected ? 'text-cyan-200 font-bold text-xs' : 'text-slate-200 text-xs'
                  }`}
              >
                {(col.options || []).map((opt) => (
                  <option key={opt} value={opt} className="bg-navy-950 text-slate-200 text-xs">{opt === '' ? '—' : opt}</option>
                ))}
              </select>
            ) : (
              <input
                id={`${idPrefix}-${alertRowIndex}-${colKeyStr}`}
                type={col.type}
                step={col.step}
                min={col.min}
                max={col.max}
                title={rejectedHint?.field === colKeyStr ? rejectedHint.message : undefined}
                value={getDisplayVal(col.key as keyof T)}
                onFocus={() => {
                  if (!(colKeyStr in baselineRef.current)) {
                    baselineRef.current[colKeyStr] = row[col.key as keyof T];
                  }
                }}
                onChange={(e) => {
                  const strVal = e.target.value;
                  if (!(colKeyStr in baselineRef.current)) {
                    baselineRef.current[colKeyStr] = row[col.key as keyof T];
                  }
                  setEditing(prev => ({ ...prev, [colKeyStr]: strVal }));
                  setRejectedHint(prev => (prev?.field === colKeyStr ? null : prev));

                  const colDef = columns.find(c => c.key === col.key);
                  if (colDef?.type === 'number') {
                    const trimmed = strVal.trim();
                    if (trimmed === '') {
                      onCellChange(rowIndex, col.key as keyof T, '');
                    } else if (trimmed !== '-' && !trimmed.endsWith('.')) {
                      const spec = resolveNumericSpec(colDef);
                      const check = confirmNumericWithSpec(trimmed, spec);
                      if (check.ok && check.value !== null) {
                        const rawNum = Number(trimmed);
                        onCellChange(rowIndex, col.key as keyof T, Number.isFinite(rawNum) ? rawNum : check.value);
                      }
                    }
                  } else {
                    onCellChange(rowIndex, col.key as keyof T, strVal);
                  }
                }}
                onBlur={(e) => {
                  commitField(col.key as keyof T, e.currentTarget.value);
                }}
                onKeyDown={(e) => handleKeyDown(e, col.key as keyof T)}
                onWheel={col.type === 'number' ? (e) => e.currentTarget.blur() : undefined}
                className={`w-full bg-transparent border-0 text-center font-semibold focus:outline-none focus:ring-1 ${rejectedHint?.field === colKeyStr ? 'focus:ring-rose-500 ring-1 ring-rose-500 text-rose-300' : 'focus:ring-blue-500'} rounded py-0.5 ${isSelected ? 'text-cyan-200 font-bold' : 'text-slate-100'
                  }`}
              />
            )}
          </td>
        );
      })}
    </tr>
  );
}

function areRowPropsEqual<T>(prev: GridRowProps<T>, next: GridRowProps<T>): boolean {
  if (prev.row !== next.row) return false;
  if (prev.isSelected !== next.isSelected) return false;
  if (prev.rowIndex !== next.rowIndex) return false;
  if (prev.totalRows !== next.totalRows) return false;
  if (prev.columns !== next.columns) return false;
  if (prev.rowAlerts === next.rowAlerts) return true;
  if (prev.rowAlerts.length !== next.rowAlerts.length) return false;
  for (let i = 0; i < prev.rowAlerts.length; i++) {
    if (prev.rowAlerts[i].field !== next.rowAlerts[i].field ||
      prev.rowAlerts[i].type !== next.rowAlerts[i].type) return false;
  }
  return true;
}

const GridRow = memo(GridRowInner, areRowPropsEqual) as typeof GridRowInner;

export default function BaseEditableGrid<T>({
  data,
  columns,
  selectedRowIndex,
  onSelectRow,
  onCellChange,
  alerts,
  idPrefix,
  onAddRow,
  getRowKey,
  editableFields,
  minWidth = '2000px',
  getAlertRowIndex
}: BaseEditableGridProps<T>) {

  const [renderLimit, setRenderLimit] = useState(() => {
    const initialLimit = selectedRowIndex !== null ? Math.max(40, selectedRowIndex + 10) : 40;
    return Math.min(data.length, initialLimit);
  });

  useEffect(() => {
    const initialLimit = selectedRowIndex !== null ? Math.max(40, selectedRowIndex + 10) : 40;
    setRenderLimit(Math.min(data.length, initialLimit));
  }, [data]);

  useEffect(() => {
    if (renderLimit < data.length) {
      const timer = setTimeout(() => {
        setRenderLimit(prev => Math.min(data.length, prev + 40));
      }, 20);
      return () => clearTimeout(timer);
    }
  }, [renderLimit, data.length]);

  const visibleData = useMemo(() => {
    return data.slice(0, renderLimit);
  }, [data, renderLimit]);

  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const activeColRef = useRef<{ key: string; startX: number; startWidth: number } | null>(null);

  const handleResizeStart = useCallback((e: React.MouseEvent, colKey: string) => {
    e.preventDefault();
    const thEl = e.currentTarget.parentElement;
    if (!thEl) return;
    const startWidth = thEl.getBoundingClientRect().width;
    activeColRef.current = { key: colKey, startX: e.clientX, startWidth };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!activeColRef.current) return;
      // --- SOLUCIÓN: Capturar la clave de la columna de forma semántica estable ---
      const colKeyCap = activeColRef.current.key;
      const deltaX = moveEvent.clientX - activeColRef.current.startX;
      const newWidth = Math.max(45, activeColRef.current.startWidth + deltaX);
      setColWidths(prev => ({
        ...prev,
        [colKeyCap]: newWidth
      }));
    };

    const handleMouseUp = () => {
      activeColRef.current = null;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, []);

  const alertsByRow = useMemo(() => {
    const map = new Map<number, ValidationAlert[]>();
    for (const alert of alerts) {
      const match = (alert.fieldId ?? alert.field)?.match(/-(\d+)$/);
      if (match) {
        const rowIdx = parseInt(match[1]);
        if (!map.has(rowIdx)) map.set(rowIdx, []);
        map.get(rowIdx)!.push(alert);
      }
    }
    return map;
  }, [alerts]);

  const headerStyles = useMemo(
    () => columns.map(col => getHeaderStyle(col)),
    [columns]
  );

  return (
    <div className="flex-1 overflow-auto border border-navy-800/80 rounded-xl bg-navy-950/65 shadow-2xl relative min-h-[350px]">
      <table className="w-full border-separate text-xs text-left table-fixed" style={{ borderSpacing: 0, minWidth }}>
        <colgroup>
          {columns.map((col) => {
            const customWidth = colWidths[String(col.key)];
            return (
              <col
                key={String(col.key)}
                style={customWidth ? { width: `${customWidth}px` } : undefined}
                className={customWidth ? undefined : col.width}
              />
            );
          })}
        </colgroup>

        <thead className="sticky top-0 z-20 text-slate-400 dark:text-slate-300 font-bold uppercase tracking-wider text-center select-none text-xxs shrink-0">
          <tr>
            {columns.map((col, colIdx) => (
              <th
                key={String(col.key)}
                className={`relative vertical-align-middle ${col.headerBgClass || ''}`}
                style={headerStyles[colIdx]}
              >
                {/* 
                  Contenedor Multilínea Adaptativo:
                  - whitespace-normal & break-words: permite que el texto largo salte de línea.
                  - line-clamp-3: limita el renderizado a un máximo de 3 líneas.
                  - flex & h-12: asegura una altura fija unificada (48px) para que todas las cabeceras estén alineadas verticalmente.
                */}
                <div className="px-1.5 h-12 flex items-center justify-center text-center leading-tight whitespace-normal break-words line-clamp-3">
                  {col.label}
                </div>

                {col.key !== 'accion' && (
                  <div
                    onMouseDown={(e) => handleResizeStart(e, String(col.key))}
                    className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-cyan-500/50 bg-navy-800/40 z-30 transition-colors"
                    title="Arrastrar para ajustar ancho"
                  />
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleData.map((row, rowIndex) => {
            const alertRowIndex = getAlertRowIndex ? getAlertRowIndex(row, rowIndex) : rowIndex;
            const isSelected = selectedRowIndex === rowIndex;
            const rowAlerts = alertsByRow.get(alertRowIndex) ?? EMPTY_ALERTS;

            return (
              <GridRow
                key={getRowKey(row, rowIndex)}
                row={row}
                rowIndex={rowIndex}
                totalRows={data.length}
                columns={columns}
                isSelected={isSelected}
                rowAlerts={rowAlerts}
                alertRowIndex={alertRowIndex}
                idPrefix={idPrefix}
                editableFields={editableFields}
                onSelect={onSelectRow}
                onCellChange={onCellChange}
                onAddRow={onAddRow}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}