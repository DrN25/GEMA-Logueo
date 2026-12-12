import { useState } from 'react';
import {
    ChevronUp,
    ChevronDown
} from 'lucide-react';
import type { EnsayoPlt } from '../../../App';
import type { ValidationAlert } from '../../../types/validation';
import { ensureChartContrast, getChartTheme } from '../../dashboard/rqdDashboardHelpers';
import { useIsDarkMode } from '../../../hooks/useIsDarkMode';
import { FullscreenButton, FullscreenModal } from '../../../components/ui/FullscreenModal';
import FloatingTooltip from '../../../components/ui/FloatingTooltip';
import { LithologyTag } from '../../../components/ui/LithologyTag';

interface QaqcPltDashboardPanelProps {
    ensayos_plt: EnsayoPlt[];
    alerts: ValidationAlert[];
    onSwitchTab: (tab: 'plt' | 'qaqc') => void;
    darkMode?: boolean;
}

const safeFloat = (val: any, fallback = 0.0): number => {
    const parsed = parseFloat(val);
    return isNaN(parsed) || !isFinite(parsed) ? fallback : parsed;
};

// Colores estándar de ISRM
const ISRM_COLORS: Record<string, string> = {
    Suelo: 'bg-blue-500/15 border-blue-500/35 text-blue-300',
    R0: 'bg-sky-500/15 border-sky-500/35 text-sky-300',
    R1: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
    R2: 'bg-teal-500/15 border-teal-500/35 text-teal-300',
    R3: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
    R4: 'bg-orange-500/15 border-orange-500/35 text-orange-300',
    R5: 'bg-red-500/15 border-red-500/35 text-red-300',
    R6: 'bg-purple-500/15 border-purple-500/35 text-purple-300',
};

const CHART_COLORS = ["#29b6f6", "#26a69a", "#66bb6a", "#ffa726", "#ef5350", "#ab47bc", "#f06292", "#80cbc4"];

// Constantes de geometría para el Donut Chart en SVG Nativo
const DONUT_R = 35;
const DONUT_C = 2 * Math.PI * DONUT_R; // Circunferencia aproximada: ~219.91

