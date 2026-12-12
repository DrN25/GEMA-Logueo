import React from 'react';

export interface SegmentedTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string;
}

interface SegmentedTabsProps<T extends string = string> {
  tabs: SegmentedTabItem<T>[];
  activeTab: T;
  onChange: (tabId: T) => void;
  className?: string;
}

/**
 * Selector de pestañas segmentadas unificado para vistas con sub-modos
 * (Auditoría, Validación RQD/RMR, Reportes PDF, etc.).
 * Tamaño mínimo de texto: 12px (text-xs) con alto contraste en claro y oscuro.
 */
export default function SegmentedTabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  className = '',
}: SegmentedTabsProps<T>) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-navy-900/70 border border-navy-800 shadow-inner ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
              isActive
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35 shadow-sm'
                : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-navy-850/60'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge && (
              <span
                className={`text-xs font-extrabold uppercase px-1.5 py-0.5 rounded border ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                    : 'bg-navy-950/60 text-slate-400 border-navy-700'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
