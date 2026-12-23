import { useState, useEffect, useMemo } from 'react';
import { Calendar, FileSpreadsheet, Layers, RefreshCw, AlertCircle } from 'lucide-react';
import { getDynamicAuditYearCodes } from '../../../utils/campanaUtils';
import { AuditWizardModal } from '../ui/AuditWizardModal';
import { AuditDropzone } from '../ui/AuditDropzone';
import { AuditCampaignChips } from '../ui/AuditCampaignChips';
import { AuditColumnMapper } from '../ui/AuditColumnMapper';
import { AuditConfirmSummary, type ConfirmSummaryItem } from '../ui/AuditConfirmSummary';
import {
    buildBackendColumnConfig,
    buildMappingState,
    readWorkbookHeaderPreview,
    scoreSheetAndHeader,
    type ColumnMappingState,
    type SimpleMappingField,
    type SimpleWorkbookPreview,
} from '../ui/workbookPreview';

const PLT_REG_FIELDS: SimpleMappingField[] = [
    { key: 'campania', label: 'Campaña', canonicalHeader: 'Campaña', synonyms: ['CAMPANA', 'CAMPANIA', 'CAMPAIGN', 'ANO', 'YEAR'], required: true },
    { key: 'fecha', label: 'Fecha', canonicalHeader: 'Fecha', synonyms: ['FECHA', 'FECHA DE ENSAYO', 'FECHA ENSAYO', 'DATE'], required: true },
    { key: 'taladro', label: 'Taladro', canonicalHeader: 'Taladro', synonyms: ['TALADRO', 'HOLEID', 'HOLE ID', 'SONDAJE', 'DRILLHOLE', 'BHID', 'DHID'], required: true },
    { key: 'muestra', label: 'Nro Muestra', canonicalHeader: 'Nro Muestra', synonyms: ['NRO MUESTRA', 'NO MUESTRA', 'NUM MUESTRA', 'MUESTRA', 'ID MUESTRA', 'SAMPLE'], required: true },
    { key: 'caja', label: 'Nro Caja', canonicalHeader: 'Nro Caja', synonyms: ['NRO CAJA', 'NO CAJA', 'NUM CAJA', 'CAJA', 'BOX', 'BOX NO'] },
    { key: 'corrida_desde', label: 'Corrida Desde (m)', canonicalHeader: 'Corrida Desde (m)', synonyms: ['CORRIDA DESDE M', 'CORRIDA DESDE', 'RUN FROM', 'C DESDE'] },
    { key: 'corrida_hasta', label: 'Corrida Hasta (m)', canonicalHeader: 'Corrida Hasta (m)', synonyms: ['CORRIDA HASTA M', 'CORRIDA HASTA', 'RUN TO', 'C HASTA'] },
    { key: 'from', label: 'From (m)', canonicalHeader: 'From', synonyms: ['FROM', 'FROM M', 'DESDE', 'DESDE M', 'DE', 'DE M'], required: true },
    { key: 'to', label: 'To (m)', canonicalHeader: 'To', synonyms: ['TO', 'TO M', 'HASTA', 'HASTA M', 'A', 'A M'], required: true },
    { key: 'verif_corrida', label: 'Verif. corrida', canonicalHeader: 'Verif. corrida', synonyms: ['VERIF CORRIDA', 'VERIFICACION CORRIDA', 'VALIDA CORRIDA'] },
    { key: 'long_corrida', label: 'Long. de Corrida (m)', canonicalHeader: 'Long. de Corrida (m)', synonyms: ['LONG DE CORRIDA M', 'LONG CORRIDA M', 'LONG CORRIDA', 'LONGITUD CORRIDA M', 'LONGITUD DE CORRIDA'] },
    { key: 'este', label: 'Este (m)', canonicalHeader: 'Este (m)', synonyms: ['ESTE M', 'ESTE', 'EAST', 'EASTING'] },
    { key: 'norte', label: 'Norte (m)', canonicalHeader: 'Norte (m)', synonyms: ['NORTE M', 'NORTE', 'NORTH', 'NORTHING'] },
    { key: 'elevacion', label: 'Elevación (msnm)', canonicalHeader: 'Elevación (msnm)', synonyms: ['ELEVACION MSNM', 'ELEVACION', 'ELEVATION', 'COTA', 'RL', 'MSNM'] },
    { key: 'long_muestra', label: 'Long. de Muestra (mm)', canonicalHeader: 'Long. de Muestra (mm)', synonyms: ['LONG DE MUESTRA MM', 'LONG MUESTRA MM', 'LONG MUESTRA', 'LONGITUD MUESTRA MM', 'LONGITUD DE MUESTRA'] },
    { key: 'tipo_ensayo', label: 'Tipo de Ensayo', canonicalHeader: 'Tipo de Ensayo', synonyms: ['TIPO DE ENSAYO', 'TIPO ENSAYO', 'TEST TYPE'] },
    { key: 'diametro_taladro', label: 'Diámetro de Taladro', canonicalHeader: 'Diametro de Taladro', synonyms: ['DIAMETRO DE TALADRO', 'DIAMETRO TALADRO', 'DIAMETRO NOMINAL', 'NOMINACION', 'SIZE', 'BROCA'] },
    { key: 'lito1', label: 'Litología 1', canonicalHeader: 'Litologia 1', synonyms: ['LITOLOGIA 1', 'LITO 1', 'LITHO 1'] },
    { key: 'lito2', label: 'Litología 2', canonicalHeader: 'Litologia 2', synonyms: ['LITOLOGIA 2', 'LITO 2', 'LITHO 2'] },
    { key: 'lito3', label: 'Litología 3', canonicalHeader: 'Litologia 3', synonyms: ['LITOLOGIA 3', 'LITO 3', 'LITHO 3'] },
    { key: 'tipo_lito', label: 'Tipo litológico', canonicalHeader: 'Tipo litológico', synonyms: ['TIPO LITOLOGICO', 'TIPO LITOLICO', 'GRUPO LITOLOGICO', 'UNIDAD LITOLOGICA'] },
    { key: 'd_mm', label: 'D (mm)', canonicalHeader: 'D (mm)', synonyms: ['D MM', 'DIAMETRO D', 'DIAMETRO MM', 'ESPESOR D', 'D'], required: true },
    { key: 'verif_long', label: 'Verif. de longitud', canonicalHeader: 'Verif. de longitud', synonyms: ['VERIF DE LONGITUD', 'VERIF LONGITUD', 'VERIFICACION LONGITUD', 'VALIDA LONGITUD'] },
    { key: 'p_kn', label: 'P instr (kN)', canonicalHeader: 'P instr (kN)', synonyms: ['P INSTR KN', 'P INSTR', 'FUERZA P KN', 'FUERZA P', 'P KN', 'CARGA KN', 'CARGA'], required: true },
    { key: 'tipo_rotura', label: 'Tipo de Rotura', canonicalHeader: 'Tipo de Rotura', synonyms: ['TIPO DE ROTURA', 'TIPO ROTURA', 'TIPO DE FRACTURA', 'TIPO FRACTURA'] },
    { key: 'dir_rotura', label: 'Dirección de rotura', canonicalHeader: 'Dirección de rotura', synonyms: ['DIRECCION DE ROTURA', 'DIRECCION ROTURA', 'DIRECCION DE RUPTURA', 'DIR ROTURA'] },
    { key: 'ejecutado_por', label: 'Ejecutado por', canonicalHeader: 'Ejecutado por', synonyms: ['EJECUTADO POR', 'EJECUCION DE ENSAYO', 'TESTED BY'] },
    { key: 'is_mpa', label: 'Is (MPa)', canonicalHeader: 'Is (Mpa)', synonyms: ['IS MPA', 'IS'] },
    { key: 'fact_corr', label: 'Fact. Corr', canonicalHeader: 'Fact. Corr', synonyms: ['FACT CORR', 'FACTOR DE CORRECCION', 'FACTOR F', 'F'] },
    { key: 'is50', label: 'Is(50) (MPa)', canonicalHeader: 'Is(50) (Mpa)', synonyms: ['IS 50 MPA', 'IS50 MPA', 'IS50', 'IS 50'] },
    { key: 'factor_k', label: 'Factor K', canonicalHeader: 'Factor K', synonyms: ['FACTOR K', 'FACTOR DE CONVERSION K', 'FACTOR CONVERSION K', 'FACTOR DE CONVERSION', 'FACTOR CONVERSION', 'K'] },
    { key: 'ucs', label: 'UCS (MPa)', canonicalHeader: 'UCS', synonyms: ['UCS', 'UCS MPA', 'RCS UCS MPA', 'RCS UCS', 'RCS MPA', 'RCS', 'RCU'] },
    { key: 'isrm', label: 'ISRM Índice R', canonicalHeader: 'ISRM Indice R', synonyms: ['ISRM INDICE R', 'RESISTENCIA ISRM', 'INDICE ISRM', 'ISRM'] },
    { key: 'obs', label: 'Observaciones', canonicalHeader: 'Observaciones', synonyms: ['OBSERVACIONES', 'OBSERVACION', 'COMENTARIOS', 'COMENTARIO', 'OBS'] },
];

