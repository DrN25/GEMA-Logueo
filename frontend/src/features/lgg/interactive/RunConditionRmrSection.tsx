import { Droplets, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { Corrida, CorridaEnriquecida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { GROUNDWATER_CATALOG } from '../../../utils/catalogData';
import { calculateRowRmr } from '../../../utils/formulaEngine';
import { FormulaTooltipTrigger } from '../../../components/common/FormulaTooltip';
import { SSOT_AGUA_OPTIONS, SSOT_INTEMPERISMO_OPTIONS } from '../lggUiHelpers';
import { SectionCard, SiButton, SubBlockHeader } from './stationUi';
import { WEATHERING_LABELS, getFieldAlerts, getResWeatheringCompat } from './interactiveHelpers';

interface RunConditionRmrSectionProps {
  corrida: CorridaEnriquecida;
  waterTableM: number;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
}

const WEATHERING_CODES = SSOT_INTEMPERISMO_OPTIONS.filter((c) => c !== '-1');
const WATER_CODES = SSOT_AGUA_OPTIONS.filter((c) => c !== '-1');

const WEATHERING_ACTIVE: Record<string, string> = {
  UWF: 'bg-emerald-600 text-white border-emerald-500',
  SWD: 'bg-emerald-600 text-white border-emerald-500',
  MWM: 'bg-amber-600 text-white border-amber-500',
  HWA: 'bg-orange-600 text-white border-orange-500',
  CWC: 'bg-red-600 text-white border-red-500',
  RS: 'bg-red-600 text-white border-red-500',
};

const WATER_ACTIVE: Record<string, string> = {
  CDC: 'bg-cyan-600 text-white border-cyan-500',
  DPH: 'bg-sky-600 text-white border-sky-500',
  WTM: 'bg-blue-600 text-white border-blue-500',
  DGE: 'bg-indigo-600 text-white border-indigo-500',
  FGF: 'bg-red-600 text-white border-red-500',
};

function rmrScoreTone(score: number | 'ERR') {
  if (score === 'ERR') return 'lgg-computed-red border-[1.5px]';
  if (score >= 81) return 'lgg-computed-emerald border-[1.5px]';
  if (score >= 61) return 'lgg-computed-cyan border-[1.5px]';
  if (score >= 41) return 'lgg-computed-amber border-[1.5px]';
  if (score >= 21) return 'lgg-computed-orange border-[1.5px]';
  return 'lgg-computed-red border-[1.5px]';
}

function rmrChipTone(score: number, maxScore: number): string {
  const ratio = maxScore > 0 ? score / maxScore : 0;
  if (ratio >= 0.75) return 'lgg-computed-emerald';
  if (ratio >= 0.5) return 'lgg-computed-cyan';
  if (ratio >= 0.25) return 'lgg-computed-amber';
  return 'lgg-computed-red';
}

export default function RunConditionRmrSection({
  corrida,
  waterTableM,
  runAlerts,
  onChangeField,
}: RunConditionRmrSectionProps) {
  const intVal = String(corrida.intemperismo ?? '').trim().toUpperCase();
  const aguaVal = String(corrida.agua_obs ?? '').trim().toUpperCase();
  const resCompat = getResWeatheringCompat(corrida.resistencia, corrida.intemperismo);
  const rmrDetail = calculateRowRmr(corrida, waterTableM);

  const intAlerts = getFieldAlerts(runAlerts, 'intemperismo');
  const aguaAlerts = getFieldAlerts(runAlerts, 'agua_obs');

  const rmr76Params =
    !rmrDetail.error && rmrDetail.scores
      ? {
          s: rmrDetail.scores.resistencia,
          rqd: rmrDetail.scores.rqd,
          sp: rmrDetail.scores.spacing_76,
          j: rmrDetail.scores.juntas_76,
          w: rmrDetail.scores.agua_76,
        }
      : undefined;

  const rmr89Params =
    !rmrDetail.error && rmrDetail.scores
      ? {
          s: rmrDetail.scores.resistencia,
          rqd: rmrDetail.scores.rqd,
          sp: rmrDetail.scores.spacing_89,
          j: rmrDetail.scores.juntas_89,
          w: rmrDetail.scores.agua_89,
        }
      : undefined;

  const parameterChips =
    !rmrDetail.error && rmrDetail.scores
      ? [
          {
            k: 'Res',
            v: rmrDetail.scores.resistencia,
            max: 15,
            formulaId: 'rmr_strength',
            params: { code: corrida.resistencia || '—', val: rmrDetail.scores.resistencia },
          },
          {
            k: 'RQD',
            v: rmrDetail.scores.rqd,
            max: 20,
            formulaId: 'rmr_rqd',
            params: { rqd: rmrDetail.rqd_pct, val: rmrDetail.scores.rqd },
          },
          {
            k: 'Esp89',
            v: rmrDetail.scores.spacing_89,
            max: 20,
            formulaId: 'rmr_spacing_89',
            params: { spacing: rmrDetail.spacing_mm, val: rmrDetail.scores.spacing_89 },
          },
          {
            k: 'Juntas89',
            v: rmrDetail.scores.juntas_89,
            max: 30,
            formulaId: 'rmr_joints_89',
            params: {
              ab: rmrDetail.scores.abertura_89,
              rg: rmrDetail.scores.rugosidad_89,
              fl: rmrDetail.scores.relleno_89,
              wt: rmrDetail.scores.weathering_89,
              pe: rmrDetail.scores.persistencia_89,
              val: rmrDetail.scores.juntas_89,
            },
          },
          {
            k: 'Agua89',
            v: rmrDetail.scores.agua_89,
            max: 15,
            formulaId: 'rmr_water',
            params: {
              depth: corrida.a ?? 0,
              wt: waterTableM,
              code: rmrDetail.water_code,
              val76: rmrDetail.scores.agua_76,
              val89: rmrDetail.scores.agua_89,
            },
          },
        ]
      : [];

  return (
    <SectionCard
      accent="cyan"
      icon={<Droplets size={18} />}
      title="5. Intemperismo, Agua y RMR"
      subtitle="Meteorización ISRM, presencia de agua y RMR calculado del '76 y '89 de Bieniawski"
      badge="RMR '76 / '89"
      ariaLabel="Sección 5: Intemperismo, Agua y RMR"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
        {/* Sub-columna Izquierda (7 cols): Intemperismo y Presencia de Agua */}
        <div className="xl:col-span-7 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-3">
            {/* Intemperismo ISRM */}
            <div className="space-y-1.5">
              <SubBlockHeader
                title="Intemperismo (ISRM)"
                right={
                  intVal === '-1' ? (
                    <span className="text-xs font-bold text-slate-400">S/I (-1)</span>
                  ) : intVal && WEATHERING_LABELS[intVal] ? (
                    <span className="text-xs font-bold text-emerald-400 truncate">
                      {WEATHERING_LABELS[intVal]}
                    </span>
                  ) : null
                }
              />
              <div
                id="lgg-station-field-intemperismo"
                tabIndex={-1}
                className="flex flex-wrap items-center gap-1.5 focus:outline-none"
              >
                <div className="grid grid-cols-6 gap-1 flex-1 min-w-[220px]">
                  {WEATHERING_CODES.map((code) => {
                    const active = intVal === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeField('intemperismo', active ? '' : code)}
                        aria-pressed={active}
                        title={`${code} · ${WEATHERING_LABELS[code] || code}`}
                        className={`h-[34px] px-1 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                          active
                            ? WEATHERING_ACTIVE[code] || 'bg-emerald-600 text-white border-emerald-500'
                            : 'lgg-toggle-idle hover:border-emerald-500/60'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>

                <div className="hidden sm:block w-px h-7 bg-navy-800 shrink-0" aria-hidden="true" />

                <SiButton
                  active={intVal === '-1'}
                  onClick={() => onChangeField('intemperismo', intVal === '-1' ? '' : '-1')}
                  title="Sin información (-1) para Intemperismo"
                />
              </div>
              {(intAlerts[0] || (resCompat && resCompat !== 'VALIDO')) && (
                <p
                  className={`text-xs font-semibold ${
                    intAlerts[0] || resCompat === 'ALERTA' ? 'text-red-500' : 'text-amber-500'
                  }`}
                >
                  {intAlerts[0]?.message ||
                    `Matriz R×W: ${corrida.resistencia} × ${intVal} (${resCompat})`}
                </p>
              )}
            </div>

            {/* Presencia de Agua */}
            <div className="space-y-1.5 border-t border-navy-800/70 pt-2.5">
              <SubBlockHeader
                title="Presencia de Agua"
                right={
                  aguaVal === '-1' ? (
                    <span className="text-xs font-bold text-slate-400">S/I (-1)</span>
                  ) : aguaVal && GROUNDWATER_CATALOG[aguaVal] ? (
                    <span className="text-xs font-bold text-cyan-400 truncate">
                      {GROUNDWATER_CATALOG[aguaVal].desc}
                    </span>
                  ) : null
                }
              />
              <div
                id="lgg-station-field-agua_obs"
                tabIndex={-1}
                className="flex flex-wrap items-center gap-1.5 focus:outline-none"
              >
                <div className="grid grid-cols-5 gap-1 flex-1 min-w-[200px]">
                  {WATER_CODES.map((code) => {
                    const active = aguaVal === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeField('agua_obs', active ? '' : code)}
                        aria-pressed={active}
                        title={`${code} · ${GROUNDWATER_CATALOG[code]?.desc || code}`}
                        className={`h-[34px] px-1 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                          active
                            ? WATER_ACTIVE[code] || 'bg-cyan-600 text-white border-cyan-500'
                            : 'lgg-toggle-idle hover:border-cyan-500/60'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>

                <div className="hidden sm:block w-px h-7 bg-navy-800 shrink-0" aria-hidden="true" />

                <SiButton
                  active={aguaVal === '-1'}
                  onClick={() => onChangeField('agua_obs', aguaVal === '-1' ? '' : '-1')}
                  title="Sin información (-1) para Presencia de Agua"
                />
              </div>
              {aguaAlerts[0] && (
                <p className="text-xs font-semibold text-red-500">{aguaAlerts[0].message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Sub-columna Derecha (5 cols): Scoreboard RMR '76 y RMR '89 adaptado con fórmulas en hover */}
        <div className="xl:col-span-5 xl:border-l xl:border-navy-800/80 xl:pl-4 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 inline-flex items-center gap-1.5">
                {corrida.isErr ? (
                  <AlertTriangle size={14} className="text-red-400" />
                ) : (
                  <ShieldCheck size={14} className="text-emerald-400" />
                )}
                <span>RMR Calculado</span>
              </span>
              <span className="text-xs font-semibold text-slate-400 tabular-nums">
                NF {waterTableM} m
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 flex-1 items-stretch">
              <FormulaTooltipTrigger
                formulaId="rmr_total_76"
                params={rmr76Params}
                position="top"
                enabled={Boolean(rmr76Params)}
                className="h-full"
              >
                <div
                  className={`h-full rounded-xl border px-3 py-2 flex flex-col justify-between gap-1 ${rmrScoreTone(
                    corrida.rmr76Score
                  )}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-black tracking-wider uppercase opacity-85">
                      RMR &apos;76
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 text-xs font-extrabold truncate">
                      {corrida.rmr76Class || '—'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black tabular-nums leading-none tracking-tight">
                      {corrida.rmr76Score}
                    </span>
                    {corrida.rmr76Score !== 'ERR' && (
                      <span className="text-xs font-bold opacity-70">/ 100</span>
                    )}
                  </div>
                </div>
              </FormulaTooltipTrigger>

              <FormulaTooltipTrigger
                formulaId="rmr_total_89"
                params={rmr89Params}
                position="top"
                enabled={Boolean(rmr89Params)}
                className="h-full"
              >
                <div
                  className={`h-full rounded-xl border px-3 py-2 flex flex-col justify-between gap-1 ${rmrScoreTone(
                    corrida.rmr89Score
                  )}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-black tracking-wider uppercase opacity-85">
                      RMR &apos;89
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 text-xs font-extrabold truncate">
                      {corrida.rmr89Class || '—'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black tabular-nums leading-none tracking-tight">
                      {corrida.rmr89Score}
                    </span>
                    {corrida.rmr89Score !== 'ERR' && (
                      <span className="text-xs font-bold opacity-70">/ 100</span>
                    )}
                  </div>
                </div>
              </FormulaTooltipTrigger>
            </div>

            {parameterChips.length > 0 ? (
              <div className="grid grid-cols-5 gap-1.5 text-xs tabular-nums pt-1 border-t border-navy-800/60">
                {parameterChips.map((s) => (
                  <FormulaTooltipTrigger
                    key={s.k}
                    formulaId={s.formulaId}
                    params={s.params}
                    position="top"
                  >
                    <div
                      className={`rounded-lg border border-dashed px-1.5 py-1 flex flex-col items-center justify-center leading-tight cursor-help transition-transform hover:-translate-y-0.5 ${rmrChipTone(
                        s.v,
                        s.max
                      )}`}
                    >
                      <span className="text-xs font-bold opacity-80 truncate max-w-full">{s.k}</span>
                      <span className="text-xs font-black tabular-nums">
                        {s.v}
                        <span className="opacity-65 font-semibold">/{s.max}</span>
                      </span>
                    </div>
                  </FormulaTooltipTrigger>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 font-medium">
                Completa resistencia, RQD, junta y agua para ver el desglose RMR.
              </p>
            )}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
