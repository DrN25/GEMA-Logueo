import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  MapPin,
  User,
  LayoutGrid,
  Trash2,
  Construction,
  TrendingUp,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  ChevronDown,
  Activity,
  RotateCcw,
  ArrowUpDown
} from 'lucide-react';

import type { PendingTaladroSummary } from '../../utils/taladroRegistry';
import { TALADRO_SOURCE_LABELS } from '../../utils/taladroRegistry';
import CreateTaladroModal from './components/CreateTaladroModal';
import { getDynamicFallbackCampanas } from '../../utils/campanaUtils';
import {
  PROJECT_ALL_OPTION,
  PROJECT_OPTIONS,
  getProjectBadgeClass,
  type ProjectScope,
} from '../../utils/projectScope';

import type { TaladroSummary } from '../../types/taladro';
export type { TaladroSummary };

export interface DashboardKPIs {
  total_taladros: number;
  perf_total_m: number;
  perf_total_hoy: number;
  rmr_76_promedio?: number | null;
  rmr_promedio: number;
  rqd_promedio: number;
  geologo_mas_reciente: string;
}

export interface AdvancedFiltersState {
  proyecto: string;
  geologo: string;
  diametro: string;
  rqdMin: string;
  rqdMax: string;
  rmr76Min: string;
  rmr76Max: string;
  rmr89Min: string;
  rmr89Max: string;
}

export type DashboardSortCol =
  | 'fecha_registro'
  | 'name'
  | 'proyecto'
  | 'perf_total'
  | 'rqd_pct'
  | 'rmr_76'
  | 'rmr_89'
  | 'corridas_count'
  | 'estructuras_count'
  | 'plt_count';

export const EMPTY_ADVANCED_FILTERS: AdvancedFiltersState = {
  proyecto: '',
  geologo: '',
  diametro: '',
  rqdMin: '',
  rqdMax: '',
  rmr76Min: '',
  rmr76Max: '',
  rmr89Min: '',
  rmr89Max: '',
};

/** Sanitiza entrada numérica decimal [0..100] con hasta 2 decimales sin usar <input type="number"> (evita cambios con scroll). */
function sanitizePercentRangeInput(raw: string): string | null {
  const clean = raw.replace(',', '.').trim();
  if (clean === '') return '';
  if (!/^\d{0,3}(\.\d{0,2})?$/.test(clean)) return null;
  const num = Number(clean);
  if (!Number.isFinite(num) || num > 100) return null;
  return clean;
}

interface DashboardProps {
  taladros: TaladroSummary[];
  kpis: DashboardKPIs | null;
  page: number;
  pageSize: number;
  totalFiltered: number;
  totalPages: number;
  loading: boolean;
  kpisLoading?: boolean;
  searchTerm: string;
  activeDateRange: string;
  pendingTaladros?: PendingTaladroSummary[];
  pendingTaladroNames?: string[];
  orderBy: DashboardSortCol;
  orderDir: 'asc' | 'desc';
  onSortChange: (col: DashboardSortCol) => void;
  onApplyAllFilters: (codigo: string, isGlobal: boolean, adv: AdvancedFiltersState) => void;
  onClearAllFilters: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onFilterChange: (filters: { dateRange?: string }) => void;
  onAdvancedFiltersChange: (filters: AdvancedFiltersState) => void;
  advancedFilters: AdvancedFiltersState;
  selectedProject: ProjectScope;
  onSwitchProjectScope: (newScope: ProjectScope) => void;
  checkNameExists?: (name: string) => Promise<{ exists: boolean; proyecto?: string | null }>;
  onSelectTaladro: (name: string) => void;
  onCreateTaladro: (newTaladro: any) => void;
  onDeleteTaladro: (name: string) => void;
}

export const formatCampanaLabel = (str: string): string => {
  if (!str) return '';
  return str.replace(/^CAMPAÑA\s*/i, '').replace(/^CAMPAÑA_/i, '').trim();
};

