import { Mountain } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import {
  LITHOLOGY_GROUP_COLORS,
  normalizeLithologyGroup,
  resolveLithologyStyleEntry,
} from '../../../utils/catalogData';
import { getProjectLithologyOptions, resolveLithologyDerived } from '../lggUiHelpers';
import { StrengthIsrmSelector } from '../../shared/interactive/IsrmControls';
import { ComputedField, SectionCard, SubBlockHeader } from '../../shared/interactive/stationUi';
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
  const resCompat = getResWeatheringCompat(corrida.resistencia, corrida.intemperismo);

  const lito1Alerts = getFieldAlerts(runAlerts, 'lito1');
  const lito2Alerts = getFieldAlerts(runAlerts, 'lito2');
  const lito3Alerts = getFieldAlerts(runAlerts, 'lito3');
  const resAlerts = getFieldAlerts(runAlerts, 'resistencia');
  const resAlertMessage =
    resAlerts[0]?.message ||
    (resCompat && resCompat !== 'VALIDO'
      ? `Combinación ${resCode} × ${corrida.intemperismo}: ${resCompat} en matriz ISRM.`
      : null);
  const resAlertTone: 'error' | 'warning' =
    resAlerts.length > 0 || resCompat === 'ALERTA' ? 'error' : 'warning';

  return (
    <SectionCard
      accent="amber"
      icon={<Mountain size={18} />}
      title="2. Litología y Resistencia"
      subtitle="Clasificación de litología de roca y grado de resistencia ISRM"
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
            <SubBlockHeader title="Resistencia ISRM (R0–R6)" />

            <StrengthIsrmSelector
              id="lgg-station-field-resistencia"
              value={resCode}
              onChange={(next) => onChangeField('resistencia', next)}
              alertMessage={resAlertMessage}
              alertTone={resAlertTone}
            />
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
