import { Menu, Save, ArrowLeft, BookOpen, RotateCcw, Layers } from 'lucide-react';
import {
  PROJECT_ALL_OPTION,
  getProjectBadgeClass,
  type ProjectScope,
} from '../../utils/projectScope';

interface TopbarProps {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (val: boolean) => void;
  activeTaladro: unknown;
  currentView: string;
  selectedProject?: ProjectScope;
  syncStatus: 'synced' | 'unsaved' | 'saving' | 'offline';
  syncMessage: string;
  unsavedCount?: number;
  dbOnline?: boolean;
  handleSaveActive: () => void;
  onDiscardClick?: () => void;
  setActiveTaladro: (val: null) => void;
  setCurrentView: (val: string) => void;
  onOpenCatalogs: () => void;
}

export default function Topbar({
  sidebarCollapsed,
  setSidebarCollapsed,
  currentView,
  selectedProject = PROJECT_ALL_OPTION,
  syncStatus,
  syncMessage,
  unsavedCount = 0,
  dbOnline = true,
  handleSaveActive,
  onDiscardClick,
  setActiveTaladro,
  setCurrentView,
  onOpenCatalogs,
}: TopbarProps) {
  const isCurrentUnsaved = syncStatus === 'unsaved';
  const hasWorkspaceUnsaved = unsavedCount > 0;
  const hasAnyUnsaved = isCurrentUnsaved || hasWorkspaceUnsaved;
  const isSaveDisabled = syncStatus === 'saving' || !hasAnyUnsaved;

  return (
    <header className="h-14 sm:h-16 glass-panel chrome-dark gema-topbar border-b border-navy-800 flex items-center justify-between px-3 sm:px-5 gap-2 z-20 shrink-0 select-none min-w-0">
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
            className="flex items-center gap-1.5 bg-navy-900 hover:bg-navy-850 text-slate-300 hover:text-slate-100 border border-navy-800 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 whitespace-nowrap shrink-0"
          >
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">Volver al Panel</span>
          </button>
        )}

        {/* Etiqueta de Proyecto Activo (solo lectura en Topbar; modificable en el Sidebar) */}
        <div
          aria-label="Proyecto activo"
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 h-8 shadow-sm min-w-0 ${getProjectBadgeClass(
            selectedProject,
          )}`}
          title="Proyecto activo — cámbialo desde el selector inferior de la barra lateral"
        >
          <Layers size={13} className="shrink-0 opacity-90" />
          <span className="text-[11px] sm:text-xs font-extrabold tracking-wide truncate max-w-[140px] sm:max-w-none">
            {selectedProject === PROJECT_ALL_OPTION ? 'Todos los Proyectos' : selectedProject}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4 shrink-0">
        {/* Indicador Simplificado de Estado de Servidor / BD (igual a Mapeo) */}
        <div
          className="hidden md:flex items-center gap-2 pr-3 border-r border-navy-800 whitespace-nowrap shrink-0"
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
          <span className="text-xs text-slate-400 font-semibold hidden lg:inline">
            {syncStatus === 'saving'
              ? 'Guardando datos...'
              : !dbOnline || syncStatus === 'offline'
                ? 'SQL Server Desconectado'
                : 'SQL Server Conectado'}
          </span>
        </div>

        {/* Acciones Generales Topbar (consistentes con Mapeo) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCatalogs}
            className="flex items-center gap-1.5 bg-sky-500/10 border border-sky-500/40 hover:bg-sky-500/20 hover:border-sky-400 text-sky-700 dark:text-sky-400 px-3 md:px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-[0_0_12px_rgba(14,165,233,0.12)] active:scale-95 shrink-0 whitespace-nowrap"
            title="Ver Catálogos Geomecánicos de Referencia"
          >
            <BookOpen size={14} className="text-sky-700 dark:text-sky-400 shrink-0" />
            <span className="hidden md:inline">Catálogo de Logueo</span>
          </button>

          {hasAnyUnsaved && onDiscardClick && (
            <button
              type="button"
              onClick={onDiscardClick}
              className="flex items-center gap-1.5 px-3 md:px-3.5 py-2 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95 border bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.15)] shrink-0 whitespace-nowrap"
              title="Descartar cambios no guardados y revertir a la base de datos"
            >
              <RotateCcw size={14} />
              <span className="hidden md:inline">
                {!isCurrentUnsaved && hasWorkspaceUnsaved
                  ? `Descartar Cambios (${unsavedCount})`
                  : 'Descartar Cambios'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveActive}
            disabled={isSaveDisabled}
            className={`flex items-center gap-1.5 px-3 md:px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95 border relative shrink-0 whitespace-nowrap ${
              hasAnyUnsaved && !isSaveDisabled
                ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-400 border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)] animate-pulse cursor-pointer'
                : syncStatus === 'saving'
                  ? 'bg-blue-600/15 border-blue-500/40 text-blue-700 dark:text-blue-300 cursor-wait opacity-90'
                  : 'bg-navy-900 border-navy-800 text-slate-400 cursor-not-allowed opacity-75'
            }`}
            title={
              !hasAnyUnsaved
                ? 'Todos los datos están guardados correctamente en SQL Server'
                : syncStatus === 'saving'
                  ? 'Guardando datos...'
                  : 'Guardar todos los cambios en SQL Server'
            }
          >
            <Save size={14} className={syncStatus === 'saving' ? 'animate-spin shrink-0' : 'shrink-0'} />
            <span className="sm:hidden">{syncStatus === 'saving' ? 'Guardando...' : 'Guardar'}</span>
            <span className="hidden sm:inline">{syncStatus === 'saving' ? 'Guardando...' : 'GUARDAR CAMBIOS'}</span>
            {hasAnyUnsaved && syncStatus !== 'saving' && (
              <span className="ml-1 bg-amber-500 text-slate-950 font-black text-xs px-1.5 py-0.5 rounded-full leading-none">
                {unsavedCount > 0 ? unsavedCount : '!'}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
