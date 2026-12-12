import { useState } from 'react';
import { TrendingUp, Search, RotateCcw, Database, Settings, Eye, EyeOff } from 'lucide-react';
import { LITHOLOGY_CATALOG } from '../../utils/catalogData';
import RmrGrid from './components/RmrGrid';
import RmrCharts from './components/RmrCharts';
import { useRmrState } from './useRmrState';

function getRockClass(rmrScore: number): string {
  if (rmrScore >= 81) return 'Muy Buena';
  if (rmrScore >= 61) return 'Buena';
  if (rmrScore >= 41) return 'Regular';
  if (rmrScore >= 21) return 'Mala';
  return 'Muy Mala';
}

interface Corrida {
  corrida: number;
  de: number;
  a: number;
  rec_m: number;
  rqd_m: number;
  lrf_m: number;
  small_frag_m: number;
  lito1: string;
  lito2?: string;
  lito3?: string;
  resistencia: string;
  abertura: number;
  rugosidad: number;
  jrc10: number;
  intemperismo: string;
  relleno1: string;
  espesor: number;
  agua_obs: string;
  frac_nat: number;
  tipo_est1?: string;
}

interface RmrAnalysisProps {
  corridas: Corrida[];
  waterTableM: number;
  activeTaladroName: string;
  geologo: string;
  fecha: string;
  darkMode?: boolean;
}

