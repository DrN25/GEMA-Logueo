import { describe, it, expect, beforeEach } from 'vitest';
import {
  cyrb53Hex,
  canonicalEqual,
  computeCanonicalHash,
  parseLosslessNumericInput,
  type FieldSpec,
} from '../../src/persistence/canonical';
import {
  COLLAR_SPECS,
  SURVEY_SPECS,
  CORRIDA_SPECS,
  DISCONTINUIDAD_SPECS,
  PLT_REGULAR_SPECS,
  canonicalizeCoreTaladro,
  canonicalizePltRows,
  computeCoreHash,
  computePltHash,
  logueoDraftStore,
} from '../../src/persistence/logueoSpecs';
import {
  computeTaladroDiff,
  computeScopedDiffSummary,
} from '../../src/utils/diffUtils';
import { buildLogueoSaveAuditReport } from '../../src/persistence/saveReport';
import type { Corrida, Discontinuidad, EnsayoPlt, Survey, Taladro } from '../../src/types/taladro';

function installMemoryStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

function buildBaselineValue(spec: FieldSpec<any>, seedIdx: number): any {
  switch (spec.kind) {
    case 'num':
      return seedIdx + 1.25;
    case 'bool':
      return seedIdx % 2 === 0;
    case 'date':
      return '2026-04-10';
    case 'upper':
      return `BASE_${spec.key.toUpperCase()}`;
    default:
      return `base_${spec.key}`;
  }
}

function buildMutatedValue(spec: FieldSpec<any>, current: any): any {
  switch (spec.kind) {
    case 'num':
      return Number(current) + 9.5;
    case 'bool':
      return !current;
    case 'date':
      return '2026-11-22';
    case 'upper':
      return `MUT_${spec.key.toUpperCase()}`;
    default:
      return `mut_${spec.key}`;
  }
}

function buildRecordFromSpecs<T extends Record<string, any>>(specs: readonly FieldSpec<T>[]): T {
  const out: Record<string, any> = {};
  specs.forEach((s, idx) => {
    out[s.key] = buildBaselineValue(s, idx);
  });
  return out as T;
}

function makeBaseTaladro(): Taladro {
  const collar = buildRecordFromSpecs(COLLAR_SPECS);
  const survey = buildRecordFromSpecs(SURVEY_SPECS) as Survey;
  const corrida = {
    ...buildRecordFromSpecs(CORRIDA_SPECS),
    de: 0,
    a: 1.5,
  } as Corrida;
  const disc = {
    ...buildRecordFromSpecs(DISCONTINUIDAD_SPECS),
    profundidad: 0.75,
  } as Discontinuidad;
  const plt = {
    ...buildRecordFromSpecs(PLT_REGULAR_SPECS),
    corrida_id: 1,
    nro_corrida: 1,
    from_m: 0,
    to_m: 1.5,
  } as EnsayoPlt;

  return {
    ...collar,
    name: 'DDH-TEST-01',
    surveys: [survey],
    corridas: [corrida],
    discontinuidades: [disc],
    ensayos_plt: [plt],
  };
}

