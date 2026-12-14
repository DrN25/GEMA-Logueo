import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleSlash,
  Copy,
  Download,
  FileSpreadsheet,
  List,
  Plus,
  Share2,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ValidationAlert } from '../../../types/validation';
import {
  getSondajePhotoDrafts,
  mergeServerAndDraftPhotos,
} from '../../../utils/photoDraftStore';
import type { QaqcSeverityFilter } from '../../../utils/qaqcHelpers';
import { FullscreenModal } from '../../../components/ui/FullscreenModal';
import BoreholeCoreColumn from '../../shared/interactive/BoreholeCoreColumn';
import {
  formatDepth2,
  getPredominantRunSeverity,
  partitionRunAlerts,
} from '../../shared/interactive/sharedInteractiveHelpers';
import '../../shared/interactive/interactive.css';
import type { Corrida, Discontinuidad } from '../structuralColumns';
import {
  extractEstAlertFieldName,
  getDefaultGeotecnicoForNewEst,
  getEstAlerts,
  isEstFieldBlank,
  resolveMatchedCorridaForEst,
} from './estInteractiveHelpers';
import EstConditionNotesSection from './EstConditionNotesSection';
import EstDepthLinkSection from './EstDepthLinkSection';
import EstJointSection from './EstJointSection';
import EstListDrawer from './EstListDrawer';
import EstOrientationSection from './EstOrientationSection';
import EstParentPhotoCard, { type EstParentPhotoInfo } from './EstParentPhotoCard';
import EstTelemetryCard from './EstTelemetryCard';
import EstTypeStrengthSection from './EstTypeStrengthSection';

const EST_CHECK_FIELDS: { key: keyof Discontinuidad; label: string }[] = [
  { key: 'profundidad', label: 'Profundidad' },
  { key: 'tipo_estructura', label: 'Tipo Estructura' },
  { key: 'alfa', label: 'Alfa' },
  { key: 'beta', label: 'Beta' },
  { key: 'forma', label: 'Forma' },
  { key: 'rugosidad', label: 'Rugosidad' },
  { key: 'jrc10', label: 'JRC10' },
  { key: 'abertura', label: 'Abertura' },
  { key: 'weathering', label: 'Intemperismo' },
  { key: 'espesor', label: 'Espesor' },
  { key: 'relleno1', label: 'Relleno 1' },
  { key: 'dureza_pared', label: 'Dureza Pared' },
  { key: 'agua', label: 'Agua' },
  { key: 'geotecnico', label: 'Geotécnico' },
];

interface EstInteractiveStationProps {
  discontinuidades: Discontinuidad[];
  corridas: Corrida[];
  alerts: ValidationAlert[];
  selectedRowIndex: number | null;
  onSelectRow: (index: number | null) => void;
  onCellChange: (index: number, field: keyof Discontinuidad, value: any) => void;
  onRowPatch: (index: number, patch: Partial<Discontinuidad>) => void;
  onAddDiscontinuidad: (options?: { depth?: number | string; preset?: 'grid' | 'interactive' }) => number;
  onInsertDiscontinuidad: (index: number) => number;
  onDeleteDiscontinuidad: (index: number) => void;
  darkMode?: boolean;
  activeTaladroName: string;
  serverTaladroName?: string;
  photoSyncNonce?: number;
  activeTaladroGeologo?: string;
  activeTaladroProyecto?: string;
  profFinalEoh?: number;
  waterTableM?: number;
  apiBase?: string;
  onImportClick: () => void;
  onExportClick: () => void;
  onSwitchToTable?: () => void;
  onOpenRunInLgg?: (corridaIndex: number) => void;
  returnToLggContext?: { corridaIndex: number; corridaLabel: string } | null;
  onReturnToLgg?: () => void;
  onDismissReturnToLgg?: () => void;
}

function getRunPhotoLookupKey(corrida: Partial<Corrida> | null | undefined, fallbackIdx: number): string {
  if (!corrida) return `temp_${fallbackIdx}`;
  if (corrida.id !== undefined && corrida.id !== null) return `id_${corrida.id}`;
  const pk = String(corrida.photo_key || '').trim();
  if (pk) return pk;
  return `temp_${corrida.corrida ?? fallbackIdx}`;
}

