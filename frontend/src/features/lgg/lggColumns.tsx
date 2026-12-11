import { Trash2, Check, X, Copy } from 'lucide-react';
import { FormulaTooltipTrigger } from '../../components/common/FormulaTooltip';
import type { GridColumn } from '../../components/common/BaseEditableGrid';
import type { CorridaEnriquecida } from './useLggState';
import { calculateRowRmr } from '../../utils/formulaEngine';
import {
  LITHOLOGY_CATALOG,
  STRENGTH_CATALOG,
  GROUNDWATER_CATALOG,
  normalizeStrength
} from '../../utils/catalogData';
import {
  asNonNegativeNum,
  computeFrfFromLrf,
  formatCodeDisplay,
  getProjectLithologyOptions,
  resolveLithologyDerived,
  SSOT_AGUA_OPTIONS,
  SSOT_INTEMPERISMO_OPTIONS,
  SSOT_RELLENO1_OPTIONS,
  SSOT_RELLENO2_OPTIONS,
  SSOT_RESISTENCIA_OPTIONS,
  SSOT_TIPO_EST1_OPTIONS,
  SSOT_TIPO_EST2_OPTIONS,
} from './lggUiHelpers';

export const getLithologyStyle = (val: string, darkMode: boolean) => {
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
      color: item.bg
    };
  } else {
    return { backgroundColor: item.bg, color: item.text };
  }
};

export const getLithologyStyleNullable = (val: string | undefined, darkMode: boolean) => {
  if (!val || val === "-1") {
    return darkMode
      ? { backgroundColor: 'rgba(168, 85, 247, 0.05)', color: '#94a3b8' }
      : { backgroundColor: 'rgba(0, 0, 0, 0.02)', color: '#64748b' };
  }
  return getLithologyStyle(val, darkMode);
};

export const getResistenciaStyle = (val: string, darkMode: boolean) => {
  const code = normalizeStrength(val);
  const item = STRENGTH_CATALOG[code];
  if (!item || code === "-1") {
    return darkMode
      ? { backgroundColor: 'rgba(168, 85, 247, 0.05)', color: '#cbd5e1' }
      : { backgroundColor: 'rgba(0, 0, 0, 0.02)', color: '#64748b' };
  }
  const score = item.score;
  if (darkMode) {
    const bg = score >= 12 ? "#071f07" : score >= 7 ? "#1f1a00" : score >= 4 ? "#1f0f00" : "#1f0a0a";
    const fg = score >= 12 ? "#86efac" : score >= 7 ? "#fcd34d" : score >= 4 ? "#fb923c" : "#fca5a5";
    return { backgroundColor: bg, color: fg };
  } else {
    const bg = score >= 12 ? "#d1fae5" : score >= 7 ? "#fef3c7" : score >= 4 ? "#ffedd5" : "#fee2e2";
    const fg = score >= 12 ? "#065f46" : score >= 7 ? "#92400e" : score >= 4 ? "#9a3412" : "#991b1b";
    return { backgroundColor: bg, color: fg };
  }
};

export const getIntemperismoStyle = (val: string, darkMode: boolean) => {
  const code = (val || '').toUpperCase();
  let rating = -1;
  if (code === 'UWF') rating = 6;
  else if (code === 'SWD') rating = 5;
  else if (code === 'MWM') rating = 3;
  else if (code === 'HWA') rating = 1;
  else if (code === 'CWC' || code === 'RS') rating = 0;

  if (rating === -1 || val === "-1") {
    return darkMode
      ? { backgroundColor: 'rgba(245, 158, 11, 0.05)', color: '#cbd5e1' }
      : { backgroundColor: 'rgba(0, 0, 0, 0.02)', color: '#64748b' };
  }

  if (darkMode) {
    const bg = rating >= 5 ? "#071f07" : rating >= 3 ? "#1f1a00" : rating >= 1 ? "#1f0f00" : "#1f0a0a";
    const fg = rating >= 5 ? "#86efac" : rating >= 3 ? "#fcd34d" : rating >= 1 ? "#fb923c" : "#fca5a5";
    return { backgroundColor: bg, color: fg };
  } else {
    const bg = rating >= 5 ? "#d1fae5" : rating >= 3 ? "#fef3c7" : rating >= 1 ? "#ffedd5" : "#fee2e2";
    const fg = rating >= 5 ? "#065f46" : rating >= 3 ? "#92400e" : rating >= 1 ? "#9a3412" : "#991b1b";
    return { backgroundColor: bg, color: fg };
  }
};

