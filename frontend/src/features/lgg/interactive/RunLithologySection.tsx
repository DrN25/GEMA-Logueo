import {
  Mountain,
  AlertTriangle,
  CheckCircle2,
  Hammer,
  ShieldAlert,
  ShieldCheck,
  Pickaxe,
  CircleDashed,
} from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import {
  LITHOLOGY_GROUP_COLORS,
  STRENGTH_CATALOG,
  normalizeLithologyGroup,
  resolveLithologyStyleEntry,
} from '../../../utils/catalogData';
import {
  SSOT_RESISTENCIA_OPTIONS,
  getProjectLithologyOptions,
  resolveLithologyDerived,
} from '../lggUiHelpers';
import { ComputedField, SectionCard, SiButton, SubBlockHeader } from './stationUi';
import {
  getContrastTextForHex,
  getFieldAlerts,
  getResWeatheringCompat,
  hexToRgba,
} from './interactiveHelpers';

interface RunLithologySectionProps {
  corrida: Corrida;
  proyecto?: string;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
}

const STRENGTH_CODES = SSOT_RESISTENCIA_OPTIONS.filter((c) => c !== '-1');

const STRENGTH_ACTIVE_CLASS: Record<string, string> = {
  R0: 'bg-red-600 text-white border-red-500 shadow-sm',
  R1: 'bg-red-600 text-white border-red-500 shadow-sm',
  R2: 'bg-orange-600 text-white border-orange-500 shadow-sm',
  R3: 'bg-amber-600 text-white border-amber-500 shadow-sm',
  R4: 'bg-lime-600 text-white border-lime-500 shadow-sm',
  R5: 'bg-emerald-600 text-white border-emerald-500 shadow-sm',
  R6: 'bg-emerald-700 text-white border-emerald-600 shadow-sm',
};

const STRENGTH_IDLE_INDICATOR: Record<string, string> = {
  R0: '#ef4444',
  R1: '#f87171',
  R2: '#fb923c',
  R3: '#f59e0b',
  R4: '#84cc16',
  R5: '#10b981',
  R6: '#059669',
};

function getStrengthComputedVisual(resCode: string) {
  if (resCode === 'R0' || resCode === 'R1') {
    return { surfaceCls: 'lgg-computed-red', Icon: ShieldAlert };
  }
  if (resCode === 'R2') {
    return { surfaceCls: 'lgg-computed-orange', Icon: Hammer };
  }
  if (resCode === 'R3') {
    return { surfaceCls: 'lgg-computed-amber', Icon: Hammer };
  }
  if (resCode === 'R4' || resCode === 'R5' || resCode === 'R6') {
    return { surfaceCls: 'lgg-computed-emerald', Icon: ShieldCheck };
  }
  if (resCode === '-1') {
    return { surfaceCls: 'lgg-computed-slate', Icon: CircleDashed };
  }
  return { surfaceCls: 'lgg-item-surface text-slate-400 border-navy-800', Icon: Pickaxe };
}

