import { useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle,
  FileWarning,
  Layers,
  MapPin,
  Pickaxe,
  PieChart,
  Ruler,
  Scale,
  Tag,
} from 'lucide-react';
import { QaqcAlertFilterBar } from '../../../components/common/QaqcAlertFilterBar';
import type { EnsayoPlt } from '../../../types/taladro';
import type { ValidationAlert } from '../../../types/validation';
import { normalizeSeverityKey, type QaqcSeverityFilter } from '../../../utils/qaqcHelpers';
import { PltLithoBadge, PltUnitBadge } from '../PltLithoBadge';
import {
  ISRM_PALETTE,
  ISRM_TABLE,
  formatSampleCode,
  safeNumOrNull,
  safePositiveNum,
} from '../pltFormulas';

interface PltQaqcPanelProps {
  activeTaladroName?: string;
  proyecto?: string | null;
  ensayos_plt: EnsayoPlt[];
  alerts: ValidationAlert[];
  onFocusField?: (fieldId: string, rowIndex?: number, colKey?: string) => void;
  onSwitchTab?: (tab: 'plt' | 'qaqc') => void;
  darkMode?: boolean;
}

interface DonutSlice {
  key: string;
  label: string;
  sublabel?: string;
  count: number;
  colorHex: string;
}

interface NumericStats {
  count: number;
  min: number | null;
  max: number | null;
  avg: number | null;
  median: number | null;
  cv: number | null;
}

