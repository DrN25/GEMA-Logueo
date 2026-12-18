import { useState, useEffect, useMemo } from 'react';
import { MapPin, Edit2, Lock, Plus, X, Info, FileSpreadsheet } from 'lucide-react';
import ExcelImportModal, { type ExcelImportType } from '../../components/common/ExcelImportModal';
import SectionHeader from '../../components/ui/SectionHeader';
import SurveyTableSection from './components/SurveyTableSection';
import RenameTaladroModal from './components/RenameTaladroModal';
import ProjectMismatchModal from '../../components/common/ProjectMismatchModal';
import PolicyInput from '../../components/common/PolicyInput';
import type { ValidationAlert } from '../../types/validation';
import type { Survey, Collar } from '../../types/taladro';
import {
  MIN_CAMPANA_YEAR,
  extractCampanaYear,
  getCurrentCalendarYear,
  getDynamicFallbackCampanas,
  getMaxCampanaYear,
} from '../../utils/campanaUtils';
import {
  PROJECT_ALL_OPTION,
  PROJECT_OPTIONS,
  normalizeConcreteProject,
  type ConcreteProject,
  type ProjectScope,
} from '../../utils/projectScope';

interface CollarSurveyFormProps {
  collar: Collar;
  surveys: Survey[];
  alerts: ValidationAlert[];
  onCollarChange: (collar: Collar) => void;
  onSurveysChange: (surveys: Survey[]) => void;
  existingTaladrosNames?: string[];
  checkNameExists?: (name: string) => Promise<boolean>;
  availableCampanas?: string[];
  onRegisterCampana?: (yearOrName: string) => Promise<string | null>;
  selectedProject?: ProjectScope;
  onSwitchProjectScope?: (newScope: ProjectScope) => void;
}

