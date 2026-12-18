import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import ImportModulePlaceholder from './features/import-export/ImportModulePlaceholder';
import {
  formatCampanaName,
  getCurrentCalendarYear,
  getDynamicFallbackCampanas,
  mergeAndSortCampanas,
} from './utils/campanaUtils';

import Sidebar from './components/layout/Sidebar';
import NoTaladroSelectedView from './components/layout/NoTaladroSelectedView';
import ConnectionLostOverlay from './components/common/ConnectionLostOverlay';
import { getStoredDarkMode, persistTheme } from './utils/theme';
import { CONNECTION_CONFIG } from './config/connection';
import {
  apiFetch,
  confirmConnection,
  onConnectionChange,
  pingBackendFast,
  setConnectionState,
} from './utils/apiClient';
import Topbar from './components/layout/Topbar';
import MainDashboard, {
  EMPTY_ADVANCED_FILTERS,
  type AdvancedFiltersState,
  type DashboardSortCol,
} from './features/dashboard/MainDashboard';
import CollarView from './features/collar/CollarView';
import LggView from './features/lgg/LggView';
import StructuralView from './features/structural/StructuralView';
import RmrAnalysis from './features/rmr/RmrAnalysis';
import ValidationPanel from './components/common/ValidationPanel';
import { dispatchFocusGridCell } from './components/common/grid/types';
import CatalogsModal from './components/common/CatalogsModal';
import FormulasModal from './components/common/FormulasModal';
import SaveResultModal from './components/common/SaveResultModal';
import DiscardModal from './components/common/DiscardModal';
import SaveConfirmModal from './components/common/SaveConfirmModal';
import ProjectMismatchModal from './components/common/ProjectMismatchModal';
import ProjectSwitchConfirmModal from './components/common/ProjectSwitchConfirmModal';
import {
  PROJECT_ALL_OPTION,
  buildProjectScopeHeaders,
  getStoredProjectScope,
  normalizeConcreteProject,
  persistProjectScope,
  resolveDefaultCreationProject,
  taladroMatchesProjectScope,
  type ConcreteProject,
  type ProjectScope,
} from './utils/projectScope';
import PltView from './features/plt/PltView';
import { savePltRegistro, type PltSearchParams, type PltSubTab } from './features/plt/pltApi';
import { normalizeEstStrengthOrKeep } from './features/structural/estUiHelpers';
import RqdDashboard from './features/dashboard/RqdDashboard';
import ReportsPdf from './features/reports/ReportsPdf';
import AuditoriaHub from './features/auditor/AuditoriaHub';

import type { QaQcAlert } from './types/validation';
import { useTaladroValidation } from './hooks/useTaladroValidation';
import { fetchTaladroPreview, type ValidationIssue } from './services/validationApi';
import { normalizeImportedStructuralRows } from './utils/excelImportNormalizer';
import { syncStructuralRowsWithCorridas } from './features/structural/estUiHelpers';
import type { SsotValidationGate } from './components/common/SaveConfirmModal';
import { resolveLithologyCascade } from './utils/catalogData';
import { calculateRowRmr } from './utils/formulaEngine';
import { computeTaladroHash } from './utils/hashUtils';
import {
  canonicalizeCoreTaladro,
  canonicalizePltRows,
  logueoDraftStore,
} from './persistence/logueoSpecs';
import {
  buildLogueoSaveAuditReport,
  type SaveAuditReport,
} from './persistence/saveReport';
import type { PersistenceScope } from './persistence/canonical';
import {
  computeTaladroDiff,
  computeScopedDiffSummary,
  type TaladroDiffSummary,
} from './utils/diffUtils';
import {
  clearSinglePhotoDraft,
  clearSondajePhotoDrafts,
  getSondajePhotoDrafts,
  hasSondajePhotoDrafts,
  moveSondajePhotoDrafts,
} from './utils/photoDraftStore';
import {
  addPendingTaladro,
  removePendingTaladro,
  getUnsavedTaladros,
  safeSetItem,
  evictTaladro,
  getCachedTaladroRaw,
  setCachedTaladro,
  setCachedSnapshotData,
  setCachedSnapshotHash,
  getTaladroStorageKey,
  getSnapshotStorageKey,
  getStoredLggRunIndex,
  setStoredLggRunIndex,
  moveStoredLggRunIndex,
  removeStoredLggRunIndex,
} from './utils/storageManager';
import {
  isTaladroPending,
  discardLocalTaladro,
  getLocalOnlyPendingSummaries,
  getPendingTaladroNames,
  verifyTaladroNameCollisions,
  clearTaladroValidation
} from './utils/taladroRegistry';

import type {
  Survey,
  Corrida,
  Discontinuidad,
  Collar,
  EnsayoPlt,
  Taladro,
  TaladroSummary,
} from './types/taladro';
export type { EnsayoPlt };

const API_BASE = import.meta.env.VITE_API_BASE || "";

async function flushPhotoDraftsAfterSave(
  sondajeName: string,
  apiBase: string,
  photoKeyMap: Record<string, string>,
  canonicalCorridas: Corrida[] = []
): Promise<boolean> {
  const drafts = await getSondajePhotoDrafts(sondajeName).catch(() => []);
  if (drafts.length === 0) return true;
  const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';
  const resolveTargetKey = (draftRunKey: string): string => {
    if (photoKeyMap[draftRunKey]) return photoKeyMap[draftRunKey];
    if (draftRunKey.startsWith('temp_')) {
      const num = draftRunKey.slice(5);
      const matched = canonicalCorridas.find((c) => String(c.corrida) === num && c.id != null);
      if (matched?.id != null) return `id_${matched.id}`;
    }
    return draftRunKey;
  };
  let allOk = true;
  for (const draft of drafts) {
    const targetKey = resolveTargetKey(draft.runKey);
    try {
      if (draft.action === 'delete') {
        const res = await fetch(
          `${cleanBase}/api/lgg-photos/${encodeURIComponent(sondajeName)}/${encodeURIComponent(targetKey)}`,
          { method: 'DELETE' }
        );
        if (!res.ok) {
          allOk = false;
          continue;
        }
        await clearSinglePhotoDraft(sondajeName, draft.runKey);
      } else if (draft.action === 'caption') {
        const res = await fetch(
          `${cleanBase}/api/lgg-photos/${encodeURIComponent(sondajeName)}/${encodeURIComponent(targetKey)}/caption`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ caption: draft.caption }),
          }
        );
        if (!res.ok) {
          allOk = false;
          continue;
        }
        await clearSinglePhotoDraft(sondajeName, draft.runKey);
      } else if (draft.action === 'upsert' && draft.blob) {
        const fd = new FormData();
        fd.append('file', draft.blob, draft.filename || 'caja.jpg');
        if (draft.caption) fd.append('caption', draft.caption);
        const res = await fetch(
          `${cleanBase}/api/lgg-photos/${encodeURIComponent(sondajeName)}/${encodeURIComponent(targetKey)}`,
          { method: 'POST', body: fd }
        );
        if (!res.ok) {
          allOk = false;
          continue;
        }
        await clearSinglePhotoDraft(sondajeName, draft.runKey);
      }
    } catch {
      allOk = false;
    }
  }
  return allOk;
}

