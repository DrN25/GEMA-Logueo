import { useState, useEffect, useRef, useMemo } from 'react';
import { ShieldCheck, Database } from 'lucide-react';
import PltImportWizard from './components/PltImportWizard';
import PltAuditHistory, { type PltAuditHistoryItem } from './components/PltAuditHistory';
import PltKpiMetrics from './components/PltKpiMetrics';
import PltConsolidatedDeviations from './components/PltConsolidatedDeviations';
import PltDistributionBreakdown from './components/PltDistributionBreakdown';
import PltAnomaliesViewer from './components/PltAnomaliesViewer';
import AuditErrorCard, { type AuditErrorKind } from './components/AuditErrorCard';
import { classifyHttpError, uploadFormDataWithProgress, validateExcelFile } from './auditUpload';
import { AuditActiveBar } from './ui/AuditActiveBar';
import { AuditProgressCard } from './ui/AuditProgressCard';
import { AuditEmptyState, AuditStatusBanner } from './ui/AuditPrimitives';
import { readAuditStorage, writeAuditStorage } from './hooks/useAuditStorage';
import { PROJECT_ALL_OPTION, type ProjectScope } from '../../utils/projectScope';

interface PltBulkAuditorProps {
    apiBase: string;
    selectedYears?: string[];
    onSelectedYearsChange?: (years: string[]) => void;
    selectedProject?: ProjectScope;
    onNavigateToRules?: () => void;
}

