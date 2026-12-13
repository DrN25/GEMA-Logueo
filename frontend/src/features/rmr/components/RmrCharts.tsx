import { useMemo, useState } from 'react';
import {
  ComposedChart, Scatter, Line, XAxis, YAxis, ZAxis, CartesianGrid,
  ResponsiveContainer, Label, Cell
} from 'recharts';
import {
  BIENIAWSKI_CTRL_MIN,
  BIENIAWSKI_CTRL_MAX,
  BIENIAWSKI_CTRL_MID,
  LAMBDA_CTRL_MIN,
  LAMBDA_CTRL_MAX,
  phTeoricoFn,
  interpolateY,
} from '../useRmrState';
import { getChartTheme, getDrillChartColor } from '../../dashboard/rqdDashboardHelpers';
import { useIsDarkMode } from '../../../hooks/useIsDarkMode';
import FloatingTooltip from '../../../components/ui/FloatingTooltip';
import { FullscreenButton, FullscreenModal } from '../../../components/ui/FullscreenModal';

interface RmrChartsProps {
  activeTaladroName: string;
  scatterBien?: any[];
  scatterPh?: any[];
  hoveredPointBien: any;
  setHoveredPointBien: (val: any) => void;
  hoveredPointPh: any;
  setHoveredPointPh: (val: any) => void;
}

// ─── Tooltips de Seguimiento Portaleados (Un Solo Taladro) ──────────────────
const MiniBienTooltip = ({ hoveredPoint, darkMode }: any) => {
  if (!hoveredPoint) return null;
  const d = hoveredPoint;
  const theme = getChartTheme(darkMode);
  const minRqd = interpolateY(BIENIAWSKI_CTRL_MIN, d.spacing_mm, true);
  const maxRqd = interpolateY(BIENIAWSKI_CTRL_MAX, d.spacing_mm, true);
  const statusLabel =
    d.rqd_pct > maxRqd ? 'Sobre la banda' : d.rqd_pct < minRqd ? 'Bajo la banda' : 'Dentro de la banda';
  const statusClass =
    d.rqd_pct > maxRqd
      ? 'text-cyan-600 dark:text-cyan-400'
      : d.rqd_pct < minRqd
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-emerald-700 dark:text-emerald-400';

  return (
    <div className="space-y-0.5 w-52 text-left">
      <p className="font-extrabold text-cyan-700 dark:text-cyan-400 border-b pb-1 mb-1" style={{ borderColor: theme.gridStroke }}>
        Corrida {d.corrida} ({d.prof_m} m)
      </p>
      <p>
        Espaciamiento: <span className="text-cyan-700 dark:text-cyan-400 font-bold">{d.spacing_mm} mm</span>
      </p>
      <p>
        RQD Medido: <span className="text-emerald-700 dark:text-emerald-400 font-bold">{d.rqd_pct}%</span>
      </p>
      <p style={{ color: theme.tooltipMuted }}>
        Banda: <span>{minRqd.toFixed(0)}% - {maxRqd.toFixed(0)}%</span>
      </p>
      <p className="font-semibold">
        Estado: <span className={statusClass}>{statusLabel}</span>
      </p>
    </div>
  );
};

const MiniPhTooltip = ({ hoveredPoint, darkMode }: any) => {
  if (!hoveredPoint) return null;
  const d = hoveredPoint;
  const theme = getChartTheme(darkMode);
  const minRqd = interpolateY(LAMBDA_CTRL_MIN, d.ff_per_m, false);
  const maxRqd = interpolateY(LAMBDA_CTRL_MAX, d.ff_per_m, false);
  const statusLabel =
    d.rqd_pct > maxRqd ? 'Sobre la banda' : d.rqd_pct < minRqd ? 'Bajo la banda' : 'Dentro de la banda';
  const statusClass =
    d.rqd_pct > maxRqd
      ? 'text-cyan-600 dark:text-cyan-400'
      : d.rqd_pct < minRqd
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-emerald-700 dark:text-emerald-400';

  return (
    <div className="space-y-0.5 w-52 text-left">
      <p className="font-extrabold text-cyan-700 dark:text-cyan-400 border-b pb-1 mb-1" style={{ borderColor: theme.gridStroke }}>
        Corrida {d.corrida} ({d.prof_m} m)
      </p>
      <p>
        FF/1m: <span className="text-cyan-700 dark:text-cyan-400 font-bold">{d.ff_per_m} fract/m</span>
      </p>
      <p>
        RQD Medido: <span className="text-emerald-700 dark:text-emerald-400 font-bold">{d.rqd_pct}%</span>
      </p>
      <p style={{ color: theme.tooltipMuted }}>
        Banda: <span>{minRqd.toFixed(0)}% - {maxRqd.toFixed(0)}%</span>
      </p>
      <p className="font-semibold">
        Estado: <span className={statusClass}>{statusLabel}</span>
      </p>
    </div>
  );
};

