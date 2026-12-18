import type { PersistenceScope } from './canonical';
import { diffCoreSections, diffPltSection, logueoDraftStore } from './logueoSpecs';
import {
  arrayDiffToSectionReport,
  scalarChangesToReport,
  type SaveAuditReport,
  type SaveEntityReport,
  type SaveSectionReport,
} from './saveReportTypes';
import type { EnsayoPlt, Taladro } from '../types/taladro';
import { getCachedTaladroRaw, getSnapshotStorageKey } from '../utils/storageManager';

export type {
  SaveAuditReport,
  SaveEntityReport,
  SaveRowDelta,
  SaveRowFieldChange,
  SaveSectionReport,
} from './saveReportTypes';

function readJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function buildLogueoEntityReport(
  name: string,
  moduleScope: PersistenceScope,
  before: Partial<Taladro> | null | undefined,
  after: Partial<Taladro> | null | undefined,
  options?: {
    isNew?: boolean;
    errorMessage?: string;
    committed?: boolean;
  }
): SaveEntityReport {
  const cleanName = String(name || after?.name || before?.name || 'Desconocido').trim() || 'Desconocido';
  const sections: SaveSectionReport[] = [];
  let totalFieldsChanged = 0;
  let totalRowsAdded = 0;
  let totalRowsDeleted = 0;

  if (moduleScope === 'core') {
    const coreDiff = diffCoreSections(before ?? null, after ?? null);
    let collarScalar = scalarChangesToReport(coreDiff.collarChanges);
    if (!before) {
      collarScalar = collarScalar.filter((c) => c.to !== '(vacío)' && c.to !== '-1 (S/D)');
    }
    if (collarScalar.length > 0) {
      sections.push({
        sectionId: 'collar',
        sectionLabel: 'Cabecera / Collar',
        added: 0,
        modifiedRows: 1,
        deleted: 0,
        fieldsChanged: collarScalar.length,
        scalarChanges: collarScalar,
      });
      totalFieldsChanged += collarScalar.length;
    }

    const arraySections: [string, string, typeof coreDiff.surveys][] = [
      ['surveys', 'Trayectorias (Survey)', coreDiff.surveys],
      ['corridas', 'Logueo Geotécnico General (LGG)', coreDiff.corridas],
      ['discontinuidades', 'Logueo Estructural (EST)', coreDiff.discontinuidades],
    ];

    for (const [id, label, diff] of arraySections) {
      const sec = arrayDiffToSectionReport(id, label, diff);
      if (sec) {
        sections.push(sec);
        totalFieldsChanged += sec.fieldsChanged;
        totalRowsAdded += sec.added;
        totalRowsDeleted += sec.deleted;
      }
    }
  } else {
    const pltDiff = diffPltSection(before?.ensayos_plt || [], after?.ensayos_plt || []);
    const sec = arrayDiffToSectionReport('plt', 'Ensayos PLT Regulares', pltDiff);
    if (sec) {
      sections.push(sec);
      totalFieldsChanged += sec.fieldsChanged;
      totalRowsAdded += sec.added;
      totalRowsDeleted += sec.deleted;
    }
  }

  const errorMessage = options?.errorMessage;
  const status: SaveEntityReport['status'] = errorMessage
    ? 'error'
    : options?.committed
      ? 'saved'
      : 'pending';

  return {
    entityName: cleanName,
    isNew: Boolean(options?.isNew ?? !before),
    status,
    errorMessage,
    totalFieldsChanged,
    totalRowsAdded,
    totalRowsDeleted,
    sections,
  };
}

export interface BuildLogueoAuditParams {
  phase: 'preview' | 'committed';
  moduleScope: PersistenceScope;
  target: 'active' | 'all';
  activeName?: string;
  activeTaladro?: Taladro | null;
  activeSnapshot?: Taladro | null;
  isActiveNew?: boolean;
  entityErrors?: Record<string, string>;
  otherModulePendingNames?: string[];
  timestampIso?: string;
}

