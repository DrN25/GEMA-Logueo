import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { ISRM_PALETTE, type PltRegularRow } from './pltApi';
import { GRID_HEADER_TONE, getLithologyCellStyle } from '../../components/common/grid/gridTheme';
import { getProjectBadgeClass } from '../../utils/projectScope';

export interface PltGlobalTableProps {
  items: PltRegularRow[];
  loading: boolean;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  onSort: (colKey: string) => void;
  onOpenTaladro: (taladro: string) => void;
  darkMode?: boolean;
  resetWidthsTrigger?: number;
  onWidthsCustomizedChange?: (customized: boolean) => void;
}

const ROW_HEIGHT_PX = 36;
const WIDTHS_STORAGE_KEY = 'gema_logueo_plt_global_col_widths_v2';

const DEFAULT_WIDTHS: Record<string, number> = {
  codigo_muestra: 148,
  taladro: 132,
  proyecto: 112,
  campana: 88,
  fecha: 100,
  nro_caja: 76,
  corrida: 122,
  from_m: 124,
  diametro: 82,
  tipo_ensayo: 80,
  litologia_1: 86,
  litologia_2: 86,
  litologia_3: 86,
  tipo_litologico: 132,
  d_mm: 80,
  long_muestra_mm: 80,
  ld_ratio: 72,
  val_long: 78,
  p_kn: 86,
  direccion_rotura: 84,
  tipo_fractura: 92,
  is_50: 94,
  factor_k: 82,
  ucs: 92,
  resistencia_isrm: 80,
  ejecutado_por: 98,
  observaciones: 200,
  accion: 90,
};

