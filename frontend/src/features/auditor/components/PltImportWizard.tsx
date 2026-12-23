import React, { useState, useRef, useEffect } from 'react';
import { FileSpreadsheet, Layers, X, AlertCircle, RefreshCw, UploadCloud, CheckCircle2 } from 'lucide-react';

interface PltImportWizardProps {
    isOpen: boolean;
    onClose: () => void;
    onUpload: (pltFile: File, lggFile?: File | null) => Promise<void>;
    isUploading: boolean;
}

export default function PltImportWizard({
    isOpen,
    onClose,
    onUpload,
    isUploading
}: PltImportWizardProps) {
    const [filePlt, setFilePlt] = useState<File | null>(null);
    const [fileLgg, setFileLgg] = useState<File | null>(null);
    const [errorMsg, setErrorMsg] = useState<string>('');

    const inputPltRef = useRef<HTMLInputElement>(null);
    const inputLggRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!isOpen) {
            setFilePlt(null);
            setFileLgg(null);
            setErrorMsg('');
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isUploading) onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, isUploading, onClose]);

    if (!isOpen) return null;

    const validateFile = (file: File): boolean => {
        const name = file.name.toLowerCase();
        return name.endsWith('.xlsx') || name.endsWith('.xlsm') || name.endsWith('.xls');
    };

    const applyFile = (file: File | undefined, kind: 'plt' | 'lgg') => {
        if (!file) return;
        if (validateFile(file)) {
            setErrorMsg('');
            if (kind === 'plt') setFilePlt(file);
            else setFileLgg(file);
        } else {
            setErrorMsg(`Formato no soportado. El archivo ${kind === 'plt' ? 'PLT' : 'LGG'} debe ser un Excel (.xlsx, .xlsm, .xls).`);
        }
    };

    const handlePltUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        applyFile(file, 'plt');
    };

    const handleLggUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        applyFile(file, 'lgg');
    };

    const handleSubmit = async () => {
        if (!filePlt) return;
        try {
            await onUpload(filePlt, fileLgg);
            onClose();
        } catch (err: any) {
            setErrorMsg(err.message || 'Error al procesar los archivos.');
        }
    };

    return (
        <div
            className="fixed inset-0 view-modal z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={() => { if (!isUploading) onClose(); }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="logueo-plt-import-title"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl max-h-[90vh] bg-navy-950 border border-navy-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
            >
                {/* Header */}
                <div className="shrink-0 border-b border-navy-800 bg-navy-900">
                    <div className="flex justify-between items-center p-5 gap-3">
                        <div>
                            <h2 id="logueo-plt-import-title" className="text-base sm:text-lg font-black text-slate-100 uppercase tracking-wider">
                                Asistente de Revisión PLT Regulares (DDH)
                            </h2>
                            <p className="text-xs text-slate-400 mt-1">
                                Carga la planilla de ensayos de carga puntual y opcionalmente la base de logueo general para validaciones cruzadas.
                            </p>
                        </div>
                        <button
                            type="button"
                            aria-label="Cerrar asistente PLT"
                            onClick={onClose}
                            disabled={isUploading}
                            className="p-2 text-slate-400 hover:text-slate-100 hover:bg-navy-850 rounded-lg transition-all disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 shrink-0"
                        >
                            <X size={20} aria-hidden="true" />
                        </button>
                    </div>
                </div>

                {/* Content Body */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                    {/* Banner Informativo */}
                    <div className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-xl text-xs text-slate-200 leading-relaxed">
                        Sube el archivo principal de <strong>Ensayos PLT Regulares (34 columnas)</strong>. Opcionalmente, carga la base de <strong>Logueo General (LGG)</strong> para habilitar el cruce geomecánico de corridas, límites de profundidad, consistencia de litología y contraste de dureza ISRM.
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {/* 1. Archivo Base PLT (Obligatorio) */}
                        <div
                            role="button"
                            tabIndex={isUploading ? -1 : 0}
                            onKeyDown={(e) => {
                                if (!isUploading && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    inputPltRef.current?.click();
                                }
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (!isUploading) applyFile(e.dataTransfer.files?.[0], 'plt');
                            }}
                            className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                                isUploading
                                    ? 'border-cyan-500/30 bg-cyan-500/5 pointer-events-none'
                                    : filePlt
                                    ? 'border-emerald-500/50 bg-emerald-500/10 cursor-pointer'
                                    : 'border-cyan-500/40 hover:border-cyan-500 bg-navy-900 cursor-pointer'
                            }`}
                            onClick={() => !isUploading && inputPltRef.current?.click()}
                        >
                            <input
                                type="file"
                                aria-label="Seleccionar planilla Excel de Ensayos PLT Regulares"
                                className="hidden"
                                accept=".xlsx, .xlsm, .xls"
                                ref={inputPltRef}
                                onChange={handlePltUpload}
                                disabled={isUploading}
                            />
                            {isUploading ? (
                                <RefreshCw size={32} className="animate-spin text-cyan-600 dark:text-cyan-400 mb-3" aria-hidden="true" />
                            ) : (
                                <FileSpreadsheet size={32} className={filePlt ? 'text-emerald-700 dark:text-emerald-400 mb-3' : 'text-cyan-700 dark:text-cyan-400 mb-3'} aria-hidden="true" />
                            )}
                            <h3 className="text-sm font-bold text-slate-100">
                                Archivo Base: Planilla de Ensayos PLT Regulares <span className="text-red-500 dark:text-red-400">*</span>
                            </h3>
                            <p className="text-xs text-slate-400 mt-1 break-all">
                                {filePlt ? `${filePlt.name} (${(filePlt.size / (1024 * 1024)).toFixed(2)} MB)` : 'Haz clic para explorar o arrastra aquí (.xlsx, .xlsm, .xls)'}
                            </p>
                            {filePlt && !isUploading && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setFilePlt(null);
                                    }}
                                    className="mt-3 text-xs font-bold text-red-700 dark:text-red-400 hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded px-1"
                                >
                                    Eliminar archivo
                                </button>
                            )}
                        </div>

                        {/* 2. Archivo LGG Opcional */}
                        <div
                            role="button"
                            tabIndex={isUploading ? -1 : 0}
                            onKeyDown={(e) => {
                                if (!isUploading && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    inputLggRef.current?.click();
                                }
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (!isUploading) applyFile(e.dataTransfer.files?.[0], 'lgg');
                            }}
                            className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                                isUploading
                                    ? 'border-cyan-500/30 bg-cyan-500/5 pointer-events-none'
                                    : fileLgg
                                    ? 'border-emerald-500/50 bg-emerald-500/10 cursor-pointer'
                                    : 'border-navy-800 hover:border-cyan-500/50 bg-navy-900 cursor-pointer'
                            }`}
                            onClick={() => !isUploading && inputLggRef.current?.click()}
                        >
                            <input
                                type="file"
                                aria-label="Seleccionar base de Logueo General LGG (opcional)"
                                className="hidden"
                                accept=".xlsx, .xlsm, .xls"
                                ref={inputLggRef}
                                onChange={handleLggUpload}
                                disabled={isUploading}
                            />
                            <Layers size={26} className={fileLgg ? 'text-emerald-700 dark:text-emerald-400 mb-2' : 'text-slate-400 mb-2'} aria-hidden="true" />
                            <h3 className="text-xs font-bold text-slate-200">
                                Base de Logueo General (LGG) <span className="text-slate-400 font-normal lowercase">(opcional)</span>
                            </h3>
                            <p className="text-xs text-slate-400 mt-1 break-all">
                                {fileLgg ? `${fileLgg.name} (${(fileLgg.size / (1024 * 1024)).toFixed(2)} MB) • Cruce Geomecánico Activo` : 'Haz clic para explorar o arrastra aquí'}
                            </p>
                            {fileLgg && !isUploading && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setFileLgg(null);
                                    }}
                                    className="mt-2 text-xs font-bold text-red-700 dark:text-red-400 hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded px-1"
                                >
                                    Eliminar archivo
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Mensaje de Error si ocurre */}
                    {errorMsg && (
                        <div role="alert" className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-red-900 dark:text-red-300 text-xs flex items-center gap-2 animate-fade-in">
                            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                            <span>{errorMsg}</span>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="shrink-0 p-4 sm:p-5 border-t border-navy-800 bg-navy-900 flex flex-wrap gap-3 justify-between items-center">
                    <div className="text-xs text-slate-400">
                        {fileLgg ? (
                            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                                <CheckCircle2 size={14} aria-hidden="true" /> Cruce Geomecánico con LGG habilitado
                            </span>
                        ) : filePlt ? (
                            <span>Modo autónomo (validación interna PLT)</span>
                        ) : (
                            <span>Selecciona el archivo PLT para continuar</span>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isUploading}
                            className="px-4 py-2 text-xs font-bold text-slate-100 bg-navy-850 hover:bg-navy-800 border border-navy-800 rounded-xl transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={!filePlt || isUploading}
                            className="audit-btn-primary px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-cyan-700 hover:bg-cyan-800 text-white dark:bg-cyan-400 dark:hover:bg-cyan-300 dark:text-[#020617] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                        >
                            {isUploading ? (
                                <>
                                    <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                                    <span>Revisando...</span>
                                </>
                            ) : (
                                <>
                                    <UploadCloud size={14} aria-hidden="true" />
                                    <span>{fileLgg ? 'Ejecutar con Cruce LGG' : 'Ejecutar Revisión PLT'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
