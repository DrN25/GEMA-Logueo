import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Download,
  FileSpreadsheet,
  List,
  Plus,
  Trash2,
  Upload,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  Layers,
  Table2,
  X,
} from 'lucide-react';
import type { Corrida, CorridaEnriquecida } from '../useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import type { ValidationAlert } from '../../../types/validation';
import type { QaqcSeverityFilter } from '../../../utils/qaqcHelpers';
import {
  clearSinglePhotoDraft,
  getSondajePhotoDrafts,
  hasSondajePhotoDrafts,
  mergeServerAndDraftPhotos,
} from '../../../utils/photoDraftStore';
import { FullscreenModal } from '../../../components/ui/FullscreenModal';
import BoreholeCoreColumn, { RunTelemetryCard, type TooltipStructSummary } from '../../shared/interactive/BoreholeCoreColumn';
import '../../shared/interactive/interactive.css';
import RunPhotoCard from './RunPhotoCard';
import RunListDrawer from './RunListDrawer';
import RunStructuresPanel from './RunStructuresPanel';
import RunMetricSection from './RunMetricSection';
import RunLithologySection from './RunLithologySection';
import RunStructureSection from './RunStructureSection';
import RunJointSection from './RunJointSection';
import RunConditionRmrSection from './RunConditionRmrSection';
import RunGeologoNotesSection from './RunGeologoNotesSection';
import {
  STRUCTURE_VISUAL_META,
  computeDrillholeWeightedTcr,
  extractLggAlertFieldName,
  formatDepth2,
  getPredominantRunSeverity,
  getRunAlerts,
  getRunPhotoKey,
  getRunStructuralMatches,
  partitionRunAlerts,
  type RunPhotoInfo,
} from './interactiveHelpers';

const RUN_CHECK_FIELDS: { key: keyof Corrida; label: string }[] = [
  { key: 'de', label: 'Desde' },
  { key: 'a', label: 'Hasta' },
  { key: 'rec_m', label: 'Recuperado' },
  { key: 'rqd_m', label: 'RQD' },
  { key: 'lrf_m', label: 'LRF' },
  { key: 'small_frag_m', label: 'Frag. <10 cm' },
  { key: 'lito1', label: 'Lito 1' },
  { key: 'resistencia', label: 'Resistencia' },
  { key: 'tipo_est1', label: 'Tipo Est. 1' },
  { key: 'frac_nat', label: 'Frac. Nat.' },
  { key: 'abertura', label: 'Abertura' },
  { key: 'rugosidad', label: 'Rugosidad' },
  { key: 'jrc10', label: 'JRC10' },
  { key: 'intemperismo', label: 'Intemperismo' },
  { key: 'relleno1', label: 'Relleno 1' },
  { key: 'espesor', label: 'Espesor' },
  { key: 'agua_obs', label: 'Agua' },
];

interface LggInteractiveStationProps {
  isActive?: boolean;
  corridas: CorridaEnriquecida[];
  rawCorridas: Corrida[];
  discontinuidades: Discontinuidad[];
  alerts: ValidationAlert[];
  selectedRowIndex: number | null;
  onSelectRow: (index: number) => void;
  onCellChange: (index: number, field: keyof Corrida, value: any) => void;
  onRowPatch?: (index: number, patch: Partial<Corrida>) => void;
  onAddCorrida: () => number;
  onInsertCorrida: (index: number) => number;
  onDeleteCorrida: (index: number) => void;
  waterTableM: number;
  darkMode?: boolean;
  activeTaladroName: string;
  serverTaladroName?: string;
  photoSyncNonce?: number;
  onPhotoDraftStateChange?: (hasPendingDrafts: boolean) => void;
  activeTaladroGeologo?: string;
  activeTaladroProyecto?: string;
  profFinalEoh?: number;
  apiBase?: string;
  onImportClick: () => void;
  onExportClick: () => void;
  onOpenDiscontinuidadInEst?: (discIndex: number, fromCorridaIdx: number, corridaLabel: string) => void;
  onCreateDiscontinuidadInEst?: (corrida: Corrida, fromCorridaIdx: number, corridaLabel: string) => void;
  onSwitchToTable?: () => void;
}

