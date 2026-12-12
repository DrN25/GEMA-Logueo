import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { Taladro } from '../../../types/taladro';

interface CreateTaladroModalProps {
  isOpen: boolean;
  existingNames: string[];
  availableCampanas: string[];
  formatCampanaLabel: (str: string) => string;
  onCreateTaladro: (newTaladro: Taladro) => void;
  onClose: () => void;
}

const toLocalDateStr = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Modal de creación de nuevo sondaje geotécnico con validación en vivo de unicidad.
 */
export default function CreateTaladroModal({
  isOpen,
  existingNames,
  availableCampanas,
  formatCampanaLabel,
  onCreateTaladro,
  onClose,
}: CreateTaladroModalProps) {
  const [name, setName] = useState('');
  const [proyecto, setProyecto] = useState('Proyecto A');
  const [geologo, setGeologo] = useState('RD/RB');
  const [diametro, setDiametro] = useState('HQ3');
  const [inclinacion, setInclinacion] = useState(-60.0);
  const [campana, setCampana] = useState(availableCampanas[0] || '2026');
  const [turno, setTurno] = useState('D');

  if (!isOpen) return null;

  const cleanName = name.trim().toUpperCase();
  const isDuplicate = Boolean(cleanName) && existingNames.some((n) => n.toUpperCase() === cleanName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cleanName || isDuplicate) return;

    onCreateTaladro({
      name: cleanName,
      proyecto,
      geologo,
      diametro,
      inclinacion,
      campana,
      fecha_registro: toLocalDateStr(new Date()),
      collar_este_proyectado: 0.0,
      collar_norte_proyectado: 0.0,
      collar_cota_proyectado: 0.0,
      prof_final_eoh_proyectada: 0.0,
      comentarios_proyectado: '',
      collar_este: 0.0,
      collar_norte: 0.0,
      collar_cota: 0.0,
      prof_final_eoh: 0.0,
      comentarios: '',
      turno,
      surveys: [],
      corridas: [],
      discontinuidades: [],
      ensayos_plt: [],
    });

    onClose();
    setName('');
  };

  return (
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
          <span>El código ingresado debe ser único para cada sondaje.</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
              Código del Taladro
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="ej. FEGT25-001"
                value={name}
                onChange={(e) => setName(e.target.value.toUpperCase())}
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
                <span>El código &apos;{cleanName}&apos; ya existe en el proyecto.</span>
              </p>
            )}
            {cleanName && !isDuplicate && (
              <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
                <CheckCircle2 size={12} />
                <span>Código único disponible para creación.</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                Proyecto
              </label>
              <select
                value={proyecto}
                onChange={(e) => setProyecto(e.target.value)}
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2 py-2 text-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
              >
                <option value="Proyecto A">Proyecto A</option>
                <option value="Proyecto B">Proyecto B</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                Geólogo
              </label>
              <input
                type="text"
                required
                value={geologo}
                onChange={(e) => setGeologo(e.target.value)}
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
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2 py-2 text-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
              >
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
              <input
                type="number"
                step="0.1"
                required
                value={inclinacion}
                onChange={(e) => setInclinacion(parseFloat(e.target.value) || 0)}
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-3 py-2 text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                Campaña
              </label>
              <select
                value={campana}
                onChange={(e) => setCampana(e.target.value)}
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2 py-2 text-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
              >
                {availableCampanas.map((c) => (
                  <option key={c} value={c}>
                    {formatCampanaLabel(c)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                Turno
              </label>
              <select
                value={turno}
                onChange={(e) => setTurno(e.target.value)}
                className="w-full bg-navy-950 border border-navy-800 rounded-lg px-2 py-2 text-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-semibold"
              >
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
              disabled={!cleanName || isDuplicate}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 ${
                cleanName && !isDuplicate
                  ? 'bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 cursor-pointer'
                  : 'bg-navy-900 border border-navy-800 text-slate-600 cursor-not-allowed opacity-50'
              }`}
            >
              Crear Taladro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
