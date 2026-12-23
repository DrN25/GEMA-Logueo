import { Layers, ShieldCheck, AlertTriangle, AlertOctagon, HelpCircle, Check } from 'lucide-react';
import { KpiCard } from '../../../components/ui/KpiCard';

interface PltKpiMetricsProps {
    kpis: any;
    filterTipo: string;
    onFilterTipo: (tipo: string) => void;
}

export default function PltKpiMetrics({
    kpis,
    filterTipo,
    onFilterTipo
}: PltKpiMetricsProps) {
    if (!kpis) return null;

    const totalRegs = kpis.total_registros_evaluados || 0;
    const conformes = kpis.registros_conformes || 0;
    const integridadPct = kpis.integridad_global_pct || 100.0;
    const totalAlertas = kpis.total_alertas || 0;
    const totalAdvertencias = kpis.total_advertencias || 0;
    const totalVacios = kpis.total_vacios || 0;
    const totalTaladros = kpis.total_taladros_evaluados || 0;

    return (
        <div className="space-y-4">
            {/* Fila Principal de Tarjetas KPI */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                <KpiCard
                    tone="cyan"
                    layout="stack"
                    label="Taladros DDH"
                    value={totalTaladros.toLocaleString()}
                    subtitle="Sondajes evaluados"
                    icon={<Layers size={15} />}
                />

                <KpiCard
                    tone="sky"
                    layout="stack"
                    label="Ensayos PLT"
                    value={totalRegs.toLocaleString()}
                    subtitle={
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            {conformes.toLocaleString()} conformes ({totalRegs > 0 ? (conformes / totalRegs * 100).toFixed(1) : 100}%)
                        </span>
                    }
                    icon={<Layers size={15} />}
                />

                <KpiCard
                    tone="emerald"
                    layout="stack"
                    label="Salud Geomecánica"
                    value={`${integridadPct.toFixed(2)}%`}
                    subtitle="Índice de consistencia"
                    accentValue
                    icon={<ShieldCheck size={15} />}
                />

                <KpiCard
                    tone="rose"
                    layout="stack"
                    label="Alertas (Críticas)"
                    value={totalAlertas.toLocaleString()}
                    accentValue
                    active={filterTipo === 'ALERTA'}
                    onClick={() => onFilterTipo(filterTipo === 'ALERTA' ? '' : 'ALERTA')}
                    subtitle={
                        <span className="gema-kpi-accent inline-flex items-center gap-1 font-semibold">
                            {filterTipo === 'ALERTA' ? (<><Check size={12} /><span>Filtro Activo</span></>) : 'Clic para filtrar'}
                        </span>
                    }
                    icon={<AlertOctagon size={15} />}
                />

                <KpiCard
                    tone="orange"
                    layout="stack"
                    label="Advertencias"
                    value={totalAdvertencias.toLocaleString()}
                    accentValue
                    active={filterTipo === 'ADVERTENCIA'}
                    onClick={() => onFilterTipo(filterTipo === 'ADVERTENCIA' ? '' : 'ADVERTENCIA')}
                    subtitle={
                        <span className="gema-kpi-accent inline-flex items-center gap-1 font-semibold">
                            {filterTipo === 'ADVERTENCIA' ? (<><Check size={12} /><span>Filtro Activo</span></>) : 'Clic para filtrar'}
                        </span>
                    }
                    icon={<AlertTriangle size={15} />}
                />

                <KpiCard
                    tone="yellow"
                    layout="stack"
                    label="Celdas Vacías"
                    value={totalVacios.toLocaleString()}
                    accentValue
                    active={filterTipo === 'VACIO'}
                    onClick={() => onFilterTipo(filterTipo === 'VACIO' ? '' : 'VACIO')}
                    subtitle={
                        <span className="gema-kpi-accent inline-flex items-center gap-1 font-semibold">
                            {filterTipo === 'VACIO' ? (<><Check size={12} /><span>Filtro Activo</span></>) : 'Clic para filtrar'}
                        </span>
                    }
                    icon={<HelpCircle size={15} />}
                />
            </div>
        </div>
    );
}
