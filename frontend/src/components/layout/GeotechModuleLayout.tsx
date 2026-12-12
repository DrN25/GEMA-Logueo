import React from 'react';
import { Eye, EyeOff, Filter, Upload, Download, Plus } from 'lucide-react';

interface SubTab {
  id: string;
  label: string;
}

interface GeotechModuleLayoutProps<T extends string = string> {
  activeSubTab: T;
  setActiveSubTab: (tab: T) => void;
  subTabs: SubTab[];

  // Encabezado
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  showKpis: boolean;
  setShowKpis: (show: boolean) => void;

  // Acciones Superiores
  showFilters: boolean;
  setShowFilters: (show: boolean) => void;
  onImportClick: () => void;
  onExportClick: () => void;
  isExportDisabled?: boolean;
  filterContent?: React.ReactNode;

  // Barra de Herramientas de la Grilla
  activeTaladroName: string;
  geologo: string;
  onAddRow: () => void;
  addBtnLabel?: string;
  recordCount: number;
  recordLabel?: string;

  // Contenido de la Rejilla o Vistas Alternativas (Dashboard/QAQC)
  children: React.ReactNode;
  sidebarCollapsed?: boolean;
}

export default function GeotechModuleLayout<T extends string = string>({
  activeSubTab,
  setActiveSubTab,
  subTabs,
  title,
  subtitle,
  icon,
  showKpis,
  setShowKpis,
  showFilters,
  setShowFilters,
  onImportClick,
  onExportClick,
  isExportDisabled = false,
  filterContent,
  activeTaladroName,
  geologo,
  onAddRow,
  addBtnLabel = 'Agregar fila',
  recordCount,
  recordLabel = 'regs.',
  children,
}: GeotechModuleLayoutProps<T>) {
  return (
    <div className="h-full w-full flex flex-col select-none min-h-0 min-w-0 overflow-hidden">
      {/* Sub-Pestañas Superiores - Fluidas y alineadas */}
      <div className="flex border-b border-navy-850 dark:border-navy-800 shrink-0 mb-3 justify-between items-center gap-2 min-w-0">
        <div className="flex items-center overflow-x-auto no-scrollbar min-w-0">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id as T)}
              className={`px-3 sm:px-5 py-2.5 font-bold text-xs tracking-wide transition-all border-b-2 -mb-[2px] cursor-pointer whitespace-nowrap shrink-0 ${
                activeSubTab === tab.id
                  ? 'border-cyan-400 text-cyan-400 font-extrabold'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-navy-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeSubTab === subTabs[0].id && (
          <button
            type="button"
            onClick={() => setShowKpis(!showKpis)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-sm whitespace-nowrap ${
              showKpis
                ? 'bg-navy-900/90 border-navy-700 text-slate-300 hover:text-slate-100 hover:bg-navy-850'
                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20'
            }`}
            title={showKpis ? 'Ocultar cabecera para maximizar filas' : 'Mostrar cabecera'}
          >
            {showKpis ? <EyeOff size={13} /> : <Eye size={13} />}
            <span className="hidden sm:inline">{showKpis ? 'Modo Enfoque' : 'Mostrar Cabecera'}</span>
          </button>
        )}
      </div>

      <div className="flex-1 flex flex-col gap-2.5 min-h-0 min-w-0 overflow-hidden relative">
        {activeSubTab === subTabs[0].id ? (
          <>
            {/* Cabecera Colapsable Fluida */}
            {showKpis && (
              <div className="shrink-0 space-y-2.5 w-full min-w-0">
                <div className="glass-panel p-3 sm:p-3.5 rounded-xl border border-navy-800/80 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 shadow-lg bg-navy-900/40 backdrop-blur-md">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shrink-0">
                      {icon}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-slate-100 tracking-wide truncate">
                        {title}
                      </h2>
                      <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {filterContent && (
                      <button
                        type="button"
                        onClick={() => setShowFilters(!showFilters)}
                        className={`flex items-center gap-1.5 border active:scale-95 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap ${
                          showFilters
                            ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                            : 'bg-navy-900 border-navy-700 text-slate-300 hover:bg-navy-850 hover:text-slate-100'
                        }`}
                      >
                        <Filter size={13} />
                        <span>{showFilters ? 'Ocultar Filtros' : 'Filtros'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onImportClick}
                      className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-95 text-emerald-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap"
                    >
                      <Upload size={13} />
                      <span>Importar Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExportClick}
                      disabled={isExportDisabled}
                      className="flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/30 hover:bg-blue-500/20 active:scale-95 text-blue-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      <Download size={13} />
                      <span>Exportar Excel</span>
                    </button>
                  </div>
                </div>

                {showFilters && filterContent && (
                  <div className="w-full min-w-0">{filterContent}</div>
                )}
              </div>
            )}

            {/* Barra de Herramientas Responsiva */}
            <div className="w-full min-w-0 shrink-0 flex flex-wrap justify-between items-center gap-2 bg-navy-900/60 p-2 sm:p-2.5 rounded-xl border border-navy-800 backdrop-blur-md shadow-md">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {!showKpis && (
                  <div className="flex items-center gap-2 border-r border-navy-800 pr-2.5 mr-0.5">
                    <span className="text-[11px] font-black text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md tracking-wider whitespace-nowrap">
                      {activeTaladroName}
                    </span>
                    {geologo && (
                      <span className="text-[11px] font-bold text-slate-400 truncate max-w-[100px] hidden sm:inline">
                        {geologo}
                      </span>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onAddRow}
                  className="flex items-center gap-1.5 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <Plus size={14} />
                  <span>{addBtnLabel}</span>
                </button>

                {!showKpis && (
                  <div className="flex items-center gap-1.5 pl-1.5 border-l border-navy-800">
                    <button
                      type="button"
                      onClick={onImportClick}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold transition-all border border-emerald-500/30 active:scale-95 cursor-pointer whitespace-nowrap"
                      title="Importar Excel"
                    >
                      <Upload size={13} />
                      <span className="hidden sm:inline">Importar</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExportClick}
                      disabled={isExportDisabled}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-xs font-bold transition-all border border-blue-500/30 active:scale-95 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      title="Exportar Excel"
                    >
                      <Download size={13} />
                      <span className="hidden sm:inline">Exportar</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1.5 bg-navy-950/80 border border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 shadow-inner whitespace-nowrap">
                  <span className="text-cyan-300 font-bold">{recordCount}</span>
                  <span className="text-slate-400 font-medium">{recordLabel}</span>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 font-medium hidden xl:block whitespace-nowrap">
                <span className="font-bold text-slate-300">Flechas / Tab</span> navegar •{' '}
                <span className="font-bold text-slate-300">ENTER / F2 / Escribir</span> editar •{' '}
                <span className="font-bold text-slate-300">ESC</span> cancelar.
              </div>
            </div>

            {/* Rejilla virtualizada */}
            <div className="flex-1 min-h-0 min-w-0 flex flex-col">{children}</div>
          </>
        ) : (
          <div className="flex-1 min-h-0 min-w-0 w-full flex flex-col overflow-y-auto">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
