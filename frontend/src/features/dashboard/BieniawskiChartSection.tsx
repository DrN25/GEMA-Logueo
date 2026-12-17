import React, { useState } from 'react';
import { MapPin, Check, AlertTriangle, BarChart2 } from 'lucide-react';
import {
  ComposedChart, Scatter, Line, XAxis, YAxis, ZAxis, CartesianGrid,
  ResponsiveContainer, Label, Cell, ReferenceArea
} from 'recharts';
import FloatingTooltip from '../../components/ui/FloatingTooltip';
import { LithologyTag } from '../../components/ui/LithologyTag';
import {
  type DashPoint,
  LITHOLOGY_COLORS,
  getDrillChartColor,
  ensureChartContrast,
  getChartTheme,
  getRqdColorClass,
  interpolateY,
  bandStatus,
  BIENIAWSKI_CTRL_MIN,
  BIENIAWSKI_CTRL_MAX,
  BIENIAWSKI_CTRL_MID
} from './rqdDashboardHelpers';
import { getLithologyClass } from './RqdPorLitologiaTab';
import { useIsDarkMode } from '../../hooks/useIsDarkMode';

const BienTooltip = ({ hoveredPoint, darkMode }: { hoveredPoint: any; darkMode: boolean }) => {
  if (!hoveredPoint) return null;
  const d = hoveredPoint;
  const theme = getChartTheme(darkMode);

  const minRqd = interpolateY(BIENIAWSKI_CTRL_MIN, d.spacing_mm, true);
  const maxRqd = interpolateY(BIENIAWSKI_CTRL_MAX, d.spacing_mm, true);

  const l1 = d.lito1 && d.lito1 !== '-1' && d.lito1 !== '-' ? d.lito1.trim().toUpperCase() : '';
  const l2 = d.lito2 && d.lito2 !== '-1' && d.lito2 !== '-' ? d.lito2.trim().toUpperCase() : '';
  const l3 = d.lito3 && d.lito3 !== '-1' && d.lito3 !== '-' ? d.lito3.trim().toUpperCase() : '';
  const mainLito = l3 || l1 || 'S/D';
  const litoClass = getLithologyClass(mainLito);

  return (
    <div className="space-y-1.5 w-[310px] text-left">
      <div className="font-extrabold border-b pb-1.5 mb-1 text-xs tracking-wide flex flex-wrap gap-1.5 items-center" style={{ borderColor: theme.gridStroke }}>
        <span className="text-cyan-400 inline-flex items-center gap-1">
          <MapPin size={12} className="shrink-0" />
          <span>{d.taladro}</span>
        </span>
        <span className="text-slate-500">·</span>
        <span className="text-orange-400">Corrida {d.corrida}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1 pb-1">
        {l1 && <LithologyTag code={l1} />}
        {l2 && l2 !== l1 && <LithologyTag code={l2} />}
        {l3 && l3 !== l2 && l3 !== l1 && <LithologyTag code={l3} />}
        <LithologyTag code={litoClass} />
      </div>
      <p className="text-slate-100 font-extrabold text-xs">
        Espaciamiento: <span className="text-cyan-300 font-black">{d.spacing_mm} mm</span>
      </p>
      <p className="text-blue-400 text-xs">
        Curva RQD mínimo: <span className="font-bold">{minRqd > 0 ? `${minRqd.toFixed(1)}%` : '0.0%'}</span>
      </p>
      <p className="text-orange-400 text-xs">
        Curva RQD máximo: <span className="font-bold">{maxRqd > 0 ? `${maxRqd.toFixed(1)}%` : '100.0%'}</span>
      </p>
      <p className="text-slate-300 text-xs">
        RQD Medido: <span className={`${getRqdColorClass(d.rqd_pct)} font-bold`}>{d.rqd_pct}%</span>
      </p>
      <p className="text-slate-300 text-xs">
        Estado de Intervalo: <span className={`font-semibold inline-flex items-center gap-1 ${bandStatus(d.rqd_pct, d.spacing_mm) === 'dentro' ? 'text-emerald-400' : 'text-red-500'}`}>
          {bandStatus(d.rqd_pct, d.spacing_mm) === 'dentro' ? (
            <><Check size={12} /><span>Dentro de Intervalo</span></>
          ) : (
            <><AlertTriangle size={12} /><span>Fuera de Intervalo</span></>
          )}
        </span>
      </p>
    </div>
  );
};

interface BieniawskiChartSectionProps {
  scatterBien: DashPoint[];
  lithologyZones?: { y1: number; y2: number; litoClass: string }[];
  rqdBinsData?: { binIdx: number; dominantClass: string; dominantColor: string; counts: Record<string, number> }[];
  showBgBands?: boolean;
  showDensityRibbon?: boolean;
  colorByLithology?: boolean;
  chartHeight?: number;
  minChartWidth?: number;
  compact?: boolean;
}

