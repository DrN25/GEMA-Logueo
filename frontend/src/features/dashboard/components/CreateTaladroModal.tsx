import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Plus, X } from 'lucide-react';
import type { Taladro } from '../../../types/taladro';
import ProjectMismatchModal from '../../../components/common/ProjectMismatchModal';
import PolicyInput from '../../../components/common/PolicyInput';
import {
  MIN_CAMPANA_YEAR,
  extractCampanaYear,
  getCurrentCalendarYear,
  getMaxCampanaYear,
  persistPreferredCampana,
  resolveDefaultCreationCampana,
} from '../../../utils/campanaUtils';
import {
  PROJECT_ALL_OPTION,
  PROJECT_OPTIONS,
  normalizeConcreteProject,
  resolveDefaultCreationProject,
  type ConcreteProject,
  type ProjectScope,
} from '../../../utils/projectScope';

interface CreateTaladroModalProps {
  isOpen: boolean;
  selectedProject: ProjectScope;
  existingNames: string[];
  checkNameExists?: (name: string) => Promise<{ exists: boolean; proyecto?: string | null }>;
  availableCampanas: string[];
  formatCampanaLabel: (str: string) => string;
  onRegisterCampana?: (yearOrName: string) => Promise<string | null>;
  onCreateTaladro: (newTaladro: Taladro) => void;
  onSwitchProjectScope?: (newScope: ProjectScope) => void;
  onClose: () => void;
}

const toLocalDateStr = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Modal de creación de nuevo sondaje geotécnico con validación de unicidad y alcance de proyecto.
 */
