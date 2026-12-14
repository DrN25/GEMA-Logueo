import { GitFork } from 'lucide-react';
import type { ValidationAlert } from '../../../types/validation';
import { STRUCTURE_CATALOG } from '../../../utils/catalogData';
import { LOGUEO_POLICY } from '../../../utils/generated/logueoPolicy.generated';
import { StrengthIsrmSelector } from '../../shared/interactive/IsrmControls';
import {
  STRUCTURE_VISUAL_META,
  getResWeatheringCompat,
} from '../../shared/interactive/sharedInteractiveHelpers';
import { SectionCard, SiButton, SubBlockHeader } from '../../shared/interactive/stationUi';
import type { EstCorridaLike } from '../estUiHelpers';
import type { Discontinuidad } from '../structuralColumns';
import {
  getBlockedStrengthsForContext,
  getEstDurezaVsLggCompat,
  getEstFieldAlerts,
} from './estInteractiveHelpers';

interface EstTypeStrengthSectionProps {
  disc: Discontinuidad;
  matchedRun?: EstCorridaLike | null;
  estAlerts: ValidationAlert[];
  onChangeField: (field: keyof Discontinuidad, value: any) => void;
  onPatchFields: (patch: Partial<Discontinuidad>) => void;
}

const STRUCTURE_CODES = Object.keys(LOGUEO_POLICY.catalogs.structures);

