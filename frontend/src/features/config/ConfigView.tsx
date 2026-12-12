import { Settings } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';
import type { Taladro } from '../../types/taladro';

interface ConfigViewProps {
  activeTaladro: Taladro;
  onCollarChange: (updated: Taladro) => void;
}

/**
 * Vista de configuración predeterminada del sondaje activo (campaña, turno y diámetro).
 */
export default function ConfigView({ activeTaladro, onCollarChange }: ConfigViewProps) {
  return (
    <div className="space-y-4 max-w-2xl mx-auto w-full select-none">
      <SectionHeader
        icon={<Settings size={18} />}
        title="Configuración de Parámetros"
        subtitle={`Valores predeterminados aplicados a las corridas de ${activeTaladro.name}`}
      />

      <div className="glass-panel p-5 rounded-xl border border-navy-800 space-y-1 text-slate-300 text-xs">
        <div className="flex justify-between items-center py-3 border-b border-navy-800/70 gap-4">
          <span className="font-semibold text-slate-200">Campaña</span>
          <input
            type="text"
            value={activeTaladro.campana}
            onChange={(e) => onCollarChange({ ...activeTaladro, campana: e.target.value })}
            className="bg-navy-900 border border-navy-700 rounded-lg px-3 py-1.5 text-center w-40 text-xs font-semibold text-slate-100 focus:outline-none focus:border-cyan-500"
          />
        </div>
        <div className="flex justify-between items-center py-3 border-b border-navy-800/70 gap-4">
          <span className="font-semibold text-slate-200">Turno Predeterminado</span>
          <select
            value={activeTaladro.turno}
            onChange={(e) => onCollarChange({ ...activeTaladro, turno: e.target.value })}
            className="bg-navy-900 border border-navy-700 rounded-lg px-3 py-1.5 w-40 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="D">Día</option>
            <option value="N">Noche</option>
          </select>
        </div>
        <div className="flex justify-between items-center py-3 gap-4">
          <span className="font-semibold text-slate-200">Diámetro Predeterminado</span>
          <select
            value={activeTaladro.diametro}
            onChange={(e) => onCollarChange({ ...activeTaladro, diametro: e.target.value })}
            className="bg-navy-900 border border-navy-700 rounded-lg px-3 py-1.5 w-40 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="HQ3">HQ3</option>
            <option value="NQ3">NQ3</option>
            <option value="PQ3">PQ3</option>
          </select>
        </div>
      </div>
    </div>
  );
}