function loadSavedWidths(): Record<string, number> {
  try {
    const raw = localStorage.getItem(WIDTHS_STORAGE_KEY);
    if (raw) return { ...DEFAULT_WIDTHS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { ...DEFAULT_WIDTHS };
}

interface GlobalColDef {
  id: string;
  sticky?: 'left' | 'right';
  headerTone: string;
  header: () => React.ReactNode;
  cell: (row: PltRegularRow) => React.ReactNode;
  getCellStyle?: (row: PltRegularRow) => { backgroundColor: string; color: string } | undefined;
}

export default function PltGlobalTable({
  items,
  loading,
  sortBy,
  sortDir,
  onSort,
  onOpenTaladro,
  darkMode = false,
  resetWidthsTrigger = 0,
  onWidthsCustomizedChange,
}: PltGlobalTableProps) {
  const [colWidths, setColWidths] = useState<Record<string, number>>(loadSavedWidths);
  const [selectedRowIdx, setSelectedRowIdx] = useState<number | null>(null);
  const [enableSticky, setEnableSticky] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(max-width: 767px)').matches;
  });
  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setEnableSticky(!e.matches);
    setEnableSticky(!mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (resetWidthsTrigger <= 0) return;
    setColWidths({ ...DEFAULT_WIDTHS });
    try {
      localStorage.removeItem(WIDTHS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [resetWidthsTrigger]);

  useEffect(() => {
    if (!onWidthsCustomizedChange) return;
    const isCustom = Object.keys(DEFAULT_WIDTHS).some((k) => colWidths[k] !== DEFAULT_WIDTHS[k]);
    onWidthsCustomizedChange(isCustom);
  }, [colWidths, onWidthsCustomizedChange]);

  useEffect(() => {
    setSelectedRowIdx((prev) => {
      if (prev === null) return null;
      if (items.length === 0) return null;
      return Math.min(prev, items.length - 1);
    });
  }, [items.length]);

  const startResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, colId: string) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startW = colWidths[colId] ?? 100;
      const handleEl = e.currentTarget;

      try {
        handleEl.setPointerCapture(e.pointerId);
      } catch {
        // noop
      }

      const colEl = document.getElementById(`plt-reg-global-col-${colId}`);
      const thEl = handleEl.closest('th') as HTMLElement | null;
      let nextWidth = startW;

      const onMove = (ev: PointerEvent) => {
        nextWidth = Math.max(56, Math.min(460, Math.round(startW + (ev.clientX - startX))));
        if (colEl) colEl.style.width = `${nextWidth}px`;
        if (thEl) {
          thEl.style.width = `${nextWidth}px`;
          thEl.style.minWidth = `${nextWidth}px`;
          thEl.style.maxWidth = `${nextWidth}px`;
        }
      };

      const onUp = (ev: PointerEvent) => {
        handleEl.removeEventListener('pointermove', onMove);
        handleEl.removeEventListener('pointerup', onUp);
        try {
          handleEl.releasePointerCapture(ev.pointerId);
        } catch {
          // noop
        }
        setColWidths((prev) => {
          const updated = { ...prev, [colId]: nextWidth };
          try {
            localStorage.setItem(WIDTHS_STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
      };

      handleEl.addEventListener('pointermove', onMove);
      handleEl.addEventListener('pointerup', onUp);
    },
    [colWidths]
  );

  const renderSort = useCallback(
    (colKey: string, label: string) => {
      const active = sortBy === colKey;
      const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown;
      return (
        <button
          type="button"
          onClick={() => onSort(colKey)}
          title={`Ordenar por ${label}`}
          className="inline-flex w-full items-center justify-center gap-1 text-center uppercase hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500 cursor-pointer"
        >
          <span className="whitespace-normal break-words text-center leading-tight">{label}</span>
          <Icon size={11} className={active ? 'shrink-0 text-cyan-400' : 'shrink-0 opacity-45'} />
        </button>
      );
    },
    [onSort, sortBy, sortDir]
  );

  const columns = useMemo<GlobalColDef[]>(() => {
    const stickyHeader = GRID_HEADER_TONE.sticky;
    const neutralHeader = GRID_HEADER_TONE.neutral;
    const indigoHeader = GRID_HEADER_TONE.indigo;
    const blueHeader = GRID_HEADER_TONE.blue;
    const purpleHeader = GRID_HEADER_TONE.purple;
    const amberHeader = GRID_HEADER_TONE.amber;
    const emeraldHeader = GRID_HEADER_TONE.emerald;

    return [
      {
        id: 'codigo_muestra',
        sticky: 'left',
        headerTone: stickyHeader,
        header: () => renderSort('codigo_muestra', 'Código Muestra'),
        cell: (r) => (
          <div className="truncate text-center font-mono font-black text-cyan-700 dark:text-cyan-400">
            {r.codigo_muestra || r.nro_muestra || '—'}
          </div>
        ),
      },
      {
        id: 'taladro',
        headerTone: neutralHeader,
        header: () => renderSort('taladro', 'Sondaje'),
        cell: (r) => (
          <div className="truncate text-center font-mono font-bold text-slate-100">
            {r.taladro || '—'}
          </div>
        ),
      },
      {
        id: 'proyecto',
        headerTone: indigoHeader,
        header: () => <span>Proyecto</span>,
        cell: (r) =>
          r.proyecto ? (
            <div className="text-center">
              <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${getProjectBadgeClass(r.proyecto)}`}>
                {r.proyecto}
              </span>
            </div>
          ) : (
            <div className="text-center text-slate-400">—</div>
          ),
      },
      {
        id: 'campana',
        headerTone: neutralHeader,
        header: () => renderSort('campana', 'Campaña'),
        cell: (r) => (
          <div className="text-center font-mono font-semibold text-slate-200">{r.campana ?? '—'}</div>
        ),
      },
      {
        id: 'fecha',
        headerTone: neutralHeader,
        header: () => renderSort('fecha', 'Fecha'),
        cell: (r) => <div className="text-center font-mono text-slate-300">{r.fecha || '—'}</div>,
      },
      {
        id: 'nro_caja',
        headerTone: neutralHeader,
        header: () => <span>Caja</span>,
        cell: (r) => (
          <div className="text-center font-mono text-slate-300">
            {r.nro_caja != null && String(r.nro_caja).trim() !== '' ? r.nro_caja : '—'}
          </div>
        ),
      },
      {
        id: 'corrida',
        headerTone: neutralHeader,
        header: () => <span>Corrida (m)</span>,
        cell: (r) => (
          <div className="text-center font-mono text-slate-300">
            {r.corrida_desde != null && r.corrida_hasta != null
              ? `${r.corrida_desde.toFixed(2)}–${r.corrida_hasta.toFixed(2)}`
              : '—'}
          </div>
        ),
      },
      {
        id: 'from_m',
        headerTone: indigoHeader,
        header: () => renderSort('from_m', 'From – To (m)'),
        cell: (r) => (
          <div className="text-center font-mono font-semibold text-sky-700 dark:text-sky-300">
            {r.from_m != null && r.to_m != null
              ? `${r.from_m.toFixed(2)}–${r.to_m.toFixed(2)}`
              : r.from_m != null
              ? r.from_m.toFixed(2)
              : '—'}
          </div>
        ),
      },
      {
        id: 'diametro',
        headerTone: neutralHeader,
        header: () => <span>Diámetro</span>,
        cell: (r) => <div className="text-center font-mono font-bold text-slate-200">{r.diametro || '—'}</div>,
      },
      {
        id: 'tipo_ensayo',
        headerTone: neutralHeader,
        header: () => <span>Ensayo</span>,
        cell: (r) => <div className="text-center font-mono text-slate-300">{r.tipo_ensayo || '—'}</div>,
      },
      {
        id: 'litologia_1',
        headerTone: purpleHeader,
        header: () => <span>Lito 1</span>,
        getCellStyle: (r) =>
          getLithologyCellStyle(r.litologia_1 || '', darkMode, {
            nullable: true,
            treatDashAsEmpty: true,
            proyecto: r.proyecto || undefined,
          }),
        cell: (r) => <div className="truncate text-center font-mono font-bold">{r.litologia_1 || '—'}</div>,
      },
      {
        id: 'litologia_2',
        headerTone: purpleHeader,
        header: () => <span>Lito 2</span>,
        getCellStyle: (r) =>
          getLithologyCellStyle(r.litologia_2 || '', darkMode, {
            nullable: true,
            treatDashAsEmpty: true,
            proyecto: r.proyecto || undefined,
          }),
        cell: (r) => <div className="truncate text-center font-mono font-bold">{r.litologia_2 || '—'}</div>,
      },
      {
        id: 'litologia_3',
        headerTone: purpleHeader,
        header: () => <span>Lito 3</span>,
        getCellStyle: (r) =>
          getLithologyCellStyle(r.litologia_3 || '', darkMode, {
            nullable: true,
            treatDashAsEmpty: true,
            proyecto: r.proyecto || undefined,
          }),
        cell: (r) => <div className="truncate text-center font-mono font-bold">{r.litologia_3 || '—'}</div>,
      },
      {
        id: 'tipo_litologico',
        headerTone: purpleHeader,
        header: () => <span>Tipo Litológico</span>,
        getCellStyle: (r) =>
          getLithologyCellStyle(r.tipo_litologico || '', darkMode, {
            nullable: true,
            proyecto: r.proyecto || undefined,
          }),
        cell: (r) => (
          <div className="truncate text-center text-[11px] font-bold">
            {r.tipo_litologico || '—'}
          </div>
        ),
      },
      {
        id: 'd_mm',
        headerTone: indigoHeader,
        header: () => renderSort('d_mm', 'D (mm)'),
        cell: (r) => (
          <div className="text-center font-mono tabular-nums text-slate-200">
            {typeof r.d_mm === 'number' ? r.d_mm.toFixed(1) : '—'}
          </div>
        ),
      },
      {
        id: 'long_muestra_mm',
        headerTone: indigoHeader,
        header: () => renderSort('long_muestra_mm', 'L (mm)'),
        cell: (r) => (
          <div className="text-center font-mono tabular-nums text-slate-200">
            {typeof r.long_muestra_mm === 'number' ? r.long_muestra_mm.toFixed(1) : '—'}
          </div>
        ),
      },
      {
        id: 'ld_ratio',
        headerTone: blueHeader,
        header: () => <span>L / D</span>,
        cell: (r) => (
          <div className="text-center font-mono tabular-nums text-slate-300">
            {typeof r.ld_ratio === 'number' ? r.ld_ratio.toFixed(2) : '—'}
          </div>
        ),
      },
      {
        id: 'val_long',
        headerTone: blueHeader,
        header: () => <span>L ≥ D</span>,
        cell: (r) => {
          const v = r.val_long;
          return (
            <div
              className={`text-center font-mono text-[11px] font-bold ${
                v === 'OK'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : v
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-400'
              }`}
            >
              {v || '—'}
            </div>
          );
        },
      },
      {
        id: 'p_kn',
        headerTone: amberHeader,
        header: () => renderSort('p_kn', 'P (kN)'),
        cell: (r) => {
          const num = typeof r.p_kn === 'number' ? r.p_kn : null;
          const cls =
            num !== null && num > 60
              ? 'text-rose-400 font-black'
              : num !== null && num > 55
              ? 'text-amber-400 font-black'
              : 'text-rose-500 dark:text-rose-300 font-bold';
          return (
            <div className={`text-center font-mono tabular-nums ${cls}`}>
              {num !== null ? num.toFixed(2) : '—'}
            </div>
          );
        },
      },
      {
        id: 'direccion_rotura',
        headerTone: amberHeader,
        header: () => <span>Dir. Rotura</span>,
        cell: (r) => (
          <div className="text-center font-mono font-semibold text-slate-200">{r.direccion_rotura || '—'}</div>
        ),
      },
      {
        id: 'tipo_fractura',
        headerTone: amberHeader,
        header: () => <span>Tipo Fractura</span>,
        cell: (r) => {
          const rot = String(r.tipo_fractura || '').trim().toUpperCase();
          if (!rot) return <div className="text-center text-slate-400">—</div>;
          const cls =
            rot === 'M'
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-400'
              : rot === 'E'
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-800 dark:text-amber-400'
              : 'bg-cyan-500/10 border-cyan-500/35 text-cyan-800 dark:text-cyan-300';
          return (
            <div className="text-center">
              <span className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-black ${cls}`}>
                {rot}
              </span>
            </div>
          );
        },
      },
      {
        id: 'is_50',
        headerTone: blueHeader,
        header: () => renderSort('is50_mpa', 'Is(50) MPa'),
        cell: (r) => (
          <div className="text-center font-mono font-bold tabular-nums text-sky-600 dark:text-sky-400">
            {typeof r.is_50 === 'number' ? r.is_50.toFixed(2) : '—'}
          </div>
        ),
      },
      {
        id: 'factor_k',
        headerTone: emeraldHeader,
        header: () => <span>Factor K</span>,
        cell: (r) => (
          <div className="text-center font-mono font-bold tabular-nums text-amber-600 dark:text-amber-300">
            {typeof r.factor_k === 'number' ? r.factor_k.toFixed(2) : '—'}
          </div>
        ),
      },
      {
        id: 'ucs',
        headerTone: emeraldHeader,
        header: () => renderSort('ucs_mpa', 'UCS MPa'),
        cell: (r) => (
          <div className="text-center font-mono font-black tabular-nums text-emerald-700 dark:text-emerald-400">
            {typeof r.ucs === 'number' ? r.ucs.toFixed(1) : '—'}
          </div>
        ),
      },
      {
        id: 'resistencia_isrm',
        headerTone: emeraldHeader,
        header: () => <span>ISRM</span>,
        cell: (r) => {
          const code = r.resistencia_isrm;
          const pal = code ? ISRM_PALETTE[code] || ISRM_PALETTE['Sin clase'] : null;
          return (
            <div className="text-center">
              {code && pal ? (
                <span className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] font-black ${pal.badge}`}>
                  {code}
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>
          );
        },
      },
      {
        id: 'ejecutado_por',
        headerTone: neutralHeader,
        header: () => <span>Ejecutado por</span>,
        cell: (r) => (
          <div className="truncate text-center font-semibold text-slate-200">{r.ejecutado_por || '—'}</div>
        ),
      },
      {
        id: 'observaciones',
        headerTone: neutralHeader,
        header: () => <span>Observaciones</span>,
        cell: (r) => (
          <div className="truncate text-left text-slate-300" title={r.observaciones || undefined}>
            {r.observaciones || '—'}
          </div>
        ),
      },
      {
        id: 'accion',
        sticky: 'right',
        headerTone: stickyHeader,
        header: () => <span>Acciones</span>,
        cell: (r) => {
          const target = r.taladro || '';
          return (
            <div className="flex items-center justify-center">
              <button
                type="button"
                disabled={!target}
                onClick={(e) => {
                  e.stopPropagation();
                  if (target) onOpenTaladro(target);
                }}
                title={target ? `Abrir sondaje ${target} en Registro` : 'Sin sondaje asignado'}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2 py-1 text-[11px] font-bold text-cyan-700 transition-colors hover:bg-cyan-500/20 disabled:opacity-35 dark:text-cyan-300 cursor-pointer"
              >
                <span>Abrir</span>
                <ExternalLink size={10} />
              </button>
            </div>
          );
        },
      },
    ];
  }, [darkMode, onOpenTaladro, renderSort]);

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT_PX,
    overscan: 14,
  });

  const totalWidth = useMemo(
    () => columns.reduce((acc, c) => acc + (colWidths[c.id] ?? 100), 0),
    [colWidths, columns]
  );

  const virtualRows = rowVirtualizer.getVirtualItems();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0;
  const paddingBottom =
    virtualRows.length > 0
      ? rowVirtualizer.getTotalSize() - virtualRows[virtualRows.length - 1].end
      : 0;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-navy-800/80 bg-navy-950 shadow-2xl">
      {loading && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-navy-950/45 backdrop-blur-[1px]"
        >
          <span className="inline-flex items-center gap-2 rounded-xl border border-navy-800 bg-navy-900/95 px-4 py-2 text-xs font-bold text-slate-200 shadow-lg">
            <Loader2 size={15} className="animate-spin text-cyan-400" />
            <span>Consultando base de datos…</span>
          </span>
        </div>
      )}

      <div
        ref={parentRef}
        tabIndex={0}
        data-testid="plt-global-grid"
        className="relative min-h-[340px] lg:min-h-[240px] flex-1 overflow-auto focus:outline-none"
      >
        <table
          className="geotech-grid-table border-separate text-left text-xs"
          style={{
            borderSpacing: 0,
            tableLayout: 'fixed',
            width: `${totalWidth}px`,
            minWidth: '100%',
          }}
        >
          <colgroup>
            {columns.map((col) => {
              const w = colWidths[col.id] ?? 100;
              return (
                <col
                  key={col.id}
                  id={`plt-reg-global-col-${col.id}`}
                  style={{ width: `${w}px` }}
                />
              );
            })}
          </colgroup>

          <thead className="sticky top-0 z-30 select-none text-center text-xs font-bold uppercase tracking-wider">
            <tr>
              {columns.map((col) => {
                const w = colWidths[col.id] ?? 100;
                const isStickyLeft = enableSticky && col.sticky === 'left';
                const isStickyRight = enableSticky && col.sticky === 'right';
                const thStyle: React.CSSProperties = {
                  width: `${w}px`,
                  minWidth: `${w}px`,
                  maxWidth: `${w}px`,
                  position: 'sticky',
                  top: 0,
                  backgroundColor: 'rgb(var(--navy-900))',
                  zIndex: isStickyLeft || isStickyRight ? 40 : 25,
                  boxShadow: isStickyLeft
                    ? 'inset -1px 0 0 0 var(--grid-sticky-border), inset 0 -1px 0 0 var(--grid-sticky-border), 2px 0 6px -2px rgba(0, 0, 0, 0.35)'
                    : isStickyRight
                    ? 'inset 1px 0 0 0 var(--grid-sticky-border), inset 0 -1px 0 0 var(--grid-sticky-border), -2px 0 6px -2px rgba(0, 0, 0, 0.35)'
                    : 'inset -1px 0 0 0 var(--grid-cell-border), inset 0 -1px 0 0 var(--grid-sticky-border)',
                };
                if (isStickyLeft) thStyle.left = 0;
                if (isStickyRight) thStyle.right = 0;

                return (
                  <th
                    key={col.id}
                    style={thStyle}
                    className={`relative text-center align-middle ${col.headerTone}`}
                  >
                    <div className="flex min-h-[48px] items-center justify-center whitespace-normal break-words px-2 py-1.5 text-center leading-tight">
                      {col.header()}
                    </div>

                    {col.id !== 'accion' && (
                      <div
                        onPointerDown={(e) => startResize(e, col.id)}
                        className="absolute bottom-0 right-0 top-0 z-40 w-1.5 cursor-col-resize bg-navy-800/30 transition-colors hover:bg-cyan-500/60"
                        title="Arrastrar para ajustar ancho"
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {!loading && items.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-14 text-center text-xs font-semibold italic text-slate-400"
                >
                  No se encontraron ensayos PLT regulares para los filtros seleccionados.
                </td>
              </tr>
            ) : (
              <>
                {paddingTop > 0 && (
                  <tr aria-hidden="true" style={{ height: `${paddingTop}px` }}>
                    <td colSpan={columns.length} style={{ height: `${paddingTop}px`, padding: 0, border: 0 }} />
                  </tr>
                )}

                {virtualRows.map((vr) => {
                  const r = items[vr.index];
                  if (!r) return null;
                  const target = r.taladro || '';
                  const isSelected = selectedRowIdx === vr.index;

                  return (
                    <tr
                      key={r.id ?? vr.index}
                      data-row-index={vr.index}
                      onClick={() => setSelectedRowIdx(vr.index)}
                      onDoubleClick={() => target && onOpenTaladro(target)}
                      style={{ height: `${ROW_HEIGHT_PX}px` }}
                      className={`geotech-table-row group cursor-pointer font-medium text-slate-100 ${
                        isSelected ? 'geotech-row-selected' : ''
                      }`}
                    >
                      {columns.map((col) => {
                        const isStickyLeft = enableSticky && col.sticky === 'left';
                        const isStickyRight = enableSticky && col.sticky === 'right';
                        const isStickyAny = isStickyLeft || isStickyRight;
                        const customStyle = col.getCellStyle ? col.getCellStyle(r) : undefined;

                        const tdStyle: React.CSSProperties = {
                          boxShadow: isStickyLeft
                            ? 'inset -1px 0 0 0 var(--grid-sticky-border), inset 0 -1px 0 0 var(--grid-cell-border), 2px 0 6px -2px rgba(0, 0, 0, 0.25)'
                            : isStickyRight
                            ? 'inset 1px 0 0 0 var(--grid-sticky-border), inset 0 -1px 0 0 var(--grid-cell-border), -2px 0 6px -2px rgba(0, 0, 0, 0.25)'
                            : 'inset -1px 0 0 0 var(--grid-cell-border), inset 0 -1px 0 0 var(--grid-cell-border)',
                        };

                        if (isStickyLeft) {
                          tdStyle.position = 'sticky';
                          tdStyle.left = 0;
                          tdStyle.zIndex = 10;
                        } else if (isStickyRight) {
                          tdStyle.position = 'sticky';
                          tdStyle.right = 0;
                          tdStyle.zIndex = 10;
                        }

                        if (customStyle?.backgroundColor) {
                          tdStyle.background = customStyle.backgroundColor;
                        } else if (isStickyAny) {
                          tdStyle.background = isSelected
                            ? darkMode
                              ? 'rgb(15, 23, 42)'
                              : 'rgb(241, 245, 249)'
                            : 'rgb(var(--navy-950))';
                        } else if (isSelected) {
                          tdStyle.background = 'rgba(148, 163, 184, 0.08)';
                        }

                        if (customStyle?.color) {
                          tdStyle.color = customStyle.color;
                        }

                        return (
                          <td
                            key={col.id}
                            style={tdStyle}
                            className={`overflow-hidden px-2 py-1 align-middle text-xs ${
                              isStickyAny ? 'bg-navy-950' : ''
                            }`}
                          >
                            {col.cell(r)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}

                {paddingBottom > 0 && (
                  <tr aria-hidden="true" style={{ height: `${paddingBottom}px` }}>
                    <td colSpan={columns.length} style={{ height: `${paddingBottom}px`, padding: 0, border: 0 }} />
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
