import type { ReactNode } from 'react';
import { CheckCircle2, ExternalLink, GitBranchPlus } from 'lucide-react';
import type { Discontinuidad } from '../../../types/taladro';
import { parseScalarState } from '../../../utils/numericCell';
import { STRUCTURE_VISUAL_META, formatDepth2 } from './sharedInteractiveHelpers';

export interface CorridaStructuresListItem {
  disc: Discontinuidad;
  index: number;
}

export interface CorridaStructuresListCardProps {
  title?: string;
  ariaLabel?: string;
  emptyText: string;
  matches: CorridaStructuresListItem[];
  highlightedDiscIdx: number | null;
  actionLabel?: string;
  actionTitle?: string;
  activeBadgeLabel?: string;
  headerRight?: ReactNode;
  showStructureNumber?: boolean;
  className?: string;
  listMaxHeightClass?: string;
  onSelectStructure?: (discIndex: number) => void;
}

function fmtAngleShort(raw: unknown): string {
  const st = parseScalarState(raw);
  if (st.status === 'VALID' && st.value !== null) return `${st.value}°`;
  if (st.status === 'NO_DATA') return 'S/I';
  return '—';
}

/** Tarjeta compartida para listar las discontinuidades dentro de una corrida LGG, con salto directo y resaltado de la estructura activa. */
export default function CorridaStructuresListCard({
  title = 'Estructuras',
  ariaLabel = 'Estructuras en el tramo de la corrida',
  emptyText,
  matches,
  highlightedDiscIdx,
  actionLabel = 'Ver',
  actionTitle = 'Abrir esta estructura',
  activeBadgeLabel,
  headerRight,
  showStructureNumber = false,
  className = '',
  listMaxHeightClass = 'max-h-64 xl:max-h-none',
  onSelectStructure,
}: CorridaStructuresListCardProps) {
  return (
    <section
      aria-label={ariaLabel}
      className={`lgg-subblock-surface w-full min-w-0 shrink-0 overflow-hidden rounded-xl border p-2.5 flex flex-col gap-2 min-h-0 ${className}`}
    >
      <div className="flex items-center justify-between gap-1.5 min-w-0 shrink-0">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5 min-w-0">
          <GitBranchPlus size={14} className="text-indigo-400 shrink-0" />
          <span className="truncate">{title}</span>
          <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/35 text-indigo-400 tabular-nums shrink-0">
            {matches.length}
          </span>
        </h4>
        {headerRight}
      </div>

      {matches.length === 0 ? (
        <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-navy-800 p-3 text-center">
          <p className="text-xs text-slate-400">{emptyText}</p>
        </div>
      ) : (
        <div className={`space-y-1.5 flex-1 min-h-0 min-w-0 ${listMaxHeightClass} overflow-y-auto pr-0.5`}>
          {matches.map(({ disc, index }) => {
            const tipo = String(disc.tipo_estructura || '').trim();
            const meta = STRUCTURE_VISUAL_META[tipo] ?? {
              color: '#94a3b8',
              label: tipo || 'Discontinuidad',
              short: !tipo || tipo === '-1' ? 'S/T' : tipo,
            };
            const isHighlighted = highlightedDiscIdx === index;
            const dipStr = fmtAngleShort(disc.dip);
            const azStr = fmtAngleShort(disc.azimuth);

            return (
              <div
                key={`${disc.id ?? 'd'}-${index}`}
                className={`p-1.5 px-2 rounded-lg border flex items-center justify-between gap-1.5 min-w-0 text-xs transition-colors ${
                  isHighlighted ? 'border-cyan-500 bg-cyan-500/15' : 'lgg-item-surface'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span
                    className="inline-block w-1.5 self-stretch rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                  />
                  <div className="min-w-0 flex-1 tabular-nums leading-tight">
                    <p className="font-black text-slate-100 truncate">
                      {showStructureNumber ? `#${index + 1} · ` : ''}
                      {meta.short}
                      <span className="ml-1.5 font-semibold text-slate-300">
                        {disc.profundidad !== undefined && disc.profundidad !== null && disc.profundidad !== ''
                          ? `${formatDepth2(disc.profundidad)} m`
                          : '—'}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      Dip {dipStr} · Az {azStr}
                    </p>
                  </div>
                </div>

                {isHighlighted && activeBadgeLabel ? (
                  <span className="lgg-computed-cyan shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[11px] font-black whitespace-nowrap">
                    <CheckCircle2 size={10} />
                    <span>{activeBadgeLabel}</span>
                  </span>
                ) : onSelectStructure ? (
                  <button
                    type="button"
                    onClick={() => onSelectStructure(index)}
                    className="lgg-btn-cyan shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
                    title={actionTitle}
                  >
                    <span>{actionLabel}</span>
                    <ExternalLink size={10} />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
