import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Home } from 'lucide-react';
import type { Corrida, CorridaEnriquecida } from '../../lgg/useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import type { ValidationAlert } from '../../../types/validation';
import { resolveLithologyStyleEntry } from '../../../utils/catalogData';
import { computeRunTelemetryMetrics } from '../../../utils/formulaEngine';
import { parseScalarState } from '../../../utils/numericCell';
import { FullscreenButton } from '../../../components/ui/FullscreenModal';
import { getFillingSwatchColor } from './IsrmControls';
import {
  STRUCTURE_VISUAL_META,
  formatDepth2,
  getModuleRowAlerts,
  getPredominantRunSeverity,
  partitionRunAlerts,
} from './sharedInteractiveHelpers';
import './interactive.css';

type ZoomLevel = 'ALL' | 'SEGMENT' | 'RUN';

export type BoreholeCoreCorrida = Omit<Partial<CorridaEnriquecida>, 'de' | 'a'> &
  Pick<Corrida, 'corrida' | 'lito1'> & {
    de: number | string;
    a: number | string;
  };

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
  waterTableM?: number;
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
  waterTableM?: number;
  darkMode?: boolean;
  variant?: 'tooltip' | 'panel';
}

export interface EstTelemetryCardProps {
  disc: Discontinuidad;
  estIndex: number;
  matchedRun?: { corrida: BoreholeCoreCorrida; index: number } | null;
  criticalCount: number;
  vacioCount: number;
  warningCount: number;
  proyecto?: string;
  darkMode?: boolean;
  variant?: 'tooltip' | 'panel';
  className?: string;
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
  disc: Discontinuidad;
  discIndex: number;
  matchedRun: { corrida: BoreholeCoreCorrida; index: number } | null;
  criticalCount: number;
  vacioCount: number;
  warningCount: number;
  x: number;
  y: number;
}

/** Calcula una versión más sólida y oscura de un color hex para contornos nítidos sobre el testigo. */
export function darkenHex(hexBg: string, factor = 0.48): string {
  const clean = hexBg.replace('#', '').trim();
  if (clean.length !== 6) return '#1e293b';
  const r = Math.round(parseInt(clean.slice(0, 2), 16) * factor);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) * factor);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) * factor);
  const toHex = (n: number) => clamp(n, 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function fmtShortMetric(raw: unknown, suffix = ''): string {
  const st = parseScalarState(raw);
  if (st.status === 'EMPTY') return '—';
  if (st.status === 'NO_DATA') return 'S/I';
  if (st.status === 'VALID' && st.value !== null) return `${st.value}${suffix}`;
  const clean = String(raw ?? '').trim();
  return clean ? `${clean}${suffix}` : '—';
}

function fmtCodeText(raw: unknown): string {
  const clean = String(raw ?? '').trim();
  if (!clean) return '—';
  if (clean === '-1') return 'S/I';
  return clean;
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
  waterTableM = 97.0,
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

  const needsTelemetryFallback =
    corrida.rec_pct === undefined ||
    corrida.rqd_pct === undefined ||
    corrida.rmr89Score === undefined;
  const fallbackMetrics = needsTelemetryFallback
    ? computeRunTelemetryMetrics(corrida, waterTableM)
    : null;

  const effectiveRecPct = corrida.rec_pct ?? fallbackMetrics?.rec_pct;
  const effectiveRqdPct = corrida.rqd_pct ?? fallbackMetrics?.rqd_pct;
  const effectiveRmr89Score = corrida.rmr89Score ?? fallbackMetrics?.rmr89Score;
  const effectiveRmr89Class = corrida.rmr89Class ?? fallbackMetrics?.rmr89Class;

  const recNum = parseFloat(String(effectiveRecPct ?? ''));
  const rqdNum = parseFloat(String(effectiveRqdPct ?? ''));
  const recTone = getRecTone(recNum, darkMode);
  const rqdTone = getRqdTone(rqdNum, darkMode);
  const rmrTone = getRmrTone(effectiveRmr89Score, effectiveRmr89Class, darkMode);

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
        isPanel ? 'w-full shadow-lg' : 'w-[308px] max-w-[calc(100vw-1.5rem)] shadow-2xl'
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
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`${isPanel ? 'text-base' : 'text-sm'} font-black tracking-tight whitespace-nowrap shrink-0`}>
              Corrida #{runIndex + 1}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-xs font-mono font-bold whitespace-nowrap shrink-0 ${
                darkMode ? 'bg-[#172542] text-[#93c5fd]' : 'bg-[#eff6ff] text-[#1d4ed8]'
              }`}
            >
              {perfLen}
            </span>
          </div>
          <span className="text-xs font-mono font-bold tabular-nums opacity-80 shrink-0 whitespace-nowrap">
            {deLabel} → {hastaLabel}
          </span>
        </div>

        {/* Litología combinada + contexto adicional en vista fija */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-block w-3.5 h-3.5 rounded-sm border shrink-0 ${
                darkMode ? 'border-white/25' : 'border-black/25'
              }`}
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
                      ? 'bg-[#172542] border-[#334155] text-[#e2e8f0]'
                      : 'bg-[#f1f5f9] border-[#cbd5e1] text-[#0f172a]'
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
              {effectiveRecPct !== undefined ? `${effectiveRecPct}%` : '—'}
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
              {effectiveRqdPct !== undefined ? `${effectiveRqdPct}%` : '—'}
            </span>
            <span className={`block text-xs font-bold leading-none truncate ${rqdTone.text}`}>
              {rqdTone.tag}
            </span>
          </div>

          <div className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1 min-w-0 ${rmrTone.box}`}>
            <span className="block text-xs font-bold opacity-80 leading-none">RMR &apos;89</span>
            <span className={`block ${isPanel ? 'text-lg' : 'text-base'} font-black leading-tight ${rmrTone.text}`}>
              {effectiveRmr89Score ?? '—'}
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
        <div className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/10 text-xs ${isPanel ? 'mt-auto' : ''}`}>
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

