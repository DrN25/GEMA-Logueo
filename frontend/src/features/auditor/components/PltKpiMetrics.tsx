import { Map, Layers, ShieldCheck, Check } from 'lucide-react';
import { KpiCard } from '../../../components/ui/KpiCard';
import { AuditCard } from '../ui/AuditPrimitives';

interface PltKpiMetricsProps {
    kpis: any;
    filterTipo: string;
    onFilterTipo: (tipo: string) => void;
    periodLabel?: string;
}

export default function PltKpiMetrics({
    kpis,
    filterTipo,
    onFilterTipo,
    periodLabel = 'Todas las campañas registradas',
}: PltKpiMetricsProps) {
    if (!kpis) return null;

    const totalRegs = kpis.total_registros_evaluados || 0;
    const conformes = kpis.registros_conformes || 0;
    const integridadPct = typeof kpis.integridad_global_pct === 'number' ? kpis.integridad_global_pct : 100.0;
    const totalAlertas = kpis.total_alertas || 0;
    const totalAdvertencias = kpis.total_advertencias || 0;
    const totalVacios = kpis.total_vacios || 0;
    const totalTaladros = kpis.total_taladros_evaluados || 0;

    const totalHallazgos = totalVacios + totalAdvertencias + totalAlertas;
    const hallazgosDenom = totalHallazgos || 1;
    const pctConformes = totalRegs > 0 ? ((conformes / totalRegs) * 100).toFixed(1) : '100.0';
    const pctVacios = totalHallazgos > 0 ? ((totalVacios / hallazgosDenom) * 100).toFixed(1) : '0.0';
    const pctAdvs = totalHallazgos > 0 ? ((totalAdvertencias / hallazgosDenom) * 100).toFixed(1) : '0.0';
    const pctAlertas = totalHallazgos > 0 ? ((totalAlertas / hallazgosDenom) * 100).toFixed(1) : '0.0';

    const filterHint = (active: boolean) =>
        active ? (
            <span className="inline-flex items-center gap-1">
                <Check size={11} aria-hidden="true" /> Filtro activo
            </span>
        ) : (
            'Clic para filtrar'
        );

    return (
        <div className="space-y-5">
            {/* F1: Métricas principales unificadas con Mapeo y DDH */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiCard
                    tone="cyan"
                    label="Taladros DDH"
                    value={totalTaladros.toLocaleString()}
                    subtitle={periodLabel}
                    accentValue
                    icon={<Map size={22} />}
                />

                <KpiCard
                    tone="sky"
                    label="Total ensayos PLT"
                    value={totalRegs.toLocaleString()}
                    subtitle={`${conformes.toLocaleString()} conformes (${pctConformes}%)`}
                    accentValue
                    icon={<Layers size={22} />}
                />

                <KpiCard
                    tone="emerald"
                    label="Integridad global"
                    value={`${integridadPct.toFixed(2)}%`}
                    subtitle="Consistencia de muestras"
                    accentValue
                    icon={<ShieldCheck size={22} />}
                />
            </div>

            {/* F2: Desglose de severidades en orden canónico OK → Vacíos → Advertencias → Alertas */}
            <AuditCard className="p-4 sm:p-5 space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-100 border-b border-navy-800 pb-2 flex flex-wrap items-center justify-between gap-2">
                    <span>Resumen de validación</span>
                    <span className="text-xs bg-navy-850 text-slate-300 px-2 py-0.5 rounded font-mono border border-navy-800">
                        {totalRegs.toLocaleString()} muestras · {totalHallazgos.toLocaleString()} hallazgos
                    </span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <KpiCard
                        tone="emerald"
                        layout="compact"
                        label="Conformes"
                        value={conformes.toLocaleString()}
                        subtitle={`de ${totalRegs.toLocaleString()} muestras`}
                        accentValue
                        headerRight={`${pctConformes}%`}
                    />
                    <KpiCard
                        tone="sky"
                        layout="compact"
                        label="Vacíos"
                        value={totalVacios.toLocaleString()}
                        accentValue
                        headerRight={`${pctVacios}%`}
                        subtitle={filterHint(filterTipo === 'VACIO')}
                        active={filterTipo === 'VACIO'}
                        onClick={() => onFilterTipo('VACIO')}
                    />
                    <KpiCard
                        tone="amber"
                        layout="compact"
                        label="Advertencias"
                        value={totalAdvertencias.toLocaleString()}
                        accentValue
                        headerRight={`${pctAdvs}%`}
                        subtitle={filterHint(filterTipo === 'ADVERTENCIA')}
                        active={filterTipo === 'ADVERTENCIA'}
                        onClick={() => onFilterTipo('ADVERTENCIA')}
                    />
                    <KpiCard
                        tone="rose"
                        layout="compact"
                        label="Alertas"
                        value={totalAlertas.toLocaleString()}
                        accentValue
                        headerRight={`${pctAlertas}%`}
                        subtitle={filterHint(filterTipo === 'ALERTA')}
                        active={filterTipo === 'ALERTA'}
                        onClick={() => onFilterTipo('ALERTA')}
                    />
                </div>
            </AuditCard>
        </div>
    );
}
