import { describe, expect, it } from 'vitest';

import {
  calculateRowRmr,
  getFillingClass,
} from '../../src/utils/formulaEngine';
import { bandStatus, phTeoricoFn } from '../../src/features/rmr/useRmrState';

describe('Phase 4 RMR UI derivation, rounding & catalog fixes (04_01)', () => {
  const validLggRow = {
    corrida: 1,
    de: 0.0,
    a: 1.5,
    rec_m: 1.5,
    rqd_m: 0.35,
    lrf_m: 0.2,
    frac_nat: 3,
    lito1: 'MZB',
    resistencia: 'R4',
    tipo_est1: 'JN',
    abertura: 2.0,
    rugosidad: 4,
    relleno1: 'ca',
    espesor: 2.0,
    intemperismo: 'SWD',
    agua_obs: 'CDC',
  };

  it('fixes case-insensitive filling classification & removes silent fallback to 1 on unknown code (PEND.RMR.06)', () => {
    expect(getFillingClass('CA')).toBe(1);
    expect(getFillingClass('Calcita')).toBe(1);
    expect(getFillingClass('qz')).toBe(2);
    expect(getFillingClass('ep')).toBe(2);
    expect(getFillingClass('SIO')).toBe(2);
    expect(getFillingClass('cwf')).toBe(3);
    expect(getFillingClass('XYZ')).toBeNull();
    expect(getFillingClass('')).toBeNull();
    expect(getFillingClass('-1')).toBeNull();

    const resUnknown = calculateRowRmr({ ...validLggRow, relleno1: 'XYZ' });
    expect(resUnknown).toHaveProperty('error');
  });

  it('computes RMR76/89 cleanly matching half-up percentages, WTM=7 in 76, abertura=-1 zeroing & NF=80', () => {
    // TC.rmr_metricas.002: 0.60 / 1.60 = 37.5% -> 38% (rqd_score = 8)
    const r38 = calculateRowRmr({ ...validLggRow, a: 1.6, rec_m: 1.6, rqd_m: 0.6 });
    expect(r38.rqd_pct).toBe(38);
    expect(r38.scores?.rqd).toBe(8);

    // TC.rmr_juntas.009: abertura = -1 sets joint ratings to 0 while keeping base + water
    const resM1 = calculateRowRmr({ ...validLggRow, abertura: -1 });
    expect(resM1.error).toBeUndefined();
    expect(resM1.scores?.juntas_76).toBe(0);
    expect(resM1.scores?.juntas_89).toBe(0);
    expect(resM1.rmr_76).toBe(7 + 6 + 12 + 0 + 10);

    // Water table NF = 80m -> a = 76m gives DPH (10 in '89, 7 in '76); a = 97m WTM -> 7 in '76
    const resNf80 = calculateRowRmr({ ...validLggRow, de: 74.5, a: 76.0 }, 80.0);
    expect(resNf80.water_code).toBe('DPH');
    expect(resNf80.scores?.agua_76).toBe(7);
    expect(resNf80.scores?.agua_89).toBe(10);

    const resWtm = calculateRowRmr({ ...validLggRow, de: 96.0, a: 97.5 }, 97.0);
    expect(resWtm.water_code).toBe('WTM');
    expect(resWtm.scores?.agua_76).toBe(7);
    expect(resWtm.scores?.agua_89).toBe(7);
  });

  it('suspends ERR on invalid interval, physical inconsistency, or incomplete fields', () => {
    expect(calculateRowRmr({ ...validLggRow, a: 1.61 })).toHaveProperty('error');
    expect(calculateRowRmr({ ...validLggRow, rec_m: 1.6 })).toHaveProperty('error');
    expect(calculateRowRmr({ ...validLggRow, rec_m: 0.8, rqd_m: 1.0 })).toHaveProperty('error');
    expect(calculateRowRmr({ ...validLggRow, rqd_m: -1 })).toHaveProperty('error');
    expect(calculateRowRmr({ ...validLggRow, resistencia: '' })).toHaveProperty('error');
    expect(calculateRowRmr({ ...validLggRow, espesor: '' })).toHaveProperty('error');
  });

  it('treats -1 (S/I) as 0 contribution in geomechanical parameters without invalidating RMR (TC.rmr_juntas.009/.013)', () => {
    // Caso SE con abertura=-1, espesor=-1 y relleno1='-1': juntas=0 y RMR calcula normal
    const resSe = calculateRowRmr({
      ...validLggRow,
      tipo_est1: 'SE',
      frac_nat: 0,
      lrf_m: 0,
      abertura: -1,
      rugosidad: 2,
      espesor: -1,
      relleno1: '-1',
    });
    expect(resSe.error).toBeUndefined();
    expect(resSe.scores?.juntas_76).toBe(0);
    expect(resSe.scores?.juntas_89).toBe(0);

    // relleno1='-1' con espesor=0 aporta 0 (no fabrica 5/6)
    const resRelM1 = calculateRowRmr({ ...validLggRow, abertura: 0, espesor: 0, relleno1: '-1' });
    expect(resRelM1.error).toBeUndefined();
    expect(resRelM1.scores?.relleno_76).toBe(0);
    expect(resRelM1.scores?.relleno_89).toBe(0);

    // espesor=-1 con relleno mineral aporta 0 (no <= 5)
    const resEspM1 = calculateRowRmr({ ...validLggRow, relleno1: 'ca', espesor: -1 });
    expect(resEspM1.error).toBeUndefined();
    expect(resEspM1.scores?.relleno_76).toBe(0);
    expect(resEspM1.scores?.relleno_89).toBe(0);

    // resistencia='-1' y rugosidad=-1 aportan 0
    const resResRugM1 = calculateRowRmr({ ...validLggRow, resistencia: '-1', rugosidad: -1 });
    expect(resResRugM1.error).toBeUndefined();
    expect(resResRugM1.scores?.resistencia).toBe(0);
    expect(resResRugM1.scores?.rugosidad_76).toBe(0);
    expect(resResRugM1.scores?.rugosidad_89).toBe(0);
  });

  it('evaluates Bieniawski bandStatus and Priest & Hudson curve per §9 UI rules', () => {
    expect(bandStatus(80, 10)).toBe('sobre');
    expect(bandStatus(85, 200)).toBe('dentro');
    expect(bandStatus(10, 600)).toBe('bajo');
    expect(phTeoricoFn(0)).toBe(100);
    expect(phTeoricoFn(20)).toBeLessThan(45);
  });
});
