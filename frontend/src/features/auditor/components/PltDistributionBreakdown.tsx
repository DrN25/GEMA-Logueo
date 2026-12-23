import { Calendar, BarChart3 } from 'lucide-react';
import { AuditDistributionGrid, type DistributionPanelConfig } from '../ui/AuditDistributionGrid';

interface PltDistributionBreakdownProps {
    kpis: any;
    filterCampania: string;
    onFilterCampania: (camp: string) => void;
    filterTaladro: string;
    onFilterTaladro: (taladro: string) => void;
}

const fmtPct = (n: any) => (typeof n === 'number' && Number.isFinite(n) ? `${n.toFixed(1)}%` : '0.0%');

export default function PltDistributionBreakdown({
    kpis,
    filterCampania,
    onFilterCampania,
    filterTaladro,
    onFilterTaladro,
}: PltDistributionBreakdownProps) {
    if (!kpis) return null;

    const panels: DistributionPanelConfig<any>[] = [
        {
            id: 'campania',
            title: 'Por campaña',
            icon: <Calendar size={14} aria-hidden="true" />,
            rows: kpis.distribucion_campania || [],
            getRowKey: (row) => String(row.campania),
            activeKey: filterCampania,
            onRowSelect: (key) => onFilterCampania(key),
            onClearFilter: () => onFilterCampania(filterCampania),
            emptyText: 'Sin datos por campaña.',
            columns: [
                { key: 'campania', label: 'Campaña', render: (r) => <span className="font-bold text-slate-100">{r.campania}</span> },
                { key: 'n', label: 'Muestras', align: 'center', render: (r) => (r.registros ?? 0).toLocaleString() },
                { key: 'alertas', label: 'Alertas', align: 'center', render: (r) => <span className="font-bold text-rose-700 dark:text-rose-300">{r.alertas ?? 0}</span> },
                { key: 'vacios', label: 'Vacíos', align: 'center', render: (r) => <span className="font-bold text-sky-800 dark:text-sky-300">{r.vacios ?? 0}</span> },
                { key: 'calidad', label: 'Calidad', align: 'right', render: (r) => <span className="font-bold text-emerald-800 dark:text-emerald-300">{fmtPct(r.calidad_pct)}</span> },
            ],
        },
        {
            id: 'taladros',
            title: 'Top 5 taladros con más desviaciones',
            icon: <BarChart3 size={14} aria-hidden="true" />,
            rows: kpis.worst_drillholes || [],
            getRowKey: (row) => String(row.taladro),
            activeKey: filterTaladro,
            onRowSelect: (key) => onFilterTaladro(key),
            onClearFilter: () => onFilterTaladro(filterTaladro),
            emptyText: 'Sin taladros con desviaciones.',
            columns: [
                { key: 'taladro', label: 'Taladro (DDH)', render: (r) => <span className="font-bold text-slate-100">{r.taladro}</span> },
                { key: 'n', label: 'Muestras', align: 'center', render: (r) => (r.total_muestras ?? 0).toLocaleString() },
                { key: 'alertas', label: 'Alertas', align: 'center', render: (r) => <span className="font-bold text-rose-700 dark:text-rose-300">{r.alertas ?? 0}</span> },
                { key: 'vacios', label: 'Vacíos', align: 'center', render: (r) => <span className="font-bold text-sky-800 dark:text-sky-300">{r.vacios ?? 0}</span> },
                { key: 'salud', label: 'Salud', align: 'right', render: (r) => <span className="font-bold text-cyan-800 dark:text-cyan-300">{fmtPct(r.salud_pct)}</span> },
            ],
        },
    ];

    return <AuditDistributionGrid panels={panels} />;
}
