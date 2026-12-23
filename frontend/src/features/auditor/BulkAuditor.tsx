import { useState, useEffect, useRef, useMemo } from 'react';
import { ShieldCheck, Loader2, Database } from 'lucide-react';
import BulkImportWizard from './BulkImportWizard';
import AuditErrorCard, { type AuditErrorKind } from './components/AuditErrorCard';
import { classifyHttpError, uploadFormDataWithProgress, validateExcelFile } from './auditUpload';
import AuditHistory, { type AuditHistoryItem } from './components/AuditHistory';
import KpiMetrics from './components/KpiMetrics';
import ConsolidatedDeviations from './components/ConsolidatedDeviations';
import DistributionBreakdown from './components/DistributionBreakdown';
import AnomaliesViewer from './components/AnomaliesViewer';
import { AuditActiveBar } from './ui/AuditActiveBar';
import { AuditProgressCard } from './ui/AuditProgressCard';
import { AuditButton, AuditEmptyState, AuditStatusBanner } from './ui/AuditPrimitives';
import { readAuditStorage, writeAuditStorage } from './hooks/useAuditStorage';

interface BulkAuditorProps {
    apiBase: string;
    selectedYears?: string[];
    onSelectedYearsChange?: (years: string[]) => void;
    onNavigateToRules?: () => void;
}