export default function QaqcPltDashboardPanel({
    ensayos_plt = [],
    alerts = [],
    onSwitchTab: _onSwitchTab,
    darkMode: _darkMode = true
}: QaqcPltDashboardPanelProps) {
    const darkMode = useIsDarkMode();
    const theme = getChartTheme(darkMode);
    const [expandedChart, setExpandedChart] = useState<'taladro' | 'lito' | 'perfil' | 'donut' | null>(null);
    const [hoveredPoint, setHoveredPoint] = useState<{ pt: any; taladro: string; lito?: string; x: number; y: number } | null>(null);
    const [hoveredSlice, setHoveredSlice] = useState<{ name: string; value: number; pct: number; color: string; x: number; y: number } | null>(null);
    const safePlts = Array.isArray(ensayos_plt) ? ensayos_plt : [];
    const safeAlerts = Array.isArray(alerts) ? alerts : [];

    // Filtrar alertas únicamente de PLT
    const pltAlerts = safeAlerts.filter(a => a && a.field && a.field.startsWith('plt-'));
    // const criticalCount = pltAlerts.filter(a => a.type === 'CRITICAL').length;
    // const warningCount = pltAlerts.filter(a => a.type === 'WARNING').length;

    // 1. Filtrar ensayos válidos según criterios físicos rigurosos (excluye L < D, P<=0, From>To)
    const ensayosValidos = safePlts.filter(p => {
        const from = parseFloat(p.from_m as any) || 0;
        const to = parseFloat(p.to_m as any) || 0;
        const d = parseFloat(p.d_mm as any) || 0;
        const p_instr = parseFloat(p.p_instr_kn as any) || 0;
        const long_muestra = parseFloat(p.long_de_muestra_mm as any) || 0;
        return from < to && p_instr > 0 && d > 0 && long_muestra >= d && p.verif_corrida === 'OK';
    });

    const totalCount = safePlts.length;
    const validCount = ensayosValidos.length;
    const obsCount = pltAlerts.length;

    // --- CÁLCULOS ESTADÍSTICOS ---
    let sumLoad = 0;
    let sumUcs = 0;
    let sumIs50 = 0;

    const isrmCounts: Record<string, number> = { Suelo: 0, R0: 0, R1: 0, R2: 0, R3: 0, R4: 0, R5: 0, R6: 0 };
    const litoGroups: Record<string, { ucsList: number[]; is50List: number[] }> = {};
    const taladroUcsGroups: Record<string, number[]> = {};

    ensayosValidos.forEach(p => {
        const load = safeFloat(p.p_instr_kn);
        const ucsVal = safeFloat(p.ucs);
        const is50 = safeFloat(p.is_50_mpa);
        const lito = p.litologia_1 || 'S/D';
        const tal = p.taladro || 'TALADRO';

        sumLoad += load;
        sumUcs += ucsVal;
        sumIs50 += is50;

        // ISRM
        const rIdx = p.isrm_indice_r;
        if (rIdx && rIdx in isrmCounts) {
            isrmCounts[rIdx]++;
        }

        // Litología agrupación
        if (!litoGroups[lito]) {
            litoGroups[lito] = { ucsList: [], is50List: [] };
        }
        litoGroups[lito].ucsList.push(ucsVal);
        litoGroups[lito].is50List.push(is50);

        // Taladro agrupación
        if (!taladroUcsGroups[tal]) {
            taladroUcsGroups[tal] = [];
        }
        taladroUcsGroups[tal].push(ucsVal);
    });

    // const avgLoad = validCount > 0 ? sumLoad / validCount : 0;
    const avgUcs = validCount > 0 ? sumUcs / validCount : 0;
    const avgIs50 = validCount > 0 ? sumIs50 / validCount : 0;

    // Clase ISRM Predominante
    let maxCount = -1;
    let clasePredominante = 'S/D';
    Object.entries(isrmCounts).forEach(([clase, count]) => {
        if (count > maxCount && count > 0) {
            maxCount = count;
            clasePredominante = clase;
        }
    });

    // Data 1: UCS promedio por Taladro
    const taladroData = Object.entries(taladroUcsGroups).map(([tal, list]) => ({
        taladro: tal,
        promedio: parseFloat((list.reduce((a, b) => a + b, 0) / list.length).toFixed(2)),
    }));

    // Data 2: Is(50) promedio por Litología
    const litoStats = Object.entries(litoGroups).map(([lito, data]) => {
        const count = data.ucsList.length;
        const avgUcsLito = data.ucsList.reduce((a, b) => a + b, 0) / count;
        const avgIs50Lito = data.is50List.reduce((a, b) => a + b, 0) / count;

        // Desviación estándar
        const variance = data.ucsList.reduce((acc, val) => acc + Math.pow(val - avgUcsLito, 2), 0) / count;
        const stdDev = Math.sqrt(variance);

        return {
            litologia: lito,
            count,
            avgUcs: avgUcsLito,
            promedioIs50: parseFloat(avgIs50Lito.toFixed(4)),
            promedioUCS: parseFloat(avgUcsLito.toFixed(2)),
            desviacion: parseFloat(stdDev.toFixed(2)),
        };
    }).sort((a, b) => b.promedioUCS - a.promedioUCS);

    // Data 3: UCS vs Profundidad por Taladro
    const taladrosUnicos = [...new Set(ensayosValidos.map(v => v.taladro).filter(Boolean))];
    const scatterSeries = taladrosUnicos.map((tal, m) => ({
        taladro: tal,
        color: CHART_COLORS[m % CHART_COLORS.length],
        data: ensayosValidos
            .filter(g => g.taladro === tal)
            .map(g => ({
                prof: parseFloat(g.from_m as any) || 0,
                ucs: parseFloat(g.ucs as any) || 0,
                isrm: g.isrm_indice_r || 'R0',
                muestra: g.nro_muestra || 'S/D',
                lito: g.litologia_1 || ''
            }))
            .sort((a, b) => a.prof - b.prof)
    }));

    // Data 4: Tarta de distribución ISRM
    const pieData = Object.entries(isrmCounts)
        .filter(([_, count]) => count > 0)
        .map(([clase, count]) => {
            // Mapear colores de clases de barra
            const colorsMap: Record<string, string> = {
                Suelo: '#3b82f6',
                R0: '#64748b',
                R1: '#10b981',
                R2: '#0d9488',
                R3: '#f59e0b',
                R4: '#f97316',
                R5: '#ef4444',
                R6: '#8b5cf6'
            };
            return {
                name: clase,
                value: count,
                color: colorsMap[clase] || '#64748b'
            };
        });

    // Listados de Extremos
    const topCompetentes = [...ensayosValidos]
        .sort((a, b) => safeFloat(b.ucs) - safeFloat(a.ucs))
        .slice(0, 5);

    const topDebiles = [...ensayosValidos]
        .sort((a, b) => safeFloat(a.ucs) - safeFloat(b.ucs))
        .slice(0, 5);

    const formatPercent = (val: number, total: number) => {
        return total === 0 ? "—" : `${(val / total * 100).toFixed(1)}%`;
    };

    // --- PARSEO DE COORDENADAS PARA GRÁFICOS SVG NATIVOS ---
    const allDepths = ensayosValidos.map(p => parseFloat(p.from_m as any) || 0);
    const allUcs = ensayosValidos.map(p => parseFloat(p.ucs as any) || 0);
    const maxDepthAxis = Math.max(...allDepths, 50) * 1.1;
    const maxUcsAxis = Math.max(...allUcs, 100) * 1.1;

    // Variable de acumulación para el cálculo de offsets del donut chart
    let accumulatedPercent = 0;

    return (
        <div className="space-y-6 pb-12 animate-fade-in text-slate-200">

            {/* Indicadores Clave de Desempeño (KPIs) */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 shrink-0">
                <div className="bg-card border border-navy-800/40 rounded-xl p-3 flex flex-col gap-1 shadow-md bg-navy-900/10">
                    <span className="text-xs text-slate-400 uppercase tracking-wide">Total Ensayos</span>
                    <span className="text-2xl font-black text-slate-100">{totalCount}</span>
                </div>
                <div className="bg-card border border-navy-800/40 rounded-xl p-3 flex flex-col gap-1 shadow-md bg-navy-900/10">
                    <span className="text-xs text-slate-400 uppercase tracking-wide">Válidos</span>
                    <span className="text-2xl font-black text-emerald-400">{validCount} <span className="text-xs text-slate-500 font-semibold">({formatPercent(validCount, totalCount)})</span></span>
                </div>
                <div className="bg-card border border-navy-800/40 rounded-xl p-3 flex flex-col gap-1 shadow-md bg-navy-900/10">
                    <span className="text-xs text-slate-400 uppercase tracking-wide">Con Obs. QA/QC</span>
                    <span className="text-2xl font-black text-yellow-400">{obsCount} <span className="text-xs text-slate-500 font-semibold">({formatPercent(obsCount, totalCount)})</span></span>
                </div>
                <div className="bg-card border border-navy-800/40 rounded-xl p-3 flex flex-col gap-1 shadow-md bg-navy-900/10">
                    <span className="text-xs text-slate-400 uppercase tracking-wide">Prom. Is(50)</span>
                    <span className="text-2xl font-black text-cyan-400">{avgIs50 > 0 ? `${avgIs50.toFixed(3)} MPa` : '—'}</span>
                </div>
                <div className="bg-card border border-navy-800/40 rounded-xl p-3 flex flex-col gap-1 shadow-md bg-navy-900/10">
                    <span className="text-xs text-slate-400 uppercase tracking-wide">Promedio UCS</span>
                    <span className="text-2xl font-black text-emerald-400">{avgUcs > 0 ? `${avgUcs.toFixed(1)} MPa` : '—'}</span>
                </div>
                <div className="bg-card border border-navy-800/40 rounded-xl p-3 flex flex-col gap-1 shadow-md bg-navy-900/10">
                    <span className="text-xs text-slate-400 uppercase tracking-wide">Clase Predominante</span>
                    <div className="mt-1">
                        {clasePredominante !== 'S/D' ? (
                            <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded text-xs font-black border ${ISRM_COLORS[clasePredominante]}`}>
                                {clasePredominante}
                            </span>
                        ) : (
                            <span className="text-slate-500 text-sm font-bold">S/D</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Gráficos de Análisis de Resistencia (Fila 1) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {/* Gráfico A: UCS Promedio por Taladro (Nativo) */}
                <div className="bg-card border border-navy-800/40 rounded-xl p-5 bg-navy-900/10 shadow-lg flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">UCS Promedio (MPa) por Taladro</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Comparativa de resistencia a la compresión media registrada por sondaje</p>
                        </div>
                        <FullscreenButton onClick={() => setExpandedChart('taladro')} />
                    </div>
                    {taladroData.length === 0 ? (
                        <div className="h-56 flex items-center justify-center text-xs text-slate-500 italic">No hay datos geomecánicos calculados.</div>
                    ) : (
                        <div className="mt-4 flex flex-col gap-3.5">
                            {taladroData.map((item, idx) => {
                                const maxVal = Math.max(...taladroData.map(t => t.promedio), 1);
                                const pct = (item.promedio / maxVal) * 100;
                                return (
                                    <div key={item.taladro} className="space-y-1">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-bold text-slate-300">{item.taladro}</span>
                                            <span className="font-bold font-mono text-cyan-400">{item.promedio.toFixed(2)} MPa</span>
                                        </div>
                                        <div className="w-full h-3 rounded-md bg-navy-950/80 overflow-hidden flex border border-navy-800/40">
                                            <div
                                                style={{ width: `${pct}%`, backgroundColor: ensureChartContrast(CHART_COLORS[idx % CHART_COLORS.length], darkMode) }}
                                                className="h-full rounded-r transition-all"
                                                title={`UCS Promedio: ${item.promedio} MPa`}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Gráfico B: Is(50) por Litología (Nativo) */}
                <div className="bg-card border border-navy-800/40 rounded-xl p-5 bg-navy-900/10 shadow-lg flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Is(50) Corregido (MPa) por Litología</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Resistencia puntual promedio ajustada a diámetro estándar de 50mm</p>
                        </div>
                        <FullscreenButton onClick={() => setExpandedChart('lito')} />
                    </div>
                    {litoStats.length === 0 ? (
                        <div className="h-56 flex items-center justify-center text-xs text-slate-500 italic">No hay datos geomecánicos calculados.</div>
                    ) : (
                        <div className="mt-4 flex flex-col gap-3.5">
                            {litoStats.map((item) => {
                                const maxVal = Math.max(...litoStats.map(t => t.promedioIs50), 0.1);
                                const pct = (item.promedioIs50 / maxVal) * 100;
                                return (
                                    <div key={item.litologia} className="space-y-1">
                                        <div className="flex justify-between items-center text-xs gap-2">
                                            <LithologyTag code={item.litologia} count={item.count} />
                                            <span className="font-bold font-mono text-emerald-400">{item.promedioIs50.toFixed(4)} MPa</span>
                                        </div>
                                        <div className="w-full h-3 rounded-md bg-navy-950/80 overflow-hidden flex border border-navy-800/40">
                                            <div
                                                style={{ width: `${pct}%` }}
                                                className="h-full bg-teal-500 rounded-r transition-all"
                                                title={`Is(50) Promedio: ${item.promedioIs50} MPa`}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

            </div>

            {/* Perfil Vertical y Distribución de Clases (Fila 2) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Gráfico C: Perfil de Resistencia UCS vs Profundidad (SVG Coordinado Nativo) */}
                <div className="lg:col-span-2 bg-card border border-navy-800/40 rounded-xl p-5 bg-navy-900/10 shadow-lg">
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Perfil de UCS (MPa) vs Profundidad (m)</h3>
                        <FullscreenButton onClick={() => setExpandedChart('perfil')} />
                    </div>
                    {ensayosValidos.length === 0 ? (
                        <div className="h-60 flex items-center justify-center text-xs text-slate-500 italic">No hay datos geomecánicos calculados.</div>
                    ) : (
                        <div className="relative w-full h-60">
                            <svg className="w-full h-full" viewBox="0 0 500 245">
                                {/* Cuadrícula de fondo */}
                                <line x1="45" y1="20" x2="480" y2="20" stroke={theme.gridStroke} strokeWidth="1" />
                                <line x1="45" y1="70" x2="480" y2="70" stroke={theme.gridStroke} strokeWidth="1" />
                                <line x1="45" y1="120" x2="480" y2="120" stroke={theme.gridStroke} strokeWidth="1" />
                                <line x1="45" y1="170" x2="480" y2="170" stroke={theme.gridStroke} strokeWidth="1" />
                                <line x1="45" y1="205" x2="480" y2="205" stroke={theme.axisStroke} strokeWidth="1.5" />
                                <line x1="45" y1="20" x2="45" y2="205" stroke={theme.axisStroke} strokeWidth="1.5" />

                                {/* Marcadores e indicadores de los ejes */}
                                <text x="45" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">0</text>
                                <text x="154" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">{(maxDepthAxis * 0.25).toFixed(0)}m</text>
                                <text x="262" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">{(maxDepthAxis * 0.5).toFixed(0)}m</text>
                                <text x="371" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">{(maxDepthAxis * 0.75).toFixed(0)}m</text>
                                <text x="480" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">{maxDepthAxis.toFixed(0)}m</text>

                                <text x="39" y="208" fill={theme.tickFill} fontSize="10" textAnchor="end">0</text>
                                <text x="39" y="173" fill={theme.tickFill} fontSize="10" textAnchor="end">{(maxUcsAxis * 0.25).toFixed(0)}</text>
                                <text x="39" y="123" fill={theme.tickFill} fontSize="10" textAnchor="end">{(maxUcsAxis * 0.5).toFixed(0)}</text>
                                <text x="39" y="73" fill={theme.tickFill} fontSize="10" textAnchor="end">{(maxUcsAxis * 0.75).toFixed(0)}</text>
                                <text x="39" y="24" fill={theme.tickFill} fontSize="10" textAnchor="end">{maxUcsAxis.toFixed(0)}</text>

                                {/* Etiquetas de ejes */}
                                <text x="262" y="238" fill={theme.labelFill} fontSize="11" fontWeight="bold" textAnchor="middle">Profundidad (m)</text>
                                <text x="14" y="112" fill={theme.labelFill} fontSize="11" fontWeight="bold" textAnchor="middle" transform="rotate(-90 14 112)">UCS (MPa)</text>

                                {/* Pintar los puntos (Scatter) de las muestras válidas */}
                                {scatterSeries.map((series) =>
                                    series.data.map((pt, pIdx) => {
                                        const cx = 45 + (pt.prof / maxDepthAxis) * 435;
                                        const cy = 205 - (pt.ucs / maxUcsAxis) * 185;
                                        const ptColor = ensureChartContrast(series.color, darkMode);
                                        return (
                                            <g
                                                key={`${series.taladro}-${pIdx}`}
                                                className="group/point"
                                                onMouseEnter={(e) => setHoveredPoint({ pt, taladro: series.taladro || '', lito: pt.lito || '', x: e.clientX, y: e.clientY })}
                                                onMouseMove={(e) => setHoveredPoint({ pt, taladro: series.taladro || '', lito: pt.lito || '', x: e.clientX, y: e.clientY })}
                                                onMouseLeave={() => setHoveredPoint(null)}
                                            >
                                                <circle
                                                    cx={cx}
                                                    cy={cy}
                                                    r="5"
                                                    fill={ptColor}
                                                    stroke={theme.pointOutline}
                                                    strokeWidth="0.9"
                                                    className="transition-all duration-150 hover:r-7 cursor-pointer"
                                                />
                                            </g>
                                        );
                                    })
                                )}
                            </svg>

                            {/* Leyenda de la dispersión */}
                            <div className="flex flex-wrap gap-3.5 justify-center mt-2 text-xs font-bold text-slate-400">
                                {scatterSeries.map((series) => (
                                    <div key={series.taladro} className="flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: series.color }} />
                                        <span>{series.taladro}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Gráfico D: Distribución de Tarta ISRM (Donut Chart SVG Nativo Integrado) */}
                <div className="bg-card border border-navy-800/40 rounded-xl p-5 bg-navy-900/10 shadow-lg flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Proporción de Clases Geomecánicas</h3>
                        <FullscreenButton onClick={() => setExpandedChart('donut')} />
                    </div>
                    {pieData.length === 0 ? (
                        <div className="h-56 flex items-center justify-center text-xs text-slate-500 italic">No hay datos geomecánicos calculados.</div>
                    ) : (
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-4">
                            {/* Donut SVG */}
                            <div className="relative w-36 h-36 shrink-0">
                                <svg className="w-full h-full" viewBox="0 0 120 120">
                                    {pieData.map((entry) => {
                                        const percent = validCount > 0 ? entry.value / validCount : 0;
                                        const strokeLength = percent * DONUT_C;
                                        const strokeDashoffset = -accumulatedPercent * DONUT_C;
                                        accumulatedPercent += percent;

                                        return (
                                            <g
                                                key={entry.name}
                                                className="group/slice"
                                                onMouseEnter={(e) => setHoveredSlice({ name: entry.name, value: entry.value, pct: percent * 100, color: entry.color, x: e.clientX, y: e.clientY })}
                                                onMouseMove={(e) => setHoveredSlice({ name: entry.name, value: entry.value, pct: percent * 100, color: entry.color, x: e.clientX, y: e.clientY })}
                                                onMouseLeave={() => setHoveredSlice(null)}
                                            >
                                                <circle
                                                    cx="60"
                                                    cy="60"
                                                    r={DONUT_R}
                                                    fill="transparent"
                                                    stroke={entry.color}
                                                    strokeWidth="10"
                                                    strokeDasharray={`${strokeLength} ${DONUT_C}`}
                                                    strokeDashoffset={strokeDashoffset}
                                                    transform="rotate(-90 60 60)"
                                                    className="transition-all duration-200 hover:stroke-[12] cursor-pointer"
                                                />
                                            </g>
                                        );
                                    })}
                                    {/* Central Hole Labels */}
                                    <text x="60" y="58" textAnchor="middle" fill={theme.tooltipText} fontSize="14" fontWeight="bold" className="font-sans">
                                        {validCount}
                                    </text>
                                    <text x="60" y="71" textAnchor="middle" fill={theme.tooltipMuted} fontSize="8" fontWeight="bold" className="font-sans uppercase tracking-wider">
                                        Válidos
                                    </text>
                                </svg>
                            </div>

                            {/* Leyenda List */}
                            <div className="flex-1 flex flex-col gap-2.5 w-full">
                                {pieData.map((entry) => {
                                    const pct = (entry.value / validCount) * 100;
                                    return (
                                        <div key={entry.name} className="space-y-1">
                                            <div className="flex justify-between items-center text-xs">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                                                    <span className="font-bold text-slate-300">{entry.name}</span>
                                                </div>
                                                <span className="font-bold text-slate-400">{entry.value} ({pct.toFixed(0)}%)</span>
                                            </div>
                                            <div className="w-full h-1 rounded-full bg-navy-950/80 overflow-hidden flex border border-navy-800/40">
                                                <div
                                                    style={{ width: `${pct}%`, backgroundColor: entry.color }}
                                                    className="h-full rounded-r transition-all"
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

            </div>

            {/* Tablas de Detalle y Extremos (Fila 3) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Tabla Detalle por Litología */}
                <div className="bg-card border border-navy-800/40 rounded-xl p-5 bg-navy-900/10 shadow-lg lg:col-span-2 space-y-4">
                    <div>
                        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">UCS Promedio y Desviación por Litología</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Muestra el desglose de resistencia media y homogeneidad por unidad de roca matriz</p>
                    </div>
                    <div className="overflow-auto max-h-[220px] scrollbar-thin">
                        <table className="w-full text-xs text-left border-collapse">
                            <thead>
                                <tr className="border-b border-navy-800 text-slate-400 uppercase tracking-wider text-xs">
                                    <th className="py-2.5 px-3">Litología</th>
                                    <th className="py-2.5 px-3 text-center">n (Muestras)</th>
                                    <th className="py-2.5 px-3 text-right">Promedio Is(50) (MPa)</th>
                                    <th className="py-2.5 px-3 text-right">Promedio UCS (MPa)</th>
                                    <th className="py-2.5 px-3 text-right">Desviación Estándar</th>
                                </tr>
                            </thead>
                            <tbody>
                                {litoStats.map((item) => (
                                    <tr key={item.litologia} className="border-b border-navy-900 hover:bg-navy-900/20 text-slate-200">
                                        <td className="py-2 px-3 font-bold"><LithologyTag code={item.litologia} /></td>
                                        <td className="py-2 px-3 text-center font-semibold text-slate-400">{item.count}</td>
                                        <td className="py-2 px-3 text-right font-mono">{item.promedioIs50.toFixed(4)}</td>
                                        <td className="py-2 px-3 text-right font-bold font-mono text-emerald-400">{item.promedioUCS.toFixed(2)}</td>
                                        <td className="py-2 px-3 text-right font-mono text-slate-400">± {item.desviacion.toFixed(2)}</td>
                                    </tr>
                                ))}
                                {litoStats.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="py-8 text-center text-slate-500 italic">No hay muestras válidas calculadas para realizar la estadística.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Tarjeta de Referencia de Clases ISRM */}
                <div className="bg-card border border-navy-800/40 rounded-xl p-5 bg-navy-900/10 shadow-lg space-y-4">
                    <div>
                        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Referencia de Resistencia ISRM</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Rangos de resistencia teóricos con su conteo en este proyecto</p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 max-h-[220px] overflow-y-auto scrollbar-thin pr-1">
                        {[
                            { cls: 'R6', rango: '> 250 MPa', desc: 'Extremad. fuerte', count: isrmCounts.R6 },
                            { cls: 'R5', rango: '100–250 MPa', desc: 'Muy fuerte', count: isrmCounts.R5 },
                            { cls: 'R4', rango: '50–100 MPa', desc: 'Fuerte', count: isrmCounts.R4 },
                            { cls: 'R3', rango: '25–50 MPa', desc: 'Med. resistente', count: isrmCounts.R3 },
                            { cls: 'R2', rango: '5–25 MPa', desc: 'Blanda', count: isrmCounts.R2 },
                            { cls: 'R1', rango: '1–5 MPa', desc: 'Muy blanda', count: isrmCounts.R1 },
                            { cls: 'R0', rango: '< 1 MPa', desc: 'Extremad. blanda', count: isrmCounts.R0 + isrmCounts.Suelo },
                        ].map(({ cls, rango, desc, count }) => (
                            <div key={cls} className="bg-navy-950/40 rounded p-2 text-xs flex items-center justify-between border border-navy-900/60 hover:bg-navy-900/20">
                                <div className="flex items-center gap-2">
                                    <span className={`inline-flex items-center justify-center w-8 h-5 rounded font-black text-xs border ${ISRM_COLORS[cls]}`}>
                                        {cls}
                                    </span>
                                    <div className="text-xs text-slate-400">
                                        <span className="font-bold text-slate-300 block leading-tight">{desc}</span>
                                        <span className="font-mono">{rango}</span>
                                    </div>
                                </div>
                                <div className="text-right font-black text-sm text-cyan-400 px-2">{count}</div>
                            </div>
                        ))}
                    </div>
                </div>

            </div>

            {/* Extremos (Top Competentes y Top Débiles) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {/* Top 5 Mayor UCS */}
                <div className="glass-panel p-5 rounded-xl border border-navy-800/40 bg-navy-900/10 space-y-4 shadow-xl">
                    <div className="flex items-center gap-2 text-emerald-400">
                        <ChevronUp size={18} />
                        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                            Top 5 Muestras más Competentes (Mayor UCS)
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse text-left">
                            <thead>
                                <tr className="border-b border-navy-800 text-slate-400 uppercase tracking-wider text-xs">
                                    <th className="py-2">Muestra</th>
                                    <th className="py-2 text-center">Profundidad</th>
                                    <th className="py-2 text-center">Litología</th>
                                    <th className="py-2 text-right">Carga P (kN)</th>
                                    <th className="py-2 text-right">UCS (MPa)</th>
                                    <th className="py-2 text-center">Clase</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topCompetentes.map((p) => (
                                    <tr key={p.nro_muestra} className="border-b border-navy-900 text-slate-300">
                                        <td className="py-2 font-bold text-slate-200">{p.nro_muestra}</td>
                                        <td className="py-2 text-center font-mono">{(p.from_m || 0).toFixed(2)}m - {(p.to_m || 0).toFixed(2)}m</td>
                                        <td className="py-2 text-center font-bold text-cyan-400">{p.litologia_1 || 'S/D'}</td>
                                        <td className="py-2 text-right font-mono">{safeFloat(p.p_instr_kn).toFixed(2)}</td>
                                        <td className="py-2 text-right font-black font-mono text-emerald-400">{safeFloat(p.ucs).toFixed(1)}</td>
                                        <td className="py-2 text-center">
                                            <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-black border ${ISRM_COLORS[p.isrm_indice_r || 'R0']}`}>
                                                {p.isrm_indice_r}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {topCompetentes.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="py-6 text-center text-slate-500 italic">Sin datos válidos</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Top 5 Menor UCS */}
                <div className="glass-panel p-5 rounded-xl border border-navy-800/40 bg-navy-900/10 space-y-4 shadow-xl">
                    <div className="flex items-center gap-2 text-orange-400">
                        <ChevronDown size={18} />
                        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                            Top 5 Muestras más Débiles (Menor UCS)
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse text-left">
                            <thead>
                                <tr className="border-b border-navy-800 text-slate-400 uppercase tracking-wider text-xs">
                                    <th className="py-2">Muestra</th>
                                    <th className="py-2 text-center">Profundidad</th>
                                    <th className="py-2 text-center">Litología</th>
                                    <th className="py-2 text-right">Carga P (kN)</th>
                                    <th className="py-2 text-right">UCS (MPa)</th>
                                    <th className="py-2 text-center">Clase</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topDebiles.map((p) => (
                                    <tr key={p.nro_muestra} className="border-b border-navy-900 text-slate-300">
                                        <td className="py-2 font-bold text-slate-200">{p.nro_muestra}</td>
                                        <td className="py-2 text-center font-mono">{(p.from_m || 0).toFixed(2)}m - {(p.to_m || 0).toFixed(2)}m</td>
                                        <td className="py-2 text-center font-bold text-cyan-400">{p.litologia_1 || 'S/D'}</td>
                                        <td className="py-2 text-right font-mono">{safeFloat(p.p_instr_kn).toFixed(2)}</td>
                                        <td className="py-2 text-right font-black font-mono text-orange-400">{safeFloat(p.ucs).toFixed(1)}</td>
                                        <td className="py-2 text-center">
                                            <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-black border ${ISRM_COLORS[p.isrm_indice_r || 'R0']}`}>
                                                {p.isrm_indice_r}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {topDebiles.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="py-6 text-center text-slate-500 italic">Sin datos válidos</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>

            <FullscreenModal
                isOpen={expandedChart !== null}
                onClose={() => setExpandedChart(null)}
                title={
                    expandedChart === 'taladro'
                        ? 'UCS Promedio (MPa) por Taladro'
                        : expandedChart === 'lito'
                        ? 'Is(50) Corregido (MPa) por Litología'
                        : expandedChart === 'perfil'
                        ? 'Perfil de UCS (MPa) vs Profundidad (m)'
                        : 'Proporción de Clases Geomecánicas'
                }
            >
                {expandedChart === 'taladro' && (
                    <div className="space-y-4">
                        {taladroData.map((item, idx) => {
                            const maxVal = Math.max(...taladroData.map(t => t.promedio), 1);
                            const pct = (item.promedio / maxVal) * 100;
                            return (
                                <div key={`fs-${item.taladro}`} className="space-y-1.5">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="font-bold text-slate-200">{item.taladro}</span>
                                        <span className="font-bold font-mono text-cyan-400">{item.promedio.toFixed(2)} MPa</span>
                                    </div>
                                    <div className="w-full h-4 rounded-md bg-navy-900 overflow-hidden flex border border-navy-800/40">
                                        <div
                                            style={{ width: `${pct}%`, backgroundColor: ensureChartContrast(CHART_COLORS[idx % CHART_COLORS.length], darkMode) }}
                                            className="h-full rounded-r"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                {expandedChart === 'lito' && (
                    <div className="space-y-4">
                        {litoStats.map((item) => {
                            const maxVal = Math.max(...litoStats.map(t => t.promedioIs50), 0.1);
                            const pct = (item.promedioIs50 / maxVal) * 100;
                            return (
                                <div key={`fs-${item.litologia}`} className="space-y-1.5">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="font-bold text-slate-200">{item.litologia}</span>
                                        <span className="font-bold font-mono text-emerald-400">{item.promedioIs50.toFixed(4)} MPa</span>
                                    </div>
                                    <div className="w-full h-4 rounded-md bg-navy-900 overflow-hidden flex border border-navy-800/40">
                                        <div style={{ width: `${pct}%` }} className="h-full bg-teal-500 rounded-r" />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                {expandedChart === 'perfil' && (
                    <div className="w-full h-[500px]">
                        <svg className="w-full h-full" viewBox="0 0 500 245">
                            <line x1="45" y1="20" x2="480" y2="20" stroke={theme.gridStroke} strokeWidth="1" />
                            <line x1="45" y1="70" x2="480" y2="70" stroke={theme.gridStroke} strokeWidth="1" />
                            <line x1="45" y1="120" x2="480" y2="120" stroke={theme.gridStroke} strokeWidth="1" />
                            <line x1="45" y1="170" x2="480" y2="170" stroke={theme.gridStroke} strokeWidth="1" />
                            <line x1="45" y1="205" x2="480" y2="205" stroke={theme.axisStroke} strokeWidth="1.5" />
                            <line x1="45" y1="20" x2="45" y2="205" stroke={theme.axisStroke} strokeWidth="1.5" />
                            <text x="45" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">0</text>
                            <text x="154" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">{(maxDepthAxis * 0.25).toFixed(0)}m</text>
                            <text x="262" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">{(maxDepthAxis * 0.5).toFixed(0)}m</text>
                            <text x="371" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">{(maxDepthAxis * 0.75).toFixed(0)}m</text>
                            <text x="480" y="220" fill={theme.tickFill} fontSize="10" textAnchor="middle">{maxDepthAxis.toFixed(0)}m</text>
                            <text x="39" y="208" fill={theme.tickFill} fontSize="10" textAnchor="end">0</text>
                            <text x="39" y="173" fill={theme.tickFill} fontSize="10" textAnchor="end">{(maxUcsAxis * 0.25).toFixed(0)}</text>
                            <text x="39" y="123" fill={theme.tickFill} fontSize="10" textAnchor="end">{(maxUcsAxis * 0.5).toFixed(0)}</text>
                            <text x="39" y="73" fill={theme.tickFill} fontSize="10" textAnchor="end">{(maxUcsAxis * 0.75).toFixed(0)}</text>
                            <text x="39" y="24" fill={theme.tickFill} fontSize="10" textAnchor="end">{maxUcsAxis.toFixed(0)}</text>
                            <text x="262" y="238" fill={theme.labelFill} fontSize="11" fontWeight="bold" textAnchor="middle">Profundidad (m)</text>
                            <text x="14" y="112" fill={theme.labelFill} fontSize="11" fontWeight="bold" textAnchor="middle" transform="rotate(-90 14 112)">UCS (MPa)</text>
                            {scatterSeries.map((series) =>
                                series.data.map((pt, pIdx) => {
                                    const cx = 45 + (pt.prof / maxDepthAxis) * 435;
                                    const cy = 205 - (pt.ucs / maxUcsAxis) * 185;
                                    const ptColor = ensureChartContrast(series.color, darkMode);
                                    return (
                                        <g key={`fs-${series.taladro}-${pIdx}`}>
                                            <circle cx={cx} cy={cy} r="5" fill={ptColor} stroke={theme.pointOutline} strokeWidth="0.9" />
                                            <title>{`Muestra: ${pt.muestra}\nTaladro: ${series.taladro}\nProfundidad: ${pt.prof.toFixed(2)}m\nUCS: ${pt.ucs.toFixed(1)} MPa (${pt.isrm})`}</title>
                                        </g>
                                    );
                                })
                            )}
                        </svg>
                    </div>
                )}
                {expandedChart === 'donut' && (
                    <div className="flex flex-col md:flex-row items-center justify-center gap-10 py-6">
                        <div className="relative w-64 h-64 shrink-0">
                            <svg className="w-full h-full" viewBox="0 0 120 120">
                                {(() => {
                                    let acc = 0;
                                    return pieData.map((entry) => {
                                        const percent = validCount > 0 ? entry.value / validCount : 0;
                                        const strokeLength = percent * DONUT_C;
                                        const strokeDashoffset = -acc * DONUT_C;
                                        acc += percent;
                                        return (
                                            <circle
                                                key={`fs-pie-${entry.name}`}
                                                cx="60"
                                                cy="60"
                                                r={DONUT_R}
                                                fill="transparent"
                                                stroke={entry.color}
                                                strokeWidth="12"
                                                strokeDasharray={`${strokeLength} ${DONUT_C}`}
                                                strokeDashoffset={strokeDashoffset}
                                                transform="rotate(-90 60 60)"
                                            />
                                        );
                                    });
                                })()}
                                <text x="60" y="58" textAnchor="middle" fill={theme.tooltipText} fontSize="14" fontWeight="bold">
                                    {validCount}
                                </text>
                                <text x="60" y="71" textAnchor="middle" fill={theme.tooltipMuted} fontSize="8" fontWeight="bold" className="uppercase">
                                    Válidos
                                </text>
                            </svg>
                        </div>
                        <div className="flex-1 max-w-md w-full space-y-3">
                            {pieData.map((entry) => {
                                const pct = (entry.value / validCount) * 100;
                                return (
                                    <div key={`fs-leg-${entry.name}`} className="space-y-1">
                                        <div className="flex justify-between items-center text-sm">
                                            <div className="flex items-center gap-2">
                                                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                                                <span className="font-bold text-slate-200">{entry.name}</span>
                                            </div>
                                            <span className="font-bold text-slate-400">{entry.value} ({pct.toFixed(0)}%)</span>
                                        </div>
                                        <div className="w-full h-2 rounded-full bg-navy-900 overflow-hidden">
                                            <div style={{ width: `${pct}%`, backgroundColor: entry.color }} className="h-full rounded-r" />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </FullscreenModal>

            <FloatingTooltip
                visible={Boolean(hoveredPoint)}
                clientX={hoveredPoint?.x ?? 0}
                clientY={hoveredPoint?.y ?? 0}
                maxWidth={280}
                onAutoHide={() => setHoveredPoint(null)}
            >
                {hoveredPoint && (
                    <div className="space-y-1 text-left">
                        <p className="font-black text-cyan-400">Muestra {hoveredPoint.pt.muestra}</p>
                        <p className="text-xs font-bold">{hoveredPoint.taladro}</p>
                        {hoveredPoint.lito && <LithologyTag code={hoveredPoint.lito} />}
                        <div className="grid grid-cols-2 gap-x-3 pt-1 font-mono text-xs">
                            <span style={{ color: theme.tooltipMuted }}>Prof.:</span>
                            <span className="text-right font-bold">{hoveredPoint.pt.prof.toFixed(2)} m</span>
                            <span style={{ color: theme.tooltipMuted }}>UCS:</span>
                            <span className="text-right font-black text-emerald-400">{hoveredPoint.pt.ucs.toFixed(1)} MPa</span>
                            <span style={{ color: theme.tooltipMuted }}>Clase ISRM:</span>
                            <span className="text-right font-bold">{hoveredPoint.pt.isrm}</span>
                        </div>
                    </div>
                )}
            </FloatingTooltip>

            <FloatingTooltip
                visible={Boolean(hoveredSlice)}
                clientX={hoveredSlice?.x ?? 0}
                clientY={hoveredSlice?.y ?? 0}
                maxWidth={220}
                onAutoHide={() => setHoveredSlice(null)}
            >
                {hoveredSlice && (
                    <div className="space-y-1 text-left">
                        <div className="flex items-center gap-2 font-black">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: hoveredSlice.color }} />
                            <span>Clase {hoveredSlice.name}</span>
                        </div>
                        <p className="font-mono text-xs">
                            <strong>{hoveredSlice.value}</strong> ensayos ({hoveredSlice.pct.toFixed(1)}%)
                        </p>
                    </div>
                )}
            </FloatingTooltip>
        </div>
    );
}