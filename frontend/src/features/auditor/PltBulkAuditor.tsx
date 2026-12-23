import { useState, useEffect, useRef } from 'react';
import {
    FileSpreadsheet, Download,
    Loader2, PlusCircle
} from 'lucide-react';

import PltImportWizard from './components/PltImportWizard';
import PltAuditHistory, { type PltAuditHistoryItem } from './components/PltAuditHistory';
import PltKpiMetrics from './components/PltKpiMetrics';
import PltConsolidatedDeviations from './components/PltConsolidatedDeviations';
import PltDistributionBreakdown from './components/PltDistributionBreakdown';
import PltAnomaliesViewer from './components/PltAnomaliesViewer';
import AuditYearSelector, { ALL_AUDIT_YEARS, loadInitialAuditYears } from './components/AuditYearSelector';
import SectionHeader from '../../components/ui/SectionHeader';
import AuditErrorCard, { type AuditErrorKind } from './components/AuditErrorCard';
import { classifyHttpError, uploadFormDataWithProgress, validateExcelFile } from './auditUpload';
import { PROJECT_ALL_OPTION, type ProjectScope } from '../../utils/projectScope';

interface PltBulkAuditorProps {
    apiBase: string;
    selectedYears?: string[];
    onSelectedYearsChange?: (years: string[]) => void;
    selectedProject?: ProjectScope;
}

