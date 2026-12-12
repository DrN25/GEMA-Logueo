import { useState, useMemo } from 'react';
import { Shield } from 'lucide-react';
import { LOGUEO_POLICY } from '../../utils/generated/logueoPolicy.generated';
import { normalizeLithologyGroup, resolveLithologyStyleEntry } from '../../utils/catalogData';
import { ensureChartContrast, getChartTheme } from './rqdDashboardHelpers';
import { useIsDarkMode } from '../../hooks/useIsDarkMode';
import { FullscreenButton, FullscreenModal } from '../../components/ui/FullscreenModal';
import FloatingTooltip from '../../components/ui/FloatingTooltip';
import { LithologyTag } from '../../components/ui/LithologyTag';

interface DashPoint {
    taladro: string;
    corrida: string;
    prof_m: number;
    rqd_pct: number;
    spacing_mm: number;
    ff_per_m: number;
    ph_teorico: number;
    lito1?: string;
    lito2?: string;
    lito3?: string;
    rmr89?: number;
    elev_m?: number;
}

interface BoxplotStats {
    code: string;
    classLabel: string;
    count: number;
    min: number;
    max: number;
    q1: number;
    median: number;
    q3: number;
    avg: number;
    iqr: number;
    whiskMin: number;
    whiskMax: number;
    outliers: number[];
    color: string;
}

const CODE_TO_GROUP: Record<string, string> = (() => {
    const map: Record<string, string> = {
        DI: 'INTRUSIVOS', DIO_1: 'INTRUSIVOS', DIO_2: 'INTRUSIVOS', DIO_P: 'INTRUSIVOS',
        MZB: 'INTRUSIVOS', MZB_1: 'INTRUSIVOS', MZB_2: 'INTRUSIVOS', MZB_EQ: 'INTRUSIVOS', MZB_P: 'INTRUSIVOS',
        MBF: 'INTRUSIVOS', MBF1: 'INTRUSIVOS', MBF2: 'INTRUSIVOS', MBF_1: 'INTRUSIVOS', MBF_2: 'INTRUSIVOS', MBF_P: 'INTRUSIVOS',
        MZM: 'INTRUSIVOS', MZM_1: 'INTRUSIVOS', MZM_2: 'INTRUSIVOS', MZM_F: 'INTRUSIVOS', MZM_M: 'INTRUSIVOS',
        MZH: 'INTRUSIVOS', MZH_1: 'INTRUSIVOS', MZH_2: 'INTRUSIVOS', MZH_K: 'INTRUSIVOS', MZH_J: 'INTRUSIVOS',
        MZD: 'INTRUSIVOS', MZQ: 'INTRUSIVOS', MZQ_1A: 'INTRUSIVOS', MZQ_1B: 'INTRUSIVOS', MZQ_2: 'INTRUSIVOS', MZQ_3A: 'INTRUSIVOS', MZQ_3B: 'INTRUSIVOS',
        AN: 'INTRUSIVOS', LAM: 'INTRUSIVOS', GD: 'INTRUSIVOS',
        LMT: 'SEDIMENTARIOS', LMT_C: 'SEDIMENTARIOS', LMT_M: 'SEDIMENTARIOS', LMT_MG: 'SEDIMENTARIOS',
        LMT_S: 'SEDIMENTARIOS', LMT_S1: 'SEDIMENTARIOS', LMT_S2: 'SEDIMENTARIOS', LMT_S3: 'SEDIMENTARIOS', LMT_S4: 'SEDIMENTARIOS',
        LMT_U: 'SEDIMENTARIOS', SHL: 'SEDIMENTARIOS', SHL_MA: 'SEDIMENTARIOS', MARA: 'SEDIMENTARIOS', OVD: 'SEDIMENTARIOS', SND: 'SEDIMENTARIOS',
        GSK: 'METAMORFICAS', PSK: 'METAMORFICAS', MSK: 'METAMORFICAS', ESK: 'METAMORFICAS',
        MBC: 'METAMORFICAS', MBL: 'METAMORFICAS', HFL: 'METAMORFICAS', QZT: 'METAMORFICAS', QT: 'METAMORFICAS', SKARN: 'METAMORFICAS',
        TBX: 'BRECHAS', HBX: 'BRECHAS', MBX: 'BRECHAS', BX: 'BRECHAS', MARA_BX: 'BRECHAS',
        EPG: 'ENDOSKARN', EGT: 'ENDOSKARN', ENDO: 'ENDOSKARN',
    };
    Object.values(LOGUEO_POLICY.projects).forEach((proj) => {
        proj.combinations.forEach((c) => {
            const grp = normalizeLithologyGroup(c.grupo);
            if (grp === 'DESCONOCIDO') return;
            [c.lito3, c.lito2, c.lito1].forEach((code) => {
                const u = String(code || '').trim().toUpperCase();
                if (u && u !== '-' && u !== 'VARIOS' && u !== 'NR' && !u.includes('/') && !map[u]) {
                    map[u] = grp;
                }
            });
        });
    });
    return map;
})();