function fmtEstAngle(raw: unknown): { text: string; defined: boolean; noData: boolean; value: number | null } {
  const st = parseScalarState(raw);
  if (st.status === 'VALID' && st.value !== null) {
    return { text: `${st.value}°`, defined: true, noData: false, value: st.value };
  }
  if (st.status === 'NO_DATA') {
    return { text: 'S/I', defined: false, noData: true, value: null };
  }
  return { text: '—', defined: false, noData: false, value: null };
}

/** Tarjeta técnica compartida entre el tooltip flotante y la vista ampliada de LG EST. */
export function EstTelemetryCard({
  disc,
  estIndex,
  matchedRun,
  criticalCount,
  vacioCount,
  warningCount,
  proyecto,
  darkMode = true,
  variant = 'tooltip',
  className = '',
}: EstTelemetryCardProps) {
  const isPanel = variant === 'panel';
  const tipoCode = String(disc.tipo_estructura ?? '').trim();
  const meta =
    STRUCTURE_VISUAL_META[tipoCode] ??
    STRUCTURE_VISUAL_META[tipoCode.toUpperCase()] ?? {
      color: '#94a3b8',
      label: tipoCode || 'Discontinuidad',
      short: !tipoCode || tipoCode === '-1' ? 'S/I' : tipoCode,
    };
  const accentColor = meta.color;

  const lito1 = String(disc.lito1 ?? disc.litologia ?? '').trim();
  const lito2 = String(disc.lito2 ?? '').trim();
  const lito3 = String(disc.lito3 ?? '').trim();
  const litoStyle = resolveLithologyStyleEntry(lito1, proyecto);
  const runLito1 = String(matchedRun?.corrida.lito1 ?? '').trim();
  const runLito2 = String(matchedRun?.corrida.lito2 ?? '').trim();
  const runLito3 = String(matchedRun?.corrida.lito3 ?? '').trim();
  const differsLgg =
    !!matchedRun &&
    ((!!lito1 && lito1 !== runLito1) ||
      (!!lito2 && lito2 !== runLito2) ||
      (!!lito3 && lito3 !== runLito3));

  const depthText = formatDepth2(disc.profundidad, '—');
  const depthDisplay = depthText === '-1' ? 'S/I (-1)' : `${depthText} m`;

  const alfa = fmtEstAngle(disc.alfa);
  const beta = fmtEstAngle(disc.beta);
  const dip = fmtEstAngle(disc.dip);
  const az = fmtEstAngle(disc.azimuth);
  const dipAngle = dip.defined && dip.value !== null ? clamp(dip.value, 0, 90) : 0;

  const coreAngleTone =
    alfa.defined || beta.defined
      ? darkMode
        ? 'bg-[#2c1f07] border-[#f59e0b]/50 text-[#fbbf24]'
        : 'bg-[#fffbeb] border-[#d97706] text-[#b45309]'
      : darkMode
        ? 'bg-[#111c33] border-[#334155] text-[#cbd5e1]'
        : 'bg-[#f1f5f9] border-[#cbd5e1] text-[#475569]';

  const dipAzTone =
    dip.defined || az.defined
      ? darkMode
        ? 'bg-[#082f49] border-[#06b6d4]/50 text-[#22d3ee]'
        : 'bg-[#ecfeff] border-[#0891b2] text-[#0e7490]'
      : darkMode
        ? 'bg-[#111c33] border-[#334155] text-[#cbd5e1]'
        : 'bg-[#f1f5f9] border-[#cbd5e1] text-[#475569]';

  const rel1 = fmtCodeText(disc.relleno1);
  const rel2 = fmtCodeText(disc.relleno2);
  const showRel2 = rel2 !== '—' && rel2 !== 'S/I';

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
      className={`rounded-2xl border overflow-hidden flex flex-col ${
        isPanel ? 'w-full shadow-lg' : 'w-[344px] max-w-[calc(100vw-1.5rem)] shadow-2xl'
      } ${
        darkMode
          ? 'bg-[#0b1324] border-[#334155] text-[#f1f5f9]'
          : 'bg-white border-[#cbd5e1] text-[#0f172a]'
      } ${className}`}
    >
      <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: accentColor }} />

      <div className={`${isPanel ? 'p-3.5 space-y-2.5 flex-1 flex flex-col' : 'p-3.5 space-y-2.5'}`}>
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-current/10">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`${isPanel ? 'text-base' : 'text-sm'} font-black tracking-tight shrink-0`}>
              Est. #{estIndex + 1}
            </span>
            <span
              className="px-2 py-0.5 rounded-md text-xs font-black text-white shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {meta.short}
            </span>
            <span className="text-xs font-bold opacity-75 truncate">{meta.label}</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded text-xs font-mono font-black tabular-nums shrink-0 ${
              darkMode ? 'bg-[#172542] text-[#93c5fd]' : 'bg-[#eff6ff] text-[#1d4ed8]'
            }`}
          >
            {depthDisplay}
          </span>
        </div>

        {/* Contexto litológico + corrida + dominio geotécnico */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-block w-3.5 h-3.5 rounded-sm border shrink-0 ${
                darkMode ? 'border-white/25' : 'border-black/25'
              }`}
              style={{ backgroundColor: litoStyle?.bg || '#94a3b8' }}
            />
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className={`${isPanel ? 'text-sm' : 'text-xs'} font-black truncate`}>
                {lito1 || 'Sin litología'}
              </span>
              {[lito2, lito3].filter((v) => v && v !== '-1').length > 0 && (
                <span className="text-xs font-semibold opacity-75 truncate">
                  · {[lito2, lito3].filter((v) => v && v !== '-1').join(' / ')}
                </span>
              )}
            </div>
            {differsLgg && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-black border shrink-0 ${badgeTone.warning}`}
              >
                ≠ LGG
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {matchedRun && (
              <span className="text-[11px] font-mono font-semibold opacity-80">
                Corr. #{matchedRun.index + 1}
              </span>
            )}
            {disc.geotecnico && String(disc.geotecnico).trim() !== '' && (
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold border ${
                  darkMode
                    ? 'bg-[#0f172a] border-[#334155] text-cyan-300'
                    : 'bg-sky-50 border-sky-200 text-sky-800'
                }`}
              >
                {disc.geotecnico}
              </span>
            )}
          </div>
        </div>

        {/* Fila 1: Orientación en testigo y orientada (sin truncar ángulos) */}
        <div className="grid grid-cols-2 gap-2 tabular-nums items-stretch">
          <div className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-0.5 min-w-0 ${coreAngleTone}`}>
            <span className="block text-[11px] font-bold opacity-80 leading-none">
              Alpha / Beta (testigo)
            </span>
            <span className="block text-sm font-black font-mono leading-tight whitespace-nowrap">
              α {alfa.text} · β {beta.text}
            </span>
            <span className="block text-[11px] font-semibold opacity-75 leading-none">
              {alfa.defined ? `Buz. est. ~${round1(90 - (alfa.value ?? 0))}°` : alfa.noData ? 'Sin info' : 'Sin orientar'}
            </span>
          </div>

          <div className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-0.5 min-w-0 ${dipAzTone}`}>
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <span className="block text-[11px] font-bold opacity-80 leading-none truncate">
                Dip / Azimuth
              </span>
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0 opacity-90">
                <line x1="2" y1="12" x2="22" y2="12" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2 2" />
                <line
                  x1="12"
                  y1="12"
                  x2={12 + Math.cos((dipAngle * Math.PI) / 180) * 9}
                  y2={12 + Math.sin((dipAngle * Math.PI) / 180) * 9}
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="12" r="2.2" fill="currentColor" />
              </svg>
            </div>
            <span className="block text-sm font-black font-mono leading-tight whitespace-nowrap truncate">
              {dip.text} / {az.text}
            </span>
            <span className="block text-[11px] font-semibold opacity-75 leading-none">
              {dip.defined || az.defined ? 'Orientado' : dip.noData || az.noData ? 'Sin info' : 'Pendiente'}
            </span>
          </div>
        </div>

        {/* Abertura, espesor y pastillas de relleno */}
        <div
          className={`rounded-xl border px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums ${
            darkMode ? 'bg-[#0f172a]/80 border-[#334155]' : 'bg-[#f8fafc] border-[#e2e8f0]'
          }`}
        >
          <span className="font-mono font-bold">
            Ab: {fmtShortMetric(disc.abertura, ' mm')} · Esp: {fmtShortMetric(disc.espesor, ' mm')}
          </span>
          <div className="flex items-center gap-1.5">
            {rel1 !== '—' && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold ${
                  darkMode ? 'bg-[#172542]' : 'bg-[#e2e8f0]'
                }`}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: getFillingSwatchColor(rel1) }}
                />
                <span>{rel1}</span>
              </span>
            )}
            {showRel2 && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold ${
                  darkMode ? 'bg-[#172542]' : 'bg-[#e2e8f0]'
                }`}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: getFillingSwatchColor(rel2) }}
                />
                <span>{rel2}</span>
              </span>
            )}
          </div>
        </div>

        {/* Estado final QA/QC */}
        <div className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/10 text-xs ${isPanel ? 'mt-auto' : ''}`}>
          <span className="font-semibold opacity-75">
            {variant === 'tooltip'
              ? 'Clic para enfocar estructura'
              : matchedRun
                ? `Corrida LGG #${matchedRun.index + 1}`
                : 'Sin corrida LGG asignada'}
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
  waterTableM,
  darkMode,
}: {
  anchor: TooltipAnchor;
  proyecto?: string;
  waterTableM?: number;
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
        waterTableM={waterTableM}
        darkMode={darkMode}
        variant="tooltip"
      />
    </div>,
    document.body
  );
}

