import { Trash2, Copy, Check, X } from 'lucide-react';
import type { GridColumn } from '../../components/common/BaseEditableGrid';
import { GRID_HEADER_TONE, getLithologyCellStyle } from '../../components/common/grid/gridTheme';
import { FormulaTooltipTrigger } from '../../components/common/FormulaTooltip';
import type { EnsayoPlt } from '../../App';
import {
  LITO1_OPTIONS,
  LITO2_OPTIONS,
  LITO3_OPTIONS
} from '../../utils/catalogData';
import { getUnifiedIsrmEntry } from '../../utils/isrmPalette';

// --- ESTILOS DE CELDA PERSONALIZADOS ---
export const getLithologyStyle = (val: string, darkMode: boolean, proyecto?: string) =>
  getLithologyCellStyle(val, darkMode, { treatDashAsEmpty: true, proyecto });

export const getCellSectionClass = (colKey: string): string => {
  if (['is_mpa', 'fact_corr', 'is_50_mpa', 'factor_k', 'ucs', 'isrm_indice_r'].includes(colKey)) {
    return "text-emerald-400 font-semibold";
  }
  return "";
};

interface PltColumnBuilderProps {
  darkMode: boolean;
  collar: any;
  handleCellChange?: (idx: number, field: keyof EnsayoPlt, val: any) => void;
  deleteRow: (idx: number) => void;
  duplicateRow?: (idx: number) => void;
}

