/**
 * diffUtils.ts — Calculador canónico de diferencias para Logueo (Collar/LGG/EST vs PLT).
 *
 * Utiliza exactamente las mismas especificaciones (logueoSpecs.ts) que el hash de dirty state.
 */
import type { EnsayoPlt, Taladro } from '../types/taladro';
import type { ArrayRowDelta, PersistenceScope, ScalarFieldChange } from '../persistence/canonical';
import {
  diffCoreSections,
  diffPltSection,
  logueoDraftStore,
} from '../persistence/logueoSpecs';
import { getCachedTaladroRaw, getSnapshotStorageKey } from './storageManager.ts';

function readLegacyJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export type FieldChange = ScalarFieldChange;

export interface SectionDiff {
  added: number;
  deleted: number;
  modifiedRows: number;
  fieldsChanged: number;
  details: string[];
  rowDeltas?: ArrayRowDelta[];
}

export interface TaladroDiffSummary {
  taladroName: string;
  isNew: boolean;
  isNewTaladro: boolean;
  totalFieldsChanged: number;
  totalRowsAdded: number;
  totalRowsDeleted: number;
  collar: {
    changed: boolean;
    changes: FieldChange[];
  };
  surveys: SectionDiff;
  corridas: SectionDiff;
  discontinuidades: SectionDiff;
  ensayosPlt: SectionDiff;
}

export interface AllTaladrosDiffSummary {
  unsavedTaladrosCount: number;
  unsavedTaladrosNames: string[];
  totalFieldsChanged: number;
  totalRowsAdded: number;
  totalRowsDeleted: number;
  detailsByTaladro: TaladroDiffSummary[];
}

const EMPTY_SECTION: SectionDiff = {
  added: 0,
  deleted: 0,
  modifiedRows: 0,
  fieldsChanged: 0,
  details: [],
  rowDeltas: [],
};

export function computeTaladroDiff(
  before: Taladro | Partial<Taladro> | null | undefined,
  after: Taladro | Partial<Taladro> | null | undefined,
  options?: { scope?: 'all' | PersistenceScope }
): TaladroDiffSummary {
  const scope = options?.scope ?? 'all';
  const name = String(after?.name || before?.name || 'Desconocido').trim() || 'Desconocido';

  const coreDiff =
    scope === 'plt'
      ? {
          collarChanges: [] as FieldChange[],
          surveys: { ...EMPTY_SECTION },
          corridas: { ...EMPTY_SECTION },
          discontinuidades: { ...EMPTY_SECTION },
        }
      : diffCoreSections(before, after);

  const pltDiff =
    scope === 'core'
      ? { ...EMPTY_SECTION }
      : diffPltSection(before?.ensayos_plt, after?.ensayos_plt);

  const isNew = !before;
  const totalFieldsChanged =
    coreDiff.collarChanges.length +
    coreDiff.surveys.fieldsChanged +
    coreDiff.corridas.fieldsChanged +
    coreDiff.discontinuidades.fieldsChanged +
    pltDiff.fieldsChanged;

  const totalRowsAdded =
    coreDiff.surveys.added +
    coreDiff.corridas.added +
    coreDiff.discontinuidades.added +
    pltDiff.added;

  const totalRowsDeleted =
    coreDiff.surveys.deleted +
    coreDiff.corridas.deleted +
    coreDiff.discontinuidades.deleted +
    pltDiff.deleted;

  return {
    taladroName: name,
    isNew,
    isNewTaladro: isNew,
    totalFieldsChanged,
    totalRowsAdded,
    totalRowsDeleted,
    collar: {
      changed: coreDiff.collarChanges.length > 0,
      changes: coreDiff.collarChanges,
    },
    surveys: coreDiff.surveys,
    corridas: coreDiff.corridas,
    discontinuidades: coreDiff.discontinuidades,
    ensayosPlt: pltDiff,
  };
}

