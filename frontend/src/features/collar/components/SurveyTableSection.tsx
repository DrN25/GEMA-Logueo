import { AlertTriangle, Database, Plus, Trash2, Upload } from 'lucide-react';
import type { Survey } from '../../../types/taladro';

interface SurveyTableSectionProps {
  surveys: Survey[];
  hasInconsistentDepths: boolean;
  eohValue?: number | null;
  isEohEmpty: boolean;
  getInputStyle: (fieldId: string) => string;
  toInputValue: (val: number | string | null | undefined) => string;
  fromInputValue: (valStr: string) => number;
  onSurveyChange: (index: number, field: keyof Survey, value: number) => void;
  onSurveyBlur: (index: number, field: keyof Survey) => void;
  onAddRow: () => void;
  onDeleteRow: (index: number) => void;
  onOpenImportModal: () => void;
}

/**
 * Tabla editable de lecturas de trayectoria (Survey: Profundidad, Dip y Azimut).
 */
export default function SurveyTableSection({
  surveys,
  hasInconsistentDepths,
  eohValue,
  isEohEmpty,
  getInputStyle,
  toInputValue,
  fromInputValue,
  onSurveyChange,
  onSurveyBlur,
  onAddRow,
  onDeleteRow,
  onOpenImportModal,
}: SurveyTableSectionProps) {
  return (
    <div className="glass-panel p-5 rounded-xl border border-navy-800 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-navy-800 pb-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">
            REGISTRO DE SURVEY
          </h3>
          <span className="bg-navy-950 border border-navy-800 text-xs px-2 py-0.5 rounded-full text-slate-400 flex items-center gap-1.5 font-semibold">
            <Database size={12} className="text-cyan-400" />
            <span>
              {surveys.length} {surveys.length === 1 ? 'survey' : 'surveys'}
            </span>
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onOpenImportModal}
            className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 active:scale-95 text-emerald-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <Upload size={14} className="text-emerald-400" />
            <span>Importar Excel</span>
          </button>
          <button
            type="button"
            onClick={onAddRow}
            className="flex items-center gap-1.5 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            <Plus size={14} />
            <span>Agregar lectura</span>
          </button>
        </div>
      </div>

      {hasInconsistentDepths && (
        <div className="flex items-center gap-2.5 p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-medium">
          <AlertTriangle size={16} className="shrink-0" />
          <span>
            Inconsistencia detectada: Tienes registros de profundidad que superan el límite de perforación (EOH:{' '}
            {isEohEmpty ? 'Sin Definir' : `${eohValue} m`}).
          </span>
        </div>
      )}

      <div className="overflow-x-auto w-full">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="text-xs text-slate-400 font-bold uppercase tracking-wider border-b border-navy-800 bg-navy-900/40 h-10">
              <th className="py-2.5 px-6 w-[30%]">
                Profundidad <span className="normal-case text-slate-500">(m)</span>
              </th>
              <th className="py-2.5 px-6 w-[32%]">
                Dip / Inclinación <span className="normal-case text-slate-500">(0-90°)</span>
              </th>
              <th className="py-2.5 px-6 w-[32%]">
                Azimut UTM <span className="normal-case text-slate-500">(0-360°)</span>
              </th>
              <th className="py-2.5 px-4 w-[6%] text-center">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-900/50">
            {surveys.map((survey, index) => (
              <tr
                key={index}
                className="border-b border-navy-900/60 hover:bg-navy-900/20 transition-colors h-12"
              >
                <td className="py-2 px-6">
                  <input
                    id={`survey-depth-${index}`}
                    type="number"
                    value={toInputValue(survey.depth)}
                    onChange={(e) => onSurveyChange(index, 'depth', fromInputValue(e.target.value))}
                    onBlur={() => onSurveyBlur(index, 'depth')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`w-full max-w-xs bg-navy-950/80 border rounded-lg px-3.5 py-2 text-xs font-semibold focus:outline-none ${getInputStyle(`survey-depth-${index}`)}`}
                    placeholder="0.0 m"
                  />
                </td>

                <td className="py-2 px-6">
                  <input
                    id={`survey-dip-${index}`}
                    type="number"
                    step="0.1"
                    value={toInputValue(survey.dip)}
                    onChange={(e) => onSurveyChange(index, 'dip', fromInputValue(e.target.value))}
                    onBlur={() => onSurveyBlur(index, 'dip')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`w-full max-w-xs bg-navy-950/80 border rounded-lg px-3.5 py-2 text-xs font-semibold focus:outline-none ${getInputStyle(`survey-dip-${index}`)}`}
                    placeholder="0.0°"
                  />
                </td>

                <td className="py-2 px-6">
                  <input
                    id={`survey-azimuth-${index}`}
                    type="number"
                    step="0.1"
                    value={toInputValue(survey.azimuth)}
                    onChange={(e) => onSurveyChange(index, 'azimuth', fromInputValue(e.target.value))}
                    onBlur={() => onSurveyBlur(index, 'azimuth')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                    onWheel={(e) => e.currentTarget.blur()}
                    className={`w-full max-w-xs bg-navy-950/80 border rounded-lg px-3.5 py-2 text-xs font-semibold focus:outline-none ${getInputStyle(`survey-azimuth-${index}`)}`}
                    placeholder="0.0°"
                  />
                </td>

                <td className="py-2 px-4 text-center">
                  <button
                    type="button"
                    onClick={() => onDeleteRow(index)}
                    className="p-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40 transition-all duration-200 shadow-sm active:scale-90 flex items-center justify-center mx-auto cursor-pointer"
                    title="Eliminar lectura"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {surveys.length === 0 && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-slate-500 text-xs">
                  Sin lecturas de survey ingresadas. Haz clic en &quot;Agregar lectura&quot; para registrar la inclinación.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
