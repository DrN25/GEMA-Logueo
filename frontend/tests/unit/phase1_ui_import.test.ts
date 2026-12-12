import { describe, expect, it } from 'vitest';
import { getFieldSpec, resolveGridNumericCommit, stepToDecimals } from '../../src/utils/numericCell';
import {
  matchCorridaExactInterval,
  normalizeImportedLggRows,
  normalizeImportedStructuralRows,
} from '../../src/utils/excelImportNormalizer';

describe('Phase 1 UI Grid Commit Controller', () => {
  it('commits empty input as "" instead of 0 or -1 and rejects invalid commits preserving prior value', () => {
    const recSpec = getFieldSpec('lgg', 'rec_m')!;
    const rqdSpec = getFieldSpec('lgg', 'rqd_m')!;
    const fracSpec = getFieldSpec('lgg', 'frac_nat')!;

    expect(stepToDecimals('0.01')).toBe(2);
    expect(stepToDecimals('1')).toBe(0);

    // Clearing a cell must keep it empty '', never coerce to 0 or -1
    expect(resolveGridNumericCommit('', recSpec, 1.25)).toEqual({
      accepted: true,
      nextValue: '',
    });
    expect(resolveGridNumericCommit('   ', rqdSpec, 0.5)).toEqual({
      accepted: true,
      nextValue: '',
    });

    // -1 allowed on rqd_m, rejected on rec_m keeping previous value
    expect(resolveGridNumericCommit('-1', rqdSpec, 0.5)).toEqual({
      accepted: true,
      nextValue: -1,
    });
    expect(resolveGridNumericCommit('-1', recSpec, 1.25)).toMatchObject({
      accepted: false,
      nextValue: 1.25,
    });

    // Negatives (e.g. -2 or -0.0001) rejected and never converted to -1 or 0
    expect(resolveGridNumericCommit('-2', fracSpec, 5)).toMatchObject({
      accepted: false,
      nextValue: 5,
    });
    expect(resolveGridNumericCommit('-0.0001', recSpec, 1.2)).toMatchObject({
      accepted: false,
      nextValue: 1.2,
    });

    // Decimal in strict int column rejected (never rounded to 3 or truncated)
    expect(resolveGridNumericCommit('2.6', fracSpec, 2)).toMatchObject({
      accepted: false,
      nextValue: 2,
    });

    // Post-rounding digit overflow (9.999 -> 10.00 exceeds 1 integer digit) rejected without clamping to 9.99
    expect(resolveGridNumericCommit('9.999', recSpec, 1.1)).toMatchObject({
      accepted: false,
      nextValue: 1.1,
    });

    // Valid numeric rounded symmetric half-up
    expect(resolveGridNumericCommit('1.235', recSpec, 1.0)).toEqual({
      accepted: true,
      nextValue: 1.24,
    });
  });
});

