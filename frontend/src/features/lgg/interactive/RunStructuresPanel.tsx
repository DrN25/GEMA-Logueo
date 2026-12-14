import { ExternalLink, GitBranchPlus, Plus } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import { STRUCTURE_VISUAL_META, formatDepth2 } from './interactiveHelpers';

interface RunStructuresPanelProps {
  corrida: Corrida;
  corridaIndex: number;
  runLabel: string;
  matches: { disc: Discontinuidad; index: number }[];
  highlightedDiscIdx: number | null;
  className?: string;
  onOpenInEst?: (discIndex: number, fromCorridaIdx: number, corridaLabel: string) => void;
  onCreateInEst?: (corrida: Corrida, fromCorridaIdx: number, corridaLabel: string) => void;
}

/** Estructuras LG EST dentro del tramo [de, a] de la corrida activa, con salto directo a la tabla estructural. */
export default function RunStructuresPanel({
  corrida,
  corridaIndex,
  runLabel,
  matches,
  highlightedDiscIdx,
  className = '',
  onOpenInEst,
  onCreateInEst,
}: RunStructuresPanelProps) {
  return (
    <section
      aria-label="Estructuras en el tramo de la corrida"
      className={`lgg-subblock-surface rounded-xl border p-2.5 flex flex-col gap-2 min-h-0 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 shrink-0">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5 min-w-0">
          <GitBranchPlus size={14} className="text-indigo-400 shrink-0" />
          <span className="truncate">Estructuras</span>
          <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/35 text-indigo-400 tabular-nums shrink-0">
            {matches.length}
          </span>
        </h4>
        {onCreateInEst && (
          <button
            type="button"
            onClick={() => onCreateInEst(corrida, corridaIndex, runLabel)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-500/15 border border-indigo-500/40 text-indigo-400 hover:bg-indigo-500/25 text-xs font-bold cursor-pointer transition-colors shrink-0"
            title="Registrar una estructura en LG EST dentro de este tramo"
          >
            <Plus size={12} />
            <span>LG EST</span>
          </button>
        )}
      </div>

      {matches.length === 0 ? (
        <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-navy-800 p-3 text-center">
          <p className="text-xs text-slate-400">
            Sin registros en [{formatDepth2(corrida.de)} – {formatDepth2(corrida.a)} m].
          </p>
        </div>
      ) : (
        <div className="space-y-1.5 flex-1 min-h-0 max-h-64 xl:max-h-none overflow-y-auto pr-0.5">
          {matches.map(({ disc, index }) => {
            const tipo = String(disc.tipo_estructura || '').trim();
            const meta = STRUCTURE_VISUAL_META[tipo] ?? {
              color: '#94a3b8',
              short: !tipo || tipo === '-1' ? 'S/T' : tipo,
            };
            const isHighlighted = highlightedDiscIdx === index;
            return (
              <div
                key={`${disc.id ?? 'd'}-${index}`}
                className={`p-2 rounded-lg border flex items-center justify-between gap-2 text-xs transition-colors ${
                  isHighlighted ? 'border-cyan-500 bg-cyan-500/15' : 'lgg-input-surface border-navy-800'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="inline-block w-1.5 self-stretch rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                  />
                  <div className="min-w-0 tabular-nums">
                    <p className="font-black text-slate-100">
                      {meta.short}
                      <span className="ml-1.5 font-semibold text-slate-300">
                        {disc.profundidad !== undefined && disc.profundidad !== ''
                          ? `${formatDepth2(disc.profundidad)} m`
                          : '—'}
                      </span>
                    </p>
                    <p className="text-slate-400 truncate">
                      Dip {disc.dip ?? '—'}° · Az {disc.azimuth ?? '—'}°
                    </p>
                  </div>
                </div>

                {onOpenInEst && (
                  <button
                    type="button"
                    onClick={() => onOpenInEst(index, corridaIndex, runLabel)}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25 font-bold cursor-pointer transition-colors"
                    title="Abrir esta estructura en la tabla LG EST"
                  >
                    <span>Ver</span>
                    <ExternalLink size={11} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
