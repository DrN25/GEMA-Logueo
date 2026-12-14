import { Droplets, ShieldCheck, AlertTriangle, Lock } from 'lucide-react';
import type { Corrida, CorridaEnriquecida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { GROUNDWATER_CATALOG, RELLENO_CATALOG } from '../../../utils/catalogData';
import { calculateRowRmr } from '../../../utils/formulaEngine';
import { parseScalarState } from '../../../utils/numericCell';
import {
  SSOT_AGUA_OPTIONS,
  SSOT_INTEMPERISMO_OPTIONS,
  SSOT_RELLENO1_OPTIONS,
  SSOT_RELLENO2_OPTIONS,
} from '../lggUiHelpers';
import PolicyNumericField from './PolicyNumericField';
import { SectionCard, SiButton, SubBlockHeader } from './stationUi';
import {
  ROUGHNESS_LABELS,
  WEATHERING_LABELS,
  getAllowedJrc10State,
  getFieldAlerts,
  getFilling2Availability,
  getResWeatheringCompat,
  resolveDynamicLggFieldBounds,
} from './interactiveHelpers';

interface RunConditionRmrSectionProps {
  corrida: CorridaEnriquecida;
  waterTableM: number;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
  onPatchFields?: (patch: Partial<Corrida>) => void;
}

const WEATHERING_CODES = SSOT_INTEMPERISMO_OPTIONS.filter((c) => c !== '-1');
const WATER_CODES = SSOT_AGUA_OPTIONS.filter((c) => c !== '-1');
const RELLENO1_CODES = SSOT_RELLENO1_OPTIONS.filter((c) => c !== '-1');
const RELLENO2_CODES = SSOT_RELLENO2_OPTIONS.filter((c) => c !== '-1');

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

const RUGOSITY_GROUPS: { label: string; values: number[] }[] = [
  { label: 'Escalonada', values: [1, 2, 3] },
  { label: 'Ondulada', values: [4, 5, 6] },
  { label: 'Planar', values: [7, 8, 9] },
];

function rmrScoreTone(score: number | 'ERR') {
  if (score === 'ERR') return 'lgg-computed-red border-[1.5px]';
  if (score >= 81) return 'lgg-computed-emerald border-[1.5px]';
  if (score >= 61) return 'lgg-computed-cyan border-[1.5px]';
  if (score >= 41) return 'lgg-computed-amber border-[1.5px]';
  if (score >= 21) return 'lgg-computed-orange border-[1.5px]';
  return 'lgg-computed-red border-[1.5px]';
}

function getFillingSwatchColor(rawCode: string): string {
  if (!rawCode) return '#64748b';
  if (rawCode === '-1') return '#475569';
  const entry =
    RELLENO_CATALOG[rawCode] ||
    Object.entries(RELLENO_CATALOG).find(([k]) => k.toLowerCase() === rawCode.toLowerCase())?.[1];
  if (!entry) return '#64748b';
  if (entry.clase === 1) return '#f59e0b';
  if (entry.clase === 2) return '#06b6d4';
  return '#10b981';
}

function groupFillingCodes(codes: readonly string[]) {
  const soft = codes.filter((c) => RELLENO_CATALOG[c]?.clase === 1);
  const hard = codes.filter((c) => RELLENO_CATALOG[c]?.clase === 2);
  const clean = codes.filter((c) => RELLENO_CATALOG[c]?.clase === 3);
  const other = codes.filter((c) => !RELLENO_CATALOG[c]);
  return { soft, hard, clean, other };
}

export default function RunConditionRmrSection({
  corrida,
  waterTableM,
  runAlerts,
  onChangeField,
  onPatchFields,
}: RunConditionRmrSectionProps) {
  const applyPatch = (patch: Partial<Corrida>) => {
    if (onPatchFields) {
      onPatchFields(patch);
      return;
    }
    (Object.entries(patch) as [keyof Corrida, any][]).forEach(([k, v]) => {
      onChangeField(k, v);
    });
  };

  const rugState = parseScalarState(corrida.rugosidad);
  const rugVal = rugState.status === 'VALID' ? rugState.value : null;
  const jrcState = getAllowedJrc10State(corrida.rugosidad);
  const jrcScalar = parseScalarState(corrida.jrc10);
  const jrcNum = jrcScalar.status === 'VALID' ? jrcScalar.value : null;

  const isLegacyOutOfTableJrc =
    jrcState.status === 'OPTIONS' &&
    jrcNum !== null &&
    !jrcState.allowed.includes(jrcNum);

  const intVal = String(corrida.intemperismo ?? '').trim().toUpperCase();
  const aguaVal = String(corrida.agua_obs ?? '').trim().toUpperCase();
  const resCompat = getResWeatheringCompat(corrida.resistencia, corrida.intemperismo);

  const rel1Raw = String(corrida.relleno1 ?? '').trim();
  const rel2Raw = String(corrida.relleno2 ?? '').trim();
  const rel2Avail = getFilling2Availability(corrida.relleno1);
  const espesorBounds = resolveDynamicLggFieldBounds('espesor', corrida);

  const rel1Groups = groupFillingCodes(RELLENO1_CODES);
  const rel2Groups = groupFillingCodes(RELLENO2_CODES);

  const rmrDetail = calculateRowRmr(corrida, waterTableM);

  const rugAlerts = getFieldAlerts(runAlerts, 'rugosidad');
  const jrcAlerts = getFieldAlerts(runAlerts, 'jrc10');
  const intAlerts = getFieldAlerts(runAlerts, 'intemperismo');
  const rel1Alerts = getFieldAlerts(runAlerts, 'relleno1');
  const rel2Alerts = getFieldAlerts(runAlerts, 'relleno2');
  const aguaAlerts = getFieldAlerts(runAlerts, 'agua_obs');

  const handleSelectRugosity = (nextVal: number | '') => {
    if (nextVal === '') {
      applyPatch({ rugosidad: '' as unknown as number, jrc10: '' as unknown as number });
      return;
    }
    if (nextVal === -1) {
      applyPatch({ rugosidad: -1, jrc10: -1 });
      return;
    }
    const allowedState = getAllowedJrc10State(nextVal);
    if (allowedState.allowed.length === 1) {
      applyPatch({ rugosidad: nextVal, jrc10: allowedState.allowed[0] });
      return;
    }
    const curJrcValid =
      jrcScalar.status === 'VALID' &&
      jrcScalar.value !== null &&
      allowedState.allowed.includes(jrcScalar.value);
    if (!curJrcValid) {
      applyPatch({ rugosidad: nextVal, jrc10: '' as unknown as number });
      return;
    }
    applyPatch({ rugosidad: nextVal });
  };

  const handleRelleno1Change = (nextVal: string) => {
    const clean = nextVal.trim();
    if (!clean) {
      applyPatch({ relleno1: '' });
      return;
    }
    if (clean === '-1') {
      applyPatch({ relleno1: '-1', relleno2: '-1' });
      return;
    }
    if (clean.toLowerCase() === 'cwf') {
      applyPatch({ relleno1: 'cwf', espesor: 0, relleno2: '-1' });
      return;
    }
    const patch: Partial<Corrida> = { relleno1: clean };
    if (rel2Raw.toUpperCase() === clean.toUpperCase()) {
      patch.relleno2 = '';
    }
    applyPatch(patch);
  };

  const jrcDisplayValue =
    jrcScalar.status === 'NO_DATA'
      ? 'S/I (-1)'
      : jrcScalar.status === 'VALID' && jrcScalar.value !== null
        ? String(jrcScalar.value)
        : jrcState.status === 'LOCKED_NO_RUG'
          ? 'Elige Rug.'
          : 'Elegir';

  return (
    <SectionCard
      accent="emerald"
      icon={<Droplets size={18} />}
      title="4. Juntas, Agua y RMR"
      subtitle="Rugosidad ISRM, relleno, hidrogeología y puntaje Bieniawski"
      badge="RMR '76 / '89"
      ariaLabel="Sección 4: Condición de Juntas, Agua y RMR"
    >
      {/* Split interno estilo Mapeo: Izquierda Entradas de Juntas y Agua (8 cols) | Derecha RMR Scoreboard (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Sub-columna Izquierda (8 cols) */}
        <div className="xl:col-span-8 space-y-2.5 min-w-0">
          {/* Fila 1: Rugosidad ISRM + JRC10 */}
          <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-3 items-start">
            <div className="space-y-1.5 min-w-0">
              <SubBlockHeader
                title="Rugosidad ISRM"
                right={
                  rugState.status === 'NO_DATA' ? (
                    <span className="text-xs font-bold text-slate-400">S/I (-1)</span>
                  ) : rugVal !== null && ROUGHNESS_LABELS[rugVal] ? (
                    <span className="text-xs font-bold text-emerald-400 truncate">
                      {rugVal} · {ROUGHNESS_LABELS[rugVal]}
                    </span>
                  ) : null
                }
              />

              <div
                id="lgg-station-field-rugosidad"
                tabIndex={-1}
                className="flex flex-wrap items-center gap-1.5 focus:outline-none"
              >
                <div className="grid grid-cols-3 gap-1.5 flex-1 min-w-[210px]">
                  {RUGOSITY_GROUPS.map((grp) => (
                    <div
                      key={grp.label}
                      className="lgg-subblock-surface rounded-lg border p-1 flex flex-col gap-1"
                    >
                      <span className="text-xs font-bold text-slate-400 text-center truncate">
                        {grp.label}
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {grp.values.map((n) => {
                          const active = rugVal === n;
                          return (
                            <button
                              key={n}
                              type="button"
                              onClick={() => handleSelectRugosity(active ? '' : n)}
                              aria-pressed={active}
                              title={`${n} · ${ROUGHNESS_LABELS[n]}`}
                              className={`py-1 rounded-md border text-xs font-black transition-all active:scale-95 cursor-pointer ${
                                active
                                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                                  : 'lgg-toggle-idle hover:border-emerald-500/60'
                              }`}
                            >
                              {n}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden sm:block w-px h-9 bg-navy-800 shrink-0" aria-hidden="true" />

                <SiButton
                  active={rugState.status === 'NO_DATA'}
                  onClick={() => handleSelectRugosity(rugState.status === 'NO_DATA' ? '' : -1)}
                  title="Sin información (-1) para Rugosidad y JRC10"
                />
              </div>

              {rugAlerts[0] && (
                <p className="text-xs font-semibold text-red-500">{rugAlerts[0].message}</p>
              )}
            </div>

            {/* JRC10 no editable + opciones permitidas */}
            <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="lgg-station-field-jrc10"
                  className="text-xs font-bold text-slate-400 uppercase tracking-wider inline-flex items-center gap-1"
                >
                  <span>JRC10</span>
                  {jrcState.status === 'LOCKED_NO_RUG' && (
                    <Lock size={11} className="text-slate-400 shrink-0" />
                  )}
                </label>
                <span className="text-xs font-semibold text-slate-400 truncate">
                  {jrcState.status === 'LOCKED_NO_RUG'
                    ? 'Requiere Rug.'
                    : jrcState.status === 'ONLY_SI'
                      ? 'Solo S/I'
                      : 'Tabla ISRM'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  id="lgg-station-field-jrc10"
                  type="text"
                  readOnly
                  disabled={jrcState.status === 'LOCKED_NO_RUG' && jrcScalar.status === 'EMPTY'}
                  value={jrcDisplayValue}
                  aria-readonly="true"
                  onWheel={(e) => e.currentTarget.blur()}
                  title="Valor de JRC10 controlado exclusivamente mediante los botones según Rugosidad ISRM"
                  className={`w-[104px] h-[34px] shrink-0 rounded-lg border-[1.5px] border-dashed px-2 font-mono text-sm font-black text-center tabular-nums focus:outline-none cursor-default ${
                    jrcAlerts.length > 0 || isLegacyOutOfTableJrc
                      ? 'lgg-computed-red'
                      : 'lgg-computed-emerald'
                  } ${jrcState.status === 'LOCKED_NO_RUG' && jrcScalar.status === 'EMPTY' ? 'opacity-60' : ''}`}
                />

                {jrcState.status === 'OPTIONS' && (
                  <div className="flex flex-wrap items-center gap-1 flex-1">
                    {jrcState.allowed.map((opt) => {
                      const active = jrcNum === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => onChangeField('jrc10', active ? '' : opt)}
                          aria-pressed={active}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-black tabular-nums cursor-pointer transition-all active:scale-95 ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                              : 'lgg-toggle-idle hover:border-emerald-500/60'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {jrcState.status === 'ONLY_SI' && (
                  <SiButton
                    active={jrcScalar.status === 'NO_DATA'}
                    onClick={() => onChangeField('jrc10', jrcScalar.status === 'NO_DATA' ? '' : -1)}
                    title="Rugosidad en S/I permite únicamente JRC10 = -1"
                  />
                )}
              </div>

              {isLegacyOutOfTableJrc && (
                <p className="text-xs font-semibold text-amber-500">
                  Valor heredado ({jrcNum}) fuera de tabla. Elige una opción válida para corregir.
                </p>
              )}
              {jrcAlerts[0] && (
                <p className="text-xs font-semibold text-red-500">{jrcAlerts[0].message}</p>
              )}
            </div>
          </div>

          {/* Fila 2: Abertura, Espesor, Relleno 1, Relleno 2 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-start border-t border-navy-800/80 pt-2.5">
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

            <PolicyNumericField
              id="lgg-station-field-espesor"
              label="Espesor"
              unit="mm"
              field="espesor"
              value={corrida.espesor}
              step={0.1}
              compact
              dynamicMin={espesorBounds.min}
              dynamicMax={espesorBounds.max}
              lockedValue={espesorBounds.lockedValue}
              lockReason={espesorBounds.lockReason}
              fixValue={espesorBounds.fixValue}
              fixLabel={espesorBounds.fixLabel}
              allowMinusOneOverride={espesorBounds.allowMinusOneOverride}
              alerts={getFieldAlerts(runAlerts, 'espesor')}
              onCommit={(v) => onChangeField('espesor', v)}
            />

            <div className="space-y-1 min-w-0">
              <div className="min-h-[22px] flex items-center justify-between gap-1">
                <label
                  htmlFor="lgg-station-field-relleno1"
                  className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate"
                >
                  Relleno 1
                </label>
                <SiButton
                  size="xs"
                  active={rel1Raw === '-1'}
                  onClick={() => handleRelleno1Change(rel1Raw === '-1' ? '' : '-1')}
                  title="Sin información (-1) para Relleno 1 y Relleno 2"
                />
              </div>
              <div
                className={`lgg-input-surface flex items-stretch rounded-lg border overflow-hidden min-h-[34px] ${
                  rel1Alerts.length > 0 ? 'border-red-500/80 ring-1 ring-red-500/25' : 'focus-within:border-emerald-500'
                }`}
              >
                <span
                  className="w-2.5 shrink-0 border-r border-navy-800"
                  style={{ backgroundColor: getFillingSwatchColor(rel1Raw) }}
                  aria-hidden="true"
                />
                <select
                  id="lgg-station-field-relleno1"
                  value={rel1Raw}
                  onChange={(e) => handleRelleno1Change(e.target.value)}
                  aria-invalid={rel1Alerts.length > 0}
                  className="lgg-transparent-select w-full bg-transparent px-2 py-1.5 text-xs font-bold text-slate-100 focus:outline-none cursor-pointer"
                >
                  <option value="">— Seleccionar —</option>
                  {rel1Raw === '-1' && <option value="-1">S/I (-1)</option>}
                  {rel1Raw && rel1Raw !== '-1' && !RELLENO1_CODES.includes(rel1Raw) && (
                    <option value={rel1Raw}>{rel1Raw}</option>
                  )}
                  <optgroup label="Blandos (Clase 1)">
                    {rel1Groups.soft.map((code) => (
                      <option key={code} value={code}>
                        {code} · {RELLENO_CATALOG[code]?.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Duros (Clase 2)">
                    {rel1Groups.hard.map((code) => (
                      <option key={code} value={code}>
                        {code} · {RELLENO_CATALOG[code]?.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Sin relleno (Clase 3)">
                    {rel1Groups.clean.map((code) => (
                      <option key={code} value={code}>
                        {code} · {RELLENO_CATALOG[code]?.name}
                      </option>
                    ))}
                  </optgroup>
                  {rel1Groups.other.length > 0 && (
                    <optgroup label="Otros">
                      {rel1Groups.other.map((code) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              {rel1Alerts[0] && (
                <p className="text-xs font-semibold text-red-500">{rel1Alerts[0].message}</p>
              )}
            </div>

            <div className={`space-y-1 min-w-0 ${rel2Avail.lockedToSi ? 'opacity-65' : ''}`}>
              <div className="min-h-[22px] flex items-center justify-between gap-1">
                <label
                  htmlFor="lgg-station-field-relleno2"
                  className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate"
                >
                  Relleno 2
                </label>
                <SiButton
                  size="xs"
                  active={rel2Raw === '-1'}
                  disabled={!rel1Raw && rel2Raw !== '-1'}
                  onClick={() => onChangeField('relleno2', rel2Raw === '-1' ? '' : '-1')}
                  title="Sin información (-1) para Relleno 2"
                />
              </div>
              <div
                className={`lgg-input-surface flex items-stretch rounded-lg border overflow-hidden min-h-[34px] ${
                  rel2Alerts.length > 0 ? 'border-red-500/80 ring-1 ring-red-500/25' : 'focus-within:border-emerald-500'
                }`}
              >
                <span
                  className="w-2.5 shrink-0 border-r border-navy-800"
                  style={{ backgroundColor: getFillingSwatchColor(rel2Raw) }}
                  aria-hidden="true"
                />
                <select
                  id="lgg-station-field-relleno2"
                  value={rel2Raw}
                  disabled={rel2Avail.lockedToSi}
                  onChange={(e) => onChangeField('relleno2', e.target.value)}
                  aria-invalid={rel2Alerts.length > 0}
                  title={
                    rel2Avail.lockedToSi
                      ? rel1Raw.toLowerCase() === 'cwf'
                        ? 'Bloqueado en S/I (-1) porque Relleno 1 es cwf'
                        : 'Define Relleno 1 primero'
                      : 'Relleno secundario (distinto a Relleno 1 y sin cwf)'
                  }
                  className={`lgg-transparent-select w-full bg-transparent px-2 py-1.5 text-xs font-bold text-slate-100 focus:outline-none ${
                    rel2Avail.lockedToSi ? 'cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <option value="">
                    {rel2Avail.lockedToSi && !rel1Raw ? 'Bloq.' : '— Seleccionar —'}
                  </option>
                  {rel2Raw === '-1' && <option value="-1">S/I (-1)</option>}
                  {rel2Raw && rel2Raw !== '-1' && !RELLENO2_CODES.includes(rel2Raw) && (
                    <option value={rel2Raw}>{rel2Raw}</option>
                  )}
                  <optgroup label="Blandos (Clase 1)">
                    {rel2Groups.soft.map((code) => {
                      const isDup = rel2Avail.blockedCode === code.toUpperCase();
                      return (
                        <option key={code} value={code} disabled={isDup}>
                          {code} · {RELLENO_CATALOG[code]?.name}
                          {isDup ? ' (en Rel. 1)' : ''}
                        </option>
                      );
                    })}
                  </optgroup>
                  <optgroup label="Duros (Clase 2)">
                    {rel2Groups.hard.map((code) => {
                      const isDup = rel2Avail.blockedCode === code.toUpperCase();
                      return (
                        <option key={code} value={code} disabled={isDup}>
                          {code} · {RELLENO_CATALOG[code]?.name}
                          {isDup ? ' (en Rel. 1)' : ''}
                        </option>
                      );
                    })}
                  </optgroup>
                  {rel2Groups.other.length > 0 && (
                    <optgroup label="Otros">
                      {rel2Groups.other.map((code) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              {rel2Alerts[0] && (
                <p className="text-xs font-semibold text-red-500">{rel2Alerts[0].message}</p>
              )}
            </div>
          </div>

          {/* Fila 3: Intemperismo y Presencia de Agua lado a lado */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start border-t border-navy-800/80 pt-2.5">
            <div className="space-y-1.5 min-w-0">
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
                <div className="grid grid-cols-6 gap-1 flex-1 min-w-[205px]">
                  {WEATHERING_CODES.map((code) => {
                    const active = intVal === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeField('intemperismo', active ? '' : code)}
                        aria-pressed={active}
                        title={`${code} · ${WEATHERING_LABELS[code] || code}`}
                        className={`py-1.5 px-1 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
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

            <div className="space-y-1.5 min-w-0">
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
                <div className="grid grid-cols-5 gap-1 flex-1 min-w-[185px]">
                  {WATER_CODES.map((code) => {
                    const active = aguaVal === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeField('agua_obs', active ? '' : code)}
                        aria-pressed={active}
                        title={`${code} · ${GROUNDWATER_CATALOG[code]?.desc || code}`}
                        className={`py-1.5 px-1 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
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

        {/* Sub-columna Derecha (4 cols): Scoreboard RMR '76 y RMR '89 paralelo a las entradas */}
        <div className="xl:col-span-4 xl:border-l xl:border-navy-800/80 xl:pl-4 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-3 flex flex-col justify-between gap-2.5">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
              <div
                className={`rounded-lg border px-3 py-2 flex items-baseline justify-between gap-2 ${rmrScoreTone(
                  corrida.rmr76Score
                )}`}
              >
                <div>
                  <span className="text-xs font-bold opacity-85 block">RMR &apos;76</span>
                  <span className="text-xl font-black tabular-nums">{corrida.rmr76Score}</span>
                </div>
                <span className="text-xs font-black text-right">{corrida.rmr76Class || '—'}</span>
              </div>

              <div
                className={`rounded-lg border px-3 py-2 flex items-baseline justify-between gap-2 ${rmrScoreTone(
                  corrida.rmr89Score
                )}`}
              >
                <div>
                  <span className="text-xs font-bold opacity-85 block">RMR &apos;89 (Bieniawski)</span>
                  <span className="text-xl font-black tabular-nums">{corrida.rmr89Score}</span>
                </div>
                <span className="text-xs font-black text-right">{corrida.rmr89Class || '—'}</span>
              </div>
            </div>

            {!rmrDetail.error && rmrDetail.scores ? (
              <div className="flex flex-wrap gap-1.5 text-xs tabular-nums pt-1.5 border-t border-navy-800/60">
                {[
                  { k: 'Res', v: rmrDetail.scores.resistencia },
                  { k: 'RQD', v: rmrDetail.scores.rqd },
                  { k: 'Esp89', v: rmrDetail.scores.spacing_89 },
                  { k: 'Juntas89', v: rmrDetail.scores.juntas_89 },
                  { k: 'Agua89', v: rmrDetail.scores.agua_89 },
                ].map((s) => (
                  <span
                    key={s.k}
                    className="lgg-item-surface px-2 py-0.5 rounded border text-slate-300 font-semibold"
                  >
                    {s.k}: <strong className="text-slate-100">{s.v}</strong>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 font-medium">
                Completa resistencia, RQD, relleno y agua para calcular el desglose RMR.
              </p>
            )}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