export default function BulkAuditor({
    apiBase,
    selectedYears: propSelectedYears,
    onSelectedYearsChange,
    onNavigateToRules,
}: BulkAuditorProps) {
    const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'loaded' | 'error'>(() => {
        const saved = readAuditStorage('geolog_bulk_auditor_status');
        return saved === 'loaded' || saved === 'processing' || saved === 'error' ? saved : 'idle';
    });

    const [message, setMessage] = useState<string>(() => readAuditStorage('geolog_bulk_auditor_message') || '');
    const [selectedAuditId, setSelectedAuditId] = useState<string>(() => readAuditStorage('geolog_bulk_auditor_audit_id') || '');
    const [uploadedFilename, setUploadedFilename] = useState<string>(() => readAuditStorage('geolog_bulk_auditor_filename') || '');
    const [processingAuditId, setProcessingAuditId] = useState<string>(() => readAuditStorage('geolog_bulk_auditor_processing_id') || '');

    const [excelReady, setExcelReady] = useState<boolean>(false);
    const [isExporting, setIsExporting] = useState<boolean>(false);
    const [uploadProgress, setUploadProgress] = useState<number>(0);
    const [errorKind, setErrorKind] = useState<AuditErrorKind | null>(() => {
        return (readAuditStorage('geolog_bulk_auditor_error_kind') as AuditErrorKind) || null;
    });

    const [history, setHistory] = useState<AuditHistoryItem[]>([]);
    const [kpis, setKpis] = useState<any>(null);

    const [incidencias, setIncidencias] = useState<any[]>([]);
    const [page, setPage] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(1);
    const [totalRecords, setTotalRecords] = useState<number>(0);

    const [filterTipo, setFilterTipo] = useState<string>('');
    const [filterCelda, setFilterCelda] = useState<string>('');
    const [filterCampania, setFilterCampania] = useState<string>('');
    const [filterGeotecnico, setFilterGeotecnico] = useState<string>('');
    const [filterSearch, setFilterSearch] = useState<string>('');

    // Convención canónica: [] significa "Todas las campañas"
    const [internalYears, setInternalYears] = useState<string[]>([]);
    const selectedYears = propSelectedYears !== undefined ? propSelectedYears : internalYears;
    const setSelectedYears = (years: string[]) => {
        if (onSelectedYearsChange) {
            onSelectedYearsChange(years);
        } else {
            setInternalYears(years);
            writeAuditStorage('gema_selected_audit_years', JSON.stringify(years));
        }
    };

    const [selectedObservation, setSelectedObservation] = useState<string | null>(null);
    const [isConsolidatedExpanded, setIsConsolidatedExpanded] = useState<boolean>(false);
    const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);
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

    useEffect(() => {
        writeAuditStorage('geolog_bulk_auditor_status', status);
    }, [status]);

    useEffect(() => {
        writeAuditStorage('geolog_bulk_auditor_message', message);
    }, [message]);

    useEffect(() => {
        writeAuditStorage('geolog_bulk_auditor_audit_id', selectedAuditId);
    }, [selectedAuditId]);

    useEffect(() => {
        writeAuditStorage('geolog_bulk_auditor_filename', uploadedFilename);
    }, [uploadedFilename]);

    useEffect(() => {
        if (errorKind) writeAuditStorage('geolog_bulk_auditor_error_kind', errorKind);
        else writeAuditStorage('geolog_bulk_auditor_error_kind', null);
    }, [errorKind]);

    useEffect(() => {
        if (processingAuditId) writeAuditStorage('geolog_bulk_auditor_processing_id', processingAuditId);
        else writeAuditStorage('geolog_bulk_auditor_processing_id', null);
    }, [processingAuditId]);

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

    useEffect(() => {
        if (processingAuditId) startProcessingPolling(processingAuditId);
        else stopProcessingPolling();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [processingAuditId]);

    useEffect(() => {
        if (selectedAuditId && (status === 'loaded' || status === 'processing')) {
            checkExcelStatus(selectedAuditId);
        } else {
            stopExcelPolling();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedAuditId, status]);

    useEffect(() => {
        if (status === 'loaded' && selectedAuditId) {
            fetchKpisOnly(selectedAuditId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedAuditId, selectedYears, status]);

    useEffect(() => {
        if (status !== 'loaded' || !selectedAuditId) return;
        const delay = filterSearch ? 300 : 0;
        const timer = window.setTimeout(() => {
            fetchPaginatedIncidencias(1);
        }, delay);
        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedAuditId, filterTipo, filterCelda, filterCampania, filterGeotecnico, filterSearch, selectedYears, status]);

    const availableYears = useMemo<string[]>(() => {
        if (!kpis) return [];
        const fromAvailable = Array.isArray(kpis.available_years) ? kpis.available_years.map(String) : [];
        const fromDist = Array.isArray(kpis.distribucion_campania)
            ? kpis.distribucion_campania.map((c: any) => String(c.campania))
            : [];
        const fromConsol = kpis.consolidado_observaciones ? Object.keys(kpis.consolidado_observaciones) : [];
        return Array.from(new Set([...fromAvailable, ...fromDist, ...fromConsol].filter(Boolean))).sort();
    }, [kpis]);

    // Si las campañas elegidas no existen en la revisión cargada, volver a Todas ([])
    useEffect(() => {
        if (kpis && availableYears.length > 0 && selectedYears.length > 0) {
            if (!availableYears.some((y) => selectedYears.includes(y))) {
                setSelectedYears([]);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kpis]);

    const startProcessingPolling = (auditId: string) => {
        stopProcessingPolling();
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
            const res = await fetch(`${apiBase}/api/logueo/resumen-ligero?audit_id=${auditId}&years=TODOS`);
            if (res.status === 404) {
                setProcessingAuditId('');
                stopProcessingPolling();
                if (selectedAuditIdRef.current === auditId) {
                    setSelectedAuditId('');
                    setErrorKind('not_found');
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
                    setErrorKind(classifyHttpError(res.status));
                    setStatus('error');
                    setMessage(errBody?.detail || `Error del servidor (HTTP ${res.status}).`);
                }
                return;
            }
            if (res.status === 202) return;

            const data = await res.json();
            if (data.status === 'error') {
                setProcessingAuditId('');
                stopProcessingPolling();
                if (selectedAuditIdRef.current === auditId) {
                    setErrorKind('processing');
                    setStatus('error');
                    setMessage(data.message || data.error_detail || 'Error en la validación.');
                }
                return;
            }

            setProcessingAuditId('');
            stopProcessingPolling();
            fetchHistory();

            if (statusRef.current === 'processing' && selectedAuditIdRef.current === auditId) {
                setKpis(data);
                setErrorKind(null);
                setStatus('loaded');
            } else {
                setShowProgressToast(`Revisión completada: "${data.nombre_archivo || 'planilla importada'}".`);
            }
        } catch (e) {
            console.warn('Error consultando resumen en polling:', e);
        }
    };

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
                console.warn('Error consultando estado del reporte Excel:', e);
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
                setHistory(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error('Error al cargar historial de revisiones:', e);
        }
    };

    const fetchKpisOnly = async (auditId: string) => {
        try {
            const yearParam = selectedYears.length > 0 ? selectedYears.join(',') : 'TODOS';
            const resKpi = await fetch(`${apiBase}/api/logueo/resumen-ligero?audit_id=${auditId}&years=${yearParam}`);
            if (resKpi.status === 404) {
                setErrorKind('not_found');
                setStatus('error');
                setSelectedAuditId('');
                setKpis(null);
                setIncidencias([]);
                setMessage('La revisión seleccionada ya no existe en el servidor.');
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
            console.error('Error cargando estadísticas cruzadas:', e);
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

            if (selectedYears.length > 0) {
                queryParams.append('campania', selectedYears.join(','));
            } else if (filterCampania) {
                queryParams.append('campania', filterCampania);
            }

            if (filterGeotecnico) queryParams.append('geotecnico', filterGeotecnico);
            if (filterSearch) queryParams.append('search', filterSearch);

            const res = await fetch(`${apiBase}/api/logueo/incidencias-paginadas?${queryParams.toString()}`, {
                signal: controller.signal,
            });
            if (res.ok) {
                const data = await res.json();
                setIncidencias(data.data || []);
                setPage(data.page || 1);
                setTotalPages(data.total_pages || 1);
                setTotalRecords(data.total_records || 0);
            }
        } catch (e: any) {
            if (e?.name !== 'AbortError') {
                console.error('Error cargando grilla paginada:', e);
            }
        } finally {
            if (tableAbortRef.current === controller) {
                setLoadingTable(false);
            }
        }
    };

    const handleWizardConfirm = async (payload: {
        files: { lgg_est: File; collar: File | null; survey: File | null };
        campaigns: string[];
        config: any;
    }) => {
        const filesToCheck: File[] = [payload.files.lgg_est, payload.files.collar, payload.files.survey].filter(Boolean) as File[];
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
        setSelectedYears(Array.isArray(payload.campaigns) ? payload.campaigns : []);
        setStatus('uploading');
        setUploadProgress(0);
        setErrorKind(null);
        setUploadedFilename(payload.files.lgg_est.name);
        setMessage('Subiendo archivos Excel al servidor...');

        const formData = new FormData();
        formData.append('file_lgg_est', payload.files.lgg_est);
        if (payload.files.collar) formData.append('file_collar', payload.files.collar);
        if (payload.files.survey) formData.append('file_survey', payload.files.survey);
        formData.append('config_json', JSON.stringify(payload.config));

        const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';
        const resp = await uploadFormDataWithProgress(
            `${cleanBase}/api/logueo/importar-excel-bulk-v2`,
            formData,
            {
                onProgress: (pct) => {
                    setUploadProgress(pct);
                    if (pct >= 100) {
                        setStatus('processing');
                        setMessage('Validando reglas LGG, Estructural y RMR en el servidor...');
                    }
                },
            },
        );

        if (resp.ok) {
            const data = resp.data || {};
            setSelectedAuditId(data.audit_id);
            setProcessingAuditId(data.audit_id);
            setUploadedFilename(payload.files.lgg_est.name);
            setStatus('processing');
            setMessage('Validando reglas LGG, Estructural y RMR en el servidor...');
        } else {
            setErrorKind(resp.errorKind || 'processing');
            setStatus('error');
            setMessage(resp.errorMessage || `Error al iniciar la revisión (HTTP ${resp.status}).`);
        }
    };

    // Cierre LOCAL únicamente: NO cancela ni borra una revisión finalizada en el servidor.
    const handleCloseView = () => {
        stopExcelPolling();
        setStatus('idle');
        setSelectedAuditId('');
        setKpis(null);
        setIncidencias([]);
        setMessage('');
        setErrorKind(null);
        setExcelReady(false);

        writeAuditStorage('geolog_bulk_auditor_status', null);
        writeAuditStorage('geolog_bulk_auditor_message', null);
        writeAuditStorage('geolog_bulk_auditor_audit_id', null);
        writeAuditStorage('geolog_bulk_auditor_error_kind', null);
    };

    // Cancela de verdad la revisión EN CURSO en el servidor.
    const handleCancelProcessing = async () => {
        const target = processingAuditId;
        if (target && !window.confirm('¿Cancelar la revisión en curso? Se detendrá el procesamiento en el servidor.')) return;

        stopProcessingPolling();
        stopExcelPolling();
        if (target) {
            try {
                await fetch(`${apiBase}/api/logueo/cancelar-auditoria?audit_id=${target}`, { method: 'POST' });
            } catch (e) {
                console.warn('Error llamando a cancelar-auditoria:', e);
            }
        }
        handleCloseView();
        setProcessingAuditId('');
        setUploadedFilename('');
        writeAuditStorage('geolog_bulk_auditor_processing_id', null);
        writeAuditStorage('geolog_bulk_auditor_filename', null);
        if (target) setShowProgressToast('Revisión cancelada.');
    };

    const handleRetry = () => {
        setErrorKind(null);
        setMessage('');
        if (processingAuditId) {
            setStatus('processing');
            startProcessingPolling(processingAuditId);
        } else if (selectedAuditId) {
            setStatus('loaded');
            fetchKpisOnly(selectedAuditId);
        }
    };

    const clearAllFilters = () => {
        setFilterTipo('');
        setFilterCelda('');
        setFilterCampania('');
        setFilterGeotecnico('');
        setFilterSearch('');
        setSelectedYears([]);
        setSelectedObservation(null);
    };

    const handleSelectPastAudit = (auditId: string) => {
        setSelectedAuditId(auditId);
        clearAllFilters();
        setErrorKind(null);
        setStatus('loaded');
    };

    const handleExportExcel = async () => {
        if (!excelReady || !selectedAuditId || isExporting) return;
        try {
            setIsExporting(true);
            const res = await fetch(`${apiBase}/api/logueo/reporte-excel?audit_id=${selectedAuditId}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const blob = await res.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;

            const disposition = res.headers.get('content-disposition');
            let filename = `reporte_ddh_${selectedAuditId}.xlsx`;
            if (disposition && disposition.includes('filename=')) {
                const match = disposition.match(/filename=["']?([^"';]+)["']?/);
                if (match && match[1]) filename = match[1];
            }
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);
        } catch (err) {
            console.error('Error descargando reporte Excel DDH:', err);
            setShowProgressToast('Error al descargar el reporte Excel. Verifica la conexión.');
        } finally {
            setIsExporting(false);
        }
    };

    const numCeldasPadre = kpis?.familia1?.num_celdas_padre || 0;
    const totalDiscontinuidades = kpis?.familia1?.total_discontinuidades || 0;
    const totalMetrosMapped = kpis?.familia1?.total_metros || 0;

    const coreObservationTypes = kpis?.consolidado_observaciones
        ? Array.from(
              new Set(
                  Object.values(kpis.consolidado_observaciones).flatMap((yearData: any) =>
                      Object.keys(yearData).filter((k) => k !== 'severity' && k !== 'total_incidents'),
                  ),
              ),
          ).sort()
        : [];

    const uniqueYears = kpis?.consolidado_observaciones ? Object.keys(kpis.consolidado_observaciones).sort() : [];

    const periodLabel =
        selectedYears.length > 0 ? `Campañas: ${selectedYears.join(', ')}` : 'Todas las campañas registradas';

    return (
        <div className="space-y-5 text-left animate-fade-in p-4 sm:p-6">
            <BulkImportWizard
                isOpen={isWizardOpen}
                onClose={() => setIsWizardOpen(false)}
                onConfirm={handleWizardConfirm}
            />

            {status !== 'uploading' && (
                <AuditHistory
                    history={history}
                    selectedAuditId={selectedAuditId}
                    onSelectAudit={handleSelectPastAudit}
                    onOpenRules={onNavigateToRules}
                />
            )}

            {showProgressToast && (
                <AuditStatusBanner
                    tone={showProgressToast.toLowerCase().includes('error') ? 'danger' : 'success'}
                    icon={<ShieldCheck size={16} aria-hidden="true" />}
                    message={showProgressToast}
                    onDismiss={() => setShowProgressToast('')}
                />
            )}

            {processingAuditId && (status === 'loaded' || status === 'idle') && (
                <AuditStatusBanner
                    tone="info"
                    icon={<Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />}
                    message={`Procesando otra revisión en segundo plano${uploadedFilename ? `: ${uploadedFilename}` : ''}...`}
                    actions={
                        <>
                            <AuditButton
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                    setSelectedAuditId(processingAuditId);
                                    setStatus('processing');
                                }}
                            >
                                Ver progreso
                            </AuditButton>
                            <AuditButton variant="danger" size="sm" onClick={handleCancelProcessing}>
                                Cancelar
                            </AuditButton>
                        </>
                    }
                />
            )}

            {status !== 'loaded' && !selectedAuditId && status !== 'uploading' && status !== 'processing' && status !== 'error' && (
                <AuditEmptyState
                    icon={<Database size={24} aria-hidden="true" />}
                    title="Revisión de logueo DDH"
                    description="Carga un libro Excel de logueo para validar LGG, Estructural, Validación RMR, Collar y Survey."
                    actionLabel="Importar Excel"
                    actionHint="Libro Excel (.xlsx, .xlsm, .xls) de logueo DDH."
                    onAction={() => setIsWizardOpen(true)}
                    onOpenRules={onNavigateToRules}
                />
            )}

            {status === 'error' && (
                <AuditErrorCard
                    kind={errorKind || 'processing'}
                    message={message}
                    onRetry={errorKind === 'network' && (processingAuditId || selectedAuditId) ? handleRetry : undefined}
                    onClose={handleCloseView}
                />
            )}

            {(status === 'uploading' || status === 'processing') && (
                <AuditProgressCard
                    phase={status}
                    uploadProgress={uploadProgress}
                    fileName={uploadedFilename || undefined}
                    excelReady={excelReady}
                    validationLabel="Validando reglas LGG, Estructural y RMR"
                    onCancel={handleCancelProcessing}
                    cancelLabel="Cancelar proceso"
                />
            )}

            {(status === 'loaded' || selectedAuditId) && kpis && status !== 'uploading' && status !== 'processing' && status !== 'error' && (
                <div className="space-y-5 animate-fade-in">
                    <AuditActiveBar
                        icon={<ShieldCheck size={18} aria-hidden="true" />}
                        title="Revisión de logueo DDH"
                        fileName={kpis?.nombre_archivo || uploadedFilename || 'Planilla DDH'}
                        badge={
                            kpis?.formato_evaluado
                                ? kpis.formato_evaluado === '2026'
                                    ? 'Formato 2026'
                                    : 'Tradicional'
                                : undefined
                        }
                        years={availableYears}
                        selectedYears={selectedYears}
                        onYearsChange={setSelectedYears}
                        onClose={handleCloseView}
                        onNewAudit={() => setIsWizardOpen(true)}
                        onExportExcel={handleExportExcel}
                        excelReady={excelReady}
                        isExporting={isExporting}
                    />

                    <KpiMetrics
                        kpis={kpis}
                        numCeldasPadre={numCeldasPadre}
                        totalDiscontinuidades={totalDiscontinuidades}
                        totalMetrosMapped={totalMetrosMapped}
                        periodLabel={periodLabel}
                        filterTipo={filterTipo}
                        onFilterTipo={(tipo) => setFilterTipo((prev) => (prev === tipo ? '' : tipo))}
                    />

                    <ConsolidatedDeviations
                        kpis={kpis}
                        uniqueYears={uniqueYears}
                        coreObservationTypes={coreObservationTypes}
                        selectedObservation={selectedObservation}
                        setSelectedObservation={setSelectedObservation}
                        isConsolidatedExpanded={isConsolidatedExpanded}
                        setIsConsolidatedExpanded={setIsConsolidatedExpanded}
                    />

                    <DistributionBreakdown
                        kpis={kpis}
                        filterCampania={filterCampania}
                        onFilterCampania={(camp) => setFilterCampania((prev) => (prev === camp ? '' : camp))}
                        filterCelda={filterCelda}
                        onFilterCelda={(celda) => setFilterCelda((prev) => (prev === celda ? '' : celda))}
                        filterGeotecnico={filterGeotecnico}
                        onFilterGeotecnico={(geo) => setFilterGeotecnico((prev) => (prev === geo ? '' : geo))}
                    />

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
