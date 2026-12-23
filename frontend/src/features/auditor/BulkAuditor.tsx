import { useState, useEffect, useRef } from 'react';
import {
  FileSpreadsheet, ShieldCheck, Download,
  Loader2, Info, RefreshCw, Trash2, X, PlusCircle
} from 'lucide-react';
import BulkImportWizard from './BulkImportWizard';
import SectionHeader from '../../components/ui/SectionHeader';
import AuditErrorCard, { type AuditErrorKind } from './components/AuditErrorCard';
import { classifyHttpError, uploadFormDataWithProgress, validateExcelFile } from './auditUpload';

// Subcomponent imports
import AuditHistory from './components/AuditHistory';
import type { AuditHistoryItem } from './components/AuditHistory';
import KpiMetrics from './components/KpiMetrics';
import ConsolidatedDeviations from './components/ConsolidatedDeviations';
import DistributionBreakdown from './components/DistributionBreakdown';
import AnomaliesViewer from './components/AnomaliesViewer';
import AuditYearSelector, { ALL_AUDIT_YEARS, loadInitialAuditYears } from './components/AuditYearSelector';

interface BulkAuditorProps {
  apiBase: string;
  selectedYears?: string[];
  onSelectedYearsChange?: (years: string[]) => void;
}

export default function BulkAuditor({
  apiBase,
  selectedYears: propSelectedYears,
  onSelectedYearsChange
}: BulkAuditorProps) {


  // Lifted state initialized from localStorage for persistence
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'loaded' | 'error'>(() => {
    const saved = localStorage.getItem('geolog_bulk_auditor_status');
    return (saved as any) || 'idle';
  });

  const [message, setMessage] = useState<string>(() => {
    return localStorage.getItem('geolog_bulk_auditor_message') || '';
  });

  const [selectedAuditId, setSelectedAuditId] = useState<string>(() => {
    return localStorage.getItem('geolog_bulk_auditor_audit_id') || '';
  });

  const [uploadedFilename, setUploadedFilename] = useState<string>(() => {
    return localStorage.getItem('geolog_bulk_auditor_filename') || '';
  });

  const [excelReady, setExcelReady] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [errorKind, setErrorKind] = useState<AuditErrorKind | null>(() => {
    return (localStorage.getItem('geolog_bulk_auditor_error_kind') as AuditErrorKind) || null;
  });



  // History and KPIs
  const [history, setHistory] = useState<AuditHistoryItem[]>([]);
  const [kpis, setKpis] = useState<any>(null);

  // Filters & paginated anomalies
  const [incidencias, setIncidencias] = useState<any[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalRecords, setTotalRecords] = useState<number>(0);

  const [filterTipo, setFilterTipo] = useState<string>('');
  const [filterCelda, setFilterCelda] = useState<string>('');
  const [filterCampania, setFilterCampania] = useState<string>('');
  const [filterGeotecnico, setFilterGeotecnico] = useState<string>('');
  const [filterSearch, setFilterSearch] = useState<string>('');

  // Interactive filters
  const [internalYears, setInternalYears] = useState<string[]>(() => loadInitialAuditYears());

  const selectedYears = propSelectedYears !== undefined ? propSelectedYears : internalYears;
  const setSelectedYears = (years: string[]) => {
    if (onSelectedYearsChange) {
      onSelectedYearsChange(years);
    } else {
      setInternalYears(years);
      localStorage.setItem('gema_selected_audit_years', JSON.stringify(years));
    }
  };
  const [selectedObservation, setSelectedObservation] = useState<string | null>(null);
  const [isConsolidatedExpanded, setIsConsolidatedExpanded] = useState<boolean>(false);

  // Background processing states
  const [processingAuditId, setProcessingAuditId] = useState<string>(() => {
    return localStorage.getItem('geolog_bulk_auditor_processing_id') || '';
  });
  const [showProgressToast, setShowProgressToast] = useState<string>('');

  const [loadingTable, setLoadingTable] = useState<boolean>(false);

  const pollingRef = useRef<any>(null);
  const excelPollingRef = useRef<any>(null);
  const excelPollTokenRef = useRef<number>(0);
  const tableAbortRef = useRef<AbortController | null>(null);
  const statusRef = useRef(status);
  const selectedAuditIdRef = useRef(selectedAuditId);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    selectedAuditIdRef.current = selectedAuditId;
  }, [selectedAuditId]);

  // Sync state to localStorage
  useEffect(() => {
    localStorage.setItem('geolog_bulk_auditor_status', status);
  }, [status]);

  useEffect(() => {
    localStorage.setItem('geolog_bulk_auditor_message', message);
  }, [message]);

  useEffect(() => {
    localStorage.setItem('geolog_bulk_auditor_audit_id', selectedAuditId);
  }, [selectedAuditId]);

  useEffect(() => {
    localStorage.setItem('geolog_bulk_auditor_filename', uploadedFilename);
  }, [uploadedFilename]);

  useEffect(() => {
    if (errorKind) {
      localStorage.setItem('geolog_bulk_auditor_error_kind', errorKind);
    } else {
      localStorage.removeItem('geolog_bulk_auditor_error_kind');
    }
  }, [errorKind]);

  useEffect(() => {
    if (processingAuditId) {
      localStorage.setItem('geolog_bulk_auditor_processing_id', processingAuditId);
    } else {
      localStorage.removeItem('geolog_bulk_auditor_processing_id');
    }
  }, [processingAuditId]);

  // Al montar: evitar quedar atrapado en 'uploading' o en 'processing' sin ID
  useEffect(() => {
    fetchHistory();
    if (status === 'uploading' || (status === 'processing' && !processingAuditId)) {
      setStatus('idle');
    }
    return () => {
      stopProcessingPolling();
      stopExcelPolling();
      tableAbortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Polling for background processing status
  useEffect(() => {
    if (processingAuditId) {
      startProcessingPolling(processingAuditId);
    } else {
      stopProcessingPolling();
    }
  }, [processingAuditId]);

  useEffect(() => {
    if (selectedAuditId && (status === 'loaded' || status === 'processing')) {
      checkExcelStatus(selectedAuditId);
    } else {
      stopExcelPolling();
    }
  }, [selectedAuditId, status]);

  // KPIs solo dependen de la revisión y años seleccionados (evita re-descargar el resumen en cada filtro)
  useEffect(() => {
    if (status === 'loaded' && selectedAuditId) {
      fetchKpisOnly(selectedAuditId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAuditId, selectedYears, status]);

  // Tabla paginada depende de todos los filtros (debounce 300ms en búsqueda)
  useEffect(() => {
    if (status !== 'loaded' || !selectedAuditId) return;
    const delay = filterSearch ? 300 : 0;
    const timer = window.setTimeout(() => {
      fetchPaginatedIncidencias(1);
    }, delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAuditId, filterTipo, filterCelda, filterCampania, filterGeotecnico, filterSearch, selectedYears, status]);

  const startProcessingPolling = (auditId: string) => {
    stopProcessingPolling();

    // Poll immediately
    pollResumen(auditId);

    pollingRef.current = setInterval(() => {
      pollResumen(auditId);
    }, 4000);
  };

  const stopProcessingPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  const pollResumen = async (auditId: string) => {
    try {
      // Siempre consultar TODOS al esperar finalización para golpear _compact.json directamente
      const res = await fetch(`${apiBase}/api/logueo/resumen-ligero?audit_id=${auditId}&years=TODOS`);
      if (res.status === 404) {
        setProcessingAuditId('');
        stopProcessingPolling();
        if (selectedAuditIdRef.current === auditId) {
          setSelectedAuditId('');
          setStatus('error');
          setMessage('La revisión ya no existe en el servidor. Vuelve a cargar tu archivo Excel.');
        }
        return;
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        setProcessingAuditId('');
        stopProcessingPolling();
        if (selectedAuditIdRef.current === auditId) {
          setStatus('error');
          setMessage(errBody?.detail || `Error del servidor (HTTP ${res.status}).`);
        }
        return;
      }
      if (res.status === 202) {
        // Still processing
        return;
      }
      const data = await res.json();

      // Check if backend reported an error
      if (data.status === 'error') {
        setProcessingAuditId('');
        stopProcessingPolling();
        setStatus('error');
        setMessage(data.message || data.error_detail || 'Error en la validación.');
        return;
      }

      // Background process finished!
      setProcessingAuditId('');
      stopProcessingPolling();
      fetchHistory(); // refresh history list

      // If user is currently looking at this active load screen, transition to dashboard
      if (statusRef.current === 'processing' && selectedAuditIdRef.current === auditId) {
        setKpis(data);
        setStatus('loaded');
      } else {
        // Show a nice success toast that background import finished
        setShowProgressToast(`¡Revisión completada con éxito! La planilla "${data.nombre_archivo || 'importada'}" ya está disponible.`);
      }
    } catch (e) {
      console.warn("Error consultando resumen en polling:", e);
    }
  };

  // Auto-reset year filter if the loaded audit does not match currently selected years
  useEffect(() => {
    if (kpis) {
      const auditYears: string[] = kpis.available_years && Array.isArray(kpis.available_years) && kpis.available_years.length > 0
        ? kpis.available_years.map(String)
        : (kpis.distribucion_campania && Array.isArray(kpis.distribucion_campania)
            ? kpis.distribucion_campania.map((c: any) => String(c.campania))
            : []);

      if (auditYears.length > 0 && !auditYears.some((y: string) => selectedYears.includes(y))) {
        setSelectedYears(ALL_AUDIT_YEARS);
      }
    }
  }, [kpis]);

  const checkExcelStatus = async (auditId: string) => {
    stopExcelPolling();
    const myToken = ++excelPollTokenRef.current;
    setExcelReady(false);

    const check = async () => {
      if (excelPollTokenRef.current !== myToken) return true;
      try {
        const res = await fetch(`${apiBase}/api/logueo/estado-reporte?audit_id=${auditId}`);
        if (excelPollTokenRef.current !== myToken) return true;
        if (res.ok) {
          const data = await res.json();
          if (data.excel_ready) {
            setExcelReady(true);
            stopExcelPolling();
            return true;
          }
        }
      } catch (e) {
        console.warn("Error consultando estado del reporte Excel:", e);
      }
      return false;
    };

    const isReady = await check();
    if (isReady || excelPollTokenRef.current !== myToken) return;

    excelPollingRef.current = setInterval(async () => {
      if (excelPollTokenRef.current !== myToken) {
        stopExcelPolling();
        return;
      }
      await check();
    }, 4000);
  };

  const stopExcelPolling = () => {
    excelPollTokenRef.current += 1;
    if (excelPollingRef.current) {
      clearInterval(excelPollingRef.current);
      excelPollingRef.current = null;
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${apiBase}/api/logueo/auditorias`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (e) {
      console.error("Error al cargar historial de revisiones:", e);
    }
  };

  const fetchKpisOnly = async (auditId: string) => {
    try {
      const yearParam = selectedYears.length === ALL_AUDIT_YEARS.length
        ? "TODOS"
        : (selectedYears.length > 0 ? selectedYears.join(",") : "NONE");
      const kpiUrl = `${apiBase}/api/logueo/resumen-ligero?audit_id=${auditId}&years=${yearParam}`;

      const resKpi = await fetch(kpiUrl);
      if (resKpi.status === 404) {
        setErrorKind('not_found');
        setStatus('error');
        setSelectedAuditId('');
        setKpis(null);
        setIncidencias([]);
        setMessage('La revisión seleccionada ya no existe en el servidor (probablemente se reinició o se perdieron los archivos).');
        return;
      }
      if (!resKpi.ok) {
        const errBody = await resKpi.json().catch(() => null);
        setErrorKind(classifyHttpError(resKpi.status));
        setStatus('error');
        setKpis(null);
        setIncidencias([]);
        setMessage(errBody?.detail || `No se pudo cargar el resumen de la revisión (HTTP ${resKpi.status}).`);
        return;
      }
      if (resKpi.status === 202) {
        setStatus('processing');
        setProcessingAuditId(auditId);
        return;
      }
      const data = await resKpi.json();
      if (data.status === 'error') {
        setErrorKind('processing');
        setStatus('error');
        setKpis(null);
        setIncidencias([]);
        setMessage(data.message || data.error_detail || 'Error cargando revisión.');
        return;
      }
      setErrorKind(null);
      setKpis(data);
    } catch (e) {
      console.error("Error cargando estadísticas cruzadas:", e);
      setErrorKind('network');
      setStatus('error');
      setKpis(null);
      setIncidencias([]);
      setMessage('No se pudo contactar al servidor. Verifica tu conexión o el estado del servicio.');
    }
  };

  const fetchPaginatedIncidencias = async (currentPage: number) => {
    tableAbortRef.current?.abort();
    const controller = new AbortController();
    tableAbortRef.current = controller;
    setLoadingTable(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('page', String(currentPage));
      queryParams.append('limit', '50');
      if (selectedAuditId) queryParams.append('audit_id', selectedAuditId);
      if (filterTipo) queryParams.append('tipo', filterTipo);
      if (filterCelda) queryParams.append('celda', filterCelda);

      if (selectedYears.length === ALL_AUDIT_YEARS.length) {
        if (filterCampania) queryParams.append('campania', filterCampania);
      } else if (selectedYears.length > 0) {
        queryParams.append('campania', selectedYears.join(","));
      } else {
        queryParams.append('campania', "NONE");
      }

      if (filterGeotecnico) queryParams.append('geotecnico', filterGeotecnico);
      if (filterSearch) queryParams.append('search', filterSearch);

      const res = await fetch(`${apiBase}/api/logueo/incidencias-paginadas?${queryParams.toString()}`, { signal: controller.signal });
      if (res.ok) {
        const data = await res.json();
        setIncidencias(data.data);
        setPage(data.page);
        setTotalPages(data.total_pages);
        setTotalRecords(data.total_records);
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        console.error("Error cargando grilla paginada:", e);
      }
    } finally {
      if (tableAbortRef.current === controller) {
        setLoadingTable(false);
      }
    }
  };

  // Reemplaza los estados de SheetSelectModal por estos:
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);

  // Reemplaza handleFileChange y handleConfirmSheets por esta única función:
  const handleWizardConfirm = async (payload: any) => {
    const filesToCheck: File[] = [payload.files.lgg_est, payload.files.collar, payload.files.survey].filter(Boolean);
    for (const f of filesToCheck) {
      const err = validateExcelFile(f, ['.xlsx', '.xlsm', '.xls']);
      if (err) {
        setIsWizardOpen(false);
        setErrorKind('bad_file');
        setStatus('error');
        setMessage(err);
        return;
      }
    }
    setIsWizardOpen(false);
    setStatus('uploading');
    setUploadProgress(0);
    setErrorKind(null);
    setMessage('Subiendo archivos Excel al servidor...');

    const formData = new FormData();
    formData.append('file_lgg_est', payload.files.lgg_est);
    if (payload.files.collar) formData.append('file_collar', payload.files.collar);
    if (payload.files.survey) formData.append('file_survey', payload.files.survey);
    formData.append('config_json', JSON.stringify(payload.config));

    const resp = await uploadFormDataWithProgress(
      `${apiBase}/api/logueo/importar-excel-bulk-v2`,
      formData,
      {
        onProgress: (pct) => {
          setUploadProgress(pct);
          if (pct >= 100) {
            setStatus('processing');
            setMessage('Ejecutando revisión geotécnica cruzada en segundo plano...');
          }
        },
      },
    );

    if (resp.ok) {
      const data = resp.data || {};
      setSelectedAuditId(data.audit_id);
      setProcessingAuditId(data.audit_id);
      setUploadedFilename(payload.files.lgg_est?.name || '');
      setStatus('processing');
      setMessage('Ejecutando revisión geotécnica cruzada en segundo plano...');
    } else {
      setErrorKind(resp.errorKind || 'processing');
      setStatus('error');
      setMessage(resp.errorMessage || `Fallo al iniciar el pipeline de importación (HTTP ${resp.status}).`);
    }
  };

  const handleCancelProcess = async () => {
    stopProcessingPolling();
    stopExcelPolling();

    const auditIdToCancel = processingAuditId || selectedAuditId;

    // Reset local frontend state immediately
    setStatus('idle');
    setSelectedAuditId('');
    setProcessingAuditId('');
    setUploadedFilename('');
    setKpis(null);
    setIncidencias([]);
    setMessage('');
    setErrorKind(null);
    setExcelReady(false);

    // Clean up local storage
    localStorage.removeItem('geolog_bulk_auditor_status');
    localStorage.removeItem('geolog_bulk_auditor_message');
    localStorage.removeItem('geolog_bulk_auditor_audit_id');
    localStorage.removeItem('geolog_bulk_auditor_filename');
    localStorage.removeItem('geolog_bulk_auditor_processing_id');
    localStorage.removeItem('geolog_bulk_auditor_error_kind');

    if (auditIdToCancel) {
      try {
        await fetch(`${apiBase}/api/logueo/cancelar-auditoria?audit_id=${auditIdToCancel}`, {
          method: 'POST'
        });
      } catch (e) {
        console.warn("Error calling cancelar-auditoria on backend:", e);
      }
    }
  };

  const clearAllFilters = () => {
    setFilterTipo('');
    setFilterCelda('');
    setFilterCampania('');
    setFilterGeotecnico('');
    setFilterSearch('');
    setSelectedYears(ALL_AUDIT_YEARS);
    setSelectedObservation(null);
  };

  const handleSelectPastAudit = (auditId: string) => {
    setSelectedAuditId(auditId);
    clearAllFilters();
    setStatus('loaded');
  };

  const handleExportExcel = () => {
    if (!excelReady || !selectedAuditId) return;
    window.open(`${apiBase}/api/logueo/reporte-excel?audit_id=${selectedAuditId}`, '_blank', 'noopener,noreferrer');
  };

  const handleExportMarkdown = () => {
    if (!selectedAuditId) return;
    const yearParam = selectedYears.length === ALL_AUDIT_YEARS.length
      ? "TODOS"
      : (selectedYears.length > 0 ? selectedYears.join(",") : "NONE");
    window.open(`${apiBase}/api/logueo/reporte-markdown?audit_id=${selectedAuditId}&years=${yearParam}`, '_blank', 'noopener,noreferrer');
  };

  // KPIs helpers
  const numCeldasPadre = kpis?.familia1?.num_celdas_padre || 0;
  const totalDiscontinuidades = kpis?.familia1?.total_discontinuidades || 0;
  const totalMetrosMapped = kpis?.familia1?.total_metros || 0;

  const coreObservationTypes = kpis?.consolidado_observaciones
    ? Array.from(
      new Set(
        Object.values(kpis.consolidado_observaciones).flatMap((yearData: any) =>
          Object.keys(yearData).filter(k => k !== 'severity' && k !== 'total_incidents')
        )
      )
    ).sort()
    : [];

  const uniqueYears = kpis?.consolidado_observaciones
    ? Object.keys(kpis.consolidado_observaciones).sort()
    : [];

  const periodLabel = selectedYears.length === ALL_AUDIT_YEARS.length
    ? 'Todos los periodos evaluados'
    : (selectedYears.length > 0 ? `Campañas: ${selectedYears.join(', ')}` : 'Ninguna campaña seleccionada');

  return (
    <div className="space-y-5 text-left animate-fade-in text-slate-200 p-4 sm:p-6">
      <SectionHeader
        icon={<ShieldCheck size={18} />}
        title="Revisión QA/QC — Logueo Geomecánico (DDH)"
        subtitle="Auditoría cruzada de consistencia entre Logueo General, Estructural, Collar y Trayectorias"
        badge={
          kpis?.formato_evaluado ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
              {kpis.formato_evaluado === '2026' ? 'Formato 2026' : 'Formato Tradicional'}
            </span>
          ) : null
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setIsWizardOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 hover:bg-cyan-500/25 transition-all shadow-sm cursor-pointer whitespace-nowrap"
            >
              <PlusCircle size={14} />
              <span>Nueva Revisión</span>
            </button>
            {status === 'loaded' && kpis && (
              <>
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="flex items-center gap-1.5 bg-navy-900 hover:bg-navy-850 border border-navy-800 text-slate-200 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                >
                  <Download size={14} />
                  <span>Exportar MD</span>
                </button>
                <button
                  type="button"
                  disabled={!excelReady}
                  onClick={handleExportExcel}
                  className={`flex items-center gap-1.5 border px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    excelReady
                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-300 cursor-pointer'
                      : 'bg-navy-900/50 border-navy-800 text-slate-400 cursor-not-allowed opacity-60'
                  }`}
                  title={!excelReady ? 'El reporte de excel se está pregenerando en segundo plano' : 'Descargar reporte completo'}
                >
                  {!excelReady ? (
                    <>
                      <Loader2 size={14} className="animate-spin text-cyan-400" />
                      <span>Excel Espera...</span>
                    </>
                  ) : (
                    <>
                      <Download size={14} />
                      <span>Exportar Excel</span>
                    </>
                  )}
                </button>
              </>
            )}
          </>
        }
      />

      {/* Modales */}
      <BulkImportWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onConfirm={handleWizardConfirm}
      />

      {/* HISTORIAL DE REVISIONES PASADAS */}
      {status !== 'uploading' && (
        <AuditHistory
          history={history}
          selectedAuditId={selectedAuditId}
          onSelectAudit={handleSelectPastAudit}
        />
      )}

      {/* TOASTS Y BANNER DE PROCESAMIENTO EN SEGUNDO PLANO */}
      {showProgressToast && (
        <div role="status" className="bg-emerald-500/15 border border-emerald-600/35 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-200 font-semibold animate-fade-in">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{showProgressToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowProgressToast('')}
            aria-label="Cerrar notificación"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-black/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {processingAuditId && status === 'loaded' && (
        <div role="status" className="bg-cyan-500/15 border border-cyan-600/35 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-cyan-900 dark:text-cyan-200 font-semibold animate-fade-in">
          <div className="flex items-center gap-2">
            <Loader2 size={14} className="animate-spin text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
            <span>Procesando nueva planilla en segundo plano...</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedAuditId(processingAuditId);
                setStatus('processing');
              }}
              className="audit-btn-primary bg-cyan-700 hover:bg-cyan-800 text-white dark:bg-cyan-400 dark:hover:bg-cyan-300 dark:text-[#020617] px-2.5 py-1 rounded text-xs font-bold transition-colors cursor-pointer"
            >
              Ver Progreso
            </button>
            <button
              onClick={handleCancelProcess}
              className="bg-red-500/10 border border-red-500/20 text-red-400 px-2.5 py-1 rounded text-xs font-bold hover:bg-red-500/20 transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* ÁREA DE CARGA INICIAL (unificada con PLT) */}
      {status !== 'loaded' && !selectedAuditId && status !== 'uploading' && status !== 'processing' && (
        <div className="glass-panel rounded-xl border border-dashed border-cyan-600/40 dark:border-cyan-500/35 p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-4">
          <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-xl">
            <FileSpreadsheet size={32} />
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Revisión Geomecánica Avanzada
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Cruza y revisa masivamente la consistencia entre Logueo General, Estructural, Metadatos de Collar y Trayectorias (.xlsx).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 hover:bg-cyan-500/25 transition-all shadow-sm cursor-pointer"
          >
            <PlusCircle size={15} />
            <span>Iniciar Asistente de Revisión</span>
          </button>

          {status === 'error' && (
            <div className="w-full pt-2">
              <AuditErrorCard
                kind={errorKind || 'processing'}
                message={message}
                onRetry={errorKind === 'network' && selectedAuditId ? () => { setErrorKind(null); setStatus('loaded'); fetchKpisOnly(selectedAuditId); } : undefined}
                onClose={handleCancelProcess}
              />
            </div>
          )}
        </div>
      )}

      {/* TARJETA DE ERROR DEDICADA cuando falla una revisión cargada o en curso */}
      {status === 'error' && (selectedAuditId || kpis) && (
        <AuditErrorCard
          kind={errorKind || 'processing'}
          message={message}
          onRetry={errorKind === 'network' && selectedAuditId ? () => { setErrorKind(null); setStatus('loaded'); fetchKpisOnly(selectedAuditId); } : undefined}
          onClose={handleCancelProcess}
        />
      )}

      {/* LOADER Y ESTADO DE PROCESAMIENTO (Con Progreso y Cancelación) */}
      {(status === 'uploading' || status === 'processing') && (
        <div className="glass-panel rounded-2xl border border-cyan-600/25 dark:border-cyan-500/20 text-center space-y-5 max-w-lg mx-auto p-6 sm:p-10 shadow-xl mt-6 sm:mt-10">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 border-4 border-cyan-500/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-t-cyan-400 border-r-cyan-400 rounded-full animate-spin"></div>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-black uppercase tracking-widest text-cyan-400 flex items-center justify-center gap-1.5">
              <RefreshCw size={14} className="animate-spin" />
              <span>{status === 'uploading' ? `Subiendo archivo... ${uploadProgress}%` : 'Revisión Geotécnica en Ejecución'}</span>
            </p>
            {status === 'uploading' && (
              <div className="w-full h-2 bg-navy-850 rounded-full overflow-hidden border border-navy-800">
                <div
                  className="audit-progress-bar h-full bg-cyan-600 dark:bg-cyan-400 transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
            <p className="text-xs text-slate-400 leading-relaxed font-semibold">
              {status === 'uploading'
                ? 'Estamos subiendo y pre-analizando el archivo Excel en el servidor...'
                : 'Analizando las reglas de consistencia física y cruzada entre LGG y Estructural. Esto puede tomar de 1 a 5 minutos para planillas muy grandes.'
              }
            </p>
          </div>
          {status === 'processing' && (
            <div className="p-3 bg-cyan-500/10 border border-cyan-600/25 text-cyan-800 dark:text-cyan-300 rounded-lg text-xs font-semibold leading-relaxed text-left flex items-start gap-2">
              <Info size={14} className="shrink-0 mt-0.5" />
              <span>
                <strong>Nota:</strong> Este proceso corre de forma asíncrona en segundo plano. Si lo deseas, puedes navegar a otros módulos o realizar logueos normales; el análisis continuará compilándose.
              </span>
            </div>
          )}
          <div className="pt-2">
            <button
              onClick={handleCancelProcess}
              className="w-full flex items-center justify-center gap-2 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 hover:border-red-500 text-red-400 px-4 py-2.5 rounded-lg text-xs font-black transition-all active:scale-95 shadow-md"
            >
              <Trash2 size={14} />
              <span>Cancelar Proceso</span>
            </button>
          </div>
        </div>
      )}

      {/* DASHBOARD COMPLETO */}
      {(status === 'loaded' || selectedAuditId) && kpis && status !== 'uploading' && status !== 'processing' && (
        <div className="space-y-6 animate-fade-in">

          {/* CABECERA SECUNDARIA DE PLANILLA ACTIVA */}
          <div className="glass-panel flex flex-wrap justify-between items-center p-3.5 border border-navy-800/80 rounded-xl gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-slate-400">
                Planilla Activa:{' '}
                <strong className="text-slate-100">{kpis?.nombre_archivo || 'Por Defecto'}</strong>
              </span>
              <AuditYearSelector
                selectedYears={selectedYears}
                onYearsChange={setSelectedYears}
                title="Campañas DDH:"
              />
            </div>

            <button
              type="button"
              onClick={handleCancelProcess}
              className="flex items-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              <Trash2 size={14} />
              <span>Cerrar Planilla</span>
            </button>
          </div>

          {/* KPIs Y METRICAS */}
          <KpiMetrics
            kpis={kpis}
            numCeldasPadre={numCeldasPadre}
            totalDiscontinuidades={totalDiscontinuidades}
            totalMetrosMapped={totalMetrosMapped}
            periodLabel={periodLabel}
            filterTipo={filterTipo}
            onFilterTipo={(tipo) => setFilterTipo(prev => prev === tipo ? '' : tipo)}
          />

          {/* CONSOLIDADO INTERACTIVO ANUAL */}
          <ConsolidatedDeviations
            kpis={kpis}
            uniqueYears={uniqueYears}
            coreObservationTypes={coreObservationTypes}
            selectedObservation={selectedObservation}
            setSelectedObservation={setSelectedObservation}
            isConsolidatedExpanded={isConsolidatedExpanded}
            setIsConsolidatedExpanded={setIsConsolidatedExpanded}
          />

          {/* TABLAS DE DISTRIBUCION */}
          <DistributionBreakdown
            kpis={kpis}
            filterCampania={filterCampania}
            onFilterCampania={(camp) => setFilterCampania(prev => prev === camp ? '' : camp)}
            filterCelda={filterCelda}
            onFilterCelda={(celda) => setFilterCelda(prev => prev === celda ? '' : celda)}
            filterGeotecnico={filterGeotecnico}
            onFilterGeotecnico={(geo) => setFilterGeotecnico(prev => prev === geo ? '' : geo)}
          />

          {/* LISTADO DE INCIDENCIAS DETALLADAS PAGINADAS */}
          <AnomaliesViewer
            incidencias={incidencias}
            totalRecords={totalRecords}
            filterSearch={filterSearch}
            onFilterSearch={(search) => setFilterSearch(search)}
            page={page}
            totalPages={totalPages}
            onPageChange={(newPage) => {
              setPage(newPage);
              fetchPaginatedIncidencias(newPage);
            }}
            kpis={kpis}
            isLoading={loadingTable}
          />

        </div>
      )}

    </div>
  );
}
