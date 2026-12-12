import { Construction, Database } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';

/**
 * Vista informativa del módulo futuro de interoperabilidad masiva BCP / Leapfrog / gINT / Vulcan.
 */
export default function ImportModulePlaceholder() {
  return (
    <div className="space-y-4 max-w-2xl mx-auto w-full select-none">
      <SectionHeader
        icon={<Database size={18} />}
        title="Importación y Exportación de Datos"
        subtitle="Interoperabilidad estructurada para software geotécnico minero"
        badge={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-xs font-bold">
            <Construction size={12} />
            <span>Módulo en progreso</span>
          </span>
        }
      />

      <div className="glass-panel p-6 rounded-xl border border-navy-800 space-y-4 text-center text-slate-300 shadow-lg">
        <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
          Este módulo facilitará la importación directa de datos históricos en formato BCP y la exportación unificada de registros a plantillas estructuradas para{' '}
          <span className="text-slate-100 font-semibold">Leapfrog</span>,{' '}
          <span className="text-slate-100 font-semibold">gINT</span> y{' '}
          <span className="text-slate-100 font-semibold">Vulcan</span>.
        </p>
        <div className="pt-3 border-t border-navy-800/70 max-w-md mx-auto">
          <p className="text-xs text-slate-400">
            La conexión con SQL Server local está activa y las rutinas de persistencia normalizadas están disponibles en el backend.
          </p>
        </div>
      </div>
    </div>
  );
}
