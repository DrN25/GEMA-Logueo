import React from 'react';
import { Compass, ArrowLeft } from 'lucide-react';

interface NoTaladroSelectedViewProps {
  sectionLabel: string;
  onGoToDashboard: () => void;
}

const NoTaladroSelectedView: React.FC<NoTaladroSelectedViewProps> = ({
  sectionLabel,
  onGoToDashboard,
}) => {
  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="w-full max-w-md glass-panel rounded-2xl border border-navy-800 bg-navy-900/95 p-8 text-center shadow-2xl space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
          <Compass size={28} />
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-black text-slate-100 tracking-tight">
            Seleccione un taladro primero
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Para acceder a <span className="font-bold text-cyan-500">{sectionLabel}</span>, primero debe seleccionar o crear un taladro desde el panel principal.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToDashboard}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-sm transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} />
          Ir al Menú Principal
        </button>
      </div>
    </div>
  );
};

export default NoTaladroSelectedView;
