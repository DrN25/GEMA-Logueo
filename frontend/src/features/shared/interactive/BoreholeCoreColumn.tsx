import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Home } from 'lucide-react';
import type { Corrida, CorridaEnriquecida } from '../../lgg/useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import type { ValidationAlert } from '../../../types/validation';
import { resolveLithologyStyleEntry } from '../../../utils/catalogData';
import { parseScalarState } from '../../../utils/numericCell';
import { FullscreenButton } from '../../../components/ui/FullscreenModal';
import {
  STRUCTURE_VISUAL_META,
  getModuleRowAlerts,
  getPredominantRunSeverity,
  partitionRunAlerts,
} from './sharedInteractiveHelpers';
import './interactive.css';

type ZoomLevel = 'ALL' | 'SEGMENT' | 'RUN';

export type BoreholeCoreCorrida = Partial<CorridaEnriquecida> &
  Pick<Corrida, 'corrida' | 'de' | 'a' | 'lito1'>;

export interface RunPlotBounds {
  de: number;
  a: number;
  isDraft: boolean;
}

export interface RunZoomWindow {
  center: number;
  span: number;
}

/** Calcula los límites visuales de una corrida, asignando un tramo provisional de 1.5 m a corridas nuevas sin `hasta`. */
export function resolveRunPlotBounds(c: BoreholeCoreCorrida | undefined): RunPlotBounds | null {
  if (!c) return null;
  const deRaw: unknown = c.de;
  if (deRaw === '' || deRaw === null || deRaw === undefined) return null;
  const de = Number(deRaw);
  if (!Number.isFinite(de) || de < 0) return null;

  const aRaw: unknown = c.a;
  const hasA = aRaw !== '' && aRaw !== null && aRaw !== undefined;
  const aNum = hasA ? Number(aRaw) : NaN;
  if (Number.isFinite(aNum) && aNum > de) {
    return { de, a: aNum, isDraft: false };
  }
  return { de, a: Math.round((de + 1.5) * 10) / 10, isDraft: true };
}

/** Ventana de cámara centrada para el zoom de corrida sin alterar la selección al hacer scroll. */
export function computeRunZoomWindow(bounds: RunPlotBounds | null, totalDepth: number): RunZoomWindow {
  const safeTotal = Math.max(1.5, totalDepth);
  const runLen = bounds ? Math.max(0.2, bounds.a - bounds.de) : 1.5;
  const span = Math.max(1.4, Math.min(safeTotal, Math.min(4.5, Math.max(runLen * 1.8, 1.8))));
  const rawCenter = bounds ? (bounds.de + bounds.a) / 2 : span / 2;
  const half = span / 2;
  const center = Math.max(half, Math.min(Math.max(half, safeTotal - half), rawCenter));
  return { center, span };
}

/** Evita que separadores repetidos cada ~1px oscurezcan toda la columna litológica en vista Todo. */
export function shouldDrawRunDivider(idx: number, bh: number, pxSinceLast: number): boolean {
  if (idx <= 0) return false;
  if (bh >= 5) return true;
  return pxSinceLast >= 5;
}

interface BoreholeCoreColumnProps {
  corridas: BoreholeCoreCorrida[];
  discontinuidades: Discontinuidad[];
  selectedIndex: number;
  selectedDiscIndex?: number | null;
  focusMode?: 'run' | 'structure';
  onSelectCorrida: (index: number) => void;
  onSelectDiscontinuidad: (discIndex: number, parentRunIdx: number) => void;
  alerts: ValidationAlert[];
  sondajeName?: string;
  proyecto?: string;
  profFinalEoh?: number;
  darkMode?: boolean;
  /** Variante grande para el modal de pantalla completa. */
  large?: boolean;
  /** Nivel de zoom inicial (el modal arranca ya acercado a la corrida activa). */
  initialLevel?: ZoomLevel;
  /** Si se provee, muestra el botón (solo icono) de pantalla completa. */
  onOpenFullscreen?: () => void;
}

export interface TooltipStructSummary {
  tipo: string;
  dip: number | null;
  color: string;
}

export interface RunTelemetryCardProps {
  corrida: BoreholeCoreCorrida;
  runIndex: number;
  runStructs: TooltipStructSummary[];
  criticalCount: number;
  vacioCount: number;
  warningCount: number;
  proyecto?: string;
  darkMode?: boolean;
  variant?: 'tooltip' | 'panel';
}

interface TooltipAnchor {
  corrida: BoreholeCoreCorrida;
  runIndex: number;
  runStructs: TooltipStructSummary[];
  criticalCount: number;
  vacioCount: number;
  warningCount: number;
  x: number;
  y: number;
}

interface StructureTooltipAnchor {
  discIndex: number;
  parentRunIdx: number;
  depth: number;
  tipo: string;
  label: string;
  color: string;
  dipVal: number | null;
  azimuthVal: number | null;
  x: number;
  y: number;
}

/** Tramo (m) que agrupa el primer zoom: una corrida mide <= 1.6 m, así que ~10 m diferencia bien incluso corridas cortas. */
const SEGMENT_M = 10;
/** Por encima de este rango visible (m) los planos de estructuras se resumen como ticks laterales. */
const STRUCT_DETAIL_MAX_SPAN_M = 30;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

function niceStep(span: number, plotPx: number, minPx = 28): number {
  const steps = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100];
  for (const s of steps) {
    if ((s / span) * plotPx >= minPx) return s;
  }
  return 100;
}

function getContrastInk(hexBg: string): string {
  const clean = hexBg.replace('#', '');
  if (clean.length !== 6) return '#0f172a';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.56 ? '#0f172a' : '#ffffff';
}

interface MetricTone {
  box: string;
  text: string;
  bar: string;
  tag: string;
}

function getRecTone(pct: number, darkMode: boolean): { box: string; text: string; bar: string } {
  if (!Number.isFinite(pct)) {
    return {
      box: darkMode ? 'bg-[#111c33] border-[#334155]' : 'bg-[#f1f5f9] border-[#cbd5e1]',
      text: darkMode ? 'text-[#cbd5e1]' : 'text-[#334155]',
      bar: 'bg-slate-500',
    };
  }
  if (pct > 100) {
    return {
      box: darkMode ? 'bg-[#350d16] border-[#f43f5e]/55' : 'bg-[#fff1f2] border-[#e11d48]',
      text: darkMode ? 'text-[#fb7185]' : 'text-[#be123c]',
      bar: 'bg-rose-500',
    };
  }
  if (pct >= 90) {
    return {
      box: darkMode ? 'bg-[#062c22] border-[#10b981]/50' : 'bg-[#ecfdf5] border-[#10b981]',
      text: darkMode ? 'text-[#34d399]' : 'text-[#047857]',
      bar: 'bg-emerald-500',
    };
  }
  if (pct >= 75) {
    return {
      box: darkMode ? 'bg-[#082f49] border-[#06b6d4]/50' : 'bg-[#ecfeff] border-[#0891b2]',
      text: darkMode ? 'text-[#22d3ee]' : 'text-[#0e7490]',
      bar: 'bg-cyan-500',
    };
  }
  if (pct >= 50) {
    return {
      box: darkMode ? 'bg-[#2c1f07] border-[#f59e0b]/50' : 'bg-[#fffbeb] border-[#d97706]',
      text: darkMode ? 'text-[#fbbf24]' : 'text-[#b45309]',
      bar: 'bg-amber-500',
    };
  }
  return {
    box: darkMode ? 'bg-[#311608] border-[#f97316]/50' : 'bg-[#fff7ed] border-[#ea580c]',
    text: darkMode ? 'text-[#fb923c]' : 'text-[#c2410c]',
    bar: 'bg-orange-500',
  };
}

