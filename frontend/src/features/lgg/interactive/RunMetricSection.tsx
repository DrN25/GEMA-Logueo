import { useState } from 'react';
import { Ruler, AlertTriangle, CheckCircle2, Wand2 } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { roundHalfUp } from '../../../utils/numericCell';
import PolicyNumericField from './PolicyNumericField';
import { ComputedField, SectionCard, SubBlockHeader } from './stationUi';
import {
  computeRunMetricBalance,
  getFieldAlerts,
  resolveDynamicLggFieldBounds,
} from './interactiveHelpers';

interface RunMetricSectionProps {
  corrida: Corrida;
  prevCorrida?: Corrida | null;
  corridaIndex: number;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
}

type BalanceSegmentKey = 'rqd' | 'lrf' | 'frag' | 'unclassified' | 'loss';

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
  onChangeField,
}: RunMetricSectionProps) {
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
      ? { label: 'Sin dato', textColor: 'text-slate-400' }
      : balance.rqdPct >= 90
        ? { label: 'Excelente', textColor: 'text-emerald-400' }
        : balance.rqdPct >= 75
          ? { label: 'Buena', textColor: 'text-cyan-400' }
          : balance.rqdPct >= 50
            ? { label: 'Regular', textColor: 'text-amber-400' }
            : balance.rqdPct >= 25
              ? { label: 'Mala', textColor: 'text-orange-400' }
              : { label: 'Muy Mala', textColor: 'text-red-400' };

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
    balance.rec !== null
      ? roundHalfUp(balance.rec - (rqdVal + lrfVal + fragVal), 2)
      : null;

  const suggestedSmallFrag =
    balance.rec !== null && balance.rqd !== null && balance.lrf !== null
      ? roundHalfUp(Math.max(0, balance.rec - balance.rqd - balance.lrf), 2)
      : null;

  const canAutoCompleteFrag =
    suggestedSmallFrag !== null &&
    balance.rqd !== null &&
    balance.rqd + suggestedSmallFrag <= (balance.rec ?? 0) + 1e-6 &&
    (balance.smallFrag === null ||
      Math.abs(balance.smallFrag - suggestedSmallFrag) > 1e-4);

  // Segmentos proporcionales sobre Perforado (100%)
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

  const segments: {
    key: BalanceSegmentKey;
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
      label: 'RQD ≥10',
      meters: rqdVal,
      widthPct: perfVal > 0 ? (clampedRqd / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(rqdVal),
      colorCls: 'bg-emerald-500',
      dotCls: 'bg-emerald-500',
      fieldId: 'lgg-station-field-rqd_m',
    },
    {
      key: 'lrf',
      label: 'LRF',
      meters: lrfVal,
      widthPct: perfVal > 0 ? (clampedLrf / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(lrfVal),
      colorCls: 'bg-amber-500',
      dotCls: 'bg-amber-500',
      fieldId: 'lgg-station-field-lrf_m',
    },
    {
      key: 'frag',
      label: 'Frag <10',
      meters: fragVal,
      widthPct: perfVal > 0 ? (clampedFrag / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(fragVal),
      colorCls: 'bg-cyan-500',
      dotCls: 'bg-cyan-500',
      fieldId: 'lgg-station-field-small_frag_m',
    },
    {
      key: 'unclassified',
      label: 'Sin clasif.',
      meters: Math.max(0, remainingM ?? 0),
      widthPct: perfVal > 0 ? (clampedUnclassified / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(Math.max(0, remainingM ?? 0)),
      colorCls: 'bg-amber-400/35 border-x border-dashed border-amber-400/70',
      dotCls: 'bg-amber-400/60',
      fieldId: 'lgg-station-field-small_frag_m',
    },
    {
      key: 'loss',
      label: 'Pérdida',
      meters: Math.max(0, roundHalfUp(perfVal - recVal, 2)),
      widthPct: perfVal > 0 ? (clampedLoss / perfVal) * 100 : 0,
      pctPerf: pctOfPerf(Math.max(0, perfVal - recVal)),
      colorCls: 'lgg-loss-striped',
      dotCls: 'lgg-loss-striped border border-slate-500/60',
      fieldId: 'lgg-station-field-rec_m',
    },
  ];

  const activeSeg = hoveredSegment ? segments.find((s) => s.key === hoveredSegment) : null;

  return (
    <SectionCard
      accent="cyan"
      icon={<Ruler size={18} />}
      title="1. Recuperación y RQD"
      subtitle="Intervalo perforado y balance físico del testigo"
      badge="MÉTRICA"
      ariaLabel="Sección 1: Recuperación y RQD"
    >
      {/* Bloque superior: Tramo de corrida (Desde -> Hasta + Perforado calculado) */}
      <div className="lgg-subblock-surface rounded-xl border p-3 space-y-2">
        <SubBlockHeader title="Tramo de Corrida" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-start">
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

          <ComputedField
            compact
            accent="cyan"
            label="Perforado"
            value={balance.perf !== null ? balance.perf.toFixed(2) : '—'}
            unit="m"
            tone={balance.exceedsMaxRun || (balance.perf !== null && balance.perf <= 0) ? 'danger' : 'normal'}
            title="Longitud perforada = Hasta − Desde (máx. 1.60 m)"
          />
        </div>
      </div>

      {/* Pares acoplados: Medida <-> Derivado calculado */}
      <div className="space-y-2 border-t border-navy-800/80 pt-3">
        <SubBlockHeader title="Longitudes Medidas y Derivados" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-stretch">
          {/* Par 1: Recuperado + Rec. % */}
          <div className="lgg-subblock-surface rounded-xl border p-2.5 grid grid-cols-[1fr_84px] sm:grid-cols-[1fr_92px] gap-2 items-start">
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
            <ComputedField
              compact
              accent="cyan"
              label="Rec. %"
              value={balance.recPct !== null ? balance.recPct.toFixed(1) : '—'}
              unit="%"
              tone={balance.recExceedsPerf ? 'danger' : 'normal'}
              title="Porcentaje de recuperación = (Recuperado / Perforado) × 100"
            />
          </div>

          {/* Par 2: RQD + RQD % */}
          <div className="lgg-subblock-surface rounded-xl border p-2.5 grid grid-cols-[1fr_84px] sm:grid-cols-[1fr_92px] gap-2 items-start">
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
            <ComputedField
              compact
              accent="emerald"
              label="RQD %"
              value={balance.rqdPct !== null ? balance.rqdPct.toFixed(1) : '—'}
              unit="%"
              tone={balance.rqdExceedsRec ? 'danger' : 'normal'}
              title="Índice RQD = (RQD ≥ 10 cm / Perforado) × 100"
            />
          </div>

          {/* Par 3: LRF + FRF */}
          <div className="lgg-subblock-surface rounded-xl border p-2.5 grid grid-cols-[1fr_84px] sm:grid-cols-[1fr_92px] gap-2 items-start">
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
            <ComputedField
              compact
              accent="amber"
              label="FRF"
              value={balance.frf === '' ? '—' : String(balance.frf)}
              title="Factor de Roca Fracturada = floor(LRF_cm / 5) + 1"
            />
          </div>

          {/* Par 4: Frag < 10 cm + Sin clasificar / Remanente */}
          <div className="lgg-subblock-surface rounded-xl border p-2.5 grid grid-cols-[1fr_84px] sm:grid-cols-[1fr_92px] gap-2 items-start">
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
            <ComputedField
              compact
              accent="cyan"
              label="Sin clasif."
              value={remainingM !== null ? remainingM.toFixed(2) : '—'}
              unit="m"
              tone={
                remainingM !== null && remainingM < -1e-4
                  ? 'danger'
                  : remainingM !== null && remainingM > 1e-4
                    ? 'warning'
                    : 'normal'
              }
              title="Remanente por clasificar dentro de Recuperado: Rec − (RQD + LRF + Frag <10)"
            />
          </div>
        </div>
      </div>

      {/* Balance interactivo sobre Perforado = 100% */}
      <div className="lgg-subblock-surface rounded-xl border p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-bold text-slate-400">RQD Calculado:</span>
              <span className={`text-sm font-black tabular-nums ${rqdClass.textColor}`}>
                {balance.rqdPct !== null ? `${balance.rqdPct}% (${rqdClass.label})` : 'S/D'}
              </span>
            </div>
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
          </div>

          <div className="flex items-center gap-2">
            {canAutoCompleteFrag && (
              <button
                type="button"
                onClick={() => onChangeField('small_frag_m', suggestedSmallFrag)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25 text-xs font-bold cursor-pointer transition-colors"
                title="Asignar la diferencia entre Recuperado y (RQD + LRF) a Frag. < 10 cm"
              >
                <Wand2 size={11} />
                <span>Completar &lt;10 ({suggestedSmallFrag!.toFixed(2)} m)</span>
              </button>
            )}

            {balance.recExceedsPerf || balance.rqdSmallExceedsRec ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400">
                <AlertTriangle size={12} />
                <span>Excede límite físico</span>
              </span>
            ) : balance.sumExceedsRec || balance.sumUnderRec ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                <AlertTriangle size={12} />
                <span>{balance.sumExceedsRec ? 'Suma supera Rec.' : 'Suma menor a Rec.'}</span>
              </span>
            ) : classifiedKnown && balance.rec !== null ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                <CheckCircle2 size={12} />
                <span>Balance exacto</span>
              </span>
            ) : null}
          </div>
        </div>

        {/* Barra apilada interactiva (base = Perforado) */}
        <div
          role="group"
          aria-label="Distribución física de la corrida sobre longitud perforada"
          className="w-full h-3.5 rounded-full bg-navy-900/70 border border-navy-800 overflow-hidden flex"
        >
          {segments.map((seg) =>
            seg.widthPct > 0 ? (
              <button
                key={seg.key}
                type="button"
                onMouseEnter={() => setHoveredSegment(seg.key)}
                onMouseLeave={() => setHoveredSegment(null)}
                onFocus={() => setHoveredSegment(seg.key)}
                onBlur={() => setHoveredSegment(null)}
                onClick={() => focusFieldById(seg.fieldId)}
                style={{ width: `${seg.widthPct}%` }}
                title={`${seg.label}: ${seg.meters.toFixed(2)} m (${seg.pctPerf}% de Perforado). Clic para editar.`}
                aria-label={`${seg.label}: ${seg.meters.toFixed(2)} metros (${seg.pctPerf}% de Perforado)`}
                className={`h-full transition-all duration-200 cursor-pointer focus:outline-none ${seg.colorCls} ${
                  hoveredSegment && hoveredSegment !== seg.key ? 'opacity-45' : 'opacity-100'
                }`}
              />
            ) : null
          )}
        </div>

        {/* Leyenda interactiva + detalle del segmento activo */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {segments.map((seg) => {
              const isHighlighted = hoveredSegment === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onMouseEnter={() => setHoveredSegment(seg.key)}
                  onMouseLeave={() => setHoveredSegment(null)}
                  onClick={() => focusFieldById(seg.fieldId)}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    isHighlighted
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-slate-100'
                      : 'border-navy-800/80 bg-navy-950/35 text-slate-300 hover:border-navy-700'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${seg.dotCls}`} />
                  <span>{seg.label}:</span>
                  <span>{seg.meters.toFixed(2)}m</span>
                </button>
              );
            })}
          </div>

          {activeSeg && perfVal > 0 && (
            <span className="text-xs font-bold text-cyan-400 tabular-nums">
              {activeSeg.label}: {activeSeg.meters.toFixed(2)} m ({activeSeg.pctPerf}% Perf.)
            </span>
          )}
        </div>
      </div>
    </SectionCard>
  );
}