function computeStats(values: number[]): NumericStats {
  if (values.length === 0) {
    return { count: 0, min: null, max: null, avg: null, median: null, cv: null };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avg = sum / sorted.length;
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const variance =
    sorted.length > 1
      ? sorted.reduce((acc, v) => acc + (v - avg) ** 2, 0) / (sorted.length - 1)
      : 0;
  const std = Math.sqrt(variance);
  const cv = avg > 0 && sorted.length > 1 ? (std / avg) * 100 : null;
  return { count: sorted.length, min: sorted[0], max: sorted[sorted.length - 1], avg, median, cv };
}

function scaleFor(values: number[], floorMax: number) {
  const peak = values.length > 0 ? Math.max(...values) : 0;
  const top = Math.max(peak, floorMax);
  const rawStep = top / 4 || 1;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const n = rawStep / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
  const maximum = Math.ceil(top / step) * step;
  return {
    maximum,
    ticks: [0, step, step * 2, step * 3, maximum].filter((v, i, arr) => i === 0 || v <= maximum && arr[i - 1] !== v),
  };
}

function RangeLocatorBar({
  min,
  max,
  avg,
  accentBar,
  accentPin,
  unit = '',
  decimals = 1,
}: {
  min: number | null;
  max: number | null;
  avg: number | null;
  accentBar: string;
  accentPin: string;
  unit?: string;
  decimals?: number;
}) {
  const hasRange =
    typeof min === 'number' &&
    typeof max === 'number' &&
    typeof avg === 'number' &&
    Number.isFinite(min) &&
    Number.isFinite(max) &&
    Number.isFinite(avg) &&
    max > min;

  const pct = hasRange
    ? Math.max(4, Math.min(96, ((avg! - min!) / (max! - min!)) * 100))
    : 0;

  return (
    <span className="block w-full">
      <span className="relative block h-1.5 w-full rounded-full bg-slate-800/75" aria-hidden="true">
        {hasRange && (
          <>
            <span
              className={`block h-full rounded-full transition-all duration-500 ${accentBar}`}
              style={{ width: `${pct}%` }}
            />
            <span
              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full ring-2 ring-navy-950 shadow ${accentPin}`}
              style={{ left: `${pct}%` }}
            />
          </>
        )}
      </span>
      <span className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-400 tabular-nums">
        <span>{typeof min === 'number' ? `${min.toFixed(decimals)}${unit ? ` ${unit}` : ''}` : '—'}</span>
        <span>{typeof max === 'number' ? `${max.toFixed(decimals)}${unit ? ` ${unit}` : ''}` : '—'}</span>
      </span>
    </span>
  );
}

function PanelCard({
  title,
  badge,
  icon,
  rightSlot,
  children,
}: {
  title: string;
  badge?: string;
  icon: ReactNode;
  rightSlot?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="glass-panel flex h-full min-w-0 flex-col rounded-xl border border-navy-800 bg-navy-950/25 p-4 shadow-md sm:p-5">
      <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-navy-800/80 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {icon}
          <h3 className="text-sm font-bold text-slate-100 truncate">{title}</h3>
          {badge && (
            <span className="rounded-md border border-navy-800 bg-navy-900/50 px-2 py-0.5 text-[11px] font-semibold text-slate-400 whitespace-nowrap">
              {badge}
            </span>
          )}
        </div>
        {rightSlot}
      </div>
      <div className="flex flex-1 flex-col justify-between">{children}</div>
    </section>
  );
}

function InteractiveDonutChart({
  slices,
  total,
  centerLabel,
  emptyText,
}: {
  slices: DonutSlice[];
  total: number;
  centerLabel: string;
  emptyText: string;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const radius = 36;
  const circumference = 2 * Math.PI * radius;

  const activeSlice = useMemo(
    () => (hoveredKey ? slices.find((s) => s.key === hoveredKey && s.count > 0) || null : null),
    [slices, hoveredKey]
  );

  if (total === 0) {
    return (
      <div className="flex min-h-[168px] items-center justify-center rounded-lg border border-dashed border-navy-800/70 p-4 text-xs text-slate-400">
        {emptyText}
      </div>
    );
  }

  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 py-1">
      <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" role="img" aria-label={centerLabel}>
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="transparent"
            className="stroke-slate-800"
            strokeWidth="12"
          />
          {slices.map((slice) => {
            if (slice.count <= 0) return null;
            const fraction = slice.count / total;
            const dashLength = Math.max(fraction * circumference, 1.5);
            const dashArray = `${dashLength} ${circumference}`;
            const dashOffset = -cumulative * circumference;
            cumulative += fraction;
            const isHovered = hoveredKey === slice.key;
            const dimmed = hoveredKey !== null && !isHovered;

            return (
              <circle
                key={slice.key}
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke={slice.colorHex}
                strokeWidth={isHovered ? 15 : 12}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                opacity={dimmed ? 0.35 : 1}
                className="transition-all duration-200 cursor-pointer outline-none"
                onMouseEnter={() => setHoveredKey(slice.key)}
                onMouseLeave={() => setHoveredKey(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          {activeSlice ? (
            <>
              <span className="font-mono text-lg font-black text-slate-100 tabular-nums leading-none">
                {((activeSlice.count / total) * 100).toFixed(0)}%
              </span>
              <span className="mt-1 text-[11px] font-bold text-slate-300 leading-tight truncate max-w-full">
                {activeSlice.label}
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {activeSlice.count} / {total}
              </span>
            </>
          ) : (
            <>
              <span className="font-mono text-2xl font-black text-slate-100 tabular-nums leading-none">
                {total}
              </span>
              <span className="mt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {centerLabel}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="w-full flex-1 space-y-1 text-xs min-w-0">
        {slices.map((slice) => {
          const pct = total > 0 ? (slice.count / total) * 100 : 0;
          const isHovered = hoveredKey === slice.key;
          return (
            <div
              key={slice.key}
              onMouseEnter={() => slice.count > 0 && setHoveredKey(slice.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 transition-colors ${
                slice.count === 0
                  ? 'opacity-45'
                  : isHovered
                  ? 'bg-navy-900/70'
                  : 'hover:bg-navy-900/40'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.colorHex }}
                />
                <span className="font-semibold text-slate-200 truncate">
                  {slice.label}
                  {slice.sublabel && (
                    <span className="ml-1 font-normal text-slate-400">
                      {slice.sublabel}
                    </span>
                  )}
                </span>
              </div>
              <span className="font-mono text-xs font-bold text-slate-300 tabular-nums shrink-0">
                {slice.count}{' '}
                <span className="text-[11px] font-normal text-slate-400">
                  ({pct.toFixed(0)}%)
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function parseAlertFieldInfo(rawField?: string): { colKey: string; rowIdx?: number } {
  if (!rawField) return { colKey: 'd_mm', rowIdx: undefined };
  // Formato backend: "plt-cell-p_instr_kn-0" o "plt-p_instr_kn-0"
  const mCell = /^plt-cell-(.+)-(\d+)$/.exec(rawField);
  if (mCell) {
    return { colKey: mCell[1], rowIdx: Number(mCell[2]) };
  }
  const mPlt = /^plt-(.+)-(\d+)$/.exec(rawField);
  if (mPlt) {
    return { colKey: mPlt[1], rowIdx: Number(mPlt[2]) };
  }
  const stripped = rawField.replace(/^plt-cell-/, '').replace(/^plt-/, '');
  return { colKey: stripped, rowIdx: undefined };
}

function getAlertColumnLabel(colKey: string): string {
  switch (colKey) {
    case 'fecha': return 'Fecha';
    case 'nro_muestra': return 'Nro Muestra';
    case 'nro_caja': return 'Nro Caja';
    case 'corrida_desde': return 'Corrida Desde';
    case 'corrida_hasta': return 'Corrida Hasta';
    case 'from_m': return 'From (m)';
    case 'to_m': return 'To (m)';
    case 'long_de_muestra_mm': return 'Long. Muestra (L≥D)';
    case 'verif_corrida': return 'Verif. Corrida';
    case 'este_m': return 'Este (m)';
    case 'norte_m': return 'Norte (m)';
    case 'elevacion_msnm': return 'Elevación (msnm)';
    case 'diametro_taladro_nominacion': return 'Diám. Taladro';
    case 'd_mm': return 'Diámetro D';
    case 'p_instr_kn': return 'Fuerza P';
    case 'tipo_de_ensayo': return 'Tipo Ensayo';
    case 'tipo_rotura_code': return 'Tipo Rotura';
    case 'direccion_rotura_code': return 'Dir. Rotura';
    case 'ejecutadoPor': return 'Ejecutado por';
    case 'litologia_1': return 'Litología 1';
    case 'litologia_2': return 'Litología 2';
    case 'litologia_3': return 'Litología 3';
    case 'factor_k': return 'Factor K';
    case 'ucs': return 'Cálculo UCS';
    case 'observaciones': return 'Observaciones';
    default: return 'Ensayo PLT';
  }
}

export default function PltQaqcPanel({
  activeTaladroName = '',
  proyecto,
  ensayos_plt = [],
  alerts = [],
  onFocusField,
  onSwitchTab,
}: PltQaqcPanelProps) {
  const [severityFilter, setSeverityFilter] = useState<QaqcSeverityFilter>('ALL');
  const [specimenMetric, setSpecimenMetric] = useState<'ucs' | 'p_instr_kn'>('ucs');

  const safePlts = Array.isArray(ensayos_plt) ? ensayos_plt : [];
  const safeAlerts = Array.isArray(alerts) ? alerts : [];

  const pltAlerts = useMemo(
    () =>
      safeAlerts.filter((a) => {
        const fid = a?.fieldId || a?.field || '';
        return fid.startsWith('plt-');
      }),
    [safeAlerts]
  );

  const analysis = useMemo(() => {
    const intact = safePlts.filter(
      (r) => String(r?.tipo_rotura_code || '').trim().toUpperCase() === 'M'
    );

    const pVals: number[] = [];
    let pOver60 = 0;
    let valL = 0;
    let valC = 0;
    let bothValid = 0;

    const fracCounts: Record<string, number> = { M: 0, E: 0, C: 0, SIN: 0 };
    const typeCounts: Record<string, number> = { D: 0, A: 0, B: 0, I: 0, SIN: 0 };
    const lithoMap = new Map<
      string,
      { l1: string; l2: string; l3: string; tipo: string; count: number }
    >();

    for (const row of safePlts) {
      const p = safePositiveNum(row?.p_instr_kn);
      if (p !== null) {
        pVals.push(p);
        if (p > 60) pOver60++;
      }

      const d = safePositiveNum(row?.d_mm);
      const lm = safePositiveNum(row?.long_de_muestra_mm);
      const okL =
        lm !== null && d !== null ? lm + 1e-6 >= d : row?.verif_de_longitud === 'OK';
      const okC = row?.verif_corrida === 'OK';
      if (okL) valL++;
      if (okC) valC++;
      if (okL && okC) bothValid++;

      const rot = String(row?.tipo_rotura_code || '').trim().toUpperCase();
      if (rot === 'M' || rot === 'E' || rot === 'C') fracCounts[rot]++;
      else fracCounts.SIN++;

      const tp = String(row?.tipo_de_ensayo || '').trim().toUpperCase();
      if (tp === 'D' || tp === 'A' || tp === 'B' || tp === 'I') typeCounts[tp]++;
      else typeCounts.SIN++;

      const l1 = String(row?.litologia_1 || '').trim().toUpperCase();
      const l2 = String(row?.litologia_2 || '').trim().toUpperCase();
      const l3 = String(row?.litologia_3 || '').trim().toUpperCase();
      if (l1 && l1 !== '-1') {
        const key = `${l1}|${l2}|${l3}`;
        const prev = lithoMap.get(key);
        if (prev) prev.count++;
        else {
          lithoMap.set(key, {
            l1,
            l2: l2 === '-1' ? '' : l2,
            l3: l3 === '-1' ? '' : l3,
            tipo: String(row?.tipo_litologico || ''),
            count: 1,
          });
        }
      }
    }

    const is50Vals = intact
      .map((r) => safePositiveNum(r?.is_50_mpa))
      .filter((v): v is number => v !== null);
    const ucsVals = intact
      .map((r) => safePositiveNum(r?.ucs))
      .filter((v): v is number => v !== null);
    const kVals = intact
      .map((r) => safePositiveNum(r?.factor_k))
      .filter((v): v is number => v !== null);

    const isrmCounts: Record<string, number> = {};
    ISRM_TABLE.forEach((r) => {
      isrmCounts[r.indice.toUpperCase()] = 0;
    });
    for (const row of intact) {
      const cls = String(row?.isrm_indice_r || '').trim().toUpperCase();
      if (cls in isrmCounts) isrmCounts[cls]++;
    }

    const alertSummary = pltAlerts.reduce(
      (acc, a) => {
        const k = normalizeSeverityKey(a?.type);
        acc[k]++;
        return acc;
      },
      { CRITICA: 0, ADVERTENCIA: 0, VACIO: 0 }
    );

    const total = safePlts.length;
    return {
      total,
      intactCount: intact.length,
      nonIntactCount: total - intact.length,
      valL,
      valC,
      bothValid,
      bothValidPct: total > 0 ? (bothValid / total) * 100 : 0,
      valLPct: total > 0 ? (valL / total) * 100 : 0,
      valCPct: total > 0 ? (valC / total) * 100 : 0,
      pStats: computeStats(pVals),
      pOver60,
      is50Stats: computeStats(is50Vals),
      ucsStats: computeStats(ucsVals),
      kStats: computeStats(kVals),
      fracCounts,
      typeCounts,
      isrmCounts,
      lithoEntries: Array.from(lithoMap.values()).sort((a, b) => b.count - a.count),
      alertSummary,
    };
  }, [safePlts, pltAlerts]);

  const isrmSlices: DonutSlice[] = useMemo(
    () =>
      [...ISRM_TABLE].reverse().map((r) => {
        const keyUp = r.indice.toUpperCase();
        return {
          key: keyUp,
          label: r.indice,
          sublabel: r.denominacion,
          count: analysis.isrmCounts[keyUp] || 0,
          colorHex: (ISRM_PALETTE[keyUp] || ISRM_PALETTE['Sin clase']).hex,
        };
      }),
    [analysis.isrmCounts]
  );

  const fractureSlices: DonutSlice[] = useMemo(
    () => [
      { key: 'M', label: 'M · Matriz', sublabel: '(Intacta)', count: analysis.fracCounts.M, colorHex: '#10b981' },
      { key: 'E', label: 'E · Estructura', count: analysis.fracCounts.E, colorHex: '#f59e0b' },
      { key: 'C', label: 'C · Combinada', count: analysis.fracCounts.C, colorHex: '#06b6d4' },
      { key: 'SIN', label: 'Sin clasificar', count: analysis.fracCounts.SIN, colorHex: '#64748b' },
    ],
    [analysis.fracCounts]
  );

  const specimenBars = useMemo(() => {
    const sliced = safePlts.slice(0, 18);
    return sliced.map((row, idx) => ({
      idx,
      row,
      label: row.nro_muestra || `M${String(idx + 1).padStart(2, '0')}`,
      val:
        specimenMetric === 'ucs'
          ? safeNumOrNull(row?.ucs) ?? 0
          : safeNumOrNull(row?.p_instr_kn) ?? 0,
    }));
  }, [safePlts, specimenMetric]);

  const specimenChartScale = useMemo(() => {
    const values = specimenBars.map((b) => b.val);
    return scaleFor(values, specimenMetric === 'p_instr_kn' ? 60 : 50);
  }, [specimenBars, specimenMetric]);

  const filteredAlerts = useMemo(() => {
    return [...pltAlerts]
      .filter((a) => severityFilter === 'ALL' || normalizeSeverityKey(a?.type) === severityFilter)
      .sort((a, b) => {
        const rank = (t?: string) =>
          normalizeSeverityKey(t) === 'CRITICA'
            ? 0
            : normalizeSeverityKey(t) === 'VACIO'
            ? 1
            : 2;
        return rank(a?.type) - rank(b?.type);
      });
  }, [pltAlerts, severityFilter]);

  const triggerFocus = (fieldId: string, rowIdx?: number, colKey?: string) => {
    if (onSwitchTab) onSwitchTab('plt');
    setTimeout(() => {
      onFocusField?.(fieldId, rowIdx, colKey);
    }, 100);
  };

  return (
    <div className="space-y-5 pb-10 text-left select-none animate-fade-in">
      {/* 1. KPIs del Sondaje */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <article className="glass-panel flex min-h-32 flex-col justify-between gap-2 rounded-xl border border-navy-800 bg-navy-950/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-cyan-700 px-2 py-1 text-[11px] font-extrabold text-white">
              <Layers size={13} /> Muestras
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-400">DDH</span>
          </div>
          <div className="font-mono text-2xl font-black text-slate-100 tabular-nums leading-tight">
            {analysis.total}
          </div>
          <div className="text-[11px] font-medium text-slate-400">
            {analysis.intactCount} Tipo M · {analysis.nonIntactCount} E/C/otro
          </div>
        </article>

        <article className="glass-panel flex min-h-32 flex-col justify-between gap-2 rounded-xl border border-navy-800 bg-navy-950/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-2 py-1 text-[11px] font-extrabold text-white">
              <Ruler size={13} /> Validez DDH
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-400">
              {analysis.bothValid}/{analysis.total}
            </span>
          </div>
          <div>
            <div className="font-mono text-2xl font-black text-slate-100 tabular-nums leading-tight">
              {analysis.bothValidPct.toFixed(0)}%
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800/75 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                style={{ width: `${analysis.bothValidPct}%` }}
              />
            </div>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            L≥D: {analysis.valL}/{analysis.total} · Corrida: {analysis.valC}/{analysis.total}
          </div>
        </article>

        <article className="glass-panel flex min-h-32 flex-col justify-between gap-2 rounded-xl border border-navy-800 bg-navy-950/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-700 px-2 py-1 text-[11px] font-extrabold text-white">
              <Scale size={13} /> Carga P
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-400">kN</span>
          </div>
          <div>
            <div className="font-mono text-2xl font-black text-slate-100 tabular-nums leading-tight">
              {analysis.pStats.avg !== null ? analysis.pStats.avg.toFixed(2) : '—'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {analysis.pOver60 > 0 ? `${analysis.pOver60} sobre 60 kN` : 'Promedio sondaje'}
            </div>
          </div>
          <RangeLocatorBar
            min={analysis.pStats.min}
            max={analysis.pStats.max}
            avg={analysis.pStats.avg}
            accentBar="bg-amber-600 dark:bg-amber-500"
            accentPin="bg-amber-500 dark:bg-amber-300"
            decimals={1}
          />
        </article>

        <article className="glass-panel flex min-h-32 flex-col justify-between gap-2 rounded-xl border border-navy-800 bg-navy-950/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-700 px-2 py-1 text-[11px] font-extrabold text-white">
              <Activity size={13} /> Is(50) M
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-400">MPa</span>
          </div>
          <div>
            <div className="font-mono text-2xl font-black text-slate-100 tabular-nums leading-tight">
              {analysis.is50Stats.avg !== null ? analysis.is50Stats.avg.toFixed(2) : '—'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Factor K: {analysis.kStats.avg !== null ? analysis.kStats.avg.toFixed(2) : '—'}
            </div>
          </div>
          <RangeLocatorBar
            min={analysis.is50Stats.min}
            max={analysis.is50Stats.max}
            avg={analysis.is50Stats.avg}
            accentBar="bg-sky-600 dark:bg-sky-500"
            accentPin="bg-sky-500 dark:bg-sky-300"
            decimals={2}
          />
        </article>

        <article className="glass-panel flex min-h-32 flex-col justify-between gap-2 rounded-xl border border-navy-800 bg-navy-950/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-700 px-2 py-1 text-[11px] font-extrabold text-white">
              <Pickaxe size={13} /> UCS M
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-400">MPa</span>
          </div>
          <div>
            <div className="font-mono text-2xl font-black text-slate-100 tabular-nums leading-tight">
              {analysis.ucsStats.avg !== null ? analysis.ucsStats.avg.toFixed(1) : '—'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Med: {analysis.ucsStats.median !== null ? analysis.ucsStats.median.toFixed(1) : '—'} · CV:{' '}
              {analysis.ucsStats.cv !== null ? `${analysis.ucsStats.cv.toFixed(0)}%` : '—'}
            </div>
          </div>
          <RangeLocatorBar
            min={analysis.ucsStats.min}
            max={analysis.ucsStats.max}
            avg={analysis.ucsStats.avg}
            accentBar="bg-cyan-600 dark:bg-cyan-400"
            accentPin="bg-cyan-500 dark:bg-cyan-300"
            decimals={1}
          />
        </article>

        <article className="glass-panel flex min-h-32 flex-col justify-between gap-2 rounded-xl border border-navy-800 bg-navy-950/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-extrabold text-white ${
                analysis.alertSummary.CRITICA > 0
                  ? 'bg-red-700'
                  : pltAlerts.length > 0
                  ? 'bg-amber-700'
                  : 'bg-emerald-700'
              }`}
            >
              <AlertTriangle size={13} /> Alertas
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-400">QA/QC</span>
          </div>
          <div>
            <div className="font-mono text-2xl font-black text-slate-100 tabular-nums leading-tight">
              {pltAlerts.length}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {pltAlerts.length === 0 ? 'Sondaje conforme' : activeTaladroName || 'PLT Regular'}
            </div>
          </div>
          <div className="flex flex-wrap gap-1 font-mono text-[10px] font-bold">
            {analysis.alertSummary.CRITICA > 0 && (
              <span className="rounded px-1.5 py-0.5 bg-red-700 text-white">
                {analysis.alertSummary.CRITICA} crít.
              </span>
            )}
            {analysis.alertSummary.VACIO > 0 && (
              <span className="rounded px-1.5 py-0.5 bg-violet-700 text-white">
                {analysis.alertSummary.VACIO} vac.
              </span>
            )}
            {analysis.alertSummary.ADVERTENCIA > 0 && (
              <span className="rounded px-1.5 py-0.5 bg-amber-700 text-white">
                {analysis.alertSummary.ADVERTENCIA} avis.
              </span>
            )}
          </div>
        </article>
      </div>

      {/* 2. Gráficos de anillo + comparativa por probeta */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard
          title="Distribución ISRM"
          badge="Solo Tipo M · Suelo/R0–R6"
          icon={
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <PieChart size={16} />
            </span>
          }
        >
          <InteractiveDonutChart
            slices={isrmSlices}
            total={analysis.intactCount}
            centerLabel="Tipo M"
            emptyText="Sin ensayos Tipo M clasificados en ISRM."
          />
        </PanelCard>

        <PanelCard
          title="Modos de rotura y geometría DDH"
          badge={`${analysis.total} muestras`}
          icon={
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-700 text-white">
              <Layers size={16} />
            </span>
          }
        >
          <div className="space-y-4">
            <InteractiveDonutChart
              slices={fractureSlices}
              total={analysis.total}
              centerLabel="Muestras"
              emptyText="Sin muestras registradas en este sondaje."
            />

            <div className="grid grid-cols-2 gap-3 border-t border-navy-800/70 pt-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                  <span>Longitud (L ≥ D)</span>
                  <span className="font-mono text-slate-400">
                    {analysis.valL}/{analysis.total} ({analysis.valLPct.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800/75 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${analysis.valLPct}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                  <span>En Corrida LGG</span>
                  <span className="font-mono text-slate-400">
                    {analysis.valC}/{analysis.total} ({analysis.valCPct.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800/75 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-cyan-600 transition-all duration-500"
                    style={{ width: `${analysis.valCPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </PanelCard>

        <PanelCard
          title="Comparativa por muestra"
          badge={specimenMetric === 'ucs' ? 'MPa · clic para enfocar' : 'kN · límite 60 kN'}
          icon={
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-700 text-white">
              <BarChart3 size={16} />
            </span>
          }
          rightSlot={
            <div className="inline-flex rounded-lg border border-navy-800 bg-navy-900/60 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setSpecimenMetric('ucs')}
                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                  specimenMetric === 'ucs'
                    ? 'bg-cyan-700 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                UCS (MPa)
              </button>
              <button
                type="button"
                onClick={() => setSpecimenMetric('p_instr_kn')}
                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                  specimenMetric === 'p_instr_kn'
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Carga P (kN)
              </button>
            </div>
          }
        >
          {specimenBars.length === 0 ? (
            <div className="flex min-h-[210px] items-center justify-center rounded-lg border border-dashed border-navy-800/70 text-xs text-slate-400">
              Sin muestras para graficar.
            </div>
          ) : (
            <div className="flex flex-1 flex-col overflow-x-auto pb-1">
              <div
                style={{ minWidth: Math.max(260, specimenBars.length * 46 + 44) }}
                className="flex flex-1 flex-col"
              >
                <div className="relative ml-10 mt-3 flex-1 min-h-[12.5rem] border-b border-l border-navy-800">
                  {specimenChartScale.ticks.slice(1).map((tick) => (
                    <div
                      key={tick}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 border-t border-navy-800/60"
                      style={{ bottom: `${(tick / specimenChartScale.maximum) * 100}%` }}
                    >
                      <span className="absolute right-full mr-2 -translate-y-1/2 font-mono text-[10px] text-slate-400">
                        {tick}
                      </span>
                    </div>
                  ))}
                  <div className="relative z-10 flex h-full items-end gap-2 px-2">
                    {specimenBars.map(({ idx, row, label, val }) => {
                      const heightPct = val > 0 ? Math.max(4, (val / specimenChartScale.maximum) * 100) : 0;
                      const barCls =
                        specimenMetric === 'ucs'
                          ? 'bg-cyan-600 hover:bg-cyan-500'
                          : val > 60
                          ? 'bg-rose-600 hover:bg-rose-500'
                          : 'bg-amber-600 hover:bg-amber-500';
                      return (
                        <button
                          key={row.id ?? idx}
                          type="button"
                          onClick={() => triggerFocus(`plt-cell-${specimenMetric}-${idx}`, idx, specimenMetric)}
                          title={`${formatSampleCode(activeTaladroName, label)}: ${val.toFixed(2)}`}
                          className="group flex flex-1 min-w-[26px] max-w-[44px] h-full flex-col items-center justify-end cursor-pointer"
                        >
                          <span className="mb-1 font-mono text-[10px] font-bold text-slate-400 group-hover:text-cyan-400">
                            {val > 0 ? (specimenMetric === 'ucs' ? val.toFixed(0) : val.toFixed(1)) : ''}
                          </span>
                          <span
                            className={`w-full rounded-t-md transition-all ${barCls}`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="ml-10 mt-1.5 flex gap-2 px-2">
                  {specimenBars.map(({ idx, label }) => (
                    <div key={idx} className="flex-1 min-w-[26px] max-w-[44px] text-center font-mono text-[10px] font-bold text-slate-400 truncate">
                      {label}
                    </div>
                  ))}
                </div>
              </div>
              {safePlts.length > 18 && (
                <p className="mt-2 text-[10px] text-slate-400 text-right">
                  Mostrando primeras 18 de {safePlts.length} muestras
                </p>
              )}
            </div>
          )}
        </PanelCard>

        <PanelCard
          title="Litologías y tipos de ensayo"
          badge={`${analysis.lithoEntries.length} litologías`}
          icon={
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-700 text-white">
              <Tag size={16} />
            </span>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { key: 'D', label: 'Diametral (D)', cls: 'text-cyan-400' },
                { key: 'A', label: 'Axial (A)', cls: 'text-sky-400' },
                { key: 'B', label: 'Bloque (B)', cls: 'text-indigo-400' },
                { key: 'I', label: 'Irregular (I)', cls: 'text-amber-400' },
              ].map((t) => (
                <div key={t.key} className="rounded-lg border border-navy-800/70 bg-navy-950/35 px-2.5 py-2 text-center">
                  <div className="text-[10px] font-bold uppercase text-slate-400">{t.label}</div>
                  <div className={`font-mono text-lg font-black ${t.cls}`}>
                    {analysis.typeCounts[t.key] || 0}
                  </div>
                </div>
              ))}
            </div>

            {analysis.lithoEntries.length === 0 ? (
              <p className="text-xs text-slate-400">Sin litologías registradas.</p>
            ) : (
              <div className="space-y-1.5 max-h-[168px] overflow-y-auto pr-1">
                {analysis.lithoEntries.slice(0, 6).map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 rounded-lg border border-navy-800/70 bg-navy-950/35 px-2.5 py-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-1 min-w-0">
                      <PltLithoBadge code={item.l1} proyecto={proyecto} />
                      {item.l2 && <PltLithoBadge code={item.l2} proyecto={proyecto} />}
                      {item.l3 && <PltLithoBadge code={item.l3} proyecto={proyecto} />}
                      {item.tipo && <PltUnitBadge grupo={item.tipo} />}
                    </div>
                    <span className="font-mono text-xs font-black text-slate-300 shrink-0">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </PanelCard>
      </div>

      {/* 3. Listado Interactivo de Alertas QA/QC PLT */}
      <section className="glass-panel p-4 sm:p-5 rounded-xl border border-navy-800 bg-navy-950/25 space-y-4 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-slate-100">Alertas QA/QC PLT</h3>
            <span className="rounded-md border border-navy-700/70 bg-navy-900/50 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-300">
              {pltAlerts.length}
            </span>
          </div>
          <QaqcAlertFilterBar
            alerts={pltAlerts}
            value={severityFilter}
            onChange={setSeverityFilter}
          />
        </div>

        <div className="space-y-2">
          {pltAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center border border-dashed border-navy-800 rounded-lg">
              <CheckCircle size={32} className="text-emerald-500/40 mb-1.5" />
              <p className="text-xs font-bold text-slate-200">
                Sin observaciones en {activeTaladroName || 'este sondaje'}
              </p>
            </div>
          ) : (
            filteredAlerts.map((alert, idx) => {
              const rawFieldId = alert.fieldId ?? alert.field ?? '';
              const { colKey, rowIdx } = parseAlertFieldInfo(rawFieldId);
              const rowObj = rowIdx !== undefined ? safePlts[rowIdx] : null;
              const sev = normalizeSeverityKey(alert.type);
              const isCritical = sev === 'CRITICA';
              const isVacio = sev === 'VACIO';
              const colLabel = getAlertColumnLabel(colKey);

              const cardTone = isCritical
                ? 'bg-red-500/5 border-red-500/25 hover:bg-red-500/10 hover:border-red-500/40'
                : isVacio
                ? 'bg-violet-500/5 border-violet-500/25 hover:bg-violet-500/15 hover:border-violet-500/40'
                : 'bg-amber-500/5 border-amber-500/25 hover:bg-amber-500/10 hover:border-amber-500/40';

              const pillTone = isCritical
                ? 'bg-red-700 text-white'
                : isVacio
                ? 'bg-violet-700 text-white'
                : 'bg-amber-700 text-white';

              return (
                <div
                  key={`${rawFieldId}-${idx}`}
                  onClick={() => triggerFocus(rawFieldId, rowIdx, colKey)}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-all hover:translate-x-0.5 flex flex-wrap justify-between items-center gap-3 ${cardTone}`}
                >
                  <div className="flex gap-3 items-start flex-1 min-w-0">
                    {isCritical ? (
                      <AlertOctagon size={17} className="text-red-400 shrink-0 mt-0.5" />
                    ) : isVacio ? (
                      <FileWarning size={17} className="text-violet-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle size={17} className="text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full ${pillTone}`}>
                          {isCritical ? 'Crítico' : isVacio ? 'Obligatorio' : 'Aviso'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-navy-900/70 border border-navy-700 text-slate-300">
                          <MapPin size={10} className="text-cyan-400 shrink-0" />
                          {rowObj?.nro_muestra
                            ? formatSampleCode(activeTaladroName, rowObj.nro_muestra)
                            : rowIdx !== undefined
                            ? `Fila #${rowIdx + 1}`
                            : activeTaladroName || 'PLT'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-navy-900/70 border border-navy-700 text-slate-300">
                          <Tag size={10} className="shrink-0" />
                          {colLabel}
                        </span>
                      </div>
                      <p className="text-xs leading-snug text-slate-200 font-medium">
                        {alert.message}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerFocus(rawFieldId, rowIdx, colKey);
                    }}
                    className="flex items-center gap-1 bg-navy-950 hover:bg-navy-900 border border-navy-800 hover:border-cyan-500/50 text-slate-300 hover:text-cyan-300 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer"
                  >
                    <span>Corregir</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