export default function PltBulkAuditor({
    apiBase,
    selectedYears: propSelectedYears,
    onSelectedYearsChange,
    selectedProject = PROJECT_ALL_OPTION
}: PltBulkAuditorProps) {
    const [internalYears, setInternalYears] = useState<string[]>(() => loadInitialAuditYears());

    const activeYears = propSelectedYears !== undefined ? propSelectedYears : internalYears;
    const setActiveYears = (years: string[]) => {
        if (onSelectedYearsChange) {
            onSelectedYearsChange(years);
        } else {
            setInternalYears(years);
            localStorage.setItem('gema_selected_audit_years', JSON.stringify(years));
        }
    };

    const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'loaded' | 'error'>(() => {
        const saved = localStorage.getItem('gema_plt_bulk_auditor_status');
        return (saved as any) || 'idle';
    });

    const [message, setMessage] = useState<string>(() => {
        return localStorage.getItem('gema_plt_bulk_auditor_message') || '';
    });

    const [selectedAuditId, setSelectedAuditId] = useState<string>(() => {
        return localStorage.getItem('gema_plt_bulk_auditor_audit_id') || '';
    });

    const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);
    const tableAbortRef = useRef<AbortController | null>(null);
    const skipNextAutoFetchRef = useRef<boolean>(false);
    const [uploadProgress, setUploadProgress] = useState<number>(0);
    const [errorKind, setErrorKind] = useState<AuditErrorKind | null>(() => {
        return (localStorage.getItem('gema_plt_bulk_auditor_error_kind') as AuditErrorKind) || null;
    });

    // Historial e indicadores KPI
    const [history, setHistory] = useState<PltAuditHistoryItem[]>([]);
    const [kpis, setKpis] = useState<any>(null);

    // Paginación y filtros
    const [incidencias, setIncidencias] = useState<any[]>([]);
    const [page, setPage] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(1);
    const [totalRecords, setTotalRecords] = useState<number>(0);

    const [filterTipo, setFilterTipo] = useState<string>('');
    const [filterCampania, setFilterCampania] = useState<string>('');
    const [filterTaladro, setFilterTaladro] = useState<string>('');
    const [selectedRuleCode, setSelectedRuleCode] = useState<string | null>(null);
    const [filterSearch, setFilterSearch] = useState<string>('');

    const [loadingTable, setLoadingTable] = useState<boolean>(false);
    const [isDownloading, setIsDownloading] = useState<boolean>(false);
    const [downloadError, setDownloadError] = useState<string>('');

    // Sincronización con localStorage
    useEffect(() => {
        localStorage.setItem('gema_plt_bulk_auditor_status', status);
    }, [status]);

    useEffect(() => {
        localStorage.setItem('gema_plt_bulk_auditor_message', message);
    }, [message]);

    useEffect(() => {
        localStorage.setItem('gema_plt_bulk_auditor_audit_id', selectedAuditId);
    }, [selectedAuditId]);

    useEffect(() => {
        if (errorKind) {
            localStorage.setItem('gema_plt_bulk_auditor_error_kind', errorKind);
        } else {
            localStorage.removeItem('gema_plt_bulk_auditor_error_kind');
        }
    }, [errorKind]);

    // Cargar historial al montar
    useEffect(() => {
        fetchHistory();
        if (status === 'uploading' || status === 'processing') {
            setStatus('idle');
            return;
        }
        if (selectedAuditId) {
            skipNextAutoFetchRef.current = true;
            fetchKpisAndIncidencias(selectedAuditId);
        }
        return () => {
            tableAbortRef.current?.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Actualizar tabla al cambiar filtros (debounce 300ms en búsqueda)
    useEffect(() => {
        if (status !== 'loaded' || !selectedAuditId) return;
        if (skipNextAutoFetchRef.current) {
            skipNextAutoFetchRef.current = false;
            return;
        }
        const delay = filterSearch ? 300 : 0;
        const timer = window.setTimeout(() => {
            fetchPaginatedIncidencias(1, selectedAuditId);
        }, delay);
        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterTipo, filterCampania, filterTaladro, selectedRuleCode, filterSearch, activeYears]);

    // Actualizar KPIs solo cuando cambian las campañas seleccionadas
    const activeYearsKey = activeYears.join(',');
    const prevYearsKeyRef = useRef<string>(activeYearsKey);
    useEffect(() => {
        if (prevYearsKeyRef.current === activeYearsKey) return;
        prevYearsKeyRef.current = activeYearsKey;
        if (status === 'loaded' && selectedAuditId) {
            fetchKpisAndIncidencias(selectedAuditId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeYearsKey]);

    const fetchHistory = async () => {
        try {
            const res = await fetch(`${apiBase}/api/auditoria/plt/historial`);
            if (res.ok) {
                const data = await res.json();
                setHistory(data.history || []);
            }
        } catch (e) {
            console.error("Error al cargar historial PLT:", e);
        }
    };

    const fetchKpisAndIncidencias = async (auditIdOverride?: string) => {
        const targetId = auditIdOverride !== undefined ? auditIdOverride : selectedAuditId;
        if (!targetId) return;
        try {
            const isAll = activeYears.length === ALL_AUDIT_YEARS.length;
            const campParam = isAll
                ? (filterCampania || "")
                : (activeYears.length > 0 ? activeYears.join(",") : "NONE");
            const kpiUrl = `${apiBase}/api/auditoria/plt/resumen-ligero?audit_id=${targetId}&campania=${campParam}`;
            const resKpi = await fetch(kpiUrl);
            if (resKpi.status === 404) {
                setSelectedAuditId('');
                setKpis(null);
                setIncidencias([]);
                setErrorKind('not_found');
                setStatus('error');
                setMessage('La revisión PLT seleccionada ya no existe en el servidor (probablemente se reinició o se perdieron los archivos).');
                return;
            }
            if (!resKpi.ok) {
                const errBody = await resKpi.json().catch(() => null);
                setKpis(null);
                setIncidencias([]);
                setErrorKind(classifyHttpError(resKpi.status));
                setStatus('error');
                setMessage(errBody?.detail || `No se pudo cargar el resumen PLT (HTTP ${resKpi.status}).`);
                return;
            }
            const data = await resKpi.json();
            setErrorKind(null);
            setKpis(data);
            setStatus('loaded');
            await fetchPaginatedIncidencias(1, targetId);
        } catch (e) {
            console.error("Error cargando KPIs PLT:", e);
            setKpis(null);
            setIncidencias([]);
            setErrorKind('network');
            setStatus('error');
            setMessage('No se pudo contactar al servidor. Verifica tu conexión o el estado del servicio.');
        }
    };

    const fetchPaginatedIncidencias = async (targetPage: number, auditIdOverride?: string) => {
        const targetId = auditIdOverride !== undefined ? auditIdOverride : selectedAuditId;
        tableAbortRef.current?.abort();
        const controller = new AbortController();
        tableAbortRef.current = controller;
        setLoadingTable(true);
        try {
            const params = new URLSearchParams();
            params.append('page', String(targetPage));
            params.append('limit', '50');
            if (targetId) params.append('audit_id', targetId);
            if (filterTipo) params.append('tipo_incidencia', filterTipo);

            const isAll = activeYears.length === ALL_AUDIT_YEARS.length;
            const campParam = isAll
                ? (filterCampania || "")
                : (activeYears.length > 0 ? activeYears.join(",") : "NONE");
            if (campParam) params.append('campania', campParam);

            if (filterTaladro) params.append('taladro', filterTaladro);
            if (selectedRuleCode) params.append('rule_code', selectedRuleCode);
            if (filterSearch) params.append('search', filterSearch);

            const res = await fetch(`${apiBase}/api/auditoria/plt/incidencias-paginadas?${params.toString()}`, { signal: controller.signal });
            if (res.ok) {
                const data = await res.json();
                setIncidencias(data.items || []);
                setPage(data.page || 1);
                setTotalPages(data.total_pages || 1);
                setTotalRecords(data.total_items || 0);
            }
        } catch (e: any) {
            if (e?.name !== 'AbortError') {
                console.error("Error cargando anomalías paginadas:", e);
            }
        } finally {
            if (tableAbortRef.current === controller) {
                setLoadingTable(false);
            }
        }
    };

    const handleCloseView = () => {
        setStatus('idle');
        setSelectedAuditId('');
        setKpis(null);
        setIncidencias([]);
        setMessage('');
        setErrorKind(null);
        setUploadProgress(0);
        setFilterTipo('');
        setFilterCampania('');
        setFilterTaladro('');
        setSelectedRuleCode(null);
        setFilterSearch('');
        localStorage.removeItem('gema_plt_bulk_auditor_status');
        localStorage.removeItem('gema_plt_bulk_auditor_message');
        localStorage.removeItem('gema_plt_bulk_auditor_audit_id');
        localStorage.removeItem('gema_plt_bulk_auditor_error_kind');
    };

    const handleUpload = async (file: File, lggFile?: File | null) => {
        const pltErr = validateExcelFile(file, ['.xlsx', '.xlsm', '.xls']);
        if (pltErr) {
            setErrorKind('bad_file');
            setStatus('error');
            setMessage(pltErr);
            throw new Error(pltErr);
        }
        if (lggFile) {
            const lggErr = validateExcelFile(lggFile, ['.xlsx', '.xlsm', '.xls']);
            if (lggErr) {
                setErrorKind('bad_file');
                setStatus('error');
                setMessage(lggErr);
                throw new Error(lggErr);
            }
        }

        setStatus('uploading');
        setUploadProgress(0);
        setErrorKind(null);
        setMessage(`Subiendo y auditando ${file.name}${lggFile ? ` (con cruce ${lggFile.name})` : ''}...`);
        const formData = new FormData();
        formData.append('file', file);
        if (lggFile) {
            formData.append('lgg_file', lggFile);
        }
        if (selectedProject && selectedProject !== PROJECT_ALL_OPTION) {
            formData.append('proyecto', selectedProject);
        }

        const resp = await uploadFormDataWithProgress(
            `${apiBase}/api/auditoria/plt/upload`,
            formData,
            { onProgress: (pct) => setUploadProgress(pct) },
        );

        if (!resp.ok) {
            const errorMsg = resp.errorMessage || `Error al procesar el archivo Excel (HTTP ${resp.status}).`;
            setErrorKind(resp.errorKind || 'processing');
            setStatus('error');
            setMessage(errorMsg);
            throw new Error(errorMsg);
        }

        const data = resp.data || {};
        setSelectedAuditId(data.audit_id);
        setKpis(data.metricas || data.summary);
        setErrorKind(null);
        setStatus('loaded');
        setMessage(data.message || 'Revisión completada exitosamente.');
        await fetchHistory();
        await fetchPaginatedIncidencias(1, data.audit_id);
    };

    const handleSelectAudit = (auditId: string) => {
        setSelectedAuditId(auditId);
        setFilterTipo('');
        setFilterCampania('');
        setFilterTaladro('');
        setSelectedRuleCode(null);
        setFilterSearch('');
        fetchKpisAndIncidencias(auditId);
    };

    const handleClearHistory = async () => {
        if (!confirm('¿Deseas limpiar todo el historial de revisiones PLT?')) return;
        try {
            await fetch(`${apiBase}/api/auditoria/plt/historial`, { method: 'DELETE' });
            setHistory([]);
            if (status === 'loaded') {
                setStatus('idle');
                setKpis(null);
                setIncidencias([]);
            }
        } catch (e) {
            console.error("Error al limpiar historial:", e);
        }
    };

    const handleDownloadExcel = async () => {
        setIsDownloading(true);
        try {
            const isAll = activeYears.length === ALL_AUDIT_YEARS.length;
            const campParam = isAll
                ? (filterCampania || "")
                : (activeYears.length > 0 ? activeYears.join(",") : "");
            const url = `${apiBase}/api/auditoria/plt/reporte-excel?audit_id=${selectedAuditId}${campParam ? `&campania=${campParam}` : ''}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error('No se pudo descargar el reporte Excel.');

            const blob = await res.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            const tag = isAll ? (selectedAuditId || 'latest') : `${selectedAuditId || 'latest'}_${activeYears.join('-')}`;
            a.download = `Reporte_Revision_PLT_Regulares_${tag}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(downloadUrl);
        } catch (e: any) {
            setDownloadError(e.message || 'Error al descargar el reporte Excel.');
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="flex-1 flex flex-col min-w-0 p-4 sm:p-6 space-y-5">
            <SectionHeader
                icon={<FileSpreadsheet size={18} />}
                title="Revisión QA/QC — Ensayos PLT Regulares (DDH)"
                subtitle="Validación de duplicados, consistencia de Factor K vs Litología y cruce con corridas LGG"
                badge={
                    kpis?.has_lgg_crosscheck ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                            Cruce LGG Activo
                        </span>
                    ) : kpis ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-navy-900 text-slate-400 border border-navy-800">
                            Modo Autónomo (Sin LGG)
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

                        {status === 'loaded' && (
                            <button
                                type="button"
                                onClick={handleDownloadExcel}
                                disabled={isDownloading}
                                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 disabled:opacity-50 transition-all shadow-sm cursor-pointer whitespace-nowrap"
                            >
                                {isDownloading ? (
                                    <Loader2 size={14} className="animate-spin" />
                                ) : (
                                    <Download size={14} />
                                )}
                                <span>Exportar Excel</span>
                            </button>
                        )}
                    </>
                }
            />

            {/* Historial de Revisiones */}
            {history.length > 0 && (
                <PltAuditHistory
                    history={history}
                    selectedAuditId={selectedAuditId}
                    onSelectAudit={handleSelectAudit}
                    onClearHistory={handleClearHistory}
                />
            )}

            {/* Estado Inicial / Sin Revisión (unificado con Mapeo y DDH) */}
            {status === 'idle' && !selectedAuditId && (
                <div className="glass-panel rounded-xl border border-dashed border-cyan-600/40 dark:border-cyan-500/35 p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-xl">
                        <FileSpreadsheet size={32} />
                    </div>
                    <div className="max-w-md space-y-1">
                        <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                            Nueva Revisión PLT Regular (DDH)
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Carga una planilla Excel de Ensayos PLT Regulares (DDH) para ejecutar el motor de validación geomecánica de 34 columnas (.xlsx).
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsWizardOpen(true)}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 hover:bg-cyan-500/25 transition-all shadow-sm cursor-pointer"
                    >
                        <PlusCircle size={15} />
                        <span>Cargar Archivo Excel</span>
                    </button>
                </div>
            )}

            {/* Estado de Subida con Progreso */}
            {status === 'uploading' && (
                <div className="glass-panel rounded-2xl border border-cyan-600/25 dark:border-cyan-500/20 text-center space-y-5 max-w-lg mx-auto p-6 sm:p-10 shadow-xl mt-6 sm:mt-10">
                    <div className="relative w-16 h-16 mx-auto">
                        <div className="absolute inset-0 border-4 border-cyan-500/20 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-t-cyan-400 border-r-cyan-400 rounded-full animate-spin"></div>
                    </div>
                    <div className="space-y-2">
                        <p className="text-xs font-black uppercase tracking-widest text-cyan-400">
                            {uploadProgress < 100 ? `Subiendo archivo... ${uploadProgress}%` : 'Analizando ensayos PLT...'}
                        </p>
                        <div className="w-full h-2 bg-navy-850 rounded-full overflow-hidden border border-navy-800">
                            <div
                                className="audit-progress-bar h-full bg-cyan-600 dark:bg-cyan-400 transition-all duration-200"
                                style={{ width: `${uploadProgress}%` }}
                            />
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed font-semibold">{message}</p>
                    </div>
                </div>
            )}

            {/* Estado de Error Unificado (idéntico a Mapeo y DDH) */}
            {status === 'error' && (
                <AuditErrorCard
                    kind={errorKind || 'processing'}
                    message={message}
                    onRetry={errorKind === 'network' && selectedAuditId ? () => fetchKpisAndIncidencias(selectedAuditId) : undefined}
                    onClose={handleCloseView}
                />
            )}

            {/* Panel Principal cuando hay datos cargados */}
            {status === 'loaded' && kpis && (
                <>
                    {/* Cabecera secundaria de Planilla Activa (consistente con DDH y Mapeo) */}
                    <div className="glass-panel flex flex-wrap justify-between items-center p-3.5 border border-navy-800/80 rounded-xl gap-3">
                        <span className="text-xs text-slate-400 break-all">
                            Planilla Activa:{' '}
                            <strong className="text-slate-100">{kpis?.nombre_archivo || selectedAuditId || 'Planilla PLT'}</strong>
                        </span>
                        <button
                            type="button"
                            onClick={handleCloseView}
                            className="flex items-center gap-1.5 bg-navy-850 hover:bg-navy-800 border border-navy-800 text-slate-100 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                        >
                            <span>Cerrar Planilla</span>
                        </button>
                    </div>
                    {downloadError && (
                        <div role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-rose-800 dark:text-rose-200">
                            <span>{downloadError}</span>
                            <button
                                type="button"
                                onClick={() => setDownloadError('')}
                                className="underline font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded px-1"
                            >
                                Cerrar
                            </button>
                        </div>
                    )}

                    {/* Selector de Años / Campañas a Revisar */}
                    <AuditYearSelector
                        selectedYears={activeYears}
                        onYearsChange={setActiveYears}
                        title="Campañas de Perforación Evaluadas:"
                    />

                    {/* Tarjetas KPI */}
                    <PltKpiMetrics
                        kpis={kpis}
                        filterTipo={filterTipo}
                        onFilterTipo={setFilterTipo}
                    />

                    {/* Desglose por Campaña y Top 5 Taladros */}
                    <PltDistributionBreakdown
                        kpis={kpis}
                        filterCampania={filterCampania}
                        onFilterCampania={setFilterCampania}
                        filterTaladro={filterTaladro}
                        onFilterTaladro={setFilterTaladro}
                    />

                    {/* Consolidado de Desviaciones */}
                    <PltConsolidatedDeviations
                        kpis={kpis}
                        selectedRuleCode={selectedRuleCode}
                        onSelectRuleCode={setSelectedRuleCode}
                    />

                    {/* Visor de Anomalías Fila a Fila */}
                    <PltAnomaliesViewer
                        incidencias={incidencias}
                        totalRecords={totalRecords}
                        page={page}
                        totalPages={totalPages}
                        onPageChange={(newPage) => {
                            setPage(newPage);
                            fetchPaginatedIncidencias(newPage);
                        }}
                        filterSearch={filterSearch}
                        onFilterSearch={setFilterSearch}
                        isLoading={loadingTable}
                    />
                </>
            )}

            {/* Modal Wizard de Importación */}
            <PltImportWizard
                isOpen={isWizardOpen}
                onClose={() => setIsWizardOpen(false)}
                onUpload={handleUpload}
                isUploading={status === 'uploading'}
            />
        </div>
    );
}
