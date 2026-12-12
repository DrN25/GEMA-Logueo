import { useState, useEffect } from 'react';
import { Layers, Activity, BookOpen } from 'lucide-react';
import BulkAuditor from './BulkAuditor';
import PltBulkAuditor from './PltBulkAuditor';
import AuditYearSelector, { ALL_AUDIT_YEARS } from './components/AuditYearSelector';
import ReglasCatalogoView from './components/ReglasCatalogoView';
import SegmentedTabs from '../../components/ui/SegmentedTabs';
import type { ProjectScope } from '../../utils/projectScope';

interface AuditoriaHubProps {
    apiBase: string;
    selectedProject?: ProjectScope;
}

export default function AuditoriaHub({ apiBase, selectedProject = 'Todos' }: AuditoriaHubProps) {
    const [auditMode, setAuditMode] = useState<'logueo' | 'plt' | 'reglas'>(() => {
        const saved = localStorage.getItem('gema_logueo_active_audit_mode');
        if (saved === 'logueo' || saved === 'plt' || saved === 'reglas') return saved;
        return 'logueo';
    });

    const [selectedYears, setSelectedYears] = useState<string[]>(() => {
        const saved = localStorage.getItem('gema_selected_audit_years');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            } catch {
                // Fallback a todos los años si localStorage contiene JSON inválido
            }
        }
        return ALL_AUDIT_YEARS;
    });

    useEffect(() => {
        localStorage.setItem('gema_logueo_active_audit_mode', auditMode);
    }, [auditMode]);

    useEffect(() => {
        localStorage.setItem('gema_selected_audit_years', JSON.stringify(selectedYears));
    }, [selectedYears]);

    return (
        <div className="flex-1 flex flex-col min-w-0 bg-navy-950 overflow-hidden select-none font-sans">
            {/* Barra de Selector Superior unificada */}
            <div className="glass-panel border-b border-navy-800 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-sm">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Módulo:
                    </span>
                    <SegmentedTabs
                        activeTab={auditMode}
                        onChange={setAuditMode}
                        tabs={[
                            {
                                id: 'logueo',
                                label: 'Logueo Geomecánico (DDH)',
                                icon: <Layers size={14} />,
                            },
                            {
                                id: 'plt',
                                label: 'Ensayos PLT Regulares',
                                icon: <Activity size={14} />,
                                badge: 'QA/QC',
                            },
                            {
                                id: 'reglas',
                                label: 'Catálogo de Reglas',
                                icon: <BookOpen size={14} />,
                                badge: 'SSOT',
                            },
                        ]}
                    />
                </div>

                {/* Selector Global de Años (2020-2026) visible en auditorías */}
                {auditMode !== 'reglas' && (
                    <div className="flex items-center">
                        <AuditYearSelector
                            selectedYears={selectedYears}
                            onYearsChange={setSelectedYears}
                            compact={true}
                        />
                    </div>
                )}
            </div>

            {/* Contenedor del Revisor Activo */}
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