export default function CollarSurveyForm({
  collar,
  surveys,
  alerts,
  onCollarChange,
  onSurveysChange,
  existingTaladrosNames = [],
  checkNameExists,
  availableCampanas = getDynamicFallbackCampanas(),
  onRegisterCampana,
  selectedProject = PROJECT_ALL_OPTION,
  onSwitchProjectScope,
}: CollarSurveyFormProps) {
  const [showAddCampana, setShowAddCampana] = useState(false);
  const [newCampanaYear, setNewCampanaYear] = useState(() => String(getCurrentCalendarYear() + 1));
  const [campanaAddError, setCampanaAddError] = useState<string | null>(null);
  const [addingCampana, setAddingCampana] = useState(false);

  // --- Objetos de Respaldo Seguros ---
  const safeCollar: Collar = collar || {
    name: '',
    proyecto: '',
    geologo: '',
    diametro: '',
    inclinacion: '' as unknown as number,
    campana: '',
    fecha_registro: '',
    // Proyectado
    collar_este_proyectado: '' as unknown as number,
    collar_norte_proyectado: '' as unknown as number,
    collar_cota_proyectado: '' as unknown as number,
    prof_final_eoh_proyectada: '' as unknown as number,
    comentarios_proyectado: '',
    // Oficial
    collar_este: '' as unknown as number,
    collar_norte: '' as unknown as number,
    collar_cota: '' as unknown as number,
    prof_final_eoh: '' as unknown as number,
    comentarios: '',
    turno: ''
  };

  const safeSurveys = surveys || [];
  const safeAlerts = alerts || [];

  // --- Modal de Renombrado & Conflicto de Proyecto ---
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [pendingProjectChange, setPendingProjectChange] = useState<ConcreteProject | null>(null);
  const [tempName, setTempName] = useState(safeCollar.name || '');
  const [activeImportType, setActiveImportType] = useState<
    Extract<ExcelImportType, 'SURVEY' | 'COLLAR_PROYECTADO' | 'COLLAR_OFICIAL'> | null
  >(null);
  const [renameNotification, setRenameNotification] = useState<{ oldName: string; newName: string } | null>(null);

  useEffect(() => {
    setTempName(safeCollar.name || '');
  }, [safeCollar.name]);

  const cleanTempName = tempName.trim().toUpperCase();
  const currentCode = (safeCollar.name || '').trim().toUpperCase();

  // Verificación de unicidad contra el servidor (debounce 200ms, patrón Mapeo),
  // con fallback a la lista local de la página actual.
  const [serverDuplicate, setServerDuplicate] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!cleanTempName || cleanTempName === currentCode) {
      setServerDuplicate(false);
      return;
    }
    setServerDuplicate(false);
    const timer = setTimeout(() => {
      checkNameExists?.(cleanTempName)
        .then(exists => { if (!cancelled) setServerDuplicate(exists); })
        .catch(() => {});
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [cleanTempName, currentCode, checkNameExists]);

  const isDuplicateName = useMemo(() => {
    if (!cleanTempName || cleanTempName === currentCode) return false;
    const localDup = existingTaladrosNames.some(
      n => n.trim().toUpperCase() === cleanTempName && n.trim().toUpperCase() !== currentCode
    );
    return localDup || serverDuplicate;
  }, [cleanTempName, currentCode, existingTaladrosNames, serverDuplicate]);

  const isEmptyName = !cleanTempName;
  const isNameChanged = cleanTempName !== currentCode;
  const isValidNewName = isNameChanged && !isDuplicateName && !isEmptyName;

  const handleApplyRename = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isValidNewName) return;
    const oldCode = safeCollar.name;
    onCollarChange({ ...safeCollar, name: cleanTempName });
    setIsRenameModalOpen(false);
    setRenameNotification({ oldName: oldCode, newName: cleanTempName });
  };



  const isEmptyValue = (val: number | string | null | undefined): boolean => {
    return val === undefined || val === null || val === '';
  };

  const isCollarEmptyValue = (val: number | string | null | undefined): boolean => {
    return val === undefined || val === null || val === '';
  };

  // --- Cambios en tiempo de escritura (onChange) sin clamping ni conversión silenciosa ---
  const handleCollarChangeWithClamping = (field: keyof Collar, rawValue: number) => {
    onCollarChange({ ...safeCollar, [field]: rawValue });
  };

  const handleSurveyChangeNoClamping = (index: number, field: keyof Survey, rawValue: number) => {
    const updated = [...safeSurveys];
    updated[index] = { ...updated[index], [field]: rawValue };
    onSurveysChange(updated);
  };

  // --- Manejo de pérdida de foco (onBlur) en el EOH ---
  const handleEOHBlur = () => {
    // Se preservan los surveys reales sin truncamiento artificial,
    // permitiendo que el motor QA/QC y el banner de inconsistencia alerten si un survey excede el EOH.
  };

  // --- Manejo de pérdida de foco (onBlur) en las celdas de la tabla de survey ---
  const handleSurveyBlur = (index: number, field: keyof Survey) => {
    const survey = safeSurveys[index];
    if (!survey || isEmptyValue(survey[field])) return;

    const value = Number(survey[field]);
    if (isNaN(value)) return;

    // Se preserva el valor real ingresado sin clamping para que las reglas QA/QC
    // (SURVEY_DEPTH_EXCEDE_EOH, SURVEY_DIP_RANGO, SURVEY_AZIMUTH_RANGO) puedan
    // evaluar la entrada y mostrar las alertas rojas y advertencias correspondientes.
    const updated = [...safeSurveys];
    updated[index] = { ...updated[index], [field]: value };
    onSurveysChange(updated);
  };

  // --- Lógica de Creación Inteligente de Lecturas ---
  const addSurveyRow = () => {
    if (safeSurveys.length === 0) {
      const newSurvey: Survey = {
        depth: 0,
        dip: 0,
        azimuth: 0
      };
      onSurveysChange([newSurvey]);
    } else {
      const lastRow = safeSurveys[safeSurveys.length - 1];
      const eoh = safeCollar.prof_final_eoh;

      const defaultDepth = (!isCollarEmptyValue(eoh)) ? eoh! : 0;

      const newSurvey: Survey = {
        depth: defaultDepth,
        dip: lastRow ? lastRow.dip : 0,
        azimuth: lastRow ? lastRow.azimuth : 0
      };
      onSurveysChange([...safeSurveys, newSurvey]);
    }
  };

  const deleteSurveyRow = (index: number) => {
    const updated = safeSurveys.filter((_, i) => i !== index);
    onSurveysChange(updated);
  };

  // --- Estilos de Alertas ---
  const getInputStyle = (fieldId: string) => {
    const parentAlert = safeAlerts.find(a => a.fieldId === fieldId || a.fieldId === `header-${fieldId}` || a.field === fieldId);
    if (!parentAlert) {
      return 'border-navy-800 bg-navy-950/80 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 text-slate-100';
    }
    const isCritical = parentAlert.type === 'CRITICAL' || (parentAlert.type as string) === 'CRITICA' || (parentAlert.type as string) === 'ALERTA';
    if (isCritical) {
      return 'border-rose-500/80 text-rose-300 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20 bg-rose-500/10';
    }
    return 'border-amber-500/80 text-amber-300 focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 bg-amber-500/10';
  };

  // Verifica si alguna lectura actual excede el EOH para la barra de advertencia
  const hasInconsistentDepths = safeSurveys.some(
    s => !isEmptyValue(s.depth) && !isCollarEmptyValue(safeCollar.prof_final_eoh) && Number(s.depth) > Number(safeCollar.prof_final_eoh!)
  );

  return (
    <div className="space-y-4 select-none w-full">
      <SectionHeader
        icon={<MapPin size={18} />}
        title="Collar & Survey de Sondaje"
        subtitle="Ubicación espacial, coordenadas del collar y lecturas de trayectoria (Dip / Azimut)"
      />

      {renameNotification && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs shadow-md animate-fade-in">
          <div className="flex items-center gap-3">
            <Info size={18} className="text-cyan-400 shrink-0" />
            <div>
              <p className="font-bold text-slate-100">
                Sondaje renombrado localmente: <span className="line-through text-slate-400">{renameNotification.oldName}</span> &rarr; <span className="text-cyan-300 font-black">{renameNotification.newName}</span>
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                El cambio se encuentra resguardado en la memoria de la aplicación. Para actualizar la base de datos SQL Server, recuerde presionar <strong>"Guardar Cambios"</strong> en la barra superior.
              </p>
            </div>
          </div>
          <button
            onClick={() => setRenameNotification(null)}
            className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-navy-800 transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Identificación del Taladro */}
      <div className="glass-panel p-5 rounded-xl border border-navy-800 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-9 gap-4 items-end">
        {/* Código del Taladro */}
        <div className="space-y-1.5 lg:col-span-3">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">
            Código de Taladro
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <input
                id="input-sondaje-name"
                type="text"
                readOnly
                value={safeCollar.name}
                className="w-full bg-navy-950/90 border border-navy-800 rounded-lg pl-8 pr-3 py-2 text-cyan-300 font-black tracking-wide text-sm cursor-not-allowed select-all shadow-inner"
              />
              <Lock size={14} className="absolute left-2.5 top-2.5 text-cyan-500/70" />
            </div>
            <button
              type="button"
              onClick={() => {
                setTempName(safeCollar.name || '');
                setIsRenameModalOpen(true);
              }}
              className="flex items-center gap-1.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 px-3.5 py-2 rounded-lg text-xs font-bold transition-all active:scale-95 shadow-sm whitespace-nowrap"
              title="Renombrar código de taladro"
            >
              <Edit2 size={13} />
              <span>Editar</span>
            </button>
          </div>
        </div>

        {/* Proyecto */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Proyecto</label>
          <select
            id="header-proyecto"
            value={normalizeConcreteProject(safeCollar.proyecto) || safeCollar.proyecto || ''}
            onChange={(e) => {
              const nextRaw = e.target.value;
              const nextProj = normalizeConcreteProject(nextRaw);
              if (
                selectedProject !== PROJECT_ALL_OPTION &&
                nextProj &&
                nextProj !== selectedProject
              ) {
                setPendingProjectChange(nextProj);
                return;
              }
              onCollarChange({ ...safeCollar, proyecto: nextProj || nextRaw });
            }}
            className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 font-semibold cursor-pointer transition-all"
          >
            {!safeCollar.proyecto && (
              <option value="" className="py-1.5">Seleccione...</option>
            )}
            {safeCollar.proyecto && !PROJECT_OPTIONS.includes(safeCollar.proyecto as any) && (
              <option value={safeCollar.proyecto} className="py-1.5">
                {safeCollar.proyecto}
              </option>
            )}
            {PROJECT_OPTIONS.map((p) => (
              <option key={p} value={p} className="py-1.5">{p}</option>
            ))}
          </select>
        </div>

        {/* Geólogo */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Geólogo</label>
          <PolicyInput
            id="header-geologo"
            policyModule="collar"
            policyField="geologo"
            value={safeCollar.geologo || ''}
            onValueChange={(val) => onCollarChange({ ...safeCollar, geologo: String(val ?? '') })}
            className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 font-semibold transition-all"
            placeholder="Geólogo"
          />
        </div>

        {/* Campaña */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Campaña</label>
            <button
              type="button"
              onClick={() => {
                setShowAddCampana((prev) => !prev);
                setCampanaAddError(null);
              }}
              title="Registrar nuevo año de campaña"
              className="inline-flex items-center gap-0.5 text-xs font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              <Plus size={12} /> Año
            </button>
          </div>
          {(() => {
            const currentYear = extractCampanaYear(safeCollar.campana);
            const matchedOption = currentYear !== null
              ? availableCampanas.find((c) => extractCampanaYear(c) === currentYear)
              : availableCampanas.find((c) => c === safeCollar.campana);
            const selectValue = matchedOption || safeCollar.campana || '';
            return (
              <select
                id="header-campana"
                value={selectValue}
                onChange={(e) => onCollarChange({ ...safeCollar, campana: e.target.value })}
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 font-semibold cursor-pointer transition-all"
              >
                {safeCollar.campana && !matchedOption && (
                  <option value={safeCollar.campana} className="py-1.5">
                    {safeCollar.campana.replace(/^CAMPAÑA\s*/i, '').replace(/^CAMPAÑA_/i, '').trim()}
                  </option>
                )}
                {availableCampanas.map((c) => (
                  <option key={c} value={c} className="py-1.5">
                    {c.replace(/^CAMPAÑA\s*/i, '').replace(/^CAMPAÑA_/i, '').trim()}
                  </option>
                ))}
              </select>
            );
          })()}
          {showAddCampana && (
            <div className="pt-1 space-y-1">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={newCampanaYear}
                  onChange={(e) => {
                    setNewCampanaYear(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setCampanaAddError(null);
                  }}
                  placeholder={String(getCurrentCalendarYear() + 1)}
                  className="w-24 bg-navy-950 border border-cyan-500/40 rounded-lg px-2.5 py-1.5 text-slate-100 text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
                <button
                  type="button"
                  disabled={addingCampana}
                  onClick={async () => {
                    const parsedYear = extractCampanaYear(newCampanaYear);
                    const maxYear = getMaxCampanaYear();
                    if (parsedYear === null) {
                      setCampanaAddError(`Año inválido (${MIN_CAMPANA_YEAR}–${maxYear}).`);
                      return;
                    }
                    setCampanaAddError(null);
                    setAddingCampana(true);
                    try {
                      const created = onRegisterCampana
                        ? await onRegisterCampana(String(parsedYear))
                        : `Campaña ${parsedYear}`;
                      if (created) {
                        onCollarChange({ ...safeCollar, campana: created });
                      }
                      setShowAddCampana(false);
                    } finally {
                      setAddingCampana(false);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {addingCampana ? '...' : 'Agregar'}
                </button>
              </div>
              {campanaAddError && (
                <p className="text-xs font-semibold text-red-400">{campanaAddError}</p>
              )}
            </div>
          )}
        </div>

        {/* Turno */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Turno</label>
          <select
            id="header-turno"
            value={safeCollar.turno || ''}
            onChange={(e) => onCollarChange({ ...safeCollar, turno: e.target.value })}
            className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 font-semibold cursor-pointer transition-all"
          >
            <option value="" className="py-1.5">Sin registrar</option>
            <option value="D" className="py-1.5">Día</option>
            <option value="N" className="py-1.5">Noche</option>
          </select>
        </div>

        {/* Diámetro */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Diámetro</label>
          <select
            id="header-diametro"
            value={safeCollar.diametro?.trim() || ''}
            onChange={(e) => onCollarChange({ ...safeCollar, diametro: e.target.value })}
            className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 font-semibold cursor-pointer transition-all"
          >
            <option value="">Sin registrar</option>
            {safeCollar.diametro?.trim() && !['HQ3', 'NQ3', 'PQ3', 'HQ', 'NQ', 'PQ'].includes(safeCollar.diametro.trim()) && (
              <option value={safeCollar.diametro.trim()}>{safeCollar.diametro.trim()}</option>
            )}
            <option value="HQ3" className="py-1.5">HQ3</option>
            <option value="NQ3" className="py-1.5">NQ3</option>
            <option value="PQ3" className="py-1.5">PQ3</option>
            <option value="HQ" className="py-1.5">HQ</option>
            <option value="NQ" className="py-1.5">NQ</option>
            <option value="PQ" className="py-1.5">PQ</option>
          </select>
        </div>

        {/* Inclinación / Dip (°) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Inclinación (°)</label>
          <PolicyInput
            id="header-inclinacion"
            policyModule="collar"
            policyField="inclinacion"
            value={safeCollar.inclinacion}
            onValueChange={(val) => onCollarChange({ ...safeCollar, inclinacion: val })}
            className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 font-semibold transition-all"
            placeholder="-60"
          />
        </div>
      </div>

      {/* Grid de Collar: Proyectado vs Oficial */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* REGISTRO DE COLLAR PROYECTADO */}
        <div className="glass-panel p-5 rounded-xl border border-navy-800/80 space-y-4 bg-navy-900/10">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800 pb-2">
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
              REGISTRO DE COLLAR PROYECTADO
            </h3>
            <button
              type="button"
              onClick={() => setActiveImportType('COLLAR_PROYECTADO')}
              className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 active:scale-95 text-emerald-400 px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
              title="Importar coordenadas proyectadas desde Excel"
            >
              <FileSpreadsheet size={14} />
              <span>Importar Excel</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Este Proyectado */}
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Este Proyectado (X - m)
              </label>
              <PolicyInput
                id="header-collar_este_proyectado"
                policyModule="collar"
                policyField="collar_este_proyectado"
                value={safeCollar.collar_este_proyectado}
                onValueChange={(val) => handleCollarChangeWithClamping('collar_este_proyectado', val)}
                className={`w-full bg-navy-900 border rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 ${getInputStyle('collar_este_proyectado')}`}
                placeholder="Vacío"
              />
            </div>

            {/* Norte Proyectado */}
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Norte Proyectado (Y - m)
              </label>
              <PolicyInput
                id="header-collar_norte_proyectado"
                policyModule="collar"
                policyField="collar_norte_proyectado"
                value={safeCollar.collar_norte_proyectado}
                onValueChange={(val) => handleCollarChangeWithClamping('collar_norte_proyectado', val)}
                className={`w-full bg-navy-900 border rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 ${getInputStyle('collar_norte_proyectado')}`}
                placeholder="Vacío"
              />
            </div>

            {/* Cota Proyectada */}
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Cota Proyectada (Z - msnm)
              </label>
              <PolicyInput
                id="header-collar_cota_proyectado"
                policyModule="collar"
                policyField="collar_cota_proyectado"
                value={safeCollar.collar_cota_proyectado}
                onValueChange={(val) => handleCollarChangeWithClamping('collar_cota_proyectado', val)}
                className={`w-full bg-navy-900 border rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 ${getInputStyle('collar_cota_proyectado')}`}
                placeholder="Vacío"
              />
            </div>

            {/* Profundidad Final EOH Proyectada */}
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Prof. EOH Proyectada (m)
              </label>
              <PolicyInput
                id="header-prof_final_eoh_proyectada"
                policyModule="collar"
                policyField="prof_final_eoh_proyectada"
                value={safeCollar.prof_final_eoh_proyectada}
                onValueChange={(val) => handleCollarChangeWithClamping('prof_final_eoh_proyectada', val)}
                className={`w-full bg-navy-900 border rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 ${getInputStyle('prof_final_eoh_proyectada')}`}
                placeholder="Vacío"
              />
            </div>

            {/* Comentarios Proyectado */}
            <div className="space-y-1.5 col-span-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Comentarios Proyectado
              </label>
              <textarea
                maxLength={500}
                value={safeCollar.comentarios_proyectado || ''}
                onChange={(e) => onCollarChange({ ...safeCollar, comentarios_proyectado: e.target.value })}
                rows={2}
                className="w-full bg-navy-950/80 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 placeholder-slate-600 font-medium  transition-all"
                placeholder="Notas o comentarios sobre la perforación proyectada..."
              />
            </div>
          </div>
        </div>

        {/* REGISTRO DE COLLAR OFICIAL */}
        <div className="glass-panel p-5 rounded-xl border border-navy-800/80 space-y-4 bg-navy-900/10">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800 pb-2">
            <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              REGISTRO DE COLLAR OFICIAL
            </h3>
            <button
              type="button"
              onClick={() => setActiveImportType('COLLAR_OFICIAL')}
              className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 active:scale-95 text-emerald-400 px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
              title="Importar coordenadas oficiales desde Excel"
            >
              <FileSpreadsheet size={14} />
              <span>Importar Excel</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Este Oficial */}
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Este Oficial (X - m)
              </label>
              <PolicyInput
                id="header-collar_este"
                policyModule="collar"
                policyField="collar_este"
                value={safeCollar.collar_este}
                onValueChange={(val) => handleCollarChangeWithClamping('collar_este', val)}
                className={`w-full bg-navy-900 border rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 ${getInputStyle('collar_este')}`}
                placeholder="Vacío"
              />
            </div>

            {/* Norte Oficial */}
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Norte Oficial (Y - m)
              </label>
              <PolicyInput
                id="header-collar_norte"
                policyModule="collar"
                policyField="collar_norte"
                value={safeCollar.collar_norte}
                onValueChange={(val) => handleCollarChangeWithClamping('collar_norte', val)}
                className={`w-full bg-navy-900 border rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 ${getInputStyle('collar_norte')}`}
                placeholder="Vacío"
              />
            </div>

            {/* Cota Oficial */}
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Cota Oficial (Z - msnm)
              </label>
              <PolicyInput
                id="header-collar_cota"
                policyModule="collar"
                policyField="collar_cota"
                value={safeCollar.collar_cota}
                onValueChange={(val) => handleCollarChangeWithClamping('collar_cota', val)}
                className={`w-full bg-navy-900 border rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 ${getInputStyle('collar_cota')}`}
                placeholder="Vacío"
              />
            </div>

            {/* Profundidad Final EOH Oficial */}
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Prof. Final EOH Oficial (m)
              </label>
              <PolicyInput
                id="header-prof_final_eoh"
                policyModule="collar"
                policyField="prof_final_eoh"
                value={safeCollar.prof_final_eoh}
                onValueChange={(val) => handleCollarChangeWithClamping('prof_final_eoh', val)}
                onBlur={handleEOHBlur}
                className={`w-full bg-navy-900 border rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 ${getInputStyle('prof_final_eoh')}`}
                placeholder="Vacío"
              />
            </div>

            {/* Comentarios Oficial */}
            <div className="space-y-1.5 col-span-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Comentarios
              </label>
              <textarea
                maxLength={500}
                value={safeCollar.comentarios || ''}
                onChange={(e) => onCollarChange({ ...safeCollar, comentarios: e.target.value })}
                rows={2}
                className="w-full bg-navy-950/80 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 placeholder-slate-600 font-medium  transition-all"
                placeholder="Notas o comentarios sobre la perforación oficial final..."
              />
            </div>
          </div>
        </div>
      </div>

      <SurveyTableSection
        surveys={safeSurveys}
        hasInconsistentDepths={hasInconsistentDepths}
        eohValue={safeCollar.prof_final_eoh}
        isEohEmpty={isCollarEmptyValue(safeCollar.prof_final_eoh)}
        getInputStyle={getInputStyle}
        onSurveyChange={handleSurveyChangeNoClamping}
        onSurveyBlur={handleSurveyBlur}
        onAddRow={addSurveyRow}
        onDeleteRow={deleteSurveyRow}
        onOpenImportModal={() => setActiveImportType('SURVEY')}
      />

      {activeImportType && (
        <ExcelImportModal
          isOpen={true}
          onClose={() => setActiveImportType(null)}
          activeTaladroName={safeCollar.name}
          importType={activeImportType}
          onImport={(importedRows: any[]) => {
            if (activeImportType === 'SURVEY') {
              onSurveysChange(importedRows);
              return;
            }
            const imported = importedRows[0];
            if (!imported) return;
            if (activeImportType === 'COLLAR_PROYECTADO') {
              onCollarChange({
                ...safeCollar,
                ...(imported.este !== undefined ? { collar_este_proyectado: imported.este } : {}),
                ...(imported.norte !== undefined ? { collar_norte_proyectado: imported.norte } : {}),
                ...(imported.cota !== undefined ? { collar_cota_proyectado: imported.cota } : {}),
                ...(imported.eoh !== undefined ? { prof_final_eoh_proyectada: imported.eoh } : {}),
                ...(imported.comentarios !== undefined ? { comentarios_proyectado: imported.comentarios } : {}),
              });
            } else if (activeImportType === 'COLLAR_OFICIAL') {
              onCollarChange({
                ...safeCollar,
                ...(imported.este !== undefined ? { collar_este: imported.este } : {}),
                ...(imported.norte !== undefined ? { collar_norte: imported.norte } : {}),
                ...(imported.cota !== undefined ? { collar_cota: imported.cota } : {}),
                ...(imported.eoh !== undefined ? { prof_final_eoh: imported.eoh } : {}),
                ...(imported.comentarios !== undefined ? { comentarios: imported.comentarios } : {}),
              });
            }
          }}
        />
      )}

      <RenameTaladroModal
        isOpen={isRenameModalOpen}
        currentName={safeCollar.name}
        tempName={tempName}
        onTempNameChange={setTempName}
        isDuplicateName={isDuplicateName}
        isEmptyName={isEmptyName}
        isNameChanged={isNameChanged}
        isValidNewName={isValidNewName}
        onSubmit={handleApplyRename}
        onClose={() => setIsRenameModalOpen(false)}
      />

      <ProjectMismatchModal
        isOpen={Boolean(pendingProjectChange)}
        currentScope={selectedProject}
        targetProject={pendingProjectChange || 'Ferrobamba'}
        taladroName={safeCollar.name}
        actionVerb="asignar"
        onSwitchToTargetAndProceed={() => {
          const target = pendingProjectChange;
          setPendingProjectChange(null);
          if (!target) return;
          onSwitchProjectScope?.(target);
          onCollarChange({ ...safeCollar, proyecto: target });
        }}
        onSwitchToTodosAndProceed={() => {
          const target = pendingProjectChange;
          setPendingProjectChange(null);
          if (!target) return;
          onSwitchProjectScope?.(PROJECT_ALL_OPTION);
          onCollarChange({ ...safeCollar, proyecto: target });
        }}
        onCancel={() => setPendingProjectChange(null)}
      />
    </div>
  );
}