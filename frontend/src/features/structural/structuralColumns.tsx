import { Trash2, Copy, ShieldAlert } from 'lucide-react';
import type { GridColumn } from '../../components/common/BaseEditableGrid';
import { GRID_HEADER_TONE } from '../../components/common/grid/gridTheme';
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
  darkMode?: boolean;
  activeTaladroName?: string;
  corridas?: Corrida[];
  deleteRow?: (index: number) => void;
  insertDiscontinuidadRow?: (index: number) => void;
}

function formatFormaDisplay(val: unknown): string {
  const strVal = val === undefined || val === null ? '' : String(val);
  if (isBlankValue(strVal)) return '—';
  if (isNoDataValue(strVal)) return EST_FORMA_LABELS[-1];
  return EST_FORMA_LABELS[Number(strVal)] || strVal;
}

export function getStructuralColumns({
  darkMode = true,
  activeTaladroName = '',
  corridas = [],
  deleteRow = () => {},
  insertDiscontinuidadRow = () => {},
}: GetStructuralColumnsProps): GridColumn<{ disc: Discontinuidad; originalIndex: number }>[] {
  return [
    {
      key: 'id',
      label: 'Nro',
      width: 'w-16',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 0,
      headerBgClass: GRID_HEADER_TONE.sticky,
      getValue: (row) => row.disc.id,
      renderCell: (row) => (
        <div className="text-center font-bold text-slate-400 py-1.5">{row.disc.id}</div>
      ),
    },
    {
      key: 'taladro',
      label: 'Taladro',
      width: 'w-24',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 64,
      headerBgClass: GRID_HEADER_TONE.sticky,
      getValue: () => activeTaladroName,
      renderCell: () => (
        <div className="text-center text-slate-400 py-1.5 truncate">{activeTaladroName}</div>
      ),
    },
    {
      key: 'de',
      label: 'de: (m)',
      width: 'w-16',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 160,
      headerBgClass: GRID_HEADER_TONE.sticky,
      getValue: (row) => row.disc.de,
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
      key: 'a',
      label: 'a: (m)',
      width: 'w-16',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 224,
      headerBgClass: GRID_HEADER_TONE.sticky,
      getValue: (row) => row.disc.a,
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
      key: 'profundidad',
      label: 'Prof.',
      width: 'w-20',
      type: 'number',
      step: '0.01',
      policyModule: 'est',
      policyField: 'profundidad',
      isSticky: true,
      stickyLeft: 288,
      headerBgClass: GRID_HEADER_TONE.sticky,
      getValue: (row) => row.disc.profundidad,
      getDisplayValue: (row) => {
        const profVal = row.disc.profundidad;
        const profNum = Number(profVal);
        const isOrphan =
          !isBlankValue(profVal) &&
          !isNoDataValue(profVal) &&
          Number.isFinite(profNum) &&
          profNum >= 0 &&
          (isBlankValue(row.disc.corrida) || Number(row.disc.corrida) <= 0);
        return (
          <div className="flex items-center justify-center gap-1 w-full">
            <span className="truncate font-bold">{formatEstFixedDisplay(profVal, 2)}</span>
            {isOrphan && (
              <span title="Profundidad huérfana: No corresponde a ningún tramo de corrida en LGG">
                <ShieldAlert size={13} className="text-red-400 shrink-0" />
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'lito1',
      label: 'Lito 1',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.purple,
      getCellStyle: (row) => {
        const depthNum = Number(row.disc.profundidad);
        const matchingCorrida =
          !isBlankValue(row.disc.profundidad) && Number.isFinite(depthNum) && depthNum >= 0
            ? findMatchingLggRunByDepth(depthNum, corridas)
            : null;
        const lito1 = (row.disc as any).lito1 ?? row.disc.litologia ?? matchingCorrida?.lito1 ?? '';
        return getLithologyStyleNullable(lito1, darkMode);
      },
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
              lito1,
              val: lito1,
            }}
            position="bottom"
          >
            <div className="w-full h-full flex items-center justify-center font-bold px-2 text-center py-1 truncate">
              {formatEstValueDisplay(lito1)}
            </div>
          </FormulaTooltipTrigger>
        );
      },
    },
    {
      key: 'lito2',
      label: 'Lito 2',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.purple,
      getCellStyle: (row) => getLithologyStyleNullable((row.disc as any).lito2 ?? '', darkMode),
      getDisplayValue: (row) => (
        <span className="font-bold">{formatEstValueDisplay((row.disc as any).lito2 ?? '')}</span>
      ),
    },
    {
      key: 'lito3',
      label: 'Lito 3',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.purple,
      getCellStyle: (row) => getLithologyStyleNullable((row.disc as any).lito3 ?? '', darkMode),
      getDisplayValue: (row) => (
        <span className="font-bold">{formatEstValueDisplay((row.disc as any).lito3 ?? '')}</span>
      ),
    },
    {
      key: 'tipo_estructura',
      label: 'Tipo Estructura',
      width: 'w-24',
      type: 'select',
      options: EST_STRUCTURE_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.purple,
      getValue: (row) => row.disc.tipo_estructura ?? '',
      getDisplayValue: (row) => (
        <span className="font-bold text-slate-200">{formatEstValueDisplay(row.disc.tipo_estructura)}</span>
      ),
    },
    {
      key: 'alfa',
      label: 'Alfa (°)',
      width: 'w-16',
      type: 'number',
      step: '1',
      policyModule: 'est',
      policyField: 'alfa',
      headerBgClass: GRID_HEADER_TONE.purple,
      getValue: (row) => row.disc.alfa,
      getDisplayValue: (row) => formatEstValueDisplay(row.disc.alfa, '°'),
    },
    {
      key: 'beta',
      label: 'Beta (°)',
      width: 'w-16',
      type: 'number',
      step: '1',
      policyModule: 'est',
      policyField: 'beta',
      headerBgClass: GRID_HEADER_TONE.purple,
      getValue: (row) => row.disc.beta,
      getDisplayValue: (row) => formatEstValueDisplay(row.disc.beta, '°'),
    },
    {
      key: 'dip',
      label: 'Dip (°)',
      width: 'w-20',
      type: 'number',
      step: '0.01',
      policyModule: 'est',
      policyField: 'dip',
      headerBgClass: GRID_HEADER_TONE.purple,
      getValue: (row) => row.disc.dip,
      getDisplayValue: (row) => formatEstValueDisplay(row.disc.dip, '°'),
    },
    {
      key: 'azimuth',
      label: 'Azimuth (°)',
      width: 'w-24',
      type: 'number',
      step: '0.01',
      policyModule: 'est',
      policyField: 'azimuth',
      headerBgClass: GRID_HEADER_TONE.purple,
      getValue: (row) => row.disc.azimuth,
      getDisplayValue: (row) => formatEstValueDisplay(row.disc.azimuth, '°'),
    },
    {
      key: 'forma',
      label: 'Forma',
      width: 'w-36',
      type: 'select',
      options: EST_FORMA_OPTIONS.map(String),
      headerBgClass: GRID_HEADER_TONE.indigo,
      getValue: (row) =>
        row.disc.forma === undefined || row.disc.forma === null ? '' : String(row.disc.forma),
      formatOptionLabel: (opt) =>
        opt === '' ? '—' : opt === '-1' ? EST_FORMA_LABELS[-1] : EST_FORMA_LABELS[Number(opt)] || opt,
      formatCommitValue: (raw) => (raw === '' ? '' : parseInt(raw, 10)),
      getDisplayValue: (row) => (
        <span className="text-slate-300 font-semibold">{formatFormaDisplay(row.disc.forma)}</span>
      ),
    },
    {
      key: 'rugosidad',
      label: 'Rugosidad (ISRM)',
      width: 'w-32',
      type: 'number',
      step: '1',
      policyModule: 'est',
      policyField: 'rugosidad',
      headerBgClass: GRID_HEADER_TONE.indigo,
      getValue: (row) => row.disc.rugosidad,
      getDisplayValue: (row) => formatEstValueDisplay(row.disc.rugosidad),
    },
    {
      key: 'jrc10',
      label: 'JRC10',
      width: 'w-24',
      type: 'number',
      step: '1',
      policyModule: 'est',
      policyField: 'jrc10',
      headerBgClass: GRID_HEADER_TONE.indigo,
      getValue: (row) => row.disc.jrc10,
      getDisplayValue: (row) => <span className="font-bold">{formatEstValueDisplay(row.disc.jrc10)}</span>,
    },
    {
      key: 'abertura',
      label: 'Abertura (mm)',
      width: 'w-28',
      type: 'number',
      step: '0.01',
      policyModule: 'est',
      policyField: 'abertura',
      headerBgClass: GRID_HEADER_TONE.amber,
      getValue: (row) => row.disc.abertura,
      getDisplayValue: (row) => formatEstValueDisplay(row.disc.abertura, ' mm'),
    },
    {
      key: 'weathering',
      label: 'Grado Intemp.',
      width: 'w-36',
      type: 'select',
      options: EST_WEATHERING_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.amber,
      getValue: (row) => row.disc.weathering ?? '',
      getDisplayValue: (row) => (
        <span className="font-bold text-slate-300">{formatEstValueDisplay(row.disc.weathering)}</span>
      ),
    },
    {
      key: 'espesor',
      label: 'Espesor (mm)',
      width: 'w-32',
      type: 'number',
      step: '0.01',
      policyModule: 'est',
      policyField: 'espesor',
      headerBgClass: GRID_HEADER_TONE.amber,
      getValue: (row) => row.disc.espesor,
      getDisplayValue: (row) => formatEstValueDisplay(row.disc.espesor, ' mm'),
    },
    {
      key: 'relleno1',
      label: 'Relleno 1',
      width: 'w-32',
      type: 'select',
      options: EST_RELLENO1_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.amber,
      getValue: (row) => row.disc.relleno1 ?? '',
      getDisplayValue: (row) => (
        <span className="font-bold text-slate-300">{formatEstValueDisplay(row.disc.relleno1)}</span>
      ),
    },
    {
      key: 'relleno2',
      label: 'Relleno 2',
      width: 'w-32',
      type: 'select',
      options: EST_RELLENO2_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.amber,
      getValue: (row) => row.disc.relleno2 ?? '',
      getDisplayValue: (row) => (
        <span className="font-bold text-slate-300">{formatEstValueDisplay(row.disc.relleno2)}</span>
      ),
    },
    {
      key: 'dureza_pared',
      label: 'Dureza pared',
      width: 'w-48',
      type: 'select',
      options: EST_STRENGTH_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.emerald,
      getValue: (row) => normalizeEstStrengthOrKeep(row.disc.dureza_pared),
      getDisplayValue: (row) => (
        <span className="font-bold text-slate-300">
          {formatEstValueDisplay(normalizeEstStrengthOrKeep(row.disc.dureza_pared))}
        </span>
      ),
    },
    {
      key: 'agua',
      label: 'Presen. Agua',
      width: 'w-44',
      type: 'select',
      options: EST_WATER_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.emerald,
      getValue: (row) => row.disc.agua ?? '',
      getDisplayValue: (row) => (
        <span className="font-bold text-slate-300">{formatEstValueDisplay(row.disc.agua)}</span>
      ),
    },
    {
      key: 'geotecnico',
      label: 'Geotécnico',
      width: 'w-36',
      type: 'text',
      headerBgClass: GRID_HEADER_TONE.emerald,
      getValue: (row) => row.disc.geotecnico ?? '',
      getDisplayValue: (row) => formatEstValueDisplay(row.disc.geotecnico),
    },
    {
      key: 'comentario',
      label: 'Comentario',
      width: 'w-56',
      type: 'text',
      headerBgClass: GRID_HEADER_TONE.emerald,
      getValue: (row) => row.disc.comentario ?? '',
      getDisplayValue: (row) => (
        <span className="block text-left truncate px-1 font-medium">
          {row.disc.comentario || ''}
        </span>
      ),
    },
    {
      key: 'corrida',
      label: 'Corrida',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.emerald,
      getValue: (row) => row.disc.corrida,
      renderCell: (row) => (
        <div className="text-center font-bold text-slate-400 py-1.5">
          {isBlankValue(row.disc.corrida) || Number(row.disc.corrida) <= 0 ? '—' : row.disc.corrida}
        </div>
      ),
    },
    {
      key: 'accion',
      label: 'Acción',
      width: 'w-24',
      type: 'readonly',
      isStickyRight: true,
      stickyRight: 0,
      headerBgClass: GRID_HEADER_TONE.sticky,
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) return null;
        return (
          <div className="flex justify-center items-center gap-1.5 h-full bg-navy-950/95 px-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                insertDiscontinuidadRow(row.originalIndex);
              }}
              className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-300 transition-all duration-150 active:scale-90 flex items-center justify-center shadow-sm cursor-pointer"
              title="Clonar registro estructural"
            >
              <Copy size={13} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                deleteRow(row.originalIndex);
              }}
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
