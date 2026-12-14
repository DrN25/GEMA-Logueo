import { Check, Compass, Shapes } from 'lucide-react';
import type { ValidationAlert } from '../../../types/validation';
import { parseScalarState } from '../../../utils/numericCell';
import PolicyNumericField from '../../shared/interactive/PolicyNumericField';
import { SectionCard, SiButton, SubBlockHeader } from '../../shared/interactive/stationUi';
import {
  EST_FORMA_OPTIONS,
  type EstCorridaLike,
} from '../estUiHelpers';
import type { Discontinuidad } from '../structuralColumns';
import {
  getAllowedFormaState,
  getEstFieldAlerts,
  resolveDynamicEstFieldBounds,
} from './estInteractiveHelpers';
import EstOrientationDiagram from './EstOrientationDiagram';

interface EstOrientationSectionProps {
  disc: Discontinuidad;
  matchedRun?: EstCorridaLike | null;
  estAlerts: ValidationAlert[];
  darkMode?: boolean;
  onChangeField: (field: keyof Discontinuidad, value: any) => void;
}

const FORMA_SHORT_LABELS: Record<number, { code: string; name: string; detail: string }> = {
  1: { code: '1', name: 'Plano', detail: '1: Plano · Superficie continua recta' },
  2: { code: '2', name: 'Curva', detail: '2: Curva · Curvatura amplia y suave' },
  3: { code: '3', name: 'Ondulada', detail: '3: Ondulada · Ondulaciones medianas' },
  4: { code: '4', name: 'Escalonada', detail: '4: Escalonada · Escalones o rebabas' },
  5: { code: '5', name: 'Ambos (1–4)', detail: '5: Combinación de formas (1–4)' },
  6: { code: '6', name: 'Irregular', detail: '6: Irregular · Escalones marcados y rugosos' },
};

const FORMA_NUMERIC_CODES = EST_FORMA_OPTIONS.filter(
  (x): x is number => typeof x === 'number' && x >= 1 && x <= 6
);

