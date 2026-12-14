import { useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Compass, Lock, MousePointerClick } from 'lucide-react';
import { FullscreenButton, FullscreenModal } from '../../../components/ui/FullscreenModal';
import type { ValidationAlert } from '../../../types/validation';
import { parseScalarState } from '../../../utils/numericCell';
import PolicyNumericField from '../../shared/interactive/PolicyNumericField';
import { formatDepth2, STRUCTURE_VISUAL_META } from '../../shared/interactive/sharedInteractiveHelpers';
import { SiButton } from '../../shared/interactive/stationUi';
import type { EstCorridaLike } from '../estUiHelpers';
import type { Discontinuidad } from '../structuralColumns';
import {
  getEstFieldAlerts,
  resolveDynamicEstFieldBounds,
} from './estInteractiveHelpers';

interface EstOrientationDiagramProps {
  disc: Discontinuidad;
  matchedRun?: EstCorridaLike | null;
  estAlerts: ValidationAlert[];
  darkMode?: boolean;
  onChangeField: (field: keyof Discontinuidad, value: any) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function pointerToSvgCoords(svg: SVGSVGElement, clientX: number, clientY: number, vbW: number, vbH: number) {
  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return { x: vbW / 2, y: vbH / 2 };
  const x = ((clientX - rect.left) / rect.width) * vbW;
  const y = ((clientY - rect.top) / rect.height) * vbH;
  return { x, y };
}

function buildBetaArc(cx: number, cy: number, r: number, betaDeg: number | null): string | null {
  if (betaDeg === null || betaDeg <= 0 || betaDeg >= 360) return null;
  const rad = ((betaDeg - 90) * Math.PI) / 180;
  const endX = cx + Math.cos(rad) * r;
  const endY = cy + Math.sin(rad) * r;
  const large = betaDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy - r} A ${r} ${r} 0 ${large} 1 ${endX.toFixed(2)} ${endY.toFixed(2)}`;
}

function buildBetaSector(cx: number, cy: number, r: number, betaDeg: number | null): string | null {
  if (betaDeg === null || betaDeg <= 0 || betaDeg >= 360) return null;
  const rad = ((betaDeg - 90) * Math.PI) / 180;
  const endX = cx + Math.cos(rad) * r;
  const endY = cy + Math.sin(rad) * r;
  const large = betaDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${large} 1 ${endX.toFixed(2)} ${endY.toFixed(2)} Z`;
}

