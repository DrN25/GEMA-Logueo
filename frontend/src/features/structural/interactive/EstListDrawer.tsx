import { useMemo, useState } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, CircleSlash } from 'lucide-react';
import type { ValidationAlert } from '../../../types/validation';
import { resolveLithologyStyleEntry } from '../../../utils/catalogData';
import RecordListDrawer from '../../shared/interactive/RecordListDrawer';
import {
  STRUCTURE_VISUAL_META,
  formatDepth2,
  getPredominantRunSeverity,
  partitionRunAlerts,
} from '../../shared/interactive/sharedInteractiveHelpers';
import type { Discontinuidad } from '../structuralColumns';
import { getEstAlerts } from './estInteractiveHelpers';

interface EstListDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  discontinuidades: Discontinuidad[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  alerts: ValidationAlert[];
  proyecto?: string;
}

type StatusFilter = 'ALL' | 'BLOCKING' | 'WARNING' | 'VALID';

export default function EstListDrawer({
  isOpen,
  onClose,
  discontinuidades,
  selectedIndex,
  onSelect,
  alerts,
  proyecto,
}: EstListDrawerProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const enrichedItems = useMemo(() => {
    return discontinuidades.map((row, idx) => {
      const estAlerts = getEstAlerts(alerts, idx);
      const { critical, warning, vacio } = partitionRunAlerts(estAlerts);
      const blocking = critical.length + vacio.length;
      const warnings = warning.length;
      const predominant = getPredominantRunSeverity(critical.length, vacio.length, warning.length);
      return { row, idx, blocking, warnings, predominant };
    });
  }, [discontinuidades, alerts]);

  const counts = useMemo(() => {
    let blocking = 0;
    let warning = 0;
    let valid = 0;
    enrichedItems.forEach((it) => {
      if (it.blocking > 0) blocking += 1;
      else if (it.warnings > 0) warning += 1;
      else valid += 1;
    });
    return { all: enrichedItems.length, blocking, warning, valid };
  }, [enrichedItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedItems.filter(({ row, idx, blocking, warnings }) => {
      if (statusFilter === 'BLOCKING' && blocking === 0) return false;
      if (statusFilter === 'WARNING' && (blocking > 0 || warnings === 0)) return false;
      if (statusFilter === 'VALID' && (blocking > 0 || warnings > 0)) return false;
      if (!q) return true;
      const lito = String(row.lito1 ?? row.litologia ?? '').toLowerCase();
      return (
        String(idx + 1).includes(q) ||
        String(row.profundidad ?? '').includes(q) ||
        String(row.tipo_estructura ?? '').toLowerCase().includes(q) ||
        lito.includes(q) ||
        String(row.corrida ?? '').includes(q) ||
        String(row.geotecnico ?? '').toLowerCase().includes(q)
      );
    });
  }, [enrichedItems, statusFilter, query]);

  return (
    <RecordListDrawer
      isOpen={isOpen}
      onClose={onClose}
      title="Estructuras del Sondaje"
      subtitle="Seleccione una discontinuidad para editar o revisar"
      ariaLabel="Lista de estructuras del taladro"
      closeAriaLabel="Cerrar lista de estructuras"
      query={query}
      onQueryChange={setQuery}
      searchPlaceholder="Buscar por #, profundidad, tipo, litología o geotécnico..."
      isEmpty={filtered.length === 0}
      emptyMessage="No hay estructuras que coincidan con el filtro."
      filters={
        <>
          {(
            [
              { id: 'ALL', label: `Todas (${counts.all})` },
              { id: 'BLOCKING', label: `Alertas/Vacío (${counts.blocking})` },
              { id: 'WARNING', label: `Advertencias (${counts.warning})` },
              { id: 'VALID', label: `Sin obs. (${counts.valid})` },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              tabIndex={isOpen ? 0 : -1}
              onClick={() => setStatusFilter(btn.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                statusFilter === btn.id
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                  : 'bg-navy-900 border-navy-700 text-slate-300 hover:bg-navy-800'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </>
      }
    >
      {filtered.map(({ row, idx, blocking, warnings, predominant }) => {
        const active = idx === selectedIndex;
        const litoCode = String(row.lito1 ?? row.litologia ?? '').trim();
        const litoStyle = resolveLithologyStyleEntry(litoCode, proyecto);
        const tipoCode = String(row.tipo_estructura ?? '').trim();
        const meta =
          STRUCTURE_VISUAL_META[tipoCode] ??
          STRUCTURE_VISUAL_META[tipoCode.toUpperCase()];
        const color = meta?.color || '#64748b';
        const depthText = formatDepth2(row.profundidad, '—');
        const alfaText =
          row.alfa !== undefined && row.alfa !== null && String(row.alfa) !== ''
            ? `${row.alfa}°`
            : '—';
        const betaText =
          row.beta !== undefined && row.beta !== null && String(row.beta) !== ''
            ? `${row.beta}°`
            : '—';

        return (
          <button
            key={`${row.id ?? 'est'}-${idx}`}
            type="button"
            tabIndex={isOpen ? 0 : -1}
            onClick={() => {
              onSelect(idx);
              onClose();
            }}
            className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
              active
                ? 'bg-cyan-500/15 border-cyan-500/60 shadow-sm'
                : 'bg-navy-900/50 border-navy-800 hover:border-navy-600 hover:bg-navy-900'
            }`}
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-100 tabular-nums">#{idx + 1}</span>
                <span className="text-xs font-mono font-bold text-slate-300 tabular-nums">
                  {depthText === '-1' ? 'S/I (-1)' : `${depthText} m`}
                </span>
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-black text-white"
                  style={{ backgroundColor: color }}
                >
                  {tipoCode || 'S/T'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-xs border border-slate-500 shrink-0"
                  style={{ backgroundColor: litoStyle?.bg || '#64748b' }}
                />
                <span className="font-bold text-slate-200 truncate">{litoCode || 'Sin lito'}</span>
                <span className="text-slate-400 font-mono tabular-nums">
                  · α {alfaText} / β {betaText}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {row.dureza_pared && row.dureza_pared !== '-1' && (
                <span className="px-2 py-0.5 rounded bg-navy-950 border border-navy-700 text-xs font-bold text-slate-200 tabular-nums">
                  {row.dureza_pared}
                </span>
              )}
              {predominant === 'CRITICA' ? (
                <span title={`${blocking} alerta(s)`} className="text-red-500">
                  <AlertOctagon size={15} />
                </span>
              ) : predominant === 'VACIO' ? (
                <span title={`${blocking} campo(s) vacío(s)`} className="text-violet-400">
                  <CircleSlash size={15} />
                </span>
              ) : warnings > 0 ? (
                <span title={`${warnings} advertencia(s)`} className="text-amber-500">
                  <AlertTriangle size={15} />
                </span>
              ) : (
                <span title="Sin observaciones" className="text-emerald-500">
                  <CheckCircle2 size={15} />
                </span>
              )}
            </div>
          </button>
        );
      })}
    </RecordListDrawer>
  );
}