const BieniawskiChartSection = React.memo(({
  scatterBien,
  lithologyZones = [],
  rqdBinsData = [],
  showBgBands = false,
  showDensityRibbon = false,
  colorByLithology = true,
  chartHeight = 380,
  minChartWidth = 600,
  compact = false,
}: BieniawskiChartSectionProps) => {
  const darkMode = useIsDarkMode();
  const theme = getChartTheme(darkMode);
  const [hoveredPointBien, setHoveredPointBien] = useState<any | null>(null);
  const [hoveredBin, setHoveredBin] = useState<{ bin: any; x: number; y: number } | null>(null);

  return (
    <div
      className={`w-full overflow-y-hidden rounded-lg border relative ${
        minChartWidth > 0 ? 'overflow-x-auto scrollbar-thin' : 'overflow-x-hidden'
      } ${
        compact
          ? 'border-navy-900/50 p-1 bg-navy-950/30 mt-0'
          : 'border-navy-900/60 p-2 bg-navy-950/40 mt-2'
      }`}
      onMouseLeave={() => setHoveredPointBien(null)}
    >
      <div style={{ minWidth: minChartWidth, height: chartHeight }} className="flex gap-4 items-stretch p-1">
        <div className="flex-1 h-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              margin={compact ? { top: 8, right: 12, bottom: 24, left: 6 } : { top: 12, right: 16, bottom: 30, left: 10 }}
              onMouseLeave={() => setHoveredPointBien(null)}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={theme.gridStroke} style={{ pointerEvents: 'none' }} />
              <XAxis
                dataKey="x"
                type="number"
                scale="log"
                domain={[0.8, 2200]}
                ticks={compact ? [1, 10, 100, 1000, 2000] : [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]}
                interval={compact ? 0 : undefined}
                allowDataOverflow={compact}
                tick={{ fill: theme.tickFill, fontSize: 12 }}
                stroke={theme.axisStroke}
                tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`}
              >
                <Label value="Espaciamiento (mm)" position="bottom" offset={compact ? 10 : 12} fill={theme.labelFill} fontSize={12} fontWeight={compact ? undefined : 'bold'} />
              </XAxis>
              <YAxis
                dataKey="y"
                domain={[-2, 102]}
                ticks={compact ? [0, 50, 100] : [0, 20, 40, 60, 80, 100]}
                allowDataOverflow={compact}
                tick={{ fill: theme.tickFill, fontSize: 12 }}
                stroke={theme.axisStroke}
              >
                <Label value="RQD (%)" angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: theme.labelFill, fontSize: 12, fontWeight: compact ? undefined : 'bold' }} dx={-2} />
              </YAxis>
              <ZAxis type="number" range={[compact ? 12 : 16, compact ? 12 : 16]} />

              {/* Zonas de Predominancia Litológica de Fondo */}
              {showBgBands && lithologyZones.map((zone, idx) => {
                const cfg = LITHOLOGY_COLORS[zone.litoClass] || LITHOLOGY_COLORS.DESCONOCIDO;
                return (
                  <ReferenceArea
                    key={`bg-band-bien-${idx}`}
                    y1={zone.y1}
                    y2={zone.y2}
                    fill={cfg.fill}
                    fillOpacity={0.22}
                    stroke="none"
                    pointerEvents="none"
                  />
                );
              })}

              {/* Resaltado de la Banda de RQD al hacer Hover (Exacta al 10%) */}
              {showBgBands && hoveredBin && (
                <ReferenceArea
                  y1={hoveredBin.bin.binIdx * 10}
                  y2={(hoveredBin.bin.binIdx + 1) * 10}
                  fill={hoveredBin.bin.dominantColor}
                  fillOpacity={0.26}
                  stroke="none"
                  pointerEvents="none"
                />
              )}

              <Line data={BIENIAWSKI_CTRL_MIN} dataKey="y" type="monotone" dot={false} stroke="#ef4444" strokeWidth={2} strokeDasharray="6 3" name="Intervalo Mínimo" style={{ pointerEvents: 'none' }} legendType="none" />
              <Line data={BIENIAWSKI_CTRL_MAX} dataKey="y" type="monotone" dot={false} stroke="#10b981" strokeWidth={2} strokeDasharray="6 3" name="Intervalo Máximo" style={{ pointerEvents: 'none' }} legendType="none" />
              <Line data={BIENIAWSKI_CTRL_MID} dataKey="y" type="monotone" dot={false} stroke="#3b82f6" strokeWidth={2} strokeDasharray="4 3" name="Media" style={{ pointerEvents: 'none' }} legendType="none" />

              <Scatter data={scatterBien} onMouseLeave={() => setHoveredPointBien(null)}>
                {scatterBien.map((entry, index) => {
                  const mainLito = entry.lito3 && entry.lito3 !== '-1' && entry.lito3 !== '-' ? entry.lito3 : (entry.lito1 || 'S/D');
                  const litoClass = getLithologyClass(mainLito);
                  const cellColor = colorByLithology
                    ? ensureChartContrast(LITHOLOGY_COLORS[litoClass]?.solid || LITHOLOGY_COLORS.DESCONOCIDO.solid, darkMode)
                    : getDrillChartColor(entry.taladro, darkMode);
                  return (
                    <Cell
                      key={`cell-bien-${index}`}
                      fill={cellColor}
                      stroke={theme.pointOutline}
                      strokeWidth={darkMode ? 0.5 : 0.8}
                      onMouseEnter={(e: any) => {
                        setHoveredPointBien({ data: entry, x: e.clientX, y: e.clientY });
                      }}
                      onMouseMove={(e: any) => {
                        setHoveredPointBien({ data: entry, x: e.clientX, y: e.clientY });
                      }}
                      onMouseLeave={() => {
                        setHoveredPointBien((prev: any) => (prev && prev.data === entry ? null : prev));
                      }}
                      style={{ cursor: 'pointer' }}
                    />
                  );
                })}
              </Scatter>
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Columna Vertical de Densidad Litológica */}
        {showDensityRibbon && (
          <div
            style={{ height: Math.max(200, chartHeight - 80) }}
            className="w-[18px] flex flex-col-reverse bg-navy-950/80 border border-navy-800/80 rounded-md p-[2px] relative mt-[12px] mb-[68px] select-none"
          >
            {rqdBinsData.map((bin) => {
              const hasData = bin.dominantClass !== 'Ninguno';
              const isHovered = hoveredBin !== null && hoveredBin.bin.binIdx === bin.binIdx;
              const binColor = hasData ? ensureChartContrast(bin.dominantColor, darkMode) : 'transparent';
              return (
                <div
                  key={bin.binIdx}
                  className="flex-1 w-full rounded-sm transition-all duration-150 hover:scale-x-125 cursor-pointer relative"
                  style={{
                    backgroundColor: binColor,
                    border: hasData ? 'none' : `1px dashed ${theme.gridStroke}`,
                    marginBottom: bin.binIdx < 9 ? '2px' : '0px',
                    opacity: isHovered ? 1.0 : 0.75
                  }}
                  onMouseEnter={(e) => {
                    setHoveredBin({ bin, x: e.clientX, y: e.clientY });
                  }}
                  onMouseMove={(e) => {
                    setHoveredBin({ bin, x: e.clientX, y: e.clientY });
                  }}
                  onMouseLeave={() => {
                    setHoveredBin(null);
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      <FloatingTooltip
        visible={Boolean(hoveredPointBien)}
        clientX={hoveredPointBien?.x ?? 0}
        clientY={hoveredPointBien?.y ?? 0}
        maxWidth={340}
        onAutoHide={() => setHoveredPointBien(null)}
      >
        {hoveredPointBien && <BienTooltip hoveredPoint={hoveredPointBien.data} darkMode={darkMode} />}
      </FloatingTooltip>

      <FloatingTooltip
        visible={Boolean(hoveredBin)}
        clientX={hoveredBin?.x ?? 0}
        clientY={hoveredBin?.y ?? 0}
        maxWidth={250}
        onAutoHide={() => setHoveredBin(null)}
      >
        {hoveredBin && (
          <div className="w-[215px] text-left space-y-1.5">
            <p className="font-extrabold border-b pb-1.5 mb-1 text-xs tracking-wide flex items-center justify-between" style={{ borderColor: theme.gridStroke }}>
              <span className="text-cyan-400 inline-flex items-center gap-1">
                <BarChart2 size={12} className="shrink-0" />
                <span>RQD {hoveredBin.bin.binIdx * 10}-{(hoveredBin.bin.binIdx + 1) * 10}%</span>
              </span>
              <span className="text-xs text-slate-500 font-bold uppercase">Densidad</span>
            </p>
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="text-slate-400">Predominante:</span>
              <LithologyTag code={hoveredBin.bin.dominantClass} />
            </div>
            <div className="mt-1.5 space-y-1.5 border-t pt-1.5" style={{ borderColor: theme.gridStroke }}>
              {Object.entries(hoveredBin.bin.counts as Record<string, number>).map(([clase, count]) => {
                if (count === 0) return null;
                return (
                  <div key={clase} className="flex justify-between items-center font-bold text-xs gap-2">
                    <LithologyTag code={clase} />
                    <span className="font-extrabold font-mono">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </FloatingTooltip>
    </div>
  );
});

BieniawskiChartSection.displayName = 'BieniawskiChartSection';

export default BieniawskiChartSection;
