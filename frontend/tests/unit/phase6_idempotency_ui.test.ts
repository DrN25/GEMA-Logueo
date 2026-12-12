import { describe, expect, it } from 'vitest';

import { computeTaladroHash } from '../../src/utils/hashUtils';
import { computeTaladroDiff } from '../../src/utils/diffUtils';
import { getStructuralColumns } from '../../src/features/structural/structuralColumns';
import { getPltColumns } from '../../src/features/plt/pltColumns';
import { NOMINAL_DIAMETERS } from '../../src/utils/catalogData';
import { computeFrfFromLrf } from '../../src/features/lgg/lggUiHelpers';

const buildBaseTaladro = () => ({
  name: 'FEGT26-IDEMP',
  proyecto: 'Ferrobamba',
  geologo: 'J.PEREZ',
  diametro: 'HQ3',
  inclinacion: -60,
  campana: '2026',
  fecha_registro: '2026-03-01',
  collar_este_proyectado: '' as any,
  collar_norte_proyectado: '' as any,
  collar_cota_proyectado: '' as any,
  prof_final_eoh_proyectada: '' as any,
  comentarios_proyectado: '',
  collar_este: 790000,
  collar_norte: 8440000,
  collar_cota: 4200,
  prof_final_eoh: 3,
  comentarios: '',
  turno: 'D',
  surveys: [{ depth: 0, dip: 60, azimuth: 120 }],
  corridas: [
    {
      corrida: 1,
      de: 0,
      a: 1.5,
      rec_m: 1.4,
      rqd_m: -1,
      lrf_m: 0,
      frf: 0,
      small_frag_m: 0.3,
      lito1: 'MZB',
      lito2: 'MZB',
      lito3: 'MZB_EQ',
      resistencia: 'R4',
      tipo_est1: 'JN',
      frac_nat: -1,
      frac_buz30: 0,
      frac_buz60: 0,
      frac_buz90: 0,
      abertura: 0,
      rugosidad: 6,
      jrc10: 10.5,
      intemperismo: 'SWD',
      relleno1: 'cwf',
      relleno2: '-1',
      espesor: 0,
      agua_obs: 'CDC',
      tipo_est2: '-1',
      comentarios: '',
    },
  ],
  discontinuidades: [
    {
      id: 1,
      de: 0,
      a: 1.5,
      profundidad: -1,
      litologia: 'MZB',
      lito1: 'MZB',
      lito2: 'MZB',
      lito3: 'MZB_EQ',
      tipo_estructura: 'JN',
      alfa: 45,
      beta: 120,
      dip: 42.57,
      azimuth: 210.35,
      forma: 3,
      rugosidad: 6,
      jrc10: 10.5,
      abertura: 0,
      weathering: 'SWD',
      espesor: 0,
      relleno1: 'cwf',
      relleno2: '-1',
      dureza_pared: 'R4',
      agua: 'CDC',
      geotecnico: 'TA',
      comentario: '',
      corrida: 1,
    },
  ],
  ensayos_plt: [
    {
      id: 1,
      fecha: '2026-03-01',
      nro_muestra: 'M01',
      nro_caja: 1,
      corrida_desde: 0,
      corrida_hasta: 1.5,
      from_m: 0.2,
      to_m: 0.35,
      verif_corrida: 'OK',
      long_de_corrida_m: 1.5,
      este_m: 790010,
      norte_m: 8440010,
      elevacion_msnm: 4205,
      long_de_muestra_mm: 150,
      tipo_de_ensayo: 'D',
      diametro_taladro_nominacion: 'HQ',
      d_mm: 63.5,
      verif_de_longitud: 'OK',
      p_instr_kn: 15,
      tipo_rotura_code: 'M',
      direccion_rotura_code: 'Pa',
      ejecutadoPor: 'CBA',
      is_mpa: 3.72,
      fact_corr: 1.11,
      is_50_mpa: 4.13,
      factor_k: 8.29,
      ucs: 34.24,
      isrm_indice_r: 'R3',
      observaciones: '',
      litologia_1: 'MZB',
      litologia_2: 'MZB',
      litologia_3: 'MZB_EQ',
      tipo_litologico: 'INTRUSIVOS',
    },
  ],
});

