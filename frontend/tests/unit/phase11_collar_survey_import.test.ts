import { describe, expect, it } from 'vitest';
import {
  EXPECTED_COLLAR_FIELDS,
  EXPECTED_SURVEY_FIELDS,
  findHeaderRowGeneric,
  getCollarMappingFields,
  processExcelDataGeneric,
  suggestMappingGeneric,
} from '../../src/utils/excelMapper';

describe('Phase 11 Friendly Collar & Survey Excel Mapping', () => {
  it('maps real GT_SONDAJE_COLLAR headers (HOLEID, EAST, NORTH, RL, EOH) cleanly', () => {
    const rows = [
      ['HOLEID', 'EAST', 'NORTH', 'RL', 'EOH'],
      ['FEGT20-001', 794027.187, 8441119.98, 4097.243, 340.15],
      ['CHGT25-002', 795100.123, 8442200.456, 4120.789, 250.5],
      ['', '', '', '', ''],
    ];

    const fields = getCollarMappingFields('OFICIAL');
    const headerIdx = findHeaderRowGeneric(rows, fields);
    expect(headerIdx).toBe(0);

    const mapping = suggestMappingGeneric(rows[headerIdx] as string[], fields);
    expect(mapping).toEqual({
      taladro: 0,
      este: 1,
      norte: 2,
      cota: 3,
      eoh: 4,
    });

    const summary = processExcelDataGeneric(rows, headerIdx, mapping, fields, []);
    expect(summary.totalRows).toBe(2);
    expect(summary.uniqueTaladros).toEqual(['CHGT25-002', 'FEGT20-001']);
    expect(summary.rowsByTaladro['FEGT20-001'][0]).toMatchObject({
      taladro: 'FEGT20-001',
      este: 794027.187,
      norte: 8441119.98,
      cota: 4097.243,
      eoh: 340.15,
    });
  });

  it('maps real GT_SONDAJE_SURVEY headers (HOLEID, Depth, DIP, AZIM_UTM) including underscore synonyms', () => {
    const rows = [
      ['Reporte de Trayectorias'],
      [],
      ['HOLEID', 'Depth', 'DIP', 'AZIM_UTM'],
      ['CHGT25-002', 0, 49.8, 43.98],
      ['CHGT25-002', 50, 50.2, 44.1],
    ];

    const headerIdx = findHeaderRowGeneric(rows, EXPECTED_SURVEY_FIELDS);
    expect(headerIdx).toBe(2);

    const mapping = suggestMappingGeneric(rows[headerIdx] as string[], EXPECTED_SURVEY_FIELDS);
    expect(mapping).toEqual({
      taladro: 0,
      depth: 1,
      dip: 2,
      azimuth: 3,
    });

    const summary = processExcelDataGeneric(rows, headerIdx, mapping, EXPECTED_SURVEY_FIELDS, ['depth']);
    expect(summary.totalRows).toBe(2);
    expect(summary.rowsByTaladro['CHGT25-002']).toHaveLength(2);
  });

  it('prioritizes Proyectado vs Oficial columns when both appear in the same sheet', () => {
    const headers = [
      'Cod. Sondaje',
      'Este Proyectado (m)',
      'Norte Proyectado (m)',
      'Cota Proyectada (msnm)',
      'Prof. Proyectada (m)',
      'Este Oficial (m)',
      'Norte Oficial (m)',
      'Cota Oficial (msnm)',
      'EOH Final (m)',
      'Comentarios Oficial',
    ];

    const proyMapping = suggestMappingGeneric(headers, getCollarMappingFields('PROYECTADO'));
    expect(proyMapping).toEqual({
      taladro: 0,
      este: 1,
      norte: 2,
      cota: 3,
      eoh: 4,
      comentarios: 9,
    });

    const oficialMapping = suggestMappingGeneric(headers, getCollarMappingFields('OFICIAL'));
    expect(oficialMapping).toEqual({
      taladro: 0,
      este: 5,
      norte: 6,
      cota: 7,
      eoh: 8,
      comentarios: 9,
    });
  });

  it('prevents 1-2 char synonyms (x, y, z, rl) from matching unrelated words while preserving exact X/Y/Z/RL', () => {
    const unrelatedHeaders = ['Proyecto', 'Azimuth', 'Material', 'Max_Depth'];
    const collisionCheck = suggestMappingGeneric(unrelatedHeaders, EXPECTED_COLLAR_FIELDS);

    expect(collisionCheck.este).toBeUndefined();
    expect(collisionCheck.norte).toBeUndefined();
    expect(collisionCheck.cota).toBeUndefined();
    expect(collisionCheck.eoh).toBe(3);

    const exactShortHeaders = ['BHID', 'X', 'Y', 'Z', 'TD'];
    const shortMapping = suggestMappingGeneric(exactShortHeaders, EXPECTED_COLLAR_FIELDS);
    expect(shortMapping).toEqual({
      taladro: 0,
      este: 1,
      norte: 2,
      cota: 3,
      eoh: 4,
    });
  });

  it('supports Spanish/UTM GIS aliases with punctuation, accents and parenthesized units', () => {
    const headers = [
      'Código Taladro',
      'Coordenada Este UTM (m)',
      'Coordenada Norte UTM (m)',
      'Elevación (m.s.n.m.)',
      'Profundidad Final (m)',
      'Observaciones',
    ];
    const mapping = suggestMappingGeneric(headers, EXPECTED_COLLAR_FIELDS);
    expect(mapping).toEqual({
      taladro: 0,
      este: 1,
      norte: 2,
      cota: 3,
      eoh: 4,
      comentarios: 5,
    });
  });
});
