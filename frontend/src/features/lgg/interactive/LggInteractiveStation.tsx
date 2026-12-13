import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Download,
  List,
  Plus,
  Trash2,
  Upload,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Layers,
  UserCheck,
  Table2,
} from 'lucide-react';
import type { Corrida, CorridaEnriquecida } from '../useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import type { ValidationAlert } from '../../../types/validation';
import { getFieldSpec, sanitizeTextTyping } from '../../../utils/numericCell';
import { FullscreenModal } from '../../../components/ui/FullscreenModal';
import BoreholeCoreColumn from './BoreholeCoreColumn';
import RunPhotoCard from './RunPhotoCard';
import RunListDrawer from './RunListDrawer';
import RunStructuresPanel from './RunStructuresPanel';
import RunMetricSection from './RunMetricSection';
import RunLithologySection from './RunLithologySection';
import RunStructureSection from './RunStructureSection';
import RunConditionRmrSection from './RunConditionRmrSection';
import {
  extractLggAlertFieldName,
  getRunAlerts,
  getRunPhotoKey,
  getRunStructuralMatches,
  isBlockingSeverity,
  type RunPhotoInfo,
} from './interactiveHelpers';

interface LggInteractiveStationProps {
  corridas: CorridaEnriquecida[];
  rawCorridas: Corrida[];
  discontinuidades: Discontinuidad[];
  alerts: ValidationAlert[];
  selectedRowIndex: number | null;
  onSelectRow: (index: number) => void;
  onCellChange: (index: number, field: keyof Corrida, value: any) => void;
  onAddCorrida: () => number;
  onInsertCorrida: (index: number) => number;
  onDeleteCorrida: (index: number) => void;
  waterTableM: number;
  darkMode?: boolean;
  activeTaladroName: string;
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
  corridas,
  rawCorridas,
  discontinuidades,
  alerts,
  selectedRowIndex,
  onSelectRow,
  onCellChange,
  onAddCorrida,
  onInsertCorrida,
  onDeleteCorrida,
  waterTableM,
  darkMode = true,
  activeTaladroName,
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
  const [mobilePane, setMobilePane] = useState<'form' | 'tube'>('form');
  const [leftPaneWidth, setLeftPaneWidth] = useState(268);
  const [showAlertsPopover, setShowAlertsPopover] = useState(false);
  const [photosByKey, setPhotosByKey] = useState<Record<string, RunPhotoInfo>>({});
  const [highlightedDiscIdx, setHighlightedDiscIdx] = useState<number | null>(null);
  const isResizingRef = useRef(false);

  const activeIndex = useMemo(() => {
    if (corridas.length === 0) return -1;
    if (selectedRowIndex === null || selectedRowIndex < 0) return 0;
    if (selectedRowIndex >= corridas.length) return corridas.length - 1;
    return selectedRowIndex;
  }, [corridas.length, selectedRowIndex]);

  const activeCorrida = activeIndex >= 0 ? corridas[activeIndex] : null;
  const prevCorrida = activeIndex > 0 ? rawCorridas[activeIndex - 1] : null;

  // Sincroniza selección inicial cuando hay corridas pero selectedRowIndex era null
  useEffect(() => {
    if (corridas.length > 0 && (selectedRowIndex === null || selectedRowIndex >= corridas.length)) {
      onSelectRow(Math.max(0, Math.min(corridas.length - 1, selectedRowIndex ?? 0)));
    }
  }, [corridas.length, selectedRowIndex, onSelectRow]);

  // Recargar mapa de fotos del sondaje desde el backend (tras cambio de sondaje o guardado de IDs)
  const persistedIdsSignature = useMemo(
    () => rawCorridas.map((c) => c.id ?? '').join(','),
    [rawCorridas]
  );

  useEffect(() => {
    if (!activeTaladroName) {
      setPhotosByKey({});
      return;
    }
    const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';
    const controller = new AbortController();
    fetch(`${cleanBase}/api/lgg-photos/${encodeURIComponent(activeTaladroName)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.photos && typeof data.photos === 'object') {
          const normalized: Record<string, RunPhotoInfo> = {};
          for (const [k, v] of Object.entries(data.photos as Record<string, any>)) {
            if (v && typeof v.url === 'string') {
              normalized[k] = {
                url: v.url.startsWith('http') ? v.url : `${cleanBase}${v.url}`,
                caption: String(v.caption || ''),
              };
            }
          }
          setPhotosByKey(normalized);
        }
      })
      .catch(() => {
        // Silencioso en modo offline o abortado
      });
    return () => controller.abort();
  }, [activeTaladroName, apiBase, persistedIdsSignature]);

  // Redimensionado con mouse del panel divisor
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return;
      setLeftPaneWidth((prev) => Math.max(236, Math.min(380, prev + e.movementX)));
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
    const label = `Corrida #${activeIndex + 1}`;
    if (!window.confirm(`¿Eliminar ${label} (${activeCorrida?.de ?? '—'} – ${activeCorrida?.a ?? '—'} m)?`)) {
      return;
    }
    const nextTarget = Math.max(0, activeIndex - 1);
    onDeleteCorrida(activeIndex);
    onSelectRow(nextTarget);
    setShowAlertsPopover(false);
  }, [activeIndex, activeCorrida, onDeleteCorrida, onSelectRow]);

  // Atajos de teclado seguros (no interfieren cuando el usuario escribe)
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
      } else if (e.altKey && e.key === 'ArrowRight' && activeIndex < corridas.length - 1) {
        e.preventDefault();
        onSelectRow(activeIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, corridas.length, handleAddAndFocus, onSelectRow]);