export function buildLogueoSaveAuditReport({
  phase,
  moduleScope,
  target,
  activeName = '',
  activeTaladro = null,
  activeSnapshot = null,
  isActiveNew = false,
  entityErrors = {},
  otherModulePendingNames,
  timestampIso,
}: BuildLogueoAuditParams): SaveAuditReport {
  const activeKey = String(activeName || activeTaladro?.name || '').trim().toUpperCase();
  const otherScope: PersistenceScope = moduleScope === 'core' ? 'plt' : 'core';
  const otherNames = otherModulePendingNames ?? logueoDraftStore.getPendingIds(otherScope);
  const entities: SaveEntityReport[] = [];
  const seen = new Set<string>();

  const pushEntity = (
    name: string,
    before: Partial<Taladro> | null | undefined,
    after: Partial<Taladro> | null | undefined,
    isNew: boolean
  ) => {
    const clean = name.trim().toUpperCase();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    const errMsg = entityErrors[clean] ?? entityErrors[name];
    const report = buildLogueoEntityReport(clean, moduleScope, before, after, {
      isNew,
      errorMessage: errMsg,
      committed: phase === 'committed' && !errMsg,
    });
    if (
      report.sections.length > 0 ||
      report.isNew ||
      Boolean(errMsg) ||
      (phase === 'committed' && target === 'active')
    ) {
      entities.push(report);
    }
  };

  if (target === 'active' && activeKey) {
    pushEntity(activeKey, activeSnapshot, activeTaladro, isActiveNew || !activeSnapshot);
  } else {
    const pendingIds = logueoDraftStore.getPendingIds(moduleScope);
    for (const id of pendingIds) {
      if (moduleScope === 'core') {
        const env = logueoDraftStore.getDraft<Partial<Taladro>>('core', id);
        if (env) {
          const isCurr = id === activeKey && Boolean(activeTaladro);
          const before = isCurr && activeSnapshot ? activeSnapshot : env.baseline;
          const after = isCurr && activeTaladro ? activeTaladro : env.draft;
          pushEntity(id, before, after, env.origin === 'new' || !before);
          continue;
        }
        const rawDraft = readJson<Taladro>(getCachedTaladroRaw(id));
        const rawSnap =
          typeof localStorage !== 'undefined'
            ? readJson<Taladro>(localStorage.getItem(getSnapshotStorageKey(id)))
            : null;
        if (rawDraft) {
          pushEntity(id, rawSnap, rawDraft, !rawSnap);
        }
      } else {
        const env = logueoDraftStore.getDraft<Partial<EnsayoPlt>[]>('plt', id);
        if (env) {
          const isCurr = id === activeKey && Boolean(activeTaladro);
          const beforeRows =
            isCurr && activeSnapshot ? activeSnapshot.ensayos_plt || [] : env.baseline || [];
          const afterRows =
            isCurr && activeTaladro ? activeTaladro.ensayos_plt || [] : env.draft || [];
          pushEntity(
            id,
            { name: id, ensayos_plt: beforeRows as EnsayoPlt[] },
            { name: id, ensayos_plt: afterRows as EnsayoPlt[] },
            false
          );
        }
      }
    }

    if (activeKey && activeTaladro && !seen.has(activeKey)) {
      pushEntity(activeKey, activeSnapshot, activeTaladro, isActiveNew || !activeSnapshot);
    }
  }

  return {
    phase,
    moduleScope,
    moduleLabel: moduleScope === 'plt' ? 'Ensayos PLT Regulares' : 'Logueo / Estructural',
    target,
    timestampIso,
    otherModuleLabel: moduleScope === 'plt' ? 'Logueo / Estructural' : 'Ensayos PLT Regulares',
    otherModulePendingCount: otherNames.length,
    otherModulePendingNames: otherNames,
    entities,
  };
}