export function computeScopedDiffSummary(
  scope: PersistenceScope,
  activeName: string,
  activeDraft: Partial<Taladro> | null | undefined,
  activeBaseline: Partial<Taladro> | null | undefined
): AllTaladrosDiffSummary {
  const pendingIds = logueoDraftStore.getPendingIds(scope);
  const detailsByTaladro: TaladroDiffSummary[] = [];
  const seen = new Set<string>();

  let totalFieldsChanged = 0;
  let totalRowsAdded = 0;
  let totalRowsDeleted = 0;

  const pushSummary = (name: string, before: Partial<Taladro> | null | undefined, after: Partial<Taladro> | null | undefined) => {
    const clean = name.trim().toUpperCase();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    const diff = computeTaladroDiff(before, after, { scope });
    if (diff.totalFieldsChanged > 0 || diff.totalRowsAdded > 0 || diff.totalRowsDeleted > 0 || diff.isNew) {
      detailsByTaladro.push(diff);
      totalFieldsChanged += diff.totalFieldsChanged;
      totalRowsAdded += diff.totalRowsAdded;
      totalRowsDeleted += diff.totalRowsDeleted;
    }
  };

  for (const id of pendingIds) {
    if (scope === 'core') {
      const env = logueoDraftStore.getDraft<Partial<Taladro>>('core', id);
      if (env) {
        const after = id === activeName.trim().toUpperCase() && activeDraft ? activeDraft : env.draft;
        const before = id === activeName.trim().toUpperCase() && activeBaseline !== undefined ? activeBaseline : env.baseline;
        pushSummary(id, before, after);
        continue;
      }
      // Fallback compat con keys legacy solo para core
      const rawDraft = readLegacyJson<Taladro>(getCachedTaladroRaw(id));
      const rawSnap =
        typeof localStorage !== 'undefined'
          ? readLegacyJson<Taladro>(localStorage.getItem(getSnapshotStorageKey(id)))
          : null;
      if (rawDraft) pushSummary(id, rawSnap, rawDraft);
    } else {
      const env = logueoDraftStore.getDraft<Partial<EnsayoPlt>[]>('plt', id);
      if (env) {
        const afterRows =
          id === activeName.trim().toUpperCase() && activeDraft ? activeDraft.ensayos_plt || [] : env.draft || [];
        const beforeRows =
          id === activeName.trim().toUpperCase() && activeBaseline !== undefined
            ? activeBaseline?.ensayos_plt || []
            : env.baseline || [];
        pushSummary(
          id,
          { name: id, ensayos_plt: beforeRows as EnsayoPlt[] },
          { name: id, ensayos_plt: afterRows as EnsayoPlt[] }
        );
      }
    }
  }

  // Asegurar inclusión del taladro activo si tiene cambios aún no volcados en lista
  if (activeName && activeDraft) {
    pushSummary(activeName, activeBaseline, activeDraft);
  }

  return {
    unsavedTaladrosCount: detailsByTaladro.length,
    unsavedTaladrosNames: detailsByTaladro.map((d) => d.taladroName),
    totalFieldsChanged,
    totalRowsAdded,
    totalRowsDeleted,
    detailsByTaladro,
  };
}

export function computeAllTaladrosDiff(
  unsavedNames: string[],
  activeTaladro: Taladro | null,
  activeSnapshot: Taladro | null
): AllTaladrosDiffSummary {
  const detailsByTaladro: TaladroDiffSummary[] = [];
  let totalFieldsChanged = 0;
  let totalRowsAdded = 0;
  let totalRowsDeleted = 0;

  const activeKey = String(activeTaladro?.name || '').trim().toUpperCase();
  const seen = new Set<string>();

  for (const rawName of unsavedNames) {
    const clean = String(rawName || '').trim().toUpperCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);

    let draftObj: Partial<Taladro> | null = null;
    let snapObj: Partial<Taladro> | null = null;

    if (clean === activeKey && activeTaladro) {
      draftObj = activeTaladro;
      snapObj = activeSnapshot;
    } else {
      const coreEnv = logueoDraftStore.getDraft<Partial<Taladro>>('core', clean);
      if (coreEnv) {
        draftObj = coreEnv.draft;
        snapObj = coreEnv.baseline;
      } else {
        draftObj = readLegacyJson<Taladro>(getCachedTaladroRaw(clean));
        snapObj =
          typeof localStorage !== 'undefined'
            ? readLegacyJson<Taladro>(localStorage.getItem(getSnapshotStorageKey(clean)))
            : null;
      }
    }

    if (draftObj) {
      const diff = computeTaladroDiff(snapObj, draftObj, { scope: 'all' });
      detailsByTaladro.push(diff);
      totalFieldsChanged += diff.totalFieldsChanged;
      totalRowsAdded += diff.totalRowsAdded;
      totalRowsDeleted += diff.totalRowsDeleted;
    }
  }

  return {
    unsavedTaladrosCount: detailsByTaladro.length,
    unsavedTaladrosNames: detailsByTaladro.map((d) => d.taladroName),
    totalFieldsChanged,
    totalRowsAdded,
    totalRowsDeleted,
    detailsByTaladro,
  };
}
