import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeDrillholeWeightedTcr,
  computeRunMetricBalance,
  formatDepth2,
  getAllowedJrc10State,
  getContrastTextForHex,
  getDefaultGeologoForNewRun,
  getFieldAlerts,
  getFilling2Availability,
  getPredominantRunSeverity,
  getResWeatheringCompat,
  getRunAlerts,
  getRunPhotoKey,
  getRunStructuralMatches,
  getStructure2Availability,
  getSuggestedJrc10ForRugosity,
  getTcrInterpretation,
  hexToRgba,
  partitionRunAlerts,
  resolveDynamicLggFieldBounds,
} from '../../src/features/lgg/interactive/interactiveHelpers';
import {
  computeRunZoomWindow,
  resolveRunPlotBounds,
  shouldDrawRunDivider,
} from '../../src/features/shared/interactive/BoreholeCoreColumn';
import type { CorridaEnriquecida } from '../../src/features/lgg/useLggState';
import type { Corrida, Discontinuidad } from '../../src/types/taladro';
import type { ValidationAlert } from '../../src/types/validation';
import {
  getStoredLggRunIndex,
  moveStoredLggRunIndex,
  removeStoredLggRunIndex,
  setStoredLggRunIndex,
} from '../../src/utils/storageManager';
import {
  clearSondajePhotoDrafts,
  getSondajePhotoDrafts,
  hasSondajePhotoDrafts,
  makePhotoDraftId,
  mergeServerAndDraftPhotos,
  moveSondajePhotoDrafts,
  type PhotoDraftRecord,
} from '../../src/utils/photoDraftStore';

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

    const numFieldSrc = readFileSync(path.join(srcRoot, 'features/shared/interactive/PolicyNumericField.tsx'), 'utf8');
    expect(numFieldSrc).toContain('onWheel={(e) => e.currentTarget.blur()}');
    expect(numFieldSrc).toContain('sanitizeNumericTyping');
    expect(numFieldSrc).toContain('confirmNumericWithSpec');
    expect(numFieldSrc).toContain('S/I');

    const coreSrc = readFileSync(path.join(srcRoot, 'features/shared/interactive/BoreholeCoreColumn.tsx'), 'utf8');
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
    expect(metricSrc).toContain('xl:grid-cols-12');
    expect(metricSrc).toContain('xl:border-l');
    expect(metricSrc).toContain('lgg-dropdown-surface');
    expect(metricSrc).toContain('rqdTone');
    expect(metricSrc).toContain('frfTone');
    expect(metricSrc).toContain('suggestedSmallFrag > 1e-4');
    expect(metricSrc).toContain('showStepper');
    expect(metricSrc).toContain('FormulaTooltipTrigger');
    expect(metricSrc).toContain('lgg_frf');
    expect(metricSrc).not.toContain('Autocalculado: Hasta');

    const litoSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunLithologySection.tsx'), 'utf8');
    expect(litoSrc).toContain('ComputedField');
    expect(litoSrc).toContain('Factor K');
    expect(litoSrc).toContain('xl:grid-cols-12');
    expect(litoSrc).toContain('xl:border-l');
    expect(litoSrc).toContain('Clasificación de litología de roca y grado de resistencia ISRM');
    expect(litoSrc).toContain('StrengthIsrmSelector');
    expect(litoSrc).not.toContain('puntaje ISRM');
    expect(litoSrc).not.toContain('R×W:');
    expect(litoSrc).not.toContain('Sin selección');

    const structPanelSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunStructuresPanel.tsx'), 'utf8');
    expect(structPanelSrc).toContain('onOpenInEst');

    const drawerSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunListDrawer.tsx'), 'utf8');
    expect(drawerSrc).toContain('RecordListDrawer');
    const recordDrawerSrc = readFileSync(path.join(srcRoot, 'features/shared/interactive/RecordListDrawer.tsx'), 'utf8');
    expect(recordDrawerSrc).toContain('lgg-drawer-panel');
    expect(recordDrawerSrc).toContain('lgg-drawer-backdrop');

    const uiSrc = readFileSync(path.join(srcRoot, 'features/shared/interactive/stationUi.tsx'), 'utf8');
    expect(uiSrc).toContain('glass-panel');
    expect(uiSrc).toContain('border-l-4');
    expect(uiSrc).not.toContain('>AUTO<');
    expect(uiSrc).toContain('SiButton');
    expect(uiSrc).toContain('CircleDashed');

    const cssSrc = readFileSync(path.join(srcRoot, 'features/shared/interactive/interactive.css'), 'utf8');
    expect(cssSrc).not.toContain('.lgg-toolbar');
    expect(cssSrc).not.toContain('font-size:11px');
    expect(cssSrc).toContain('.lgg-input-surface');
    expect(cssSrc).toContain('.lgg-station-canvas');
    expect(cssSrc).toContain('.lgg-core-well');
    expect(cssSrc).toContain('.lgg-computed-emerald');
    expect(cssSrc).toContain('.lgg-btn-cyan');
    expect(cssSrc).toContain('.lgg-btn-rose');
    expect(cssSrc).toContain('.lgg-si-btn');
    expect(cssSrc).toContain('.lgg-loss-striped');

    const coreSrcCheck = readFileSync(path.join(srcRoot, 'features/shared/interactive/BoreholeCoreColumn.tsx'), 'utf8');
    expect(coreSrcCheck).not.toContain('Clase I');
    expect(coreSrcCheck).not.toContain('Óptima');
    expect(coreSrcCheck).not.toContain('Crítica');

    const structSecSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunStructureSection.tsx'), 'utf8');
    expect(structSecSrc).toContain('Tipo Estructura 1');
    expect(structSecSrc).toContain('Tipo Estructura 2');
    expect(structSecSrc).toContain('Tipos de estructura y distribución de fracturas naturales');
    expect(structSecSrc).toContain('SiButton');
    expect(structSecSrc).toContain('getStructure2Availability');
    expect(structSecSrc).toContain('FormulaTooltipTrigger');
    expect(structSecSrc).toContain('lgg_sum_frac');
    expect(structSecSrc).toContain('xl:grid-cols-12');
    expect(structSecSrc).toContain('xl:border-l');

    const isrmControlsSrc = readFileSync(path.join(srcRoot, 'features/shared/interactive/IsrmControls.tsx'), 'utf8');
    expect(isrmControlsSrc).toContain('Clasificación ISRM');
    expect(isrmControlsSrc).toContain('getAllowedJrc10State');
    expect(isrmControlsSrc).toContain('getFilling2Availability');
    expect(isrmControlsSrc).toContain('SiButton');
    expect(isrmControlsSrc).toContain('optgroup');
    expect(isrmControlsSrc).toContain('readOnly');

    const jointSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunJointSection.tsx'), 'utf8');
    expect(jointSrc).toContain('4. Condición de Juntas');
    expect(jointSrc).toContain('RugosityJrcSelector');
    expect(jointSrc).toContain('FillingSelectors');
    expect(jointSrc).toContain('xl:grid-cols-12');
    expect(jointSrc).toContain('xl:border-l');

    const condSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunConditionRmrSection.tsx'), 'utf8');
    expect(condSrc).toContain('5. Intemperismo, Agua y RMR');
    expect(condSrc).toContain("Meteorización ISRM, presencia de agua y RMR calculado del '76 y '89 de Bieniawski");
    expect(condSrc).toContain('WeatheringIsrmSelector');
    expect(condSrc).toContain('WaterIsrmSelector');
    expect(condSrc).toContain('FormulaTooltipTrigger');
    expect(condSrc).toContain('rmrChipTone');
    expect(condSrc).toContain('xl:grid-cols-12');
    expect(condSrc).toContain('items-stretch');
    expect(condSrc).toContain('xl:border-l');
    expect(condSrc).not.toContain('GeologoCombobox');

    const geologoSecSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunGeologoNotesSection.tsx'), 'utf8');
    expect(geologoSecSrc).toContain('6. Geólogo y Comentarios');
    expect(geologoSecSrc).toContain('Responsable del logueo de la corrida y observaciones técnicas');
    expect(geologoSecSrc).toContain('GeologoCombobox');
    expect(geologoSecSrc).toContain('apiBase={apiBase}');
    expect(geologoSecSrc).toContain('lgg-station-field-geologo');
    expect(geologoSecSrc).toContain('lgg-station-field-comentarios');

    const geoComboSrc = readFileSync(path.join(srcRoot, 'features/shared/interactive/GeologoCombobox.tsx'), 'utf8');
    expect(geoComboSrc).toContain('/api/catalogs/geotecnicos');
    expect(geoComboSrc).toContain('Crear geólogo');
    expect(geoComboSrc).toContain('openUp');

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
    expect(stationSrc).toContain('RunJointSection');
    expect(stationSrc).toContain('RunGeologoNotesSection');
    expect(stationSrc).toContain('useState(272)');
    expect(stationSrc).toContain('whitespace-nowrap');
    expect(stationSrc).toContain('Estruc. ({structuralMatches.length}) + Foto');
    expect(stationSrc).toContain('ResizeObserver');
    expect(stationSrc).toContain("mobilePane === 'attach'");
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

  it('enforces preventive dynamic bounds for de, a, recovery/RQD, cwf espesor, and SE/parity fractures', () => {
    const prevRun: Partial<Corrida> = { de: 0, a: 1.4 };
    const firstDe = resolveDynamicLggFieldBounds('de', { de: 0.5 }, null, true);
    expect(firstDe.lockedValue).toBe(0);
    expect(firstDe.fixValue).toBe(0);

    const contDe = resolveDynamicLggFieldBounds('de', { de: 1.5 }, prevRun, false);
    expect(contDe.lockedValue).toBe(1.4);
    expect(contDe.fixValue).toBe(1.4);

    const alignedDe = resolveDynamicLggFieldBounds('de', { de: 1.4 }, prevRun, false);
    expect(alignedDe.lockedValue).toBe(1.4);
    expect(alignedDe.fixValue).toBeUndefined();

    const aBounds = resolveDynamicLggFieldBounds('a', { de: 10.0, a: 12.2 }, prevRun, false);
    expect(aBounds.min).toBe(10.01);
    expect(aBounds.max).toBe(11.6);
    expect(aBounds.fixValue).toBe(11.6);

    const recBounds = resolveDynamicLggFieldBounds('rec_m', { de: 10, a: 11.2, rec_m: 1.5 });
    expect(recBounds.max).toBe(1.2);
    expect(recBounds.fixValue).toBe(1.2);

    const rqdBounds = resolveDynamicLggFieldBounds('rqd_m', { de: 10, a: 11.2, rec_m: 1.1, rqd_m: 0.05 });
    expect(rqdBounds.max).toBe(1.1);
    expect(rqdBounds.rejectBetween).toMatchObject({ gt: 0, lt: 0.1 });
    expect(rqdBounds.fixValue).toBe(0.1);

    const fragBounds = resolveDynamicLggFieldBounds('small_frag_m', {
      de: 10,
      a: 11.2,
      rec_m: 1.1,
      rqd_m: 0.8,
      small_frag_m: 0.5,
    });
    expect(fragBounds.max).toBe(0.3);
    expect(fragBounds.fixValue).toBe(0.3);

    const cwfEsp = resolveDynamicLggFieldBounds('espesor', { relleno1: 'cwf', espesor: 0.5 });
    expect(cwfEsp.lockedValue).toBe(0);
    expect(cwfEsp.allowMinusOneOverride).toBe(false);
    expect(cwfEsp.fixValue).toBe(0);

    const normalEsp = resolveDynamicLggFieldBounds('espesor', {
      tipo_est1: 'JN',
      relleno1: 'OX',
      abertura: 0.4,
      espesor: 0.9,
    });
    expect(normalEsp.max).toBe(0.4);
    expect(normalEsp.fixValue).toBe(0.4);

    const seFrac = resolveDynamicLggFieldBounds('frac_nat', { tipo_est1: 'SE', frac_nat: 2 });
    expect(seFrac.lockedValue).toBe(0);
    expect(seFrac.fixValue).toBe(0);

    const siDip = resolveDynamicLggFieldBounds('frac_buz30', { frac_nat: -1, frac_buz30: 0 });
    expect(siDip.disabled).toBe(true);
    expect(siDip.lockedValue).toBe(-1);
  });

  it('derives JRC10 allowed buttons, secondary lock states, contrast colors, and 2-decimal depths', () => {
    expect(getAllowedJrc10State('')).toEqual({ status: 'LOCKED_NO_RUG', allowed: [] });
    expect(getAllowedJrc10State(-1)).toEqual({ status: 'ONLY_SI', allowed: [-1] });
    expect(getAllowedJrc10State(1)).toEqual({ status: 'OPTIONS', allowed: [19] });
    expect(getAllowedJrc10State(7)).toEqual({ status: 'OPTIONS', allowed: [5, 7] });

    expect(getStructure2Availability('')).toEqual({ lockedToSi: true, blockedCode: null });
    expect(getStructure2Availability('SE')).toEqual({ lockedToSi: true, blockedCode: null });
    expect(getStructure2Availability('-1')).toEqual({ lockedToSi: true, blockedCode: null });
    expect(getStructure2Availability('JN')).toEqual({ lockedToSi: false, blockedCode: 'JN' });

    expect(getFilling2Availability('')).toEqual({ lockedToSi: true, blockedCode: null });
    expect(getFilling2Availability('cwf')).toEqual({ lockedToSi: true, blockedCode: null });
    expect(getFilling2Availability('-1')).toEqual({ lockedToSi: true, blockedCode: null });
    expect(getFilling2Availability('ox')).toEqual({ lockedToSi: false, blockedCode: 'OX' });

    expect(getContrastTextForHex('#7030A0')).toBe('#ffffff');
    expect(getContrastTextForHex('#FF6699')).toBe('#0f172a');
    expect(getContrastTextForHex('#BBFFFF')).toBe('#0f172a');
    expect(hexToRgba('#FF6699', 0.08)).toBe('rgba(255, 102, 153, 0.08)');

    expect(formatDepth2(12)).toBe('12.00');
    expect(formatDepth2('5.5')).toBe('5.50');
    expect(formatDepth2('')).toBe('—');
  });

  it('partitions critical, warning and vacio alerts cleanly and prioritizes predominant status like QA/QC circle', () => {
    const sample: ValidationAlert[] = [
      { fieldId: 'lgg-cell-rec_m-0', type: 'CRITICA', message: 'Rec > Perf' },
      { fieldId: 'lgg-cell-rqd_m-0', type: 'ALERTA', message: 'RQD > Rec' },
      { fieldId: 'lgg-cell-lito1-0', type: 'VACIO', message: 'Lito 1 vacío' },
      { fieldId: 'lgg-cell-agua_obs-0', type: 'ADVERTENCIA', message: 'Agua inusual' },
    ];
    const parts = partitionRunAlerts(sample);
    expect(parts.critical).toHaveLength(2);
    expect(parts.vacio).toHaveLength(1);
    expect(parts.warning).toHaveLength(1);

    expect(getPredominantRunSeverity(3, 5, 4)).toBe('CRITICA');
    expect(getPredominantRunSeverity(0, 5, 4)).toBe('VACIO');
    expect(getPredominantRunSeverity(0, 0, 4)).toBe('ADVERTENCIA');
    expect(getPredominantRunSeverity(0, 0, 0)).toBeNull();
  });

  it('computes 2-decimal run TCR (%) and drillhole weighted TCR without altering -1 sum indeterminacy', () => {
    const r5 = computeRunMetricBalance({ de: 0, a: 0.6, rec_m: 0.55, rqd_m: 0, lrf_m: 0.6, small_frag_m: -1 });
    expect(r5.tcrPct).toBe(91.67);
    expect(r5.sumClassified).toBeNull();
    expect(getTcrInterpretation(r5.tcrPct)).toBe('Recuperación parcial');
    expect(getTcrInterpretation(100)).toBe('Recuperación completa');
    expect(getTcrInterpretation(30)).toBe('Recuperación baja: revisar');

    const weighted = computeDrillholeWeightedTcr([
      { de: 0, a: 0.6, rec_m: 0.55 },
      { de: 3.2, a: 4.2, rec_m: 0.3 },
      { de: 7.1, a: 8.1, rec_m: 1.0 },
    ]);
    expect(weighted).toEqual({ totalRecM: 1.85, totalPerfM: 2.6, weightedTcrPct: 71.15 });
  });

  it('persists, clamps, renames, and clears active LGG run index per drillhole in localStorage', () => {
    const store = new Map<string, string>();
    const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });
    try {
      expect(getStoredLggRunIndex('CHGT25-002', 0)).toBeNull();
      expect(getStoredLggRunIndex('CHGT25-002', 10)).toBe(0);

      setStoredLggRunIndex('chgt25-002', 7);
      expect(getStoredLggRunIndex('CHGT25-002', 10)).toBe(7);
      expect(getStoredLggRunIndex('CHGT25-002', 5)).toBe(4);

      moveStoredLggRunIndex('CHGT25-002', 'CHGT25-002B');
      expect(getStoredLggRunIndex('CHGT25-002', 10)).toBe(0);
      expect(getStoredLggRunIndex('CHGT25-002B', 10)).toBe(7);

      removeStoredLggRunIndex('CHGT25-002B');
      expect(getStoredLggRunIndex('CHGT25-002B', 10)).toBe(0);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });

  it('merges server run photos with IndexedDB draft overlays and verifies UI/fullscreen/draft wiring', async () => {
    const serverPhotos = {
      id_10: { url: '/api/uploads/lgg_cajas/FE25-001/id_10.jpg', caption: 'Caja 10' },
      id_11: { url: '/api/uploads/lgg_cajas/FE25-001/id_11.jpg', caption: 'Caja 11' },
      id_12: { url: '/api/uploads/lgg_cajas/FE25-001/id_12.jpg', caption: 'Caja 12' },
    };
    const fakeBlob = new Blob(['demo'], { type: 'image/png' });
    const drafts: PhotoDraftRecord[] = [
      { id: makePhotoDraftId('FE25-001', 'id_10'), sondaje: 'FE25-001', runKey: 'id_10', action: 'delete', caption: '', updatedAt: 1 },
      { id: makePhotoDraftId('FE25-001', 'id_11'), sondaje: 'FE25-001', runKey: 'id_11', action: 'caption', caption: 'Caja 11 editada', updatedAt: 2 },
      { id: makePhotoDraftId('FE25-001', 'draft_99'), sondaje: 'FE25-001', runKey: 'draft_99', action: 'upsert', caption: 'Nueva caja 99', blob: fakeBlob, updatedAt: 3 },
    ];

    const { merged, createdBlobUrls } = mergeServerAndDraftPhotos(
      serverPhotos,
      drafts,
      () => 'blob://fake-draft-99'
    );
    expect(merged.id_10).toBeUndefined();
    expect(merged.id_11).toEqual({
      url: '/api/uploads/lgg_cajas/FE25-001/id_11.jpg',
      caption: 'Caja 11 editada',
      pendingSync: true,
    });
    expect(merged.id_12).toEqual(serverPhotos.id_12);
    expect(merged.draft_99).toEqual({
      url: 'blob://fake-draft-99',
      caption: 'Nueva caja 99',
      pendingSync: true,
    });
    expect(createdBlobUrls).toEqual(['blob://fake-draft-99']);

    // Node safety guard when IndexedDB is unavailable
    expect(await getSondajePhotoDrafts('FE25-001')).toEqual([]);
    expect(await hasSondajePhotoDrafts('FE25-001')).toBe(false);
    await expect(moveSondajePhotoDrafts('A', 'B')).resolves.toBeUndefined();
    await expect(clearSondajePhotoDrafts('A')).resolves.toBeUndefined();

    const coreSrc = readFileSync(path.join(srcRoot, 'features/shared/interactive/BoreholeCoreColumn.tsx'), 'utf8');
    expect(coreSrc).toContain('export function RunTelemetryCard');
    expect(coreSrc).toContain("variant?: 'tooltip' | 'panel'");
    expect(coreSrc).toContain("large ? 'w-full h-full max-w-full max-h-full'");

    const stationSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/LggInteractiveStation.tsx'), 'utf8');
    expect(stationSrc).toContain('<RunTelemetryCard');
    expect(stationSrc).toContain('variant="panel"');
    expect(stationSrc).toContain('serverTaladroName');

    const photoCardSrc = readFileSync(path.join(srcRoot, 'features/lgg/interactive/RunPhotoCard.tsx'), 'utf8');
    expect(photoCardSrc).toContain('upsertPhotoDraft');
    expect(photoCardSrc).toContain('markPhotoDeletedDraft');
    expect(photoCardSrc).not.toContain('/api/lgg-photos/');
  });
});
