import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeRunMetricBalance,
  getDefaultGeologoForNewRun,
  getFieldAlerts,
  getResWeatheringCompat,
  getRunAlerts,
  getRunPhotoKey,
  getRunStructuralMatches,
  getSuggestedJrc10ForRugosity,
} from '../../src/features/lgg/interactive/interactiveHelpers';
import {
  computeRunZoomWindow,
  resolveRunPlotBounds,
  shouldDrawRunDivider,
} from '../../src/features/lgg/interactive/BoreholeCoreColumn';
import type { CorridaEnriquecida } from '../../src/features/lgg/useLggState';
import type { Corrida, Discontinuidad } from '../../src/types/taladro';
import type { ValidationAlert } from '../../src/types/validation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcRoot = path.resolve(__dirname, '../../src');

describe('Phase 13 - LGG Interactive Station & Borehole Core Helpers', () => {
  it('resolves default geologo from last run or creator without inheriting backwards', () => {
    const runs: Partial<Corrida>[] = [
      { corrida: 1, geologo: 'JPEREZ' },
      { corrida: 2, geologo: 'MLOPEZ' },
    ];
    expect(getDefaultGeologoForNewRun(runs, 'CREADOR')).toBe('MLOPEZ');
    expect(getDefaultGeologoForNewRun([{ corrida: 1, geologo: '' }], 'creador')).toBe('CREADOR');
    expect(getDefaultGeologoForNewRun([], 'rd')).toBe('RD');
  });

  it('derives stable photo keys for saved and draft runs', () => {
    expect(getRunPhotoKey({ id: 5432, corrida: 4 } as Corrida)).toBe('id_5432');
    expect(getRunPhotoKey({ corrida: 4, photo_key: 'draft_xyz' } as Corrida)).toBe('draft_xyz');
  });

  it('matches structural discontinuities within [de, a] and computes recovery balance', () => {
    const run1: Partial<Corrida> = {
      corrida: 1,
      de: 0,
      a: 1.5,
      rec_m: 1.4,
      rqd_m: 1.0,
      lrf_m: 0.25,
      small_frag_m: 0.15,
    };
    const run2: Partial<Corrida> = {
      corrida: 2,
      de: 1.6,
      a: 3.3,
      rec_m: 1.0,
      rqd_m: 0.7,
      lrf_m: 0.2,
      small_frag_m: 0.4,
    };

    const discs: Discontinuidad[] = [
      { id: 1, de: 0, a: 1.5, profundidad: 0.85, litologia: 'MZQ', tipo_estructura: 'JN', alfa: 40, beta: 120, dip: 60, azimuth: 150, forma: 1, rugosidad: 7, jrc10: 5, abertura: 0.5, weathering: 'SWD', espesor: 0.5, relleno1: 'OX', dureza_pared: 'R4', agua: 'CDC', geotecnico: 'JP', corrida: 1 },
      { id: 2, de: 1.5, a: 3.0, profundidad: 2.2, litologia: 'LMT', tipo_estructura: 'RF', alfa: 30, beta: 90, dip: 45, azimuth: 100, forma: 2, rugosidad: 5, jrc10: 9, abertura: 1.0, weathering: 'MWM', espesor: 1.0, relleno1: 'cl', dureza_pared: 'R3', agua: 'CDC', geotecnico: 'JP', corrida: 2 },
    ];

    const matches1 = getRunStructuralMatches(run1, discs);
    expect(matches1).toHaveLength(1);
    expect(matches1[0].index).toBe(0);

    const b1 = computeRunMetricBalance(run1, null);
    expect(b1.perf).toBe(1.5);
    expect(b1.frf).toBe(6);
    expect(b1.sumClassified).toBe(1.4);
    expect(b1.sumExceedsRec).toBe(false);
    expect(b1.rqdSmallExceedsRec).toBe(false);

    const b2 = computeRunMetricBalance(run2, run1);
    expect(b2.hasGapWithPrev).toBe(true);
    expect(b2.exceedsMaxRun).toBe(true);
    expect(b2.rqdSmallExceedsRec).toBe(true);
    expect(b2.sumExceedsRec).toBe(true);
  });

  it('exposes SSOT rugosity-JRC10 and strength-weathering compatibility tables', () => {
    expect(getSuggestedJrc10ForRugosity(7)).toEqual([5, 7]);
    expect(getSuggestedJrc10ForRugosity(-1)).toEqual([]);
    expect(getResWeatheringCompat('R0', 'UWF')).toBe('ALERTA');
    expect(getResWeatheringCompat('R4', 'SWD')).toBe('VALIDO');
  });

  it('filters alerts by LGG row index and field cleanly', () => {
    const alerts: ValidationAlert[] = [
      { type: 'ALERTA', fieldId: 'lgg-cell-a-1', message: 'Supera 1.60m' },
      { type: 'WARNING', fieldId: 'lgg-cell-rec_m-1', message: 'Suma inferior' },
      { type: 'ALERTA', fieldId: 'struct-cell-dip-1', message: 'Dip inválido' },
    ];
    const row1 = getRunAlerts(alerts, 1);
    expect(row1).toHaveLength(2);
    expect(getFieldAlerts(row1, 'a')).toHaveLength(1);
  });

  it('wires interactivo viewMode switch, redesigned core SVG, ComputedField hierarchy, and zero obsolete references', () => {
    const lggViewSrc = readFileSync(path.join(srcRoot, 'features/lgg/LggView.tsx'), 'utf8');
    expect(lggViewSrc).toContain("useState<'interactivo' | 'tabla'>('interactivo')");
    expect(lggViewSrc).toContain("{ id: 'lgg', label: 'Logueo Geotécnico General (LGG)' }");
    expect(lggViewSrc).toContain("{ id: 'qaqc', label: 'Análisis QA/QC' }");
    expect(lggViewSrc).toContain('tabBarExtra={');
    expect(lggViewSrc).toContain('onSwitchToTable={() => setViewMode');

    const layoutSrc = readFileSync(path.join(srcRoot, 'components/layout/GeotechModuleLayout.tsx'), 'utf8');
    expect(layoutSrc).toContain('tabBarExtra?: React.ReactNode');

    const numFieldSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/PolicyNumericField.tsx'), 'utf8');
    expect(numFieldSrc).toContain('onWheel={(e) => e.currentTarget.blur()}');
    expect(numFieldSrc).toContain('sanitizeNumericTyping');
    expect(numFieldSrc).toContain('confirmNumericWithSpec');
    expect(numFieldSrc).toContain('S/I');

    const coreSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/BoreholeCoreColumn.tsx'), 'utf8');
    expect(coreSrc).toContain('`SONDAJE ${trimmedName}`');
    expect(coreSrc).toContain('stroke="#000000"');
    expect(coreSrc).toContain('<span>Zoom</span>');
    expect(coreSrc).toContain('FullscreenButton');
    expect(coreSrc).toContain('SEGMENT_M');
    expect(coreSrc).toContain('STRUCT_DETAIL_MAX_SPAN_M');
    expect(coreSrc).toContain('lgg-sel-ring');
    expect(coreSrc).toContain('setRunView(');
    expect(coreSrc).toContain('<g pointerEvents="none">');
    expect(coreSrc).toContain('StructureMarkerTooltip');
    expect(coreSrc).toContain('ChevronRight');
    expect(coreSrc).toContain('getRmrTone');
    expect(coreSrc).not.toContain('EyeOff');
    expect(coreSrc).not.toContain('ChevronUp');
    expect(coreSrc).not.toContain('Rueda: desplazar');
    expect(coreSrc).not.toContain('selectRef.current(clamp(st.selectedIndex');
    expect(coreSrc).not.toContain('labelW');

    const metricSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunMetricSection.tsx'), 'utf8');
    expect(metricSrc).toContain('ComputedField');
    expect(metricSrc).toContain('label="Perforado"');
    expect(metricSrc).toContain('label="FRF"');
    expect(metricSrc).not.toContain('Autocalculado: Hasta');

    const litoSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunLithologySection.tsx'), 'utf8');
    expect(litoSrc).toContain('ComputedField');
    expect(litoSrc).toContain('Factor K');
    expect(litoSrc).not.toContain('Sin selección');

    const structPanelSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunStructuresPanel.tsx'), 'utf8');
    expect(structPanelSrc).toContain('onOpenInEst');

    const drawerSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunListDrawer.tsx'), 'utf8');
    expect(drawerSrc).toContain('lgg-drawer-panel');
    expect(drawerSrc).toContain('lgg-drawer-backdrop');

    const uiSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/stationUi.tsx'), 'utf8');
    expect(uiSrc).toContain('glass-panel');
    expect(uiSrc).toContain('border-l-4');
    expect(uiSrc).toContain('AUTO');

    const cssSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/interactive.css'), 'utf8');
    expect(cssSrc).not.toContain('.lgg-toolbar');
    expect(cssSrc).not.toContain('font-size:11px');
    expect(cssSrc).toContain('.lgg-input-surface');
    expect(cssSrc).toContain('.lgg-btn-cyan');
    expect(cssSrc).toContain('.lgg-btn-rose');

    const coreSrcCheck = readFileSync(path.join(srcRoot, 'features/lgg/interactive/BoreholeCoreColumn.tsx'), 'utf8');
    expect(coreSrcCheck).not.toContain('Clase I');
    expect(coreSrcCheck).not.toContain('Óptima');
    expect(coreSrcCheck).not.toContain('Crítica');

    const condSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunConditionRmrSection.tsx'), 'utf8');
    expect(condSrc).toContain('GeologoCombobox');
    expect(condSrc).toContain('lgg-station-field-geologo');

    const stationSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/LggInteractiveStation.tsx'), 'utf8');
    expect(stationSrc).toContain('<span>Corridas</span>');
    expect(stationSrc).toContain('lgg-btn-cyan');
    expect(stationSrc).toContain('lgg-run-hero');
    expect(stationSrc).toContain('lgg-run-depth-tag');
    expect(stationSrc).toContain('sm:w-[296px]');
    expect(stationSrc).toContain('hasObservations');
    expect(stationSrc).toContain('lgg-dropdown-surface');
    expect(stationSrc).toContain('relative z-40');
    expect(stationSrc).toContain('lgg-btn-rose');
    expect(stationSrc).toContain('lgg-btn-amber');
    expect(stationSrc).toContain('¿Eliminar {runLabel}?');
    expect(stationSrc).not.toContain('window.confirm');
    expect(stationSrc).not.toContain('<datalist');
    expect(stationSrc).toContain('Primera corrida');
    expect(stationSrc).toContain('ChevronsLeft');
    expect(stationSrc).toContain('Siguiente corrida');
    expect(stationSrc).toContain('Crear corrida duplicada');
    expect(stationSrc).toContain('<span>Eliminar</span>');
    expect(stationSrc).toContain('<span>Datos</span>');
    expect(stationSrc).toContain('¿Cambiar a Vista Tabla?');
    expect(stationSrc).toContain('no perderás ninguna edición');
    expect(stationSrc).toContain('sondajeName={activeTaladroName}');
    expect(stationSrc).toContain('Vista Tabla');
    expect(stationSrc).toContain('FullscreenModal');
    expect(stationSrc).toContain('RunStructuresPanel');
    expect(stationSrc).toContain('role="separator"');
    expect(stationSrc).not.toContain('orientacion');
    expect(stationSrc).not.toContain('Q de Barton');
    expect(stationSrc).not.toContain('PostgreSQL');
  });

  it('keeps draft end runs positioned at the bottom of the drillhole plot bounds', () => {
    const valid = resolveRunPlotBounds({ de: 10, a: 11.5 } as CorridaEnriquecida);
    expect(valid).toEqual({ de: 10, a: 11.5, isDraft: false });

    const newEndRun = resolveRunPlotBounds({ de: 350, a: '' as unknown as number } as CorridaEnriquecida);
    expect(newEndRun).toEqual({ de: 350, a: 351.5, isDraft: true });

    const zeroDe = resolveRunPlotBounds({ de: 0, a: '' as unknown as number } as CorridaEnriquecida);
    expect(zeroDe).toEqual({ de: 0, a: 1.5, isDraft: true });

    const missingDe = resolveRunPlotBounds({ de: '' as unknown as number, a: '' as unknown as number } as CorridaEnriquecida);
    expect(missingDe).toBeNull();
  });

  it('prevents dense black dividers in compressed Todo view and computes centered RUN pan windows', () => {
    expect(shouldDrawRunDivider(0, 12, 20)).toBe(false);
    expect(shouldDrawRunDivider(1, 1.5, 1.5)).toBe(false);
    expect(shouldDrawRunDivider(5, 1.5, 5.2)).toBe(true);
    expect(shouldDrawRunDivider(1, 8, 2)).toBe(true);

    const win = computeRunZoomWindow({ de: 100, a: 101.2, isDraft: false }, 250);
    expect(win.center).toBeCloseTo(100.6, 4);
    expect(win.span).toBeGreaterThanOrEqual(1.8);
    expect(win.span).toBeLessThanOrEqual(4.5);
  });
});
