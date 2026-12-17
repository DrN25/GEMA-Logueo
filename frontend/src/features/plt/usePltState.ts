import { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import type { EnsayoPlt } from '../../types/taladro';
import { NOMINAL_DIAMETERS } from '../../utils/catalogData';
import {
  applyPltRowFormulas,
  parseNextSampleNumber,
  todayIsoDate,
  type ApplyPltFormulasOptions,
} from './pltFormulas';

interface UsePltStateProps {
  ensayos_plt: EnsayoPlt[];
  onEnsayosPltChange: (plts: EnsayoPlt[]) => void;
  corridas: any[];
  collar: any;
  selectedRowIndex: number | null;
  onSelectRow: (index: number | null) => void;
}

export function usePltState({
  ensayos_plt,
  onEnsayosPltChange,
  corridas,
  collar,
  selectedRowIndex,
  onSelectRow
}: UsePltStateProps) {
  const [activeSubTab, setActiveSubTab] = useState<'plt' | 'qaqc'>('plt');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const proyecto = collar?.proyecto || '';

  const buildFormulaOptionsForKeys = (keys: string[]): ApplyPltFormulasOptions => ({
    syncDiameterFromNominal: keys.includes('diametro_taladro_nominacion'),
    syncNominalFromDiameter: keys.includes('d_mm'),
    autoLinkCorrida: keys.includes('from_m') || keys.includes('to_m'),
    recomputeLithology:
      keys.includes('litologia_1') ||
      keys.includes('litologia_2') ||
      keys.includes('litologia_3'),
  });

  const handleCellChange = useCallback((rowIdx: number, key: keyof EnsayoPlt, value: any) => {
    const updated = [...ensayos_plt];
    const target = updated[rowIdx];
    if (!target) return;
    const row = { ...target } as any;

    const numericKeys = [
      'corrida_desde', 'corrida_hasta', 'from_m', 'to_m',
      'este_m', 'norte_m', 'elevacion_msnm', 'd_mm', 'p_instr_kn', 'factor_k'
    ];

    if (value === null || value === undefined || value === '') {
      value = '';
    } else if (numericKeys.includes(key as string)) {
      if (typeof value === 'string' && (value.trim() === '-' || value.endsWith('.'))) {
        // Preservar entrada parcial mientras el usuario escribe
      } else {
        const parsed = parseFloat(String(value).replace(',', '.'));
        if (!isNaN(parsed)) {
          value = parsed;
        } else {
          value = '';
        }
      }
    }

    row[key] = value;

    const computed = applyPltRowFormulas(
      row as EnsayoPlt,
      corridas,
      proyecto,
      buildFormulaOptionsForKeys([String(key)])
    );

    updated[rowIdx] = computed;
    onEnsayosPltChange(updated);
  }, [ensayos_plt, onEnsayosPltChange, corridas, proyecto]);

  const updateRowPatch = useCallback(
    (
      rowIdx: number,
      patch: Partial<EnsayoPlt>,
      explicitOptions?: ApplyPltFormulasOptions
    ) => {
      const updated = [...ensayos_plt];
      const target = updated[rowIdx];
      if (!target) return;

      const merged = { ...target, ...patch } as EnsayoPlt;
      const autoOpts = buildFormulaOptionsForKeys(Object.keys(patch));
      const mergedOpts: ApplyPltFormulasOptions = {
        ...autoOpts,
        ...explicitOptions,
      };
      updated[rowIdx] = applyPltRowFormulas(merged, corridas, proyecto, mergedOpts);
      onEnsayosPltChange(updated);
    },
    [ensayos_plt, onEnsayosPltChange, corridas, proyecto]
  );

  const applyBatchPatch = useCallback(
    (
      patch: Partial<EnsayoPlt>,
      explicitOptions?: ApplyPltFormulasOptions
    ) => {
      if (ensayos_plt.length === 0) return;
      const autoOpts = buildFormulaOptionsForKeys(Object.keys(patch));
      const mergedOpts: ApplyPltFormulasOptions = {
        ...autoOpts,
        ...explicitOptions,
      };
      const updated = ensayos_plt.map((r) =>
        applyPltRowFormulas({ ...r, ...patch } as EnsayoPlt, corridas, proyecto, mergedOpts)
      );
      onEnsayosPltChange(updated);
    },
    [ensayos_plt, onEnsayosPltChange, corridas, proyecto]
  );

  const reorderRows = useCallback(
    (fromIdx: number, toIdx: number) => {
      if (
        fromIdx === toIdx ||
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= ensayos_plt.length ||
        toIdx >= ensayos_plt.length
      ) {
        return;
      }
      const next = [...ensayos_plt];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      const selectedRef =
        selectedRowIndex !== null ? ensayos_plt[selectedRowIndex] : null;
      onEnsayosPltChange(next);
      if (selectedRef) {
        const newIdx = next.indexOf(selectedRef);
        onSelectRow(newIdx >= 0 ? newIdx : toIdx);
      } else {
        onSelectRow(toIdx);
      }
    },
    [ensayos_plt, onEnsayosPltChange, selectedRowIndex, onSelectRow]
  );

  const addSpecimenFromCorrida = useCallback(
    (corrida?: any) => {
      const lastRow = ensayos_plt[ensayos_plt.length - 1];
      const nextSample = parseNextSampleNumber(ensayos_plt);
      const hasCoord = (v: any) => v !== undefined && v !== null && v !== '';

      const nominal =
        String(lastRow?.diametro_taladro_nominacion || collar?.diametro || '')
          .trim()
          .toUpperCase();
      const nominalD = nominal && NOMINAL_DIAMETERS[nominal] ? NOMINAL_DIAMETERS[nominal] : '';

      const fechaBase =
        lastRow?.fecha ||
        (collar?.fecha_registro ? String(collar.fecha_registro).slice(0, 10) : '') ||
        todayIsoDate();

      const corridaDe = corrida && typeof corrida.de === 'number' ? corrida.de : undefined;
      const corridaA = corrida && typeof corrida.a === 'number' ? corrida.a : undefined;
      const l1 = corrida?.lito1 ? String(corrida.lito1).trim().toUpperCase() : (lastRow?.litologia_1 || '');
      const l2 = corrida?.lito2 && corrida.lito2 !== '-1'
        ? String(corrida.lito2).trim().toUpperCase()
        : (lastRow?.litologia_2 || '');
      const l3 = corrida?.lito3 && corrida.lito3 !== '-1'
        ? String(corrida.lito3).trim().toUpperCase()
        : (lastRow?.litologia_3 || '');

      const draftRow: EnsayoPlt = {
        fecha: fechaBase,
        nro_muestra: nextSample,
        nro_caja: lastRow?.nro_caja ?? ('' as any),
        from_m: corridaDe !== undefined ? corridaDe : ('' as any),
        to_m: corridaA !== undefined ? parseFloat(Math.min(corridaA, (corridaDe ?? 0) + 0.15).toFixed(2)) : ('' as any),
        verif_corrida: '',
        long_de_corrida_m: '' as any,
        este_m: hasCoord(lastRow?.este_m)
          ? lastRow!.este_m
          : hasCoord(collar?.collar_este)
          ? collar.collar_este
          : ('' as any),
        norte_m: hasCoord(lastRow?.norte_m)
          ? lastRow!.norte_m
          : hasCoord(collar?.collar_norte)
          ? collar.collar_norte
          : ('' as any),
        elevacion_msnm: hasCoord(lastRow?.elevacion_msnm)
          ? lastRow!.elevacion_msnm
          : hasCoord(collar?.collar_cota)
          ? collar.collar_cota
          : ('' as any),
        long_de_muestra_mm: '' as any,
        tipo_de_ensayo: lastRow?.tipo_de_ensayo || '',
        diametro_taladro_nominacion: nominal,
        litologia_1: l1,
        litologia_2: l2,
        litologia_3: l3,
        tipo_litologico: '',
        d_mm: (lastRow?.d_mm || nominalD || '') as any,
        verif_de_longitud: '',
        p_instr_kn: '' as any,
        tipo_rotura_code: '',
        direccion_rotura_code: '',
        ejecutadoPor: lastRow?.ejecutadoPor || '',
        is_mpa: '' as any,
        fact_corr: '' as any,
        is_50_mpa: '' as any,
        factor_k: '' as any,
        ucs: '' as any,
        isrm_indice_r: '',
        observaciones: '',
        corrida_desde: corridaDe !== undefined ? corridaDe : lastRow?.corrida_desde,
        corrida_hasta: corridaA !== undefined ? corridaA : lastRow?.corrida_hasta,
      };

      const computed = applyPltRowFormulas(draftRow, corridas, proyecto, {
        recomputeLithology: Boolean(l1),
      });

      const updated = [...ensayos_plt, computed];
      onEnsayosPltChange(updated);
      onSelectRow(updated.length - 1);
    },
    [ensayos_plt, onEnsayosPltChange, onSelectRow, corridas, collar, proyecto]
  );

  const addRow = useCallback(() => {
    addSpecimenFromCorrida(undefined);
  }, [addSpecimenFromCorrida]);

  const deleteRow = useCallback((rowIdx: number) => {
    const updated = ensayos_plt.filter((_, idx) => idx !== rowIdx);
    onEnsayosPltChange(updated);
    if (selectedRowIndex === rowIdx) {
      onSelectRow(updated.length > 0 ? 0 : null);
    } else if (selectedRowIndex !== null && selectedRowIndex > rowIdx) {
      onSelectRow(selectedRowIndex - 1);
    }
  }, [ensayos_plt, onEnsayosPltChange, selectedRowIndex, onSelectRow]);

  const duplicateRow = useCallback((rowIdx: number) => {
    const target = ensayos_plt[rowIdx];
    if (!target) return;
    const cloned: EnsayoPlt = {
      ...target,
      id: undefined,
      nro_muestra: target.nro_muestra ? `${target.nro_muestra}_copia` : `M${(ensayos_plt.length + 1).toString().padStart(2, '0')}`
    };
    const updated = [...ensayos_plt];
    updated.splice(rowIdx + 1, 0, cloned);
    onEnsayosPltChange(updated);
    onSelectRow(rowIdx + 1);
  }, [ensayos_plt, onEnsayosPltChange, onSelectRow]);

  const handleExportExcel = useCallback(() => {
    try {
      const yearNow = String(new Date().getFullYear());
      const campaignVal = collar?.campana
        ? String(collar.campana).match(/\d{4}/)?.[0] || collar?.name?.match(/\d+/)?.[0] || yearNow
        : collar?.name?.match(/\d+/)?.[0] || yearNow;
      const exportRows = ensayos_plt.map((plt) => {
        return {
          'Campaña': campaignVal,
          'Fecha': plt.fecha,
          'Taladro': collar?.name || '',
          'Nro Muestra': plt.nro_muestra,
          'Nro Caja': plt.nro_caja,
          'Corrida Desde (m)': plt.corrida_desde || 0,
          'Corrida Hasta (m)': plt.corrida_hasta || 0,
          'From': plt.from_m,
          'To': plt.to_m,
          'Verif. corrida': plt.verif_corrida,
          'Long. de Corrida (m)': plt.long_de_corrida_m,
          'Este (m)': plt.este_m,
          'Norte (m)': plt.norte_m,
          'Elevación (msnm)': plt.elevacion_msnm,
          'Long. de Muestra (mm)': plt.long_de_muestra_mm,
          'Tipo de Ensayo': plt.tipo_de_ensayo,
          'Diametro de Taladro': plt.diametro_taladro_nominacion,
          'Litologia 1': plt.litologia_1 || '',
          'Litologia 2': plt.litologia_2 || '',
          'Litologia 3': plt.litologia_3 || '',
          'Tipo litológico': plt.tipo_litologico || '',
          'D (mm)': plt.d_mm,
          'Verif. de longitud': plt.verif_de_longitud,
          'P instr (kN)': plt.p_instr_kn,
          'Tipo de Rotura': plt.tipo_rotura_code,
          'Dirección de rotura': plt.direccion_rotura_code,
          'Ejecutado por': plt.ejecutadoPor,
          'Is (Mpa)': plt.is_mpa,
          'Fact. Corr': plt.fact_corr,
          'Is(50) (Mpa)': plt.is_50_mpa,
          'Factor K': plt.factor_k || '',
          'UCS': plt.ucs,
          'ISRM Indice R': plt.isrm_indice_r,
          'Observaciones': plt.observaciones || ''
        };
      });

      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'ENSAYO PLT');
      XLSX.writeFile(wb, `${collar?.name || 'TALADRO'}_Ensayos_PLT.xlsx`);
    } catch (err) {
      console.error(err);
      alert('Error al exportar los datos a Excel.');
    }
  }, [ensayos_plt, collar]);

  return {
    activeSubTab,
    setActiveSubTab,
    isImportModalOpen,
    setIsImportModalOpen,
    selectedRowIndex,
    setSelectedRowIndex: onSelectRow,
    handleCellChange,
    updateRowPatch,
    applyBatchPatch,
    reorderRows,
    addRow,
    addSpecimenFromCorrida,
    deleteRow,
    duplicateRow,
    handleExportExcel
  };
}
