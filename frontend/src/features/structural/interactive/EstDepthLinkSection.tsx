import { AlertTriangle, ArrowUpRight, Compass, Link2, Link2Off, RotateCcw } from 'lucide-react';
import type { ValidationAlert } from '../../../types/validation';
import { resolveLithologyStyleEntry } from '../../../utils/catalogData';
import { parseScalarState } from '../../../utils/numericCell';
import { getProjectLithologyOptions } from '../../lgg/lggUiHelpers';
import PolicyNumericField from '../../shared/interactive/PolicyNumericField';
import { formatDepth2 } from '../../shared/interactive/sharedInteractiveHelpers';
import { ComputedField, SectionCard, SubBlockHeader, type ComputedTone } from '../../shared/interactive/stationUi';
import {
  applyRunAssignmentToRow,
  findBoundaryMatchingLggRuns,
  type EstCorridaLike,
} from '../estUiHelpers';
import type { Discontinuidad } from '../structuralColumns';
import {
  findSameDepthStructures,
  getEstFieldAlerts,
  getLggMaxDepth,
  isEstDepthNoDataAllowed,
  resolveDynamicEstFieldBounds,
} from './estInteractiveHelpers';

interface EstDepthLinkSectionProps {
  disc: Discontinuidad;
  corridas: EstCorridaLike[];
  discontinuidades?: readonly Partial<Discontinuidad>[];
  currentIndex?: number;
  matchedRun: { corrida: EstCorridaLike; index: number } | null;
  proyecto?: string;
  estAlerts: ValidationAlert[];
  onChangeField: (field: keyof Discontinuidad, value: any) => void;
  onPatchFields?: (patch: Partial<Discontinuidad>) => void;
  onOpenRunInLgg?: (corridaIndex: number) => void;
}

