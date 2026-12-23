import { AuditAnomaliesTable, type AnomalyColumn } from '../ui/AuditAnomaliesTable';
import { SeverityBadge } from '../ui/AuditPrimitives';

interface PltAnomaliesViewerProps {
    incidencias: any[];
    totalRecords: number;
    page: number;
    totalPages: number;
    onPageChange: (newPage: number) => void;
    filterSearch: string;
    onFilterSearch: (val: string) => void;
    isLoading?: boolean;
}

export default function PltAnomaliesViewer({
    incidencias,
    totalRecords,
    page,
    totalPages,
    onPageChange,
    filterSearch,
    onFilterSearch,
    isLoading = false,
}: PltAnomaliesViewerProps) {
    const columns: AnomalyColumn<any>[] = [
        { key: 'fila', label: 'Fila Excel', align: 'center', className: 'font-mono text-slate-300', render: (i) => `#${i.row_index}` },
        { key: 'sev', label: 'Gravedad', align: 'center', render: (i) => <SeverityBadge severity={i.severity} /> },
        { key: 'taladro', label: 'Taladro', render: (i) => <span className="font-bold text-slate-100 whitespace-nowrap">{i.taladro || '—'}</span> },
        { key: 'muestra', label: 'Muestra', render: (i) => <span className="font-mono font-semibold text-cyan-800 dark:text-cyan-300 whitespace-nowrap">{i.muestra || '—'}</span> },
        { key: 'camp', label: 'Campaña', align: 'center', className: 'font-mono text-slate-300', render: (i) => i.campana || '—' },
        { key: 'from', label: 'From (m)', align: 'right', className: 'font-mono text-slate-200', render: (i) => (i.from_m !== null && i.from_m !== undefined ? i.from_m : '—') },
        { key: 'to', label: 'To (m)', align: 'right', className: 'font-mono text-slate-200', render: (i) => (i.to_m !== null && i.to_m !== undefined ? i.to_m : '—') },
        { key: 'col', label: 'Columna', className: 'font-mono font-semibold text-cyan-800 dark:text-cyan-300', render: (i) => i.columna || '—' },
        { key: 'msg', label: 'Observación', render: (i) => <span className="text-slate-200 leading-relaxed min-w-[220px] block">{i.message}</span> },
    ];

    return (
        <AuditAnomaliesTable
            title="Detalle de incidencias"
            rows={incidencias}
            totalRecords={totalRecords}
            columns={columns}
            getRowKey={(inc, idx) => `${inc.row_index}-${inc.columna}-${idx}`}
            searchValue={filterSearch}
            onSearchChange={onFilterSearch}
            searchPlaceholder="Buscar por taladro, columna o regla..."
            page={page}
            totalPages={totalPages}
            onPageChange={onPageChange}
            isLoading={isLoading}
        />
    );
}
