import { useState, useEffect } from 'react';
import { Layers, Activity, BookOpen } from 'lucide-react';
import BulkAuditor from './BulkAuditor';
import PltBulkAuditor from './PltBulkAuditor';
import AuditYearSelector, { loadInitialAuditYears } from './components/AuditYearSelector';
import ReglasCatalogoView from './components/ReglasCatalogoView';
import { readAuditStorage, writeAuditStorage } from './hooks/useAuditStorage';
import type { ProjectScope } from '../../utils/projectScope';

interface AuditoriaHubProps {
    apiBase: string;
    selectedProject?: ProjectScope;
}

type AuditMode = 'logueo' | 'plt' | 'reglas';

const TABS: Array<{ id: AuditMode; label: string; shortLabel: string; badge?: string; icon: typeof Layers }> = [
    { id: 'logueo', label: 'Logueo Geomecánico (DDH)', shortLabel: 'DDH', badge: 'QA/QC', icon: Layers },
    { id: 'plt', label: 'Ensayos PLT Regulares', shortLabel: 'PLT Regulares', badge: 'QA/QC', icon: Activity },
    { id: 'reglas', label: 'Diccionario de Reglas', shortLabel: 'Reglas', badge: 'SSOT', icon: BookOpen },
];

export default function AuditoriaHub({ apiBase, selectedProject = 'Todos' }: AuditoriaHubProps) {
    const [auditMode, setAuditMode] = useState<AuditMode>(() => {
        const saved = readAuditStorage('gema_logueo_active_audit_mode');
        return saved === 'logueo' || saved === 'plt' || saved === 'reglas' ? saved : 'logueo';
    });

    const [selectedYears, setSelectedYears] = useState<string[]>(() => loadInitialAuditYears());

    useEffect(() => {
        writeAuditStorage('gema_logueo_active_audit_mode', auditMode);
    }, [auditMode]);

    useEffect(() => {
        writeAuditStorage('gema_selected_audit_years', JSON.stringify(selectedYears));
    }, [selectedYears]);

    return (
        <div className="flex-1 flex flex-col min-w-0 bg-navy-950 overflow-hidden font-sans">
            {/* Barra superior unificada con Mapeo (sin select-none para permitir copiar IDs/errores) */}
            <div className="glass-panel border-b border-navy-800 px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0">
                        Revisión:
                    </span>
                    <div
                        role="tablist"
                        aria-label="Módulos de revisión Excel"
                        className="inline-flex flex-wrap sm:flex-nowrap p-1 bg-navy-900 rounded-xl border border-navy-800 gap-1 max-w-full overflow-x-auto scrollbar-none"
                    >
                        {TABS.map(({ id, label, shortLabel, badge, icon: Icon }) => {
                            const active = auditMode === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setAuditMode(id)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                                        active
                                            ? 'audit-btn-primary bg-cyan-700 text-white dark:bg-cyan-400 dark:text-[#020617] shadow-sm'
                                            : 'text-slate-300 hover:text-slate-100 hover:bg-navy-850'
                                    }`}
                                >
                                    <Icon size={14} aria-hidden="true" />
                                    <span className="hidden md:inline">{label}</span>
                                    <span className="md:hidden">{shortLabel}</span>
                                    {badge && (
                                        <span
                                            className={`text-xs font-bold uppercase px-1.5 py-0.5 rounded ${
                                                active
                                                    ? 'bg-white/20 text-white dark:bg-black/15 dark:text-[#020617]'
                                                    : 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-600/25'
                                            }`}
                                        >
                                            {badge}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {auditMode !== 'reglas' && (
                    <div className="flex items-center max-w-full overflow-x-auto scrollbar-none">
                        <AuditYearSelector
                            selectedYears={selectedYears}
                            onYearsChange={setSelectedYears}
                            compact={true}
                        />
                    </div>
                )}
            </div>

            {/* Contenedor único de scroll (sin doble overflow-y-auto) */}
            <div className={`flex-1 flex flex-col min-w-0 ${auditMode === 'reglas' ? 'overflow-hidden min-h-0' : 'overflow-y-auto'}`}>
                {auditMode === 'logueo' ? (
                    <BulkAuditor
                        apiBase={apiBase}
                        selectedYears={selectedYears}
                        onSelectedYearsChange={setSelectedYears}
                    />
                ) : auditMode === 'plt' ? (
                    <PltBulkAuditor
                        apiBase={apiBase}
                        selectedYears={selectedYears}
                        onSelectedYearsChange={setSelectedYears}
                        selectedProject={selectedProject}
                    />
                ) : (
                    <ReglasCatalogoView
                        apiBase={apiBase}
                        onBackToAudit={() => setAuditMode('logueo')}
                    />
                )}
            </div>
        </div>
    );
}
