import { GitFork, Wand2, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { parseScalarState } from '../../../utils/numericCell';
import { STRUCTURE_CATALOG } from '../../../utils/catalogData';
import { SSOT_TIPO_EST1_OPTIONS, SSOT_TIPO_EST2_OPTIONS } from '../lggUiHelpers';
import { FormulaTooltipTrigger } from '../../../components/common/FormulaTooltip';
import PolicyNumericField from '../../shared/interactive/PolicyNumericField';
import { ComputedField, SectionCard, SiButton, SubBlockHeader } from '../../shared/interactive/stationUi';
import {
  STRUCTURE_VISUAL_META,
  getFieldAlerts,
  getStructure2Availability,
  resolveDynamicLggFieldBounds,
} from './interactiveHelpers';

interface RunStructureSectionProps {
  corrida: Corrida;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
  onPatchFields?: (patch: Partial<Corrida>) => void;
}

const EST1_VALID_CODES = SSOT_TIPO_EST1_OPTIONS.filter((c) => c !== '-1');
const EST2_VALID_CODES = SSOT_TIPO_EST2_OPTIONS.filter((c) => c !== '-1');

export default function RunStructureSection({
  corrida,
  runAlerts,
  onChangeField,
  onPatchFields,
}: RunStructureSectionProps) {
  const applyPatch = (patch: Partial<Corrida>) => {
    if (onPatchFields) {
      onPatchFields(patch);
      return;
    }
    (Object.entries(patch) as [keyof Corrida, any][]).forEach(([k, v]) => {
      onChangeField(k, v);
    });
  };

  const b30 = parseScalarState(corrida.frac_buz30);
  const b60 = parseScalarState(corrida.frac_buz60);
  const b90 = parseScalarState(corrida.frac_buz90);
  const fn = parseScalarState(corrida.frac_nat);

  const canSumBuz =
    b30.status === 'VALID' &&
    b60.status === 'VALID' &&
    b90.status === 'VALID' &&
    b30.value !== null &&
    b60.value !== null &&
    b90.value !== null;

  const buzSum = canSumBuz ? b30.value! + b60.value! + b90.value! : null;
  const fracNatValid = fn.status === 'VALID' && fn.value !== null ? fn.value : null;
  const fracMismatch = buzSum !== null && fracNatValid !== null && buzSum !== fracNatValid;

  const est1Alerts = getFieldAlerts(runAlerts, 'tipo_est1');
  const est2Alerts = getFieldAlerts(runAlerts, 'tipo_est2');
  const est1Val = String(corrida.tipo_est1 || '').trim();
  const est1Upper = est1Val.toUpperCase();
  const est2Val = String(corrida.tipo_est2 || '').trim();
  const est2Upper = est2Val.toUpperCase();

  const est2Avail = getStructure2Availability(corrida.tipo_est1);

  const fracNatBounds = resolveDynamicLggFieldBounds('frac_nat', corrida);
  const b30Bounds = resolveDynamicLggFieldBounds('frac_buz30', corrida);
  const b60Bounds = resolveDynamicLggFieldBounds('frac_buz60', corrida);
  const b90Bounds = resolveDynamicLggFieldBounds('frac_buz90', corrida);

  const dipNoDataOverride = fracNatValid !== null ? false : undefined;

  const handleSelectEst1 = (code: string) => {
    const upper = code.toUpperCase();
    const isDeselect = est1Upper === upper;
    if (isDeselect) {
      applyPatch({ tipo_est1: '' });
      return;
    }
    if (upper === 'SE') {
      applyPatch({
        tipo_est1: 'SE',
        tipo_est2: '-1',
        frac_nat: 0,
        frac_buz30: 0,
        frac_buz60: 0,
        frac_buz90: 0,
      });
      return;
    }
    if (code === '-1') {
      applyPatch({
        tipo_est1: '-1',
        tipo_est2: '-1',
      });
      return;
    }
    const patch: Partial<Corrida> = { tipo_est1: code };
    if (est2Upper === upper) {
      patch.tipo_est2 = '';
    }
    applyPatch(patch);
  };

  const handleSelectEst2 = (code: string) => {
    const upper = code.toUpperCase();
    const isDeselect = est2Upper === upper;
    if (isDeselect) {
      onChangeField('tipo_est2', '');
      return;
    }
    onChangeField('tipo_est2', code);
  };

  const handleFracNatCommit = (nextVal: number | '') => {
    if (nextVal === -1) {
      applyPatch({
        frac_nat: -1,
        frac_buz30: -1,
        frac_buz60: -1,
        frac_buz90: -1,
      });
      return;
    }
    if (fn.status === 'NO_DATA') {
      const clearVal = '' as unknown as number;
      const patch: Partial<Corrida> = {
        frac_nat: nextVal === '' ? clearVal : nextVal,
      };
      if (b30.status === 'NO_DATA') patch.frac_buz30 = clearVal;
      if (b60.status === 'NO_DATA') patch.frac_buz60 = clearVal;
      if (b90.status === 'NO_DATA') patch.frac_buz90 = clearVal;
      applyPatch(patch);
      return;
    }
    onChangeField('frac_nat', nextVal);
  };

  return (
    <SectionCard
      accent="indigo"
      icon={<GitFork size={18} />}
      title="3. Estructuras y Fracturamiento"
      subtitle="Tipos de estructura y distribución de fracturas naturales"
      badge={est1Val && est1Val !== '-1' ? est1Val : 'ESTRUCTURAS'}
      ariaLabel="Sección 3: Estructuras y Fracturamiento"
    >
      {/* Split interno estilo Mapeo: Izquierda Tipo Est 1 + Tipo Est 2 | Derecha Frac. Naturales + 3 Buzamientos */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        {/* Sub-columna Izquierda (7 cols): Tipo Estructura 1 y Tipo Estructura 2 */}
        <div className="xl:col-span-7 min-w-0">
          <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-2.5">
            <div className="space-y-1.5">
            <SubBlockHeader
              title="Tipo Estructura 1"
              right={
                est1Val === '-1' ? (
                  <span className="text-xs font-bold text-slate-400">Sin información (-1)</span>
                ) : est1Val && STRUCTURE_CATALOG[est1Val] ? (
                  <span className="text-xs font-bold text-indigo-400 truncate">
                    {STRUCTURE_CATALOG[est1Val]}
                  </span>
                ) : null
              }
            />
            <div
              id="lgg-station-field-tipo_est1"
              tabIndex={-1}
              className="flex flex-wrap items-center gap-2 focus:outline-none"
            >
              <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
                {EST1_VALID_CODES.map((code) => {
                  const active = est1Upper === code.toUpperCase();
                  const meta = STRUCTURE_VISUAL_META[code];
                  const desc = STRUCTURE_CATALOG[code] || code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleSelectEst1(code)}
                      aria-pressed={active}
                      title={`${code} · ${desc}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                          : 'lgg-toggle-idle hover:border-indigo-500/60'
                      }`}
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: active ? '#ffffff' : meta?.color || '#94a3b8' }}
                      />
                      <span>{code}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:block w-px h-7 bg-navy-800 shrink-0" aria-hidden="true" />

              <SiButton
                active={est1Val === '-1'}
                onClick={() => handleSelectEst1('-1')}
                title="Sin información (-1) para Tipo Estructura 1"
              />
            </div>
            {est1Alerts[0] && (
              <p className="text-xs font-semibold text-red-500">{est1Alerts[0].message}</p>
            )}
          </div>

          <div className="space-y-1.5 border-t border-navy-800/80 pt-2.5">
            <SubBlockHeader
              title="Tipo Estructura 2"
              right={
                est2Avail.lockedToSi ? (
                  <span className="text-xs font-semibold text-slate-400">
                    {est1Upper === 'SE'
                      ? 'Bloq. por SE'
                      : est1Val === '-1'
                        ? 'Bloq. por S/I'
                        : 'Elige Est. 1'}
                  </span>
                ) : est2Val === '-1' ? (
                  <span className="text-xs font-bold text-slate-400">Sin información (-1)</span>
                ) : est2Val && STRUCTURE_CATALOG[est2Val] ? (
                  <span className="text-xs font-bold text-indigo-400 truncate">
                    {STRUCTURE_CATALOG[est2Val]}
                  </span>
                ) : null
              }
            />
            <div
              id="lgg-station-field-tipo_est2"
              tabIndex={-1}
              className="flex flex-wrap items-center gap-2 focus:outline-none"
            >
              <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
                {EST2_VALID_CODES.map((code) => {
                  const upper = code.toUpperCase();
                  const active = est2Upper === upper;
                  const isDuplicate = est2Avail.blockedCode === upper;
                  const isDisabled = est2Avail.lockedToSi || isDuplicate;
                  const meta = STRUCTURE_VISUAL_META[code];
                  const desc = isDuplicate
                    ? `Ya seleccionada en Tipo Estructura 1 (${code})`
                    : est2Avail.lockedToSi
                      ? 'No disponible hasta definir una Estructura 1 válida'
                      : `${code} · ${STRUCTURE_CATALOG[code] || code}`;

                  return (
                    <button
                      key={code}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleSelectEst2(code)}
                      aria-pressed={active}
                      title={desc}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-black transition-all ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                          : isDisabled
                            ? 'lgg-toggle-idle opacity-40 cursor-not-allowed'
                            : 'lgg-toggle-idle hover:border-indigo-500/60 active:scale-95 cursor-pointer'
                      }`}
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: active ? '#ffffff' : meta?.color || '#94a3b8' }}
                      />
                      <span>{code}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:block w-px h-7 bg-navy-800 shrink-0" aria-hidden="true" />

              <SiButton
                active={est2Val === '-1'}
                onClick={() => handleSelectEst2('-1')}
                title="Sin información (-1) para Tipo Estructura 2"
              />
            </div>
            {est2Alerts[0] && (
              <p className="text-xs font-semibold text-red-500">{est2Alerts[0].message}</p>
            )}
          </div>
          </div>
        </div>

        {/* Sub-columna Derecha (5 cols): Conteo de Fracturas Naturales y 3 Buzamientos */}
        <div className="xl:col-span-5 xl:border-l xl:border-navy-800/80 xl:pl-4 min-w-0">
          <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-2">
            <SubBlockHeader
              title="Conteo de Fracturas"
              right={
                fracMismatch ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-red-500">
                    <AlertTriangle size={12} />
                    <span>Descuadre ({buzSum} ≠ {fracNatValid})</span>
                  </span>
                ) : fracNatValid !== null && buzSum === fracNatValid ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                    <CheckCircle2 size={12} />
                    <span>Cuadre ({fracNatValid})</span>
                  </span>
                ) : fn.status === 'NO_DATA' ? (
                  <span className="text-xs font-bold text-slate-400">Paridad S/I</span>
                ) : null
              }
            />

            {/* Frac. Naturales + Suma Buzamientos en 2 columnas compactas */}
            <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] gap-2 items-start">
              <div className="rounded-lg border border-indigo-500/35 bg-indigo-500/[0.06] p-1.5">
                <PolicyNumericField
                  id="lgg-station-field-frac_nat"
                  label="Frac. Naturales"
                  field="frac_nat"
                  value={corrida.frac_nat}
                  step={1}
                  showStepper
                  compact
                  lockedValue={fracNatBounds.lockedValue}
                  lockReason={fracNatBounds.lockReason}
                  fixValue={fracNatBounds.fixValue}
                  fixLabel={fracNatBounds.fixLabel}
                  allowMinusOneOverride={fracNatBounds.allowMinusOneOverride}
                  alerts={getFieldAlerts(runAlerts, 'frac_nat')}
                  onCommit={handleFracNatCommit}
                />
              </div>

              <div className="space-y-1.5 pt-1.5">
                <FormulaTooltipTrigger
                  formulaId="lgg_sum_frac"
                  params={{
                    buz30: b30.value ?? 0,
                    buz60: b60.value ?? 0,
                    buz90: b90.value ?? 0,
                    val: buzSum ?? '—',
                  }}
                  position="top"
                >
                  <ComputedField
                    compact
                    accent="indigo"
                    label="Suma Buz."
                    value={
                      fn.status === 'NO_DATA' &&
                      b30.status === 'NO_DATA' &&
                      b60.status === 'NO_DATA' &&
                      b90.status === 'NO_DATA'
                        ? 'S/I (-1)'
                        : buzSum !== null
                          ? String(buzSum)
                          : '—'
                    }
                    tone={fracMismatch ? 'danger' : 'normal'}
                  />
                </FormulaTooltipTrigger>
                {buzSum !== null &&
                  fracNatValid !== buzSum &&
                  est1Upper !== 'SE' &&
                  fn.status !== 'NO_DATA' && (
                    <button
                      type="button"
                      onClick={() => handleFracNatCommit(buzSum)}
                      className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
                    >
                      <Wand2 size={11} />
                      <span>Igualar ({buzSum})</span>
                    </button>
                  )}
              </div>
            </div>

            {/* 3 sumas de buzamiento compactas en 1 fila */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-navy-800/70">
              <PolicyNumericField
                id="lgg-station-field-frac_buz30"
                label="Buz. <30°"
                field="frac_buz30"
                value={corrida.frac_buz30}
                step={1}
                showStepper
                compact
                disabled={b30Bounds.disabled}
                disabledReason={b30Bounds.disabledReason}
                lockedValue={b30Bounds.lockedValue}
                lockReason={b30Bounds.lockReason}
                fixValue={b30Bounds.fixValue}
                fixLabel={b30Bounds.fixLabel}
                allowMinusOneOverride={b30Bounds.allowMinusOneOverride ?? dipNoDataOverride}
                alerts={getFieldAlerts(runAlerts, 'frac_buz30')}
                onCommit={(v) => onChangeField('frac_buz30', v)}
              />

              <PolicyNumericField
                id="lgg-station-field-frac_buz60"
                label="30–60°"
                field="frac_buz60"
                value={corrida.frac_buz60}
                step={1}
                showStepper
                compact
                disabled={b60Bounds.disabled}
                disabledReason={b60Bounds.disabledReason}
                lockedValue={b60Bounds.lockedValue}
                lockReason={b60Bounds.lockReason}
                fixValue={b60Bounds.fixValue}
                fixLabel={b60Bounds.fixLabel}
                allowMinusOneOverride={b60Bounds.allowMinusOneOverride ?? dipNoDataOverride}
                alerts={getFieldAlerts(runAlerts, 'frac_buz60')}
                onCommit={(v) => onChangeField('frac_buz60', v)}
              />

              <PolicyNumericField
                id="lgg-station-field-frac_buz90"
                label=">60°"
                field="frac_buz90"
                value={corrida.frac_buz90}
                step={1}
                showStepper
                compact
                disabled={b90Bounds.disabled}
                disabledReason={b90Bounds.disabledReason}
                lockedValue={b90Bounds.lockedValue}
                lockReason={b90Bounds.lockReason}
                fixValue={b90Bounds.fixValue}
                fixLabel={b90Bounds.fixLabel}
                allowMinusOneOverride={b90Bounds.allowMinusOneOverride ?? dipNoDataOverride}
                alerts={getFieldAlerts(runAlerts, 'frac_buz90')}
                onCommit={(v) => onChangeField('frac_buz90', v)}
              />
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
