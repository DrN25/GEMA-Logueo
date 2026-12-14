import { Layers } from 'lucide-react';
import type { ValidationAlert } from '../../../types/validation';
import { parseScalarState } from '../../../utils/numericCell';
import { FillingSelectors, RugosityJrcSelector } from '../../shared/interactive/IsrmControls';
import PolicyNumericField from '../../shared/interactive/PolicyNumericField';
import { getAllowedJrc10State } from '../../shared/interactive/sharedInteractiveHelpers';
import { SectionCard, SubBlockHeader } from '../../shared/interactive/stationUi';
import type { EstCorridaLike } from '../estUiHelpers';
import type { Discontinuidad } from '../structuralColumns';
import {
  getAllowedFormaState,
  getEstFieldAlerts,
  resolveDynamicEstFieldBounds,
} from './estInteractiveHelpers';

interface EstJointSectionProps {
  disc: Discontinuidad;
  matchedRun?: EstCorridaLike | null;
  estAlerts: ValidationAlert[];
  onChangeField: (field: keyof Discontinuidad, value: any) => void;
  onPatchFields: (patch: Partial<Discontinuidad>) => void;
}

export default function EstJointSection({
  disc,
  matchedRun,
  estAlerts,
  onChangeField,
  onPatchFields,
}: EstJointSectionProps) {
  const jrcScalar = parseScalarState(disc.jrc10);
  const formaScalar = parseScalarState(disc.forma);
  const rel2Raw = String(disc.relleno2 ?? '').trim();
  const abBounds = resolveDynamicEstFieldBounds('abertura', disc, matchedRun);
  const espBounds = resolveDynamicEstFieldBounds('espesor', disc, matchedRun);

  const rugAlerts = getEstFieldAlerts(estAlerts, 'rugosidad');
  const jrcAlerts = getEstFieldAlerts(estAlerts, 'jrc10');
  const rel1Alerts = getEstFieldAlerts(estAlerts, 'relleno1');
  const rel2Alerts = getEstFieldAlerts(estAlerts, 'relleno2');

  const abScalar = parseScalarState(disc.abertura);
  const espScalar = parseScalarState(disc.espesor);
  const rel1Clean = String(disc.relleno1 ?? '').trim();
  const rel1Lower = rel1Clean.toLowerCase();
  const isMineralRel1 = Boolean(rel1Clean && rel1Clean !== '-1' && rel1Lower !== 'cwf');
  const isSeType = String(disc.tipo_estructura ?? '').trim().toUpperCase() === 'SE';

  const fillingInlineNotice = (() => {
    if (isSeType && isMineralRel1) {
      return 'Tipo SE normalmente no lleva relleno mineral (elige cwf o S/I -1).';
    }
    if (
      isMineralRel1 &&
      !isSeType &&
      ((abScalar.status === 'VALID' && abScalar.value === 0) ||
        (espScalar.status === 'VALID' && espScalar.value === 0))
    ) {
      return 'Relleno mineral requiere abertura > 0 y espesor > 0 mm.';
    }
    if (
      (rel1Clean === '-1' || rel1Lower === 'cwf') &&
      espScalar.status === 'VALID' &&
      espScalar.value !== null &&
      espScalar.value > 0
    ) {
      return 'Con cwf o S/I (-1), el espesor esperado es 0.00 mm.';
    }
    return null;
  })();

  const handleSelectRugosity = (nextVal: number | '') => {
    if (nextVal === '') {
      onPatchFields({ rugosidad: '' as any, jrc10: '' as any });
      return;
    }
    if (nextVal === -1) {
      const patch: Partial<Discontinuidad> = { rugosidad: -1, jrc10: -1 };
      if (formaScalar.status === 'EMPTY') {
        patch.forma = -1;
      }
      onPatchFields(patch);
      return;
    }
    const patch: Partial<Discontinuidad> = { rugosidad: nextVal };
    const allowedJrc = getAllowedJrc10State(nextVal);
    if (allowedJrc.allowed.length === 1) {
      patch.jrc10 = allowedJrc.allowed[0];
    } else {
      const curJrcValid =
        jrcScalar.status === 'VALID' &&
        jrcScalar.value !== null &&
        allowedJrc.allowed.includes(jrcScalar.value);
      if (!curJrcValid) {
        patch.jrc10 = '' as any;
      }
    }
    if (formaScalar.status === 'EMPTY') {
      const allowedForma = getAllowedFormaState(nextVal);
      if (allowedForma.status === 'OPTIONS' && allowedForma.allowed.length === 1) {
        patch.forma = allowedForma.allowed[0];
      }
    }
    onPatchFields(patch);
  };

  const handleRelleno1Change = (nextVal: string) => {
    const clean = nextVal.trim();
    if (!clean) {
      onChangeField('relleno1', '');
      return;
    }
    if (clean === '-1') {
      onPatchFields({ relleno1: '-1', relleno2: '-1' });
      return;
    }
    if (clean.toLowerCase() === 'cwf') {
      onPatchFields({ relleno1: 'cwf', espesor: 0, relleno2: '-1' });
      return;
    }
    const patch: Partial<Discontinuidad> = { relleno1: clean };
    if (rel2Raw.toUpperCase() === clean.toUpperCase()) {
      patch.relleno2 = '';
    }
    onPatchFields(patch);
  };

  return (
    <SectionCard
      accent="emerald"
      icon={<Layers size={18} />}
      title="4. Condición de Discontinuidad"
      subtitle="Rugosidad ISRM, JRC10, abertura y rellenos de la pared"
      badge="JUNTAS"
      ariaLabel="Sección 4: Condición de Discontinuidad"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
        <div className="xl:col-span-6 flex flex-col min-w-0">
          <RugosityJrcSelector
            rugId="est-station-field-rugosidad"
            jrcId="est-station-field-jrc10"
            rugosidad={disc.rugosidad}
            jrc10={disc.jrc10}
            onSelectRugosity={handleSelectRugosity}
            onSelectJrc={(v) => onChangeField('jrc10', v)}
            rugAlert={rugAlerts[0]?.message}
            jrcAlert={jrcAlerts[0]?.message}
          />
        </div>

        <div className="xl:col-span-6 xl:border-l xl:border-navy-800/80 xl:pl-4 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-2.5">
            <SubBlockHeader title="Abertura y Rellenos" />

            <div className="grid grid-cols-2 gap-2.5 items-start">
              <PolicyNumericField
                id="est-station-field-abertura"
                policyModule="est"
                field="abertura"
                label="Abertura"
                unit="mm"
                value={disc.abertura}
                step={0.1}
                compact
                dynamicMin={abBounds.min}
                dynamicMax={abBounds.max}
                fixValue={abBounds.fixValue}
                fixLabel={abBounds.fixLabel}
                alerts={getEstFieldAlerts(estAlerts, 'abertura')}
                onCommit={(v) => onChangeField('abertura', v)}
              />

              <PolicyNumericField
                id="est-station-field-espesor"
                policyModule="est"
                field="espesor"
                label="Espesor"
                unit="mm"
                value={disc.espesor}
                step={0.1}
                compact
                dynamicMin={espBounds.min}
                dynamicMax={espBounds.max}
                lockedValue={espBounds.lockedValue}
                lockReason={espBounds.lockReason}
                fixValue={espBounds.fixValue}
                fixLabel={espBounds.fixLabel}
                allowMinusOneOverride={espBounds.allowMinusOneOverride}
                alerts={getEstFieldAlerts(estAlerts, 'espesor')}
                onCommit={(v) => onChangeField('espesor', v)}
              />

              <FillingSelectors
                rel1Id="est-station-field-relleno1"
                rel2Id="est-station-field-relleno2"
                relleno1={disc.relleno1}
                relleno2={disc.relleno2}
                onChangeRel1={handleRelleno1Change}
                onChangeRel2={(v) => onChangeField('relleno2', v)}
                rel1Alert={rel1Alerts[0]?.message}
                rel2Alert={rel2Alerts[0]?.message}
                inlineNotice={fillingInlineNotice}
              />
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
