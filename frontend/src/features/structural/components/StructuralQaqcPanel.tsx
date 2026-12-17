import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle,
  Layers,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  Zap,
  Tag
} from 'lucide-react';
import type { ValidationAlert } from '../../../types/validation';
import {
  QaqcAlertFilterBar,
} from '../../../components/common/QaqcAlertFilterBar';
import {
  normalizeSeverityKey,
  type QaqcSeverityFilter,
} from '../../../utils/qaqcHelpers';
import type { Discontinuidad } from '../structuralColumns';
import { KpiCard } from '../../../components/ui/KpiCard';

interface StructuralQaqcPanelProps {
  discontinuidades: Discontinuidad[];
  alerts: ValidationAlert[];
  onFocusField?: (fieldId: string) => void;
  onSwitchTab?: (tab: 'lgest' | 'qaqc') => void;
  darkMode?: boolean;
}

const safeFloat = (val: any, fallback = 0.0): number => {
  const parsed = parseFloat(val);
  return isNaN(parsed) || !isFinite(parsed) ? fallback : parsed;
};

export default function StructuralQaqcPanel({
  discontinuidades = [],
  alerts = [],
  onFocusField,
  onSwitchTab,
  darkMode: _darkMode = true
}: StructuralQaqcPanelProps) {
  const [severityFilter, setSeverityFilter] = useState<QaqcSeverityFilter>('ALL');
  try {
    const safeDiscs = Array.isArray(discontinuidades) ? discontinuidades : [];
    const safeAlerts = Array.isArray(alerts) ? alerts : [];

    // Filter structural-only alerts (supports both SSOT `section === 'ESTRUCTURAL'` / `struct-cell-*` and legacy `struct-*`)
    const structuralAlerts = safeAlerts.filter(a => {
      if (!a) return false;
      if (a.section === 'ESTRUCTURAL') return true;
      const target = a.fieldId ?? a.field ?? '';
      return target.startsWith('struct-');
    });

    // Map alert fields to display titles
    const getAlertContext = (fieldId: string) => {
      if (!fieldId) return { column: 'General' };

      const parts = fieldId.split('-'); // e.g. struct-cell-jrc10-0 or struct-jrc10-0
      const key = parts[1] === 'cell' && parts.length >= 4 ? parts[2] : parts[1];
      let column = 'General';
      switch (key) {
        case 'taladro': column = 'Taladro'; break;
        case 'de': column = 'De'; break;
        case 'a': column = 'A'; break;
        case 'profundidad': column = 'Profundidad'; break;
        case 'lito1': column = 'Lito 1'; break;
        case 'lito2': column = 'Lito 2'; break;
        case 'lito3': column = 'Lito 3'; break;
        case 'tipo_estructura': column = 'Tipo Estructura'; break;
        case 'alfa': column = 'Alfa'; break;
        case 'beta': column = 'Beta'; break;
        case 'dip': column = 'Dip'; break;
        case 'azimuth': column = 'Azimuth'; break;
        case 'forma': column = 'Forma'; break;
        case 'rugosidad': column = 'Rugosidad'; break;
        case 'jrc10': column = 'JRC10'; break;
        case 'abertura': column = 'Abertura'; break;
        case 'weathering': column = 'Intemperismo'; break;
        case 'espesor': column = 'Espesor'; break;
        case 'relleno1': column = 'Relleno 1'; break;
        case 'relleno2': column = 'Relleno 2'; break;
        case 'dureza_pared': column = 'Dureza pared'; break;
        case 'agua': column = 'Presencia Agua'; break;
        case 'geotecnico': column = 'Geotécnico'; break;
        case 'comentario': column = 'Comentario'; break;
        case 'campana': column = 'Campaña'; break;
      }
      return { column };
    };

    // --- Calculations ---
    const totalEstrucs = safeDiscs.length;

    let sumAlfa = 0;
    let validAlfaCount = 0;
    let sumBeta = 0;
    let validBetaCount = 0;
    let sumJrc = 0;
    let validJrcCount = 0;

    safeDiscs.forEach(d => {
      if (d.alfa !== '' && d.alfa !== undefined && d.alfa !== null) {
        const alfaVal = safeFloat(d.alfa, -1);
        if (alfaVal !== -1) {
          sumAlfa += alfaVal;
          validAlfaCount++;
        }
      }

      if (d.beta !== '' && d.beta !== undefined && d.beta !== null) {
        const betaVal = safeFloat(d.beta, -1);
        if (betaVal !== -1) {
          sumBeta += betaVal;
          validBetaCount++;
        }
      }

      if (d.jrc10 !== '' && d.jrc10 !== undefined && d.jrc10 !== null) {
        const jrcVal = safeFloat(d.jrc10, -1);
        if (jrcVal !== -1) {
          sumJrc += jrcVal;
          validJrcCount++;
        }
      }
    });

    const avgAlfa = validAlfaCount > 0 ? sumAlfa / validAlfaCount : 0.0;
    const avgBeta = validBetaCount > 0 ? sumBeta / validBetaCount : 0.0;
    const avgJrc = validJrcCount > 0 ? sumJrc / validJrcCount : 0.0;

    const criticalCount = structuralAlerts.filter(a => a.type === 'CRITICAL' || a.type === 'CRITICA' || a.type === 'ALERTA').length;
    const warningCount = structuralAlerts.filter(a => a.type === 'WARNING' || a.type === 'ADVERTENCIA').length;
    const vacioCount = structuralAlerts.filter(a => a.type === 'VACIO').length;

    const handleAlertFix = (fieldId: string) => {
      if (onSwitchTab) {
        onSwitchTab('lgest');
      }
      setTimeout(() => {
        if (onFocusField) {
          onFocusField(fieldId);
        }
      }, 80);
    };

    return (
      <div className="space-y-6 pb-12 animate-fade-in text-slate-200">
        {/* KPI Dashboard Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiCard
            tone="cyan"
            layout="stack"
            label="Estructuras"
            value={totalEstrucs}
            subtitle="Registros estructurales"
            icon={<Layers size={15} />}
          />

          <KpiCard
            tone="amber"
            layout="stack"
            label="Ángulos Promedio"
            value={`${avgAlfa.toFixed(1)}° / ${avgBeta.toFixed(1)}°`}
            subtitle="Alfa (α) · Beta (β)"
            icon={<Zap size={15} />}
          />

          <KpiCard
            tone="violet"
            layout="stack"
            label="JRC10 Promedio"
            value={avgJrc.toFixed(1)}
            subtitle="Rugosidad conjunta"
            accentValue
            icon={<Tag size={15} />}
          />

          <KpiCard
            tone={criticalCount > 0 ? 'rose' : warningCount > 0 ? 'amber' : 'emerald'}
            layout="stack"
            label="Calidad Estructural"
            value={criticalCount + warningCount + vacioCount}
            icon={criticalCount > 0 ? <ShieldAlert size={15} /> : <ShieldCheck size={15} />}
          >
            <div className="flex gap-1.5 mt-2">
              {(
                [
                  { key: 'CRITICA' as const, count: criticalCount, label: 'Crít.', cls: criticalCount > 0 ? 'text-rose-500 dark:text-rose-400' : 'text-slate-500' },
                  { key: 'ADVERTENCIA' as const, count: warningCount, label: 'Avis.', cls: warningCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500' },
                  { key: 'VACIO' as const, count: vacioCount, label: 'Vac.', cls: vacioCount > 0 ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500' },
                ]
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setSeverityFilter((prev) => (prev === item.key ? 'ALL' : item.key));
                    document.getElementById('struct-qaqc-audit-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  title={`Filtrar ${item.label.toLowerCase()} en el listado`}
                  className={`flex-1 px-2 py-1 rounded-lg border text-left transition-all cursor-pointer ${
                    severityFilter === item.key
                      ? 'bg-cyan-500/15 border-cyan-500/60'
                      : 'border-slate-500/20 hover:bg-cyan-500/10 hover:border-cyan-500/40'
                  }`}
                >
                  <span className={`text-sm font-black block leading-tight font-mono ${item.cls}`}>{item.count}</span>
                  <span className="text-[10px] gema-kpi-sub font-bold block uppercase">{item.label}</span>
                </button>
              ))}
            </div>
          </KpiCard>
        </div>

        {/* Quality Audit Layout */}
        <div id="struct-qaqc-audit-list" className="grid grid-cols-1 gap-6">
          <div className="glass-panel p-6 rounded-2xl border border-navy-800/40 bg-navy-950/20 shadow-xl space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b border-navy-800/40 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">Reporte de Revisión QA/QC (Discontinuidades)</h3>
                <p className="text-xs text-slate-400">Verificaciones de consistencia espacial y física aplicadas a cada junta</p>
              </div>
              <QaqcAlertFilterBar
                alerts={structuralAlerts}
                value={severityFilter}
                onChange={setSeverityFilter}
              />
            </div>

            {structuralAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-500 space-y-3">
                <CheckCircle size={40} className="text-emerald-500/80 stroke-[1.5]" />
                <div className="text-center space-y-1">
                  <p className="text-sm font-bold text-slate-300">¡Macizo Estructural Consistente!</p>
                  <p className="text-xs text-slate-500">No se detectaron inconsistencias físicas ni profundidades huérfanas.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1 scrollbar-thin">
                {structuralAlerts
                  .filter((a) => severityFilter === 'ALL' || normalizeSeverityKey(a?.type) === severityFilter)
                  .map((alert, index) => {
                  const isCritical = alert.type === 'CRITICA' || alert.type === 'CRITICAL' || alert.type === 'ALERTA';
                  const targetFieldId = alert.fieldId ?? alert.field ?? '';
                  const context = getAlertContext(targetFieldId);

                  // Extract trailing row index reliably (handles e.g. struct-cell-jrc10-0 without catching '10' in 'jrc10')
                  const match = targetFieldId.match(/-(\d+)$/);
                  const rowNumber = match ? parseInt(match[1], 10) + 1 : 'N/A';

                  return (
                    <div
                      key={index}
                      onClick={() => handleAlertFix(targetFieldId)}
                      className={`group p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-between ${isCritical
                        ? 'bg-red-500/5 hover:bg-red-500/10 border-red-500/25 hover:border-red-500/40'
                        : 'bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/25 hover:border-amber-500/40'
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${isCritical ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'}`}>
                          {isCritical ? <AlertOctagon size={16} /> : <AlertTriangle size={16} />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-200">
                              Fila #{rowNumber}
                            </span>
                            <span className="text-xs px-1.5 py-0.5 rounded font-bold uppercase tracking-wider bg-navy-900 text-slate-400">
                              Celdas: {context.column}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{alert.message}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-xs font-bold text-cyan-400 uppercase tracking-wide">Corregir Celda</span>
                        <ArrowRight size={13} className="text-cyan-400" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('Error rendering StructuralQaqcPanel:', error);
    return (
      <div className="p-6 text-center text-red-400 font-bold bg-red-950/20 border border-red-900/30 rounded-xl">
        Error al procesar el panel de análisis QA/QC estructural.
      </div>
    );
  }
}
