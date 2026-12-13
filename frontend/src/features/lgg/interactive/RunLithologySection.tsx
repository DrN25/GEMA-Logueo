import { Mountain, AlertTriangle, Ban } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { STRENGTH_CATALOG, resolveLithologyStyleEntry } from '../../../utils/catalogData';
import {
  SSOT_RESISTENCIA_OPTIONS,
  getProjectLithologyOptions,
  resolveLithologyDerived,
} from '../lggUiHelpers';
import { ComputedField, SectionCard, SubBlockHeader } from './stationUi';
import { getFieldAlerts, getResWeatheringCompat } from './interactiveHelpers';

interface RunLithologySectionProps {
  corrida: Corrida;
  proyecto?: string;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
}

const STRENGTH_ACTIVE_CLASS: Record<string, string> = {
  R0: 'bg-red-600 text-white border-red-500 shadow-sm',
  R1: 'bg-red-600 text-white border-red-500 shadow-sm',
  R2: 'bg-orange-600 text-white border-orange-500 shadow-sm',
  R3: 'bg-amber-600 text-white border-amber-500 shadow-sm',
  R4: 'bg-amber-600 text-white border-amber-500 shadow-sm',
  R5: 'bg-emerald-600 text-white border-emerald-500 shadow-sm',
  R6: 'bg-emerald-600 text-white border-emerald-500 shadow-sm',
  '-1': 'bg-[#475569] text-white border-[#334155]',
};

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

  const l1List = corrida.lito1 && !lito1Options.includes(corrida.lito1) ? [corrida.lito1, ...lito1Options] : lito1Options;
  const l2List = corrida.lito2 && !lito2Options.includes(corrida.lito2) ? [corrida.lito2, ...lito2Options] : lito2Options;
  const l3List = corrida.lito3 && !lito3Options.includes(corrida.lito3) ? [corrida.lito3, ...lito3Options] : lito3Options;

  const derived = resolveLithologyDerived(corrida.lito1, corrida.lito2, corrida.lito3, proyecto);
  const resCode = String(corrida.resistencia ?? '').trim().toUpperCase();
  const resInfo = STRENGTH_CATALOG[resCode];
  const resCompat = getResWeatheringCompat(corrida.resistencia, corrida.intemperismo);

  const lito1Alerts = getFieldAlerts(runAlerts, 'lito1');
  const lito2Alerts = getFieldAlerts(runAlerts, 'lito2');
  const lito3Alerts = getFieldAlerts(runAlerts, 'lito3');
  const resAlerts = getFieldAlerts(runAlerts, 'resistencia');

  return (
    <SectionCard
      accent="amber"
      icon={<Mountain size={18} />}
      title="2. Litología y Resistencia"
      subtitle="Clasificación petrográfica GEMA y competencia ISRM"
      badge="LITOLOGÍA"
      ariaLabel="Sección 2: Litología y Resistencia ISRM"
      className="h-full"
    >
      {/* Bloque Litológico estilo Mapeo por Ventana */}
      <div className="lgg-subblock-surface rounded-xl border p-3 space-y-3">
        <SubBlockHeader title="Clasificación Litológica" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { key: 'lito1' as const, label: 'Lito 1', val: corrida.lito1 || '', opts: l1List, alerts: lito1Alerts },
              { key: 'lito2' as const, label: 'Lito 2', val: corrida.lito2 || '', opts: l2List, alerts: lito2Alerts },
              { key: 'lito3' as const, label: 'Lito 3', val: corrida.lito3 || '', opts: l3List, alerts: lito3Alerts },
            ] as const
          ).map((item) => {
            const style = resolveLithologyStyleEntry(item.val, proyecto);
            const hasErr = item.alerts.length > 0;
            return (
              <div key={item.key} className="space-y-1 min-w-0">
                <label
                  htmlFor={`lgg-station-field-${item.key}`}
                  className="text-xs font-bold text-slate-400 uppercase tracking-wider block truncate"
                >
                  {item.label}
                </label>
                <div
                  className={`lgg-input-surface flex items-stretch rounded-lg border overflow-hidden transition-colors ${
                    hasErr ? 'border-red-500/80 ring-1 ring-red-500/25' : 'focus-within:border-amber-500'
                  }`}
                >
                  <span
                    className="w-3 shrink-0 border-r border-navy-800"
                    style={{ backgroundColor: style?.bg || '#64748b' }}
                    title={style?.name || item.label}
                    aria-hidden="true"
                  />
                  <select
                    id={`lgg-station-field-${item.key}`}
                    value={item.val}
                    onChange={(e) => onChangeField(item.key, e.target.value)}
                    aria-invalid={hasErr}
                    title={style?.name || item.label}
                    className="lgg-transparent-select w-full bg-transparent px-2.5 py-2 text-xs font-black text-slate-100 focus:outline-none cursor-pointer"
                  >
                    <option value="">—</option>
                    {item.opts.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                {hasErr && (
                  <p className="text-xs font-semibold text-red-400 leading-snug">{item.alerts[0].message}</p>
                )}
              </div>
            );
          })}
        </div>

        {/* Derivados automáticos del catálogo litológico */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <ComputedField
            accent="amber"
            label="Grupo Litológico"
            value={derived.grupo}
          />
          <ComputedField
            accent="amber"
            label={`Factor K${proyecto ? ` (${proyecto})` : ''}`}
            value={derived.factorKDisplay}
          />
        </div>
      </div>

      {/* Grado de resistencia ISRM R0-R6 + S/I (-1) */}
      <div className="space-y-2 border-t border-navy-800/80 pt-3">
        <SubBlockHeader
          title="Resistencia ISRM"
          right={
            resInfo && (
              <span className="text-xs font-bold text-amber-400 truncate">
                {resCode}: {resInfo.desc}
              </span>
            )
          }
        />

        <div
          id="lgg-station-field-resistencia"
          tabIndex={-1}
          className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 focus:outline-none"
        >
          {SSOT_RESISTENCIA_OPTIONS.map((code) => {
            const active = resCode === code;
            const isNoData = code === '-1';
            const activeClass = STRENGTH_ACTIVE_CLASS[code] || 'bg-amber-600 text-white border-amber-500';
            return (
              <button
                key={code}
                type="button"
                onClick={() => onChangeField('resistencia', active ? '' : code)}
                aria-pressed={active}
                title={isNoData ? 'Sin información (-1)' : STRENGTH_CATALOG[code]?.desc || code}
                className={`py-2 px-1.5 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1 ${
                  active
                    ? activeClass
                    : 'lgg-toggle-idle hover:border-amber-500/60'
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

        {(resAlerts.length > 0 || (resCompat && resCompat !== 'VALIDO')) && (
          <div
            className={`flex items-start gap-1.5 text-xs font-semibold ${
              resAlerts.length > 0 || resCompat === 'ALERTA' ? 'text-red-400' : 'text-amber-400'
            }`}
          >
            <AlertTriangle size={13} className="shrink-0 mt-0.5" />
            <span>
              {resAlerts[0]?.message ||
                `Combinación ${resCode} × ${corrida.intemperismo}: ${resCompat} en matriz ISRM.`}
            </span>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
