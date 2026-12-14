import { Plus } from 'lucide-react';
import type { Corrida } from '../useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import { CorridaStructuresListCard, formatDepth2 } from '../../shared/interactive';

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
    <CorridaStructuresListCard
      title="Estructuras"
      ariaLabel="Estructuras en el tramo de la corrida"
      emptyText={`Sin registros en [${formatDepth2(corrida.de)} – ${formatDepth2(corrida.a)} m].`}
      matches={matches}
      highlightedDiscIdx={highlightedDiscIdx}
      className={className}
      actionLabel="Ver"
      actionTitle="Abrir esta estructura en la tabla LG EST"
      onSelectStructure={
        onOpenInEst ? (index) => onOpenInEst(index, corridaIndex, runLabel) : undefined
      }
      headerRight={
        onCreateInEst ? (
          <button
            type="button"
            onClick={() => onCreateInEst(corrida, corridaIndex, runLabel)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-500/15 border border-indigo-500/40 text-indigo-400 hover:bg-indigo-500/25 text-xs font-bold cursor-pointer transition-colors shrink-0"
            title="Registrar una estructura en LG EST dentro de este tramo"
          >
            <Plus size={12} />
            <span>LG EST</span>
          </button>
        ) : undefined
      }
    />
  );
}
