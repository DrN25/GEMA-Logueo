import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, AlertOctagon, AlertTriangle, CheckCircle2, Camera } from 'lucide-react';
import type { CorridaEnriquecida } from '../useLggState';
import type { ValidationAlert } from '../../../types/validation';
import { resolveLithologyStyleEntry } from '../../../utils/catalogData';
import {
  getRunAlerts,
  getRunPhotoKey,
  isBlockingSeverity,
  type RunPhotoInfo,
} from './interactiveHelpers';
import './interactive.css';

interface RunListDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  corridas: CorridaEnriquecida[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  alerts: ValidationAlert[];
  proyecto?: string;
  photosByKey: Record<string, RunPhotoInfo>;
}

type StatusFilter = 'ALL' | 'BLOCKING' | 'WARNING' | 'VALID';

export default function RunListDrawer({
  isOpen,
  onClose,
  corridas,
  selectedIndex,
  onSelect,
  alerts,
  proyecto,
  photosByKey,
}: RunListDrawerProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  const enrichedItems = useMemo(() => {
    return corridas.map((row, idx) => {
      const runAlerts = getRunAlerts(alerts, idx);
      const blocking = runAlerts.filter((a) => isBlockingSeverity(a.type)).length;
      const warnings = runAlerts.filter((a) => !isBlockingSeverity(a.type)).length;
      const photoKey = getRunPhotoKey(row, idx);
      const hasPhoto = Boolean(photosByKey[photoKey]);
      return { row, idx, blocking, warnings, hasPhoto };
    });
  }, [corridas, alerts, photosByKey]);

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
    return enrichedItems.filter(({ row, blocking, warnings }) => {
      if (statusFilter === 'BLOCKING' && blocking === 0) return false;
      if (statusFilter === 'WARNING' && (blocking > 0 || warnings === 0)) return false;
      if (statusFilter === 'VALID' && (blocking > 0 || warnings > 0)) return false;
      if (!q) return true;
      return (
        String(row.corrida).includes(q) ||
        String(row.de).includes(q) ||
        String(row.a).includes(q) ||
        String(row.lito1 || '').toLowerCase().includes(q) ||
        String(row.geologo || '').toLowerCase().includes(q)
      );
    });
  }, [enrichedItems, statusFilter, query]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-hidden={!isOpen}
      className={`lgg-drawer-backdrop fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex justify-end ${
        isOpen ? 'open' : ''
      }`}
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal={isOpen}
        aria-label="Lista de corridas del taladro"
        className={`lgg-drawer-panel w-full max-w-md h-full bg-navy-950 border-l border-navy-800 shadow-2xl flex flex-col ${
          isOpen ? 'open' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-navy-800 bg-navy-900">
          <div>
            <h3 className="text-sm font-black text-slate-100">Corridas del Sondaje</h3>
            <p className="text-xs text-slate-400">Seleccione una corrida para editar o revisar</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            tabIndex={isOpen ? 0 : -1}
            aria-label="Cerrar lista de corridas"
            className="p-1.5 rounded-lg border border-navy-700 text-slate-300 hover:bg-navy-800 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-3 border-b border-navy-800 space-y-2.5 bg-navy-900/50">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              tabIndex={isOpen ? 0 : -1}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por #, cota, litología o geólogo..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-navy-700 bg-navy-950 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ALL', label: `Todas (${counts.all})` },
                { id: 'BLOCKING', label: `Alertas (${counts.blocking})` },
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
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              No hay corridas que coincidan con el filtro.
            </p>
          ) : (
            filtered.map(({ row, idx, blocking, warnings, hasPhoto }) => {
              const active = idx === selectedIndex;
              const litoStyle = resolveLithologyStyleEntry(row.lito1, proyecto);
              const rmrText = row.rmr89Score === 'ERR' ? 'ERR' : String(row.rmr89Score);
              return (
                <button
                  key={`${row.id ?? 'new'}-${idx}`}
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
                      <span className="text-xs font-black text-slate-100 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-slate-300 tabular-nums">
                        {row.de !== undefined && row.de !== null && String(row.de) !== '' ? row.de : '—'} →{' '}
                        {row.a !== undefined && row.a !== null && String(row.a) !== '' ? row.a : '—'} m
                      </span>
                      {hasPhoto && (
                        <span title="Tiene fotografía adjunta" className="text-cyan-400">
                          <Camera size={12} />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-xs border border-slate-500 shrink-0"
                        style={{ backgroundColor: litoStyle?.bg || '#64748b' }}
                      />
                      <span className="font-bold text-slate-200 truncate">
                        {row.lito1 || 'Sin lito'}
                      </span>
                      <span className="text-slate-400">· RQD {row.rqd_pct}%</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded bg-navy-950 border border-navy-700 text-xs font-bold text-slate-200 tabular-nums">
                      RMR {rmrText}
                    </span>
                    {blocking > 0 ? (
                      <span title={`${blocking} alerta(s)`} className="text-red-500">
                        <AlertOctagon size={15} />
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
            })
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
}