  const runAlerts = useMemo(
    () => (activeIndex >= 0 ? getRunAlerts(alerts, activeIndex) : []),
    [alerts, activeIndex]
  );
  const blockingCount = runAlerts.filter((a) => isBlockingSeverity(a.type)).length;
  const warningCount = runAlerts.length - blockingCount;

  const structuralMatches = useMemo(
    () => getRunStructuralMatches(activeCorrida, discontinuidades),
    [activeCorrida, discontinuidades]
  );

  const runPhotoKey = getRunPhotoKey(activeCorrida, activeIndex);
  const geoSpec = useMemo(() => getFieldSpec('lgg', 'geologo'), []);
  const runLabel = activeIndex >= 0 ? `Corrida #${activeIndex + 1}` : 'Sin corrida';

  const handlePhotoUpdated = (key: string, info: RunPhotoInfo | null) => {
    setPhotosByKey((prev) => {
      const next = { ...prev };
      if (info) next[key] = info;
      else delete next[key];
      return next;
    });
  };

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

  const perRunGeologo = String(activeCorrida.geologo ?? '').trim();

  return (
    <div className="flex-1 flex flex-col min-h-0 gap-2.5 overflow-hidden">
      {/* Barra superior de navegación y acciones de corrida */}
      <div className="shrink-0 glass-panel rounded-xl border border-navy-800/90 bg-navy-900/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
        {/* Navegación: Lista separada del grupo secuencial Primera / Anterior / Posición / Siguiente / Última */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-navy-700 bg-navy-950/80 hover:border-cyan-500/50 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
            title="Ver lista completa de corridas"
          >
            <List size={14} className="text-cyan-400" />
            <span>Lista ({corridas.length})</span>
          </button>

          <div className="h-5 w-px bg-navy-700/80 hidden sm:block" aria-hidden="true" />

          <div
            role="group"
            aria-label="Navegación entre corridas"
            className="inline-flex items-center h-8 rounded-lg border border-navy-700 bg-navy-950/85 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => onSelectRow(0)}
              disabled={activeIndex <= 0}
              aria-label="Primera corrida"
              title="Ir a la primera corrida"
              className="inline-flex items-center gap-1 h-full px-2.5 text-xs font-bold text-slate-300 hover:bg-navy-800 hover:text-cyan-400 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-r border-navy-800"
            >
              <ChevronsLeft size={14} />
              <span className="hidden xl:inline">Primera</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectRow(Math.max(0, activeIndex - 1))}
              disabled={activeIndex <= 0}
              aria-label="Corrida anterior"
              title="Corrida anterior"
              className="inline-flex items-center justify-center h-full px-2 text-slate-200 hover:bg-navy-800 hover:text-cyan-400 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>

            <div className="h-full px-3 inline-flex items-center gap-2 bg-navy-900/75 border-x border-navy-800 text-xs tabular-nums whitespace-nowrap">
              <span className="font-black text-slate-100">
                {runLabel} / {corridas.length}
              </span>
              <span className="hidden sm:inline text-slate-400 font-semibold">
                {activeCorrida.de ?? '—'}–{String(activeCorrida.a ?? '').trim() !== '' ? `${activeCorrida.a} m` : 'Pend.'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSelectRow(Math.min(corridas.length - 1, activeIndex + 1))}
              disabled={activeIndex >= corridas.length - 1}
              aria-label="Corrida siguiente"
              title="Corrida siguiente"
              className="inline-flex items-center justify-center h-full px-2 text-slate-200 hover:bg-navy-800 hover:text-cyan-400 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer border-r border-navy-800"
            >
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              onClick={() => onSelectRow(corridas.length - 1)}
              disabled={activeIndex === corridas.length - 1}
              aria-label="Última corrida"
              title="Ir a la última corrida"
              className="inline-flex items-center gap-1 h-full px-2.5 text-xs font-bold text-slate-300 hover:bg-navy-800 hover:text-cyan-400 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <span className="hidden xl:inline">Última</span>
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>

        {/* Estado QA/QC de la corrida activa + campo Geólogo independiente */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-navy-700 bg-navy-950/80 px-2.5 focus-within:border-cyan-500/60 transition-colors">
            <UserCheck size={13} className="text-cyan-400 shrink-0" />
            <label htmlFor="lgg-station-field-geologo" className="text-xs font-bold text-slate-400">
              Geólogo:
            </label>
            <input
              id="lgg-station-field-geologo"
              type="text"
              value={perRunGeologo}
              onChange={(e) => {
                const res = sanitizeTextTyping(e.target.value, geoSpec);
                if (res.accepted) onCellChange(activeIndex, 'geologo', res.value);
              }}
              placeholder={activeTaladroGeologo || 'Iniciales...'}
              maxLength={25}
              className="w-24 bg-transparent text-xs font-black text-slate-100 placeholder-slate-500 focus:outline-none uppercase"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAlertsPopover((v) => !v)}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                blockingCount > 0
                  ? 'border-red-500/50 bg-red-500/15 text-red-400'
                  : warningCount > 0
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-400'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {blockingCount > 0 ? (
                <AlertOctagon size={13} />
              ) : warningCount > 0 ? (
                <AlertTriangle size={13} />
              ) : (
                <CheckCircle2 size={13} />
              )}
              <span>
                {blockingCount > 0
                  ? `${blockingCount} alerta(s)`
                  : warningCount > 0
                    ? `${warningCount} adv.`
                    : 'Corrida válida'}
              </span>
            </button>

            {showAlertsPopover && runAlerts.length > 0 && (
              <div className="lgg-popover-in absolute right-0 mt-1.5 w-80 max-w-[90vw] z-40 rounded-xl border border-navy-700 bg-navy-950 p-3 shadow-2xl space-y-1.5">
                <p className="text-xs font-black text-slate-200 border-b border-navy-800 pb-1">
                  Observaciones en {runLabel}
                </p>
                <div className="max-h-56 overflow-y-auto space-y-1">
                  {runAlerts.map((al, i) => {
                    const fName = extractLggAlertFieldName(al);
                    const blocking = isBlockingSeverity(al.type);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => focusStationField(fName)}
                        className={`w-full text-left p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                          blocking
                            ? 'border-red-500/35 bg-red-500/10 text-red-400 hover:bg-red-500/20'
                            : 'border-amber-500/35 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                        }`}
                      >
                        <span className="font-bold uppercase mr-1">{fName || 'Campo'}:</span>
                        <span>{al.message}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Acciones de creación / edición / Excel / cambio de vista */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAddAndFocus}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            title="Agregar nueva corrida continua al final (F2)"
          >
            <Plus size={14} />
            <span>+ Siguiente Corrida</span>
          </button>

          <div className="inline-flex items-center h-8 rounded-lg border border-navy-700 bg-navy-950/80 overflow-hidden">
            <button
              type="button"
              onClick={handleCloneAndFocus}
              className="inline-flex items-center gap-1 h-full px-2.5 text-cyan-400 hover:bg-cyan-500/15 text-xs font-bold transition-colors cursor-pointer border-r border-navy-800"
              title="Clonar valores base después de esta corrida"
            >
              <Copy size={13} />
              <span className="hidden xl:inline">Clonar</span>
            </button>
            <button
              type="button"
              onClick={handleDeleteActive}
              aria-label="Eliminar corrida actual"
              className="inline-flex items-center justify-center h-full px-2.5 text-red-400 hover:bg-red-500/15 text-xs font-bold transition-colors cursor-pointer"
              title="Eliminar corrida actual"
            >
              <Trash2 size={13} />
            </button>
          </div>

          <div className="inline-flex items-center h-8 rounded-lg border border-navy-700 bg-navy-950/80 overflow-hidden">
            <button
              type="button"
              onClick={onImportClick}
              aria-label="Importar Excel"
              className="inline-flex items-center justify-center h-full px-2.5 text-emerald-400 hover:bg-emerald-500/15 text-xs font-bold transition-colors cursor-pointer border-r border-navy-800"
              title="Importar Excel"
            >
              <Upload size={13} />
            </button>
            <button
              type="button"
              onClick={onExportClick}
              aria-label="Exportar Excel"
              className="inline-flex items-center justify-center h-full px-2.5 text-blue-400 hover:bg-blue-500/15 text-xs font-bold transition-colors cursor-pointer"
              title="Exportar Excel"
            >
              <Download size={13} />
            </button>
          </div>

          {onSwitchToTable && (
            <>
              <div className="h-5 w-px bg-navy-700/80 hidden sm:block" aria-hidden="true" />
              <button
                type="button"
                onClick={onSwitchToTable}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-cyan-500/45 bg-cyan-500/12 hover:bg-cyan-500/20 text-cyan-400 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
                title="Cambiar a la vista en tabla y análisis QA/QC"
              >
                <Table2 size={13} />
                <span className="hidden sm:inline">Vista Tabla</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Selector móvil (< lg) entre Formulario y Tubo/Foto */}
      <div className="flex lg:hidden gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('form')}
          className={`flex-1 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
            mobilePane === 'form'
              ? 'bg-cyan-600 text-white border-cyan-500'
              : 'bg-navy-900 border-navy-700 text-slate-300'
          }`}
        >
          Formulario de Corrida
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('tube')}
          className={`flex-1 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
            mobilePane === 'tube'
              ? 'bg-cyan-600 text-white border-cyan-500'
              : 'bg-navy-900 border-navy-700 text-slate-300'
          }`}
        >
          Tubo ({corridas.length}) y Foto
        </button>
      </div>

      {/* Split-Pane Principal */}
      <div className="flex-1 flex min-h-0 gap-2 lg:gap-0 overflow-hidden">
        {/* Columna Izquierda: Tubo Testigo + Estructuras del tramo + Foto de Caja */}
        <div
          style={{ '--lgg-left-pane': `${leftPaneWidth}px` } as CSSProperties}
          className={`${
            mobilePane === 'tube' ? 'flex w-full' : 'hidden lg:flex'
          } lg:w-[var(--lgg-left-pane)] flex-col gap-3 overflow-y-auto pr-1 shrink-0 min-h-0`}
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

          <RunStructuresPanel
            corrida={activeCorrida}
            corridaIndex={activeIndex}
            runLabel={runLabel}
            matches={structuralMatches}
            highlightedDiscIdx={highlightedDiscIdx}
            onOpenInEst={onOpenDiscontinuidadInEst}
            onCreateInEst={onCreateDiscontinuidadInEst}
          />

          <RunPhotoCard
            sondajeName={activeTaladroName}
            runKey={runPhotoKey}
            runLabel={runLabel}
            photoInfo={photosByKey[runPhotoKey]}
            apiBase={apiBase}
            onPhotoUpdated={handlePhotoUpdated}
          />
        </div>

        {/* Separador accesible de paneles en desktop (WCAG 2.5.7 teclado + mouse) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar columna del tubo testigo"
          aria-valuenow={leftPaneWidth}
          aria-valuemin={236}
          aria-valuemax={380}
          tabIndex={0}
          onMouseDown={() => {
            isResizingRef.current = true;
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setLeftPaneWidth((w) => Math.max(236, w - 16));
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              setLeftPaneWidth((w) => Math.min(380, w + 16));
            }
          }}
          className="hidden lg:flex w-3 shrink-0 items-center justify-center cursor-col-resize group focus:outline-none"
        >
          <div className="w-1 h-16 rounded-full bg-navy-800 group-hover:bg-cyan-500 group-focus-visible:bg-cyan-400 transition-colors" />
        </div>

        {/* Panel Derecho: 4 Tarjetas por Dominio */}
        <div
          className={`${
            mobilePane === 'form' ? 'flex-1' : 'hidden lg:block lg:flex-1'
          } min-w-0 overflow-y-auto pl-0 lg:pl-1 pr-1 pb-1`}
        >
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 items-stretch">
            <RunMetricSection
              corrida={activeCorrida}
              prevCorrida={prevCorrida}
              runAlerts={runAlerts}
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
            />

            <RunConditionRmrSection
              corrida={activeCorrida}
              waterTableM={waterTableM}
              runAlerts={runAlerts}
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
        subtitle={`${runLabel} · ${activeCorrida.de ?? '—'} → ${activeCorrida.a ?? '—'} m · ${activeTaladroProyecto || 'Sin proyecto'}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,1.15fr)_1fr] gap-5 items-start">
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

          <div className="space-y-4">
            <div className="rounded-xl border border-navy-800 bg-navy-900/55 p-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
              <div>
                <span className="text-slate-400 block">Corrida</span>
                <strong className="text-slate-100 font-black">#{activeIndex + 1}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Lito 1</span>
                <strong className="text-slate-100 font-black">{activeCorrida.lito1 || '—'}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">RQD</span>
                <strong className="text-cyan-400 font-black">{activeCorrida.rqd_pct}%</strong>
              </div>
              <div>
                <span className="text-slate-400 block">RMR &apos;89</span>
                <strong className="text-emerald-400 font-black">{activeCorrida.rmr89Score}</strong>
              </div>
            </div>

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
              apiBase={apiBase}
              onPhotoUpdated={handlePhotoUpdated}
            />
          </div>
        </div>
      </FullscreenModal>
    </div>
  );
}
