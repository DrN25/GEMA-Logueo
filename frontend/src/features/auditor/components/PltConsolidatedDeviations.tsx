import { useState } from 'react';
import { AuditDeviationsPanel } from '../ui/AuditDeviationsPanel';
import { SeverityBadge } from '../ui/AuditPrimitives';

interface PltConsolidatedDeviationsProps {
    kpis: any;
    selectedRuleCode: string | null;
    onSelectRuleCode: (code: string | null) => void;
}

export default function PltConsolidatedDeviations({
    kpis,
    selectedRuleCode,
    onSelectRuleCode,
}: PltConsolidatedDeviationsProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    if (!kpis) return null;

    const devs = kpis.top_deviations || [];
    if (devs.length === 0) return null;

    const displayed = isExpanded ? devs : devs.slice(0, 6);

    return (
        <AuditDeviationsPanel
            title="Reglas con más desviaciones"
            subtitle="Selecciona una regla para filtrar el detalle de incidencias."
            toggleActive={devs.length > 6 ? isExpanded : undefined}
            toggleLabel={
                devs.length > 6
                    ? isExpanded
                        ? 'Ver Top 6'
                        : `Ver todas (${devs.length})`
                    : undefined
            }
            onToggle={devs.length > 6 ? () => setIsExpanded((prev) => !prev) : undefined}
            actions={
                selectedRuleCode ? (
                    <button
                        type="button"
                        onClick={() => onSelectRuleCode(null)}
                        className="text-xs font-bold text-cyan-800 dark:text-cyan-300 hover:underline cursor-pointer rounded px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    >
                        Quitar filtro
                    </button>
                ) : undefined
            }
        >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {displayed.map((d: any, idx: number) => {
                    const isSelected = selectedRuleCode === d.code;
                    const sev = String(d.severity || '').toUpperCase();
                    const isAlert = sev === 'ALERTA';
                    const isVacio = sev === 'VACIO';
                    const pctVal = typeof d.percentage === 'number' ? d.percentage : parseFloat(d.percentage) || 0;

                    return (
                        <button
                            key={d.code || idx}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelectRuleCode(isSelected ? null : d.code)}
                            className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                                isSelected
                                    ? 'bg-cyan-500/15 border-cyan-600/60 dark:border-cyan-500/60 ring-1 ring-cyan-500/30'
                                    : 'bg-navy-900/70 border-navy-800 hover:border-cyan-500/50 hover:bg-navy-900'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-2 text-xs">
                                <div className="space-y-1.5 min-w-0 flex-1">
                                    <SeverityBadge severity={sev} />
                                    <p className="font-semibold text-slate-100 leading-snug break-words">{d.name}</p>
                                </div>
                                <div className="text-right font-mono shrink-0">
                                    <div className="font-bold text-slate-100">{(d.count || 0).toLocaleString()}</div>
                                    <div
                                        className={`font-bold ${
                                            isAlert
                                                ? 'text-rose-700 dark:text-rose-300'
                                                : isVacio
                                                ? 'text-sky-800 dark:text-sky-300'
                                                : 'text-amber-800 dark:text-amber-300'
                                        }`}
                                    >
                                        {pctVal.toFixed(1)}%
                                    </div>
                                </div>
                            </div>
                            <div className="w-full bg-navy-950 rounded-full h-1.5 mt-2.5 overflow-hidden border border-navy-800">
                                <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                        isAlert ? 'bg-rose-500' : isVacio ? 'bg-sky-500' : 'bg-amber-500'
                                    }`}
                                    style={{ width: `${Math.min(100, Math.max(4, pctVal))}%` }}
                                />
                            </div>
                        </button>
                    );
                })}
            </div>
        </AuditDeviationsPanel>
    );
}