export default function RunLithologySection({
  corrida,
  proyecto,
  runAlerts,
  onChangeField,
}: RunLithologySectionProps) {
  const { lito1Options, lito2Options, lito3Options } = getProjectLithologyOptions(
    proyecto,
    corrida.lito1,
    corrida.lito2
  );

  const l1Clean = String(corrida.lito1 ?? '').trim();
  const l2Clean = String(corrida.lito2 ?? '').trim();
  const l3Clean = String(corrida.lito3 ?? '').trim();

  const l1List = l1Clean && !lito1Options.includes(l1Clean) ? [l1Clean, ...lito1Options] : lito1Options;
  const l2List = l2Clean && !lito2Options.includes(l2Clean) ? [l2Clean, ...lito2Options] : lito2Options;
  const l3List = l3Clean && !lito3Options.includes(l3Clean) ? [l3Clean, ...lito3Options] : lito3Options;

  const isLito2Disabled = (!l1Clean || l1Clean === '-1') && !l2Clean;
  const isLito3Disabled =
    (!l1Clean || l1Clean === '-1' || !l2Clean || l2Clean === '-1') && !l3Clean;

  const derived = resolveLithologyDerived(corrida.lito1, corrida.lito2, corrida.lito3, proyecto);
  const groupKey = normalizeLithologyGroup(derived.grupo);
  const hasGroupColor = derived.grupo !== '—' && groupKey !== 'DESCONOCIDO';
  const groupPalette = LITHOLOGY_GROUP_COLORS[groupKey];
  const lito1Style = resolveLithologyStyleEntry(corrida.lito1, proyecto);
  const tintHex = hasGroupColor ? groupPalette.bg : lito1Style?.bg || null;

  const groupContrastText = hasGroupColor ? getContrastTextForHex(groupPalette.bg) : undefined;
  const groupBoxStyle = hasGroupColor
    ? {
        backgroundColor: groupPalette.bg,
        borderColor: groupPalette.solid,
        borderStyle: 'solid' as const,
      }
    : undefined;
  const groupTextStyle = hasGroupColor ? { color: groupContrastText } : undefined;

  const resCode = String(corrida.resistencia ?? '').trim().toUpperCase();
  const resInfo = STRENGTH_CATALOG[resCode];
  const resCompat = getResWeatheringCompat(corrida.resistencia, corrida.intemperismo);
  const strengthVisual = getStrengthComputedVisual(resCode);
  const StrengthIcon = strengthVisual.Icon;

  const lito1Alerts = getFieldAlerts(runAlerts, 'lito1');
  const lito2Alerts = getFieldAlerts(runAlerts, 'lito2');
  const lito3Alerts = getFieldAlerts(runAlerts, 'lito3');
  const resAlerts = getFieldAlerts(runAlerts, 'resistencia');

  const strengthDescription =
    resCode === '-1'
      ? 'S/I (-1) · Sin información registrada'
      : resInfo
        ? `${resCode}: ${resInfo.desc}`
        : 'Selecciona grado ISRM (R0–R6) o S/I';

  return (
    <SectionCard
      accent="amber"
      icon={<Mountain size={18} />}
      title="2. Litología y Resistencia"
      subtitle="Clasificación petrográfica GEMA y competencia ISRM"
      badge={hasGroupColor ? derived.grupo : 'LITOLOGÍA'}
      ariaLabel="Sección 2: Litología y Resistencia ISRM"
      customStyle={
        tintHex
          ? {
              backgroundColor: hexToRgba(tintHex, 0.08),
              borderLeftColor: tintHex,
            }
          : undefined
      }
      iconStyle={
        hasGroupColor
          ? {
              backgroundColor: groupPalette.bg,
              borderColor: groupPalette.solid,
              color: groupContrastText,
            }
          : undefined
      }
      badgeStyle={
        hasGroupColor
          ? {
              backgroundColor: groupPalette.bg,
              borderColor: groupPalette.solid,
              color: groupContrastText,
            }
          : undefined
      }
    >
      {/* Split interno estilo Mapeo: Izquierda Lito 1-3 + Grupo/K | Derecha Resistencia ISRM */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        {/* Sub-columna Izquierda (6 cols): Litologías + Grupo y Factor K */}
        <div className="xl:col-span-6 min-w-0">
          <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-2.5">
            <SubBlockHeader title="Clasificación Litológica" />
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    key: 'lito1' as const,
                    label: 'Lito 1',
                    val: l1Clean,
                    opts: l1List,
                    alerts: lito1Alerts,
                    disabled: false,
                    disabledTitle: '',
                  },
                  {
                    key: 'lito2' as const,
                    label: 'Lito 2',
                    val: l2Clean,
                    opts: l2List,
                    alerts: lito2Alerts,
                    disabled: isLito2Disabled,
                    disabledTitle: 'Selecciona Lito 1 primero',
                  },
                  {
                    key: 'lito3' as const,
                    label: 'Lito 3',
                    val: l3Clean,
                    opts: l3List,
                    alerts: lito3Alerts,
                    disabled: isLito3Disabled,
                    disabledTitle: 'Selecciona Lito 1 y Lito 2 primero',
                  },
                ] as const
              ).map((item) => {
                const style = resolveLithologyStyleEntry(item.val, proyecto);
                const hasErr = item.alerts.length > 0;
                return (
                  <div
                    key={item.key}
                    className={`space-y-1 min-w-0 ${item.disabled ? 'opacity-55' : ''}`}
                    title={item.disabled ? item.disabledTitle : style?.name || item.label}
                  >
                    <label
                      htmlFor={`lgg-station-field-${item.key}`}
                      className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center truncate"
                    >
                      {item.label}
                    </label>
                    <div
                      className={`lgg-input-surface flex items-stretch rounded-lg border overflow-hidden transition-colors h-[34px] ${
                        hasErr
                          ? 'border-red-500/80 ring-1 ring-red-500/25'
                          : 'focus-within:border-amber-500'
                      }`}
                    >
                      <span
                        className="w-2.5 shrink-0 border-r border-navy-800 transition-colors"
                        style={{ backgroundColor: style?.bg || '#64748b' }}
                        aria-hidden="true"
                      />
                      <select
                        id={`lgg-station-field-${item.key}`}
                        value={item.val}
                        disabled={item.disabled}
                        onChange={(e) => onChangeField(item.key, e.target.value)}
                        aria-invalid={hasErr}
                        className={`lgg-transparent-select w-full bg-transparent px-2 py-1 text-xs font-black text-slate-100 focus:outline-none ${
                          item.disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                        }`}
                      >
                        <option value="">{item.disabled ? 'Bloq.' : '—'}</option>
                        {item.opts.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    {hasErr && (
                      <p className="text-xs font-semibold text-red-500 leading-snug">
                        {item.alerts[0].message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ComputedField
                compact
                accent="amber"
                label="Grupo Litológico"
                value={derived.grupo}
                boxStyle={groupBoxStyle}
                textStyle={groupTextStyle}
                title={`Grupo petrográfico oficial: ${derived.grupo}`}
              />

              <ComputedField
                compact
                accent="amber"
                label={`Factor K${proyecto ? ` (${proyecto})` : ''}`}
                value={derived.factorKDisplay}
                boxStyle={groupBoxStyle}
                textStyle={groupTextStyle}
                title="Factor K heredado según combinación Lito 1/2/3 y proyecto"
              />
            </div>
          </div>
        </div>

        {/* Sub-columna Derecha (6 cols): Resistencia ISRM R0-R6 + Descripción autocompletada */}
        <div className="xl:col-span-6 xl:border-l xl:border-navy-800/80 xl:pl-4 min-w-0">
          <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-2.5">
            <SubBlockHeader
              title="Resistencia ISRM (R0–R6)"
              right={
                resCompat ? (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      resCompat === 'ALERTA'
                        ? 'text-red-500'
                        : resCompat === 'ADVERTENCIA'
                          ? 'text-amber-500'
                          : 'text-emerald-400'
                    }`}
                  >
                    {resCompat === 'VALIDO' ? (
                      <CheckCircle2 size={12} />
                    ) : (
                      <AlertTriangle size={12} />
                    )}
                    <span>
                      R×W: {resCompat}
                    </span>
                  </span>
                ) : null
              }
            />

            {/* Fila 1: selector de grado R0-R6 + S/I alineado al bloque Litología */}
            <div className="space-y-1">
              <span className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center">
                Grado de Competencia
              </span>
              <div
                id="lgg-station-field-resistencia"
                tabIndex={-1}
                className="flex flex-wrap items-center gap-2 focus:outline-none"
              >
                <div className="grid grid-cols-7 gap-1 flex-1 min-w-[230px]">
                  {STRENGTH_CODES.map((code) => {
                    const active = resCode === code;
                    const activeClass =
                      STRENGTH_ACTIVE_CLASS[code] || 'bg-amber-600 text-white border-amber-500';
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onChangeField('resistencia', active ? '' : code)}
                        aria-pressed={active}
                        title={`${code} · ${STRENGTH_CATALOG[code]?.desc || code}`}
                        style={
                          active
                            ? undefined
                            : { borderBottomColor: STRENGTH_IDLE_INDICATOR[code], borderBottomWidth: '3px' }
                        }
                        className={`h-[34px] px-1 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                          active ? activeClass : 'lgg-toggle-idle hover:brightness-110'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>

                <div className="hidden sm:block w-px h-7 bg-navy-800 shrink-0" aria-hidden="true" />

                <SiButton
                  active={resCode === '-1'}
                  onClick={() => onChangeField('resistencia', resCode === '-1' ? '' : '-1')}
                  title="Sin información (-1) para resistencia ISRM"
                />
              </div>
            </div>

            {/* Fila 2: Descripción autocompletada estilizada con icono vectorial */}
            <div className="space-y-1">
              <span className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between gap-2">
                <span>Clasificación ISRM</span>
              </span>
              <div
                aria-live="polite"
                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2.5 flex items-center gap-2 transition-colors ${strengthVisual.surfaceCls}`}
              >
                <StrengthIcon size={15} className="shrink-0" aria-hidden="true" />
                <span className="text-xs font-black truncate">{strengthDescription}</span>
              </div>
            </div>

            {(resAlerts.length > 0 || (resCompat && resCompat !== 'VALIDO')) && (
              <p
                className={`flex items-start gap-1.5 text-xs font-semibold ${
                  resAlerts.length > 0 || resCompat === 'ALERTA' ? 'text-red-500' : 'text-amber-500'
                }`}
              >
                <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                <span>
                  {resAlerts[0]?.message ||
                    `Combinación ${resCode} × ${corrida.intemperismo}: ${resCompat} en matriz ISRM.`}
                </span>
              </p>
            )}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
