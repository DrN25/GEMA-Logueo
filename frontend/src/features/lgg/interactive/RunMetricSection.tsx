import { Ruler, AlertTriangle, CheckCircle2, Wand2 } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import PolicyNumericField from './PolicyNumericField';
import { ComputedField, SectionCard, SubBlockHeader } from './stationUi';
import { computeRunMetricBalance, getFieldAlerts } from './interactiveHelpers';

interface RunMetricSectionProps {
  corrida: Corrida;
  prevCorrida?: Corrida | null;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
}

export default function RunMetricSection({
  corrida,
  prevCorrida,
  runAlerts,
  onChangeField,
}: RunMetricSectionProps) {
  const balance = computeRunMetricBalance(corrida, prevCorrida);

  const rqdClass =
    balance.rqdPct === null
      ? { label: 'Sin dato', barColor: 'bg-slate-500', textColor: 'text-slate-400' }
      : balance.rqdPct >= 90
        ? { label: 'Excelente', barColor: 'bg-emerald-500', textColor: 'text-emerald-400' }
        : balance.rqdPct >= 75
          ? { label: 'Buena', barColor: 'bg-cyan-500', textColor: 'text-cyan-400' }
          : balance.rqdPct >= 50
            ? { label: 'Regular', barColor: 'bg-amber-500', textColor: 'text-amber-400' }
            : balance.rqdPct >= 25
              ? { label: 'Mala', barColor: 'bg-orange-500', textColor: 'text-orange-400' }
              : { label: 'Muy Mala', barColor: 'bg-red-500', textColor: 'text-red-400' };

  const denom = balance.rec && balance.rec > 0 ? balance.rec : balance.perf && balance.perf > 0 ? balance.perf : 1;
  const rqdShare = balance.rqd !== null ? Math.min(100, (balance.rqd / denom) * 100) : 0;
  const lrfShare = balance.lrf !== null ? Math.min(100 - rqdShare, (balance.lrf / denom) * 100) : 0;
  const fragShare =
    balance.smallFrag !== null ? Math.min(100 - rqdShare - lrfShare, (balance.smallFrag / denom) * 100) : 0;

  return (
    <SectionCard
      accent="cyan"
      icon={<Ruler size={18} />}
      title="1. Recuperación y RQD"
      subtitle="Intervalo perforado y balance físico del testigo"
      badge="MÉTRICA"
      ariaLabel="Sección 1: Recuperación y RQD"
      className="h-full"
    >
      {/* Bloque superior: Tramo de corrida (DE -> A + Perforado AUTO) */}
      <div className="lgg-subblock-surface rounded-xl border p-3 space-y-2.5">
        <SubBlockHeader title="Tramo de Corrida" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
          <div className="space-y-1.5">
            <PolicyNumericField
              id="lgg-station-field-de"
              label="Desde"
              unit="m"
              field="de"
              value={corrida.de}
              step={0.1}
              alerts={getFieldAlerts(runAlerts, 'de')}
              onCommit={(v) => onChangeField('de', v)}
            />
            {(balance.hasGapWithPrev || balance.hasOverlapWithPrev) && balance.prevA !== null && (
              <button
                type="button"
                onClick={() => onChangeField('de', balance.prevA)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-400 hover:bg-amber-500/25 text-xs font-bold cursor-pointer"
              >
                <Wand2 size={11} />
                <span>Igualar a A ({balance.prevA.toFixed(2)} m)</span>
              </button>
            )}
          </div>

          <PolicyNumericField
            id="lgg-station-field-a"
            label="Hasta"
            unit="m"
            field="a"
            value={corrida.a}
            step={0.1}
            alerts={getFieldAlerts(runAlerts, 'a')}
            onCommit={(v) => onChangeField('a', v)}
          />

          <ComputedField
            accent="cyan"
            label="Perforado"
            value={balance.perf !== null ? balance.perf.toFixed(2) : '—'}
            unit="m"
            tone={balance.exceedsMaxRun || (balance.perf !== null && balance.perf <= 0) ? 'danger' : 'normal'}
          />
        </div>
      </div>

      {/* Recuperado, RQD, LRF, FRF (AUTO), Frag < 10 cm, Rec % (AUTO) */}
      <div className="space-y-2.5 border-t border-navy-800/80 pt-3">
        <SubBlockHeader title="Longitudes Medidas y Derivados" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
          <PolicyNumericField
            id="lgg-station-field-rec_m"
            label="Recuperado"
            unit="m"
            field="rec_m"
            value={corrida.rec_m}
            step={0.05}
            showStepper
            alerts={getFieldAlerts(runAlerts, 'rec_m')}
            onCommit={(v) => onChangeField('rec_m', v)}
          />

          <PolicyNumericField
            id="lgg-station-field-rqd_m"
            label="RQD ≥ 10 cm"
            unit="m"
            field="rqd_m"
            value={corrida.rqd_m}
            step={0.05}
            showStepper
            alerts={getFieldAlerts(runAlerts, 'rqd_m')}
            onCommit={(v) => onChangeField('rqd_m', v)}
          />

          <PolicyNumericField
            id="lgg-station-field-lrf_m"
            label="Roca Fract. (LRF)"
            unit="m"
            field="lrf_m"
            value={corrida.lrf_m}
            step={0.05}
            showStepper
            alerts={getFieldAlerts(runAlerts, 'lrf_m')}
            onCommit={(v) => onChangeField('lrf_m', v)}
          />

          <ComputedField
            accent="cyan"
            label="FRF"
            value={balance.frf === '' ? '—' : String(balance.frf)}
            title="Factor de Roca Fracturada = floor(LRF_cm / 5) + 1"
          />

          <PolicyNumericField
            id="lgg-station-field-small_frag_m"
            label="Frag. < 10 cm"
            unit="m"
            field="small_frag_m"
            value={corrida.small_frag_m}
            step={0.05}
            showStepper
            alerts={getFieldAlerts(runAlerts, 'small_frag_m')}
            onCommit={(v) => onChangeField('small_frag_m', v)}
          />

          <ComputedField
            accent="cyan"
            label="Rec. %"
            value={balance.recPct !== null ? balance.recPct.toFixed(1) : '—'}
            unit="%"
            tone={balance.recExceedsPerf ? 'danger' : 'normal'}
          />
        </div>
      </div>

      {/* Barra RQD + Balance de recuperación */}
      <div className="lgg-subblock-surface rounded-xl border p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-bold text-slate-300">RQD Calculado:</span>
            <span className={`text-base font-black tabular-nums ${rqdClass.textColor}`}>
              {balance.rqdPct !== null ? `${balance.rqdPct}%` : 'S/D'}
            </span>
          </div>
          <span className={`text-xs font-bold ${rqdClass.textColor}`}>{rqdClass.label}</span>
        </div>

        <div className="w-full h-2 rounded-full bg-navy-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${rqdClass.barColor}`}
            style={{ width: `${Math.min(100, Math.max(0, balance.rqdPct ?? 0))}%` }}
          />
        </div>

        <div className="pt-1 border-t border-navy-800/80 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300">
              Balance:{' '}
              <strong className="tabular-nums text-slate-100">
                {balance.sumClassified !== null ? `${balance.sumClassified.toFixed(2)} m` : '—'}
              </strong>{' '}
              /{' '}
              <strong className="tabular-nums text-slate-100">
                {balance.rec !== null ? `${balance.rec.toFixed(2)} m` : '—'}
              </strong>
            </span>
            {balance.recExceedsPerf || balance.rqdSmallExceedsRec ? (
              <span className="inline-flex items-center gap-1 font-bold text-red-400">
                <AlertTriangle size={12} />
                <span>Excede límite físico</span>
              </span>
            ) : balance.sumExceedsRec || balance.sumUnderRec ? (
              <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                <AlertTriangle size={12} />
                <span>{balance.sumExceedsRec ? 'Suma supera Rec.' : 'Suma menor a Rec.'}</span>
              </span>
            ) : balance.sumClassified !== null && balance.rec !== null ? (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                <CheckCircle2 size={12} />
                <span>Balance exacto</span>
              </span>
            ) : null}
          </div>

          <div className="w-full h-1.5 rounded-full bg-navy-800 overflow-hidden flex">
            <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${rqdShare}%` }} title="RQD" />
            <div className="bg-amber-500 h-full transition-all duration-300" style={{ width: `${lrfShare}%` }} title="LRF" />
            <div className="bg-cyan-500 h-full transition-all duration-300" style={{ width: `${fragShare}%` }} title="Frag < 10 cm" />
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