export default function RmrAnalysis({
  corridas = [],
  waterTableM,
  activeTaladroName,
  geologo,
  fecha,
  darkMode = true,
}: RmrAnalysisProps) {
  const [showOverview, setShowOverview] = useState(true);

  const {
    filterLito,
    setFilterLito,
    filterMaxDepth,
    setFilterMaxDepth,
    showAllColumns,
    setShowAllColumns,
    hoveredPointBien,
    setHoveredPointBien,
    hoveredPointPh,
    setHoveredPointPh,
    handleApplyFilters,
    handleClearFilters,
    filteredCorridas,
    calculatedRows,
    avgRmr89,
    avgRmr76,
    avgRqd,
    scatterBien = [],
    scatterPh = [],
  } = useRmrState({
    corridas,
    waterTableM,
  });

  return (
    <div className="h-full w-full flex flex-col select-none min-h-0 min-w-0 overflow-hidden gap-2.5">
      {/* Cabecera unificada con el resto de módulos + Modo Enfoque */}
      <div className="glass-panel p-3 sm:p-3.5 rounded-xl border border-navy-800/80 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 shadow-lg bg-navy-900/40 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shrink-0">
            <TrendingUp size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-100 tracking-wide truncate">
              Validación y Análisis de RMR
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              Evaluación geomecánica en tiempo real del Rock Mass Rating (RMR&apos;76 y RMR&apos;89) por corridas
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowOverview(!showOverview)}
          className={`shrink-0 self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-sm whitespace-nowrap ${
            showOverview
              ? 'bg-navy-900/90 border-navy-700 text-slate-300 hover:text-slate-100 hover:bg-navy-850'
              : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
          }`}
          title={showOverview ? 'Ocultar gráficos y KPIs para maximizar tabla' : 'Mostrar gráficos y KPIs'}
        >
          {showOverview ? <EyeOff size={13} /> : <Eye size={13} />}
          <span>{showOverview ? 'Modo Enfoque' : 'Mostrar Panel RMR'}</span>
        </button>
      </div>

      {/* SECCIÓN SUPERIOR COLAPSABLE: FILTROS + KPIs + GRÁFICOS */}
      {showOverview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 shrink-0 max-h-[42vh] lg:max-h-none overflow-y-auto lg:overflow-visible pr-0.5">
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-2.5 min-w-0">
            {/* Filtros sin colisiones en 768px / 1024px */}
            <div className="glass-panel p-3 sm:p-3.5 rounded-xl border border-navy-800/80 bg-navy-900/40 space-y-3 shadow-lg flex flex-col justify-between">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1 min-w-0">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Lito Principal
                  </label>
                  <select
                    value={filterLito}
                    onChange={(e) => setFilterLito(e.target.value)}
                    className="w-full bg-navy-950 border border-navy-800 hover:border-navy-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  >
                    <option value="">TODAS</option>
                    {Object.keys(LITHOLOGY_CATALOG).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 min-w-0">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Profundidad Máx.
                  </label>
                  <input
                    type="number"
                    placeholder="Ej. 150"
                    value={filterMaxDepth}
                    onChange={(e) => setFilterMaxDepth(e.target.value)}
                    className="w-full bg-navy-950 border border-navy-800 hover:border-navy-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-navy-800/60">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    className="flex items-center gap-1.5 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 whitespace-nowrap cursor-pointer"
                  >
                    <Search size={12} />
                    <span>Filtrar</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="flex items-center gap-1.5 bg-navy-900 hover:bg-navy-850 text-slate-300 hover:text-slate-100 border border-navy-700 px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw size={12} />
                    <span>Limpiar</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 bg-navy-950/80 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 font-bold whitespace-nowrap shrink-0">
                  <Database size={13} className="text-cyan-400 shrink-0" />
                  <span className="text-cyan-300">{filteredCorridas.length}</span>
                  <span>reg.</span>
                </div>
              </div>
            </div>

            {/* Tarjetas KPIs */}
            <div className="grid grid-cols-3 gap-2">
              <div className="glass-panel p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 flex flex-col justify-between shadow-md min-w-0">
                <div className="min-w-0">
                  <span className="text-[9px] font-black text-amber-400 uppercase tracking-wider block truncate">
                    RMR &apos;76 Medio
                  </span>
                  <span className="text-base font-extrabold text-amber-300 block tracking-tight mt-0.5">
                    {avgRmr76}
                  </span>
                </div>
                <span className="text-[10px] text-amber-400/90 font-bold block truncate">
                  {getRockClass(parseFloat(avgRmr76))}
                </span>
              </div>

              <div className="glass-panel p-2.5 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 flex flex-col justify-between shadow-md min-w-0">
                <div className="min-w-0">
                  <span className="text-[9px] font-black text-fuchsia-400 uppercase tracking-wider block truncate">
                    RMR &apos;89 Medio
                  </span>
                  <span className="text-base font-extrabold text-fuchsia-300 block tracking-tight mt-0.5">
                    {avgRmr89}
                  </span>
                </div>
                <span className="text-[10px] text-fuchsia-400/90 font-bold block truncate">
                  {getRockClass(parseFloat(avgRmr89))}
                </span>
              </div>

              <div className="glass-panel p-2.5 rounded-xl border border-purple-500/30 bg-purple-500/10 flex flex-col justify-between shadow-md min-w-0">
                <div className="min-w-0">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block truncate">
                    RQD Promedio
                  </span>
                  <span className="text-base font-extrabold text-purple-400 block tracking-tight mt-0.5">
                    {avgRqd}%
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-bold block truncate">
                  {parseFloat(avgRqd) >= 90
                    ? 'Excelente'
                    : parseFloat(avgRqd) >= 75
                      ? 'Bueno'
                      : parseFloat(avgRqd) >= 50
                        ? 'Regular'
                        : 'Malo'}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 xl:col-span-8 flex flex-col min-w-0">
            <RmrCharts
              activeTaladroName={activeTaladroName}
              scatterBien={scatterBien}
              scatterPh={scatterPh}
              hoveredPointBien={hoveredPointBien}
              setHoveredPointBien={setHoveredPointBien}
              hoveredPointPh={hoveredPointPh}
              setHoveredPointPh={setHoveredPointPh}
            />
          </div>
        </div>
      )}

      {/* SECCIÓN INFERIOR: BARRA + GRILLA VIRTUALIZADA */}
      <div className="flex-1 min-h-0 min-w-0 flex flex-col gap-2">
        <div className="shrink-0 flex flex-wrap justify-between items-center gap-2 bg-navy-900/60 p-2 sm:p-2.5 rounded-xl border border-navy-800 backdrop-blur-md shadow-md">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="flex items-center gap-2 border-r border-navy-800 pr-2.5 mr-0.5">
              <span className="text-[11px] font-black text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md tracking-wider uppercase whitespace-nowrap">
                {activeTaladroName}
              </span>
              <span className="text-[11px] font-bold text-slate-400 truncate max-w-[140px]">
                {geologo && String(geologo).trim() !== '' ? geologo : 'Sin geólogo'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-navy-950/80 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 shadow-inner whitespace-nowrap">
              <span className="text-cyan-300 font-bold">{filteredCorridas.length}</span>
              <span className="text-slate-400 font-medium">regs.</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAllColumns(!showAllColumns)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border shadow-sm active:scale-95 cursor-pointer whitespace-nowrap ${
              !showAllColumns
                ? 'bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20'
                : 'bg-navy-900 border-navy-700 text-slate-300 hover:text-slate-100 hover:bg-navy-850'
            }`}
          >
            <Settings
              size={13}
              className={!showAllColumns ? 'rotate-90 transition-transform duration-300' : 'transition-transform duration-300'}
            />
            <span>{showAllColumns ? 'Solo RMR' : 'Mostrar Todo'}</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 min-w-0 flex flex-col">
          <RmrGrid
            calculatedRows={calculatedRows}
            activeTaladroName={activeTaladroName}
            geologo={geologo}
            fecha={fecha}
            showAllColumns={showAllColumns}
            darkMode={darkMode}
          />
        </div>
      </div>
    </div>
  );
}
