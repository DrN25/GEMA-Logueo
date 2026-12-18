import { useEffect, useMemo, useState } from 'react';
import {
  Save,
  Check,
  X,
  Database,
  Layers,
  Activity,
  AlertCircle,
  AlertTriangle,
  FileSearch,
  Pin,
  Share2,
  Compass,
} from 'lucide-react';
import type { PersistenceScope } from '../../persistence/canonical';
import {
  buildLogueoSaveAuditReport,
  type SaveAuditReport,
} from '../../persistence/saveReport';
import { SaveDiffDetailModal } from '../ui/SaveDiffDetailModal';
import type { TaladroDiffSummary, AllTaladrosDiffSummary } from '../../utils/diffUtils';
import type { ValidationIssue } from '../../services/validationApi';

export interface SsotValidationGate {
  canSave: boolean;
  isValidating: boolean;
  isFresh: boolean;
  error: string | null;
  issues: ValidationIssue[];
}

interface SaveConfirmModalProps {
  show: boolean;
  moduleScope: PersistenceScope;
  initialTarget?: 'active' | 'all';
  isNewEntity?: boolean;
  activeTaladroName: string;
  activeTaladro?: any | null;
  activeSnapshot?: any | null;
  activeDiffSummary?: TaladroDiffSummary | null;
  allDiffSummary?: AllTaladrosDiffSummary | null;
  otherModulePendingNames?: string[];
  ssotValidation?: SsotValidationGate;
  onConfirm: (scope: 'active' | 'all') => void;
  onClose: () => void;
}

/**
 * Modal de pre-confirmación de guardado separado por módulo (Core vs PLT).
 * Incluye resumen desglosado por sección, aislamiento del otro módulo y
 * acceso al inspector detallado celda por celda (SaveDiffDetailModal).
 */
