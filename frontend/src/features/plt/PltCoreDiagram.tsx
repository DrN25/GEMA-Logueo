import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Cylinder,
  Hammer,
  HelpCircle,
  Maximize2,
  MousePointerClick,
  Pickaxe,
  Ruler,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { FormulaTooltipTrigger } from '../../components/common/FormulaTooltip';
import PltNumericField from './PltNumericField';
import {
  ISRM_PALETTE,
  PLT_DIRECTION_OPTIONS,
  PLT_ROTURE_OPTIONS,
  PLT_TEST_TYPE_OPTIONS,
  getIsrmDenom,
  safeNumOrNull,
  safePositiveNum,
} from './pltFormulas';
import type { EnsayoPlt } from '../../types/taladro';

type InspectPart = 'P' | 'D' | 'L' | 'FRAC';

const INSPECT_TABS: { key: InspectPart; label: string }[] = [
  { key: 'P', label: 'P' },
  { key: 'D', label: 'D' },
  { key: 'L', label: 'L' },
  { key: 'FRAC', label: 'Rotura' },
];

interface PltCoreDiagramProps {
  sampleCode: string;
  dMm: unknown;
  longMm: unknown;
  fromM: unknown;
  toM: unknown;
  corridaDesde: unknown;
  corridaHasta: unknown;
  pKn: unknown;
  tipoEnsayo?: string | null;
  rotura?: string | null;
  direccion?: string | null;
  nominacion?: string | null;
  isMpa: unknown;
  factCorr: unknown;
  is50: unknown;
  factorK: unknown;
  ucs: unknown;
  isrm?: string | null;
  verifCorrida?: string | null;
  verifLongitud?: string | null;
  darkMode?: boolean;
  showFormulas?: boolean;
  minDepth?: number | null;
  maxDepth?: number | null;
  onPatchFields: (patch: Partial<EnsayoPlt>) => void;
}

