import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  extractEstAlertFieldName,
  findSameDepthStructures,
  getAllowedFormaState,
  getBlockedStrengthsForContext,
  getBlockedWeatheringForStrength,
  getDefaultGeotecnicoForNewEst,
  getEstAlerts,
  getEstDurezaVsLggCompat,
  getEstFieldAlerts,
  getLggMaxDepth,
  isEstDepthNoDataAllowed,
  resolveDynamicEstFieldBounds,
  resolveMatchedCorridaForEst,
} from '../../src/features/structural/interactive/estInteractiveHelpers';
import {
  applyEstLithoCascadeOnRow,
  applyRunAssignmentToRow,
  findBoundaryMatchingLggRuns,
  normalizeEstGeotecnico,
  suggestNextEstDepth,
  syncStructuralRowsWithCorridas,
} from '../../src/features/structural/estUiHelpers';
import { computeRunTelemetryMetrics } from '../../src/utils/formulaEngine';
import type { Discontinuidad, ValidationAlert } from '../../src/types';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_SRC = path.resolve(TEST_DIR, '../../src');

const readSrc = (relPath: string): string =>
  fs.readFileSync(path.join(FRONTEND_SRC, relPath), 'utf8');

describe('Phase 15 - LG EST interactive station helpers & wiring', () => {
  it('computes allowed forma options from ISRM rugosity and -1 S/I state', () => {
    expect(getAllowedFormaState('1')).toEqual({ status: 'OPTIONS', allowed: [6] });
    expect(getAllowedFormaState('4')).toEqual({ status: 'OPTIONS', allowed: [3, 4] });
    expect(getAllowedFormaState('8')).toEqual({ status: 'OPTIONS', allowed: [1] });
    expect(getAllowedFormaState('-1')).toEqual({ status: 'ONLY_SI', allowed: [-1] });
    expect(getAllowedFormaState('')).toEqual({
      status: 'ANY',
      allowed: [1, 2, 3, 4, 5, 6],
    });
  });

  it('allows -1 depth only when tipo_estructura is SE or lithology is OVD/QT', () => {
    expect(isEstDepthNoDataAllowed({ tipo_estructura: 'SE', lito1: 'MZB' })).toBe(true);
    expect(isEstDepthNoDataAllowed({ tipo_estructura: 'JN', lito1: 'OVD' })).toBe(true);
    expect(isEstDepthNoDataAllowed({ tipo_estructura: 'JN', lito1: 'QT' })).toBe(true);
    expect(isEstDepthNoDataAllowed({ tipo_estructura: 'JN', lito1: 'MZB' })).toBe(false);
  });

  it('evaluates wall strength compatibility against inherited LGG rock strength', () => {
    expect(getEstDurezaVsLggCompat('R4', 'R3')).toEqual({ diff: 1, status: 'VALIDO' });
    expect(getEstDurezaVsLggCompat('R5', 'R3')).toEqual({ diff: 2, status: 'ADVERTENCIA' });
    expect(getEstDurezaVsLggCompat('R6', 'R3')).toEqual({ diff: 3, status: 'ALERTA' });
    expect(getEstDurezaVsLggCompat('-1', 'R3')).toEqual({ diff: null, status: null });
    expect(getEstDurezaVsLggCompat('R4', '')).toEqual({ diff: null, status: null });
  });

  it('resolves dynamic bounds for SE structures, cwf/clean aperture/thickness, exemptions, and depth -1 override', () => {
    const seDisc: Partial<Discontinuidad> = {
      tipo_estructura: 'SE',
      lito1: 'MZB',
      relleno1: 'cwf',
      abertura: '0',
    };
    expect(resolveDynamicEstFieldBounds('alfa', seDisc)).toEqual({
      min: 0,
      max: 90,
      lockedValue: -1,
      lockReason: 'Tipo SE requiere ángulos en S/I (-1)',
      fixValue: undefined,
      fixLabel: undefined,
    });
    expect(
      resolveDynamicEstFieldBounds('alfa', { ...seDisc, alfa: 45 }),
    ).toMatchObject({
      lockedValue: -1,
      fixValue: -1,
    });
    expect(resolveDynamicEstFieldBounds('beta', seDisc).lockedValue).toBe(-1);
    expect(resolveDynamicEstFieldBounds('dip', seDisc)).toEqual({
      disabled: true,
      disabledReason: 'No aplica en tipo SE',
    });
    expect(resolveDynamicEstFieldBounds('azimuth', seDisc)).toEqual({
      disabled: true,
      disabledReason: 'No aplica en tipo SE',
    });
    expect(resolveDynamicEstFieldBounds('abertura', seDisc)).toMatchObject({
      min: 0,
      max: 0,
    });
    expect(resolveDynamicEstFieldBounds('espesor', seDisc)).toMatchObject({
      min: 0,
      max: 0,
      lockedValue: 0,
    });

    expect(
      resolveDynamicEstFieldBounds('espesor', {
        tipo_estructura: 'JN',
        relleno1: 'cwf',
        abertura: 2.5,
        espesor: 1.5,
      }),
    ).toMatchObject({
      min: 0,
      max: 0,
      lockedValue: 0,
      fixValue: 0,
    });

    expect(
      resolveDynamicEstFieldBounds('espesor', {
        tipo_estructura: 'JN',
        relleno1: 'Cal',
        abertura: 2.5,
      }),
    ).toMatchObject({
      min: 0,
      max: 2.5,
    });

    for (const exemptType of ['VN', 'SZ', 'F+10']) {
      const bounds = resolveDynamicEstFieldBounds('espesor', {
        tipo_estructura: exemptType,
        relleno1: 'Cal',
        abertura: 2.5,
      });
      expect(bounds.disabled).toBeUndefined();
      expect(bounds.max).toBe(9999.99);
    }

    expect(
      resolveDynamicEstFieldBounds(
        'profundidad',
        { tipo_estructura: 'SE', lito1: 'MZB' },
        { de: 10, a: 12 },
      ).allowMinusOneOverride,
    ).toBe(true);
    expect(
      resolveDynamicEstFieldBounds(
        'profundidad',
        { tipo_estructura: 'JN', lito1: 'MZB' },
        { de: 10, a: 12 },
      ),
    ).toMatchObject({
      min: 0,
      max: 999.99,
      allowMinusOneOverride: false,
    });
  });

  it('resolves LGG parent run matches, max depth, default geotecnico, and row/field alerts', () => {
    const corridas = [
      { id: 1, de: 0, a: 1.5, lito1: 'OVD', resistencia: 'R2' },
      { id: 2, de: 1.5, a: 3.2, lito1: 'MZB', resistencia: 'R4' },
    ];
    expect(getLggMaxDepth(corridas)).toBe(3.2);
    expect(resolveMatchedCorridaForEst({ profundidad: 2.1 }, corridas)?.index).toBe(1);
    expect(resolveMatchedCorridaForEst({ de: 0, a: 1.5, profundidad: -1 }, corridas)?.index).toBe(0);

    expect(
      getDefaultGeotecnicoForNewEst([{ geotecnico: 'JP' }, { geotecnico: '' }], 'MK'),
    ).toBe('JP');
    expect(getDefaultGeotecnicoForNewEst([{ geotecnico: '-1' }], 'MK')).toBe('MK');

    const alerts: ValidationAlert[] = [
      {
        id: 'est-1',
        module: 'EST',
        type: 'ALERTA',
        fieldId: 'struct-cell-alfa-2',
        field: 'alfa',
        message: 'Alfa fuera de rango',
      },
      {
        id: 'est-2',
        module: 'EST',
        type: 'ADVERTENCIA',
        fieldId: 'struct-cell-dureza_pared-2',
        message: 'Dureza difiere de LGG',
      },
      {
        id: 'lgg-1',
        module: 'LGG',
        type: 'ALERTA',
        fieldId: 'lgg-cell-rqd-2',
        message: 'Otra alerta de LGG',
      },
    ];
    const row2 = getEstAlerts(alerts, 2);
    expect(row2).toHaveLength(2);
    expect(extractEstAlertFieldName(row2[0])).toBe('alfa');
    expect(extractEstAlertFieldName(row2[1])).toBe('dureza_pared');
    expect(getEstFieldAlerts(row2, 'dureza_pared')).toHaveLength(1);
  });

  it('wires StructuralView and EstInteractiveStation into the shared interactive architecture', () => {
    const structuralViewSrc = readSrc('features/structural/StructuralView.tsx');
    expect(structuralViewSrc).toContain("useState<'interactivo' | 'tabla'>('interactivo')");
    expect(structuralViewSrc).toContain('EstInteractiveStation');
    expect(structuralViewSrc).toContain('tabBarExtra');

    const stationSrc = readSrc('features/structural/interactive/EstInteractiveStation.tsx');
    expect(stationSrc).toContain('focusMode="structure"');
    expect(stationSrc).toContain('selectedDiscIndex');
    expect(stationSrc).toContain('EstTelemetryCard');
    expect(stationSrc).toContain('Vista Tabla');
    expect(stationSrc).toContain('¿Eliminar {estLabel}?');

    for (const sectionFile of [
      'features/structural/interactive/EstDepthLinkSection.tsx',
      'features/structural/interactive/EstOrientationSection.tsx',
      'features/structural/interactive/EstJointSection.tsx',
      'features/structural/interactive/EstConditionNotesSection.tsx',
    ]) {
      expect(readSrc(sectionFile)).toContain('policyModule="est"');
    }

    const depthLinkSrc = readSrc('features/structural/interactive/EstDepthLinkSection.tsx');
    expect(depthLinkSrc).toContain('Ubicación en LGG (auto)');
    expect(depthLinkSrc).not.toContain('est-station-quick-run');

    const conditionNotesSrc = readSrc('features/structural/interactive/EstConditionNotesSection.tsx');
    expect(conditionNotesSrc).toContain('id="est-station-field-comentario"');
    expect(conditionNotesSrc).toContain('type="text"');
    expect(conditionNotesSrc).not.toContain('<textarea');

    const orientationSrc = readSrc('features/structural/interactive/EstOrientationSection.tsx');
    expect(orientationSrc).toContain('EstOrientationDiagram');

    const diagramSrc = readSrc('features/structural/interactive/EstOrientationDiagram.tsx');
    expect(diagramSrc).toContain('FullscreenButton');
    expect(diagramSrc).toContain('FullscreenModal');
    expect(diagramSrc).toContain('handleAlfaPointerDown');
    expect(diagramSrc).toContain('handleBetaPointerDown');

    const coreSrc = readSrc('features/shared/interactive/BoreholeCoreColumn.tsx');
    expect(coreSrc).toContain('darkenHex');
    expect(coreSrc).toContain('st.darkStroke');
    expect(coreSrc).toContain('StructureMarkerTooltip');
    expect(coreSrc).toContain('export function EstTelemetryCard');
    expect(coreSrc).toContain('const svgWidth = large ? 276 : 196');
    expect(coreSrc).not.toContain('Pared ISRM');
    expect(coreSrc).not.toContain('JRC10 · Forma');
    expect(coreSrc).not.toContain('Intemp. / Agua');
    expect(coreSrc).not.toContain('bg-slate-100');
    expect(coreSrc).not.toContain("strokeDasharray={hasDip ? undefined : '3 2'}");

    expect(depthLinkSrc).toContain('<select');
    expect(depthLinkSrc).toContain('Restaurar LGG');

    const parentPhotoSrc = readSrc('features/structural/interactive/EstParentPhotoCard.tsx');
    expect(parentPhotoSrc).toContain('CorridaStructuresListCard');
    expect(parentPhotoSrc).toContain('No se registró foto a esta corrida');
    expect(parentPhotoSrc).toContain('est-run-metrics-grid');
    expect(parentPhotoSrc).toContain('fullscreen-grid');
    expect(parentPhotoSrc).toContain('shrink-0');
    expect(parentPhotoSrc).toContain('bg-black/75');
    expect(parentPhotoSrc).not.toContain('bg-[#0f172a]/85');
    expect(parentPhotoSrc).not.toContain('bg-slate-50');
    expect(parentPhotoSrc).not.toContain('bg-slate-100');

    const runPhotoSrc = readSrc('features/lgg/interactive/RunPhotoCard.tsx');
    expect(runPhotoSrc).toContain('bg-black/75');
    expect(runPhotoSrc).not.toContain('bg-[#0f172a]/85');

    expect(stationSrc).toContain('leftContainerWidth >= 396');
    expect(stationSrc).toContain('lg:w-[272px]');
    expect(stationSrc).toContain('bg-navy-800 group-hover:bg-cyan-500');
    expect(stationSrc).not.toContain('Volver a {returnToLggContext.corridaLabel}');
    expect(stationSrc).toContain('layout="fullscreen-grid"');
    expect(stationSrc).toContain('est-theme');
    expect(stationSrc).toContain('lgg-btn-petrol');
    expect(stationSrc).toContain('ESTRUCTURA');

    const cssSrc = readSrc('features/shared/interactive/interactive.css');
    expect(cssSrc).toContain('.est-theme');
    expect(cssSrc).toContain('.lgg-btn-petrol');
    expect(cssSrc).toContain('#02a49d');

    const listCardSrc = readSrc('features/shared/interactive/CorridaStructuresListCard.tsx');
    expect(listCardSrc).toContain('parseScalarState');
    expect(listCardSrc).not.toContain('features/lgg');
    expect(listCardSrc).not.toContain('features/structural');

    const colsSrc = readSrc('features/structural/structuralColumns.tsx');
    expect(colsSrc).toContain('getProjectLithologyOptions');

    const viewSrc = readSrc('features/structural/StructuralView.tsx');
    expect(viewSrc).toContain("'lito1'");
    expect(viewSrc).toContain("'lito2'");
    expect(viewSrc).toContain("'lito3'");
    expect(viewSrc).toContain('computeRunTelemetryMetrics');

    expect(coreSrc).toContain('computeRunTelemetryMetrics');
    expect(coreSrc).toContain('w-[308px]');
  });

  it('computes identical Rec%, RQD% and RMR89 telemetry fallback for raw LGG runs inside EST', () => {
    const completeRun = {
      de: 158.5,
      a: 160.1,
      rec_m: 1.6,
      rqd_m: 1.54,
      lrf_m: 0,
      frac_nat: 4,
      lito1: 'LMT',
      resistencia: 'R4',
      tipo_est1: 'JN',
      abertura: 1,
      rugosidad: 4,
      espesor: 1,
      intemperismo: 'SWD',
      relleno1: 'OX',
      agua_obs: 'WTM',
    };
    const res = computeRunTelemetryMetrics(completeRun, 97.0);
    expect(res.rec_pct).toBe(100);
    expect(res.rqd_pct).toBe(96);
    expect(typeof res.rmr89Score).toBe('number');
    expect(res.rmr89Class).not.toBe('ERROR');

    const partialRun = { de: 10, a: 11.6, rec_m: 1.44, rqd_m: 1.2 };
    const partialRes = computeRunTelemetryMetrics(partialRun, 97.0);
    expect(partialRes.rec_pct).toBe(90);
    expect(partialRes.rqd_pct).toBe(75);
    expect(partialRes.rmr89Score).toBe('ERR');
  });

  it('allows overriding Lito 1/2/3 in LG EST with cascading options and preserves custom lithos on hydration', () => {
    const corridas = [
      { id: 1, corrida: 1, de: 0, a: 1.5, lito1: 'MZD', lito2: 'MZD', lito3: 'MZD', resistencia: 'R4' },
    ];
    const customDisc = {
      id: 99,
      profundidad: 0.8,
      de: 0,
      a: 1.5,
      corrida: 1,
      lito1: 'LMT',
      lito2: 'MBC',
      lito3: 'MBL',
      dureza_pared: 'R4',
    };

    const preserved = syncStructuralRowsWithCorridas([customDisc], corridas, {
      preserveExistingLitos: true,
      preserveExistingDureza: true,
    });
    expect(preserved[0]).toMatchObject({ lito1: 'LMT', lito2: 'MBC', lito3: 'MBL' });

    const syncedDefault = syncStructuralRowsWithCorridas([customDisc], corridas);
    expect(syncedDefault[0]).toMatchObject({ lito1: 'MZD', lito2: 'MZD', lito3: 'MZD' });

    const cascaded = applyEstLithoCascadeOnRow(customDisc, 'lito1', 'OVD', 'Ferrobamba');
    expect(cascaded.lito1).toBe('OVD');
    expect(cascaded.litologia).toBe('OVD');
  });

  it('enforces responsive mobile grids, viewport-safe popovers, and high-contrast ISRM states', () => {
    const isrmSrc = readSrc('features/shared/interactive/IsrmControls.tsx');
    expect(isrmSrc).toContain('grid-cols-4 sm:grid-cols-7');
    expect(isrmSrc).toContain('grid-cols-3 sm:grid-cols-6');
    expect(isrmSrc).toContain('grid-cols-3 sm:grid-cols-5');
    expect(isrmSrc).not.toContain('min-w-[230px]');
    expect(isrmSrc).not.toContain('min-w-[220px]');
    expect(isrmSrc).not.toContain('min-w-[200px]');
    expect(isrmSrc).not.toContain('min-w-[215px]');
    expect(isrmSrc).toContain('bg-lime-700 text-white');
    expect(isrmSrc).toContain('bg-amber-700 text-white');

    const orientationSrc = readSrc('features/structural/interactive/EstOrientationSection.tsx');
    expect(orientationSrc).toContain('grid-cols-1 min-[360px]:grid-cols-2');
    expect(orientationSrc).not.toContain('min-w-[220px]');
    expect(orientationSrc).toContain('bg-amber-700 text-white');

    for (const stationFile of [
      'features/structural/interactive/EstInteractiveStation.tsx',
      'features/lgg/interactive/LggInteractiveStation.tsx',
    ]) {
      const src = readSrc(stationFile);
      expect(src).toContain('fixed left-3 right-3 top-28 sm:top-full sm:left-auto sm:right-0 sm:absolute');
      expect(src).toContain('fixed left-3 right-3 top-32 sm:top-full sm:left-auto sm:right-0 sm:absolute');
      expect(src).toContain('max-w-[calc(100vw-1.5rem)]');
      expect(src).toContain('flex-1 lg:flex-none lg:shrink-0');
    }

    const estSrc = readSrc('features/structural/interactive/EstInteractiveStation.tsx');
    expect(estSrc).toContain('lgg-btn-emerald border inline-flex');
  });

  it('prevents duplicate next depths, disambiguates shared run boundaries, and guards ISRM contradictions', () => {
    const corridas = [
      { corrida: 1, de: 0, a: 1.5, lito1: 'MZB', lito2: 'MZB', lito3: 'MZB_EQ', resistencia: 'R2' },
      { corrida: 2, de: 1.5, a: 3.0, lito1: 'LMT', lito2: 'GSK', lito3: 'LMT_M', resistencia: 'R4' },
      { corrida: 3, de: 4.5, a: 6.0, lito1: 'OVD', lito2: 'OVD', lito3: 'OVD', resistencia: 'R1' },
    ];

    // Suggest next free depth without repeating existing depths and skipping gaps
    expect(suggestNextEstDepth(corridas, [])).toBe(0);
    expect(suggestNextEstDepth(corridas, [{ profundidad: 1.4 }])).toBe(1.5);
    expect(suggestNextEstDepth(corridas, [{ profundidad: 3.0 }])).toBe(4.5);
    expect(suggestNextEstDepth(corridas, [{ profundidad: 6.0 }])).toBe('');

    // Boundary disambiguation at 1.50 (closing run #1 vs opening run #2)
    const boundary = findBoundaryMatchingLggRuns(1.5, corridas);
    expect(boundary.closing?.index).toBe(0);
    expect(boundary.opening?.index).toBe(1);

    const assignedOpening = applyRunAssignmentToRow(
      { de: 1.5, a: 3.0, corrida: 2, lito1: 'LMT', lito2: 'GSK', lito3: 'LMT_M', dureza_pared: 'R4' },
      corridas[0],
      corridas[1]
    );
    expect(assignedOpening).toMatchObject({
      de: 0,
      a: 1.5,
      corrida: 1,
      lito1: 'MZB',
      dureza_pared: 'R2',
    });

    // Preserves customized litho when reassigning boundary run
    const assignedWithCustomLito = applyRunAssignmentToRow(
      { de: 1.5, a: 3.0, corrida: 2, lito1: 'HFL', lito2: 'HFL', lito3: 'HFL', dureza_pared: 'R4' },
      corridas[0],
      corridas[1]
    );
    expect(assignedWithCustomLito).toMatchObject({ de: 0, a: 1.5, corrida: 1, lito1: 'HFL' });

    // Preserves closing boundary choice (#1 [0, 1.5]) when hydrating from DB or syncing LGG
    const hydratedClosing = syncStructuralRowsWithCorridas(
      [{ id: 5001, de: 0, a: 1.5, corrida: 1, profundidad: 1.5, lito1: 'MZB', lito2: 'MZB', lito3: 'MZB_EQ', dureza_pared: 'R2' }],
      corridas,
      { preserveExistingLitos: true, preserveExistingDureza: true }
    );
    expect(hydratedClosing[0]).toMatchObject({ id: 5001, de: 0, a: 1.5, corrida: 1 });

    // Ensures useStructuralState preserves DB PKs on clone/delete
    const structStateSrc = readSrc('features/structural/useStructuralState.ts');
    expect(structStateSrc).not.toContain('id: idx + 1');
    expect(structStateSrc).not.toContain('id: i + 1');

    // Dynamic max EOH bound on profundidad
    const pBounds = resolveDynamicEstFieldBounds('profundidad', { tipo_estructura: 'JN', lito1: 'MZB' }, corridas[0], corridas);
    expect(pBounds.max).toBe(6);

    // Same-depth structures detection (distinguishes intersection vs exact duplicate)
    const sameMatches = findSameDepthStructures(
      { id: 2, profundidad: 1.5, tipo_estructura: 'JN', alfa: 45, beta: 120 },
      [
        { id: 1, profundidad: 1.5, tipo_estructura: 'JN', alfa: 45, beta: 120 },
        { id: 2, profundidad: 1.5, tipo_estructura: 'JN', alfa: 45, beta: 120 },
        { id: 3, profundidad: 1.5, tipo_estructura: 'CON', alfa: 30, beta: 90 },
      ],
      1
    );
    expect(sameMatches).toHaveLength(2);
    expect(sameMatches[0].isExactDup).toBe(true);
    expect(sameMatches[1].isExactDup).toBe(false);

    // Extreme ISRM & +3 LGG hardness guards
    const blockedStrengths = getBlockedStrengthsForContext('RS', 'R1');
    expect(blockedStrengths.blocked.has('R2')).toBe(true);
    expect(blockedStrengths.blocked.has('R6')).toBe(true);
    expect(blockedStrengths.blocked.has('R1')).toBe(false);

    const blockedLggStrengths = getBlockedStrengthsForContext('SWD', 'R2');
    expect(blockedLggStrengths.blocked.has('R5')).toBe(true);
    expect(blockedLggStrengths.blocked.has('R4')).toBe(false);

    const blockedWeathering = getBlockedWeatheringForStrength('R4');
    expect(blockedWeathering.blocked.has('RS')).toBe(true);
    expect(blockedWeathering.blocked.has('SWD')).toBe(false);

    // Geotecnico normalization consistency
    expect(normalizeEstGeotecnico('  ta\n ')).toBe('TA');
    expect(normalizeEstGeotecnico('nan')).toBe('');

    // UI wiring checks
    const depthLinkUiSrc = readSrc('features/structural/interactive/EstDepthLinkSection.tsx');
    expect(depthLinkUiSrc).toContain('Límite entre corridas:');
    expect(depthLinkUiSrc).toContain('Cota de discontinuidad y herencia de tramo y litología desde LGG');
    expect(depthLinkUiSrc).toContain('lgg-computed-amber');

    const typeStrengthUiSrc = readSrc('features/structural/interactive/EstTypeStrengthSection.tsx');
    expect(typeStrengthUiSrc).toContain('blockedCodes={strengthGuard.blocked}');
    expect(typeStrengthUiSrc).toContain('Tipo de estructura y grado de resistencia ISRM');

    const condNotesUiSrc = readSrc('features/structural/interactive/EstConditionNotesSection.tsx');
    expect(condNotesUiSrc).toContain('disallowNumericAndMinusOne');
    expect(condNotesUiSrc).toContain('Meteorización ISRM, presencia de agua, geotécnico y observaciones');

    expect(structStateSrc).toContain("profundidad: '' as any");

    // Isolates row selection and active listeners per module so hidden tabs cannot clamp navigation
    const appSrc = readSrc('App.tsx');
    expect(appSrc).toContain('selectedLggRowIndex');
    expect(appSrc).toContain('selectedEstRowIndex');
    expect(appSrc).toContain('selectedPltRowIndex');
    expect(appSrc).toContain("isActive={currentView === 'lgg'}");
    expect(appSrc).toContain("isActive={currentView === 'lgest'}");

    const lggStationSrc = readSrc('features/lgg/interactive/LggInteractiveStation.tsx');
    expect(lggStationSrc).toContain('if (!isActive) return;');
    expect(readSrc('features/structural/interactive/EstInteractiveStation.tsx')).toContain('if (!isActive) return;');
  });
});
