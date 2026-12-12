import type React from 'react';
import type { NumericFieldSpec, PolicyModuleKey } from '../../../utils/numericCell';

export type GridColumnType = 'text' | 'number' | 'date' | 'select' | 'readonly';

export interface SelectOptionItem {
  value: string;
  label: string;
}

export interface GridColumn<T> {
  key: keyof T | string;
  label: string;
  width: string;
  widthPx?: number;
  minWidth?: number;
  maxWidth?: number;
  type: GridColumnType;
  options?: Array<string | SelectOptionItem>;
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
  /** Read raw value from row for editing (essential for wrapped rows like { disc, originalIndex }). */
  getValue?: (row: T, index: number) => unknown;
  /** Lightweight display node for non-editing cells without mounting inputs/selects. */
  getDisplayValue?: (row: T, index: number) => React.ReactNode;
  /** Dynamic per-cell inline style (e.g. lithology / ISRM color badges). */
  getCellStyle?: (row: T, index: number) => React.CSSProperties | undefined;
  /** Dynamic catalog options evaluated when FloatingEditor opens on a row. */
  getOptions?: (row: T, index: number) => Array<string | SelectOptionItem>;
  /** Transform raw string value on editor commit before calling onCellChange. */
  formatCommitValue?: (raw: string, row: T) => unknown;
  /** Format option labels shown in FloatingEditor selects. */
  formatOptionLabel?: (optValue: string) => string;
  /** Readonly/action renderer (never used to mount editable row inputs/selects). */
  renderCell?: (row: T, index: number, isSelected: boolean) => React.ReactNode;
}

export interface CellCoordinate {
  rowIdx: number;
  colKey: string;
}

export interface FloatingEditorPosition {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface FocusCellEventDetail {
  idPrefix: string;
  rowIndex: number;
  colKey: string;
  openEditor?: boolean;
}

export const FOCUS_GRID_CELL_EVENT = 'gema:focus-grid-cell';

export function dispatchFocusGridCell(detail: FocusCellEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<FocusCellEventDetail>(FOCUS_GRID_CELL_EVENT, { detail }));
}