export default function PltCoreDiagram({
  sampleCode,
  dMm,
  longMm,
  fromM,
  toM,
  corridaDesde,
  corridaHasta,
  pKn,
  tipoEnsayo,
  rotura,
  direccion,
  nominacion,
  isMpa,
  factCorr,
  is50,
  factorK,
  ucs,
  isrm,
  verifCorrida,
  verifLongitud,
  darkMode = false,
  showFormulas = true,
  minDepth = null,
  maxDepth = null,
  onPatchFields,
}: PltCoreDiagramProps) {
  const uid = useId();
  const [hoveredPart, setHoveredPart] = useState<InspectPart | null>(null);
  const [pinnedPart, setPinnedPart] = useState<InspectPart | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const activePart = hoveredPart ?? pinnedPart;

  useEffect(() => {
    if (!fullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [fullscreen]);

  const numD = safePositiveNum(dMm);
  const numL = safePositiveNum(longMm);
  const numFrom = safeNumOrNull(fromM);
  const numTo = safeNumOrNull(toM);
  const numCd = safeNumOrNull(corridaDesde);
  const numCh = safeNumOrNull(corridaHasta);
  const numP = safePositiveNum(pKn);
  const numK = safePositiveNum(factorK);
  const numIs = safeNumOrNull(isMpa);
  const numF = safeNumOrNull(factCorr);
  const numIs50 = safeNumOrNull(is50);
  const numUcs = safeNumOrNull(ucs);

  const testType = String(tipoEnsayo || 'D').trim().toUpperCase();
  const isAxial = testType === 'A';

  const validLong =
    numL !== null && numD !== null
      ? numL + 1e-6 >= numD
      : verifLongitud === 'OK'
      ? true
      : verifLongitud === 'Error'
      ? false
      : null;

  const validCorrida =
    numFrom !== null && numTo !== null && numCd !== null && numCh !== null
      ? numCd <= numFrom + 1e-4 && numFrom <= numTo + 1e-4 && numTo <= numCh + 1e-4
      : verifCorrida === 'OK'
      ? true
      : verifCorrida === 'Error'
      ? false
      : null;

  const fCode = String(rotura || '').trim().toUpperCase();
  const fracColor =
    fCode === 'M'
      ? '#10b981'
      : fCode === 'E'
      ? '#f59e0b'
      : fCode === 'C'
      ? '#06b6d4'
      : darkMode
      ? '#94a3b8'
      : '#64748b';

  const wellBg = darkMode ? '#060d1b' : '#eef3f8';
  const wellBorder = darkMode ? '#1e3354' : '#cbd5e1';
  const dimStroke = darkMode ? '#94a3b8' : '#475569';
  const dimText = darkMode ? '#e2e8f0' : '#0f172a';
  const coreStroke = darkMode ? '#64748b' : '#475569';
  const capFill = darkMode ? '#1e293b' : '#cbd5e1';
  const platenFill = darkMode ? '#94a3b8' : '#64748b';
  const platenStroke = darkMode ? '#cbd5e1' : '#334155';

  const isrmCode = String(isrm || '').trim().toUpperCase();
  const isrmInfo = ISRM_PALETTE[isrmCode] || ISRM_PALETTE[String(isrm || '')] || ISRM_PALETTE['Sin clase'];
  const isrmBadge = isrmInfo.badge;
  const isrmDenom = getIsrmDenom(isrm);

  const IsrmIcon =
    isrmCode === 'R0' || isrmCode === 'R1'
      ? ShieldAlert
      : isrmCode === 'R2' || isrmCode === 'R3'
      ? Hammer
      : isrmCode === 'R4' || isrmCode === 'R5' || isrmCode === 'R6'
      ? ShieldCheck
      : isrmCode === 'SUELO'
      ? CircleDashed
      : Pickaxe;

  const inspectDetails: Record<InspectPart, { title: string; metric: string; body: string }> = {
    P: {
      title: 'Carga Aplicada (P)',
      metric: numP !== null ? `${numP.toFixed(2)} kN` : 'Sin carga',
      body:
        numP !== null
          ? `Conos ASTM 60° · ${
              isAxial ? 'Axial (A)' : testType === 'B' ? 'Bloque (B)' : testType === 'I' ? 'Irregular (I)' : 'Diametral (D)'
            }${numP > 60 ? ' · Carga > 60 kN' : ' · En rango operativo'}`
          : 'Fuerza aplicada entre puntas cónicas hasta la rotura (kN)',
    },
    D: {
      title: 'Diámetro (D)',
      metric: numD !== null ? `${numD.toFixed(2)} mm` : 'Sin diámetro',
      body: nominacion
        ? `Nominación ${nominacion} · Diámetro real ${numD?.toFixed(2) ?? '—'} mm`
        : 'Diámetro real D medido en la probeta cilíndrica (mm)',
    },
    L: {
      title: 'Longitud Libre (L)',
      metric: numL !== null ? `${numL.toFixed(1)} mm` : 'Sin longitud',
      body:
        numD !== null && numL !== null
          ? `L/D = ${(numL / numD).toFixed(2)} · Norma L ≥ D (${numD.toFixed(1)} mm)`
          : 'Longitud calculada (To − From) × 1000 en mm (L ≥ D)',
    },
    FRAC: {
      title: `Rotura · ${fCode || 'Sin clasificar'}`,
      metric: direccion ? `Dir: ${direccion}` : 'Sin dirección',
      body:
        fCode === 'M'
          ? 'Rotura por matriz intacta (válida para estimar UCS)'
          : fCode === 'E'
          ? 'Rotura controlada por discontinuidad preexistente'
          : fCode === 'C'
          ? 'Rotura combinada matriz / estructura'
          : 'Selecciona el tipo de rotura M, E o C',
    },
  };

  const togglePinPart = (part: InspectPart) => {
    setPinnedPart((prev) => (prev === part ? null : part));
  };

  const renderCoreSvg = (large: boolean) => {
    const vbW = large ? 320 : 284;
    const vbH = large ? 196 : 166;
    const scale = large ? 1.15 : 1;

    const isHi = (part: InspectPart) => activePart === part;
    const coneH = 11.5 * scale;
    const coneW = 7 * scale;
    const arrowLen = 20 * scale;

    if (isAxial) {
      const rX = 34 * scale;
      const rY = 10 * scale;
      const bodyH = Math.max(
        34,
        Math.min(68, numL && numD ? (numL / Math.max(numD, 1)) * 46 * scale : 46 * scale)
      );
      const midX = vbW * 0.5;
      const topY = vbH * 0.5 - bodyH * 0.5;
      const botY = topY + bodyH;

      return (
        <svg viewBox={`0 0 ${vbW} ${vbH}`} className={`w-full block select-none rounded-lg ${large ? 'h-full max-h-[205px]' : 'h-auto max-h-[168px]'}`} role="img" aria-label="Diagrama axial de testigo cilíndrico PLT">
          <defs>
            <linearGradient id={`${uid}-cylV`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={darkMode ? '#1e293b' : '#cbd5e1'} />
              <stop offset="42%" stopColor={darkMode ? '#475569' : '#f8fafc'} />
              <stop offset="100%" stopColor={darkMode ? '#0f172a' : '#94a3b8'} />
            </linearGradient>
          </defs>

          <rect x={4} y={4} width={vbW - 8} height={vbH - 8} rx={12} fill={wellBg} stroke={wellBorder} strokeWidth={1.1} />

          <path
            d={`M ${midX - rX} ${topY} L ${midX - rX} ${botY} A ${rX} ${rY} 0 0 0 ${midX + rX} ${botY} L ${midX + rX} ${topY} Z`}
            fill={`url(#${uid}-cylV)`}
            stroke={isHi('D') || isHi('L') ? '#0ea5e9' : coreStroke}
            strokeWidth={isHi('D') || isHi('L') ? 1.8 : 1.25}
          />
          <ellipse cx={midX} cy={topY} rx={rX} ry={rY} fill={capFill} stroke={coreStroke} strokeWidth={1.2} />

          <g className="cursor-pointer" onMouseEnter={() => setHoveredPart('FRAC')} onClick={() => togglePinPart('FRAC')}>
            <rect x={midX - 16} y={topY} width={32} height={bodyH} fill="transparent" />
            <path
              d={`M ${midX} ${topY} L ${midX + (fCode === 'E' ? 5 : -2)} ${topY + bodyH * 0.4} L ${midX + (fCode === 'E' ? 8 : 3)} ${topY + bodyH * 0.72} L ${midX} ${botY + rY}`}
              fill="none"
              stroke={fracColor}
              strokeWidth={isHi('FRAC') ? 3.2 : 2.3}
              strokeDasharray={fCode === 'M' ? undefined : '4 2.5'}
              strokeLinecap="round"
            />
          </g>

          <g className="cursor-pointer" onMouseEnter={() => setHoveredPart('P')} onClick={() => togglePinPart('P')}>
            <rect x={midX - 30} y={topY - coneH - arrowLen - 16} width={60} height={bodyH + coneH * 2 + arrowLen + 26} fill="transparent" />
            <rect x={midX - coneW} y={topY - coneH - 3} width={coneW * 2} height={3} rx={1} fill={platenFill} stroke={platenStroke} strokeWidth={0.8} />
            <polygon points={`${midX},${topY} ${midX - coneW},${topY - coneH} ${midX + coneW},${topY - coneH}`} fill={isHi('P') ? '#0ea5e9' : platenFill} stroke={platenStroke} strokeWidth={0.9} />
            <line x1={midX} y1={topY - coneH - arrowLen - 4} x2={midX} y2={topY - coneH - 9} stroke="#ef4444" strokeWidth={2.3} strokeLinecap="round" />
            <polygon points={`${midX},${topY - coneH - 4} ${midX - 4},${topY - coneH - 11} ${midX + 4},${topY - coneH - 11}`} fill="#ef4444" />
            <polygon points={`${midX},${botY + rY} ${midX - coneW},${botY + rY + coneH} ${midX + coneW},${botY + rY + coneH}`} fill={isHi('P') ? '#0ea5e9' : platenFill} stroke={platenStroke} strokeWidth={0.9} />
            <rect x={midX - coneW} y={botY + rY + coneH} width={coneW * 2} height={3} rx={1} fill={platenFill} stroke={platenStroke} strokeWidth={0.8} />
            <text x={midX} y={topY - coneH - arrowLen - 8} textAnchor="middle" fontSize={large ? 11 : 10} fontWeight="800" fill={darkMode ? '#fca5a5' : '#b91c1c'} fontFamily="monospace">
              P = {numP !== null ? `${numP.toFixed(2)} kN` : '—'}
            </text>
          </g>

          <g className="cursor-pointer" onMouseEnter={() => setHoveredPart('L')} onClick={() => togglePinPart('L')}>
            <line x1={midX - rX - 18} y1={topY} x2={midX - rX - 18} y2={botY} stroke={isHi('L') ? '#0ea5e9' : dimStroke} strokeWidth={1.3} />
            <line x1={midX - rX - 22} y1={topY} x2={midX - rX - 14} y2={topY} stroke={dimStroke} strokeWidth={1.3} />
            <line x1={midX - rX - 22} y1={botY} x2={midX - rX - 14} y2={botY} stroke={dimStroke} strokeWidth={1.3} />
            <text x={midX - rX - 24} y={(topY + botY) / 2 + 4} textAnchor="end" fontSize={large ? 10.5 : 9.5} fontWeight="700" fill={dimText} fontFamily="monospace">
              L:{numL !== null ? `${numL.toFixed(0)}` : '—'}
            </text>
          </g>

          <g className="cursor-pointer" onMouseEnter={() => setHoveredPart('D')} onClick={() => togglePinPart('D')}>
            <line x1={midX - rX} y1={botY + rY + coneH + 14} x2={midX + rX} y2={botY + rY + coneH + 14} stroke={isHi('D') ? '#0ea5e9' : dimStroke} strokeWidth={1.3} />
            <text x={midX} y={botY + rY + coneH + 26} textAnchor="middle" fontSize={large ? 10.5 : 9.5} fontWeight="700" fill={dimText} fontFamily="monospace">
              D:{numD !== null ? `${numD.toFixed(1)} mm` : '—'}
            </text>
          </g>
        </svg>
      );
    }

    const ratioLD = numL && numD ? Math.max(0.95, Math.min(2.6, numL / Math.max(numD, 1))) : 1.75;
    const radY = 26 * scale;
    const diamH = radY * 2;
    const cylLen = Math.min(134 * scale, Math.max(66 * scale, diamH * ratioLD * 0.56));
    const capRx = 11 * scale;

    const leftX = vbW * 0.5 - cylLen * 0.5;
    const rightX = leftX + cylLen;
    const midX = (leftX + rightX) * 0.5;
    const topY = vbH * 0.5 - radY + 3 * scale;
    const botY = topY + diamH;
    const midY = topY + radY;

    return (
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className={`w-full block select-none rounded-lg ${large ? 'h-full max-h-[205px]' : 'h-auto max-h-[168px]'}`}
        role="img"
        aria-label="Diagrama cilíndrico diametral de probeta PLT"
      >
        <defs>
          <linearGradient id={`${uid}-cylH`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={darkMode ? '#1e293b' : '#cbd5e1'} />
            <stop offset="35%" stopColor={darkMode ? '#475569' : '#f8fafc'} />
            <stop offset="72%" stopColor={darkMode ? '#1e293b' : '#dce6f2'} />
            <stop offset="100%" stopColor={darkMode ? '#0f172a' : '#94a3b8'} />
          </linearGradient>
        </defs>

        <rect x={4} y={4} width={vbW - 8} height={vbH - 8} rx={12} fill={wellBg} stroke={wellBorder} strokeWidth={1.1} />

        <path
          d={`M ${leftX} ${topY} L ${rightX} ${topY} A ${capRx} ${radY} 0 0 1 ${rightX} ${botY} L ${leftX} ${botY} Z`}
          fill={`url(#${uid}-cylH)`}
          stroke={isHi('D') || isHi('L') ? '#0ea5e9' : coreStroke}
          strokeWidth={isHi('D') || isHi('L') ? 1.8 : 1.25}
        />
        <ellipse
          cx={leftX}
          cy={midY}
          rx={capRx}
          ry={radY}
          fill={capFill}
          stroke={isHi('D') ? '#0ea5e9' : coreStroke}
          strokeWidth={isHi('D') ? 1.8 : 1.25}
        />
        <line
          x1={leftX}
          y1={midY}
          x2={rightX + capRx * 0.75}
          y2={midY}
          stroke={dimStroke}
          strokeOpacity={0.38}
          strokeWidth={1}
          strokeDasharray="3 3"
        />

        <g className="cursor-pointer" onMouseEnter={() => setHoveredPart('FRAC')} onClick={() => togglePinPart('FRAC')}>
          <rect x={midX - 16} y={topY - 2} width={32} height={diamH + 4} fill="transparent" />
          <path
            d={`M ${midX} ${topY} Q ${midX + (fCode === 'E' ? 8 : 5)} ${midY}, ${midX + (fCode === 'E' ? 6 : 0)} ${botY}`}
            fill="none"
            stroke={fracColor}
            strokeWidth={isHi('FRAC') ? 3.4 : 2.3}
            strokeDasharray={fCode === 'M' ? undefined : '4 2.5'}
            strokeLinecap="round"
          />
        </g>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredPart('P')} onClick={() => togglePinPart('P')}>
          <rect x={midX - 38} y={topY - coneH - arrowLen - 20} width={76} height={diamH + coneH * 2 + arrowLen + 26} fill="transparent" />
          <rect x={midX - coneW} y={topY - coneH - 3} width={coneW * 2} height={3.2} rx={1} fill={platenFill} stroke={platenStroke} strokeWidth={0.8} />
          <polygon points={`${midX},${topY} ${midX - coneW},${topY - coneH} ${midX + coneW},${topY - coneH}`} fill={isHi('P') ? '#0ea5e9' : platenFill} stroke={platenStroke} strokeWidth={0.9} />
          <line x1={midX} y1={topY - coneH - arrowLen - 4} x2={midX} y2={topY - coneH - 9} stroke="#ef4444" strokeWidth={isHi('P') ? 3 : 2.2} strokeLinecap="round" />
          <polygon points={`${midX},${topY - coneH - 4} ${midX - 4.2},${topY - coneH - 11} ${midX + 4.2},${topY - coneH - 11}`} fill="#ef4444" />
          <polygon points={`${midX},${botY} ${midX - coneW},${botY + coneH} ${midX + coneW},${botY + coneH}`} fill={isHi('P') ? '#0ea5e9' : platenFill} stroke={platenStroke} strokeWidth={0.9} />
          <rect x={midX - coneW} y={botY + coneH} width={coneW * 2} height={3.2} rx={1} fill={platenFill} stroke={platenStroke} strokeWidth={0.8} />
          <text
            x={midX}
            y={topY - coneH - arrowLen - 9}
            textAnchor="middle"
            fontSize={large ? 11 : 10}
            fontWeight="800"
            fill={darkMode ? '#fca5a5' : '#b91c1c'}
            fontFamily="monospace"
          >
            P = {numP !== null ? `${numP.toFixed(2)} kN` : '—'}
          </text>
        </g>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredPart('D')} onClick={() => togglePinPart('D')}>
          <rect x={leftX - capRx - 52} y={topY - 4} width={48} height={diamH + 8} fill="transparent" />
          <line x1={leftX - capRx - 12} y1={topY} x2={leftX - capRx - 12} y2={botY} stroke={isHi('D') ? '#0ea5e9' : dimStroke} strokeWidth={isHi('D') ? 2 : 1.25} />
          <line x1={leftX - capRx - 16} y1={topY} x2={leftX - capRx - 8} y2={topY} stroke={isHi('D') ? '#0ea5e9' : dimStroke} strokeWidth={1.25} />
          <line x1={leftX - capRx - 16} y1={botY} x2={leftX - capRx - 8} y2={botY} stroke={isHi('D') ? '#0ea5e9' : dimStroke} strokeWidth={1.25} />
          <text
            x={leftX - capRx - 18}
            y={midY + 3.5}
            textAnchor="end"
            fontSize={large ? 10.5 : 9.5}
            fontWeight="700"
            fill={isHi('D') ? '#0284c7' : dimText}
            fontFamily="monospace"
          >
            D:{numD !== null ? `${numD.toFixed(1)}` : '—'}
          </text>
        </g>

        <g className="cursor-pointer" onMouseEnter={() => setHoveredPart('L')} onClick={() => togglePinPart('L')}>
          <rect x={leftX - 4} y={botY + coneH + 7} width={cylLen + 14} height={24} fill="transparent" />
          <line x1={leftX} y1={botY + coneH + 14} x2={rightX} y2={botY + coneH + 14} stroke={isHi('L') ? '#0ea5e9' : dimStroke} strokeWidth={isHi('L') ? 2 : 1.25} />
          <line x1={leftX} y1={botY + coneH + 10} x2={leftX} y2={botY + coneH + 18} stroke={isHi('L') ? '#0ea5e9' : dimStroke} strokeWidth={1.25} />
          <line x1={rightX} y1={botY + coneH + 10} x2={rightX} y2={botY + coneH + 18} stroke={isHi('L') ? '#0ea5e9' : dimStroke} strokeWidth={1.25} />
          <text
            x={midX}
            y={botY + coneH + 27}
            textAnchor="middle"
            fontSize={large ? 10.5 : 9.5}
            fontWeight="700"
            fill={isHi('L') ? '#0284c7' : dimText}
            fontFamily="monospace"
          >
            L:{numL !== null ? `${numL.toFixed(1)} mm` : '—'}
          </text>
        </g>
      </svg>
    );
  };

  /** Panel fijo de inspección debajo del diagrama (idéntico en estructura a Mapeo PltBlockDiagram). */
  const renderInspectorPanel = (compact: boolean) => {
    const detail = activePart ? inspectDetails[activePart] : null;
    return (
      <div className={`plt-inspector-box rounded-xl border p-2.5 flex flex-col justify-start gap-2.5 ${compact ? '' : 'h-full'}`}>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            <MousePointerClick size={11} className="text-sky-500" />
            <span>Inspección</span>
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {INSPECT_TABS.map((t) => {
              const selected = activePart === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onMouseEnter={() => setHoveredPart(t.key)}
                  onMouseLeave={() => setHoveredPart(null)}
                  onClick={() => togglePinPart(t.key)}
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'border-sky-500 bg-sky-600 text-white'
                      : 'plt-toggle-idle'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`${compact ? 'h-[56px] overflow-hidden' : 'min-h-[60px]'} flex flex-col justify-center`}>
          {detail ? (
            <>
              <div className="flex items-center justify-between gap-2 text-[11px] leading-tight">
                <span className="font-bold text-sky-600 dark:text-sky-400 truncate">
                  {detail.title}
                </span>
                <span className="shrink-0 font-mono font-black text-slate-100">
                  {detail.metric}
                </span>
              </div>
              <p className={`text-[11px] leading-snug text-slate-400 mt-0.5 ${compact ? 'line-clamp-2' : ''}`}>
                {detail.body}
              </p>
            </>
          ) : (
            <p className={`text-[11px] leading-snug text-slate-400 ${compact ? 'line-clamp-2' : ''}`}>
              Pasa el cursor o haz clic sobre <strong className="font-semibold text-slate-300">P, D, L</strong> o la traza de rotura para inspeccionar su criterio ASTM D5731.
            </p>
          )}
        </div>
      </div>
    );
  };

  const statusPill = (ok: boolean | null, label: string, detail: string) => {
    if (ok === null) {
      return (
        <div className="plt-computed-neutral flex items-center justify-between gap-2 rounded-lg border border-dashed px-2.5 py-1.5 text-[11px]">
          <span className="flex items-center gap-1.5 font-semibold truncate">
            <HelpCircle size={13} className="opacity-75 shrink-0" />
            <span className="truncate">{label}</span>
          </span>
          <span className="font-mono text-[10px] font-bold shrink-0">—</span>
        </div>
      );
    }
    return (
      <div
        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
          ok ? 'plt-computed-emerald' : 'plt-computed-red'
        }`}
      >
        <span className="flex items-center gap-1.5 truncate">
          {ok ? <CheckCircle2 size={13} className="shrink-0" /> : <AlertTriangle size={13} className="shrink-0" />}
          <span className="truncate">{label}</span>
        </span>
        <span className="font-mono text-[10px] font-black shrink-0">{detail}</span>
      </div>
    );
  };

  // Barra visual de L >= D en fullscreen
  const lengthGaugePercent =
    numD !== null && numL !== null
      ? Math.max(4, Math.min(96, (numL / Math.max(numD * 2.5, numL * 1.1, 1)) * 100))
      : null;
  const thresholdDPercent =
    numD !== null && numL !== null
      ? Math.max(15, Math.min(80, (numD / Math.max(numD * 2.5, numL * 1.1, 1)) * 100))
      : 40;

  // Barra visual de encajamiento en Corrida LGG [corrida_desde, corrida_hasta]
  const runSpan = numCd !== null && numCh !== null && numCh > numCd ? numCh - numCd : null;
  const specimenStartPct =
    runSpan !== null && numFrom !== null
      ? Math.max(0, Math.min(100, ((numFrom - numCd!) / runSpan) * 100))
      : null;
  const specimenEndPct =
    runSpan !== null && numTo !== null
      ? Math.max(0, Math.min(100, ((numTo - numCd!) / runSpan) * 100))
      : null;

  return (
    <>
      <div className="plt-section-card rounded-xl border p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-sky-500/35 bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <Cylinder size={13} aria-hidden="true" />
            </span>
            <span className="truncate text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
              Diagrama del Testigo
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {nominacion && (
              <span className="plt-toggle-idle rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold">
                {nominacion}
              </span>
            )}
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              aria-label="Abrir inspección geométrica en pantalla completa"
              title="Abrir diagrama en pantalla completa"
              className="plt-toggle-idle inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border shadow-sm transition-colors hover:border-cyan-500/60 hover:text-cyan-500 cursor-pointer"
            >
              <Maximize2 size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div onMouseLeave={() => setHoveredPart(null)}>{renderCoreSvg(false)}</div>

        {renderInspectorPanel(true)}

        <div className="plt-subblock-surface rounded-xl border p-2.5 space-y-2">
          <div className="grid grid-cols-3 gap-2 text-left">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                Diámetro D
              </span>
              <div
                aria-readonly="true"
                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center gap-1 font-mono ${
                  numD !== null ? 'plt-computed-slate' : 'plt-computed-neutral'
                }`}
              >
                <span className="text-xs font-black tabular-nums">
                  {numD !== null ? numD.toFixed(1) : '—'}
                </span>
                {numD !== null && <span className="text-[10px] font-bold opacity-80 font-sans">mm</span>}
              </div>
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                Long. L
              </span>
              <FormulaTooltipTrigger
                formulaId="plt_long_muestra"
                params={{
                  from: numFrom ?? '—',
                  to: numTo ?? '—',
                  val: numL !== null ? numL.toFixed(1) : '—',
                }}
                position="top"
                enabled={showFormulas}
              >
                <div
                  aria-readonly="true"
                  className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center gap-1 font-mono cursor-help ${
                    numL !== null ? 'plt-computed-cyan' : 'plt-computed-neutral'
                  }`}
                >
                  <span className="text-xs font-black tabular-nums">
                    {numL !== null ? numL.toFixed(1) : '—'}
                  </span>
                  {numL !== null && <span className="text-[10px] font-bold opacity-80 font-sans">mm</span>}
                </div>
              </FormulaTooltipTrigger>
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                Factor f
              </span>
              <FormulaTooltipTrigger
                formulaId="plt_fact_corr"
                params={{
                  d: numD ?? '—',
                  val: numF !== null ? numF.toFixed(3) : '—',
                }}
                position="top"
                enabled={showFormulas}
              >
                <div
                  aria-readonly="true"
                  className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center gap-1 font-mono cursor-help ${
                    numF !== null ? 'plt-computed-amber' : 'plt-computed-neutral'
                  }`}
                >
                  <span className="text-xs font-black tabular-nums">
                    {numF !== null ? numF.toFixed(3) : '—'}
                  </span>
                </div>
              </FormulaTooltipTrigger>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            <FormulaTooltipTrigger
              formulaId="plt_verif_longitud"
              params={{
                from: numFrom ?? '—',
                to: numTo ?? '—',
                d: numD ?? '—',
                valid: validLong === true,
              }}
              position="top"
              enabled={showFormulas}
            >
              <div className="cursor-help">
                {statusPill(validLong, 'Long. (L ≥ D)', validLong ? 'SÍ' : 'NO')}
              </div>
            </FormulaTooltipTrigger>
            <FormulaTooltipTrigger
              formulaId="plt_verif_corrida"
              params={{
                from: numFrom ?? '—',
                to: numTo ?? '—',
                valid: validCorrida === true,
              }}
              position="top"
              enabled={showFormulas}
            >
              <div className="cursor-help">
                {statusPill(validCorrida, 'En Corrida LGG', validCorrida ? 'OK' : 'ERROR')}
              </div>
            </FormulaTooltipTrigger>
          </div>
        </div>
      </div>

      {/* Modal Fullscreen (idéntico en jerarquía visual a Mapeo PltBlockDiagram) */}
      {fullscreen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Inspección geométrica y cálculo PLT en vivo"
            onClick={() => setFullscreen(false)}
            className="fixed inset-0 view-modal z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6 backdrop-blur-md animate-fade-in text-left"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="plt-modal-panel flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
            >
              <div className="plt-modal-header flex items-center justify-between gap-3 border-b px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg border border-sky-500/35 bg-sky-500/15 p-1.5 text-sky-500">
                    <Ruler size={17} />
                  </span>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-100">
                      Geometría e Inspección de Testigo Cilíndrico PLT
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Norma ASTM D5731 / ISRM · {sampleCode}
                    </p>
                  </div>
                  <span className={`ml-2 rounded border px-2 py-0.5 font-mono text-xs font-black ${isrmBadge}`}>
                    {isrm || '—'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFullscreen(false)}
                  aria-label="Cerrar inspección"
                  className="plt-toggle-idle inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="plt-workwell grid gap-3 overflow-y-auto p-3.5 sm:p-4 lg:grid-cols-12 items-start">
                {/* Columna Izquierda (idéntica en proporción a Mapeo: SVG + Inspector lado a lado) */}
                <div className="space-y-3 lg:col-span-7">
                  <div className="plt-section-card rounded-xl border p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                      <span>1. Perspectiva Cilíndrica y Puntas ASTM (60°)</span>
                      <span className="font-mono text-sky-500">
                        {fCode ? `Rotura ${fCode}` : 'Sin rotura'}
                      </span>
                    </div>

                    <div className="grid gap-3 md:grid-cols-12 items-stretch">
                      <div
                        className="md:col-span-7 flex items-center justify-center"
                        onMouseLeave={() => setHoveredPart(null)}
                      >
                        {renderCoreSvg(true)}
                      </div>
                      <div className="md:col-span-5">
                        {renderInspectorPanel(false)}
                      </div>
                    </div>
                  </div>

                  <div className="plt-section-card rounded-xl border p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                      <span>2. Ventanas Normativas ASTM D5731 / Corrida LGG</span>
                      <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-500">
                        ASTM D5731
                      </span>
                    </div>

                    <div className="plt-subblock-surface rounded-xl border p-3 space-y-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-200">
                            Longitud mínima del testigo <span className="font-mono text-slate-400">(L ≥ D)</span>
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                              validLong === null
                                ? 'plt-computed-neutral'
                                : validLong
                                ? 'plt-computed-emerald'
                                : 'plt-computed-red'
                            }`}
                          >
                            {numL !== null && numD !== null
                              ? `L ${numL.toFixed(1)} ${validLong ? '≥' : '<'} D ${numD.toFixed(1)} mm`
                              : 'Completa From/To y D'}
                          </span>
                        </div>
                        <div className="plt-gauge-track relative h-3.5 w-full overflow-hidden rounded-full border flex">
                          <div
                            className="h-full bg-rose-500/20 border-r-2 border-rose-500"
                            style={{ width: `${thresholdDPercent}%` }}
                          />
                          <div className="flex-1 h-full bg-emerald-500/20" />
                          {lengthGaugePercent !== null && (
                            <span
                              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full border-2 border-white shadow ${
                                validLong ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                              style={{ left: `${lengthGaugePercent}%` }}
                            />
                          )}
                        </div>
                        <div className="flex justify-between font-mono text-[11px] font-semibold text-slate-400">
                          <span>0 mm</span>
                          <span>Umbral L = D ({numD !== null ? `${numD.toFixed(1)} mm` : '—'})</span>
                          <span>{numL !== null ? `L actual: ${numL.toFixed(1)} mm` : '—'}</span>
                        </div>
                      </div>

                      <div className="space-y-1 border-t border-navy-800/40 pt-2">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-200">
                            Ubicación en Corrida LGG <span className="font-mono text-slate-400">(Desde ≤ From ≤ To ≤ Hasta)</span>
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                              validCorrida === null
                                ? 'plt-computed-neutral'
                                : validCorrida
                                ? 'plt-computed-emerald'
                                : 'plt-computed-red'
                            }`}
                          >
                            {numCd !== null && numCh !== null
                              ? `${numCd.toFixed(2)} – ${numCh.toFixed(2)} m`
                              : 'Sin corrida asignada'}
                          </span>
                        </div>
                        <div className="plt-gauge-track relative h-3.5 w-full overflow-hidden rounded-full border">
                          {specimenStartPct !== null && specimenEndPct !== null && (
                            <div
                              className={`absolute inset-y-0.5 rounded-full transition-all ${
                                validCorrida ? 'bg-cyan-500/85' : 'bg-rose-500/85'
                              }`}
                              style={{
                                left: `${specimenStartPct}%`,
                                width: `${Math.max(4, specimenEndPct - specimenStartPct)}%`,
                              }}
                            />
                          )}
                        </div>
                        <div className="flex justify-between font-mono text-[11px] font-semibold text-slate-400">
                          <span>Corrida De: {numCd !== null ? `${numCd.toFixed(2)} m` : '—'}</span>
                          <span>
                            Muestra: {numFrom !== null ? numFrom.toFixed(2) : '—'} – {numTo !== null ? numTo.toFixed(2) : '—'} m
                          </span>
                          <span>Corrida A: {numCh !== null ? `${numCh.toFixed(2)} m` : '—'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {statusPill(
                        validLong,
                        'Válida Long. (L ≥ D)',
                        validLong ? 'SÍ' : 'NO'
                      )}
                      {statusPill(
                        validCorrida,
                        'En Corrida LGG',
                        validCorrida ? 'OK' : 'ERROR'
                      )}
                    </div>
                  </div>
                </div>

                {/* Columna Derecha (idéntica en estructura a Mapeo PltBlockDiagram) */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="plt-section-card rounded-xl border p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                        Ajuste Numérico Sincronizado
                      </h4>
                      {minDepth !== null && maxDepth !== null && (
                        <span className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
                          {minDepth.toFixed(2)}–{maxDepth.toFixed(2)} m
                        </span>
                      )}
                    </div>

                    <div className="plt-subblock-surface rounded-xl border p-2.5 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <PltNumericField
                          field="from_m"
                          label="From"
                          unit="m"
                          value={fromM}
                          min={minDepth ?? 0}
                          max={maxDepth ?? undefined}
                          step={0.05}
                          showStepper
                          accent="cyan"
                          onCommit={(val) => onPatchFields({ from_m: val ?? ('' as any) })}
                        />
                        <PltNumericField
                          field="to_m"
                          label="To"
                          unit="m"
                          value={toM}
                          min={minDepth ?? 0}
                          max={maxDepth ?? undefined}
                          step={0.05}
                          showStepper
                          accent="cyan"
                          onCommit={(val) => onPatchFields({ to_m: val ?? ('' as any) })}
                        />
                        <PltNumericField
                          field="d_mm"
                          label="Diámetro D"
                          unit="mm"
                          value={dMm}
                          step={0.5}
                          showStepper
                          accent="sky"
                          onCommit={(val) => onPatchFields({ d_mm: val ?? ('' as any) })}
                        />
                        <PltNumericField
                          field="p_instr_kn"
                          label="Fuerza P"
                          unit="kN"
                          value={pKn}
                          step={0.5}
                          showStepper
                          accent={numP !== null && numP > 60 ? 'amber' : 'rose'}
                          warning={numP !== null && numP > 60 ? '> 60 kN · Documentar' : null}
                          onCommit={(val) => onPatchFields({ p_instr_kn: val ?? ('' as any) })}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-2 border-t border-navy-800/40 pt-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase text-slate-400">
                            Tipo Ensayo
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {PLT_TEST_TYPE_OPTIONS.map((t) => {
                              const active =
                                String(tipoEnsayo || '').trim().toUpperCase() === t.code;
                              return (
                                <button
                                  key={t.code}
                                  type="button"
                                  onClick={() =>
                                    onPatchFields({ tipo_de_ensayo: active ? '' : t.code })
                                  }
                                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-cyan-600 border-cyan-500 text-white'
                                      : 'plt-toggle-idle'
                                  }`}
                                >
                                  {t.code}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <span className="block text-[10px] font-bold uppercase text-slate-400">
                              Dirección
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {PLT_DIRECTION_OPTIONS.map((d) => {
                                const active =
                                  String(direccion || '').trim().toUpperCase() === d.code.toUpperCase();
                                return (
                                  <button
                                    key={d.code}
                                    type="button"
                                    onClick={() =>
                                      onPatchFields({
                                        direccion_rotura_code: active ? '' : d.code,
                                      })
                                    }
                                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-sky-600 border-sky-500 text-white'
                                        : 'plt-toggle-idle'
                                    }`}
                                  >
                                    {d.code}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="block text-[10px] font-bold uppercase text-slate-400">
                              Tipo Rotura
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {PLT_ROTURE_OPTIONS.map((r) => {
                                const active = fCode === r.code;
                                return (
                                  <button
                                    key={r.code}
                                    type="button"
                                    onClick={() =>
                                      onPatchFields({ tipo_rotura_code: active ? '' : r.code })
                                    }
                                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                                      active
                                        ? r.code === 'M'
                                          ? 'bg-emerald-600 border-emerald-500 text-white'
                                          : 'bg-amber-600 border-amber-500 text-white'
                                        : 'plt-toggle-idle'
                                    }`}
                                  >
                                    {r.code}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="plt-section-card rounded-xl border p-3.5 space-y-2.5 text-xs">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                      Cálculo Geomecánico en Vivo
                    </h4>
                    <div className="plt-subblock-surface rounded-xl border p-2.5 space-y-1 font-mono text-[11px]">
                      <FormulaTooltipTrigger
                        formulaId="plt_long_muestra"
                        params={{ from: numFrom ?? '—', to: numTo ?? '—', val: numL !== null ? numL.toFixed(1) : '—' }}
                        position="top"
                        enabled={showFormulas}
                      >
                        <div className="plt-formula-row flex justify-between gap-2 cursor-help rounded px-2 py-1">
                          <span className="text-slate-400">Long. = (To − From) × 1000</span>
                          <span className="font-bold text-slate-100">
                            {numL !== null ? `${numL.toFixed(1)} mm` : '—'}
                          </span>
                        </div>
                      </FormulaTooltipTrigger>
                      <FormulaTooltipTrigger
                        formulaId="plt_is_mpa"
                        params={{ p: numP ?? '—', d: numD ?? '—', val: numIs !== null ? numIs.toFixed(2) : '—' }}
                        position="top"
                        enabled={showFormulas}
                      >
                        <div className="plt-formula-row flex justify-between gap-2 cursor-help rounded px-2 py-1">
                          <span className="text-slate-400">Is = P·1000 / D²</span>
                          <span className="font-bold text-slate-100">
                            {numIs !== null ? `${numIs.toFixed(2)} MPa` : '—'}
                          </span>
                        </div>
                      </FormulaTooltipTrigger>
                      <FormulaTooltipTrigger
                        formulaId="plt_fact_corr"
                        params={{ d: numD ?? '—', val: numF !== null ? numF.toFixed(3) : '—' }}
                        position="top"
                        enabled={showFormulas}
                      >
                        <div className="plt-formula-row flex justify-between gap-2 cursor-help rounded px-2 py-1">
                          <span className="text-slate-400">f = (D / 50)^0.45</span>
                          <span className="font-bold text-slate-100">
                            {numF !== null ? numF.toFixed(3) : '—'}
                          </span>
                        </div>
                      </FormulaTooltipTrigger>
                      <FormulaTooltipTrigger
                        formulaId="plt_is50"
                        params={{ is: numIs ?? '—', f: numF ?? '—', val: numIs50 !== null ? numIs50.toFixed(2) : '—' }}
                        position="top"
                        enabled={showFormulas}
                      >
                        <div className="plt-formula-row flex justify-between gap-2 border-t border-navy-800/40 pt-1.5 cursor-help rounded px-2 py-1">
                          <span className="text-slate-300 font-bold">Is(50) = Is × f</span>
                          <span className="font-black text-sky-600 dark:text-sky-400">
                            {numIs50 !== null ? `${numIs50.toFixed(2)} MPa` : '—'}
                          </span>
                        </div>
                      </FormulaTooltipTrigger>
                      <FormulaTooltipTrigger
                        formulaId="plt_ucs"
                        params={{ is50: numIs50 ?? '—', k: numK ?? '—', val: numUcs !== null ? numUcs.toFixed(2) : '—' }}
                        position="top"
                        enabled={showFormulas}
                      >
                        <div className="plt-formula-row flex justify-between gap-2 cursor-help rounded px-2 py-1">
                          <span className="text-slate-300 font-bold">
                            UCS = Is(50) × K ({numK !== null ? numK : '—'})
                          </span>
                          <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                            {numUcs !== null ? `${numUcs.toFixed(2)} MPa` : '—'}
                          </span>
                        </div>
                      </FormulaTooltipTrigger>
                      <FormulaTooltipTrigger
                        formulaId="plt_isrm"
                        params={{ ucs: numUcs ?? undefined, val: isrm || '—' }}
                        position="top"
                        enabled={showFormulas}
                      >
                        <div
                          className={`mt-1.5 h-[34px] rounded-lg border-[1.5px] border-dashed px-2.5 flex items-center justify-between gap-2 font-sans cursor-help ${isrmInfo.surface}`}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <IsrmIcon size={15} className="shrink-0" aria-hidden="true" />
                            <span className="text-xs font-black truncate">
                              {isrm
                                ? `${isrm}${isrmDenom ? `: ${isrmDenom}` : ''}`
                                : 'Sin clasificación ISRM'}
                            </span>
                          </span>
                          {numUcs !== null && (
                            <span className="shrink-0 font-mono text-[11px] font-black">
                              {numUcs.toFixed(2)} MPa
                            </span>
                          )}
                        </div>
                      </FormulaTooltipTrigger>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