export default function Dashboard({
  taladros,
  kpis,
  page,
  pageSize,
  totalFiltered,
  totalPages,
  loading,
  kpisLoading = false,
  searchTerm,
  activeDateRange,
  pendingTaladros = [],
  pendingTaladroNames = [],
  orderBy,
  orderDir,
  onSortChange,
  onApplyAllFilters,
  onClearAllFilters,
  onPageChange,
  onPageSizeChange,
  onFilterChange,
  onAdvancedFiltersChange,
  advancedFilters,
  selectedProject,
  onSwitchProjectScope,
  checkNameExists,
  onSelectTaladro,
  onCreateTaladro,
  onDeleteTaladro,
  availableCampanas = getDynamicFallbackCampanas(),
  onRegisterCampana,
}: DashboardProps & { availableCampanas?: string[]; onRegisterCampana?: (yearOrName: string) => Promise<string | null> }) {
  const [showModal, setShowModal] = useState(false);

  // Borradores locales dentro de Filtros avanzados (estilo GEMA-Mapeo: siempre respeta rango activo)
  const [localCodigo, setLocalCodigo] = useState(searchTerm);
  const [localAdv, setLocalAdv] = useState<AdvancedFiltersState>(advancedFilters);
  const [filtersOpen, setFiltersOpen] = useState<boolean>(() => Boolean(
    searchTerm.trim() ||
    (selectedProject === PROJECT_ALL_OPTION && advancedFilters.proyecto.trim()) ||
    advancedFilters.geologo.trim() ||
    advancedFilters.diametro.trim() ||
    advancedFilters.rqdMin.trim() ||
    advancedFilters.rqdMax.trim() ||
    advancedFilters.rmr76Min.trim() ||
    advancedFilters.rmr76Max.trim() ||
    advancedFilters.rmr89Min.trim() ||
    advancedFilters.rmr89Max.trim()
  ));

  useEffect(() => {
    setLocalCodigo(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    setLocalAdv({
      ...advancedFilters,
      proyecto: selectedProject === PROJECT_ALL_OPTION ? advancedFilters.proyecto : selectedProject,
    });
  }, [selectedProject, advancedFilters]);

  const appliedFiltersCount = [
    searchTerm.trim(),
    selectedProject === PROJECT_ALL_OPTION ? advancedFilters.proyecto.trim() : '',
    advancedFilters.geologo.trim(),
    advancedFilters.diametro.trim(),
    advancedFilters.rqdMin.trim(),
    advancedFilters.rqdMax.trim(),
    advancedFilters.rmr76Min.trim(),
    advancedFilters.rmr76Max.trim(),
    advancedFilters.rmr89Min.trim(),
    advancedFilters.rmr89Max.trim(),
  ].filter(Boolean).length;

  const hasAppliedFilters = appliedFiltersCount > 0;

  useEffect(() => {
    if (hasAppliedFilters) setFiltersOpen(true);
  }, [hasAppliedFilters]);
  const hasDraftInputs = Boolean(
    localCodigo.trim() ||
    (selectedProject === PROJECT_ALL_OPTION && localAdv.proyecto.trim()) ||
    localAdv.geologo.trim() ||
    localAdv.diametro.trim() ||
    localAdv.rqdMin.trim() ||
    localAdv.rqdMax.trim() ||
    localAdv.rmr76Min.trim() ||
    localAdv.rmr76Max.trim() ||
    localAdv.rmr89Min.trim() ||
    localAdv.rmr89Max.trim()
  );

  const applyAllFilters = () => {
    onApplyAllFilters(localCodigo.trim(), false, {
      ...localAdv,
      proyecto: selectedProject === PROJECT_ALL_OPTION ? localAdv.proyecto : '',
    });
  };

  const clearAllFilters = () => {
    setLocalCodigo('');
    setLocalAdv({
      ...EMPTY_ADVANCED_FILTERS,
      proyecto: selectedProject === PROJECT_ALL_OPTION ? '' : selectedProject,
    });
    onClearAllFilters();
  };

  const renderSortIcon = (col: DashboardSortCol) => (
    <ArrowUpDown
      size={12}
      className={
        orderBy === col
          ? `text-cyan-400 ${orderDir === 'asc' ? 'rotate-180' : ''} transition-transform`
          : 'opacity-50'
      }
    />
  );

  const formatDate = (d: Date) => {
    const day = d.getDate().toString().padStart(2, '0');
    const month = d.toLocaleDateString('es-ES', { month: 'short' }).toUpperCase().replace('.', '');
    const weekday = d.toLocaleDateString('es-ES', { weekday: 'long' });
    return `${day} ${month} · ${weekday.charAt(0).toUpperCase() + weekday.slice(1)}`;
  };

  const dateObj = new Date();
  const filterLabel = activeDateRange === 'hoy' ? 'Hoy' :
    activeDateRange === 'ayer' ? 'Ayer' :
      activeDateRange === 'semana' ? 'Últimos 7 días' :
        activeDateRange === 'mes' ? 'Últimos 30 días' :
          activeDateRange === 'ano' ? 'Este año' : 'Todo';

  const totalGlobal = kpis?.total_taladros || taladros.length;
  const kpiSubset = kpisLoading
    ? 'Actualizando métricas...'
    : totalFiltered !== totalGlobal
      ? `Sobre ${totalFiltered.toLocaleString()} sondajes de ${totalGlobal.toLocaleString()} totales`
      : `Total: ${totalGlobal.toLocaleString()} sondajes`;

  return (
    <div className="space-y-6 select-none w-full animate-fade-in text-left">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-100 tracking-wide flex flex-wrap items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
            <span>Panel de Control de Logueo Geotécnico de Sondajes</span>
            {selectedProject !== PROJECT_ALL_OPTION && (
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getProjectBadgeClass(selectedProject)}`}>
                {selectedProject}
              </span>
            )}
          </h2>
          <p className="text-slate-400 text-xs mt-1 font-semibold">{kpiSubset}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-400 font-bold transition-all duration-200 active:scale-95 shadow-[0_0_12px_rgba(6,182,212,0.12)] px-4 py-2 rounded-lg text-xs cursor-pointer"
          >
            <Plus size={16} />
            <span>Crear Nuevo Taladro</span>
          </button>
        </div>
      </div>

      {/* Date Range Chips Filter */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'hoy', label: 'Hoy' },
          { key: 'ayer', label: 'Ayer' },
          { key: 'semana', label: 'Últimos 7 días' },
          { key: 'mes', label: 'Últimos 30 días' },
          { key: 'ano', label: 'Este año' },
          { key: 'todo', label: 'Todo' },
        ].map(chip => (
          <button
            key={chip.key}
            onClick={() => onFilterChange({ dateRange: chip.key })}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 border cursor-pointer ${activeDateRange === chip.key
              ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
              : 'bg-navy-900/40 border-navy-700/70 text-slate-400 hover:text-slate-200 hover:border-navy-600'
              }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Advanced Filters Panel (Estilo GEMA-Mapeo: incluye Código de Sondaje + Rangos RQD/RMR) */}
      <details
        className="group"
        open={filtersOpen}
        onToggle={(e) => setFiltersOpen(e.currentTarget.open)}
      >
        <summary className="flex items-center gap-2 text-xs text-slate-400 font-semibold cursor-pointer hover:text-slate-200 transition-all select-none list-none">
          <Filter size={14} className="text-cyan-400" />
          <span>Filtros avanzados</span>
          {hasAppliedFilters && (
            <span className="ml-1 px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-xs font-black">
              {appliedFiltersCount} {appliedFiltersCount === 1 ? 'activo' : 'activos'}
            </span>
          )}
          <ChevronDown size={13} className="group-open:rotate-180 transition-transform" />
        </summary>

        <div className="mt-3 p-4 bg-navy-950/40 border border-navy-800 rounded-xl space-y-4">
          {/* Fila 1: Código de Sondaje + Proyecto + Geólogo + Diámetro */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider block">
                Código de Taladro <span className="text-cyan-400 font-semibold normal-case">(exacto primero)</span>
              </label>
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-2.5 text-slate-500 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Ej. DDHY-FBMI26-004..."
                  value={localCodigo}
                  onChange={(e) => setLocalCodigo(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                  className="w-full bg-navy-950 border border-navy-800 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
                {localCodigo && (
                  <button
                    type="button"
                    onClick={() => setLocalCodigo('')}
                    className="absolute right-2 top-2 text-slate-500 hover:text-slate-200 cursor-pointer"
                    title="Limpiar código"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider block">Proyecto</label>
              <select
                value={selectedProject !== PROJECT_ALL_OPTION ? selectedProject : localAdv.proyecto}
                disabled={selectedProject !== PROJECT_ALL_OPTION}
                onChange={(e) => {
                  const nextP = e.target.value;
                  const nextAdv = { ...localAdv, proyecto: nextP };
                  setLocalAdv(nextAdv);
                  onApplyAllFilters(localCodigo.trim(), false, nextAdv);
                }}
                title={
                  selectedProject !== PROJECT_ALL_OPTION
                    ? 'Filtro controlado por el selector de proyecto de la barra lateral'
                    : 'Filtrar taladros por proyecto'
                }
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:opacity-70 disabled:cursor-not-allowed font-semibold"
              >
                <option value="">Todos</option>
                {PROJECT_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider block">Geólogo</label>
              <input
                type="text"
                placeholder="RD/RB, CBA..."
                value={localAdv.geologo}
                onChange={(e) => setLocalAdv({ ...localAdv, geologo: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-black text-slate-500 uppercase tracking-wider block">Diámetro</label>
              <input
                type="text"
                placeholder="HQ3, NQ3..."
                value={localAdv.diametro}
                onChange={(e) => setLocalAdv({ ...localAdv, diametro: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
          </div>

          {/* Fila 2: Calidad Geomecánica (Rango Mín - Máx ponderado por sondaje) */}
          <div>
            <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">
              Calidad Geomecánica Promedio <span className="font-semibold normal-case text-slate-400">(rango Mín – Máx)</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* RQD % */}
              <div className="space-y-1">
                <span className="text-xs font-black text-cyan-400 uppercase tracking-wider block">RQD %</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Mín (0)"
                    value={localAdv.rqdMin}
                    onChange={(e) => {
                      const v = sanitizePercentRangeInput(e.target.value);
                      if (v !== null) setLocalAdv({ ...localAdv, rqdMin: v });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                    className="w-full bg-navy-950 border border-cyan-500/25 focus:border-cyan-500/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Máx (100)"
                    value={localAdv.rqdMax}
                    onChange={(e) => {
                      const v = sanitizePercentRangeInput(e.target.value);
                      if (v !== null) setLocalAdv({ ...localAdv, rqdMax: v });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                    className="w-full bg-navy-950 border border-cyan-500/25 focus:border-cyan-500/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>

              {/* RMR 76 */}
              <div className="space-y-1">
                <span className="text-xs font-black text-amber-400 uppercase tracking-wider block">RMR &apos;76</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Mín (0)"
                    value={localAdv.rmr76Min}
                    onChange={(e) => {
                      const v = sanitizePercentRangeInput(e.target.value);
                      if (v !== null) setLocalAdv({ ...localAdv, rmr76Min: v });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                    className="w-full bg-navy-950 border border-amber-500/25 focus:border-amber-500/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Máx (100)"
                    value={localAdv.rmr76Max}
                    onChange={(e) => {
                      const v = sanitizePercentRangeInput(e.target.value);
                      if (v !== null) setLocalAdv({ ...localAdv, rmr76Max: v });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                    className="w-full bg-navy-950 border border-amber-500/25 focus:border-amber-500/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* RMR 89 */}
              <div className="space-y-1">
                <span className="text-xs font-black text-pink-400 uppercase tracking-wider block">RMR &apos;89</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Mín (0)"
                    value={localAdv.rmr89Min}
                    onChange={(e) => {
                      const v = sanitizePercentRangeInput(e.target.value);
                      if (v !== null) setLocalAdv({ ...localAdv, rmr89Min: v });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                    className="w-full bg-navy-950 border border-pink-500/25 focus:border-pink-500/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-pink-500"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Máx (100)"
                    value={localAdv.rmr89Max}
                    onChange={(e) => {
                      const v = sanitizePercentRangeInput(e.target.value);
                      if (v !== null) setLocalAdv({ ...localAdv, rmr89Max: v });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                    className="w-full bg-navy-950 border border-pink-500/25 focus:border-pink-500/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-pink-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Acciones de Filtros Avanzados */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {(hasDraftInputs || hasAppliedFilters) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex items-center gap-1.5 text-xs font-bold text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 hover:border-rose-500/50 px-3 py-1.5 rounded-lg transition-all active:scale-95 shadow-sm cursor-pointer"
                title="Limpiar todos los filtros"
              >
                <RotateCcw size={13} />
                <span>Limpiar filtros</span>
              </button>
            )}
            <button
              type="button"
              onClick={applyAllFilters}
              className="bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 px-5 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="Aplicar búsqueda y filtros avanzados"
            >
              <Filter size={13} />
              <span>Aplicar</span>
            </button>
          </div>
        </div>
      </details>

      {/* Real Geotechnical KPI Cards (alineados con Mapeo: RMR 76 + RMR 89 + RQD) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {/* Date Card */}
        <div className="glass-panel p-4 rounded-xl border border-navy-800 bg-navy-950/20 flex items-center justify-between shadow-lg">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest block">Rango activo</span>
            <span className="text-base font-black text-slate-100 block truncate">{filterLabel}</span>
            <span className="text-xs font-bold text-cyan-400 block leading-none truncate">{formatDate(dateObj)}</span>
          </div>
          <Calendar size={20} className="text-cyan-500/40 shrink-0 ml-1" />
        </div>

        {/* Total Drillholes */}
        <div className="glass-panel p-4 rounded-xl border border-navy-800 bg-navy-950/20 flex items-center justify-between shadow-lg">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest block">Total Taladros</span>
            <span className="text-xl font-black text-slate-100 block">
              {kpisLoading ? '...' : (kpis?.total_taladros ?? totalFiltered).toLocaleString()}
            </span>
            <span className="text-xs font-bold text-slate-400 block leading-none truncate">{kpiSubset}</span>
          </div>
          <LayoutGrid size={20} className="text-cyan-500/40 shrink-0 ml-1" />
        </div>

        {/* Total Logged Meters */}
        <div className="glass-panel p-4 rounded-xl border border-navy-800 bg-navy-950/20 flex items-center justify-between shadow-lg">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest block">Metraje Logueado</span>
            <span className="text-xl font-black text-slate-100 block">{(kpis?.perf_total_m || 0).toFixed(1)} m</span>
            <span className="text-xs font-bold text-emerald-400 block leading-none truncate">Hoy: {(kpis?.perf_total_hoy || 0).toFixed(1)} m</span>
          </div>
          <Construction size={20} className="text-emerald-500/40 animate-pulse shrink-0 ml-1" />
        </div>

        {/* RMR 76 Avg */}
        <div className="glass-panel p-4 rounded-xl border border-navy-800 bg-navy-950/20 flex items-center justify-between shadow-lg">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest block">RMR &apos;76 Prom.</span>
            <span className="text-xl font-black text-amber-400 block">
              {kpis?.rmr_76_promedio !== null && kpis?.rmr_76_promedio !== undefined ? kpis.rmr_76_promedio.toFixed(1) : '—'}
            </span>
            <span className="text-xs font-bold text-amber-400 block leading-none truncate">Bieniawski &apos;76</span>
          </div>
          <TrendingUp size={20} className="text-amber-400/40 shrink-0 ml-1" />
        </div>

        {/* RMR 89 Avg */}
        <div className="glass-panel p-4 rounded-xl border border-navy-800 bg-navy-950/20 flex items-center justify-between shadow-lg">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest block">RMR &apos;89 Prom.</span>
            <span className="text-xl font-black text-pink-400 block">{kpis?.rmr_promedio ? kpis.rmr_promedio.toFixed(1) : '—'}</span>
            <span className="text-xs font-bold text-pink-400 block leading-none truncate">
              {kpis?.rmr_promedio ? (kpis.rmr_promedio >= 81 ? 'Clase I (Muy Buena)' : kpis.rmr_promedio >= 61 ? 'Clase II (Buena)' : kpis.rmr_promedio >= 41 ? 'Clase III (Regular)' : kpis.rmr_promedio >= 21 ? 'Clase IV (Mala)' : 'Clase V (Muy Mala)') : 'Bieniawski \'89'}
            </span>
          </div>
          <TrendingUp size={20} className="text-pink-400/40 shrink-0 ml-1" />
        </div>

        {/* RQD Avg */}
        <div className="glass-panel p-4 rounded-xl border border-navy-800 bg-navy-950/20 flex items-center justify-between shadow-lg">
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest block">RQD Promedio</span>
            <span className="text-xl font-black text-cyan-400 block">{kpis?.rqd_promedio ? `${kpis.rqd_promedio.toFixed(1)}%` : '—'}</span>
            <span className="text-xs font-bold text-cyan-400 block leading-none truncate">Testigos ≥ 10cm</span>
          </div>
          <Activity size={20} className="text-cyan-400/40 shrink-0 ml-1" />
        </div>

        {/* Last Geologist (Interactivo: clic para filtrar por su nombre) */}
        <button
          type="button"
          onClick={() => {
            const geo = (kpis?.geologo_mas_reciente || '').trim();
            if (!geo) return;
            const nextGeo = advancedFilters.geologo === geo ? '' : geo;
            const nextAdv = { ...advancedFilters, geologo: nextGeo };
            setLocalAdv(nextAdv);
            onAdvancedFiltersChange(nextAdv);
          }}
          title="Clic para filtrar taladros de este geólogo"
          className={`glass-panel p-4 rounded-xl border bg-navy-950/20 flex items-center justify-between shadow-lg text-left transition-all cursor-pointer hover:border-cyan-500/50 active:scale-[0.98] ${
            advancedFilters.geologo && advancedFilters.geologo === kpis?.geologo_mas_reciente
              ? 'border-cyan-500 ring-1 ring-cyan-500/40'
              : 'border-navy-800'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest block">Último Geólogo</span>
            <span className="text-base font-black text-slate-200 block truncate" title={kpis?.geologo_mas_reciente || 'RD/RB'}>
              {kpis?.geologo_mas_reciente || 'RD/RB'}
            </span>
            <span className="text-xs font-bold text-cyan-400 block leading-none truncate">
              {advancedFilters.geologo && advancedFilters.geologo === kpis?.geologo_mas_reciente ? 'Filtro activo (clic para quitar)' : 'Clic para filtrar sus taladros'}
            </span>
          </div>
          <User size={20} className="text-cyan-500/40 shrink-0 ml-1" />
        </button>
      </div>

      {/* Tabla de Sondajes y Paginación (limpia, estilo GEMA-Mapeo) */}
      <div className="glass-panel p-5 rounded-xl border border-navy-800 bg-navy-950/15 shadow-xl space-y-4">
        {/* Drillhole Table Grid */}
        <div className="overflow-x-auto rounded-lg border border-navy-900 bg-navy-950/30">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="text-xs text-slate-500 font-black uppercase tracking-wider border-b border-navy-800/80 bg-navy-900/40 h-9">
                <th className="py-2.5 px-3">
                  <button type="button" onClick={() => onSortChange('name')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Taladro / Sondaje</span>
                    {renderSortIcon('name')}
                  </button>
                </th>
                <th className="py-2.5 px-3">
                  <button type="button" onClick={() => onSortChange('fecha_registro')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Fecha</span>
                    {renderSortIcon('fecha_registro')}
                  </button>
                </th>
                <th className="py-2.5 px-3">
                  <button type="button" onClick={() => onSortChange('proyecto')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Proyecto</span>
                    {renderSortIcon('proyecto')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center">
                  <button type="button" onClick={() => onSortChange('perf_total')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Metraje (m)</span>
                    {renderSortIcon('perf_total')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center">
                  <button type="button" onClick={() => onSortChange('corridas_count')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Corridas</span>
                    {renderSortIcon('corridas_count')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center">
                  <button type="button" onClick={() => onSortChange('estructuras_count')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Estructuras</span>
                    {renderSortIcon('estructuras_count')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center">
                  <button type="button" onClick={() => onSortChange('plt_count')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>PLT</span>
                    {renderSortIcon('plt_count')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center text-cyan-400">
                  <button type="button" onClick={() => onSortChange('rqd_pct')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>RQD %</span>
                    {renderSortIcon('rqd_pct')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center text-amber-400">
                  <button type="button" onClick={() => onSortChange('rmr_76')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>RMR 76</span>
                    {renderSortIcon('rmr_76')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center text-pink-400">
                  <button type="button" onClick={() => onSortChange('rmr_89')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>RMR 89</span>
                    {renderSortIcon('rmr_89')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-900/30 text-slate-200 font-medium">
              {loading && [...Array(pageSize)].map((_, i) => (
                <tr key={`skeleton-${i}`} className="h-11 animate-pulse">
                  {[...Array(11)].map((_, j) => (
                    <td key={j} className="py-2.5 px-3">
                      <div className="h-3 bg-navy-800/60 rounded w-3/4 mx-auto" />
                    </td>
                  ))}
                </tr>
              ))}

              {/* Taladros Borradores Locales Pendientes (no existen en BD) */}
              {!loading && pendingTaladros.length > 0 && pendingTaladros.map(pt => (
                <tr
                  key={`pend-${pt.name}`}
                  onClick={() => onSelectTaladro(pt.name)}
                  className="bg-amber-500/[0.04] hover:bg-navy-900/40 cursor-pointer transition-colors h-11"
                >
                  <td className="py-2.5 px-3 font-black text-slate-100 tracking-wide">
                    <div className="flex items-center gap-2">
                      <MapPin size={13} className="text-amber-400 shrink-0" />
                      <span>{pt.name}</span>
                      {TALADRO_SOURCE_LABELS.local && (
                        <span
                          className="text-xs bg-amber-500/15 border border-amber-500/30 text-amber-400 font-black px-1.5 py-0.5 rounded uppercase tracking-wider"
                          title="Este taladro aún no se ha guardado en la base de datos (Borrador local)."
                        >
                          {TALADRO_SOURCE_LABELS.local}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-400 text-xs">{pt.fecha_registro || '—'}</td>
                  <td className="py-2.5 px-3 text-slate-400">{pt.proyecto || '—'}</td>
                  <td className="py-2.5 px-3 text-center text-slate-300 font-bold">
                    {(pt.perf_total || 0).toFixed(1)} m
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="bg-navy-900 border border-amber-500/30 text-amber-400 px-2 py-0.5 rounded text-xs font-bold">
                      {pt.corridas_count}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="bg-navy-900 border border-amber-500/30 text-amber-400 px-2 py-0.5 rounded text-xs font-bold">
                      {pt.estructuras_count ?? 0}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="bg-navy-900 border border-amber-500/30 text-amber-400 px-2 py-0.5 rounded text-xs font-bold">
                      {pt.plt_count ?? 0}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-500 font-semibold">—</td>
                  <td className="py-2.5 px-3 text-center text-slate-500 font-semibold">—</td>
                  <td className="py-2.5 px-3 text-center text-slate-500 font-semibold">—</td>
                  <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => onSelectTaladro(pt.name)}
                        className="bg-amber-500/10 border border-amber-500/40 text-amber-400 hover:bg-amber-500/20 hover:border-amber-400 font-bold transition-all shadow-sm active:scale-95 px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                      >
                        Ingresar
                      </button>
                      <button
                        onClick={() => onDeleteTaladro(pt.name)}
                        className="p-1.5 rounded-lg border border-red-500/20 bg-red-500/5 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-all active:scale-90 cursor-pointer"
                        title="Descartar borrador"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {/* Taladros Registrados en BD */}
              {!loading && taladros.map(t => {
                const isPending = pendingTaladroNames.some(p => p.trim().toUpperCase() === t.name.trim().toUpperCase());
                return (
                  <tr
                    key={t.name}
                    onClick={() => onSelectTaladro(t.name)}
                    className="hover:bg-navy-900/20 cursor-pointer transition-colors h-11"
                  >
                    <td className="py-2.5 px-3 font-black text-slate-100 tracking-wide whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <MapPin size={13} className="text-cyan-400 shrink-0" />
                        <span>{t.name}</span>
                        {isPending && (
                          <span
                            className="text-xs bg-amber-500/15 border border-amber-500/30 text-amber-400 font-black px-1.5 py-0.5 rounded uppercase tracking-wider"
                            title="Taladro con cambios sin guardar."
                          >
                            BORRADOR
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 text-xs whitespace-nowrap">{t.fecha_registro}</td>
                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedProject !== PROJECT_ALL_OPTION) return;
                          const proj = t.proyecto || '';
                          if (!proj) return;
                          const next = advancedFilters.proyecto === proj ? '' : proj;
                          const nextAdv = { ...advancedFilters, proyecto: next };
                          setLocalAdv(nextAdv);
                          onAdvancedFiltersChange(nextAdv);
                        }}
                        title={
                          selectedProject !== PROJECT_ALL_OPTION
                            ? `Proyecto activo: ${selectedProject}`
                            : 'Clic para filtrar por este proyecto'
                        }
                        className={`px-2 py-0.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${getProjectBadgeClass(t.proyecto)} ${
                          selectedProject === PROJECT_ALL_OPTION
                            ? 'hover:brightness-110 cursor-pointer'
                            : 'cursor-default'
                        }`}
                      >
                        {t.proyecto || '—'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-300 font-bold whitespace-nowrap">
                      {(t.perf_total || 0).toFixed(1)} m
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="bg-navy-900 border border-navy-800 text-cyan-400 px-2 py-0.5 rounded text-xs font-bold">
                        {t.corridas_count}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="bg-navy-900 border border-navy-800 text-indigo-400 px-2 py-0.5 rounded text-xs font-bold">
                        {t.estructuras_count ?? 0}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="bg-navy-900 border border-navy-800 text-emerald-400 px-2 py-0.5 rounded text-xs font-bold">
                        {t.plt_count ?? 0}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      {t.rqd_pct !== null && t.rqd_pct !== undefined ? (
                        <span className="text-cyan-400 font-black">{t.rqd_pct.toFixed(1)}%</span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      {t.rmr_76 !== null && t.rmr_76 !== undefined ? (
                        <span className="text-amber-400 font-black">{t.rmr_76.toFixed(1)}</span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      {t.rmr_89 !== null && t.rmr_89 !== undefined ? (
                        <span className="text-pink-400 font-black">{t.rmr_89.toFixed(1)}</span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-2 justify-center">
                        <button
                          onClick={() => onSelectTaladro(t.name)}
                          className="bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-400 font-bold transition-all shadow-sm active:scale-95 px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                        >
                          Ingresar
                        </button>
                        <button
                          onClick={() => onDeleteTaladro(t.name)}
                          className="p-1.5 rounded-lg border border-red-500/20 bg-red-500/5 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-all active:scale-90 cursor-pointer"
                          title="Eliminar taladro"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && taladros.length === 0 && pendingTaladros.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-500 text-xs font-semibold">
                    No se encontraron taladros en este rango. {activeDateRange === 'hoy' ? 'Registra el primero del día.' : 'Prueba cambiando el filtro de fecha o los filtros avanzados.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Grid Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Filas por página:</span>
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="bg-navy-950 border border-navy-800 rounded px-2 py-1 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                {[10, 20, 50, 100].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <span className="ml-2 text-slate-500 font-medium">
                Mostrando {Math.min((page - 1) * pageSize + 1, totalFiltered)} - {Math.min(page * pageSize, totalFiltered)} de {totalFiltered} sondajes
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                className="p-1.5 rounded border border-navy-800 bg-navy-900/40 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Página anterior"
              >
                <ChevronLeft size={14} />
              </button>
              {(() => {
                const pages = [];
                const maxVisible = 7;
                let start = Math.max(1, page - Math.floor(maxVisible / 2));
                const end = Math.min(totalPages, start + maxVisible - 1);
                if (end - start + 1 < maxVisible) {
                  start = Math.max(1, end - maxVisible + 1);
                }
                if (start > 1) {
                  pages.push(
                    <button key={1} onClick={() => onPageChange(1)} className="px-2.5 py-1 rounded text-xs text-slate-500 hover:text-slate-200">1</button>
                  );
                  if (start > 2) {
                    pages.push(<span key="dots-1" className="px-1 text-xs text-slate-600">...</span>);
                  }
                }
                for (let i = start; i <= end; i++) {
                  pages.push(
                    <button
                      key={i}
                      onClick={() => onPageChange(i)}
                      className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${page === i
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                      {i}
                    </button>
                  );
                }
                if (end < totalPages) {
                  if (end < totalPages - 1) {
                    pages.push(<span key="dots-2" className="px-1 text-xs text-slate-600">...</span>);
                  }
                  pages.push(
                    <button key={totalPages} onClick={() => onPageChange(totalPages)} className="px-2.5 py-1 rounded text-xs text-slate-500 hover:text-slate-200">{totalPages}</button>
                  );
                }
                return pages;
              })()}
              <button
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                className="p-1.5 rounded border border-navy-800 bg-navy-900/40 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Página siguiente"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <CreateTaladroModal
        isOpen={showModal}
        selectedProject={selectedProject}
        existingNames={taladros.map((t) => t.name)}
        checkNameExists={checkNameExists}
        availableCampanas={availableCampanas}
        formatCampanaLabel={formatCampanaLabel}
        onRegisterCampana={onRegisterCampana}
        onCreateTaladro={onCreateTaladro}
        onSwitchProjectScope={onSwitchProjectScope}
        onClose={() => setShowModal(false)}
      />
    </div>
  );
}