export const getAguaStyle = (val: string, darkMode: boolean) => {
  const code = (val || '').toUpperCase();
  const item = GROUNDWATER_CATALOG[code];
  if (!item || val === "-1") {
    return darkMode
      ? { backgroundColor: 'rgba(59, 130, 246, 0.05)', color: '#cbd5e1' }
      : { backgroundColor: 'rgba(0, 0, 0, 0.02)', color: '#64748b' };
  }
  const rating = item.rmr89;
  if (darkMode) {
    const bg = rating >= 15 ? "#071a2f" : rating >= 10 ? "#0f253f" : rating >= 7 ? "#1c2a3f" : "#2f1f2f";
    const fg = rating >= 15 ? "#60a5fa" : rating >= 10 ? "#93c5fd" : rating >= 7 ? "#cbd5e1" : "#f87171";
    return { backgroundColor: bg, color: fg };
  } else {
    const bg = rating >= 15 ? "#dbeafe" : rating >= 10 ? "#eff6ff" : rating >= 7 ? "#f1f5f9" : "#fee2e2";
    const fg = rating >= 15 ? "#1e40af" : rating >= 10 ? "#2563eb" : rating >= 7 ? "#475569" : "#991b1b";
    return { backgroundColor: bg, color: fg };
  }
};

interface LggColumnBuilderProps {
  darkMode: boolean;
  lastRowGeologo: (idx: number) => string;
  lastRowFecha: (idx: number) => string;
  lastRowTaladroName: (idx: number) => string;
  handleCellChange: (idx: number, field: any, val: any) => void;
  deleteCorridaRow: (idx: number) => void;
  insertCorridaRow: (idx: number) => void;
  proyecto?: string;
}

