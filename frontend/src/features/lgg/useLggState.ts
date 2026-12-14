import { useState, useMemo, useCallback, useRef } from 'react';
import { calculateRowRmr } from '../../utils/formulaEngine';
import {
  applyLggCascadeOnCellChange,
  computeFrfFromLrf,
  resolveNextRunDe,
} from './lggUiHelpers';

export interface Corrida {
  id?: number;           // LogueoGeneralID (para UPSERT backend)
  corrida: number;
  de: number;
  a: number;
  rec_m: number;
  rqd_m: number;
  lrf_m: number;
  frf?: number;
  small_frag_m: number;
  lito1: string;
  lito2?: string;
  lito3?: string;
  resistencia: string;
  orientacion?: string;
  offset?: number;
  tipo_est1: string;
  tipo_est2?: string;
  frac_nat: number;
  frac_buz30: number;
  frac_buz60: number;
  frac_buz90: number;
  abertura: number;
  rugosidad: number;
  jrc10: number;
  intemperismo: string;
  relleno1: string;
  relleno2?: string;
  espesor: number;
  agua_obs: string;
  geologo?: string | null;
  campana?: string | null;
  comentarios?: string;
  photo_key?: string;
}

export interface CorridaEnriquecida extends Corrida {
  rmr76Score: number | 'ERR';
  rmr89Score: number | 'ERR';
  rmr76Class: string;
  rmr89Class: string;
  rec_pct: number;
  rqd_pct: number;
  isErr: boolean;
  originalIndex: number;
}

interface UseLggStateProps {
  corridas: Corrida[];
  onCorridasChange: (corridas: Corrida[]) => void;
  waterTableM: number;
  defaultTurno?: string;
  proyecto?: string;
  activeTaladroGeologo?: string;
  activeTaladroCampana?: string;
}