export default function EstTypeStrengthSection({
  disc,
  matchedRun,
  estAlerts,
  onChangeField,
  onPatchFields,
}: EstTypeStrengthSectionProps) {
  const estCode = String(disc.tipo_estructura ?? '').trim().toUpperCase();
  const normalizedEstKey = estCode === 'DQ' ? 'DQ' : estCode;
  const estMeta =
    STRUCTURE_VISUAL_META[normalizedEstKey] ??
    STRUCTURE_VISUAL_META[String(disc.tipo_estructura ?? '').trim()];

  const durezaCode = String(disc.dureza_pared ?? '').trim().toUpperCase();
  const lggRes = String(matchedRun?.resistencia ?? '').trim().toUpperCase();

  const estAlertsList = getEstFieldAlerts(estAlerts, 'tipo_estructura');
  const durezaAlerts = getEstFieldAlerts(estAlerts, 'dureza_pared');

  const resWeatheringCompat = getResWeatheringCompat(disc.dureza_pared, disc.weathering);
  const lggCompat = getEstDurezaVsLggCompat(disc.dureza_pared, lggRes);
  const strengthGuard = getBlockedStrengthsForContext(disc.weathering, lggRes);
  const l1Up = String(disc.lito1 ?? disc.litologia ?? '').trim().toUpperCase();

  let durezaAlertMessage: string | null = durezaAlerts[0]?.message ?? null;
  let durezaAlertTone: 'error' | 'warning' = durezaAlerts.length > 0 ? 'error' : 'warning';

  if (!durezaAlertMessage && resWeatheringCompat && resWeatheringCompat !== 'VALIDO') {
    durezaAlertMessage = `Combinación ${durezaCode} × ${disc.weathering}: ${resWeatheringCompat} en matriz ISRM.`;
    durezaAlertTone = resWeatheringCompat === 'ALERTA' ? 'error' : 'warning';
  } else if (!durezaAlertMessage && lggCompat.status && lggCompat.status !== 'VALIDO') {
    durezaAlertMessage =
      lggCompat.status === 'ALERTA'
        ? `Dureza (${durezaCode}) supera en ≥ 3 rangos la resistencia LGG (${lggRes}).`
        : `Dureza (${durezaCode}) supera en 2 rangos la resistencia LGG (${lggRes}).`;
    durezaAlertTone = lggCompat.status === 'ALERTA' ? 'error' : 'warning';
  }

  const handleSelectStructureType = (nextCode: string) => {
    if (nextCode === 'SE') {
      onPatchFields({
        tipo_estructura: 'SE',
        alfa: -1,
        beta: -1,
        dip: '',
        azimuth: '',
      });
      return;
    }
    const isMinusOneDepth =
      disc.profundidad === -1 || String(disc.profundidad ?? '').trim() === '-1';
    if (isMinusOneDepth && l1Up !== 'OVD' && l1Up !== 'QT') {
      onPatchFields({ tipo_estructura: nextCode, profundidad: '' });
      return;
    }
    onChangeField('tipo_estructura', nextCode);
  };

  return (
    <SectionCard
      accent="indigo"
      icon={<GitFork size={18} />}
      title="2. Estructura y Dureza de Pared"
      subtitle="Tipo de estructura y grado de resistencia ISRM"
      badge={estCode || 'ESTRUCTURA'}
      ariaLabel="Sección 2: Estructura y Dureza de Pared"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
        {/* Sub-columna Izquierda (6 cols): Selector de Tipo de Estructura */}
        <div className="xl:col-span-6 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-2.5">
            <SubBlockHeader
              title="Tipo de Estructura"
              right={
                estCode === '-1' ? (
                  <span className="text-xs font-bold text-slate-400">S/I (-1)</span>
                ) : estMeta ? (
                  <span className="text-xs font-bold text-indigo-400 truncate">
                    {estMeta.label}
                  </span>
                ) : null
              }
            />

            <div className="space-y-1.5 flex-1 flex flex-col justify-center">
              <span className="min-h-[22px] text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center">
                Código estructural
              </span>
              <div
                id="est-station-field-tipo_estructura"
                tabIndex={-1}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 focus:outline-none"
              >
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 flex-1 min-w-0">
                  {STRUCTURE_CODES.map((code) => {
                    const active = estCode === code.toUpperCase();
                    const meta = STRUCTURE_VISUAL_META[code];
                    const desc = STRUCTURE_CATALOG[code] || meta?.label || code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          if (active) return;
                          handleSelectStructureType(code);
                        }}
                        aria-pressed={active}
                        title={`${code} · ${desc}`}
                        className={`h-[38px] px-2 rounded-lg border text-xs font-black transition-all active:scale-95 cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                            : 'lgg-toggle-idle hover:border-indigo-500/50'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: active ? '#ffffff' : meta?.color || '#64748b',
                          }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{code}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="hidden sm:block w-px h-14 bg-navy-800 shrink-0" aria-hidden="true" />

                <SiButton
                  active={estCode === '-1'}
                  onClick={() => handleSelectStructureType(estCode === '-1' ? '' : '-1')}
                  title="Sin información (-1) para Tipo de Estructura"
                  className="self-center"
                />
              </div>
            </div>

            {estAlertsList[0] && (
              <p className="text-xs font-semibold text-red-500">{estAlertsList[0].message}</p>
            )}
          </div>
        </div>

        {/* Sub-columna Derecha (6 cols): Dureza de Pared ISRM R0-R6 */}
        <div className="xl:col-span-6 xl:border-l xl:border-navy-800/80 xl:pl-4 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-2.5">
            <SubBlockHeader
              title="Dureza de Pared (ISRM R0–R6)"
              right={
                lggRes && lggRes !== '-1' ? (
                  <span className="px-2 py-0.5 rounded-md border border-cyan-500/35 bg-cyan-500/10 text-cyan-400 text-xs font-mono font-bold">
                    LGG: {lggRes}
                  </span>
                ) : null
              }
            />

            <StrengthIsrmSelector
              id="est-station-field-dureza_pared"
              value={durezaCode}
              onChange={(next) => onChangeField('dureza_pared', next)}
              blockedCodes={strengthGuard.blocked}
              blockedReasons={strengthGuard.reasons}
              alertMessage={durezaAlertMessage}
              alertTone={durezaAlertTone}
              siTitle="Sin información (-1) para dureza de pared"
            />
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
