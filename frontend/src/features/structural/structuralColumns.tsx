import React from 'react';
import { Trash2, Copy, ShieldAlert } from 'lucide-react';
import type { GridColumn } from '../../components/common/BaseEditableGrid';
import { FormulaTooltipTrigger } from '../../components/common/FormulaTooltip';
import { LITHOLOGY_CATALOG } from '../../utils/catalogData';
import {
  EST_FORMA_LABELS,
  EST_FORMA_OPTIONS,
  EST_RELLENO1_OPTIONS,
  EST_RELLENO2_OPTIONS,
  EST_STRENGTH_OPTIONS,
  EST_STRUCTURE_OPTIONS,
  EST_WATER_OPTIONS,
  EST_WEATHERING_OPTIONS,
  findMatchingLggRunByDepth,
  formatEstFixedDisplay,
  formatEstValueDisplay,
  isBlankValue,
  isNoDataValue,
  normalizeEstStrengthOrKeep,
} from './estUiHelpers';

export interface Discontinuidad {
  id: number;
  de: number | string;
  a: number | string;
  profundidad: number | string;
  litologia: string;
  tipo_estructura: string;
  alfa: number | string;
  beta: number | string;
  dip?: number | string;
  azimuth?: number | string;
  forma: number | string;
  rugosidad: number | string;
  jrc10: number | string;
  abertura: number | string;
  weathering: string;
  espesor: number | string;
  relleno1: string;
  relleno2?: string;
  dureza_pared: string;
  agua: string;
  geotecnico: string;
  comentario?: string;
  corrida: number | string;
  campana?: number | string;
  lito1?: string;
  lito2?: string;
  lito3?: string;
}

export interface Corrida {
  corrida: number;
  de: number;
  a: number;
  lito1: string;
  lito2?: string;
  lito3?: string;
  resistencia: string;
}

export const FORMA_LABELS: Record<number, string> = EST_FORMA_LABELS;

export const getLithologyStyle = (val: string, darkMode: boolean = true) => {
  const code = (val || '').toUpperCase();
  const item = LITHOLOGY_CATALOG[code];
  if (!item) {
    return darkMode
      ? { backgroundColor: 'rgba(168, 85, 247, 0.05)', color: '#cbd5e1' }
      : { backgroundColor: '#f1f5f9', color: '#334155' };
  }
  if (darkMode) {
    const hex = item.bg.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16) || 0;
    const g = parseInt(hex.substring(2, 4), 16) || 0;
    const b = parseInt(hex.substring(4, 6), 16) || 0;
    return {
      backgroundColor: `rgba(${r}, ${g}, ${b}, 0.18)`,
      color: item.bg,
    };
  }
  return { backgroundColor: item.bg, color: item.text };
};

export const getLithologyStyleNullable = (val: string | undefined, darkMode: boolean = true) => {
  if (!val || val === '-1') {
    return darkMode
      ? { backgroundColor: 'rgba(168, 85, 247, 0.05)', color: '#94a3b8' }
      : { backgroundColor: 'rgba(0, 0, 0, 0.02)', color: '#64748b' };
  }
  return getLithologyStyle(val, darkMode);
};

interface GetStructuralColumnsProps {
  darkMode: boolean;
  activeTaladroName: string;
  corridas: Corrida[];
  handleCellChange: (index: number, field: keyof Discontinuidad, value: any) => void;
  deleteRow: (index: number) => void;
  insertDiscontinuidadRow: (index: number) => void;
  handleKeyDown: (
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIndex: number,
    colName: keyof Discontinuidad
  ) => void;
}

function buildSelectOptionsWithCurrent(baseOptions: string[], currentValue: unknown): string[] {
  const cur = currentValue === undefined || currentValue === null ? '' : String(currentValue);
  if (cur !== '' && !baseOptions.includes(cur)) {
    return [cur, ...baseOptions];
  }
  return baseOptions;
}

function optionLabel(opt: string): string {
  if (opt === '') return '—';
  if (opt === '-1') return 'S/D (-1)';
  return opt;
}

