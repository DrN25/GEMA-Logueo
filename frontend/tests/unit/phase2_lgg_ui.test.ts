import { describe, expect, it } from 'vitest';

import {
  applyLggCascadeOnCellChange,
  computeFrfFromLrf,
  formatCodeDisplay,
  getProjectLithologyOptions,
  resolveLithologyDerived,
  resolveNextRunDe,
  resolveStrictProjectKeyFE,
  SSOT_RELLENO1_OPTIONS,
  SSOT_RELLENO2_OPTIONS,
  SSOT_TIPO_EST1_OPTIONS,
  SSOT_TIPO_EST2_OPTIONS,
} from '../../src/features/lgg/lggUiHelpers';
import {
  normalizeImportedLggRows,
  normalizeImportedStructureCode,
  preserveCampana,
  preserveExcelText,
} from '../../src/utils/excelImportNormalizer';

describe('Phase 2 LGG UI SSOT helpers & Excel normalizations (02_01)', () => {
  it('computes FRF per frf.CAL.1 (-1 -> -1, 0 -> 0, cm/5 + 1, empty on blank/invalid)', () => {
    expect(computeFrfFromLrf(-1)).toBe(-1);
    expect(computeFrfFromLrf('-1')).toBe(-1);
    expect(computeFrfFromLrf(0)).toBe(0);
    expect(computeFrfFromLrf('0.00')).toBe(0);
    expect(computeFrfFromLrf(0.5)).toBe(11);
    expect(computeFrfFromLrf(0.55)).toBe(12);
    expect(computeFrfFromLrf('')).toBe('');
    expect(computeFrfFromLrf('abc')).toBe('');
  });

  it('implements de.TRN.1 copy-previous-a without fabricating 0 or -1 on invalid predecessor', () => {
    expect(resolveNextRunDe(null)).toBe(0);
    expect(resolveNextRunDe({ a: 1.55 })).toBe(1.55);
    expect(resolveNextRunDe({ a: '' })).toBe('');
    expect(resolveNextRunDe({ a: -1 })).toBe('');
    expect(resolveNextRunDe({ a: -2 })).toBe('');
    expect(resolveNextRunDe({ a: 'abc' })).toBe('');
  });

  it('isolates lithology cascades by project, derives Grupo/Factor K, and preserves "-"', () => {
    expect(resolveStrictProjectKeyFE('Ferrobamba')).toBe('ferrobamba');
    expect(resolveStrictProjectKeyFE('Chalcobamba')).toBe('chalcobamba');
    expect(resolveStrictProjectKeyFE('Charcas')).toBe('chalcobamba');
    expect(resolveStrictProjectKeyFE('')).toBeNull();
    expect(resolveStrictProjectKeyFE('DESCONOCIDO')).toBeNull();

    const ferroL1 = getProjectLithologyOptions('Ferrobamba').lito1Options;
    const chalcoL1 = getProjectLithologyOptions('Chalcobamba').lito1Options;
    expect(ferroL1).toContain('OVD');
    expect(chalcoL1).toContain('OVD');
    expect(chalcoL1).toContain('QT');
    expect(resolveLithologyDerived('OVD', 'OVD', '-', 'Chalcobamba').factorK).toBe(-1);

    // Selecting QT has single lito2='QT' and ambiguous lito3 (['-', 'QT']), clearing stale child
    const afterQt = applyLggCascadeOnCellChange(
      [{ lito1: 'MZB', lito2: 'MZB', lito3: 'MZB_EQ' }],
      0,
      'lito1',
      'qt',
      'Ferrobamba'
    );
    expect(afterQt[0].lito1).toBe('QT');
    expect(afterQt[0].lito2).toBe('QT');
    expect(afterQt[0].lito3).toBe('');

    const qtDerived = resolveLithologyDerived('QT', 'QT', '-', 'Ferrobamba');
    expect(qtDerived.grupo).toBe('SEDIMENTARIOS');
    expect(qtDerived.factorK).toBe(-1);
    expect(qtDerived.factorKDisplay).toBe('S/D (-1)');

    const mzbDerived = resolveLithologyDerived('MZB', 'MZB', 'MZB_EQ', 'Ferrobamba');
    expect(mzbDerived.grupo).toBe('INTRUSIVOS');
    expect(mzbDerived.factorK).toBe(8.29);
  });

  it('enforces tipo_est1=SE conversion of -1 fractures to 0 and recomputes frf on lrf_m edit', () => {
    const resSe = applyLggCascadeOnCellChange(
      [{ tipo_est1: 'JN', frac_nat: -1, frac_buz30: -1, frac_buz60: -1, frac_buz90: 2 }],
      0,
      'tipo_est1',
      'SE',
      'Ferrobamba'
    );
    expect(resSe[0].frac_nat).toBe(0);
    expect(resSe[0].frac_buz30).toBe(0);
    expect(resSe[0].frac_buz60).toBe(0);
    expect(resSe[0].frac_buz90).toBe(2);

    const resLrf = applyLggCascadeOnCellChange([{ lrf_m: -1, frf: -1 }], 0, 'lrf_m', 0.5);
    expect(resLrf[0].frf).toBe(11);
  });

  it('serves SSOT structure & filling catalogs without SE in est2 or cwf in rel2', () => {
    expect(SSOT_TIPO_EST1_OPTIONS).toContain('RF');
    expect(SSOT_TIPO_EST1_OPTIONS).toContain('DQ');
    expect(SSOT_TIPO_EST1_OPTIONS).toContain('SE');
    expect(SSOT_TIPO_EST2_OPTIONS).not.toContain('SE');
    expect(SSOT_RELLENO1_OPTIONS).toContain('cwf');
    expect(SSOT_RELLENO2_OPTIONS).not.toContain('cwf');
  });

  it('distinguishes empty ("—") from explicit -1 ("S/D (-1)")', () => {
    expect(formatCodeDisplay('')).toEqual({ text: '—', isNoData: false, isEmpty: true });
    expect(formatCodeDisplay('-1')).toEqual({ text: 'S/D (-1)', isNoData: true, isEmpty: false });
    expect(formatCodeDisplay('JN')).toEqual({ text: 'JN', isNoData: false, isEmpty: false });
  });

  it('normalizes Excel LGG imports per §§16-29 (J->JN, null literals, newlines, Campaña YYYY)', () => {
    expect(normalizeImportedStructureCode('j')).toBe('JN');
    expect(normalizeImportedStructureCode('JX')).toBe('JX');
    expect(preserveExcelText('None')).toBe('');
    expect(preserveExcelText('null')).toBe('');
    expect(preserveExcelText('NaN')).toBe('');
    expect(preserveExcelText('N/A', { treatNaAsEmpty: true })).toBe('');
    expect(preserveCampana('Campaña 2026')).toBe(2026);
    expect(preserveCampana('-1')).toBe(-1);

    const imported = normalizeImportedLggRows([
      {
        de: 0,
        a: 1.5,
        tipo_est1: 'j',
        tipo_est2: 'J',
        comentarios: 'Primera   línea\nSegunda\tlínea',
        geologo: 'N/A',
        campana: 'Campaña 2025',
      },
    ]);
    expect(imported[0].tipo_est1).toBe('JN');
    expect(imported[0].tipo_est2).toBe('JN');
    expect(imported[0].comentarios).toBe('Primera línea Segunda línea');
    expect(imported[0].geologo).toBe('');
    expect(imported[0].campana).toBe(2025);
    expect('orientacion' in imported[0]).toBe(false);
    expect('offset' in imported[0]).toBe(false);
  });

  it('verifies SSOT LGG catalog completeness and Excel campana/text preservation', () => {
    expect(SSOT_TIPO_EST1_OPTIONS).toContain('JN');
    expect(SSOT_RELLENO1_OPTIONS.length).toBeGreaterThan(0);
    expect(preserveCampana('2025')).toBe(2025);
    expect(preserveExcelText(' Primera línea\nSegunda línea ')).toBe('Primera línea\nSegunda línea');
  });
});