export default function PltBulkAuditor({
    apiBase,
    selectedYears: propSelectedYears,
    onSelectedYearsChange,
    selectedProject = PROJECT_ALL_OPTION,
    onNavigateToRules,
}: PltBulkAuditorProps) {
    // Convención canónica unificada: [] significa "Todas las campañas"
    const [internalYears, setInternalYears] = useState<string[]>([]);
    const activeYears = propSelectedYears !== undefined ? propSelectedYears : internalYears;
    const setActiveYears = (years: string[]) => {
        if (onSelectedYearsChange) {
            onSelectedYearsChange(years);
        } else {
            setInternalYears(years);
            writeAuditStorage('gema_selected_audit_years', JSON.stringify(years));
        }
    };

    const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'loaded' | 'error'>(() => {
        const saved = readAuditStorage('gema_plt_bulk_auditor_status');
        return saved === 'loaded' || saved === 'error' ? saved : 'idle';
    });

    const [message, setMessage] = useState<string>(() => readAuditStorage('gema_plt_bulk_auditor_message') || '');
    const [selectedAuditId, setSelectedAuditId] = useState<string>(() => readAuditStorage('gema_plt_bulk_auditor_audit_id') || '');
    const [uploadedFilename, setUploadedFilename] = useState<string>(() => readAuditStorage('gema_plt_bulk_auditor_filename') || '');

    const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);
    const tableAbortRef = useRef<AbortController | null>(null);
    const skipNextAutoFetchRef = useRef<boolean>(false);
    const [uploadProgress, setUploadProgress] = useState<number>(0);
    const [errorKind, setErrorKind] = useState<AuditErrorKind | null>(() => {
        return (readAuditStorage('gema_plt_bulk_auditor_error_kind') as AuditErrorKind) || null;
    });

    const [history, setHistory] = useState<PltAuditHistoryItem[]>([]);
    const [kpis, setKpis] = useState<any>(null);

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
    const [isExporting, setIsExporting] = useState<boolean>(false);
    const [toastMsg, setToastMsg] = useState<string>('');

    useEffect(() => {
        writeAuditStorage('gema_plt_bulk_auditor_status', status);
    }, [status]);

    useEffect(() => {
        writeAuditStorage('gema_plt_bulk_auditor_message', message);
    }, [message]);

    useEffect(() => {
        writeAuditStorage('gema_plt_bulk_auditor_audit_id', selectedAuditId);
    }, [selectedAuditId]);

    useEffect(() => {
        writeAuditStorage('gema_plt_bulk_auditor_filename', uploadedFilename);
    }, [uploadedFilename]);

    useEffect(() => {
        if (errorKind) writeAuditStorage('gema_plt_bulk_auditor_error_kind', errorKind);
        else writeAuditStorage('gema_plt_bulk_auditor_error_kind', null);
    }, [errorKind]);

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

    const availableYears = useMemo<string[]>(() => {
        if (!kpis?.distribucion_campania) return [];
        return Array.from(
            new Set(
                kpis.distribucion_campania
                    .map((c: any) => String(c.campania))
                    .filter((y: string) => y && y !== 'N/A' && y !== 'Sin Campaña'),
            ),
        ).sort() as string[];
    }, [kpis]);

    // Si las campañas elegidas no existen en la revisión cargada, volver a Todas ([])
    useEffect(() => {
        if (kpis && availableYears.length > 0 && activeYears.length > 0) {
            if (!availableYears.some((y) => activeYears.includes(y))) {
                setActiveYears([]);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kpis]);

    const fetchHistory = async () => {
        try {
            const res = await fetch(`${apiBase}/api/auditoria/plt/historial`);
            if (res.ok) {
                const data = await res.json();
                setHistory(data.history || []);
            }
        } catch (e) {
            console.error('Error al cargar historial PLT:', e);
        }
    };

    const fetchKpisAndIncidencias = async (auditIdOverride?: string) => {
        const targetId = auditIdOverride !== undefined ? auditIdOverride : selectedAuditId;
        if (!targetId) return;
        try {
            const campParam = activeYears.length > 0 ? activeYears.join(',') : filterCampania || '';
            const resKpi = await fetch(
                `${apiBase}/api/auditoria/plt/resumen-ligero?audit_id=${targetId}&campania=${encodeURIComponent(campParam)}`,
            );
            if (resKpi.status === 404) {
                setSelectedAuditId('');
                setKpis(null);
                setIncidencias([]);
                setErrorKind('not_found');
                setStatus('error');
                setMessage('La revisión PLT seleccionada ya no existe en el servidor.');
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
            console.error('Error cargando KPIs PLT:', e);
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

            const campParam = activeYears.length > 0 ? activeYears.join(',') : filterCampania || '';
            if (campParam) params.append('campania', campParam);

            if (filterTaladro) params.append('taladro', filterTaladro);
            if (selectedRuleCode) params.append('rule_code', selectedRuleCode);
            if (filterSearch) params.append('search', filterSearch);

            const res = await fetch(`${apiBase}/api/auditoria/plt/incidencias-paginadas?${params.toString()}`, {
                signal: controller.signal,
            });
            if (res.ok) {
                const data = await res.json();
                setIncidencias(data.items || []);
                setPage(data.page || 1);
                setTotalPages(data.total_pages || 1);
                setTotalRecords(data.total_items || 0);
            }
        } catch (e: any) {
            if (e?.name !== 'AbortError') {
                console.error('Error cargando anomalías paginadas:', e);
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
        setUploadedFilename('');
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
        writeAuditStorage('gema_plt_bulk_auditor_status', null);
        writeAuditStorage('gema_plt_bulk_auditor_message', null);
        writeAuditStorage('gema_plt_bulk_auditor_audit_id', null);
        writeAuditStorage('gema_plt_bulk_auditor_filename', null);
        writeAuditStorage('gema_plt_bulk_auditor_error_kind', null);
    };

    const handleWizardConfirm = async (payload: {
        pltFile: File;
        lggFile: File | null;
        campaigns: string[];
        config?: { sheet: string; header_row_idx: number; column_map: Record<string, string> };
    }) => {
        const pltErr = validateExcelFile(payload.pltFile, ['.xlsx', '.xlsm', '.xls']);
        if (pltErr) {
            setIsWizardOpen(false);
            setErrorKind('bad_file');
            setStatus('error');
            setMessage(pltErr);
            return;
        }
        if (payload.lggFile) {
            const lggErr = validateExcelFile(payload.lggFile, ['.xlsx', '.xlsm', '.xls']);
            if (lggErr) {
                setIsWizardOpen(false);
                setErrorKind('bad_file');
                setStatus('error');
                setMessage(lggErr);
                return;
            }
        }

        setIsWizardOpen(false);
        setActiveYears(Array.isArray(payload.campaigns) ? payload.campaigns : []);
        setStatus('uploading');
        setUploadProgress(0);
        setErrorKind(null);
        setUploadedFilename(payload.pltFile.name);
        setMessage(`Subiendo ${payload.pltFile.name}...`);

        const formData = new FormData();
        formData.append('file', payload.pltFile);
        if (payload.lggFile) formData.append('lgg_file', payload.lggFile);
        if (selectedProject && selectedProject !== PROJECT_ALL_OPTION) {
            formData.append('proyecto', selectedProject);
        }
        if (payload.config) {
            formData.append('config_json', JSON.stringify(payload.config));
        }

        const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';
        const resp = await uploadFormDataWithProgress(`${cleanBase}/api/auditoria/plt/upload`, formData, {
            onProgress: (pct) => {
                setUploadProgress(pct);
                if (pct >= 100) {
                    setStatus('processing');
                    setMessage('Validando 34 columnas y cruce con LGG...');
                }
            },
        });

        if (!resp.ok) {
            setErrorKind(resp.errorKind || 'processing');
            setStatus('error');
            setMessage(resp.errorMessage || `Error al procesar el archivo Excel (HTTP ${resp.status}).`);
            return;
        }

        const data = resp.data || {};
        setSelectedAuditId(data.audit_id);
        setKpis(data.metricas || data.summary);
        setErrorKind(null);
        setStatus('loaded');
        setToastMsg(data.message || 'Revisión PLT completada.');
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
        if (!window.confirm('¿Deseas limpiar todo el historial de revisiones PLT?')) return;
        try {
            await fetch(`${apiBase}/api/auditoria/plt/historial`, { method: 'DELETE' });
            setHistory([]);
            if (status === 'loaded') {
                handleCloseView();
            }
        } catch (e) {
            console.error('Error al limpiar historial:', e);
        }
    };

    const handleDownloadExcel = async () => {
        if (!selectedAuditId || isExporting) return;
        setIsExporting(true);
        try {
            const campParam = activeYears.length > 0 ? activeYears.join(',') : filterCampania || '';
            const url = `${apiBase}/api/auditoria/plt/reporte-excel?audit_id=${selectedAuditId}${campParam ? `&campania=${encodeURIComponent(campParam)}` : ''}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error('No se pudo descargar el reporte Excel.');

            const cd = res.headers.get('content-disposition') || '';
            const match = /filename=["']?([^"';]+)["']?/i.exec(cd);
            const tag = activeYears.length === 0 ? selectedAuditId : `${selectedAuditId}_${activeYears.join('-')}`;
            const blob = await res.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = match?.[1] || `Reporte_Revision_PLT_Regulares_${tag}.xlsx`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);
        } catch (e: any) {
            setToastMsg(`Error: ${e.message || 'No se pudo descargar el reporte Excel.'}`);
        } finally {
            setIsExporting(false);
        }
    };

    const periodLabel =
        activeYears.length > 0 ? `Campañas: ${activeYears.join(', ')}` : 'Todas las campañas registradas';

    return (
        <div className="space-y-5 text-left animate-fade-in p-4 sm:p-6">
            <PltImportWizard
                isOpen={isWizardOpen}
                onClose={() => setIsWizardOpen(false)}
                onConfirm={handleWizardConfirm}
            />

            {status !== 'uploading' && (
                <PltAuditHistory
                    history={history}
                    selectedAuditId={selectedAuditId}
                    onSelectAudit={handleSelectAudit}
                    onClearHistory={handleClearHistory}
                    onOpenRules={onNavigateToRules}
                />
            )}

            {toastMsg && (
                <AuditStatusBanner
                    tone={toastMsg.toLowerCase().includes('error') ? 'danger' : 'success'}
                    icon={<ShieldCheck size={16} aria-hidden="true" />}
                    message={toastMsg}
                    onDismiss={() => setToastMsg('')}
                />
            )}

            {status === 'idle' && !selectedAuditId && (
                <AuditEmptyState
                    icon={<Database size={24} aria-hidden="true" />}
                    title="Revisión PLT regulares"
                    description="Carga una planilla PLT regular (y opcionalmente LGG) para validar consistencia y factor K."
                    actionLabel="Importar Excel"
                    actionHint="Libro Excel (.xlsx, .xlsm, .xls) de ensayos PLT regulares."
                    onAction={() => setIsWizardOpen(true)}
                    onOpenRules={onNavigateToRules}
                />
            )}

            {status === 'error' && (
                <AuditErrorCard
                    kind={errorKind || 'processing'}
                    message={message}
                    onRetry={errorKind === 'network' && selectedAuditId ? () => fetchKpisAndIncidencias(selectedAuditId) : undefined}
                    onClose={handleCloseView}
                />
            )}

            {(status === 'uploading' || status === 'processing') && (
                <AuditProgressCard
                    phase={status}
                    uploadProgress={uploadProgress}
                    fileName={uploadedFilename || undefined}
                    validationLabel="Validando 34 columnas y cruce con LGG"
                />
            )}

            {status === 'loaded' && kpis && (
                <div className="space-y-5 animate-fade-in">
                    <AuditActiveBar
                        icon={<ShieldCheck size={18} aria-hidden="true" />}
                        title="Revisión PLT regulares"
                        fileName={kpis?.nombre_archivo || uploadedFilename || selectedAuditId || 'Planilla PLT'}
                        badge={kpis?.has_lgg_crosscheck ? 'Cruce LGG' : 'Autónomo'}
                        years={availableYears}
                        selectedYears={activeYears}
                        onYearsChange={setActiveYears}
                        onClose={handleCloseView}
                        onNewAudit={() => setIsWizardOpen(true)}
                        onExportExcel={handleDownloadExcel}
                        excelReady={true}
                        isExporting={isExporting}
                    />

                    {/* Orden canónico unificado: KPIs → Desviaciones → Distribución → Anomalías */}
                    <PltKpiMetrics
                        kpis={kpis}
                        filterTipo={filterTipo}
                        onFilterTipo={(tipo) => setFilterTipo((prev) => (prev === tipo ? '' : tipo))}
                        periodLabel={periodLabel}
                    />

                    <PltConsolidatedDeviations
                        kpis={kpis}
                        selectedRuleCode={selectedRuleCode}
                        onSelectRuleCode={setSelectedRuleCode}
                    />

                    <PltDistributionBreakdown
                        kpis={kpis}
                        filterCampania={filterCampania}
                        onFilterCampania={(camp) => setFilterCampania((prev) => (prev === camp ? '' : camp))}
                        filterTaladro={filterTaladro}
                        onFilterTaladro={(tal) => setFilterTaladro((prev) => (prev === tal ? '' : tal))}
                    />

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
                </div>
            )}
        </div>
    );
}
