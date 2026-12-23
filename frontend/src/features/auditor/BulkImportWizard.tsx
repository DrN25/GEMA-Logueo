import React, { useState, useRef, useEffect, useMemo } from 'react';
import { utils as excelUtils } from 'xlsx';
import type { WorkbookPreview } from './ddhWorkbookPreview';
import type { WorkbookPreviewResult } from './ddhWorkbookPreview.worker';
import type { MappingField } from '../../utils/excelMapper';
import {
    FileSpreadsheet, Map as MapIcon, Compass, Calendar,
    CheckCircle2, ChevronDown, ChevronUp, AlertCircle, RefreshCw, Layers,
} from 'lucide-react';
import {
    EXPECTED_FIELDS, EXPECTED_STRUCT_FIELDS, EXPECTED_RMR_FIELDS,
    EXPECTED_COLLAR_FIELDS, EXPECTED_SURVEY_FIELDS,
    findHeaderRowGeneric, suggestMappingGeneric,
} from '../../utils/excelMapper';
import { getDynamicAuditYearCodes } from '../../utils/campanaUtils';
import { AuditWizardModal } from './ui/AuditWizardModal';
import { AuditDropzone } from './ui/AuditDropzone';
import { AuditCampaignChips } from './ui/AuditCampaignChips';
import { AuditConfirmSummary, type ConfirmSummaryItem } from './ui/AuditConfirmSummary';

type FileKind = 'LGG_EST' | 'COLLAR' | 'SURVEY';

interface FileState {
    file: File | null;
    sheets: string[];
    preview: WorkbookPreview | null;
}

interface MappingState {
    sheetName: string;
    headerRowIdx: number;
    headers: string[];
    mappings: Record<string, number>;
    isExpanded: boolean;
}

interface BulkImportWizardProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (payload: {
        files: { lgg_est: File; collar: File | null; survey: File | null };
        campaigns: string[];
        config: {
            formato: '2026' | 'tradicional' | 'auto';
            lgg: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
            est: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
            rmr?: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
            collar?: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
            survey?: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
        };
    }) => void;
}

function isValidExcelFile(file: File): boolean {
    const name = file.name.toLowerCase();
    return name.endsWith('.xlsx') || name.endsWith('.xlsm') || name.endsWith('.xls');
}

function fmtSize(file: File | null): string | undefined {
    if (!file) return undefined;
    return file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
}

