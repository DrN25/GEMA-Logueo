import { useState, useMemo, useCallback, useRef } from 'react';
import type { Discontinuidad, Corrida } from './structuralColumns';
import {
  findMatchingLggRunByDepth,
  normalizeEstStrengthOrKeep,
  syncStructuralRowOnDepthChange,
} from './estUiHelpers';

interface UseStructuralStateProps {
  discontinuidades: Discontinuidad[];
  corridas: Corrida[];
  onDiscontinuidadesChange: (discontinuidades: Discontinuidad[]) => void;
  geologo: string;
  onSelectRow: (index: number | null) => void;
}

const EDITABLE_COLS: (keyof Discontinuidad)[] = [
  'profundidad', 'tipo_estructura', 'alfa', 'beta', 'dip', 'azimuth', 'forma', 'rugosidad',
  'jrc10', 'abertura', 'weathering', 'espesor', 'relleno1', 'relleno2',
  'dureza_pared', 'agua', 'geotecnico', 'comentario'
];

export function useStructuralState({
  discontinuidades,
  corridas,
  onDiscontinuidadesChange,
  geologo,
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
    } else if (field === 'dureza_pared') {
      updated[index] = {
        ...updated[index],
        dureza_pared: normalizeEstStrengthOrKeep(value),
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
  }, [discontinuidades, corridas, onDiscontinuidadesChange]);

  // --- Agregar Nueva Fila ---
  const addDiscontinuidadRow = useCallback(() => {
    const lastRow = discontinuidades[discontinuidades.length - 1];
    const newId = lastRow ? lastRow.id + 1 : 1;
    let initialDepth: number | string = '';

    if (lastRow && lastRow.profundidad !== undefined && lastRow.profundidad !== null && String(lastRow.profundidad).trim() !== '') {
      initialDepth = lastRow.profundidad;
    } else if (corridas.length > 0) {
      initialDepth = corridas[0].de;
    }

    const numericDepth = typeof initialDepth === 'number' ? initialDepth : Number(initialDepth);
    const matchingCorrida =
      initialDepth !== '' && Number.isFinite(numericDepth) && numericDepth >= 0
        ? findMatchingLggRunByDepth(numericDepth, corridas)
        : null;

    const newRow: Discontinuidad = {
      id: newId,
      de: matchingCorrida ? matchingCorrida.de : '',
      a: matchingCorrida ? matchingCorrida.a : '',
      profundidad: initialDepth,
      litologia: matchingCorrida ? String(matchingCorrida.lito1 || '') : '',
      lito1: matchingCorrida ? String(matchingCorrida.lito1 || '') : '',
      lito2: matchingCorrida ? String(matchingCorrida.lito2 ?? '') : '',
      lito3: matchingCorrida ? String(matchingCorrida.lito3 ?? '') : '',
      tipo_estructura: "-1",
      alfa: -1,
      beta: -1,
      dip: '',
      azimuth: '',
      forma: -1,
      rugosidad: -1,
      jrc10: -1,
      abertura: -1,
      weathering: "-1",
      espesor: -1,
      relleno1: "-1",
      relleno2: "-1",
      dureza_pared: matchingCorrida ? normalizeEstStrengthOrKeep(matchingCorrida.resistencia) : '',
      agua: "-1",
      geotecnico: "",
      comentario: "",
      corrida: matchingCorrida ? matchingCorrida.corrida : ''
    };

    onDiscontinuidadesChange([...discontinuidades, newRow]);
    onSelectRow(discontinuidades.length);
  }, [discontinuidades, corridas, geologo, onDiscontinuidadesChange, onSelectRow]);

  // --- Insertar Fila (Clonación y Reindexación) ---
  const insertDiscontinuidadRow = useCallback((index: number) => {
    const prevRow = discontinuidades[index];
    if (!prevRow) return;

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
      profundidad: prevRow.profundidad,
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

    const reindexed = updated.map((item, idx) => ({
      ...item,
      id: idx + 1
    }));

    onDiscontinuidadesChange(reindexed);
  }, [discontinuidades, onDiscontinuidadesChange]);

  // --- Eliminar Fila ---
  const deleteRow = useCallback((index: number) => {
    const updated = discontinuidades
      .filter((_, i) => i !== index)
      .map((row, i) => ({ ...row, id: i + 1 }));
    onDiscontinuidadesChange(updated);
    onSelectRow(updated.length > 0 ? 0 : null);
  }, [discontinuidades, onDiscontinuidadesChange, onSelectRow]);

  // --- Teclado / Navegación ---
  const handleKeyDown = useCallback((
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIndex: number,
    colName: keyof Discontinuidad
  ) => {
    const colIndex = EDITABLE_COLS.indexOf(colName);
    if (colIndex === -1) return;

    let targetRow = rowIndex;
    let targetColIndex = colIndex;

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      targetRow = Math.max(0, rowIndex - 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      targetRow = Math.min(discontinuidades.length - 1, rowIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      const target = e.target as HTMLInputElement;
      if (e.currentTarget.tagName === 'SELECT' || target.selectionStart === 0) {
        e.preventDefault();
        targetColIndex = Math.max(0, colIndex - 1);
      } else {
        return;
      }
    } else if (e.key === 'ArrowRight') {
      const target = e.target as HTMLInputElement;
      if (e.currentTarget.tagName === 'SELECT' || target.selectionEnd === target.value.length) {
        e.preventDefault();
        targetColIndex = Math.min(EDITABLE_COLS.length - 1, colIndex + 1);
      } else {
        return;
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (colIndex === EDITABLE_COLS.length - 1) {
        addDiscontinuidadRow();
        setTimeout(() => {
          const nextElement = document.getElementById(`struct-cell-${EDITABLE_COLS[0]}-${discontinuidades.length}`);
          if (nextElement) {
            nextElement.focus();
          }
        }, 100);
        return;
      } else {
        targetColIndex = colIndex + 1;
      }
    } else {
      return;
    }

    const nextColKey = EDITABLE_COLS[targetColIndex];
    const nextElementId = `struct-cell-${nextColKey}-${targetRow}`;
    onSelectRow(targetRow);

    setTimeout(() => {
      const element = document.getElementById(nextElementId) as HTMLInputElement | HTMLSelectElement;
      if (element) {
        element.focus();
        if (element.tagName === 'INPUT') {
          (element as HTMLInputElement).select();
        }
      }
    }, 10);
  }, [discontinuidades.length, addDiscontinuidadRow, onSelectRow]);

  return {
    filteredDiscontinuidades,
    filterTipoEst,
    setFilterTipoEst,
    filterWeathering,
    setFilterWeathering,
    handleApplyFilters,
    handleClearFilters,
    handleCellChange,
    addDiscontinuidadRow,
    insertDiscontinuidadRow,
    deleteRow,
    handleKeyDown
  };
}