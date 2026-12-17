import { useState } from 'react';
import {
  Home,
  MapPin,
  FileText,
  Share2,
  TrendingUp,
  BarChart2,
  BarChart3,
  Search,
  Moon,
  Sun,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  Layers,
  X
} from 'lucide-react';
import type { PltSubTab } from '../../features/plt/pltApi';
import {
  PROJECT_ALL_OPTION,
  PROJECT_SELECTOR_OPTIONS,
  normalizeProjectScope,
  type ProjectScope,
} from '../../utils/projectScope';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  selectedTaladro: string | null;
  activeTaladroObj?: {
    name?: string;
    campana?: unknown;
    proyecto?: string;
    geologo?: string;
  } | null;
  hasUnsavedChanges?: boolean;
  onClearActiveTaladro?: () => void;
  onCloseMobile?: () => void;
  selectedProject: ProjectScope;
  onProjectChange: (project: ProjectScope) => void;
  pltSubTab?: PltSubTab;
  onPltSubTabChange?: (tab: PltSubTab) => void;
}

export default function Sidebar({
  currentView,
  onViewChange,
  darkMode,
  onToggleDarkMode,
  selectedTaladro,
  activeTaladroObj,
  hasUnsavedChanges = false,
  onCloseMobile,
  selectedProject,
  onProjectChange,
  pltSubTab = 'resumen',
  onPltSubTabChange,
}: SidebarProps) {
  const [isPltExpanded, setIsPltExpanded] = useState(true);
  // Mantener 100% de los nombres de secciones y categorías originales
  const menuItems = [
    { id: 'dashboard', label: 'Home / Dashboard', icon: Home, category: 'GENERAL' },
    { id: 'collar', label: 'Collar y Survey', icon: MapPin, category: 'REGISTRO DE CAMPO' },
    { id: 'lgg', label: 'Logueo General (LGG)', icon: FileText, category: 'REGISTRO DE CAMPO' },
    { id: 'lgest', label: 'Logueo estructural', icon: Share2, category: 'REGISTRO DE CAMPO' },
    { id: 'rmr', label: 'Validación RMR', icon: TrendingUp, category: 'CONTROL Y ANÁLISIS' },
    { id: 'formulas', label: 'Fórmulas de Cálculo', icon: Calculator, category: 'CONTROL Y ANÁLISIS' },
    { id: 'dashboard_rqd', label: 'Validación Espaciamiento RQD% - FF/1', icon: BarChart2, category: 'REPORTES' },
    { id: 'reports_pdf', label: 'Reportes PDF', icon: FileText, category: 'REPORTES' },
    { id: 'reports_plt', label: 'Ensayos PLT', icon: BarChart2, category: 'ENSAYOS' },
    { id: 'revision', label: 'Carga para Revisión', icon: ShieldCheck, category: 'REVISION GENERAL' },
  ];

  const categories = [
    'GENERAL',
    'REGISTRO DE CAMPO',
    'CONTROL Y ANÁLISIS',
    'REPORTES',
    'ENSAYOS',
    'REVISION GENERAL',
  ];

  const activeName = activeTaladroObj?.name || selectedTaladro;

  // Extraer únicamente el año de la campaña (ej. "Campaña 2026" -> "2026")
  const getYearOnly = (campanaVal: unknown): string => {
    if (!campanaVal) return '';
    const str = String(campanaVal).trim();
    const match = str.match(/\d{4}/);
    return match ? match[0] : str;
  };

  return (
    <aside className="w-64 glass-panel chrome-dark gema-sidebar border-r border-navy-800 bg-navy-950 flex flex-col h-screen text-slate-300 select-none shadow-lg transition-all duration-300">
      {/* Brand Header */}
      <div className="p-5 border-b border-navy-800 flex items-center justify-between bg-navy-950">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-navy-900 border border-cyan-500/30 flex items-center justify-center">
            <span className="text-xs font-black text-cyan-400">GP</span>
          </div>
          <div>
            <h1 className="text-base font-black tracking-wider bg-gradient-to-r from-cyan-300 to-sky-400 bg-clip-text text-transparent leading-tight">
              Logueo
            </h1>
            <p className="text-xs font-bold uppercase tracking-widest leading-none mt-0.5 text-cyan-300">
              Geotécnico
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="p-1.5 rounded-lg bg-navy-900 hover:bg-navy-850 border border-navy-800 text-cyan-400 hover:text-cyan-300 transition-all active:scale-95"
            title="Alternar Modo Claro/Oscuro"
          >
            {darkMode ? <Sun size={14} className="text-cyan-400" /> : <Moon size={14} className="text-cyan-400" />}
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg bg-navy-900 hover:bg-navy-850 border border-navy-800 text-slate-300 hover:text-slate-100 transition-all active:scale-95"
              title="Cerrar menú"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Tarjeta Destacada de Sondaje Activo */}
      <div className="p-4 border-b border-navy-800 bg-navy-950/60">
        {activeName ? (
          <div className="p-3.5 bg-navy-900/90 border border-cyan-500/30 rounded-xl shadow-md space-y-2 relative">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Taladro Activo</span>
              </span>
            </div>

            <div className="space-y-0.5">
              <h4 className="text-sm font-black text-slate-100 tracking-wide break-all flex items-center gap-1.5">
                <MapPin size={13} className="text-cyan-400 shrink-0" />
                <span>{activeName}</span>
              </h4>
              {(() => {
                const year = getYearOnly(activeTaladroObj?.campana);
                const details = [
                  activeTaladroObj?.proyecto,
                  year,
                  activeTaladroObj?.geologo
                ].filter(val => val && String(val).trim() !== '' && val !== '-1');

                if (details.length === 0) return null;
                return (
                  <p className="text-xs text-slate-400 font-medium truncate pl-4">
                    {details.join(' · ')}
                  </p>
                );
              })()}
            </div>

            <div className="pt-2 border-t border-navy-800 flex items-center justify-between">
              <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full border ${
                hasUnsavedChanges
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              }`}>
                {hasUnsavedChanges ? (
                  <>
                    <AlertCircle size={10} />
                    <span>Cambios no guardados</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={10} />
                    <span>Todo guardado</span>
                  </>
                )}
              </span>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-navy-900/40 border border-navy-800/80 rounded-xl text-center space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Sin Sondaje Seleccionado
            </span>
            <p className="text-xs text-slate-400 font-medium">
              Selecciona un taladro en el Inicio para habilitar el registro.
            </p>
          </div>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 overflow-y-auto p-3.5 space-y-5 scrollbar-thin">
        {categories.map(category => {
          const items = menuItems.filter(item => item.category === category);
          if (items.length === 0) return null;

          return (
            <div key={category} className="space-y-1">
              <div className="flex items-center gap-1.5 px-3 mb-1.5">
                <span className="w-1 h-1 rounded-full bg-cyan-500/60" />
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">
                  {category}
                </h3>
              </div>
              {items.map(item => {
                const isActive = currentView === item.id;
                const Icon = item.icon;
                const isPltParent = item.id === 'reports_plt';

                if (isPltParent) {
                  const pltChildren: { id: PltSubTab; label: string; icon: typeof BarChart3; badge?: string }[] = [
                    { id: 'resumen', label: 'Resumen', icon: BarChart3 },
                    {
                      id: 'registro',
                      label: 'Registro por Sondaje',
                      icon: Layers,
                      ...(selectedTaladro ? { badge: selectedTaladro } : {}),
                    },
                    { id: 'explorador', label: 'Consulta Global', icon: Search },
                  ];

                  return (
                    <div key={item.id}>
                      <div className="flex items-stretch">
                        <button
                          type="button"
                          onClick={() => {
                            if (currentView !== 'reports_plt' && onPltSubTabChange) {
                              onPltSubTabChange('resumen');
                            }
                            setIsPltExpanded(true);
                            onViewChange(item.id);
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          className={`flex-1 min-w-0 flex items-center gap-2.5 px-3 py-2 rounded-l-lg text-xs text-left transition-all duration-150 group relative ${
                            isActive
                              ? 'bg-cyan-500/10 text-cyan-300 font-bold border-l-2 border-cyan-400'
                              : 'hover:bg-navy-900/60 hover:text-slate-100 text-slate-400'
                          }`}
                        >
                          <Icon
                            size={15}
                            className={`${
                              isActive
                                ? 'text-cyan-400'
                                : 'text-slate-500 group-hover:text-cyan-400'
                            } transition-colors shrink-0`}
                          />
                          <span className="text-left leading-tight break-words font-medium">
                            {item.label}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsPltExpanded((prev) => !prev)}
                          aria-expanded={isPltExpanded}
                          aria-controls="sidebar-plt-sections"
                          aria-label={isPltExpanded ? 'Ocultar secciones de Ensayos PLT' : 'Mostrar secciones de Ensayos PLT'}
                          className="px-2 rounded-r-lg text-slate-400 hover:bg-navy-900/60 hover:text-slate-100 transition-colors cursor-pointer"
                        >
                          {isPltExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        </button>
                      </div>

                      {onPltSubTabChange && (
                        <div
                          id="sidebar-plt-sections"
                          hidden={!isPltExpanded}
                          className="ml-4 mt-1 space-y-0.5 border-l border-navy-800/80 pl-2.5"
                        >
                          {pltChildren.map(({ id: subId, label: subLabel, icon: SubIcon, badge }) => {
                            const subActive = isActive && pltSubTab === subId;
                            return (
                              <button
                                key={subId}
                                type="button"
                                onClick={() => {
                                  if (currentView !== 'reports_plt') {
                                    onViewChange('reports_plt');
                                  }
                                  onPltSubTabChange(subId);
                                }}
                                aria-current={subActive ? 'page' : undefined}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors group cursor-pointer ${
                                  subActive
                                    ? 'bg-cyan-500/10 text-cyan-300 font-bold border-l-2 border-cyan-400'
                                    : 'text-slate-400 hover:text-slate-100 hover:bg-navy-900/50'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <SubIcon
                                    size={13}
                                    className={`shrink-0 ${
                                      subActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-cyan-400'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span className="truncate text-[11px]">{subLabel}</span>
                                </span>
                                {badge && (
                                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/35 text-[9px] font-mono font-bold shrink-0">
                                    {badge}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    onClick={() => onViewChange(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-left transition-all duration-150 group relative ${
                      isActive
                        ? 'bg-cyan-500/10 text-cyan-300 font-bold border-l-2 border-cyan-400'
                        : 'hover:bg-navy-900/60 hover:text-slate-100 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 text-left min-w-0">
                      <Icon
                        size={15}
                        className={`${
                          isActive
                            ? 'text-cyan-400'
                            : 'text-slate-500 group-hover:text-cyan-400'
                        } transition-colors shrink-0`}
                      />
                      <span className="text-left leading-tight break-words font-medium">
                        {item.label}
                      </span>
                    </div>

                    {isActive && (
                      <ChevronRight size={12} className="text-cyan-400 shrink-0 ml-1" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Selector de Proyecto Activo (barra inferior izquierda) */}
      <div className="px-3.5 py-3 border-t border-navy-800 bg-navy-950/90 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="sidebar-project-selector"
            className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5"
          >
            <Layers size={13} className="text-cyan-400 shrink-0" />
            <span>Proyecto</span>
          </label>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
              selectedProject === PROJECT_ALL_OPTION
                ? 'bg-navy-900 border-navy-800 text-slate-400'
                : 'bg-cyan-500/10 border-cyan-500/35 text-cyan-300'
            }`}
          >
            {selectedProject === PROJECT_ALL_OPTION ? 'Global' : 'Filtrado'}
          </span>
        </div>
        <select
          id="sidebar-project-selector"
          aria-label="Seleccionar proyecto activo"
          value={selectedProject}
          onChange={(e) => onProjectChange(normalizeProjectScope(e.target.value))}
          className="w-full bg-navy-900 hover:bg-navy-850 border border-navy-800 focus:border-cyan-500/50 rounded-lg px-2.5 py-2 text-xs font-bold text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500/30 cursor-pointer transition-colors"
        >
          {PROJECT_SELECTOR_OPTIONS.map((proj) => (
            <option key={proj} value={proj}>
              {proj === PROJECT_ALL_OPTION ? 'Todos (3 proyectos)' : proj}
            </option>
          ))}
        </select>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-navy-800 text-xs text-slate-500 text-center font-medium bg-navy-950">
        Logueo Geotécnico &copy; {new Date().getFullYear()}
      </div>
    </aside>
  );
}