function renderCatalogSelectCell(
  row: { disc: Discontinuidad; originalIndex: number },
  field: keyof Discontinuidad,
  value: unknown,
  options: string[],
  isSelected: boolean,
  handleCellChange: GetStructuralColumnsProps['handleCellChange'],
  handleKeyDown: GetStructuralColumnsProps['handleKeyDown'],
  extraSelectClass = ''
) {
  const strVal = value === undefined || value === null ? '' : String(value);
  if (!isSelected) {
    return (
      <span className="text-slate-300 block text-center truncate py-1.5 font-bold">
        {formatEstValueDisplay(strVal)}
      </span>
    );
  }
  const merged = buildSelectOptionsWithCurrent(options, strVal);
  return (
    <select
      id={`struct-cell-${field}-${row.originalIndex}`}
      value={strVal}
      onChange={(e) => handleCellChange(row.originalIndex, field, e.target.value)}
      onKeyDown={(e) => handleKeyDown(e, row.originalIndex, field)}
      className={`w-full bg-transparent border-0 px-2 py-1 text-cyan-200 focus:outline-none cursor-pointer text-center font-bold text-xs ${extraSelectClass}`}
    >
      {merged.map((opt) => (
        <option key={opt || '__empty__'} value={opt} className="bg-navy-950 text-slate-200">
          {optionLabel(opt)}
        </option>
      ))}
    </select>
  );
}

