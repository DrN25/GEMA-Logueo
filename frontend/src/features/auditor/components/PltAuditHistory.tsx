import { BookOpen } from 'lucide-react';
import { AuditHistoryStrip } from '../ui/AuditHistoryStrip';
import { AuditButton } from '../ui/AuditPrimitives';

export interface PltAuditHistoryItem {
    audit_id: string;
    id?: string;
    archivo?: string;
    nombre_archivo?: string;
    fecha?: string;
    fecha_auditoria?: string;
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
    onOpenRules?: () => void;
}

export default function PltAuditHistory({
    history,
    selectedAuditId,
    onSelectAudit,
    onClearHistory,
    onOpenRules,
}: PltAuditHistoryProps) {
    return (
        <AuditHistoryStrip
            title="Historial de Revisiones PLT Regulares"
            selectedAuditId={selectedAuditId}
            onSelect={onSelectAudit}
            onClearAll={onClearHistory}
            emptyText="No hay revisiones PLT registradas todavía."
            items={history.map((a) => ({
                audit_id: a.audit_id || a.id || '',
                archivo: a.nombre_archivo || a.archivo || a.audit_id,
                fecha: a.fecha_auditoria || a.fecha || '',
                totalRegistros: a.total_registros,
                saludPct: a.integridad_global_pct,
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