export default function BulkImportWizard({ isOpen, onClose, onConfirm }: BulkImportWizardProps) {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [formato, setFormato] = useState<'2026' | 'tradicional' | 'auto'>('2026');
    const [campaigns, setCampaigns] = useState<string[]>([]);
    const yearOptions = useMemo(() => getDynamicAuditYearCodes(), []);

    const [loadingFiles, setLoadingFiles] = useState({ LGG_EST: false, COLLAR: false, SURVEY: false });
    const [wizardError, setWizardError] = useState<string>('');

    const [fileLggEst, setFileLggEst] = useState<FileState>({ file: null, sheets: [], preview: null });
    const [fileCollar, setFileCollar] = useState<FileState>({ file: null, sheets: [], preview: null });
    const [fileSurvey, setFileSurvey] = useState<FileState>({ file: null, sheets: [], preview: null });

    const [mapLgg, setMapLgg] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
    const [mapEst, setMapEst] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
    const [mapRmr, setMapRmr] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
    const [mapCollar, setMapCollar] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
    const [mapSurvey, setMapSurvey] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });

    const activeReaders = useRef(new Map<FileKind, Worker>());

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setFormato('2026');
            setCampaigns([]);
            setWizardError('');
            setFileLggEst({ file: null, sheets: [], preview: null });
            setFileCollar({ file: null, sheets: [], preview: null });
            setFileSurvey({ file: null, sheets: [], preview: null });
            setLoadingFiles({ LGG_EST: false, COLLAR: false, SURVEY: false });
            setMapLgg({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
            setMapEst({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
            setMapRmr({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
            setMapCollar({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
            setMapSurvey({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
        }
    }, [isOpen]);

    useEffect(() => {
        const readers = activeReaders.current;
        return () => {
            for (const worker of readers.values()) worker.terminate();
            readers.clear();
        };
    }, [isOpen]);

    const analyzeSheet = (
        preview: WorkbookPreview,
        sheetName: string,
        expectedFields: MappingField[],
        setMapState: React.Dispatch<React.SetStateAction<MappingState>>,
    ) => {
        const dataGrid = preview.get(sheetName) ?? [];
        const headerIdx = findHeaderRowGeneric(dataGrid, expectedFields);
        const headerRow = dataGrid[headerIdx] || [];
        const headers = headerRow.map((val, idx) =>
            val ? `${excelUtils.encode_col(idx)}: ${String(val).trim()}` : `${excelUtils.encode_col(idx)}: [Vacía]`,
        );
        const rawHeaders = headerRow.map((c) => (c ? String(c) : ''));
        const mappings = suggestMappingGeneric(rawHeaders, expectedFields);
        setMapState({ sheetName, headerRowIdx: headerIdx, headers, mappings, isExpanded: false });
    };

    const handleFileSelect = (file: File | null, type: FileKind) => {
        const readers = activeReaders.current;
        readers.get(type)?.terminate();
        readers.delete(type);

        if (!file) {
            setLoadingFiles((prev) => ({ ...prev, [type]: false }));
            if (type === 'LGG_EST') {
                setFileLggEst({ file: null, sheets: [], preview: null });
                setMapLgg({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
                setMapEst({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
                setMapRmr({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
            } else if (type === 'COLLAR') {
                setFileCollar({ file: null, sheets: [], preview: null });
                setMapCollar({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
            } else {
                setFileSurvey({ file: null, sheets: [], preview: null });
                setMapSurvey({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
            }
            return;
        }

        if (!isValidExcelFile(file)) {
            setWizardError('Solo se admiten archivos Excel (.xlsx, .xlsm, .xls).');
            return;
        }

        setLoadingFiles((prev) => ({ ...prev, [type]: true }));
        setWizardError('');

        let worker: Worker;
        try {
            worker = new Worker(new URL('./ddhWorkbookPreview.worker.ts', import.meta.url), { type: 'module' });
        } catch {
            setLoadingFiles((prev) => ({ ...prev, [type]: false }));
            setWizardError('No se pudo iniciar la lectura del archivo Excel.');
            return;
        }
        readers.set(type, worker);

        const finish = () => {
            if (readers.get(type) !== worker) return false;
            readers.delete(type);
            worker.terminate();
            setLoadingFiles((prev) => ({ ...prev, [type]: false }));
            return true;
        };
        const showError = () => {
            if (finish()) {
                setWizardError('No se pudo leer el archivo Excel. Verifica que sea un libro válido (.xlsx, .xlsm, .xls).');
            }
        };
        worker.onerror = showError;
        worker.onmessageerror = showError;
        worker.onmessage = ({ data: result }: MessageEvent<WorkbookPreviewResult>) => {
            if (!result.ok) {
                showError();
                return;
            }
            if (!finish()) return;

            const { preview } = result;
            const sheets = [...preview.keys()];
            const fileState = { file, sheets, preview };
            if (type === 'LGG_EST') {
                setFileLggEst(fileState);
                const lggSheet = sheets.find((s) => /lgg|general/i.test(s)) || sheets[0];
                const estSheet = sheets.find((s) => /est/i.test(s)) || sheets[1] || sheets[0];
                const rmrSheet =
                    sheets.find((s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes('validacion')) ||
                    sheets.find((s) => ['rmr', 'bd rmr', 'bd_rmr', 'logueo_rmr'].includes(s.toLowerCase().trim()));

                analyzeSheet(preview, lggSheet, EXPECTED_FIELDS, setMapLgg);
                analyzeSheet(preview, estSheet, EXPECTED_STRUCT_FIELDS, setMapEst);
                if (rmrSheet) {
                    analyzeSheet(preview, rmrSheet, EXPECTED_RMR_FIELDS, setMapRmr);
                } else {
                    setMapRmr({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
                }
            } else if (type === 'COLLAR') {
                setFileCollar(fileState);
                analyzeSheet(preview, sheets[0], EXPECTED_COLLAR_FIELDS, setMapCollar);
            } else {
                setFileSurvey(fileState);
                analyzeSheet(preview, sheets[0], EXPECTED_SURVEY_FIELDS, setMapSurvey);
            }
        };
        worker.postMessage(file);
    };

    const renderMappingSection = (
        title: string,
        icon: React.ReactNode,
        fileState: FileState,
        mapState: MappingState,
        setMapState: React.Dispatch<React.SetStateAction<MappingState>>,
        expectedFields: MappingField[],
    ) => {
        if (!fileState.file || !mapState.sheetName) return null;

        const toggleExpand = () => setMapState((prev) => ({ ...prev, isExpanded: !prev.isExpanded }));
        const missingReq = expectedFields.filter((f) => f.required && mapState.mappings[f.key] === undefined).length;
        const mappedCount = expectedFields.filter((f) => mapState.mappings[f.key] !== undefined).length;

        return (
            <div
                className={`border rounded-2xl transition-colors overflow-hidden ${
                    missingReq > 0 ? 'border-rose-500/50 bg-rose-500/5' : 'border-navy-800 bg-navy-900/60'
                }`}
            >
                <button
                    type="button"
                    aria-expanded={mapState.isExpanded}
                    onClick={toggleExpand}
                    className="w-full flex flex-wrap items-center justify-between gap-3 p-4 text-left cursor-pointer hover:bg-navy-900/90 transition-colors audit-accent-ring"
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                missingReq > 0
                                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/35'
                                    : 'audit-accent-icon-box'
                            }`}
                        >
                            {icon}
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-100">{title}</h4>
                            <p className="text-xs text-slate-400 truncate mt-0.5">
                                {fileState.file.name} · Hoja: <span className="font-semibold text-slate-200">{mapState.sheetName}</span> · {mappedCount}/{expectedFields.length} columnas
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                        {missingReq > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-500/15 border border-rose-500/35 text-rose-800 dark:text-rose-200 text-xs font-bold rounded-lg">
                                <AlertCircle size={13} aria-hidden="true" />
                                Faltan {missingReq} req.
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/35 text-emerald-800 dark:text-emerald-200 text-xs font-bold rounded-lg">
                                <CheckCircle2 size={13} aria-hidden="true" />
                                Correcto
                            </span>
                        )}
                        {mapState.isExpanded ? (
                            <ChevronUp size={18} className="text-slate-400" aria-hidden="true" />
                        ) : (
                            <ChevronDown size={18} className="text-slate-400" aria-hidden="true" />
                        )}
                    </div>
                </button>

                {mapState.isExpanded && (
                    <div className="p-4 border-t border-navy-800 bg-navy-950 space-y-4">
                        {fileState.sheets.length > 1 && (
                            <div className="flex flex-wrap items-center gap-2.5 bg-navy-900 p-3 rounded-xl border border-navy-800">
                                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Hoja:</label>
                                <select
                                    value={mapState.sheetName}
                                    onChange={(e) => analyzeSheet(fileState.preview!, e.target.value, expectedFields, setMapState)}
                                    className="bg-navy-950 border border-navy-800 text-slate-100 text-xs px-3 py-1.5 rounded-lg audit-accent-focus"
                                >
                                    {fileState.sheets.map((s) => (
                                        <option key={s} value={s}>
                                            {s}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[280px] overflow-y-auto pr-1 scrollbar-thin">
                            {expectedFields.map((field) => {
                                const isMapped = mapState.mappings[field.key] !== undefined;
                                const isMissingReq = field.required && !isMapped;

                                return (
                                    <div
                                        key={field.key}
                                        className={`p-2.5 rounded-xl border text-xs flex flex-col gap-1.5 ${
                                            isMissingReq
                                                ? 'bg-rose-500/10 border-rose-500/45'
                                                : isMapped
                                                ? 'bg-navy-900 border-navy-800'
                                                : 'bg-navy-900/40 border-navy-800/70'
                                        }`}
                                    >
                                        <div className="flex justify-between items-center gap-1">
                                            <span className="font-bold text-slate-100 truncate">{field.label}</span>
                                            {field.required && (
                                                <span className="text-xs bg-rose-500/15 text-rose-800 dark:text-rose-200 border border-rose-500/35 px-1.5 py-0.5 rounded font-bold leading-none shrink-0">
                                                    REQ
                                                </span>
                                            )}
                                        </div>
                                        <select
                                            aria-label={`Columna Excel para ${field.label}`}
                                            value={isMapped ? mapState.mappings[field.key] : -1}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value, 10);
                                                setMapState((prev) => {
                                                    const newMap = { ...prev.mappings };
                                                    if (val === -1) delete newMap[field.key];
                                                    else newMap[field.key] = val;
                                                    return { ...prev, mappings: newMap };
                                                });
                                            }}
                                            className={`w-full bg-navy-950 border rounded-lg px-2 py-1.5 text-xs audit-accent-focus ${
                                                isMissingReq
                                                    ? 'border-rose-500/50 text-rose-800 dark:text-rose-300'
                                                    : 'border-navy-800 text-slate-200'
                                            }`}
                                        >
                                            <option value="-1">— Sin asignar —</option>
                                            {mapState.headers.map((h, i) => (
                                                <option key={i} value={i}>
                                                    {h}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const isAnyLoading = loadingFiles.LGG_EST || loadingFiles.COLLAR || loadingFiles.SURVEY;
    const countMissingReq = (fileState: FileState, mapState: MappingState, expectedFields: MappingField[]) =>
        fileState.file && mapState.sheetName
            ? expectedFields.filter((f) => f.required && mapState.mappings[f.key] === undefined).length
            : 0;
    const totalMissingReq =
        countMissingReq(fileLggEst, mapLgg, EXPECTED_FIELDS) +
        countMissingReq(fileLggEst, mapEst, EXPECTED_STRUCT_FIELDS) +
        (mapRmr.sheetName ? countMissingReq(fileLggEst, mapRmr, EXPECTED_RMR_FIELDS) : 0) +
        countMissingReq(fileCollar, mapCollar, EXPECTED_COLLAR_FIELDS) +
        countMissingReq(fileSurvey, mapSurvey, EXPECTED_SURVEY_FIELDS);

    const handleNext = () => {
        if (step < 3) {
            setStep((step + 1) as 2 | 3);
        } else if (fileLggEst.file) {
            onConfirm({
                files: { lgg_est: fileLggEst.file, collar: fileCollar.file, survey: fileSurvey.file },
                campaigns,
                config: {
                    formato,
                    lgg: { sheet: mapLgg.sheetName, mappings: mapLgg.mappings, headerRowIdx: mapLgg.headerRowIdx },
                    est: { sheet: mapEst.sheetName, mappings: mapEst.mappings, headerRowIdx: mapEst.headerRowIdx },
                    ...(mapRmr.sheetName ? { rmr: { sheet: mapRmr.sheetName, mappings: mapRmr.mappings, headerRowIdx: mapRmr.headerRowIdx } } : {}),
                    ...(fileCollar.file ? { collar: { sheet: mapCollar.sheetName, mappings: mapCollar.mappings, headerRowIdx: mapCollar.headerRowIdx } } : {}),
                    ...(fileSurvey.file ? { survey: { sheet: mapSurvey.sheetName, mappings: mapSurvey.mappings, headerRowIdx: mapSurvey.headerRowIdx } } : {}),
                },
            });
        }
    };

    const FORMAT_OPTIONS: Array<{ id: '2026' | 'tradicional' | 'auto'; label: string; desc: string }> = [
        { id: '2026', label: 'Formato 2026', desc: 'LGG 45 col, EST 27 col (Línea, Alfa y Beta).' },
        { id: 'tradicional', label: 'Tradicional', desc: 'Campañas 2020–2025 (Dip, Azimut, Lito 1/2).' },
        { id: 'auto', label: 'Automático', desc: 'Detecta el formato según los encabezados.' },
    ];

    const summaryItems: ConfirmSummaryItem[] = [
        {
            label: 'Libro base (LGG / EST / RMR)',
            value: fileLggEst.file?.name || '—',
            badge: fmtSize(fileLggEst.file),
            tone: 'emerald',
            fullWidth: true,
        },
        {
            label: 'Formato',
            value: formato === '2026' ? 'Formato 2026' : formato === 'tradicional' ? 'Tradicional' : 'Automático',
            icon: <Layers size={16} aria-hidden="true" />,
            tone: 'accent',
        },
        {
            label: 'Validación RMR',
            value: mapRmr.sheetName || 'No detectada',
            tone: mapRmr.sheetName ? 'emerald' : 'neutral',
        },
        {
            label: 'Collar',
            value: fileCollar.file?.name || 'No incluido',
            badge: fmtSize(fileCollar.file),
            icon: <MapIcon size={16} aria-hidden="true" />,
            tone: fileCollar.file ? 'emerald' : 'neutral',
        },
        {
            label: 'Survey',
            value: fileSurvey.file?.name || 'No incluido',
            badge: fmtSize(fileSurvey.file),
            icon: <Compass size={16} aria-hidden="true" />,
            tone: fileSurvey.file ? 'emerald' : 'neutral',
        },
        {
            label: 'Campañas a visualizar',
            value: campaigns.length === 0 ? 'Todas las campañas' : campaigns.join(', '),
            icon: <Calendar size={16} aria-hidden="true" />,
            tone: 'accent',
            fullWidth: true,
        },
    ];

    return (
        <AuditWizardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Importar Logueo DDH"
            subtitle="Carga los libros Excel, verifica el mapeo de columnas y confirma."
            icon={<FileSpreadsheet size={18} aria-hidden="true" />}
            step={step}
            maxWidthClass="max-w-4xl"
            canNext={!isAnyLoading && (step === 1 ? Boolean(fileLggEst.file) : step === 2 ? totalMissingReq === 0 : Boolean(fileLggEst.file))}
            isBusy={isAnyLoading}
            nextHint={step === 2 && totalMissingReq > 0 ? `Faltan ${totalMissingReq} campo(s) obligatorio(s).` : null}
            onBack={() => setStep((step - 1) as 1 | 2)}
            onNext={handleNext}
        >
            {wizardError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-900 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                    <span>{wizardError}</span>
                </div>
            )}

            {step === 1 && (
                <div className="space-y-4">
                    <div className="rounded-xl border border-navy-800 bg-navy-900/60 p-3.5 space-y-2.5">
                        <div className="flex items-center gap-2">
                            <Layers size={14} className="audit-accent-text" aria-hidden="true" />
                            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                                Formato de plantilla
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            {FORMAT_OPTIONS.map((opt) => {
                                const active = formato === opt.id;
                                return (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setFormato(opt.id)}
                                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer audit-accent-ring ${
                                            active
                                                ? 'audit-accent-chip shadow-sm'
                                                : 'bg-navy-950 border-navy-800 hover:bg-navy-850'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-extrabold text-slate-100">{opt.label}</span>
                                            {active && <CheckCircle2 size={14} className="audit-accent-text shrink-0" aria-hidden="true" />}
                                        </div>
                                        <p className="text-xs text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <AuditCampaignChips
                        label="Campañas a visualizar"
                        years={yearOptions}
                        selectedYears={campaigns}
                        onChange={setCampaigns}
                    />

                    <div className="space-y-1.5">
                        <AuditDropzone
                            label="Libro base: LGG, Estructural y Validación RMR"
                            size="lg"
                            accept=".xlsx,.xlsm,.xls"
                            file={fileLggEst.file}
                            onFileSelect={(f) => handleFileSelect(f, 'LGG_EST')}
                            required
                            disabled={loadingFiles.LGG_EST}
                        />
                        {loadingFiles.LGG_EST && (
                            <p role="status" className="text-xs audit-accent-text font-semibold flex items-center justify-center gap-1.5">
                                <RefreshCw size={12} className="animate-spin" aria-hidden="true" />
                                Leyendo hojas del libro base...
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <AuditDropzone
                                label="Archivo de Collar (opcional)"
                                helperText="Haz clic o arrastra Collar aquí"
                                size="md"
                                icon={<MapIcon size={24} aria-hidden="true" />}
                                accept=".xlsx,.xlsm,.xls"
                                file={fileCollar.file}
                                onFileSelect={(f) => handleFileSelect(f, 'COLLAR')}
                                disabled={loadingFiles.COLLAR}
                            />
                            {loadingFiles.COLLAR && (
                                <p role="status" className="text-xs audit-accent-text font-semibold flex items-center justify-center gap-1.5">
                                    <RefreshCw size={12} className="animate-spin" aria-hidden="true" />
                                    Leyendo Collar...
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <AuditDropzone
                                label="Archivo de Survey (opcional)"
                                helperText="Haz clic o arrastra Survey aquí"
                                size="md"
                                icon={<Compass size={24} aria-hidden="true" />}
                                accept=".xlsx,.xlsm,.xls"
                                file={fileSurvey.file}
                                onFileSelect={(f) => handleFileSelect(f, 'SURVEY')}
                                disabled={loadingFiles.SURVEY}
                            />
                            {loadingFiles.SURVEY && (
                                <p role="status" className="text-xs audit-accent-text font-semibold flex items-center justify-center gap-1.5">
                                    <RefreshCw size={12} className="animate-spin" aria-hidden="true" />
                                    Leyendo Survey...
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {step === 2 && (
                <div className="space-y-4">
                    <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200 font-semibold">
                        Las columnas han sido autodetectadas. Expande un bloque si deseas revisar o corregir alguna hoja o asignación manual.
                    </div>

                    <div className="space-y-3">
                        {renderMappingSection('Logueo General (LGG)', <FileSpreadsheet size={18} aria-hidden="true" />, fileLggEst, mapLgg, setMapLgg, EXPECTED_FIELDS)}
                        {renderMappingSection('Logueo Estructural (EST)', <Compass size={18} aria-hidden="true" />, fileLggEst, mapEst, setMapEst, EXPECTED_STRUCT_FIELDS)}
                        {mapRmr.sheetName && renderMappingSection('Validación RMR', <FileSpreadsheet size={18} aria-hidden="true" />, fileLggEst, mapRmr, setMapRmr, EXPECTED_RMR_FIELDS)}
                        {fileCollar.file && renderMappingSection('Metadatos de Collar', <MapIcon size={18} aria-hidden="true" />, fileCollar, mapCollar, setMapCollar, EXPECTED_COLLAR_FIELDS)}
                        {fileSurvey.file && renderMappingSection('Trayectorias de Survey', <Compass size={18} aria-hidden="true" />, fileSurvey, mapSurvey, setMapSurvey, EXPECTED_SURVEY_FIELDS)}
                    </div>
                </div>
            )}

            {step === 3 && (
                <AuditConfirmSummary
                    title="Listo para iniciar revisión DDH"
                    subtitle="Los archivos y asignaciones de columnas se enviarán al servidor."
                    items={summaryItems}
                />
            )}
        </AuditWizardModal>
    );
}