export default function EstInteractiveStation({
  discontinuidades,
  corridas,
  alerts,
  selectedRowIndex,
  onSelectRow,
  onCellChange,
  onRowPatch,
  onAddDiscontinuidad,
  onInsertDiscontinuidad,
  onDeleteDiscontinuidad,
  darkMode = true,
  activeTaladroName,
  serverTaladroName,
  photoSyncNonce = 0,
  activeTaladroGeologo = '',
  activeTaladroProyecto = '',
  profFinalEoh,
  waterTableM = 97.0,
  apiBase = '',
  onImportClick,
  onExportClick,
  onSwitchToTable,
  onOpenRunInLgg,
  returnToLggContext = null,
  onReturnToLgg,
  onDismissReturnToLgg,
}: EstInteractiveStationProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tubeFullscreenOpen, setTubeFullscreenOpen] = useState(false);
  const [switchTableModalOpen, setSwitchTableModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'form' | 'core' | 'attach'>('form');
  const [leftNarrowTab, setLeftNarrowTab] = useState<'core' | 'attach'>('core');
  const [leftPaneWidth, setLeftPaneWidth] = useState(276);
  const [leftContainerWidth, setLeftContainerWidth] = useState(276);
  const [showAlertsPopover, setShowAlertsPopover] = useState(false);
  const [alertSeverityFilter, setAlertSeverityFilter] = useState<QaqcSeverityFilter>('ALL');
  const [photosByKey, setPhotosByKey] = useState<Record<string, EstParentPhotoInfo>>({});

  const isResizingRef = useRef(false);
  const leftContainerRef = useRef<HTMLElement>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);
  const dataMenuRef = useRef<HTMLDivElement>(null);
  const alertsMenuRef = useRef<HTMLDivElement>(null);
  const blobUrlsRef = useRef<string[]>([]);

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
    if (discontinuidades.length === 0) return -1;
    if (selectedRowIndex === null || selectedRowIndex < 0) return 0;
    if (selectedRowIndex >= discontinuidades.length) return discontinuidades.length - 1;
    return selectedRowIndex;
  }, [discontinuidades.length, selectedRowIndex]);

  const activeDisc = activeIndex >= 0 ? discontinuidades[activeIndex] : null;

  useEffect(() => {
    if (
      discontinuidades.length > 0 &&
      (selectedRowIndex === null || selectedRowIndex >= discontinuidades.length)
    ) {
      onSelectRow(Math.max(0, Math.min(discontinuidades.length - 1, selectedRowIndex ?? 0)));
    }
  }, [discontinuidades.length, selectedRowIndex, onSelectRow]);

  const persistedCorridaIdsSig = useMemo(
    () => corridas.map((c) => c.id ?? '').join(','),
    [corridas]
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
      setPhotosByKey({});
      return;
    }
    const serverSource = (serverTaladroName || activeTaladroName).trim();
    const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';
    const controller = new AbortController();
    let cancelled = false;

    const loadPhotos = async () => {
      const normalizedServer: Record<string, EstParentPhotoInfo> = {};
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
          // Modo offline o abortado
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
      setPhotosByKey(merged);
    };

    void loadPhotos();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeTaladroName, serverTaladroName, apiBase, persistedCorridaIdsSig, photoSyncNonce]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return;
      setLeftPaneWidth((prev) => Math.max(252, Math.min(560, prev + e.movementX)));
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
  }, [discontinuidades.length]);

  const handlePatchActiveFields = useCallback(
    (patch: Partial<Discontinuidad>) => {
      if (activeIndex < 0) return;
      onRowPatch(activeIndex, patch);
    },
    [activeIndex, onRowPatch]
  );

  const handleAddAndFocus = useCallback(() => {
    const newIdx = onAddDiscontinuidad({ preset: 'interactive' });
    onSelectRow(newIdx);
    setShowAlertsPopover(false);
    setTimeout(() => {
      const target = document.getElementById('est-station-field-profundidad');
      if (target) {
        target.focus();
        if (target.tagName === 'INPUT') (target as HTMLInputElement).select();
      }
    }, 60);
  }, [onAddDiscontinuidad, onSelectRow]);

  const handleCloneAndFocus = useCallback(() => {
    if (activeIndex < 0) return;
    const newIdx = onInsertDiscontinuidad(activeIndex);
    onSelectRow(newIdx);
    setShowAlertsPopover(false);
  }, [activeIndex, onInsertDiscontinuidad, onSelectRow]);

  const handleDeleteActive = useCallback(() => {
    if (activeIndex < 0) return;
    setAddMenuOpen(false);
    setDataMenuOpen(false);
    setShowAlertsPopover(false);
    setDeleteModalOpen(true);
  }, [activeIndex]);

  const confirmDeleteActive = useCallback(() => {
    if (activeIndex < 0) return;
    onDeleteDiscontinuidad(activeIndex);
    setDeleteModalOpen(false);
    setShowAlertsPopover(false);
  }, [activeIndex, onDeleteDiscontinuidad]);

  useEffect(() => {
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
      } else if (e.altKey && e.key === 'ArrowRight' && activeIndex < discontinuidades.length - 1) {
        e.preventDefault();
        onSelectRow(activeIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, discontinuidades.length, handleAddAndFocus, onSelectRow]);

  const estAlerts = useMemo(
    () => (activeIndex >= 0 ? getEstAlerts(alerts, activeIndex) : []),
    [alerts, activeIndex]
  );

  const { critical: criticalAlerts, warning: warningAlerts, vacio: ssotVacioAlerts } = useMemo(
    () => partitionRunAlerts(estAlerts),
    [estAlerts]
  );

  const emptyFields = useMemo(() => {
    if (!activeDisc) return [];
    const alertedFields = new Set(
      estAlerts.map((al) => extractEstAlertFieldName(al)).filter(Boolean) as string[]
    );
    return EST_CHECK_FIELDS.filter((f) => {
      if (alertedFields.has(f.key)) return false;
      return isEstFieldBlank(activeDisc[f.key]);
    });
  }, [activeDisc, estAlerts]);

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

  const matchedRun = useMemo(
    () => resolveMatchedCorridaForEst(activeDisc, corridas),
    [activeDisc, corridas]
  );

  const parentPhotoKey = matchedRun
    ? getRunPhotoLookupKey(matchedRun.corrida, matchedRun.index)
    : null;
  const parentPhotoInfo = parentPhotoKey ? photosByKey[parentPhotoKey] : undefined;

  const estLabel = activeIndex >= 0 ? `Estructura #${activeIndex + 1}` : 'Sin estructura';

  const geotecnicoSuggestions = useMemo(() => {
    const set = new Set<string>();
    if (activeTaladroGeologo && activeTaladroGeologo.trim()) {
      set.add(activeTaladroGeologo.trim().toUpperCase());
    }
    discontinuidades.forEach((d) => {
      const g = String(d.geotecnico || '').trim().toUpperCase();
      if (g && g !== '-1') set.add(g);
    });
    return Array.from(set);
  }, [discontinuidades, activeTaladroGeologo]);

  const defaultGeotecnico = useMemo(
    () => getDefaultGeotecnicoForNewEst(discontinuidades, activeTaladroGeologo),
    [discontinuidades, activeTaladroGeologo]
  );

  const focusStationField = (fieldName: string | null) => {
    if (!fieldName) return;
    const el = document.getElementById(`est-station-field-${fieldName}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      el.focus({ preventScroll: true });
      if (el.tagName === 'INPUT') (el as HTMLInputElement).select();
    }
    setShowAlertsPopover(false);
  };

  const handleSelectCorridaInColumn = (runIdx: number) => {
    const c = corridas[runIdx];
    if (!c) return;
    const deNum = Number(c.de);
    const aNum = Number(c.a);
    const hitIdx = discontinuidades.findIndex((d) => {
      const dNum = Number(d.profundidad);
      return (
        Number.isFinite(dNum) &&
        Number.isFinite(deNum) &&
        Number.isFinite(aNum) &&
        dNum >= deNum - 1e-4 &&
        dNum <= aNum + 1e-4
      );
    });
    if (hitIdx >= 0) {
      onSelectRow(hitIdx);
    } else if (onOpenRunInLgg) {
      onOpenRunInLgg(runIdx);
    }
  };

  if (discontinuidades.length === 0 || !activeDisc) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 rounded-2xl border border-dashed border-navy-700 bg-navy-900/35 text-center space-y-4">
        <div className="p-3 rounded-2xl bg-indigo-500/15 text-indigo-400">
          <Share2 size={28} />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="text-base font-black text-slate-100">
            Sondaje {activeTaladroName} sin estructuras registradas
          </h3>
          <p className="text-xs text-slate-400">
            Registra la primera discontinuidad orientada vinculada a las corridas LGG o importa una planilla LG EST existente.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleAddAndFocus}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md cursor-pointer"
          >
            <Plus size={15} />
            <span>Registrar primera estructura</span>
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

  const depthBadgeText =
    String(activeDisc.profundidad ?? '').trim() === '-1'
      ? 'S/I (-1)'
      : `${formatDepth2(activeDisc.profundidad)} m`;

  return (
    <div className="lgg-station-canvas flex-1 flex flex-col min-h-0 gap-2.5 rounded-2xl border p-2 sm:p-2.5 overflow-hidden">
      {/* Barra superior de navegación, estado y acciones de discontinuidad */}
      <header
        aria-label="Controles de estructura"
        className="relative z-40 shrink-0 glass-panel chrome-dark rounded-2xl border border-navy-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-md"
      >
        {/* Bloque 1: Lista + Navegador protagonista + Retorno LGG + QA/QC */}
        <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Navegación de estructuras">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lgg-btn-cyan inline-flex items-center gap-2 h-9 px-2.5 rounded-lg border text-xs font-black transition-colors cursor-pointer shrink-0"
            title="Abrir lista completa de estructuras"
          >
            <List size={15} className="shrink-0" />
            <span>Estructuras</span>
            <span className="lgg-btn-tag px-1.5 py-0.5 rounded border text-xs font-mono font-black tabular-nums">
              {discontinuidades.length}
            </span>
          </button>

          <div
            role="group"
            aria-label="Selector de estructura"
            className="lgg-run-hero inline-flex items-center h-9 rounded-xl border overflow-hidden shadow-sm max-w-full"
          >
            <button
              type="button"
              onClick={() => onSelectRow(0)}
              disabled={activeIndex <= 0}
              title="Primera estructura"
              aria-label="Primera estructura"
              className="w-8 h-full inline-flex items-center justify-center text-slate-300 hover:bg-navy-800/75 hover:text-slate-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-r border-navy-800 shrink-0"
            >
              <ChevronsLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => onSelectRow(Math.max(0, activeIndex - 1))}
              disabled={activeIndex <= 0}
              title="Estructura anterior"
              aria-label="Estructura anterior"
              className="w-8 h-full inline-flex items-center justify-center text-slate-200 hover:bg-navy-800/75 hover:text-slate-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-r border-navy-800 shrink-0"
            >
              <ChevronLeft size={15} />
            </button>

            <div className="w-[100px] sm:w-[296px] h-full px-3 inline-flex items-center justify-center sm:justify-between gap-2 tabular-nums whitespace-nowrap overflow-hidden shrink-0">
              <div className="inline-flex items-baseline gap-1 shrink-0">
                <span className="hidden sm:inline text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Est.
                </span>
                <span className="text-sm font-black text-slate-100 tracking-tight">
                  #{activeIndex + 1}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  /{discontinuidades.length}
                </span>
              </div>
              <span className="lgg-run-depth-tag hidden sm:inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-mono font-black shrink-0">
                {activeDisc.tipo_estructura ? `${activeDisc.tipo_estructura} · ` : ''}
                {depthBadgeText}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSelectRow(Math.min(discontinuidades.length - 1, activeIndex + 1))}
              disabled={activeIndex >= discontinuidades.length - 1}
              title="Siguiente estructura"
              aria-label="Siguiente estructura"
              className="w-8 h-full inline-flex items-center justify-center text-slate-200 hover:bg-navy-800/75 hover:text-slate-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-l border-navy-800 shrink-0"
            >
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => onSelectRow(discontinuidades.length - 1)}
              disabled={activeIndex >= discontinuidades.length - 1}
              title="Última estructura"
              aria-label="Última estructura"
              className="w-8 h-full inline-flex items-center justify-center text-slate-300 hover:bg-navy-800/75 hover:text-slate-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-l border-navy-800 shrink-0"
            >
              <ChevronsRight size={15} />
            </button>
          </div>

          {returnToLggContext && onReturnToLgg && (
            <div className="inline-flex items-center h-9 rounded-lg border border-cyan-500/40 bg-cyan-500/10 overflow-hidden">
              <button
                type="button"
                onClick={onReturnToLgg}
                className="inline-flex items-center gap-1.5 h-full px-2.5 text-xs font-bold text-cyan-400 hover:bg-cyan-500/20 transition-colors cursor-pointer"
                title={`Volver a ${returnToLggContext.corridaLabel} en LGG`}
              >
                <ArrowLeft size={13} />
                <span className="hidden md:inline">Volver a {returnToLggContext.corridaLabel}</span>
              </button>
              {onDismissReturnToLgg && (
                <button
                  type="button"
                  onClick={onDismissReturnToLgg}
                  aria-label="Ocultar botón de retorno a LGG"
                  className="px-1.5 h-full border-l border-cyan-500/30 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          {hasObservations && (
            <div ref={alertsMenuRef} className="relative shrink-0">
              <div
                role="group"
                aria-label={`Observaciones QA/QC: ${criticalCount} críticas, ${vacioCount} vacíos, ${warningCount} advertencias`}
                className="inline-flex items-center h-9 rounded-lg border border-navy-700 overflow-hidden shadow-xs"
              >
                {(() => {
                  const ordered = [
                    {
                      key: 'CRITICA' as const,
                      count: criticalCount,
                      predLabel: criticalCount === 1 ? 'Crítica' : 'Críticas',
                      title: `${criticalCount} alerta(s) crítica(s). Clic para revisar`,
                      cls: 'lgg-btn-rose',
                      icon: AlertOctagon,
                    },
                    {
                      key: 'VACIO' as const,
                      count: vacioCount,
                      predLabel: vacioCount === 1 ? 'Vacío' : 'Vacíos',
                      title: `${vacioCount} campo(s) vacío(s). Clic para completar`,
                      cls: 'lgg-btn-violet',
                      icon: CircleSlash,
                    },
                    {
                      key: 'ADVERTENCIA' as const,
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
                <div className="lgg-popover-in lgg-dropdown-surface absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-80 max-w-[92vw] z-50 rounded-xl border p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 border-b border-navy-800 pb-2">
                    <p className="text-xs font-black text-slate-200">
                      Observaciones en {estLabel}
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

                  <div className="flex flex-wrap items-center gap-1.5">
                    {criticalCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAlertSeverityFilter((p) => (p === 'CRITICA' ? 'ALL' : 'CRITICA'))
                        }
                        aria-pressed={activeAlertFilter === 'CRITICA'}
                        className={`lgg-btn-rose px-2 py-0.5 rounded-md border text-xs font-bold cursor-pointer transition-all ${
                          activeAlertFilter === 'CRITICA'
                            ? 'ring-2 ring-rose-400'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {criticalCount} Crít.
                      </button>
                    )}
                    {warningCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAlertSeverityFilter((p) =>
                            p === 'ADVERTENCIA' ? 'ALL' : 'ADVERTENCIA'
                          )
                        }
                        aria-pressed={activeAlertFilter === 'ADVERTENCIA'}
                        className={`lgg-btn-amber px-2 py-0.5 rounded-md border text-xs font-bold cursor-pointer transition-all ${
                          activeAlertFilter === 'ADVERTENCIA'
                            ? 'ring-2 ring-amber-400'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {warningCount} Adv.
                      </button>
                    )}
                    {vacioCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAlertSeverityFilter((p) => (p === 'VACIO' ? 'ALL' : 'VACIO'))
                        }
                        aria-pressed={activeAlertFilter === 'VACIO'}
                        className={`lgg-btn-violet px-2 py-0.5 rounded-md border text-xs font-bold cursor-pointer transition-all ${
                          activeAlertFilter === 'VACIO'
                            ? 'ring-2 ring-violet-400'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {vacioCount} Vacío
                      </button>
                    )}
                  </div>

                  <ul className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                    {(activeAlertFilter === 'ALL' || activeAlertFilter === 'CRITICA') &&
                      criticalAlerts.map((al, i) => (
                        <li key={`c-${i}`}>
                          <button
                            type="button"
                            onClick={() => focusStationField(extractEstAlertFieldName(al))}
                            className="lgg-menu-item w-full text-left p-2 rounded-lg border border-red-500/35 bg-red-500/10 text-xs transition-colors cursor-pointer"
                          >
                            <span className="font-bold block text-red-500">Alerta crítica</span>
                            <span className="text-slate-200">{al.message}</span>
                          </button>
                        </li>
                      ))}

                    {(activeAlertFilter === 'ALL' || activeAlertFilter === 'VACIO') &&
                      ssotVacioAlerts.map((al, i) => (
                        <li key={`sv-${i}`}>
                          <button
                            type="button"
                            onClick={() => focusStationField(extractEstAlertFieldName(al))}
                            className="lgg-menu-item w-full text-left p-2 rounded-lg border border-violet-500/35 bg-violet-500/10 text-xs transition-colors cursor-pointer"
                          >
                            <span className="font-bold block text-violet-400">Campo vacío</span>
                            <span className="text-slate-200">{al.message}</span>
                          </button>
                        </li>
                      ))}

                    {(activeAlertFilter === 'ALL' || activeAlertFilter === 'VACIO') &&
                      emptyFields.map((f) => (
                        <li key={`ev-${f.key}`}>
                          <button
                            type="button"
                            onClick={() => focusStationField(f.key)}
                            className="lgg-menu-item w-full text-left p-2 rounded-lg border border-violet-500/35 bg-violet-500/10 text-xs transition-colors cursor-pointer"
                          >
                            <span className="font-bold block text-violet-400">Campo vacío</span>
                            <span className="text-slate-200">Falta completar {f.label}</span>
                          </button>
                        </li>
                      ))}

                    {(activeAlertFilter === 'ALL' || activeAlertFilter === 'ADVERTENCIA') &&
                      warningAlerts.map((al, i) => (
                        <li key={`w-${i}`}>
                          <button
                            type="button"
                            onClick={() => focusStationField(extractEstAlertFieldName(al))}
                            className="lgg-menu-item w-full text-left p-2 rounded-lg border border-amber-500/35 bg-amber-500/10 text-xs transition-colors cursor-pointer"
                          >
                            <span className="font-bold block text-amber-400">Advertencia</span>
                            <span className="text-slate-200">{al.message}</span>
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bloque 2: Siguiente estructura + Eliminar + Datos + Vista Tabla */}
        <div className="flex flex-wrap items-center gap-2">
          <div ref={addMenuRef} className="relative inline-flex items-stretch h-9 rounded-lg">
            <button
              type="button"
              onClick={handleAddAndFocus}
              className="lgg-btn-emerald inline-flex items-center gap-1.5 px-3 rounded-l-lg border border-r-0 text-xs font-black transition-colors cursor-pointer"
              title="Agregar nueva estructura al final (F2)"
            >
              <Plus size={14} />
              <span>Siguiente estructura</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDataMenuOpen(false);
                setAddMenuOpen((v) => !v);
              }}
              aria-expanded={addMenuOpen}
              aria-haspopup="menu"
              aria-label="Opciones de nueva estructura"
              title="Más opciones de creación"
              className="lgg-btn-emerald inline-flex items-center justify-center px-2 rounded-r-lg border transition-colors cursor-pointer"
            >
              <ChevronDown size={14} />
            </button>

            {addMenuOpen && (
              <div
                role="menu"
                className="lgg-popover-in lgg-dropdown-surface absolute right-0 top-full mt-1.5 w-60 z-50 rounded-xl border p-1.5 space-y-1"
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
                  <span>Duplicar estructura</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleDeleteActive}
            aria-label="Eliminar estructura"
            title="Eliminar la estructura actual"
            className="lgg-btn-rose inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-black transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
            <span>Eliminar</span>
          </button>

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
                className="lgg-popover-in lgg-dropdown-surface absolute right-0 top-full mt-1.5 w-56 z-50 rounded-xl border p-1.5 space-y-1"
              >
                <span className="px-2.5 pt-1 pb-0.5 block text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Excel LG EST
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
            <button
              type="button"
              onClick={() => {
                setAddMenuOpen(false);
                setDataMenuOpen(false);
                setShowAlertsPopover(false);
                setSwitchTableModalOpen(true);
              }}
              className="lgg-btn-amber inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border-2 text-xs font-black transition-colors cursor-pointer shadow-xs"
              title="Cambiar a la vista de tabla completa y análisis QA/QC"
            >
              <Table2 size={14} />
              <span>Vista Tabla</span>
            </button>
          )}
        </div>
      </header>

      {/* Selector de vista en móvil / tablet */}
      <div className="flex lg:hidden items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('form')}
          className={`flex-1 py-1.5 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
            mobilePane === 'form' ? 'bg-[#0284c7] text-white border-[#38bdf8]' : 'lgg-toggle-idle'
          }`}
        >
          Registro (1–5)
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('core')}
          className={`flex-1 py-1.5 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
            mobilePane === 'core' ? 'bg-[#0284c7] text-white border-[#38bdf8]' : 'lgg-toggle-idle'
          }`}
        >
          Sondaje ({discontinuidades.length})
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
          Corrida + Foto
        </button>
      </div>

      {/* Split-Pane Principal: Izquierda [Sondaje + Corrida/Foto] | Derecha [1 columna 1->5] */}
      <div className="relative z-0 flex-1 flex min-h-0 gap-2 lg:gap-0 overflow-hidden">
        <aside
          ref={leftContainerRef}
          aria-label="Sondaje, corrida LGG asociada y fotografía de caja"
          style={{ '--lgg-left-pane': `${leftPaneWidth}px` } as CSSProperties}
          className={`${
            mobilePane === 'form' ? 'hidden lg:flex' : 'flex w-full'
          } lgg-station-pane lg:w-[276px] xl:w-[var(--lgg-left-pane)] glass-panel rounded-2xl border border-navy-800 bg-navy-950/25 p-2.5 flex-col gap-2.5 shrink-0 min-h-0 overflow-hidden`}
        >
          {leftContainerWidth < 396 && (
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
                title="Corrida LGG asociada y fotografía de caja"
                className={`py-1.5 px-2 rounded-lg border text-xs font-bold whitespace-nowrap truncate cursor-pointer transition-colors ${
                  leftNarrowTab === 'attach' ? 'lgg-btn-cyan' : 'lgg-toggle-idle'
                }`}
              >
                Corrida + Foto
              </button>
            </div>
          )}

          <div
            className={`flex-1 min-h-0 min-w-0 ${
              leftContainerWidth >= 396
                ? 'grid grid-cols-1 lg:grid-cols-[176px_minmax(0,1fr)] gap-2.5'
                : 'flex flex-col gap-2.5'
            }`}
          >
            <div
              className={`min-h-0 flex-1 h-full flex-col ${
                mobilePane === 'core'
                  ? 'flex'
                  : mobilePane === 'attach'
                    ? 'hidden lg:flex'
                    : leftContainerWidth >= 396 || leftNarrowTab === 'core'
                      ? 'flex'
                      : 'hidden'
              }`}
            >
              <BoreholeCoreColumn
                corridas={corridas}
                discontinuidades={discontinuidades}
                selectedIndex={matchedRun ? matchedRun.index : 0}
                selectedDiscIndex={activeIndex}
                focusMode="structure"
                onSelectCorrida={handleSelectCorridaInColumn}
                onSelectDiscontinuidad={(discIdx) => onSelectRow(discIdx)}
                alerts={alerts}
                sondajeName={activeTaladroName}
                proyecto={activeTaladroProyecto}
                profFinalEoh={profFinalEoh}
                waterTableM={waterTableM}
                darkMode={darkMode}
                onOpenFullscreen={() => setTubeFullscreenOpen(true)}
              />
            </div>

            <div
              className={`min-w-0 min-h-0 flex-1 h-full flex-col gap-2.5 overflow-y-auto pr-0.5 ${
                mobilePane === 'attach'
                  ? 'flex'
                  : mobilePane === 'core'
                    ? 'hidden lg:flex'
                    : leftContainerWidth >= 396 || leftNarrowTab === 'attach'
                      ? 'flex'
                      : 'hidden'
              }`}
            >
              <EstParentPhotoCard
                sondajeName={activeTaladroName}
                proyecto={activeTaladroProyecto}
                matchedRun={matchedRun}
                discontinuidades={discontinuidades}
                selectedDiscIndex={activeIndex}
                photoInfo={parentPhotoInfo}
                apiBase={apiBase}
                darkMode={darkMode}
                onOpenRunInLgg={onOpenRunInLgg}
                onSelectDiscontinuidad={(discIdx) => onSelectRow(discIdx)}
              />
            </div>
          </div>
        </aside>

        {/* Divisor arrastrable */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar panel izquierdo"
          onMouseDown={(e) => {
            e.preventDefault();
            isResizingRef.current = true;
          }}
          className="hidden xl:flex items-center justify-center w-2.5 shrink-0 cursor-col-resize group select-none"
          title="Arrastra para ampliar o compactar el panel del sondaje"
        >
          <span className="w-1 h-12 rounded-full bg-navy-700/70 group-hover:bg-cyan-500 transition-colors" />
        </div>

        {/* Panel Derecho: 1 columna limpia de tarjetas (1 -> 5) */}
        <main
          aria-label="Formulario interactivo de discontinuidad LG EST"
          className={`${
            mobilePane === 'form' ? 'flex' : 'hidden lg:flex'
          } flex-1 min-w-0 min-h-0 overflow-y-auto pr-0.5 sm:pr-1`}
        >
          <div className="w-full space-y-3 pb-4">
            <EstDepthLinkSection
              disc={activeDisc}
              corridas={corridas}
              matchedRun={matchedRun}
              proyecto={activeTaladroProyecto}
              estAlerts={estAlerts}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
              onPatchFields={handlePatchActiveFields}
              onOpenRunInLgg={onOpenRunInLgg}
            />

            <EstTypeStrengthSection
              disc={activeDisc}
              matchedRun={matchedRun?.corrida}
              estAlerts={estAlerts}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
              onPatchFields={handlePatchActiveFields}
            />

            <EstOrientationSection
              disc={activeDisc}
              matchedRun={matchedRun?.corrida}
              estAlerts={estAlerts}
              darkMode={darkMode}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
            />

            <EstJointSection
              disc={activeDisc}
              matchedRun={matchedRun?.corrida}
              estAlerts={estAlerts}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
              onPatchFields={handlePatchActiveFields}
            />

            <EstConditionNotesSection
              disc={activeDisc}
              estAlerts={estAlerts}
              geotecnicoSuggestions={geotecnicoSuggestions}
              defaultGeotecnico={defaultGeotecnico}
              apiBase={apiBase}
              onChangeField={(field, val) => onCellChange(activeIndex, field, val)}
            />
          </div>
        </main>
      </div>

      <EstListDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        discontinuidades={discontinuidades}
        selectedIndex={activeIndex}
        onSelect={(idx) => onSelectRow(idx)}
        alerts={alerts}
        proyecto={activeTaladroProyecto}
      />

      <FullscreenModal
        isOpen={tubeFullscreenOpen}
        onClose={() => setTubeFullscreenOpen(false)}
        title={`Sondaje ${activeTaladroName}`}
        subtitle={`${estLabel} · ${depthBadgeText} · ${activeTaladroProyecto || 'Sin proyecto'}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,0.72fr)_minmax(0,1.58fr)] gap-4 items-stretch lg:h-[calc(92vh-9.5rem)] lg:min-h-[480px]">
          <div className="h-[440px] lg:h-full min-h-0 overflow-hidden">
            <BoreholeCoreColumn
              corridas={corridas}
              discontinuidades={discontinuidades}
              selectedIndex={matchedRun ? matchedRun.index : 0}
              selectedDiscIndex={activeIndex}
              focusMode="structure"
              onSelectCorrida={handleSelectCorridaInColumn}
              onSelectDiscontinuidad={(discIdx) => onSelectRow(discIdx)}
              alerts={alerts}
              sondajeName={activeTaladroName}
              proyecto={activeTaladroProyecto}
              profFinalEoh={profFinalEoh}
              waterTableM={waterTableM}
              darkMode={darkMode}
              large
              initialLevel="SEGMENT"
            />
          </div>

          <div className="min-h-0 min-w-0 lg:h-full lg:overflow-y-auto pr-0.5 flex flex-col justify-start">
            <EstParentPhotoCard
              sondajeName={activeTaladroName}
              proyecto={activeTaladroProyecto}
              matchedRun={matchedRun}
              discontinuidades={discontinuidades}
              selectedDiscIndex={activeIndex}
              photoInfo={parentPhotoInfo}
              apiBase={apiBase}
              darkMode={darkMode}
              layout="fullscreen-grid"
              telemetrySlot={
                <EstTelemetryCard
                  disc={activeDisc}
                  estIndex={activeIndex}
                  matchedRun={matchedRun}
                  criticalCount={criticalCount}
                  vacioCount={vacioCount}
                  warningCount={warningCount}
                  proyecto={activeTaladroProyecto}
                  darkMode={darkMode}
                  variant="panel"
                  className="h-full"
                />
              }
              onOpenRunInLgg={
                onOpenRunInLgg
                  ? (idx) => {
                      setTubeFullscreenOpen(false);
                      onOpenRunInLgg(idx);
                    }
                  : undefined
              }
              onSelectDiscontinuidad={(discIdx) => onSelectRow(discIdx)}
            />
          </div>
        </div>
      </FullscreenModal>

      {deleteModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="est-delete-row-title"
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
                    <h3 id="est-delete-row-title" className="text-sm font-black text-slate-100">
                      ¿Eliminar {estLabel}?
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Profundidad {depthBadgeText}
                      {activeDisc.tipo_estructura ? ` · ${activeDisc.tipo_estructura}` : ''}
                      {activeDisc.lito1 ? ` · ${activeDisc.lito1}` : ''}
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
                  Se quitará esta discontinuidad del registro en edición. Podrás revertirlo con &quot;Descartar Cambios&quot; antes de guardar en la base de datos.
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
                  <span>Sí, eliminar estructura</span>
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
            aria-labelledby="est-switch-table-title"
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setSwitchTableModalOpen(false)}
          >
            <div
              className="lgg-modal-in lgg-dropdown-surface w-full max-w-md rounded-2xl border p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400 shrink-0">
                    <Table2 size={20} />
                  </span>
                  <div>
                    <h3 id="est-switch-table-title" className="text-sm font-black text-slate-100">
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
                  Todos los cambios realizados en las estructuras y sus propiedades se mantendrán intactos; no perderás ninguna edición al cambiar de vista.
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