function StructureMarkerTooltip({
  anchor,
  proyecto,
  darkMode,
}: {
  anchor: StructureTooltipAnchor;
  proyecto?: string;
  darkMode: boolean;
}) {
  const {
    disc,
    discIndex,
    matchedRun,
    criticalCount,
    vacioCount,
    warningCount,
    x,
    y,
  } = anchor;
  const ref = useFloatingPosition(x, y);

  return createPortal(
    <div ref={ref} role="tooltip" className="lgg-popover-in fixed z-[175] pointer-events-none">
      <EstTelemetryCard
        disc={disc}
        estIndex={discIndex}
        matchedRun={matchedRun}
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
  waterTableM = 97.0,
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

  // Geometría escalada para mostrar claramente el testigo, puntero izquierdo y callout lateral sin recortes
  const svgWidth = large ? 276 : 196;
  const svgHeight = large ? 640 : 520;
  const plotTop = 14;
  const plotBottom = svgHeight - 14;
  const plotHeight = plotBottom - plotTop;
  const axisX = large ? 46 : 32;
  const colX = large ? 56 : 40;
  const colW = large ? 96 : 72;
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
      disc: Discontinuidad;
      discIndex: number;
      depth: number;
      parentRunIdx: number;
      rawY: number;
      labelY: number;
      alfaVal: number | null;
      dipVal: number | null;
      color: string;
      darkStroke: string;
      tipo: string;
      label: string;
    }[] = [];
    discontinuidades.forEach((disc, discIndex) => {
      const st = parseScalarState(disc.profundidad);
      if (st.status !== 'VALID' || st.value === null) return;
      const d = st.value;
      if (d < minDepth - 1e-4 || d > maxDepth + 1e-4) return;
      const parentRunIdx = runBounds.findIndex((b) => b !== null && d >= b.de - 1e-4 && d <= b.a + 1e-4);
      const alfaSt = parseScalarState(disc.alfa);
      const dipSt = parseScalarState(disc.dip);
      const tipo = String(disc.tipo_estructura || '').trim();
      const meta = STRUCTURE_VISUAL_META[tipo] ?? {
        color: '#94a3b8',
        label: tipo || 'Discontinuidad',
        short: !tipo || tipo === '-1' ? 'S/T' : tipo,
      };
      const rawY = yOf(d);
      items.push({
        disc,
        discIndex,
        depth: d,
        parentRunIdx,
        rawY,
        labelY: rawY,
        alfaVal: alfaSt.status === 'VALID' ? alfaSt.value : null,
        dipVal: dipSt.status === 'VALID' ? dipSt.value : null,
        color: meta.color,
        darkStroke: darkenHex(meta.color, 0.45),
        tipo: meta.short,
        label: meta.label,
      });
    });
    items.sort((a, b) => a.rawY - b.rawY);
    for (let i = 1; i < items.length; i++) {
      const prevHalf = items[i - 1].discIndex === selectedDiscIndex ? (large ? 21 : 17) : 6;
      const currHalf = items[i].discIndex === selectedDiscIndex ? (large ? 21 : 17) : 6;
      const minGap = prevHalf + currHalf;
      if (items[i].labelY - items[i - 1].labelY < minGap) {
        items[i].labelY = items[i - 1].labelY + minGap;
      }
    }
    return items.filter((it) => it.labelY <= plotBottom + 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discontinuidades, runBounds, minDepth, maxDepth, depthSpan, plotHeight, selectedDiscIndex, large]);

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
  const ringColor = isStructureFocus ? '#02a49d' : '#06b6d4';

  const crumbBase =
    'flex-1 whitespace-nowrap inline-flex items-center justify-center gap-1 h-7 px-1.5 rounded-md text-xs font-bold border transition-colors cursor-pointer';
  const crumbIdle = isStructureFocus
    ? 'lgg-toggle-idle hover:border-teal-500/50 hover:text-teal-400'
    : 'lgg-toggle-idle hover:border-cyan-500/50 hover:text-cyan-400';
  const crumbActive = isStructureFocus
    ? 'lgg-btn-petrol'
    : 'border-cyan-500/60 bg-cyan-500/15 text-cyan-400';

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
          <span>{`#${(isStructureFocus ? selectedDiscIndex : selectedIndex) + 1}`}</span>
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
              structures.map((st) => {
                const isSel = selectedDiscIndex !== null && st.discIndex === selectedDiscIndex;
                return isSel ? (
                  <g key={`tick-${st.discIndex}`} pointerEvents="none">
                    <line
                      x1={colX}
                      x2={colRight + 14}
                      y1={st.rawY}
                      y2={st.rawY}
                      stroke={st.color}
                      strokeWidth={2.4}
                    />
                    <circle
                      cx={colX + colW / 2}
                      cy={st.rawY}
                      r={3.5}
                      fill={st.color}
                      stroke="#ffffff"
                      strokeWidth={1.2}
                    />
                    <polygon
                      points={`${colX - 11},${st.rawY - 5} ${colX - 2.5},${st.rawY} ${colX - 11},${st.rawY + 5}`}
                      fill={st.color}
                      stroke="#ffffff"
                      strokeWidth={1}
                    />
                  </g>
                ) : (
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
                );
              })}
          </g>

          {/* Estructuras dentro del cilindro: contorno sólido oscuro del mismo color, nodo central y recuadro de enfoque */}
          {structDetailVisible && (
            <g>
              {structures.map((st) => {
                const isSelectedStruct =
                  selectedDiscIndex !== null && st.discIndex === selectedDiscIndex;
                const tiltDeg =
                  st.dipVal !== null && st.dipVal >= 0 && st.dipVal <= 90
                    ? st.dipVal
                    : st.alfaVal !== null && st.alfaVal >= 0 && st.alfaVal <= 90
                      ? clamp(90 - st.alfaVal, 0, 72)
                      : 0;
                const halfW = colW / 2 - 2;
                const dy =
                  tiltDeg > 0
                    ? clamp(Math.tan((Math.min(70, tiltDeg) * Math.PI) / 180) * halfW * 0.36, -15, 15)
                    : 0;
                const cx = colX + colW / 2;
                const x1 = cx - halfW;
                const y1 = st.rawY + dy;
                const x2 = cx + halfW;
                const y2 = st.rawY - dy;
                const boxPadY = Math.max(8, Math.abs(dy) + 5);
                const interactiveInsideCore = isStructureFocus || isSelectedStruct;

                const showStructTip = (clientX: number, clientY: number) => {
                  const estPart = partitionRunAlerts(getModuleRowAlerts(alerts, 'struct-cell', st.discIndex));
                  const parentCorrida = st.parentRunIdx >= 0 ? corridas[st.parentRunIdx] : undefined;
                  setTooltip(null);
                  setStructTooltip({
                    disc: st.disc,
                    discIndex: st.discIndex,
                    matchedRun:
                      parentCorrida && st.parentRunIdx >= 0
                        ? { corrida: parentCorrida, index: st.parentRunIdx }
                        : null,
                    criticalCount: estPart.critical.length,
                    vacioCount: estPart.vacio.length,
                    warningCount: estPart.warning.length,
                    x: clientX,
                    y: clientY,
                  });
                };

                const selectThisStructure = () => {
                  if (st.parentRunIdx >= 0) onSelectCorrida(st.parentRunIdx);
                  onSelectDiscontinuidad(
                    st.discIndex,
                    st.parentRunIdx >= 0 ? st.parentRunIdx : selectedIndex
                  );
                };

                return (
                  <g
                    key={`plane-${st.discIndex}`}
                    pointerEvents={interactiveInsideCore ? 'all' : 'none'}
                    className={interactiveInsideCore ? 'cursor-pointer' : undefined}
                    onClick={
                      interactiveInsideCore
                        ? (e) => {
                            e.stopPropagation();
                            selectThisStructure();
                          }
                        : undefined
                    }
                    onPointerEnter={
                      interactiveInsideCore ? (e) => showStructTip(e.clientX, e.clientY) : undefined
                    }
                    onPointerMove={
                      interactiveInsideCore
                        ? (e) =>
                            setStructTooltip((prev) =>
                              prev && prev.discIndex === st.discIndex
                                ? { ...prev, x: e.clientX, y: e.clientY }
                                : prev
                            )
                        : undefined
                    }
                    onPointerLeave={interactiveInsideCore ? () => setStructTooltip(null) : undefined}
                  >
                    {/* Recuadro sólido + puntero izquierdo para la estructura seleccionada */}
                    {isSelectedStruct && (
                      <>
                        <rect
                          x={colX - 4}
                          y={st.rawY - boxPadY}
                          width={colW + 8}
                          height={boxPadY * 2}
                          rx={5}
                          fill={st.color}
                          fillOpacity={darkMode ? 0.24 : 0.16}
                          stroke={st.color}
                          strokeWidth={large ? 2.5 : 2.1}
                        />
                        <polygon
                          points={`${colX - 12},${st.rawY - 5.5} ${colX - 3},${st.rawY} ${colX - 12},${st.rawY + 5.5}`}
                          fill={st.color}
                          stroke="#ffffff"
                          strokeWidth={1.1}
                        />
                      </>
                    )}

                    {/* Contorno sólido más oscuro del color de la estructura + trazo principal */}
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isSelectedStruct ? '#ffffff' : st.darkStroke}
                      strokeWidth={isSelectedStruct ? (large ? 6.2 : 5.4) : 3.4}
                      strokeOpacity={isSelectedStruct ? 0.85 : 1}
                      strokeLinecap="round"
                    />
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={st.color}
                      strokeWidth={isSelectedStruct ? (large ? 3.2 : 2.8) : 1.9}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={cx}
                      cy={st.rawY}
                      r={isSelectedStruct ? (large ? 4.8 : 4.2) : 2.8}
                      fill={st.color}
                      stroke="#ffffff"
                      strokeWidth={isSelectedStruct ? 1.6 : 1.1}
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Micro-marcadores laterales y tarjeta compacta para la estructura seleccionada */}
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
              const triHalfH = isSelectedStruct ? 5.5 : 4.2;
              const triTipX = colRight + 5;
              const triBaseX = isSelectedStruct ? colRight + 13 : colRight + 12;
              const badgeX = colRight + (large ? 8 : 6);
              const badgeBoxW = large ? 110 : 74;
              const badgeBoxH = large ? 38 : 30;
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
                    const estPart = partitionRunAlerts(getModuleRowAlerts(alerts, 'struct-cell', st.discIndex));
                    const parentCorrida = st.parentRunIdx >= 0 ? corridas[st.parentRunIdx] : undefined;
                    setTooltip(null);
                    setStructTooltip({
                      disc: st.disc,
                      discIndex: st.discIndex,
                      matchedRun:
                        parentCorrida && st.parentRunIdx >= 0
                          ? { corrida: parentCorrida, index: st.parentRunIdx }
                          : null,
                      criticalCount: estPart.critical.length,
                      vacioCount: estPart.vacio.length,
                      warningCount: estPart.warning.length,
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
                  <rect
                    x={colRight + 1}
                    y={st.labelY - (isSelectedStruct ? badgeBoxH / 2 : 9)}
                    width={isSelectedStruct ? badgeBoxW + 10 : 24}
                    height={isSelectedStruct ? badgeBoxH : 18}
                    fill="transparent"
                  />
                  <path
                    d={`M ${colRight + 1} ${st.rawY} L ${isSelectedStruct ? badgeX : triTipX} ${st.labelY}`}
                    fill="none"
                    stroke={isSelectedStruct ? st.color : st.darkStroke}
                    strokeWidth={isSelectedStruct ? 2 : 1}
                    strokeOpacity={isSelectedStruct ? 1 : 0.78}
                  />
                  {isSelectedStruct ? (
                    <g>
                      <rect
                        x={badgeX}
                        y={st.labelY - badgeBoxH / 2}
                        width={badgeBoxW}
                        height={badgeBoxH}
                        rx={large ? 7 : 6}
                        fill={darkMode ? '#0b1324' : '#ffffff'}
                        stroke={st.color}
                        strokeWidth={large ? 2.2 : 1.8}
                      />
                      <rect
                        x={badgeX}
                        y={st.labelY - badgeBoxH / 2}
                        width={large ? 6 : 4.5}
                        height={badgeBoxH}
                        rx={2}
                        fill={st.color}
                      />
                      <text
                        x={badgeX + (large ? 11 : 8)}
                        y={st.labelY - (large ? 4 : 3)}
                        fontSize={large ? 11.5 : 10}
                        fontWeight={900}
                        fill={darkMode ? '#f8fafc' : '#0f172a'}
                      >
                        {`#${st.discIndex + 1} · ${st.tipo}`}
                      </text>
                      <text
                        x={badgeX + (large ? 11 : 8)}
                        y={st.labelY + (large ? 11 : 8.5)}
                        fontSize={large ? 10 : 9}
                        fontWeight={700}
                        fill={darkMode ? '#cbd5e1' : '#475569'}
                      >
                        {`${st.depth.toFixed(2)} m`}
                      </text>
                    </g>
                  ) : (
                    <polygon
                      points={`${triTipX},${st.labelY} ${triBaseX},${st.labelY - triHalfH} ${triBaseX},${st.labelY + triHalfH}`}
                      fill={st.color}
                      stroke={st.darkStroke}
                      strokeWidth={0.9}
                    />
                  )}
                </g>
              );
            })}

          {/* Selección activa al final para que ninguna corrida vecina tape su borde */}
          {selBounds && selBounds.a >= minDepth && selBounds.de <= maxDepth && (() => {
            const y0 = yOf(selBounds.de);
            const y1 = yOf(selBounds.a);
            const h = Math.max(4, y1 - y0);
            const hideRunArrow = isStructureFocus && selectedDiscDepth !== null;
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
                  strokeWidth={isStructureFocus ? 1.4 : 2.5}
                  strokeOpacity={isStructureFocus ? 0.55 : 1}
                />
                {!hideRunArrow && (
                  <polygon
                    points={`${colX - 9.5},${y0 + h / 2 - 4.5} ${colX - 3},${y0 + h / 2} ${colX - 9.5},${y0 + h / 2 + 4.5}`}
                    fill={ringColor}
                  />
                )}
              </g>
            );
          })()}
        </svg>
      </div>

      {tooltip && <CoreBandTooltip anchor={tooltip} proyecto={proyecto} waterTableM={waterTableM} darkMode={darkMode} />}
      {structTooltip && <StructureMarkerTooltip anchor={structTooltip} proyecto={proyecto} darkMode={darkMode} />}
    </section>
  );
}
