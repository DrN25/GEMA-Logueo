import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  User,
  LayoutGrid,
  Trash2,
  Construction,
  Calendar,
  Filter,
  X,
  ChevronDown,
  Activity,
  RotateCcw,
  ArrowUpDown,
  Layers,
  FlaskConical,
  SlidersHorizontal,
} from 'lucide-react';
import PaginationControl from '../../components/common/PaginationControl';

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
import { KpiCard } from '../../components/ui/KpiCard';
export type { TaladroSummary };

export interface DashboardKPIs {
  total_taladros: number;
  perf_total_m: number;
  perf_total_hoy: number;
  total_plt?: number;
  rmr_76_promedio?: number | null;
  rmr_promedio: number;
  rqd_promedio: number;
  geologo_mas_reciente: string;
}

export interface AdvancedFiltersState {
  campana: string;
  proyecto: string;
  geologo: string;
  diametro: string;
  fechaDesde: string;
  fechaHasta: string;
  rqdMin: string;
  rqdMax: string;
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
  campana: '',
  proyecto: '',
  geologo: '',
  diametro: '',
  fechaDesde: '',
  fechaHasta: '',
  rqdMin: '',
  rqdMax: '',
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

  // Borradores locales: buscador rápido + campaña siempre accesibles; resto en Filtros avanzados
  const [localCodigo, setLocalCodigo] = useState(searchTerm);
  const [localAdv, setLocalAdv] = useState<AdvancedFiltersState>(advancedFilters);
  const [filtersOpen, setFiltersOpen] = useState<boolean>(() => Boolean(
    (selectedProject === PROJECT_ALL_OPTION && advancedFilters.proyecto.trim()) ||
    advancedFilters.geologo.trim() ||
    advancedFilters.diametro.trim() ||
    advancedFilters.fechaDesde.trim() ||
    advancedFilters.fechaHasta.trim() ||
    advancedFilters.rqdMin.trim() ||
    advancedFilters.rqdMax.trim()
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

  const campanaYearOptions = Array.from(
    new Set([
      ...availableCampanas.map((c) => formatCampanaLabel(c)).filter(Boolean),
      ...['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019'],
    ])
  ).sort((a, b) => Number(b) - Number(a));

  const secondaryFiltersCount = [
    selectedProject === PROJECT_ALL_OPTION ? advancedFilters.proyecto.trim() : '',
    advancedFilters.geologo.trim(),
    advancedFilters.diametro.trim(),
    advancedFilters.fechaDesde.trim(),
    advancedFilters.fechaHasta.trim(),
    advancedFilters.rqdMin.trim(),
    advancedFilters.rqdMax.trim(),
  ].filter(Boolean).length;

  const hasAppliedFilters = Boolean(
    searchTerm.trim() || advancedFilters.campana.trim() || secondaryFiltersCount > 0
  );

  useEffect(() => {
    if (secondaryFiltersCount > 0) setFiltersOpen(true);
  }, [secondaryFiltersCount]);

  const hasDraftInputs = Boolean(
    localCodigo.trim() ||
    localAdv.campana.trim() ||
    (selectedProject === PROJECT_ALL_OPTION && localAdv.proyecto.trim()) ||
    localAdv.geologo.trim() ||
    localAdv.diametro.trim() ||
    localAdv.fechaDesde.trim() ||
    localAdv.fechaHasta.trim() ||
    localAdv.rqdMin.trim() ||
    localAdv.rqdMax.trim()
  );

  const buildCleanedAdv = (override?: Partial<AdvancedFiltersState>): AdvancedFiltersState => ({
    ...localAdv,
    ...override,
    proyecto: selectedProject === PROJECT_ALL_OPTION ? (override?.proyecto ?? localAdv.proyecto) : '',
  });

  const applyAllFilters = (overrideCodigo?: string, overrideAdv?: Partial<AdvancedFiltersState>) => {
    const nextCode = (overrideCodigo ?? localCodigo).trim();
    const nextAdv = buildCleanedAdv(overrideAdv);
    const hasCustomDates = Boolean(nextAdv.fechaDesde.trim() || nextAdv.fechaHasta.trim());
    const useGlobal = Boolean(nextCode || nextAdv.campana.trim()) && !hasCustomDates;
    onApplyAllFilters(nextCode, useGlobal, nextAdv);
  };

  const handleCampanaSelect = (nextCampana: string) => {
    const nextAdv = buildCleanedAdv({ campana: nextCampana, fechaDesde: '', fechaHasta: '' });
    setLocalAdv(nextAdv);
    onApplyAllFilters(localCodigo.trim(), Boolean(nextCampana || localCodigo.trim()), nextAdv);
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
  const filterLabel = advancedFilters.campana
    ? `Campaña ${formatCampanaLabel(advancedFilters.campana)}`
    : advancedFilters.fechaDesde || advancedFilters.fechaHasta
      ? (
          <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 leading-snug">
            <span className="whitespace-nowrap">{advancedFilters.fechaDesde || 'Inicio'}</span>
            <span aria-hidden="true">→</span>
            <span className="whitespace-nowrap">{advancedFilters.fechaHasta || 'Hoy'}</span>
          </span>
        )
      : activeDateRange === 'hoy'
        ? 'Hoy'
        : activeDateRange === 'ayer'
          ? 'Ayer'
          : activeDateRange === 'semana'
            ? 'Últimos 7 días'
            : activeDateRange === 'mes'
              ? 'Últimos 30 días'
              : activeDateRange === 'ano'
                ? 'Este año'
                : 'Todo';

  const totalGlobal = kpis?.total_taladros || taladros.length;
  const kpiSubset = kpisLoading
    ? 'Actualizando métricas...'
    : totalFiltered !== totalGlobal
      ? `Sobre ${totalFiltered.toLocaleString()} sondajes de ${totalGlobal.toLocaleString()} totales`
      : `Total: ${totalGlobal.toLocaleString()} sondajes`;

  const perfTotalM = kpis?.perf_total_m || 0;
  const perfTotalHoyM = kpis?.perf_total_hoy || 0;

  return (
    <div className="space-y-5 select-none w-full animate-fade-in text-left view-dashboard">
      {/* Header Banner con etiqueta de Proyecto grande y notable a primera vista */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3.5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-black text-slate-100 tracking-wide flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)] shrink-0" />
              <span>Panel de Control de Logueo Geotécnico</span>
            </h2>
            <span
              className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-xl border-2 text-xs sm:text-sm font-black uppercase tracking-wider shadow-sm ${getProjectBadgeClass(
                selectedProject,
              )}`}
            >
              <Layers size={14} className="shrink-0" />
              <span>
                {selectedProject === PROJECT_ALL_OPTION
                  ? 'Todos los Proyectos'
                  : selectedProject}
              </span>
            </span>
          </div>
          <p className="text-slate-400 text-xs font-semibold">{kpiSubset}</p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-400 font-bold transition-all duration-200 active:scale-95 shadow-[0_0_12px_rgba(6,182,212,0.12)] px-4 py-2 rounded-lg text-xs cursor-pointer"
          >
            <Plus size={16} />
            <span>Crear Nuevo Taladro</span>
          </button>
        </div>
      </div>

      {/* Nivel 1: Buscador rápido + Campaña/Año + Chips compactos + Toggle Filtros (sin sobrecargar) */}
      <div className="glass-panel p-3 sm:p-3.5 rounded-xl border border-navy-800 bg-navy-950/35 space-y-3 shadow-md">
        <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
          {/* Buscador único inteligente */}
          <div className="relative flex-1 min-w-0 flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar por código de sondaje, geólogo, diámetro o año (ej. 2023)..."
                value={localCodigo}
                onChange={(e) => setLocalCodigo(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyAllFilters(e.currentTarget.value);
                }}
                className="w-full h-9 bg-navy-950 border border-navy-800 focus:border-cyan-500/60 rounded-lg pl-9 pr-8 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
              {localCodigo && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalCodigo('');
                    applyAllFilters('');
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                  title="Limpiar búsqueda"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => applyAllFilters()}
              className="h-9 px-4 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-all active:scale-95 shrink-0 cursor-pointer shadow-sm"
            >
              Buscar
            </button>
          </div>

          {/* Selector rápido por Año / Campaña + Filtros avanzados */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 h-9 rounded-lg border border-navy-800 bg-navy-950 px-2.5">
              <Calendar size={13} className="text-cyan-400 shrink-0" />
              <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap">Campaña:</span>
              <select
                aria-label="Filtrar por campaña"
                value={localAdv.campana}
                onChange={(e) => handleCampanaSelect(e.target.value)}
                className="bg-transparent text-xs font-black text-slate-100 focus:outline-none cursor-pointer pr-1"
              >
                <option value="" className="bg-navy-950 text-slate-100">Todas</option>
                {campanaYearOptions.map((yr) => (
                  <option key={yr} value={yr} className="bg-navy-950 text-slate-100">
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                filtersOpen || secondaryFiltersCount > 0
                  ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                  : 'bg-navy-900/50 border-navy-800 text-slate-300 hover:border-navy-700'
              }`}
            >
              <SlidersHorizontal size={13} />
              <span>Más filtros</span>
              {secondaryFiltersCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-black">
                  {secondaryFiltersCount}
                </span>
              )}
              <ChevronDown size={13} className={`transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
            </button>

            {(hasAppliedFilters || hasDraftInputs) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="h-9 inline-flex items-center gap-1 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold transition-all cursor-pointer"
                title="Limpiar todos los filtros"
              >
                <RotateCcw size={13} />
                <span className="hidden sm:inline">Limpiar</span>
              </button>
            )}
          </div>
        </div>

        {/* Chips compactos de período rápido */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'todo', label: 'Todo' },
            { key: 'hoy', label: 'Hoy' },
            { key: 'ayer', label: 'Ayer' },
            { key: 'semana', label: 'Últimos 7 días' },
            { key: 'mes', label: 'Últimos 30 días' },
            { key: 'ano', label: 'Este año' },
          ].map((chip) => {
            const isChipActive =
              !advancedFilters.campana &&
              !advancedFilters.fechaDesde &&
              !advancedFilters.fechaHasta &&
              activeDateRange === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => onFilterChange({ dateRange: chip.key })}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 border cursor-pointer ${
                  isChipActive
                    ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.12)]'
                    : 'bg-navy-900/40 border-navy-800 text-slate-400 hover:text-slate-200 hover:border-navy-700'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Nivel 2: Panel colapsable limpio (sin sobrecarga de campos RMR) */}
        {filtersOpen && (
          <div className="pt-3 border-t border-navy-800/80 space-y-3 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                  Proyecto
                </label>
                <select
                  value={selectedProject !== PROJECT_ALL_OPTION ? selectedProject : localAdv.proyecto}
                  disabled={selectedProject !== PROJECT_ALL_OPTION}
                  onChange={(e) => {
                    const nextAdv = buildCleanedAdv({ proyecto: e.target.value });
                    setLocalAdv(nextAdv);
                    onApplyAllFilters(localCodigo.trim(), Boolean(localCodigo.trim() || nextAdv.campana), nextAdv);
                  }}
                  title={
                    selectedProject !== PROJECT_ALL_OPTION
                      ? 'Controlado por el selector global de proyecto'
                      : 'Filtrar taladros por proyecto'
                  }
                  className="w-full h-8 bg-navy-950 border border-navy-800 rounded-lg px-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:opacity-65 disabled:cursor-not-allowed font-semibold"
                >
                  <option value="">Todos</option>
                  {PROJECT_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                  Geólogo
                </label>
                <input
                  type="text"
                  placeholder="RD/RB, CBA..."
                  value={localAdv.geologo}
                  onChange={(e) => setLocalAdv({ ...localAdv, geologo: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                  className="w-full h-8 bg-navy-950 border border-navy-800 rounded-lg px-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                  Diámetro
                </label>
                <input
                  type="text"
                  placeholder="HQ3, NQ3..."
                  value={localAdv.diametro}
                  onChange={(e) => setLocalAdv({ ...localAdv, diametro: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                  className="w-full h-8 bg-navy-950 border border-navy-800 rounded-lg px-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-cyan-400 uppercase tracking-wider block">
                  RQD % (Mín – Máx)
                </label>
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Mín"
                    value={localAdv.rqdMin}
                    onChange={(e) => {
                      const v = sanitizePercentRangeInput(e.target.value);
                      if (v !== null) setLocalAdv({ ...localAdv, rqdMin: v });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                    className="w-full h-8 bg-navy-950 border border-navy-800 rounded-lg px-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Máx"
                    value={localAdv.rqdMax}
                    onChange={(e) => {
                      const v = sanitizePercentRangeInput(e.target.value);
                      if (v !== null) setLocalAdv({ ...localAdv, rqdMax: v });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAllFilters(); }}
                    className="w-full h-8 bg-navy-950 border border-navy-800 rounded-lg px-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                  Rango Registro (Desde / Hasta)
                </label>
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    aria-label="Fecha registro desde"
                    value={localAdv.fechaDesde}
                    onChange={(e) => setLocalAdv({ ...localAdv, fechaDesde: e.target.value })}
                    className="w-full h-8 bg-navy-950 border border-navy-800 rounded-lg px-1.5 text-[11px] text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  <input
                    type="date"
                    aria-label="Fecha registro hasta"
                    value={localAdv.fechaHasta}
                    onChange={(e) => setLocalAdv({ ...localAdv, fechaHasta: e.target.value })}
                    className="w-full h-8 bg-navy-950 border border-navy-800 rounded-lg px-1.5 text-[11px] text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => applyAllFilters()}
                className="bg-cyan-500/15 border border-cyan-500/45 text-cyan-300 hover:bg-cyan-500/25 px-4 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Filter size={13} />
                <span>Aplicar filtros</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* KPI Cards: 6 tarjetas alineadas con Mapeo (km integrados en Metraje Logueado) */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3.5">
        <KpiCard
          tone="cyan"
          label="Filtro Activo"
          value={filterLabel}
          valueClassName="text-sm sm:text-base font-sans"
          subtitle={formatDate(dateObj)}
          icon={<Calendar size={19} />}
        />

        <KpiCard
          tone="sky"
          label="Total Taladros"
          value={kpisLoading ? '...' : (kpis?.total_taladros ?? totalFiltered).toLocaleString()}
          subtitle={kpiSubset}
          icon={<LayoutGrid size={19} />}
        />

        <KpiCard
          tone="emerald"
          label="Metraje Logueado"
          value={perfTotalM.toFixed(1)}
          unit="m"
          subtitle={`${(perfTotalM / 1000).toFixed(2)} km · Hoy: ${perfTotalHoyM.toFixed(1)} m`}
          accentValue
          icon={<Construction size={19} />}
        />

        <KpiCard
          tone="amber"
          label="Total Ensayos PLT"
          value={kpisLoading ? '...' : (kpis?.total_plt ?? 0).toLocaleString()}
          subtitle="Carga puntual regular"
          accentValue
          icon={<FlaskConical size={19} />}
        />

        <KpiCard
          tone="indigo"
          label="RQD Promedio"
          value={kpis?.rqd_promedio ? `${kpis.rqd_promedio.toFixed(1)}%` : '—'}
          subtitle="Testigos ≥ 10cm"
          accentValue
          icon={<Activity size={19} />}
        />

        <KpiCard
          tone="violet"
          label="Último Geólogo"
          value={kpis?.geologo_mas_reciente || 'RD/RB'}
          valueClassName="text-sm sm:text-base font-sans"
          subtitle={
            advancedFilters.geologo && advancedFilters.geologo === kpis?.geologo_mas_reciente
              ? 'Filtro activo (clic para quitar)'
              : 'Clic para filtrar sus taladros'
          }
          icon={<User size={19} />}
          active={Boolean(advancedFilters.geologo && advancedFilters.geologo === kpis?.geologo_mas_reciente)}
          title="Clic para filtrar taladros de este geólogo"
          onClick={() => {
            const geo = (kpis?.geologo_mas_reciente || '').trim();
            if (!geo) return;
            const nextGeo = advancedFilters.geologo === geo ? '' : geo;
            const nextAdv = { ...advancedFilters, geologo: nextGeo };
            setLocalAdv(nextAdv);
            onAdvancedFiltersChange(nextAdv);
          }}
        />
      </div>

      {/* Tabla de Sondajes y Paginación (limpia, estilo GEMA-Mapeo) */}
      <div className="glass-panel p-5 rounded-xl border border-navy-800 bg-navy-950/15 shadow-xl space-y-4">
        {/* Drillhole Table Grid */}
        <div className="overflow-x-auto rounded-xl border border-navy-800 bg-navy-950/30">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="text-[10px] text-slate-400 font-black uppercase tracking-wider border-b border-navy-800 bg-navy-900/60 h-9">
                <th className="py-2 px-2">
                  <button type="button" onClick={() => onSortChange('name')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Sondaje</span>
                    {renderSortIcon('name')}
                  </button>
                </th>
                <th className="py-2 px-1.5">
                  <button type="button" onClick={() => onSortChange('fecha_registro')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Fecha</span>
                    {renderSortIcon('fecha_registro')}
                  </button>
                </th>
                <th className="py-2 px-1.5">
                  <button type="button" onClick={() => onSortChange('proyecto')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Proyecto</span>
                    {renderSortIcon('proyecto')}
                  </button>
                </th>
                <th className="py-2 px-1.5 text-center">
                  <button type="button" onClick={() => onSortChange('perf_total')} className="inline-flex items-center gap-1 hover:text-cyan-400 cursor-pointer uppercase">
                    <span>Metraje (m)</span>
                    {renderSortIcon('perf_total')}
                  </button>
                </th>
                <th className="py-2 px-1.5 text-center text-cyan-400">
                  <button type="button" onClick={() => onSortChange('corridas_count')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>Corridas</span>
                    {renderSortIcon('corridas_count')}
                  </button>
                </th>
                <th className="py-2 px-1.5 text-center text-indigo-400">
                  <button type="button" onClick={() => onSortChange('estructuras_count')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>Estructuras</span>
                    {renderSortIcon('estructuras_count')}
                  </button>
                </th>
                <th className="py-2 px-1.5 text-center text-purple-400">
                  <button type="button" onClick={() => onSortChange('plt_count')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>PLT</span>
                    {renderSortIcon('plt_count')}
                  </button>
                </th>
                <th className="py-2 px-1.5 text-center text-cyan-400">
                  <button type="button" onClick={() => onSortChange('rqd_pct')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>RQD %</span>
                    {renderSortIcon('rqd_pct')}
                  </button>
                </th>
                <th className="py-2 px-1.5 text-center text-amber-400">
                  <button type="button" onClick={() => onSortChange('rmr_76')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>RMR 76</span>
                    {renderSortIcon('rmr_76')}
                  </button>
                </th>
                <th className="py-2 px-1.5 text-center text-pink-400">
                  <button type="button" onClick={() => onSortChange('rmr_89')} className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer uppercase">
                    <span>RMR 89</span>
                    {renderSortIcon('rmr_89')}
                  </button>
                </th>
                <th className="py-2 px-2 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800/60 text-slate-200 font-medium">
              {loading && [...Array(pageSize)].map((_, i) => (
                <tr key={`skeleton-${i}`} className="h-11 animate-pulse">
                  {[...Array(11)].map((_, j) => (
                    <td key={j} className="py-2.5 px-1.5">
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
                  <td className="py-2.5 px-2 font-black text-slate-100 tracking-wide whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{pt.name}</span>
                      {TALADRO_SOURCE_LABELS.local && (
                        <span
                          className="text-[9px] bg-amber-500/15 border border-amber-500/30 text-amber-400 font-black px-1.5 py-0.5 rounded uppercase tracking-wider"
                          title="Este taladro aún no se ha guardado en la base de datos (Borrador local)."
                        >
                          {TALADRO_SOURCE_LABELS.local}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-1.5 text-slate-400 text-[11px] whitespace-nowrap">{pt.fecha_registro || '—'}</td>
                  <td className="py-2.5 px-1.5 whitespace-nowrap">
                    {pt.proyecto ? (
                      <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${getProjectBadgeClass(pt.proyecto)}`}>
                        {pt.proyecto}
                      </span>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-1.5 text-center text-slate-400 tabular-nums whitespace-nowrap">
                    {(pt.perf_total || 0).toFixed(1)} m
                  </td>
                  <td className="py-2.5 px-1.5 text-center">
                    {pt.corridas_count > 0 ? (
                      <span className="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 font-black text-[11px] tabular-nums">
                        {pt.corridas_count}
                      </span>
                    ) : (
                      <span className="text-slate-500 font-semibold">0</span>
                    )}
                  </td>
                  <td className="py-2.5 px-1.5 text-center">
                    {(pt.estructuras_count ?? 0) > 0 ? (
                      <span className="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-black text-[11px] tabular-nums">
                        {pt.estructuras_count}
                      </span>
                    ) : (
                      <span className="text-slate-500 font-semibold">0</span>
                    )}
                  </td>
                  <td className="py-2.5 px-1.5 text-center">
                    {(pt.plt_count ?? 0) > 0 ? (
                      <span className="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-400 font-black text-[11px] tabular-nums">
                        {pt.plt_count}
                      </span>
                    ) : (
                      <span className="text-slate-500 font-semibold">0</span>
                    )}
                  </td>
                  <td className="py-2.5 px-1.5 text-center text-slate-500 font-semibold">—</td>
                  <td className="py-2.5 px-1.5 text-center text-slate-500 font-semibold">—</td>
                  <td className="py-2.5 px-1.5 text-center text-slate-500 font-semibold">—</td>
                  <td className="py-2.5 px-2 text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1.5 justify-center">
                      <button
                        onClick={() => onSelectTaladro(pt.name)}
                        className="bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-400 font-bold transition-all shadow-sm active:scale-95 px-2 py-1 rounded-lg text-xs cursor-pointer"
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
                    className="hover:bg-navy-900/40 cursor-pointer transition-colors h-11"
                  >
                    <td className="py-2.5 px-2 font-black text-slate-100 tracking-wide whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>{t.name}</span>
                        {isPending && (
                          <span
                            className="text-[9px] bg-amber-500/15 border border-amber-500/30 text-amber-400 font-black px-1.5 py-0.5 rounded uppercase tracking-wider"
                            title="Taladro con cambios sin guardar."
                          >
                            BORRADOR
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-1.5 text-slate-400 text-[11px] whitespace-nowrap">
                      {t.fecha_registro}
                    </td>
                    <td className="py-2.5 px-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      {t.proyecto ? (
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
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-colors whitespace-nowrap ${getProjectBadgeClass(t.proyecto)} ${
                            selectedProject === PROJECT_ALL_OPTION
                              ? 'hover:brightness-110 cursor-pointer'
                              : 'cursor-default'
                          }`}
                        >
                          {t.proyecto}
                        </button>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-1.5 text-center text-slate-400 tabular-nums whitespace-nowrap">
                      {(t.perf_total || 0).toFixed(1)} m
                    </td>
                    <td className="py-2.5 px-1.5 text-center">
                      {t.corridas_count > 0 ? (
                        <span className="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 font-black text-[11px] tabular-nums">
                          {t.corridas_count}
                        </span>
                      ) : (
                        <span className="text-slate-500 font-semibold">0</span>
                      )}
                    </td>
                    <td className="py-2.5 px-1.5 text-center">
                      {(t.estructuras_count ?? 0) > 0 ? (
                        <span className="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-black text-[11px] tabular-nums">
                          {t.estructuras_count}
                        </span>
                      ) : (
                        <span className="text-slate-500 font-semibold">0</span>
                      )}
                    </td>
                    <td className="py-2.5 px-1.5 text-center">
                      {(t.plt_count ?? 0) > 0 ? (
                        <span className="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-400 font-black text-[11px] tabular-nums">
                          {t.plt_count}
                        </span>
                      ) : (
                        <span className="text-slate-500 font-semibold">0</span>
                      )}
                    </td>
                    <td className="py-2.5 px-1.5 text-center tabular-nums whitespace-nowrap">
                      {t.rqd_pct !== null && t.rqd_pct !== undefined ? (
                        <span className="font-bold text-cyan-400">{t.rqd_pct.toFixed(1)}%</span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-1.5 text-center tabular-nums whitespace-nowrap">
                      {t.rmr_76 !== null && t.rmr_76 !== undefined ? (
                        <span className="font-bold text-amber-400">{t.rmr_76.toFixed(1)}</span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-1.5 text-center tabular-nums whitespace-nowrap">
                      {t.rmr_89 !== null && t.rmr_89 !== undefined ? (
                        <span className="font-bold text-pink-400">{t.rmr_89.toFixed(1)}</span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-1.5 justify-center">
                        <button
                          onClick={() => onSelectTaladro(t.name)}
                          className="bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-400 font-bold transition-all shadow-sm active:scale-95 px-2 py-1 rounded-lg text-xs cursor-pointer"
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
                    No se encontraron sondajes en este rango. {activeDateRange === 'hoy' ? 'Registra el primero del día.' : 'Prueba con otro filtro.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Grid Pagination Footer (normalizado con Mapeo) */}
        <PaginationControl
          page={page}
          pageSize={pageSize}
          totalPages={totalPages}
          totalFiltered={totalFiltered}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          pageSizeOptions={[10, 20, 50, 100, 200]}
        />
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