export default function App() {
  const [currentView, setCurrentView] = useState<string>(() => {
    return localStorage.getItem('geolog_active_view') || 'dashboard';
  });
  const [pltSubTab, setPltSubTab] = useState<PltSubTab>(() => {
    const saved = localStorage.getItem('geolog_plt_subtab');
    return saved === 'resumen' || saved === 'registro' || saved === 'explorador'
      ? saved
      : 'resumen';
  });
  const [pltExplorerPreset, setPltExplorerPreset] = useState<Partial<PltSearchParams> | null>(null);
  useEffect(() => {
    try {
      localStorage.setItem('geolog_plt_subtab', pltSubTab);
    } catch {
      // ignore
    }
  }, [pltSubTab]);
  const [taladros, setTaladros] = useState<TaladroSummary[]>([]);
  const [activeTaladro, setActiveTaladro] = useState<Taladro | null>(() => {
    try {
      const savedName = localStorage.getItem('geolog_active_taladro_name');
      if (savedName) {
        const cachedStr = getCachedTaladroRaw(savedName);
        if (cachedStr) {
          const parsed = JSON.parse(cachedStr);
          if (!parsed.ensayos_plt) parsed.ensayos_plt = [];
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Error al restaurar taladro activo desde localStorage:", e);
    }
    return null;
  });
  const [originalName, setOriginalName] = useState<string | null>(() => {
    return localStorage.getItem('geolog_active_taladro_name') || null;
  });
  const [hasPendingPhotoDrafts, setHasPendingPhotoDrafts] = useState<boolean>(false);
  const [photoSyncNonce, setPhotoSyncNonce] = useState<number>(0);

  // Theme and UI States (modo claro por defecto, persistido en localStorage)
  const [darkMode, setDarkMode] = useState<boolean>(() => getStoredDarkMode());
  const [selectedProject, setSelectedProject] = useState<ProjectScope>(() => getStoredProjectScope());
  const [projectScopeNotice, setProjectScopeNotice] = useState<string | null>(null);
  const [pendingProjectSwitch, setPendingProjectSwitch] = useState<ProjectScope | null>(null);
  const [pendingSaveMismatchTarget, setPendingSaveMismatchTarget] = useState<ConcreteProject | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  // Auto-collapse sidebar when crossing below lg breakpoint so drawer never blocks workspace on resize
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setSidebarCollapsed(true);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);
  const [selectedLggRowIndex, setSelectedLggRowIndex] = useState<number | null>(() => {
    if (currentView === 'lgg' && activeTaladro?.name) {
      return getStoredLggRunIndex(activeTaladro.name, activeTaladro.corridas?.length ?? 0);
    }
    return null;
  });
  const [selectedEstRowIndex, setSelectedEstRowIndex] = useState<number | null>(null);
  const [selectedPltRowIndex, setSelectedPltRowIndex] = useState<number | null>(null);
  const handleSelectLggRow = useCallback((index: number) => {
    setSelectedLggRowIndex(index);
    if (currentView === 'lgg' && activeTaladro?.name) {
      setStoredLggRunIndex(activeTaladro.name, index);
    }
  }, [currentView, activeTaladro?.name]);
  useEffect(() => {
    if (currentView === 'lgg' && activeTaladro?.name) {
      setSelectedLggRowIndex(getStoredLggRunIndex(activeTaladro.name, activeTaladro.corridas?.length ?? 0));
    }
  }, [currentView, activeTaladro?.name]);
  const [lggReturnContext, setLggReturnContext] = useState<{
    corridaIndex: number;
    corridaLabel: string;
  } | null>(null);
  useEffect(() => {
    setLggReturnContext(null);
  }, [activeTaladro?.name]);
  const [showCatalogsModal, setShowCatalogsModal] = useState<boolean>(false);
  const [showFormulasModal, setShowFormulasModal] = useState<boolean>(false);

  // Catálogo de Campañas dinámico desde la BD (con fallback dinámico al año actual)
  const [availableCampanas, setAvailableCampanas] = useState<string[]>(() =>
    getDynamicFallbackCampanas()
  );

  const fetchCampanas = async (opts?: { throwOnError?: boolean }) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/catalogs/campanas`, {
        timeoutMs: 60_000,
        retries: 1,
        baseDelayMs: 1_500,
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setAvailableCampanas(mergeAndSortCampanas(data));
        }
      } else if (opts?.throwOnError) {
        throw new Error(`HTTP error ${res.status}`);
      }
    } catch (e) {
      console.warn("Could not fetch campanas catalog from backend:", e);
      if (opts?.throwOnError) throw e;
    }
  };

  const handleRegisterCampana = async (yearOrName: string): Promise<string | null> => {
    const formatted = formatCampanaName(yearOrName);
    try {
      const res = await fetch(`${API_BASE}/api/catalogs/campanas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campana: formatted }),
      });
      if (res.ok) {
        const data = await res.json();
        const created = typeof data?.campana === 'string' && data.campana.trim()
          ? data.campana.trim()
          : formatted;
        const nextList = Array.isArray(data?.campanas) && data.campanas.length > 0
          ? mergeAndSortCampanas(data.campanas)
          : mergeAndSortCampanas([...availableCampanas, created]);
        setAvailableCampanas(nextList);
        return created;
      }
    } catch (e) {
      console.warn("Could not register campana in backend, updating local list:", e);
    }
    setAvailableCampanas((prev) => mergeAndSortCampanas([...prev, formatted]));
    return formatted;
  };

  // Estados del Dashboard: KPIs, paginación, filtros de fecha y búsqueda por botón
  const [dashboardKpis, setDashboardKpis] = useState<any>(null);
  const [dashboardLoading, setDashboardLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('geolog_dashboard_page');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    } catch (e) {}
    return 1;
  });
  const [pageSize, setPageSize] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('geolog_dashboard_pagesize');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    } catch (e) {}
    return 20;
  });
  const [activeDateRange, setActiveDateRange] = useState<string>(() => {
    try {
      return localStorage.getItem('geolog_dashboard_date_range') || 'todo';
    } catch (e) {
      return 'todo';
    }
  });
  const [searchTerm, setSearchTerm] = useState<string>(() => {
    try {
      return localStorage.getItem('geolog_dashboard_search_term') || '';
    } catch (e) {
      return '';
    }
  });
  const [isGlobalSearch, setIsGlobalSearch] = useState<boolean>(false);

  // Filtros avanzados y ordenamiento del dashboard (patrón GEMA-Mapeo)
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFiltersState>(EMPTY_ADVANCED_FILTERS);
  const [orderBy, setOrderBy] = useState<DashboardSortCol>('fecha_registro');
  const [orderDir, setOrderDir] = useState<'asc' | 'desc'>('desc');

  // Totales devueltos por el servidor (paginación server-side)
  const [serverTotalFiltered, setServerTotalFiltered] = useState<number>(0);
  const [serverTotalPages, setServerTotalPages] = useState<number>(1);
  const [kpisLoading, setKpisLoading] = useState<boolean>(false);
  const dashboardAbortRef = useRef<AbortController | null>(null);
  const dashboardReqSeqRef = useRef<number>(0);
  const projectSwitchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectTaladroAbortRef = useRef<AbortController | null>(null);
  const selectTaladroReqSeqRef = useRef<number>(0);
  const originProjectBeforeEditRef = useRef<ProjectScope | null>(null);

  // Persistir parámetros de dashboard en localStorage
  useEffect(() => {
    try {
      localStorage.setItem('geolog_dashboard_page', String(page));
    } catch (e) {}
  }, [page]);

  useEffect(() => {
    try {
      localStorage.setItem('geolog_dashboard_pagesize', String(pageSize));
    } catch (e) {}
  }, [pageSize]);

  useEffect(() => {
    try {
      localStorage.setItem('geolog_dashboard_date_range', activeDateRange);
    } catch (e) {}
  }, [activeDateRange]);

  useEffect(() => {
    try {
      localStorage.setItem('geolog_dashboard_search_term', searchTerm);
    } catch (e) {}
  }, [searchTerm]);

  useEffect(() => {
    try {
      localStorage.setItem('geolog_dashboard_is_global', String(isGlobalSearch));
    } catch (e) {}
  }, [isGlobalSearch]);

  // Synchronization feedback states
  const [syncStatus, setSyncStatus] = useState<'synced' | 'unsaved' | 'saving' | 'offline'>('synced');
  const [syncMessage, setSyncMessage] = useState<string>('Conectado al servidor de base de datos.');

  const [isLoadingTaladro, setIsLoadingTaladro] = useState<boolean>(false);
  const [dbOnline, setDbOnline] = useState<boolean>(true);
  const [connectionLost, setConnectionLost] = useState<boolean>(false);
  const [backendReady, setBackendReady] = useState<boolean>(false);
  const [bootAttempt, setBootAttempt] = useState<number>(1);
  const [bootFailed, setBootFailed] = useState<boolean>(false);
  const bootLoaderRef = useRef<
    (opts?: { signal?: AbortSignal; isDisposed?: () => boolean }) => Promise<void>
  >(async () => {});
  const backendReadyRef = useRef<boolean>(false);
  const hasPendingRef = useRef<boolean>(false);

  useEffect(() => {
    backendReadyRef.current = backendReady;
  }, [backendReady]);

  // Snapshot y Hash separados por módulo (siempre como string hexadecimal para evitar NaN -> null)
  const [, setDbSnapshotHash] = useState<string | null>(() => {
    try {
      const savedName = localStorage.getItem('geolog_active_taladro_name');
      if (savedName) {
        const savedHash = localStorage.getItem(`geolog_snapshot_hash_${savedName}`);
        return savedHash && savedHash.trim() ? savedHash.trim() : null;
      }
    } catch (e) {}
    return null;
  });

  const [dbSnapshotData, setDbSnapshotData] = useState<Taladro | null>(() => {
    try {
      const savedName = localStorage.getItem('geolog_active_taladro_name');
      if (savedName) {
        const cachedSnapshot = localStorage.getItem(`geolog_snapshot_data_${savedName}`);
        if (cachedSnapshot) {
          const parsed = JSON.parse(cachedSnapshot);
          if (!parsed.ensayos_plt) parsed.ensayos_plt = [];
          return parsed;
        }
      }
    } catch (e) {}
    return null;
  });

  const isNewTaladroOriginRef = useRef<boolean>(false);

  // Modal de resultado de guardado con reporte de revisión
  const [saveResultModal, setSaveResultModal] = useState<{
    show: boolean;
    success: boolean;
    message: string;
    details?: string;
    diffSummary?: TaladroDiffSummary | null;
    auditReport?: SaveAuditReport | null;
  }>({ show: false, success: false, message: '' });

  // Modales desacoplados por módulo ('core' | 'plt') y alcance ('active' | 'all')
  const [saveModalState, setSaveModalState] = useState<{
    show: boolean;
    scope: PersistenceScope;
    target: 'active' | 'all';
  }>({ show: false, scope: 'core', target: 'active' });

  const [discardModalState, setDiscardModalState] = useState<{
    show: boolean;
    scope: PersistenceScope;
    target: 'active' | 'all';
  }>({ show: false, scope: 'core', target: 'active' });

  const [coreDirtyActive, setCoreDirtyActive] = useState<boolean>(false);
  const [pltDirtyActive, setPltDirtyActive] = useState<boolean>(false);
  const [draftSyncTick, setDraftSyncTick] = useState<number>(0);

  // Contador reactivo de taladros con cambios pendientes
  const [unsavedTaladrosCount, setUnsavedTaladrosCount] = useState<number>(() => {
    return getPendingTaladroNames().length;
  });

  const hasPendingChanges = syncStatus === 'unsaved' || unsavedTaladrosCount > 0;
  useEffect(() => {
    hasPendingRef.current = hasPendingChanges;
  }, [hasPendingChanges]);

  // Resúmenes de borradores locales puros (que NO existen en BD) filtrados por proyecto activo
  const pendingTaladroSummaries = useMemo(
    () => getLocalOnlyPendingSummaries(taladros.map(t => t.name), selectedProject),
    [taladros, activeTaladro, syncStatus, unsavedTaladrosCount, selectedProject]
  );

  // Nombres de TODOS los taladros pendientes (para marcar badge BORRADOR en filas de BD)
  const pendingTaladroNames = useMemo(
    () => getPendingTaladroNames(),
    [activeTaladro, syncStatus, unsavedTaladrosCount, draftSyncTick]
  );

  const activeScope: PersistenceScope = currentView === 'reports_plt' ? 'plt' : 'core';

  // Motor SSOT en tiempo real (preview debounced + invalidación síncrona ante edición)
  const ssotValidation = useTaladroValidation(
    activeTaladro as unknown as Record<string, unknown> | null,
    { debounceMs: 300, enabled: Boolean(activeTaladro) }
  );

  const filterGate = (modulePred: (m: string) => boolean): SsotValidationGate | undefined => {
    if (!activeTaladro) return undefined;
    const allIssues = ssotValidation.result?.issues ?? [];
    const scopedIssues = allIssues.filter((i) => modulePred(i.module));
    return {
      canSave: ssotValidation.result ? !scopedIssues.some((i) => i.blocking) : false,
      isValidating: ssotValidation.isValidating,
      isFresh: ssotValidation.isFresh,
      error: ssotValidation.error,
      issues: scopedIssues,
    };
  };

  const coreSsotValidationGate = filterGate((m) => m !== 'PLT');
  const pltSsotValidationGate = filterGate((m) => m === 'PLT');

  const corePendingIds = useMemo(
    () => logueoDraftStore.getPendingIds('core'),
    [activeTaladro, syncStatus, unsavedTaladrosCount, draftSyncTick]
  );
  const pltPendingIds = useMemo(
    () => logueoDraftStore.getPendingIds('plt'),
    [activeTaladro, syncStatus, unsavedTaladrosCount, draftSyncTick]
  );

  const coreSummary = useMemo(
    () => ({
      scope: 'core' as const,
      label: 'Logueo / Estructural',
      entityName: activeTaladro?.name || null,
      activeDirty: coreDirtyActive,
      pendingCount: corePendingIds.length,
      pendingNames: corePendingIds,
      blockingCount: coreSsotValidationGate?.issues.filter((i) => i.blocking).length ?? 0,
    }),
    [activeTaladro?.name, coreDirtyActive, corePendingIds, coreSsotValidationGate]
  );

  const pltSummary = useMemo(
    () => ({
      scope: 'plt' as const,
      label: 'Ensayos PLT Regulares',
      entityName: activeTaladro?.name || null,
      activeDirty: pltDirtyActive,
      pendingCount: pltPendingIds.length,
      pendingNames: pltPendingIds,
      blockingCount: pltSsotValidationGate?.issues.filter((i) => i.blocking).length ?? 0,
    }),
    [activeTaladro?.name, pltDirtyActive, pltPendingIds, pltSsotValidationGate]
  );

  const isActiveEntityNewForPlt = Boolean(
    activeTaladro &&
      !dbSnapshotData &&
      (isNewTaladroOriginRef.current ||
        logueoDraftStore.getDraft('core', activeTaladro.name)?.origin === 'new')
  );

  // Initialize & persist theme class + selectedProject
  useEffect(() => {
    persistTheme(darkMode);
  }, [darkMode]);

  useEffect(() => {
    persistProjectScope(selectedProject);
  }, [selectedProject]);

  // Params de filtro compartidos entre el listado paginado y los KPIs (patrón Mapeo)
  const buildDashboardQueryParams = (
    dr?: string,
    term?: string,
    globalSearch?: boolean,
    adv?: AdvancedFiltersState,
    projOverride?: ProjectScope,
  ) => {
    const params = new URLSearchParams();
    const drActive = dr || activeDateRange;
    const now = new Date();
    const toLocal = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const advActive = adv || advancedFilters;
    const hasCustomDates = Boolean(advActive.fechaDesde.trim() || advActive.fechaHasta.trim());
    if (hasCustomDates) {
      if (advActive.fechaDesde.trim()) params.set('fecha_desde', advActive.fechaDesde.trim());
      if (advActive.fechaHasta.trim()) params.set('fecha_hasta', advActive.fechaHasta.trim());
    } else if (drActive !== 'todo' && !advActive.campana.trim()) {
      if (drActive === 'hoy') {
        params.set('fecha_desde', toLocal(now));
        params.set('fecha_hasta', toLocal(now));
      } else if (drActive === 'ayer') {
        const y = new Date(now); y.setDate(y.getDate() - 1);
        params.set('fecha_desde', toLocal(y));
        params.set('fecha_hasta', toLocal(y));
      } else if (drActive === 'semana') {
        const w = new Date(now); w.setDate(w.getDate() - 7);
        params.set('fecha_desde', toLocal(w));
        params.set('fecha_hasta', toLocal(now));
      } else if (drActive === 'mes') {
        const m = new Date(now); m.setDate(m.getDate() - 30);
        params.set('fecha_desde', toLocal(m));
        params.set('fecha_hasta', toLocal(now));
      } else if (drActive === 'ano') {
        params.set('fecha_desde', `${now.getFullYear()}-01-01`);
        params.set('fecha_hasta', toLocal(now));
      }
    }
    const gSearch = globalSearch !== undefined ? globalSearch : isGlobalSearch;
    if (gSearch) params.set('search_global', 'true');
    const termActive = term !== undefined ? term : searchTerm;
    if (termActive.trim()) params.set('q', termActive.trim());
    const projActive = projOverride !== undefined ? projOverride : selectedProject;
    if (projActive !== PROJECT_ALL_OPTION) {
      params.set('proyecto', projActive);
    } else if (advActive.proyecto.trim()) {
      params.set('proyecto', advActive.proyecto.trim());
    }
    if (advActive.campana.trim()) params.set('campana', advActive.campana.trim());
    if (advActive.geologo.trim()) params.set('geologo', advActive.geologo.trim());
    if (advActive.diametro.trim()) params.set('diametro', advActive.diametro.trim());
    if (advActive.rqdMin.trim() && !isNaN(Number(advActive.rqdMin))) params.set('rqd_min', advActive.rqdMin.trim());
    if (advActive.rqdMax.trim() && !isNaN(Number(advActive.rqdMax))) params.set('rqd_max', advActive.rqdMax.trim());
    return params;
  };

  // Cargar estadísticas KPI del Dashboard desde el servidor (en paralelo y cancelable)
  const fetchDashboardStats = async (
    dr?: string,
    term?: string,
    globalSearch?: boolean,
    adv?: AdvancedFiltersState,
    projOverride?: ProjectScope,
    signal?: AbortSignal,
    reqSeq?: number,
  ) => {
    setKpisLoading(true);
    try {
      const projActive = projOverride !== undefined ? projOverride : selectedProject;
      const params = buildDashboardQueryParams(dr, term, globalSearch, adv, projActive);
      const res = await fetch(`${API_BASE}/api/taladros/dashboard-stats?${params}`, {
        headers: buildProjectScopeHeaders(projActive),
        signal,
      });
      if (reqSeq !== undefined && reqSeq !== dashboardReqSeqRef.current) return;
      if (res.ok) {
        const data = await res.json();
        if (reqSeq !== undefined && reqSeq !== dashboardReqSeqRef.current) return;
        setDashboardKpis(data);
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.warn("No se pudieron cargar estadísticas KPI del servidor backend:", e);
    } finally {
      if (reqSeq === undefined || reqSeq === dashboardReqSeqRef.current) {
        setKpisLoading(false);
      }
    }
  };

  // Boot gate + heartbeat + monitor de conexión con backend (patrón GEMA-Mapeo)
  const loadInitialBackend = useCallback(
    async (opts?: { signal?: AbortSignal; isDisposed?: () => boolean }) => {
      if (opts?.isDisposed?.() || opts?.signal?.aborted) return;
      setBootFailed(false);
      try {
        const healthRes = await apiFetch(`${API_BASE}/api/health`, {
          timeoutMs: 60_000,
          retries: 1,
          baseDelayMs: 2_000,
          signal: opts?.signal,
        });
        if (opts?.isDisposed?.() || opts?.signal?.aborted) return;
        if (!healthRes.ok) {
          throw new Error(`HTTP ${healthRes.status}`);
        }
        await Promise.all([
          fetchCampanas({ throwOnError: true }),
          fetchTaladros(
            page,
            activeDateRange,
            searchTerm,
            isGlobalSearch,
            advancedFilters,
            selectedProject,
            { throwOnError: true }
          ),
        ]);
        if (opts?.isDisposed?.() || opts?.signal?.aborted) return;
        setDbOnline(true);
        setConnectionLost(false);
        setConnectionState('online');
        backendReadyRef.current = true;
        setBackendReady(true);
        setBootAttempt(1);
      } catch (e: any) {
        if (opts?.isDisposed?.() || opts?.signal?.aborted || e?.name === 'AbortError') return;
        console.warn('Error conectando con el backend durante el arranque:', e);
        setDbOnline(false);
        setBootFailed(true);
      }
    },
    []
  );

  useEffect(() => {
    bootLoaderRef.current = loadInitialBackend;
  }, [loadInitialBackend]);

  useEffect(() => {
    let disposed = false;
    const bootController = new AbortController();
    let bootRetryTimer: ReturnType<typeof setTimeout> | null = null;
    let heartbeatTimer: ReturnType<typeof setTimeout> | null = null;
    let lastActivityAt = Date.now();
    let offlineDetected = false;

    const scheduleBootRetry = () => {
      if (disposed || backendReadyRef.current) return;
      if (bootRetryTimer) clearTimeout(bootRetryTimer);
      bootRetryTimer = setTimeout(async () => {
        if (disposed || backendReadyRef.current) return;
        setBootAttempt((prev) => prev + 1);
        await bootLoaderRef.current({
          signal: bootController.signal,
          isDisposed: () => disposed,
        });
        if (!disposed && !backendReadyRef.current) {
          scheduleBootRetry();
        }
      }, 10_000);
    };

    const initBoot = async () => {
      await bootLoaderRef.current({
        signal: bootController.signal,
        isDisposed: () => disposed,
      });
      if (!disposed && !backendReadyRef.current) {
        scheduleBootRetry();
      }
    };

    const runHeartbeat = async () => {
      if (disposed || !backendReadyRef.current) return;
      const elapsed = Date.now() - lastActivityAt;
      if (
        CONNECTION_CONFIG.stopPingsAfterKeepAwake &&
        elapsed >= CONNECTION_CONFIG.keepAwakeMs &&
        !offlineDetected
      ) {
        scheduleHeartbeat();
        return;
      }

      const ok = await pingBackendFast(API_BASE);
      if (disposed || !backendReadyRef.current) return;

      if (ok) {
        offlineDetected = false;
        setDbOnline(true);
        setConnectionLost(false);
        setConnectionState('online');
        if (!hasPendingRef.current) {
          setSyncStatus((prev) => (prev === 'offline' ? 'synced' : prev));
          setSyncMessage((prev) =>
            prev.includes('offline') || prev.includes('Sin conexión')
              ? 'Conectado al servidor de base de datos.'
              : prev
          );
        }
      } else {
        const confirmed = await confirmConnection(API_BASE);
        if (disposed || !backendReadyRef.current) return;
        if (confirmed) {
          offlineDetected = false;
          setDbOnline(true);
          setConnectionLost(false);
          if (!hasPendingRef.current) {
            setSyncStatus('synced');
            setSyncMessage('Conectado al servidor de base de datos.');
          }
        } else {
          offlineDetected = true;
          setDbOnline(false);
          setConnectionLost(true);
          setSyncStatus('offline');
          setSyncMessage('Sin conexión con el servidor backend.');
        }
      }

      scheduleHeartbeat();
    };

    const scheduleHeartbeat = () => {
      if (disposed) return;
      if (heartbeatTimer) clearTimeout(heartbeatTimer);
      const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      const delay = offlineDetected
        ? CONNECTION_CONFIG.reconnectIntervalMs
        : isHidden
          ? CONNECTION_CONFIG.hiddenIntervalMs
          : CONNECTION_CONFIG.activeIntervalMs;
      heartbeatTimer = setTimeout(() => {
        void runHeartbeat();
      }, delay);
    };

    const markActivity = () => {
      lastActivityAt = Date.now();
    };

    const handleVisibilityChange = () => {
      markActivity();
      if (document.visibilityState === 'visible' && backendReadyRef.current) {
        void runHeartbeat();
      } else {
        scheduleHeartbeat();
      }
    };

    const unsubConn = onConnectionChange((state) => {
      if (disposed || !backendReadyRef.current) return;
      if (state === 'offline') {
        offlineDetected = true;
        setDbOnline(false);
        setConnectionLost(true);
        setSyncStatus('offline');
        setSyncMessage('Sin conexión con el servidor backend.');
        scheduleHeartbeat();
      } else {
        offlineDetected = false;
        setDbOnline(true);
        setConnectionLost(false);
        if (!hasPendingRef.current) {
          setSyncStatus('synced');
          setSyncMessage('Conectado al servidor de base de datos.');
        }
        scheduleHeartbeat();
      }
    });

    window.addEventListener('pointerdown', markActivity, { passive: true });
    window.addEventListener('keydown', markActivity, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    void initBoot();
    scheduleHeartbeat();

    return () => {
      disposed = true;
      bootController.abort();
      unsubConn();
      if (bootRetryTimer) clearTimeout(bootRetryTimer);
      if (heartbeatTimer) clearTimeout(heartbeatTimer);
      window.removeEventListener('pointerdown', markActivity);
      window.removeEventListener('keydown', markActivity);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (projectSwitchTimerRef.current) clearTimeout(projectSwitchTimerRef.current);
      dashboardAbortRef.current?.abort();
      selectTaladroAbortRef.current?.abort();
    };
  }, []);

  const handleRetryConnection = async () => {
    const ok = await confirmConnection(API_BASE);
    if (ok) {
      setDbOnline(true);
      setConnectionLost(false);
      if (!hasPendingRef.current) {
        setSyncStatus('synced');
        setSyncMessage('Conectado al servidor de base de datos.');
      }
      await fetchCampanas();
      await fetchTaladros(
        page,
        activeDateRange,
        searchTerm,
        isGlobalSearch,
        advancedFilters,
        selectedProject
      );
    }
  };

  // Filtrado y paginación en memoria para resiliencia offline/online
  // Fecha local YYYY-MM-DD (evita el desfase UTC de toISOString en zonas negativas)
  const toLocalDateStr = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Modo offline: los filtros/paginación viven en el servidor; solo en modo offline
  // se filtran/paginan los summaries del caché local en memoria.
  const isOfflineMode = syncStatus === 'offline';

  const filteredTaladros = useMemo(() => {
    // ONLINE: la lista ya viene filtrada y paginada del servidor.
    if (!isOfflineMode) return taladros;

    // OFFLINE: filtrar el caché completo en memoria (respaldo).
    let list = [...taladros];

    // Helper para extraer YYYY-MM-DD
    const getFechaStr = (f?: string) => f ? f.split('T')[0] : '';
    const now = new Date();
    const todayStr = toLocalDateStr(now);

    // 1. Filtrado por rango de fechas (Hoy, Ayer, Últimos 7/30 días, Este Año, Todo)
    if (!isGlobalSearch) {
      if (activeDateRange === 'hoy') {
        list = list.filter(t => getFechaStr(t.fecha_registro) === todayStr);
      } else if (activeDateRange === 'ayer') {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        const yestStr = toLocalDateStr(yesterday);
        list = list.filter(t => getFechaStr(t.fecha_registro) === yestStr);
      } else if (activeDateRange === 'semana') {
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekStartStr = toLocalDateStr(weekAgo);
        list = list.filter(t => getFechaStr(t.fecha_registro) >= weekStartStr);
      } else if (activeDateRange === 'mes') {
        const monthAgo = new Date(now);
        monthAgo.setDate(monthAgo.getDate() - 30);
        const monthStartStr = toLocalDateStr(monthAgo);
        list = list.filter(t => getFechaStr(t.fecha_registro) >= monthStartStr);
      } else if (activeDateRange === 'ano') {
        const yearStartStr = `${now.getFullYear()}-01-01`;
        list = list.filter(t => getFechaStr(t.fecha_registro) >= yearStartStr);
      }
    }

    // 1b. Alcance global de proyecto
    if (selectedProject !== PROJECT_ALL_OPTION) {
      list = list.filter(t => taladroMatchesProjectScope(t.proyecto, selectedProject));
    }

    // 2. Filtros avanzados (campaña / proyecto / geólogo / diámetro / RQD / fechas) — antes de paginar
    const advC = advancedFilters.campana.trim().toLowerCase();
    const advP = advancedFilters.proyecto.trim().toLowerCase();
    const advG = advancedFilters.geologo.trim().toLowerCase();
    const advD = advancedFilters.diametro.trim().toLowerCase();
    const fDesde = advancedFilters.fechaDesde.trim();
    const fHasta = advancedFilters.fechaHasta.trim();
    const rqdMin = advancedFilters.rqdMin.trim() ? Number(advancedFilters.rqdMin) : null;
    const rqdMax = advancedFilters.rqdMax.trim() ? Number(advancedFilters.rqdMax) : null;
    if (advC || advP || advG || advD || fDesde || fHasta || rqdMin !== null || rqdMax !== null) {
      list = list.filter(t =>
        (!advC || (t.campana && t.campana.toLowerCase().includes(advC))) &&
        (!advP || (t.proyecto && t.proyecto.toLowerCase().includes(advP))) &&
        (!advG || (t.geologo && t.geologo.toLowerCase().includes(advG))) &&
        (!advD || (t.diametro && t.diametro.toLowerCase().includes(advD))) &&
        (!fDesde || getFechaStr(t.fecha_registro) >= fDesde) &&
        (!fHasta || getFechaStr(t.fecha_registro) <= fHasta) &&
        (rqdMin === null || (t.rqd_pct !== null && t.rqd_pct !== undefined && t.rqd_pct >= rqdMin)) &&
        (rqdMax === null || (t.rqd_pct !== null && t.rqd_pct !== undefined && t.rqd_pct <= rqdMax))
      );
    }

    // 3. Búsqueda por texto (código de taladro, geólogo, proyecto o campaña)
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase().trim();
      list = list.filter(t =>
        t.name.toLowerCase().includes(query) ||
        (t.geologo && t.geologo.toLowerCase().includes(query)) ||
        (t.proyecto && t.proyecto.toLowerCase().includes(query)) ||
        (t.campana && t.campana.toLowerCase().includes(query))
      );
    }

    return list;
  }, [taladros, activeDateRange, searchTerm, isGlobalSearch, advancedFilters, isOfflineMode, selectedProject]);

  // ─── CÁLCULO DINÁMICO DE KPIS PARA EL DASHBOARD ───
  const computedDashboardKpis = useMemo(() => {
    if (dashboardKpis) return dashboardKpis;
    const list = filteredTaladros;
    const total_taladros = list.length;
    const todayStr = toLocalDateStr(new Date());

    let perf_total_m = 0;
    let perf_total_hoy = 0;
    let totalWeightedRmr = 0;
    let totalRmrMeters = 0;
    let totalWeightedRqd = 0;
    let totalRqdMeters = 0;
    let geologo_mas_reciente = '';

    list.forEach((tSummary) => {
      let tObj: Taladro | null = null;
      if (activeTaladro && activeTaladro.name === tSummary.name) {
        tObj = activeTaladro;
      } else {
        const cached = localStorage.getItem(`geolog_taladro_${tSummary.name}`);
        if (cached) {
          try {
            tObj = JSON.parse(cached);
          } catch (e) {}
        }
      }

      if (!geologo_mas_reciente && tSummary.geologo) {
        geologo_mas_reciente = tSummary.geologo;
      }

      let taladroMeters = 0;

      if (tObj && tObj.corridas && tObj.corridas.length > 0) {
        tObj.corridas.forEach((c) => {
          const de = parseFloat(String(c.de || 0));
          const a = parseFloat(String(c.a || 0));
          const perf = Math.max(0, a - de);
          taladroMeters += perf;

          const rqd_m = parseFloat(String(c.rqd_m || 0));
          if (perf > 0) {
            const rqd_pct = Math.min(100, Math.max(0, (rqd_m / perf) * 100));
            totalWeightedRqd += rqd_pct * perf;
            totalRqdMeters += perf;

            const rmrRes = calculateRowRmr(c, tObj?.nivel_freatico || 97.0);
            if (rmrRes && !rmrRes.error && typeof rmrRes.rmr_89 === 'number') {
              totalWeightedRmr += rmrRes.rmr_89 * perf;
              totalRmrMeters += perf;
            }
          }
        });
      } else if (tSummary.perf_total && tSummary.perf_total > 0) {
        taladroMeters = tSummary.perf_total;
      } else if (tObj && tObj.collar_eoh && tObj.collar_eoh > 0) {
        taladroMeters = tObj.collar_eoh;
      } else if (tSummary.corridas_count && tSummary.corridas_count > 0) {
        taladroMeters = tSummary.corridas_count * 1.5;
      }

      perf_total_m += taladroMeters;

      const fStr = tSummary.fecha_registro ? tSummary.fecha_registro.split('T')[0] : '';
      if (fStr === todayStr) {
        perf_total_hoy += taladroMeters;
      }
    });

    const rmr_promedio = totalRmrMeters > 0 ? totalWeightedRmr / totalRmrMeters : 0;
    const rqd_promedio = totalRqdMeters > 0 ? totalWeightedRqd / totalRqdMeters : 0;
    const total_plt = list.reduce((acc, item) => acc + (item.plt_count || 0), 0);

    return {
      total_taladros,
      perf_total_m,
      perf_total_hoy,
      total_plt,
      rmr_promedio: parseFloat(rmr_promedio.toFixed(1)),
      rqd_promedio: parseFloat(rqd_promedio.toFixed(1)),
      geologo_mas_reciente: geologo_mas_reciente || (activeTaladro?.geologo || 'RD/RB')
    };
  }, [dashboardKpis, filteredTaladros, activeTaladro]);

  const totalFilteredTaladros = isOfflineMode ? filteredTaladros.length : serverTotalFiltered;
  const totalDashboardPages = isOfflineMode
    ? Math.max(1, Math.ceil(totalFilteredTaladros / pageSize))
    : serverTotalPages;

  const paginatedTaladros = useMemo(() => {
    // ONLINE: el servidor ya paginó (items de la página actual).
    if (!isOfflineMode) return filteredTaladros;
    // OFFLINE: paginar en memoria.
    const start = (page - 1) * pageSize;
    return filteredTaladros.slice(start, start + pageSize);
  }, [filteredTaladros, page, pageSize, isOfflineMode]);

  // Handlers para búsqueda, filtros avanzados, ordenamiento y paginación
  const handleApplyAllFilters = (codigo: string, isGlobal: boolean, filters: AdvancedFiltersState) => {
    setSearchTerm(codigo);
    setIsGlobalSearch(isGlobal);
    setAdvancedFilters(filters);
    setPage(1);
    fetchTaladros(1, activeDateRange, codigo, isGlobal, filters);
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setIsGlobalSearch(false);
    setAdvancedFilters(EMPTY_ADVANCED_FILTERS);
    setPage(1);
    fetchTaladros(1, activeDateRange, '', false, EMPTY_ADVANCED_FILTERS);
  };

  const handleFilterChange = (filters: { dateRange?: string }) => {
    if (filters.dateRange) {
      const nextAdv = {
        ...advancedFilters,
        campana: '',
        fechaDesde: '',
        fechaHasta: '',
      };
      setActiveDateRange(filters.dateRange);
      setAdvancedFilters(nextAdv);
      setPage(1);
      fetchTaladros(1, filters.dateRange, searchTerm, Boolean(searchTerm.trim()), nextAdv);
    }
  };

  const handleAdvancedFiltersChange = (filters: AdvancedFiltersState) => {
    setAdvancedFilters(filters);
    setPage(1);
    fetchTaladros(1, activeDateRange, searchTerm, isGlobalSearch, filters);
  };

  const handleSortChange = (col: DashboardSortCol) => {
    const nextDir: 'asc' | 'desc' =
      orderBy === col
        ? orderDir === 'asc' ? 'desc' : 'asc'
        : col === 'name' || col === 'proyecto' ? 'asc' : 'desc';
    setOrderBy(col);
    setOrderDir(nextDir);
    setPage(1);
    fetchTaladros(1, activeDateRange, searchTerm, isGlobalSearch, advancedFilters, selectedProject, undefined, col, nextDir);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchTaladros(newPage, activeDateRange, searchTerm, isGlobalSearch, advancedFilters);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
    fetchTaladros(1, activeDateRange, searchTerm, isGlobalSearch, advancedFilters);
  };

  // Persistir la vista activa y el taladro activo en localStorage
  useEffect(() => {
    localStorage.setItem('geolog_active_view', currentView);
  }, [currentView]);

  useEffect(() => {
    if (activeTaladro && activeTaladro.name) {
      localStorage.setItem('geolog_active_taladro_name', activeTaladro.name);
    } else {
      localStorage.removeItem('geolog_active_taladro_name');
    }
  }, [activeTaladro]);

  // Restaurar taladro activo en recarga/refresh de pagina SOLO si el usuario
  // estaba en una vista de edicion y existe un taladro guardado.
  // En la vista 'dashboard', NUNCA se auto-selecciona ningun taladro de fondo.
  useEffect(() => {
    if (currentView === 'dashboard' || currentView === 'revision') return;
    if (!activeTaladro && taladros.length > 0) {
      const savedTaladroName = localStorage.getItem('geolog_active_taladro_name');
      if (savedTaladroName) {
        fetch(`${API_BASE}/api/taladros/existe?name=${encodeURIComponent(savedTaladroName)}`)
          .then(r => r.json())
          .then(({ exists, proyecto }) => {
            if (exists && !taladroMatchesProjectScope(proyecto, selectedProject)) {
              localStorage.removeItem('geolog_active_taladro_name');
              return;
            }
            if (exists) handleSelectTaladro(savedTaladroName, false);
            else if (isTaladroPending(savedTaladroName)) handleSelectTaladro(savedTaladroName, false);
          })
          .catch(() => {
            // Servidor caido: reabrir si esta en la lista local o en pendientes
            if (taladros.some(t => t.name === savedTaladroName) || isTaladroPending(savedTaladroName)) {
              handleSelectTaladro(savedTaladroName, false);
            }
          });
      }
    }
  }, [taladros, activeTaladro, currentView, selectedProject]);

  const fetchTaladros = async (
    p?: number,
    dr?: string,
    term?: string,
    globalSearch?: boolean,
    adv?: AdvancedFiltersState,
    projOverride?: ProjectScope,
    opts?: { throwOnError?: boolean },
    sortColOverride?: DashboardSortCol,
    sortDirOverride?: 'asc' | 'desc',
  ) => {
    dashboardAbortRef.current?.abort();
    const controller = new AbortController();
    dashboardAbortRef.current = controller;
    const reqSeq = ++dashboardReqSeqRef.current;

    setDashboardLoading(true);
    try {
      // Patrón GEMA-Mapeo: paginación y KPIs en SQL Server (en paralelo y sin carreras entre proyectos).
      const projActive = projOverride !== undefined ? projOverride : selectedProject;
      const params = buildDashboardQueryParams(dr, term, globalSearch, adv, projActive);
      params.set('page', String(p || page));
      params.set('page_size', String(pageSize));
      params.set('order_by', sortColOverride ?? orderBy);
      params.set('order_dir', sortDirOverride ?? orderDir);

      const drActive = dr || activeDateRange;
      const termActive = term !== undefined ? term : searchTerm;
      const gSearch = globalSearch !== undefined ? globalSearch : isGlobalSearch;
      const advActive = adv || advancedFilters;

      void fetchDashboardStats(drActive, termActive, gSearch, advActive, projActive, controller.signal, reqSeq);

      const res = await apiFetch(`${API_BASE}/api/taladros?${params}`, {
        headers: buildProjectScopeHeaders(projActive),
        signal: controller.signal,
        timeoutMs: 60_000,
        retries: opts?.throwOnError ? 1 : 3,
      });
      if (reqSeq !== dashboardReqSeqRef.current) return;
      if (res.ok) {
        const data = await res.json();
        if (reqSeq !== dashboardReqSeqRef.current) return;
        setTaladros(data.items || []);
        setServerTotalFiltered(data.total_filtered ?? (data.items || []).length);
        setServerTotalPages(Math.max(1, data.total_pages || 1));
        setDbOnline(true);
        if (!hasPendingRef.current) {
          setSyncStatus('synced');
          setSyncMessage('Conectado al servidor de base de datos.');
        }
      } else {
        throw new Error("HTTP error " + res.status);
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      if (reqSeq !== dashboardReqSeqRef.current) return;
      console.warn("Backend server not reachable:", e);
      setDbOnline(false);
      setSyncStatus('offline');
      setSyncMessage("Sin conexión con el servidor backend.");

      if (opts?.throwOnError) {
        throw e;
      }

      // Cargar caché local solo si el usuario ya había guardado resúmenes reales (sin datos ficticios FEGT25-001)
      const cached = localStorage.getItem('geolog_taladros_summaries');
      if (cached) {
        setTaladros(JSON.parse(cached));
      }
    } finally {
      if (reqSeq === dashboardReqSeqRef.current) {
        setDashboardLoading(false);
      }
    }
  };

  const applyProjectScopeChange = (newScope: ProjectScope, options?: { immediate?: boolean }) => {
    if (projectSwitchTimerRef.current) {
      clearTimeout(projectSwitchTimerRef.current);
      projectSwitchTimerRef.current = null;
    }
    dashboardAbortRef.current?.abort();
    selectTaladroAbortRef.current?.abort();
    selectTaladroReqSeqRef.current += 1;

    setSelectedProject(newScope);
    setPage(1);
    const nextAdv =
      newScope !== PROJECT_ALL_OPTION
        ? { ...advancedFilters, proyecto: '' }
        : advancedFilters;
    if (newScope !== PROJECT_ALL_OPTION && advancedFilters.proyecto) {
      setAdvancedFilters(nextAdv);
    }
    setProjectScopeNotice(null);
    setDashboardLoading(true);
    setKpisLoading(true);

    if (options?.immediate) {
      void fetchTaladros(1, activeDateRange, searchTerm, isGlobalSearch, nextAdv, newScope);
      return;
    }

    // Pequeño debounce (120ms) para evitar solapamiento y colas en SQL Server ante clics rápidos
    const expectedSeq = ++dashboardReqSeqRef.current;
    projectSwitchTimerRef.current = setTimeout(() => {
      projectSwitchTimerRef.current = null;
      if (expectedSeq !== dashboardReqSeqRef.current) return;
      void fetchTaladros(1, activeDateRange, searchTerm, isGlobalSearch, nextAdv, newScope);
    }, 120);
  };

  const handleProjectScopeChange = (
    newScope: ProjectScope,
    options?: { skipActiveCheck?: boolean; immediate?: boolean; preserveOriginForDiscard?: boolean }
  ) => {
    if (newScope === selectedProject && !pendingProjectSwitch) return;

    if (
      !options?.skipActiveCheck &&
      activeTaladro &&
      newScope !== PROJECT_ALL_OPTION &&
      !taladroMatchesProjectScope(activeTaladro.proyecto, newScope)
    ) {
      setPendingProjectSwitch(newScope);
      return;
    }

    if (options?.preserveOriginForDiscard) {
      if (originProjectBeforeEditRef.current === null) {
        originProjectBeforeEditRef.current = selectedProject;
      }
    } else {
      originProjectBeforeEditRef.current = null;
    }

    applyProjectScopeChange(newScope, { immediate: options?.immediate });
  };

  const confirmPendingProjectSwitch = () => {
    const target = pendingProjectSwitch;
    setPendingProjectSwitch(null);
    if (!target) return;

    originProjectBeforeEditRef.current = null;

    if (activeTaladro) {
      setCachedTaladro(activeTaladro.name, activeTaladro);
      if (syncStatus === 'unsaved') {
        addPendingTaladro(activeTaladro.name);
      }
    }
    setActiveTaladro(null);
    setOriginalName(null);
    setDbSnapshotHash(null);
    setDbSnapshotData(null);
    setUnsavedTaladrosCount(getUnsavedTaladros().length);
    setCurrentView('dashboard');

    applyProjectScopeChange(target, { immediate: true });
  };

  const hydrateLoadedTaladro = (raw: any): Taladro => {
    const data = { ...raw };
    if (!data.ensayos_plt) data.ensayos_plt = [];

    // Pre-sincronizar discontinuidades con corridas al cargar de BD
    if (data.corridas && data.discontinuidades) {
        data.discontinuidades = syncStructuralRowsWithCorridas(
          data.discontinuidades.map((disc: any) => ({
            ...disc,
            lito1: disc.lito1 ?? disc.litologia ?? '',
            lito2: disc.lito2 ?? disc.litologia2 ?? '',
            lito3: disc.lito3 ?? disc.litologia3 ?? '',
          })),
          data.corridas,
          { preserveExistingDureza: true, preserveExistingLitos: true }
        );
    }
    return data as Taladro;
  };

  const handleSelectTaladro = async (name: string, shouldSwitchView: boolean = true) => {
    originProjectBeforeEditRef.current = null;
    selectTaladroAbortRef.current?.abort();
    const controller = new AbortController();
    selectTaladroAbortRef.current = controller;
    const selectSeq = ++selectTaladroReqSeqRef.current;

    setIsLoadingTaladro(true);
    try {
      const scopeQuery =
        selectedProject !== PROJECT_ALL_OPTION
          ? `?proyecto=${encodeURIComponent(selectedProject)}`
          : '';
      const res = await fetch(`${API_BASE}/api/taladros/${encodeURIComponent(name)}${scopeQuery}`, {
        headers: buildProjectScopeHeaders(selectedProject),
        signal: controller.signal,
      });
      if (selectSeq !== selectTaladroReqSeqRef.current) return;
      if (res.status === 403) {
        const errData = await res.json().catch(() => ({}));
        setProjectScopeNotice(errData.detail || `El sondaje '${name}' no pertenece al proyecto activo '${selectedProject}'.`);
        return;
      }
      if (res.ok) {
        const data = hydrateLoadedTaladro(await res.json());
        if (selectSeq !== selectTaladroReqSeqRef.current) return;

        // Snapshot original de la BD (fuente de verdad para revisión y dirty detection)
        const dbSnapshot: Taladro = JSON.parse(JSON.stringify(data));
        const dbHash = computeTaladroHash(data);
        isNewTaladroOriginRef.current = false;
        setDbSnapshotData(dbSnapshot);
        setDbSnapshotHash(dbHash);
        setCachedSnapshotData(data.name, dbSnapshot);
        setCachedSnapshotHash(data.name, dbHash);

        // Restaurar independientemente borradores Core y PLT si realmente difieren de BD
        let coreSource: Taladro = data;
        let coreUnsaved = false;
        let pltSource: EnsayoPlt[] = data.ensayos_plt || [];
        let pltUnsaved = false;

        try {
          const coreDraftEnv = logueoDraftStore.getDraft<Partial<Taladro>>('core', data.name);
          if (coreDraftEnv?.draft) {
            const coreSync = logueoDraftStore.syncDraft({
              entityId: data.name,
              scope: 'core',
              origin: 'db',
              baseline: dbSnapshot,
              draft: { ...coreDraftEnv.draft, name: data.name, ensayos_plt: [] },
              canonicalize: canonicalizeCoreTaladro,
            });
            if (coreSync.isDirty) {
              coreSource = { ...data, ...coreDraftEnv.draft, ensayos_plt: [] };
              coreUnsaved = true;
            }
          } else if (isTaladroPending(name)) {
            const cachedDraftStr = getCachedTaladroRaw(name);
            if (cachedDraftStr) {
              const cachedDraft = JSON.parse(cachedDraftStr);
              const coreSync = logueoDraftStore.syncDraft({
                entityId: data.name,
                scope: 'core',
                origin: 'db',
                baseline: dbSnapshot,
                draft: { ...cachedDraft, ensayos_plt: [] },
                canonicalize: canonicalizeCoreTaladro,
              });
              if (coreSync.isDirty) {
                coreSource = { ...cachedDraft, ensayos_plt: [] };
                coreUnsaved = true;
              }
            }
          }

          const pltDraftEnv = logueoDraftStore.getDraft<EnsayoPlt[]>('plt', data.name);
          if (pltDraftEnv?.draft) {
            const pltSync = logueoDraftStore.syncDraft({
              entityId: data.name,
              scope: 'plt',
              origin: 'db',
              baseline: dbSnapshot.ensayos_plt || [],
              draft: pltDraftEnv.draft,
              canonicalize: canonicalizePltRows,
            });
            if (pltSync.isDirty) {
              pltSource = pltDraftEnv.draft;
              pltUnsaved = true;
            }
          } else if (isTaladroPending(name)) {
            const cachedDraftStr = getCachedTaladroRaw(name);
            if (cachedDraftStr) {
              const cachedDraft = JSON.parse(cachedDraftStr);
              if (Array.isArray(cachedDraft?.ensayos_plt)) {
                const pltSync = logueoDraftStore.syncDraft({
                  entityId: data.name,
                  scope: 'plt',
                  origin: 'db',
                  baseline: dbSnapshot.ensayos_plt || [],
                  draft: cachedDraft.ensayos_plt,
                  canonicalize: canonicalizePltRows,
                });
                if (pltSync.isDirty) {
                  pltSource = cachedDraft.ensayos_plt;
                  pltUnsaved = true;
                }
              }
            }
          }
        } catch (err) {
          console.warn("Error leyendo borradores locales:", err);
        }

        const taladroToActivate: Taladro = { ...coreSource, ensayos_plt: pltSource };
        const isUnsaved = coreUnsaved || pltUnsaved;

        if (!isUnsaved) {
          evictTaladro(name);
          setCachedSnapshotData(data.name, dbSnapshot);
          setCachedSnapshotHash(data.name, dbHash);
          removePendingTaladro(name);
        } else {
          setCachedTaladro(name, taladroToActivate);
          addPendingTaladro(name);
        }

        setCoreDirtyActive(coreUnsaved);
        setPltDirtyActive(pltUnsaved);
        setActiveTaladro(taladroToActivate);
        setOriginalName(data.name);
        setSyncStatus(isUnsaved ? 'unsaved' : 'synced');
        setDraftSyncTick((n) => n + 1);
        setUnsavedTaladrosCount(getPendingTaladroNames().length);
        if (shouldSwitchView) {
          setCurrentView('collar');
        }
        setSelectedLggRowIndex(getStoredLggRunIndex(taladroToActivate.name, taladroToActivate.corridas?.length ?? 0));
        setSelectedEstRowIndex((taladroToActivate.discontinuidades?.length ?? 0) > 0 ? 0 : null);
        setSelectedPltRowIndex(null);
      } else {
        throw new Error("HTTP " + res.status);
      }
    } catch (e: any) {
      if (e?.name === 'AbortError' || selectSeq !== selectTaladroReqSeqRef.current) return;
      console.warn("Loading taladro offline for name: ", name);
      let restoredCorridasLen = 0;
      const cachedDraftStr = getCachedTaladroRaw(name);
      if (cachedDraftStr) {
        const parsed = JSON.parse(cachedDraftStr);
        restoredCorridasLen = Array.isArray(parsed.corridas) ? parsed.corridas.length : 0;
        if (!parsed.ensayos_plt) parsed.ensayos_plt = [];

        if (parsed.corridas && parsed.discontinuidades) {
          parsed.discontinuidades = syncStructuralRowsWithCorridas(
            parsed.discontinuidades.map((disc: any) => ({
              ...disc,
              lito1: disc.lito1 ?? disc.litologia ?? '',
              lito2: disc.lito2 ?? disc.litologia2 ?? '',
              lito3: disc.lito3 ?? disc.litologia3 ?? '',
            })),
            parsed.corridas,
            { preserveExistingDureza: true, preserveExistingLitos: true }
          );
        }

        const existingCoreEnv = logueoDraftStore.getDraft<Partial<Taladro>>('core', name);
        const existingPltEnv = logueoDraftStore.getDraft<EnsayoPlt[]>('plt', name);

        let dbSnapshot: Taladro | null = (existingCoreEnv?.baseline as Taladro | null) ?? null;
        if (!dbSnapshot) {
          try {
            const cachedSnapStr = localStorage.getItem(`geolog_snapshot_data_${name}`);
            if (cachedSnapStr) dbSnapshot = JSON.parse(cachedSnapStr);
          } catch (err) {}
        }

        const isPureLocal = existingCoreEnv?.origin === 'new' || (!dbSnapshot && isTaladroPending(name));
        const dbHash = dbSnapshot ? computeTaladroHash(dbSnapshot) : null;
        isNewTaladroOriginRef.current = isPureLocal;

        const coreSource = existingCoreEnv?.draft ? { ...parsed, ...existingCoreEnv.draft } : parsed;
        const pltSource = existingPltEnv?.draft ?? (parsed.ensayos_plt || []);
        const restoredTal: Taladro = { ...coreSource, ensayos_plt: pltSource };

        const coreSync = logueoDraftStore.syncDraft({
          entityId: name,
          scope: 'core',
          origin: isPureLocal ? 'new' : 'db',
          baseline: dbSnapshot,
          draft: { ...restoredTal, ensayos_plt: [] },
          canonicalize: canonicalizeCoreTaladro,
        });
        const pltSync = logueoDraftStore.syncDraft({
          entityId: name,
          scope: 'plt',
          origin: 'db',
          baseline: dbSnapshot ? dbSnapshot.ensayos_plt || [] : isPureLocal ? [] : null,
          draft: pltSource,
          canonicalize: canonicalizePltRows,
        });

        const isUnsaved = coreSync.isDirty || pltSync.isDirty;
        setDbSnapshotData(dbSnapshot);
        setDbSnapshotHash(dbHash);
        setCoreDirtyActive(coreSync.isDirty);
        setPltDirtyActive(pltSync.isDirty);
        setActiveTaladro(restoredTal);
        setOriginalName(isPureLocal ? null : restoredTal.name);
        setSyncStatus(isUnsaved ? 'unsaved' : 'synced');
        if (isUnsaved) {
          addPendingTaladro(name);
        } else {
          removePendingTaladro(name);
        }
        setDraftSyncTick((n) => n + 1);
        setUnsavedTaladrosCount(getPendingTaladroNames().length);
      } else {
        const defaultTal: Taladro = {
          name,
          proyecto: resolveDefaultCreationProject(selectedProject),
          geologo: "RD/RB",
          diametro: "HQ3",
          inclinacion: -60.0,
          campana: formatCampanaName(getCurrentCalendarYear()),
          fecha_registro: toLocalDateStr(new Date()),
          collar_este_proyectado: '' as unknown as number,
          collar_norte_proyectado: '' as unknown as number,
          collar_cota_proyectado: '' as unknown as number,
          prof_final_eoh_proyectada: '' as unknown as number,
          comentarios_proyectado: "",
          collar_este: '' as unknown as number,
          collar_norte: '' as unknown as number,
          collar_cota: '' as unknown as number,
          prof_final_eoh: '' as unknown as number,
          comentarios: "",
          turno: "D",
          surveys: [],
          corridas: [],
          discontinuidades: [],
          ensayos_plt: []
        };
        setActiveTaladro(defaultTal);
        setOriginalName(null);
        setDbSnapshotHash(null);
        setDbSnapshotData(null);
        setSyncStatus('unsaved');
        addPendingTaladro(name);
        setUnsavedTaladrosCount(getUnsavedTaladros().length);
      }
      if (shouldSwitchView) {
        setCurrentView('collar');
      }
      setSelectedLggRowIndex(getStoredLggRunIndex(name, restoredCorridasLen));
      setSelectedEstRowIndex(null);
      setSelectedPltRowIndex(null);
    } finally {
      if (selectSeq === selectTaladroReqSeqRef.current) {
        setIsLoadingTaladro(false);
      }
    }
  };

  const checkNameDetails = useCallback(
    async (name: string): Promise<{ exists: boolean; proyecto?: string | null }> => {
      const clean = name.trim().toUpperCase();
      if (!clean) return { exists: false };
      try {
        const res = await fetch(`${API_BASE}/api/taladros/existe?name=${encodeURIComponent(clean)}`);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        return { exists: !!data.exists, proyecto: data.proyecto ?? null };
      } catch (e) {
        const localMatch = taladros.find(t => t.name.toUpperCase() === clean);
        return { exists: Boolean(localMatch), proyecto: localMatch?.proyecto ?? null };
      }
    },
    [taladros]
  );

  const checkNameExists = useCallback(async (name: string): Promise<boolean> => {
    const info = await checkNameDetails(name);
    return info.exists;
  }, [checkNameDetails]);

  const handleCreateTaladro = (newTaladro: Taladro, targetView: string = 'collar') => {
    const cleanName = newTaladro.name.trim().toUpperCase();
    const taladroObj = { ...newTaladro, name: cleanName };

    setCachedTaladro(cleanName, taladroObj);
    addPendingTaladro(cleanName);

    setActiveTaladro(taladroObj);
    setOriginalName(null);
    setDbSnapshotHash(null);
    setDbSnapshotData(null);
    setSyncStatus('unsaved');
    setUnsavedTaladrosCount(getUnsavedTaladros().length);
    setProjectScopeNotice(null);
    setCurrentView(targetView);
  };

  const handleRenameTaladro = async (newName: string) => {
    if (!activeTaladro) return;
    const oldName = activeTaladro.name;
    const trimmedNewName = newName.trim().toUpperCase();
    if (!trimmedNewName || oldName === trimmedNewName) return;

    const isDuplicate = await checkNameExists(trimmedNewName);
    if (isDuplicate) {
      alert(`El código de taladro '${trimmedNewName}' ya pertenece a otro sondaje registrado en el proyecto. No se permiten nombres duplicados.`);
      return;
    }

    const updatedTal = { ...activeTaladro, name: trimmedNewName };
    setActiveTaladro(updatedTal);

    setCachedTaladro(trimmedNewName, updatedTal);
    localStorage.removeItem(getTaladroStorageKey(oldName));
    moveStoredLggRunIndex(oldName, trimmedNewName);
    void moveSondajePhotoDrafts(oldName, trimmedNewName);

    if (isTaladroPending(oldName)) {
      removePendingTaladro(oldName);
      addPendingTaladro(trimmedNewName);
    }
    setUnsavedTaladrosCount(getUnsavedTaladros().length);
  };

  const handleImportExcel = (importedRows: Corrida[], createNewWithName?: string) => {
    if (createNewWithName) {
      const newTal: Taladro = {
        name: createNewWithName.trim().toUpperCase(),
        proyecto: resolveDefaultCreationProject(selectedProject, activeTaladro?.proyecto),
        geologo: activeTaladro?.geologo || "RD/RB",
        diametro: activeTaladro?.diametro || "HQ3",
        inclinacion: activeTaladro?.inclinacion || -60.0,
        campana: activeTaladro?.campana || formatCampanaName(getCurrentCalendarYear()),
        fecha_registro: toLocalDateStr(new Date()),
        collar_este_proyectado: 0.0,
        collar_norte_proyectado: 0.0,
        collar_cota_proyectado: 0.0,
        prof_final_eoh_proyectada: 0.0,
        comentarios_proyectado: '',
        collar_este: 0.0,
        collar_norte: 0.0,
        collar_cota: 0.0,
        prof_final_eoh: 0.0,
        comentarios: '',
        turno: activeTaladro?.turno || "D",
        surveys: [],
        corridas: importedRows,
        discontinuidades: [],
        ensayos_plt: []
      };
      handleCreateTaladro(newTal, 'lgg');
    } else {
      handleCorridasChange(importedRows);
    }
  };

  const handleImportBatchExcel = (batchTaladros: { name: string; rows: Corrida[]; isNew: boolean }[]) => {
    if (!batchTaladros || batchTaladros.length === 0) return;

    let lastCreatedOrActiveName = activeTaladro?.name;

    batchTaladros.forEach(item => {
      const trimmedName = item.name.trim().toUpperCase();
      if (!trimmedName) return;

      if (item.isNew) {
        const newTal: Taladro = {
          name: trimmedName,
          proyecto: resolveDefaultCreationProject(selectedProject, activeTaladro?.proyecto),
          geologo: activeTaladro?.geologo || "RD/RB",
          diametro: activeTaladro?.diametro || "HQ3",
          inclinacion: activeTaladro?.inclinacion || -60.0,
          campana: activeTaladro?.campana || formatCampanaName(getCurrentCalendarYear()),
          fecha_registro: toLocalDateStr(new Date()),
          collar_este_proyectado: 0.0,
          collar_norte_proyectado: 0.0,
          collar_cota_proyectado: 0.0,
          prof_final_eoh_proyectada: 0.0,
          comentarios_proyectado: '',
          collar_este: 0.0,
          collar_norte: 0.0,
          collar_cota: 0.0,
          prof_final_eoh: 0.0,
          comentarios: '',
          turno: activeTaladro?.turno || "D",
          surveys: [],
          corridas: item.rows,
          discontinuidades: [],
          ensayos_plt: []
        };
        logueoDraftStore.syncDraft({
          entityId: trimmedName,
          scope: 'core',
          origin: 'new',
          baseline: null,
          draft: { ...newTal, ensayos_plt: [] },
          canonicalize: canonicalizeCoreTaladro,
        });
        setCachedTaladro(trimmedName, newTal);
        addPendingTaladro(trimmedName);
        lastCreatedOrActiveName = trimmedName;
      } else {
        if (activeTaladro && activeTaladro.name.trim().toUpperCase() === trimmedName) {
          handleCorridasChange(item.rows);
        } else {
          const cachedStr = getCachedTaladroRaw(trimmedName);
          if (cachedStr) {
            try {
              const parsed = JSON.parse(cachedStr);
              parsed.corridas = item.rows;
              const prevEnv = logueoDraftStore.getDraft<Partial<Taladro>>('core', trimmedName);
              logueoDraftStore.syncDraft({
                entityId: trimmedName,
                scope: 'core',
                origin: prevEnv?.origin || 'db',
                baseline: prevEnv?.baseline ?? parsed,
                draft: { ...parsed, ensayos_plt: [] },
                canonicalize: canonicalizeCoreTaladro,
              });
              setCachedTaladro(trimmedName, parsed);
              addPendingTaladro(trimmedName);
            } catch (e) {}
          }
        }
      }
    });

    setDraftSyncTick((n) => n + 1);
    setUnsavedTaladrosCount(getPendingTaladroNames().length);

    if (lastCreatedOrActiveName && lastCreatedOrActiveName !== activeTaladro?.name) {
      handleSelectTaladro(lastCreatedOrActiveName, false);
    }
  };

  const handleImportStructExcelData = (importedRows: any[]) => {
    if (!activeTaladro) return;
    const resolvedRows = normalizeImportedStructuralRows(importedRows, activeTaladro.corridas);
    handleDiscontinuidadesChange(resolvedRows);
  };

  const handleImportPltExcelData = (importedRows: any[]) => {
    if (!activeTaladro) return;

    const cleanNum = (val: any): number => {
      const num = parseFloat(val);
      return isNaN(num) || num === -1 ? 0 : num;
    };

    const resolveIsrmIndex = (ucs: number): string => {
      if (ucs <= 0.25) return "Suelo";
      if (ucs <= 1.0) return "R0";
      if (ucs <= 5.0) return "R1";
      if (ucs <= 25.0) return "R2";
      if (ucs <= 50.0) return "R3";
      if (ucs <= 100.0) return "R4";
      if (ucs <= 250.0) return "R5";
      return "R6";
    };

    const resolvedRows = importedRows.map((r, index) => {
      const from = parseFloat(r.from_m) || 0;
      const to = parseFloat(r.to_m) || 0;

      // Cruce espacial para ubicar la corrida correspondiente de LGG
      const match = activeTaladro.corridas.find(c => c.de <= from && to <= c.a);

      let c_desde = r.corrida_desde !== undefined ? parseFloat(r.corrida_desde) || 0 : 0;
      let c_hasta = r.corrida_hasta !== undefined ? parseFloat(r.corrida_hasta) || 0 : 0;

      // AUTOCOMPLETADO GEOLÓGICO:
      // Se ignoran datos externos y se extrae la información del taladro actual
      let lito1 = 'MZB';
      let lito2 = '-';
      let lito3 = '-';

      if (match) {
        c_desde = match.de;
        c_hasta = match.a;
        lito1 = match.lito1;
        lito2 = (match.lito2 === "-1" || !match.lito2) ? "-" : match.lito2;
        lito3 = (match.lito3 === "-1" || !match.lito3) ? "-" : match.lito3;
      }

      // Se ejecuta la resolución en cascada geomecánica oficial
      const resCascade = resolveLithologyCascade(
        lito1,
        lito2,
        lito3,
        'litologia_1',
        lito1
      );

      const resolvedLito1 = resCascade.lito1;
      const resolvedLito2 = resCascade.lito2 === "-" ? "-1" : resCascade.lito2;
      const resolvedLito3 = resCascade.lito3 === "-" ? "-1" : resCascade.lito3;
      const tipo_litologico = resCascade.clase;
      const factor_k = resCascade.k;

      const d = cleanNum(r.d_mm);
      const p = cleanNum(r.p_instr_kn);
      const long_muestra = parseFloat(((to - from) * 1000).toFixed(1));
      const long_corrida = parseFloat((c_hasta - c_desde).toFixed(2));

      const verif_de_longitud = (long_muestra > d && d > 0) ? "OK" : "Error";
      const verif_corrida = (c_desde <= from && from <= to && to <= c_hasta) ? "OK" : "Error";

      let is_mpa = 0;
      let fact_corr = 0;
      let is_50_mpa = 0;
      let ucs = 0;
      let isrm_indice_r = 'R0';

      if (d > 0 && p > 0) {
        const is_raw = (p * 1000) / (d * d);
        const fact_corr_raw = Math.pow(d / 50.0, 0.45);
        const is_50_raw = is_raw * fact_corr_raw;
        const ucs_raw = is_50_raw * factor_k;

        is_mpa = parseFloat(is_raw.toFixed(2));
        fact_corr = parseFloat(fact_corr_raw.toFixed(3));
        is_50_mpa = parseFloat(is_50_raw.toFixed(2));
        ucs = parseFloat(ucs_raw.toFixed(2));
        isrm_indice_r = resolveIsrmIndex(ucs);
      }

      return {
        fecha: r.fecha || toLocalDateStr(new Date()),
        nro_muestra: r.nro_muestra || `M${(index + 1).toString().padStart(2, '0')}`,
        nro_caja: parseInt(r.nro_caja) || 1,
        from_m: from,
        to_m: to,
        verif_corrida,
        long_de_corrida_m: long_corrida,
        este_m: parseFloat(r.este_m) || activeTaladro.collar_este || 0.0,
        norte_m: parseFloat(r.norte_m) || activeTaladro.collar_norte || 0.0,
        elevacion_msnm: parseFloat(r.elevacion_msnm) || activeTaladro.collar_cota || 0.0,
        long_de_muestra_mm: long_muestra,
        tipo_de_ensayo: r.tipo_de_ensayo || 'D',
        diametro_taladro_nominacion: r.diametro_taladro_nominacion || 'HQ',
        litologia_1: resolvedLito1,
        litologia_2: resolvedLito2,
        litologia_3: resolvedLito3,
        tipo_litologico,
        d_mm: d,
        verif_de_longitud,
        p_instr_kn: p,
        tipo_rotura_code: r.tipo_rotura_code || 'M',
        direccion_rotura_code: r.direccion_rotura_code || 'NA',
        ejecutadoPor: r.ejecutadoPor || 'CBA',
        is_mpa,
        fact_corr,
        is_50_mpa,
        factor_k,
        ucs,
        isrm_indice_r,
        observaciones: r.observaciones || '',
        corrida_desde: c_desde,
        corrida_hasta: c_hasta
      };
    });

    handleEnsayosPltChange(resolvedRows);
  };

  const handleDeleteTaladro = async (name: string) => {
    const isPureLocal = !localStorage.getItem(getSnapshotStorageKey(name));
    const confirmMsg = isPureLocal
      ? `¿Está seguro de que desea descartar el borrador local ${name}?`
      : `¿Está seguro de que desea eliminar permanentemente el taladro ${name}? Se borrará de la base de datos.`;

    if (!confirm(confirmMsg)) {
      return;
    }

    if (isPureLocal) {
      discardLocalTaladro(name);
      removeStoredLggRunIndex(name);
      void clearSondajePhotoDrafts(name);
      if (activeTaladro?.name === name) {
        setHasPendingPhotoDrafts(false);
        setPhotoSyncNonce((n) => n + 1);
      }
      const updatedSummaries = taladros.filter(t => t.name !== name);
      setTaladros(updatedSummaries);
      safeSetItem('geolog_taladros_summaries', JSON.stringify(updatedSummaries));

      if (activeTaladro?.name === name) {
        setActiveTaladro(null);
        setDbSnapshotHash(null);
        setDbSnapshotData(null);
      }
      setUnsavedTaladrosCount(getUnsavedTaladros().length);
      setCurrentView('dashboard');
      fetchTaladros(page, activeDateRange, searchTerm, isGlobalSearch, advancedFilters);
      return;
    }

    setSyncStatus('saving');
    const updatedSummaries = taladros.filter(t => t.name !== name);
    safeSetItem('geolog_taladros_summaries', JSON.stringify(updatedSummaries));
    evictTaladro(name);
    removePendingTaladro(name);
    removeStoredLggRunIndex(name);
    void clearSondajePhotoDrafts(name);
    if (activeTaladro?.name === name) {
      setHasPendingPhotoDrafts(false);
      setPhotoSyncNonce((n) => n + 1);
    }
    setUnsavedTaladrosCount(getUnsavedTaladros().length);

    try {
      const res = await fetch(`${API_BASE}/api/taladros/${encodeURIComponent(name)}`, {
        method: 'DELETE',
        headers: buildProjectScopeHeaders(selectedProject),
      });
      if (res.ok) {
        setSyncStatus('synced');
        setSyncMessage(`Taladro ${name} eliminado con éxito del servidor.`);
      } else {
        throw new Error("HTTP " + res.status);
      }
    } catch (e) {
      setSyncStatus('offline');
      setSyncMessage(`Taladro ${name} eliminado localmente.`);
    }

    if (activeTaladro?.name === name) {
      setActiveTaladro(null);
      setDbSnapshotHash(null);
      setDbSnapshotData(null);
    }
    setCurrentView('dashboard');
    fetchTaladros(page, activeDateRange, searchTerm, isGlobalSearch, advancedFilters);
  };

  const getBaseCoreWithoutPlt = (t: Taladro): Taladro => ({ ...t, ensayos_plt: [] });

  const formatSaveErrorDetail = (rawDetail: any): string => {
    if (typeof rawDetail === 'string') return rawDetail;
    if (Array.isArray(rawDetail)) return rawDetail.map((d: any) => d?.msg || JSON.stringify(d)).join('\n');
    if (rawDetail && typeof rawDetail === 'object') {
      const msg = rawDetail.message || 'Error de validación del servidor';
      const issues = Array.isArray(rawDetail.issues)
        ? rawDetail.issues.map((i: any) => `[${i.rule_id || i.field}] ${i.message}`).join('\n')
        : '';
      return issues ? `${msg}\n${issues}` : msg;
    }
    return String(rawDetail || 'Error desconocido');
  };

  const handleSaveActivePlt = async (scopeOverride?: ProjectScope) => {
    if (!activeTaladro) return;
    const effectiveScope = scopeOverride ?? selectedProject;
    const normProj = normalizeConcreteProject(activeTaladro.proyecto);
    if (effectiveScope !== PROJECT_ALL_OPTION && normProj && !taladroMatchesProjectScope(normProj, effectiveScope)) {
      setPendingSaveMismatchTarget(normProj);
      return;
    }

    const blockingPltFromFresh =
      ssotValidation.isFresh && ssotValidation.result
        ? ssotValidation.result.issues.filter((i) => i.blocking && i.module === 'PLT')
        : null;
    if (blockingPltFromFresh === null) {
      const ssotFresh = await ssotValidation.revalidateNow('plt');
      if (!ssotFresh) {
        setSaveResultModal({
          show: true,
          success: false,
          message: `No se pueden guardar los Ensayos PLT de ${activeTaladro.name}: validación no disponible.`,
          details: 'Verifique la conexión con el backend antes de sincronizar con SQL Server.',
        });
        return;
      }
      if (!ssotFresh.can_save) {
        const blocking = ssotFresh.issues.filter((i) => i.blocking && i.module === 'PLT');
        setSaveResultModal({
          show: true,
          success: false,
          message: `No se pueden guardar los Ensayos PLT de ${activeTaladro.name}: ${blocking.length} error(es) bloqueante(s).`,
          details: blocking.map((i) => `[${i.rule_id}] ${i.message}`).join('\n'),
        });
        return;
      }
    } else if (blockingPltFromFresh.length > 0) {
      setSaveResultModal({
        show: true,
        success: false,
        message: `No se pueden guardar los Ensayos PLT de ${activeTaladro.name}: ${blockingPltFromFresh.length} error(es) bloqueante(s).`,
        details: blockingPltFromFresh.map((i) => `[${i.rule_id}] ${i.message}`).join('\n'),
      });
      return;
    }

    setSyncStatus('saving');
    setSyncMessage('Sincronizando Ensayos PLT con SQL Server...');
    try {
      const diffSummary = computeTaladroDiff(dbSnapshotData, activeTaladro, { scope: 'plt' });
      const prePltReport = buildLogueoSaveAuditReport({
        phase: 'preview',
        moduleScope: 'plt',
        target: 'active',
        activeName: activeTaladro.name,
        activeTaladro,
        activeSnapshot: dbSnapshotData,
        isActiveNew: isActiveEntityNewForPlt,
      });
      const res = await savePltRegistro(API_BASE, activeTaladro.name, {
        ensayos_plt: activeTaladro.ensayos_plt || [],
        proyecto: activeTaladro.proyecto,
        campana: activeTaladro.campana,
        collar: activeTaladro,
        corridas: activeTaladro.corridas || [],
      });
      const savedRows: EnsayoPlt[] = Array.isArray(res?.ensayos_plt)
        ? res.ensayos_plt
        : activeTaladro.ensayos_plt || [];

      const updatedActive: Taladro = { ...activeTaladro, ensayos_plt: savedRows };
      const updatedSnapshot: Taladro = dbSnapshotData
        ? { ...dbSnapshotData, ensayos_plt: JSON.parse(JSON.stringify(savedRows)) }
        : JSON.parse(JSON.stringify(updatedActive));

      logueoDraftStore.markCleanSaved('plt', activeTaladro.name, savedRows, canonicalizePltRows);
      setDbSnapshotData(updatedSnapshot);
      const nextHash = computeTaladroHash(updatedSnapshot);
      setDbSnapshotHash(nextHash);
      setCachedSnapshotData(activeTaladro.name, updatedSnapshot);
      setCachedSnapshotHash(activeTaladro.name, nextHash);
      setActiveTaladro(updatedActive);
      setPltDirtyActive(false);

      const coreStillDirty =
        logueoDraftStore.getPendingIds('core').includes(activeTaladro.name.trim().toUpperCase()) ||
        hasPendingPhotoDrafts;
      if (!coreStillDirty) {
        localStorage.removeItem(getTaladroStorageKey(activeTaladro.name));
        removePendingTaladro(activeTaladro.name);
      }
      setSyncStatus(coreStillDirty ? 'unsaved' : 'synced');
      setSyncMessage('Ensayos PLT guardados con éxito en SQL Server.');
      setDraftSyncTick((n) => n + 1);
      setUnsavedTaladrosCount(getPendingTaladroNames().length);

      const remainingCore = logueoDraftStore.getPendingIds('core');
      const committedReport: SaveAuditReport = {
        ...prePltReport,
        phase: 'committed',
        timestampIso: new Date().toISOString(),
        otherModulePendingNames: remainingCore,
        otherModulePendingCount: remainingCore.length,
        entities: prePltReport.entities.map((e) => ({ ...e, status: 'saved' })),
      };

      setSaveResultModal({
        show: true,
        success: true,
        message: `Ensayos PLT de ${activeTaladro.name} guardados en SQL Server (${savedRows.length} registros).`,
        diffSummary,
        auditReport: committedReport,
      });
      fetchTaladros(page, activeDateRange, searchTerm, isGlobalSearch, advancedFilters);
    } catch (err: any) {
      setSyncStatus('unsaved');
      setSyncMessage(`Fallo al guardar PLT: ${err?.message || 'Error del servidor'}`);
      setSaveResultModal({
        show: true,
        success: false,
        message: `No se pudieron guardar los Ensayos PLT de ${activeTaladro.name}.`,
        details: formatSaveErrorDetail(err?.detail || err?.message),
      });
    }
  };

  const handleSaveActive = async (scopeOverride?: ProjectScope, moduleOverride?: PersistenceScope) => {
    if (!activeTaladro) return;
    const targetModule = moduleOverride ?? saveModalState.scope ?? activeScope;
    if (targetModule === 'plt') {
      await handleSaveActivePlt(scopeOverride);
      return;
    }

    const effectiveScope = scopeOverride ?? selectedProject;

    // 0. Validar coincidencia con selector de proyecto activo antes de guardar
    const normProj = normalizeConcreteProject(activeTaladro.proyecto);
    if (effectiveScope !== PROJECT_ALL_OPTION && normProj && !taladroMatchesProjectScope(normProj, effectiveScope)) {
      setPendingSaveMismatchTarget(normProj);
      return;
    }

    // 1. Revalidación síncrona estrictamente para módulo Core (reutiliza preview fresco si ya está vigente)
    const blockingCoreFromFresh =
      ssotValidation.isFresh && ssotValidation.result
        ? ssotValidation.result.issues.filter((i) => i.blocking && i.module !== 'PLT')
        : null;
    if (blockingCoreFromFresh === null) {
      const ssotFresh = await ssotValidation.revalidateNow('core');
      if (!ssotFresh) {
        setSaveResultModal({
          show: true,
          success: false,
          message: `No se puede guardar ${activeTaladro.name}: la validación del servidor no está disponible.`,
          details: 'Verifique la conexión con el backend antes de sincronizar con SQL Server.'
        });
        return;
      }
      if (!ssotFresh.can_save) {
        const blocking = ssotFresh.issues.filter(i => i.blocking && i.module !== 'PLT');
        setSaveResultModal({
          show: true,
          success: false,
          message: `No se puede guardar ${activeTaladro.name}: ${blocking.length} error(es) bloqueante(s) SSOT.`,
          details: blocking.map(i => `[${i.rule_id}] ${i.message}`).join('\n')
        });
        return;
      }
    } else if (blockingCoreFromFresh.length > 0) {
      setSaveResultModal({
        show: true,
        success: false,
        message: `No se puede guardar ${activeTaladro.name}: ${blockingCoreFromFresh.length} error(es) bloqueante(s) SSOT.`,
        details: blockingCoreFromFresh.map(i => `[${i.rule_id}] ${i.message}`).join('\n')
      });
      return;
    }

    // Name collision check if renaming
    if (originalName && originalName !== activeTaladro.name) {
      const check = await verifyTaladroNameCollisions([activeTaladro.name], API_BASE, taladros.map(t => t.name));
      if (!check.ok) {
        setSaveResultModal({
          show: true,
          success: false,
          message: `No se puede guardar: el código de taladro '${activeTaladro.name}' ya existe en el proyecto.`
        });
        return;
      }
    }

    setSyncStatus('saving');
    setSyncMessage("Sincronizando Logueo / Estructural con SQL Server...");
    setCachedTaladro(activeTaladro.name, activeTaladro);

    const summaryIndex = taladros.findIndex(t => t.name === activeTaladro.name);
    if (summaryIndex !== -1) {
      const updatedSummaries = [...taladros];
      updatedSummaries[summaryIndex] = {
        ...updatedSummaries[summaryIndex],
        corridas_count: activeTaladro.corridas.length,
        surveys_count: activeTaladro.surveys.length
      };
      safeSetItem('geolog_taladros_summaries', JSON.stringify(updatedSummaries));
    }

    try {
      const savePayload =
        originalName && originalName !== activeTaladro.name
          ? { ...activeTaladro, original_name: originalName }
          : activeTaladro;
      const saveController = new AbortController();
      const saveTimer = window.setTimeout(() => saveController.abort(), 120_000);
      let res: Response;
      try {
        res = await fetch(`${API_BASE}/api/taladros?scope=core`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...buildProjectScopeHeaders(effectiveScope),
          },
          body: JSON.stringify(savePayload),
          signal: saveController.signal,
        });
      } finally {
        window.clearTimeout(saveTimer);
      }

      if (res.ok) {
        const saveData = await res.json().catch(() => ({}));
        const photoKeyMap: Record<string, string> =
          saveData && typeof saveData.photo_key_map === 'object' && saveData.photo_key_map
            ? saveData.photo_key_map
            : {};

        if (originalName && originalName !== activeTaladro.name) {
          try {
            await fetch(`${API_BASE}/api/taladros/${encodeURIComponent(originalName)}`, {
              method: 'DELETE',
              headers: buildProjectScopeHeaders(effectiveScope),
            });
          } catch (delErr) {
            console.error("Failed to delete old taladro after rename:", delErr);
          }
          discardLocalTaladro(originalName);
          removeStoredLggRunIndex(originalName);
          void clearSondajePhotoDrafts(originalName);
        }

        const diffSummary = computeTaladroDiff(dbSnapshotData, activeTaladro, { scope: 'core' });
        const preCoreReport = buildLogueoSaveAuditReport({
          phase: 'preview',
          moduleScope: 'core',
          target: 'active',
          activeName: activeTaladro.name,
          activeTaladro,
          activeSnapshot: dbSnapshotData,
          isActiveNew: !dbSnapshotData,
        });

        // Rehidratar Core canónico devuelto por BD sin pisar borradores PLT locales si existen
        const currentLivePlt = activeTaladro.ensayos_plt || [];
        let canonicalCore: Taladro = activeTaladro;
        try {
          const reloadRes = await fetch(`${API_BASE}/api/taladros/${encodeURIComponent(activeTaladro.name)}`, {
            headers: buildProjectScopeHeaders(effectiveScope),
          });
          if (reloadRes.ok) {
            canonicalCore = hydrateLoadedTaladro(await reloadRes.json());
          }
        } catch (reloadErr) {
          console.warn("No se pudo rehidratar desde BD tras guardar; usando estado local:", reloadErr);
        }

        await flushPhotoDraftsAfterSave(
          canonicalCore.name,
          API_BASE,
          photoKeyMap,
          canonicalCore.corridas || []
        );
        const stillPendingPhotos = await hasSondajePhotoDrafts(canonicalCore.name).catch(() => false);
        setHasPendingPhotoDrafts(stillPendingPhotos);
        setPhotoSyncNonce((n) => n + 1);

        const newSnapshot: Taladro = JSON.parse(JSON.stringify(canonicalCore));
        const newHash = computeTaladroHash(newSnapshot);
        isNewTaladroOriginRef.current = false;
        setDbSnapshotData(newSnapshot);
        setDbSnapshotHash(newHash);
        setCachedSnapshotData(canonicalCore.name, newSnapshot);
        setCachedSnapshotHash(canonicalCore.name, newHash);
        setOriginalName(canonicalCore.name);
        originProjectBeforeEditRef.current = null;

        if (!stillPendingPhotos) {
          logueoDraftStore.markCleanSaved('core', canonicalCore.name, getBaseCoreWithoutPlt(canonicalCore), canonicalizeCoreTaladro);
          setCoreDirtyActive(false);
        }

        const hasPltDraftPending = logueoDraftStore
          .getPendingIds('plt')
          .includes(canonicalCore.name.trim().toUpperCase());
        const mergedActive: Taladro = {
          ...canonicalCore,
          ensayos_plt: hasPltDraftPending ? currentLivePlt : canonicalCore.ensayos_plt || [],
        };
        setActiveTaladro(mergedActive);

        if (!stillPendingPhotos && !hasPltDraftPending) {
          localStorage.removeItem(getTaladroStorageKey(canonicalCore.name));
          removePendingTaladro(canonicalCore.name);
        } else {
          setCachedTaladro(canonicalCore.name, mergedActive);
          addPendingTaladro(canonicalCore.name);
        }

        const anyDirtyNow = stillPendingPhotos || hasPltDraftPending;
        setSyncStatus(anyDirtyNow ? 'unsaved' : 'synced');
        setDraftSyncTick((n) => n + 1);
        setUnsavedTaladrosCount(getPendingTaladroNames().length);
        setSyncMessage("Logueo / Estructural guardado con éxito en SQL Server.");

        const remainingPlt = logueoDraftStore.getPendingIds('plt');
        const committedCoreReport: SaveAuditReport = {
          ...preCoreReport,
          phase: 'committed',
          timestampIso: new Date().toISOString(),
          otherModulePendingNames: remainingPlt,
          otherModulePendingCount: remainingPlt.length,
          entities: preCoreReport.entities.map((e) => ({ ...e, status: 'saved' })),
        };

        setSaveResultModal({
          show: true,
          success: true,
          message: diffSummary.isNew
            ? `Nuevo taladro ${activeTaladro.name} creado con éxito en SQL Server.`
            : `Sincronización completada para ${activeTaladro.name}.`,
          diffSummary,
          auditReport: committedCoreReport,
        });

        fetchTaladros(page, activeDateRange, searchTerm, isGlobalSearch, advancedFilters);
      } else {
        const errorData = await res.json().catch(() => ({ detail: "Error interno del servidor." }));
        const rawDetail = errorData.detail || "Error de consistencia o restricciones en la base de datos.";
        const detailText = formatSaveErrorDetail(rawDetail);
        setSyncStatus('unsaved');
        setSyncMessage(`Fallo al guardar: ${typeof rawDetail === 'object' && rawDetail?.message ? rawDetail.message : detailText}`);
        setSaveResultModal({
          show: true,
          success: false,
          message: `No se pudo guardar el taladro ${activeTaladro.name}. Ningún registro fue modificado en la base de datos.`,
          details: detailText
        });
      }
    } catch (e) {
      setSyncStatus('unsaved');
      setSyncMessage("Sin conexión con el servidor.");
      setSaveResultModal({
        show: true,
        success: false,
        message: `No se pudo establecer conexión con el servidor de base de datos.`,
        details: "Verifique que el backend esté corriendo y que la red esté disponible. Sus datos están preservados en almacenamiento local."
      });
    }
  };

  // ─── MANEJADOR DE CONFIRMACIÓN DE GUARDADO (DESDE MODAL DESACOPLADO) ──────────
  const handleConfirmSave = async (target: 'active' | 'all' = 'active') => {
    const scopeModule = saveModalState.scope;
    setSaveModalState((prev) => ({ ...prev, show: false }));
    setIsLoadingTaladro(true);

    try {
      if (target === 'all') {
        if (scopeModule === 'plt') {
          const pltPendingNames = logueoDraftStore.getPendingIds('plt');
          if (activeTaladro && pltDirtyActive && !pltPendingNames.includes(activeTaladro.name.trim().toUpperCase())) {
            pltPendingNames.push(activeTaladro.name.trim().toUpperCase());
          }
          if (pltPendingNames.length === 0) {
            setIsLoadingTaladro(false);
            return;
          }
          setSyncStatus('saving');
          setSyncMessage(`Sincronizando Ensayos PLT de ${pltPendingNames.length} sondaje(s)...`);

          let savedCount = 0;
          let errorsCount = 0;
          const entityErrors: Record<string, string> = {};
          const preBatchPltReport = buildLogueoSaveAuditReport({
            phase: 'preview',
            moduleScope: 'plt',
            target: 'all',
            activeName: activeTaladro?.name || '',
            activeTaladro,
            activeSnapshot: dbSnapshotData,
            isActiveNew: isActiveEntityNewForPlt,
          });

          for (const name of pltPendingNames) {
            const isActive = Boolean(activeTaladro && activeTaladro.name.trim().toUpperCase() === name);
            const pltEnv = logueoDraftStore.getDraft<EnsayoPlt[]>('plt', name);
            const rowsToSave = isActive && activeTaladro ? activeTaladro.ensayos_plt || [] : pltEnv?.draft || [];
            const ctxBase = isActive && activeTaladro ? activeTaladro : null;

            if (ctxBase && !taladroMatchesProjectScope(ctxBase.proyecto, selectedProject)) {
              continue;
            }

            try {
              const ssotCheck = await fetchTaladroPreview(
                {
                  name,
                  proyecto: ctxBase?.proyecto || '',
                  collar: ctxBase || {},
                  corridas: ctxBase?.corridas || [],
                  ensayos_plt: rowsToSave,
                },
                { requestId: `batch-plt-${name}-${Date.now()}`, draftRevision: 1, scope: 'plt' }
              );
              if (!ssotCheck.can_save) {
                errorsCount++;
                entityErrors[name] = 'Bloqueado por validaciones QA/QC o campos obligatorios PLT.';
                continue;
              }
              const res = await savePltRegistro(API_BASE, name, {
                ensayos_plt: rowsToSave,
                proyecto: ctxBase?.proyecto,
                campana: ctxBase?.campana,
                collar: ctxBase || undefined,
                corridas: ctxBase?.corridas,
              });
              const persistedRows: EnsayoPlt[] = Array.isArray(res?.ensayos_plt) ? res.ensayos_plt : rowsToSave;
              logueoDraftStore.markCleanSaved('plt', name, persistedRows, canonicalizePltRows);
              savedCount++;

              if (isActive && activeTaladro) {
                const updatedActive = { ...activeTaladro, ensayos_plt: persistedRows };
                setActiveTaladro(updatedActive);
                setPltDirtyActive(false);
                if (dbSnapshotData) {
                  const nextSnap = { ...dbSnapshotData, ensayos_plt: JSON.parse(JSON.stringify(persistedRows)) };
                  setDbSnapshotData(nextSnap);
                  const nextHash = computeTaladroHash(nextSnap);
                  setDbSnapshotHash(nextHash);
                  setCachedSnapshotData(name, nextSnap);
                  setCachedSnapshotHash(name, nextHash);
                }
              }
            } catch (err: any) {
              errorsCount++;
              entityErrors[name] = err?.message || 'Error de red o base de datos al guardar PLT.';
            }
          }

          setDraftSyncTick((n) => n + 1);
          setUnsavedTaladrosCount(getPendingTaladroNames().length);
          const remainingCore = logueoDraftStore.getPendingIds('core');
          const committedBatchPltReport: SaveAuditReport = {
            ...preBatchPltReport,
            phase: 'committed',
            timestampIso: new Date().toISOString(),
            otherModulePendingNames: remainingCore,
            otherModulePendingCount: remainingCore.length,
            entities: preBatchPltReport.entities.map((e) => {
              const errMsg = entityErrors[e.entityName];
              return errMsg
                ? { ...e, status: 'error', errorMessage: errMsg }
                : { ...e, status: 'saved' };
            }),
          };

          setSaveResultModal({
            show: true,
            success: errorsCount === 0,
            message:
              errorsCount === 0
                ? `Se guardaron Ensayos PLT de ${savedCount} sondaje(s) en SQL Server.`
                : `Sincronización PLT parcial: ${savedCount} guardados, ${errorsCount} con errores.`,
            auditReport: committedBatchPltReport,
          });
          fetchTaladros(page, activeDateRange, searchTerm, isGlobalSearch, advancedFilters);
          return;
        }

        // Guardado masivo únicamente del módulo Core (Logueo / Estructural)
        const pendingSet = new Set<string>([
          ...logueoDraftStore.getPendingIds('core'),
          ...getUnsavedTaladros(),
        ]);
        if (activeTaladro && coreDirtyActive) {
          pendingSet.add(activeTaladro.name.trim().toUpperCase());
        }
        const unsavedNames = [...pendingSet];

        if (unsavedNames.length === 0) {
          setIsLoadingTaladro(false);
          return;
        }

        setSyncStatus('saving');
        setSyncMessage(`Sincronizando ${unsavedNames.length} sondajes con SQL Server...`);

        let savedCount = 0;
        let errorsCount = 0;
        const entityErrors: Record<string, string> = {};
        const preBatchCoreReport = buildLogueoSaveAuditReport({
          phase: 'preview',
          moduleScope: 'core',
          target: 'all',
          activeName: activeTaladro?.name || '',
          activeTaladro,
          activeSnapshot: dbSnapshotData,
          isActiveNew: Boolean(activeTaladro && !dbSnapshotData),
        });

        for (const name of unsavedNames) {
          const coreEnv = logueoDraftStore.getDraft<Partial<Taladro>>('core', name);
          let taladroData: Taladro | null =
            activeTaladro && activeTaladro.name.trim().toUpperCase() === name ? activeTaladro : null;
          if (!taladroData && coreEnv?.draft) {
            taladroData = { ...coreEnv.draft, name, ensayos_plt: [] } as Taladro;
          }
          if (!taladroData) {
            const cachedStr = getCachedTaladroRaw(name);
            if (cachedStr) {
              try {
                taladroData = JSON.parse(cachedStr);
              } catch {}
            }
          }

          if (taladroData && !taladroMatchesProjectScope(taladroData.proyecto, selectedProject)) {
            continue;
          }

          if (taladroData) {
            try {
              const ssotCheck = await fetchTaladroPreview(
                taladroData as unknown as Record<string, unknown>,
                {
                  requestId: `batch-save-${name}-${Date.now()}`,
                  draftRevision: 1,
                  scope: 'core',
                }
              );
              if (!ssotCheck.can_save) {
                errorsCount++;
                entityErrors[name] = 'Bloqueado por reglas QA/QC o campos vacíos del módulo Core.';
                continue;
              }
            } catch {
              errorsCount++;
              entityErrors[name] = 'Error consultando validación SSOT previa al guardado.';
              continue;
            }

            try {
              const res = await fetch(`${API_BASE}/api/taladros?scope=core`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...buildProjectScopeHeaders(selectedProject),
                },
                body: JSON.stringify(taladroData)
              });
              if (res.ok) {
                const saveData = await res.json().catch(() => ({}));
                const photoKeyMap: Record<string, string> =
                  saveData && typeof saveData.photo_key_map === 'object' && saveData.photo_key_map
                    ? saveData.photo_key_map
                    : {};
                await flushPhotoDraftsAfterSave(
                  name,
                  API_BASE,
                  photoKeyMap,
                  taladroData.corridas || []
                );
                savedCount++;
                logueoDraftStore.markCleanSaved('core', name, getBaseCoreWithoutPlt(taladroData), canonicalizeCoreTaladro);
                if (!logueoDraftStore.getPendingIds('plt').includes(name)) {
                  removePendingTaladro(name);
                  localStorage.removeItem(getTaladroStorageKey(name));
                }
                const dbSnapshot = JSON.parse(JSON.stringify(taladroData));
                const dbHash = computeTaladroHash(taladroData);
                setCachedSnapshotData(name, dbSnapshot);
                setCachedSnapshotHash(name, dbHash);
              } else {
                errorsCount++;
                entityErrors[name] = `Error HTTP (${res.status}) al guardar sondaje.`;
              }
            } catch {
              errorsCount++;
              entityErrors[name] = 'Error de conexión con SQL Server.';
            }
          }
        }

        if (activeTaladro) {
          const stillPendingPhotos = await hasSondajePhotoDrafts(activeTaladro.name).catch(() => false);
          setHasPendingPhotoDrafts(stillPendingPhotos);
          setPhotoSyncNonce((n) => n + 1);
          const coreStillPending = logueoDraftStore
            .getPendingIds('core')
            .includes(activeTaladro.name.trim().toUpperCase());
          const pltStillPending = logueoDraftStore
            .getPendingIds('plt')
            .includes(activeTaladro.name.trim().toUpperCase());
          setCoreDirtyActive(coreStillPending || stillPendingPhotos);
          if (!coreStillPending && !stillPendingPhotos) {
            isNewTaladroOriginRef.current = false;
            const newHash = computeTaladroHash(activeTaladro);
            setDbSnapshotData(JSON.parse(JSON.stringify(activeTaladro)));
            setDbSnapshotHash(newHash);
          }
          setSyncStatus(coreStillPending || pltStillPending || stillPendingPhotos ? 'unsaved' : 'synced');
        }
        setDraftSyncTick((n) => n + 1);
        setUnsavedTaladrosCount(getPendingTaladroNames().length);

        const remainingPlt = logueoDraftStore.getPendingIds('plt');
        const committedBatchCoreReport: SaveAuditReport = {
          ...preBatchCoreReport,
          phase: 'committed',
          timestampIso: new Date().toISOString(),
          otherModulePendingNames: remainingPlt,
          otherModulePendingCount: remainingPlt.length,
          entities: preBatchCoreReport.entities.map((e) => {
            const errMsg = entityErrors[e.entityName];
            return errMsg
              ? { ...e, status: 'error', errorMessage: errMsg }
              : { ...e, status: 'saved' };
          }),
        };

        setSaveResultModal({
          show: true,
          success: errorsCount === 0,
          message: errorsCount === 0
            ? `Se guardaron exitosamente ${savedCount} sondaje(s) en SQL Server.`
            : `Sincronización parcial: ${savedCount} guardados, ${errorsCount} con errores.`,
          auditReport: committedBatchCoreReport,
        });
        fetchTaladros(page, activeDateRange, searchTerm, isGlobalSearch, advancedFilters);
      } else {
        await handleSaveActive(undefined, scopeModule);
      }
    } finally {
      setIsLoadingTaladro(false);
    }
  };

  // ─── DESCARTAR CAMBIOS NO GUARDADOS POR MÓDULO (CORE vs PLT) ─────────────────
  const handleConfirmDiscard = (target: 'active' | 'all' = 'active') => {
    const scopeModule = discardModalState.scope;
    setDiscardModalState((prev) => ({ ...prev, show: false }));
    const recordedOrigin = originProjectBeforeEditRef.current;

    if (scopeModule === 'plt') {
      if (target === 'all') {
        logueoDraftStore.discardAllDrafts('plt');
        if (activeTaladro) {
          const basePlts: EnsayoPlt[] = JSON.parse(JSON.stringify(dbSnapshotData?.ensayos_plt || []));
          const nextActive: Taladro = { ...activeTaladro, ensayos_plt: basePlts };
          setActiveTaladro(nextActive);
          setPltDirtyActive(false);
          if (!coreDirtyActive && !logueoDraftStore.getPendingIds('core').includes(activeTaladro.name.trim().toUpperCase())) {
            removePendingTaladro(activeTaladro.name);
            localStorage.removeItem(getTaladroStorageKey(activeTaladro.name));
          }
        }
        setSyncMessage('Todos los borradores de Ensayos PLT han sido descartados.');
      } else if (activeTaladro) {
        logueoDraftStore.discardDraft('plt', activeTaladro.name);
        const basePlts: EnsayoPlt[] = JSON.parse(JSON.stringify(dbSnapshotData?.ensayos_plt || []));
        const nextActive: Taladro = { ...activeTaladro, ensayos_plt: basePlts };
        setActiveTaladro(nextActive);
        setPltDirtyActive(false);
        const corePending = logueoDraftStore
          .getPendingIds('core')
          .includes(activeTaladro.name.trim().toUpperCase()) || hasPendingPhotoDrafts;
        if (!corePending) {
          removePendingTaladro(activeTaladro.name);
          localStorage.removeItem(getTaladroStorageKey(activeTaladro.name));
        }
        setSyncMessage(`Cambios PLT descartados para ${activeTaladro.name}.`);
      }

      setDraftSyncTick((n) => n + 1);
      const nextPendingNames = getPendingTaladroNames();
      setUnsavedTaladrosCount(nextPendingNames.length);
      if (activeTaladro) {
        const up = activeTaladro.name.trim().toUpperCase();
        const activeCoreDirty = logueoDraftStore.getPendingIds('core').includes(up) || hasPendingPhotoDrafts;
        setSyncStatus(activeCoreDirty ? 'unsaved' : 'synced');
      }
      return;
    }

    // Descartar únicamente módulo Core (Logueo / Estructural) preservando PLT pendiente si existe
    if (target === 'all') {
      const coreIds = new Set<string>([
        ...logueoDraftStore.getPendingIds('core'),
        ...getUnsavedTaladros(),
      ]);
      let restoredActiveProject: string | null = null;
      let discardedActiveDraft = false;

      for (const name of coreIds) {
        void clearSondajePhotoDrafts(name);
        logueoDraftStore.discardDraft('core', name);
        const snapRaw = localStorage.getItem(getSnapshotStorageKey(name));
        if (snapRaw) {
          try {
            const parsedSnap: Taladro = JSON.parse(snapRaw);
            const snapHash = computeTaladroHash(parsedSnap);
            setCachedSnapshotData(name, parsedSnap);
            setCachedSnapshotHash(name, snapHash);
            if (!logueoDraftStore.getPendingIds('plt').includes(name.trim().toUpperCase())) {
              removePendingTaladro(name);
              localStorage.removeItem(getTaladroStorageKey(name));
            }
            clearTaladroValidation(name);
            if (activeTaladro && activeTaladro.name.trim().toUpperCase() === name.trim().toUpperCase()) {
              const pltEnv = logueoDraftStore.getDraft<EnsayoPlt[]>('plt', name);
              const restoredWithPlt: Taladro = {
                ...parsedSnap,
                ensayos_plt: pltEnv?.draft ?? parsedSnap.ensayos_plt ?? [],
              };
              setActiveTaladro(restoredWithPlt);
              setDbSnapshotData(parsedSnap);
              setDbSnapshotHash(snapHash);
              setCoreDirtyActive(false);
              restoredActiveProject = parsedSnap.proyecto || null;
            }
          } catch {
            discardLocalTaladro(name);
            removeStoredLggRunIndex(name);
          }
        } else {
          discardLocalTaladro(name);
          removeStoredLggRunIndex(name);
          if (activeTaladro && activeTaladro.name.trim().toUpperCase() === name.trim().toUpperCase()) {
            setActiveTaladro(null);
            setDbSnapshotHash(null);
            setDbSnapshotData(null);
            setCoreDirtyActive(false);
            setPltDirtyActive(false);
            setCurrentView('dashboard');
            discardedActiveDraft = true;
          }
        }
      }
      if (activeTaladro) {
        void clearSondajePhotoDrafts(activeTaladro.name);
        if (originalName && originalName !== activeTaladro.name) {
          void clearSondajePhotoDrafts(originalName);
        }
      }
      isNewTaladroOriginRef.current = false;
      setHasPendingPhotoDrafts(false);
      setPhotoSyncNonce((n) => n + 1);
      setCoreDirtyActive(false);
      setDraftSyncTick((n) => n + 1);
      setUnsavedTaladrosCount(getPendingTaladroNames().length);
      setSyncStatus(pltDirtyActive ? 'unsaved' : 'synced');
      setSyncMessage('Todos los cambios de Logueo / Estructural han sido descartados.');
      originProjectBeforeEditRef.current = null;

      let scopeToFetch: ProjectScope = selectedProject;
      if (recordedOrigin && recordedOrigin !== selectedProject) {
        if (discardedActiveDraft || (restoredActiveProject && taladroMatchesProjectScope(restoredActiveProject, recordedOrigin))) {
          scopeToFetch = recordedOrigin;
          applyProjectScopeChange(recordedOrigin, { immediate: true });
          return;
        }
      }
      if (
        restoredActiveProject &&
        selectedProject !== PROJECT_ALL_OPTION &&
        !taladroMatchesProjectScope(restoredActiveProject, selectedProject)
      ) {
        const fallbackProj = normalizeConcreteProject(restoredActiveProject) || PROJECT_ALL_OPTION;
        applyProjectScopeChange(fallbackProj, { immediate: true });
        return;
      }

      fetchTaladros(page, activeDateRange, searchTerm, isGlobalSearch, advancedFilters, scopeToFetch);
    } else {
      if (!activeTaladro) return;
      const name = activeTaladro.name;
      void clearSondajePhotoDrafts(name);
      if (originalName && originalName !== name) {
        void clearSondajePhotoDrafts(originalName);
      }
      setHasPendingPhotoDrafts(false);
      setPhotoSyncNonce((n) => n + 1);
      logueoDraftStore.discardDraft('core', name);

      let snap = dbSnapshotData;
      if (!snap) {
        try {
          const snapRaw = localStorage.getItem(getSnapshotStorageKey(name));
          if (snapRaw) snap = JSON.parse(snapRaw);
        } catch {}
      }

      const isFromDb = taladros.some(t => t.name.trim().toUpperCase() === name.trim().toUpperCase());
      if (isFromDb && !snap) {
        originProjectBeforeEditRef.current = null;
        handleSelectTaladro(name, false);
        return;
      }

      originProjectBeforeEditRef.current = null;

      if (snap) {
        const restored: Taladro = JSON.parse(JSON.stringify(snap));
        const restoredName = restored.name || name;
        if (originalName && originalName !== name) {
          discardLocalTaladro(name);
          removeStoredLggRunIndex(name);
        }
        const pltDraftEnv = logueoDraftStore.getDraft<EnsayoPlt[]>('plt', restoredName);
        const restoredWithPlt: Taladro = {
          ...restored,
          ensayos_plt: pltDraftEnv?.draft ?? restored.ensayos_plt ?? [],
        };
        const restoredHash = computeTaladroHash(restored);
        isNewTaladroOriginRef.current = false;
        setActiveTaladro(restoredWithPlt);
        setOriginalName(restoredName);
        setDbSnapshotData(restored);
        setDbSnapshotHash(restoredHash);
        setCachedSnapshotData(restoredName, restored);
        setCachedSnapshotHash(restoredName, restoredHash);
        setCoreDirtyActive(false);

        const pltPending = Boolean(pltDraftEnv);
        if (!pltPending) {
          localStorage.removeItem(getTaladroStorageKey(name));
          localStorage.removeItem(getTaladroStorageKey(restoredName));
          removePendingTaladro(name);
          removePendingTaladro(restoredName);
        }
        clearTaladroValidation(name);
        clearTaladroValidation(restoredName);
        setSyncStatus(pltPending ? 'unsaved' : 'synced');
        setSyncMessage(`Cambios de Logueo / Estructural descartados para ${restoredName}.`);

        if (recordedOrigin && recordedOrigin !== selectedProject && taladroMatchesProjectScope(restored.proyecto, recordedOrigin)) {
          applyProjectScopeChange(recordedOrigin, { immediate: true });
        } else if (selectedProject !== PROJECT_ALL_OPTION && !taladroMatchesProjectScope(restored.proyecto, selectedProject)) {
          applyProjectScopeChange(normalizeConcreteProject(restored.proyecto) || PROJECT_ALL_OPTION, { immediate: true });
        }
      } else {
        discardLocalTaladro(name);
        removeStoredLggRunIndex(name);
        isNewTaladroOriginRef.current = false;
        setActiveTaladro(null);
        setOriginalName(null);
        setDbSnapshotHash(null);
        setDbSnapshotData(null);
        setCoreDirtyActive(false);
        setPltDirtyActive(false);
        setCurrentView('dashboard');
        setSyncMessage(`Taladro borrador ${name} descartado.`);

        if (recordedOrigin && recordedOrigin !== selectedProject) {
          applyProjectScopeChange(recordedOrigin, { immediate: true });
        }
      }
      setDraftSyncTick((n) => n + 1);
      setUnsavedTaladrosCount(getPendingTaladroNames().length);
    }
  };

  // ─── SINCRONIZACIÓN DE ESTADO PENDIENTE DE BORRADORES DE FOTOS (IndexedDB) ─────
  useEffect(() => {
    let cancelled = false;
    if (!activeTaladro?.name) {
      setHasPendingPhotoDrafts(false);
      return;
    }
    hasSondajePhotoDrafts(activeTaladro.name)
      .then((has) => {
        if (!cancelled) setHasPendingPhotoDrafts(has);
      })
      .catch(() => {
        if (!cancelled) setHasPendingPhotoDrafts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTaladro?.name, photoSyncNonce]);

  // ─── WRITE-ON-DIRTY CANÓNICO SEPARADO POR MÓDULO (debounced 250ms) ──────────
  useEffect(() => {
    if (!activeTaladro) {
      setCoreDirtyActive(false);
      setPltDirtyActive(false);
      const hasAnyStored =
        logueoDraftStore.getPendingIds('core').length > 0 ||
        logueoDraftStore.getPendingIds('plt').length > 0;
      setSyncStatus(hasAnyStored ? 'unsaved' : 'synced');
      if (hasAnyStored) {
        setSyncMessage('Existen borradores locales pendientes de guardar.');
      }
      return;
    }
    if (syncStatus === 'saving' || isLoadingTaladro) return;

    const timer = setTimeout(() => {
      const entityId = activeTaladro.name;
      const existingCoreEnv = logueoDraftStore.getDraft<Partial<Taladro>>('core', entityId);
      const existingPltEnv = logueoDraftStore.getDraft<EnsayoPlt[]>('plt', entityId);

      const coreBaseline =
        dbSnapshotData ?? (existingCoreEnv?.baseline as Taladro | null) ?? null;
      const isPureNewCore =
        isNewTaladroOriginRef.current ||
        existingCoreEnv?.origin === 'new';

      const coreSync = logueoDraftStore.syncDraft({
        entityId,
        scope: 'core',
        origin: isPureNewCore ? 'new' : 'db',
        baseline: coreBaseline,
        draft: getBaseCoreWithoutPlt(activeTaladro),
        canonicalize: canonicalizeCoreTaladro,
        hasExternalDelta: hasPendingPhotoDrafts,
      });

      const pltBaseline =
        dbSnapshotData
          ? dbSnapshotData.ensayos_plt || []
          : (existingPltEnv?.baseline ?? (isPureNewCore ? [] : null));

      const pltSync = logueoDraftStore.syncDraft({
        entityId,
        scope: 'plt',
        origin: 'db',
        baseline: pltBaseline,
        draft: activeTaladro.ensayos_plt || [],
        canonicalize: canonicalizePltRows,
      });

      setCoreDirtyActive(coreSync.isDirty);
      setPltDirtyActive(pltSync.isDirty);

      const anyDirty = coreSync.isDirty || pltSync.isDirty;
      if (anyDirty) {
        setCachedTaladro(entityId, activeTaladro);
        addPendingTaladro(entityId);
      } else {
        localStorage.removeItem(getTaladroStorageKey(entityId));
        removePendingTaladro(entityId);
      }

      setSyncStatus(anyDirty ? 'unsaved' : 'synced');
      setDraftSyncTick((n) => n + 1);
      setUnsavedTaladrosCount(getPendingTaladroNames().length);
    }, 250);

    return () => clearTimeout(timer);
  }, [activeTaladro, dbSnapshotData, hasPendingPhotoDrafts, isLoadingTaladro]);

  // ─── VALIDACIÓN QA/QC CON DEBOUNCE (750ms) Y AISLAMIENTO DE MÓDULOS ──────────

  const [validationSnapshot, setValidationSnapshot] = useState<typeof activeTaladro>(null);

  useEffect(() => {
    if (!activeTaladro) {
      setValidationSnapshot(null);
      return;
    }
    const timer = setTimeout(() => {
      setValidationSnapshot(activeTaladro);
    }, 750);
    return () => clearTimeout(timer);
  }, [activeTaladro]);

  const mapSsotIssueToQaQcAlert = (issue: ValidationIssue): QaQcAlert => {
    const mappedType: QaQcAlert['type'] =
      issue.severity === 'ALERTA' ? 'CRITICA' : issue.severity;
    return {
      fieldId: issue.fieldId,
      type: mappedType,
      message: issue.message,
      ruleId: issue.rule_id,
      section: issue.module,
    };
  };

  const coreAlerts = useMemo((): QaQcAlert[] => {
    if (!validationSnapshot) return [];
    return (ssotValidation.result?.issues || [])
      .filter((i) => i.module !== 'PLT')
      .map(mapSsotIssueToQaQcAlert);
  }, [validationSnapshot, ssotValidation.result]);

  const pltAlerts = useMemo((): QaQcAlert[] => {
    if (!validationSnapshot) return [];
    return (ssotValidation.result?.issues || [])
      .filter((i) => i.module === 'PLT')
      .map(mapSsotIssueToQaQcAlert);
  }, [validationSnapshot, ssotValidation.result]);

  const activeAlerts = useMemo(
    (): QaQcAlert[] => (activeScope === 'plt' ? pltAlerts : coreAlerts),
    [activeScope, pltAlerts, coreAlerts]
  );

  // Mapped field focusing logic from ValidationPanel
  const handleFocusField = (fieldId: string) => {
    // 1. Redireccionar de inmediato a la pestaña destino
    let targetView = 'lgg';
    let idPrefix = 'lgg-cell';
    const isStruct = fieldId.startsWith('struct-');
    const isPlt = fieldId.startsWith('plt-');

    if (fieldId.startsWith('survey-') || fieldId.startsWith('collar-') || fieldId.startsWith('header-')) {
      targetView = 'collar';
    } else if (fieldId.endsWith('-input') || fieldId === 'input-sondaje-name') {
      targetView = 'collar';
    } else if (isStruct) {
      targetView = 'lgest';
      idPrefix = 'struct-cell';
    } else if (isPlt) {
      targetView = 'reports_plt';
      idPrefix = 'plt-cell';
      setPltSubTab('registro');
    }

    setCurrentView(targetView);

    // 2. Extraer índice y campo de forma genérica (ej. "plt-from_m-12" -> index: 12, fieldName: "from_m")
    const parts = fieldId.split('-');
    let index: number | null = null;
    let fieldName = '';

    if (parts.length >= 2) {
      const lastPart = parts[parts.length - 1];
      const parsedIndex = parseInt(lastPart, 10);

      if (!isNaN(parsedIndex)) {
        index = parsedIndex;
        if (parts[1] === 'cell' && parts.length >= 4) {
          fieldName = parts[2]; // SSOT: lgg-cell-<col>-<idx> / struct-cell-<col>-<idx> / plt-cell-<col>-<idx>
        } else if (isStruct || isPlt || fieldId.startsWith('survey-')) {
          fieldName = parts[1]; // Legacy: struct-<col>-<idx>
        } else {
          fieldName = parts[0]; // Legacy LGG: <col>-<idx>
        }
      }
    }

    // Sincronizar la selección del módulo destino de inmediato para habilitar los inputs correspondientes
    if (index !== null) {
      if (idPrefix === 'lgg-cell') {
        setSelectedLggRowIndex(index);
        if (activeTaladro?.name) {
          setStoredLggRunIndex(activeTaladro.name, index);
        }
      } else if (idPrefix === 'struct-cell') {
        setSelectedEstRowIndex(index);
      } else if (idPrefix === 'plt-cell') {
        (window as unknown as { __gemaPltAlertFocusTs?: number }).__gemaPltAlertFocusTs = Date.now();
        setSelectedPltRowIndex(index);
      }
      if (idPrefix === 'lgg-cell' && fieldName) {
        setTimeout(() => {
          const stationEl = document.getElementById(`lgg-station-field-${fieldName}`);
          if (stationEl) {
            stationEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
            stationEl.focus({ preventScroll: true });
            if (stationEl.tagName === 'INPUT') (stationEl as HTMLInputElement).select();
            return;
          }
          dispatchFocusGridCell({
            idPrefix,
            rowIndex: index!,
            colKey: fieldName,
            openEditor: true,
          });
        }, 70);
        return;
      }
      if (idPrefix === 'struct-cell' && fieldName) {
        setTimeout(() => {
          const estEl = document.getElementById(`est-station-field-${fieldName}`);
          if (estEl) {
            estEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
            estEl.focus({ preventScroll: true });
            if (estEl.tagName === 'INPUT') (estEl as HTMLInputElement).select();
            return;
          }
          dispatchFocusGridCell({
            idPrefix,
            rowIndex: index!,
            colKey: fieldName,
            openEditor: true,
          });
        }, 70);
        return;
      }
      if (fieldName && idPrefix === 'plt-cell') {
        let attempts = 0;
        const tryDispatchPltFocus = () => {
          const isInteractiveReady = Boolean(document.getElementById('plt-step-3'));
          const isGridReady = Boolean(
            document.getElementById(`plt-cell-td-${index}-${fieldName}`) ||
            document.getElementById(`plt-cell-${fieldName}-${index}`)
          );
          if (isInteractiveReady || isGridReady || attempts >= 6) {
            dispatchFocusGridCell({
              idPrefix,
              rowIndex: index!,
              colKey: fieldName,
              openEditor: true,
            });
            return;
          }
          attempts += 1;
          setTimeout(tryDispatchPltFocus, 65);
        };
        setTimeout(tryDispatchPltFocus, 70);
        return;
      }
    }

    // 3. Esperar renderizado y enfocar el ID estandarizado
    setTimeout(() => {
      let element = document.getElementById(`${idPrefix}-${fieldName}-${index}`)
        || document.getElementById(`${idPrefix}-${index}-${fieldName}`)
        || document.getElementById(fieldId);

      if (element) {
        // Scroll centrado suave y foco sin salto brusco
        element.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        element.focus({ preventScroll: true });
        if (element.tagName === 'INPUT') (element as HTMLInputElement).select();
      } else if (index !== null) {
        // Si el input no existe (modo lectura), pulsamos su celda TD para activarlo
        const tdElement = document.getElementById(`${idPrefix}-td-${index}-${fieldName}`);
        if (tdElement) {
          tdElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          tdElement.click(); // Activa la fila y enfoca automáticamente
        }
      }
    }, 100);
  };

  const handleCollarChange = (updatedCollar: Collar) => {
    if (!activeTaladro) return;
    const oldName = activeTaladro.name;
    const newName = updatedCollar.name.trim().toUpperCase();

    if (oldName !== newName && newName.length > 0) {
      // Siempre usar activeTaladro como base (estado más reciente en RAM)
      // NUNCA usar datos del cache localStorage que pueden estar desactualizados
      const updatedTal = { ...activeTaladro, ...updatedCollar, name: newName };
      localStorage.setItem(`geolog_taladro_${newName}`, JSON.stringify(updatedTal));
      localStorage.removeItem(`geolog_taladro_${oldName}`);

      const updatedSummaries = taladros.map(t => {
        if (t.name === oldName) {
          return {
            ...t,
            name: newName,
            proyecto: updatedCollar.proyecto,
            geologo: updatedCollar.geologo,
            diametro: updatedCollar.diametro,
            inclinacion: updatedCollar.inclinacion
          };
        }
        return t;
      });
      setTaladros(updatedSummaries);
      localStorage.setItem('geolog_taladros_summaries', JSON.stringify(updatedSummaries));

      setActiveTaladro(updatedTal);
      // Dirty state se recalcula automáticamente por el useEffect de hash
    } else {
      setActiveTaladro({
        ...activeTaladro,
        ...updatedCollar
      });
      // Dirty state se recalcula automáticamente por el useEffect de hash
    }
  };

  const handleSurveysChange = (updatedSurveys: Survey[]) => {
    if (!activeTaladro) return;
    if (activeTaladro.surveys === updatedSurveys) return; // Comparación por referencia O(1)
    setActiveTaladro({ ...activeTaladro, surveys: updatedSurveys });
  };

  const handleCorridasChange = (updatedCorridas: Corrida[]) => {
    if (!activeTaladro) return;
    if (activeTaladro.corridas === updatedCorridas) return; // Comparación por referencia O(1)

    // Auto-update structural discontinuities on LGG interval/lithology/strength changes
    const updatedDiscs = syncStructuralRowsWithCorridas(
      activeTaladro.discontinuidades,
      updatedCorridas,
      { clearOrphans: true, preserveExistingDureza: true, preserveExistingLitos: true }
    );

    setActiveTaladro({
      ...activeTaladro,
      corridas: updatedCorridas,
      discontinuidades: updatedDiscs
    });
  };

  const handleDiscontinuidadesChange = (updatedDiscs: Discontinuidad[]) => {
    if (!activeTaladro) return;
    if (activeTaladro.discontinuidades === updatedDiscs) return; // Comparación por referencia O(1)
    setActiveTaladro({ ...activeTaladro, discontinuidades: updatedDiscs });
  };

  const handleEnsayosPltChange = (updatedPlts: EnsayoPlt[]) => {
    if (!activeTaladro) return;
    if (activeTaladro.ensayos_plt === updatedPlts) return; // Comparación por referencia O(1)
    setActiveTaladro({ ...activeTaladro, ensayos_plt: updatedPlts });
  };

  if (!backendReady) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-navy-950 text-slate-100 font-sans select-none px-4 sm:px-6">
        <div className="w-full max-w-md rounded-2xl p-6 sm:p-8 border border-navy-800 bg-navy-900/80 shadow-xl flex flex-col items-center gap-4 text-center">
          <svg
            className="w-11 h-11 animate-spin text-cyan-400"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="12"
              cy="12"
              r="9.5"
              stroke="currentColor"
              strokeWidth="3"
              strokeOpacity="0.2"
            />
            <path
              d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
          <div className="space-y-2">
            <p className="text-sm sm:text-base font-bold text-slate-100 tracking-wide">
              Cargando interfaz de logueo geotécnico...
            </p>
            {bootAttempt > 1 && !bootFailed && (
              <p className="text-xs font-semibold text-cyan-400">
                Despertando servidor... (intento {bootAttempt})
              </p>
            )}
            {bootFailed && (
              <div className="space-y-3 pt-1">
                <p className="text-xs font-semibold leading-relaxed text-amber-400">
                  No se pudo conectar con el servidor tras varios intentos (intento {bootAttempt}). Reintentando automáticamente cada 10s...
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBootAttempt((prev) => prev + 1);
                    void loadInitialBackend();
                  }}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Reintentar
                </button>
              </div>
            )}
          </div>
        </div>
        <ConnectionLostOverlay isOpen={connectionLost} onRetry={handleRetryConnection} />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden text-slate-200 bg-navy-950 font-sans">

      {/* Responsive Sidebar Panel (Overlay drawer on < lg, inline collapsible on >= lg) */}
      {!sidebarCollapsed && (
        <div
          onClick={() => setSidebarCollapsed(true)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-40 lg:hidden"
        />
      )}
      <div
        className={`fixed inset-y-0 left-0 z-50 lg:static lg:z-auto transition-all duration-300 shrink-0 ${
          sidebarCollapsed
            ? '-translate-x-full lg:translate-x-0 lg:w-0 overflow-hidden'
            : 'translate-x-0 w-64'
        }`}
      >
        <Sidebar
          currentView={currentView}
          onViewChange={(view) => {
            if (view === 'catalogos') {
              setShowCatalogsModal(true);
            } else if (view === 'formulas') {
              setShowFormulasModal(true);
            } else {
              setCurrentView(view);
            }
            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
              setSidebarCollapsed(true);
            }
          }}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          selectedTaladro={activeTaladro ? activeTaladro.name : null}
          activeTaladroObj={activeTaladro}
          hasUnsavedChanges={syncStatus === 'unsaved'}
          onCloseMobile={() => setSidebarCollapsed(true)}
          onClearActiveTaladro={() => {
            setActiveTaladro(null);
            setCurrentView('dashboard');
          }}
          selectedProject={selectedProject}
          onProjectChange={handleProjectScopeChange}
          pltSubTab={pltSubTab}
          onPltSubTabChange={setPltSubTab}
        />
      </div>

      {/* Main Workspace Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">

        <Topbar
          sidebarCollapsed={sidebarCollapsed}
          setSidebarCollapsed={setSidebarCollapsed}
          activeTaladro={activeTaladro}
          activeTaladroName={activeTaladro?.name || null}
          activeScope={activeScope}
          currentView={currentView}
          selectedProject={selectedProject}
          syncStatus={syncStatus}
          syncMessage={syncMessage}
          dbOnline={dbOnline}
          coreSummary={coreSummary}
          pltSummary={pltSummary}
          onOpenSaveModal={(scope, target) => setSaveModalState({ show: true, scope, target })}
          onOpenDiscardModal={(scope, target) => setDiscardModalState({ show: true, scope, target })}
          setActiveTaladro={setActiveTaladro}
          setCurrentView={setCurrentView}
          onOpenCatalogs={() => setShowCatalogsModal(true)}
        />

        {/* Screen Content Wrapper - Fluido sin paddings excesivos en tablet/móvil */}
        <div className={`flex-1 ${currentView === 'revision' ? 'p-0' : 'p-2.5 sm:p-4 lg:p-5'} relative flex flex-col overflow-hidden min-w-0`}>

          {projectScopeNotice && (
            <div className="mb-3 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs font-semibold text-amber-300 flex items-center justify-between gap-3 shrink-0">
              <span>{projectScopeNotice}</span>
              <button
                type="button"
                onClick={() => setProjectScopeNotice(null)}
                className="px-2 py-0.5 rounded bg-navy-950/60 hover:bg-navy-900 text-slate-200 cursor-pointer shrink-0"
              >
                Cerrar
              </button>
            </div>
          )}

          {/* Empty state si el usuario navega a una pestaña sin taladro activo */}
          {!activeTaladro &&
            currentView !== 'dashboard' &&
            currentView !== 'revision' &&
            currentView !== 'reports_plt' && (
            <NoTaladroSelectedView
              sectionLabel={{
                collar: 'Collar y Survey',
                lgg: 'Logueo Geotécnico (LGG)',
                lgest: 'Logueo Estructural (LG EST)',
                rmr: 'Validación RMR (76 / 89)',
                dashboard_rqd: 'Dashboard y Gráficos',
                reports_pdf: 'Reportes PDF',
                reports_plt: 'Ensayos PLT',
                import: 'Importación',
              }[currentView] || 'esta sección'}
              onGoToDashboard={() => setCurrentView('dashboard')}
            />
          )}

          {/* 1. Dashboard Principal */}
          {currentView === 'dashboard' && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
              <MainDashboard
                taladros={paginatedTaladros}
                kpis={computedDashboardKpis}
                page={page}
                pageSize={pageSize}
                totalFiltered={totalFilteredTaladros}
                totalPages={totalDashboardPages}
                loading={dashboardLoading}
                kpisLoading={kpisLoading}
                searchTerm={searchTerm}
                activeDateRange={activeDateRange}
                orderBy={orderBy}
                orderDir={orderDir}
                onSortChange={handleSortChange}
                onApplyAllFilters={handleApplyAllFilters}
                onClearAllFilters={handleClearAllFilters}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                onFilterChange={handleFilterChange}
                onAdvancedFiltersChange={handleAdvancedFiltersChange}
                advancedFilters={advancedFilters}
                selectedProject={selectedProject}
                onSwitchProjectScope={(newScope) =>
                  handleProjectScopeChange(newScope, {
                    skipActiveCheck: true,
                    immediate: true,
                    preserveOriginForDiscard: true,
                  })
                }
                checkNameExists={checkNameDetails}
                onSelectTaladro={handleSelectTaladro}
                onCreateTaladro={handleCreateTaladro}
                onDeleteTaladro={handleDeleteTaladro}
                availableCampanas={availableCampanas}
                onRegisterCampana={handleRegisterCampana}
                pendingTaladros={pendingTaladroSummaries}
                pendingTaladroNames={pendingTaladroNames}
              />
            </div>
          )}

          {/* 2. VISTAS CORE EN MODO KEEP-ALIVE (Toggles CSS instantáneos sin desmontar DOM) */}
          {activeTaladro && (
            <>
              {/* Vista Collar y Survey */}
              <div className={currentView === 'collar' ? "flex-1 flex flex-col min-h-0 overflow-y-auto" : "hidden"}>
                <CollarView
                  collar={activeTaladro}
                  surveys={activeTaladro.surveys}
                  alerts={coreAlerts}
                  onCollarChange={handleCollarChange}
                  onSurveysChange={handleSurveysChange}
                  existingTaladrosNames={taladros.map(t => t.name)}
                  checkNameExists={checkNameExists}
                  availableCampanas={availableCampanas}
                  onRegisterCampana={handleRegisterCampana}
                  selectedProject={selectedProject}
                  onSwitchProjectScope={(newScope) =>
                    handleProjectScopeChange(newScope, {
                      skipActiveCheck: true,
                      immediate: true,
                      preserveOriginForDiscard: true,
                    })
                  }
                />
              </div>

              {/* Vista Logueo Geotécnico General (LGG) */}
              <div className={currentView === 'lgg' ? "flex-1 flex flex-col min-h-0" : "hidden"}>
                <LggView
                  isActive={currentView === 'lgg'}
                  corridas={activeTaladro.corridas}
                  discontinuidades={activeTaladro.discontinuidades}
                  alerts={coreAlerts}
                  onCorridasChange={handleCorridasChange}
                  selectedRowIndex={selectedLggRowIndex}
                  onSelectRow={handleSelectLggRow}
                  waterTableM={activeTaladro.nivel_freatico ?? 97.0}
                  darkMode={darkMode}
                  activeTaladroName={activeTaladro.name}
                  serverTaladroName={originalName || activeTaladro.name}
                  photoSyncNonce={photoSyncNonce}
                  onPhotoDraftStateChange={setHasPendingPhotoDrafts}
                  existingTaladrosNames={taladros.map(t => t.name)}
                  checkNameExists={checkNameExists}
                  activeTaladroGeologo={activeTaladro.geologo}
                  activeTaladroProyecto={activeTaladro.proyecto}
                  activeTaladroCampana={activeTaladro.campana}
                  activeTaladroFecha={activeTaladro.fecha_registro}
                  profFinalEoh={activeTaladro.prof_final_eoh}
                  apiBase={API_BASE}
                  sidebarCollapsed={sidebarCollapsed}
                  onFocusField={handleFocusField}
                  onCreateTaladro={(newTal) => handleCreateTaladro(newTal, 'lgg')}
                  onRenameTaladro={handleRenameTaladro}
                  onImportExcel={handleImportExcel}
                  onImportBatchExcel={handleImportBatchExcel}
                  syncStatus={syncStatus}
                  defaultTurno={activeTaladro.turno}
                  onOpenDiscontinuidadInEst={(discIndex, fromCorridaIdx, corridaLabel) => {
                    setLggReturnContext({ corridaIndex: fromCorridaIdx, corridaLabel });
                    setSelectedEstRowIndex(discIndex);
                    setCurrentView('lgest');
                    setTimeout(() => {
                      dispatchFocusGridCell({
                        idPrefix: 'struct-cell',
                        rowIndex: discIndex,
                        colKey: 'profundidad',
                        openEditor: false,
                      });
                    }, 80);
                  }}
                  onCreateDiscontinuidadInEst={(corrida, fromCorridaIdx, corridaLabel) => {
                    const currentDiscs = activeTaladro.discontinuidades || [];
                    const maxId = currentDiscs.reduce((acc, d) => Math.max(acc, Number(d.id) || 0), 0);
                    const deNum = Number(corrida.de);
                    const aNum = Number(corrida.a);
                    const hasInterval = Number.isFinite(deNum) && Number.isFinite(aNum);
                    const midDepth = hasInterval
                      ? Number(((deNum + aNum) / 2).toFixed(2))
                      : '';
                    const newDisc: Discontinuidad = {
                      id: maxId + 1,
                      de: hasInterval ? deNum : '',
                      a: hasInterval ? aNum : '',
                      profundidad: midDepth,
                      litologia: corrida.lito1 || '',
                      lito1: corrida.lito1 || '',
                      lito2: corrida.lito2 || '',
                      lito3: corrida.lito3 || '',
                      tipo_estructura: '',
                      alfa: '',
                      beta: '',
                      dip: '',
                      azimuth: '',
                      forma: '',
                      rugosidad: '',
                      jrc10: '',
                      abertura: '',
                      weathering: '',
                      espesor: '',
                      relleno1: '',
                      relleno2: '',
                      dureza_pared: normalizeEstStrengthOrKeep(corrida.resistencia),
                      agua: '',
                      geotecnico: String(corrida.geologo || activeTaladro.geologo || '').trim(),
                      comentario: '',
                      corrida: corrida.corrida,
                    };
                    const targetIdx = currentDiscs.length;
                    handleDiscontinuidadesChange([...currentDiscs, newDisc]);
                    setLggReturnContext({ corridaIndex: fromCorridaIdx, corridaLabel });
                    setSelectedEstRowIndex(targetIdx);
                    setCurrentView('lgest');
                    setTimeout(() => {
                      dispatchFocusGridCell({
                        idPrefix: 'struct-cell',
                        rowIndex: targetIdx,
                        colKey: 'profundidad',
                        openEditor: true,
                      });
                    }, 80);
                  }}
                />
              </div>

              {/* Vista Logueo Estructural */}
              <div className={currentView === 'lgest' ? "flex-1 flex flex-col min-h-0" : "hidden"}>
                <StructuralView
                  isActive={currentView === 'lgest'}
                  discontinuidades={activeTaladro.discontinuidades}
                  corridas={activeTaladro.corridas}
                  onDiscontinuidadesChange={handleDiscontinuidadesChange}
                  geologo={activeTaladro.geologo}
                  activeTaladroName={activeTaladro.name}
                  serverTaladroName={originalName || activeTaladro.name}
                  photoSyncNonce={photoSyncNonce}
                  activeTaladroProyecto={activeTaladro.proyecto}
                  profFinalEoh={activeTaladro.prof_final_eoh}
                  waterTableM={activeTaladro.nivel_freatico ?? 97.0}
                  apiBase={API_BASE}
                  alerts={coreAlerts}
                  onImportExcel={handleImportStructExcelData}
                  darkMode={darkMode}
                  sidebarCollapsed={sidebarCollapsed}
                  onFocusField={handleFocusField}
                  selectedRowIndex={selectedEstRowIndex}
                  onSelectRow={setSelectedEstRowIndex}
                  returnToLggContext={lggReturnContext}
                  onReturnToLgg={() => {
                    if (!lggReturnContext) return;
                    if (activeTaladro?.name) {
                      setStoredLggRunIndex(activeTaladro.name, lggReturnContext.corridaIndex);
                    }
                    setSelectedLggRowIndex(lggReturnContext.corridaIndex);
                    setCurrentView('lgg');
                    setLggReturnContext(null);
                  }}
                  onDismissReturnToLgg={() => setLggReturnContext(null)}
                  onOpenRunInLgg={(corridaIndex) => {
                    if (activeTaladro?.name) {
                      setStoredLggRunIndex(activeTaladro.name, corridaIndex);
                    }
                    setSelectedLggRowIndex(corridaIndex);
                    setCurrentView('lgg');
                    setLggReturnContext(null);
                  }}
                />
              </div>

            </>
          )}

          {/* Vista Ensayos PLT Regulares (Resumen y Consulta Global disponibles sin sondaje activo) */}
          <div className={currentView === 'reports_plt' ? "flex-1 flex flex-col min-h-0" : "hidden"}>
            <PltView
              apiBase={API_BASE}
              selectedProject={selectedProject}
              pltSubTab={pltSubTab}
              onPltSubTabChange={setPltSubTab}
              explorerPreset={pltExplorerPreset}
              onExplorerPresetConsumed={() => setPltExplorerPreset(null)}
              onSetExplorerPreset={setPltExplorerPreset}
              activeTaladroName={activeTaladro ? activeTaladro.name : null}
              onOpenTaladro={(codigo) => {
                void handleSelectTaladro(codigo, false);
                setPltSubTab('registro');
              }}
              ensayos_plt={activeTaladro?.ensayos_plt || []}
              onEnsayosPltChange={handleEnsayosPltChange}
              corridas={activeTaladro?.corridas || []}
              collar={activeTaladro}
              alerts={pltAlerts}
              onImportExcel={handleImportPltExcelData}
              darkMode={darkMode}
              selectedRowIndex={selectedPltRowIndex}
              onSelectRow={setSelectedPltRowIndex}
            />
          </div>

          {/* 3. VISTAS LIGERAS CONDICIONALES (Se montan bajo demanda) */}
          {activeTaladro && currentView === 'rmr' && (
            <div className={currentView === 'rmr' ? "flex-1 flex flex-col min-h-0" : "hidden"}>
              <RmrAnalysis
                corridas={activeTaladro.corridas}
                waterTableM={activeTaladro.nivel_freatico ?? 97.0}
                activeTaladroName={activeTaladro.name}
                geologo={activeTaladro.geologo}
                fecha={activeTaladro.fecha_registro}
                darkMode={darkMode}
              />
            </div>
          )}

          {activeTaladro && currentView === 'dashboard_rqd' && (
            <div className="flex-1 overflow-y-auto">
              <RqdDashboard
                activeTaladro={activeTaladro}
                taladros={taladros}
                selectedProject={selectedProject}
                onSelectTaladro={(name) => handleSelectTaladro(name, false)}
              />
            </div>
          )}

          {activeTaladro && currentView === 'reports_pdf' && (
            <div className="flex-1 overflow-y-auto">
              <ReportsPdf
                activeTaladro={activeTaladro}
                taladros={taladros}
                onSelectTaladro={(name) => handleSelectTaladro(name, false)}
                apiBase={API_BASE}
              />
            </div>
          )}

          {currentView === 'revision' && (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <AuditoriaHub apiBase={API_BASE} selectedProject={selectedProject} />
            </div>
          )}

          {activeTaladro && currentView === 'import' && (
            <div className="flex-1 overflow-y-auto">
              <ImportModulePlaceholder />
            </div>
          )}
        </div>

        {/* Floating validation QA/QC panel aislado estrictamente al módulo activo */}
        {activeTaladro && currentView !== 'revision' && (
          <ValidationPanel
            alerts={activeAlerts}
            moduleLabel={activeScope === 'plt' ? 'PLT' : 'Logueo / EST'}
            onFocusField={handleFocusField}
          />
        )}

      </main>

      {/* Catalogs Modal Overlay */}
      <CatalogsModal
        isOpen={showCatalogsModal}
        onClose={() => setShowCatalogsModal(false)}
        darkMode={darkMode}
        initialProject={
          selectedProject !== PROJECT_ALL_OPTION
            ? selectedProject
            : activeTaladro?.proyecto
        }
      />

      {/* Modal de conflicto de proyecto al guardar */}
      <ProjectMismatchModal
        isOpen={Boolean(pendingSaveMismatchTarget)}
        currentScope={selectedProject}
        targetProject={pendingSaveMismatchTarget || 'Ferrobamba'}
        taladroName={activeTaladro?.name}
        actionVerb="guardar"
          onSwitchToTargetAndProceed={() => {
          const target = pendingSaveMismatchTarget;
          setPendingSaveMismatchTarget(null);
          if (target) {
            handleProjectScopeChange(target, { skipActiveCheck: true, immediate: true });
            void handleSaveActive(target);
          }
        }}
        onSwitchToTodosAndProceed={() => {
          setPendingSaveMismatchTarget(null);
          handleProjectScopeChange(PROJECT_ALL_OPTION, { skipActiveCheck: true, immediate: true });
          void handleSaveActive(PROJECT_ALL_OPTION);
        }}
        onCancel={() => setPendingSaveMismatchTarget(null)}
      />

      {/* Modal de confirmación al cambiar proyecto con taladro abierto */}
      <ProjectSwitchConfirmModal
        isOpen={Boolean(pendingProjectSwitch)}
        currentScope={selectedProject}
        targetScope={pendingProjectSwitch || PROJECT_ALL_OPTION}
        activeTaladroName={activeTaladro?.name || ''}
        activeTaladroProject={activeTaladro?.proyecto || ''}
        hasUnsavedChanges={syncStatus === 'unsaved'}
        onConfirm={confirmPendingProjectSwitch}
        onCancel={() => setPendingProjectSwitch(null)}
      />

      {/* Formulas Modal Overlay */}
      <FormulasModal
        isOpen={showFormulasModal}
        onClose={() => setShowFormulasModal(false)}
      />

      {/* Modal de resultado de guardado */}
      <SaveResultModal
        show={saveResultModal.show}
        success={saveResultModal.success}
        message={saveResultModal.message}
        details={saveResultModal.details}
        diffSummary={saveResultModal.diffSummary}
        auditReport={saveResultModal.auditReport}
        activeTaladroName={activeTaladro?.name}
        onClose={() => setSaveResultModal({ show: false, success: false, message: '' })}
      />

      {/* Modal para descartar cambios no guardados (desacoplado por módulo) */}
      <DiscardModal
        show={discardModalState.show}
        moduleScope={discardModalState.scope}
        initialTarget={discardModalState.target}
        activeTaladroName={activeTaladro?.name || ''}
        activeDiffSummary={
          discardModalState.show && activeTaladro
            ? computeTaladroDiff(dbSnapshotData, activeTaladro, { scope: discardModalState.scope })
            : null
        }
        allDiffSummary={
          discardModalState.show
            ? computeScopedDiffSummary(
                discardModalState.scope,
                activeTaladro?.name || '',
                activeTaladro,
                dbSnapshotData
              )
            : null
        }
        onConfirm={handleConfirmDiscard}
        onClose={() => setDiscardModalState((prev) => ({ ...prev, show: false }))}
      />

      {/* Modal de pre-confirmación de guardado (desacoplado por módulo) */}
      <SaveConfirmModal
        show={saveModalState.show}
        moduleScope={saveModalState.scope}
        initialTarget={saveModalState.target}
        isNewEntity={isActiveEntityNewForPlt}
        activeTaladroName={activeTaladro?.name || ''}
        activeTaladro={saveModalState.show ? activeTaladro : null}
        activeSnapshot={saveModalState.show ? dbSnapshotData : null}
        activeDiffSummary={
          saveModalState.show && activeTaladro
            ? computeTaladroDiff(dbSnapshotData, activeTaladro, { scope: saveModalState.scope })
            : null
        }
        allDiffSummary={
          saveModalState.show
            ? computeScopedDiffSummary(
                saveModalState.scope,
                activeTaladro?.name || '',
                activeTaladro,
                dbSnapshotData
              )
            : null
        }
        ssotValidation={saveModalState.scope === 'plt' ? pltSsotValidationGate : coreSsotValidationGate}
        onConfirm={handleConfirmSave}
        onClose={() => setSaveModalState((prev) => ({ ...prev, show: false }))}
      />

      {/* Modal de Carga / Bloqueo a pantalla completa durante la sincronización */}
      {isLoadingTaladro && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-navy-950/85 backdrop-blur-md animate-fade-in pointer-events-auto cursor-wait">
          <div className="glass-panel p-8 rounded-2xl border border-navy-800 flex flex-col items-center gap-4 bg-navy-900/95 text-center shadow-2xl max-w-sm">
            <div className="relative w-16 h-16 flex items-center justify-center">
              {/* Dos spinners concéntricos en dirección opuesta */}
              <div className="absolute inset-0 rounded-full border-4 border-cyan-500/10 border-t-cyan-500 animate-spin" />
              <div className="absolute inset-2 rounded-full border-4 border-emerald-500/10 border-b-emerald-500 animate-spin [animation-duration:1.2s] [animation-direction:reverse]" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">Sincronizando con SQL Server</h3>
              <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                Guardando datos en la base de datos oficial. Por favor no cambie de pestaña ni cierre la aplicación.
              </p>
            </div>
          </div>
        </div>
      )}

      <ConnectionLostOverlay isOpen={connectionLost} onRetry={handleRetryConnection} />
    </div>
  );
}