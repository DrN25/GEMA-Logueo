import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Filter,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';
import PaginationControl from '../../components/common/PaginationControl';
import PltGlobalTable from './PltGlobalTable';
import PltTaladroPicker from './PltTaladroPicker';
import {
  downloadPltExcel,
  exportPltRegularFromTemplate,
  fetchPltResumen,
  fetchPltSearch,
  fetchTaladroPicker,
  ISRM_TABLE,
  type PltResumenData,
  type PltSearchParams,
  type PltSearchResponse,
  type PltTaladroPickerItem,
} from './pltApi';
import type { ProjectScope } from '../../utils/projectScope';

interface PltExplorerTabProps {
  apiBase: string;
  selectedProject: ProjectScope;
  darkMode: boolean;
  initialPreset?: Partial<PltSearchParams> | null;
  onPresetConsumed?: () => void;
  onOpenTaladro: (taladro: string) => void;
  onGoToRegister: () => void;
}

interface FilterFormState {
  q: string;
  taladro: string;
  proyecto: string;
  campana: string;
  diametro: string;
  lito1: string;
  tipo_litologico: string;
  tipo_fractura: string;
  direccion: string;
  isrm: string;
  ucs_min: string;
  ucs_max: string;
  from_min: string;
  from_max: string;
  fecha_desde: string;
  fecha_hasta: string;
}

const buildEmptyFilters = (proyecto = ''): FilterFormState => ({
  q: '',
  taladro: '',
  proyecto,
  campana: '',
  diametro: '',
  lito1: '',
  tipo_litologico: '',
  tipo_fractura: '',
  direccion: '',
  isrm: '',
  ucs_min: '',
  ucs_max: '',
  from_min: '',
  from_max: '',
  fecha_desde: '',
  fecha_hasta: '',
});

const ADVANCED_KEYS: (keyof FilterFormState)[] = [
  'lito1',
  'tipo_litologico',
  'tipo_fractura',
  'direccion',
  'isrm',
  'ucs_min',
  'ucs_max',
  'from_min',
  'from_max',
  'fecha_desde',
  'fecha_hasta',
];

const SORT_LABELS: Record<string, string> = {
  id: 'Recientes',
  codigo_muestra: 'Código Muestra',
  taladro: 'Sondaje',
  campana: 'Campaña',
  fecha: 'Fecha',
  from_m: 'From – To',
  d_mm: 'D (mm)',
  long_muestra_mm: 'L (mm)',
  p_kn: 'P (kN)',
  is50_mpa: 'Is(50)',
  ucs_mpa: 'UCS (MPa)',
};

const fmtInt = new Intl.NumberFormat('es-PE');

const fieldCls =
  'w-full min-w-0 rounded-lg border border-navy-800 bg-navy-950 px-2.5 py-1.5 text-xs font-semibold text-slate-200 placeholder:font-normal placeholder:text-slate-400 hover:border-slate-400 dark:hover:border-navy-600 focus:border-cyan-500 focus:outline-none';

const neutralBtnCls =
  'flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-navy-800 bg-navy-900 px-3 py-1.5 text-xs font-bold text-slate-300 shadow-sm transition-colors hover:bg-navy-850 hover:text-slate-100 cursor-pointer';

