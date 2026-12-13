import { useMemo, useState } from 'react';
import { phTeoricoFn } from '../useRmrState';
import { type DashPoint } from '../../dashboard/rqdDashboardHelpers';
import BieniawskiChartSection from '../../dashboard/BieniawskiChartSection';
import PriestHudsonChartSection from '../../dashboard/PriestHudsonChartSection';
import { FullscreenButton, FullscreenModal } from '../../../components/ui/FullscreenModal';

interface RmrChartsProps {
  activeTaladroName: string;
  scatterBien?: any[];
  scatterPh?: any[];
  hoveredPointBien?: any;
  setHoveredPointBien?: (val: any) => void;
  hoveredPointPh?: any;
  setHoveredPointPh?: (val: any) => void;
}

export default function RmrCharts({
  activeTaladroName,
  scatterBien = [],
  scatterPh = [],
}: RmrChartsProps) {
  const [expandedChart, setExpandedChart] = useState<'bien' | 'ph' | null>(null);

  const normalizedBien = useMemo<DashPoint[]>(
    () =>
      (scatterBien || []).map((p) => ({
        ...p,
        taladro: p.taladro || activeTaladroName,
        corrida: String(p.corrida ?? ''),
      })),
    [scatterBien, activeTaladroName]
  );

  const normalizedPh = useMemo<DashPoint[]>(
    () =>
      (scatterPh || []).map((p) => ({
        ...p,
        taladro: p.taladro || activeTaladroName,
        corrida: String(p.corrida ?? ''),
      })),
    [scatterPh, activeTaladroName]
  );

  const phSuaveLine = useMemo(() => {
    const pts = [];
    for (let ff = 0; ff <= 40; ff += 1) {
      pts.push({ x: ff, y: parseFloat(phTeoricoFn(ff).toFixed(2)) });
    }
    return pts;
  }, []);

  return (
    <div className="glass-panel p-3.5 sm:p-4 rounded-xl border border-navy-800/80 space-y-2.5 shadow-lg bg-navy-900/40 relative overflow-hidden animate-fade-in flex flex-col justify-between h-full min-h-[210px] xl:min-h-[240px]">
      <div className="flex justify-between items-center gap-2 border-b border-navy-800/80 pb-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-xs sm:text-sm font-bold text-slate-100 tracking-wide flex items-center gap-1.5 min-w-0">
            <span className="truncate">Gráficos de Consistencia y Control de Calidad</span>
            <span className="text-xs font-normal text-slate-400 italic shrink-0">({activeTaladroName})</span>
          </h3>
        </div>
        <span className="text-xs bg-navy-900 border border-navy-700 rounded px-2 py-0.5 text-slate-300 uppercase font-bold shrink-0">QA/QC</span>
      </div>

      {/* Grid de gráficos lado a lado reutilizando los mismos componentes de Validación Espaciamiento */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
        <div className="relative flex flex-col justify-center min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate">
              Bieniawski (1989) — RQD / Espaciamiento
            </span>
            <FullscreenButton onClick={() => setExpandedChart('bien')} />
          </div>
          <BieniawskiChartSection
            scatterBien={normalizedBien}
            colorByLithology
            chartHeight={195}
            minChartWidth={0}
            compact
          />
        </div>

        <div className="relative flex flex-col justify-center min-w-0 border-t md:border-t-0 md:border-l border-navy-800 md:pl-4 pt-4 md:pt-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate">
              Priest &amp; Hudson (1976) — RQD / FF/m
            </span>
            <FullscreenButton onClick={() => setExpandedChart('ph')} />
          </div>
          <PriestHudsonChartSection
            scatterPh={normalizedPh}
            phSuaveLine={phSuaveLine}
            colorByLithology
            chartHeight={195}
            minChartWidth={0}
            compact
          />
        </div>
      </div>

      <FullscreenModal
        isOpen={expandedChart !== null}
        onClose={() => setExpandedChart(null)}
        title={
          expandedChart === 'bien'
            ? `Bieniawski (1989) — RQD vs Espaciamiento (${activeTaladroName})`
            : `Priest & Hudson (1976) — RQD vs FF/m (${activeTaladroName})`
        }
        subtitle={
          expandedChart === 'bien'
            ? 'Diagrama logarítmico para comprobar la correspondencia empírica de calidad.'
            : 'Densidad lineal de fracturación empírica en matriz geomecánica.'
        }
      >
        {expandedChart === 'bien' ? (
          <BieniawskiChartSection
            scatterBien={normalizedBien}
            colorByLithology
            chartHeight={540}
          />
        ) : (
          <PriestHudsonChartSection
            scatterPh={normalizedPh}
            phSuaveLine={phSuaveLine}
            colorByLithology
            chartHeight={540}
          />
        )}
      </FullscreenModal>
    </div>
  );
}