export default function EstOrientationSection({
  disc,
  matchedRun,
  estAlerts,
  darkMode = true,
  onChangeField,
}: EstOrientationSectionProps) {
  const alfaBounds = resolveDynamicEstFieldBounds('alfa', disc, matchedRun);
  const betaBounds = resolveDynamicEstFieldBounds('beta', disc, matchedRun);
  const dipBounds = resolveDynamicEstFieldBounds('dip', disc, matchedRun);
  const azimuthBounds = resolveDynamicEstFieldBounds('azimuth', disc, matchedRun);

  const formaSt = parseScalarState(disc.forma);
  const formaVal = formaSt.status === 'VALID' ? formaSt.value : null;
  const formaCompat = getAllowedFormaState(disc.rugosidad);
  const formaAlerts = getEstFieldAlerts(estAlerts, 'forma');

  const formaSummaryText =
    formaSt.status === 'NO_DATA'
      ? 'S/D (-1) · Sin dato de forma geométrica'
      : formaVal !== null && FORMA_SHORT_LABELS[formaVal]
        ? FORMA_SHORT_LABELS[formaVal].detail
        : formaCompat.status === 'OPTIONS'
          ? `Sugerida por Rugosidad (${disc.rugosidad}): Forma ${formaCompat.allowed.join(' o ')}`
          : formaCompat.status === 'ONLY_SI'
            ? 'Rugosidad en S/I (-1) sugiere marcar S/I'
            : 'Selecciona perfil de pared (1–6) o S/I';

  const isFormaCompatible =
    formaVal === null ||
    formaCompat.status !== 'OPTIONS' ||
    formaCompat.allowed.includes(formaVal);

  const formaSummaryCls =
    formaAlerts.length > 0 || !isFormaCompatible
      ? 'lgg-computed-red'
      : formaSt.status === 'NO_DATA'
        ? 'lgg-computed-slate'
        : formaVal !== null
          ? 'lgg-computed-amber'
          : 'lgg-item-surface text-slate-400 border-navy-800';

  return (
    <SectionCard
      accent="amber"
      icon={<Compass size={18} />}
      title="3. Orientación, Ángulos y Forma"
      subtitle="Mediciones α / β en testigo, orientación estructural y geometría de pared"
      badge="ORIENTACIÓN"
      ariaLabel="Sección 3: Orientación, Ángulos y Forma"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
        {/* Sub-columna Izquierda (6 cols): Alfa, Beta, Dip, Azimuth + Diagrama interactivo α/β */}
        <div className="xl:col-span-6 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-start gap-2">
            <SubBlockHeader title="Ángulos Medidos y Orientados" />

            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_152px] gap-2.5 items-stretch">
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 items-start">
                <PolicyNumericField
                  id="est-station-field-alfa"
                  policyModule="est"
                  field="alfa"
                  label="Alfa"
                  unit="°"
                  value={disc.alfa}
                  step={1}
                  compact
                  showStepper
                  dynamicMin={alfaBounds.min}
                  dynamicMax={alfaBounds.max}
                  lockedValue={alfaBounds.lockedValue}
                  lockReason={alfaBounds.lockReason}
                  fixValue={alfaBounds.fixValue}
                  fixLabel={alfaBounds.fixLabel}
                  alerts={getEstFieldAlerts(estAlerts, 'alfa')}
                  onCommit={(v) => onChangeField('alfa', v)}
                />

                <PolicyNumericField
                  id="est-station-field-beta"
                  policyModule="est"
                  field="beta"
                  label="Beta"
                  unit="°"
                  value={disc.beta}
                  step={5}
                  compact
                  showStepper
                  dynamicMin={betaBounds.min}
                  dynamicMax={betaBounds.max}
                  lockedValue={betaBounds.lockedValue}
                  lockReason={betaBounds.lockReason}
                  fixValue={betaBounds.fixValue}
                  fixLabel={betaBounds.fixLabel}
                  helperText={betaBounds.helperText}
                  alerts={getEstFieldAlerts(estAlerts, 'beta')}
                  onCommit={(v) => onChangeField('beta', v)}
                />

                <PolicyNumericField
                  id="est-station-field-dip"
                  policyModule="est"
                  field="dip"
                  label="Dip"
                  unit="°"
                  value={disc.dip ?? ''}
                  step={1}
                  compact
                  showStepper
                  disabled={dipBounds.disabled}
                  disabledReason={dipBounds.disabledReason}
                  fixValue={dipBounds.fixValue}
                  fixLabel={dipBounds.fixLabel}
                  helperText={dipBounds.helperText}
                  dynamicMin={dipBounds.min}
                  dynamicMax={dipBounds.max}
                  alerts={getEstFieldAlerts(estAlerts, 'dip')}
                  onCommit={(v) => onChangeField('dip', v)}
                />

                <PolicyNumericField
                  id="est-station-field-azimuth"
                  policyModule="est"
                  field="azimuth"
                  label="Azimuth"
                  unit="°"
                  value={disc.azimuth ?? ''}
                  step={5}
                  compact
                  showStepper
                  disabled={azimuthBounds.disabled}
                  disabledReason={azimuthBounds.disabledReason}
                  fixValue={azimuthBounds.fixValue}
                  fixLabel={azimuthBounds.fixLabel}
                  helperText={azimuthBounds.helperText}
                  dynamicMin={azimuthBounds.min}
                  dynamicMax={azimuthBounds.max}
                  alerts={getEstFieldAlerts(estAlerts, 'azimuth')}
                  onCommit={(v) => onChangeField('azimuth', v)}
                />
              </div>

              <EstOrientationDiagram
                disc={disc}
                matchedRun={matchedRun}
                estAlerts={estAlerts}
                darkMode={darkMode}
                onChangeField={onChangeField}
              />
            </div>
          </div>
        </div>

        {/* Sub-columna Derecha (6 cols): Forma de Estructura (1–6 + S/I) + Compatibilidad */}
        <div className="xl:col-span-6 xl:border-l xl:border-navy-800/80 xl:pl-4 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-2.5">
            <SubBlockHeader
              title="Forma de Estructura (1–6)"
              right={
                formaSt.status === 'NO_DATA' ? (
                  <span className="text-xs font-bold text-slate-400">S/D (-1)</span>
                ) : formaCompat.status === 'OPTIONS' ? (
                  <span className="text-xs font-bold text-emerald-400">
                    Sugerida (Rug. {disc.rugosidad}): {formaCompat.allowed.join(', ')}
                  </span>
                ) : formaCompat.status === 'ONLY_SI' ? (
                  <span className="text-xs font-bold text-slate-400">
                    Rugosidad en S/I sugiere S/D (-1)
                  </span>
                ) : null
              }
            />

            <div
              id="est-station-field-forma"
              tabIndex={-1}
              className="flex flex-wrap items-center gap-2 focus:outline-none"
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 w-full sm:w-auto sm:flex-1 min-w-0">
                {FORMA_NUMERIC_CODES.map((code) => {
                  const active = formaVal === code;
                  const meta = FORMA_SHORT_LABELS[code];
                  const isSuggested =
                    formaCompat.status === 'OPTIONS' && formaCompat.allowed.includes(code);
                  const isBlocked =
                    !active &&
                    (formaCompat.status === 'ONLY_SI' ||
                      (formaCompat.status === 'OPTIONS' && !formaCompat.allowed.includes(code)));
                  return (
                    <button
                      key={code}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => {
                        if (active) return;
                        onChangeField('forma', code);
                      }}
                      aria-pressed={active}
                      title={
                        isBlocked
                          ? formaCompat.status === 'ONLY_SI'
                            ? 'Rugosidad en S/I (-1) requiere Forma S/I (-1)'
                            : `Incompatible con Rugosidad ${disc.rugosidad} (sugerida: ${formaCompat.allowed.join(', ')})`
                          : `${meta.code} - ${meta.name}`
                      }
                      className={`h-[36px] px-2.5 rounded-lg border text-xs font-bold transition-all active:scale-95 flex items-center justify-between gap-1.5 ${
                        isBlocked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                      } ${
                        active
                          ? 'bg-amber-700 text-white border-amber-600 shadow-sm'
                          : isSuggested
                            ? 'lgg-toggle-idle border-emerald-500/60 hover:border-emerald-400'
                            : 'lgg-toggle-idle hover:border-amber-500/50'
                      }`}
                    >
                      <span className="truncate">
                        <strong className="font-black">{meta.code}</strong> · {meta.name}
                      </span>
                      {isSuggested && !active && (
                        <Check size={12} className="text-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:block w-px h-9 bg-navy-800 shrink-0" aria-hidden="true" />

              <SiButton
                active={formaSt.status === 'NO_DATA'}
                disabled={formaCompat.status === 'OPTIONS' && formaSt.status !== 'NO_DATA'}
                onClick={() => onChangeField('forma', formaSt.status === 'NO_DATA' ? '' : -1)}
                title={
                  formaCompat.status === 'OPTIONS'
                    ? `Rugosidad ${disc.rugosidad} espera Forma ${formaCompat.allowed.join(' o ')}`
                    : 'Sin dato (-1) para Forma'
                }
              />
            </div>

            <div className="space-y-1">
              <div
                aria-live="polite"
                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2.5 flex items-center justify-between gap-2 transition-colors ${formaSummaryCls}`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Shapes size={14} className="shrink-0" aria-hidden="true" />
                  <span className="text-xs font-black truncate">{formaSummaryText}</span>
                </span>
                {!isFormaCompatible && formaCompat.allowed.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeField('forma', formaCompat.allowed[0])}
                    className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-black shrink-0 cursor-pointer"
                  >
                    Fijar {formaCompat.allowed[0]}
                  </button>
                )}
              </div>
              {formaAlerts[0] && (
                <p className="text-xs font-semibold text-red-500">{formaAlerts[0].message}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
