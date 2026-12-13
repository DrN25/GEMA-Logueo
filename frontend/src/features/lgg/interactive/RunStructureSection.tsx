import { GitFork, Ban, Wand2 } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { parseScalarState } from '../../../utils/numericCell';
import { STRUCTURE_CATALOG } from '../../../utils/catalogData';
import { SSOT_TIPO_EST1_OPTIONS, SSOT_TIPO_EST2_OPTIONS } from '../lggUiHelpers';
import PolicyNumericField from './PolicyNumericField';
import { ComputedField, SectionCard, SubBlockHeader } from './stationUi';
import { STRUCTURE_VISUAL_META, getFieldAlerts } from './interactiveHelpers';

interface RunStructureSectionProps {
  corrida: Corrida;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
}

export default function RunStructureSection({
  corrida,
  runAlerts,
  onChangeField,
}: RunStructureSectionProps) {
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

  return (
    <SectionCard
      accent="indigo"
      icon={<GitFork size={18} />}
      title="3. Estructuras y Fracturamiento"
      subtitle="Tipos dominantes y distribución de fracturas naturales"
      badge={est1Val && est1Val !== '-1' ? est1Val : 'S/T'}
      ariaLabel="Sección 3: Estructuras y Fracturamiento"
      className="h-full"
    >
      {/* Clasificación estructural */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <SubBlockHeader title="Estructura Principal (Tipo Est. 1)" />
          <div
            id="lgg-station-field-tipo_est1"
            tabIndex={-1}
            className="flex flex-wrap gap-1.5 focus:outline-none"
          >
            {SSOT_TIPO_EST1_OPTIONS.map((code) => {
              const active = est1Val.toUpperCase() === code.toUpperCase();
              const isNoData = code === '-1';
              const meta = STRUCTURE_VISUAL_META[code];
              const desc = isNoData ? 'Sin información (-1)' : STRUCTURE_CATALOG[code] || code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeField('tipo_est1', active ? '' : code)}
                  aria-pressed={active}
                  title={desc}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer ${
                    active
                      ? isNoData
                        ? 'bg-[#475569] text-white border-[#334155]'
                        : 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                      : 'lgg-toggle-idle hover:border-indigo-500/60'
                  }`}
                >
                  {isNoData ? (
                    <>
                      <Ban size={11} />
                      <span>S/I</span>
                    </>
                  ) : (
                    <>
                      <span
                        className="inline-block w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: active ? '#ffffff' : meta?.color || '#94a3b8' }}
                      />
                      <span>{code}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
          {est1Alerts[0] && (
            <p className="text-xs font-semibold text-amber-400">{est1Alerts[0].message}</p>
          )}
        </div>

        <div className="space-y-1">
          <label
            htmlFor="lgg-station-field-tipo_est2"
            className="text-xs font-bold text-slate-400 uppercase tracking-wider block"
          >
            Estructura Secundaria (Tipo Est. 2)
          </label>
          <select
            id="lgg-station-field-tipo_est2"
            value={corrida.tipo_est2 || ''}
            onChange={(e) => onChangeField('tipo_est2', e.target.value)}
            aria-invalid={est2Alerts.length > 0}
            className={`lgg-input-surface w-full rounded-lg border px-2.5 py-2 text-xs font-bold text-slate-100 focus:outline-none cursor-pointer ${
              est2Alerts.length > 0 ? 'border-red-500/80' : 'focus:border-indigo-500'
            }`}
          >
            <option value="">— Seleccionar —</option>
            {SSOT_TIPO_EST2_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {code === '-1' ? '-1 · Sin información (S/I)' : `${code} · ${STRUCTURE_CATALOG[code] || code}`}
              </option>
            ))}
          </select>
          {est2Alerts[0] && (
            <p className="text-xs font-semibold text-amber-400">{est2Alerts[0].message}</p>
          )}
        </div>
      </div>

      {/* Conteos de fracturas */}
      <div className="lgg-subblock-surface rounded-xl border p-3 space-y-3">
        <SubBlockHeader title="Conteo de Fracturas por Buzamiento" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <PolicyNumericField
            id="lgg-station-field-frac_nat"
            label="Frac. Nat."
            field="frac_nat"
            value={corrida.frac_nat}
            step={1}
            showStepper
            compact
            alerts={getFieldAlerts(runAlerts, 'frac_nat')}
            onCommit={(v) => onChangeField('frac_nat', v)}
          />

          <PolicyNumericField
            id="lgg-station-field-frac_buz30"
            label="Buz. < 30°"
            field="frac_buz30"
            value={corrida.frac_buz30}
            step={1}
            showStepper
            compact
            alerts={getFieldAlerts(runAlerts, 'frac_buz30')}
            onCommit={(v) => onChangeField('frac_buz30', v)}
          />

          <PolicyNumericField
            id="lgg-station-field-frac_buz60"
            label="Buz. 30–60°"
            field="frac_buz60"
            value={corrida.frac_buz60}
            step={1}
            showStepper
            compact
            alerts={getFieldAlerts(runAlerts, 'frac_buz60')}
            onCommit={(v) => onChangeField('frac_buz60', v)}
          />

          <PolicyNumericField
            id="lgg-station-field-frac_buz90"
            label="Buz. > 60°"
            field="frac_buz90"
            value={corrida.frac_buz90}
            step={1}
            showStepper
            compact
            alerts={getFieldAlerts(runAlerts, 'frac_buz90')}
            onCommit={(v) => onChangeField('frac_buz90', v)}
          />
        </div>

        {/* Cuadre calculado de fracturas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end pt-1">
          <ComputedField
            accent="indigo"
            label="Suma Buzamientos"
            value={buzSum !== null ? String(buzSum) : '—'}
            tone={fracMismatch ? 'danger' : 'normal'}
          />

          {buzSum !== null && fracNatValid !== buzSum ? (
            <button
              type="button"
              onClick={() => onChangeField('frac_nat', buzSum)}
              className="h-[38px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
            >
              <Wand2 size={13} />
              <span>Igualar Frac. Nat. a {buzSum}</span>
            </button>
          ) : (
            <div className="h-[38px] rounded-lg border border-navy-800 bg-navy-950/60 px-3 flex items-center text-xs font-semibold text-slate-400">
              {fracNatValid !== null && buzSum === fracNatValid ? 'Conteo cuadrado correctamente' : 'Pendiente de conteos'}
            </div>
          )}
        </div>
      </div>
    </SectionCard>
  );
}
