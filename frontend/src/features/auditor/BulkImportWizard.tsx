import React, { useState, useRef, useEffect } from 'react';
import { utils as excelUtils } from 'xlsx';
import type { WorkbookPreview } from './ddhWorkbookPreview';
import type { WorkbookPreviewResult } from './ddhWorkbookPreview.worker';
import type { MappingField } from '../../utils/excelMapper';
import {
    X, UploadCloud, FileSpreadsheet, Map as MapIcon, Compass,
    ChevronRight, CheckCircle2, ChevronDown, ChevronUp, AlertCircle, RefreshCw, Layers
} from 'lucide-react';
import {
    EXPECTED_FIELDS, EXPECTED_STRUCT_FIELDS, EXPECTED_RMR_FIELDS,
    EXPECTED_COLLAR_FIELDS, EXPECTED_SURVEY_FIELDS,
    findHeaderRowGeneric, suggestMappingGeneric
} from '../../utils/excelMapper';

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
        config: {
            formato: '2026' | 'tradicional' | 'auto';
            lgg: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
            est: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
            rmr?: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
            collar?: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
            survey?: { sheet: string; mappings: Record<string, number>; headerRowIdx: number };
        }
    }) => void;
}

export default function BulkImportWizard({ isOpen, onClose, onConfirm }: BulkImportWizardProps) {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [formato, setFormato] = useState<'2026' | 'tradicional' | 'auto'>('2026');

    // Estados de Carga para no congelar la UI
    const [loadingFiles, setLoadingFiles] = useState({ LGG_EST: false, COLLAR: false, SURVEY: false });
    const [wizardError, setWizardError] = useState<string>('');

    // Estados de Archivos
    const [fileLggEst, setFileLggEst] = useState<FileState>({ file: null, sheets: [], preview: null });
    const [fileCollar, setFileCollar] = useState<FileState>({ file: null, sheets: [], preview: null });
    const [fileSurvey, setFileSurvey] = useState<FileState>({ file: null, sheets: [], preview: null });

    // Estados de Asignación (Mapeo)
    const [mapLgg, setMapLgg] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
    const [mapEst, setMapEst] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
    const [mapRmr, setMapRmr] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
    const [mapCollar, setMapCollar] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
    const [mapSurvey, setMapSurvey] = useState<MappingState>({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });

    const activeReaders = useRef(new Map<FileKind, Worker>());

    const inputLggRef = useRef<HTMLInputElement>(null);
    const inputCollarRef = useRef<HTMLInputElement>(null);
    const inputSurveyRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setFormato('2026');
            setWizardError('');
            setFileLggEst({ file: null, sheets: [], preview: null });
            setFileCollar({ file: null, sheets: [], preview: null });
            setFileSurvey({ file: null, sheets: [], preview: null });
            setLoadingFiles({ LGG_EST: false, COLLAR: false, SURVEY: false });
            setMapRmr({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false });
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    useEffect(() => {
        const readers = activeReaders.current;
        return () => {
            for (const worker of readers.values()) worker.terminate();
            readers.clear();
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: FileKind) => {
        const file = e.target.files?.[0];
        if (!file) return;

        e.target.value = '';
        const readers = activeReaders.current;
        readers.get(type)?.terminate();
        readers.delete(type);
        setLoadingFiles(prev => ({ ...prev, [type]: true }));

        let worker: Worker;
        try {
            worker = new Worker(new URL('./ddhWorkbookPreview.worker.ts', import.meta.url), { type: 'module' });
        } catch {
            setLoadingFiles(prev => ({ ...prev, [type]: false }));
            setWizardError('No se pudo iniciar la lectura del archivo Excel.');
            return;
        }
        setWizardError('');
        readers.set(type, worker);

        const finish = () => {
            if (readers.get(type) !== worker) return false;
            readers.delete(type);
            worker.terminate();
            setLoadingFiles(prev => ({ ...prev, [type]: false }));
            return true;
        };
        const showError = () => {
            if (finish()) setWizardError('Error al leer el archivo Excel. Asegúrate de que sea un formato válido (.xlsx, .xlsm, .xls).');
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
                const lggSheet = sheets.find(s => /lgg|general/i.test(s)) || sheets[0];
                const estSheet = sheets.find(s => /est/i.test(s)) || sheets[1] || sheets[0];
                const rmrSheet = sheets.find(s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes('validacion'))
                    || sheets.find(s => ['rmr', 'bd rmr', 'bd_rmr', 'logueo_rmr'].includes(s.toLowerCase().trim()));

                analyzeSheet(preview, lggSheet, EXPECTED_FIELDS, setMapLgg);
                analyzeSheet(preview, estSheet, EXPECTED_STRUCT_FIELDS, setMapEst);
                analyzeSheet(preview, rmrSheet ?? '', EXPECTED_RMR_FIELDS, setMapRmr);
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

    const analyzeSheet = (
        preview: WorkbookPreview,
        sheetName: string,
        expectedFields: MappingField[],
        setMapState: React.Dispatch<React.SetStateAction<MappingState>>
    ) => {
        const dataGrid = preview.get(sheetName) ?? [];
        const headerIdx = findHeaderRowGeneric(dataGrid, expectedFields);
        const headerRow = dataGrid[headerIdx] || [];
        const headers = headerRow.map((val, idx) => val ? `${excelUtils.encode_col(idx)}: ${String(val).trim()}` : `${excelUtils.encode_col(idx)}: [Vacía]`);
        const rawHeaders = headerRow.map(c => c ? String(c) : '');
        const mappings = suggestMappingGeneric(rawHeaders, expectedFields);

        setMapState({ sheetName, headerRowIdx: headerIdx, headers, mappings, isExpanded: false });
    };

    const renderMappingSection = (
        title: string,
        icon: React.ReactNode,
        fileState: FileState,
        mapState: MappingState,
        setMapState: React.Dispatch<React.SetStateAction<MappingState>>,
        expectedFields: MappingField[]
    ) => {
        if (!fileState.file || !mapState.sheetName) return null;

        const toggleExpand = () => setMapState(prev => ({ ...prev, isExpanded: !prev.isExpanded }));
        const missingReq = expectedFields.filter(f => f.required && mapState.mappings[f.key] === undefined).length;

        return (
            <div className={`border rounded-xl transition-all duration-300 ${missingReq > 0 ? 'border-red-500/50 bg-red-950/10' : 'border-navy-800 bg-navy-900/30'}`}>
                <div className="flex items-center justify-between p-4 cursor-pointer" onClick={toggleExpand}>
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${missingReq > 0 ? 'bg-red-500/20 text-red-400' : 'bg-cyan-500/20 text-cyan-400'}`}>
                            {icon}
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-200">{title}</h4>
                            <p className="text-xs text-slate-400">
                                Archivo: <span className="font-semibold text-slate-300">{fileState.file.name}</span> ({mapState.sheetName})
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        {missingReq > 0 ? (
                            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold rounded-lg">
                                <AlertCircle size={14} /> Faltan {missingReq} req.
                            </span>
                        ) : (
                            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold rounded-lg">
                                <CheckCircle2 size={14} /> Correcto
                            </span>
                        )}
                        {mapState.isExpanded ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
                    </div>
                </div>

                {mapState.isExpanded && (
                    <div className="p-4 border-t border-navy-800 bg-navy-950/50 space-y-4">
                        {fileState.sheets.length > 1 && (
                            <div className="flex items-center gap-3 bg-navy-900/50 p-3 rounded-lg border border-navy-800">
                                <label className="text-xs font-bold text-slate-400 uppercase">Hoja de cálculo:</label>
                                <select
                                    value={mapState.sheetName}
                                    onChange={(e) => analyzeSheet(fileState.preview!, e.target.value, expectedFields, setMapState)}
                                    className="bg-navy-950 border border-navy-800 text-slate-200 text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-cyan-500"
                                >
                                    {fileState.sheets.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
                            {expectedFields.map(field => {
                                const isMapped = mapState.mappings[field.key] !== undefined;
                                const isMissingReq = field.required && !isMapped;

                                return (
                                    <div key={field.key} className={`p-2.5 rounded-lg border text-xs flex flex-col gap-1.5 ${isMissingReq ? 'bg-red-500/5 border-red-500/40' :
                                        isMapped ? 'bg-navy-900/40 border-navy-800' : 'bg-navy-900/10 border-navy-800/50 opacity-70'
                                        }`}>
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-slate-200 truncate">{field.label}</span>
                                            {field.required && <span className="text-xs bg-red-500/20 text-red-400 px-1 rounded font-black">REQ</span>}
                                        </div>
                                        <select
                                            value={isMapped ? mapState.mappings[field.key] : -1}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                setMapState(prev => {
                                                    const newMap = { ...prev.mappings };
                                                    if (val === -1) delete newMap[field.key];
                                                    else newMap[field.key] = val;
                                                    return { ...prev, mappings: newMap };
                                                });
                                            }}
                                            className={`w-full bg-navy-950 border rounded p-1 text-xs focus:outline-none ${isMissingReq ? 'border-red-500/50 text-red-400' : 'border-navy-800 text-slate-300'
                                                }`}
                                        >
                                            <option value="-1">-- Sin Asignar --</option>
                                            {mapState.headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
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
            ? expectedFields.filter(f => f.required && mapState.mappings[f.key] === undefined).length
            : 0;
    const totalMissingReq =
        countMissingReq(fileLggEst, mapLgg, EXPECTED_FIELDS) +
        countMissingReq(fileLggEst, mapEst, EXPECTED_STRUCT_FIELDS) +
        (mapRmr.sheetName ? countMissingReq(fileLggEst, mapRmr, EXPECTED_RMR_FIELDS) : 0) +
        countMissingReq(fileCollar, mapCollar, EXPECTED_COLLAR_FIELDS) +
        countMissingReq(fileSurvey, mapSurvey, EXPECTED_SURVEY_FIELDS);

    return (
        <div
            className="fixed inset-0 view-modal z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="logueo-bulk-import-title"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-5xl bg-navy-950 border border-navy-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] h-auto overflow-hidden text-slate-100"
            >

                {/* Header & Steps */}
                <div className="shrink-0 border-b border-navy-800 bg-navy-900">
                    <div className="flex justify-between items-center p-5 gap-3">
                        <div>
                            <h2 id="logueo-bulk-import-title" className="text-base sm:text-lg font-black text-slate-100 uppercase tracking-wider">Asistente de Revisión Geotécnica</h2>
                            <p className="text-xs text-slate-400 mt-1">Carga los archivos, asigna las columnas y ejecuta la revisión en segundo plano (LGG, Estructural y Validación RMR).</p>
                        </div>
                        <button
                            type="button"
                            aria-label="Cerrar asistente de revisión geotécnica"
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-slate-100 hover:bg-navy-850 rounded-lg transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 shrink-0"
                        >
                            <X size={20} aria-hidden="true" />
                        </button>
                    </div>

                    <div className="flex text-xs font-bold uppercase tracking-wider">
                        <div className={`flex-1 py-3 px-2 text-center border-b-2 transition-all ${step >= 1 ? 'border-cyan-600 dark:border-cyan-400 text-cyan-800 dark:text-cyan-400 bg-cyan-500/10' : 'border-navy-800 text-slate-400'}`}>1. Archivos</div>
                        <div className={`flex-1 py-3 px-2 text-center border-b-2 transition-all ${step >= 2 ? 'border-cyan-600 dark:border-cyan-400 text-cyan-800 dark:text-cyan-400 bg-cyan-500/10' : 'border-navy-800 text-slate-400'}`}>2. Asignación</div>
                        <div className={`flex-1 py-3 px-2 text-center border-b-2 transition-all ${step >= 3 ? 'border-cyan-600 dark:border-cyan-400 text-cyan-800 dark:text-cyan-400 bg-cyan-500/10' : 'border-navy-800 text-slate-400'}`}>3. Confirmar</div>
                    </div>
                </div>

                {/* Content Body */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                    {wizardError && (
                        <div role="alert" className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-red-900 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
                            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                            <span>{wizardError}</span>
                        </div>
                    )}

                    {step === 1 && (
                        <div className="space-y-6 max-w-3xl mx-auto animate-fade-in">
                            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl text-sm text-slate-300">
                                Sube el archivo principal de <strong>Logueo General (LGG), Estructural y Validación RMR</strong>. Opcionalmente, carga los archivos de <strong>Collar</strong> y <strong>Survey</strong> para habilitar las validaciones espaciales cruzadas.
                            </div>

                            {/* SELECTOR DE FORMATO DE PLANILLA */}
                            <div className="bg-navy-900/40 border border-navy-800 rounded-xl p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Layers size={16} className="text-cyan-400" />
                                        <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Formato de Plantilla a Revisar:</span>
                                    </div>
                                    <span className="text-xs font-bold text-cyan-400 font-mono">
                                        {formato === '2026' ? 'Reglas 2026 activas' : formato === 'tradicional' ? 'Reglas Tradicionales activas' : 'Detección Automática'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {/* Opción 1: Formato 2026 */}
                                    <button
                                        type="button"
                                        onClick={() => setFormato('2026')}
                                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                                            formato === '2026'
                                                ? 'bg-cyan-500/10 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/30'
                                                : 'bg-navy-950/60 border-navy-800 hover:border-slate-700 hover:bg-navy-900/50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-black text-slate-100 flex items-center gap-1.5">
                                                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                                                Formato 2026
                                            </span>
                                            {formato === '2026' && <CheckCircle2 size={15} className="text-cyan-400" />}
                                        </div>
                                        <p className="text-xs text-slate-400 mt-1.5 leading-snug">
                                            45 col LGG, 27 col Estructural. Orientación por Línea, Alfa y Beta (sin Dip/Azimut).
                                        </p>
                                    </button>

                                    {/* Opción 2: Formato Tradicional */}
                                    <button
                                        type="button"
                                        onClick={() => setFormato('tradicional')}
                                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                                            formato === 'tradicional'
                                                ? 'bg-cyan-500/10 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/30'
                                                : 'bg-navy-950/60 border-navy-800 hover:border-slate-700 hover:bg-navy-900/50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-black text-slate-100 flex items-center gap-1.5">
                                                <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                                                Formato Tradicional
                                            </span>
                                            {formato === 'tradicional' && <CheckCircle2 size={15} className="text-cyan-400" />}
                                        </div>
                                        <p className="text-xs text-slate-400 mt-1.5 leading-snug">
                                            Campañas 2020-2025. Incluye Dip (°) y Azimut (°) estructurales, Lito 1 y Lito 2.
                                        </p>
                                    </button>

                                    {/* Opción 3: Detección Automática */}
                                    <button
                                        type="button"
                                        onClick={() => setFormato('auto')}
                                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                                            formato === 'auto'
                                                ? 'bg-cyan-500/10 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/30'
                                                : 'bg-navy-950/60 border-navy-800 hover:border-slate-700 hover:bg-navy-900/50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-black text-slate-100 flex items-center gap-1.5">
                                                <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                                                Detección Automática
                                            </span>
                                            {formato === 'auto' && <CheckCircle2 size={15} className="text-cyan-400" />}
                                        </div>
                                        <p className="text-xs text-slate-400 mt-1.5 leading-snug">
                                            Identifica el formato automáticamente según los nombres de columna del Excel.
                                        </p>
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div
                                    className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-all ${loadingFiles.LGG_EST ? 'border-cyan-500/20 bg-cyan-900/10 pointer-events-none' : fileLggEst.file ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-cyan-500/30 hover:border-cyan-500/60 bg-navy-900/20 cursor-pointer'}`}
                                    onClick={() => !loadingFiles.LGG_EST && inputLggRef.current?.click()}
                                >
                                    <input type="file" className="hidden" accept=".xlsx, .xlsm, .xls" ref={inputLggRef} onChange={(e) => handleFileUpload(e, 'LGG_EST')} />
                                    {loadingFiles.LGG_EST ? <RefreshCw size={32} className="animate-spin text-cyan-500 mb-3" /> : <FileSpreadsheet size={32} className={fileLggEst.file ? 'text-emerald-400 mb-3' : 'text-cyan-500 mb-3'} />}
                                    <h3 className="text-sm font-bold text-slate-200">Archivo Base: LGG, Estructural y Validación RMR <span className="text-red-400">*</span></h3>
                                    <p className="text-xs text-slate-400 mt-1">{loadingFiles.LGG_EST ? 'Procesando...' : fileLggEst.file ? fileLggEst.file.name : 'Haz clic para explorar o arrastra aquí'}</p>
                                    {fileLggEst.file && !loadingFiles.LGG_EST && (
                                        <button onClick={(e) => { e.stopPropagation(); setFileLggEst({ file: null, sheets: [], preview: null }); setMapRmr({ sheetName: '', headerRowIdx: 0, headers: [], mappings: {}, isExpanded: false }); }} className="mt-3 text-xs text-red-400 hover:underline">Eliminar archivo</button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div
                                        className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center transition-all ${loadingFiles.COLLAR ? 'border-cyan-500/20 bg-cyan-900/10 pointer-events-none' : fileCollar.file ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-navy-800 hover:border-cyan-500/50 bg-navy-900/20 cursor-pointer'}`}
                                        onClick={() => !loadingFiles.COLLAR && inputCollarRef.current?.click()}
                                    >
                                        <input type="file" className="hidden" accept=".xlsx, .xlsm, .xls" ref={inputCollarRef} onChange={(e) => handleFileUpload(e, 'COLLAR')} />
                                        {loadingFiles.COLLAR ? <RefreshCw size={24} className="animate-spin text-cyan-500 mb-2" /> : <MapIcon size={24} className={fileCollar.file ? 'text-emerald-400 mb-2' : 'text-slate-500 mb-2'} />}
                                        <h3 className="text-xs font-bold text-slate-300">Archivo de Collar</h3>
                                        <p className="text-xs text-slate-500 mt-1">{loadingFiles.COLLAR ? 'Leyendo...' : fileCollar.file ? fileCollar.file.name : 'Haz clic para explorar'}</p>
                                        {fileCollar.file && !loadingFiles.COLLAR && (
                                            <button onClick={(e) => { e.stopPropagation(); setFileCollar({ file: null, sheets: [], preview: null }); }} className="mt-2 text-xs text-red-400 hover:underline">Eliminar</button>
                                        )}
                                    </div>

                                    <div
                                        className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center transition-all ${loadingFiles.SURVEY ? 'border-cyan-500/20 bg-cyan-900/10 pointer-events-none' : fileSurvey.file ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-navy-800 hover:border-cyan-500/50 bg-navy-900/20 cursor-pointer'}`}
                                        onClick={() => !loadingFiles.SURVEY && inputSurveyRef.current?.click()}
                                    >
                                        <input type="file" className="hidden" accept=".xlsx, .xlsm, .xls" ref={inputSurveyRef} onChange={(e) => handleFileUpload(e, 'SURVEY')} />
                                        {loadingFiles.SURVEY ? <RefreshCw size={24} className="animate-spin text-cyan-500 mb-2" /> : <Compass size={24} className={fileSurvey.file ? 'text-emerald-400 mb-2' : 'text-slate-500 mb-2'} />}
                                        <h3 className="text-xs font-bold text-slate-300">Archivo de Survey</h3>
                                        <p className="text-xs text-slate-500 mt-1">{loadingFiles.SURVEY ? 'Leyendo...' : fileSurvey.file ? fileSurvey.file.name : 'Haz clic para explorar'}</p>
                                        {fileSurvey.file && !loadingFiles.SURVEY && (
                                            <button onClick={(e) => { e.stopPropagation(); setFileSurvey({ file: null, sheets: [], preview: null }); }} className="mt-2 text-xs text-red-400 hover:underline">Eliminar</button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4 animate-fade-in">
                            <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl text-xs text-amber-200">
                                <strong>Atención:</strong> Las columnas han sido autodetectadas. Si un cuadro aparece en rojo, falta asignar un campo obligatorio. Puedes desplegar los paneles para corregirlos manualmente si es necesario.
                            </div>

                            {renderMappingSection('Logueo General (LGG)', <FileSpreadsheet size={18} />, fileLggEst, mapLgg, setMapLgg, EXPECTED_FIELDS)}
                            {renderMappingSection('Logueo Estructural (EST)', <Compass size={18} />, fileLggEst, mapEst, setMapEst, EXPECTED_STRUCT_FIELDS)}
                            {mapRmr.sheetName && renderMappingSection('Validación RMR (RMR)', <FileSpreadsheet size={18} />, fileLggEst, mapRmr, setMapRmr, EXPECTED_RMR_FIELDS)}
                            {fileCollar.file && renderMappingSection('Metadatos de Collar', <MapIcon size={18} />, fileCollar, mapCollar, setMapCollar, EXPECTED_COLLAR_FIELDS)}
                            {fileSurvey.file && renderMappingSection('Trayectorias de Survey', <Compass size={18} />, fileSurvey, mapSurvey, setMapSurvey, EXPECTED_SURVEY_FIELDS)}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="max-w-xl mx-auto text-center space-y-6 animate-fade-in py-8">
                            <div className="w-20 h-20 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                                <UploadCloud size={40} />
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-slate-100 uppercase tracking-widest">¡Todo Listo para Revisar!</h3>
                                <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                                    Se enviarán los archivos seleccionados junto con tu configuración al servidor. La revisión se ejecutará en segundo plano.
                                </p>
                            </div>

                            <div className="bg-navy-900 border border-navy-800 rounded-xl p-4 text-left space-y-3 w-full max-w-md mx-auto">
                                <div className="flex items-center gap-2 text-sm text-slate-300">
                                    <CheckCircle2 size={16} className="text-cyan-400" />
                                    <span>Formato: <span className="font-bold text-slate-100">{formato === '2026' ? 'Formato 2026 (Nuevo)' : formato === 'tradicional' ? 'Formato Tradicional (2020-2025)' : 'Detección Automática'}</span></span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-slate-300">
                                    <CheckCircle2 size={16} className="text-emerald-400" />
                                    <span>Base LGG y Estructural <span className="font-bold text-slate-100">Lista</span></span>
                                </div>
                                {mapRmr.sheetName && (
                                    <div className="flex items-center gap-2 text-sm text-slate-300">
                                        <CheckCircle2 size={16} className="text-emerald-400" />
                                        <span>Validación RMR <span className="font-bold text-slate-100">Incluida</span></span>
                                    </div>
                                )}
                                {fileCollar.file && (
                                    <div className="flex items-center gap-2 text-sm text-slate-300">
                                        <CheckCircle2 size={16} className="text-emerald-400" />
                                        <span>Metadatos Collar <span className="font-bold text-slate-100">Incluido</span></span>
                                    </div>
                                )}
                                {fileSurvey.file && (
                                    <div className="flex items-center gap-2 text-sm text-slate-300">
                                        <CheckCircle2 size={16} className="text-emerald-400" />
                                        <span>Trayectorias Survey <span className="font-bold text-slate-100">Incluido</span></span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-4 sm:p-5 border-t border-navy-800 bg-navy-900 flex flex-wrap gap-3 justify-between items-center shrink-0">
                    <button
                        type="button"
                        onClick={() => step > 1 ? setStep((step - 1) as any) : onClose()}
                        className="px-5 py-2.5 rounded-lg font-bold text-xs bg-navy-850 hover:bg-navy-800 border border-navy-800 text-slate-100 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                    >
                        {step === 1 ? 'Cancelar' : 'Atrás'}
                    </button>

                    <div className="flex flex-wrap items-center gap-3">
                        {step === 2 && totalMissingReq > 0 && (
                            <span role="alert" className="text-xs font-bold text-red-700 dark:text-red-400">
                                Faltan {totalMissingReq} campo(s) obligatorio(s) por asignar
                            </span>
                        )}
                        <button
                            type="button"
                            disabled={isAnyLoading || (step === 1 && !fileLggEst.file) || (step === 2 && totalMissingReq > 0)}
                            onClick={() => {
                                if (step < 3) setStep((step + 1) as any);
                                else {
                                    onConfirm({
                                        files: { lgg_est: fileLggEst.file!, collar: fileCollar.file, survey: fileSurvey.file },
                                        config: {
                                            formato,
                                            lgg: { sheet: mapLgg.sheetName, mappings: mapLgg.mappings, headerRowIdx: mapLgg.headerRowIdx },
                                            est: { sheet: mapEst.sheetName, mappings: mapEst.mappings, headerRowIdx: mapEst.headerRowIdx },
                                            ...(mapRmr.sheetName ? { rmr: { sheet: mapRmr.sheetName, mappings: mapRmr.mappings, headerRowIdx: mapRmr.headerRowIdx } } : {}),
                                            ...(fileCollar.file ? { collar: { sheet: mapCollar.sheetName, mappings: mapCollar.mappings, headerRowIdx: mapCollar.headerRowIdx } } : {}),
                                            ...(fileSurvey.file ? { survey: { sheet: mapSurvey.sheetName, mappings: mapSurvey.mappings, headerRowIdx: mapSurvey.headerRowIdx } } : {})
                                        }
                                    });
                                }
                            }}
                            className="audit-btn-primary flex items-center gap-2 px-6 py-2.5 rounded-lg font-black text-xs bg-cyan-700 hover:bg-cyan-800 text-white dark:bg-cyan-400 dark:hover:bg-cyan-300 dark:text-[#020617] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                        >
                            {step === 3 ? 'Iniciar Revisión' : 'Siguiente Paso'}
                            {step < 3 && <ChevronRight size={16} aria-hidden="true" />}
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}