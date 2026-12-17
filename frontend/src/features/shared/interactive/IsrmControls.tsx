import type { ReactNode } from 'react';
import {
  AlertTriangle,
  CircleDashed,
  Hammer,
  Lock,
  Pickaxe,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  GROUNDWATER_CATALOG,
  RELLENO_CATALOG,
  STRENGTH_CATALOG,
} from '../../../utils/catalogData';
import { LOGUEO_POLICY } from '../../../utils/generated/logueoPolicy.generated';
import { parseScalarState } from '../../../utils/numericCell';
import {
  ROUGHNESS_LABELS,
  WEATHERING_LABELS,
  getAllowedJrc10State,
  getFilling2Availability,
} from './sharedInteractiveHelpers';
import { SiButton, SubBlockHeader } from './stationUi';
import { getUnifiedIsrmEntry } from '../../../utils/isrmPalette';

const STRENGTH_CODES = Object.keys(LOGUEO_POLICY.catalogs.strengths);
const WEATHERING_CODES = Object.keys(LOGUEO_POLICY.catalogs.weathering);
const WATER_CODES = Object.keys(LOGUEO_POLICY.catalogs.water);
const RELLENO1_CODES = Object.keys(LOGUEO_POLICY.catalogs.filling);
const RELLENO_SEC_EXCLUDED = new Set<string>(
  LOGUEO_POLICY.catalogs.filling_secondary_excluded as readonly string[]
);
const RELLENO2_CODES = RELLENO1_CODES.filter((c) => !RELLENO_SEC_EXCLUDED.has(c));

const STRENGTH_ACTIVE_CLASS: Record<string, string> = {
  R0: getUnifiedIsrmEntry('R0').activeButton,
  R1: getUnifiedIsrmEntry('R1').activeButton,
  R2: getUnifiedIsrmEntry('R2').activeButton,
  R3: getUnifiedIsrmEntry('R3').activeButton,
  R4: getUnifiedIsrmEntry('R4').activeButton,
  R5: getUnifiedIsrmEntry('R5').activeButton,
  R6: getUnifiedIsrmEntry('R6').activeButton,
};

const STRENGTH_IDLE_INDICATOR: Record<string, string> = {
  R0: getUnifiedIsrmEntry('R0').hex,
  R1: getUnifiedIsrmEntry('R1').hex,
  R2: getUnifiedIsrmEntry('R2').hex,
  R3: getUnifiedIsrmEntry('R3').hex,
  R4: getUnifiedIsrmEntry('R4').hex,
  R5: getUnifiedIsrmEntry('R5').hex,
  R6: getUnifiedIsrmEntry('R6').hex,
};

