import { Layers } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { parseScalarState } from '../../../utils/numericCell';
import { FillingSelectors, RugosityJrcSelector } from '../../shared/interactive/IsrmControls';
import PolicyNumericField from '../../shared/interactive/PolicyNumericField';
import { SectionCard, SubBlockHeader } from '../../shared/interactive/stationUi';
import {
  getAllowedJrc10State,
  getFieldAlerts,
  resolveDynamicLggFieldBounds,
} from './interactiveHelpers';

interface RunJointSectionProps {
  corrida: Corrida;
  runAlerts: ValidationAlert[];
  onChangeField: (field: keyof Corrida, value: any) => void;
  onPatchFields?: (patch: Partial<Corrida>) => void;
}

export default function RunJointSection({
  corrida,
  runAlerts,
  onChangeField,
  onPatchFields,
}: RunJointSectionProps) {
  const applyPatch = (patch: Partial<Corrida>) => {
    if (onPatchFields) {
      onPatchFields(patch);
      return;
    }
    (Object.entries(patch) as [keyof Corrida, any][]).forEach(([k, v]) => {
      onChangeField(k, v);
    });
  };

  const jrcScalar = parseScalarState(corrida.jrc10);
  const rel2Raw = String(corrida.relleno2 ?? '').trim();
  const espesorBounds = resolveDynamicLggFieldBounds('espesor', corrida);

  const rugAlerts = getFieldAlerts(runAlerts, 'rugosidad');
  const jrcAlerts = getFieldAlerts(runAlerts, 'jrc10');
  const rel1Alerts = getFieldAlerts(runAlerts, 'relleno1');
  const rel2Alerts = getFieldAlerts(runAlerts, 'relleno2');

  const handleSelectRugosity = (nextVal: number | '') => {
    if (nextVal === '') {
      applyPatch({ rugosidad: '' as unknown as number, jrc10: '' as unknown as number });
      return;
    }
    if (nextVal === -1) {
      applyPatch({ rugosidad: -1, jrc10: -1 });
      return;
    }
    const allowedState = getAllowedJrc10State(nextVal);
    if (allowedState.allowed.length === 1) {
      applyPatch({ rugosidad: nextVal, jrc10: allowedState.allowed[0] });
      return;
    }
    const curJrcValid =
      jrcScalar.status === 'VALID' &&
      jrcScalar.value !== null &&
      allowedState.allowed.includes(jrcScalar.value);
    if (!curJrcValid) {
      applyPatch({ rugosidad: nextVal, jrc10: '' as unknown as number });
      return;
    }
    applyPatch({ rugosidad: nextVal });
  };

  const handleRelleno1Change = (nextVal: string) => {
    const clean = nextVal.trim();
    if (!clean) {
      applyPatch({ relleno1: '' });
      return;
    }
    if (clean === '-1') {
      applyPatch({ relleno1: '-1', relleno2: '-1' });
      return;
    }
    if (clean.toLowerCase() === 'cwf') {
      applyPatch({ relleno1: 'cwf', espesor: 0, relleno2: '-1' });
      return;
    }
    const patch: Partial<Corrida> = { relleno1: clean };
    if (rel2Raw.toUpperCase() === clean.toUpperCase()) {
      patch.relleno2 = '';
    }
    applyPatch(patch);
  };

  return (
    <SectionCard
      accent="emerald"
      icon={<Layers size={18} />}
      title="4. Condición de Juntas"
      subtitle="Rugosidad ISRM, JRC10, abertura y rellenos de discontinuidad"
      badge="JUNTAS"
      ariaLabel="Sección 4: Condición de Juntas"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        {/* Sub-columna Izquierda (6 cols): Rugosidad ISRM + JRC10 */}
        <div className="xl:col-span-6 min-w-0">
          <RugosityJrcSelector
            rugId="lgg-station-field-rugosidad"
            jrcId="lgg-station-field-jrc10"
            rugosidad={corrida.rugosidad}
            jrc10={corrida.jrc10}
            onSelectRugosity={handleSelectRugosity}
            onSelectJrc={(v) => onChangeField('jrc10', v)}
            rugAlert={rugAlerts[0]?.message}
            jrcAlert={jrcAlerts[0]?.message}
          />
        </div>

        {/* Sub-columna Derecha (6 cols): Abertura, Espesor, Relleno 1 y Relleno 2 (2x2 amplio) */}
        <div className="xl:col-span-6 xl:border-l xl:border-navy-800/80 xl:pl-4 min-w-0">
          <div className="lgg-subblock-surface rounded-xl border p-2.5 space-y-2.5">
            <SubBlockHeader title="Abertura y Rellenos" />

            <div className="grid grid-cols-2 gap-2.5 items-start">
              <PolicyNumericField
                id="lgg-station-field-abertura"
                label="Abertura"
                unit="mm"
                field="abertura"
                value={corrida.abertura}
                step={0.1}
                compact
                alerts={getFieldAlerts(runAlerts, 'abertura')}
                onCommit={(v) => onChangeField('abertura', v)}
              />

              <PolicyNumericField
                id="lgg-station-field-espesor"
                label="Espesor"
                unit="mm"
                field="espesor"
                value={corrida.espesor}
                step={0.1}
                compact
                dynamicMin={espesorBounds.min}
                dynamicMax={espesorBounds.max}
                lockedValue={espesorBounds.lockedValue}
                lockReason={espesorBounds.lockReason}
                fixValue={espesorBounds.fixValue}
                fixLabel={espesorBounds.fixLabel}
                allowMinusOneOverride={espesorBounds.allowMinusOneOverride}
                alerts={getFieldAlerts(runAlerts, 'espesor')}
                onCommit={(v) => onChangeField('espesor', v)}
              />

              <FillingSelectors
                rel1Id="lgg-station-field-relleno1"
                rel2Id="lgg-station-field-relleno2"
                relleno1={corrida.relleno1}
                relleno2={corrida.relleno2}
                onChangeRel1={handleRelleno1Change}
                onChangeRel2={(v) => onChangeField('relleno2', v)}
                rel1Alert={rel1Alerts[0]?.message}
                rel2Alert={rel2Alerts[0]?.message}
              />
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
