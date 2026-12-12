import { AlertCircle, CheckCircle2, Layers, ShieldCheck, X } from 'lucide-react';
import type { ProjectScope } from '../../utils/projectScope';

interface ProjectSwitchConfirmModalProps {
  isOpen: boolean;
  currentScope: ProjectScope;
  targetScope: ProjectScope;
  activeTaladroName: string;
  activeTaladroProject: string;
  hasUnsavedChanges: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Modal de confirmación al cambiar de proyecto en la barra lateral mientras hay un taladro
 * abierto de otro proyecto. Garantiza que los datos/avances locales queden preservados.
 */
export default function ProjectSwitchConfirmModal({
  isOpen,
  currentScope,
  targetScope,
  activeTaladroName,
  activeTaladroProject,
  hasUnsavedChanges,
  onConfirm,
  onCancel,
}: ProjectSwitchConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-sm animate-fade-in text-left"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-switch-confirm-title"
    >
      <div className="glass-panel w-full max-w-md p-6 rounded-xl border border-cyan-500/35 bg-navy-900 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-navy-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-400 shrink-0">
              <Layers size={18} />
            </div>
            <div>
              <h3
                id="project-switch-confirm-title"
                className="text-sm font-black text-slate-100 uppercase tracking-wide"
              >
                ¿Cambiar proyecto a {targetScope}?
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Actual: <strong className="text-slate-200">{currentScope}</strong> → Nuevo:{' '}
                <strong className="text-cyan-400">{targetScope}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1 rounded-lg hover:bg-navy-800 cursor-pointer"
            aria-label="Cancelar cambio de proyecto"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed font-medium">
          Tienes abierto el sondaje <strong className="text-slate-100">{activeTaladroName}</strong> (
          <strong className="text-amber-400">{activeTaladroProject || 'otro proyecto'}</strong>). Al aceptar, se
          cerrará de la vista actual para cargar los registros de{' '}
          <strong className="text-cyan-400">{targetScope}</strong>.
        </p>

        <div
          className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs font-medium ${
            hasUnsavedChanges
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
              : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
          }`}
        >
          {hasUnsavedChanges ? (
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-400" />
          ) : (
            <ShieldCheck size={16} className="shrink-0 mt-0.5 text-emerald-400" />
          )}
          <span>
            {hasUnsavedChanges
              ? `No perderás tus avances: tus cambios sin guardar de ${activeTaladroName} quedarán respaldados automáticamente como borrador local en ${activeTaladroProject || 'su proyecto'} para cuando regreses.`
              : `No perderás tus datos: ${activeTaladroName} está sincronizado y permanecerá intacto en ${activeTaladroProject || 'su proyecto'}.`}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-navy-800">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-navy-950 border border-navy-800 text-slate-300 hover:bg-navy-850 transition-all active:scale-95 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 transition-all active:scale-95 cursor-pointer"
          >
            <CheckCircle2 size={14} />
            <span>Aceptar y cambiar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
