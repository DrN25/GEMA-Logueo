import { AuditHistoryStrip } from '../ui/AuditHistoryStrip';

export interface PltAuditHistoryItem {
    audit_id: string;
    nombre_archivo: string;
    fecha_auditoria: string;
    total_registros: number;
    integridad_global_pct: number;
    total_alertas: number;
    total_advertencias: number;
    total_vacios: number;
    has_report?: boolean;
}

interface PltAuditHistoryProps {
    history: PltAuditHistoryItem[];
    selectedAuditId: string;
    onSelectAudit: (auditId: string) => void;
    onClearHistory: () => void;
}

export default function PltAuditHistory({
    history,
    selectedAuditId,
    onSelectAudit,
    onClearHistory,
}: PltAuditHistoryProps) {
    return (
        <AuditHistoryStrip
            title="Historial de Revisiones PLT Regulares"
            selectedAuditId={selectedAuditId}
            onSelect={onSelectAudit}
            onClearAll={onClearHistory}
            emptyText="No hay revisiones PLT registradas todavía."
            items={history.map((a) => ({
                audit_id: a.audit_id,
                archivo: a.nombre_archivo,
                fecha: a.fecha_auditoria,
                totalRegistros: a.total_registros,
                saludPct: a.integridad_global_pct,
                totalAlertas: a.total_alertas,
            }))}
        />
    );
}