const WEATHERING_ACTIVE: Record<string, string> = {
  UWF: 'bg-emerald-600 text-white border-emerald-500',
  SWD: 'bg-emerald-600 text-white border-emerald-500',
  MWM: 'bg-amber-700 text-white border-amber-600',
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

export function getStrengthComputedVisual(resCode: string) {
  if (resCode === 'R0' || resCode === 'R1') {
    return { surfaceCls: getUnifiedIsrmEntry(resCode).surface, Icon: ShieldAlert };
  }
  if (resCode === 'R2' || resCode === 'R3') {
    return { surfaceCls: getUnifiedIsrmEntry(resCode).surface, Icon: Hammer };
  }
  if (resCode === 'R4' || resCode === 'R5' || resCode === 'R6') {
    return { surfaceCls: getUnifiedIsrmEntry(resCode).surface, Icon: ShieldCheck };
  }
  if (resCode === '-1') {
    return { surfaceCls: 'lgg-computed-slate', Icon: CircleDashed };
  }
  return { surfaceCls: 'lgg-item-surface text-slate-400 border-navy-800', Icon: Pickaxe };
}

export function getFillingSwatchColor(rawCode: string): string {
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

const REL1_GROUPS = groupFillingCodes(RELLENO1_CODES);
const REL2_GROUPS = groupFillingCodes(RELLENO2_CODES);

export interface StrengthIsrmSelectorProps {
  id: string;
  value: string;
  onChange: (nextCode: string) => void;
  disabled?: boolean;
  blockedCodes?: ReadonlySet<string>;
  blockedReasons?: Record<string, string>;
  label?: string;
  showClassification?: boolean;
  classificationLabel?: string;
  alertMessage?: string | null;
  alertTone?: 'error' | 'warning';
  siTitle?: string;
}

export function StrengthIsrmSelector({
  id,
  value,
  onChange,
  disabled = false,
  blockedCodes,
  blockedReasons,
  label = 'Grado de Competencia',
  showClassification = true,
  classificationLabel = 'Clasificación ISRM',
  alertMessage,
  alertTone = 'error',
  siTitle = 'Sin información (-1) para resistencia ISRM',
}: StrengthIsrmSelectorProps) {
  const resCode = String(value ?? '').trim().toUpperCase();
  const resInfo = STRENGTH_CATALOG[resCode];
  const strengthVisual = getStrengthComputedVisual(resCode);
  const StrengthIcon = strengthVisual.Icon;
  const strengthDescription =
    resCode === '-1'
      ? 'S/I (-1) · Sin información registrada'
      : resInfo
        ? `${resCode}: ${resInfo.desc}`
        : 'Selecciona grado ISRM (R0–R6) o S/I';

  return (
    <>
      <div className="space-y-1">
        <span className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center">
          {label}
        </span>
        <div
          id={id}
          tabIndex={-1}
          className={`flex flex-wrap items-center gap-2 focus:outline-none ${disabled ? 'opacity-55' : ''}`}
        >
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1 w-full sm:w-auto sm:flex-1 min-w-0">
            {STRENGTH_CODES.map((code) => {
              const active = resCode === code;
              const isBlocked = !active && Boolean(blockedCodes?.has(code));
              const isBtnDisabled = disabled || isBlocked;
              const activeClass =
                STRENGTH_ACTIVE_CLASS[code] || 'bg-amber-600 text-white border-amber-500';
              return (
                <button
                  key={code}
                  type="button"
                  disabled={isBtnDisabled}
                  onClick={() => {
                    if (active) return;
                    onChange(code);
                  }}
                  aria-pressed={active}
                  title={
                    isBlocked && blockedReasons?.[code]
                      ? blockedReasons[code]
                      : `${code} · ${STRENGTH_CATALOG[code]?.desc || code}`
                  }
                  style={
                    active
                      ? undefined
                      : { borderBottomColor: STRENGTH_IDLE_INDICATOR[code], borderBottomWidth: '3px' }
                  }
                  className={`h-[34px] px-1 rounded-lg border text-xs font-black transition-all active:scale-95 flex items-center justify-center ${
                    isBtnDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  } ${active ? activeClass : 'lgg-toggle-idle hover:brightness-110'}`}
                >
                  {code}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:block w-px h-7 bg-navy-800 shrink-0" aria-hidden="true" />

          <SiButton
            active={resCode === '-1'}
            disabled={disabled}
            onClick={() => onChange(resCode === '-1' ? '' : '-1')}
            title={siTitle}
          />
        </div>
      </div>

      {showClassification && (
        <div className="space-y-1">
          <span className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between gap-2">
            <span>{classificationLabel}</span>
          </span>
          <div
            aria-live="polite"
            className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2.5 flex items-center gap-2 transition-colors ${strengthVisual.surfaceCls}`}
          >
            <StrengthIcon size={15} className="shrink-0" aria-hidden="true" />
            <span className="text-xs font-black truncate">{strengthDescription}</span>
          </div>
        </div>
      )}

      {alertMessage && (
        <p
          className={`flex items-start gap-1.5 text-xs font-semibold ${
            alertTone === 'error' ? 'text-red-500' : 'text-amber-500'
          }`}
        >
          <AlertTriangle size={13} className="shrink-0 mt-0.5" />
          <span>{alertMessage}</span>
        </p>
      )}
    </>
  );
}

export interface WeatheringIsrmSelectorProps {
  id: string;
  value: string;
  onChange: (nextCode: string) => void;
  title?: string;
  disabled?: boolean;
  blockedCodes?: ReadonlySet<string>;
  blockedReasons?: Record<string, string>;
  alertMessage?: string | null;
  alertTone?: 'error' | 'warning';
}

export function WeatheringIsrmSelector({
  id,
  value,
  onChange,
  title = 'Intemperismo (ISRM)',
  disabled = false,
  blockedCodes,
  blockedReasons,
  alertMessage,
  alertTone = 'error',
}: WeatheringIsrmSelectorProps) {
  const intVal = String(value ?? '').trim().toUpperCase();

  return (
    <div className="space-y-1.5">
      <SubBlockHeader
        title={title}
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
        id={id}
        tabIndex={-1}
        className={`flex flex-wrap items-center gap-1.5 focus:outline-none ${disabled ? 'opacity-55' : ''}`}
      >
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 w-full sm:w-auto sm:flex-1 min-w-0">
          {WEATHERING_CODES.map((code) => {
            const active = intVal === code;
            const isBlocked = !active && Boolean(blockedCodes?.has(code));
            const isBtnDisabled = disabled || isBlocked;
            return (
              <button
                key={code}
                type="button"
                disabled={isBtnDisabled}
                onClick={() => {
                  if (active) return;
                  onChange(code);
                }}
                aria-pressed={active}
                title={
                  isBlocked && blockedReasons?.[code]
                    ? blockedReasons[code]
                    : `${code} · ${WEATHERING_LABELS[code] || code}`
                }
                className={`h-[34px] px-1 rounded-lg border text-xs font-black transition-all active:scale-95 flex items-center justify-center ${
                  isBtnDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                } ${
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
          disabled={disabled}
          onClick={() => onChange(intVal === '-1' ? '' : '-1')}
          title="Sin información (-1) para Intemperismo"
        />
      </div>
      {alertMessage && (
        <p
          className={`text-xs font-semibold ${
            alertTone === 'error' ? 'text-red-500' : 'text-amber-500'
          }`}
        >
          {alertMessage}
        </p>
      )}
    </div>
  );
}

export interface WaterIsrmSelectorProps {
  id: string;
  value: string;
  onChange: (nextCode: string) => void;
  title?: string;
  disabled?: boolean;
  alertMessage?: string | null;
  alertTone?: 'error' | 'warning';
}

export function WaterIsrmSelector({
  id,
  value,
  onChange,
  title = 'Presencia de Agua',
  disabled = false,
  alertMessage,
  alertTone = 'error',
}: WaterIsrmSelectorProps) {
  const aguaVal = String(value ?? '').trim().toUpperCase();

  return (
    <div className="space-y-1.5">
      <SubBlockHeader
        title={title}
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
        id={id}
        tabIndex={-1}
        className={`flex flex-wrap items-center gap-1.5 focus:outline-none ${disabled ? 'opacity-55' : ''}`}
      >
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 w-full sm:w-auto sm:flex-1 min-w-0">
          {WATER_CODES.map((code) => {
            const active = aguaVal === code;
            return (
              <button
                key={code}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (active) return;
                  onChange(code);
                }}
                aria-pressed={active}
                title={`${code} · ${GROUNDWATER_CATALOG[code]?.desc || code}`}
                className={`h-[34px] px-1 rounded-lg border text-xs font-black transition-all active:scale-95 flex items-center justify-center ${
                  disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                } ${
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
          disabled={disabled}
          onClick={() => onChange(aguaVal === '-1' ? '' : '-1')}
          title="Sin información (-1) para Presencia de Agua"
        />
      </div>
      {alertMessage && (
        <p
          className={`text-xs font-semibold ${
            alertTone === 'error' ? 'text-red-500' : 'text-amber-500'
          }`}
        >
          {alertMessage}
        </p>
      )}
    </div>
  );
}

export interface RugosityJrcSelectorProps {
  rugId: string;
  jrcId: string;
  rugosidad: unknown;
  jrc10: unknown;
  onSelectRugosity: (nextVal: number | '') => void;
  onSelectJrc: (nextVal: number | '') => void;
  disabled?: boolean;
  rugAlert?: string | null;
  jrcAlert?: string | null;
}

export function RugosityJrcSelector({
  rugId,
  jrcId,
  rugosidad,
  jrc10,
  onSelectRugosity,
  onSelectJrc,
  disabled = false,
  rugAlert,
  jrcAlert,
}: RugosityJrcSelectorProps) {
  const rugState = parseScalarState(rugosidad);
  const rugVal = rugState.status === 'VALID' ? rugState.value : null;
  const jrcState = getAllowedJrc10State(rugosidad);
  const jrcScalar = parseScalarState(jrc10);
  const jrcNum = jrcScalar.status === 'VALID' ? jrcScalar.value : null;

  const isLegacyOutOfTableJrc =
    jrcState.status === 'OPTIONS' && jrcNum !== null && !jrcState.allowed.includes(jrcNum);

  const jrcDisplayValue =
    jrcScalar.status === 'NO_DATA'
      ? 'S/I (-1)'
      : jrcScalar.status === 'VALID' && jrcScalar.value !== null
        ? String(jrcScalar.value)
        : jrcState.status === 'LOCKED_NO_RUG'
          ? 'Elige Rug.'
          : 'Elegir';

  return (
    <div className={`lgg-subblock-surface rounded-xl border p-2.5 space-y-2.5 ${disabled ? 'opacity-65' : ''}`}>
      <div className="space-y-1.5">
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

        <div id={rugId} tabIndex={-1} className="flex flex-wrap items-center gap-1.5 focus:outline-none">
          <div className="grid grid-cols-3 gap-1.5 w-full sm:w-auto sm:flex-1 min-w-0">
            {RUGOSITY_GROUPS.map((grp) => (
              <div
                key={grp.label}
                className="lgg-item-surface rounded-lg border p-1 flex flex-col gap-1 min-w-0"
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
                        disabled={disabled}
                        onClick={() => {
                          if (active) return;
                          onSelectRugosity(n);
                        }}
                        aria-pressed={active}
                        title={`${n} · ${ROUGHNESS_LABELS[n]}`}
                        className={`py-1 rounded-md border text-xs font-black transition-all active:scale-95 ${
                          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                        } ${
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
            disabled={disabled}
            onClick={() => onSelectRugosity(rugState.status === 'NO_DATA' ? '' : -1)}
            title="Sin información (-1) para Rugosidad y JRC10"
          />
        </div>

        {rugAlert && <p className="text-xs font-semibold text-red-500">{rugAlert}</p>}
      </div>

      <div className="space-y-1.5 border-t border-navy-800/70 pt-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={jrcId}
            className="text-xs font-bold text-slate-400 uppercase tracking-wider inline-flex items-center gap-1"
          >
            <span>JRC10</span>
            {jrcState.status === 'LOCKED_NO_RUG' && (
              <Lock size={11} className="text-slate-400 shrink-0" />
            )}
          </label>
          <span className="text-xs font-semibold text-slate-400 truncate">
            {jrcState.status === 'LOCKED_NO_RUG'
              ? 'Requiere elegir Rugosidad'
              : jrcState.status === 'ONLY_SI'
                ? 'Bloqueado en S/I (-1)'
                : 'Opciones permitidas ISRM'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            id={jrcId}
            type="text"
            readOnly
            tabIndex={-1}
            disabled={jrcState.status === 'LOCKED_NO_RUG' && jrcScalar.status === 'EMPTY'}
            value={jrcDisplayValue}
            aria-readonly="true"
            onWheel={(e) => e.currentTarget.blur()}
            title="Valor de JRC10 controlado exclusivamente mediante los botones según Rugosidad ISRM"
            className={`w-[116px] h-[34px] shrink-0 rounded-lg border-[1.5px] border-dashed px-2 font-mono text-sm font-black text-center tabular-nums focus:outline-none cursor-default ${
              jrcAlert || isLegacyOutOfTableJrc ? 'lgg-computed-red' : 'lgg-computed-emerald'
            } ${jrcState.status === 'LOCKED_NO_RUG' && jrcScalar.status === 'EMPTY' ? 'opacity-60' : ''}`}
          />

          {jrcState.status === 'OPTIONS' && (
            <div className="flex flex-wrap items-center gap-1.5 flex-1">
              {jrcState.allowed.map((opt) => {
                const active = jrcNum === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      if (active) return;
                      onSelectJrc(opt);
                    }}
                    aria-pressed={active}
                    className={`px-3 h-[34px] rounded-lg border text-xs font-black tabular-nums transition-all active:scale-95 ${
                      disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                    } ${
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
              disabled={disabled}
              onClick={() => onSelectJrc(jrcScalar.status === 'NO_DATA' ? '' : -1)}
              title="Rugosidad en S/I permite únicamente JRC10 = -1"
            />
          )}
        </div>

        {isLegacyOutOfTableJrc && (
          <p className="text-xs font-semibold text-amber-500">
            Valor heredado ({jrcNum}) fuera de tabla. Elige una opción válida para corregir.
          </p>
        )}
        {jrcAlert && <p className="text-xs font-semibold text-red-500">{jrcAlert}</p>}
      </div>
    </div>
  );
}

export interface FillingSelectorsProps {
  rel1Id: string;
  rel2Id: string;
  relleno1: unknown;
  relleno2: unknown;
  onChangeRel1: (nextVal: string) => void;
  onChangeRel2: (nextVal: string) => void;
  disabled?: boolean;
  rel1Alert?: string | null;
  rel2Alert?: string | null;
  inlineNotice?: string | null;
  extraRightSlot?: ReactNode;
}

export function FillingSelectors({
  rel1Id,
  rel2Id,
  relleno1,
  relleno2,
  onChangeRel1,
  onChangeRel2,
  disabled = false,
  rel1Alert,
  rel2Alert,
  inlineNotice,
}: FillingSelectorsProps) {
  const rel1Raw = String(relleno1 ?? '').trim();
  const rel2Raw = String(relleno2 ?? '').trim();
  const rel2Avail = getFilling2Availability(relleno1);

  return (
    <>
      <div className="space-y-1 min-w-0">
        <div className="min-h-[22px] flex items-center justify-between gap-1">
          <label
            htmlFor={rel1Id}
            className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate"
          >
            Relleno 1
          </label>
          <SiButton
            size="xs"
            active={rel1Raw === '-1'}
            disabled={disabled}
            onClick={() => onChangeRel1(rel1Raw === '-1' ? '' : '-1')}
            title="Sin información (-1) para Relleno 1 y Relleno 2"
          />
        </div>
        <div
          className={`lgg-input-surface flex items-stretch rounded-lg border overflow-hidden h-[34px] ${
            rel1Alert
              ? 'border-red-500/80 ring-1 ring-red-500/25'
              : 'focus-within:border-emerald-500'
          }`}
        >
          <span
            className="w-2.5 shrink-0 border-r border-navy-800"
            style={{ backgroundColor: getFillingSwatchColor(rel1Raw) }}
            aria-hidden="true"
          />
          <select
            id={rel1Id}
            value={rel1Raw}
            disabled={disabled}
            onChange={(e) => onChangeRel1(e.target.value)}
            aria-invalid={Boolean(rel1Alert)}
            className={`lgg-transparent-select w-full bg-transparent px-2 py-1 text-xs font-bold text-slate-100 focus:outline-none ${
              disabled ? 'cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <option value="">— Seleccionar —</option>
            {rel1Raw === '-1' && <option value="-1">S/I (-1)</option>}
            {rel1Raw && rel1Raw !== '-1' && !RELLENO1_CODES.includes(rel1Raw) && (
              <option value={rel1Raw}>{rel1Raw}</option>
            )}
            <optgroup label="Blandos (Clase 1)">
              {REL1_GROUPS.soft.map((code) => (
                <option key={code} value={code}>
                  {code} · {RELLENO_CATALOG[code]?.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Duros (Clase 2)">
              {REL1_GROUPS.hard.map((code) => (
                <option key={code} value={code}>
                  {code} · {RELLENO_CATALOG[code]?.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Sin relleno (Clase 3)">
              {REL1_GROUPS.clean.map((code) => (
                <option key={code} value={code}>
                  {code} · {RELLENO_CATALOG[code]?.name}
                </option>
              ))}
            </optgroup>
            {REL1_GROUPS.other.length > 0 && (
              <optgroup label="Otros">
                {REL1_GROUPS.other.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
        {rel1Alert && <p className="text-xs font-semibold text-red-500">{rel1Alert}</p>}
      </div>

      <div className={`space-y-1 min-w-0 ${rel2Avail.lockedToSi || disabled ? 'opacity-65' : ''}`}>
        <div className="min-h-[22px] flex items-center justify-between gap-1">
          <label
            htmlFor={rel2Id}
            className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate"
          >
            Relleno 2
          </label>
          <SiButton
            size="xs"
            active={rel2Raw === '-1'}
            disabled={disabled || (!rel1Raw && rel2Raw !== '-1')}
            onClick={() => onChangeRel2(rel2Raw === '-1' ? '' : '-1')}
            title="Sin información (-1) para Relleno 2"
          />
        </div>
        <div
          className={`lgg-input-surface flex items-stretch rounded-lg border overflow-hidden h-[34px] ${
            rel2Alert
              ? 'border-red-500/80 ring-1 ring-red-500/25'
              : 'focus-within:border-emerald-500'
          }`}
        >
          <span
            className="w-2.5 shrink-0 border-r border-navy-800"
            style={{ backgroundColor: getFillingSwatchColor(rel2Raw) }}
            aria-hidden="true"
          />
          <select
            id={rel2Id}
            value={rel2Raw}
            disabled={disabled || rel2Avail.lockedToSi}
            onChange={(e) => onChangeRel2(e.target.value)}
            aria-invalid={Boolean(rel2Alert)}
            title={
              rel2Avail.lockedToSi
                ? rel1Raw.toLowerCase() === 'cwf'
                  ? 'Bloqueado en S/I (-1) porque Relleno 1 es cwf'
                  : 'Define Relleno 1 primero'
                : 'Relleno secundario (distinto a Relleno 1 y sin cwf)'
            }
            className={`lgg-transparent-select w-full bg-transparent px-2 py-1 text-xs font-bold text-slate-100 focus:outline-none ${
              disabled || rel2Avail.lockedToSi ? 'cursor-not-allowed' : 'cursor-pointer'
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
              {REL2_GROUPS.soft.map((code) => {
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
              {REL2_GROUPS.hard.map((code) => {
                const isDup = rel2Avail.blockedCode === code.toUpperCase();
                return (
                  <option key={code} value={code} disabled={isDup}>
                    {code} · {RELLENO_CATALOG[code]?.name}
                    {isDup ? ' (en Rel. 1)' : ''}
                  </option>
                );
              })}
            </optgroup>
            {REL2_GROUPS.other.length > 0 && (
              <optgroup label="Otros">
                {REL2_GROUPS.other.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
        {rel2Alert && <p className="text-xs font-semibold text-red-500">{rel2Alert}</p>}
      </div>
      {inlineNotice && (
        <p className="col-span-2 flex items-start gap-1.5 text-xs font-semibold text-amber-500">
          <AlertTriangle size={13} className="shrink-0 mt-0.5" />
          <span>{inlineNotice}</span>
        </p>
      )}
    </>
  );
}