export default function PltExplorerTab({
  apiBase,
  selectedProject,
  darkMode,
  initialPreset,
  onPresetConsumed,
  onOpenTaladro,
  onGoToRegister,
}: PltExplorerTabProps) {
  const defaultProject = selectedProject === 'Todos' ? '' : selectedProject;
  const [draft, setDraft] = useState<FilterFormState>(() => buildEmptyFilters(defaultProject));
  const [applied, setApplied] = useState<FilterFormState & { sort_by: string; sort_dir: 'asc' | 'desc' }>(() => ({
    ...buildEmptyFilters(defaultProject),
    sort_by: 'id',
    sort_dir: 'desc',
  }));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [widthsCustomized, setWidthsCustomized] = useState(false);
  const [resetWidthsTrigger, setResetWidthsTrigger] = useState(0);

  const [catalogs, setCatalogs] = useState<PltResumenData['catalogs'] | null>(null);
  const [pickerTaladros, setPickerTaladros] = useState<PltTaladroPickerItem[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [response, setResponse] = useState<PltSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportScope, setExportScope] = useState<'all' | 'page'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchPltResumen(apiBase, {}, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setCatalogs(res.catalogs);
      })
      .catch(() => {});

    setPickerLoading(true);
    fetchTaladroPicker(apiBase)
      .then((items) => setPickerTaladros(items))
      .catch(() => setPickerTaladros([]))
      .finally(() => setPickerLoading(false));

    return () => controller.abort();
  }, [apiBase]);

  useEffect(() => {
    const nextProy = selectedProject === 'Todos' ? '' : selectedProject;
    setDraft((prev) => ({ ...prev, proyecto: nextProy }));
    setApplied((prev) => ({ ...prev, proyecto: nextProy }));
    setPage(1);
  }, [selectedProject]);

  useEffect(() => {
    if (!initialPreset) return;
    const next = buildEmptyFilters(defaultProject);
    if (initialPreset.proyecto !== undefined) next.proyecto = String(initialPreset.proyecto || '');
    if (initialPreset.campana !== undefined) next.campana = String(initialPreset.campana || '');
    if (initialPreset.taladro !== undefined) next.taladro = String(initialPreset.taladro || '');
    if (initialPreset.diametro !== undefined) next.diametro = String(initialPreset.diametro || '');
    if (initialPreset.q !== undefined) next.q = String(initialPreset.q || '');
    if (initialPreset.lito1 !== undefined) next.lito1 = String(initialPreset.lito1 || '');
    if (initialPreset.tipo_litologico !== undefined) next.tipo_litologico = String(initialPreset.tipo_litologico || '');
    if (initialPreset.tipo_fractura !== undefined) next.tipo_fractura = String(initialPreset.tipo_fractura || '');
    if (initialPreset.direccion !== undefined) next.direccion = String(initialPreset.direccion || '');
    if (initialPreset.isrm !== undefined) next.isrm = String(initialPreset.isrm || '');
    if (initialPreset.from_min !== undefined) next.from_min = String(initialPreset.from_min);
    if (initialPreset.from_max !== undefined) next.from_max = String(initialPreset.from_max);
    if (initialPreset.ucs_min !== undefined) next.ucs_min = String(initialPreset.ucs_min);
    if (initialPreset.ucs_max !== undefined) next.ucs_max = String(initialPreset.ucs_max);

    if (ADVANCED_KEYS.some((k) => Boolean(next[k]))) {
      setShowAdvanced(true);
    }

    setDraft(next);
    setApplied({ ...next, sort_by: 'id', sort_dir: 'desc' });
    setPage(1);
    onPresetConsumed?.();
  }, [defaultProject, initialPreset, onPresetConsumed]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchPltSearch(apiBase, { ...applied, page, page_size: pageSize }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setResponse(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err?.message || 'Error al buscar ensayos PLT regulares.');
        setLoading(false);
      });
    return () => controller.abort();
  }, [apiBase, applied, page, pageSize]);

  useEffect(() => {
    if (!showExportModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) setShowExportModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showExportModal, exporting]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied((prev) => ({ ...draft, sort_by: prev.sort_by, sort_dir: prev.sort_dir }));
    setPage(1);
  };

  const handleClear = () => {
    const empty = buildEmptyFilters(defaultProject);
    setDraft(empty);
    setApplied({ ...empty, sort_by: 'id', sort_dir: 'desc' });
    setPage(1);
  };

  const handleSort = useCallback((colKey: string) => {
    setApplied((prev) => ({
      ...prev,
      sort_by: colKey,
      sort_dir: prev.sort_by === colKey && prev.sort_dir === 'desc' ? 'asc' : 'desc',
    }));
    setPage(1);
  }, []);

  const handleResetSort = () => {
    setApplied((prev) => ({ ...prev, sort_by: 'id', sort_dir: 'desc' }));
    setPage(1);
  };

  const handleOpenExportModal = () => {
    setExportScope('all');
    setShowExportModal(true);
  };

  const handleConfirmExport = async () => {
    setExporting(true);
    try {
      if (exportScope === 'page') {
        await exportPltRegularFromTemplate(apiBase, {
          items: items as Record<string, any>[],
          proyecto: applied.proyecto || undefined,
        });
      } else {
        await downloadPltExcel(apiBase, applied);
      }
      setShowExportModal(false);
    } catch (err: any) {
      setError(err?.message || 'Error al exportar Excel.');
    } finally {
      setExporting(false);
    }
  };

  const activeAdvancedCount = useMemo(
    () => ADVANCED_KEYS.filter((k) => Boolean(draft[k])).length,
    [draft]
  );

  const projectOptions = useMemo(() => {
    return catalogs?.proyectos?.length ? catalogs.proyectos : ['Ferrobamba', 'Chalcobamba', 'Charcas'];
  }, [catalogs]);

  const items = response?.items ?? [];
  const sortBy = applied.sort_by || 'id';
  const sortDir = applied.sort_dir || 'desc';
  const totalGlobal = response?.total_global ?? response?.total_filtered ?? 0;

  return (
    <div
      className={`h-full w-full flex flex-col min-h-0 min-w-0 ${
        focusMode ? 'overflow-hidden' : 'lg:overflow-hidden overflow-y-auto'
      } gap-2.5 animate-fade-in text-left select-none`}
    >
      {focusMode ? (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy-800 bg-navy-900/60 px-3 py-1.5 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-100">Consulta Global PLT</span>
            {response && (
              <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                {fmtInt.format(response.total_filtered)} de {fmtInt.format(totalGlobal)}
              </span>
            )}
            {sortBy !== 'id' && (
              <button
                type="button"
                onClick={handleResetSort}
                className="inline-flex items-center gap-1 rounded-full border border-navy-800 bg-navy-950/70 px-2 py-0.5 text-[11px] font-bold text-slate-300 hover:text-slate-100 cursor-pointer"
              >
                <span>
                  {SORT_LABELS[sortBy] || sortBy} {sortDir === 'asc' ? '↑' : '↓'}
                </span>
                <X size={11} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {widthsCustomized && (
              <button
                type="button"
                onClick={() => setResetWidthsTrigger((n) => n + 1)}
                className="rounded-lg border border-navy-800 bg-navy-950 px-2.5 py-1 text-xs font-bold text-slate-300 hover:text-slate-100 cursor-pointer whitespace-nowrap"
              >
                Restablecer anchos
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenExportModal}
              disabled={exporting || (response?.total_filtered ?? 0) === 0}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-40 dark:text-emerald-400 cursor-pointer whitespace-nowrap"
            >
              <Download size={12} />
              <span>Exportar Excel</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusMode(false)}
              className="flex items-center gap-1.5 rounded-lg border border-navy-800 bg-navy-950 px-2.5 py-1 text-xs font-bold text-slate-200 hover:bg-navy-850 cursor-pointer whitespace-nowrap"
              title="Mostrar cabecera y filtros"
            >
              <Eye size={13} />
              <span>Mostrar cabecera</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="shrink-0 relative z-50 space-y-2.5">
          <SectionHeader
            icon={<Database size={18} />}
            title="Consulta Global PLT"
            subtitle="Búsqueda transversal de ensayos PLT regulares"
            badge={
              <div className="flex flex-wrap items-center gap-1.5">
                {response && (
                  <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                    {fmtInt.format(response.total_filtered)} de {fmtInt.format(totalGlobal)}
                  </span>
                )}
                {sortBy !== 'id' && (
                  <button
                    type="button"
                    onClick={handleResetSort}
                    className="inline-flex items-center gap-1 rounded-full border border-navy-800 bg-navy-900/60 px-2 py-0.5 text-[11px] font-bold text-slate-300 hover:text-slate-100 cursor-pointer"
                    title="Restablecer orden"
                  >
                    <span>
                      {SORT_LABELS[sortBy] || sortBy} {sortDir === 'asc' ? '↑' : '↓'}
                    </span>
                    <X size={11} />
                  </button>
                )}
              </div>
            }
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setFocusMode(true)}
                  className={neutralBtnCls}
                  title="Ocultar cabecera y filtros para maximizar filas"
                >
                  <EyeOff size={13} />
                  <span>Modo Enfoque</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold shadow-sm transition-colors cursor-pointer ${
                    showAdvanced || activeAdvancedCount > 0
                      ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-navy-800 bg-navy-900 text-slate-300 hover:bg-navy-850 hover:text-slate-100'
                  }`}
                >
                  <Filter size={13} />
                  <span>{showAdvanced ? 'Ocultar avanzados' : 'Filtros avanzados'}</span>
                  {activeAdvancedCount > 0 && (
                    <span className="rounded-full bg-cyan-600 px-1.5 py-0.2 font-mono text-[10px] text-white">
                      {activeAdvancedCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleOpenExportModal}
                  disabled={exporting || (response?.total_filtered ?? 0) === 0}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm transition-colors hover:bg-emerald-500/20 disabled:opacity-40 dark:text-emerald-400 cursor-pointer"
                >
                  <Download size={13} />
                  <span>{exporting ? 'Exportando…' : 'Exportar Excel'}</span>
                </button>

                <button
                  type="button"
                  onClick={onGoToRegister}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-cyan-500 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Nuevo Registro</span>
                </button>
              </>
            }
          />

          <form
            onSubmit={handleSearch}
            className="glass-panel relative z-50 space-y-3 overflow-visible rounded-xl border border-navy-800 bg-navy-900/40 p-3"
          >
            <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[1.35fr_1.2fr_0.85fr_0.75fr_0.75fr_auto]">
              <PltTaladroPicker
                taladros={pickerTaladros}
                selectedTaladro={draft.taladro || null}
                loading={pickerLoading}
                label="Sondaje / Taladro"
                placeholder="Todos los sondajes..."
                allowClear
                filterMode
                onSelect={(taladro) => {
                  const next = { ...draft, taladro };
                  setDraft(next);
                  setApplied((prev) => ({
                    ...next,
                    sort_by: prev.sort_by || 'id',
                    sort_dir: prev.sort_dir || 'desc',
                  }));
                  setPage(1);
                }}
              />

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Código muestra / Ejecutor
                </label>
                <input
                  type="text"
                  placeholder="Ej: FEGT25, M04, RM..."
                  value={draft.q}
                  onChange={(e) => setDraft({ ...draft, q: e.target.value })}
                  className={fieldCls}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Proyecto
                </label>
                <select
                  value={draft.proyecto}
                  onChange={(e) => setDraft({ ...draft, proyecto: e.target.value })}
                  className={fieldCls}
                >
                  <option value="">Todos</option>
                  {projectOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Campaña
                </label>
                <select
                  value={draft.campana}
                  onChange={(e) => setDraft({ ...draft, campana: e.target.value })}
                  className={fieldCls}
                >
                  <option value="">Todas</option>
                  {(catalogs?.campanas ?? []).map((c) => (
                    <option key={c.id} value={c.anio}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Diámetro
                </label>
                <select
                  value={draft.diametro}
                  onChange={(e) => setDraft({ ...draft, diametro: e.target.value })}
                  className={fieldCls}
                >
                  <option value="">Todos</option>
                  {(catalogs?.diametros ?? ['HQ3', 'HQ', 'NQ', 'PQ']).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-cyan-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-cyan-500 cursor-pointer"
                >
                  <Search size={13} />
                  <span>Buscar</span>
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  title="Limpiar filtros"
                  className="rounded-lg border border-navy-800 bg-navy-950 p-1.5 text-slate-300 transition-colors hover:text-slate-100 cursor-pointer"
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>

            {showAdvanced && (
              <div className="grid grid-cols-1 gap-3 border-t border-navy-800/80 pt-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Litología 1
                  </label>
                  <select
                    value={draft.lito1}
                    onChange={(e) => setDraft({ ...draft, lito1: e.target.value })}
                    className={fieldCls}
                  >
                    <option value="">Todas</option>
                    {(catalogs?.litologias ?? []).map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Unidad Litológica
                  </label>
                  <select
                    value={draft.tipo_litologico}
                    onChange={(e) => setDraft({ ...draft, tipo_litologico: e.target.value })}
                    className={fieldCls}
                  >
                    <option value="">Todas</option>
                    <option value="INTRUSIVOS">Intrusivos</option>
                    <option value="SEDIMENTARIAS">Sedimentarias</option>
                    <option value="METAMORFICAS">Metamórficas</option>
                    <option value="BRECHAS">Brechas</option>
                    <option value="ENDOSKARN">Endoskarn</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Tipo de Rotura
                  </label>
                  <select
                    value={draft.tipo_fractura}
                    onChange={(e) => setDraft({ ...draft, tipo_fractura: e.target.value })}
                    className={fieldCls}
                  >
                    <option value="">Todos</option>
                    <option value="M">M — Matriz</option>
                    <option value="E">E — Estructura</option>
                    <option value="C">C — Combinada</option>
                    <option value="M-E">M-E — Mixta</option>
                    <option value="E-M">E-M — Mixta</option>
                    <option value="SIN">Sin clasificar</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Dirección Rotura
                  </label>
                  <select
                    value={draft.direccion}
                    onChange={(e) => setDraft({ ...draft, direccion: e.target.value })}
                    className={fieldCls}
                  >
                    <option value="">Todas</option>
                    <option value="Na">Na</option>
                    <option value="Pa">Pa — Paralela</option>
                    <option value="Pe">Pe — Perpendicular</option>
                    <option value="Pa/Pe">Pa/Pe — Mixta</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Clase ISRM
                  </label>
                  <select
                    value={draft.isrm}
                    onChange={(e) => setDraft({ ...draft, isrm: e.target.value })}
                    className={fieldCls}
                  >
                    <option value="">Todas</option>
                    {ISRM_TABLE.map((r) => (
                      <option key={r.indice} value={r.indice}>
                        {r.indice} — {r.denominacion}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    UCS Mín (MPa)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Desde"
                    value={draft.ucs_min}
                    onChange={(e) => setDraft({ ...draft, ucs_min: e.target.value.replace(/[^0-9.]/g, '') })}
                    className={`${fieldCls} font-mono`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    UCS Máx (MPa)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Hasta"
                    value={draft.ucs_max}
                    onChange={(e) => setDraft({ ...draft, ucs_max: e.target.value.replace(/[^0-9.]/g, '') })}
                    className={`${fieldCls} font-mono`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Prof. Desde (m)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ej: 0"
                    value={draft.from_min}
                    onChange={(e) => setDraft({ ...draft, from_min: e.target.value.replace(/[^0-9.]/g, '') })}
                    className={`${fieldCls} font-mono`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Prof. Hasta (m)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ej: 300"
                    value={draft.from_max}
                    onChange={(e) => setDraft({ ...draft, from_max: e.target.value.replace(/[^0-9.]/g, '') })}
                    className={`${fieldCls} font-mono`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Fecha Desde
                  </label>
                  <input
                    type="date"
                    value={draft.fecha_desde}
                    onChange={(e) => setDraft({ ...draft, fecha_desde: e.target.value })}
                    className={`${fieldCls} font-mono`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Fecha Hasta
                  </label>
                  <input
                    type="date"
                    value={draft.fecha_hasta}
                    onChange={(e) => setDraft({ ...draft, fecha_hasta: e.target.value })}
                    className={`${fieldCls} font-mono`}
                  />
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      {error && (
        <div role="alert" className="shrink-0 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <PltGlobalTable
        items={items}
        loading={loading}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
        onOpenTaladro={onOpenTaladro}
        darkMode={darkMode}
        resetWidthsTrigger={resetWidthsTrigger}
        onWidthsCustomizedChange={setWidthsCustomized}
      />

      {response && (
        <PaginationControl
          page={response.page}
          pageSize={pageSize}
          totalPages={response.total_pages}
          totalFiltered={response.total_filtered}
          onPageChange={(nextPage) => setPage(nextPage)}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
          pageSizeOptions={[50, 100, 250, 500, 1000]}
          className="shrink-0 px-1 pt-0.5"
        />
      )}

      {showExportModal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Exportar ensayos PLT regulares a Excel"
            onClick={() => !exporting && setShowExportModal(false)}
            className="view-modal fixed inset-0 z-50 flex items-center justify-center bg-navy-950/80 p-4 text-left backdrop-blur-md animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="glass-panel w-full max-w-md overflow-hidden rounded-2xl border border-navy-800 bg-navy-950 text-slate-100 shadow-2xl"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600" />

              <div className="flex items-center justify-between border-b border-navy-800 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 p-2 text-emerald-400">
                    <FileSpreadsheet size={18} />
                  </span>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-100">
                      Exportar Ensayos PLT Regulares
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Selecciona el alcance de exportación (.xlsx)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => setShowExportModal(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-navy-800 hover:text-slate-100 disabled:opacity-40 cursor-pointer"
                  aria-label="Cerrar modal de exportación"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3 p-5 text-xs">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all ${
                    exportScope === 'all'
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : 'border-navy-800 bg-navy-950 hover:border-slate-400 dark:hover:border-navy-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="pltRegExportScope"
                    value="all"
                    checked={exportScope === 'all'}
                    onChange={() => setExportScope('all')}
                    className="mt-0.5 cursor-pointer accent-emerald-500"
                  />
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-100">
                      Todo el registro filtrado{' '}
                      <span className="ml-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                        {fmtInt.format(response?.total_filtered ?? 0)} registros
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Usa la plantilla oficial PLT_R (en "Todos" separa hojas FBB, CHB y CHA según datos).
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all ${
                    exportScope === 'page'
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : 'border-navy-800 bg-navy-950 hover:border-slate-400 dark:hover:border-navy-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="pltRegExportScope"
                    value="page"
                    checked={exportScope === 'page'}
                    onChange={() => setExportScope('page')}
                    className="mt-0.5 cursor-pointer accent-emerald-500"
                  />
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-100">
                      Solo página actual{' '}
                      <span className="ml-1 rounded border border-navy-800 bg-navy-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                        Pág. {page} · {items.length} registros
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Exporta únicamente las filas visibles en esta página.
                    </p>
                  </div>
                </label>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => setShowExportModal(false)}
                    className="rounded-lg border border-navy-800 bg-navy-950 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-navy-900 disabled:opacity-40 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleConfirmExport}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                  >
                    {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                    <span>{exporting ? 'Exportando…' : 'Exportar Excel'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