export function getStructuralColumns({
  darkMode,
  activeTaladroName,
  corridas,
  handleCellChange,
  deleteRow,
  insertDiscontinuidadRow,
  handleKeyDown,
}: GetStructuralColumnsProps): GridColumn<{ disc: Discontinuidad; originalIndex: number }>[] {
  return [
    {
      key: 'id' as any,
      label: 'Nro',
      width: 'w-16',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 0,
      renderCell: (row) => (
        <div className="text-center font-bold text-slate-400 py-1.5">{row.disc.id}</div>
      ),
    },
    {
      key: 'taladro' as any,
      label: 'Taladro',
      width: 'w-24',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 64,
      renderCell: () => (
        <div className="text-center text-slate-400 py-1.5 truncate">{activeTaladroName}</div>
      ),
    },
    {
      key: 'de' as any,
      label: 'de: (m)',
      width: 'w-16',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 160,
      renderCell: (row) => (
        <FormulaTooltipTrigger
          formulaId="struct_de_a_heredada"
          params={{ corrida: row.disc.corrida, de: row.disc.de, a: row.disc.a }}
          position="bottom"
        >
          <div className="text-center text-slate-400 py-1.5 font-mono">
            {formatEstFixedDisplay(row.disc.de, 2)}
          </div>
        </FormulaTooltipTrigger>
      ),
    },
    {
      key: 'a' as any,
      label: 'a: (m)',
      width: 'w-16',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 224,
      renderCell: (row) => (
        <FormulaTooltipTrigger
          formulaId="struct_de_a_heredada"
          params={{ corrida: row.disc.corrida, de: row.disc.de, a: row.disc.a }}
          position="bottom"
        >
          <div className="text-center text-slate-400 py-1.5 font-mono">
            {formatEstFixedDisplay(row.disc.a, 2)}
          </div>
        </FormulaTooltipTrigger>
      ),
    },
    {
      key: 'profundidad' as any,
      label: 'Prof.',
      width: 'w-20',
      type: 'number',
      isSticky: true,
      stickyLeft: 288,
      renderCell: (row, _index, isSelected) => {
        const profVal = row.disc.profundidad;
        const profNum = Number(profVal);
        const isOrphan =
          !isBlankValue(profVal) &&
          !isNoDataValue(profVal) &&
          Number.isFinite(profNum) &&
          profNum >= 0 &&
          (isBlankValue(row.disc.corrida) || Number(row.disc.corrida) <= 0);
        if (!isSelected) {
          return (
            <div className="flex items-center justify-center gap-1.5 w-full py-1.5 text-center">
              <span className="text-slate-200 block text-center truncate font-bold select-all">
                {formatEstFixedDisplay(profVal, 2)}
              </span>
              {isOrphan && (
                <span title="Profundidad huérfana: No corresponde a ningún tramo de corrida en LGG">
                  <ShieldAlert size={14} className="text-red-400 shrink-0" />
                </span>
              )}
            </div>
          );
        }
        return (
          <div className="flex items-center gap-1.5 w-full h-full px-1">
            <input
              id={`struct-cell-profundidad-${row.originalIndex}`}
              type="number"
              step="0.01"
              value={profVal ?? ''}
              onChange={(e) => handleCellChange(row.originalIndex, 'profundidad', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'profundidad')}
              className="w-full bg-transparent border-0 text-center font-bold focus:outline-none focus:ring-1 focus:ring-blue-500 rounded py-1 text-cyan-200"
            />
            {isOrphan && (
              <span title="Profundidad huérfana: No corresponde a ningún tramo de corrida en LGG">
                <ShieldAlert size={14} className="text-red-400 shrink-0 animate-pulse" />
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'lito1' as any,
      label: 'Lito 1',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: 'text-purple-300',
      renderCell: (row) => {
        const depthNum = Number(row.disc.profundidad);
        const matchingCorrida =
          !isBlankValue(row.disc.profundidad) && Number.isFinite(depthNum) && depthNum >= 0
            ? findMatchingLggRunByDepth(depthNum, corridas)
            : null;
        const lito1 = (row.disc as any).lito1 ?? row.disc.litologia ?? matchingCorrida?.lito1 ?? '';
        return (
          <FormulaTooltipTrigger
            formulaId="struct_lito_heredada"
            params={{
              corrida: matchingCorrida?.corrida ?? row.disc.corrida,
              lito3: matchingCorrida?.lito3 ?? row.disc.lito3,
              lito1: lito1,
              val: lito1,
            }}
            position="bottom"
          >
            <div
              className="w-full h-full flex items-center justify-center font-bold px-2 select-all text-center rounded py-1"
              style={getLithologyStyleNullable(lito1, darkMode)}
            >
              {formatEstValueDisplay(lito1)}
            </div>
          </FormulaTooltipTrigger>
        );
      },
    },
    {
      key: 'lito2' as any,
      label: 'Lito 2',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: 'text-purple-300',
      renderCell: (row) => {
        const lito2 = (row.disc as any).lito2 ?? '';
        return (
          <div
            className="w-full h-full flex items-center justify-center font-bold px-2 select-all text-center rounded py-1"
            style={getLithologyStyleNullable(lito2, darkMode)}
          >
            {formatEstValueDisplay(lito2)}
          </div>
        );
      },
    },
    {
      key: 'lito3' as any,
      label: 'Lito 3',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: 'text-purple-300',
      renderCell: (row) => {
        const lito3 = (row.disc as any).lito3 ?? '';
        return (
          <div
            className="w-full h-full flex items-center justify-center font-bold px-2 select-all text-center rounded py-1"
            style={getLithologyStyleNullable(lito3, darkMode)}
          >
            {formatEstValueDisplay(lito3)}
          </div>
        );
      },
    },
    {
      key: 'tipo_estructura' as any,
      label: 'Tipo Estructura',
      width: 'w-24',
      type: 'select',
      headerBgClass: 'text-purple-300',
      renderCell: (row, _idx, isSelected) =>
        renderCatalogSelectCell(
          row,
          'tipo_estructura',
          row.disc.tipo_estructura,
          EST_STRUCTURE_OPTIONS,
          isSelected,
          handleCellChange,
          handleKeyDown,
          'select-none'
        ),
    },
    {
      key: 'alfa' as any,
      label: 'Alfa (°)',
      width: 'w-16',
      type: 'number',
      headerBgClass: 'text-purple-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-semibold">
              {formatEstValueDisplay(row.disc.alfa, '°')}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-alfa-${row.originalIndex}`}
            type="number"
            step="1"
            value={row.disc.alfa ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'alfa', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'alfa')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 py-1 font-bold"
          />
        );
      },
    },
    {
      key: 'beta' as any,
      label: 'Beta (°)',
      width: 'w-16',
      type: 'number',
      headerBgClass: 'text-purple-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-semibold">
              {formatEstValueDisplay(row.disc.beta, '°')}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-beta-${row.originalIndex}`}
            type="number"
            step="1"
            value={row.disc.beta ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'beta', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'beta')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 py-1 font-bold"
          />
        );
      },
    },
    {
      key: 'dip' as any,
      label: 'Dip (°)',
      width: 'w-20',
      type: 'number',
      headerBgClass: 'text-purple-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-semibold">
              {formatEstValueDisplay(row.disc.dip, '°')}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-dip-${row.originalIndex}`}
            type="number"
            step="0.01"
            value={row.disc.dip ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'dip', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'dip')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 py-1 font-bold"
          />
        );
      },
    },
    {
      key: 'azimuth' as any,
      label: 'Azimuth (°)',
      width: 'w-24',
      type: 'number',
      headerBgClass: 'text-purple-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-semibold">
              {formatEstValueDisplay(row.disc.azimuth, '°')}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-azimuth-${row.originalIndex}`}
            type="number"
            step="0.01"
            value={row.disc.azimuth ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'azimuth', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'azimuth')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 py-1 font-bold"
          />
        );
      },
    },
    {
      key: 'forma' as any,
      label: 'Forma',
      width: 'w-36',
      type: 'select',
      headerBgClass: 'text-indigo-300',
      renderCell: (row, _idx, isSelected) => {
        const curVal = row.disc.forma;
        const strVal = curVal === undefined || curVal === null ? '' : String(curVal);
        if (!isSelected) {
          const label = isBlankValue(strVal)
            ? '—'
            : isNoDataValue(strVal)
              ? EST_FORMA_LABELS[-1]
              : EST_FORMA_LABELS[Number(strVal)] || strVal;
          return (
            <span className="text-slate-300 block text-center truncate py-1.5 font-semibold">
              {label}
            </span>
          );
        }
        const baseOpts = EST_FORMA_OPTIONS.map((v) => String(v));
        const merged = buildSelectOptionsWithCurrent(baseOpts, strVal);
        return (
          <select
            id={`struct-cell-forma-${row.originalIndex}`}
            value={strVal}
            onChange={(e) => {
              const raw = e.target.value;
              handleCellChange(row.originalIndex, 'forma', raw === '' ? '' : parseInt(raw, 10));
            }}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'forma')}
            className="w-full bg-transparent border-0 px-1 py-1 text-cyan-200 focus:outline-none cursor-pointer text-center font-bold text-xs"
          >
            {merged.map((opt) => {
              const label =
                opt === ''
                  ? '—'
                  : opt === '-1'
                    ? EST_FORMA_LABELS[-1]
                    : EST_FORMA_LABELS[Number(opt)] || opt;
              return (
                <option key={opt || '__empty__'} value={opt} className="bg-navy-950 text-slate-200">
                  {label}
                </option>
              );
            })}
          </select>
        );
      },
    },
    {
      key: 'rugosidad' as any,
      label: 'Rugosidad (ISRM)',
      width: 'w-32',
      type: 'number',
      headerBgClass: 'text-indigo-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-semibold">
              {formatEstValueDisplay(row.disc.rugosidad)}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-rugosidad-${row.originalIndex}`}
            type="number"
            step="1"
            value={row.disc.rugosidad ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'rugosidad', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'rugosidad')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 py-1 font-bold"
          />
        );
      },
    },
    {
      key: 'jrc10' as any,
      label: 'JRC10',
      width: 'w-24',
      type: 'number',
      headerBgClass: 'text-indigo-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-bold">
              {formatEstValueDisplay(row.disc.jrc10)}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-jrc10-${row.originalIndex}`}
            type="number"
            step="1"
            value={row.disc.jrc10 ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'jrc10', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'jrc10')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 font-bold py-1"
          />
        );
      },
    },
    {
      key: 'abertura' as any,
      label: 'Abertura (mm)',
      width: 'w-28',
      type: 'number',
      headerBgClass: 'text-amber-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-semibold">
              {formatEstValueDisplay(row.disc.abertura, ' mm')}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-abertura-${row.originalIndex}`}
            type="number"
            step="0.01"
            value={row.disc.abertura ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'abertura', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'abertura')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 font-bold py-1"
          />
        );
      },
    },
    {
      key: 'weathering' as any,
      label: 'Grado Intemp.',
      width: 'w-36',
      type: 'select',
      headerBgClass: 'text-amber-300',
      renderCell: (row, _idx, isSelected) =>
        renderCatalogSelectCell(
          row,
          'weathering',
          row.disc.weathering,
          EST_WEATHERING_OPTIONS,
          isSelected,
          handleCellChange,
          handleKeyDown
        ),
    },
    {
      key: 'espesor' as any,
      label: 'Espesor (mm)',
      width: 'w-32',
      type: 'number',
      headerBgClass: 'text-amber-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-semibold">
              {formatEstValueDisplay(row.disc.espesor, ' mm')}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-espesor-${row.originalIndex}`}
            type="number"
            step="0.01"
            value={row.disc.espesor ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'espesor', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'espesor')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 py-1 font-bold"
          />
        );
      },
    },
    {
      key: 'relleno1' as any,
      label: 'Relleno 1',
      width: 'w-32',
      type: 'select',
      headerBgClass: 'text-amber-300',
      renderCell: (row, _idx, isSelected) =>
        renderCatalogSelectCell(
          row,
          'relleno1',
          row.disc.relleno1,
          EST_RELLENO1_OPTIONS,
          isSelected,
          handleCellChange,
          handleKeyDown
        ),
    },
    {
      key: 'relleno2' as any,
      label: 'Relleno 2',
      width: 'w-32',
      type: 'select',
      headerBgClass: 'text-amber-300',
      renderCell: (row, _idx, isSelected) =>
        renderCatalogSelectCell(
          row,
          'relleno2',
          row.disc.relleno2,
          EST_RELLENO2_OPTIONS,
          isSelected,
          handleCellChange,
          handleKeyDown
        ),
    },
    {
      key: 'dureza_pared' as any,
      label: 'Dureza pared',
      width: 'w-48',
      type: 'select',
      headerBgClass: 'text-emerald-300',
      renderCell: (row, _idx, isSelected) =>
        renderCatalogSelectCell(
          row,
          'dureza_pared',
          normalizeEstStrengthOrKeep(row.disc.dureza_pared),
          EST_STRENGTH_OPTIONS,
          isSelected,
          handleCellChange,
          handleKeyDown
        ),
    },
    {
      key: 'agua' as any,
      label: 'Presen. Agua',
      width: 'w-44',
      type: 'select',
      headerBgClass: 'text-emerald-300',
      renderCell: (row, _idx, isSelected) =>
        renderCatalogSelectCell(
          row,
          'agua',
          row.disc.agua,
          EST_WATER_OPTIONS,
          isSelected,
          handleCellChange,
          handleKeyDown
        ),
    },
    {
      key: 'geotecnico' as any,
      label: 'Geotécnico',
      width: 'w-36',
      type: 'text',
      headerBgClass: 'text-emerald-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-center truncate py-1.5 font-semibold">
              {formatEstValueDisplay(row.disc.geotecnico)}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-geotecnico-${row.originalIndex}`}
            type="text"
            value={row.disc.geotecnico ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'geotecnico', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'geotecnico')}
            className="w-full bg-transparent border-0 text-center focus:outline-none text-cyan-200 py-1 font-bold"
          />
        );
      },
    },
    {
      key: 'comentario' as any,
      label: 'Comentario',
      width: 'w-56',
      type: 'text',
      headerBgClass: 'text-emerald-300',
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return (
            <span className="text-slate-200 block text-left truncate py-1.5 px-2 font-medium">
              {row.disc.comentario || ''}
            </span>
          );
        }
        return (
          <input
            id={`struct-cell-comentario-${row.originalIndex}`}
            type="text"
            value={row.disc.comentario || ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'comentario', e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, row.originalIndex, 'comentario')}
            className="w-full bg-transparent border-0 text-left focus:outline-none text-cyan-200 py-1 px-2 font-semibold"
          />
        );
      },
    },
    {
      key: 'corrida' as any,
      label: 'Corrida',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: 'text-emerald-300',
      renderCell: (row) => (
        <div className="text-center font-bold text-slate-400 py-1.5">
          {isBlankValue(row.disc.corrida) || Number(row.disc.corrida) <= 0 ? '—' : row.disc.corrida}
        </div>
      ),
    },
    {
      key: 'accion' as any,
      label: 'Acción',
      width: 'w-24',
      type: 'readonly',
      isStickyRight: true,
      stickyRight: 0,
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return null;
        }
        return (
          <div className="flex justify-center items-center gap-1.5 h-full bg-navy-950/95 px-1">
            <button
              onClick={() => insertDiscontinuidadRow(row.originalIndex)}
              className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-300 transition-all duration-150 active:scale-90 flex items-center justify-center shadow-sm cursor-pointer"
              title="Clonar registro estructural"
            >
              <Copy size={13} />
            </button>
            <button
              onClick={() => deleteRow(row.originalIndex)}
              className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-all duration-150 active:scale-90 flex items-center justify-center shadow-sm cursor-pointer"
              title="Eliminar registro estructural"
            >
              <Trash2 size={13} />
            </button>
          </div>
        );
      },
    },
  ];
}