export interface PltRegColumnConfig {
    sheet: string;
    header_row_idx: number;
    column_map: Record<string, string>;
}

interface PltImportWizardProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (payload: {
        pltFile: File;
        lggFile: File | null;
        campaigns: string[];
        config?: PltRegColumnConfig;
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

export default function PltImportWizard({ isOpen, onClose, onConfirm }: PltImportWizardProps) {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [filePlt, setFilePlt] = useState<File | null>(null);
    const [fileLgg, setFileLgg] = useState<File | null>(null);
    const [campaigns, setCampaigns] = useState<string[]>([]);
    const [errorPlt, setErrorPlt] = useState<string | null>(null);
    const [errorLgg, setErrorLgg] = useState<string | null>(null);
    const [preview, setPreview] = useState<SimpleWorkbookPreview | null>(null);
    const [loadingPreview, setLoadingPreview] = useState<boolean>(false);
    const [mapState, setMapState] = useState<ColumnMappingState | null>(null);
    const yearOptions = useMemo(() => getDynamicAuditYearCodes(), []);

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setFilePlt(null);
            setFileLgg(null);
            setCampaigns([]);
            setErrorPlt(null);
            setErrorLgg(null);
            setPreview(null);
            setLoadingPreview(false);
            setMapState(null);
        }
    }, [isOpen]);

    const handleSelectPlt = async (picked: File | null) => {
        if (!picked) {
            setFilePlt(null);
            setErrorPlt(null);
            setPreview(null);
            setMapState(null);
            return;
        }
        if (!isValidExcelFile(picked)) {
            setFilePlt(null);
            setPreview(null);
            setMapState(null);
            setErrorPlt('Solo se admiten archivos .xlsx, .xlsm o .xls.');
            return;
        }
        setErrorPlt(null);
        setFilePlt(picked);
        setLoadingPreview(true);
        try {
            const p = await readWorkbookHeaderPreview(picked, 12);
            setPreview(p);
            const best = scoreSheetAndHeader(p, PLT_REG_FIELDS, /ensayo plt|plt[_\s]?r|regular|plt/i);
            setMapState(buildMappingState(p, best.sheetName, PLT_REG_FIELDS, best.headerRowIdx));
        } catch {
            setPreview(null);
            setMapState(null);
            setErrorPlt('No se pudieron leer las hojas del archivo Excel.');
        } finally {
            setLoadingPreview(false);
        }
    };

    const handleSelectLgg = (picked: File | null) => {
        if (!picked) {
            setFileLgg(null);
            setErrorLgg(null);
            return;
        }
        if (!isValidExcelFile(picked)) {
            setFileLgg(null);
            setErrorLgg('Solo se admiten archivos .xlsx, .xlsm o .xls.');
            return;
        }
        setErrorLgg(null);
        setFileLgg(picked);
    };

    const missingReq = mapState
        ? PLT_REG_FIELDS.filter((f) => f.required && mapState.mappings[f.key] === undefined).length
        : 0;
    const mappedCount = mapState
        ? PLT_REG_FIELDS.filter((f) => mapState.mappings[f.key] !== undefined).length
        : 0;

    const handleNext = () => {
        if (step < 3) {
            setStep((step + 1) as 2 | 3);
        } else if (filePlt) {
            onConfirm({
                pltFile: filePlt,
                lggFile: fileLgg,
                campaigns,
                config: mapState ? buildBackendColumnConfig(mapState, PLT_REG_FIELDS) : undefined,
            });
        }
    };

    const summaryItems: ConfirmSummaryItem[] = [
        {
            label: 'Planilla PLT Regulares',
            value: filePlt?.name || '—',
            badge: fmtSize(filePlt),
            tone: 'emerald',
            fullWidth: true,
        },
        {
            label: 'Hoja y columnas',
            value: mapState ? mapState.sheetName : 'Autodetección',
            badge: mapState ? `${mappedCount}/${PLT_REG_FIELDS.length} col` : undefined,
            tone: 'accent',
        },
        {
            label: 'Cruce con LGG',
            value: fileLgg ? fileLgg.name : 'Modo autónomo',
            badge: fmtSize(fileLgg),
            icon: <Layers size={16} aria-hidden="true" />,
            tone: fileLgg ? 'emerald' : 'neutral',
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
            title="Importar PLT Regulares"
            subtitle="Carga la planilla PLT (y opcionalmente LGG), verifica el mapeo y confirma."
            icon={<FileSpreadsheet size={18} aria-hidden="true" />}
            step={step}
            maxWidthClass="max-w-4xl"
            isBusy={loadingPreview}
            canNext={!loadingPreview && (step === 1 ? Boolean(filePlt) : step === 2 ? missingReq === 0 : Boolean(filePlt))}
            nextHint={step === 2 && missingReq > 0 ? `Faltan ${missingReq} columna(s) obligatoria(s).` : null}
            onBack={() => setStep((step - 1) as 1 | 2)}
            onNext={handleNext}
        >
            {step === 1 && (
                <div className="space-y-4">
                    <AuditCampaignChips
                        label="Campañas a visualizar"
                        years={yearOptions}
                        selectedYears={campaigns}
                        onChange={setCampaigns}
                    />

                    <div className="space-y-1.5">
                        <AuditDropzone
                            label="Planilla de Ensayos PLT Regulares"
                            size="lg"
                            accept=".xlsx,.xlsm,.xls"
                            file={filePlt}
                            onFileSelect={handleSelectPlt}
                            required
                            error={errorPlt}
                            disabled={loadingPreview}
                        />
                        {loadingPreview && (
                            <p role="status" className="text-xs audit-accent-text font-semibold flex items-center justify-center gap-1.5">
                                <RefreshCw size={12} className="animate-spin" aria-hidden="true" />
                                Leyendo hojas y encabezados...
                            </p>
                        )}
                    </div>

                    <AuditDropzone
                        label="Base de Logueo General — LGG (opcional)"
                        helperText="Añade LGG para habilitar el cruce de corridas y dureza ISRM"
                        size="md"
                        icon={<Layers size={24} aria-hidden="true" />}
                        accept=".xlsx,.xlsm,.xls"
                        file={fileLgg}
                        onFileSelect={handleSelectLgg}
                        error={errorLgg}
                        statusHint={fileLgg ? 'Cruce LGG activo' : undefined}
                    />
                </div>
            )}

            {step === 2 && (
                <div className="space-y-4">
                    {!mapState || !preview ? (
                        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2 font-semibold">
                            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                            <span>No se pudo previsualizar la hoja. El servidor detectará las columnas automáticamente al iniciar.</span>
                        </div>
                    ) : (
                        <>
                            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200 font-semibold">
                                Verifica que cada columna esperada apunte a la columna correcta del Excel antes de continuar.
                            </div>
                            <AuditColumnMapper
                                title="Ensayos PLT Regulares (34 columnas)"
                                fileName={filePlt?.name || ''}
                                icon={<FileSpreadsheet size={18} aria-hidden="true" />}
                                sheets={preview.sheets}
                                fields={PLT_REG_FIELDS}
                                state={mapState}
                                defaultExpanded
                                onSheetChange={(sname) =>
                                    setMapState(buildMappingState(preview, sname, PLT_REG_FIELDS))
                                }
                                onHeaderRowChange={(rowIdx) =>
                                    setMapState(buildMappingState(preview, mapState.sheetName, PLT_REG_FIELDS, rowIdx))
                                }
                                onMappingChange={(fieldKey, colIdx) => {
                                    setMapState((prev) => {
                                        if (!prev) return prev;
                                        const next = { ...prev.mappings };
                                        if (colIdx === null) delete next[fieldKey];
                                        else next[fieldKey] = colIdx;
                                        return { ...prev, mappings: next };
                                    });
                                }}
                            />
                        </>
                    )}
                </div>
            )}

            {step === 3 && (
                <AuditConfirmSummary
                    title="Listo para iniciar revisión PLT"
                    subtitle="La planilla y las asignaciones de columnas se procesarán en el servidor."
                    items={summaryItems}
                />
            )}
        </AuditWizardModal>
    );
}
