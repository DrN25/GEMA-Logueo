import { useMemo, useState } from 'react';
import {
  ComposedChart, Scatter, Line, XAxis, YAxis, CartesianGrid, ZAxis,
  ResponsiveContainer, Tooltip, Legend, BarChart, Bar, LabelList, Cell, Label
} from 'recharts';
import {
  type DashPoint,
  getLitoChartColor,
  getChartTheme,
  ensureChartContrast,
  downsampleScatterData,
  getHeatmapBg
} from './rqdDashboardHelpers';
import { useIsDarkMode } from '../../hooks/useIsDarkMode';
import { FullscreenButton, FullscreenModal } from '../../components/ui/FullscreenModal';
import FloatingTooltip from '../../components/ui/FloatingTooltip';
import { LithologyTag } from '../../components/ui/LithologyTag';

interface RqdSixChartsTabProps {
  visiblePoints: DashPoint[];
}

export default function RqdSixChartsTab({ visiblePoints }: RqdSixChartsTabProps) {
  const darkMode = useIsDarkMode();
  const theme = getChartTheme(darkMode);
  const [expandedChart, setExpandedChart] = useState<1 | 2 | 3 | 4 | 5 | 6 | null>(null);
  const [hoveredBox, setHoveredBox] = useState<{ group: any; x: number; y: number } | null>(null);
  const [hoveredViolin, setHoveredViolin] = useState<{ group: any; x: number; y: number } | null>(null);
  const [hoveredHeat, setHoveredHeat] = useState<{ tal: string; bench: number; val: number | undefined; x: number; y: number } | null>(null);
  const [highlightedLito, setHighlightedLito] = useState<string | null>(null);

  const tooltipStyles = {
    contentStyle: {
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      color: theme.tooltipText,
      borderRadius: '8px',
      fontSize: '12px',
      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.2)',
    },
    itemStyle: { color: theme.tooltipText, fontWeight: 600 },
    labelStyle: { color: theme.tooltipText, fontWeight: 700 },
  };

  // [Gráfico 1] Boxplot de RQD por Litología 3
  const lito3BoxPlotData = useMemo(() => {
    const groups: Record<string, number[]> = {};
    visiblePoints.forEach(p => {
      const lito = (p.lito3 || 'S/D').trim().toUpperCase();
      if (lito === '-1' || lito === '-' || lito === 'S/D') return;
      if (!groups[lito]) groups[lito] = [];
      groups[lito].push(p.rqd_pct);
    });

    return Object.entries(groups).map(([lito, vals]) => {
      vals.sort((a, b) => a - b);
      const n = vals.length;
      const min = vals[0];
      const max = vals[n - 1];
      const q1 = vals[Math.floor(n * 0.25)];
      const median = vals[Math.floor(n * 0.5)];
      const q3 = vals[Math.floor(n * 0.75)];
      const iqr = q3 - q1;

      const lowerBound = q1 - (1.5 * iqr);
      const upperBound = q3 + (1.5 * iqr);
      const outliers = vals.filter(v => v < lowerBound || v > upperBound);

      return {
        name: lito,
        box: [q1, q3],
        whiskerMin: min,
        whiskerMax: max,
        median,
        count: n,
        outliers,
        color: getLitoChartColor(lito, darkMode)
      };
    }).sort((a, b) => b.count - a.count);
  }, [visiblePoints, darkMode]);

  // [Gráfico 2] Violin Plot Vertical de RQD por Nivel
  const levelViolinData = useMemo(() => {
    const elevs = visiblePoints.map(p => p.elev_m || 4000).filter(e => !isNaN(e));
    if (elevs.length === 0) return [];

    const binSize = 50;
    const bins: Record<number, number[]> = {};

    visiblePoints.forEach(p => {
      const elev = p.elev_m || 4000;
      const bin = Math.round(elev / binSize) * binSize;
      if (!bins[bin]) bins[bin] = [];
      bins[bin].push(p.rqd_pct);
    });

    return Object.keys(bins)
      .map(Number)
      .sort((a, b) => a - b)
      .map(bench => {
        const rqdList = bins[bench];
        const total = rqdList.length;

        const density = [0, 0, 0, 0, 0];
        rqdList.forEach(r => {
          const idx = Math.min(4, Math.floor(r / 20));
          density[idx]++;
        });

        rqdList.sort((a, b) => a - b);
        const min = rqdList[0];
        const max = rqdList[total - 1];
        const q1 = rqdList[Math.floor(total * 0.25)];
        const median = rqdList[Math.floor(total * 0.5)];
        const q3 = rqdList[Math.floor(total * 0.75)];

        const stepWidths = density.map(d => total > 0 ? (d / total) * 16 : 0);

        return {
          bench,
          name: `Nivel ${bench}`,
          count: total,
          min, max, q1, median, q3,
          density: stepWidths
        };
      }).filter(item => item.count >= 2);
  }, [visiblePoints]);

  // [Gráfico 3] Scatter Plot RMR vs RQD con Colores por Litología
  const scatterRmrRqd = useMemo(() => {
    const valid = visiblePoints.filter(p => p.rmr89 !== undefined && p.rmr89 !== null);
    return downsampleScatterData(valid, 'rqd_pct', 'rmr89');
  }, [visiblePoints]);

  const trendlineRmrRqd = useMemo(() => {
    const pts = visiblePoints.filter(p => p.rmr89 !== undefined && p.rmr89 !== null);
    if (pts.length < 2) return [];

    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    const n = pts.length;
    pts.forEach(p => {
      const x = p.rqd_pct;
      const y = p.rmr89!;
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
    });

    const num = (n * sumXY) - (sumX * sumY);
    const den = (n * sumXX) - (sumX * sumX);
    if (den === 0) return [];

    const slope = num / den;
    const intercept = (sumY - slope * sumX) / n;

    return [
      { x: 0, y: Math.max(0, Math.min(120, intercept)) },
      { x: 100, y: Math.max(0, Math.min(120, slope * 100 + intercept)) }
    ];
  }, [visiblePoints]);

  // [Gráfico 4] Heatmap Matrix de Taladro - Nivel (Cota de 25m)
  const heatmapMatrix = useMemo(() => {
    const elevs = visiblePoints.map(p => p.elev_m || 4000).filter(e => !isNaN(e));
    if (elevs.length === 0) return { benches: [], taladros: [], grid: {} };

    const binSize = 25;
    const minE = Math.min(...elevs);
    const maxE = Math.max(...elevs);

    const benchesList: number[] = [];
    const startBench = Math.floor(minE / binSize) * binSize;
    const endBench = Math.ceil(maxE / binSize) * binSize;
    for (let b = startBench; b <= endBench; b += binSize) {
      benchesList.push(b);
    }

    const taladroCounts: Record<string, number> = {};
    visiblePoints.forEach(p => {
      taladroCounts[p.taladro] = (taladroCounts[p.taladro] || 0) + 1;
    });
    const sortedTaladros = Object.entries(taladroCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10) // Mostrar top 10 taladros en Heatmap
      .map(x => x[0]);

    const gridAccum: Record<string, Record<number, { sum: number; count: number }>> = {};
    sortedTaladros.forEach(t => { gridAccum[t] = {}; });

    visiblePoints.forEach(p => {
      const t = p.taladro;
      if (!gridAccum[t]) return;
      const b = Math.round((p.elev_m || 4000) / binSize) * binSize;
      if (benchesList.includes(b)) {
        if (!gridAccum[t][b]) gridAccum[t][b] = { sum: 0, count: 0 };
        gridAccum[t][b].sum += p.rqd_pct;
        gridAccum[t][b].count++;
      }
    });

    const grid: Record<string, Record<number, number>> = {};
    sortedTaladros.forEach(t => {
      grid[t] = {};
      benchesList.forEach(b => {
        const cell = gridAccum[t][b];
        if (cell && cell.count > 0) {
          grid[t][b] = Math.round(cell.sum / cell.count);
        }
      });
    });

    const activeBenches = benchesList.filter(b => {
      return sortedTaladros.some(t => grid[t][b] !== undefined);
    });

    return {
      benches: activeBenches.sort((a, b) => a - b),
      taladros: sortedTaladros,
      grid
    };
  }, [visiblePoints]);

  // [Gráfico 5] Histograma con Curva de Densidad
  const rqdDistributionData = useMemo(() => {
    const bins = Array(10).fill(0);
    visiblePoints.forEach(p => {
      const pct = p.rqd_pct;
      const binIdx = Math.min(9, Math.floor(pct / 10));
      bins[binIdx]++;
    });

    const labels = ["0-10", "10-20", "20-30", "30-40", "40-50", "50-60", "60-70", "70-80", "80-90", "90-100"];

    const densityCurve = bins.map((_, idx) => {
      const start = Math.max(0, idx - 1);
      const end = Math.min(9, idx + 1);
      let sum = 0;
      for (let i = start; i <= end; i++) sum += bins[i];
      const avg = sum / (end - start + 1);
      return visiblePoints.length > 0 ? parseFloat(avg.toFixed(1)) : 0;
    });

    return bins.map((qty, idx) => ({
      name: labels[idx],
      cantidad: qty,
      densidad: densityCurve[idx]
    }));
  }, [visiblePoints]);

  // [Gráfico 6] Categorías RMR por Litología 3 (USANDO LITO3)
  const rmrLitoStackedData = useMemo(() => {
    const groups: Record<string, { muyBuena: number; buena: number; regular: number; mala: number; muyMala: number }> = {};

    visiblePoints.forEach(p => {
      const lito = (p.lito3 || 'S/D').trim().toUpperCase();
      if (lito === '-1' || lito === '-' || lito === 'S/D') return;
      const rmr = p.rmr89;
      if (rmr === undefined || rmr === null) return;

      if (!groups[lito]) {
        groups[lito] = { muyBuena: 0, buena: 0, regular: 0, mala: 0, muyMala: 0 };
      }

      if (rmr >= 81) groups[lito].muyBuena++;
      else if (rmr >= 61) groups[lito].buena++;
      else if (rmr >= 41) groups[lito].regular++;
      else if (rmr >= 21) groups[lito].mala++;
      else groups[lito].muyMala++;
    });

    return Object.entries(groups).map(([lito, counts]) => ({
      name: lito,
      "Muy buena": counts.muyBuena,
      "Buena": counts.buena,
      "Regular": counts.regular,
      "Mala": counts.mala,
      "Muy mala": counts.muyMala,
      total: counts.muyBuena + counts.buena + counts.regular + counts.mala + counts.muyMala
    })).sort((a, b) => b.total - a.total).slice(0, 10);
  }, [visiblePoints]);

  const renderChartBody = (chartId: 1 | 2 | 3 | 4 | 5 | 6, isExpanded = false) => {
    const chartH = isExpanded ? 500 : 320;
    if (chartId === 1) {
      return (
        <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
          <div
            className="flex-1 w-full overflow-x-auto overflow-y-hidden scrollbar-thin mt-2 border border-navy-900/60 rounded-lg p-2 bg-navy-950/40"
            onMouseLeave={() => setHoveredBox(null)}
          >
            <div className="min-w-max flex items-stretch" style={{ height: chartH }}>
              <div className="w-8 shrink-0 flex flex-col justify-between text-xs font-bold text-slate-500 border-r border-navy-900/60 pr-1 select-none py-2 sticky left-0 bg-[#090f1d] z-20">
                <span>100</span><span>80</span><span>60</span><span>40</span><span>20</span><span>0</span>
              </div>
              <div className="flex-1 flex justify-around items-end gap-4 pl-4 pr-4 relative h-full">
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none py-2">
                  {[1, 2, 3, 4, 5].map(v => <div key={v} className="w-full border-b border-navy-900/40" />)}
                </div>
                {lito3BoxPlotData.length === 0 ? (
                  <div className="text-xs text-slate-500 italic m-auto">Datos insuficientes</div>
                ) : (
                  lito3BoxPlotData.map(group => {
                    const toY = (val: number) => 100 - val;
                    const q1 = group.box[0];
                    const q3 = group.box[1];
                    const isDimmed = highlightedLito !== null && highlightedLito !== group.name;
                    return (
                      <div
                        key={group.name}
                        onClick={() => setHighlightedLito((prev) => (prev === group.name ? null : group.name))}
                        onMouseEnter={(e) => setHoveredBox({ group, x: e.clientX, y: e.clientY })}
                        onMouseMove={(e) => setHoveredBox({ group, x: e.clientX, y: e.clientY })}
                        onMouseLeave={() => setHoveredBox((prev) => (prev?.group.name === group.name ? null : prev))}
                        className={`flex flex-col items-center justify-end w-20 z-10 relative h-full pt-4 cursor-pointer transition-opacity ${isDimmed ? 'opacity-30' : 'opacity-100'}`}
                      >
                        <div className="w-8 h-full relative">
                          <div className="absolute left-[15px] w-[2px] bg-slate-500" style={{ top: `${toY(group.whiskerMax)}%`, bottom: `${100 - toY(group.whiskerMin)}%` }} />
                          <div className="absolute left-2 right-2 h-[2px] bg-slate-500" style={{ top: `${toY(group.whiskerMax)}%` }} />
                          <div className="absolute left-2 right-2 h-[2px] bg-slate-500" style={{ top: `${toY(group.whiskerMin)}%` }} />
                          <div
                            className="absolute left-0 right-0 border rounded-sm hover:brightness-110 transition-all"
                            style={{
                              top: `${toY(group.median)}%`,
                              transform: `translateY(-${(q3 - q1) / 2}%)`,
                              height: `${Math.max(3, q3 - q1)}%`,
                              backgroundColor: darkMode ? `${group.color}38` : `${group.color}2e`,
                              borderColor: group.color,
                              borderWidth: '2px'
                            }}
                          />
                          <div
                            className="absolute left-0 right-0 h-[3px] shadow-sm"
                            style={{ top: `${toY(group.median)}%`, backgroundColor: darkMode ? '#ffffff' : '#0f172a' }}
                          />
                          {group.outliers.map((o, idx) => (
                            <div key={idx} className={`absolute w-2 h-2 rounded-full bg-red-500 border left-[12px] ${darkMode ? 'border-slate-900' : 'border-white'}`} style={{ top: `${toY(o)}%` }} />
                          ))}
                        </div>
                        <span className="text-xs font-black text-slate-300 tracking-wider truncate max-w-full uppercase mt-2">{group.name}</span>
                        <span className="text-xs text-slate-500 font-bold leading-none mt-1">n={group.count}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
          {lito3BoxPlotData.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {lito3BoxPlotData.slice(0, 8).map((g) => (
                <LithologyTag
                  key={`six1-${g.name}`}
                  code={g.name}
                  count={g.count}
                  active={highlightedLito === g.name}
                  dimmed={highlightedLito !== null && highlightedLito !== g.name}
                  onClick={() => setHighlightedLito((prev) => (prev === g.name ? null : g.name))}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    if (chartId === 2) {
      const violinStroke = ensureChartContrast('#06b6d4', darkMode);
      return (
        <div
          className="flex-1 w-full overflow-x-auto overflow-y-hidden scrollbar-thin mt-2 border border-navy-900/60 rounded-lg p-2 bg-navy-950/40"
          onMouseLeave={() => setHoveredViolin(null)}
        >
          <div className="min-w-max flex items-stretch" style={{ height: chartH }}>
            <div className="w-8 shrink-0 flex flex-col justify-between text-xs font-bold text-slate-500 border-r border-navy-900/60 pr-1 select-none py-2 sticky left-0 bg-[#090f1d] z-20">
              <span>100</span><span>80</span><span>60</span><span>40</span><span>20</span><span>0</span>
            </div>
            <div className="flex-1 flex justify-around items-end gap-3 pl-4 pr-4 relative h-full">
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none py-2">
                {[1, 2, 3, 4, 5].map(v => <div key={v} className="w-full border-b border-navy-900/40" />)}
              </div>
              {levelViolinData.length === 0 ? (
                <div className="text-xs text-slate-500 italic m-auto">Sin niveles cargados</div>
              ) : (
                levelViolinData.map(group => {
                  const toY = (val: number) => 100 - val;
                  const q1 = group.q1;
                  const q3 = group.q3;

                  return (
                    <div
                      key={group.bench}
                      onMouseEnter={(e) => setHoveredViolin({ group, x: e.clientX, y: e.clientY })}
                      onMouseMove={(e) => setHoveredViolin({ group, x: e.clientX, y: e.clientY })}
                      onMouseLeave={() => setHoveredViolin((prev) => (prev?.group.bench === group.bench ? null : prev))}
                      className="flex flex-col items-center justify-end w-20 z-10 relative h-full pt-4 cursor-pointer hover:bg-navy-900/15 rounded-md transition-colors"
                    >
                      <div className="w-10 h-full relative flex items-center justify-center">
                        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 40 100" preserveAspectRatio="none">
                          {(() => {
                            const steps = group.density;
                            const ptsUpper: string[] = [];
                            const ptsLower: string[] = [];
                            steps.forEach((w, idx) => {
                              const y = 5 + idx * 22.5;
                              ptsUpper.push(`${20 - w},${y}`);
                              ptsLower.unshift(`${20 + w},${y}`);
                            });
                            const pathString = [...ptsUpper, ...ptsLower].join(' ');
                            return (
                              <polygon points={pathString} fill="url(#violinGrad)" stroke={violinStroke} strokeWidth="0.9" />
                            );
                          })()}
                          <defs>
                            <linearGradient id="violinGrad" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor={violinStroke} stopOpacity="0.12" />
                              <stop offset="50%" stopColor={violinStroke} stopOpacity="0.45" />
                              <stop offset="100%" stopColor={violinStroke} stopOpacity="0.12" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="absolute w-1 bg-slate-600 rounded-full" style={{ top: `${toY(q3)}%`, bottom: `${100 - toY(q1)}%` }} />
                        <div
                          className="absolute w-2.5 h-2.5 rounded-full border z-20 shadow-md"
                          style={{
                            top: `calc(${toY(group.median)}% - 5px)`,
                            backgroundColor: darkMode ? '#ffffff' : '#0f172a',
                            borderColor: darkMode ? '#0f172a' : '#ffffff',
                          }}
                        />
                      </div>

                      <span className="text-xs font-black text-slate-300 tracking-wider mt-2 uppercase">{group.name.replace('Nivel ', 'N')}</span>
                      <span className="text-xs text-slate-500 font-bold leading-none mt-1">n={group.count}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      );
    }

    if (chartId === 3) {
      return (
        <div className="flex-1 w-full overflow-x-auto overflow-y-hidden scrollbar-thin mt-2 border border-navy-900/60 rounded-lg p-2 bg-navy-950/40">
          <div style={{ minWidth: 520, height: chartH }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart margin={{ top: 16, right: 20, bottom: 32, left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.gridStroke} />
                <XAxis type="number" dataKey="x" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke}>
                  <Label value="RQD (%)" offset={14} position="bottom" fill={theme.labelFill} fontSize={12} fontWeight="bold" />
                </XAxis>
                <YAxis type="number" dataKey="y" domain={[0, 120]} ticks={[0, 20, 40, 60, 80, 100, 120]} tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke}>
                  <Label value="RMR'89" angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: theme.labelFill, fontSize: 12, fontWeight: 'bold' }} dx={-2} />
                </YAxis>
                <ZAxis type="number" range={[42, 42]} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0]?.payload;
                    if (!pt || pt.taladro === undefined) return null;
                    const rock = (pt.lito3 && pt.lito3 !== '-1' && pt.lito3 !== '-' ? pt.lito3 : pt.lito1) || 'S/D';
                    return (
                      <div
                        className="rounded-xl border p-3 text-xs shadow-2xl space-y-1.5"
                        style={{ backgroundColor: theme.tooltipBg, borderColor: theme.tooltipBorder, color: theme.tooltipText }}
                      >
                        <div className="flex items-center justify-between gap-2 border-b pb-1.5" style={{ borderColor: theme.gridStroke }}>
                          <span className="font-black text-cyan-400">{pt.taladro}</span>
                          <span className="font-bold text-slate-400">Corrida {pt.corrida}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 items-center">
                          {pt.lito1 && pt.lito1 !== 'S/D' && <LithologyTag code={pt.lito1} />}
                          {pt.lito3 && pt.lito3 !== 'S/D' && pt.lito3 !== pt.lito1 && <LithologyTag code={pt.lito3} />}
                          {(!pt.lito1 && !pt.lito3) && <LithologyTag code={rock} />}
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 pt-0.5 font-mono">
                          <span style={{ color: theme.tooltipMuted }}>RQD Medido:</span>
                          <span className="font-black text-right">{pt.rqd_pct}%</span>
                          <span style={{ color: theme.tooltipMuted }}>RMR'89:</span>
                          <span className="font-black text-right text-cyan-400">{pt.rmr89}</span>
                          <span style={{ color: theme.tooltipMuted }}>Profundidad:</span>
                          <span className="font-bold text-right">{pt.prof_m} m</span>
                        </div>
                      </div>
                    );
                  }}
                />

                <Scatter name="Datos" data={scatterRmrRqd}>
                  {scatterRmrRqd.map((entry, idx) => {
                    const code = (entry.lito3 && entry.lito3 !== '-1' && entry.lito3 !== '-' ? entry.lito3 : entry.lito1 || '').trim().toUpperCase();
                    const isDimmed = highlightedLito !== null && code !== highlightedLito && (entry.lito1 || '').trim().toUpperCase() !== highlightedLito;
                    return (
                      <Cell
                        key={`cell-${idx}`}
                        fill={getLitoChartColor(entry.lito1 || code, darkMode)}
                        stroke={theme.pointOutline}
                        strokeWidth={darkMode ? 0.6 : 0.9}
                        fillOpacity={isDimmed ? 0.15 : 0.92}
                        style={{ cursor: 'pointer' }}
                        onClick={() => code && setHighlightedLito((prev) => (prev === code ? null : code))}
                      />
                    );
                  })}
                </Scatter>
                <Line name="Tendencia" data={trendlineRmrRqd} dataKey="y" stroke={theme.trendStroke} strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      );
    }

    if (chartId === 4) {
      return (
        <div
          className="flex-1 w-full overflow-x-auto overflow-y-hidden scrollbar-thin mt-2 border border-navy-900/60 rounded-lg p-2 bg-navy-950/40"
          onMouseLeave={() => setHoveredHeat(null)}
        >
          <div className="min-w-max flex flex-col" style={{ minHeight: isExpanded ? 460 : 300 }}>
            {heatmapMatrix.benches.length === 0 ? (
              <div className="text-xs text-slate-500 italic m-auto">Sin datos espaciales</div>
            ) : (
              <table className="w-full min-w-max border-collapse">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-xs font-bold text-slate-400 uppercase tracking-widest sticky left-0 bg-navy-950 z-20 w-24">Taladro</th>
                    {heatmapMatrix.benches.map(bench => (
                      <th key={bench} className="p-2 text-center text-xs font-bold text-slate-400 whitespace-nowrap px-4">{bench}m</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {heatmapMatrix.taladros.map(tal => (
                    <tr key={tal}>
                      <td className="p-2 text-xs font-black text-slate-200 truncate sticky left-0 bg-navy-950 border-r border-navy-900" title={tal}>{tal.slice(-10)}</td>
                      {heatmapMatrix.benches.map(bench => {
                        const val = heatmapMatrix.grid[tal]?.[bench];
                        return (
                          <td
                            key={`${tal}-${bench}`}
                            onMouseEnter={(e) => setHoveredHeat({ tal, bench, val, x: e.clientX, y: e.clientY })}
                            onMouseMove={(e) => setHoveredHeat({ tal, bench, val, x: e.clientX, y: e.clientY })}
                            onMouseLeave={() => setHoveredHeat(null)}
                            className={`p-2 text-center font-bold text-xs border border-navy-900 rounded-sm transition-all cursor-pointer hover:ring-2 hover:ring-cyan-400 ${val !== undefined ? getHeatmapBg(val) : 'bg-navy-950/20 text-slate-500'}`}
                          >
                            {val !== undefined ? val : '—'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      );
    }

    if (chartId === 5) {
      return (
        <div className="flex-1 w-full overflow-x-auto overflow-y-hidden scrollbar-thin mt-2 border border-navy-900/60 rounded-lg p-2 bg-navy-950/40">
          <div style={{ minWidth: 520, height: chartH }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={rqdDistributionData} margin={{ top: 22, right: 16, bottom: 16, left: 6 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke} interval={0} />
                <YAxis tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke} />
                <Tooltip
                  {...tooltipStyles}
                  formatter={(value: any, name: any) => {
                    if (name === 'Frecuencia' && visiblePoints.length > 0) {
                      const pct = ((Number(value) / visiblePoints.length) * 100).toFixed(1);
                      return [`${value} corridas (${pct}%)`, name];
                    }
                    return [value, name];
                  }}
                />

                <Bar dataKey="cantidad" fill={darkMode ? '#2563eb' : '#1d4ed8'} radius={[4, 4, 0, 0]} name="Frecuencia">
                  <LabelList dataKey="cantidad" position="top" fill={theme.labelFill} fontSize={12} fontWeight="bold" />
                </Bar>
                <Line type="monotone" dataKey="densidad" stroke={darkMode ? '#38bdf8' : '#0284c7'} strokeWidth={2.5} dot={false} activeDot={false} name="Densidad Promedio" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
        <div className="flex-1 w-full overflow-x-auto overflow-y-hidden scrollbar-thin mt-2 border border-navy-900/60 rounded-lg p-2 bg-navy-950/40">
          <div style={{ minWidth: 520, height: chartH }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rmrLitoStackedData} margin={{ top: 22, right: 16, bottom: 16, left: 6 }} maxBarSize={70}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke} />
                <YAxis tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    const row = payload[0]?.payload;
                    return (
                      <div
                        className="rounded-xl border p-3 text-xs shadow-2xl space-y-1.5 min-w-[200px]"
                        style={{ backgroundColor: theme.tooltipBg, borderColor: theme.tooltipBorder, color: theme.tooltipText }}
                      >
                        <div className="flex items-center justify-between gap-2 border-b pb-1.5" style={{ borderColor: theme.gridStroke }}>
                          <LithologyTag code={String(label || '')} count={row?.total} />
                        </div>
                        <div className="space-y-1">
                          {payload.map((entry: any) => (
                            <div key={entry.dataKey} className="flex items-center justify-between gap-3">
                              <span className="flex items-center gap-1.5 font-semibold">
                                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: entry.color }} />
                                {entry.name}
                              </span>
                              <span className="font-mono font-bold">{entry.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 12, fontWeight: 'bold', color: theme.labelFill }} />

                <Bar dataKey="Muy buena" stackId="a" fill="#10b981" />
                <Bar dataKey="Buena" stackId="a" fill="#2563eb" />
                <Bar dataKey="Regular" stackId="a" fill="#ca8a04" />
                <Bar dataKey="Mala" stackId="a" fill="#ea580c" />
                <Bar dataKey="Muy mala" stackId="a" fill="#dc2626">
                  <LabelList dataKey="total" position="top" fill={theme.labelFill} fontSize={12} fontWeight="bold" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        {rmrLitoStackedData.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {rmrLitoStackedData.map((r) => (
              <LithologyTag
                key={`six6-${r.name}`}
                code={r.name}
                count={r.total}
                active={highlightedLito === r.name}
                dimmed={highlightedLito !== null && highlightedLito !== r.name}
                onClick={() => setHighlightedLito((prev) => (prev === r.name ? null : r.name))}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const chartMeta: Record<1 | 2 | 3 | 4 | 5 | 6, { title: string; subtitle: string }> = {
    1: {
      title: 'RQD por Litología 3',
      subtitle: 'Dispersión y valores atípicos mediante boxplot.',
    },
    2: {
      title: 'RQD por Nivel',
      subtitle: 'Variación vertical en profundidad (bancos de 50m).',
    },
    3: {
      title: 'RMR vs RQD',
      subtitle: 'Correlación por litología y línea de tendencia.',
    },
    4: {
      title: 'Heatmap Taladro - Nivel',
      subtitle: 'Cruce de taladros por cota (25m).',
    },
    5: {
      title: 'Distribución del RQD',
      subtitle: 'Histograma de frecuencias y curva de densidad.',
    },
    6: {
      title: 'Categorías RMR por Litología 3',
      subtitle: 'Conteo de calidad de macizo rocoso por Lito 3.',
    },
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch animate-fade-in">
      {([1, 2, 3, 4, 5, 6] as const).map((id) => (
        <div key={id} className="glass-panel rounded-xl border border-navy-800 p-5 bg-[#090f1d]/90 flex flex-col justify-between h-full min-h-[450px]">
          <div className="mb-2 shrink-0 flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded bg-blue-500/10 text-blue-400 flex items-center justify-center text-xs font-black">{id}</span>
                <h3 className="text-sm font-black text-slate-200 uppercase tracking-wide">{chartMeta[id].title}</h3>
              </div>
              <p className="text-xs text-slate-400 mt-1 font-semibold">{chartMeta[id].subtitle}</p>
            </div>
            <FullscreenButton onClick={() => setExpandedChart(id)} />
          </div>

          {renderChartBody(id, false)}

          {id === 4 && (
            <div className="flex items-center justify-between mt-4 shrink-0">
              <span className="text-xs text-slate-400 uppercase font-black tracking-widest">Escala RQD Promedio (%)</span>
              <div className="flex gap-1 h-3 items-stretch w-40">
                {['bg-[#4c1d95]', 'bg-[#b91c1c]', 'bg-[#ea580c]', 'bg-[#facc15]', 'bg-[#4ade80]', 'bg-[#15803d]'].map((bg, idx) => (
                  <div key={idx} className={`flex-1 ${bg} rounded-sm`} title={[`<25%`, `25-40%`, `40-50%`, `50-65%`, `65-80%`, `>80%`][idx]} />
                ))}
              </div>
            </div>
          )}
        </div>
      ))}

      <FullscreenModal
        isOpen={expandedChart !== null}
        onClose={() => setExpandedChart(null)}
        title={expandedChart ? chartMeta[expandedChart].title : ''}
        subtitle={expandedChart ? chartMeta[expandedChart].subtitle : ''}
      >
        {expandedChart ? renderChartBody(expandedChart, true) : null}
      </FullscreenModal>

      <FloatingTooltip
        visible={Boolean(hoveredBox)}
        clientX={hoveredBox?.x ?? 0}
        clientY={hoveredBox?.y ?? 0}
        maxWidth={250}
        onAutoHide={() => setHoveredBox(null)}
      >
        {hoveredBox && (
          <div className="w-[195px] text-left space-y-1.5">
            <div className="border-b pb-1.5" style={{ borderColor: theme.gridStroke }}>
              <LithologyTag code={hoveredBox.group.name} count={hoveredBox.group.count} />
            </div>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span style={{ color: theme.tooltipMuted }}>Máx:</span><span className="text-right font-bold">{hoveredBox.group.whiskerMax}%</span>
              <span style={{ color: theme.tooltipMuted }}>Q3:</span><span className="text-right font-bold">{hoveredBox.group.box[1]}%</span>
              <span className="text-cyan-400 font-bold">Mediana:</span><span className="text-right font-black text-cyan-400">{hoveredBox.group.median}%</span>
              <span style={{ color: theme.tooltipMuted }}>Q1:</span><span className="text-right font-bold">{hoveredBox.group.box[0]}%</span>
              <span style={{ color: theme.tooltipMuted }}>Mín:</span><span className="text-right font-bold">{hoveredBox.group.whiskerMin}%</span>
              <span style={{ color: theme.tooltipMuted }}>Outliers:</span><span className="text-right font-bold">{hoveredBox.group.outliers.length}</span>
            </div>
          </div>
        )}
      </FloatingTooltip>

      <FloatingTooltip
        visible={Boolean(hoveredViolin)}
        clientX={hoveredViolin?.x ?? 0}
        clientY={hoveredViolin?.y ?? 0}
        maxWidth={240}
        onAutoHide={() => setHoveredViolin(null)}
      >
        {hoveredViolin && (
          <div className="w-[195px] text-left space-y-1.5">
            <p className="font-black text-cyan-400 border-b pb-1" style={{ borderColor: theme.gridStroke }}>
              Cota {hoveredViolin.group.bench} m ({hoveredViolin.group.count} corr.)
            </p>
            <div className="grid grid-cols-2 gap-y-0.5 font-mono">
              <span style={{ color: theme.tooltipMuted }}>Máx RQD:</span><span className="text-right font-bold">{hoveredViolin.group.max}%</span>
              <span style={{ color: theme.tooltipMuted }}>Q3:</span><span className="text-right font-bold">{hoveredViolin.group.q3}%</span>
              <span className="text-cyan-400 font-bold">Mediana:</span><span className="text-right font-black text-cyan-400">{hoveredViolin.group.median}%</span>
              <span style={{ color: theme.tooltipMuted }}>Q1:</span><span className="text-right font-bold">{hoveredViolin.group.q1}%</span>
              <span style={{ color: theme.tooltipMuted }}>Mín RQD:</span><span className="text-right font-bold">{hoveredViolin.group.min}%</span>
            </div>
          </div>
        )}
      </FloatingTooltip>

      <FloatingTooltip
        visible={Boolean(hoveredHeat)}
        clientX={hoveredHeat?.x ?? 0}
        clientY={hoveredHeat?.y ?? 0}
        maxWidth={240}
        onAutoHide={() => setHoveredHeat(null)}
      >
        {hoveredHeat && (
          <div className="space-y-1 text-left">
            <p className="font-black text-cyan-400">{hoveredHeat.tal}</p>
            <p style={{ color: theme.tooltipMuted }}>Banco: <strong style={{ color: theme.tooltipText }}>{hoveredHeat.bench} m</strong></p>
            <p style={{ color: theme.tooltipMuted }}>
              RQD Promedio:{' '}
              <strong className="font-mono" style={{ color: theme.tooltipText }}>
                {hoveredHeat.val !== undefined ? `${hoveredHeat.val}%` : 'Sin datos'}
              </strong>
            </p>
          </div>
        )}
      </FloatingTooltip>
    </div>
  );
}
