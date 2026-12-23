import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, BookOpen, AlertTriangle, AlertCircle, Info,
  Copy, Check, X, ArrowRight, Tag, RefreshCw, Layers,
  ShieldCheck, FileText
} from 'lucide-react';

export interface ReglaCatalogo {
  code: string;
  back_code?: string | null;
  legacy_code?: string | null;
  name: string;
  module: string;
  field?: string;
  columns: string[];
  severity: 'ALERTA' | 'ADVERTENCIA' | 'VACIO' | 'INFORMATIVA' | string;
  scope: string[];
  layer?: string;
  operations?: string[];
  dependencies?: string[];
  description: string;
  technical_formula?: string;
  source_doc?: string;
  is_ssot?: boolean;
  enabled?: boolean;
}

interface ReglasCatalogoViewProps {
  apiBase: string;
  initialSelectedRule?: string | null;
  onBackToAudit?: () => void;
}

const MODULE_GROUPS = [
  { id: 'TODOS', label: 'Todos' },
  { id: 'LGG', label: 'LGG' },
  { id: 'ESTRUCTURAL', label: 'Estructural' },
  { id: 'Validación RMR', label: 'Validación RMR' },
  { id: 'Collar & Survey', label: 'Collar & Survey' },
  { id: 'Cruce General', label: 'Cruce General (EOH)' },
  { id: 'PLT', label: 'Ensayos PLT' },
] as const;

function matchesModuleFilter(ruleModule: string, filterId: string): boolean {
  if (filterId === 'TODOS') return true;
  if (filterId === 'PLT') return ruleModule === 'PLT' || ruleModule === 'PLT (Excel)';
  return ruleModule === filterId;
}

function getSeverityBadgeClasses(sev: string): string {
  switch (sev) {
    case 'ALERTA':
      return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/35';
    case 'ADVERTENCIA':
      return 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/35';
    case 'VACIO':
      return 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/35';
    default:
      return 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/35';
  }
}

function getModuleBadgeClasses(mod: string): string {
  if (mod === 'LGG') return 'bg-cyan-500/10 text-cyan-800 dark:text-cyan-300 border border-cyan-500/30';
  if (mod === 'ESTRUCTURAL') return 'bg-purple-500/10 text-purple-800 dark:text-purple-300 border border-purple-500/30';
  if (mod === 'Validación RMR') return 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30';
  if (mod.startsWith('PLT')) return 'bg-fuchsia-500/10 text-fuchsia-800 dark:text-fuchsia-300 border border-fuchsia-500/30';
  if (mod === 'Cruce General') return 'bg-orange-500/10 text-orange-800 dark:text-orange-300 border border-orange-500/30';
  return 'bg-navy-950 text-slate-300 border border-navy-800';
}

const CACHE_KEY = 'gema_logueo_rules_catalog_v1';

