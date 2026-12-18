import { useEffect, useState } from 'react';
import { RotateCcw, X, Database, Layers, Check } from 'lucide-react';
import type { PersistenceScope } from '../../persistence/canonical';
import type { TaladroDiffSummary, AllTaladrosDiffSummary } from '../../utils/diffUtils';

interface DiscardModalProps {
  show: boolean;
  moduleScope: PersistenceScope;
  initialTarget?: 'active' | 'all';
  activeTaladroName: string;
  activeDiffSummary?: TaladroDiffSummary | null;
  allDiffSummary?: AllTaladrosDiffSummary | null;
  onConfirm: (scope: 'active' | 'all') => void;
  onClose: () => void;
}

export default function DiscardModal({
  show,
  moduleScope,
  initialTarget,
  activeTaladroName,
  activeDiffSummary,
  allDiffSummary,
  onConfirm,
  onClose,
}: DiscardModalProps) {
  const activeFieldsCount = activeDiffSummary?.totalFieldsChanged || 0;
  const activeAddedCount = activeDiffSummary?.totalRowsAdded || 0;
  const activeDeletedCount = activeDiffSummary?.totalRowsDeleted || 0;
  const activeHasChanges = activeFieldsCount > 0 || activeAddedCount > 0 || activeDeletedCount > 0;

  const allTaladrosCount = allDiffSummary?.unsavedTaladrosCount || (activeHasChanges ? 1 : 0);
  const allFieldsCount = allDiffSummary?.totalFieldsChanged || activeFieldsCount;
  const allTaladrosNames = allDiffSummary?.unsavedTaladrosNames?.length
    ? allDiffSummary.unsavedTaladrosNames
    : activeTaladroName
      ? [activeTaladroName]
      : [];

  const canPickActive = Boolean(activeTaladroName && activeHasChanges);
  const resolvedDefault: 'active' | 'all' =
    initialTarget === 'active' && canPickActive ? 'active' : canPickActive && initialTarget !== 'all' ? 'active' : 'all';

  const [discardScope, setDiscardScope] = useState<'active' | 'all'>(resolvedDefault);

  useEffect(() => {
    if (show) {
      setDiscardScope(
        initialTarget === 'active' && canPickActive
          ? 'active'
          : canPickActive && initialTarget !== 'all'
            ? 'active'
            : 'all'
      );
    }
  }, [show, initialTarget, moduleScope, canPickActive]);

  if (!show) return null;

  const moduleTitle = moduleScope === 'plt' ? 'Ensayos PLT Regulares' : 'Logueo / Estructural';
  const isScopeActive = discardScope === 'active' && canPickActive;
  const singlePendingName = allTaladrosCount === 1 ? allTaladrosNames[0] : null;

  return (
    <div className="fixed inset-0 view-modal z-50 flex items-center justify-center p-4 bg-black/55 dark:bg-black/75 backdrop-blur-md animate-fade-in text-left">
      <div className="w-full max-w-xl flex flex-col border border-[#cbd5e1] dark:border-rose-500/35 rounded-2xl shadow-2xl relative overflow-hidden bg-white dark:bg-[#0b1528] text-[#0f172a] dark:text-[#f1f5f9]">
        {/* Banda roja en gradiente superior */}
        <div className="h-1.5 bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 w-full shrink-0" />

        {/* Encabezado */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-[#e2e8f0] dark:border-[#182947] bg-[#f8fafc] dark:bg-[#060d1b] shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-100 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-500/35 text-rose-700 dark:text-rose-400 rounded-xl">
              <RotateCcw size={20} />
            </div>
            <div>
              <h3 className="text-sm font-black text-[#0f172a] dark:text-[#f1f5f9] uppercase tracking-wider">
                Descartar Cambios · {moduleTitle}
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94a3b8]">
                Solo revertirá borradores del módulo {moduleTitle} sin afectar el otro módulo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#f1f5f9] dark:hover:bg-[#14233f] text-[#475569] dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-white transition-colors"
            title="Cancelar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          <div className="space-y-2.5">
            <label className="text-xs font-black text-[#334155] dark:text-[#cbd5e1] uppercase tracking-wider block">
              Selecciona el alcance del descarte:
            </label>

            <div className="grid grid-cols-1 gap-2.5">
              {canPickActive && (
                <button
                  type="button"
                  onClick={() => setDiscardScope('active')}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                    isScopeActive
                      ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-500 dark:border-rose-500/60 ring-1 ring-rose-500/30'
                      : 'bg-[#f8fafc] dark:bg-[#071022] border-[#cbd5e1] dark:border-[#1e3354] hover:border-[#94a3b8] dark:hover:border-[#2e4b77]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                      isScopeActive
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-[#94a3b8] dark:border-[#475569]'
                    }`}
                  >
                    {isScopeActive && <Check size={10} className="stroke-[3]" />}
                  </div>
                  <div className="space-y-0.5 flex-1">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-xs font-bold text-[#0f172a] dark:text-[#f1f5f9] inline-flex items-center gap-1.5">
                        <Database size={13} className="text-cyan-700 dark:text-cyan-400" />
                        Solo Sondaje Activo:{' '}
                        <strong className="text-cyan-800 dark:text-cyan-300">{activeTaladroName}</strong>
                      </span>
                      <span className="text-[11px] font-extrabold text-rose-800 dark:text-rose-300 bg-rose-100 dark:bg-rose-500/20 px-2 py-0.5 rounded border border-rose-300 dark:border-rose-500/35 shrink-0">
                        {activeFieldsCount + activeAddedCount + activeDeletedCount} cambio(s)
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#94a3b8]">
                      Revertirá únicamente los cambios no guardados de este sondaje.
                    </p>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => setDiscardScope('all')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                  !isScopeActive
                    ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-500 dark:border-rose-500/60 ring-1 ring-rose-500/30'
                    : 'bg-[#f8fafc] dark:bg-[#071022] border-[#cbd5e1] dark:border-[#1e3354] hover:border-[#94a3b8] dark:hover:border-[#2e4b77]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                    !isScopeActive
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-[#94a3b8] dark:border-[#475569]'
                  }`}
                >
                  {!isScopeActive && <Check size={10} className="stroke-[3]" />}
                </div>
                <div className="space-y-0.5 flex-1">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs font-bold text-[#0f172a] dark:text-[#f1f5f9] inline-flex items-center gap-1.5">
                      <Layers size={13} className="text-rose-700 dark:text-rose-400" />
                      {singlePendingName
                        ? `Descartar registro pendiente: ${singlePendingName}`
                        : `TODOS los sondajes pendientes (${allTaladrosCount} sondaje(s))`}
                    </span>
                    <span className="text-[11px] font-extrabold text-rose-800 dark:text-rose-300 bg-rose-100 dark:bg-rose-500/20 px-2 py-0.5 rounded border border-rose-300 dark:border-rose-500/35 shrink-0">
                      {allFieldsCount} cambio(s)
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#94a3b8]">
                    Eliminará los borradores locales de {moduleTitle} en la sesión.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="bg-[#f8fafc] dark:bg-[#071022] border border-[#cbd5e1] dark:border-[#1e3354] rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-black text-rose-700 dark:text-rose-400 uppercase tracking-wider">
              <RotateCcw size={15} />
              <span>Resumen de Cambios que se Perderán:</span>
            </div>

            {isScopeActive ? (
              <div className="text-xs text-[#334155] dark:text-[#cbd5e1] space-y-1.5 pt-1">
                {activeFieldsCount > 0 ? (
                  <div>
                    • <strong className="text-amber-700 dark:text-amber-300">{activeFieldsCount}</strong> celdas o campos editados.
                  </div>
                ) : (
                  <div>• Registros borradores temporales.</div>
                )}
                {activeAddedCount > 0 && (
                  <div>
                    • <strong className="text-rose-700 dark:text-rose-400">{activeAddedCount}</strong> filas agregadas no guardadas.
                  </div>
                )}
                {activeDeletedCount > 0 && (
                  <div>
                    • <strong className="text-rose-700 dark:text-rose-400">{activeDeletedCount}</strong> filas marcadas para eliminación.
                  </div>
                )}
                <div className="text-[#475569] dark:text-[#94a3b8] pt-1">
                  El sondaje <strong className="text-[#0f172a] dark:text-[#f1f5f9]">{activeTaladroName}</strong> se restaurará al último estado guardado.
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#334155] dark:text-[#cbd5e1] space-y-1.5 pt-1">
                <div>
                  • <strong className="text-rose-700 dark:text-rose-400">{allTaladrosCount}</strong> sondaje(s) con borradores:{' '}
                  <strong className="text-amber-800 dark:text-amber-300">{allTaladrosNames.join(', ') || 'Ninguno'}</strong>.
                </div>
                <div>
                  • Aprox. <strong className="text-amber-800 dark:text-amber-300">{allFieldsCount}</strong> celdas editadas en total.
                </div>
                <div className="text-[#475569] dark:text-[#94a3b8] pt-1">
                  Se limpiarán todas las copias locales de este módulo en almacenamiento temporal.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pie */}
        <div className="px-6 py-4 border-t border-[#e2e8f0] dark:border-[#182947] bg-[#f8fafc] dark:bg-[#071022] flex items-center justify-between gap-3">
          <span className="text-xs text-[#475569] dark:text-[#94a3b8] font-semibold">
            Esta acción no se puede deshacer.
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
              onClick={() => onConfirm(isScopeActive ? 'active' : 'all')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-rose-600 hover:bg-rose-500 text-white border border-rose-700 dark:border-rose-400/35 shadow-sm transition-all active:scale-95"
            >
              <RotateCcw size={14} />
              <span>Sí, Descartar Cambios</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
