import { useState, useMemo, useCallback, useRef } from 'react';
import type { Discontinuidad, Corrida } from './structuralColumns';
import {
  applyEstLithoCascadeOnRow,
  findMatchingLggRunByDepth,
  isNoDataValue,
  normalizeEstGeotecnico,
  normalizeEstStrengthOrKeep,
  suggestNextEstDepth,
  syncStructuralRowOnDepthChange,
} from './estUiHelpers';

interface UseStructuralStateProps {
  discontinuidades: Discontinuidad[];
  corridas: Corrida[];
  onDiscontinuidadesChange: (discontinuidades: Discontinuidad[]) => void;
  geologo: string;
  proyecto?: string;
  onSelectRow: (index: number | null) => void;
}

export function useStructuralState({
  discontinuidades,
  corridas,
  onDiscontinuidadesChange,
  geologo,
  proyecto,
  onSelectRow,
}: UseStructuralStateProps) {
  // --- Filtros ---
  const [filterTipoEst, setFilterTipoEst] = useState<string>('');
  const [filterWeathering, setFilterWeathering] = useState<string>('');
  const [appliedFilters, setAppliedFilters] = useState({
    tipoEst: '',
    weathering: ''
  });

  const handleApplyFilters = useCallback(() => {
    setAppliedFilters({
      tipoEst: filterTipoEst,
      weathering: filterWeathering
    });
  }, [filterTipoEst, filterWeathering]);

  const handleClearFilters = useCallback(() => {
    setFilterTipoEst('');
    setFilterWeathering('');
    setAppliedFilters({
      tipoEst: '',
      weathering: ''
    });
  }, []);

  // --- MAPEO Y ESTABILIZACIÓN EN MEMORIA DE DISCONTINUIDADES ---
  const prevMappedRef = useRef<{ disc: Discontinuidad; originalIndex: number }[]>([]);

  const mappedDiscontinuidades = useMemo(() => {
    const prevMapped = prevMappedRef.current;

    const mapped = discontinuidades.map((disc, originalIndex) => {
      const prev = prevMapped[originalIndex];

      // Verificación de consistencia referencial para conservar referencias estables de React.memo
      const isSameDisc = prev &&
        prev.originalIndex === originalIndex &&
        Object.keys(disc).every(key => disc[key as keyof Discontinuidad] === prev.disc[key as keyof Discontinuidad]);

      if (isSameDisc) {
        return prev; // Mantiene la misma referencia exacta
      }

      return { disc, originalIndex };
    });

    prevMappedRef.current = mapped;
    return mapped;
  }, [discontinuidades]);

  const filteredDiscontinuidades = useMemo(() => {
    return mappedDiscontinuidades.filter(({ disc }) => {
      if (appliedFilters.tipoEst && disc.tipo_estructura !== appliedFilters.tipoEst) {
        return false;
      }
      if (appliedFilters.weathering && disc.weathering !== appliedFilters.weathering) {
        return false;
      }
      return true;
    });
  }, [mappedDiscontinuidades, appliedFilters]);

  // --- Manipulación de Celdas ---
  const handleCellChange = useCallback((index: number, field: keyof Discontinuidad, value: any) => {
    const updated = [...discontinuidades];

    if (field === 'profundidad') {
      updated[index] = syncStructuralRowOnDepthChange(updated[index], value, corridas);
    } else if (field === 'lito1' || field === 'lito2' || field === 'lito3') {
      const nextLitoRow = applyEstLithoCascadeOnRow(updated[index], field, value, proyecto);
      if (field === 'lito1') {
        const l1Up = String(nextLitoRow.lito1 ?? '').trim().toUpperCase();
        const estUp = String(nextLitoRow.tipo_estructura ?? '').trim().toUpperCase();
        if (
          isNoDataValue(nextLitoRow.profundidad) &&
          estUp !== 'SE' &&
          l1Up !== 'OVD' &&
          l1Up !== 'QT'
        ) {
          nextLitoRow.profundidad = '';
        }
      }
      updated[index] = nextLitoRow;
    } else if (field === 'dureza_pared') {
      updated[index] = {
        ...updated[index],
        dureza_pared: normalizeEstStrengthOrKeep(value),
      };
    } else if (field === 'geotecnico') {
      updated[index] = {
        ...updated[index],
        geotecnico: normalizeEstGeotecnico(value),
      };
    } else {
      let validatedValue = value;
      const numericCols: (keyof Discontinuidad)[] = [
        'alfa',
        'beta',
        'dip',
        'azimuth',
        'jrc10',
        'rugosidad',
        'abertura',
        'espesor',
        'forma',
      ];
      if (numericCols.includes(field)) {
        if (value === '' || value === null || value === undefined) {
          validatedValue = '';
        } else {
          const rawStr = String(value).trim();
          if (rawStr === '-' || rawStr.endsWith('.')) {
            validatedValue = rawStr;
          } else {
            const parsed = Number(rawStr);
            validatedValue = Number.isFinite(parsed) ? parsed : rawStr;
          }
        }
      }

      updated[index] = { ...updated[index], [field]: validatedValue };
    }

    onDiscontinuidadesChange(updated);
  }, [discontinuidades, corridas, proyecto, onDiscontinuidadesChange]);

  const patchDiscontinuidadRow = useCallback(
    (index: number, patch: Partial<Discontinuidad>) => {
      const updated = [...discontinuidades];
      const current = updated[index];
      if (!current) return;

      let nextRow: Discontinuidad = { ...current };
      if ('profundidad' in patch) {
        nextRow = syncStructuralRowOnDepthChange(nextRow, patch.profundidad, corridas);
      }

      const numericCols: (keyof Discontinuidad)[] = [
        'alfa',
        'beta',
        'dip',
        'azimuth',
        'jrc10',
        'rugosidad',
        'abertura',
        'espesor',
        'forma',
      ];

      for (const [k, rawVal] of Object.entries(patch)) {
        const field = k as keyof Discontinuidad;
        if (field === 'profundidad') continue;
        if (field === 'lito1' || field === 'lito2' || field === 'lito3') {
          nextRow = applyEstLithoCascadeOnRow(nextRow, field, rawVal, proyecto);
        } else if (field === 'dureza_pared') {
          nextRow.dureza_pared = normalizeEstStrengthOrKeep(rawVal);
        } else if (field === 'geotecnico') {
          nextRow.geotecnico = normalizeEstGeotecnico(rawVal);
        } else if (numericCols.includes(field)) {
          if (rawVal === '' || rawVal === null || rawVal === undefined) {
            (nextRow as any)[field] = '';
          } else {
            const rawStr = String(rawVal).trim();
            if (rawStr === '-' || rawStr.endsWith('.')) {
              (nextRow as any)[field] = rawStr;
            } else {
              const parsed = Number(rawStr);
              (nextRow as any)[field] = Number.isFinite(parsed) ? parsed : rawStr;
            }
          }
        } else {
          (nextRow as any)[field] = rawVal;
        }
      }

      updated[index] = nextRow;
      onDiscontinuidadesChange(updated);
    },
    [discontinuidades, corridas, proyecto, onDiscontinuidadesChange]
  );

  // --- Agregar Nueva Fila ---
  const addDiscontinuidadRow = useCallback(
    (options?: { depth?: number | string; preset?: 'grid' | 'interactive' }): number => {
      const lastRow = discontinuidades[discontinuidades.length - 1];
      const newId = 0;
      let initialDepth: number | string = '';

      const isInteractive = options?.preset === 'interactive';
      if (options?.depth !== undefined) {
        initialDepth = options.depth;
      } else if (isInteractive) {
        initialDepth = suggestNextEstDepth(corridas, discontinuidades);
      } else if (
        lastRow &&
        lastRow.profundidad !== undefined &&
        lastRow.profundidad !== null &&
        String(lastRow.profundidad).trim() !== ''
      ) {
        initialDepth = lastRow.profundidad;
      } else if (corridas.length > 0) {
        initialDepth = corridas[0].de;
      }

      const numericDepth = typeof initialDepth === 'number' ? initialDepth : Number(initialDepth);
      const matchingCorrida =
        initialDepth !== '' && Number.isFinite(numericDepth) && numericDepth >= 0
          ? findMatchingLggRunByDepth(numericDepth, corridas)
          : null;

      let defaultGeo = '';
      if (isInteractive) {
        for (let i = discontinuidades.length - 1; i >= 0; i--) {
          const g = String(discontinuidades[i]?.geotecnico ?? '').trim().toUpperCase();
          if (g && g !== '-1') {
            defaultGeo = g.slice(0, 25);
            break;
          }
        }
        if (!defaultGeo) {
          const creator = String(geologo ?? '').trim().toUpperCase();
          if (creator && creator !== '-1') defaultGeo = creator.slice(0, 25);
        }
      }

      const newRow: Discontinuidad = {
        id: newId,
        de: matchingCorrida ? matchingCorrida.de : '',
        a: matchingCorrida ? matchingCorrida.a : '',
        profundidad: initialDepth,
        litologia: matchingCorrida ? String(matchingCorrida.lito1 || '') : '',
        lito1: matchingCorrida ? String(matchingCorrida.lito1 || '') : '',
        lito2: matchingCorrida ? String(matchingCorrida.lito2 ?? '') : '',
        lito3: matchingCorrida ? String(matchingCorrida.lito3 ?? '') : '',
        tipo_estructura: isInteractive ? '' : '-1',
        alfa: isInteractive ? ('' as any) : -1,
        beta: isInteractive ? ('' as any) : -1,
        dip: '',
        azimuth: '',
        forma: isInteractive ? ('' as any) : -1,
        rugosidad: isInteractive ? ('' as any) : -1,
        jrc10: isInteractive ? ('' as any) : -1,
        abertura: isInteractive ? ('' as any) : -1,
        weathering: isInteractive ? '' : '-1',
        espesor: isInteractive ? ('' as any) : -1,
        relleno1: isInteractive ? '' : '-1',
        relleno2: isInteractive ? '' : '-1',
        dureza_pared: matchingCorrida ? normalizeEstStrengthOrKeep(matchingCorrida.resistencia) : '',
        agua: isInteractive ? '' : '-1',
        geotecnico: defaultGeo,
        comentario: '',
        corrida: matchingCorrida ? matchingCorrida.corrida : '',
      };

      const targetIndex = discontinuidades.length;
      onDiscontinuidadesChange([...discontinuidades, newRow]);
      onSelectRow(targetIndex);
      return targetIndex;
    },
    [discontinuidades, corridas, geologo, onDiscontinuidadesChange, onSelectRow]
  );

  // --- Insertar Fila (Clonación estable sin reescribir IDs de BD) ---
  const insertDiscontinuidadRow = useCallback((index: number): number => {
    const prevRow = discontinuidades[index];
    if (!prevRow) return index;

    const newRow: Discontinuidad = {
      id: 0,
      de: prevRow.de,
      a: prevRow.a,
      corrida: prevRow.corrida,
      litologia: prevRow.litologia,
      lito1: prevRow.lito1 ?? prevRow.litologia,
      lito2: prevRow.lito2 ?? '',
      lito3: prevRow.lito3 ?? '',
      dureza_pared: prevRow.dureza_pared,
      geotecnico: prevRow.geotecnico,
      tipo_estructura: prevRow.tipo_estructura,
      weathering: prevRow.weathering,
      relleno1: prevRow.relleno1,
      relleno2: prevRow.relleno2,
      agua: prevRow.agua,
      forma: prevRow.forma,
      rugosidad: prevRow.rugosidad,
      profundidad: '' as any,
      alfa: '' as any,
      beta: '' as any,
      dip: '' as any,
      azimuth: '' as any,
      jrc10: '' as any,
      abertura: '' as any,
      espesor: '' as any,
      comentario: ""
    };

    const updated = [...discontinuidades];
    updated.splice(index + 1, 0, newRow);

    onDiscontinuidadesChange(updated);
    return index + 1;
  }, [discontinuidades, onDiscontinuidadesChange]);

  // --- Eliminar Fila (NO reindexa IDs de BD para preservar UPSERT) ---
  const deleteRow = useCallback((index: number) => {
    const updated = discontinuidades.filter((_, i) => i !== index);
    onDiscontinuidadesChange(updated);
    onSelectRow(updated.length > 0 ? Math.max(0, Math.min(updated.length - 1, index - 1)) : null);
  }, [discontinuidades, onDiscontinuidadesChange, onSelectRow]);

  return {
    filteredDiscontinuidades,
    filterTipoEst,
    setFilterTipoEst,
    filterWeathering,
    setFilterWeathering,
    handleApplyFilters,
    handleClearFilters,
    handleCellChange,
    patchDiscontinuidadRow,
    addDiscontinuidadRow,
    insertDiscontinuidadRow,
    deleteRow,
  };
}