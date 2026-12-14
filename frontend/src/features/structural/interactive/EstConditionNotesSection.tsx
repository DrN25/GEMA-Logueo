import { Droplets } from 'lucide-react';
import type { ValidationAlert } from '../../../types/validation';
import { getFieldSpec, sanitizeTextTyping } from '../../../utils/numericCell';
import GeologoCombobox from '../../shared/interactive/GeologoCombobox';
import {
  WaterIsrmSelector,
  WeatheringIsrmSelector,
} from '../../shared/interactive/IsrmControls';
import { getResWeatheringCompat } from '../../shared/interactive/sharedInteractiveHelpers';
import { SectionCard, SubBlockHeader } from '../../shared/interactive/stationUi';
import type { Discontinuidad } from '../structuralColumns';
import { getBlockedWeatheringForStrength, getEstFieldAlerts } from './estInteractiveHelpers';

interface EstConditionNotesSectionProps {
  disc: Discontinuidad;
  estAlerts: ValidationAlert[];
  geotecnicoSuggestions?: string[];
  defaultGeotecnico?: string;
  apiBase?: string;
  onChangeField: (field: keyof Discontinuidad, value: any) => void;
}

export default function EstConditionNotesSection({
  disc,
  estAlerts,
  geotecnicoSuggestions = [],
  defaultGeotecnico = '',
  apiBase = '',
  onChangeField,
}: EstConditionNotesSectionProps) {
  const commentSpec = getFieldSpec('est', 'comentario');
  const wVal = String(disc.weathering ?? '').trim().toUpperCase();
  const aguaVal = String(disc.agua ?? '').trim().toUpperCase();
  const geoRaw = String(disc.geotecnico ?? '');
  const isPureNumericGeo = /^\d+$/.test(geoRaw.trim());

  const wAlerts = getEstFieldAlerts(estAlerts, 'weathering');
  const aguaAlerts = getEstFieldAlerts(estAlerts, 'agua');
  const geoAlerts = getEstFieldAlerts(estAlerts, 'geotecnico');
  const comAlerts = getEstFieldAlerts(estAlerts, 'comentario');

  const resCompat = getResWeatheringCompat(disc.dureza_pared, disc.weathering);
  const weatheringGuard = getBlockedWeatheringForStrength(disc.dureza_pared);
  const wAlertMessage =
    wAlerts[0]?.message ||
    (resCompat && resCompat !== 'VALIDO'
      ? `Matriz Dureza × Weathering: ${disc.dureza_pared} × ${wVal} (${resCompat})`
      : null);
  const wAlertTone: 'error' | 'warning' =
    wAlerts[0] || resCompat === 'ALERTA' ? 'error' : 'warning';

  return (
    <SectionCard
      accent="slate"
      icon={<Droplets size={18} />}
      title="5. Intemperismo, Agua y Responsable"
      subtitle="Meteorización ISRM, presencia de agua, geotécnico y observaciones"
      badge="CONDICIÓN"
      ariaLabel="Sección 5: Intemperismo, Agua y Responsable"
    >
      <div className="space-y-3">
        {/* Fila superior simétrica: Intemperismo (6 cols) | Agua (6 cols) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
          <div className="xl:col-span-6 flex flex-col min-w-0">
            <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-center">
              <WeatheringIsrmSelector
                id="est-station-field-weathering"
                value={wVal}
                onChange={(next) => onChangeField('weathering', next)}
                blockedCodes={weatheringGuard.blocked}
                blockedReasons={weatheringGuard.reasons}
                alertMessage={wAlertMessage}
                alertTone={wAlertTone}
              />
            </div>
          </div>

          <div className="xl:col-span-6 xl:border-l xl:border-navy-800/80 xl:pl-4 flex flex-col min-w-0">
            <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-center">
              <WaterIsrmSelector
                id="est-station-field-agua"
                value={aguaVal}
                onChange={(next) => onChangeField('agua', next)}
                alertMessage={aguaAlerts[0]?.message}
                alertTone="error"
              />
            </div>
          </div>
        </div>

        {/* Fila inferior compacta sin huecos: Geotécnico (4 cols) | Comentarios de 1 fila (8 cols) */}
        <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-2">
          <SubBlockHeader title="Responsable y Observaciones" />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <div className="md:col-span-4 space-y-1 min-w-0">
              <label
                htmlFor="est-station-field-geotecnico"
                className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center"
              >
                Geotécnico responsable
              </label>
              <GeologoCombobox
                id="est-station-field-geotecnico"
                policyModule="est"
                policyField="geotecnico"
                value={geoRaw}
                placeholder={defaultGeotecnico || 'Iniciales (ej. TA)...'}
                suggestions={geotecnicoSuggestions}
                apiBase={apiBase}
                disallowNumericAndMinusOne
                onChange={(val) => onChangeField('geotecnico', val)}
              />
              {isPureNumericGeo ? (
                <p className="text-xs font-semibold text-red-500">
                  No se admiten códigos puramente numéricos para el geotécnico.
                </p>
              ) : geoAlerts[0] ? (
                <p className="text-xs font-semibold text-red-500">{geoAlerts[0].message}</p>
              ) : null}
            </div>

            <div className="md:col-span-8 space-y-1 min-w-0">
              <label
                htmlFor="est-station-field-comentario"
                className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center"
              >
                Comentarios de estructura
              </label>
              <input
                id="est-station-field-comentario"
                type="text"
                value={disc.comentario || ''}
                onChange={(e) => {
                  const res = sanitizeTextTyping(e.target.value, commentSpec);
                  onChangeField('comentario', res.value);
                }}
                onBlur={(e) =>
                  onChangeField('comentario', e.target.value.replace(/[\r\n]+/g, ' ').trim())
                }
                placeholder="Observaciones de estructura, óxidos, relleno o persistencia..."
                className="lgg-input-surface w-full h-[34px] rounded-lg border px-3 py-1 text-xs font-medium text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
              />
              {comAlerts[0] && (
                <p className="text-xs font-semibold text-amber-500">{comAlerts[0].message}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
