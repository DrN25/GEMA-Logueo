import { Droplets, ShieldCheck, AlertTriangle, Wand2, Ban } from 'lucide-react';
import type { Corrida, CorridaEnriquecida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { GROUNDWATER_CATALOG, RELLENO_CATALOG } from '../../../utils/catalogData';
import { calculateRowRmr } from '../../../utils/formulaEngine';
import { sanitizeTextTyping, getFieldSpec, parseScalarState } from '../../../utils/numericCell';
import {
  SSOT_AGUA_OPTIONS,
  SSOT_INTEMPERISMO_OPTIONS,
  SSOT_RELLENO1_OPTIONS,
  SSOT_RELLENO2_OPTIONS,
} from '../lggUiHelpers';
import PolicyNumericField from './PolicyNumericField';
import GeologoCombobox from './GeologoCombobox';
import { SectionCard, SubBlockHeader } from './stationUi';
import {
  ROUGHNESS_LABELS,
  WEATHERING_LABELS,
  getFieldAlerts,
  getSuggestedJrc10ForRugosity,
} from './interactiveHelpers';

interface RunConditionRmrSectionProps {
  corrida: CorridaEnriquecida;
  waterTableM: number;
  runAlerts: ValidationAlert[];
  geologoSuggestions?: string[];
  defaultGeologo?: string;
  onChangeField: (field: keyof Corrida, value: any) => void;
}

const WEATHERING_ACTIVE: Record<string, string> = {
  UWF: 'bg-emerald-600 text-white border-emerald-500',
  SWD: 'bg-emerald-600 text-white border-emerald-500',
  MWM: 'bg-amber-600 text-white border-amber-500',
  HWA: 'bg-orange-600 text-white border-orange-500',
  CWC: 'bg-red-600 text-white border-red-500',
  RS: 'bg-red-600 text-white border-red-500',
  '-1': 'bg-[#475569] text-white border-[#334155]',
};

const WATER_ACTIVE: Record<string, string> = {
  CDC: 'bg-cyan-600 text-white border-cyan-500',
  DPH: 'bg-sky-600 text-white border-sky-500',
  WTM: 'bg-blue-600 text-white border-blue-500',
  DGE: 'bg-indigo-600 text-white border-indigo-500',
  FGF: 'bg-red-600 text-white border-red-500',
  '-1': 'bg-[#475569] text-white border-[#334155]',
};

function rmrScoreTone(score: number | 'ERR') {
  if (score === 'ERR') return 'border-red-500/60 bg-red-500/10 text-red-400';
  if (score >= 81) return 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400';
  if (score >= 61) return 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400';
  if (score >= 41) return 'border-amber-500/50 bg-amber-500/10 text-amber-400';
  if (score >= 21) return 'border-orange-500/50 bg-orange-500/10 text-orange-400';
  return 'border-red-500/50 bg-red-500/10 text-red-400';
}

export default function RunConditionRmrSection({
  corrida,
  waterTableM,
  runAlerts,
  geologoSuggestions = [],
  defaultGeologo = '',
  onChangeField,
}: RunConditionRmrSectionProps) {
  const suggestedJrc = getSuggestedJrc10ForRugosity(corrida.rugosidad);
  const rugState = parseScalarState(corrida.rugosidad);
  const rugVal = rugState.status === 'VALID' ? rugState.value : null;
  const isCleanFilling = String(corrida.relleno1 ?? '').trim().toLowerCase() === 'cwf';
  const espesorState = parseScalarState(corrida.espesor);
  const needsZeroEspesor =
    isCleanFilling && (espesorState.status !== 'VALID' || espesorState.value !== 0);

  const rmrDetail = calculateRowRmr(corrida, waterTableM);

  const commentSpec = getFieldSpec('lgg', 'comentarios');
  const intVal = String(corrida.intemperismo ?? '').trim().toUpperCase();
  const aguaVal = String(corrida.agua_obs ?? '').trim().toUpperCase();
  const intAlerts = getFieldAlerts(runAlerts, 'intemperismo');
  const rel1Alerts = getFieldAlerts(runAlerts, 'relleno1');
  const rel2Alerts = getFieldAlerts(runAlerts, 'relleno2');
  const aguaAlerts = getFieldAlerts(runAlerts, 'agua_obs');

  return (
    <SectionCard
      accent="emerald"
      icon={<Droplets size={18} />}
      title="4. Juntas, Agua y RMR"
      subtitle="Rugosidad ISRM, relleno, hidrogeología y puntaje Bieniawski"
      badge="RMR '76 / '89"
      ariaLabel="Sección 4: Condición de Juntas, Agua y RMR"
      className="h-full"
    >
      {/* Rugosidad ISRM (1-9 + S/I) por botones + JRC10 */}
      <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_1fr] gap-3 items-start">
        <div className="space-y-1.5">
          <SubBlockHeader
            title="Rugosidad ISRM"
            right={
              rugVal !== null &&
              ROUGHNESS_LABELS[rugVal] && (
                <span className="text-xs font-bold text-emerald-400 truncate">
                  {ROUGHNESS_LABELS[rugVal]}
                </span>
              )
            }
          />

          <div
            id="lgg-station-field-rugosidad"
            tabIndex={-1}
            className="grid grid-cols-5 gap-1.5 focus:outline-none"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
              const active = rugVal === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChangeField('rugosidad', active ? '' : n)}
                  aria-pressed={active}
                  title={`${n} · ${ROUGHNESS_LABELS[n]}`}
                  className={`py-1.5 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'lgg-toggle-idle hover:border-emerald-500/60'
                  }`}
                >
                  {n}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onChangeField('rugosidad', rugState.status === 'NO_DATA' ? '' : -1)}
              aria-pressed={rugState.status === 'NO_DATA'}
              title="Sin información (-1)"
              className={`py-1.5 rounded-lg border text-xs font-black inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                rugState.status === 'NO_DATA'
                  ? 'bg-[#475569] text-white border-[#334155]'
                  : 'lgg-toggle-idle hover:border-slate-500'
              }`}
            >
              <Ban size={11} />
              <span>S/I</span>
            </button>
          </div>
          {getFieldAlerts(runAlerts, 'rugosidad')[0] && (
            <p className="text-xs font-semibold text-amber-400">
              {getFieldAlerts(runAlerts, 'rugosidad')[0].message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <PolicyNumericField
            id="lgg-station-field-jrc10"
            label="JRC10"
            field="jrc10"
            value={corrida.jrc10}
            step={1}
            compact
            alerts={getFieldAlerts(runAlerts, 'jrc10')}
            onCommit={(v) => onChangeField('jrc10', v)}
          />
          {suggestedJrc.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-400 font-semibold">Sugerido:</span>
              {suggestedJrc.map((val) => {
                const active = Number(corrida.jrc10) === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onChangeField('jrc10', val)}
                    className={`px-2 py-0.5 rounded-md border font-bold tabular-nums cursor-pointer transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/35 hover:bg-emerald-500/20'
                    }`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Intemperismo en pills semánticos */}
      <div className="space-y-1.5 border-t border-navy-800/80 pt-3">
        <SubBlockHeader title="Intemperismo (ISRM)" />
        <div
          id="lgg-station-field-intemperismo"
          tabIndex={-1}
          className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 focus:outline-none"
        >
          {SSOT_INTEMPERISMO_OPTIONS.map((code) => {
            const active = intVal === code;
            const isNoData = code === '-1';
            return (
              <button
                key={code}
                type="button"
                onClick={() => onChangeField('intemperismo', active ? '' : code)}
                aria-pressed={active}
                title={isNoData ? 'Sin información (-1)' : WEATHERING_LABELS[code] || code}
                className={`py-1.5 px-1.5 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1 ${
                  active
                    ? WEATHERING_ACTIVE[code] || 'bg-emerald-600 text-white border-emerald-500'
                    : 'lgg-toggle-idle hover:border-emerald-500/60'
                }`}
              >
                {isNoData ? (
                  <>
                    <Ban size={11} />
                    <span>S/I</span>
                  </>
                ) : (
                  code
                )}
              </button>
            );
          })}
        </div>
        {intAlerts[0] && <p className="text-xs font-semibold text-red-400">{intAlerts[0].message}</p>}
      </div>

      {/* Abertura, Espesor, Relleno 1 y Relleno 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-start">
        <PolicyNumericField
          id="lgg-station-field-abertura"
          label="Abertura"
          unit="mm"
          field="abertura"
          value={corrida.abertura}
          step={0.1}
          compact
          alerts={getFieldAlerts(runAlerts, 'abertura')}
          onCommit={(v) => onChangeField('abertura', v)}
        />

        <div className="space-y-1">
          <PolicyNumericField
            id="lgg-station-field-espesor"
            label="Espesor"
            unit="mm"
            field="espesor"
            value={corrida.espesor}
            step={0.1}
            compact
            alerts={getFieldAlerts(runAlerts, 'espesor')}
            onCommit={(v) => onChangeField('espesor', v)}
          />
          {needsZeroEspesor && (
            <button
              type="button"
              onClick={() => onChangeField('espesor', 0)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-400 hover:bg-amber-500/25 text-xs font-bold cursor-pointer"
            >
              <Wand2 size={11} />
              <span>cwf → 0</span>
            </button>
          )}
        </div>

        <div className="space-y-1">
          <label
            htmlFor="lgg-station-field-relleno1"
            className="text-xs font-bold text-slate-400 uppercase tracking-wider block"
          >
            Relleno 1
          </label>
          <select
            id="lgg-station-field-relleno1"
            value={corrida.relleno1 || ''}
            onChange={(e) => onChangeField('relleno1', e.target.value)}
            aria-invalid={rel1Alerts.length > 0}
            className={`lgg-input-surface w-full rounded-lg border px-2.5 py-2 text-xs font-bold text-slate-100 focus:outline-none cursor-pointer ${
              rel1Alerts.length > 0 ? 'border-red-500/80' : 'focus:border-emerald-500'
            }`}
          >
            <option value="">—</option>
            {SSOT_RELLENO1_OPTIONS.map((code) => {
              const info = RELLENO_CATALOG[code];
              return (
                <option key={code} value={code}>
                  {code === '-1' ? '-1 · S/I' : info ? `${code} · ${info.name}` : code}
                </option>
              );
            })}
          </select>
          {rel1Alerts[0] && (
            <p className="text-xs font-semibold text-amber-400">{rel1Alerts[0].message}</p>
          )}
        </div>

        <div className="space-y-1">
          <label
            htmlFor="lgg-station-field-relleno2"
            className="text-xs font-bold text-slate-400 uppercase tracking-wider block"
          >
            Relleno 2
          </label>
          <select
            id="lgg-station-field-relleno2"
            value={corrida.relleno2 || ''}
            onChange={(e) => onChangeField('relleno2', e.target.value)}
            aria-invalid={rel2Alerts.length > 0}
            className={`lgg-input-surface w-full rounded-lg border px-2.5 py-2 text-xs font-bold text-slate-100 focus:outline-none cursor-pointer ${
              rel2Alerts.length > 0 ? 'border-red-500/80' : 'focus:border-emerald-500'
            }`}
          >
            <option value="">—</option>
            {SSOT_RELLENO2_OPTIONS.map((code) => {
              const info = RELLENO_CATALOG[code];
              return (
                <option key={code} value={code}>
                  {code === '-1' ? '-1 · S/I' : info ? `${code} · ${info.name}` : code}
                </option>
              );
            })}
          </select>
          {rel2Alerts[0] && (
            <p className="text-xs font-semibold text-amber-400">{rel2Alerts[0].message}</p>
          )}
        </div>
      </div>

      {/* Presencia de agua en pills */}
      <div className="space-y-1.5 border-t border-navy-800/80 pt-3">
        <SubBlockHeader
          title="Presencia de Agua"
          right={
            aguaVal &&
            GROUNDWATER_CATALOG[aguaVal] && (
              <span className="text-xs font-bold text-cyan-400 truncate">
                {GROUNDWATER_CATALOG[aguaVal].desc}
              </span>
            )
          }
        />
        <div
          id="lgg-station-field-agua_obs"
          tabIndex={-1}
          className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 focus:outline-none"
        >
          {SSOT_AGUA_OPTIONS.map((code) => {
            const active = aguaVal === code;
            const isNoData = code === '-1';
            return (
              <button
                key={code}
                type="button"
                onClick={() => onChangeField('agua_obs', active ? '' : code)}
                aria-pressed={active}
                title={isNoData ? 'Sin información (-1)' : GROUNDWATER_CATALOG[code]?.desc || code}
                className={`py-1.5 px-1.5 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1 ${
                  active
                    ? WATER_ACTIVE[code] || 'bg-cyan-600 text-white border-cyan-500'
                    : 'lgg-toggle-idle hover:border-cyan-500/60'
                }`}
              >
                {isNoData ? (
                  <>
                    <Ban size={11} />
                    <span>S/I</span>
                  </>
                ) : (
                  code
                )}
              </button>
            );
          })}
        </div>
        {aguaAlerts[0] && (
          <p className="text-xs font-semibold text-amber-400">{aguaAlerts[0].message}</p>
        )}
      </div>

      {/* Comentarios y Geólogo por corrida */}
      <div className="grid grid-cols-1 sm:grid-cols-[1.55fr_1fr] gap-3 items-start border-t border-navy-800/80 pt-3">
        <div className="space-y-1 min-w-0">
          <label
            htmlFor="lgg-station-field-comentarios"
            className="text-xs font-bold text-slate-400 uppercase tracking-wider block"
          >
            Comentarios
          </label>
          <input
            id="lgg-station-field-comentarios"
            type="text"
            value={corrida.comentarios || ''}
            onChange={(e) => {
              const res = sanitizeTextTyping(e.target.value, commentSpec);
              onChangeField('comentarios', res.value);
            }}
            onBlur={(e) => onChangeField('comentarios', e.target.value.replace(/[\r\n]+/g, ' ').trim())}
            placeholder="Observaciones de perforación o geotecnia..."
            className="lgg-input-surface w-full rounded-lg border px-3 py-2 text-xs font-medium text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>

        <div className="space-y-1 min-w-0">
          <label
            htmlFor="lgg-station-field-geologo"
            className="text-xs font-bold text-slate-400 uppercase tracking-wider block"
          >
            Geólogo
          </label>
          <GeologoCombobox
            id="lgg-station-field-geologo"
            value={String(corrida.geologo ?? '')}
            placeholder={defaultGeologo || 'Iniciales...'}
            suggestions={geologoSuggestions}
            onChange={(val) => onChangeField('geologo', val)}
          />
        </div>
      </div>

      {/* Scoreboard RMR '76 y RMR '89 calculado en vivo */}
      <div className="rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/[0.04] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 inline-flex items-center gap-1.5">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className={`rounded-lg border px-3 py-2 flex items-baseline justify-between gap-2 ${rmrScoreTone(corrida.rmr76Score)}`}>
            <div>
              <span className="text-xs font-bold opacity-85 block">RMR &apos;76</span>
              <span className="text-xl font-black tabular-nums">{corrida.rmr76Score}</span>
            </div>
            <span className="text-xs font-black">{corrida.rmr76Class || '—'}</span>
          </div>

          <div className={`rounded-lg border px-3 py-2 flex items-baseline justify-between gap-2 ${rmrScoreTone(corrida.rmr89Score)}`}>
            <div>
              <span className="text-xs font-bold opacity-85 block">RMR &apos;89 (Bieniawski)</span>
              <span className="text-xl font-black tabular-nums">{corrida.rmr89Score}</span>
            </div>
            <span className="text-xs font-black">{corrida.rmr89Class || '—'}</span>
          </div>
        </div>

        {!rmrDetail.error && rmrDetail.scores && (
          <div className="flex flex-wrap gap-1.5 text-xs tabular-nums">
            {[
              { k: 'Res', v: rmrDetail.scores.resistencia },
              { k: 'RQD', v: rmrDetail.scores.rqd },
              { k: 'Esp89', v: rmrDetail.scores.spacing_89 },
              { k: 'Juntas89', v: rmrDetail.scores.juntas_89 },
              { k: 'Agua89', v: rmrDetail.scores.agua_89 },
            ].map((s) => (
              <span
                key={s.k}
                className="px-2 py-0.5 rounded bg-navy-950/80 border border-navy-800 text-slate-300 font-semibold"
              >
                {s.k}: <strong className="text-slate-100">{s.v}</strong>
              </span>
            ))}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