export function getLithologyClass(code: string): string {
    const upper = code.trim().toUpperCase();
    if (!upper) return "DESCONOCIDO";
    if (CODE_TO_GROUP[upper]) return CODE_TO_GROUP[upper];
    if (upper.startsWith("HBX")) return "BRECHAS";
    if (upper.startsWith("LMT")) return "SEDIMENTARIOS";
    if (upper.startsWith("MZ")) return "INTRUSIVOS";
    return normalizeLithologyGroup(upper);
}

export default function RqdPorLitologiaTab({ visiblePoints }: { visiblePoints: DashPoint[] }) {
    const darkMode = useIsDarkMode();
    const theme = getChartTheme(darkMode);
    const [hoverState, setHoverState] = useState<{ code: string; x: number; y: number } | null>(null);
    const [focusedLito, setFocusedLito] = useState<string | null>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Procesar estadísticas de percentiles y bigotes en base a visiblePoints (data real)
    const boxplotStatsList = useMemo((): BoxplotStats[] => {
        const rawGroups: Record<string, number[]> = {};

        visiblePoints.forEach(p => {
            const litoCode = (p.lito3 || p.lito1 || 'S/D').trim().toUpperCase();
            if (!litoCode || litoCode === '-1' || litoCode === '-' || litoCode === 'S/D') return;
            if (p.rqd_pct === -1) return;

            if (!rawGroups[litoCode]) {
                rawGroups[litoCode] = [];
            }
            rawGroups[litoCode].push(p.rqd_pct);
        });

        const knownLitos = ["LMT_M", "LMT_S", "MZM_M", "OVD", "MZD"];
        knownLitos.forEach(l => {
            if (!rawGroups[l]) rawGroups[l] = [];
        });

        return Object.entries(rawGroups).map(([code, values]) => {
            const classLabel = getLithologyClass(code);
            const color = resolveLithologyStyleEntry(code)?.bg || '#475569';

            if (values.length === 0) {
                return {
                    code,
                    classLabel,
                    count: 0,
                    min: 0, max: 0, q1: 0, median: 0, q3: 0, avg: 0, iqr: 0,
                    whiskMin: 0, whiskMax: 0, outliers: [], color
                };
            }

            const n = values.length;
            const sorted = [...values].sort((a, b) => a - b);

            const min = sorted[0];
            const max = sorted[n - 1];
            const avg = sorted.reduce((a, b) => a + b, 0) / n;

            const q1 = sorted[Math.floor(n * 0.25)];
            const median = sorted[Math.floor(n * 0.5)];
            const q3 = sorted[Math.floor(n * 0.75)];
            const iqr = q3 - q1;

            const lowerFence = q1 - 1.5 * iqr;
            const upperFence = q3 + 1.5 * iqr;

            const whiskMin = sorted.find(v => v >= lowerFence) ?? min;
            const whiskMax = [...sorted].reverse().find(v => v <= upperFence) ?? max;

            const outliers = sorted.filter(v => v < whiskMin || v > whiskMax);

            return {
                code,
                classLabel,
                count: n,
                min,
                max,
                q1,
                median,
                q3,
                avg: parseFloat(avg.toFixed(1)),
                iqr: parseFloat(iqr.toFixed(1)),
                whiskMin,
                whiskMax,
                outliers,
                color
            };
        });
    }, [visiblePoints]);

    const autoInterpretation = useMemo(() => {
        const activeStats = boxplotStatsList.filter(s => s.count > 0);
        if (activeStats.length === 0) return null;

        const maxMedian = [...activeStats].sort((a, b) => b.median - a.median)[0];
        const minMedian = [...activeStats].sort((a, b) => a.median - b.median)[0];
        const maxIqr = [...activeStats].sort((a, b) => b.iqr - a.iqr)[0];
        const maxOutliers = [...activeStats].sort((a, b) => b.outliers.length - a.outliers.length)[0];
        const emptyLitos = boxplotStatsList.filter(s => s.count === 0).map(s => s.code);

        return {
            maxMedian,
            minMedian,
            maxIqr,
            maxOutliers,
            emptyLitos
        };
    }, [boxplotStatsList]);

    // Obtener los datos de la litología sobre la que está el cursor
    const activeHoveredStat = useMemo(() => {
        if (!hoverState) return null;
        return boxplotStatsList.find(s => s.code === hoverState.code) || null;
    }, [hoverState, boxplotStatsList]);

    return (
        <div className="space-y-6 animate-fade-in text-slate-300 bg-[#090f1d] p-6 rounded-xl border border-navy-800/80 shadow-2xl select-none">

            {/* Títulos */}
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                    <h2 className="text-md font-bold text-slate-100 tracking-wide uppercase">RQD por Litología 3</h2>
                    <p className="text-xs text-slate-400 font-semibold">Permite comparar dispersión y outliers por litología. Haz clic o pasa el cursor sobre cualquier roca para detallar o resaltar.</p>
                </div>
                <FullscreenButton onClick={() => setIsFullscreen(true)} />
            </div>

            {/* Tags rápidos de rocas */}
            <div className="flex flex-wrap items-center gap-1.5">
                {focusedLito && (
                    <button
                        type="button"
                        onClick={() => setFocusedLito(null)}
                        className="px-2 py-0.5 rounded-md text-xs font-bold bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25 cursor-pointer"
                    >
                        Todas
                    </button>
                )}
                {boxplotStatsList.filter((s) => s.count > 0).map((s) => (
                    <LithologyTag
                        key={`pill-${s.code}`}
                        code={s.code}
                        count={s.count}
                        active={focusedLito === s.code}
                        dimmed={focusedLito !== null && focusedLito !== s.code}
                        onClick={() => setFocusedLito((prev) => (prev === s.code ? null : s.code))}
                    />
                ))}
            </div>

            {/* ── GRÁFICO BOXPLOT COHERENTE Y ALINEADO (Solo scroll horizontal si excede ancho) ── */}
            <div className="relative w-full border-b border-navy-800 mt-4 flex overflow-x-auto overflow-y-hidden scrollbar-thin pb-2" onMouseLeave={() => setHoverState(null)}>

                {/* Y-Axis Labels */}
                <div className="w-14 shrink-0 flex flex-col justify-between text-xs font-bold text-slate-500 border-r border-navy-850 h-[300px] pr-2 text-right relative sticky left-0 bg-[#090f1d] z-20">
                    <span>100</span>
                    <span>75</span>
                    <span>50</span>
                    <span>25</span>
                    <span>0</span>
                    <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-navy-800" />
                    <span className="absolute left-[-12px] top-[140px] -rotate-90 whitespace-nowrap text-xs uppercase tracking-wider text-slate-500 font-black">RQD (%)</span>
                </div>

                {/* Boxplot Render Area */}
                <div className="flex-1 min-w-max h-[340px] relative flex justify-around gap-4 pl-4 pr-4">

                    {/* Guías Horizontales Geomecánicas */}
                    <div className="absolute left-4 right-4 top-0 h-[300px] flex flex-col justify-between pointer-events-none">
                        <div className="w-full border-b border-navy-850/60" />
                        <div className="w-full border-b border-emerald-500/25 border-dashed" />
                        <div className="w-full border-b border-amber-500/25 border-dashed" />
                        <div className="w-full border-b border-red-500/25 border-dashed" />
                        <div className="w-full border-b border-navy-850/60" />
                    </div>

                    {/* Cajas Individuales */}
                    {boxplotStatsList.map((stat) => {
                        const toY = (val: number) => 100 - val;
                        const hasData = stat.count > 0;
                        const contrastColor = ensureChartContrast(stat.color, darkMode);
                        const isDimmed = focusedLito !== null && focusedLito !== stat.code;

                        return (
                            <div
                                key={stat.code}
                                onClick={() => hasData && setFocusedLito((prev) => (prev === stat.code ? null : stat.code))}
                                className={`flex flex-col items-center w-24 relative h-[300px] group z-10 cursor-pointer transition-opacity ${isDimmed ? 'opacity-30' : 'opacity-100'}`}
                                onMouseEnter={(e) => {
                                    setHoverState({ code: stat.code, x: e.clientX, y: e.clientY });
                                }}
                                onMouseMove={(e) => {
                                    setHoverState({ code: stat.code, x: e.clientX, y: e.clientY });
                                }}
                                onMouseLeave={() => {
                                    setHoverState((prev) => (prev?.code === stat.code ? null : prev));
                                }}
                            >
                                {hasData ? (
                                    <div className="w-10 h-full relative">

                                        {/* Bigote Vertical */}
                                        <div
                                            className="absolute left-[19px] w-[2px] bg-slate-500 border-dashed"
                                            style={{
                                                top: `${toY(stat.whiskMax)}%`,
                                                height: `${stat.whiskMax - stat.whiskMin}%`
                                            }}
                                        />

                                        {/* Tope Horizontal Superior */}
                                        <div className="absolute left-3 right-3 h-[2px] bg-slate-500" style={{ top: `${toY(stat.whiskMax)}%` }} />

                                        {/* Tope Horizontal Inferior */}
                                        <div className="absolute left-3 right-3 h-[2px] bg-slate-500" style={{ top: `${toY(stat.whiskMin)}%` }} />

                                        {/* Caja Intercuartil Principal (Q1 a Q3) */}
                                        <div
                                            className="absolute left-0 right-0 border-2 rounded-sm cursor-pointer transition-all hover:brightness-110"
                                            style={{
                                                top: `${toY(stat.q3)}%`,
                                                height: `${Math.max(4, stat.q3 - stat.q1)}%`,
                                                backgroundColor: darkMode ? `${stat.color}45` : `${contrastColor}30`,
                                                borderColor: contrastColor
                                            }}
                                        />

                                        {/* Línea de la Mediana */}
                                        <div
                                            className="absolute left-0 right-0 h-[2px] shadow-md"
                                            style={{ top: `${toY(stat.median)}%`, backgroundColor: darkMode ? '#ffffff' : '#0f172a' }}
                                        />

                                        {/* Marcación de Outliers */}
                                        {stat.outliers.map((o, oIdx) => (
                                            <div
                                                key={oIdx}
                                                className={`absolute w-2 h-2 rounded-full border ${darkMode ? 'border-slate-950' : 'border-white'}`}
                                                style={{
                                                    top: `${toY(o)}%`,
                                                    left: '16px',
                                                    backgroundColor: contrastColor
                                                }}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="w-10 h-full flex items-center justify-center">
                                        <span className="text-xs text-slate-500 italic">S/D</span>
                                    </div>
                                )}

                                {/* Etiquetas de las Categorías en el Eje X */}
                                <span className="absolute bottom-[-28px] text-xs font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">{stat.code}</span>
                            </div>
                        );
                    })}

                </div>
            </div>

            <FloatingTooltip
                visible={Boolean(activeHoveredStat && hoverState)}
                clientX={hoverState?.x ?? 0}
                clientY={hoverState?.y ?? 0}
                maxWidth={260}
                onAutoHide={() => setHoverState(null)}
            >
                {activeHoveredStat && (
                    <div className="w-[210px] text-left space-y-1.5">
                        <div className="flex items-center justify-between gap-2 border-b pb-1.5" style={{ borderColor: theme.gridStroke }}>
                            <LithologyTag code={activeHoveredStat.code} count={activeHoveredStat.count} />
                        </div>
                        <p className="text-xs font-bold uppercase tracking-wide" style={{ color: theme.tooltipMuted }}>
                            {activeHoveredStat.classLabel}
                        </p>
                        <div className="grid grid-cols-2 gap-y-0.5 pt-0.5 font-mono font-medium">
                            <span>Máx</span><span className="text-right font-bold">{activeHoveredStat.max}%</span>
                            <span>Q3</span><span className="text-right font-bold">{activeHoveredStat.q3}%</span>
                            <span>Mediana</span><span className="text-right font-black text-cyan-400">{activeHoveredStat.median}%</span>
                            <span style={{ color: theme.tooltipMuted }}>Promedio</span><span className="text-right font-bold">{activeHoveredStat.avg}%</span>
                            <span>Q1</span><span className="text-right font-bold">{activeHoveredStat.q1}%</span>
                            <span>Mín</span><span className="text-right font-bold">{activeHoveredStat.min}%</span>
                            <span style={{ color: theme.tooltipMuted }}>IQR</span><span className="text-right font-bold">{activeHoveredStat.iqr}%</span>
                            <span style={{ color: theme.tooltipMuted }}>Outliers</span><span className="text-right font-bold">{activeHoveredStat.outliers.length}</span>
                        </div>
                    </div>
                )}
            </FloatingTooltip>

            {/* Etiqueta del Eje X */}
            <div className="text-center text-xs font-bold uppercase tracking-widest text-slate-500 mt-1">
                Litología
            </div>

            {/* Leyenda de Clases Geológicas con Tags 3D */}
            <div className="flex flex-wrap gap-2 justify-center pt-1">
                {['INTRUSIVOS', 'SEDIMENTARIOS', 'BRECHAS', 'METAMORFICAS', 'ENDOSKARN', 'DESCONOCIDO'].map((grp) => (
                    <LithologyTag key={grp} code={grp} />
                ))}
            </div>

            {/* Leyenda de Guías Geomecánicas */}
            <div className="flex flex-wrap gap-x-5 justify-center text-xs font-bold text-slate-500">
                <div className="flex items-center gap-2"><span className="w-5 h-[1.5px] border-b border-red-500 border-dashed" /> RQD 25% (Muy mala calidad)</div>
                <div className="flex items-center gap-2"><span className="w-5 h-[1.5px] border-b border-amber-500 border-dashed" /> RQD 50% (Regular)</div>
                <div className="flex items-center gap-2"><span className="w-5 h-[1.5px] border-b border-emerald-500 border-dashed" /> RQD 75% (Buena calidad)</div>
            </div>

            {/* Interpretación Automática */}
            {autoInterpretation && (
                <div className="border border-navy-800/80 rounded-lg p-4 bg-navy-950/20 space-y-3 font-sans">
                    <h3 className="text-xs font-black text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Shield size={12} /> Interpretación automática
                    </h3>
                    <ul className="space-y-2 text-xs font-semibold text-slate-300 leading-normal pl-4 list-disc">
                        {autoInterpretation.maxMedian && (
                            <li className="flex flex-wrap items-center gap-1.5">
                                <span>Mayor mediana de RQD:</span>
                                <LithologyTag code={autoInterpretation.maxMedian.code} suffix={`${autoInterpretation.maxMedian.median}%`} />
                                <span>— {autoInterpretation.maxMedian.classLabel}.</span>
                            </li>
                        )}
                        {autoInterpretation.minMedian && (
                            <li className="flex flex-wrap items-center gap-1.5">
                                <span>Menor mediana de RQD:</span>
                                <LithologyTag code={autoInterpretation.minMedian.code} suffix={`${autoInterpretation.minMedian.median}%`} />
                                <span>— {autoInterpretation.minMedian.classLabel}.</span>
                            </li>
                        )}
                        {autoInterpretation.maxIqr && (
                            <li className="flex flex-wrap items-center gap-1.5">
                                <span>Mayor dispersión (IQR = <strong className="text-slate-100">{autoInterpretation.maxIqr.iqr}%</strong>):</span>
                                <LithologyTag code={autoInterpretation.maxIqr.code} />
                            </li>
                        )}
                        {autoInterpretation.maxOutliers && autoInterpretation.maxOutliers.outliers.length > 0 && (
                            <li className="flex flex-wrap items-center gap-1.5">
                                <span>Más outliers:</span>
                                <LithologyTag code={autoInterpretation.maxOutliers.code} count={autoInterpretation.maxOutliers.outliers.length} />
                            </li>
                        )}
                        {autoInterpretation.emptyLitos.length > 0 && (
                            <li>
                                Litologías no en tabla maestra: <strong className="text-slate-400">{autoInterpretation.emptyLitos.join(', ')}</strong>.
                            </li>
                        )}
                    </ul>
                </div>
            )}

        <FullscreenModal
            isOpen={isFullscreen}
            onClose={() => setIsFullscreen(false)}
            title="RQD por Litología 3"
            subtitle="Permite comparar dispersión y outliers por litología."
        >
            <div className="space-y-6 select-none">
                <div className="relative w-full h-[520px] border-b border-navy-800 flex">
                    <div className="w-10 flex flex-col justify-between text-xs font-bold text-slate-500 border-r border-navy-850 h-[460px] pr-2 text-right relative">
                        <span>100</span><span>75</span><span>50</span><span>25</span><span>0</span>
                        <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-navy-800" />
                    </div>
                    <div className="flex-1 h-[460px] relative flex justify-around pl-4">
                        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                            <div className="w-full border-b border-navy-850/60" />
                            <div className="w-full border-b border-emerald-500/25 border-dashed" />
                            <div className="w-full border-b border-amber-500/25 border-dashed" />
                            <div className="w-full border-b border-red-500/25 border-dashed" />
                            <div className="w-full border-b border-navy-850/60" />
                        </div>
                        {boxplotStatsList.map((stat) => {
                            const toY = (val: number) => 100 - val;
                            const contrastColor = ensureChartContrast(stat.color, darkMode);
                            return (
                                <div key={`fs-${stat.code}`} className="flex flex-col items-center justify-end w-24 relative h-full z-10">
                                    {stat.count > 0 ? (
                                        <div className="w-12 h-full relative">
                                            <div className="absolute left-[23px] w-[2px] bg-slate-500" style={{ top: `${toY(stat.whiskMax)}%`, height: `${stat.whiskMax - stat.whiskMin}%` }} />
                                            <div className="absolute left-3 right-3 h-[2px] bg-slate-500" style={{ top: `${toY(stat.whiskMax)}%` }} />
                                            <div className="absolute left-3 right-3 h-[2px] bg-slate-500" style={{ top: `${toY(stat.whiskMin)}%` }} />
                                            <div
                                                className="absolute left-0 right-0 border-2 rounded-sm"
                                                style={{
                                                    top: `${toY(stat.q3)}%`,
                                                    height: `${Math.max(4, stat.q3 - stat.q1)}%`,
                                                    backgroundColor: darkMode ? `${stat.color}45` : `${contrastColor}30`,
                                                    borderColor: contrastColor,
                                                }}
                                            />
                                            <div
                                                className="absolute left-0 right-0 h-[2px]"
                                                style={{ top: `${toY(stat.median)}%`, backgroundColor: darkMode ? '#ffffff' : '#0f172a' }}
                                            />
                                        </div>
                                    ) : (
                                        <span className="text-xs text-slate-500 italic my-auto">S/D</span>
                                    )}
                                    <span className="absolute bottom-[-24px] text-xs font-bold text-slate-400 uppercase tracking-wider">{stat.code}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </FullscreenModal>
    </div>
    );
}