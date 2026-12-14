import { useState } from 'react';
import { Ruler, AlertTriangle, CheckCircle2, Wand2 } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { roundHalfUp } from '../../../utils/numericCell';
import { FormulaTooltipTrigger } from '../../../components/common/FormulaTooltip';
import PolicyNumericField from '../../shared/interactive/PolicyNumericField';
import { ComputedField, SectionCard, SubBlockHeader, type ComputedTone } from '../../shared/interactive/stationUi';
import {
  computeRunMetricBalance,
  getFieldAlerts,
  getTcrInterpretation,
  resolveDynamicLggFieldBounds,
} from './interactiveHelpers';

interface RunMetricSectionProps {
  corrida: Corrida;
  prevCorrida?: Corrida | null;
  corridaIndex: number;
  runAlerts: ValidationAlert[];
  weightedTcrPct?: number | null;
  onChangeField: (field: keyof Corrida, value: any) => void;
}

type BalanceSegmentKey = 'rec' | 'rqd' | 'lrf' | 'frag' | 'unclassified' | 'loss';

function focusFieldById(fieldId: string) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(fieldId);
  if (el && typeof el.focus === 'function') {
    el.focus();
  }
}

export default function RunMetricSection({
  corrida,
  prevCorrida,
  corridaIndex,
  runAlerts,
  weightedTcrPct = null,
  onChangeField,
}: RunMetricSectionProps) {
  const [barHovered, setBarHovered] = useState(false);
  const [hoveredSegment, setHoveredSegment] = useState<BalanceSegmentKey | null>(null);
  const balance = computeRunMetricBalance(corrida, prevCorrida);

  const isFirstRun = corridaIndex === 0;
  const deBounds = resolveDynamicLggFieldBounds('de', corrida, prevCorrida, isFirstRun);
  const aBounds = resolveDynamicLggFieldBounds('a', corrida, prevCorrida, isFirstRun);
  const recBounds = resolveDynamicLggFieldBounds('rec_m', corrida, prevCorrida, isFirstRun);
  const rqdBounds = resolveDynamicLggFieldBounds('rqd_m', corrida, prevCorrida, isFirstRun);
  const lrfBounds = resolveDynamicLggFieldBounds('lrf_m', corrida, prevCorrida, isFirstRun);
  const fragBounds = resolveDynamicLggFieldBounds('small_frag_m', corrida, prevCorrida, isFirstRun);

  const rqdClass =
    balance.rqdPct === null
      ? { label: 'Sin dato', textColor: 'text-slate-400', tone: 'normal' as ComputedTone }
      : balance.rqdPct >= 90
        ? { label: 'Excelente', textColor: 'text-emerald-400', tone: 'excellent' as ComputedTone }
        : balance.rqdPct >= 75
          ? { label: 'Buena', textColor: 'text-cyan-400', tone: 'good' as ComputedTone }
          : balance.rqdPct >= 50
            ? { label: 'Regular', textColor: 'text-amber-400', tone: 'warning' as ComputedTone }
            : balance.rqdPct >= 25
              ? { label: 'Mala', textColor: 'text-orange-400', tone: 'orange' as ComputedTone }
              : { label: 'Muy Mala', textColor: 'text-red-400', tone: 'danger' as ComputedTone };

  const recTone: ComputedTone = balance.recExceedsPerf
    ? 'danger'
    : balance.recPct === null
      ? 'normal'
      : balance.recPct >= 95
        ? 'excellent'
        : balance.recPct >= 80
          ? 'good'
          : balance.recPct >= 60
            ? 'warning'
            : 'danger';

  const recBarColorCls =
    recTone === 'excellent'
      ? 'bg-emerald-500'
      : recTone === 'good'
        ? 'bg-cyan-500'
        : recTone === 'warning'
          ? 'bg-amber-500'
          : 'bg-red-500';

  const recLabelColorCls =
    recTone === 'excellent'
      ? 'text-emerald-400'
      : recTone === 'good'
        ? 'text-cyan-400'
        : recTone === 'warning'
          ? 'text-amber-400'
          : recTone === 'danger'
            ? 'text-red-400'
            : 'text-slate-400';

  const rqdTone: ComputedTone = balance.rqdExceedsRec ? 'danger' : rqdClass.tone;

  const frfNum = balance.frf === '' ? null : Number(balance.frf);
  const frfTone: ComputedTone =
    frfNum === null || frfNum === -1
      ? 'normal'
      : frfNum === 0
        ? 'excellent'
        : frfNum <= 10
          ? 'warning'
          : frfNum <= 20
            ? 'orange'
            : 'danger';

  const perfVal = balance.perf !== null && balance.perf > 0 ? balance.perf : 0;
  const recVal = balance.rec ?? 0;
  const rqdVal = balance.rqd ?? 0;
  const lrfVal = balance.lrf ?? 0;
  const fragVal = balance.smallFrag ?? 0;

  const classifiedKnown =
    balance.rec !== null &&
    balance.rqd !== null &&
    balance.lrf !== null &&
    balance.smallFrag !== null;

  const remainingM =
    classifiedKnown && balance.rec !== null
      ? roundHalfUp(balance.rec - (rqdVal + lrfVal + fragVal), 2)
      : null;

  const remainingTone: ComputedTone =
    remainingM === null
      ? 'normal'
      : remainingM < -1e-4
        ? 'danger'
        : remainingM > 1e-4
          ? 'warning'
          : 'excellent';

  const suggestedSmallFrag =
    balance.rec !== null && balance.rqd !== null && balance.lrf !== null
      ? roundHalfUp(Math.max(0, balance.rec - balance.rqd - balance.lrf), 2)
      : null;

  const canAutoCompleteFrag =
    suggestedSmallFrag !== null &&
    suggestedSmallFrag > 1e-4 &&
    balance.rqd !== null &&
    balance.rqd + suggestedSmallFrag <= (balance.rec ?? 0) + 1e-6 &&
    (balance.smallFrag === null ||
      Math.abs(balance.smallFrag - suggestedSmallFrag) > 1e-4);

  const clampedRqd = perfVal > 0 ? Math.min(rqdVal, perfVal) : 0;
  const clampedLrf = perfVal > 0 ? Math.min(lrfVal, Math.max(0, perfVal - clampedRqd)) : 0;
  const clampedFrag =
    perfVal > 0 ? Math.min(fragVal, Math.max(0, perfVal - clampedRqd - clampedLrf)) : 0;
  const clampedRec = perfVal > 0 ? Math.min(recVal, perfVal) : 0;
  const usedInRec = Math.min(clampedRec, clampedRqd + clampedLrf + clampedFrag);
  const clampedUnclassified = Math.max(0, roundHalfUp(clampedRec - usedInRec, 2));
  const clampedLoss = Math.max(0, roundHalfUp(perfVal - clampedRec, 2));

  const pctOfPerf = (meters: number) =>
    perfVal > 0 ? roundHalfUp((meters / perfVal) * 100, 1) : 0;

  const recWidthPct = perfVal > 0 ? (clampedRec / perfVal) * 100 : 0;
  const lossWidthPct = perfVal > 0 ? (clampedLoss / perfVal) * 100 : 0;

  const segments: {
    key: Exclude<BalanceSegmentKey, 'rec'>;
    label: string;
    meters: number;
    widthPct: number;
    pctPerf: number;
    colorCls: string;
    dotCls: string;
    fieldId: string;
  }[] = [
    {
      key: 'rqd',
      label: 'RQD ≥10 cm',
      meters: rqdVal,
      widthPct: perfVal > 0 ? (clampedRqd / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(rqdVal),
      colorCls: 'bg-emerald-500',
      dotCls: 'bg-emerald-500',
      fieldId: 'lgg-station-field-rqd_m',
    },
    {
      key: 'lrf',
      label: 'Roca Fract. (LRF)',
      meters: lrfVal,
      widthPct: perfVal > 0 ? (clampedLrf / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(lrfVal),
      colorCls: 'bg-amber-500',
      dotCls: 'bg-amber-500',
      fieldId: 'lgg-station-field-lrf_m',
    },
    {
      key: 'frag',
      label: 'Frag. <10 cm',
      meters: fragVal,
      widthPct: perfVal > 0 ? (clampedFrag / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(fragVal),
      colorCls: 'bg-cyan-500',
      dotCls: 'bg-cyan-500',
      fieldId: 'lgg-station-field-small_frag_m',
    },
    {
      key: 'unclassified',
      label: classifiedKnown ? 'Sin clasificar' : 'Sin clasif. (con S/I)',
      meters: Math.max(0, roundHalfUp(clampedRec - usedInRec, 2)),
      widthPct: perfVal > 0 ? (clampedUnclassified / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(Math.max(0, roundHalfUp(clampedRec - usedInRec, 2))),
      colorCls: 'lgg-unclassified-slot',
      dotCls: 'lgg-unclassified-dot',
      fieldId: 'lgg-station-field-small_frag_m',
    },
    {
      key: 'loss',
      label: 'Pérdida perforación',
      meters: Math.max(0, roundHalfUp(perfVal - recVal, 2)),
      widthPct: lossWidthPct,
      pctPerf: pctOfPerf(Math.max(0, perfVal - recVal)),
      colorCls: 'lgg-loss-striped',
      dotCls: 'lgg-loss-striped border border-slate-500/60',
      fieldId: 'lgg-station-field-rec_m',
    },
  ];

  const showBarModal = barHovered || hoveredSegment !== null;

  return (
    <SectionCard
      accent="cyan"
      icon={<Ruler size={18} />}
      title="1. Recuperación y RQD"
      subtitle="Intervalo perforado y balance físico del testigo"
      badge="MÉTRICA"
      ariaLabel="Sección 1: Recuperación y RQD"
      className={showBarModal ? 'z-30' : ''}
    >
      {/* Split interno estilo Mapeo: Izquierda Tramo+Balance | Derecha 4 pares */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        {/* Sub-columna Izquierda (5 cols): Tramo compacto + Pista dual Recuperado / Desglose */}
        <div className="xl:col-span-5 flex flex-col gap-2.5 min-w-0">
          <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-2">
            <SubBlockHeader title="Tramo de Corrida" />
            <div className="grid grid-cols-1 sm:grid-cols-[minmax(74px,0.88fr)_minmax(120px,1.45fr)_minmax(74px,0.88fr)] gap-2 items-start">
              <PolicyNumericField
                id="lgg-station-field-de"
                label="Desde"
                unit="m"
                field="de"
                value={corrida.de}
                step={0.1}
                compact
                dynamicMin={deBounds.min}
                dynamicMax={deBounds.max}
                lockedValue={deBounds.lockedValue}
                lockReason={deBounds.lockReason}
                fixValue={deBounds.fixValue}
                fixLabel={deBounds.fixLabel}
                alerts={getFieldAlerts(runAlerts, 'de')}
                onCommit={(v) => onChangeField('de', v)}
              />

              <PolicyNumericField
                id="lgg-station-field-a"
                label="Hasta"
                unit="m"
                field="a"
                value={corrida.a}
                step={0.1}
                showStepper
                compact
                dynamicMin={aBounds.min}
                dynamicMax={aBounds.max}
                disabled={aBounds.disabled}
                disabledReason={aBounds.disabledReason}
                fixValue={aBounds.fixValue}
                fixLabel={aBounds.fixLabel}
                alerts={getFieldAlerts(runAlerts, 'a')}
                onCommit={(v) => onChangeField('a', v)}
              />

              <FormulaTooltipTrigger
                formulaId="lgg_perf"
                params={{
                  de: balance.de ?? '—',
                  a: balance.a ?? '—',
                  val: balance.perf !== null ? balance.perf.toFixed(2) : '—',
                }}
                position="bottom"
                enabled={balance.de !== null && balance.a !== null}
              >
                <ComputedField
                  compact
                  accent="cyan"
                  label="Perforado"
                  value={balance.perf !== null ? balance.perf.toFixed(2) : '—'}
                  unit="m"
                  tone={
                    balance.exceedsMaxRun || (balance.perf !== null && balance.perf <= 0)
                      ? 'danger'
                      : 'normal'
                  }
                />
              </FormulaTooltipTrigger>
            </div>
          </div>

          {/* Barra dual (Recuperado destacado arriba + Desglose abajo). Modal solo sobre las líneas */}
          <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-xs">
                <span>
                  <span className="font-bold text-slate-400">TCR: </span>
                  <strong className={`font-black tabular-nums ${recLabelColorCls}`}>
                    {balance.tcrPct !== null ? `${balance.tcrPct.toFixed(2)}%` : 'S/D'}
                  </strong>
                </span>
                <span>
                  <span className="font-bold text-slate-400">RQD: </span>
                  <strong className={`font-black tabular-nums ${rqdClass.textColor}`}>
                    {balance.rqdPct !== null ? `${balance.rqdPct}% · ${rqdClass.label}` : 'S/D'}
                  </strong>
                </span>
              </div>

              {balance.recExceedsPerf || balance.rqdSmallExceedsRec ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400">
                  <AlertTriangle size={12} />
                  <span>Excede límite</span>
                </span>
              ) : balance.sumExceedsRec || balance.sumUnderRec ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                  <AlertTriangle size={12} />
                  <span>{balance.sumExceedsRec ? 'Suma > Rec.' : 'Suma < Rec.'}</span>
                </span>
              ) : classifiedKnown && balance.rec !== null ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                  <CheckCircle2 size={12} />
                  <span>Exacto</span>
                </span>
              ) : null}
            </div>

            {/* Zona estricta de hover: solo sobre las líneas de barra */}
            <div
              className="relative space-y-1 py-0.5"
              onMouseEnter={() => setBarHovered(true)}
              onMouseLeave={() => {
                setBarHovered(false);
                setHoveredSegment(null);
              }}
            >
              {/* Pista 1: Recuperado total vs Pérdida */}
              <div
                role="group"
                aria-label="Barra de recuperación total sobre perforado"
                className="w-full h-2 rounded-full bg-navy-900/75 border border-navy-800 overflow-hidden flex"
              >
                {recWidthPct > 0 && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseEnter={() => setHoveredSegment('rec')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    onClick={() => focusFieldById('lgg-station-field-rec_m')}
                    style={{ width: `${recWidthPct}%` }}
                    aria-label={`Recuperado total: ${recVal.toFixed(2)} m (${pctOfPerf(recVal)}%)`}
                    className={`h-full transition-opacity duration-150 cursor-pointer focus:outline-none ${recBarColorCls} ${
                      hoveredSegment && hoveredSegment !== 'rec' ? 'opacity-55' : 'opacity-100'
                    }`}
                  />
                )}
                {lossWidthPct > 0 && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseEnter={() => setHoveredSegment('loss')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    onClick={() => focusFieldById('lgg-station-field-rec_m')}
                    style={{ width: `${lossWidthPct}%` }}
                    aria-label={`Pérdida de recuperación: ${Math.max(0, roundHalfUp(perfVal - recVal, 2)).toFixed(2)} m`}
                    className="h-full lgg-loss-striped cursor-pointer focus:outline-none"
                  />
                )}
              </div>

              {/* Pista 2: Composición (RQD, LRF, Frag <10, Sin clasif.) */}
              <div
                role="group"
                aria-label="Desglose físico del testigo"
                className="w-full h-2.5 rounded-full bg-navy-900/75 border border-navy-800 overflow-hidden flex"
              >
                {segments.map((seg) =>
                  seg.widthPct > 0 ? (
                    <button
                      key={seg.key}
                      type="button"
                      tabIndex={-1}
                      onMouseEnter={() => setHoveredSegment(seg.key)}
                      onMouseLeave={() => setHoveredSegment(null)}
                      onClick={() => focusFieldById(seg.fieldId)}
                      style={{ width: `${seg.widthPct}%` }}
                      aria-label={`${seg.label}: ${seg.meters.toFixed(2)} m (${seg.pctPerf}% de Perforado)`}
                      className={`h-full transition-opacity duration-150 cursor-pointer focus:outline-none ${seg.colorCls} ${
                        hoveredSegment && hoveredSegment !== seg.key ? 'opacity-45' : 'opacity-100'
                      }`}
                    />
                  ) : null
                )}
              </div>

              {showBarModal && perfVal > 0 && (
                <div
                  role="dialog"
                  aria-label="Desglose del balance físico"
                  className="lgg-dropdown-surface lgg-popover-in absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl border p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-400 pb-1 border-b border-navy-800/70">
                    <span>Balance de testigo</span>
                    <span className="tabular-nums text-slate-200">{perfVal.toFixed(2)} m (100%)</span>
                  </div>

                  {/* Fila destacada de Recuperado */}
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => focusFieldById('lgg-station-field-rec_m')}
                    className={`lgg-menu-item w-full flex items-center justify-between gap-2 px-2 py-1 rounded-md text-xs font-bold tabular-nums border-b border-navy-800/60 pb-1.5 cursor-pointer ${
                      hoveredSegment === 'rec' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-100'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0 truncate">
                      <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${recBarColorCls}`} />
                      <span className="truncate">Recuperado total</span>
                    </span>
                    <span className="shrink-0">
                      {recVal.toFixed(2)} m ({pctOfPerf(recVal)}%)
                    </span>
                  </button>

                  <div className="space-y-1">
                    {segments.map((seg) => {
                      const active = hoveredSegment === seg.key;
                      return (
                        <button
                          key={seg.key}
                          type="button"
                          tabIndex={-1}
                          onClick={() => focusFieldById(seg.fieldId)}
                          className={`lgg-menu-item w-full flex items-center justify-between gap-2 px-2 py-1 rounded-md text-xs font-semibold tabular-nums cursor-pointer ${
                            active ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-200'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0 truncate">
                            <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${seg.dotCls}`} />
                            <span className="truncate">{seg.label}</span>
                          </span>
                          <span className="shrink-0">
                            {seg.meters.toFixed(2)} m ({seg.pctPerf}%)
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-slate-400 font-semibold tabular-nums">
              <span>
                Rec {balance.rec !== null ? `${balance.rec.toFixed(2)}` : '—'} / Perf{' '}
                {balance.perf !== null ? `${balance.perf.toFixed(2)} m` : '—'}
              </span>
              <span
                className="text-xs text-slate-400"
                title="TCR ponderado del sondaje completo: ∑ Recuperado / ∑ Perforado × 100 (solo interfaz)"
              >
                TCR Sondaje:{' '}
                <strong className="text-slate-200 tabular-nums">
                  {weightedTcrPct !== null ? `${weightedTcrPct.toFixed(2)}%` : '—'}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Sub-columna Derecha (7 cols): 4 tarjetas acopladas compactas con hover de fórmulas */}
        <div className="xl:col-span-7 xl:border-l xl:border-navy-800/80 xl:pl-4 space-y-2 min-w-0">
          <SubBlockHeader
            title="Longitudes Medidas y Derivados"
            right={
              <span className="text-xs font-semibold text-slate-400 tabular-nums">
                Rec:{' '}
                <strong className="text-slate-100">
                  {balance.rec !== null ? `${balance.rec.toFixed(2)} m` : '—'}
                </strong>{' '}
                / Perf:{' '}
                <strong className="text-slate-100">
                  {balance.perf !== null ? `${balance.perf.toFixed(2)} m` : '—'}
                </strong>
              </span>
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-start">
            {/* Par 1: Recuperado + TCR (Rec. %) */}
            <div className="lgg-subblock-surface rounded-xl border p-2 grid grid-cols-[minmax(0,1fr)_96px] gap-2 items-start">
              <PolicyNumericField
                id="lgg-station-field-rec_m"
                label="Recuperado"
                unit="m"
                field="rec_m"
                value={corrida.rec_m}
                step={0.05}
                showStepper
                compact
                dynamicMin={recBounds.min}
                dynamicMax={recBounds.max}
                disabled={recBounds.disabled}
                disabledReason={recBounds.disabledReason}
                fixValue={recBounds.fixValue}
                fixLabel={recBounds.fixLabel}
                alerts={getFieldAlerts(runAlerts, 'rec_m')}
                onCommit={(v) => onChangeField('rec_m', v)}
              />
              <FormulaTooltipTrigger
                formulaId="lgg_tcr_pct"
                params={{
                  rec: balance.rec !== null ? balance.rec.toFixed(2) : 0,
                  perf: perfVal > 0 ? perfVal.toFixed(2) : 1,
                  val: balance.tcrPct !== null ? balance.tcrPct.toFixed(2) : '—',
                  status: getTcrInterpretation(balance.tcrPct),
                }}
                position="bottom"
                enabled={balance.tcrPct !== null}
              >
                <ComputedField
                  compact
                  accent="cyan"
                  label="TCR (Rec.%)"
                  value={balance.tcrPct !== null ? balance.tcrPct.toFixed(2) : '—'}
                  unit="%"
                  tone={recTone}
                />
              </FormulaTooltipTrigger>
            </div>

            {/* Par 2: RQD + RQD % */}
            <div className="lgg-subblock-surface rounded-xl border p-2 grid grid-cols-[minmax(0,1fr)_96px] gap-2 items-start">
              <PolicyNumericField
                id="lgg-station-field-rqd_m"
                label="RQD ≥ 10 cm"
                unit="m"
                field="rqd_m"
                value={corrida.rqd_m}
                step={0.05}
                showStepper
                compact
                dynamicMin={rqdBounds.min}
                dynamicMax={rqdBounds.max}
                disabled={rqdBounds.disabled}
                disabledReason={rqdBounds.disabledReason}
                rejectBetween={rqdBounds.rejectBetween}
                fixValue={rqdBounds.fixValue}
                fixLabel={rqdBounds.fixLabel}
                alerts={getFieldAlerts(runAlerts, 'rqd_m')}
                onCommit={(v) => onChangeField('rqd_m', v)}
              />
              <FormulaTooltipTrigger
                formulaId="rmr_rqd_pct"
                params={{
                  rqd: balance.rqd !== null ? balance.rqd.toFixed(2) : 0,
                  perf: perfVal > 0 ? perfVal.toFixed(2) : 1,
                  val: balance.rqdPct !== null ? balance.rqdPct.toFixed(1) : '—',
                }}
                position="bottom"
                enabled={balance.rqdPct !== null}
              >
                <ComputedField
                  compact
                  accent="emerald"
                  label="RQD %"
                  value={balance.rqdPct !== null ? balance.rqdPct.toFixed(1) : '—'}
                  unit="%"
                  tone={rqdTone}
                />
              </FormulaTooltipTrigger>
            </div>

            {/* Par 3: LRF + FRF */}
            <div className="lgg-subblock-surface rounded-xl border p-2 grid grid-cols-[minmax(0,1fr)_96px] gap-2 items-start">
              <PolicyNumericField
                id="lgg-station-field-lrf_m"
                label="Roca Fract. (LRF)"
                unit="m"
                field="lrf_m"
                value={corrida.lrf_m}
                step={0.05}
                showStepper
                compact
                dynamicMin={lrfBounds.min}
                dynamicMax={lrfBounds.max}
                disabled={lrfBounds.disabled}
                disabledReason={lrfBounds.disabledReason}
                alerts={getFieldAlerts(runAlerts, 'lrf_m')}
                onCommit={(v) => onChangeField('lrf_m', v)}
              />
              <FormulaTooltipTrigger
                formulaId="lgg_frf"
                params={{
                  lrf: balance.lrf !== null ? balance.lrf.toFixed(2) : String(corrida.lrf_m ?? ''),
                  val: balance.frf === '' ? '—' : balance.frf,
                }}
                position="bottom"
                enabled={balance.frf !== ''}
              >
                <ComputedField
                  compact
                  accent="amber"
                  label="FRF"
                  value={balance.frf === '' ? '—' : String(balance.frf)}
                  tone={frfTone}
                />
              </FormulaTooltipTrigger>
            </div>

            {/* Par 4: Frag < 10 cm + Sin clasificar */}
            <div className="lgg-subblock-surface rounded-xl border p-2 space-y-1.5">
              <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2 items-start">
                <PolicyNumericField
                  id="lgg-station-field-small_frag_m"
                  label="Frag. < 10 cm"
                  unit="m"
                  field="small_frag_m"
                  value={corrida.small_frag_m}
                  step={0.05}
                  showStepper
                  compact
                  dynamicMin={fragBounds.min}
                  dynamicMax={fragBounds.max}
                  disabled={fragBounds.disabled}
                  disabledReason={fragBounds.disabledReason}
                  fixValue={fragBounds.fixValue}
                  fixLabel={fragBounds.fixLabel}
                  alerts={getFieldAlerts(runAlerts, 'small_frag_m')}
                  onCommit={(v) => onChangeField('small_frag_m', v)}
                />
                <FormulaTooltipTrigger
                  formulaId="lgg_unclassified"
                  params={{
                    rec: recVal.toFixed(2),
                    rqd: rqdVal.toFixed(2),
                    lrf: lrfVal.toFixed(2),
                    small: fragVal.toFixed(2),
                    val: remainingM !== null ? remainingM.toFixed(2) : '—',
                  }}
                  position="bottom"
                  enabled={remainingM !== null}
                >
                  <ComputedField
                    compact
                    accent="cyan"
                    label="Sin clasif."
                    value={remainingM !== null ? remainingM.toFixed(2) : '—'}
                    unit="m"
                    tone={remainingTone}
                  />
                </FormulaTooltipTrigger>
              </div>

              {canAutoCompleteFrag && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onChangeField('small_frag_m', suggestedSmallFrag)}
                  className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md lgg-btn-cyan border text-xs font-bold cursor-pointer transition-colors"
                  title="Asignar el remanente de Recuperado a Frag. < 10 cm"
                >
                  <Wand2 size={11} />
                  <span>Completar &lt; 10 cm con {suggestedSmallFrag!.toFixed(2)} m</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