export default function CreateTaladroModal({
  isOpen,
  selectedProject,
  existingNames,
  checkNameExists,
  availableCampanas,
  formatCampanaLabel,
  onRegisterCampana,
  onCreateTaladro,
  onSwitchProjectScope,
  onClose,
}: CreateTaladroModalProps) {
  const [name, setName] = useState('');
  const [proyecto, setProyecto] = useState<ConcreteProject>(() =>
    resolveDefaultCreationProject(selectedProject)
  );
  const [geologo, setGeologo] = useState('');
  const [diametro, setDiametro] = useState('');
  const [inclinacion, setInclinacion] = useState<number | string>('');
  const [campana, setCampana] = useState(() =>
    resolveDefaultCreationCampana(availableCampanas)
  );
  const [showAddCampana, setShowAddCampana] = useState(false);
  const [newCampanaYear, setNewCampanaYear] = useState(() => String(getCurrentCalendarYear() + 1));
  const [campanaAddError, setCampanaAddError] = useState<string | null>(null);
  const [addingCampana, setAddingCampana] = useState(false);
  const [turno, setTurno] = useState('');
  const [remoteDupInfo, setRemoteDupInfo] = useState<{ name: string; proyecto?: string | null } | null>(null);
  const [isCheckingDup, setIsCheckingDup] = useState(false);
  const [pendingMismatchTaladro, setPendingMismatchTaladro] = useState<Taladro | null>(null);
  const [pendingProjectChange, setPendingProjectChange] = useState<ConcreteProject | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setProyecto(resolveDefaultCreationProject(selectedProject));
      setCampana(resolveDefaultCreationCampana(availableCampanas));
      setShowAddCampana(false);
      setCampanaAddError(null);
      setRemoteDupInfo(null);
      setPendingMismatchTaladro(null);
      setPendingProjectChange(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, selectedProject, availableCampanas]);

  const handleAddCampanaYear = async () => {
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
        setCampana(created);
        persistPreferredCampana(created);
      }
      setShowAddCampana(false);
    } finally {
      setAddingCampana(false);
    }
  };

  if (!isOpen) return null;

  const cleanName = name.trim().toUpperCase();
  const isLocalDuplicate = Boolean(cleanName) && existingNames.some((n) => n.toUpperCase() === cleanName);
  const isRemoteDuplicate = Boolean(cleanName) && remoteDupInfo?.name === cleanName;
  const isDuplicate = isLocalDuplicate || isRemoteDuplicate;
  const isProjectMismatch = selectedProject !== PROJECT_ALL_OPTION && proyecto !== selectedProject;

  const buildPayload = (): Taladro => ({
    name: cleanName,
    proyecto,
    geologo,
    diametro,
    inclinacion: inclinacion === '' ? ('' as unknown as number) : Number(inclinacion),
    campana,
    fecha_registro: toLocalDateStr(new Date()),
    collar_este_proyectado: '' as unknown as number,
    collar_norte_proyectado: '' as unknown as number,
    collar_cota_proyectado: '' as unknown as number,
    prof_final_eoh_proyectada: '' as unknown as number,
    comentarios_proyectado: '',
    collar_este: '' as unknown as number,
    collar_norte: '' as unknown as number,
    collar_cota: '' as unknown as number,
    prof_final_eoh: '' as unknown as number,
    comentarios: '',
    turno,
    surveys: [],
    corridas: [],
    discontinuidades: [],
    ensayos_plt: [],
  });

  const finalizeCreate = (payload: Taladro, newScope?: ProjectScope) => {
    persistPreferredCampana(payload.campana);
    if (newScope && onSwitchProjectScope) {
      onSwitchProjectScope(newScope);
    }
    onCreateTaladro(payload);
    setPendingMismatchTaladro(null);
    onClose();
    setName('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cleanName || isDuplicate) return;

    if (checkNameExists) {
      setIsCheckingDup(true);
      try {
        const res = await checkNameExists(cleanName);
        if (res.exists) {
          setRemoteDupInfo({ name: cleanName, proyecto: res.proyecto });
          return;
        }
      } finally {
        setIsCheckingDup(false);
      }
    }

    const payload = buildPayload();
    if (isProjectMismatch) {
      setPendingMismatchTaladro(payload);
      return;
    }

    finalizeCreate(payload);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fade-in text-left">
        <div className="glass-panel w-full max-w-md p-6 rounded-xl border border-navy-800 space-y-4 shadow-2xl bg-navy-900/95">
          <div className="flex justify-between items-center border-b border-navy-800 pb-3">
            <h3 className="text-sm font-black text-slate-100 tracking-wide uppercase">
              Crear Nuevo Sondaje
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 transition-colors p-1 rounded-lg hover:bg-navy-800 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex gap-2.5 p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-300 items-center">
            <Info size={16} className="shrink-0 text-cyan-400" />
            <span>El código ingresado debe ser único en la base de datos.</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                Código del Taladro
              </label>
              <div className="relative">
                <PolicyInput
                  policyModule="collar"
                  policyField="name"
                  required
                  placeholder="ej. FEGT25-001"
                  value={name}
                  onValueChange={(val) => {
                    setName(String(val ?? '').toUpperCase());
                    setRemoteDupInfo(null);
                  }}
                  className={`w-full bg-navy-950 border rounded-lg px-3 py-2 text-slate-100 text-xs focus:outline-none font-bold tracking-wider ${
                    isDuplicate
                      ? 'border-rose-500/80 text-rose-300 focus:ring-1 focus:ring-rose-500'
                      : cleanName
                        ? 'border-emerald-500/80 text-emerald-300 focus:ring-1 focus:ring-emerald-500'
                        : 'border-navy-800 focus:ring-cyan-500'
                  }`}
                />
                {isDuplicate ? (
                  <AlertTriangle size={16} className="absolute right-3 top-2.5 text-rose-500 animate-pulse" />
                ) : cleanName ? (
                  <CheckCircle2 size={16} className="absolute right-3 top-2.5 text-emerald-500" />
                ) : null}
              </div>
              {isDuplicate && (
                <p className="text-xs font-bold text-rose-400 mt-1 flex items-center gap-1">
                  <AlertTriangle size={12} />
                  <span>
                    El código &apos;{cleanName}&apos; ya existe
                    {remoteDupInfo?.proyecto ? ` en ${remoteDupInfo.proyecto}` : ' en la base de datos'}.
                  </span>
                </p>
              )}
              {cleanName && !isDuplicate && (
                <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>Código disponible para creación.</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                  Proyecto
                </label>
                <select
                  id="create-taladro-proyecto"
                  value={proyecto}
                  onChange={(e) => {
                    const nextProj = normalizeConcreteProject(e.target.value) || PROJECT_OPTIONS[0];
                    if (selectedProject !== PROJECT_ALL_OPTION && nextProj !== selectedProject) {
                      setPendingProjectChange(nextProj);
                      return;
                    }
                    setProyecto(nextProj);
                  }}
                  className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2 py-2 text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
                >
                  {PROJECT_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                  Geólogo
                </label>
                <PolicyInput
                  policyModule="collar"
                  policyField="geologo"
                  required
                  value={geologo}
                  onValueChange={(val) => setGeologo(String(val ?? ''))}
                  className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                  Diámetro
                </label>
                <select
                  value={diametro}
                  onChange={(e) => setDiametro(e.target.value)}
                  className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2 py-2 text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
                >
                  <option value="">Sin registrar</option>
                  <option value="HQ3">HQ3</option>
                  <option value="NQ3">NQ3</option>
                  <option value="PQ3">PQ3</option>
                  <option value="HQ">HQ</option>
                  <option value="NQ">NQ</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                  Inclinación (&deg;)
                </label>
                <PolicyInput
                  policyModule="collar"
                  policyField="inclinacion"
                  value={inclinacion}
                  onValueChange={(val) => setInclinacion(val === '' ? '' : Number(val))}
                  className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                    Campaña
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddCampana((prev) => !prev);
                      setCampanaAddError(null);
                    }}
                    title="Registrar nuevo año de campaña en el catálogo"
                    className="inline-flex items-center gap-0.5 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    <Plus size={11} /> Año
                  </button>
                </div>
                <select
                  value={campana}
                  onChange={(e) => {
                    setCampana(e.target.value);
                    persistPreferredCampana(e.target.value);
                  }}
                  className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2 py-2 text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
                >
                  {availableCampanas.map((c) => (
                    <option key={c} value={c}>
                      {formatCampanaLabel(c)}
                    </option>
                  ))}
                </select>
                {showAddCampana && (
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center gap-1">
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
                        className="w-20 bg-navy-950 border border-cyan-500/40 rounded px-2 py-1 text-slate-100 text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500"
                      />
                      <button
                        type="button"
                        disabled={addingCampana}
                        onClick={() => void handleAddCampanaYear()}
                        className="px-2 py-1 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        {addingCampana ? '...' : 'Agregar'}
                      </button>
                    </div>
                    {campanaAddError && (
                      <p className="text-[11px] font-semibold text-red-400">{campanaAddError}</p>
                    )}
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                  Turno
                </label>
                <select
                  value={turno}
                  onChange={(e) => setTurno(e.target.value)}
                  className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2 py-2 text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
                >
                  <option value="">Sin registrar</option>
                  <option value="D">Día</option>
                  <option value="N">Noche</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-4 border-t border-navy-800">
              <button
                type="button"
                onClick={onClose}
                className="bg-navy-900 border border-navy-800 hover:bg-navy-850 text-slate-400 px-4 py-2 rounded-lg text-xs font-semibold transition-all active:scale-95 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!cleanName || isDuplicate || isCheckingDup}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 ${
                  cleanName && !isDuplicate && !isCheckingDup
                    ? 'bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 cursor-pointer'
                    : 'bg-navy-900 border border-navy-800 text-slate-600 cursor-not-allowed opacity-50'
                }`}
              >
                {isCheckingDup ? 'Verificando...' : 'Crear Taladro'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ProjectMismatchModal
        isOpen={Boolean(pendingProjectChange || pendingMismatchTaladro)}
        currentScope={selectedProject}
        targetProject={pendingProjectChange ?? proyecto}
        taladroName={cleanName}
        actionVerb={pendingProjectChange ? 'asignar' : 'crear'}
        onSwitchToTargetAndProceed={() => {
          if (pendingProjectChange) {
            const target = pendingProjectChange;
            setPendingProjectChange(null);
            onSwitchProjectScope?.(target);
            setProyecto(target);
            return;
          }
          if (pendingMismatchTaladro) finalizeCreate(pendingMismatchTaladro, proyecto);
        }}
        onSwitchToTodosAndProceed={() => {
          if (pendingProjectChange) {
            const target = pendingProjectChange;
            setPendingProjectChange(null);
            onSwitchProjectScope?.(PROJECT_ALL_OPTION);
            setProyecto(target);
            return;
          }
          if (pendingMismatchTaladro) finalizeCreate(pendingMismatchTaladro, PROJECT_ALL_OPTION);
        }}
        onCancel={() => {
          setPendingProjectChange(null);
          setPendingMismatchTaladro(null);
        }}
      />
    </>
  );
}