export default function SaveConfirmModal({
  show,
  moduleScope,
  initialTarget,
  isNewEntity = false,
  activeTaladroName,
  activeTaladro,
  activeSnapshot = null,
  activeDiffSummary,
  allDiffSummary,
  otherModulePendingNames,
  ssotValidation,
  onConfirm,
  onClose,
}: SaveConfirmModalProps) {
  const activeFieldsCount = activeDiffSummary?.totalFieldsChanged || 0;
  const activeAddedCount = activeDiffSummary?.totalRowsAdded || 0;
  const activeDeletedCount = activeDiffSummary?.totalRowsDeleted || 0;
  const activeHasChanges =
    activeFieldsCount > 0 ||
    activeAddedCount > 0 ||
    activeDeletedCount > 0 ||
    Boolean(activeDiffSummary?.isNew && activeTaladroName);

  const canPickActive = Boolean(activeTaladroName && activeHasChanges);

  const allTaladrosCount = allDiffSummary?.unsavedTaladrosCount || (activeHasChanges ? 1 : 0);
  const allTaladrosNames = allDiffSummary?.unsavedTaladrosNames?.length
    ? allDiffSummary.unsavedTaladrosNames
    : activeTaladroName
      ? [activeTaladroName]
      : [];

  const resolveScope = (): 'active' | 'all' => {
    if (initialTarget === 'active' && canPickActive) return 'active';
    if (initialTarget === 'all') return canPickActive && allTaladrosCount <= 1 ? 'active' : 'all';
    return canPickActive ? 'active' : 'all';
  };

  const [saveScope, setSaveScope] = useState<'active' | 'all'>(resolveScope);
  const [showDetailInspector, setShowDetailInspector] = useState(false);

  useEffect(() => {
    if (show) {
      setSaveScope(resolveScope());
      setShowDetailInspector(false);
    }
  }, [show, initialTarget, moduleScope, canPickActive, allTaladrosCount]);

  const previewReport: SaveAuditReport | null = useMemo(() => {
    if (!show) return null;
    const effectiveTarget: 'active' | 'all' = saveScope === 'active' && canPickActive ? 'active' : 'all';
    return buildLogueoSaveAuditReport({
      phase: 'preview',
      moduleScope,
      target: effectiveTarget,
      activeName: activeTaladroName,
      activeTaladro,
      activeSnapshot,
      isActiveNew: isNewEntity,
      otherModulePendingNames,
    });
  }, [
    show,
    saveScope,
    canPickActive,
    moduleScope,
    activeTaladroName,
    activeTaladro,
    activeSnapshot,
    isNewEntity,
    otherModulePendingNames,
  ]);

  const isScopeActive = saveScope === 'active' && canPickActive;
  const moduleTitle = moduleScope === 'plt' ? 'Ensayos PLT Regulares' : 'Logueo / Estructural';
  const requiresCoreFirst = moduleScope === 'plt' && isNewEntity;

  const blockingIssues = useMemo(() => {
    if (!activeTaladro) return { vacios: [], criticas: [], advertencias: [] };
    const ssotIssues = ssotValidation?.issues || [];
    const vacios = ssotIssues
      .filter((i) => i.severity === 'VACIO')
      .map((i) => ({
        fieldKey: i.fieldId || i.field,
        section: i.module,
        fieldLabel: i.field,
        message: i.message,
      }));
    const criticas = ssotIssues
      .filter((i) => i.severity === 'ALERTA')
      .map((i) => ({ fieldId: i.fieldId, message: i.message }));
    const advertencias = ssotIssues
      .filter((i) => i.severity === 'ADVERTENCIA')
      .map((i) => ({ fieldId: i.fieldId, message: i.message }));

    return { vacios, criticas, advertencias };
  }, [activeTaladro, ssotValidation]);

  const isSsotPending = Boolean(
    isScopeActive && ssotValidation && (ssotValidation.isValidating || !ssotValidation.isFresh)
  );
  const isSsotError = Boolean(isScopeActive && ssotValidation?.error);
  const isSsotBlocked = Boolean(isScopeActive && ssotValidation && !ssotValidation.canSave);

  const totalBlockingCount = blockingIssues.vacios.length + blockingIssues.criticas.length;
  const hasBlockingErrors = totalBlockingCount > 0 || isSsotBlocked || isSsotPending || isSsotError;

  if (!show) return null;

  const reportEntities = previewReport?.entities ?? [];
  const totalFieldsReport = reportEntities.reduce((acc, e) => acc + e.totalFieldsChanged, 0);
  const totalAddedReport = reportEntities.reduce((acc, e) => acc + e.totalRowsAdded, 0);
  const totalDeletedReport = reportEntities.reduce((acc, e) => acc + e.totalRowsDeleted, 0);
  const hasInspectableChanges =
    totalFieldsReport > 0 || totalAddedReport > 0 || totalDeletedReport > 0 || reportEntities.some((e) => e.isNew);
  const singlePendingName = allTaladrosCount === 1 ? allTaladrosNames[0] : null;

  const sectionIcon = (sectionId: string) => {
    switch (sectionId) {
      case 'collar':
        return <Pin size={12} className="text-cyan-700 dark:text-cyan-400 shrink-0" />;
      case 'surveys':
        return <Compass size={12} className="text-blue-700 dark:text-blue-400 shrink-0" />;
      case 'corridas':
        return <Layers size={12} className="text-emerald-700 dark:text-emerald-400 shrink-0" />;
      case 'discontinuidades':
        return <Share2 size={12} className="text-violet-700 dark:text-violet-400 shrink-0" />;
      default:
        return <Activity size={12} className="text-cyan-700 dark:text-cyan-400 shrink-0" />;
    }
  };

  return (
    <>
      <div className="fixed inset-0 view-modal z-50 flex items-center justify-center p-4 bg-black/55 dark:bg-black/75 backdrop-blur-md animate-fade-in text-left">
        <div className="w-full max-w-2xl max-h-[90vh] flex flex-col border border-[#cbd5e1] dark:border-[#1e3a5f] rounded-2xl shadow-2xl relative overflow-hidden bg-white dark:bg-[#0b1528] text-[#0f172a] dark:text-[#f1f5f9]">
          {/* Banda superior */}
          <div
            className={`h-1.5 w-full shrink-0 bg-gradient-to-r ${
              moduleScope === 'plt'
                ? 'from-cyan-500 via-teal-400 to-blue-500'
                : 'from-emerald-500 via-cyan-400 to-blue-500'
            }`}
          />

          {/* Encabezado */}
          <div className="flex justify-between items-center px-6 py-4 border-b border-[#e2e8f0] dark:border-[#182947] bg-[#f8fafc] dark:bg-[#060d1b] shrink-0">
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-xl border ${
                  moduleScope === 'plt'
                    ? 'bg-cyan-100 dark:bg-cyan-500/15 border-cyan-300 dark:border-cyan-500/35 text-cyan-800 dark:text-cyan-300'
                    : 'bg-emerald-100 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                <Save size={20} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-[#0f172a] dark:text-[#f1f5f9] uppercase tracking-wider">
                  Guardar Cambios · {moduleTitle}
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#94a3b8]">
                  Sincronización aislada del módulo <strong>{moduleTitle}</strong> hacia SQL Server
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[#e2e8f0] dark:hover:bg-[#14233f] text-[#475569] dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-white transition-colors"
              title="Cancelar"
            >
              <X size={18} />
            </button>
          </div>

          {/* Cuerpo */}
          <div className="p-6 space-y-5 overflow-y-auto flex-1 min-h-0">
            {/* Selector de Alcance */}
            <div className="space-y-2.5">
              <label className="text-xs font-black text-[#334155] dark:text-[#cbd5e1] uppercase tracking-wider block">
                Alcance del guardado ({moduleTitle}):
              </label>

              <div className="grid grid-cols-1 gap-2.5">
                {canPickActive && (
                  <button
                    type="button"
                    onClick={() => setSaveScope('active')}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                      isScopeActive
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 dark:border-emerald-500/60 ring-1 ring-emerald-500/30'
                        : 'bg-[#f8fafc] dark:bg-[#071022] border-[#cbd5e1] dark:border-[#1e3354] hover:border-[#94a3b8] dark:hover:border-[#2e4b77]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                        isScopeActive
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[#94a3b8] dark:border-[#475569]'
                      }`}
                    >
                      {isScopeActive && <Check size={11} className="stroke-[3]" />}
                    </div>
                    <div className="space-y-0.5 flex-1">
                      <div className="text-xs font-bold text-[#0f172a] dark:text-[#f1f5f9] flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Database size={13} className="text-cyan-700 dark:text-cyan-400" />
                          Solo Sondaje Activo:{' '}
                          <strong className="text-cyan-800 dark:text-cyan-300">{activeTaladroName}</strong>
                        </span>
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-500/35 shrink-0">
                          {activeFieldsCount + activeAddedCount + activeDeletedCount} cambio(s)
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#94a3b8]">
                        Sincronizará únicamente las modificaciones de {moduleTitle} en este sondaje.
                      </p>
                    </div>
                  </button>
                )}

                {(!canPickActive || allTaladrosCount > 1) && (
                  <button
                    type="button"
                    onClick={() => setSaveScope('all')}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                      !isScopeActive
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 dark:border-emerald-500/60 ring-1 ring-emerald-500/30'
                        : 'bg-[#f8fafc] dark:bg-[#071022] border-[#cbd5e1] dark:border-[#1e3354] hover:border-[#94a3b8] dark:hover:border-[#2e4b77]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                        !isScopeActive
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[#94a3b8] dark:border-[#475569]'
                      }`}
                    >
                      {!isScopeActive && <Check size={11} className="stroke-[3]" />}
                    </div>
                    <div className="space-y-0.5 flex-1">
                      <div className="text-xs font-bold text-[#0f172a] dark:text-[#f1f5f9] flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Layers size={13} className="text-emerald-700 dark:text-emerald-400" />
                          {singlePendingName
                            ? `Sondaje pendiente: ${singlePendingName}`
                            : `TODOS los sondajes pendientes (${allTaladrosCount})`}
                        </span>
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-300 dark:border-cyan-500/35 shrink-0">
                          {allTaladrosCount} reg.
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#94a3b8]">
                        {allTaladrosNames.length > 0
                          ? `Incluye: ${allTaladrosNames.join(', ')}`
                          : 'Sincronizará los registros pendientes de este módulo.'}
                      </p>
                    </div>
                  </button>
                )}
              </div>
            </div>

            {/* Resumen Pre-Guardado Desglosado */}
            <div className="bg-[#f8fafc] dark:bg-[#071022] border border-[#cbd5e1] dark:border-[#1e3354] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-cyan-800 dark:text-cyan-300 uppercase tracking-wider">
                  <Activity size={15} />
                  <span>Resumen de Cambios a Enviar a SQL Server</span>
                </div>
                {hasInspectableChanges && (
                  <button
                    type="button"
                    onClick={() => setShowDetailInspector(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-700 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-white border border-cyan-800 dark:border-cyan-400/35 text-[11px] font-bold transition-colors shadow-xs"
                  >
                    <FileSearch size={13} />
                    <span>Ver detalle completo</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white dark:bg-[#0d1930] border border-[#e2e8f0] dark:border-[#1e3354] rounded-lg p-2.5 text-center">
                  <div className="text-[11px] font-bold text-[#475569] dark:text-[#94a3b8] uppercase">
                    Campos Editados
                  </div>
                  <div className="text-base font-black text-cyan-700 dark:text-cyan-300">
                    {totalFieldsReport}
                  </div>
                </div>
                <div className="bg-white dark:bg-[#0d1930] border border-[#e2e8f0] dark:border-[#1e3354] rounded-lg p-2.5 text-center">
                  <div className="text-[11px] font-bold text-[#475569] dark:text-[#94a3b8] uppercase">
                    Filas Nuevas
                  </div>
                  <div className="text-base font-black text-emerald-700 dark:text-emerald-300">
                    +{totalAddedReport}
                  </div>
                </div>
                <div className="bg-white dark:bg-[#0d1930] border border-[#e2e8f0] dark:border-[#1e3354] rounded-lg p-2.5 text-center">
                  <div className="text-[11px] font-bold text-[#475569] dark:text-[#94a3b8] uppercase">
                    Filas Eliminadas
                  </div>
                  <div className="text-base font-black text-rose-700 dark:text-rose-300">
                    -{totalDeletedReport}
                  </div>
                </div>
              </div>

              {reportEntities.length > 0 && (
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {reportEntities.map((ent) => (
                    <div
                      key={ent.entityName}
                      className="rounded-lg border border-[#e2e8f0] dark:border-[#1b2e4d] bg-white dark:bg-[#0b1528] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-black text-[#0f172a] dark:text-[#f1f5f9]">
                          {ent.entityName}
                        </span>
                        <span className="text-[11px] font-bold text-[#475569] dark:text-[#94a3b8]">
                          {ent.isNew ? 'Registro nuevo' : `${ent.sections.length} sección(es)`}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ent.sections.map((sec) => (
                          <span
                            key={sec.sectionId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#f1f5f9] dark:bg-[#11203b] border border-[#cbd5e1] dark:border-[#243c63] text-[#1e293b] dark:text-[#e2e8f0]"
                          >
                            {sectionIcon(sec.sectionId)}
                            <span>{sec.sectionLabel}:</span>
                            {sec.fieldsChanged > 0 && (
                              <strong className="text-cyan-800 dark:text-cyan-300">{sec.fieldsChanged}c</strong>
                            )}
                            {sec.added > 0 && (
                              <strong className="text-emerald-700 dark:text-emerald-300">+{sec.added}</strong>
                            )}
                            {sec.deleted > 0 && (
                              <strong className="text-rose-700 dark:text-rose-300">-{sec.deleted}</strong>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Nota de aislamiento respecto al otro módulo */}
            {previewReport && previewReport.otherModulePendingCount > 0 && (
              <div className="bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-300 dark:border-cyan-500/35 rounded-xl p-3 text-xs text-cyan-950 dark:text-cyan-200 flex items-start gap-2.5">
                <Layers size={16} className="shrink-0 text-cyan-700 dark:text-cyan-300 mt-0.5" />
                <div>
                  <span className="font-bold">Aislamiento activo:</span> Tienes{' '}
                  <strong>{previewReport.otherModulePendingCount}</strong> borrador(es) pendientes en{' '}
                  <strong>{previewReport.otherModuleLabel}</strong> ({previewReport.otherModulePendingNames.join(', ')}).
                  No se enviarán ni bloquearán este guardado.
                </div>
              </div>
            )}

            {/* Aviso de dependencia cuando el sondaje aún no existe en BD para guardar PLT independiente */}
            {requiresCoreFirst && (
              <div className="bg-amber-50 dark:bg-amber-500/15 border border-amber-400 dark:border-amber-500/45 rounded-xl p-4 flex items-start gap-3 text-amber-950 dark:text-amber-200 text-xs">
                <AlertTriangle size={18} className="shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <div>
                  <div className="font-bold text-amber-900 dark:text-amber-300">
                    Sondaje nuevo aún no creado en la base de datos
                  </div>
                  <p className="mt-0.5">
                    Guarda primero <strong>Logueo / Estructural</strong> para registrar el sondaje en SQL Server antes de guardar Ensayos PLT independientes.
                  </p>
                </div>
              </div>
            )}

            {/* BANNER DE BLOQUEO */}
            {hasBlockingErrors && (
              <div className="bg-rose-50 dark:bg-rose-950/80 border-2 border-rose-500 rounded-2xl p-4 space-y-3 text-rose-950 dark:text-rose-100">
                <div className="flex items-start gap-3 border-b border-rose-300 dark:border-rose-500/30 pb-3">
                  <div className="p-2 bg-rose-100 dark:bg-rose-500/20 border border-rose-300 dark:border-rose-500/50 text-rose-700 dark:text-rose-400 rounded-lg shrink-0">
                    <AlertCircle size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-rose-900 dark:text-rose-100 uppercase tracking-wide">
                      ¡GUARDADO BLOQUEADO!
                    </h4>
                    <p className="text-xs text-rose-800 dark:text-rose-300 font-medium mt-0.5">
                      {isSsotPending
                        ? 'Esperando validación actualizada con el servidor…'
                        : isSsotError
                          ? ssotValidation?.error
                          : `El sistema detectó ${totalBlockingCount} problema(s) crítico(s) en ${moduleTitle} que impiden guardar.`}
                    </p>
                  </div>
                </div>

                <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                  {blockingIssues.criticas.map((err, idx) => (
                    <div
                      key={`crit-${idx}`}
                      className="text-xs bg-white dark:bg-red-950/70 border border-red-300 dark:border-red-500/50 rounded-xl p-3 flex items-center justify-between text-red-950 dark:text-red-100 shadow-xs"
                    >
                      <span className="font-semibold leading-tight">{err.message}</span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-red-100 dark:bg-red-500/30 text-red-800 dark:text-red-200 uppercase shrink-0 ml-2 border border-red-300 dark:border-red-500/40">
                        Crítico
                      </span>
                    </div>
                  ))}
                  {blockingIssues.vacios.map((issue, idx) => (
                    <div
                      key={`vac-${idx}`}
                      className="text-xs bg-white dark:bg-violet-900/60 border border-violet-300 dark:border-violet-500/40 rounded-xl p-3 flex items-center justify-between text-violet-950 dark:text-violet-100 shadow-xs"
                    >
                      <span className="font-semibold leading-tight">{issue.message}</span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-violet-100 dark:bg-violet-500/30 text-violet-800 dark:text-violet-200 uppercase shrink-0 ml-2 border border-violet-300 dark:border-violet-500/40">
                        {issue.section}
                      </span>
                    </div>
                  ))}
                  {blockingIssues.advertencias.map((err, idx) => (
                    <div
                      key={`adv-${idx}`}
                      className="text-xs bg-white dark:bg-amber-950/60 border border-amber-300 dark:border-amber-500/40 rounded-xl p-3 flex items-center justify-between text-amber-950 dark:text-amber-100 shadow-xs"
                    >
                      <span className="font-semibold leading-tight">{err.message}</span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/30 text-amber-900 dark:text-amber-200 uppercase shrink-0 ml-2 border border-amber-300 dark:border-amber-500/40">
                        Advertencia
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!hasBlockingErrors && (
              <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 rounded-xl text-amber-900 dark:text-amber-200 text-xs">
                <AlertTriangle size={16} className="shrink-0 text-amber-700 dark:text-amber-400" />
                <span>Al confirmar, los datos de {moduleTitle} serán guardados y auditados en SQL Server.</span>
              </div>
            )}
          </div>

          {/* Pie y Botones */}
          <div className="px-6 py-4 border-t border-[#e2e8f0] dark:border-[#182947] bg-[#f8fafc] dark:bg-[#060d1b] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-[#475569] dark:text-[#94a3b8] font-semibold">
              {isSsotPending
                ? 'Validando borrador en el servidor...'
                : isSsotError
                  ? `Validación SSOT no disponible: ${ssotValidation?.error}`
                  : hasBlockingErrors
                    ? 'Corrija los errores señalados para habilitar el guardado.'
                    : 'Revise el resumen o abra el detalle antes de confirmar.'}
            </span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#334155] dark:text-[#cbd5e1] bg-white dark:bg-[#0d1930] hover:bg-[#f1f5f9] dark:hover:bg-[#14233f] border border-[#cbd5e1] dark:border-[#243c63] transition-all active:scale-95"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={hasBlockingErrors || requiresCoreFirst}
                onClick={() => !hasBlockingErrors && !requiresCoreFirst && onConfirm(isScopeActive ? 'active' : 'all')}
                className={`flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                  hasBlockingErrors || requiresCoreFirst
                    ? 'bg-[#e2e8f0] dark:bg-[#13223b] border border-[#cbd5e1] dark:border-[#1e3354] text-[#64748b] cursor-not-allowed'
                    : 'bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border border-emerald-800 dark:border-emerald-400/35 shadow-sm active:scale-95'
                }`}
              >
                <Save size={14} />
                <span>Sí, Guardar Cambios</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <SaveDiffDetailModal
        isOpen={showDetailInspector}
        report={previewReport}
        onClose={() => setShowDetailInspector(false)}
      />
    </>
  );
}