function getRqdTone(pct: number, darkMode: boolean): MetricTone {
  if (!Number.isFinite(pct)) {
    return {
      box: darkMode ? 'bg-[#111c33] border-[#334155]' : 'bg-[#f1f5f9] border-[#cbd5e1]',
      text: darkMode ? 'text-[#cbd5e1]' : 'text-[#334155]',
      bar: 'bg-slate-500',
      tag: 'S/D',
    };
  }
  if (pct >= 90) {
    return {
      box: darkMode ? 'bg-[#062c22] border-[#10b981]/50' : 'bg-[#ecfdf5] border-[#10b981]',
      text: darkMode ? 'text-[#34d399]' : 'text-[#047857]',
      bar: 'bg-emerald-500',
      tag: 'Excelente',
    };
  }
  if (pct >= 75) {
    return {
      box: darkMode ? 'bg-[#082f49] border-[#06b6d4]/50' : 'bg-[#ecfeff] border-[#0891b2]',
      text: darkMode ? 'text-[#22d3ee]' : 'text-[#0e7490]',
      bar: 'bg-cyan-500',
      tag: 'Buena',
    };
  }
  if (pct >= 50) {
    return {
      box: darkMode ? 'bg-[#2c1f07] border-[#f59e0b]/50' : 'bg-[#fffbeb] border-[#d97706]',
      text: darkMode ? 'text-[#fbbf24]' : 'text-[#b45309]',
      bar: 'bg-amber-500',
      tag: 'Regular',
    };
  }
  if (pct >= 25) {
    return {
      box: darkMode ? 'bg-[#311608] border-[#f97316]/50' : 'bg-[#fff7ed] border-[#ea580c]',
      text: darkMode ? 'text-[#fb923c]' : 'text-[#c2410c]',
      bar: 'bg-orange-500',
      tag: 'Mala',
    };
  }
  return {
    box: darkMode ? 'bg-[#350d16] border-[#f43f5e]/55' : 'bg-[#fff1f2] border-[#e11d48]',
    text: darkMode ? 'text-[#fb7185]' : 'text-[#be123c]',
    bar: 'bg-rose-500',
    tag: 'Muy Mala',
  };
}

function getRmrTone(score: number | 'ERR' | undefined, rmrClass: string | undefined, darkMode: boolean): MetricTone {
  if (score === undefined) {
    return {
      box: darkMode ? 'bg-[#111c33] border-[#334155]' : 'bg-[#f1f5f9] border-[#cbd5e1]',
      text: darkMode ? 'text-[#cbd5e1]' : 'text-[#334155]',
      bar: 'bg-slate-500',
      tag: rmrClass || '—',
    };
  }
  if (score === 'ERR' || !Number.isFinite(score)) {
    return {
      box: darkMode ? 'bg-[#350d16] border-[#f43f5e]/55' : 'bg-[#fff1f2] border-[#e11d48]',
      text: darkMode ? 'text-[#fb7185]' : 'text-[#be123c]',
      bar: 'bg-rose-500',
      tag: 'Error',
    };
  }
  if (score >= 81) {
    return {
      box: darkMode ? 'bg-[#062c22] border-[#10b981]/50' : 'bg-[#ecfdf5] border-[#10b981]',
      text: darkMode ? 'text-[#34d399]' : 'text-[#047857]',
      bar: 'bg-emerald-500',
      tag: rmrClass || 'Muy Buena',
    };
  }
  if (score >= 61) {
    return {
      box: darkMode ? 'bg-[#082f49] border-[#06b6d4]/50' : 'bg-[#ecfeff] border-[#0891b2]',
      text: darkMode ? 'text-[#22d3ee]' : 'text-[#0e7490]',
      bar: 'bg-cyan-500',
      tag: rmrClass || 'Buena',
    };
  }
  if (score >= 41) {
    return {
      box: darkMode ? 'bg-[#2c1f07] border-[#f59e0b]/50' : 'bg-[#fffbeb] border-[#d97706]',
      text: darkMode ? 'text-[#fbbf24]' : 'text-[#b45309]',
      bar: 'bg-amber-500',
      tag: rmrClass || 'Regular',
    };
  }
  if (score >= 21) {
    return {
      box: darkMode ? 'bg-[#311608] border-[#f97316]/50' : 'bg-[#fff7ed] border-[#ea580c]',
      text: darkMode ? 'text-[#fb923c]' : 'text-[#c2410c]',
      bar: 'bg-orange-500',
      tag: rmrClass || 'Mala',
    };
  }
  return {
    box: darkMode ? 'bg-[#350d16] border-[#f43f5e]/55' : 'bg-[#fff1f2] border-[#e11d48]',
    text: darkMode ? 'text-[#fb7185]' : 'text-[#be123c]',
    bar: 'bg-rose-500',
    tag: rmrClass || 'Muy Mala',
  };
}

function useFloatingPosition(x: number, y: number) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const pad = 12;
    const gap = 14;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const px = x + gap + w <= window.innerWidth - pad ? x + gap : Math.max(pad, x - w - gap);
    const py = Math.max(pad, Math.min(y - 24, window.innerHeight - h - pad));
    el.style.left = `${px}px`;
    el.style.top = `${py}px`;
  }, [x, y]);
  return ref;
}