describe('Phase 1 Excel Import Normalizers (Zero Defaults & Exact Interval Matching)', () => {
  it('preserves empty, -1, and invalid values in LGG Excel import without fabricating defaults or dropped fields', () => {
    const rawRows = [
      {
        de: 0,
        a: '1.50',
        rec_m: '',
        rqd_m: '-1',
        lrf_m: 'abc',
        small_frag_m: null,
        frac_nat: 4,
        frac_buz30: '2.5',
        frac_buz60: undefined,
        frac_buz90: '',
        lito1: 'gd',
        lito2: 'lmt-m',
        lito3: '-',
        resistencia: '',
        tipo_est1: undefined,
        tipo_est2: '-1',
        intemperismo: '',
        relleno1: 'cal',
        relleno2: '',
        abertura: '',
        rugosidad: '',
        jrc10: undefined,
        espesor: '',
        agua_obs: '',
        turno: '',
        geologo: ' j.perez ',
        campana: '2026',
      },
    ];

    const normalized = normalizeImportedLggRows(rawRows, 1);
    expect(normalized).toHaveLength(1);
    const row = normalized[0];

    expect(row.de).toBe(0);
    expect(row.a).toBe(1.5);
    expect(row.rec_m).toBe(''); // Not 0
    expect(row.rqd_m).toBe(-1);
    expect(row.lrf_m).toBe('abc'); // Raw text kept for SSOT ALERTA
    expect(row.small_frag_m).toBe('');
    expect(row.frac_nat).toBe(4);
    expect(row.frac_buz30).toBe(2.5); // Non-int preserved for SSOT ALERTA (not truncated)
    expect(row.frac_buz60).toBe('');
    expect(row.lito1).toBe('GD'); // Not replaced with 'LMT'
    expect(row.lito2).toBe('LMT-M'); // Not wiped by cascade
    expect(row.lito3).toBe('-');
    expect(row.resistencia).toBe('');
    expect(row.tipo_est1).toBe('');
    expect(row.tipo_est2).toBe('-1');
    expect(row.intemperismo).toBe('');
    expect(row.relleno1).toBe('cal');
    expect(row.rugosidad).toBe(''); // Not 1
    expect(row.jrc10).toBe(''); // Not 10
    expect(row.agua_obs).toBe(''); // Not 'CDC'
    expect(row.geologo).toBe('J.PEREZ');
    expect(row.campana).toBe(2026);

    // Dropped/legacy fields are not injected; empty optional turno is not forced to 'D'
    expect('orientacion' in row).toBe(false);
    expect('offset' in row).toBe(false);
    expect('turno' in row).toBe(false);
  });

  it('normalizes structural Excel rows without fabricated defaults and rejects depth fallback matching', () => {
    const corridas = [
      { corrida: 1, de: 0.0, a: 1.5, lito1: 'MZB', lito2: 'MZB', lito3: 'MZB_EQ', resistencia: 'R4' },
      { corrida: 2, de: 1.5, a: 3.0, lito1: 'LMT', lito2: 'LMT', lito3: '-', resistencia: 'R3' },
    ];

    // Exact interval match
    expect(matchCorridaExactInterval(1.5, 3.0, corridas)?.corrida).toBe(2);
    // Disjoint / interpolated interval must NOT match by depth
    expect(matchCorridaExactInterval(1.4, 3.1, corridas)).toBeNull();
    expect(matchCorridaExactInterval('', '', corridas)).toBeNull();

    const imported = normalizeImportedStructuralRows(
      [
        {
          de: 1.4,
          a: 3.1,
          profundidad: 2.0,
          tipo_estructura: '',
          alfa: '',
          beta: '-1',
          forma: undefined,
          rugosidad: '',
          jrc10: '',
          abertura: '',
          weathering: '',
          espesor: '',
          relleno1: '',
          relleno2: undefined,
          agua: '',
        },
        {
          de: 1.5,
          a: 3.0,
          profundidad: 2.2,
          // Unmapped lito/dureza (undefined) should inherit cleanly from exact (1.5, 3.0) run
          tipo_estructura: 'jn',
          alfa: 45,
          beta: 120,
        },
      ],
      corridas
    );

    // Row 0: no fabricated JN / 4 / 2 / 10 / 0.1 / UWF / cwf / CDC / R4 and no depth fallback match
    const unmatched = imported[0];
    expect(unmatched.corrida).toBe(0);
    expect(unmatched.de).toBe(1.4);
    expect(unmatched.a).toBe(3.1);
    expect(unmatched.tipo_estructura).toBe('');
    expect(unmatched.alfa).toBe('');
    expect(unmatched.beta).toBe(-1);
    expect(unmatched.forma).toBe('');
    expect(unmatched.rugosidad).toBe('');
    expect(unmatched.jrc10).toBe('');
    expect(unmatched.abertura).toBe('');
    expect(unmatched.weathering).toBe('');
    expect(unmatched.espesor).toBe('');
    expect(unmatched.relleno1).toBe('');
    expect(unmatched.agua).toBe('');
    expect(unmatched.dureza_pared).toBe('');

    // Row 1: exact (de, a) match resolves corrida 2 and inherits lito/dureza when unmapped
    const matched = imported[1];
    expect(matched.corrida).toBe(2);
    expect(matched.lito1).toBe('LMT');
    expect(matched.dureza_pared).toBe('R3');
    expect(matched.tipo_estructura).toBe('JN');
    expect(matched.forma).toBe('');
  });
});
