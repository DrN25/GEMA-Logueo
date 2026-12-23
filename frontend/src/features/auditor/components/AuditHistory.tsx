import { BookOpen } from 'lucide-react';
import { AuditHistoryStrip } from '../ui/AuditHistoryStrip';
import { AuditButton } from '../ui/AuditPrimitives';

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
    onOpenRules?: () => void;
}

export default function AuditHistory({
    history,
    selectedAuditId,
    onSelectAudit,
    onOpenRules,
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
            actions={
                onOpenRules ? (
                    <AuditButton variant="outline" size="sm" onClick={onOpenRules}>
                        <BookOpen size={13} aria-hidden="true" />
                        <span>Catálogo de reglas</span>
                    </AuditButton>
                ) : undefined
            }
        />
    );
}