export function getPltColumns({
  darkMode,
  collar,
  deleteRow,
  duplicateRow
}: PltColumnBuilderProps): GridColumn<EnsayoPlt>[] {
  const isDark = darkMode;

  return [
    {
      key: 'id' as any,
      label: '#',
      width: 'w-12',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 0,
      headerBgClass: GRID_HEADER_TONE.sticky,
      renderCell: (_, idx) => (
        <div className="text-center font-bold text-cyan-400 py-1.5">
          {idx + 1}
        </div>
      )
    },
    {
      key: 'campana' as any,
      label: 'Campaña',
      width: 'w-20',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 48,
      headerBgClass: GRID_HEADER_TONE.sticky,
      renderCell: () => {
        const yearNow = String(new Date().getFullYear());
        const campaignVal = collar?.campana
          ? String(collar.campana).match(/\d{4}/)?.[0] || collar?.name?.match(/\d+/)?.[0] || yearNow
          : collar?.name?.match(/\d+/)?.[0] || yearNow;
        return (
          <div className="text-center text-slate-500 font-bold py-1.5 select-all">
            {campaignVal}
          </div>
        );
      }
    },
    {
      key: 'fecha',
      label: 'Fecha',
      width: 'w-[110px]',
      type: 'date',
      isSticky: true,
      stickyLeft: 128,
      headerBgClass: GRID_HEADER_TONE.sticky,
      getDisplayValue: (row) => (
        <span className="text-slate-300 font-semibold">{row.fecha || ''}</span>
      ),
    },
    {
      key: 'taladro' as any,
      label: 'Taladro',
      width: 'w-24',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 238,
      headerBgClass: GRID_HEADER_TONE.sticky,
      renderCell: () => (
        <div className="text-center text-slate-400 font-bold py-1.5 truncate px-1 select-all">
          {collar?.name || 'TALADRO'}
        </div>
      )
    },
    {
      key: 'nro_muestra',
      label: 'Nro Muestra',
      width: 'w-24',
      type: 'text',
      policyModule: 'plt',
      policyField: 'nro_muestra',
      isSticky: true,
      stickyLeft: 334,
      headerBgClass: GRID_HEADER_TONE.sticky,
      getDisplayValue: (row) => (
        <span className="text-slate-100 font-bold">{row.nro_muestra || ''}</span>
      ),
    },
    {
      key: 'nro_caja',
      label: 'Nro Caja',
      width: 'w-20',
      type: 'text',
      policyModule: 'plt',
      policyField: 'nro_caja'
    },
    {
      key: 'corrida_desde',
      label: 'Corrida Desde (m)',
      width: 'w-32',
      type: 'number',
      step: '0.001',
      policyModule: 'plt',
      policyField: 'corrida_desde'
    },
    {
      key: 'corrida_hasta',
      label: 'Corrida Hasta (m)',
      width: 'w-32',
      type: 'number',
      step: '0.001',
      policyModule: 'plt',
      policyField: 'corrida_hasta'
    },
    {
      key: 'from_m',
      label: 'From',
      width: 'w-20',
      type: 'number',
      step: '0.001',
      policyModule: 'plt',
      policyField: 'from_m',
      headerBgClass: GRID_HEADER_TONE.blue,
      cellClassName: getCellSectionClass('from_m')
    },
    {
      key: 'to_m',
      label: 'To',
      width: 'w-20',
      type: 'number',
      step: '0.001',
      policyModule: 'plt',
      policyField: 'to_m',
      headerBgClass: GRID_HEADER_TONE.blue,
      cellClassName: getCellSectionClass('to_m')
    },
    {
      key: 'verif_corrida',
      label: 'Verif. corrida',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.blue,
      cellClassName: getCellSectionClass('verif_corrida'),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_verif_corrida" params={{ from: row.from_m, to: row.to_m, valid: row.verif_corrida === 'OK' }} position="bottom">
          <div className="flex items-center justify-center py-1.5">
            {row.verif_corrida === 'OK' ? (
              <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                <Check size={14} className="stroke-[3]" />
              </span>
            ) : (
              <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-red-500/10 text-red-500" title="Inconsistencia física detectada">
                <X size={14} className="stroke-[3]" />
              </span>
            )}
          </div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'long_de_corrida_m',
      label: 'Long. Corrida (m)',
      width: 'w-32',
      type: 'readonly',
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_long_corrida" params={{ corrida: row.verif_corrida === 'OK' ? row.nro_caja : '—', de: row.corrida_desde, a: row.corrida_hasta, val: row.long_de_corrida_m }} position="bottom">
          <div className="text-center font-bold py-1.5">{typeof row.long_de_corrida_m === 'number' ? row.long_de_corrida_m.toFixed(2) : row.long_de_corrida_m}</div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'este_m',
      label: 'Este (m)',
      width: 'w-28',
      type: 'number',
      step: '0.0001',
      policyModule: 'plt',
      policyField: 'este_m'
    },
    {
      key: 'norte_m',
      label: 'Norte (m)',
      width: 'w-28',
      type: 'number',
      step: '0.0001',
      policyModule: 'plt',
      policyField: 'norte_m'
    },
    {
      key: 'elevacion_msnm',
      label: 'Elevación (msnm)',
      width: 'w-32',
      type: 'number',
      step: '0.01',
      policyModule: 'plt',
      policyField: 'elevacion_msnm'
    },
    {
      key: 'long_de_muestra_mm',
      label: 'Long. Muestra (mm)',
      width: 'w-36',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.blue,
      cellClassName: getCellSectionClass('long_de_muestra_mm'),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_long_muestra" params={{ from: row.from_m, to: row.to_m, val: row.long_de_muestra_mm }} position="bottom">
          <div className="text-center font-bold py-1.5">{row.long_de_muestra_mm}</div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'tipo_de_ensayo',
      label: 'Tipo de Ensayo',
      width: 'w-32',
      type: 'select',
      options: ['', 'D', 'A', 'B', 'I'],
      headerBgClass: GRID_HEADER_TONE.amber,
      cellClassName: getCellSectionClass('tipo_de_ensayo')
    },
    {
      key: 'diametro_taladro_nominacion',
      label: 'Diám. Taladro',
      width: 'w-28',
      type: 'select',
      options: ['', 'BQ', 'NQ', 'NQ3', 'HQ', 'HQ3', 'PQ', 'PQ3'],
      headerBgClass: GRID_HEADER_TONE.blue,
      cellClassName: getCellSectionClass('diametro_taladro_nominacion')
    },
    {
      key: 'litologia_1',
      label: 'Litología 1',
      width: 'w-32',
      type: 'select',
      options: LITO1_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.purple,
      cellClassName: getCellSectionClass('litologia_1'),
      getCellStyle: (row) => getLithologyStyle(row.litologia_1 || '', isDark, collar?.proyecto),
      getDisplayValue: (row) => <span className="font-bold">{row.litologia_1 || '-'}</span>,
    },
    {
      key: 'litologia_2',
      label: 'Litología 2',
      width: 'w-32',
      type: 'select',
      options: LITO2_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.purple,
      cellClassName: getCellSectionClass('litologia_2'),
      getCellStyle: (row) => getLithologyStyle(row.litologia_2 || '', isDark, collar?.proyecto),
      getDisplayValue: (row) => (
        <span className="font-bold">
          {row.litologia_2 === undefined || row.litologia_2 === null || row.litologia_2 === '-1' || row.litologia_2 === '' ? '-' : String(row.litologia_2)}
        </span>
      ),
    },
    {
      key: 'litologia_3',
      label: 'Litología 3',
      width: 'w-32',
      type: 'select',
      options: LITO3_OPTIONS,
      headerBgClass: GRID_HEADER_TONE.purple,
      cellClassName: getCellSectionClass('litologia_3'),
      getCellStyle: (row) => getLithologyStyle(row.litologia_3 || '', isDark, collar?.proyecto),
      getDisplayValue: (row) => (
        <span className="font-bold">
          {row.litologia_3 === undefined || row.litologia_3 === null || row.litologia_3 === '-1' || row.litologia_3 === '' ? '-' : String(row.litologia_3)}
        </span>
      ),
    },
    {
      key: 'tipo_litologico',
      label: 'Tipo litológico',
      width: 'w-32',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.purple,
      getCellStyle: (row) => getLithologyStyle(row.tipo_litologico || '', isDark, collar?.proyecto),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_tipo_litologico" params={{ lito1: row.litologia_1, lito2: row.litologia_2, lito3: row.litologia_3, val: row.tipo_litologico }} position="bottom">
          <div className="text-center font-bold py-1.5">{row.tipo_litologico || '-'}</div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'd_mm',
      label: 'D (mm)',
      width: 'w-24',
      type: 'number',
      step: '0.01',
      policyModule: 'plt',
      policyField: 'd_mm',
      headerBgClass: GRID_HEADER_TONE.blue,
      cellClassName: getCellSectionClass('d_mm')
    },
    {
      key: 'verif_de_longitud',
      label: 'Verif. longitud',
      width: 'w-28',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.blue,
      cellClassName: getCellSectionClass('verif_de_longitud'),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_verif_longitud" params={{ from: row.from_m, to: row.to_m, d: row.d_mm, valid: row.verif_de_longitud === 'OK' }} position="bottom">
          <div className="flex items-center justify-center py-1.5">
            {row.verif_de_longitud === 'OK' ? (
              <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                <Check size={14} className="stroke-[3]" />
              </span>
            ) : (
              <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-red-500/10 text-red-500" title="Inconsistencia física detectada">
                <X size={14} className="stroke-[3]" />
              </span>
            )}
          </div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'p_instr_kn',
      label: 'P instr (kN)',
      width: 'w-28',
      type: 'number',
      step: '0.0001',
      policyModule: 'plt',
      policyField: 'p_instr_kn',
      headerBgClass: GRID_HEADER_TONE.amber,
      cellClassName: getCellSectionClass('p_instr_kn')
    },
    {
      key: 'tipo_rotura_code',
      label: 'Tipo de Rotura',
      width: 'w-28',
      type: 'select',
      options: ['', 'M', 'E', 'C'],
      headerBgClass: GRID_HEADER_TONE.amber,
      cellClassName: getCellSectionClass('tipo_rotura_code')
    },
    {
      key: 'direccion_rotura_code',
      label: 'Dirección rotura',
      width: 'w-32',
      type: 'select',
      options: ['', 'Pa', 'Pe', 'NA', 'I'],
      headerBgClass: GRID_HEADER_TONE.amber,
      cellClassName: getCellSectionClass('direccion_rotura_code')
    },
    {
      key: 'ejecutadoPor',
      label: 'Ejecutado por',
      width: 'w-28',
      type: 'text',
      policyModule: 'plt',
      policyField: 'ejecutadoPor'
    },
    {
      key: 'is_mpa',
      label: 'Is (Mpa)',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.emerald,
      cellClassName: getCellSectionClass('is_mpa'),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_is_mpa" params={{ p: row.p_instr_kn, d: row.d_mm, val: row.is_mpa }} position="bottom">
          <div className="text-center text-slate-800 dark:text-slate-200 py-1.5 font-bold font-mono select-all">
            {typeof row.is_mpa === 'number' ? row.is_mpa.toFixed(2) : (row.is_mpa || '—')}
          </div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'fact_corr',
      label: 'Fact. Corr',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.emerald,
      cellClassName: getCellSectionClass('fact_corr'),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_fact_corr" params={{ d: row.d_mm, val: row.fact_corr }} position="bottom">
          <div className="text-center text-slate-600 dark:text-slate-400 py-1.5 font-medium font-mono select-all">
            {typeof row.fact_corr === 'number' ? row.fact_corr.toFixed(3) : (row.fact_corr || '—')}
          </div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'is_50_mpa',
      label: 'Is(50) (Mpa)',
      width: 'w-28',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.emerald,
      cellClassName: getCellSectionClass('is_50_mpa'),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_is50" params={{ is: row.is_mpa, f: row.fact_corr, val: row.is_50_mpa }} position="bottom">
          <div className="text-center text-cyan-700 dark:text-cyan-300 py-1.5 font-bold font-mono select-all">
            {typeof row.is_50_mpa === 'number' ? row.is_50_mpa.toFixed(2) : (row.is_50_mpa || '—')}
          </div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'factor_k',
      label: 'Factor K',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.emerald,
      cellClassName: getCellSectionClass('factor_k'),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_factor_k" params={{ lito1: row.litologia_1, lito2: row.litologia_2, lito3: row.litologia_3, val: row.factor_k }} position="bottom">
          <div className="text-center text-amber-700 dark:text-amber-300 py-1.5 font-bold font-mono select-all">
            {typeof row.factor_k === 'number' ? row.factor_k.toFixed(2) : (row.factor_k || '—')}
          </div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'ucs',
      label: 'UCS',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.emerald,
      cellClassName: getCellSectionClass('ucs'),
      renderCell: (row) => (
        <FormulaTooltipTrigger formulaId="plt_ucs" params={{ is50: row.is_50_mpa, k: row.factor_k, val: row.ucs }} position="bottom">
          <div className="text-center text-emerald-700 dark:text-emerald-400 py-1.5 font-black font-mono select-all">
            {typeof row.ucs === 'number' ? row.ucs.toFixed(2) : (row.ucs || '—')}
          </div>
        </FormulaTooltipTrigger>
      )
    },
    {
      key: 'isrm_indice_r',
      label: 'ISRM Indice R',
      width: 'w-28',
      type: 'readonly',
      headerBgClass: GRID_HEADER_TONE.emerald,
      cellClassName: getCellSectionClass('isrm_indice_r'),
      renderCell: (row) => {
        const val = row.isrm_indice_r;
        const pal = getUnifiedIsrmEntry(val);
        return (
          <FormulaTooltipTrigger formulaId="plt_isrm" params={{ ucs: row.ucs, val }} position="bottom">
            <div className="flex justify-center items-center py-1">
              {val ? (
                <span className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] font-black ${pal.badge}`}>
                  {val}
                </span>
              ) : (
                <span className="text-slate-500">—</span>
              )}
            </div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'observaciones',
      label: 'Observaciones',
      width: 'w-48',
      type: 'text',
      policyModule: 'plt',
      policyField: 'observaciones'
    },
    {
      key: 'accion',
      label: 'Acciones',
      width: 'w-20',
      type: 'readonly',
      isStickyRight: true,
      stickyRight: 0,
      headerBgClass: GRID_HEADER_TONE.sticky,
      renderCell: (_, idx, isSelected) => {
        if (!isSelected) {
          return null;
        }
        return (
          <div className="flex justify-center items-center gap-1.5 h-full bg-white/95 dark:bg-navy-950/95 px-1">
            {duplicateRow && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  duplicateRow(idx);
                }}
                className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-300 transition-all duration-150 active:scale-90 flex items-center justify-center shadow-sm cursor-pointer"
                title="Clonar este ensayo"
              >
                <Copy size={13} />
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                deleteRow(idx);
              }}
              className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-all duration-150 active:scale-90 flex items-center justify-center shadow-sm cursor-pointer"
              title="Eliminar este ensayo"
            >
              <Trash2 size={13} />
            </button>
          </div>
        );
      }
    }
  ];
}