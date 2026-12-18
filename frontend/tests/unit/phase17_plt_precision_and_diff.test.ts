import { describe, it, expect } from 'vitest';
import { applyPltRowFormulas } from '../../src/features/plt/pltFormulas';
import { diffPltSection, PLT_REGULAR_SPECS } from '../../src/persistence/logueoSpecs';
import { computeTaladroDiff } from '../../src/utils/diffUtils';
import type { EnsayoPlt, Taladro } from '../../src/types/taladro';

function makeDbPltRow(idx: number): EnsayoPlt {
  const isMpa = Number((9.3003 + idx * 0.0111).toFixed(4));
  const factCorr = 1.0944;
  const is50 = Number((isMpa * factCorr).toFixed(4));
  const ucs = Number((is50 * 8.61).toFixed(3));
  return {
    id: 40000 + idx,
    fecha: '2020-10-05',
    nro_muestra: `M${String(idx + 1).padStart(2, '0')}`,
    nro_caja: idx + 1,
    corrida_desde: 15.3,
    corrida_hasta: 16.1,
    from_m: 15.75,
    to_m: 15.95,
    verif_corrida: 'OK',
    long_de_corrida_m: 0.805,
    este_m: 794187.9807,
    norte_m: 8440808.9759,
    elevacion_msnm: 4064.17,
    long_de_muestra_mm: 200.0,
    tipo_de_ensayo: 'D',
    diametro_taladro_nominacion: 'HQ',
    litologia_1: 'MZM',
    litologia_2: 'MZM',
    litologia_3: 'MZM_M',
    tipo_litologico: 'Intrusivas',
    d_mm: 61.1,
    verif_de_longitud: 'OK',
    p_instr_kn: 34.72,
    tipo_rotura_code: 'M',
    direccion_rotura_code: '',
    ejecutadoPor: 'JMH',
    is_mpa: isMpa,
    fact_corr: factCorr,
    is_50_mpa: is50,
    factor_k: 8.61,
    ucs,
    isrm_indice_r: 'R4',
    observaciones: 'MATRIZ',
  };
}

describe('Phase 17 — PLT surgical formula & 82-row diff isolation', () => {
  it('editing 1 unrelated PLT field in an 82-row drillhole produces exactly 1 edit (not 586)', () => {
    const corridas = [{ de: 15.3, a: 16.1, lito1: 'MZM', lito2: 'MZM', lito3: 'MZM_M' }];
    const baselineRows = Array.from({ length: 82 }, (_, i) => makeDbPltRow(i));

    const editedRows = baselineRows.map((row, idx) =>
      idx === 0
        ? applyPltRowFormulas(
            { ...row, observaciones: 'Observacion editada' },
            corridas,
            'Chalcobamba',
            { changedKeys: ['observaciones'] }
          )
        : row
    );

    expect(editedRows[0].is_mpa).toBe(9.3003);
    expect(editedRows[0].fact_corr).toBe(1.0944);
    expect(editedRows[0].is_50_mpa).toBe(10.1784);
    expect(editedRows[0].ucs).toBe(87.636);

    const beforeTal = { name: 'CHGT25-003', ensayos_plt: baselineRows } as Partial<Taladro>;
    const afterTal = { name: 'CHGT25-003', ensayos_plt: editedRows } as Partial<Taladro>;
    const diff = computeTaladroDiff(beforeTal, afterTal, { scope: 'plt' });

    expect(diff.totalFieldsChanged).toBe(1);
    expect(diff.ensayosPlt.modifiedRows).toBe(1);
    expect(diff.ensayosPlt.fieldsChanged).toBe(1);
    expect(diff.totalRowsAdded).toBe(0);
    expect(diff.totalRowsDeleted).toBe(0);
  });

  it('editing batch fecha across 82 rows with changedKeys only marks fecha changes (zero formula drift)', () => {
    const corridas = [{ de: 15.3, a: 16.1, lito1: 'MZM', lito2: 'MZM', lito3: 'MZM_M' }];
    const baselineRows = Array.from({ length: 82 }, (_, i) => makeDbPltRow(i));
    const editedRows = baselineRows.map((row) =>
      applyPltRowFormulas(
        { ...row, fecha: '2020-10-06' },
        corridas,
        'Chalcobamba',
        { changedKeys: ['fecha'] }
      )
    );

    const diff = diffPltSection(baselineRows, editedRows);
    expect(diff.modifiedRows).toBe(82);
    expect(diff.fieldsChanged).toBe(82);
    expect(diff.rowDeltas.every((rd) => rd.changes.length === 1 && rd.changes[0].key === 'fecha')).toBe(true);
  });

  it('deleting row #0 out of 82 uses stable id matching so modifiedRows stays 0', () => {
    const baselineRows = Array.from({ length: 82 }, (_, i) => makeDbPltRow(i));
    const afterDelete = baselineRows.slice(1);
    const diff = diffPltSection(baselineRows, afterDelete);

    expect(diff.deleted).toBe(1);
    expect(diff.added).toBe(0);
    expect(diff.modifiedRows).toBe(0);
    expect(diff.fieldsChanged).toBe(0);
  });

  it('unscoped display computation preserves 4-decimal DB values and NULL blanks', () => {
    const dbRow = makeDbPltRow(0);
    const preview = applyPltRowFormulas(dbRow, [], 'Chalcobamba');
    expect(preview.is_mpa).toBe(9.3003);
    expect(preview.fact_corr).toBe(1.0944);
    expect(preview.ucs).toBe(87.636);

    const nullRow: EnsayoPlt = {
      fecha: '',
      nro_muestra: 'M01',
      nro_caja: '' as any,
      corrida_desde: '' as any,
      corrida_hasta: '' as any,
      from_m: '' as any,
      to_m: '' as any,
      verif_corrida: '',
      long_de_corrida_m: '' as any,
      este_m: '' as any,
      norte_m: '' as any,
      elevacion_msnm: '' as any,
      long_de_muestra_mm: '' as any,
      tipo_de_ensayo: '',
      diametro_taladro_nominacion: '',
      litologia_1: '',
      litologia_2: '',
      litologia_3: '',
      tipo_litologico: '',
      d_mm: '' as any,
      verif_de_longitud: '',
      p_instr_kn: '' as any,
      tipo_rotura_code: '',
      direccion_rotura_code: '',
      ejecutadoPor: '',
      is_mpa: '' as any,
      fact_corr: '' as any,
      is_50_mpa: '' as any,
      factor_k: '' as any,
      ucs: '' as any,
      isrm_indice_r: '',
      observaciones: '',
    };
    const nullPreview = applyPltRowFormulas(nullRow, [], 'Chalcobamba');
    for (const spec of PLT_REGULAR_SPECS) {
      if (spec.key === 'nro_muestra') continue;
      expect((nullPreview as any)[spec.key]).toBe('');
    }
  });
});