export default function RmrCharts({
  activeTaladroName,
  scatterBien = [],
  scatterPh = [],
  hoveredPointBien,
  setHoveredPointBien,
  hoveredPointPh,
  setHoveredPointPh
}: RmrChartsProps) {
  const darkMode = useIsDarkMode();
  const theme = getChartTheme(darkMode);
  const pointColor = getDrillChartColor(activeTaladroName, darkMode);
  const [expandedChart, setExpandedChart] = useState<'bien' | 'ph' | null>(null);
  const bienMinLine = useMemo(() => BIENIAWSKI_CTRL_MIN, []);
  const bienMaxLine = useMemo(() => BIENIAWSKI_CTRL_MAX, []);
  const bienMidLine = useMemo(() => BIENIAWSKI_CTRL_MID, []);

  const lambdaMinLine = useMemo(() => LAMBDA_CTRL_MIN, []);
  const lambdaMaxLine = useMemo(() => LAMBDA_CTRL_MAX, []);

  const phSuaveLine = useMemo(() => {
    const pts = [];
    for (let ff = 0; ff <= 40; ff += 1) {
      pts.push({ x: ff, y: parseFloat(phTeoricoFn(ff).toFixed(2)) });
    }
    return pts;
  }, []);

  const renderScatterCells = (
    points: any[],
    keyPrefix: string,
    setHovered: (val: any) => void
  ) =>
    points.map((entry, index) => (
      <Cell
        key={`${keyPrefix}-${index}`}
        fill={pointColor}
        stroke={theme.pointOutline}
        strokeWidth={0.6}
        onMouseEnter={(e: any) => {
          setHovered({ data: entry, x: e.clientX, y: e.clientY });
        }}
        onMouseMove={(e: any) => {
          setHovered({ data: entry, x: e.clientX, y: e.clientY });
        }}
        onMouseLeave={() => {
          setHovered((prev: any) => (prev && prev.data.corrida === entry.corrida ? null : prev));
        }}
        style={{ cursor: 'pointer' }}
      />
    ));

  const handleExpand = (target: 'bien' | 'ph') => {
    setHoveredPointBien(null);
    setHoveredPointPh(null);
    setExpandedChart(target);
  };

  const handleCloseExpand = () => {
    setHoveredPointBien(null);
    setHoveredPointPh(null);
    setExpandedChart(null);
  };

  return (
    <div className="glass-panel p-3.5 sm:p-4 rounded-xl border border-navy-800/80 space-y-2.5 shadow-lg bg-navy-900/40 relative overflow-hidden animate-fade-in flex flex-col justify-between h-full min-h-[210px] xl:min-h-[240px]">
      <div className="flex justify-between items-center gap-2 border-b border-navy-800/80 pb-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-xs sm:text-sm font-bold text-slate-100 tracking-wide flex items-center gap-1.5 min-w-0">
            <span className="truncate">Gráficos de Consistencia y Control de Calidad</span>
            <span className="text-xs font-normal text-slate-400 italic shrink-0">({activeTaladroName})</span>
          </h3>
        </div>
        <span className="text-xs bg-navy-900 border border-navy-700 rounded px-2 py-0.5 text-slate-300 uppercase font-bold shrink-0">QA/QC</span>
      </div>

      {/* Grid de gráficos lado a lado */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
        {/* Gráfico 1: Espaciamiento vs RQD */}
        <div className="relative flex flex-col justify-center" onMouseLeave={() => setHoveredPointBien(null)}>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate">RQD / Espaciamiento (Bieniawski '89)</span>
            <FullscreenButton onClick={() => handleExpand('bien')} />
          </div>
          <ResponsiveContainer width="100%" height={190}>
            <ComposedChart
              margin={{ top: 8, right: 12, bottom: 26, left: 10 }}
              onMouseLeave={() => setHoveredPointBien(null)}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={theme.gridStroke} style={{ pointerEvents: 'none' }} />
              <XAxis
                dataKey="x"
                type="number"
                scale="log"
                domain={[0.8, 2200]}
                ticks={[1, 10, 100, 1000, 2000]}
                interval={0}
                allowDataOverflow={true}
                tick={{ fill: theme.tickFill, fontSize: 12 }}
                stroke={theme.axisStroke}
                tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`}
              >
                <Label value="Espaciamiento (mm)" position="bottom" offset={10} fill={theme.labelFill} fontSize={12} />
              </XAxis>

              <YAxis dataKey="y" domain={[-2, 102]} ticks={[0, 50, 100]} allowDataOverflow={true} tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke}>
                <Label value="RQD (%)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: theme.labelFill, fontSize: 12 }} dx={-2} />
              </YAxis>

              {/* Control de radio absoluto del Scatter vía ZAxis de Recharts */}
              <ZAxis type="number" range={[10, 10]} />

              <Line data={bienMinLine} dataKey="y" type="monotone" dot={false} stroke="#2563eb" strokeWidth={1.5} strokeDasharray="5 3" legendType="none" style={{ pointerEvents: 'none' }} />
              <Line data={bienMaxLine} dataKey="y" type="monotone" dot={false} stroke="#ea580c" strokeWidth={1.5} strokeDasharray="5 3" legendType="none" style={{ pointerEvents: 'none' }} />
              <Line data={bienMidLine} dataKey="y" type="monotone" dot={false} stroke="#16a34a" strokeWidth={1.5} strokeDasharray="3 3" style={{ pointerEvents: 'none' }} />

              <Scatter data={scatterBien} onMouseLeave={() => setHoveredPointBien(null)}>
                {renderScatterCells(scatterBien, 'cell-bien-mini', setHoveredPointBien)}
              </Scatter>
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Gráfico 2: FF/m vs RQD */}
        <div className="relative flex flex-col justify-center border-t md:border-t-0 md:border-l border-navy-800 md:pl-4 pt-4 md:pt-0" onMouseLeave={() => setHoveredPointPh(null)}>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate">RQD / Frecuencia de Fracturas FF/1m</span>
            <FullscreenButton onClick={() => handleExpand('ph')} />
          </div>
          <ResponsiveContainer width="100%" height={190}>
            <ComposedChart
              margin={{ top: 8, right: 12, bottom: 26, left: 10 }}
              onMouseLeave={() => setHoveredPointPh(null)}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={theme.gridStroke} style={{ pointerEvents: 'none' }} />
              <XAxis dataKey="x" type="number" domain={[-0.8, 40.8]} ticks={[0, 10, 20, 30, 40]} allowDataOverflow={true} tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke}>
                <Label value="Frecuencia FF (fract/m)" position="bottom" offset={10} fill={theme.labelFill} fontSize={12} />
              </XAxis>

              <YAxis dataKey="y" domain={[-2, 102]} ticks={[0, 50, 100]} allowDataOverflow={true} tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke}>
                <Label value="RQD (%)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: theme.labelFill, fontSize: 12 }} dx={-2} />
              </YAxis>

              {/* Control de radio absoluto del Scatter vía ZAxis de Recharts */}
              <ZAxis type="number" range={[10, 10]} />

              <Line data={phSuaveLine} dataKey="y" type="monotone" dot={false} stroke={theme.axisStroke} strokeOpacity={0.85} strokeWidth={1.5} strokeDasharray="5 3" legendType="none" style={{ pointerEvents: 'none' }} />
              <Line data={lambdaMinLine} dataKey="y" type="monotone" dot={false} stroke="#dc2626" strokeWidth={1.5} legendType="none" style={{ pointerEvents: 'none' }} />
              <Line data={lambdaMaxLine} dataKey="y" type="monotone" dot={false} stroke="#2563eb" strokeWidth={1.5} legendType="none" style={{ pointerEvents: 'none' }} />

              <Scatter data={scatterPh} onMouseLeave={() => setHoveredPointPh(null)}>
                {renderScatterCells(scatterPh, 'cell-ph-mini', setHoveredPointPh)}
              </Scatter>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <FullscreenModal
        isOpen={expandedChart !== null}
        onClose={handleCloseExpand}
        title={
          expandedChart === 'bien'
            ? `RQD / Espaciamiento (Bieniawski '89) — ${activeTaladroName}`
            : `RQD / Frecuencia de Fracturas FF/1m — ${activeTaladroName}`
        }
      >
        <div
          className="h-[520px] w-full"
          onMouseLeave={() => {
            if (expandedChart === 'bien') setHoveredPointBien(null);
            if (expandedChart === 'ph') setHoveredPointPh(null);
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            {expandedChart === 'bien' ? (
              <ComposedChart
                margin={{ top: 16, right: 20, bottom: 32, left: 16 }}
                onMouseLeave={() => setHoveredPointBien(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={theme.gridStroke} style={{ pointerEvents: 'none' }} />
                <XAxis
                  dataKey="x"
                  type="number"
                  scale="log"
                  domain={[0.8, 2200]}
                  ticks={[1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]}
                  tick={{ fill: theme.tickFill, fontSize: 12 }}
                  stroke={theme.axisStroke}
                  tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`}
                >
                  <Label value="Espaciamiento (mm)" position="bottom" offset={14} fill={theme.labelFill} fontSize={13} fontWeight="bold" />
                </XAxis>
                <YAxis dataKey="y" domain={[-2, 102]} ticks={[0, 20, 40, 60, 80, 100]} tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke}>
                  <Label value="RQD (%)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: theme.labelFill, fontSize: 13, fontWeight: 'bold' }} />
                </YAxis>
                <ZAxis type="number" range={[30, 30]} />
                <Line data={bienMinLine} dataKey="y" type="monotone" dot={false} stroke="#2563eb" strokeWidth={2} strokeDasharray="5 3" legendType="none" style={{ pointerEvents: 'none' }} />
                <Line data={bienMaxLine} dataKey="y" type="monotone" dot={false} stroke="#ea580c" strokeWidth={2} strokeDasharray="5 3" legendType="none" style={{ pointerEvents: 'none' }} />
                <Line data={bienMidLine} dataKey="y" type="monotone" dot={false} stroke="#16a34a" strokeWidth={2} strokeDasharray="3 3" legendType="none" style={{ pointerEvents: 'none' }} />
                <Scatter data={scatterBien} onMouseLeave={() => setHoveredPointBien(null)}>
                  {renderScatterCells(scatterBien, 'cell-bien-full', setHoveredPointBien)}
                </Scatter>
              </ComposedChart>
            ) : (
              <ComposedChart
                margin={{ top: 16, right: 20, bottom: 32, left: 16 }}
                onMouseLeave={() => setHoveredPointPh(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={theme.gridStroke} style={{ pointerEvents: 'none' }} />
                <XAxis dataKey="x" type="number" domain={[-0.8, 40.8]} ticks={[0, 5, 10, 15, 20, 25, 30, 35, 40]} tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke}>
                  <Label value="Frecuencia FF (fract/m)" position="bottom" offset={14} fill={theme.labelFill} fontSize={13} fontWeight="bold" />
                </XAxis>
                <YAxis dataKey="y" domain={[-2, 102]} ticks={[0, 20, 40, 60, 80, 100]} tick={{ fill: theme.tickFill, fontSize: 12 }} stroke={theme.axisStroke}>
                  <Label value="RQD (%)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: theme.labelFill, fontSize: 13, fontWeight: 'bold' }} />
                </YAxis>
                <ZAxis type="number" range={[30, 30]} />
                <Line data={phSuaveLine} dataKey="y" type="monotone" dot={false} stroke={theme.axisStroke} strokeWidth={2} strokeDasharray="5 3" legendType="none" style={{ pointerEvents: 'none' }} />
                <Line data={lambdaMinLine} dataKey="y" type="monotone" dot={false} stroke="#dc2626" strokeWidth={2} legendType="none" style={{ pointerEvents: 'none' }} />
                <Line data={lambdaMaxLine} dataKey="y" type="monotone" dot={false} stroke="#2563eb" strokeWidth={2} legendType="none" style={{ pointerEvents: 'none' }} />
                <Scatter data={scatterPh} onMouseLeave={() => setHoveredPointPh(null)}>
                  {renderScatterCells(scatterPh, 'cell-ph-full', setHoveredPointPh)}
                </Scatter>
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>
      </FullscreenModal>

      <FloatingTooltip
        visible={Boolean(hoveredPointBien)}
        clientX={hoveredPointBien?.x ?? 0}
        clientY={hoveredPointBien?.y ?? 0}
        onAutoHide={() => setHoveredPointBien(null)}
      >
        {hoveredPointBien && <MiniBienTooltip hoveredPoint={hoveredPointBien.data} darkMode={darkMode} />}
      </FloatingTooltip>

      <FloatingTooltip
        visible={Boolean(hoveredPointPh)}
        clientX={hoveredPointPh?.x ?? 0}
        clientY={hoveredPointPh?.y ?? 0}
        onAutoHide={() => setHoveredPointPh(null)}
      >
        {hoveredPointPh && <MiniPhTooltip hoveredPoint={hoveredPointPh.data} darkMode={darkMode} />}
      </FloatingTooltip>
    </div>
  );
}