export default function LggInteractiveStation({
  isActive = true,
  corridas,
  rawCorridas,
  discontinuidades,
  alerts,
  selectedRowIndex,
  onSelectRow,
  onCellChange,
  onRowPatch,
  onAddCorrida,
  onInsertCorrida,
  onDeleteCorrida,
  waterTableM,
  darkMode = true,
  activeTaladroName,
  serverTaladroName,
  photoSyncNonce = 0,
  onPhotoDraftStateChange,
  activeTaladroGeologo = '',
  activeTaladroProyecto = '',
  profFinalEoh,
  apiBase = '',
  onImportClick,
  onExportClick,
  onOpenDiscontinuidadInEst,
  onCreateDiscontinuidadInEst,
  onSwitchToTable,
}: LggInteractiveStationProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tubeFullscreenOpen, setTubeFullscreenOpen] = useState(false);
  const [switchTableModalOpen, setSwitchTableModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'form' | 'core' | 'attach'>('form');
  const [leftNarrowTab, setLeftNarrowTab] = useState<'core' | 'attach'>('core');
  const [leftPaneWidth, setLeftPaneWidth] = useState(272);
  const [leftContainerWidth, setLeftContainerWidth] = useState(272);
  const [showAlertsPopover, setShowAlertsPopover] = useState(false);
  const [alertSeverityFilter, setAlertSeverityFilter] = useState<QaqcSeverityFilter>('ALL');
  const [serverPhotosByKey, setServerPhotosByKey] = useState<Record<string, RunPhotoInfo>>({});
  const [photosByKey, setPhotosByKey] = useState<Record<string, RunPhotoInfo>>({});
  const [highlightedDiscIdx, setHighlightedDiscIdx] = useState<number | null>(null);
  const blobUrlsRef = useRef<string[]>([]);
  const isResizingRef = useRef(false);
  const leftContainerRef = useRef<HTMLElement>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);
  const dataMenuRef = useRef<HTMLDivElement>(null);
  const alertsMenuRef = useRef<HTMLDivElement>(null);

  // Cerrar menús y modal de Vista Tabla con clic afuera o Escape
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (addMenuRef.current && !addMenuRef.current.contains(target)) setAddMenuOpen(false);
      if (dataMenuRef.current && !dataMenuRef.current.contains(target)) setDataMenuOpen(false);
      if (alertsMenuRef.current && !alertsMenuRef.current.contains(target)) setShowAlertsPopover(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAddMenuOpen(false);
        setDataMenuOpen(false);
        setShowAlertsPopover(false);
        setSwitchTableModalOpen(false);
        setDeleteModalOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onEsc);
    };
  }, []);

  const activeIndex = useMemo(() => {
    if (corridas.length === 0) return -1;
    if (selectedRowIndex === null || selectedRowIndex < 0) return 0;
    if (selectedRowIndex >= corridas.length) return corridas.length - 1;
    return selectedRowIndex;
  }, [corridas.length, selectedRowIndex]);

  const activeCorrida = activeIndex >= 0 ? corridas[activeIndex] : null;
  const prevCorrida = activeIndex > 0 ? rawCorridas[activeIndex - 1] : null;

  // Sincroniza selección inicial cuando la estación está activa y hay corridas pero selectedRowIndex era null/fuera de rango
  useEffect(() => {
    if (!isActive) return;
    if (corridas.length > 0 && (selectedRowIndex === null || selectedRowIndex >= corridas.length)) {
      onSelectRow(Math.max(0, Math.min(corridas.length - 1, selectedRowIndex ?? 0)));
    }
  }, [isActive, corridas.length, selectedRowIndex, onSelectRow]);

  // Recargar mapa de fotos del sondaje desde backend (usando nombre en servidor si fue renombrado) + borradores IndexedDB
  const persistedIdsSignature = useMemo(
    () => rawCorridas.map((c) => c.id ?? '').join(','),
    [rawCorridas]
  );

  useEffect(() => {
    return () => {
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        blobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      }
      blobUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!activeTaladroName) {
      setServerPhotosByKey({});
      setPhotosByKey({});
      onPhotoDraftStateChange?.(false);
      return;
    }
    const serverSource = (serverTaladroName || activeTaladroName).trim();
    const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';
    const controller = new AbortController();
    let cancelled = false;

    const loadAllPhotos = async () => {
      let normalizedServer: Record<string, RunPhotoInfo> = {};
      if (serverSource) {
        try {
          const res = await fetch(
            `${cleanBase}/api/lgg-photos/${encodeURIComponent(serverSource)}`,
            { signal: controller.signal }
          );
          if (res.ok) {
            const data = await res.json();
            if (data && data.photos && typeof data.photos === 'object') {
              for (const [k, v] of Object.entries(data.photos as Record<string, any>)) {
                if (v && typeof v.url === 'string') {
                  normalizedServer[k] = {
                    url: v.url.startsWith('http') ? v.url : `${cleanBase}${v.url}`,
                    caption: String(v.caption || ''),
                  };
                }
              }
            }
          }
        } catch {
          // Silencioso en modo offline o abortado
        }
      }
      if (cancelled) return;

      const drafts = await getSondajePhotoDrafts(activeTaladroName).catch(() => []);
      if (cancelled) return;

      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        blobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      }
      const { merged, createdBlobUrls } = mergeServerAndDraftPhotos(normalizedServer, drafts);
      blobUrlsRef.current = createdBlobUrls;
      setServerPhotosByKey(normalizedServer);
      setPhotosByKey(merged);
      onPhotoDraftStateChange?.(drafts.length > 0);
    };

    void loadAllPhotos();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    activeTaladroName,
    serverTaladroName,
    apiBase,
    persistedIdsSignature,
    photoSyncNonce,
    onPhotoDraftStateChange,
  ]);

  // Redimensionado con mouse del panel divisor y detector de ancho efectivo del panel izquierdo
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return;
      setLeftPaneWidth((prev) => Math.max(252, Math.min(540, prev + e.movementX)));
    };
    const onUp = () => {
      isResizingRef.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  useEffect(() => {
    const el = leftContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setLeftContainerWidth(entry.contentRect.width);
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [corridas.length]);

  const handlePatchActiveFields = useCallback(
    (patch: Partial<Corrida>) => {
      if (activeIndex < 0) return;
      if (onRowPatch) {
        onRowPatch(activeIndex, patch);
        return;
      }
      for (const [field, val] of Object.entries(patch)) {
        onCellChange(activeIndex, field as keyof Corrida, val);
      }
    },
    [activeIndex, onCellChange, onRowPatch]
  );

  const handleAddAndFocus = useCallback(() => {
    const newIdx = onAddCorrida();
    onSelectRow(newIdx);
    setShowAlertsPopover(false);
    setTimeout(() => {
      const target = document.getElementById('lgg-station-field-a');
      if (target) {
        target.focus();
        if (target.tagName === 'INPUT') (target as HTMLInputElement).select();
      }
    }, 60);
  }, [onAddCorrida, onSelectRow]);

  const handleCloneAndFocus = useCallback(() => {
    if (activeIndex < 0) return;
    const newIdx = onInsertCorrida(activeIndex);
    onSelectRow(newIdx);
    setShowAlertsPopover(false);
  }, [activeIndex, onInsertCorrida, onSelectRow]);

  const handleDeleteActive = useCallback(() => {
    if (activeIndex < 0) return;
    setAddMenuOpen(false);
    setDataMenuOpen(false);
    setShowAlertsPopover(false);
    setDeleteModalOpen(true);
  }, [activeIndex]);

  const confirmDeleteActive = useCallback(() => {
    if (activeIndex < 0) return;
    const deletedRow = rawCorridas[activeIndex];
    if (deletedRow && activeTaladroName) {
      const deletedKey = getRunPhotoKey(deletedRow, activeIndex);
      if (deletedRow.id == null) {
        void clearSinglePhotoDraft(activeTaladroName, deletedKey).then(() => {
          void hasSondajePhotoDrafts(activeTaladroName).then((has) =>
            onPhotoDraftStateChange?.(has)
          );
        });
        setPhotosByKey((prev) => {
          const next = { ...prev };
          delete next[deletedKey];
          return next;
        });
      }
    }
    const nextTarget = Math.max(0, activeIndex - 1);
    onDeleteCorrida(activeIndex);
    onSelectRow(nextTarget);
    setDeleteModalOpen(false);
    setShowAlertsPopover(false);
  }, [activeIndex, rawCorridas, activeTaladroName, onDeleteCorrida, onSelectRow, onPhotoDraftStateChange]);

  // Atajos de teclado seguros (solo activos cuando la vista LGG está visible)
  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'F2' && !isEditing) {
        e.preventDefault();
        handleAddAndFocus();
      } else if (e.altKey && e.key === 'ArrowLeft' && activeIndex > 0) {
        e.preventDefault();
        onSelectRow(activeIndex - 1);
      } else if (e.altKey && e.key === 'ArrowRight' && activeIndex < corridas.length - 1) {
        e.preventDefault();
        onSelectRow(activeIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, activeIndex, corridas.length, handleAddAndFocus, onSelectRow]);

  const runAlerts = useMemo(
    () => (activeIndex >= 0 ? getRunAlerts(alerts, activeIndex) : []),
    [alerts, activeIndex]
  );
  const { critical: criticalAlerts, warning: warningAlerts, vacio: ssotVacioAlerts } = useMemo(
    () => partitionRunAlerts(runAlerts),
    [runAlerts]
  );
  const emptyFields = useMemo(() => {
    if (!activeCorrida) return [];
    const alertedFields = new Set(
      runAlerts.map((al) => extractLggAlertFieldName(al)).filter(Boolean) as string[]
    );
    return RUN_CHECK_FIELDS.filter((f) => {
      if (alertedFields.has(f.key)) return false;
      const raw = activeCorrida[f.key];
      return raw === '' || raw === null || raw === undefined || String(raw).trim() === '';
    });
  }, [activeCorrida, runAlerts]);
  const criticalCount = criticalAlerts.length;
  const warningCount = warningAlerts.length;
  const vacioCount = ssotVacioAlerts.length + emptyFields.length;
  const totalObsCount = criticalCount + warningCount + vacioCount;
  const predominantSeverity = getPredominantRunSeverity(criticalCount, vacioCount, warningCount);
  const hasObservations = predominantSeverity !== null;

  const activeAlertFilter: QaqcSeverityFilter =
    alertSeverityFilter === 'CRITICA' && criticalCount === 0
      ? 'ALL'
      : alertSeverityFilter === 'ADVERTENCIA' && warningCount === 0
        ? 'ALL'
        : alertSeverityFilter === 'VACIO' && vacioCount === 0
          ? 'ALL'
          : alertSeverityFilter;

  const handleSegmentSeverityClick = (sev: Exclude<QaqcSeverityFilter, 'ALL'>) => {
    if (showAlertsPopover && activeAlertFilter === sev) {
      setShowAlertsPopover(false);
      return;
    }
    setAlertSeverityFilter(sev);
    setShowAlertsPopover(true);
  };

  const structuralMatches = useMemo(
    () => getRunStructuralMatches(activeCorrida, discontinuidades),
    [activeCorrida, discontinuidades]
  );

  const activeRunStructSummaries = useMemo<TooltipStructSummary[]>(
    () =>
      structuralMatches.map(({ disc }) => {
        const tipo = String(disc.tipo_estructura || 'EST').trim() || 'EST';
        const dipRaw = Number(disc.dip);
        const meta = STRUCTURE_VISUAL_META[tipo] || STRUCTURE_VISUAL_META[tipo.toUpperCase()];
        return {
          tipo,
          dip: Number.isFinite(dipRaw) && dipRaw >= 0 && dipRaw <= 90 ? dipRaw : null,
          color: meta?.color || '#64748b',
        };
      }),
    [structuralMatches]
  );

  const weightedTcr = useMemo(() => computeDrillholeWeightedTcr(corridas), [corridas]);

  const runPhotoKey = getRunPhotoKey(activeCorrida, activeIndex);
  const runLabel = activeIndex >= 0 ? `Corrida #${activeIndex + 1}` : 'Sin corrida';
  const geologoSuggestions = useMemo(() => {
    const set = new Set<string>();
    if (activeTaladroGeologo && activeTaladroGeologo.trim()) set.add(activeTaladroGeologo.trim().toUpperCase());
    rawCorridas.forEach((c) => {
      const g = String(c.geologo || '').trim().toUpperCase();
      if (g && g !== '-1') set.add(g);
    });
    return Array.from(set);
  }, [rawCorridas, activeTaladroGeologo]);

  const handlePhotoUpdated = (key: string, info: RunPhotoInfo | null) => {
    if (info?.url && info.url.startsWith('blob:')) {
      blobUrlsRef.current.push(info.url);
    }
    setPhotosByKey((prev) => {
      const prevUrl = prev[key]?.url;
      if (
        prevUrl &&
        prevUrl.startsWith('blob:') &&
        prevUrl !== info?.url &&
        typeof URL !== 'undefined' &&
        typeof URL.revokeObjectURL === 'function'
      ) {
        URL.revokeObjectURL(prevUrl);
        blobUrlsRef.current = blobUrlsRef.current.filter((u) => u !== prevUrl);
      }
      const next = { ...prev };
      if (info) next[key] = info;
      else delete next[key];
      return next;
    });
  };

  const notifyDraftChanged = useCallback(() => {
    if (!activeTaladroName) return;
    void hasSondajePhotoDrafts(activeTaladroName)
      .then((has) => onPhotoDraftStateChange?.(has))
      .catch(() => {});
  }, [activeTaladroName, onPhotoDraftStateChange]);

  const focusStationField = (fieldName: string | null) => {
    if (!fieldName) return;
    const el = document.getElementById(`lgg-station-field-${fieldName}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      el.focus({ preventScroll: true });
      if (el.tagName === 'INPUT') (el as HTMLInputElement).select();
    }
    setShowAlertsPopover(false);
  };

  if (corridas.length === 0 || !activeCorrida) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 rounded-2xl border border-dashed border-navy-700 bg-navy-900/35 text-center space-y-4">
        <div className="p-3 rounded-2xl bg-cyan-500/15 text-cyan-400">
          <Layers size={28} />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="text-base font-black text-slate-100">
            Sondaje {activeTaladroName} sin corridas LGG
          </h3>
          <p className="text-xs text-slate-400">
            Crea la primera corrida desde 0.00 m para iniciar el registro interactivo o importa una planilla Excel existente.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleAddAndFocus}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md cursor-pointer"
          >
            <Plus size={15} />
            <span>Crear primera corrida (0.00 m)</span>
          </button>
          <button
            type="button"
            onClick={onImportClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold cursor-pointer"
          >
            <Upload size={15} />
            <span>Importar Excel</span>
          </button>
          {onSwitchToTable && (
            <button
              type="button"
              onClick={onSwitchToTable}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-navy-700 bg-navy-900 hover:border-cyan-500/50 text-slate-200 text-xs font-bold cursor-pointer"
            >
              <Table2 size={15} />
              <span>Vista Tabla</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="lgg-station-canvas flex-1 flex flex-col min-h-0 gap-2.5 rounded-2xl border p-2 sm:p-2.5 overflow-hidden">
      {/* Barra superior de navegación, estado y acciones de corrida (z-40 + chrome-dark consistente con Topbar de Mapeo) */}
      <header
        aria-label="Controles de corrida"
        className="lgg-station-topbar relative z-40 shrink-0 glass-panel chrome-dark rounded-2xl border border-navy-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-md"
      >
        {/* Bloque 1: Corridas + Indicador protagonista de corrida activa + Alerta condicional */}
        <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Navegación de corridas">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lgg-btn-cyan inline-flex items-center gap-2 h-9 px-2.5 rounded-lg border text-xs font-black transition-colors cursor-pointer shrink-0"
            title="Abrir lista completa de corridas"
          >
            <List size={15} className="shrink-0" />
            <span>Corridas</span>
            <span className="lgg-btn-tag px-1.5 py-0.5 rounded border text-xs font-mono font-black tabular-nums">
              {corridas.length}
            </span>
          </button>

          <div
            role="group"
            aria-label="Selector de corrida"
            className="lgg-run-hero inline-flex items-center h-9 rounded-xl border overflow-hidden shadow-sm max-w-full"
          >
            <button
              type="button"
              onClick={() => onSelectRow(0)}
              disabled={activeIndex <= 0}
              title="Primera corrida"
              aria-label="Primera corrida"
              className="w-8 h-full inline-flex items-center justify-center text-slate-300 hover:bg-navy-800/75 hover:text-slate-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-r border-navy-800 shrink-0"
            >
              <ChevronsLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => onSelectRow(Math.max(0, activeIndex - 1))}
              disabled={activeIndex <= 0}
              title="Corrida anterior"
              aria-label="Corrida anterior"
              className="w-8 h-full inline-flex items-center justify-center text-slate-200 hover:bg-navy-800/75 hover:text-slate-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-r border-navy-800 shrink-0"
            >
              <ChevronLeft size={15} />
            </button>

            <div className="w-[100px] sm:w-[296px] h-full px-3 inline-flex items-center justify-center sm:justify-between gap-2 tabular-nums whitespace-nowrap overflow-hidden shrink-0">
              <div className="inline-flex items-baseline gap-1 shrink-0">
                <span className="hidden md:inline text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Corrida
                </span>
                <strong className="text-sm sm:text-base font-black text-slate-100 leading-none">
                  #{activeIndex + 1}
                </strong>
                <span className="text-xs font-bold text-slate-400">/{corridas.length}</span>
              </div>
              <span className="lgg-run-depth-tag hidden sm:inline-flex items-center px-2 py-0.5 rounded-md border font-mono text-xs font-bold shrink-0">
                {formatDepth2(activeCorrida.de)}–{String(activeCorrida.a ?? '').trim() ? `${formatDepth2(activeCorrida.a)}m` : 'Pend.'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSelectRow(Math.min(corridas.length - 1, activeIndex + 1))}
              disabled={activeIndex >= corridas.length - 1}
              title="Corrida siguiente"
              aria-label="Corrida siguiente"
              className="w-8 h-full inline-flex items-center justify-center text-slate-200 hover:bg-navy-800/75 hover:text-slate-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-l border-navy-800 shrink-0"
            >
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => onSelectRow(corridas.length - 1)}
              disabled={activeIndex >= corridas.length - 1}
              title="Última corrida"
              aria-label="Última corrida"
              className="w-8 h-full inline-flex items-center justify-center text-slate-300 hover:bg-navy-800/75 hover:text-slate-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-l border-navy-800 shrink-0"
            >
              <ChevronsRight size={15} />
            </button>
          </div>

          {/* Grupo clickable QA/QC junto a Corrida: color y tipo predominante (Crítica > Vacío > Advertencia) + desglose */}
          {hasObservations && predominantSeverity && (
            <div ref={alertsMenuRef} className="relative">
              <div
                role="group"
                aria-label="Observaciones QA/QC de la corrida"
                className={`inline-flex items-stretch h-9 rounded-lg border overflow-hidden transition-colors ${
                  predominantSeverity === 'CRITICA'
                    ? 'lgg-qa-group-rose'
                    : predominantSeverity === 'VACIO'
                      ? 'lgg-qa-group-violet'
                      : 'lgg-qa-group-amber'
                }`}
              >
                {(() => {
                  const ordered: {
                    key: Exclude<QaqcSeverityFilter, 'ALL'>;
                    count: number;
                    predLabel: string;
                    title: string;
                    cls: string;
                    icon: typeof AlertOctagon;
                  }[] = [
                    {
                      key: 'CRITICA',
                      count: criticalCount,
                      predLabel: criticalCount === 1 ? 'Crítica' : 'Críticas',
                      title: `${criticalCount} alerta(s) crítica(s). Clic para revisar`,
                      cls: 'lgg-btn-rose',
                      icon: AlertOctagon,
                    },
                    {
                      key: 'VACIO',
                      count: vacioCount,
                      predLabel: vacioCount === 1 ? 'Vacío' : 'Vacíos',
                      title: `${vacioCount} campo(s) vacío(s). Clic para completar`,
                      cls: 'lgg-btn-violet',
                      icon: CircleSlash,
                    },
                    {
                      key: 'ADVERTENCIA',
                      count: warningCount,
                      predLabel: 'Adv.',
                      title: `${warningCount} advertencia(s). Clic para revisar`,
                      cls: 'lgg-btn-amber',
                      icon: AlertTriangle,
                    },
                  ];
                  const activeSegments = ordered.filter((s) => s.count > 0);
                  return activeSegments.map((seg, idx) => {
                    const Icon = seg.icon;
                    const isFilterSelected = showAlertsPopover && activeAlertFilter === seg.key;
                    return (
                      <button
                        key={seg.key}
                        type="button"
                        onClick={() => handleSegmentSeverityClick(seg.key)}
                        aria-expanded={showAlertsPopover}
                        aria-pressed={isFilterSelected}
                        aria-label={`${seg.count} ${seg.predLabel}`}
                        title={seg.title}
                        className={`${seg.cls} inline-flex items-center gap-1 h-full px-2.5 text-xs font-black transition-colors cursor-pointer ${
                          idx > 0 ? 'border-l' : ''
                        } ${isFilterSelected ? 'brightness-110' : ''}`}
                      >
                        <Icon size={13} className="shrink-0" />
                        <span className="tabular-nums">{seg.count}</span>
                      </button>
                    );
                  });
                })()}
              </div>

              {showAlertsPopover && (
                <div className="lgg-popover-in lgg-dropdown-surface fixed left-3 right-3 top-28 sm:top-full sm:left-auto sm:right-0 sm:absolute sm:mt-1.5 sm:w-80 sm:max-w-[92vw] z-50 rounded-xl border p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 border-b border-navy-800 pb-2">
                    <p className="text-xs font-black text-slate-200">
                      Observaciones en {runLabel}
                    </p>
                    <button
                      type="button"
                      onClick={() => setAlertSeverityFilter('ALL')}
                      className={`text-xs font-bold px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                        activeAlertFilter === 'ALL'
                          ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                          : 'lgg-toggle-idle'
                      }`}
                    >
                      Todas ({totalObsCount})
                    </button>
                  </div>

                  {/* Filtros por severidad con colores QA/QC (Rojo / Amarillo / Morado) */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {criticalCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setAlertSeverityFilter((p) => (p === 'CRITICA' ? 'ALL' : 'CRITICA'))}
                        aria-pressed={activeAlertFilter === 'CRITICA'}
                        className={`lgg-btn-rose px-2 py-0.5 rounded-md border text-xs font-bold cursor-pointer transition-all ${
                          activeAlertFilter === 'CRITICA' ? 'ring-2 ring-rose-400' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {criticalCount} Crít.
                      </button>
                    )}
                    {warningCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setAlertSeverityFilter((p) => (p === 'ADVERTENCIA' ? 'ALL' : 'ADVERTENCIA'))}
                        aria-pressed={activeAlertFilter === 'ADVERTENCIA'}
                        className={`lgg-btn-amber px-2 py-0.5 rounded-md border text-xs font-bold cursor-pointer transition-all ${
                          activeAlertFilter === 'ADVERTENCIA' ? 'ring-2 ring-amber-400' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {warningCount} Adv.
                      </button>
                    )}
                    {vacioCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setAlertSeverityFilter((p) => (p === 'VACIO' ? 'ALL' : 'VACIO'))}
                        aria-pressed={activeAlertFilter === 'VACIO'}
                        className={`lgg-btn-violet px-2 py-0.5 rounded-md border text-xs font-bold cursor-pointer transition-all ${
                          activeAlertFilter === 'VACIO' ? 'ring-2 ring-violet-400' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {vacioCount} Vacío
                      </button>
                    )}
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-1.5 pr-0.5">
                    {(activeAlertFilter === 'ALL' || activeAlertFilter === 'CRITICA') &&
                      criticalAlerts.map((al, i) => {
                        const fName = extractLggAlertFieldName(al);
                        return (
                          <button
                            key={`crit-${i}`}
                            type="button"
                            onClick={() => focusStationField(fName)}
                            className="w-full text-left p-2 rounded-lg border border-rose-500/40 bg-rose-500/15 text-rose-400 hover:bg-rose-500/20 text-xs cursor-pointer transition-colors"
                          >
                            <span className="font-bold uppercase mr-1">{fName || 'Campo'}:</span>
                            <span>{al.message}</span>
                          </button>
                        );
                      })}

                    {(activeAlertFilter === 'ALL' || activeAlertFilter === 'ADVERTENCIA') &&
                      warningAlerts.map((al, i) => {
                        const fName = extractLggAlertFieldName(al);
                        return (
                          <button
                            key={`adv-${i}`}
                            type="button"
                            onClick={() => focusStationField(fName)}
                            className="w-full text-left p-2 rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-400 hover:bg-amber-500/20 text-xs cursor-pointer transition-colors"
                          >
                            <span className="font-bold uppercase mr-1">{fName || 'Campo'}:</span>
                            <span>{al.message}</span>
                          </button>
                        );
                      })}

                    {(activeAlertFilter === 'ALL' || activeAlertFilter === 'VACIO') && (
                      <>
                        {ssotVacioAlerts.map((al, i) => {
                          const fName = extractLggAlertFieldName(al);
                          return (
                            <button
                              key={`vac-${i}`}
                              type="button"
                              onClick={() => focusStationField(fName)}
                              className="w-full text-left p-2 rounded-lg border border-violet-500/40 bg-violet-500/15 text-violet-400 hover:bg-violet-500/20 text-xs cursor-pointer transition-colors"
                            >
                              <span className="font-bold uppercase mr-1">{fName || 'Campo'}:</span>
                              <span>{al.message}</span>
                            </button>
                          );
                        })}

                        {emptyFields.length > 0 && (
                          <div className="pt-1 space-y-1">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-violet-400 block">
                              Campos por completar ({emptyFields.length})
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {emptyFields.map((f) => (
                                <button
                                  key={f.key}
                                  type="button"
                                  onClick={() => focusStationField(f.key)}
                                  className="px-2 py-1 rounded-md border border-violet-500/40 bg-violet-500/15 text-violet-400 hover:bg-violet-500/20 text-xs font-bold cursor-pointer transition-colors"
                                >
                                  {f.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bloque 2: Botones tintados estilo Mapeo (Siguiente corrida + Eliminar + Datos + Vista Tabla) */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Split button: Siguiente corrida + flecha unida para crear corrida duplicada */}
          <div ref={addMenuRef} className="relative inline-flex items-stretch h-9 rounded-lg">
            <button
              type="button"
              onClick={handleAddAndFocus}
              className="lgg-btn-emerald inline-flex items-center gap-1.5 px-3 rounded-l-lg border border-r-0 text-xs font-black transition-colors cursor-pointer"
              title="Agregar nueva corrida continua al final (F2)"
            >
              <Plus size={14} />
              <span>Siguiente corrida</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDataMenuOpen(false);
                setAddMenuOpen((v) => !v);
              }}
              aria-expanded={addMenuOpen}
              aria-haspopup="menu"
              aria-label="Opciones de nueva corrida"
              title="Más opciones de creación"
              className="lgg-btn-emerald inline-flex items-center justify-center px-2 rounded-r-lg border transition-colors cursor-pointer"
            >
              <ChevronDown size={14} />
            </button>

            {addMenuOpen && (
              <div
                role="menu"
                className="lgg-popover-in lgg-dropdown-surface absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-60 max-w-[calc(100vw-1.5rem)] z-50 rounded-xl border p-1.5 space-y-1"
              >
                <span className="px-2.5 pt-1 pb-0.5 block text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Opciones de creación
                </span>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAddMenuOpen(false);
                    handleCloneAndFocus();
                  }}
                  className="lgg-menu-item w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs font-bold text-slate-100 transition-colors cursor-pointer"
                >
                  <Copy size={14} className="text-emerald-400 shrink-0" />
                  <span>Crear corrida duplicada</span>
                </button>
              </div>
            )}
          </div>

          {/* Eliminar corrida actual: rojo fucsia tintado, abre modal propio */}
          <button
            type="button"
            onClick={handleDeleteActive}
            aria-label="Eliminar corrida"
            title="Eliminar la corrida actual"
            className="lgg-btn-rose inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-black transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
            <span>Eliminar</span>
          </button>

          {/* Menú Datos: Importar o Exportar Excel */}
          <div ref={dataMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setAddMenuOpen(false);
                setDataMenuOpen((v) => !v);
              }}
              aria-expanded={dataMenuOpen}
              aria-haspopup="menu"
              className="lgg-toggle-idle inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
              title="Importar o exportar registros Excel"
            >
              <FileSpreadsheet size={14} className="text-emerald-400" />
              <span>Datos</span>
              <ChevronDown size={13} />
            </button>

            {dataMenuOpen && (
              <div
                role="menu"
                className="lgg-popover-in lgg-dropdown-surface fixed left-3 right-3 top-32 sm:top-full sm:left-auto sm:right-0 sm:absolute sm:mt-1.5 sm:w-56 z-50 rounded-xl border p-1.5 space-y-1"
              >
                <span className="px-2.5 pt-1 pb-0.5 block text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Excel de corridas
                </span>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDataMenuOpen(false);
                    onImportClick();
                  }}
                  className="lgg-menu-item w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs font-bold text-slate-100 transition-colors cursor-pointer"
                >
                  <Upload size={14} className="text-emerald-400 shrink-0" />
                  <span>Importar Excel</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDataMenuOpen(false);
                    onExportClick();
                  }}
                  className="lgg-menu-item w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs font-bold text-slate-100 transition-colors cursor-pointer"
                >
                  <Download size={14} className="text-sky-400 shrink-0" />
                  <span>Exportar Excel</span>
                </button>
              </div>
            )}
          </div>

          {onSwitchToTable && (
            <>
              <div className="h-6 w-px bg-navy-800 hidden sm:block" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setSwitchTableModalOpen(true)}
                className="lgg-btn-amber inline-flex items-center gap-2 h-9 px-3 rounded-lg border-2 text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                title="Cambiar al modo tabla clásica y análisis QA/QC"
              >
                <Table2 size={14} />
                <span>Vista Tabla</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Selector móvil (< lg) entre Registro, Sondaje y Estructuras/Foto */}
      <div className="relative z-10 flex lg:hidden gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('form')}
          className={`flex-1 py-1.5 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
            mobilePane === 'form'
              ? 'bg-[#0284c7] text-white border-[#38bdf8]'
              : 'lgg-toggle-idle'
          }`}
        >
          Registro (1–6)
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('core')}
          className={`flex-1 py-1.5 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
            mobilePane === 'core'
              ? 'bg-[#0284c7] text-white border-[#38bdf8]'
              : 'lgg-toggle-idle'
          }`}
        >
          Sondaje ({corridas.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('attach')}
          className={`flex-1 min-w-0 py-1.5 px-2 rounded-lg border text-xs font-bold whitespace-nowrap truncate cursor-pointer ${
            mobilePane === 'attach'
              ? 'bg-[#0284c7] text-white border-[#38bdf8]'
              : 'lgg-toggle-idle'
          }`}
        >
          Estruc. ({structuralMatches.length}) + Foto
        </button>
      </div>

      {/* Split-Pane Principal: Izquierda [Sondaje + Estructuras + Foto] | Derecha [1 columna 1->5] */}
      <div className="relative z-0 flex-1 flex min-h-0 gap-2 lg:gap-0 overflow-hidden">
        {/* Contenedor Izquierdo unificado */}
        <aside
          ref={leftContainerRef}
          aria-label="Sondaje, estructuras del tramo y fotografía"
          style={{ '--lgg-left-pane': `${leftPaneWidth}px` } as CSSProperties}
          className={`${
            mobilePane === 'form' ? 'hidden lg:flex' : 'flex w-full'
          } lgg-station-pane lg:w-[272px] xl:w-[var(--lgg-left-pane)] glass-panel rounded-2xl border border-navy-800 bg-navy-950/25 p-2.5 flex-col gap-2.5 flex-1 lg:flex-none lg:shrink-0 min-h-0 overflow-hidden`}
        >
          {/* En desktop angosto (< 356 px) conmuta entre Sondaje a altura total y Estructuras + Foto en 1 sola fila */}
          {leftContainerWidth < 356 && (
            <div className="hidden lg:grid lg:grid-cols-[auto_minmax(0,1fr)] gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setLeftNarrowTab('core')}
                className={`py-1.5 px-2.5 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  leftNarrowTab === 'core' ? 'lgg-btn-cyan' : 'lgg-toggle-idle'
                }`}
              >
                Sondaje
              </button>
              <button
                type="button"
                onClick={() => setLeftNarrowTab('attach')}
                title={`Estructuras (${structuralMatches.length}) y Foto de caja`}
                className={`py-1.5 px-2 rounded-lg border text-xs font-bold whitespace-nowrap truncate cursor-pointer transition-colors ${
                  leftNarrowTab === 'attach' ? 'lgg-btn-cyan' : 'lgg-toggle-idle'
                }`}
              >
                Estruc. ({structuralMatches.length}) + Foto
              </button>
            </div>
          )}

          <div
            className={`flex-1 min-h-0 ${
              leftContainerWidth >= 356
                ? 'grid grid-cols-1 lg:grid-cols-[176px_minmax(0,1fr)] gap-2.5'
                : 'flex flex-col gap-2.5'
            }`}
          >
            {/* Pista 1: Tubo de testigo a altura completa (nunca recortado verticalmente) */}
            <div
              className={`min-h-0 flex-1 h-full flex-col ${
                mobilePane === 'core'
                  ? 'flex'
                  : mobilePane === 'attach'
                    ? 'hidden lg:flex'
                    : leftContainerWidth >= 356 || leftNarrowTab === 'core'
                      ? 'flex'
                      : 'hidden'
              }`}
            >
              <BoreholeCoreColumn
                corridas={corridas}
                discontinuidades={discontinuidades}
                selectedIndex={activeIndex}
                onSelectCorrida={(idx) => {
                  onSelectRow(idx);
                  setHighlightedDiscIdx(null);
                }}
                onSelectDiscontinuidad={(discIdx, parentIdx) => {
                  onSelectRow(parentIdx);
                  setHighlightedDiscIdx(discIdx);
                }}
                alerts={alerts}
                sondajeName={activeTaladroName}
                proyecto={activeTaladroProyecto}
                profFinalEoh={profFinalEoh}
                darkMode={darkMode}
                onOpenFullscreen={() => setTubeFullscreenOpen(true)}
              />
            </div>

            {/* Pista 2: Estructuras del tramo (arriba) + Foto de caja (abajo) */}
            <div
              className={`min-h-0 flex-1 h-full flex-col gap-2.5 overflow-y-auto pr-0.5 ${
                mobilePane === 'attach'
                  ? 'flex'
                  : mobilePane === 'core'
                    ? 'hidden lg:flex'
                    : leftContainerWidth >= 356 || leftNarrowTab === 'attach'
                      ? 'flex'
                      : 'hidden'
              }`}
            >
              <RunStructuresPanel
                corrida={activeCorrida}
                corridaIndex={activeIndex}
                runLabel={runLabel}
                matches={structuralMatches}
                highlightedDiscIdx={highlightedDiscIdx}
                className="flex-1 min-h-0"
                onOpenInEst={onOpenDiscontinuidadInEst}
                onCreateInEst={onCreateDiscontinuidadInEst}
              />

              <RunPhotoCard
                sondajeName={activeTaladroName}
                runKey={runPhotoKey}
                runLabel={runLabel}
                photoInfo={photosByKey[runPhotoKey]}
                serverHasPhoto={Boolean(serverPhotosByKey[runPhotoKey])}
                apiBase={apiBase}
                onPhotoUpdated={handlePhotoUpdated}
                onDraftActivity={notifyDraftChanged}
              />
            </div>
          </div>
        </aside>

        {/* Separador accesible de paneles en desktop xl+ */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar contenedor del sondaje"
          aria-valuenow={leftPaneWidth}
          aria-valuemin={252}
          aria-valuemax={540}
          tabIndex={0}
          onMouseDown={() => {
            isResizingRef.current = true;
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setLeftPaneWidth((w) => Math.max(252, w - 16));
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              setLeftPaneWidth((w) => Math.min(540, w + 16));
            }
          }}
          className="hidden xl:flex w-3 shrink-0 items-center justify-center cursor-col-resize group focus:outline-none"
        >
          <div className="w-1 h-16 rounded-full bg-navy-800 group-hover:bg-cyan-500 group-focus-visible:bg-cyan-400 transition-colors" />
        </div>

        {/* Contenedor Derecho: 1 única columna de Secciones 1 → 6 con grillas internas horizontales */}
        <div
          className={`${
            mobilePane === 'form' ? 'flex-1' : 'hidden lg:block lg:flex-1'
          } min-w-0 overflow-y-auto pl-0 lg:pl-1 xl:pl-0 pr-1 pb-2`}
        >
          <div className="flex flex-col gap-3">
            <RunMetricSection
              corrida={activeCorrida}
              prevCorrida={prevCorrida}
              corridaIndex={activeIndex}
              runAlerts={runAlerts}
              weightedTcrPct={weightedTcr.weightedTcrPct}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
            />

            <RunLithologySection
              corrida={activeCorrida}
              proyecto={activeTaladroProyecto}
              runAlerts={runAlerts}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
            />

            <RunStructureSection
              corrida={activeCorrida}
              runAlerts={runAlerts}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
              onPatchFields={handlePatchActiveFields}
            />

            <RunJointSection
              corrida={activeCorrida}
              runAlerts={runAlerts}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
              onPatchFields={handlePatchActiveFields}
            />

            <RunConditionRmrSection
              corrida={activeCorrida}
              waterTableM={waterTableM}
              runAlerts={runAlerts}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
            />

            <RunGeologoNotesSection
              corrida={activeCorrida}
              runAlerts={runAlerts}
              geologoSuggestions={geologoSuggestions}
              defaultGeologo={activeTaladroGeologo}
              apiBase={apiBase}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
            />
          </div>
        </div>
      </div>

      <RunListDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        corridas={corridas}
        selectedIndex={activeIndex}
        onSelect={(idx) => onSelectRow(idx)}
        alerts={alerts}
        proyecto={activeTaladroProyecto}
        photosByKey={photosByKey}
      />

      <FullscreenModal
        isOpen={tubeFullscreenOpen}
        onClose={() => setTubeFullscreenOpen(false)}
        title={`Sondaje ${activeTaladroName}`}
        subtitle={`${runLabel} · ${formatDepth2(activeCorrida.de)} → ${formatDepth2(activeCorrida.a)} m · ${activeTaladroProyecto || 'Sin proyecto'}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,0.92fr)_minmax(0,1.28fr)] gap-5 items-stretch lg:h-[calc(92vh-9.5rem)] lg:min-h-[480px]">
          <div className="h-[460px] lg:h-full min-h-0 overflow-hidden">
            <BoreholeCoreColumn
              corridas={corridas}
              discontinuidades={discontinuidades}
              selectedIndex={activeIndex}
              onSelectCorrida={(idx) => {
                onSelectRow(idx);
                setHighlightedDiscIdx(null);
              }}
              onSelectDiscontinuidad={(discIdx, parentIdx) => {
                onSelectRow(parentIdx);
                setHighlightedDiscIdx(discIdx);
              }}
              alerts={alerts}
              sondajeName={activeTaladroName}
              proyecto={activeTaladroProyecto}
              profFinalEoh={profFinalEoh}
              darkMode={darkMode}
              large
              initialLevel="SEGMENT"
            />
          </div>

          <div className="min-h-0 lg:h-full flex flex-col gap-4">
            <div className="shrink-0">
              <RunTelemetryCard
                variant="panel"
                corrida={activeCorrida}
                runIndex={activeIndex}
                runStructs={activeRunStructSummaries}
                criticalCount={criticalCount}
                vacioCount={vacioCount}
                warningCount={warningCount}
                proyecto={activeTaladroProyecto}
                darkMode={darkMode}
              />
            </div>

            <div className="flex-1 min-h-0 lg:overflow-y-auto pr-1 space-y-4">
              <RunStructuresPanel
                corrida={activeCorrida}
                corridaIndex={activeIndex}
                runLabel={runLabel}
                matches={structuralMatches}
                highlightedDiscIdx={highlightedDiscIdx}
                onOpenInEst={
                  onOpenDiscontinuidadInEst
                    ? (discIdx, fromIdx, lbl) => {
                        setTubeFullscreenOpen(false);
                        onOpenDiscontinuidadInEst(discIdx, fromIdx, lbl);
                      }
                    : undefined
                }
                onCreateInEst={
                  onCreateDiscontinuidadInEst
                    ? (c, fromIdx, lbl) => {
                        setTubeFullscreenOpen(false);
                        onCreateDiscontinuidadInEst(c, fromIdx, lbl);
                      }
                    : undefined
                }
              />

              <RunPhotoCard
                sondajeName={activeTaladroName}
                runKey={runPhotoKey}
                runLabel={runLabel}
                photoInfo={photosByKey[runPhotoKey]}
                serverHasPhoto={Boolean(serverPhotosByKey[runPhotoKey])}
                apiBase={apiBase}
                onPhotoUpdated={handlePhotoUpdated}
                onDraftActivity={notifyDraftChanged}
              />
            </div>
          </div>
        </div>
      </FullscreenModal>

      {deleteModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lgg-delete-run-title"
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setDeleteModalOpen(false)}
          >
            <div
              className="lgg-modal-in lgg-dropdown-surface w-full max-w-md rounded-2xl border p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 shrink-0">
                    <Trash2 size={20} />
                  </span>
                  <div>
                    <h3 id="lgg-delete-run-title" className="text-sm font-black text-slate-100">
                      ¿Eliminar {runLabel}?
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Tramo {activeCorrida.de ?? '—'}–{String(activeCorrida.a ?? '').trim() ? `${activeCorrida.a} m` : 'Pend.'}
                      {activeCorrida.lito1 ? ` · ${activeCorrida.lito1}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  aria-label="Cerrar confirmación de eliminación"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-navy-800/70 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 flex items-start gap-2.5 text-xs text-rose-400">
                <AlertOctagon size={16} className="shrink-0 mt-0.5" />
                <p className="font-semibold leading-relaxed">
                  Se quitará esta corrida del registro en edición. Podrás revertirlo con &quot;Descartar Cambios&quot; antes de guardar en la base de datos.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="lgg-toggle-idle h-9 px-4 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteActive}
                  className="lgg-btn-rose inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border text-xs font-black transition-colors cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>Sí, eliminar corrida</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {switchTableModalOpen &&
        onSwitchToTable &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lgg-switch-table-title"
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setSwitchTableModalOpen(false)}
          >
            <div
              className="lgg-modal-in w-full max-w-md rounded-2xl border border-navy-800 bg-navy-950 p-5 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400 shrink-0">
                    <Table2 size={20} />
                  </span>
                  <div>
                    <h3 id="lgg-switch-table-title" className="text-sm font-black text-slate-100">
                      ¿Cambiar a Vista Tabla?
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Modo hoja de cálculo y Análisis QA/QC</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSwitchTableModalOpen(false)}
                  aria-label="Cerrar confirmación"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-navy-800/70 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5 text-xs text-emerald-400">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <p className="font-semibold leading-relaxed">
                  Todos los cambios realizados en las corridas y sus propiedades se mantendrán intactos; no perderás ninguna edición al cambiar de vista.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSwitchTableModalOpen(false)}
                  className="lgg-toggle-idle h-9 px-4 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSwitchTableModalOpen(false);
                    onSwitchToTable();
                  }}
                  className="lgg-btn-amber inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border-2 text-xs font-black transition-colors cursor-pointer"
                >
                  <Table2 size={14} />
                  <span>Sí, cambiar a Vista Tabla</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
