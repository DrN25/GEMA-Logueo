import { describe, expect, it } from 'vitest';

import {
  EST_FORMA_LABELS,
  EST_FORMA_OPTIONS,
  EST_RELLENO1_OPTIONS,
  EST_RELLENO2_OPTIONS,
  EST_RUGOSIDAD_OPTIONS,
  EST_STRENGTH_OPTIONS,
  EST_STRUCTURE_OPTIONS,
  EST_WATER_OPTIONS,
  findMatchingLggRunByDepth,
  formatEstFixedDisplay,
  formatEstValueDisplay,
  parseEstProfundidadManualInput,
  syncStructuralRowOnDepthChange,
  syncStructuralRowsWithCorridas,
} from '../../src/features/structural/estUiHelpers';
import {
  normalizeImportedStructuralRows,
  preserveCampana,
} from '../../src/utils/excelImportNormalizer';

describe('Phase 3 ESTRUCTURAL UI SSOT helpers & Excel normalizers (03_01)', () => {
  const corridas = [
    { corrida: 1, de: 0.0, a: 1.5, lito1: 'MZB', lito2: 'MZB', lito3: 'MZB_EQ', resistencia: 'R3' },
    { corrida: 2, de: 1.5, a: 3.0, lito1: 'LMT', lito2: 'LMT', lito3: 'LMT_M', resistencia: 'R4' },
  ];

  it('serves closed SSOT catalogs for EST (Forma 1-6 without 7-9, Relleno2 without cwf, Agua with -1)', () => {
    expect(EST_FORMA_OPTIONS).toEqual(['', 1, 2, 3, 4, 5, 6, -1]);
    expect(EST_FORMA_LABELS[1]).toBe('1 - Plano');
    expect(EST_FORMA_LABELS[6]).toBe('6 - Irregular');
    expect(EST_FORMA_LABELS[7]).toBeUndefined();
    expect(EST_RUGOSIDAD_OPTIONS).toEqual(['', 1, 2, 3, 4, 5, 6, 7, 8, 9, -1]);
    expect(EST_STRUCTURE_OPTIONS).toContain('SE');
    expect(EST_STRUCTURE_OPTIONS).not.toContain('J');
    expect(EST_RELLENO1_OPTIONS).toContain('cwf');
    expect(EST_RELLENO2_OPTIONS).not.toContain('cwf');
    expect(EST_WATER_OPTIONS).toContain('-1');
    expect(EST_STRENGTH_OPTIONS).toContain('R6');
  });

  it('matches LGG runs half-open [de, a) with closing boundary a and rejects orphans', () => {
    expect(findMatchingLggRunByDepth(0.0, corridas)?.corrida).toBe(1);
    expect(findMatchingLggRunByDepth(1.5, corridas)?.corrida).toBe(2);
    expect(findMatchingLggRunByDepth(3.0, corridas)?.corrida).toBe(2);
    expect(findMatchingLggRunByDepth(3.01, corridas)).toBeNull();
    expect(findMatchingLggRunByDepth(-1, corridas)).toBeNull();
  });

  it('implements TC.profundidad.016 & 017 manual rounding, bounds rejection, and -1 linked conservation', () => {
    expect(parseEstProfundidadManualInput('2.125')).toEqual({ accept: true, value: 2.13 });
    expect(parseEstProfundidadManualInput('-1')).toEqual({ accept: true, value: -1 });
    expect(parseEstProfundidadManualInput('')).toEqual({ accept: true, value: '' });
    expect(parseEstProfundidadManualInput('-0.50').accept).toBe(false);
    expect(parseEstProfundidadManualInput('1000.00').accept).toBe(false);

    const baseRow = { id: 1, de: '', a: '', corrida: '', profundidad: '', litologia: '' };
    const matched = syncStructuralRowOnDepthChange(baseRow, 1.5, corridas);
    expect(matched.de).toBe(1.5);
    expect(matched.a).toBe(3.0);
    expect(matched.corrida).toBe(2);
    expect(matched.lito1).toBe('LMT');
    expect(matched.dureza_pared).toBe('R4');

    // Switching linked row to -1 preserves (de, a, corrida, lito1..3, dureza_pared)
    const linkedNeg1 = syncStructuralRowOnDepthChange(matched, -1, corridas);
    expect(linkedNeg1.profundidad).toBe(-1);
    expect(linkedNeg1.de).toBe(1.5);
    expect(linkedNeg1.a).toBe(3.0);
    expect(linkedNeg1.corrida).toBe(2);

    // Changing to orphan clears interval fields cleanly without inventing 0.00
    const orphan = syncStructuralRowOnDepthChange(matched, 3.8, corridas);
    expect(orphan.profundidad).toBe(3.8);
    expect(orphan.de).toBe('');
    expect(orphan.a).toBe('');
    expect(orphan.corrida).toBe('');
    expect(orphan.lito1).toBe('');

    // Unlinked row set to -1 leaves de/a blank
    const unlinkedNeg1 = syncStructuralRowOnDepthChange(baseRow, -1, corridas);
    expect(unlinkedNeg1.de).toBe('');
    expect(unlinkedNeg1.corrida).toBe('');
  });

  it('keeps distinct visual labels for empty vs -1 vs 0.00 and syncs corridas safely', () => {
    expect(formatEstFixedDisplay('')).toBe('—');
    expect(formatEstFixedDisplay(-1)).toBe('S/D (-1)');
    expect(formatEstFixedDisplay(0)).toBe('0.00');
    expect(formatEstValueDisplay('')).toBe('—');
    expect(formatEstValueDisplay('-1')).toBe('S/D (-1)');
    expect(formatEstValueDisplay(0, '°')).toBe('0°');

    const synced = syncStructuralRowsWithCorridas(
      [{ de: 1.5, a: 3.0, corrida: 99, profundidad: -1, lito1: 'OLD', dureza_pared: 'R0' }],
      corridas
    );
    expect(synced[0].corrida).toBe(2);
    expect(synced[0].lito1).toBe('LMT');
    expect(synced[0].dureza_pared).toBe('R4');
  });

  it('normalizes Excel structural imports without depth fallback, preserves errors, and strips SIN-CAMPANA', () => {
    expect(preserveCampana('SIN-CAMPANA')).toBe('');
    expect(preserveCampana('Campaña 2025')).toBe(2025);
    expect(preserveCampana('N/A')).toBe('');

    const rows = normalizeImportedStructuralRows(
      [
        {
          de: 0,
          a: 1.5,
          profundidad: 0.8,
          tipo_estructura: 'j',
          alfa: 45,
          beta: 120,
          forma: 1,
          rugosidad: 8,
          jrc10: 3,
          abertura: 1,
          weathering: 'swd',
          espesor: 0.5,
          relleno1: 'ca',
          relleno2: '-1',
          agua: 'cdc',
          geotecnico: 'TA',
          comentario: 'line1\nline2',
          campana: 'Campaña 2025',
        },
        {
          // Mismatched interval [0.0, 1.0] must NOT fall back to corrida [0.0, 1.5)
          de: 0,
          a: 1.0,
          profundidad: 0.5,
          tipo_estructura: 'JN',
          forma: 7,
          dureza_pared: 'BAD',
          campana: 'SIN-CAMPANA',
        },
      ],
      corridas
    );

    expect(rows[0].corrida).toBe(1);
    expect(rows[0].lito1).toBe('MZB');
    expect(rows[0].dureza_pared).toBe('R3');
    expect(rows[0].tipo_estructura).toBe('JN');
    expect(rows[0].comentario).toBe('line1 line2');
    expect(rows[0].campana).toBe(2025);

    expect(rows[1].de).toBe(0);
    expect(rows[1].a).toBe(1.0);
    expect(rows[1].corrida).toBe(0);
    expect(rows[1].forma).toBe(7);
    expect(rows[1].dureza_pared).toBe('BAD');
    expect(rows[1].campana).toBe('');
  });

  it('verifies EST closed SSOT option lists without legacy client validators', () => {
    expect(EST_FORMA_OPTIONS).toContain(1);
    expect(EST_FORMA_OPTIONS).toContain(-1);
    expect(EST_RUGOSIDAD_OPTIONS).toContain(9);
    expect(EST_RELLENO2_OPTIONS).not.toContain('cwf');
    expect(EST_WATER_OPTIONS).toContain('-1');
    expect(preserveCampana('')).toBe('');
  });
});