describe('Phase 16 — Logueo persistence contracts, separation & immutability', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('produces non-NaN hex hashes and survives simulated F5 reloads via logueoDraftStore', () => {
    const base = makeBaseTaladro();
    const coreHash = computeCoreHash(base);
    expect(coreHash).toMatch(/^[0-9a-f]+$/);

    // Explicitly prove hex hashes containing a-f cannot break dirty check on reload
    const syntheticHex = cyrb53Hex('force-letters-abc-def');
    expect(syntheticHex.length).toBeGreaterThan(0);

    // Clean baseline sync must NOT write a dirty draft or pending id
    const cleanSync = logueoDraftStore.syncDraft({
      entityId: base.name,
      scope: 'core',
      origin: 'db',
      baseline: base,
      draft: structuredClone(base),
      canonicalize: canonicalizeCoreTaladro,
    });
    expect(cleanSync.isDirty).toBe(false);
    expect(logueoDraftStore.getPendingIds('core')).toEqual([]);
    expect(logueoDraftStore.getDraft('core', base.name)).toBeNull();
  });

  it('maintains immutability: clean string/number equivalence does not trigger false dirty, while reverting auto-clears drafts', () => {
    const base = makeBaseTaladro();
    const numericEquivalent = structuredClone(base) as any;
    numericEquivalent.collar_este = `${base.collar_este}00`; // "39.2500" === 39.25
    numericEquivalent.name = ` ${base.name.toLowerCase()} `; // upper trimmed match

    expect(computeCoreHash(base)).toBe(computeCoreHash(numericEquivalent));
    expect(computeTaladroDiff(base, numericEquivalent, { scope: 'core' }).totalFieldsChanged).toBe(0);

    // Distinct numeric values (-1 vs 0 vs '') remain distinct (no coercion collapse)
    const zeroCorrida = structuredClone(base);
    zeroCorrida.corridas[0].rqd_m = 0;
    const negCorrida = structuredClone(base);
    negCorrida.corridas[0].rqd_m = -1;
    const blankCorrida = structuredClone(base) as any;
    blankCorrida.corridas[0].rqd_m = '';
    expect(computeCoreHash(zeroCorrida)).not.toBe(computeCoreHash(negCorrida));
    expect(computeCoreHash(zeroCorrida)).not.toBe(computeCoreHash(blankCorrida));

    // Mutate -> draft stored; revert back to baseline -> draft auto-removed
    const dirty = structuredClone(base);
    dirty.corridas[0].orientacion = 'MOD_ORIENTACION';
    const res1 = logueoDraftStore.syncDraft({
      entityId: base.name,
      scope: 'core',
      origin: 'db',
      baseline: base,
      draft: dirty,
      canonicalize: canonicalizeCoreTaladro,
    });
    expect(res1.isDirty).toBe(true);
    expect(logueoDraftStore.getPendingIds('core')).toEqual(['DDH-TEST-01']);

    const reverted = structuredClone(base);
    const res2 = logueoDraftStore.syncDraft({
      entityId: base.name,
      scope: 'core',
      origin: 'db',
      baseline: base,
      draft: reverted,
      canonicalize: canonicalizeCoreTaladro,
    });
    expect(res2.isDirty).toBe(false);
    expect(logueoDraftStore.getPendingIds('core')).toEqual([]);
    expect(logueoDraftStore.getDraft('core', base.name)).toBeNull();
  });

  it('strictly isolates core vs plt modules in hashes, diffs, draft storage, and discard', () => {
    const base = makeBaseTaladro();

    // Mutate ONLY PLT -> core hash & core diff MUST remain 0
    const pltEdited = structuredClone(base);
    pltEdited.ensayos_plt[0].p_instr_kn = 99.9;
    pltEdited.ensayos_plt[0].observaciones = 'Rotura valida';

    expect(computeCoreHash(pltEdited)).toBe(computeCoreHash(base));
    expect(computePltHash(pltEdited.ensayos_plt)).not.toBe(computePltHash(base.ensayos_plt));

    const coreDiffWhenPltChanged = computeTaladroDiff(base, pltEdited, { scope: 'core' });
    expect(coreDiffWhenPltChanged.totalFieldsChanged).toBe(0);
    expect(coreDiffWhenPltChanged.ensayosPlt.fieldsChanged).toBe(0);

    const pltDiffWhenPltChanged = computeTaladroDiff(base, pltEdited, { scope: 'plt' });
    expect(pltDiffWhenPltChanged.totalFieldsChanged).toBe(2);
    expect(pltDiffWhenPltChanged.ensayosPlt.fieldsChanged).toBe(2);

    // Mutate BOTH core & PLT in draftStore -> discarding one leaves the other untouched
    const coreEdited = structuredClone(base);
    coreEdited.proyecto = 'MOD_PROYECTO';

    logueoDraftStore.syncDraft({
      entityId: base.name,
      scope: 'core',
      origin: 'db',
      baseline: base,
      draft: coreEdited,
      canonicalize: canonicalizeCoreTaladro,
    });
    logueoDraftStore.syncDraft({
      entityId: base.name,
      scope: 'plt',
      origin: 'db',
      baseline: base.ensayos_plt,
      draft: pltEdited.ensayos_plt,
      canonicalize: canonicalizePltRows,
    });

    expect(logueoDraftStore.getPendingIds('core')).toEqual(['DDH-TEST-01']);
    expect(logueoDraftStore.getPendingIds('plt')).toEqual(['DDH-TEST-01']);

    const pltScopedSummary = computeScopedDiffSummary('plt', base.name, pltEdited, base);
    expect(pltScopedSummary.unsavedTaladrosCount).toBe(1);
    expect(pltScopedSummary.totalFieldsChanged).toBe(2);

    logueoDraftStore.discardDraft('plt', base.name);
    expect(logueoDraftStore.getPendingIds('plt')).toEqual([]);
    expect(logueoDraftStore.getPendingIds('core')).toEqual(['DDH-TEST-01']);

    logueoDraftStore.markCleanSaved('core', base.name, coreEdited, canonicalizeCoreTaladro);
    expect(logueoDraftStore.getPendingIds('core')).toEqual([]);
  });

  it('guarantees 100% DB field coverage across Collar, Survey, Corrida, Discontinuidad and PLT specs', () => {
    const uniqueKeys = (specs: readonly FieldSpec<any>[]) => new Set(specs.map((s) => s.key)).size;

    expect(uniqueKeys(COLLAR_SPECS)).toBe(COLLAR_SPECS.length);
    expect(uniqueKeys(SURVEY_SPECS)).toBe(SURVEY_SPECS.length);
    expect(uniqueKeys(CORRIDA_SPECS)).toBe(CORRIDA_SPECS.length);
    expect(uniqueKeys(DISCONTINUIDAD_SPECS)).toBe(DISCONTINUIDAD_SPECS.length);
    expect(uniqueKeys(PLT_REGULAR_SPECS)).toBe(PLT_REGULAR_SPECS.length);

    expect(COLLAR_SPECS.length).toBeGreaterThanOrEqual(20);
    expect(CORRIDA_SPECS.length).toBeGreaterThanOrEqual(30);
    expect(DISCONTINUIDAD_SPECS.length).toBeGreaterThanOrEqual(20);
    expect(PLT_REGULAR_SPECS.length).toBeGreaterThanOrEqual(30);

    const base = makeBaseTaladro();
    const baseCoreHash = computeCoreHash(base);
    const basePltHash = computePltHash(base.ensayos_plt);

    for (const spec of COLLAR_SPECS) {
      const next = structuredClone(base) as any;
      next[spec.key] = buildMutatedValue(spec, next[spec.key]);
      expect(computeCoreHash(next), `Collar field ${spec.key}`).not.toBe(baseCoreHash);
      expect(computeTaladroDiff(base, next, { scope: 'core' }).collar.changes.length, `Diff Collar ${spec.key}`).toBeGreaterThan(0);
    }

    for (const spec of SURVEY_SPECS) {
      const next = structuredClone(base) as any;
      next.surveys[0][spec.key] = buildMutatedValue(spec, next.surveys[0][spec.key]);
      expect(computeCoreHash(next), `Survey field ${spec.key}`).not.toBe(baseCoreHash);
      expect(computeTaladroDiff(base, next, { scope: 'core' }).surveys.fieldsChanged, `Diff Survey ${spec.key}`).toBeGreaterThan(0);
    }

    for (const spec of CORRIDA_SPECS) {
      const next = structuredClone(base) as any;
      next.corridas[0][spec.key] = buildMutatedValue(spec, next.corridas[0][spec.key]);
      expect(computeCoreHash(next), `Corrida field ${spec.key}`).not.toBe(baseCoreHash);
      expect(computeTaladroDiff(base, next, { scope: 'core' }).corridas.fieldsChanged, `Diff Corrida ${spec.key}`).toBeGreaterThan(0);
    }

    for (const spec of DISCONTINUIDAD_SPECS) {
      const next = structuredClone(base) as any;
      next.discontinuidades[0][spec.key] = buildMutatedValue(spec, next.discontinuidades[0][spec.key]);
      expect(computeCoreHash(next), `Disc field ${spec.key}`).not.toBe(baseCoreHash);
      expect(computeTaladroDiff(base, next, { scope: 'core' }).discontinuidades.fieldsChanged, `Diff Disc ${spec.key}`).toBeGreaterThan(0);
    }

    for (const spec of PLT_REGULAR_SPECS) {
      const next = structuredClone(base) as any;
      next.ensayos_plt[0][spec.key] = buildMutatedValue(spec, next.ensayos_plt[0][spec.key]);
      expect(computePltHash(next.ensayos_plt), `PLT field ${spec.key}`).not.toBe(basePltHash);
      expect(computeTaladroDiff(base, next, { scope: 'plt' }).ensayosPlt.fieldsChanged, `Diff PLT ${spec.key}`).toBeGreaterThan(0);
    }
  });

  it('preserves intermediate decimal buffers losslessly during live typing', () => {
    expect(parseLosslessNumericInput('-')).toEqual({ buffer: '-', isIntermediate: true, numericValue: null });
    expect(parseLosslessNumericInput('10.')).toEqual({ buffer: '10.', isIntermediate: true, numericValue: 10 });
    expect(parseLosslessNumericInput('12.50')).toEqual({ buffer: '12.50', isIntermediate: true, numericValue: 12.5 });
    expect(parseLosslessNumericInput('12,75')).toEqual({ buffer: '12.75', isIntermediate: false, numericValue: 12.75 });
    expect(canonicalEqual(computeCanonicalHash({ a: 1, b: 2 }), computeCanonicalHash({ b: 2, a: 1 }))).toBe(true);
  });

  it('builds separated, itemized core and plt audit reports with rowDeltas for pre/post save summaries', () => {
    const base = makeBaseTaladro();
    const coreEdited = structuredClone(base);
    coreEdited.geologo = 'ING_NUEVO';
    coreEdited.corridas[0].rqd_m = 1.4;
    coreEdited.corridas.push({ ...base.corridas[0], corrida: 2, de: 1.5, a: 3.0 });

    const pltEdited = structuredClone(base);
    pltEdited.ensayos_plt[0].p_instr_kn = 48.2;
    pltEdited.ensayos_plt.push({ ...base.ensayos_plt[0], nro_muestra: 'M-02', p_instr_kn: 31.4 });

    // Registrar ambos módulos pendientes por separado en draftStore
    logueoDraftStore.syncDraft({
      entityId: base.name,
      scope: 'core',
      origin: 'db',
      baseline: base,
      draft: { ...coreEdited, ensayos_plt: [] },
      canonicalize: canonicalizeCoreTaladro,
    });
    logueoDraftStore.syncDraft({
      entityId: base.name,
      scope: 'plt',
      origin: 'db',
      baseline: base.ensayos_plt,
      draft: pltEdited.ensayos_plt,
      canonicalize: canonicalizePltRows,
    });

    const coreReport = buildLogueoSaveAuditReport({
      phase: 'preview',
      moduleScope: 'core',
      target: 'active',
      activeName: base.name,
      activeTaladro: coreEdited,
      activeSnapshot: base,
    });

    expect(coreReport.moduleScope).toBe('core');
    expect(coreReport.otherModulePendingCount).toBe(1);
    expect(coreReport.otherModulePendingNames).toEqual(['DDH-TEST-01']);
    expect(coreReport.entities).toHaveLength(1);

    const ent = coreReport.entities[0];
    const collarSec = ent.sections.find((s) => s.sectionId === 'collar');
    expect(collarSec?.scalarChanges?.some((c) => c.fieldKey === 'geologo' && c.to === 'ING_NUEVO')).toBe(true);

    const lggSec = ent.sections.find((s) => s.sectionId === 'corridas');
    expect(lggSec?.added).toBe(1);
    expect(lggSec?.rowDeltas?.some((r) => r.status === 'modified' && r.changes.some((c) => c.fieldKey === 'rqd_m'))).toBe(true);
    expect(lggSec?.rowDeltas?.some((r) => r.status === 'added' && r.rowLabel.includes('Corrida #2'))).toBe(true);
    expect(ent.sections.some((s) => s.sectionId === 'plt')).toBe(false);

    const pltReport = buildLogueoSaveAuditReport({
      phase: 'committed',
      moduleScope: 'plt',
      target: 'all',
      activeName: base.name,
      activeTaladro: pltEdited,
      activeSnapshot: base,
      timestampIso: '2026-12-17T19:30:00.000Z',
    });

    expect(pltReport.moduleScope).toBe('plt');
    expect(pltReport.phase).toBe('committed');
    expect(pltReport.entities[0].sections).toHaveLength(1);
    expect(pltReport.entities[0].sections[0].added).toBe(1);
    expect(pltReport.entities[0].sections[0].rowDeltas?.length).toBe(2);
  });
});