export default function EstDepthLinkSection({
  disc,
  corridas,
  discontinuidades = [],
  currentIndex = -1,
  matchedRun,
  proyecto,
  estAlerts,
  onChangeField,
  onPatchFields,
  onOpenRunInLgg,
}: EstDepthLinkSectionProps) {
  const depthBounds = resolveDynamicEstFieldBounds('profundidad', disc, matchedRun?.corrida, corridas);
  const depthState = parseScalarState(disc.profundidad);
  const maxLgg = getLggMaxDepth(corridas);
  const allowNoData = isEstDepthNoDataAllowed(disc);
  const sameDepthMatches = findSameDepthStructures(disc, discontinuidades, currentIndex);
  const hasExactSameDepthDup = sameDepthMatches.some((m) => m.isExactDup);
  const boundaryMatches =
    depthState.status === 'VALID' && depthState.value !== null && depthState.value >= 0
      ? findBoundaryMatchingLggRuns(depthState.value, corridas)
      : { closing: null, opening: null };
  const isSharedBoundary = Boolean(
    boundaryMatches.closing &&
      boundaryMatches.opening &&
      boundaryMatches.closing.index !== boundaryMatches.opening.index
  );

  const deAlerts = getEstFieldAlerts(estAlerts, 'de');
  const aAlerts = getEstFieldAlerts(estAlerts, 'a');
  const hasIntervalErr = deAlerts.length > 0 || aAlerts.length > 0;

  let linkBadge: { label: string; toneCls: string; isError: boolean } = {
    label: 'Sin vincular',
    toneCls: 'lgg-toggle-idle',
    isError: false,
  };

  if (depthState.status === 'NO_DATA') {
    linkBadge = allowNoData
      ? { label: 'S/I (-1) permitido', toneCls: 'lgg-computed-cyan border', isError: false }
      : { label: '-1 no permitido aquí', toneCls: 'lgg-computed-red border', isError: true };
  } else if (matchedRun) {
    linkBadge = {
      label: `Corrida #${matchedRun.index + 1}`,
      toneCls: 'lgg-computed-emerald border',
      isError: false,
    };
  } else if (depthState.status === 'VALID' && depthState.value !== null) {
    linkBadge =
      maxLgg !== null && depthState.value > maxLgg + 1e-4
        ? {
            label: `Excede LGG (${maxLgg.toFixed(2)} m)`,
            toneCls: 'lgg-computed-red border',
            isError: true,
          }
        : {
            label: 'Cota huérfana en LGG',
            toneCls: 'lgg-computed-red border',
            isError: true,
          };
  }

  const intervalTone: ComputedTone = hasIntervalErr
    ? 'danger'
    : matchedRun
      ? 'good'
      : depthState.status === 'VALID'
        ? 'danger'
        : 'normal';

  const l1Clean = String(disc.lito1 ?? disc.litologia ?? '').trim().toUpperCase();
  const l2Clean = String(disc.lito2 ?? '').trim().toUpperCase();
  const l3Clean = String(disc.lito3 ?? '').trim().toUpperCase();

  const { lito1Options, lito2Options, lito3Options } = getProjectLithologyOptions(
    proyecto,
    l1Clean,
    l2Clean
  );

  const l1List = l1Clean && !lito1Options.includes(l1Clean) ? [l1Clean, ...lito1Options] : lito1Options;
  const l2List = l2Clean && !lito2Options.includes(l2Clean) ? [l2Clean, ...lito2Options] : lito2Options;
  const l3List = l3Clean && !lito3Options.includes(l3Clean) ? [l3Clean, ...lito3Options] : lito3Options;

  const isLito2Disabled = (!l1Clean || l1Clean === '-1') && !l2Clean;
  const isLito3Disabled =
    (!l1Clean || l1Clean === '-1' || !l2Clean || l2Clean === '-1') && !l3Clean;

  const runL1 = matchedRun ? String(matchedRun.corrida.lito1 ?? '').trim().toUpperCase() : '';
  const runL2 = matchedRun ? String(matchedRun.corrida.lito2 ?? '').trim().toUpperCase() : '';
  const runL3 = matchedRun ? String(matchedRun.corrida.lito3 ?? '').trim().toUpperCase() : '';

  const lito1Differs = Boolean(matchedRun && runL1 && l1Clean && l1Clean !== runL1);
  const lito2Differs = Boolean(matchedRun && runL2 && l2Clean && l2Clean !== runL2);
  const lito3Differs = Boolean(matchedRun && runL3 && l3Clean && l3Clean !== runL3);
  const anyLithoDiffers = lito1Differs || lito2Differs || lito3Differs;

  const lito1Alerts = getEstFieldAlerts(estAlerts, 'lito1');
  const lito2Alerts = getEstFieldAlerts(estAlerts, 'lito2');
  const lito3Alerts = getEstFieldAlerts(estAlerts, 'lito3');

  const lithos = [
    {
      key: 'lito1' as const,
      label: 'Lito 1',
      val: l1Clean,
      opts: l1List,
      alerts: lito1Alerts,
      differs: lito1Differs,
      disabled: false,
      disabledTitle: '',
    },
    {
      key: 'lito2' as const,
      label: 'Lito 2',
      val: l2Clean,
      opts: l2List,
      alerts: lito2Alerts,
      differs: lito2Differs,
      disabled: isLito2Disabled,
      disabledTitle: 'Selecciona Lito 1 primero',
    },
    {
      key: 'lito3' as const,
      label: 'Lito 3',
      val: l3Clean,
      opts: l3List,
      alerts: lito3Alerts,
      differs: lito3Differs,
      disabled: isLito3Disabled,
      disabledTitle: 'Selecciona Lito 1 y Lito 2 primero',
    },
  ];

  const handleRestoreRunLithos = () => {
    if (!matchedRun) return;
    if (onPatchFields) {
      onPatchFields({
        litologia: runL1,
        lito1: runL1,
        lito2: runL2,
        lito3: runL3,
      });
      return;
    }
    onChangeField('lito1', runL1);
    onChangeField('lito2', runL2);
    onChangeField('lito3', runL3);
  };

  const locatedRunText = (() => {
    if (corridas.length === 0) return 'Sin corridas LGG registradas';
    if (depthState.status === 'NO_DATA') {
      return allowNoData ? 'S/I (-1) permitido' : '-1 no permitido aquí';
    }
    if (matchedRun) {
      const l1 = String(matchedRun.corrida.lito1 || '').trim();
      return `Corrida #${matchedRun.index + 1} · ${formatDepth2(matchedRun.corrida.de)}–${formatDepth2(matchedRun.corrida.a)} m${l1 ? ` · ${l1}` : ''}`;
    }
    if (depthState.status === 'VALID' && depthState.value !== null) {
      return maxLgg !== null && depthState.value > maxLgg + 1e-4
        ? `Excede fin LGG (${maxLgg.toFixed(2)} m)`
        : 'Sin corrida coincidente';
    }
    return 'Ingresa profundidad válida';
  })();

  const locatedRunTone: ComputedTone =
    depthState.status === 'NO_DATA'
      ? allowNoData
        ? 'normal'
        : 'danger'
      : matchedRun
        ? 'good'
        : depthState.status === 'VALID'
          ? 'danger'
          : 'normal';

  return (
    <SectionCard
      accent="teal"
      icon={<Compass size={18} />}
      title="1. Profundidad y Tramo LGG"
      subtitle="Cota de discontinuidad y herencia de tramo y litología desde LGG"
      badge="UBICACIÓN"
      ariaLabel="Sección 1: Profundidad y Tramo LGG"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
        {/* Sub-columna Izquierda (5 cols): Profundidad puntual + selector rápido de corrida */}
        <div className="xl:col-span-5 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-2.5">
            <SubBlockHeader
              title="Cota de Discontinuidad"
              right={
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-black ${linkBadge.toneCls}`}
                >
                  {linkBadge.isError ? <Link2Off size={11} /> : <Link2 size={11} />}
                  <span>{linkBadge.label}</span>
                </span>
              }
            />

            <PolicyNumericField
              id="est-station-field-profundidad"
              policyModule="est"
              field="profundidad"
              label="Profundidad"
              unit="m"
              value={disc.profundidad}
              step={0.1}
              showStepper
              dynamicMax={depthBounds.max}
              allowMinusOneOverride={depthBounds.allowMinusOneOverride}
              alerts={getEstFieldAlerts(estAlerts, 'profundidad')}
              onCommit={(v) => onChangeField('profundidad', v)}
            />

            {sameDepthMatches.length > 0 && (
              <div className="lgg-computed-amber rounded-lg border px-2.5 py-1.5 flex items-start gap-1.5 text-xs">
                <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                <span className="font-semibold leading-snug">
                  {hasExactSameDepthDup
                    ? `Posible duplicado con #${sameDepthMatches[0].id} (${sameDepthMatches[0].tipo}) en esta misma cota.`
                    : `Cota compartida con ${sameDepthMatches
                        .slice(0, 2)
                        .map((m) => `#${m.id} ${m.tipo}`)
                        .join(', ')}${sameDepthMatches.length > 2 ? ` (+${sameDepthMatches.length - 2})` : ''}. Válido si difiere tipo o ángulos.`}
                </span>
              </div>
            )}

            <ComputedField
              compact
              accent="cyan"
              label="Ubicación en LGG (auto)"
              value={locatedRunText}
              tone={locatedRunTone}
              title="Corrida LGG correspondiente a la profundidad ingresada (solo lectura)"
            />
          </div>
        </div>

        {/* Sub-columna Derecha (7 cols): Intervalo LGG heredado + Litología 1/2/3 */}
        <div className="xl:col-span-7 xl:border-l xl:border-navy-800/80 xl:pl-4 flex flex-col min-w-0">
          <div className="lgg-subblock-surface flex-1 rounded-xl border p-2.5 flex flex-col justify-between gap-2.5">
            <SubBlockHeader
              title="Tramo y Litología (LGG / Editable)"
              right={
                <div className="flex items-center gap-1.5">
                  {anyLithoDiffers && matchedRun && (
                    <button
                      type="button"
                      onClick={handleRestoreRunLithos}
                      title={`Restaurar litología de Corrida #${matchedRun.index + 1} (${runL1}/${runL2}/${runL3})`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/45 text-amber-400 hover:bg-amber-500/25 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <RotateCcw size={11} />
                      <span>Restaurar LGG</span>
                    </button>
                  )}
                  {matchedRun && onOpenRunInLgg && (
                    <button
                      type="button"
                      onClick={() => onOpenRunInLgg(matchedRun.index)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <span>Ir a Corrida #{matchedRun.index + 1}</span>
                      <ArrowUpRight size={12} />
                    </button>
                  )}
                </div>
              }
            />

            <div className="grid grid-cols-3 gap-2">
              <ComputedField
                compact
                accent="cyan"
                label="Desde"
                unit="m"
                value={formatDepth2(disc.de, '—')}
                tone={intervalTone}
                title={deAlerts[0]?.message}
              />
              <ComputedField
                compact
                accent="cyan"
                label="Hasta"
                unit="m"
                value={formatDepth2(disc.a, '—')}
                tone={intervalTone}
                title={aAlerts[0]?.message}
              />
              <ComputedField
                compact
                accent="cyan"
                label="Corrida LGG"
                value={
                  matchedRun
                    ? `#${matchedRun.index + 1}`
                    : String(disc.corrida ?? '').trim() || '—'
                }
                tone={intervalTone}
              />
            </div>

            {isSharedBoundary && boundaryMatches.closing && boundaryMatches.opening && onPatchFields && (
              <div className="rounded-lg border border-cyan-500/35 bg-cyan-500/8 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-300">Límite entre corridas:</span>
                <div className="inline-flex items-center gap-1">
                  {[
                    { tag: 'Cierre', item: boundaryMatches.closing },
                    { tag: 'Inicio', item: boundaryMatches.opening },
                  ].map(({ tag, item }) => {
                    const isSelected = matchedRun?.index === item.index;
                    return (
                      <button
                        key={`${tag}-${item.index}`}
                        type="button"
                        onClick={() => {
                          if (isSelected) return;
                          onPatchFields(
                            applyRunAssignmentToRow(disc, item.corrida, matchedRun?.corrida)
                          );
                        }}
                        aria-pressed={isSelected}
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-black transition-colors cursor-pointer ${
                          isSelected
                            ? 'lgg-btn-petrol'
                            : 'lgg-toggle-idle hover:border-cyan-500/50'
                        }`}
                      >
                        {tag} #{item.index + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {hasIntervalErr && (
              <p className="text-xs font-semibold text-red-500">
                {deAlerts[0]?.message || aAlerts[0]?.message}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-navy-800/70">
              {lithos.map((item) => {
                const st = resolveLithologyStyleEntry(item.val, proyecto);
                const hasErr = item.alerts.length > 0;
                const firstAlertType = item.alerts[0]?.type;
                const isCritErr =
                  hasErr && firstAlertType !== 'ADVERTENCIA' && firstAlertType !== 'WARNING';
                return (
                  <div
                    key={item.key}
                    className={`space-y-1 min-w-0 ${item.disabled ? 'opacity-55' : ''}`}
                    title={item.disabled ? item.disabledTitle : st?.name || item.label}
                  >
                    <label
                      htmlFor={`est-station-field-${item.key}`}
                      className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between gap-1 truncate"
                    >
                      <span className="truncate">{item.label}</span>
                      {item.differs && (
                        <span className="text-[10px] font-black text-amber-400 shrink-0">
                          ≠ LGG
                        </span>
                      )}
                    </label>
                    <div
                      className={`lgg-input-surface flex items-stretch rounded-lg border overflow-hidden transition-colors h-[34px] ${
                        isCritErr
                          ? 'border-red-500/80 ring-1 ring-red-500/25'
                          : hasErr || item.differs
                            ? 'border-amber-500/75 ring-1 ring-amber-500/20'
                            : 'focus-within:border-cyan-500'
                      }`}
                    >
                      <span
                        className="w-2.5 shrink-0 border-r border-navy-800 transition-colors"
                        style={{ backgroundColor: st?.bg || '#64748b' }}
                        aria-hidden="true"
                      />
                      <select
                        id={`est-station-field-${item.key}`}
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
                      <p
                        className={`text-xs font-semibold leading-snug ${
                          isCritErr ? 'text-red-500' : 'text-amber-500'
                        }`}
                      >
                        {item.alerts[0].message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {anyLithoDiffers && matchedRun && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs text-amber-400">
                <span className="inline-flex items-center gap-1.5 font-semibold min-w-0">
                  <AlertTriangle size={13} className="shrink-0" />
                  <span className="truncate">
                    Litología distinta a corrida #{matchedRun.index + 1} (LGG: {runL1 || '—'} / {runL2 || '—'} / {runL3 || '—'})
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
