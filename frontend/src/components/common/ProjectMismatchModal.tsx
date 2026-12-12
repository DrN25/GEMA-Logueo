import { AlertTriangle, Layers, X } from 'lucide-react';
import type { ConcreteProject, ProjectScope } from '../../utils/projectScope';

interface ProjectMismatchModalProps {
  isOpen: boolean;
  currentScope: ProjectScope;
  targetProject: ConcreteProject;
  taladroName?: string;
  actionVerb?: 'crear' | 'guardar' | 'asignar';
  onSwitchToTargetAndProceed: () => void;
  onSwitchToTodosAndProceed: () => void;
  onCancel: () => void;
}

/**
 * Modal que resuelve conflictos cuando el usuario intenta crear o guardar un sondaje
 * en un proyecto distinto al seleccionado actualmente en la barra lateral.
 */
export default function ProjectMismatchModal({
  isOpen,
  currentScope,
  targetProject,
  taladroName,
  actionVerb = 'crear',
  onSwitchToTargetAndProceed,
  onSwitchToTodosAndProceed,
  onCancel,
}: ProjectMismatchModalProps) {
  if (!isOpen) return null;

  const isAssign = actionVerb === 'asignar';
  const verbLabel = actionVerb === 'guardar' ? 'guardar' : isAssign ? 'asignar' : 'crear';
  const subjectText = taladroName ? `el taladro "${taladroName}"` : 'este taladro';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-sm animate-fade-in text-left"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-mismatch-title"
    >
      <div className="glass-panel w-full max-w-md p-6 rounded-xl border border-amber-500/40 bg-navy-900 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-navy-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-400 shrink-0">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h3
                id="project-mismatch-title"
                className="text-sm font-black text-slate-100 uppercase tracking-wide"
              >
                Proyecto distinto al actual
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Selector actual: <strong className="text-cyan-400">{currentScope}</strong> · Elegido:{' '}
                <strong className="text-amber-400">{targetProject}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1 rounded-lg hover:bg-navy-800 cursor-pointer"
            aria-label="Cerrar aviso"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed font-medium">
          {isAssign ? (
            <>
              Para asignar {subjectText} a <strong className="text-slate-100">{targetProject}</strong>, debes cambiar la
              selección del proyecto en la barra lateral a <strong className="text-amber-400">{targetProject}</strong>{' '}
              o a <strong className="text-cyan-400">Todos</strong>.
            </>
          ) : (
            <>
              Para {verbLabel} {subjectText} en <strong className="text-slate-100">{targetProject}</strong>, debes
              cambiar la selección del proyecto en la barra lateral a{' '}
              <strong className="text-amber-400">{targetProject}</strong> o a{' '}
              <strong className="text-cyan-400">Todos</strong>.
            </>
          )}
        </p>

        <div className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={onSwitchToTargetAndProceed}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 transition-all active:scale-[0.99] cursor-pointer"
          >
            <Layers size={14} />
            <span>{isAssign ? `Cambiar a ${targetProject}` : `Cambiar a ${targetProject} y ${verbLabel}`}</span>
          </button>

          <button
            type="button"
            onClick={onSwitchToTodosAndProceed}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 transition-all active:scale-[0.99] cursor-pointer"
          >
            <Layers size={14} />
            <span>{isAssign ? 'Cambiar a Todos' : `Cambiar a Todos y ${verbLabel}`}</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full px-4 py-2 rounded-lg text-xs font-semibold bg-navy-950 border border-navy-800 text-slate-300 hover:bg-navy-850 transition-all cursor-pointer mt-1"
          >
            {isAssign ? 'Cancelar' : 'Volver y corregir'}
          </button>
        </div>
      </div>
    </div>
  );
}
