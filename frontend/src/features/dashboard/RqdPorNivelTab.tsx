import { useState, useMemo } from 'react';
import { Database, Compass, Building2, BarChart2, Layers } from 'lucide-react';
import SegmentedTabs from '../../components/ui/SegmentedTabs';
import { LITHOLOGY_COLORS, ensureChartContrast, getChartTheme } from './rqdDashboardHelpers';
import { getLithologyClass } from './RqdPorLitologiaTab';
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
  lito1?: string;
  lito2?: string;
  lito3?: string;
  rmr89?: number;
  elev_m?: number;
}

interface GroupStats {
  key: string;
  name: string;
  count: number;
  taladrosCount: number;
  min: number;
  max: number;
  q1: number;
  median: number;
  q3: number;
  avg: number;
  density: number[]; // normalizadas (0 a 16 px)
  litoCounts: Record<string, number>;
  dominantClass: string;
  dominantColor: string;
}

export default function RqdPorNivelTab({ visiblePoints }: { visiblePoints: DashPoint[] }) {
  const darkMode = useIsDarkMode();
  const theme = getChartTheme(darkMode);
  const [groupMode, setGroupMode] = useState<'nivel' | 'sector'>('nivel');
  const [binSize, setBinSize] = useState<number>(50); // 10, 20, 50, 100
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  
  // Hover states for floating tooltip
  const [hoveredGroup, setHoveredGroup] = useState<GroupStats | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Grouping and calculations
  const groupedStatsList = useMemo((): GroupStats[] => {
    const rawGroups: Record<string, { points: DashPoint[]; taladros: Set<string> }> = {};

    visiblePoints.forEach(p => {
      if (p.rqd_pct === -1) return;

      let key = 'DESCONOCIDO';

      if (groupMode === 'nivel') {
        const elev = p.elev_m ?? 4000;
        const binIndex = Math.floor(elev / binSize) * binSize;
        key = binIndex.toString();
      } else {
        const prefixMatch = p.taladro.match(/^[A-Za-z_-]+/);
        key = prefixMatch ? prefixMatch[0].toUpperCase() : 'DESCONOCIDO';
      }

      if (!rawGroups[key]) {
        rawGroups[key] = { points: [], taladros: new Set() };
      }
      rawGroups[key].points.push(p);
      rawGroups[key].taladros.add(p.taladro);
    });

    const list = Object.entries(rawGroups).map(([key, group]): GroupStats => {
      const pts = group.points;
      const n = pts.length;
      const sorted = [...pts].map(p => p.rqd_pct).sort((a, b) => a - b);

      let name = '';
      if (groupMode === 'nivel') {
        const binIndex = parseInt(key);
        name = `Nivel ${isNaN(binIndex) ? key : binIndex}m - ${isNaN(binIndex) ? key : binIndex + binSize}m`;
      } else {
        name = `Sector ${key}`;
      }

      const min = sorted[0] ?? 0;
      const max = sorted[n - 1] ?? 0;
      const avg = n > 0 ? sorted.reduce((a, b) => a + b, 0) / n : 0;

      const q1 = sorted[Math.floor(n * 0.25)] ?? 0;
      const median = sorted[Math.floor(n * 0.5)] ?? 0;
      const q3 = sorted[Math.floor(n * 0.75)] ?? 0;

      // Calcular histograma de frecuencias (5 bins de 20%) para densidad de violín
      const rawBins = [0, 0, 0, 0, 0];
      pts.forEach(p => {
        const binIdx = Math.min(4, Math.floor(p.rqd_pct / 20));
        rawBins[binIdx]++;
      });

      const maxBinVal = Math.max(...rawBins);
      const density = rawBins.map(val => (maxBinVal > 0 ? (val / maxBinVal) * 16 : 0));

      // Conteo de Litologías
      const litoCounts: Record<string, number> = {};
      pts.forEach(p => {
        const mainLito = p.lito3 && p.lito3 !== '-1' && p.lito3 !== '-' ? p.lito3 : (p.lito1 || 'S/D');
        const litoClass = getLithologyClass(mainLito);
        litoCounts[litoClass] = (litoCounts[litoClass] || 0) + 1;
      });

      // Clase litológica dominante
      let dominantClass = 'DESCONOCIDO';
      let maxLitoCount = 0;
      Object.entries(litoCounts).forEach(([lito, cnt]) => {
        if (cnt > maxLitoCount) {
          maxLitoCount = cnt;
          dominantClass = lito;
        }
      });
      const dominantColor = LITHOLOGY_COLORS[dominantClass]?.solid || LITHOLOGY_COLORS.DESCONOCIDO.solid;

      return {
        key,
        name,
        count: n,
        taladrosCount: group.taladros.size,
        min,
        max,
        q1,
        median,
        q3,
        avg: parseFloat(avg.toFixed(1)),
        density,
        litoCounts,
        dominantClass,
        dominantColor
      };
    });

    // Ordenar de forma natural: ascendente para niveles, alfabético para sectores
    if (groupMode === 'nivel') {
      return list.sort((a, b) => parseFloat(a.key) - parseFloat(b.key));
    }
    return list.sort((a, b) => a.key.localeCompare(b.key));
  }, [visiblePoints, groupMode, binSize]);

  // Filtrado por búsqueda
  const filteredStatsList = useMemo(() => {
    if (!searchTerm.trim()) return groupedStatsList;
    const lower = searchTerm.toLowerCase();
    return groupedStatsList.filter(s => s.name.toLowerCase().includes(lower) || s.key.toLowerCase().includes(lower));
  }, [groupedStatsList, searchTerm]);

  // Manejo de movimiento de ratón para el tooltip portal
  const handleMouseMove = (e: React.MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  return (
    <div 
      className="space-y-6 animate-fade-in text-slate-300 bg-[#090f1d] p-6 rounded-xl border border-navy-800/80 shadow-2xl select-none"
      onMouseMove={handleMouseMove}
    >
      {/* ── PANEL DE CONTROL SUPERIOR ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-navy-900/60 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-cyan-500/10 rounded-lg text-cyan-400">
              <Compass size={18} />
            </div>
            <h2 className="text-md font-black text-slate-100 tracking-wide uppercase">Análisis RQD por Nivel / Sector</h2>
          </div>
          <p className="text-xs text-slate-400 font-semibold">
            Visualización estadística híbrida mediante diagramas de Caja-Violín para el control de calidad de roca en volumen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <SegmentedTabs
            activeTab={groupMode}
            onChange={setGroupMode}
            tabs={[
              { id: 'nivel', label: 'Por Nivel (Elevación)', icon: <Building2 size={14} /> },
              { id: 'sector', label: 'Por Sector Geotécnico', icon: <Compass size={14} /> },
            ]}
          />

          {/* Selector de Banco de Cota (solo visible en modo Nivel) */}
          {groupMode === 'nivel' && (
            <div className="flex items-center gap-2 bg-navy-900/40 px-3 py-1.5 rounded-lg border border-navy-800/60">
              <span className="text-xs uppercase font-bold text-slate-500">Banco:</span>
              <select
                value={binSize}
                onChange={(e) => setBinSize(Number(e.target.value))}
                className="bg-navy-950 border border-navy-800 rounded px-2 py-0.5 text-xs text-slate-200 focus:outline-none font-bold"
              >
                <option value={10}>10 metros</option>
                <option value={20}>20 metros</option>
                <option value={50}>50 metros</option>
                <option value={100}>100 metros</option>
              </select>
            </div>
          )}

          {/* Buscador de Categoría */}
          <input
            type="text"
            placeholder={groupMode === 'nivel' ? "Buscar nivel (cota)..." : "Buscar sector..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-navy-900 border border-navy-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none placeholder-slate-500 w-44 font-semibold"
          />
          <FullscreenButton onClick={() => setIsFullscreen(true)} />
        </div>
      </div>

      {/* ── ÁREA PRINCIPAL DEL GRÁFICO (SOLO SCROLL HORIZONTAL) ── */}
      <div className="relative w-full border border-navy-900/60 rounded-xl bg-navy-950/20 p-5 overflow-x-auto overflow-y-hidden scrollbar-thin" onMouseLeave={() => setHoveredGroup(null)}>
        {groupMode === 'sector' ? (
          <div className="h-[380px] flex flex-col items-center justify-center text-center max-w-md mx-auto gap-3">
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-full border border-amber-500/20">
              <Compass size={24} />
            </div>
            <p className="text-xs font-semibold text-slate-400">
              Sin sectores geotécnicos definidos en el collar.
            </p>
          </div>
        ) : filteredStatsList.length === 0 ? (
          <div className="h-[380px] flex flex-col items-center justify-center text-slate-500 italic text-xs gap-2">
            <Database size={24} className="text-slate-500 animate-pulse" />
            Sin datos correspondientes a los filtros de selección.
          </div>
        ) : (
          <div className="flex items-start h-[380px] min-w-max select-none relative pr-4">
            {/* Eje Y flotante / guía izquierda */}
            <div className="w-12 flex flex-col justify-between text-xs font-extrabold text-slate-500 border-r border-navy-850 h-[300px] pr-3 text-right sticky left-0 bg-[#090f1d]/90 z-20">
              <span>100%</span>
              <span>80%</span>
              <span>60%</span>
              <span>40%</span>
              <span>20%</span>
              <span>0%</span>
              <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-navy-850" />
            </div>

            {/* Columnas del Violin/Boxplot */}
            <div className="flex-1 flex items-start pl-4 relative h-[300px]">
              {/* Guías Horizontales Geomecánicas de Fondo */}
              <div className="absolute left-0 right-0 top-0 bottom-0 flex flex-col justify-between pointer-events-none z-0">
                <div className="w-full border-b border-navy-900/40" />
                <div className="w-full border-b border-emerald-500/10 border-dashed" style={{ top: '20%' }} />
                <div className="w-full border-b border-cyan-500/10 border-dashed" style={{ top: '40%' }} />
                <div className="w-full border-b border-amber-500/10 border-dashed" style={{ top: '60%' }} />
                <div className="w-full border-b border-red-500/10 border-dashed" style={{ top: '80%' }} />
                <div className="w-full border-b border-navy-900/40" style={{ top: '100%' }} />
              </div>

              {/* Mapear Grupos */}
              {filteredStatsList.map(group => {
                const toY = (val: number) => 100 - val;
                const hasData = group.count > 0;

                return (
                  <div
                    key={group.key}
                    className="flex flex-col items-center justify-start w-28 relative group z-10 mx-2"
                    onMouseEnter={() => setHoveredGroup(group)}
                    onMouseLeave={() => setHoveredGroup(null)}
                  >
                    {/* Gráfico Individual */}
                    <div className="w-16 h-[300px] relative rounded-md transition-all hover:bg-navy-900/10">
                      {hasData && (
                        <>
                          {/* Polígono del Violin Plot (SVG Centrado) */}
                          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 40 100" preserveAspectRatio="none">
                            {(() => {
                              const minVal = group.min;
                              const maxVal = group.max;
                              const range = maxVal - minVal;

                              if (range <= 0) {
                                // Caso homogéneo: todas las muestras tienen el mismo RQD (ej: 100%)
                                const y = 100 - maxVal;
                                return (
                                  <polygon
                                    points={`20,${y - 2} 22,${y} 20,${y + 2} 18,${y}`}
                                    fill="url(#violinGradTab)"
                                    stroke={ensureChartContrast(group.dominantColor, darkMode)}
                                    strokeWidth="0.8"
                                    className="transition-all duration-300 group-hover:fill-opacity-40 fill-opacity-20"
                                  />
                                );
                              }

                              const binCenters = [10, 30, 50, 70, 90];
                              const polyPoints: { w: number; y: number }[] = [];

                              // Agregar punto mínimo (cierre inferior de la densidad)
                              polyPoints.push({ w: 0, y: 100 - minVal });

                              // Agregar centros de los bins que estén dentro del rango real de datos
                              binCenters.forEach((center, idx) => {
                                const w = group.density[idx];
                                const y = 100 - center;
                                if (center > minVal && center < maxVal) {
                                  polyPoints.push({ w, y });
                                }
                              });

                              // Agregar punto máximo (cierre superior de la densidad)
                              polyPoints.push({ w: 0, y: 100 - maxVal });

                              const ptsUpper: string[] = [];
                              const ptsLower: string[] = [];
                              polyPoints.forEach(pt => {
                                ptsUpper.push(`${20 - pt.w},${pt.y}`);
                                ptsLower.unshift(`${20 + pt.w},${pt.y}`);
                              });
                              const pathString = [...ptsUpper, ...ptsLower].join(' ');

                              return (
                                <polygon
                                  points={pathString}
                                  fill="url(#violinGradTab)"
                                  stroke={ensureChartContrast(group.dominantColor, darkMode)}
                                  strokeWidth="0.8"
                                  className="transition-all duration-300 group-hover:fill-opacity-40 fill-opacity-20"
                                />
                              );
                            })()}
                            <defs>
                              <linearGradient id="violinGradTab" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#0891b2" stopOpacity="0.05" />
                                <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.5" />
                                <stop offset="100%" stopColor="#0891b2" stopOpacity="0.05" />
                              </linearGradient>
                            </defs>
                          </svg>

                          {/* Línea Central (Whiskers) del Boxplot */}
                          <div
                            className="absolute left-[31px] w-[2px] bg-slate-400/60 border-dashed"
                            style={{
                              top: `${toY(group.max)}%`,
                              height: `${group.max - group.min}%`,
                              zIndex: 11
                            }}
                          />

                          {/* Caja del Boxplot (Q1 a Q3) */}
                          <div
                            className="absolute left-[24px] w-4 border rounded-sm shadow-xl"
                            style={{
                              top: `${toY(group.q3)}%`,
                              height: `${Math.max(4, group.q3 - group.q1)}%`,
                              backgroundColor: theme.bgCard,
                              borderColor: theme.axisStroke,
                              borderWidth: '1.5px',
                              zIndex: 12
                            }}
                          />

                          {/* Punto de la Mediana */}
                          <div
                            className="absolute left-[29px] w-2.5 h-2.5 rounded-full border z-20 shadow-md"
                            style={{
                              top: `calc(${toY(group.median)}% - 5px)`,
                              backgroundColor: darkMode ? '#ffffff' : '#0f172a',
                              borderColor: darkMode ? '#0f172a' : '#ffffff',
                            }}
                            title={`Mediana: ${group.median}%`}
                          />
                        </>
                      )}
                    </div>

                    {/* Leyendas Inferiores */}
                    <div className="mt-4 flex flex-col items-center text-center w-full bg-navy-950/60 py-1.5 px-1 border border-navy-900/60 rounded">
                      <span className="text-xs font-black text-slate-200 tracking-wider truncate max-w-full uppercase" title={group.name}>
                        {groupMode === 'nivel' ? `N${group.key}` : group.key}
                      </span>
                      <span className="text-xs text-slate-500 font-extrabold mt-0.5 uppercase tracking-wide">
                        {group.count} Corr • {group.taladrosCount} Tal
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── PORTAL PARA TOOLTIP DETALLADO (Sin recorte por bordes ni scroll) ── */}
      <FloatingTooltip
        visible={Boolean(hoveredGroup)}
        clientX={mousePos.x}
        clientY={mousePos.y}
        maxWidth={290}
        onAutoHide={() => setHoveredGroup(null)}
      >
        {hoveredGroup && (
          <div className="w-[240px] text-left space-y-2">
            <div className="border-b pb-2" style={{ borderColor: theme.gridStroke }}>
              <p className="text-xs font-black text-cyan-400 uppercase tracking-widest">{hoveredGroup.name}</p>
              <div className="flex gap-2 text-xs text-slate-400 font-bold mt-0.5 items-center">
                <span className="inline-flex items-center gap-1">
                  <BarChart2 size={12} className="text-cyan-400" />
                  <span>{hoveredGroup.count} Corridas</span>
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Layers size={12} className="text-emerald-400" />
                  <span>{hoveredGroup.taladrosCount} Taladros</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-semibold">
              <div className="flex justify-between">
                <span style={{ color: theme.tooltipMuted }}>Máx:</span>
                <span className="font-bold">{hoveredGroup.max}%</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: theme.tooltipMuted }}>Q3:</span>
                <span className="font-bold">{hoveredGroup.q3}%</span>
              </div>
              <div className="flex justify-between col-span-2 py-0.5 my-0.5 border-y px-1 rounded" style={{ borderColor: theme.gridStroke }}>
                <span className="text-cyan-400 font-extrabold">Mediana:</span>
                <span className="font-black text-xs">{hoveredGroup.median}%</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: theme.tooltipMuted }}>Q1:</span>
                <span className="font-bold">{hoveredGroup.q1}%</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: theme.tooltipMuted }}>Mín:</span>
                <span className="font-bold">{hoveredGroup.min}%</span>
              </div>
              <div className="flex justify-between col-span-2 pt-1 border-t text-xs font-bold" style={{ borderColor: theme.gridStroke }}>
                <span style={{ color: theme.tooltipMuted }}>Promedio:</span>
                <span className="text-cyan-400 font-extrabold">{hoveredGroup.avg}%</span>
              </div>
            </div>

            <div className="border-t pt-2" style={{ borderColor: theme.gridStroke }}>
              <p className="text-xs font-black text-slate-400 uppercase tracking-wider mb-1.5">Distribución de Litología</p>
              <div className="space-y-1 max-h-28 overflow-y-auto scrollbar-thin">
                {Object.entries(hoveredGroup.litoCounts).map(([litoClass, count]) => (
                  <div key={litoClass} className="flex justify-between items-center text-xs font-bold gap-2">
                    <LithologyTag code={litoClass} />
                    <span className="font-mono">{count} ({Math.round((count / hoveredGroup.count) * 100)}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </FloatingTooltip>

      <FullscreenModal
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        title="Análisis RQD por Nivel / Sector"
        subtitle="Diagramas de Caja-Violín para control de calidad de roca por cota o sector."
      >
        <div className="w-full overflow-x-auto scrollbar-thin p-2">
          {filteredStatsList.length === 0 ? (
            <div className="h-[420px] flex items-center justify-center text-sm text-slate-400">
              Sin datos correspondientes a los filtros de selección.
            </div>
          ) : (
            <div className="flex items-start h-[460px] min-w-max select-none pr-4">
              <div className="w-12 flex flex-col justify-between text-xs font-extrabold text-slate-500 border-r border-navy-850 h-[380px] pr-3 text-right">
                <span>100%</span><span>80%</span><span>60%</span><span>40%</span><span>20%</span><span>0%</span>
              </div>
              <div className="flex-1 flex items-start pl-4 relative h-[380px]">
                {filteredStatsList.map(group => {
                  const toY = (val: number) => 100 - val;
                  return (
                    <div key={`fs-lvl-${group.key}`} className="flex flex-col items-center w-28 mx-2">
                      <div className="w-16 h-[380px] relative">
                        <div className="absolute left-[31px] w-[2px] bg-slate-400/70" style={{ top: `${toY(group.max)}%`, height: `${group.max - group.min}%` }} />
                        <div
                          className="absolute left-[22px] w-5 border-2 rounded-sm"
                          style={{
                            top: `${toY(group.q3)}%`,
                            height: `${Math.max(4, group.q3 - group.q1)}%`,
                            backgroundColor: theme.bgCard,
                            borderColor: ensureChartContrast(group.dominantColor, darkMode),
                          }}
                        />
                        <div
                          className="absolute left-[28px] w-2.5 h-2.5 rounded-full border"
                          style={{
                            top: `calc(${toY(group.median)}% - 5px)`,
                            backgroundColor: darkMode ? '#ffffff' : '#0f172a',
                            borderColor: darkMode ? '#0f172a' : '#ffffff',
                          }}
                        />
                      </div>
                      <span className="mt-3 text-xs font-black text-slate-200 uppercase">
                        {groupMode === 'nivel' ? `N${group.key}` : group.key}
                      </span>
                      <span className="text-xs text-slate-400 font-bold">Med: {group.median}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </FullscreenModal>
    </div>
  );
}
