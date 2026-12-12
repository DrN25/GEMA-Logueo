import { describe, expect, it } from 'vitest';
import {
  confirmNumericInput,
  getFieldSpec,
  sanitizeNumericTyping,
  sanitizeTextTyping,
} from '../../src/utils/numericCell';
import { resolveFieldSpecForColumn, resolveNumericSpecForColumn } from '../../src/components/common/grid/gridUtils';
import { getLggColumns } from '../../src/features/lgg/lggColumns';
import { getStructuralColumns } from '../../src/features/structural/structuralColumns';
import { getPltColumns } from '../../src/features/plt/pltColumns';
import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('Phase 9 SSOT Live Typing Guards (LGG, EST, Collar, Survey, PLT)', () => {
  it('blocks negatives, decimals > limit, int overflow, and invalid chars live on LGG numeric specs', () => {
    const deSpec = getFieldSpec('lgg', 'de')!;
    expect(sanitizeNumericTyping('-', deSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('12a', deSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('12,5', deSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('.', deSpec)).toMatchObject({ accepted: true, value: '0.' });
    expect(sanitizeNumericTyping('12.345', deSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('1000', deSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('999.99', deSpec)).toMatchObject({ accepted: true, value: '999.99' });

    const rqdSpec = getFieldSpec('lgg', 'rqd_m')!;
    expect(sanitizeNumericTyping('-', rqdSpec)).toMatchObject({ accepted: true, value: '-' });
    expect(sanitizeNumericTyping('-1', rqdSpec)).toMatchObject({ accepted: true, value: '-1' });
    expect(sanitizeNumericTyping('-2', rqdSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('-0', rqdSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('10', rqdSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('9.99', rqdSpec).accepted).toBe(true);
  });

  it('enforces strict integers and domain min/max live on frac_nat and rugosidad', () => {
    const fracSpec = getFieldSpec('lgg', 'frac_nat')!;
    expect(sanitizeNumericTyping('1.', fracSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('100', fracSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('99', fracSpec).accepted).toBe(true);
    expect(sanitizeNumericTyping('-1', fracSpec).accepted).toBe(true);
    expect(sanitizeNumericTyping('-5', fracSpec).accepted).toBe(false);

    const rugSpec = getFieldSpec('lgg', 'rugosidad')!;
    expect(sanitizeNumericTyping('0', rugSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('10', rugSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('4.', rugSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('9', rugSpec).accepted).toBe(true);
    expect(sanitizeNumericTyping('-1', rugSpec).accepted).toBe(true);
  });

  it('enforces Collar, Survey, and PLT numeric & text SSOT specs while typing', () => {
    const incSpec = getFieldSpec('collar', 'inclinacion')!;
    expect(sanitizeNumericTyping('-60.25', incSpec)).toMatchObject({ accepted: true, value: '-60.25' });
    expect(sanitizeNumericTyping('-90.1', incSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('91', incSpec).accepted).toBe(false);
    expect(confirmNumericInput('-60.25', 'collar', 'inclinacion').value).toBe(-60.25);

    const dipSpec = getFieldSpec('survey', 'dip')!;
    expect(sanitizeNumericTyping('-1', dipSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('90.01', dipSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('89.55', dipSpec).accepted).toBe(true);

    const azSpec = getFieldSpec('survey', 'azimuth')!;
    expect(sanitizeNumericTyping('360.01', azSpec).accepted).toBe(false);
    expect(sanitizeNumericTyping('359.99', azSpec).accepted).toBe(true);

    const pSpec = getFieldSpec('plt', 'p_instr_kn')!;
    expect(sanitizeNumericTyping('12.3456', pSpec).accepted).toBe(true);
    expect(sanitizeNumericTyping('12.34567', pSpec).accepted).toBe(false);
    expect(confirmNumericInput('0', 'plt', 'p_instr_kn').reason).toBe('OUT_OF_RANGE');

    const geoSpec = getFieldSpec('collar', 'geologo')!;
    expect(sanitizeTextTyping('ab', geoSpec)).toMatchObject({ accepted: true, value: 'AB' });
    expect(sanitizeTextTyping('A'.repeat(26), geoSpec).accepted).toBe(false);

    const cajaSpec = getFieldSpec('plt', 'nro_caja')!;
    expect(sanitizeTextTyping('0', cajaSpec).accepted).toBe(false);
    expect(sanitizeTextTyping('34-35', cajaSpec)).toMatchObject({ accepted: true, value: '34-35' });
    expect(sanitizeTextTyping('abc', cajaSpec).accepted).toBe(false);
  });

  it('resolves column metadata cleanly across LGG, EST, and PLT grids and defaults ReglasCatalogoView to FRONT_BACK', () => {
    const lggCols = getLggColumns({
      darkMode: true,
      lastRowGeologo: () => 'TA',
      lastRowFecha: () => '2026-03-01',
      lastRowTaladroName: () => 'FEGT26-001',
      deleteCorridaRow: () => {},
      insertCorridaRow: () => {},
      proyecto: 'Ferrobamba',
    });
    expect(lggCols.find((c) => c.key === 'espesor')?.step).toBe('0.01');

    const estCols = getStructuralColumns({
      darkMode: true,
      activeTaladroName: 'FEGT26-001',
      corridas: [],
    });
    expect(estCols.find((c) => c.key === 'alfa')?.step).toBe('0.01');
    expect(estCols.find((c) => c.key === 'beta')?.step).toBe('0.01');
    expect(estCols.find((c) => c.key === 'jrc10')?.step).toBe('0.01');
    expect(resolveFieldSpecForColumn(estCols.find((c) => c.key === 'geotecnico')!, 'struct-cell')?.max_length).toBe(25);

    const pltCols = getPltColumns({
      darkMode: true,
      collar: { name: 'FEGT26-001' },
      deleteRow: () => {},
    });
    const cajaCol = pltCols.find((c) => c.key === 'nro_caja')!;
    expect(cajaCol.type).toBe('text');
    expect(resolveFieldSpecForColumn(cajaCol, 'plt-cell')?.max_length).toBe(10);
    expect(resolveNumericSpecForColumn(pltCols.find((c) => c.key === 'from_m')!, 'plt-cell').allow_minus_one).toBe(false);

    const rulesCatalogSrc = readFileSync(
      path.resolve(__dirname, '../../src/features/auditor/components/ReglasCatalogoView.tsx'),
      'utf-8'
    );
    expect(rulesCatalogSrc).toContain("useState<string>('FRONT_BACK')");
  });
});