describe('Phase 6 Option A Idempotency UI Helpers', () => {
  it('produces distinct hashes for "", -1, and 0 while treating "1.5" equal to 1.5', () => {
    const tBlank = buildBaseTaladro();
    tBlank.corridas[0].rqd_m = '' as any;
    tBlank.inclinacion = '' as any;
    tBlank.discontinuidades[0].dip = '' as any;
    tBlank.ensayos_plt[0].p_instr_kn = '' as any;

    const tM1 = buildBaseTaladro();
    tM1.corridas[0].rqd_m = -1;
    tM1.inclinacion = -1;
    tM1.discontinuidades[0].dip = -1;
    tM1.ensayos_plt[0].p_instr_kn = -1;

    const tZero = buildBaseTaladro();
    tZero.corridas[0].rqd_m = 0;
    tZero.inclinacion = 0;
    tZero.discontinuidades[0].dip = 0;
    tZero.ensayos_plt[0].p_instr_kn = 0;

    expect(computeTaladroHash(tBlank)).not.toBe(computeTaladroHash(tM1));
    expect(computeTaladroHash(tM1)).not.toBe(computeTaladroHash(tZero));
    expect(computeTaladroHash(tBlank)).not.toBe(computeTaladroHash(tZero));

    const numStr = buildBaseTaladro();
    (numStr.corridas[0] as any).a = '1.50';
    (numStr.discontinuidades[0] as any).dip = '42.57';
    (numStr.ensayos_plt[0] as any).d_mm = '63.5';
    expect(computeTaladroHash(numStr)).toBe(computeTaladroHash(buildBaseTaladro()));
  });

  it('tracks small_frag_m, dip, azimuth and displays -1 (S/D) separately from (vacío) in diffUtils', () => {
    const before = buildBaseTaladro();
    const after = buildBaseTaladro();
    after.corridas[0].small_frag_m = -1;
    after.corridas[0].rqd_m = '' as any;
    after.discontinuidades[0].dip = 55.2;
    after.discontinuidades[0].azimuth = 300;
    before.inclinacion = -1;
    after.inclinacion = '' as any;

    const diff = computeTaladroDiff(before as any, after as any);
    expect(diff.totalFieldsChanged).toBe(5);
    expect(diff.corridas.fieldsChanged).toBe(2);
    expect(diff.discontinuidades.fieldsChanged).toBe(2);
    expect(diff.collar.changed).toBe(true);
    expect(diff.collar.changes[0].from).toBe('-1 (S/D)');
    expect(diff.collar.changes[0].to).toBe('(vacío)');

    // Isolated checks prove each new/updated column contributes to diff counts
    const onlySf = buildBaseTaladro();
    onlySf.corridas[0].small_frag_m = -1;
    expect(computeTaladroDiff(buildBaseTaladro() as any, onlySf as any).corridas.fieldsChanged).toBe(1);

    const onlyDipAz = buildBaseTaladro();
    onlyDipAz.discontinuidades[0].dip = 55.2;
    onlyDipAz.discontinuidades[0].azimuth = 300;
    expect(computeTaladroDiff(buildBaseTaladro() as any, onlyDipAz as any).discontinuidades.fieldsChanged).toBe(2);
  });

  it('exposes optional dip and azimuth columns as editable numeric columns in structuralColumns', () => {
    const cols = getStructuralColumns({
      handleCellChange: () => {},
      lito2Options: [],
      lito3Options: [],
      resistenciaOptions: [],
      relleno1Options: [],
      relleno2Options: [],
      aguaOptions: [],
      tipoEstOptions: [],
      intemperismoOptions: [],
      geotecnicoOptions: [],
      isDark: false,
      fieldSpecs: {},
      cellAlertsMap: new Map(),
    } as any);

    const dipCol = cols.find((c) => c.key === 'dip');
    const azCol = cols.find((c) => c.key === 'azimuth');
    expect(dipCol).toBeDefined();
    expect(azCol).toBeDefined();
    expect(dipCol?.type).toBe('number');
    expect(azCol?.type).toBe('number');
  });

  it('supports HQ3 PLT diameter and exact decimal FRF for 1.15m', () => {
    expect(NOMINAL_DIAMETERS.HQ3).toBe(61.1);
    const pltCols = getPltColumns({
      darkMode: false,
      collar: {},
      handleCellChange: () => {},
      deleteRow: () => {},
    });
    const diamCol = pltCols.find((c) => c.key === 'diametro_taladro_nominacion');
    expect(diamCol?.options).toContain('HQ3');
    expect(computeFrfFromLrf(1.15)).toBe(24);
  });
});
