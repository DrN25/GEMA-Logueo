import { Menu, ArrowLeft, BookOpen, Layers } from 'lucide-react';
import {
  PROJECT_ALL_OPTION,
  getProjectBadgeClass,
  type ProjectScope,
} from '../../utils/projectScope';
import {
  SplitSaveDiscardControls,
  type ScopeActionSummary,
} from '../ui/SplitSaveDiscardControls';
import type { PersistenceScope } from '../../persistence/canonical';

interface TopbarProps {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (val: boolean) => void;
  activeTaladro: unknown;
  activeTaladroName: string | null;
  activeScope: PersistenceScope;
  currentView: string;
  selectedProject?: ProjectScope;
  syncStatus: 'synced' | 'unsaved' | 'saving' | 'offline';
  syncMessage: string;
  dbOnline?: boolean;
  coreSummary: ScopeActionSummary;
  pltSummary: ScopeActionSummary;
  onOpenSaveModal: (scope: PersistenceScope, target: 'active' | 'all') => void;
  onOpenDiscardModal: (scope: PersistenceScope, target: 'active' | 'all') => void;
  setActiveTaladro: (val: null) => void;
  setCurrentView: (val: string) => void;
  onOpenCatalogs: () => void;
}

export default function Topbar({
  sidebarCollapsed,
  setSidebarCollapsed,
  activeTaladroName,
  activeScope,
  currentView,
  selectedProject = PROJECT_ALL_OPTION,
  syncStatus,
  syncMessage,
  dbOnline = true,
  coreSummary,
  pltSummary,
  onOpenSaveModal,
  onOpenDiscardModal,
  setActiveTaladro,
  setCurrentView,
  onOpenCatalogs,
}: TopbarProps) {
  return (
    <header className="h-14 sm:h-16 glass-panel chrome-dark gema-topbar border-b border-navy-800 flex items-center justify-between px-3 sm:px-5 gap-2 z-30 shrink-0 select-none min-w-0">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="p-2 rounded-lg bg-navy-900 hover:bg-navy-850 border border-navy-800 text-slate-400 hover:text-slate-100 transition-all shadow-md active:scale-95 flex items-center justify-center shrink-0"
          title={sidebarCollapsed ? 'Mostrar menú lateral' : 'Ocultar menú lateral'}
        >
          <Menu size={16} />
        </button>

        {currentView !== 'dashboard' && (
          <button
            type="button"
            onClick={() => {
              setActiveTaladro(null);
              setCurrentView('dashboard');
            }}
            className="flex items-center gap-1.5 bg-navy-900 hover:bg-navy-850 text-slate-300 hover:text-slate-100 border border-navy-800 px-2.5 xl:px-3 h-8 sm:h-9 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 whitespace-nowrap shrink-0"
            title="Volver al Panel"
          >
            <ArrowLeft size={14} className="shrink-0" />
            <span className="hidden sm:inline xl:hidden">Volver</span>
            <span className="hidden xl:inline">Volver al Panel</span>
          </button>
        )}

        {/* Etiqueta de Proyecto Activo (solo lectura en Topbar; modificable en el Sidebar) */}
        <div
          aria-label="Proyecto activo"
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 h-8 sm:h-9 shadow-sm min-w-0 ${getProjectBadgeClass(
            selectedProject,
          )}`}
          title="Proyecto activo — cámbialo desde el selector inferior de la barra lateral"
        >
          <Layers size={13} className="shrink-0 opacity-90" />
          <span className="text-[11px] sm:text-xs font-extrabold tracking-wide truncate max-w-[120px] xl:max-w-none">
            {selectedProject === PROJECT_ALL_OPTION ? (
              <>
                <span className="2xl:hidden">Todos</span>
                <span className="hidden 2xl:inline">Todos los Proyectos</span>
              </>
            ) : (
              selectedProject
            )}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 xl:gap-2.5 shrink-0">
        {/* Indicador de Estado de Servidor / BD */}
        <div
          className="hidden md:flex items-center gap-1.5 pr-2 border-r border-navy-800 whitespace-nowrap shrink-0"
          title={syncMessage}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              syncStatus === 'saving'
                ? 'bg-blue-500 animate-pulse'
                : !dbOnline || syncStatus === 'offline'
                  ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]'
                  : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
            }`}
          />
          <span className="text-xs text-slate-400 font-semibold hidden 2xl:inline">
            {syncStatus === 'saving'
              ? 'Guardando datos...'
              : !dbOnline || syncStatus === 'offline'
                ? 'SQL Server Desconectado'
                : 'SQL Server Conectado'}
          </span>
        </div>

        {/* Acciones Generales Topbar */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenCatalogs}
            className="flex items-center gap-1.5 bg-sky-500/10 border border-sky-500/40 hover:bg-sky-500/20 hover:border-sky-400 text-sky-700 dark:text-sky-400 px-2.5 xl:px-3 h-8 sm:h-9 rounded-lg text-xs font-bold transition-all shadow-[0_0_12px_rgba(14,165,233,0.12)] active:scale-95 shrink-0 whitespace-nowrap"
            title="Ver Catálogos Geomecánicos de Referencia"
          >
            <BookOpen size={14} className="text-sky-700 dark:text-sky-400 shrink-0" />
            <span className="hidden 2xl:inline">Catálogo de Logueo</span>
            <span className="hidden md:inline 2xl:hidden">Cat. Logueo</span>
          </button>

          <SplitSaveDiscardControls
            activeScope={activeScope}
            activeEntityName={activeTaladroName}
            core={coreSummary}
            plt={pltSummary}
            isSaving={syncStatus === 'saving'}
            onOpenSaveModal={onOpenSaveModal}
            onOpenDiscardModal={onOpenDiscardModal}
          />
        </div>
      </div>
    </header>
  );
}
