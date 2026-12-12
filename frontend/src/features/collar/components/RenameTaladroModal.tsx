import React from 'react';
import { AlertTriangle, CheckCircle2, Edit2, X } from 'lucide-react';

interface RenameTaladroModalProps {
  isOpen: boolean;
  currentName: string;
  tempName: string;
  onTempNameChange: (val: string) => void;
  isDuplicateName: boolean;
  isEmptyName: boolean;
  isNameChanged: boolean;
  isValidNewName: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

/**
 * Modal de renombrado seguro del código de sondaje con validación de unicidad.
 */
export default function RenameTaladroModal({
  isOpen,
  currentName,
  tempName,
  onTempNameChange,
  isDuplicateName,
  isEmptyName,
  isNameChanged,
  isValidNewName,
  onSubmit,
  onClose,
}: RenameTaladroModalProps) {
  if (!isOpen) return null;

  const cleanTempName = tempName.trim().toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fade-in text-left">
      <div className="glass-panel w-full max-w-md p-6 rounded-xl border border-navy-800 space-y-4 shadow-2xl bg-navy-900/95">
        <div className="flex justify-between items-center border-b border-navy-800 pb-3">
          <div className="flex items-center gap-2">
            <Edit2 size={16} className="text-cyan-400" />
            <h3 className="text-sm font-black text-slate-100 tracking-wide uppercase">
              Renombrar Código de Sondaje
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1 rounded-lg hover:bg-navy-800 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
              Código Actual: <span className="text-slate-200 font-bold">{currentName}</span>
            </label>
            <div className="relative">
              <input
                type="text"
                autoFocus
                maxLength={25}
                placeholder="ej. FEGT25-002"
                value={tempName}
                onChange={(e) => onTempNameChange(e.target.value.toUpperCase())}
                className={`w-full bg-navy-950 border rounded-lg px-4 py-2 text-slate-100 text-xs focus:outline-none font-bold tracking-wider ${
                  isDuplicateName || isEmptyName
                    ? 'border-rose-500/80 text-rose-300 focus:ring-1 focus:ring-rose-500'
                    : isNameChanged
                      ? 'border-emerald-500/80 text-emerald-300 focus:ring-1 focus:ring-emerald-500'
                      : 'border-navy-800 focus:ring-cyan-500'
                }`}
              />
              {isDuplicateName || isEmptyName ? (
                <AlertTriangle size={16} className="absolute right-3 top-2.5 text-rose-500 animate-pulse" />
              ) : isNameChanged ? (
                <CheckCircle2 size={16} className="absolute right-3 top-2.5 text-emerald-500" />
              ) : (
                <CheckCircle2 size={16} className="absolute right-3 top-2.5 text-slate-600" />
              )}
            </div>

            {isDuplicateName && (
              <p className="text-xs font-bold text-rose-400 mt-1 flex items-center gap-1">
                <AlertTriangle size={12} />
                <span>El código '{cleanTempName}' ya pertenece a otro sondaje en el proyecto.</span>
              </p>
            )}
            {isEmptyName && (
              <p className="text-xs font-bold text-rose-400 mt-1 flex items-center gap-1">
                <AlertTriangle size={12} />
                <span>El código de taladro no puede estar vacío.</span>
              </p>
            )}
            {isNameChanged && !isDuplicateName && !isEmptyName && (
              <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
                <CheckCircle2 size={12} />
                <span>Código único disponible para renombrar.</span>
              </p>
            )}
          </div>

          <div className="flex gap-2 justify-end pt-3 border-t border-navy-800">
            <button
              type="button"
              onClick={onClose}
              className="bg-navy-900 border border-navy-800 hover:bg-navy-850 text-slate-400 px-4 py-2 rounded-lg text-xs font-semibold transition-all active:scale-95 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!isValidNewName}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 ${
                isValidNewName
                  ? 'bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 cursor-pointer'
                  : 'bg-navy-900 border border-navy-800 text-slate-600 cursor-not-allowed opacity-50'
              }`}
            >
              Aplicar Renombrado
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