export default function EstOrientationDiagram({
  disc,
  matchedRun,
  estAlerts,
  darkMode = true,
  onChangeField,
}: EstOrientationDiagramProps) {
  const uid = useId();
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const draggingRef = useRef<'alfa' | 'beta' | null>(null);

  const alfaBounds = resolveDynamicEstFieldBounds('alfa', disc, matchedRun);
  const betaBounds = resolveDynamicEstFieldBounds('beta', disc, matchedRun);
  const dipBounds = resolveDynamicEstFieldBounds('dip', disc, matchedRun);
  const azimuthBounds = resolveDynamicEstFieldBounds('azimuth', disc, matchedRun);

  const isLocked = alfaBounds.lockedValue !== undefined || betaBounds.lockedValue !== undefined;

  const alfaSt = parseScalarState(disc.alfa);
  const betaSt = parseScalarState(disc.beta);
  const dipSt = parseScalarState(disc.dip);
  const azSt = parseScalarState(disc.azimuth);

  const alfaDeg =
    alfaSt.status === 'VALID' && alfaSt.value !== null && alfaSt.value >= 0 && alfaSt.value <= 90
      ? alfaSt.value
      : null;
  const betaDeg =
    betaSt.status === 'VALID' && betaSt.value !== null && betaSt.value >= 0 && betaSt.value <= 360
      ? betaSt.value
      : null;
  const dipDeg =
    dipSt.status === 'VALID' && dipSt.value !== null && dipSt.value >= 0 && dipSt.value <= 90
      ? dipSt.value
      : null;
  const azDeg =
    azSt.status === 'VALID' && azSt.value !== null && azSt.value >= 0 && azSt.value <= 360
      ? azSt.value
      : null;

  const tipoCode = String(disc.tipo_estructura ?? '').trim().toUpperCase();
  const estMeta = STRUCTURE_VISUAL_META[tipoCode];

  const updateAlfaFromSvg = (
    svg: SVGSVGElement,
    clientX: number,
    clientY: number,
    vbW: number,
    vbH: number,
    cy: number,
    maxDy: number
  ) => {
    if (isLocked) return;
    const { y } = pointerToSvgCoords(svg, clientX, clientY, vbW, vbH);
    const ratio = clamp(Math.abs(y - cy) / maxDy, 0, 1);
    const nextAlfa = Math.round((1 - ratio) * 90);
    onChangeField('alfa', nextAlfa);
  };

  const updateBetaFromSvg = (
    svg: SVGSVGElement,
    clientX: number,
    clientY: number,
    vbW: number,
    vbH: number,
    cx: number,
    cy: number
  ) => {
    if (isLocked) return;
    const { x, y } = pointerToSvgCoords(svg, clientX, clientY, vbW, vbH);
    const rad = Math.atan2(x - cx, -(y - cy));
    const nextBeta = Math.round(((rad * 180) / Math.PI + 360) % 360);
    onChangeField('beta', nextBeta);
  };

  const handleAlfaPointerDown = (
    e: ReactPointerEvent<SVGSVGElement>,
    vbW: number,
    vbH: number,
    cy: number,
    maxDy: number
  ) => {
    if (isLocked) return;
    e.preventDefault();
    draggingRef.current = 'alfa';
    e.currentTarget.setPointerCapture(e.pointerId);
    updateAlfaFromSvg(e.currentTarget, e.clientX, e.clientY, vbW, vbH, cy, maxDy);
  };

  const handleAlfaPointerMove = (
    e: ReactPointerEvent<SVGSVGElement>,
    vbW: number,
    vbH: number,
    cy: number,
    maxDy: number
  ) => {
    if (draggingRef.current !== 'alfa') return;
    updateAlfaFromSvg(e.currentTarget, e.clientX, e.clientY, vbW, vbH, cy, maxDy);
  };

  const handleBetaPointerDown = (
    e: ReactPointerEvent<SVGSVGElement>,
    vbW: number,
    vbH: number,
    cx: number,
    cy: number
  ) => {
    if (isLocked) return;
    e.preventDefault();
    draggingRef.current = 'beta';
    e.currentTarget.setPointerCapture(e.pointerId);
    updateBetaFromSvg(e.currentTarget, e.clientX, e.clientY, vbW, vbH, cx, cy);
  };

  const handleBetaPointerMove = (
    e: ReactPointerEvent<SVGSVGElement>,
    vbW: number,
    vbH: number,
    cx: number,
    cy: number
  ) => {
    if (draggingRef.current !== 'beta') return;
    updateBetaFromSvg(e.currentTarget, e.clientX, e.clientY, vbW, vbH, cx, cy);
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  // --- Parámetros compactos inline ---
  const smAlfaDy = alfaDeg !== null ? ((90 - alfaDeg) / 90) * 18 : 0;
  const smBetaRad = betaDeg !== null ? ((betaDeg - 90) * Math.PI) / 180 : 0;
  const smBx = betaDeg !== null ? 29 + Math.cos(smBetaRad) * 19 : 29;
  const smBy = betaDeg !== null ? 29 + Math.sin(smBetaRad) * 19 : 29;
  const smBetaArc = buildBetaArc(29, 29, 19, betaDeg);

  // --- Parámetros modal Full Detalle ---
  const lgAlfaMaxDy = 84;
  const lgAlfaDy = alfaDeg !== null ? ((90 - alfaDeg) / 90) * lgAlfaMaxDy : 0;
  const lgCylX = 62;
  const lgCylW = 116;
  const lgCylCx = lgCylX + lgCylW / 2;
  const lgCylCy = 132;
  const lgCurveOff = Math.max(4, Math.round((1 - lgAlfaDy / lgAlfaMaxDy) * 14));

  const lgBetaCx = 128;
  const lgBetaCy = 128;
  const lgBetaR = 88;
  const lgBetaRad = betaDeg !== null ? ((betaDeg - 90) * Math.PI) / 180 : 0;
  const lgBx = betaDeg !== null ? lgBetaCx + Math.cos(lgBetaRad) * lgBetaR : lgBetaCx;
  const lgBy = betaDeg !== null ? lgBetaCy + Math.sin(lgBetaRad) * lgBetaR : lgBetaCy;
  const lgBetaSector = buildBetaSector(lgBetaCx, lgBetaCy, lgBetaR, betaDeg);
  const lgBetaArc = buildBetaArc(lgBetaCx, lgBetaCy, lgBetaR, betaDeg);

  const lgAzRad = azDeg !== null ? ((azDeg - 90) * Math.PI) / 180 : 0;
  const lgAzX = azDeg !== null ? lgBetaCx + Math.cos(lgAzRad) * (lgBetaR * 0.72) : lgBetaCx;
  const lgAzY = azDeg !== null ? lgBetaCy + Math.sin(lgAzRad) * (lgBetaR * 0.72) : lgBetaCy;

  return (
    <>
      <div className="lgg-core-well rounded-xl border p-2.5 flex flex-col justify-between gap-2 select-none">
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <div className="min-w-0 flex items-center gap-1">
            <Compass size={12} className="text-amber-400 shrink-0" aria-hidden="true" />
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 truncate">
              Diagrama α / β
            </span>
          </div>
          <FullscreenButton
            onClick={() => setFullscreenOpen(true)}
            title="Abrir diagrama interactivo α / β a detalle completo"
          />
        </div>

        <div className="flex items-center justify-center gap-2.5 w-full">
          {/* Cilindro interactivo Eje Alfa */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Eje α
            </span>
            <svg
              width="52"
              height="66"
              viewBox="0 0 52 66"
              role="slider"
              aria-label="Selector interactivo de ángulo Alfa"
              aria-valuemin={0}
              aria-valuemax={90}
              aria-valuenow={alfaDeg ?? undefined}
              onPointerDown={(e) => handleAlfaPointerDown(e, 52, 66, 34, 18)}
              onPointerMove={(e) => handleAlfaPointerMove(e, 52, 66, 34, 18)}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onClick={() => isLocked && setFullscreenOpen(true)}
              className={`touch-none ${
                isLocked ? 'cursor-not-allowed opacity-70' : 'cursor-ns-resize hover:brightness-110'
              }`}
            >
              <title>
                {isLocked
                  ? 'Bloqueado en -1 por SE'
                  : `Alfa: ${alfaDeg !== null ? `${alfaDeg}°` : 'Sin definir'} (haz clic o arrastra verticalmente)`}
              </title>
              <defs>
                <linearGradient id={`${uid}-sm-cyl`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={darkMode ? '#334155' : '#cbd5e1'} />
                  <stop offset="38%" stopColor={darkMode ? '#64748b' : '#f1f5f9'} />
                  <stop offset="100%" stopColor={darkMode ? '#1e293b' : '#94a3b8'} />
                </linearGradient>
              </defs>
              <path
                d="M 11 10 V 55 a 15 4 0 0 0 30 0 V 10 Z"
                fill={`url(#${uid}-sm-cyl)`}
                stroke={darkMode ? '#94a3b8' : '#64748b'}
                strokeWidth="1.2"
              />
              <ellipse
                cx="26"
                cy="10"
                rx="15"
                ry="4"
                fill={darkMode ? '#475569' : '#e2e8f0'}
                stroke={darkMode ? '#94a3b8' : '#64748b'}
                strokeWidth="1.2"
              />
              <line
                x1="26"
                y1="4"
                x2="26"
                y2="62"
                stroke={darkMode ? '#94a3b8' : '#475569'}
                strokeOpacity="0.65"
                strokeDasharray="2.5 2.5"
                strokeWidth="1.1"
              />
              <line
                x1="7"
                y1={34 + smAlfaDy}
                x2="45"
                y2={34 - smAlfaDy}
                stroke={alfaDeg !== null ? '#92400e' : '#334155'}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <line
                x1="7"
                y1={34 + smAlfaDy}
                x2="45"
                y2={34 - smAlfaDy}
                stroke={alfaDeg !== null ? '#fbbf24' : '#94a3b8'}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle
                cx="45"
                cy={34 - smAlfaDy}
                r="2.6"
                fill={alfaDeg !== null ? '#fbbf24' : '#94a3b8'}
                stroke={darkMode ? '#020617' : '#ffffff'}
                strokeWidth="1"
              />
            </svg>
          </div>

          {/* Sección transversal interactiva Beta */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Secc. β
            </span>
            <svg
              width="58"
              height="58"
              viewBox="0 0 58 58"
              role="slider"
              aria-label="Selector interactivo de ángulo Beta"
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={betaDeg ?? undefined}
              onPointerDown={(e) => handleBetaPointerDown(e, 58, 58, 29, 29)}
              onPointerMove={(e) => handleBetaPointerMove(e, 58, 58, 29, 29)}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`touch-none ${
                isLocked ? 'cursor-not-allowed opacity-70' : 'cursor-crosshair hover:brightness-110'
              }`}
            >
              <title>
                {isLocked
                  ? 'Bloqueado en -1 por SE'
                  : `Beta: ${betaDeg !== null ? `${betaDeg}°` : 'Sin definir'} (haz clic o arrastra alrededor)`}
              </title>
              <defs>
                <radialGradient id={`${uid}-sm-disc`} cx="40%" cy="35%" r="65%">
                  <stop offset="0%" stopColor={darkMode ? '#475569' : '#f8fafc'} />
                  <stop offset="100%" stopColor={darkMode ? '#1e293b' : '#cbd5e1'} />
                </radialGradient>
              </defs>
              <circle
                cx="29"
                cy="29"
                r="19"
                fill={`url(#${uid}-sm-disc)`}
                stroke={darkMode ? '#94a3b8' : '#64748b'}
                strokeWidth="1.2"
              />
              <line x1="29" y1="6" x2="29" y2="12" stroke="#f87171" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="46" y1="29" x2="51" y2="29" stroke={darkMode ? '#64748b' : '#94a3b8'} strokeWidth="1.2" />
              <line x1="29" y1="46" x2="29" y2="51" stroke={darkMode ? '#64748b' : '#94a3b8'} strokeWidth="1.2" />
              <line x1="7" y1="29" x2="12" y2="29" stroke={darkMode ? '#64748b' : '#94a3b8'} strokeWidth="1.2" />
              <circle cx="29" cy="29" r="2.2" fill={darkMode ? '#94a3b8' : '#475569'} />
              {smBetaArc && (
                <path d={smBetaArc} fill="none" stroke="#22d3ee" strokeOpacity="0.55" strokeWidth="2.2" />
              )}
              {betaDeg !== null && (
                <>
                  <line
                    x1="29"
                    y1="29"
                    x2={smBx}
                    y2={smBy}
                    stroke="#0e7490"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                  <line
                    x1="29"
                    y1="29"
                    x2={smBx}
                    y2={smBy}
                    stroke="#22d3ee"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={smBx}
                    cy={smBy}
                    r="3.2"
                    fill="#22d3ee"
                    stroke="#ffffff"
                    strokeWidth="1.1"
                  />
                </>
              )}
            </svg>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFullscreenOpen(true)}
          title="Abrir vista ampliada interactiva para ajustar α y β con precisión"
          className="w-full lgg-item-surface hover:border-cyan-500/60 rounded-lg border px-2 py-1 text-center text-[11px] font-mono font-bold leading-tight tabular-nums transition-colors cursor-pointer"
        >
          <div>
            <span className="text-amber-400">
              α {alfaSt.status === 'NO_DATA' ? 'S/I' : alfaDeg !== null ? `${alfaDeg}°` : '—'}
            </span>
            <span className="text-slate-500"> · </span>
            <span className="text-cyan-400">
              β {betaSt.status === 'NO_DATA' ? 'S/I' : betaDeg !== null ? `${betaDeg}°` : '—'}
            </span>
          </div>
          {(dipDeg !== null || azDeg !== null) ? (
            <span className="block text-[10px] text-slate-300 mt-0.5">
              {dipDeg !== null ? `${dipDeg}°` : '—'} / {azDeg !== null ? `${azDeg}°` : '—'}
            </span>
          ) : (
            <span className="inline-flex items-center justify-center gap-1 text-[10px] text-slate-400 mt-0.5 font-sans font-semibold">
              {isLocked ? <Lock size={9} /> : <MousePointerClick size={9} />}
              <span>{isLocked ? 'Bloqueado (SE)' : 'Arrastra o amplía'}</span>
            </span>
          )}
        </button>
      </div>

      {/* Modal Fullscreen a Full Detalle */}
      <FullscreenModal
        isOpen={fullscreenOpen}
        onClose={() => setFullscreenOpen(false)}
        title="Orientación Estructural α / β y Geometría en Testigo"
        subtitle={`${estMeta ? `${tipoCode} · ${estMeta.label}` : tipoCode || 'Estructura'} · Prof. ${
          String(disc.profundidad ?? '').trim() === '-1'
            ? 'S/I (-1)'
            : `${formatDepth2(disc.profundidad)} m`
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch lg:min-h-[480px]">
          {/* Izquierda: Dos instrumentos vectoriales de alta precisión */}
          <div className="lg:col-span-8 lgg-core-well rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 select-none">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch flex-1">
              {/* Instrumento 1: Cilindro Axial α (0° - 90°) */}
              <div className="lgg-subblock-surface rounded-xl border p-3.5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-100">
                      Ángulo α (Eje del Testigo)
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Ángulo agudo entre discontinuidad y eje axial (0°–90°)
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md border border-amber-500/45 bg-amber-500/15 text-amber-400 font-mono text-xs font-black tabular-nums">
                    {alfaSt.status === 'NO_DATA' ? 'S/I (-1)' : alfaDeg !== null ? `${alfaDeg}°` : '—'}
                  </span>
                </div>

                <div className="flex-1 flex items-center justify-center">
                  <svg
                    viewBox="0 0 240 264"
                    className={`w-full max-w-[235px] h-[250px] touch-none ${
                      isLocked ? 'cursor-not-allowed opacity-70' : 'cursor-ns-resize'
                    }`}
                    role="slider"
                    aria-label="Control gráfico detallado de Alfa"
                    aria-valuemin={0}
                    aria-valuemax={90}
                    aria-valuenow={alfaDeg ?? undefined}
                    onPointerDown={(e) => handleAlfaPointerDown(e, 240, 264, lgCylCy, lgAlfaMaxDy)}
                    onPointerMove={(e) => handleAlfaPointerMove(e, 240, 264, lgCylCy, lgAlfaMaxDy)}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                  >
                    <defs>
                      <linearGradient id={`${uid}-lg-cyl`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor={darkMode ? '#1e293b' : '#cbd5e1'} />
                        <stop offset="32%" stopColor={darkMode ? '#475569' : '#f8fafc'} />
                        <stop offset="72%" stopColor={darkMode ? '#334155' : '#e2e8f0'} />
                        <stop offset="100%" stopColor={darkMode ? '#0f172a' : '#94a3b8'} />
                      </linearGradient>
                    </defs>

                    {/* Guía lateral angular 0° - 90° */}
                    {[0, 30, 60, 90].map((degTick) => {
                      const tickDy = ((90 - degTick) / 90) * lgAlfaMaxDy;
                      const ty = lgCylCy - tickDy;
                      return (
                        <g key={degTick} pointerEvents="none">
                          <line
                            x1={lgCylX + lgCylW + 8}
                            x2={lgCylX + lgCylW + 16}
                            y1={ty}
                            y2={ty}
                            stroke={darkMode ? '#64748b' : '#475569'}
                            strokeWidth="1.2"
                          />
                          <text
                            x={lgCylX + lgCylW + 20}
                            y={ty}
                            dominantBaseline="central"
                            fontSize="11"
                            fontWeight={700}
                            fill={darkMode ? '#94a3b8' : '#334155'}
                          >
                            {degTick}°
                          </text>
                        </g>
                      );
                    })}

                    {/* Cuerpo 3D del testigo */}
                    <path
                      d={`M ${lgCylX} 32 V 232 a ${lgCylW / 2} 11 0 0 0 ${lgCylW} 0 V 32 Z`}
                      fill={`url(#${uid}-lg-cyl)`}
                      stroke={darkMode ? '#94a3b8' : '#475569'}
                      strokeWidth="1.6"
                    />
                    <ellipse
                      cx={lgCylCx}
                      cy="32"
                      rx={lgCylW / 2}
                      ry="11"
                      fill={darkMode ? '#475569' : '#e2e8f0'}
                      stroke={darkMode ? '#94a3b8' : '#475569'}
                      strokeWidth="1.6"
                    />

                    {/* Eje axial central */}
                    <line
                      x1={lgCylCx}
                      y1="14"
                      x2={lgCylCx}
                      y2="250"
                      stroke={darkMode ? '#94a3b8' : '#475569'}
                      strokeOpacity="0.65"
                      strokeDasharray="4 4"
                      strokeWidth="1.4"
                    />

                    {/* Trazo elíptico del plano de discontinuidad */}
                    <path
                      d={`M ${lgCylX} ${lgCylCy + lgAlfaDy} Q ${lgCylCx} ${lgCylCy - lgCurveOff} ${lgCylX + lgCylW} ${lgCylCy - lgAlfaDy}`}
                      fill="none"
                      stroke={alfaDeg !== null ? '#f59e0b' : '#64748b'}
                      strokeOpacity="0.32"
                      strokeWidth="2"
                      strokeDasharray="3 3"
                    />
                    <path
                      d={`M ${lgCylX - 6} ${lgCylCy + lgAlfaDy} Q ${lgCylCx} ${lgCylCy + lgCurveOff} ${lgCylX + lgCylW + 6} ${lgCylCy - lgAlfaDy}`}
                      fill="none"
                      stroke="#78350f"
                      strokeWidth="6.2"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${lgCylX - 6} ${lgCylCy + lgAlfaDy} Q ${lgCylCx} ${lgCylCy + lgCurveOff} ${lgCylX + lgCylW + 6} ${lgCylCy - lgAlfaDy}`}
                      fill="none"
                      stroke={alfaDeg !== null ? '#fbbf24' : '#94a3b8'}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />

                    {/* Nodo central y tirador derecho */}
                    <circle
                      cx={lgCylCx}
                      cy={lgCylCy}
                      r="4"
                      fill={alfaDeg !== null ? '#fbbf24' : '#94a3b8'}
                      stroke="#ffffff"
                      strokeWidth="1.4"
                    />
                    <circle
                      cx={lgCylX + lgCylW + 6}
                      cy={lgCylCy - lgAlfaDy}
                      r="6"
                      fill={alfaDeg !== null ? '#f59e0b' : '#64748b'}
                      stroke="#ffffff"
                      strokeWidth="1.8"
                    />
                  </svg>
                </div>

                {!isLocked && (
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {[15, 30, 45, 60, 75, 90].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onChangeField('alfa', preset)}
                        className={`px-2 py-1 rounded-md border text-[11px] font-black tabular-nums cursor-pointer transition-colors ${
                          alfaDeg === preset
                            ? 'bg-amber-600 text-white border-amber-500'
                            : 'lgg-toggle-idle hover:border-amber-500/60'
                        }`}
                      >
                        {preset}°
                      </button>
                    ))}
                    <SiButton
                      active={alfaSt.status === 'NO_DATA'}
                      onClick={() => onChangeField('alfa', alfaSt.status === 'NO_DATA' ? '' : -1)}
                      title="Sin información (-1) para Alfa"
                    />
                  </div>
                )}
              </div>

              {/* Instrumento 2: Brújula / Sección Transversal β (0° - 360°) */}
              <div className="lgg-subblock-surface rounded-xl border p-3.5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-100">
                      Ángulo β (Cara del Testigo)
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Giro horario respecto a la línea roja de orientación (0°–360°)
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md border border-cyan-500/45 bg-cyan-500/15 text-cyan-400 font-mono text-xs font-black tabular-nums">
                    {betaSt.status === 'NO_DATA' ? 'S/I (-1)' : betaDeg !== null ? `${betaDeg}°` : '—'}
                  </span>
                </div>

                <div className="flex-1 flex items-center justify-center">
                  <svg
                    viewBox="0 0 256 256"
                    className={`w-full max-w-[250px] h-[250px] touch-none ${
                      isLocked ? 'cursor-not-allowed opacity-70' : 'cursor-crosshair'
                    }`}
                    role="slider"
                    aria-label="Control gráfico detallado de Beta"
                    aria-valuemin={0}
                    aria-valuemax={360}
                    aria-valuenow={betaDeg ?? undefined}
                    onPointerDown={(e) => handleBetaPointerDown(e, 256, 256, lgBetaCx, lgBetaCy)}
                    onPointerMove={(e) => handleBetaPointerMove(e, 256, 256, lgBetaCx, lgBetaCy)}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                  >
                    <defs>
                      <radialGradient id={`${uid}-lg-disc`} cx="40%" cy="35%" r="65%">
                        <stop offset="0%" stopColor={darkMode ? '#334155' : '#ffffff'} />
                        <stop offset="100%" stopColor={darkMode ? '#0f172a' : '#cbd5e1'} />
                      </radialGradient>
                    </defs>

                    <circle
                      cx={lgBetaCx}
                      cy={lgBetaCy}
                      r={lgBetaR}
                      fill={`url(#${uid}-lg-disc)`}
                      stroke={darkMode ? '#64748b' : '#475569'}
                      strokeWidth="1.8"
                    />
                    <circle
                      cx={lgBetaCx}
                      cy={lgBetaCy}
                      r={lgBetaR * 0.52}
                      fill="none"
                      stroke={darkMode ? '#475569' : '#94a3b8'}
                      strokeOpacity="0.45"
                      strokeDasharray="3 3"
                    />

                    {/* Ticks radiales cada 15° */}
                    {Array.from({ length: 24 }, (_, i) => i * 15).map((deg) => {
                      const isMajor = deg % 90 === 0;
                      const rad = ((deg - 90) * Math.PI) / 180;
                      const rIn = isMajor ? lgBetaR - 11 : lgBetaR - 6;
                      return (
                        <line
                          key={deg}
                          x1={lgBetaCx + Math.cos(rad) * rIn}
                          y1={lgBetaCy + Math.sin(rad) * rIn}
                          x2={lgBetaCx + Math.cos(rad) * lgBetaR}
                          y2={lgBetaCy + Math.sin(rad) * lgBetaR}
                          stroke={deg === 0 ? '#ef4444' : darkMode ? '#94a3b8' : '#475569'}
                          strokeWidth={deg === 0 ? 3 : isMajor ? 1.8 : 1}
                          strokeLinecap="round"
                        />
                      );
                    })}

                    {/* Etiquetas cardinales */}
                    <text x={lgBetaCx} y="22" textAnchor="middle" fontSize="11" fontWeight={900} fill="#f87171">
                      0° Ref.
                    </text>
                    <text x={lgBetaCx + lgBetaR + 12} y={lgBetaCy} dominantBaseline="central" fontSize="11" fontWeight={800} fill={darkMode ? '#cbd5e1' : '#334155'}>
                      90°
                    </text>
                    <text x={lgBetaCx} y={lgBetaCy + lgBetaR + 18} textAnchor="middle" fontSize="11" fontWeight={800} fill={darkMode ? '#cbd5e1' : '#334155'}>
                      180°
                    </text>
                    <text x={lgBetaCx - lgBetaR - 12} y={lgBetaCy} textAnchor="end" dominantBaseline="central" fontSize="11" fontWeight={800} fill={darkMode ? '#cbd5e1' : '#334155'}>
                      270°
                    </text>

                    {/* Sector y arco de Beta */}
                    {lgBetaSector && (
                      <path d={lgBetaSector} fill="#06b6d4" fillOpacity="0.16" pointerEvents="none" />
                    )}
                    {lgBetaArc && (
                      <path d={lgBetaArc} fill="none" stroke="#22d3ee" strokeWidth="3.2" pointerEvents="none" />
                    )}

                    {/* Referencia secundaria de Azimuth si está definido */}
                    {azDeg !== null && (
                      <line
                        x1={lgBetaCx}
                        y1={lgBetaCy}
                        x2={lgAzX}
                        y2={lgAzY}
                        stroke="#a855f7"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        pointerEvents="none"
                      />
                    )}

                    {/* Vector y tirador principal Beta */}
                    {betaDeg !== null && (
                      <g pointerEvents="none">
                        <line
                          x1={lgBetaCx}
                          y1={lgBetaCy}
                          x2={lgBx}
                          y2={lgBy}
                          stroke="#0e7490"
                          strokeWidth="5.4"
                          strokeLinecap="round"
                        />
                        <line
                          x1={lgBetaCx}
                          y1={lgBetaCy}
                          x2={lgBx}
                          y2={lgBy}
                          stroke="#22d3ee"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />
                        <circle
                          cx={lgBx}
                          cy={lgBy}
                          r="6"
                          fill="#22d3ee"
                          stroke="#ffffff"
                          strokeWidth="1.8"
                        />
                      </g>
                    )}

                    <circle cx={lgBetaCx} cy={lgBetaCy} r="4.5" fill={darkMode ? '#e2e8f0' : '#1e293b'} />
                  </svg>
                </div>

                {!isLocked && (
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {[0, 45, 90, 135, 180, 270].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onChangeField('beta', preset)}
                        className={`px-2 py-1 rounded-md border text-[11px] font-black tabular-nums cursor-pointer transition-colors ${
                          betaDeg === preset
                            ? 'bg-cyan-600 text-white border-cyan-500'
                            : 'lgg-toggle-idle hover:border-cyan-500/60'
                        }`}
                      >
                        {preset}°
                      </button>
                    ))}
                    <SiButton
                      active={betaSt.status === 'NO_DATA'}
                      onClick={() => onChangeField('beta', betaSt.status === 'NO_DATA' ? '' : -1)}
                      title="Sin información (-1) para Beta"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Derecha: Edición directa sincronizada + leyenda técnica */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="lgg-subblock-surface rounded-2xl border p-4 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-200">
                Ajuste Numérico Sincronizado
              </h4>

              <div className="grid grid-cols-2 gap-2.5">
                <PolicyNumericField
                  id="est-modal-field-alfa"
                  policyModule="est"
                  field="alfa"
                  label="Alfa"
                  unit="°"
                  value={disc.alfa}
                  step={1}
                  compact
                  showStepper
                  dynamicMin={alfaBounds.min}
                  dynamicMax={alfaBounds.max}
                  lockedValue={alfaBounds.lockedValue}
                  lockReason={alfaBounds.lockReason}
                  fixValue={alfaBounds.fixValue}
                  fixLabel={alfaBounds.fixLabel}
                  alerts={getEstFieldAlerts(estAlerts, 'alfa')}
                  onCommit={(v) => onChangeField('alfa', v)}
                />

                <PolicyNumericField
                  id="est-modal-field-beta"
                  policyModule="est"
                  field="beta"
                  label="Beta"
                  unit="°"
                  value={disc.beta}
                  step={5}
                  compact
                  showStepper
                  dynamicMin={betaBounds.min}
                  dynamicMax={betaBounds.max}
                  lockedValue={betaBounds.lockedValue}
                  lockReason={betaBounds.lockReason}
                  fixValue={betaBounds.fixValue}
                  fixLabel={betaBounds.fixLabel}
                  alerts={getEstFieldAlerts(estAlerts, 'beta')}
                  onCommit={(v) => onChangeField('beta', v)}
                />

                <PolicyNumericField
                  id="est-modal-field-dip"
                  policyModule="est"
                  field="dip"
                  label="Dip"
                  unit="°"
                  value={disc.dip ?? ''}
                  step={1}
                  compact
                  showStepper
                  disabled={dipBounds.disabled}
                  disabledReason={dipBounds.disabledReason}
                  dynamicMin={dipBounds.min}
                  dynamicMax={dipBounds.max}
                  alerts={getEstFieldAlerts(estAlerts, 'dip')}
                  onCommit={(v) => onChangeField('dip', v)}
                />

                <PolicyNumericField
                  id="est-modal-field-azimuth"
                  policyModule="est"
                  field="azimuth"
                  label="Azimuth"
                  unit="°"
                  value={disc.azimuth ?? ''}
                  step={5}
                  compact
                  showStepper
                  disabled={azimuthBounds.disabled}
                  disabledReason={azimuthBounds.disabledReason}
                  dynamicMin={azimuthBounds.min}
                  dynamicMax={azimuthBounds.max}
                  alerts={getEstFieldAlerts(estAlerts, 'azimuth')}
                  onCommit={(v) => onChangeField('azimuth', v)}
                />
              </div>
            </div>

            <div className="lgg-subblock-surface rounded-2xl border p-4 space-y-2 text-xs text-slate-300">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-200">
                Referencia Geométrica
              </h4>
              <div className="flex items-start gap-2">
                <span className="mt-1 w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                <p>
                  <strong className="text-slate-100">Alfa (0°–90°):</strong> inclinación del plano respecto al eje del testigo (<code className="font-mono">90°</code> = perpendicular, <code className="font-mono">0°</code> = paralelo).
                </p>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-1 w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0" />
                <p>
                  <strong className="text-slate-100">Beta (0°–360°):</strong> ángulo horario medido mirando el testigo desde la línea roja superior de orientación.
                </p>
              </div>
              {azDeg !== null && (
                <div className="flex items-start gap-2">
                  <span className="mt-1 w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
                  <p>
                    <strong className="text-slate-100">Línea segmentada púrpura:</strong> Azimuth orientado registrado (<code className="font-mono">{azDeg}°</code>).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </FullscreenModal>
    </>
  );
}