export default function ReglasCatalogoView({
  apiBase,
  initialSelectedRule = null,
  onBackToAudit,
}: ReglasCatalogoViewProps) {
  const [reglas, setReglas] = useState<ReglaCatalogo[]>([]);
  const [catalogState, setCatalogState] = useState<string>('Cargando catálogo de reglas activas...');
  const [loading, setLoading] = useState<boolean>(false);
  const [userSelectedRule, setUserSelectedRule] = useState<ReglaCatalogo | null>(null);
  const [dismissedInitialRule, setDismissedInitialRule] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedModule, setSelectedModule] = useState<string>('TODOS');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('TODAS');
  const [selectedLayer, setSelectedLayer] = useState<string>('FRONT_BACK');
  const [selectedColumn, setSelectedColumn] = useState<string>('TODAS');
  const [sortBy, setSortBy] = useState<'code' | 'module' | 'severity'>('code');

  useEffect(() => {
    let isMounted = true;
    const fetchReglas = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiBase}/api/validation/rules`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        const data: ReglaCatalogo[] = Array.isArray(payload.rules) ? payload.rules : [];
        if (isMounted && data.length > 0) {
          setReglas(data);
          setCatalogState(
            `Reglas activas · SSOT ${payload.ssot_count ?? data.length} · Política ${payload.policy_version || ''} · Total ${data.length}`
          );
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ rules: data, state: payload.ruleset_version }));
          } catch {
            // Ignorar error de cuota de almacenamiento local
          }
        }
      } catch (err) {
        if (isMounted) {
          setCatalogState('Sin conexión con el servidor: mostrando último catálogo en caché local.');
          try {
            const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
            if (Array.isArray(cached?.rules)) setReglas(cached.rules);
          } catch {
            // Sin caché válido
          }
        }
        console.warn('Catálogo de reglas no disponible:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchReglas();
    return () => {
      isMounted = false;
    };
  }, [apiBase]);

  const selectedRule = useMemo(() => {
    if (userSelectedRule) return userSelectedRule;
    if (!dismissedInitialRule && initialSelectedRule && reglas.length > 0) {
      return (
        reglas.find((r) => r.code === initialSelectedRule || r.back_code === initialSelectedRule) ??
        null
      );
    }
    return null;
  }, [userSelectedRule, dismissedInitialRule, initialSelectedRule, reglas]);

  const closeSelectedRule = () => {
    setUserSelectedRule(null);
    setDismissedInitialRule(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedRule) closeSelectedRule();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedRule]);

  const layerFilteredReglas = useMemo(() => {
    if (selectedLayer === 'TODAS') return reglas;
    return reglas.filter((r) => {
      const scopes = (r.scope || []).map((s) => s.toUpperCase());
      if (selectedLayer === 'FRONT_BACK') {
        return scopes.includes('FRONT') || scopes.includes('BACK');
      }
      return scopes.includes(selectedLayer);
    });
  }, [reglas, selectedLayer]);

  const columnStats = useMemo(() => {
    const counts: Record<string, number> = {};
    layerFilteredReglas.forEach((r) => {
      if (!matchesModuleFilter(r.module, selectedModule)) return;
      (r.columns || []).forEach((col) => {
        const trimmed = col.trim();
        if (trimmed) counts[trimmed] = (counts[trimmed] || 0) + 1;
      });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [layerFilteredReglas, selectedModule]);

  const topQuickColumns = useMemo(() => columnStats.slice(0, 12).map(([c]) => c), [columnStats]);

  const metrics = useMemo(() => {
    const total = layerFilteredReglas.length;
    const alertas = layerFilteredReglas.filter((r) => r.severity === 'ALERTA').length;
    const advertencias = layerFilteredReglas.filter((r) => r.severity === 'ADVERTENCIA').length;
    const vacios = layerFilteredReglas.filter((r) => r.severity === 'VACIO').length;
    const informativas = layerFilteredReglas.filter((r) => r.severity === 'INFORMATIVA').length;
    return { total, alertas, advertencias, vacios, informativas };
  }, [layerFilteredReglas]);

  const filteredReglas = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return layerFilteredReglas
      .filter((r) => {
        if (!matchesModuleFilter(r.module, selectedModule)) return false;
        if (selectedSeverity !== 'TODAS' && r.severity !== selectedSeverity) return false;
        if (selectedColumn !== 'TODAS') {
          const hasCol = (r.columns || []).some(
            (col) => col.toLowerCase() === selectedColumn.toLowerCase()
          );
          if (!hasCol && (r.field || '').toLowerCase() !== selectedColumn.toLowerCase()) {
            return false;
          }
        }
        if (q) {
          const haystack = [
            r.code,
            r.back_code || '',
            r.legacy_code || '',
            r.name,
            r.module,
            r.description,
            r.technical_formula || '',
            r.source_doc || '',
            ...(r.columns || []),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'severity') {
          const weight = (s: string) =>
            s === 'ALERTA' ? 4 : s === 'VACIO' ? 3 : s === 'ADVERTENCIA' ? 2 : 1;
          const diff = weight(b.severity) - weight(a.severity);
          if (diff !== 0) return diff;
          return a.code.localeCompare(b.code);
        }
        if (sortBy === 'module') {
          const m = (a.module || '').localeCompare(b.module || '');
          if (m !== 0) return m;
          return a.code.localeCompare(b.code);
        }
        return a.code.localeCompare(b.code);
      });
  }, [layerFilteredReglas, searchTerm, selectedModule, selectedSeverity, selectedColumn, sortBy]);

  const handleCopyCode = async (code: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // Clipboard unavailable (non-HTTPS or permission denied)
    }
  };

  const handleSelectColumnFilter = (col: string) => {
    setSelectedColumn((prev) => (prev === col ? 'TODAS' : col));
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedModule('TODOS');
    setSelectedSeverity('TODAS');
    setSelectedLayer('FRONT_BACK');
    setSelectedColumn('TODAS');
    setSortBy('code');
  };

  const hasActiveFilters =
    searchTerm !== '' ||
    selectedModule !== 'TODOS' ||
    selectedSeverity !== 'TODAS' ||
    selectedLayer !== 'FRONT_BACK' ||
    selectedColumn !== 'TODAS';

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto lg:overflow-hidden bg-navy-950 text-slate-100 font-sans">
      {/* Estado de sincronización */}
      <div className="px-6 py-1.5 bg-navy-950 border-b border-navy-800/70 flex items-center justify-between text-xs text-slate-400 shrink-0">
        <span role="status">{catalogState}</span>
        {loading && (
          <span className="flex items-center gap-1.5 text-cyan-700 dark:text-cyan-400 font-semibold">
            <RefreshCw size={12} className="animate-spin" />
            Sincronizando catálogo SSOT...
          </span>
        )}
      </div>

      {/* Encabezado Principal + Controles */}
      <div className="bg-navy-900 border-b border-navy-800 px-6 py-4 shrink-0 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-700 dark:text-cyan-400 shrink-0">
              <BookOpen size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-slate-100">
                  Catálogo de Reglas Geomecánicas
                </h1>
                <span className="bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-500/30 text-xs font-black px-2.5 py-0.5 rounded-full">
                  {metrics.total} Reglas
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                Reglas activas implementadas desde las especificaciones canónicas (LGG, Estructural, RMR, Collar/Survey, EOH y PLT).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="hidden xl:flex items-center gap-1.5 bg-navy-950 p-1.5 rounded-xl border border-navy-800 text-xs">
              <span className="px-2 py-0.5 bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 rounded-lg font-black flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                {metrics.alertas} Alertas
              </span>
              <span className="px-2 py-0.5 bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30 rounded-lg font-black flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                {metrics.advertencias} Advertencias
              </span>
              <span className="px-2 py-0.5 bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/30 rounded-lg font-black flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                {metrics.vacios} Obligatorios
              </span>
              <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 rounded-lg font-black flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                {metrics.informativas} UI / Info
              </span>
            </div>

            {onBackToAudit && (
              <button
                type="button"
                onClick={onBackToAudit}
                className="audit-btn-primary flex items-center gap-1.5 px-3.5 py-2 bg-cyan-700 hover:bg-cyan-800 text-white dark:bg-cyan-400 dark:hover:bg-cyan-300 dark:text-[#020617] font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                <Layers size={14} aria-hidden="true" />
                <span>Volver a Revisión</span>
              </button>
            )}
          </div>
        </div>

        {/* Selector de Módulo */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {MODULE_GROUPS.map((m) => {
            const count =
              m.id === 'TODOS'
                ? layerFilteredReglas.length
                : layerFilteredReglas.filter((r) => matchesModuleFilter(r.module, m.id)).length;
            const active = selectedModule === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedModule(m.id);
                  setSelectedColumn('TODAS');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  active
                    ? 'audit-btn-primary bg-cyan-700 text-white dark:bg-cyan-400 dark:text-[#020617] border-cyan-800/40 dark:border-cyan-300 font-black shadow-sm'
                    : 'bg-navy-950 text-slate-300 hover:text-slate-100 border-navy-800 hover:border-slate-500'
                }`}
              >
                <span>{m.label}</span>
                <span
                  className={`text-xs px-1.5 py-0.5 rounded font-mono leading-none ${
                    active ? 'bg-black/15 text-inherit' : 'bg-navy-800 text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Barra de Búsqueda, Severidad, Capa y Orden */}
        <div className="mt-3 flex flex-col xl:flex-row gap-2.5 items-stretch xl:items-center">
          <div className="relative flex-1 min-w-0">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Buscar regla por código, columna, descripción o documento"
              placeholder="Buscar regla por código (ej: de.OBL.1), columna (rqd_m, lito1), descripción o documento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-navy-950 border border-navy-800 focus-visible:border-cyan-500 focus-visible:ring-2 focus-visible:ring-cyan-500 text-slate-100 placeholder:text-slate-400 text-xs rounded-xl pl-10 pr-9 py-2 transition-all outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Limpiar búsqueda de reglas"
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-6 h-6 rounded text-slate-400 hover:text-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                title="Limpiar búsqueda"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Filtro por Capa */}
          <div className="inline-flex flex-wrap p-0.5 bg-navy-950 rounded-xl border border-navy-800 shrink-0">
            {[
              { id: 'FRONT_BACK', label: 'Front / Back' },
              { id: 'TODAS', label: 'Todas las capas' },
              { id: 'FRONT', label: 'Front' },
              { id: 'BACK', label: 'Back' },
              { id: 'UI', label: 'UI' },
            ].map((lay) => (
              <button
                key={lay.id}
                type="button"
                onClick={() => setSelectedLayer(lay.id)}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  selectedLayer === lay.id
                    ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {lay.label}
              </button>
            ))}
          </div>

          {/* Filtro por Severidad */}
          <div className="inline-flex flex-wrap p-0.5 bg-navy-950 rounded-xl border border-navy-800 shrink-0">
            {[
              { id: 'TODAS', label: 'Todas' },
              { id: 'ALERTA', label: 'Alertas' },
              { id: 'ADVERTENCIA', label: 'Advertencias' },
              { id: 'VACIO', label: 'Obligatorios' },
              { id: 'INFORMATIVA', label: 'UI / Info' },
            ].map((sev) => (
              <button
                key={sev.id}
                type="button"
                onClick={() => setSelectedSeverity(sev.id)}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  selectedSeverity === sev.id
                    ? 'bg-navy-800 text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {sev.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'code' | 'module' | 'severity')}
            className="bg-navy-950 border border-navy-800 text-slate-200 text-xs rounded-xl px-3 py-2 outline-none focus:border-cyan-500 font-bold shrink-0"
          >
            <option value="code">Ordenar: Código A-Z</option>
            <option value="module">Ordenar: Módulo</option>
            <option value="severity">Ordenar: Severidad</option>
          </select>
        </div>

        {/* Chips de Columnas Frecuentes */}
        <div className="mt-3 pt-2.5 border-t border-navy-800 flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5">
          <span className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 shrink-0">
            <Tag size={12} className="text-cyan-600 dark:text-cyan-400" />
            Columna:
          </span>

          <button
            type="button"
            onClick={() => setSelectedColumn('TODAS')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              selectedColumn === 'TODAS'
                ? 'audit-btn-primary bg-cyan-700 text-white dark:bg-cyan-400 dark:text-[#020617] font-black shadow-sm'
                : 'bg-navy-950 text-slate-300 hover:text-slate-100 border border-navy-800'
            }`}
          >
            Todas
          </button>

          {topQuickColumns.map((col) => {
            const count = columnStats.find(([c]) => c === col)?.[1] || 0;
            const isSelected = selectedColumn.toLowerCase() === col.toLowerCase();
            return (
              <button
                key={col}
                type="button"
                onClick={() => handleSelectColumnFilter(col)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold shrink-0 transition-all flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isSelected
                    ? 'audit-btn-primary bg-cyan-700 text-white dark:bg-cyan-400 dark:text-[#020617] font-black shadow-sm'
                    : 'bg-navy-950 text-slate-300 hover:text-slate-100 border border-navy-800 hover:border-slate-500'
                }`}
              >
                <span>{col}</span>
                <span className={`text-xs px-1 rounded font-sans ${isSelected ? 'bg-black/15 text-inherit' : 'bg-navy-800 text-slate-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}

          {columnStats.length > topQuickColumns.length && (
            <select
              value={topQuickColumns.includes(selectedColumn) || selectedColumn === 'TODAS' ? '' : selectedColumn}
              onChange={(e) => setSelectedColumn(e.target.value || 'TODAS')}
              className="bg-navy-950 border border-navy-800 text-slate-300 text-xs rounded-lg px-2.5 py-1 font-mono outline-none shrink-0"
            >
              <option value="">Otras columnas ({columnStats.length - topQuickColumns.length})...</option>
              {columnStats
                .filter(([col]) => !topQuickColumns.includes(col))
                .map(([col, count]) => (
                  <option key={col} value={col}>
                    {col} ({count})
                  </option>
                ))}
            </select>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="ml-auto text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/25 shrink-0 cursor-pointer"
            >
              <X size={12} />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid de Tarjetas de Reglas */}
      <div className="flex-1 lg:overflow-y-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
          <span>
            Mostrando <strong className="text-slate-100 font-black">{filteredReglas.length}</strong> de {reglas.length} reglas
            {selectedColumn !== 'TODAS' && (
              <span className="ml-1.5 text-cyan-700 dark:text-cyan-300 font-semibold">
                para columna{' '}
                <code className="bg-navy-900 px-1.5 py-0.5 rounded border border-cyan-500/30 font-mono font-bold">
                  {selectedColumn}
                </code>
              </span>
            )}
          </span>
          <span className="text-xs text-slate-400">
            Haz clic en una regla para inspeccionar criterios Dado / Cuando / Entonces y metadatos SSOT
          </span>
        </div>

        {filteredReglas.length === 0 ? (
          <div className="bg-navy-900 border border-dashed border-navy-800 rounded-2xl p-12 text-center max-w-lg mx-auto my-8">
            <AlertCircle size={38} className="mx-auto text-slate-400 mb-3" />
            <h3 className="text-base font-bold text-slate-100 mb-1">
              No se encontraron reglas coincidentes
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              No existen reglas que cumplan con los filtros seleccionados.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 bg-navy-800 hover:bg-navy-700 text-cyan-700 dark:text-cyan-400 rounded-xl text-xs font-bold border border-navy-800 cursor-pointer"
            >
              Restablecer filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredReglas.map((regla) => (
              <div
                key={`${regla.module}-${regla.code}`}
                onClick={() => setUserSelectedRule(regla)}
                className="group relative bg-navy-900 hover:bg-navy-850/80 border border-navy-800 hover:border-cyan-500/50 rounded-2xl p-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-xs font-black uppercase px-2 py-0.5 rounded-md flex items-center gap-1 ${getSeverityBadgeClasses(regla.severity)}`}>
                        {regla.severity === 'ALERTA' && <AlertCircle size={12} />}
                        {regla.severity === 'ADVERTENCIA' && <AlertTriangle size={12} />}
                        {(regla.severity === 'VACIO' || regla.severity === 'INFORMATIVA') && <Info size={12} />}
                        {regla.severity}
                      </span>

                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${getModuleBadgeClasses(regla.module)}`}>
                        {regla.module}
                      </span>

                      {regla.layer && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-navy-950 text-slate-400 border border-navy-800">
                          {regla.layer}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-label={`Copiar código de regla ${regla.code}`}
                      onClick={(e) => handleCopyCode(regla.code, e)}
                      title="Copiar código de regla"
                      className="text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 p-1.5 rounded-lg hover:bg-navy-950 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    >
                      {copiedCode === regla.code ? (
                        <Check size={14} className="text-emerald-500" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>

                  <div className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300 break-all mb-1">
                    {regla.code}
                    {regla.back_code && regla.back_code !== regla.code && (
                      <span className="text-slate-400 font-normal ml-1.5">
                        / {regla.back_code}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-100 line-clamp-2 leading-snug mb-2">
                    {regla.name}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed mb-3 whitespace-pre-line">
                    {regla.description}
                  </p>
                </div>

                <div>
                  <div className="flex flex-wrap gap-1 items-center mb-3">
                    {(regla.columns || []).slice(0, 4).map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectColumnFilter(col);
                        }}
                        className="font-mono text-xs px-2 py-0.5 rounded bg-navy-950 text-slate-300 hover:text-cyan-700 dark:hover:text-cyan-300 border border-navy-800 hover:border-cyan-500/40 transition-all cursor-pointer"
                      >
                        {col}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-navy-800 flex items-center justify-between text-xs text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 font-bold transition-all">
                    <span>Ver especificación completa</span>
                    <ArrowRight size={13} className="transform group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de Detalle Completo */}
      {selectedRule && (
        <div
          className="fixed inset-0 view-modal z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={closeSelectedRule}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logueo-rule-detail-title"
            className="bg-navy-950 border border-navy-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-navy-900 border-b border-navy-800 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <span className={`text-xs font-black uppercase px-2.5 py-0.5 rounded-md ${getSeverityBadgeClasses(selectedRule.severity)}`}>
                    {selectedRule.severity}
                  </span>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded ${getModuleBadgeClasses(selectedRule.module)}`}>
                    {selectedRule.module}
                  </span>
                  {selectedRule.layer && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-navy-950 text-slate-300 border border-navy-800">
                      Capa: {selectedRule.layer}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <h2 id="logueo-rule-detail-title" className="font-mono text-base font-black text-cyan-700 dark:text-cyan-300 break-all">
                    {selectedRule.code}
                  </h2>
                  {selectedRule.back_code && selectedRule.back_code !== selectedRule.code && (
                    <span className="font-mono text-xs text-slate-400">
                      Back: {selectedRule.back_code}
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label="Copiar código de regla"
                    onClick={() => handleCopyCode(selectedRule.code)}
                    className="text-slate-400 hover:text-slate-100 p-1.5 rounded hover:bg-navy-950 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    title="Copiar código"
                  >
                    {copiedCode === selectedRule.code ? (
                      <Check size={14} className="text-emerald-500" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                </div>

                <div className="text-sm font-bold text-slate-100 mt-1">
                  {selectedRule.name}
                </div>
              </div>

              <button
                type="button"
                aria-label="Cerrar detalle de regla"
                onClick={closeSelectedRule}
                className="text-slate-400 hover:text-slate-100 p-2 rounded-xl hover:bg-navy-950 transition-all shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                title="Cerrar (Esc)"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-slate-200 text-xs">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-cyan-600 dark:text-cyan-400" />
                  Especificación Dado / Cuando / Entonces
                </h4>
                <div className="p-4 bg-navy-950 border border-navy-800 rounded-xl leading-relaxed text-slate-200 font-medium whitespace-pre-line">
                  {selectedRule.description}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                  <Tag size={14} className="text-cyan-600 dark:text-cyan-400" />
                  Columnas / Campos Evaluados
                </h4>
                <div className="flex flex-wrap gap-2">
                  {(selectedRule.columns || []).map((col) => (
                    <span
                      key={col}
                      className="font-mono text-xs px-2.5 py-1 rounded-lg bg-navy-950 border border-navy-800 text-cyan-700 dark:text-cyan-300 font-bold"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>

              {selectedRule.technical_formula && (
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
                    Expresión Matemática / Tolerancia
                  </h4>
                  <div className="p-3 bg-amber-500/5 border border-amber-500/30 rounded-xl font-mono text-amber-800 dark:text-amber-300 text-xs">
                    {selectedRule.technical_formula}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                  <div className="text-xs font-black uppercase text-slate-400 mb-1 flex items-center gap-1.5">
                    <FileText size={13} className="text-cyan-600 dark:text-cyan-400" />
                    Documento Origen
                  </div>
                  <div className="font-mono text-xs text-slate-200">
                    {selectedRule.source_doc || 'Motor SSOT'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-navy-950 border border-navy-800">
                  <div className="text-xs font-black uppercase text-slate-400 mb-1">
                    Operaciones Activas
                  </div>
                  <div className="font-mono text-xs text-slate-200">
                    {(selectedRule.operations || ['preview', 'save', 'excel_review']).join(' · ')}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-navy-900 border-t border-navy-800 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-400">
                Presiona <kbd className="px-1.5 py-0.5 bg-navy-950 border border-navy-800 rounded text-slate-300 font-mono">Esc</kbd> para cerrar
              </span>
              <button
                type="button"
                onClick={closeSelectedRule}
                className="audit-btn-primary px-4 py-1.5 bg-cyan-700 hover:bg-cyan-800 text-white dark:bg-cyan-400 dark:hover:bg-cyan-300 dark:text-[#020617] text-xs font-bold rounded-xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