/** Tarjeta técnica compartida entre el tooltip flotante del cilindro y la vista fija en pantalla completa. */
export function RunTelemetryCard({
  corrida,
  runIndex,
  runStructs,
  criticalCount,
  vacioCount,
  warningCount,
  proyecto,
  darkMode = true,
  variant = 'tooltip',
}: RunTelemetryCardProps) {
  const litoStyle = resolveLithologyStyleEntry(corrida.lito1, proyecto);
  const aRaw: unknown = corrida.a;
  const aNum = aRaw !== '' && aRaw !== null && aRaw !== undefined ? Number(aRaw) : NaN;
  const deNum = Number(corrida.de);
  const deLabel = Number.isFinite(deNum) ? deNum.toFixed(2) : String(corrida.de ?? '—');
  const hasHasta = Number.isFinite(aNum) && Number.isFinite(deNum) && aNum > deNum;
  const hastaLabel = hasHasta ? `${aNum.toFixed(2)} m` : 'Pend.';
  const perfLen = hasHasta ? `${(aNum - deNum).toFixed(2)} m` : '—';

  const recNum = parseFloat(String(corrida.rec_pct ?? ''));
  const rqdNum = parseFloat(String(corrida.rqd_pct ?? ''));
  const recTone = getRecTone(recNum, darkMode);
  const rqdTone = getRqdTone(rqdNum, darkMode);
  const rmrTone = getRmrTone(corrida.rmr89Score, corrida.rmr89Class, darkMode);

  const recScalar = parseScalarState(corrida.rec_m);
  const recMeterVal =
    recScalar.status === 'VALID' && recScalar.value !== null
      ? `${recScalar.value.toFixed(2)} m`
      : recScalar.status === 'NO_DATA'
        ? 'S/I'
        : '—';

  const isPanel = variant === 'panel';
  const visibleStructs = isPanel ? runStructs : runStructs.slice(0, 4);
  const hiddenCount = isPanel ? 0 : Math.max(0, runStructs.length - visibleStructs.length);
  const totalAlerts = criticalCount + vacioCount + warningCount;

  const badgeTone = {
    critical: darkMode
      ? 'bg-[#350d16] text-[#fb7185] border-[#f43f5e]/50'
      : 'bg-[#fff1f2] text-[#be123c] border-[#e11d48]',
    vacio: darkMode
      ? 'bg-[#2e1065]/75 text-[#d8b4fe] border-[#a855f7]/50'
      : 'bg-[#faf5ff] text-[#7e22ce] border-[#9333ea]',
    warning: darkMode
      ? 'bg-[#2c1f07] text-[#fbbf24] border-[#f59e0b]/50'
      : 'bg-[#fffbeb] text-[#b45309] border-[#d97706]',
    ok: darkMode
      ? 'bg-[#062c22] text-[#34d399] border-[#10b981]/50'
      : 'bg-[#ecfdf5] text-[#047857] border-[#10b981]',
  };

  return (
    <div
      className={`rounded-2xl border overflow-hidden ${
        isPanel ? 'w-full shadow-lg' : 'w-72 shadow-2xl'
      } ${
        darkMode
          ? 'bg-[#0b1324] border-[#334155] text-[#f1f5f9]'
          : 'bg-white border-[#cbd5e1] text-[#0f172a]'
      }`}
    >
      {/* Banda superior con color litológico */}
      <div className="h-1.5 w-full" style={{ backgroundColor: litoStyle?.bg || '#64748b' }} />

      <div className={isPanel ? 'p-4 space-y-3' : 'p-3.5 space-y-2.5'}>
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-current/10">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`${isPanel ? 'text-base' : 'text-sm'} font-black tracking-tight`}>
              Corrida #{runIndex + 1}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-xs font-mono font-bold ${
                darkMode ? 'bg-[#172542] text-[#93c5fd]' : 'bg-[#eff6ff] text-[#1d4ed8]'
              }`}
            >
              {perfLen}
            </span>
          </div>
          <span className="text-xs font-mono font-bold tabular-nums opacity-80 shrink-0">
            {deLabel} → {hastaLabel}
          </span>
        </div>

        {/* Litología combinada + contexto adicional en vista fija */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-block w-3.5 h-3.5 rounded-sm border border-slate-500 shrink-0"
              style={{ backgroundColor: litoStyle?.bg || '#94a3b8' }}
            />
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className={`${isPanel ? 'text-base' : 'text-sm'} font-black truncate`}>
                {corrida.lito1 || 'Sin litología'}
              </span>
              {[corrida.lito2, corrida.lito3].filter(Boolean).length > 0 && (
                <span className="text-xs font-semibold opacity-75 truncate">
                  · {[corrida.lito2, corrida.lito3].filter(Boolean).join(' / ')}
                </span>
              )}
            </div>
          </div>

          {isPanel && (corrida.resistencia || corrida.geologo) && (
            <div className="flex items-center gap-1.5 shrink-0">
              {corrida.resistencia && corrida.resistencia !== '-1' && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                    darkMode
                      ? 'bg-[#172542] border-[#334155] text-slate-200'
                      : 'bg-slate-100 border-slate-300 text-slate-800'
                  }`}
                >
                  {corrida.resistencia}
                </span>
              )}
              {corrida.geologo && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold border ${
                    darkMode
                      ? 'bg-[#0f172a] border-[#334155] text-cyan-300'
                      : 'bg-sky-50 border-sky-200 text-sky-800'
                  }`}
                >
                  {corrida.geologo}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Tarjetas métricas coloreadas por estado con alineación uniforme */}
        <div className="grid grid-cols-3 gap-2 tabular-nums items-stretch">
          <div className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1 min-w-0 ${recTone.box}`}>
            <span className="block text-xs font-bold opacity-80 leading-none">Rec.</span>
            <span className={`block ${isPanel ? 'text-lg' : 'text-base'} font-black leading-tight ${recTone.text}`}>
              {corrida.rec_pct !== undefined ? `${corrida.rec_pct}%` : '—'}
            </span>
            <div className="space-y-1">
              <div className={`h-1 w-full rounded-full overflow-hidden ${darkMode ? 'bg-white/10' : 'bg-black/10'}`}>
                <div
                  className={`h-full rounded-full ${recTone.bar}`}
                  style={{ width: `${Number.isFinite(recNum) ? clamp(recNum, 0, 100) : 0}%` }}
                />
              </div>
              <span className={`block text-[11px] font-mono font-bold leading-none ${recTone.text}`}>
                {recMeterVal}
              </span>
            </div>
          </div>

          <div className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1 min-w-0 ${rqdTone.box}`}>
            <span className="block text-xs font-bold opacity-80 leading-none">RQD</span>
            <span className={`block ${isPanel ? 'text-lg' : 'text-base'} font-black leading-tight ${rqdTone.text}`}>
              {corrida.rqd_pct !== undefined ? `${corrida.rqd_pct}%` : '—'}
            </span>
            <span className={`block text-xs font-bold leading-none truncate ${rqdTone.text}`}>
              {rqdTone.tag}
            </span>
          </div>

          <div className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1 min-w-0 ${rmrTone.box}`}>
            <span className="block text-xs font-bold opacity-80 leading-none">RMR &apos;89</span>
            <span className={`block ${isPanel ? 'text-lg' : 'text-base'} font-black leading-tight ${rmrTone.text}`}>
              {corrida.rmr89Score ?? '—'}
            </span>
            <span className={`block text-xs font-bold leading-none truncate ${rmrTone.text}`}>
              {rmrTone.tag}
            </span>
          </div>
        </div>

        {/* Estructuras del tramo */}
        {runStructs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            {visibleStructs.map((st, i) => (
              <span
                key={i}
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold ${
                  darkMode ? 'bg-[#172542]' : 'bg-[#f1f5f9]'
                }`}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: st.color }}
                />
                <span>{st.dip !== null ? `${st.tipo} ${Math.round(st.dip)}°` : st.tipo}</span>
              </span>
            ))}
            {hiddenCount > 0 && (
              <span className="text-xs font-bold opacity-75">+{hiddenCount} más</span>
            )}
          </div>
        )}

        {/* Estado final QA/QC */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-current/10 text-xs">
          <span className="font-semibold opacity-80">
            {runStructs.length} estructura{runStructs.length === 1 ? '' : 's'}
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {totalAlerts === 0 ? (
              <span className={`px-2 py-0.5 rounded-full border font-black ${badgeTone.ok}`}>
                Sin alertas
              </span>
            ) : (
              <>
                {criticalCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full border font-black ${badgeTone.critical}`}>
                    {criticalCount} crít.
                  </span>
                )}
                {vacioCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full border font-black ${badgeTone.vacio}`}>
                    {vacioCount} vacío
                  </span>
                )}
                {warningCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full border font-black ${badgeTone.warning}`}>
                    {warningCount} adv.
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CoreBandTooltip({
  anchor,
  proyecto,
  darkMode,
}: {
  anchor: TooltipAnchor;
  proyecto?: string;
  darkMode: boolean;
}) {
  const { corrida, runIndex, runStructs, criticalCount, vacioCount, warningCount, x, y } = anchor;
  const ref = useFloatingPosition(x, y);

  return createPortal(
    <div ref={ref} role="tooltip" className="lgg-popover-in fixed z-[170] pointer-events-none">
      <RunTelemetryCard
        corrida={corrida}
        runIndex={runIndex}
        runStructs={runStructs}
        criticalCount={criticalCount}
        vacioCount={vacioCount}
        warningCount={warningCount}
        proyecto={proyecto}
        darkMode={darkMode}
        variant="tooltip"
      />
    </div>,
    document.body
  );
}

function StructureMarkerTooltip({
  anchor,
  darkMode,
}: {
  anchor: StructureTooltipAnchor;
  darkMode: boolean;
}) {
  const { depth, tipo, label, color, dipVal, azimuthVal, parentRunIdx, x, y } = anchor;
  const ref = useFloatingPosition(x, y);

  const dipDefined = dipVal !== null && dipVal >= 0 && dipVal <= 90;
  const azDefined = azimuthVal !== null && azimuthVal >= 0 && azimuthVal <= 360;
  const dipAngle = dipDefined ? clamp(dipVal!, 0, 90) : 0;

  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      className={`lgg-popover-in fixed z-[175] w-64 rounded-2xl border overflow-hidden shadow-2xl pointer-events-none ${
        darkMode
          ? 'bg-[#0b1324] border-[#334155] text-[#f1f5f9]'
          : 'bg-white border-[#cbd5e1] text-[#0f172a]'
      }`}
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: color }} />

      <div className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-current/10">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="px-2 py-0.5 rounded-md text-xs font-black text-white shrink-0"
              style={{ backgroundColor: color }}
            >
              {tipo}
            </span>
            <span className="text-xs font-black truncate">{label}</span>
          </div>
          <span className="text-xs font-mono font-bold tabular-nums opacity-85 shrink-0">
            {depth.toFixed(2)} m
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 tabular-nums">
          <div
            className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 ${
              darkMode ? 'bg-[#111c33] border-[#334155]' : 'bg-[#f8fafc] border-[#cbd5e1]'
            }`}
          >
            <div>
              <span className="block text-xs font-bold opacity-75">Dip</span>
              <span className="text-sm font-black">{dipDefined ? `${dipVal}°` : 'S/I'}</span>
            </div>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
              <line x1="2" y1="12" x2="22" y2="12" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2 2" />
              <line
                x1="12"
                y1="12"
                x2={12 + Math.cos((dipAngle * Math.PI) / 180) * 9}
                y2={12 + Math.sin((dipAngle * Math.PI) / 180) * 9}
                stroke={color}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div
            className={`rounded-xl border px-2.5 py-2 ${
              darkMode ? 'bg-[#111c33] border-[#334155]' : 'bg-[#f8fafc] border-[#cbd5e1]'
            }`}
          >
            <span className="block text-xs font-bold opacity-75">Azimuth</span>
            <span className="text-sm font-black">{azDefined ? `${azimuthVal}°` : 'S/I'}</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1 border-t border-current/10">
          <span className="font-bold opacity-80">
            {parentRunIdx >= 0 ? `Corrida #${parentRunIdx + 1}` : 'Sin corrida'}
          </span>
          <span className="font-bold" style={{ color }}>
            Clic para seleccionar
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function BoreholeCoreColumn({
  corridas,
  discontinuidades,
  selectedIndex,
  selectedDiscIndex = null,
  focusMode = 'run',
  onSelectCorrida,
  onSelectDiscontinuidad,
  alerts,
  sondajeName,
  proyecto,
  profFinalEoh,
  darkMode = true,
  large = false,
  initialLevel = 'ALL',
  onOpenFullscreen,
}: BoreholeCoreColumnProps) {
  const uid = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const bandRefs = useRef<(SVGGElement | null)[]>([]);

  const [level, setLevel] = useState<ZoomLevel>(initialLevel);
  const [windowStart, setWindowStart] = useState(0);
  const [runView, setRunView] = useState<RunZoomWindow | null>(null);
  const [tooltip, setTooltip] = useState<TooltipAnchor | null>(null);
  const [structTooltip, setStructTooltip] = useState<StructureTooltipAnchor | null>(null);

  // Geometría compacta y centrada: cilindro amplio, eje limpio y margen lateral justo para micro-marcadores
  const svgWidth = 148;
  const svgHeight = large ? 760 : 520;
  const plotTop = 14;
  const plotBottom = svgHeight - 14;
  const plotHeight = plotBottom - plotTop;
  const axisX = 34;
  const colX = 44;
  const colW = 84;
  const colRight = colX + colW;

  const runBounds = useMemo(() => corridas.map((c) => resolveRunPlotBounds(c)), [corridas]);

  const totalDepth = useMemo(() => {
    const maxA = runBounds.reduce((m, b) => (b && b.a > m ? b.a : m), 0);
    return Math.max(Number(profFinalEoh) || 0, maxA, 1.5);
  }, [runBounds, profFinalEoh]);

  const maxWindowStart = Math.max(0, totalDepth - SEGMENT_M);
  const selBounds = runBounds[selectedIndex] ?? null;
  const selMid = selBounds ? (selBounds.de + selBounds.a) / 2 : 0;

  const selectedDiscDepth = useMemo(() => {
    if (selectedDiscIndex === null || selectedDiscIndex === undefined || selectedDiscIndex < 0) {
      return null;
    }
    const st = parseScalarState(discontinuidades[selectedDiscIndex]?.profundidad);
    return st.status === 'VALID' && st.value !== null ? st.value : null;
  }, [discontinuidades, selectedDiscIndex]);

  const focusMidDepth =
    focusMode === 'structure' && selectedDiscDepth !== null ? selectedDiscDepth : selMid;

  const centeredWindowStart = (mid: number) => round1(clamp(mid - SEGMENT_M / 2, 0, maxWindowStart));

  const getTargetRunWindow = (): RunZoomWindow => {
    if (focusMode === 'structure' && selectedDiscDepth !== null) {
      const span = Math.max(1.4, Math.min(totalDepth, 2.4));
      const half = span / 2;
      const center = Math.max(half, Math.min(Math.max(half, totalDepth - half), selectedDiscDepth));
      return { center, span };
    }
    return computeRunZoomWindow(selBounds, totalDepth);
  };

  useEffect(() => {
    if (initialLevel === 'SEGMENT' && (selBounds || selectedDiscDepth !== null)) {
      setWindowStart(centeredWindowStart(focusMidDepth));
    } else if (initialLevel === 'RUN' && (selBounds || selectedDiscDepth !== null)) {
      setRunView(getTargetRunWindow());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { minDepth, maxDepth } = useMemo(() => {
    if (level === 'ALL') return { minDepth: 0, maxDepth: totalDepth };
    if (level === 'SEGMENT') {
      const ws = clamp(windowStart, 0, maxWindowStart);
      return { minDepth: ws, maxDepth: Math.min(totalDepth, ws + SEGMENT_M) };
    }
    const cam = runView ?? getTargetRunWindow();
    const half = cam.span / 2;
    const minD = clamp(cam.center - half, 0, Math.max(0, totalDepth - cam.span));
    return { minDepth: minD, maxDepth: Math.min(totalDepth, minD + cam.span) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, windowStart, maxWindowStart, totalDepth, selBounds, runView, focusMode, selectedDiscDepth]);

  const depthSpan = Math.max(0.2, maxDepth - minDepth);
  const yOf = (depth: number) =>
    plotTop + ((clamp(depth, minDepth, maxDepth) - minDepth) / depthSpan) * plotHeight;

  useEffect(() => {
    if (!selBounds && selectedDiscDepth === null) return;
    if (level === 'SEGMENT') {
      setWindowStart((prev) => {
        const ws = clamp(prev, 0, maxWindowStart);
        return focusMidDepth < ws || focusMidDepth > ws + SEGMENT_M
          ? centeredWindowStart(focusMidDepth)
          : prev;
      });
    } else if (level === 'RUN') {
      setRunView(getTargetRunWindow());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIndex, selectedDiscIndex, focusMode, level, maxWindowStart, focusMidDepth, totalDepth]);

  // Rueda en 1er zoom (SEGMENT) y 2do zoom (RUN): desplaza el tramo visible SIN cambiar la corrida seleccionada
  const wheelStateRef = useRef({ level, maxWindowStart, totalDepth });
  wheelStateRef.current = { level, maxWindowStart, totalDepth };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const st = wheelStateRef.current;
      if (st.level === 'ALL') return;
      e.preventDefault();
      const dir = e.deltaY > 0 ? 1 : -1;
      if (st.level === 'SEGMENT') {
        setWindowStart((prev) => round1(clamp(prev + dir * 2, 0, st.maxWindowStart)));
      } else {
        setRunView((prev) => {
          const base = prev ?? { center: st.totalDepth / 2, span: 2 };
          const half = base.span / 2;
          const step = clamp(base.span * 0.28, 0.25, 0.85);
          const nextCenter = clamp(
            base.center + dir * step,
            half,
            Math.max(half, st.totalDepth - half)
          );
          return { center: nextCenter, span: base.span };
        });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const clear = () => {
      setTooltip(null);
      setStructTooltip(null);
    };
    window.addEventListener('scroll', clear, true);
    return () => window.removeEventListener('scroll', clear, true);
  }, []);

  // Estructuras dentro del rango visible
  const structures = useMemo(() => {
    const items: {
      discIndex: number;
      depth: number;
      parentRunIdx: number;
      rawY: number;
      labelY: number;
      dipVal: number | null;
      azimuthVal: number | null;
      color: string;
      tipo: string;
      label: string;
    }[] = [];
    discontinuidades.forEach((disc, discIndex) => {
      const st = parseScalarState(disc.profundidad);
      if (st.status !== 'VALID' || st.value === null) return;
      const d = st.value;
      if (d < minDepth - 1e-4 || d > maxDepth + 1e-4) return;
      const parentRunIdx = runBounds.findIndex((b) => b !== null && d >= b.de - 1e-4 && d <= b.a + 1e-4);
      const dipSt = parseScalarState(disc.dip);
      const azSt = parseScalarState(disc.azimuth);
      const tipo = String(disc.tipo_estructura || '').trim();
      const meta = STRUCTURE_VISUAL_META[tipo] ?? {
        color: '#94a3b8',
        label: tipo || 'Discontinuidad',
        short: !tipo || tipo === '-1' ? 'S/T' : tipo,
      };
      const rawY = yOf(d);
      items.push({
        discIndex,
        depth: d,
        parentRunIdx,
        rawY,
        labelY: rawY,
        dipVal: dipSt.status === 'VALID' ? dipSt.value : null,
        azimuthVal: azSt.status === 'VALID' ? azSt.value : null,
        color: meta.color,
        tipo: meta.short,
        label: meta.label,
      });
    });
    items.sort((a, b) => a.rawY - b.rawY);
    for (let i = 1; i < items.length; i++) {
      if (items[i].labelY - items[i - 1].labelY < 10) items[i].labelY = items[i - 1].labelY + 10;
    }
    return items.filter((it) => it.labelY <= plotBottom + 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discontinuidades, runBounds, minDepth, maxDepth, depthSpan, plotHeight]);

  const structDetailVisible = level !== 'ALL' && depthSpan <= STRUCT_DETAIL_MAX_SPAN_M;

  const segments = useMemo(() => {
    const out: { start: number; end: number; y0: number; y1: number }[] = [];
    const n = Math.ceil(totalDepth / SEGMENT_M);
    for (let i = 0; i < n; i++) {
      const start = i * SEGMENT_M;
      const end = Math.min(totalDepth, start + SEGMENT_M);
      out.push({
        start,
        end,
        y0: plotTop + (start / totalDepth) * plotHeight,
        y1: plotTop + (end / totalDepth) * plotHeight,
      });
    }
    return out;
  }, [totalDepth, plotHeight]);

  const segLabelEvery = Math.max(1, Math.ceil(22 / Math.max(1, plotHeight / Math.max(1, segments.length))));

  const zoomTicks = useMemo(() => {
    if (level === 'ALL') return [];
    const step = niceStep(depthSpan, plotHeight);
    const first = Math.ceil(minDepth / step) * step;
    const out: { depth: number; y: number }[] = [];
    for (let d = first; d <= maxDepth + 1e-6; d += step) {
      out.push({ depth: Number(d.toFixed(2)), y: yOf(d) });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, depthSpan, minDepth, maxDepth, plotHeight]);

  const handleBandClick = (idx: number) => {
    onSelectCorrida(idx);
  };

  const handleBandKeyDown = (e: ReactKeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = Math.min(corridas.length - 1, idx + 1);
      onSelectCorrida(next);
      bandRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = Math.max(0, idx - 1);
      onSelectCorrida(next);
      bandRefs.current[next]?.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectCorrida(idx);
    }
  };

  const handleContainerKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === 'Escape' && level !== 'ALL') {
      e.stopPropagation();
      setLevel(level === 'RUN' ? 'SEGMENT' : 'ALL');
    }
  };

  const enterSegmentZoom = () => {
    if (level === 'ALL' && (selBounds || selectedDiscDepth !== null)) {
      setWindowStart(centeredWindowStart(focusMidDepth));
    }
    setLevel('SEGMENT');
  };

  const enterRunZoom = () => {
    setRunView(getTargetRunWindow());
    setLevel('RUN');
  };

  const isStructureFocus =
    focusMode === 'structure' && selectedDiscIndex !== null && selectedDiscIndex >= 0;

  const getRunStructSummaries = (de: number, a: number): TooltipStructSummary[] => {
    const out: TooltipStructSummary[] = [];
    for (const d of discontinuidades) {
      const st = parseScalarState(d.profundidad);
      if (st.status !== 'VALID' || st.value === null) continue;
      if (st.value < de - 1e-4 || st.value > a + 1e-4) continue;
      const tipo = String(d.tipo_estructura || '').trim();
      const meta = STRUCTURE_VISUAL_META[tipo] ?? {
        color: '#94a3b8',
        label: tipo,
        short: !tipo || tipo === '-1' ? 'S/T' : tipo,
      };
      const dipSt = parseScalarState(d.dip);
      out.push({
        tipo: meta.short,
        dip: dipSt.status === 'VALID' ? dipSt.value : null,
        color: meta.color,
      });
    }
    return out;
  };

  const axisStroke = darkMode ? '#64748b' : '#475569';
  const tickText = darkMode ? '#cbd5e1' : '#334155';
  const coreBorder = darkMode ? '#64748b' : '#475569';
  const ringColor = '#06b6d4';

  const crumbBase =
    'flex-1 inline-flex items-center justify-center gap-1 h-7 px-1.5 rounded-md text-xs font-bold border transition-colors cursor-pointer';
  const crumbIdle = 'lgg-toggle-idle hover:border-cyan-500/50 hover:text-cyan-400';
  const crumbActive = 'border-cyan-500/60 bg-cyan-500/15 text-cyan-400';

  const trimmedName = (sondajeName || '').trim();
  let lastDividerY = -Infinity;

  return (
    <section
      aria-label="Perfil interactivo del sondaje"
      onKeyDown={handleContainerKeyDown}
      className="lgg-subblock-surface rounded-xl border p-2.5 flex flex-col gap-2 h-full min-h-0"
    >
      <div className="flex items-center justify-between gap-1.5 min-w-0 shrink-0">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-100 truncate">
          {trimmedName ? `SONDAJE ${trimmedName}` : 'SONDAJE'}
        </h4>
        {onOpenFullscreen && (
          <FullscreenButton onClick={onOpenFullscreen} title="Ver sondaje en pantalla completa" />
        )}
      </div>

      {/* Control jerárquico explícito de zoom: Todo > Zoom > #N */}
      <nav aria-label="Nivel de zoom" className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setLevel('ALL')}
          aria-pressed={level === 'ALL'}
          className={`${crumbBase} ${level === 'ALL' ? crumbActive : crumbIdle}`}
          title="Ver todo el sondaje"
        >
          <Home size={12} />
          <span>Todo</span>
        </button>
        <ChevronRight size={13} className="text-slate-400 shrink-0" aria-hidden="true" />
        <button
          type="button"
          onClick={enterSegmentZoom}
          aria-pressed={level === 'SEGMENT'}
          className={`${crumbBase} ${level === 'SEGMENT' ? crumbActive : crumbIdle}`}
          title="Acercar tramo de 10 m"
        >
          <span>Zoom</span>
        </button>
        <ChevronRight size={13} className="text-slate-400 shrink-0" aria-hidden="true" />
        <button
          type="button"
          onClick={enterRunZoom}
          aria-pressed={level === 'RUN'}
          className={`${crumbBase} tabular-nums ${level === 'RUN' ? crumbActive : crumbIdle}`}
          title={
            isStructureFocus
              ? `Acercar a Est. #${selectedDiscIndex + 1}`
              : `Acercar a Corrida #${selectedIndex + 1}`
          }
        >
          <span>{isStructureFocus ? `Est. #${selectedDiscIndex + 1}` : `#${selectedIndex + 1}`}</span>
        </button>
      </nav>

      <div
        ref={wrapRef}
        className={`lgg-core-well w-full flex-1 rounded-lg border p-1 overflow-hidden flex items-center justify-center ${
          large ? 'min-h-0' : 'min-h-[240px]'
        }`}
      >
        <svg
          key={level}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          preserveAspectRatio="xMidYMid meet"
          role="group"
          aria-label="Tubo de testigo con litología y estructuras"
          className={`lgg-zoom-in mx-auto block select-none ${
            large ? 'w-full h-full max-w-full max-h-full' : 'w-full h-full max-h-[560px]'
          }`}
        >
          <defs>
            <linearGradient id={`${uid}-core`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={darkMode ? '#334155' : '#cbd5e1'} />
              <stop offset="35%" stopColor={darkMode ? '#475569' : '#e2e8f0'} />
              <stop offset="100%" stopColor={darkMode ? '#1e293b' : '#94a3b8'} />
            </linearGradient>
            <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#000" stopOpacity="0.08" />
              <stop offset="28%" stopColor="#fff" stopOpacity="0.16" />
              <stop offset="70%" stopColor="#fff" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#000" stopOpacity="0.10" />
            </linearGradient>
            <clipPath id={`${uid}-clip`}>
              <rect x={0} y={plotTop - 1} width={svgWidth} height={plotHeight + 2} />
            </clipPath>
          </defs>

          {/* Eje izquierdo */}
          <line x1={axisX} x2={axisX} y1={plotTop} y2={plotBottom} stroke={axisStroke} strokeWidth={1.2} />

          {level === 'ALL' ? (
            <g aria-label="Tramos de profundidad">
              {segments.map((s, i) => {
                const hasSelected = focusMidDepth >= s.start && focusMidDepth <= s.end;
                return (
                  <g key={s.start}>
                    {hasSelected && (
                      <rect x={2} y={s.y0} width={colX - 2} height={Math.max(2, s.y1 - s.y0)} fill="#06b6d4" fillOpacity={0.16} />
                    )}
                    <line x1={axisX - 4} x2={axisX} y1={s.y0} y2={s.y0} stroke={axisStroke} />
                    {i % segLabelEvery === 0 && (
                      <text x={axisX - 6} y={s.y0 + 1} textAnchor="end" dominantBaseline="central" fontSize={12} fontWeight={600} fill={tickText} pointerEvents="none">
                        {s.start}
                      </text>
                    )}
                    <rect
                      className="lgg-seg-hit"
                      x={2}
                      y={s.y0}
                      width={colX - 2}
                      height={Math.max(2, s.y1 - s.y0)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Acercar al tramo ${s.start} a ${round1(s.end)} metros`}
                      onClick={() => {
                        setWindowStart(round1(clamp(s.start, 0, maxWindowStart)));
                        setLevel('SEGMENT');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setWindowStart(round1(clamp(s.start, 0, maxWindowStart)));
                          setLevel('SEGMENT');
                        }
                      }}
                    >
                      <title>{`Acercar ${s.start}–${round1(s.end)} m`}</title>
                    </rect>
                  </g>
                );
              })}
            </g>
          ) : (
            <g pointerEvents="none">
              {zoomTicks.map((t) => (
                <g key={t.depth}>
                  <line x1={axisX - 4} x2={colX} y1={t.y} y2={t.y} stroke={axisStroke} strokeOpacity={0.5} strokeDasharray="2 2" />
                  <text x={axisX - 6} y={t.y} textAnchor="end" dominantBaseline="central" fontSize={12} fontWeight={600} fill={tickText}>
                    {t.depth}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Cuerpo del cilindro */}
          <path
            d={`M ${colX} ${plotTop} V ${plotBottom} a ${colW / 2} 5 0 0 0 ${colW} 0 V ${plotTop} Z`}
            fill={`url(#${uid}-core)`}
            stroke={coreBorder}
            strokeWidth={1.2}
          />
          <ellipse cx={colX + colW / 2} cy={plotTop} rx={colW / 2} ry={5} fill={darkMode ? '#475569' : '#cbd5e1'} stroke={coreBorder} />

          {/* Corridas: bloques continuos con separador negro escalado a la densidad */}
          <g clipPath={`url(#${uid}-clip)`}>
            {corridas.map((c, idx) => {
              const b = runBounds[idx];
              if (!b) return null;
              if (b.a < minDepth || b.de > maxDepth) return null;

              const y0 = yOf(b.de);
              const y1 = yOf(b.a);
              const bh = Math.max(1.2, y1 - y0);
              const isSelected = idx === selectedIndex;
              const style = resolveLithologyStyleEntry(c.lito1, proyecto);
              const bgHex = style?.bg || '#64748b';
              const runAlerts = level === 'ALL' ? [] : getModuleRowAlerts(alerts, 'lgg-cell', idx);
              const { critical, warning, vacio } = partitionRunAlerts(runAlerts);
              const predominant = getPredominantRunSeverity(critical.length, vacio.length, warning.length);

              const drawDivider = shouldDrawRunDivider(idx, bh, y0 - lastDividerY);
              if (drawDivider) lastDividerY = y0;

              return (
                <g
                  key={`${c.id ?? 'new'}-${idx}`}
                  ref={(el) => {
                    bandRefs.current[idx] = el;
                  }}
                  className="lgg-band cursor-pointer"
                  role="button"
                  tabIndex={isSelected ? 0 : -1}
                  aria-pressed={isSelected}
                  aria-label={`Corrida ${idx + 1}: ${b.de} a ${b.isDraft ? 'pendiente' : `${b.a} m`}, ${c.lito1 || 'sin litología'}`}
                  onClick={() => handleBandClick(idx)}
                  onKeyDown={(e) => handleBandKeyDown(e, idx)}
                  onPointerEnter={(e) => {
                    const part = partitionRunAlerts(getModuleRowAlerts(alerts, 'lgg-cell', idx));
                    setStructTooltip(null);
                    setTooltip({
                      corrida: c,
                      runIndex: idx,
                      runStructs: getRunStructSummaries(b.de, b.a),
                      criticalCount: part.critical.length,
                      vacioCount: part.vacio.length,
                      warningCount: part.warning.length,
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                  onPointerMove={(e) =>
                    setTooltip((prev) => (prev && prev.runIndex === idx ? { ...prev, x: e.clientX, y: e.clientY } : prev))
                  }
                  onPointerLeave={() => setTooltip(null)}
                >
                  <rect
                    className="lgg-band-focus"
                    x={colX + 1}
                    y={y0}
                    width={colW - 2}
                    height={bh}
                    fill={b.isDraft ? (darkMode ? '#1e293b' : '#cbd5e1') : bgHex}
                    fillOpacity={b.isDraft ? 0.72 : 1}
                  />
                  {!b.isDraft && (
                    <rect x={colX + 1} y={y0} width={colW - 2} height={bh} fill={`url(#${uid}-sheen)`} pointerEvents="none" />
                  )}

                  {drawDivider && (
                    <line
                      x1={colX + 1}
                      x2={colRight - 1}
                      y1={y0}
                      y2={y0}
                      stroke="#000000"
                      strokeOpacity={bh >= 10 ? 0.85 : bh >= 5 ? 0.55 : 0.25}
                      strokeWidth={bh >= 10 ? 0.9 : 0.55}
                      pointerEvents="none"
                    />
                  )}

                  {predominant && (
                    <rect
                      x={colX - 4.5}
                      y={y0}
                      width={3.5}
                      height={bh}
                      rx={1.5}
                      fill={
                        predominant === 'CRITICA'
                          ? '#ef4444'
                          : predominant === 'VACIO'
                            ? '#a855f7'
                            : '#eab308'
                      }
                      pointerEvents="none"
                    />
                  )}

                  {bh >= 15 && (c.lito1 || b.isDraft) && (
                    <text
                      x={colX + colW / 2}
                      y={y0 + bh / 2}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={12}
                      fontWeight={800}
                      fill={b.isDraft ? (darkMode ? '#e2e8f0' : '#0f172a') : getContrastInk(bgHex)}
                      pointerEvents="none"
                    >
                      {b.isDraft ? `#${idx + 1}` : c.lito1}
                    </text>
                  )}
                </g>
              );
            })}

            {!structDetailVisible &&
              structures.map((st) => (
                <line
                  key={`tick-${st.discIndex}`}
                  x1={colRight + 2}
                  x2={colRight + 8}
                  y1={st.rawY}
                  y2={st.rawY}
                  stroke={st.color}
                  strokeWidth={1.4}
                  strokeOpacity={0.85}
                  pointerEvents="none"
                />
              ))}
          </g>

          {/* Juntas dentro del cilindro: pointerEvents="none" para nunca cortar el hover de la corrida */}
          {structDetailVisible && (
            <g pointerEvents="none">
              {structures.map((st) => {
                const isSelectedStruct =
                  selectedDiscIndex !== null && st.discIndex === selectedDiscIndex;
                const hasDip = st.dipVal !== null && st.dipVal >= 0 && st.dipVal <= 90;
                const halfW = colW / 2 - 2;
                const dy = hasDip
                  ? clamp(Math.tan((Math.min(72, st.dipVal!) * Math.PI) / 180) * halfW * 0.36, -15, 15)
                  : 0;
                const cx = colX + colW / 2;
                const curveOffset = hasDip ? 3 : 0;
                const frontArc = `M ${cx - halfW} ${st.rawY + dy} Q ${cx} ${st.rawY + curveOffset} ${cx + halfW} ${st.rawY - dy}`;
                const backArc = `M ${cx - halfW} ${st.rawY + dy} Q ${cx} ${st.rawY - curveOffset} ${cx + halfW} ${st.rawY - dy}`;
                return (
                  <g key={`plane-${st.discIndex}`}>
                    {hasDip && (
                      <path
                        d={backArc}
                        fill="none"
                        stroke={st.color}
                        strokeWidth={isSelectedStruct ? 1.5 : 1}
                        strokeOpacity={isSelectedStruct ? 0.65 : 0.35}
                        strokeDasharray="2 2"
                      />
                    )}
                    <path
                      d={frontArc}
                      fill="none"
                      stroke={
                        isSelectedStruct
                          ? ringColor
                          : darkMode
                            ? 'rgba(2, 6, 23, 0.72)'
                            : 'rgba(255, 255, 255, 0.85)'
                      }
                      strokeWidth={isSelectedStruct ? 5.2 : 3.2}
                      strokeLinecap="round"
                    />
                    <path
                      d={frontArc}
                      fill="none"
                      stroke={st.color}
                      strokeWidth={isSelectedStruct ? 2.8 : 1.9}
                      strokeLinecap="round"
                      strokeDasharray={hasDip ? undefined : '3 2'}
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Micro-marcadores interactivos con tooltip enriquecido propio */}
          {structDetailVisible &&
            structures.map((st) => {
              const isSelectedStruct =
                selectedDiscIndex !== null && st.discIndex === selectedDiscIndex;
              const hasDip = st.dipVal !== null && st.dipVal >= 0 && st.dipVal <= 90;
              const titleText = `${st.tipo}${hasDip ? ` ${Math.round(st.dipVal!)}°` : ''} · ${st.depth} m`;
              const go = () => {
                if (st.parentRunIdx >= 0) onSelectCorrida(st.parentRunIdx);
                onSelectDiscontinuidad(st.discIndex, st.parentRunIdx >= 0 ? st.parentRunIdx : selectedIndex);
              };
              const triHalfH = isSelectedStruct ? 5.5 : 4;
              const triTipX = colRight + 5;
              const triBaseX = isSelectedStruct ? colRight + 15 : colRight + 13;
              return (
                <g
                  key={`marker-${st.discIndex}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelectedStruct}
                  aria-label={`Estructura ${titleText}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    go();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      go();
                    }
                  }}
                  onPointerEnter={(e) => {
                    setTooltip(null);
                    setStructTooltip({
                      discIndex: st.discIndex,
                      parentRunIdx: st.parentRunIdx,
                      depth: st.depth,
                      tipo: st.tipo,
                      label: st.label,
                      color: st.color,
                      dipVal: st.dipVal,
                      azimuthVal: st.azimuthVal,
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                  onPointerMove={(e) =>
                    setStructTooltip((prev) =>
                      prev && prev.discIndex === st.discIndex ? { ...prev, x: e.clientX, y: e.clientY } : prev
                    )
                  }
                  onPointerLeave={() => setStructTooltip(null)}
                  className="cursor-pointer focus:outline-none"
                >
                  <rect x={colRight + 1} y={st.labelY - 6} width={16} height={12} fill="transparent" />
                  <path
                    d={`M ${colRight + 1} ${st.rawY} L ${triTipX} ${st.labelY}`}
                    fill="none"
                    stroke={isSelectedStruct ? ringColor : st.color}
                    strokeWidth={isSelectedStruct ? 1.8 : 1}
                    strokeOpacity={isSelectedStruct ? 1 : 0.65}
                  />
                  <polygon
                    points={`${triTipX},${st.labelY} ${triBaseX},${st.labelY - triHalfH} ${triBaseX},${st.labelY + triHalfH}`}
                    fill={st.color}
                    stroke={isSelectedStruct ? ringColor : darkMode ? '#0f172a' : '#ffffff'}
                    strokeWidth={isSelectedStruct ? 1.6 : 0.8}
                  />
                </g>
              );
            })}

          {/* Selección activa al final para que ninguna corrida vecina tape su borde */}
          {selBounds && selBounds.a >= minDepth && selBounds.de <= maxDepth && (() => {
            const y0 = yOf(selBounds.de);
            const y1 = yOf(selBounds.a);
            const h = Math.max(4, y1 - y0);
            return (
              <g pointerEvents="none">
                <rect
                  className="lgg-sel-ring"
                  x={colX - 2}
                  y={y0 - 1.5}
                  width={colW + 4}
                  height={h + 3}
                  rx={2.5}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth={2.5}
                />
                <polygon
                  points={`${colX - 9.5},${y0 + h / 2 - 4.5} ${colX - 3},${y0 + h / 2} ${colX - 9.5},${y0 + h / 2 + 4.5}`}
                  fill={ringColor}
                />
              </g>
            );
          })()}
        </svg>
      </div>

      {tooltip && <CoreBandTooltip anchor={tooltip} proyecto={proyecto} darkMode={darkMode} />}
      {structTooltip && <StructureMarkerTooltip anchor={structTooltip} darkMode={darkMode} />}
    </section>
  );
}
