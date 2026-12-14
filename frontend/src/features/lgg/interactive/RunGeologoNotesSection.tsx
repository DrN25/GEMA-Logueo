import { UserCheck } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { getFieldSpec, sanitizeTextTyping } from '../../../utils/numericCell';
import GeologoCombobox from '../../shared/interactive/GeologoCombobox';
import { SectionCard } from '../../shared/interactive/stationUi';
import { getFieldAlerts } from './interactiveHelpers';

interface RunGeologoNotesSectionProps {
  corrida: Corrida;
  runAlerts: ValidationAlert[];
  geologoSuggestions?: string[];
  defaultGeologo?: string;
  apiBase?: string;
  onChangeField: (field: keyof Corrida, value: any) => void;
}

export default function RunGeologoNotesSection({
  corrida,
  runAlerts,
  geologoSuggestions = [],
  defaultGeologo = '',
  apiBase = '',
  onChangeField,
}: RunGeologoNotesSectionProps) {
  const commentSpec = getFieldSpec('lgg', 'comentarios');
  const geoRaw = String(corrida.geologo ?? '');
  const geoAlerts = getFieldAlerts(runAlerts, 'geologo');
  const comAlerts = getFieldAlerts(runAlerts, 'comentarios');
  const isPureNumericGeo = /^\d+$/.test(geoRaw.trim());

  return (
    <SectionCard
      accent="slate"
      icon={<UserCheck size={18} />}
      title="6. Geólogo y Comentarios"
      subtitle="Responsable del logueo de la corrida y observaciones técnicas"
      badge="OBSERVACIONES"
      ariaLabel="Sección 6: Geólogo y Comentarios"
    >
      <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] gap-3 items-start">
        <div className="space-y-1 min-w-0">
          <label
            htmlFor="lgg-station-field-geologo"
            className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center"
          >
            Geólogo responsable
          </label>
          <GeologoCombobox
            id="lgg-station-field-geologo"
            value={geoRaw}
            placeholder={defaultGeologo || 'Iniciales (ej. JCH)...'}
            suggestions={geologoSuggestions}
            apiBase={apiBase}
            onChange={(val) => onChangeField('geologo', val)}
          />
          {isPureNumericGeo ? (
            <p className="text-xs font-semibold text-red-500">
              No se admiten códigos puramente numéricos para el geólogo.
            </p>
          ) : geoAlerts[0] ? (
            <p className="text-xs font-semibold text-red-500">{geoAlerts[0].message}</p>
          ) : null}
        </div>

        <div className="space-y-1 min-w-0">
          <label
            htmlFor="lgg-station-field-comentarios"
            className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center"
          >
            Comentarios de corrida
          </label>
          <input
            id="lgg-station-field-comentarios"
            type="text"
            value={corrida.comentarios || ''}
            onChange={(e) => {
              const res = sanitizeTextTyping(e.target.value, commentSpec);
              onChangeField('comentarios', res.value);
            }}
            onBlur={(e) =>
              onChangeField('comentarios', e.target.value.replace(/[\r\n]+/g, ' ').trim())
            }
            placeholder="Observaciones de perforación, testigo triturado, fallas o cavidades..."
            className="lgg-input-surface w-full h-[34px] rounded-lg border px-3 py-1 text-xs font-medium text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
          />
          {comAlerts[0] && (
            <p className="text-xs font-semibold text-amber-500">{comAlerts[0].message}</p>
          )}
        </div>
      </div>
    </SectionCard>
  );
}
