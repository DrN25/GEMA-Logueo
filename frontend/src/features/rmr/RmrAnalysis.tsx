import { useState, useMemo } from 'react';
import { TrendingUp, Search, RotateCcw, Database, Settings, Eye, EyeOff } from 'lucide-react';
import { LITHOLOGY_CATALOG } from '../../utils/catalogData';
import RmrGrid from './components/RmrGrid';
import RmrCharts from './components/RmrCharts';
import PolicyInput from '../../components/common/PolicyInput';
import { useRmrState } from './useRmrState';
import SectionHeader from '../../components/ui/SectionHeader';
import { LithologyTag } from '../../components/ui/LithologyTag';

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
    appliedLito,
    toggleQuickLito,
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

  const rmrLitoCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    (corridas || []).forEach((r) => {
      const code = (r.lito1 || '').trim().toUpperCase();
      if (!code || code === '-1' || code === '-') return;
      counts[code] = (counts[code] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [corridas]);

  return (
    <div className="h-full w-full flex flex-col select-none min-h-0 min-w-0 overflow-hidden gap-2.5">
      <SectionHeader
        icon={<TrendingUp size={18} />}
        title="Validación y Análisis de RMR"
        subtitle="Evaluación geomecánica en tiempo real del Rock Mass Rating (RMR'76 y RMR'89) por corridas"
        className="shrink-0"
        actions={
          <button
            type="button"
            onClick={() => setShowOverview(!showOverview)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-sm whitespace-nowrap ${
              showOverview
                ? 'bg-navy-900/90 border-navy-700 text-slate-300 hover:text-slate-100 hover:bg-navy-850'
                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
            }`}
            title={showOverview ? 'Ocultar gráficos y KPIs para maximizar tabla' : 'Mostrar gráficos y KPIs'}
          >
            {showOverview ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>{showOverview ? 'Modo Enfoque' : 'Mostrar Panel RMR'}</span>
          </button>
        }
      />

      {/* SECCIÓN SUPERIOR COLAPSABLE: FILTROS + KPIs + GRÁFICOS */}
      {showOverview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-3 shrink-0 max-h-[46vh] lg:max-h-none overflow-y-auto lg:overflow-visible pr-0.5">
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-2.5 min-w-0 h-full">
            {/* Tarjeta de Filtros */}
            <div className="glass-panel p-3.5 rounded-xl border border-navy-800/80 bg-navy-900/40 space-y-3 shadow-lg">
              <div className="flex items-center justify-between gap-2 border-b border-navy-800/70 pb-2">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Filtros de Análisis
                </span>
                <div className="flex items-center gap-1.5 bg-navy-950/80 border border-navy-800 rounded-md px-2 py-0.5 text-xs text-slate-400 font-bold whitespace-nowrap shrink-0">
                  <Database size={12} className="text-cyan-400 shrink-0" />
                  <span className="text-cyan-300">{filteredCorridas.length}</span>
                  <span>reg.</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1 min-w-0">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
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
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                    Profundidad Máx.
                  </label>
                  <PolicyInput
                    specOverride={{
                      kind: 'decimal',
                      decimals: 2,
                      int_digits: 4,
                      min: 0,
                      max: 9999.99,
                      allow_minus_one: false,
                    }}
                    placeholder="Ej. 150"
                    value={filterMaxDepth}
                    onValueChange={(val) => setFilterMaxDepth(val === '' ? '' : String(val))}
                    className="w-full bg-navy-950 border border-navy-800 hover:border-navy-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleApplyFilters}
                  className="flex items-center justify-center gap-1.5 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 whitespace-nowrap cursor-pointer"
                >
                  <Search size={12} />
                  <span>Filtrar</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="flex items-center justify-center gap-1.5 bg-navy-900 hover:bg-navy-850 text-slate-300 hover:text-slate-100 border border-navy-700 px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw size={12} />
                  <span>Limpiar</span>
                </button>
              </div>

              {rmrLitoCounts.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-navy-800/70">
                  {rmrLitoCounts.slice(0, 8).map(([code, count]) => {
                    const active = appliedLito.trim().toUpperCase() === code;
                    const dimmed = Boolean(appliedLito) && !active;
                    return (
                      <LithologyTag
                        key={code}
                        code={code}
                        count={count}
                        active={active}
                        dimmed={dimmed}
                        onClick={() => toggleQuickLito(code)}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tarjetas KPIs alineadas al borde inferior del panel de gráficos */}
            <div className="flex-1 grid grid-cols-3 gap-2.5 min-h-[96px]">
              <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 backdrop-blur-md flex flex-col justify-between shadow-sm min-w-0">
                <span className="text-xs font-black text-amber-400 uppercase tracking-wider block truncate">
                  RMR &apos;76
                </span>
                <span className="text-xl xl:text-2xl font-black text-amber-300 block tracking-tight leading-none my-1">
                  {avgRmr76}
                </span>
                <span className="inline-block w-fit text-xs text-amber-300 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold truncate max-w-full">
                  {getRockClass(parseFloat(avgRmr76))}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-purple-500/35 bg-purple-500/10 backdrop-blur-md flex flex-col justify-between shadow-sm min-w-0">
                <span className="text-xs font-black text-purple-400 uppercase tracking-wider block truncate">
                  RMR &apos;89
                </span>
                <span className="text-xl xl:text-2xl font-black text-purple-300 block tracking-tight leading-none my-1">
                  {avgRmr89}
                </span>
                <span className="inline-block w-fit text-xs text-purple-300 bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.5 rounded font-bold truncate max-w-full">
                  {getRockClass(parseFloat(avgRmr89))}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-cyan-500/35 bg-cyan-500/10 backdrop-blur-md flex flex-col justify-between shadow-sm min-w-0">
                <span className="text-xs font-black text-cyan-400 uppercase tracking-wider block truncate">
                  RQD Prom.
                </span>
                <span className="text-xl xl:text-2xl font-black text-cyan-300 block tracking-tight leading-none my-1">
                  {avgRqd}%
                </span>
                <span className="inline-block w-fit text-xs text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-1.5 py-0.5 rounded font-bold truncate max-w-full">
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

          <div className="lg:col-span-7 xl:col-span-8 flex flex-col min-w-0 h-full">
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
              <span className="text-xs font-black text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md tracking-wider uppercase whitespace-nowrap">
                {activeTaladroName}
              </span>
              <span className="text-xs font-bold text-slate-400 truncate max-w-[140px]">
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