export function getLggColumns({
  darkMode,
  lastRowGeologo,
  lastRowFecha,
  lastRowTaladroName,
  handleCellChange,
  deleteCorridaRow,
  insertCorridaRow,
  proyecto,
}: LggColumnBuilderProps): GridColumn<CorridaEnriquecida>[] {
  const isDark = darkMode;

  // Clases de fondo sólidas e inalterables por opacidad para prevenir transparencias
  const defaultHeader = 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold';
  const stickyHeader = 'bg-slate-300 dark:bg-navy-900 text-slate-800 dark:text-slate-200 font-bold';
  const blueGroupHeader = 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-semibold';
  const purpleGroupHeader = 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-semibold';
  const amberGroupHeader = 'bg-amber-200 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold border-b border-amber-500/30';
  const fuchsiaGroupHeader = 'bg-fuchsia-200 dark:bg-fuchsia-950 text-fuchsia-900 dark:text-fuchsia-300 font-bold border-b border-fuchsia-500/30';

  return [
    {
      key: 'corrida',
      label: '#',
      width: 'w-12',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 0,
      headerBgClass: stickyHeader,
      renderCell: (row) => <div className="text-center font-bold text-slate-400 py-1.5">{row.originalIndex + 1}</div>
    },
    {
      key: 'taladro' as any,
      label: 'Taladro',
      width: 'w-24',
      type: 'readonly',
      isSticky: true,
      stickyLeft: 48,
      headerBgClass: stickyHeader,
      renderCell: (_, idx) => <div className="text-center text-slate-400 py-1.5 truncate">{lastRowTaladroName(idx)}</div>
    },
    {
      key: 'de',
      label: 'de:',
      width: 'w-16',
      type: 'number',
      step: '0.01',
      headerBgClass: defaultHeader
    },
    {
      key: 'a',
      label: 'a:',
      width: 'w-16',
      type: 'number',
      step: '0.01',
      headerBgClass: defaultHeader
    },
    {
      key: 'perf' as any,
      label: 'Perf. (m)',
      width: 'w-16',
      type: 'readonly',
      headerBgClass: blueGroupHeader,
      renderCell: (row) => {
        const deNum = asNonNegativeNum(row.de);
        const aNum = asNonNegativeNum(row.a);
        const perfStr = deNum !== null && aNum !== null ? (aNum - deNum).toFixed(2) : '—';
        return (
          <FormulaTooltipTrigger formulaId="lgg_perf" params={{ de: deNum ?? 0, a: aNum ?? 0, val: perfStr }} position="bottom">
            <div className="text-center font-bold text-blue-400 py-1.5">{perfStr}</div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'alert_sum_control' as any,
      label: 'Perf./LR',
      width: 'w-16',
      type: 'readonly',
      headerBgClass: blueGroupHeader,
      renderCell: (row) => {
        const deNum = asNonNegativeNum(row.de);
        const aNum = asNonNegativeNum(row.a);
        const perf = deNum !== null && aNum !== null ? parseFloat((aNum - deNum).toFixed(2)) : 0;
        const rec = asNonNegativeNum(row.rec_m) ?? 0;
        const hasError = deNum !== null && aNum !== null && rec > perf;
        return (
          <FormulaTooltipTrigger formulaId="lgg_rec_check" params={{ rec: rec.toFixed(2), perf: perf.toFixed(2), valid: !hasError }} position="bottom">
            <div className="flex justify-center items-center py-1.5">
              {hasError ? (
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-red-500/10 text-red-500" title="La longitud recuperada supera el avance">
                  <X size={14} className="stroke-[3]" />
                </span>
              ) : (
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                  <Check size={14} className="stroke-[3]" />
                </span>
              )}
            </div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'rec_m',
      label: 'Long. Recuper. (m)',
      width: 'w-20',
      type: 'number',
      step: '0.01',
      headerBgClass: blueGroupHeader
    },
    {
      key: 'rqd_m',
      label: '(RQD) ∑ Frag\'s ≥ 10 cm (m)',
      width: 'w-20',
      type: 'number',
      step: '0.01',
      headerBgClass: blueGroupHeader
    },
    {
      key: 'lrf_m',
      label: 'Long. Roca Fracturada (m)',
      width: 'w-20',
      type: 'number',
      step: '0.01',
      headerBgClass: blueGroupHeader
    },
    {
      key: 'frf' as any,
      label: 'FRF',
      width: 'w-16',
      type: 'readonly',
      headerBgClass: purpleGroupHeader,
      renderCell: (row) => {
        const lrfNum = asNonNegativeNum(row.lrf_m);
        const calcFrf = computeFrfFromLrf(row.lrf_m);
        const val = calcFrf !== '' ? calcFrf : (row.frf ?? '');
        const disp = formatCodeDisplay(val);
        return (
          <FormulaTooltipTrigger formulaId="lgg_frf" params={{ lrf: lrfNum !== null ? lrfNum.toFixed(2) : String(row.lrf_m ?? ''), val }} position="bottom">
            <div className={`text-center font-bold py-1.5 ${disp.isNoData ? 'text-slate-400 text-[10px]' : disp.isEmpty ? 'text-slate-600' : 'text-purple-400'}`}>
              {disp.text}
            </div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'small_frag_m',
      label: '∑ Frag\'s < 10 cm (m)',
      width: 'w-20',
      type: 'number',
      step: '0.01',
      headerBgClass: blueGroupHeader
    },
    {
      key: 'sum_control' as any,
      label: '∑ RQD+LRF + ∑ Frag\'s<10',
      width: 'w-20',
      type: 'readonly',
      headerBgClass: blueGroupHeader,
      renderCell: (row) => {
        const rqd = asNonNegativeNum(row.rqd_m) ?? 0;
        const lrf = asNonNegativeNum(row.lrf_m) ?? 0;
        const sf = asNonNegativeNum(row.small_frag_m) ?? 0;
        const sum = parseFloat((rqd + lrf + sf).toFixed(2));
        return (
          <FormulaTooltipTrigger formulaId="lgg_sum_control" params={{ rqd: rqd.toFixed(2), lrf: lrf.toFixed(2), small: sf.toFixed(2), val: sum.toFixed(2) }} position="bottom">
            <div className="text-center font-bold text-slate-400 py-1.5">{sum}</div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'sum_control_check' as any,
      label: 'LR/RQD + LRF',
      width: 'w-16',
      type: 'readonly',
      headerBgClass: blueGroupHeader,
      renderCell: (row) => {
        const deNum = asNonNegativeNum(row.de) ?? 0;
        const aNum = asNonNegativeNum(row.a) ?? 0;
        const rqd = asNonNegativeNum(row.rqd_m) ?? 0;
        const lrf = asNonNegativeNum(row.lrf_m) ?? 0;
        const sf = asNonNegativeNum(row.small_frag_m) ?? 0;
        const rec = asNonNegativeNum(row.rec_m) ?? 0;
        const sum = parseFloat((rqd + lrf + sf).toFixed(2));
        const perf = parseFloat((aNum - deNum).toFixed(2));
        const hasError = sum > perf || rqd > rec;
        return (
          <FormulaTooltipTrigger formulaId="lgg_sum_control_check" params={{ sum: sum.toFixed(2), perf: perf.toFixed(2), rqd: rqd.toFixed(2), rec: rec.toFixed(2), valid: !hasError }} position="bottom">
            <div className="flex justify-center items-center py-1.5">
              {hasError ? (
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-red-500/10 text-red-500" title="La sumatoria física no coincide con la recuperación o avance">
                  <X size={14} className="stroke-[3]" />
                </span>
              ) : (
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                  <Check size={14} className="stroke-[3]" />
                </span>
              )}
            </div>
          </FormulaTooltipTrigger>
        );
      }
    },

    {
      key: 'lito1',
      label: 'LITO 1',
      width: 'w-24',
      type: 'select',
      headerBgClass: defaultHeader,
      renderCell: (row, _idx, isSelected) => {
        const style = getLithologyStyleNullable(row.lito1, isDark);
        const disp = formatCodeDisplay(row.lito1);
        const { lito1Options } = getProjectLithologyOptions(proyecto);
        if (!isSelected) {
          return (
            <div className="w-full h-full flex items-center justify-center px-1" style={style}>
              <span className={`font-bold py-1.5 truncate text-center select-all ${disp.isEmpty ? 'text-slate-500 italic' : ''}`}>
                {disp.text}
              </span>
            </div>
          );
        }
        return (
          <div className="w-full h-full flex items-center justify-center px-1" style={style}>
            <select
              id={`lgg-cell-lito1-${row.originalIndex}`}
              value={row.lito1 ?? ''}
              onChange={(e) => handleCellChange(row.originalIndex, 'lito1', e.target.value)}
              className="w-full bg-transparent border-0 py-1 text-center font-bold focus:outline-none cursor-pointer text-xs"
              style={{ color: style.color }}
            >
              <option value="" className={isDark ? "bg-navy-950 text-slate-500" : "bg-white text-slate-400"}>—</option>
              {(row.lito1 && !lito1Options.includes(row.lito1) && row.lito1 !== "-1") && (
                <option value={row.lito1}>{row.lito1}</option>
              )}
              {lito1Options.map(opt => (
                <option key={opt} value={opt} className={isDark ? "bg-navy-950 text-slate-300" : "bg-white text-slate-800"}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );
      }
    },
    {
      key: 'lito2',
      label: 'LITO 2',
      width: 'w-24',
      type: 'select',
      headerBgClass: defaultHeader,
      renderCell: (row, _idx, isSelected) => {
        const style = getLithologyStyleNullable(row.lito2, isDark);
        const disp = formatCodeDisplay(row.lito2);
        const { lito2Options } = getProjectLithologyOptions(proyecto, row.lito1);
        if (!isSelected) {
          return (
            <div className="w-full h-full flex items-center justify-center px-1" style={style}>
              <span className={`font-bold py-1.5 truncate text-center select-all ${disp.isEmpty ? 'text-slate-500 italic' : ''}`}>
                {disp.text}
              </span>
            </div>
          );
        }
        return (
          <div className="w-full h-full flex items-center justify-center px-1" style={style}>
            <select
              id={`lgg-cell-lito2-${row.originalIndex}`}
              value={row.lito2 ?? ''}
              onChange={(e) => handleCellChange(row.originalIndex, 'lito2', e.target.value)}
              className="w-full bg-transparent border-0 py-1 text-center font-bold focus:outline-none cursor-pointer text-xs"
              style={{ color: style.color }}
            >
              <option value="" className={isDark ? "bg-navy-950 text-slate-500" : "bg-white text-slate-400"}>—</option>
              {(row.lito2 && !lito2Options.includes(row.lito2) && row.lito2 !== "-1") && (
                <option value={row.lito2}>{row.lito2}</option>
              )}
              {lito2Options.map(opt => (
                <option key={opt} value={opt} className={isDark ? "bg-navy-950 text-slate-300" : "bg-white text-slate-800"}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );
      }
    },
    {
      key: 'lito3',
      label: 'LITO 3',
      width: 'w-24',
      type: 'select',
      headerBgClass: defaultHeader,
      renderCell: (row, _idx, isSelected) => {
        const style = getLithologyStyleNullable(row.lito3, isDark);
        const disp = formatCodeDisplay(row.lito3);
        const { lito3Options } = getProjectLithologyOptions(proyecto, row.lito1, row.lito2);
        if (!isSelected) {
          return (
            <div className="w-full h-full flex items-center justify-center px-1" style={style}>
              <span className={`font-bold py-1.5 truncate text-center select-all ${disp.isEmpty ? 'text-slate-500 italic' : ''}`}>
                {disp.text}
              </span>
            </div>
          );
        }
        return (
          <div className="w-full h-full flex items-center justify-center px-1" style={style}>
            <select
              id={`lgg-cell-lito3-${row.originalIndex}`}
              value={row.lito3 ?? ''}
              onChange={(e) => handleCellChange(row.originalIndex, 'lito3', e.target.value)}
              className="w-full bg-transparent border-0 py-1 text-center font-bold focus:outline-none cursor-pointer text-xs"
              style={{ color: style.color }}
            >
              <option value="" className={isDark ? "bg-navy-950 text-slate-500" : "bg-white text-slate-400"}>—</option>
              {(row.lito3 && !lito3Options.includes(row.lito3) && row.lito3 !== "-1") && (
                <option value={row.lito3}>{row.lito3}</option>
              )}
              {lito3Options.map(opt => (
                <option key={opt} value={opt} className={isDark ? "bg-navy-950 text-slate-300" : "bg-white text-slate-800"}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );
      }
    },
    {
      key: 'grupo_geologico' as any,
      label: 'Grupo Geológico',
      width: 'w-28',
      type: 'readonly',
      headerBgClass: purpleGroupHeader,
      renderCell: (row) => {
        const derived = resolveLithologyDerived(row.lito1, row.lito2, row.lito3, proyecto);
        return <div className="text-center font-semibold text-slate-300 py-1.5 text-[11px] truncate">{derived.grupo}</div>;
      }
    },
    {
      key: 'factor_k' as any,
      label: 'Factor K',
      width: 'w-16',
      type: 'readonly',
      headerBgClass: purpleGroupHeader,
      renderCell: (row) => {
        const derived = resolveLithologyDerived(row.lito1, row.lito2, row.lito3, proyecto);
        return <div className="text-center font-bold text-purple-300 py-1.5 text-xs">{derived.factorKDisplay}</div>;
      }
    },
    {
      key: 'resistencia',
      label: 'Resist. Máx. Estimada (ISRM)',
      width: 'w-24',
      type: 'select',
      headerBgClass: defaultHeader,
      renderCell: (row, _idx, isSelected) => {
        const rawRes = row.resistencia ?? '';
        const normRes = rawRes === '' ? '' : normalizeStrength(rawRes);
        const style = getResistenciaStyle(normRes || '-1', isDark);
        const disp = formatCodeDisplay(normRes);
        if (!isSelected) {
          return (
            <div className="w-full h-full flex items-center justify-center px-1" style={style}>
              <span className={`font-bold py-1.5 truncate text-center select-all ${disp.isEmpty ? 'text-slate-500 italic' : ''}`}>
                {disp.text}
              </span>
            </div>
          );
        }
        return (
          <div className="w-full h-full flex items-center justify-center px-1" style={style}>
            <select
              id={`lgg-cell-resistencia-${row.originalIndex}`}
              value={normRes}
              onChange={(e) => handleCellChange(row.originalIndex, 'resistencia', e.target.value === '' ? '' : normalizeStrength(e.target.value))}
              className="w-full bg-transparent border-0 py-1 text-center font-bold focus:outline-none cursor-pointer text-xs"
              style={{ color: style.color }}
            >
              <option value="" className={isDark ? "bg-navy-950 text-slate-500" : "bg-white text-slate-400"}>—</option>
              {SSOT_RESISTENCIA_OPTIONS.map(opt => (
                <option key={opt} value={opt} className={isDark ? "bg-navy-950 text-slate-300" : "bg-white text-slate-800"}>
                  {opt === "-1" ? "S/D (-1)" : opt}
                </option>
              ))}
            </select>
          </div>
        );
      }
    },
    {
      key: 'tipo_est1',
      label: 'Tipo de estructura',
      width: 'w-20',
      type: 'select',
      headerBgClass: defaultHeader,
      options: ['', ...SSOT_TIPO_EST1_OPTIONS]
    },
    {
      key: 'tipo_est2',
      label: 'Tipo de estructura 2',
      width: 'w-20',
      type: 'select',
      headerBgClass: defaultHeader,
      options: ['', ...SSOT_TIPO_EST2_OPTIONS]
    },
    {
      key: 'frac_nat',
      label: 'N° de Fracturas Naturales',
      width: 'w-20',
      type: 'number',
      headerBgClass: defaultHeader
    },
    {
      key: 'frac_buz30',
      label: 'N° Frac. Nat. (Buz<30°)',
      width: 'w-20',
      type: 'number',
      headerBgClass: defaultHeader
    },
    {
      key: 'frac_buz60',
      label: 'N° Frac. Nat. (30°< Buz <60°)',
      width: 'w-20',
      type: 'number',
      headerBgClass: defaultHeader
    },
    {
      key: 'frac_buz90',
      label: 'N° Frac. Nat. (Buz>60°)',
      width: 'w-20',
      type: 'number',
      headerBgClass: defaultHeader
    },
    {
      key: 'sum_frac_nat' as any,
      label: '∑ Fracturas Naturales',
      width: 'w-20',
      type: 'readonly',
      headerBgClass: defaultHeader,
      renderCell: (row) => {
        const b30 = asNonNegativeNum(row.frac_buz30) ?? 0;
        const b60 = asNonNegativeNum(row.frac_buz60) ?? 0;
        const b90 = asNonNegativeNum(row.frac_buz90) ?? 0;
        const sum = b30 + b60 + b90;
        return (
          <FormulaTooltipTrigger formulaId="lgg_sum_frac" params={{ buz30: b30, buz60: b60, buz90: b90, val: sum }} position="bottom">
            <div className="text-center font-bold text-slate-400 py-1.5">{sum}</div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'alert_fn' as any,
      label: 'N\' FN',
      width: 'w-16',
      type: 'readonly',
      headerBgClass: defaultHeader,
      renderCell: (row) => {
        const b30 = asNonNegativeNum(row.frac_buz30) ?? 0;
        const b60 = asNonNegativeNum(row.frac_buz60) ?? 0;
        const b90 = asNonNegativeNum(row.frac_buz90) ?? 0;
        const fn = asNonNegativeNum(row.frac_nat) ?? 0;
        const sum = b30 + b60 + b90;
        const hasError = sum !== fn;
        return (
          <FormulaTooltipTrigger formulaId="lgg_alert_fn" params={{ sumBuz: sum, fracNat: fn, valid: !hasError }} position="bottom">
            <div className="flex justify-center items-center py-1.5">
              {hasError ? (
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-red-500/10 text-red-500" title="La sumatoria no coincide con Frac Nat">
                  <X size={14} className="stroke-[3]" />
                </span>
              ) : (
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                  <Check size={14} className="stroke-[3]" />
                </span>
              )}
            </div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'abertura',
      label: 'Abertura (mm.)',
      width: 'w-20',
      type: 'number',
      step: '0.01',
      headerBgClass: defaultHeader
    },
    {
      key: 'rugosidad',
      label: 'Rugosidad (ISRM)',
      width: 'w-20',
      type: 'number',
      headerBgClass: defaultHeader
    },
    {
      key: 'jrc10',
      label: 'JRC10',
      width: 'w-20',
      type: 'number',
      headerBgClass: defaultHeader
    },
    {
      key: 'intemperismo',
      label: 'Grado Intemp. (ISRM)',
      width: 'w-20',
      type: 'select',
      headerBgClass: defaultHeader,
      renderCell: (row, _idx, isSelected) => {
        const style = getIntemperismoStyle(row.intemperismo, isDark);
        const disp = formatCodeDisplay(row.intemperismo);
        if (!isSelected) {
          return (
            <div className="w-full h-full flex items-center justify-center px-1" style={style}>
              <span className={`font-bold py-1.5 truncate text-center select-all ${disp.isEmpty ? 'text-slate-500 italic' : ''}`}>
                {disp.text}
              </span>
            </div>
          );
        }
        return (
          <div className="w-full h-full flex items-center justify-center px-1" style={style}>
            <select
              id={`lgg-cell-intemperismo-${row.originalIndex}`}
              value={row.intemperismo ?? ''}
              onChange={(e) => handleCellChange(row.originalIndex, 'intemperismo', e.target.value)}
              className="w-full bg-transparent border-0 py-1 text-center font-bold focus:outline-none cursor-pointer text-xs"
              style={{ color: style.color }}
            >
              <option value="" className={isDark ? "bg-navy-950 text-slate-500" : "bg-white text-slate-400"}>—</option>
              {SSOT_INTEMPERISMO_OPTIONS.map(opt => (
                <option key={opt} value={opt} className={isDark ? "bg-navy-950 text-slate-300" : "bg-white text-slate-800"}>
                  {opt === "-1" ? "S/D (-1)" : opt}
                </option>
              ))}
            </select>
          </div>
        );
      }
    },
    {
      key: 'relleno1',
      label: 'Tipo de Relleno 1',
      width: 'w-20',
      type: 'select',
      headerBgClass: defaultHeader,
      options: ['', ...SSOT_RELLENO1_OPTIONS]
    },
    {
      key: 'relleno2',
      label: 'Tipo de Relleno 2',
      width: 'w-20',
      type: 'select',
      headerBgClass: defaultHeader,
      renderCell: (row, _idx, isSelected) => {
        const disp = formatCodeDisplay(row.relleno2);
        if (!isSelected) {
          return (
            <span className={`block text-center truncate py-1.5 font-semibold select-all ${disp.isEmpty ? 'text-slate-500 italic' : disp.isNoData ? 'text-slate-400 text-[10px]' : 'text-slate-300'}`}>
              {disp.text}
            </span>
          );
        }
        return (
          <select
            id={`lgg-cell-relleno2-${row.originalIndex}`}
            value={row.relleno2 ?? ''}
            onChange={(e) => handleCellChange(row.originalIndex, 'relleno2', e.target.value)}
            className="w-full bg-transparent border-0 px-1 py-1 text-center text-slate-300 focus:outline-none cursor-pointer focus:ring-1 focus:ring-blue-500 rounded text-xs"
          >
            <option value="" className={isDark ? "bg-navy-950 text-slate-500" : "bg-white text-slate-400"}>—</option>
            {SSOT_RELLENO2_OPTIONS.map(opt => (
              <option key={opt} value={opt} className={isDark ? "bg-navy-950 text-slate-300" : "bg-white text-slate-800"}>
                {opt === "-1" ? "S/D (-1)" : opt}
              </option>
            ))}
          </select>
        );
      }
    },
    {
      key: 'espesor',
      label: 'Espesor Relleno (mm)',
      width: 'w-20',
      type: 'number',
      step: '0.1',
      headerBgClass: defaultHeader
    },
    {
      key: 'alert_abert_rell' as any,
      label: 'Abert./Rel',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: defaultHeader,
      renderCell: (row) => {
        const esp = asNonNegativeNum(row.espesor) ?? 0;
        const ab = asNonNegativeNum(row.abertura) ?? 0;
        const hasError = (esp > 0 && ab <= 0) || (esp === 0 && ab > 0);
        return (
          <FormulaTooltipTrigger formulaId="lgg_alert_abert_rell" params={{ abertura: ab, espesor: esp, valid: !hasError }} position="bottom">
            <div className="flex justify-center items-center py-1.5">
              {hasError ? (
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-red-500/10 text-red-500" title="Inconsistencia de Abertura vs Espesor">
                  <X size={14} className="stroke-[3]" />
                </span>
              ) : (
                <span className="inline-flex items-center justify-center p-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                  <Check size={14} className="stroke-[3]" />
                </span>
              )}
            </div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'agua_obs',
      label: 'Presen. Agua (ISRM)',
      width: 'w-20',
      type: 'select',
      headerBgClass: defaultHeader,
      renderCell: (row, _idx, isSelected) => {
        const style = getAguaStyle(row.agua_obs, isDark);
        const disp = formatCodeDisplay(row.agua_obs);
        if (!isSelected) {
          return (
            <div className="w-full h-full flex items-center justify-center px-1" style={style}>
              <span className={`font-bold py-1.5 truncate text-center select-all ${disp.isEmpty ? 'text-slate-500 italic' : ''}`}>
                {disp.text}
              </span>
            </div>
          );
        }
        return (
          <div className="w-full h-full flex items-center justify-center px-1" style={style}>
            <select
              id={`lgg-cell-agua_obs-${row.originalIndex}`}
              value={row.agua_obs ?? ''}
              onChange={(e) => handleCellChange(row.originalIndex, 'agua_obs', e.target.value)}
              className="w-full bg-transparent border-0 py-1 text-center font-bold focus:outline-none cursor-pointer text-xs"
              style={{ color: style.color }}
            >
              <option value="" className={isDark ? "bg-navy-950 text-slate-500" : "bg-white text-slate-400"}>—</option>
              {SSOT_AGUA_OPTIONS.map(opt => (
                <option key={opt} value={opt} className={isDark ? "bg-navy-950 text-slate-300" : "bg-white text-slate-800"}>
                  {opt === "-1" ? "S/D (-1)" : opt}
                </option>
              ))}
            </select>
          </div>
        );
      }
    },
    {
      key: 'geologo' as any,
      label: 'Geotécnico',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: defaultHeader,
      renderCell: (row) => <span className="w-full block px-2 py-1.5 text-center text-slate-400 font-medium">{lastRowGeologo(row.originalIndex) || '—'}</span>
    },
    {
      key: 'fecha' as any,
      label: 'Fecha',
      width: 'w-24',
      type: 'readonly',
      headerBgClass: defaultHeader,
      renderCell: (row) => <span className="w-full block px-2 py-1.5 text-center text-slate-400 font-medium">{lastRowFecha(row.originalIndex)}</span>
    },
    {
      key: 'comentarios',
      label: 'Comentarios',
      width: 'w-56',
      type: 'text',
      headerBgClass: defaultHeader
    },
    {
      key: 'rmr76Score' as any,
      label: "RMR'76",
      width: 'w-16',
      type: 'readonly',
      isStickyRight: true,
      stickyRight: 144,
      headerBgClass: amberGroupHeader,
      cellClassName: 'bg-amber-500/5',
      renderCell: (row) => {
        const score = row.rmr76Score;
        if (score === 'ERR') {
          return <div className="text-center text-red-500 font-black py-1.5">ERR</div>;
        }
        const calcRes = calculateRowRmr(row, 97.0);
        const scores = !calcRes.error && calcRes.scores ? { s: calcRes.scores.resistencia, rqd: calcRes.scores.rqd, sp: calcRes.scores.spacing_76, j: calcRes.scores.juntas_76, w: calcRes.scores.agua_76 } : undefined;
        return (
          <FormulaTooltipTrigger formulaId="rmr_total_76" params={scores} position="top">
            <div className="flex justify-center items-center py-1.5">
              <span className={`px-2.5 py-0.5 rounded text-xs font-black border ${score >= 81 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : score >= 61 ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' : score >= 41 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                {score}
              </span>
            </div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'rmr89Score' as any,
      label: "RMR'89",
      width: 'w-16',
      type: 'readonly',
      isStickyRight: true,
      stickyRight: 80,
      headerBgClass: fuchsiaGroupHeader,
      cellClassName: 'bg-fuchsia-500/5',
      renderCell: (row) => {
        const score = row.rmr89Score;
        if (score === 'ERR') {
          return <div className="text-center text-red-500 font-black py-1.5">ERR</div>;
        }
        const calcRes = calculateRowRmr(row, 97.0);
        const scores = !calcRes.error && calcRes.scores ? { s: calcRes.scores.resistencia, rqd: calcRes.scores.rqd, sp: calcRes.scores.spacing_89, j: calcRes.scores.juntas_89, w: calcRes.scores.agua_89 } : undefined;
        return (
          <FormulaTooltipTrigger formulaId="rmr_total_89" params={scores} position="top">
            <div className="flex justify-center items-center py-1.5">
              <span className={`px-2.5 py-0.5 rounded text-xs font-black border ${score >= 81 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : score >= 61 ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' : score >= 41 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                {score}
              </span>
            </div>
          </FormulaTooltipTrigger>
        );
      }
    },
    {
      key: 'accion' as any,
      label: 'Acciones',
      width: 'w-20',
      type: 'readonly',
      isStickyRight: true,
      stickyRight: 0,
      headerBgClass: stickyHeader,
      renderCell: (row, _idx, isSelected) => {
        if (!isSelected) {
          return null;
        }
        return (
          <div className="flex justify-center items-center gap-1.5 h-full bg-navy-950/95 px-1">
            <button
              onClick={() => insertCorridaRow(row.originalIndex)}
              className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-300 transition-all duration-150 active:scale-90 flex items-center justify-center shadow-sm cursor-pointer"
              title="Clonar esta corrida abajo"
            >
              <Copy size={13} />
            </button>
            <button
              onClick={() => deleteCorridaRow(row.originalIndex)}
              className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-all duration-150 active:scale-90 flex items-center justify-center shadow-sm cursor-pointer"
              title="Eliminar esta corrida"
            >
              <Trash2 size={13} />
            </button>
          </div>
        );
      }
    }
  ];
}