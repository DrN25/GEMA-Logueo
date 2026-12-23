import { AuditHistoryStrip } from '../ui/AuditHistoryStrip';

export interface AuditHistoryItem {
    audit_id: string;
    fecha: string;
    archivo: string;
    formato?: string;
    total_filas: number;
    total_vacios: number;
    total_advertencias: number;
    total_alertas: number;
}

interface AuditHistoryProps {
    history: AuditHistoryItem[];
    selectedAuditId: string;
    onSelectAudit: (auditId: string) => void;
}

export default function AuditHistory({
    history,
    selectedAuditId,
    onSelectAudit,
}: AuditHistoryProps) {
    return (
        <AuditHistoryStrip
            title="Historial de Revisiones DDH"
            selectedAuditId={selectedAuditId}
            onSelect={onSelectAudit}
            emptyText="No hay revisiones DDH registradas todavía."
            items={history.map((a) => ({
                audit_id: a.audit_id,
                archivo: a.archivo,
                fecha: a.fecha,
                badge: a.formato ? (a.formato === '2026' ? '2026' : 'Trad.') : undefined,
                totalRegistros: a.total_filas,
                totalAlertas: a.total_alertas,
            }))}
        />
    );
}
