import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  extractModuleAlertFieldName,
  getModuleFieldAlerts,
  getModuleRowAlerts,
  isModuleAlertForRow,
  type BoreholeCoreCorrida,
} from '../../src/features/shared/interactive';
import { getFieldSpec } from '../../src/utils/numericCell';
import type { ValidationAlert } from '../../src/types/validation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sharedDir = path.resolve(__dirname, '../../src/features/shared/interactive');

describe('Phase 14 - Shared Interactive Layer (LGG + EST)', () => {
  it('filters module alerts cleanly across lgg-cell, struct-cell and plt-cell without cross-bleed', () => {
    const alerts: ValidationAlert[] = [
      { fieldId: 'lgg-cell-rec_m-0', type: 'ALERTA', message: 'Rec > Perf' },
      { fieldId: 'struct-cell-tipo_estructura-3', type: 'VACIO', message: 'Estructura vacía' },
      { fieldId: 'struct-cell-dureza_pared-0', type: 'ADVERTENCIA', message: 'Dureza mayor que LGG' },
      { fieldId: 'struct-cell-profundidad-2', type: 'CRITICA', message: 'Profundidad fuera de tramo' },
      { fieldId: 'struct-dip-1', type: 'ALERTA', message: 'Dip legado > 90' },
      { fieldId: 'plt-cell-from_m-0', type: 'VACIO', message: 'PLT vacío' },
    ];

    expect(isModuleAlertForRow(alerts[0], 'lgg-cell', 0)).toBe(true);
    expect(isModuleAlertForRow(alerts[1], 'lgg-cell', 3)).toBe(false);
    expect(isModuleAlertForRow(alerts[5], 'lgg-cell', 0)).toBe(false);

    const row3Struct = getModuleRowAlerts(alerts, 'struct-cell', 3);
    expect(row3Struct).toHaveLength(1);
    expect(extractModuleAlertFieldName(row3Struct[0], 'struct-cell')).toBe('tipo_estructura');
    expect(getModuleFieldAlerts(row3Struct, 'tipo_estructura', 'struct-cell')).toHaveLength(1);

    const row0Struct = getModuleRowAlerts(alerts, 'struct-cell', 0);
    expect(row0Struct).toHaveLength(1);
    expect(extractModuleAlertFieldName(row0Struct[0], 'struct-cell')).toBe('dureza_pared');

    const row2Struct = getModuleRowAlerts(alerts, 'struct-cell', 2);
    expect(row2Struct).toHaveLength(1);
    expect(extractModuleAlertFieldName(row2Struct[0], 'struct-cell')).toBe('profundidad');

    const row1LegacyStruct = getModuleRowAlerts(alerts, 'struct-cell', 1);
    expect(row1LegacyStruct).toHaveLength(1);
    expect(extractModuleAlertFieldName(row1LegacyStruct[0], 'struct-cell')).toBe('dip');

    const row0Plt = getModuleRowAlerts(alerts, 'plt-cell', 0);
    expect(row0Plt).toHaveLength(1);
    expect(extractModuleAlertFieldName(row0Plt[0], 'plt-cell')).toBe('from_m');
  });

  it('provides SSOT field specs for structural module fields under est', () => {
    const requiredFields = [
      'profundidad',
      'alfa',
      'beta',
      'dip',
      'azimuth',
      'abertura',
      'espesor',
      'forma',
      'rugosidad',
      'jrc10',
      'geotecnico',
    ] as const;

    for (const f of requiredFields) {
      expect(getFieldSpec('est', f)).not.toBeNull();
    }

    expect(getFieldSpec('est', 'profundidad')).toMatchObject({
      kind: 'decimal',
      decimals: 2,
      min: 0,
      max: 999.99,
      allow_minus_one: true,
    });
    expect(getFieldSpec('est', 'geotecnico')).toMatchObject({
      kind: 'text',
      max_length: 25,
      uppercase: true,
      allow_minus_one: false,
    });
  });

  it('keeps shared components decoupled from features/lgg runtime modules and supports structural contracts', () => {
    const rawCorridaSample: BoreholeCoreCorrida = {
      corrida: 1,
      de: 0,
      a: 1.5,
      lito1: 'MZB',
    };
    expect(rawCorridaSample.rmr89Score).toBeUndefined();

    const policyNumSrc = readFileSync(path.join(sharedDir, 'PolicyNumericField.tsx'), 'utf8');
    expect(policyNumSrc).toContain("policyModule?: PolicyModuleKey");
    expect(policyNumSrc).toContain("getFieldSpec(policyModule, field)");

    const geoSrc = readFileSync(path.join(sharedDir, 'GeologoCombobox.tsx'), 'utf8');
    expect(geoSrc).toContain("policyModule?: PolicyModuleKey");
    expect(geoSrc).toContain("policyField?: string");
    expect(geoSrc).toContain("disabled?: boolean");

    const coreSrc = readFileSync(path.join(sharedDir, 'BoreholeCoreColumn.tsx'), 'utf8');
    expect(coreSrc).toContain("selectedDiscIndex?: number | null");
    expect(coreSrc).toContain("focusMode?: 'run' | 'structure'");
    expect(coreSrc).toContain("Acercar a Est. #${selectedDiscIndex + 1}");
    expect(coreSrc).toContain("whitespace-nowrap");
    expect(coreSrc).toContain("`#${(isStructureFocus ? selectedDiscIndex : selectedIndex) + 1}`");
    expect(coreSrc).toContain("if (score === undefined)");
    expect(coreSrc).not.toContain('./interactiveHelpers');

    const isrmSrc = readFileSync(path.join(sharedDir, 'IsrmControls.tsx'), 'utf8');
    expect(isrmSrc).toContain('export function StrengthIsrmSelector');
    expect(isrmSrc).toContain('export function WeatheringIsrmSelector');
    expect(isrmSrc).toContain('export function WaterIsrmSelector');
    expect(isrmSrc).toContain('export function RugosityJrcSelector');
    expect(isrmSrc).toContain('export function FillingSelectors');
    expect(isrmSrc).not.toContain('/lgg/');

    const drawerSrc = readFileSync(path.join(sharedDir, 'RecordListDrawer.tsx'), 'utf8');
    expect(drawerSrc).toContain('export default function RecordListDrawer');
    expect(drawerSrc).not.toContain('/lgg/');
  });
});
