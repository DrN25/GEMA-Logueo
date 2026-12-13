import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Home } from 'lucide-react';
import type { CorridaEnriquecida } from '../useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import type { ValidationAlert } from '../../../types/validation';
import { resolveLithologyStyleEntry } from '../../../utils/catalogData';
import { parseScalarState } from '../../../utils/numericCell';
import { FullscreenButton } from '../../../components/ui/FullscreenModal';
import { STRUCTURE_VISUAL_META, getRunAlerts, isBlockingSeverity } from './interactiveHelpers';
import './interactive.css';

type ZoomLevel = 'ALL' | 'SEGMENT' | 'RUN';

export interface RunPlotBounds {
  de: number;
  a: number;
  isDraft: boolean;
}

/** Calcula los límites visuales de una corrida, asignando un tramo provisional de 1.5 m a corridas nuevas sin `hasta`. */
export function resolveRunPlotBounds(c: CorridaEnriquecida | undefined): RunPlotBounds | null {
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

interface BoreholeCoreColumnProps {
  corridas: CorridaEnriquecida[];
  discontinuidades: Discontinuidad[];
  selectedIndex: number;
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

interface TooltipAnchor {
  corrida: CorridaEnriquecida;
  runIndex: number;
  structCount: number;
  blocking: number;
  warnings: number;
  x: number;
  y: number;
}

/** Tramo (m) que agrupa el zoom intermedio: una corrida mide <= 1.6 m, así que ~10 m diferencia bien incluso corridas cortas. */
const SEGMENT_M = 10;
/** Por encima de este rango visible (m) las líneas de estructuras se ocultan para no saturar el tubo. */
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

function CoreBandTooltip({
  anchor,
  proyecto,
  darkMode,
}: {
  anchor: TooltipAnchor;
  proyecto?: string;
  darkMode: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { corrida, runIndex, structCount, blocking, warnings, x, y } = anchor;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const pad = 12;
    const gap = 14;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const px = x + gap + w <= window.innerWidth - pad ? x + gap : Math.max(pad, x - w - gap);
    const py = Math.max(pad, Math.min(y - 20, window.innerHeight - h - pad));
    el.style.left = `${px}px`;
    el.style.top = `${py}px`;
  }, [anchor, x, y]);

  const litoStyle = resolveLithologyStyleEntry(corrida.lito1, proyecto);
  const aRaw: unknown = corrida.a;
  const hasHasta =
    aRaw !== '' && aRaw !== null && aRaw !== undefined && Number(aRaw) > Number(corrida.de);
  const hastaLabel = hasHasta ? `${String(aRaw)} m` : 'Pend.';

  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      className={`fixed z-[160] w-60 rounded-xl border p-3 shadow-2xl pointer-events-none space-y-2 ${
        darkMode
          ? 'bg-[#0b1220] border-[#334155] text-[#f1f5f9]'
          : 'bg-white border-[#cbd5e1] text-[#0f172a]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-current/10">
        <span className="text-xs font-black">Corrida #{runIndex + 1}</span>
        <span className="text-xs font-bold tabular-nums opacity-80">
          {corrida.de} → {hastaLabel}
        </span>
      </div>
      <div className="flex items-center gap-2 text-xs">
        <span
          className="inline-block w-3 h-3 rounded-xs border border-slate-500 shrink-0"
          style={{ backgroundColor: litoStyle?.bg || '#94a3b8' }}
        />
        <span className="font-bold">
          {[corrida.lito1, corrida.lito2, corrida.lito3].filter(Boolean).join(' · ') || 'Sin litología'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 text-xs tabular-nums">
        <div className="rounded bg-current/5 px-2 py-1">
          <span className="block text-xs opacity-70">Rec</span>
          <span className="font-bold">{corrida.rec_pct}%</span>
        </div>
        <div className="rounded bg-current/5 px-2 py-1">
          <span className="block text-xs opacity-70">RQD</span>
          <span className="font-bold">{corrida.rqd_pct}%</span>
        </div>
        <div className="rounded bg-current/5 px-2 py-1">
          <span className="block text-xs opacity-70">RMR 89</span>
          <span className="font-bold">{corrida.rmr89Score}</span>
        </div>
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="opacity-80">{structCount} estruc.</span>
        {blocking > 0 ? (
          <span className="font-bold text-red-500">{blocking} alerta(s)</span>
        ) : warnings > 0 ? (
          <span className="font-bold text-amber-500">{warnings} adv.</span>
        ) : (
          <span className="font-bold text-emerald-500">Válido</span>
        )}
      </div>
    </div>,
    document.body
  );
}

export default function BoreholeCoreColumn({
  corridas,
  discontinuidades,
  selectedIndex,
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
  const lastWheelRef = useRef(0);

  const [level, setLevel] = useState<ZoomLevel>(initialLevel);
  const [windowStart, setWindowStart] = useState(0);
  const [tooltip, setTooltip] = useState<TooltipAnchor | null>(null);

  const svgWidth = 188;
  const svgHeight = large ? 760 : 520;
  const plotTop = 14;
  const plotBottom = svgHeight - 14;
  const plotHeight = plotBottom - plotTop;
  const axisX = 34;
  const colX = 46;
  const colW = 72;
  const colRight = colX + colW;

  const runBounds = useMemo(() => corridas.map((c) => resolveRunPlotBounds(c)), [corridas]);

  const totalDepth = useMemo(() => {
    const maxA = runBounds.reduce((m, b) => (b && b.a > m ? b.a : m), 0);
    return Math.max(Number(profFinalEoh) || 0, maxA, 1.5);
  }, [runBounds, profFinalEoh]);

  const maxWindowStart = Math.max(0, totalDepth - SEGMENT_M);
  const selBounds = runBounds[selectedIndex] ?? null;
  const selMid = selBounds ? (selBounds.de + selBounds.a) / 2 : 0;

  const centeredWindowStart = (mid: number) => round1(clamp(mid - SEGMENT_M / 2, 0, maxWindowStart));

  // Si arranca ya en zoom (p. ej. modal pantalla completa), centrar en la corrida activa
  useEffect(() => {
    if (initialLevel === 'SEGMENT' && selBounds) {
      setWindowStart(centeredWindowStart((selBounds.de + selBounds.a) / 2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { minDepth, maxDepth } = useMemo(() => {
    if (level === 'ALL') return { minDepth: 0, maxDepth: totalDepth };
    if (level === 'SEGMENT') {
      const ws = clamp(windowStart, 0, maxWindowStart);
      return { minDepth: ws, maxDepth: Math.min(totalDepth, ws + SEGMENT_M) };
    }
    if (!selBounds) {
      return { minDepth: 0, maxDepth: Math.min(totalDepth, SEGMENT_M) };
    }
    const pad = Math.max(0.3, (selBounds.a - selBounds.de) * 0.3);
    return { minDepth: Math.max(0, selBounds.de - pad), maxDepth: selBounds.a + pad };
  }, [level, windowStart, maxWindowStart, totalDepth, selBounds]);

  const depthSpan = Math.max(0.2, maxDepth - minDepth);
  const yOf = (depth: number) =>
    plotTop + ((clamp(depth, minDepth, maxDepth) - minDepth) / depthSpan) * plotHeight;

  // Mantener la corrida activa dentro del tramo cuando cambia la selección o se agrega una corrida al final
  useEffect(() => {
    if (level !== 'SEGMENT' || !selBounds) return;
    const mid = (selBounds.de + selBounds.a) / 2;
    setWindowStart((prev) => {
      const ws = clamp(prev, 0, maxWindowStart);
      return mid < ws || mid > ws + SEGMENT_M ? centeredWindowStart(mid) : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIndex, level, maxWindowStart, selMid]);

  // Scroll con rueda dentro del gráfico acercado (en vista Todo se deja scrollear el panel)
  const wheelStateRef = useRef({ level, selectedIndex, count: corridas.length, maxWindowStart });
  wheelStateRef.current = { level, selectedIndex, count: corridas.length, maxWindowStart };
  const selectRef = useRef(onSelectCorrida);
  selectRef.current = onSelectCorrida;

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
        const now = Date.now();
        if (now - lastWheelRef.current < 140) return;
        lastWheelRef.current = now;
        selectRef.current(clamp(st.selectedIndex + dir, 0, st.count - 1));
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const clear = () => setTooltip(null);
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
      color: string;
      tipo: string;
    }[] = [];
    discontinuidades.forEach((disc, discIndex) => {
      const st = parseScalarState(disc.profundidad);
      if (st.status !== 'VALID' || st.value === null) return;
      const d = st.value;
      if (d < minDepth - 1e-4 || d > maxDepth + 1e-4) return;
      const parentRunIdx = runBounds.findIndex((b) => b !== null && d >= b.de - 1e-4 && d <= b.a + 1e-4);
      const dipSt = parseScalarState(disc.dip);
      const tipo = String(disc.tipo_estructura || '').trim();
      const meta = STRUCTURE_VISUAL_META[tipo] ?? {
        color: '#94a3b8',
        label: tipo,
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
        color: meta.color,
        tipo: meta.short,
      });
    });
    items.sort((a, b) => a.rawY - b.rawY);
    for (let i = 1; i < items.length; i++) {
      if (items[i].labelY - items[i - 1].labelY < 16) items[i].labelY = items[i - 1].labelY + 16;
    }
    return items.filter((it) => it.labelY <= plotBottom + 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discontinuidades, runBounds, minDepth, maxDepth, depthSpan, plotHeight]);

  const structDetailVisible = level !== 'ALL' && depthSpan <= STRUCT_DETAIL_MAX_SPAN_M;

  // Eje: segmentos de 10 m (vista Todo) o marcas con paso legible (zoom)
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

  // Clic en banda solo selecciona la corrida: evita saltos de zoom accidentales en clics rápidos.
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
    if (level === 'ALL' && selBounds) {
      setWindowStart(centeredWindowStart((selBounds.de + selBounds.a) / 2));
    }
    setLevel('SEGMENT');
  };

  const axisStroke = darkMode ? '#64748b' : '#475569';
  const tickText = darkMode ? '#cbd5e1' : '#334155';
  const coreBorder = darkMode ? '#64748b' : '#475569';
  const ringColor = '#06b6d4';

  const crumbBase =
    'flex-1 inline-flex items-center justify-center gap-1 h-7 px-2 rounded-md text-xs font-bold border transition-colors cursor-pointer';
  const crumbIdle = 'border-navy-700 bg-navy-950/70 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400';
  const crumbActive = 'border-cyan-500/60 bg-cyan-500/15 text-cyan-400';

  const trimmedName = (sondajeName || '').trim();

  return (
    <section
      aria-label="Perfil interactivo del sondaje"
      onKeyDown={handleContainerKeyDown}
      className="rounded-xl border border-navy-800 bg-navy-900/50 p-2.5 space-y-2"
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-100 truncate">
          {trimmedName ? `SONDAJE ${trimmedName}` : 'SONDAJE'}
        </h4>
        {onOpenFullscreen && (
          <FullscreenButton onClick={onOpenFullscreen} title="Ver sondaje en pantalla completa" />
        )}
      </div>

      {/* Control explícito de zoom: Todo | Zoom | #N */}
      <nav aria-label="Nivel de zoom" className="grid grid-cols-3 gap-1">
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
        <button
          type="button"
          onClick={enterSegmentZoom}
          aria-pressed={level === 'SEGMENT'}
          className={`${crumbBase} ${level === 'SEGMENT' ? crumbActive : crumbIdle}`}
          title="Acercar tramo de 10 m"
        >
          <span>Zoom</span>
        </button>
        <button
          type="button"
          onClick={() => setLevel('RUN')}
          aria-pressed={level === 'RUN'}
          className={`${crumbBase} tabular-nums ${level === 'RUN' ? crumbActive : crumbIdle}`}
          title={`Acercar a Corrida #${selectedIndex + 1}`}
        >
          <span>#{selectedIndex + 1}</span>
        </button>
      </nav>

      <div
        ref={wrapRef}
        className="w-full rounded-lg border border-navy-800 bg-navy-950/70 p-1 overflow-hidden"
      >
        <svg
          key={level}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="group"
          aria-label="Tubo de testigo con litología y estructuras"
          className={`lgg-zoom-in mx-auto block w-full h-auto select-none ${
            large ? 'max-h-[calc(100vh-14rem)]' : 'max-h-[560px]'
          }`}
        >
          <defs>
            <linearGradient id={`${uid}-core`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={darkMode ? '#1e293b' : '#cbd5e1'} />
              <stop offset="35%" stopColor={darkMode ? '#334155' : '#e2e8f0'} />
              <stop offset="100%" stopColor={darkMode ? '#0f172a' : '#94a3b8'} />
            </linearGradient>
            <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#000" stopOpacity="0.16" />
              <stop offset="28%" stopColor="#fff" stopOpacity="0.22" />
              <stop offset="70%" stopColor="#fff" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#000" stopOpacity="0.22" />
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
                const hasSelected = selMid >= s.start && selMid <= s.end;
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

          {/* Corridas: bloques continuos con separador negro nítido */}
          <g clipPath={`url(#${uid}-clip)`}>
            {corridas.map((c, idx) => {
              const b = runBounds[idx];
              if (!b) return null;
              if (b.a < minDepth || b.de > maxDepth) return null;

              const y0 = yOf(b.de);
              const y1 = yOf(b.a);
              const bh = Math.max(1.5, y1 - y0);
              const isSelected = idx === selectedIndex;
              const style = resolveLithologyStyleEntry(c.lito1, proyecto);
              const bgHex = style?.bg || '#64748b';
              const runAlerts = level === 'ALL' ? [] : getRunAlerts(alerts, idx);
              const blocking = runAlerts.filter((al) => isBlockingSeverity(al.type)).length;
              const warnings = runAlerts.length - blocking;
              const structCount =
                level === 'ALL'
                  ? 0
                  : discontinuidades.filter((d) => {
                      const st = parseScalarState(d.profundidad);
                      return st.status === 'VALID' && st.value !== null && st.value >= b.de - 1e-4 && st.value <= b.a + 1e-4;
                    }).length;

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
                    const ra = getRunAlerts(alerts, idx);
                    const bl = ra.filter((al) => isBlockingSeverity(al.type)).length;
                    setTooltip({
                      corrida: c,
                      runIndex: idx,
                      structCount,
                      blocking: bl,
                      warnings: ra.length - bl,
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

                  {/* Separador negro simple entre corridas */}
                  <line
                    x1={colX + 1}
                    x2={colRight - 1}
                    y1={y0}
                    y2={y0}
                    stroke="#000000"
                    strokeOpacity={bh >= 5 ? 0.92 : 0.45}
                    strokeWidth={1}
                    pointerEvents="none"
                  />
                  <line
                    x1={colX + 1}
                    x2={colRight - 1}
                    y1={y0 + bh}
                    y2={y0 + bh}
                    stroke="#000000"
                    strokeOpacity={bh >= 5 ? 0.7 : 0.35}
                    strokeWidth={0.8}
                    pointerEvents="none"
                  />

                  {(blocking > 0 || warnings > 0) && (
                    <rect x={colX - 4.5} y={y0} width={3.5} height={bh} rx={1.5} fill={blocking > 0 ? '#ef4444' : '#f59e0b'} />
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

            {/* Marcas compactas de estructuras cuando el zoom es amplio */}
            {!structDetailVisible &&
              structures.map((st) => (
                <line
                  key={`tick-${st.discIndex}`}
                  x1={colRight + 3}
                  x2={colRight + 9}
                  y1={st.rawY}
                  y2={st.rawY}
                  stroke={st.color}
                  strokeWidth={1.4}
                  strokeOpacity={0.9}
                  pointerEvents="none"
                />
              ))}
          </g>

          {/* Estructuras con detalle solo cuando el zoom muestra <= 30 m */}
          {structDetailVisible &&
            structures.map((st) => {
              const hasDip = st.dipVal !== null && st.dipVal >= 0 && st.dipVal <= 90;
              const label = hasDip ? `${st.tipo} ${Math.round(st.dipVal!)}°` : st.tipo;
              const labelW = Math.min(54, 6.8 * label.length + 10);
              const halfW = colW / 2 - 3;
              const dy = hasDip ? clamp(Math.tan((Math.min(72, st.dipVal!) * Math.PI) / 180) * halfW * 0.4, -14, 14) : 0;
              const cx = colX + colW / 2;
              const go = () => {
                if (st.parentRunIdx >= 0) onSelectCorrida(st.parentRunIdx);
                onSelectDiscontinuidad(st.discIndex, st.parentRunIdx >= 0 ? st.parentRunIdx : selectedIndex);
              };
              return (
                <g
                  key={`struct-${st.discIndex}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Estructura ${st.tipo} a ${st.depth} m${hasDip ? `, Dip ${st.dipVal}°` : ''}`}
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
                  className="cursor-pointer focus:outline-none"
                >
                  <line
                    x1={cx - halfW}
                    y1={st.rawY + dy}
                    x2={cx + halfW}
                    y2={st.rawY - dy}
                    stroke={st.color}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeDasharray={hasDip ? undefined : '3 2'}
                  />
                  <path
                    d={`M ${colRight} ${st.rawY} H ${colRight + 6} L ${colRight + 10} ${st.labelY} H ${colRight + 13}`}
                    fill="none"
                    stroke={st.color}
                    strokeWidth={1.1}
                  />
                  <rect
                    x={colRight + 13}
                    y={st.labelY - 8}
                    width={labelW}
                    height={16}
                    rx={3.5}
                    fill={darkMode ? '#0f172a' : '#f8fafc'}
                    stroke={st.color}
                  />
                  <text
                    x={colRight + 13 + labelW / 2}
                    y={st.labelY}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={11.5}
                    fontWeight={800}
                    fill={darkMode ? '#f1f5f9' : '#0f172a'}
                  >
                    {label}
                  </text>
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
                  points={`${colX - 11},${y0 + h / 2 - 5} ${colX - 3.5},${y0 + h / 2} ${colX - 11},${y0 + h / 2 + 5}`}
                  fill={ringColor}
                />
              </g>
            );
          })()}
        </svg>
      </div>

      {tooltip && <CoreBandTooltip anchor={tooltip} proyecto={proyecto} darkMode={darkMode} />}
    </section>
  );
}