export function useLggState({
  corridas,
  onCorridasChange,
  waterTableM,
  defaultTurno = 'D',
  proyecto = '',
  activeTaladroGeologo = '',
  activeTaladroCampana = '',
}: UseLggStateProps) {
  // 1. Estados de Filtros Locales de Búsqueda
  const [filterLito, setFilterLito] = useState<string>('');
  const [filterResistencia, setFilterResistencia] = useState<string>('');
  const [filterRmrClass, setFilterRmrClass] = useState<string>('');
  const [filterGeotecnico, setFilterGeotecnico] = useState<string>('');

  const [appliedFilters, setAppliedFilters] = useState({
    lito: '',
    resistencia: '',
    rmrClass: '',
    geotecnico: ''
  });

  const handleApplyFilters = useCallback(() => {
    setAppliedFilters({
      lito: filterLito,
      resistencia: filterResistencia,
      rmrClass: filterRmrClass,
      geotecnico: filterGeotecnico
    });
  }, [filterLito, filterResistencia, filterRmrClass, filterGeotecnico]);

  const handleClearFilters = useCallback(() => {
    setFilterLito('');
    setFilterResistencia('');
    setFilterRmrClass('');
    setFilterGeotecnico('');
    setAppliedFilters({
      lito: '',
      resistencia: '',
      rmrClass: '',
      geotecnico: ''
    });
  }, []);

  // Cache persistente de resultados RMR por clave de cálculo
  const rmrCache = useRef<Map<string, CorridaEnriquecida>>(new Map());
  // Conservador de referencias estables para evitar re-renders innecesarios en React.memo
  const prevEnrichedRef = useRef<CorridaEnriquecida[]>([]);

  // 2. Lógica Reactiva de Cálculos Geomecánicos y RMR Enriquecido
  const corridasEnriquecidas = useMemo<CorridaEnriquecida[]>(() => {
    // Limpiar caché si crece desproporcionadamente
    if (rmrCache.current.size > corridas.length * 2) {
      rmrCache.current.clear();
    }

    const prevEnriched = prevEnrichedRef.current;

    const enriched = corridas.map((row, idx) => {
      const prev = prevEnriched[idx];

      // Verificación de igualdad superficial dinámica para conservar la misma referencia física
      // de la corrida si sus propiedades base no han mutado. Así React.memo saltará la fila.
      const isSameRow = prev &&
        prev.originalIndex === idx &&
        Object.keys(row).every(key => row[key as keyof Corrida] === prev[key as keyof Corrida]);

      if (isSameRow) {
        return prev; // Reutilización de referencia estricta en memoria
      }

      // Clave rápida de cálculo geomecánico que abarca todos los campos reactivos de la corrida
      const cacheKey = `${row.corrida}|${row.de}|${row.a}|${row.rec_m}|${row.rqd_m}|${row.lrf_m}|${row.frf}|${row.small_frag_m}|${row.lito1}|${row.lito2}|${row.lito3}|${row.resistencia}|${row.tipo_est1}|${row.tipo_est2}|${row.frac_nat}|${row.frac_buz30}|${row.frac_buz60}|${row.frac_buz90}|${row.abertura}|${row.rugosidad}|${row.jrc10}|${row.intemperismo}|${row.relleno1}|${row.relleno2}|${row.espesor}|${row.agua_obs}|${row.geologo}|${row.campana}|${row.comentarios}|${waterTableM}`;

      const cached = rmrCache.current.get(cacheKey);
      if (cached) {
        if (cached.originalIndex === idx) {
          return cached; // Reutilización de caché con índice idéntico
        }
        return { ...cached, originalIndex: idx }; // Copia ligera si cambió el índice
      }

      const rmrRes = calculateRowRmr(row, waterTableM);
      const isErr = !!rmrRes.error;

      let rmrClass89 = 'Muy Mala';
      if (!isErr && rmrRes.rmr_89 !== undefined) {
        rmrClass89 = rmrRes.rmr_89 >= 81 ? 'Muy Buena' :
          rmrRes.rmr_89 >= 61 ? 'Buena' :
            rmrRes.rmr_89 >= 41 ? 'Regular' :
              rmrRes.rmr_89 >= 21 ? 'Mala' : 'Muy Mala';
      }

      const frfVal = computeFrfFromLrf(row.lrf_m);

      const enrichedRow: CorridaEnriquecida = {
        ...row,
        frf: frfVal as unknown as number,
        rmr76Score: isErr || rmrRes.rmr_76 === undefined ? 'ERR' : rmrRes.rmr_76,
        rmr89Score: isErr || rmrRes.rmr_89 === undefined ? 'ERR' : rmrRes.rmr_89,
        rmr76Class: isErr ? 'ERROR' : rmrRes.class_76 || '',
        rmr89Class: isErr ? 'ERROR' : rmrClass89,
        rec_pct: isErr ? 0 : rmrRes.rec_pct || 0,
        rqd_pct: isErr ? 0 : rmrRes.rqd_pct || 0,
        isErr,
        originalIndex: idx
      };

      rmrCache.current.set(cacheKey, enrichedRow);
      return enrichedRow;
    });

    prevEnrichedRef.current = enriched;
    return enriched;
  }, [corridas, waterTableM]);

  // 3. Filtrar las corridas enriquecidas para mostrar en la grilla (preserva referencias estables)
  const filteredCorridas = useMemo(() => {
    return corridasEnriquecidas.filter((row) => {
      if (appliedFilters.lito) {
        const query = appliedFilters.lito.toUpperCase();
        const match = [row.lito1, row.lito2, row.lito3].some(l => l && l.toUpperCase().includes(query));
        if (!match) return false;
      }
      if (appliedFilters.resistencia) {
        if (row.resistencia !== appliedFilters.resistencia) return false;
      }
      if (appliedFilters.rmrClass) {
        if (row.rmr89Class !== appliedFilters.rmrClass) return false;
      }
      if (appliedFilters.geotecnico) {
        const query = appliedFilters.geotecnico.toLowerCase();
        const match = [row.geologo, row.comentarios].some(c => c && c.toLowerCase().includes(query));
        if (!match) return false;
      }
      return true;
    });
  }, [corridasEnriquecidas, appliedFilters]);

  // 4. KPIs Consolidados del Sondaje Activo (Dashboard)
  const kpiSummary = useMemo(() => {
    const totalCorridasKpi = corridas.length;
    const totalPerfKpi = corridas.reduce((acc, row) => acc + Math.max(0, (row.a - row.de)), 0);
    const firstDeKpi = corridas.length > 0 ? Math.min(...corridas.map(r => r.de)) : 0;
    const lastAKpi = corridas.length > 0 ? Math.max(...corridas.map(r => r.a)) : 0;

    let totalRec = 0;
    let totalRqd = 0;
    let validCount = 0;

    corridasEnriquecidas.forEach(r => {
      if (!r.isErr) {
        totalRec += r.rec_pct;
        totalRqd += r.rqd_pct;
        validCount++;
      }
    });

    const avgRecKpi = validCount > 0 ? parseFloat((totalRec / validCount).toFixed(1)) : 0.0;
    const avgRqdKpi = validCount > 0 ? parseFloat((totalRqd / validCount).toFixed(1)) : 0.0;

    return {
      totalCorridasKpi,
      totalPerfKpi,
      firstDeKpi,
      lastAKpi,
      avgRecKpi,
      avgRqdKpi
    };
  }, [corridas, corridasEnriquecidas]);

  // 5. Inserción de Nueva Fila de Corrida (Consecutiva)
  // Número interno: max existente + 1 (los históricos de GEMA pueden ser 24941+).
  const addCorridaRow = useCallback((): number => {
    const lastRow = corridas[corridas.length - 1];
    const newDe = resolveNextRunDe(lastRow);
    const maxCorrida = corridas.reduce((m, r) => Math.max(m, Number(r.corrida) || 0), 0);
    const defaultGeologo =
      String(lastRow?.geologo ?? '').trim() || String(activeTaladroGeologo ?? '').trim();
    const defaultCampana =
      String(lastRow?.campana ?? '').trim() || String(activeTaladroCampana ?? '').trim();
    const draftPhotoKey = `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const newRow: Corrida = {
      id: undefined,
      corrida: maxCorrida + 1,
      de: newDe as unknown as number,
      a: '' as unknown as number,
      rec_m: '' as unknown as number,
      rqd_m: '' as unknown as number,
      lrf_m: '' as unknown as number,
      frf: '' as unknown as number,
      small_frag_m: '' as unknown as number,
      lito1: '',
      lito2: '',
      lito3: '',
      resistencia: '',
      tipo_est1: '',
      tipo_est2: '',
      frac_nat: '' as unknown as number,
      frac_buz30: '' as unknown as number,
      frac_buz60: '' as unknown as number,
      frac_buz90: '' as unknown as number,
      abertura: '' as unknown as number,
      rugosidad: '' as unknown as number,
      jrc10: '' as unknown as number,
      intemperismo: '',
      relleno1: '',
      relleno2: '',
      espesor: '' as unknown as number,
      agua_obs: '',
      geologo: defaultGeologo || null,
      campana: defaultCampana || null,
      comentarios: '',
      photo_key: draftPhotoKey,
    };

    onCorridasChange([...corridas, newRow]);
    return corridas.length;
  }, [corridas, onCorridasChange, defaultTurno, activeTaladroGeologo, activeTaladroCampana]);

  // 6. Eliminación de Fila (NO reindexa: los números internos son estables para el UPSERT)
  const deleteCorridaRow = useCallback((index: number) => {
    const updated = corridas.filter((_, i) => i !== index);
    onCorridasChange(updated);
  }, [corridas, onCorridasChange]);

  // 7. Inserción/Clonación de Fila
  const insertCorridaRow = useCallback((index: number): number => {
    const original = corridas[index];
    if (!original) return index;

    const maxCorrida = corridas.reduce((m, r) => Math.max(m, Number(r.corrida) || 0), 0);
    const { orientacion: _o, offset: _off, photo_key: _pk, ...rest } = original;
    const clonedGeologo =
      String(original.geologo ?? '').trim() || String(activeTaladroGeologo ?? '').trim();
    const cloned: Corrida = {
      ...rest,
      id: undefined,
      corrida: maxCorrida + 1,
      de: resolveNextRunDe(original) as unknown as number,
      a: '' as unknown as number,
      geologo: clonedGeologo || null,
      photo_key: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    };

    const updated = [...corridas];
    updated.splice(index + 1, 0, cloned);
    onCorridasChange(updated);
    return index + 1;
  }, [corridas, onCorridasChange, activeTaladroGeologo]);

  // 8. Modificación de Celda con Cascadas SSOT (sin defaults ficticios ni clamping)
  const handleCellChange = useCallback((index: number, field: keyof Corrida, value: any) => {
    let nextValue = value;
    const numericFields: (keyof Corrida)[] = [
      'jrc10',
      'rugosidad',
      'de',
      'a',
      'rec_m',
      'rqd_m',
      'lrf_m',
      'small_frag_m',
      'frac_nat',
      'frac_buz30',
      'frac_buz60',
      'frac_buz90',
      'abertura',
      'espesor',
    ];
    if (numericFields.includes(field)) {
      if (value === '' || value === null || value === undefined) {
        nextValue = '';
      } else {
        const parsed = Number(String(value).trim());
        nextValue = Number.isFinite(parsed) ? parsed : String(value).trim();
      }
    } else if (field === 'geologo') {
      const cleaned = String(value ?? '').replace(/[\r\n]+/g, ' ').trim().toUpperCase().slice(0, 25);
      nextValue = cleaned === '' || cleaned === 'NONE' || cleaned === 'NULL' || cleaned === 'NAN' || cleaned === 'N/A' ? '' : cleaned;
    }
    const updated = applyLggCascadeOnCellChange(corridas, index, String(field), nextValue, proyecto);
    onCorridasChange(updated);
  }, [corridas, onCorridasChange, proyecto]);

  // Actualización atómica de múltiples campos de una corrida (cascadas interactivas sin cierres obsoletos)
  const patchCorridaRow = useCallback((index: number, patch: Partial<Corrida>) => {
    let nextRows = corridas;
    for (const [k, rawVal] of Object.entries(patch)) {
      const field = k as keyof Corrida;
      let nextValue: any = rawVal;
      const numericFields: (keyof Corrida)[] = [
        'jrc10', 'rugosidad', 'de', 'a', 'rec_m', 'rqd_m', 'lrf_m', 'small_frag_m',
        'frac_nat', 'frac_buz30', 'frac_buz60', 'frac_buz90', 'abertura', 'espesor',
      ];
      if (numericFields.includes(field)) {
        if (rawVal === '' || rawVal === null || rawVal === undefined) {
          nextValue = '';
        } else {
          const parsed = Number(String(rawVal).trim());
          nextValue = Number.isFinite(parsed) ? parsed : String(rawVal).trim();
        }
      } else if (field === 'geologo') {
        const cleaned = String(rawVal ?? '').replace(/[\r\n]+/g, ' ').trim().toUpperCase().slice(0, 25);
        nextValue = cleaned === '' || cleaned === 'NONE' || cleaned === 'NULL' || cleaned === 'NAN' || cleaned === 'N/A' ? '' : cleaned;
      }
      nextRows = applyLggCascadeOnCellChange(nextRows, index, String(field), nextValue, proyecto);
    }
    onCorridasChange(nextRows);
  }, [corridas, onCorridasChange, proyecto]);

  return {
    corridasEnriquecidas,
    filteredCorridas,
    kpiSummary,
    filterLito,
    setFilterLito,
    filterResistencia,
    setFilterResistencia,
    filterRmrClass,
    setFilterRmrClass,
    filterGeotecnico,
    setFilterGeotecnico,
    appliedFilters,
    handleApplyFilters,
    handleClearFilters,
    addCorridaRow,
    deleteCorridaRow,
    insertCorridaRow,
    handleCellChange,
    patchCorridaRow,
  };
}