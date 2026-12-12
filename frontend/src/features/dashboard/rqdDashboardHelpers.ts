import { calculateRowRmr } from '../../utils/formulaEngine';
import { LITHOLOGY_GROUP_COLORS, resolveLithologyStyleEntry } from '../../utils/catalogData';

// ─── Control Points & Envelopes (Bieniawski Chart D) ───
export const BIENIAWSKI_CTRL_MIN = [
  { x: 90, y: 0 }, { x: 100, y: 8.35 }, { x: 200, y: 59.11 }, { x: 600, y: 95.36 }, { x: 1650, y: 100 }, { x: 2000, y: 100 }
];
export const BIENIAWSKI_CTRL_MAX = [
  { x: 14, y: 0 }, { x: 20, y: 6.57 }, { x: 30, y: 16.87 }, { x: 40, y: 27.17 }, { x: 70, y: 56.66 }, { x: 100, y: 74.17 }, { x: 200, y: 92.59 }, { x: 600, y: 99.78 }, { x: 1000, y: 100 }, { x: 2000, y: 100 }
];
export const BIENIAWSKI_CTRL_MID = [
  { x: 35.5, y: 0 }, { x: 40, y: 3.4 }, { x: 50, y: 11.0 }, { x: 70, y: 26.25 }, { x: 100, y: 47.9 }, { x: 150, y: 69.1 }, { x: 200, y: 80.76 }, { x: 300, y: 91.38 }, { x: 500, y: 98.0 }, { x: 1000, y: 100 }, { x: 2000, y: 100 }
];

export const LAMBDA_CTRL_MIN = [
  { x: 0, y: 57.14 }, { x: 1.25, y: 56.75 }, { x: 2.5, y: 55.58 }, { x: 5, y: 51.98 }, { x: 10, y: 42.08 }, { x: 15, y: 31.92 }, { x: 20, y: 23.09 }, { x: 25, y: 16.48 }, { x: 30, y: 11.34 }, { x: 35, y: 7.66 }, { x: 40, y: 5.23 }
];
export const LAMBDA_CTRL_MAX = [
  { x: 7.5, y: 95.24 }, { x: 10, y: 84.43 }, { x: 15, y: 63.58 }, { x: 20, y: 46.42 }, { x: 25, y: 33.06 }, { x: 30, y: 22.91 }, { x: 35, y: 15.60 }, { x: 40, y: 10.37 }
];

export const DRILL_COLORS = [
  '#38bdf8', '#a78bfa', '#f472b6', '#fb923c', '#4ade80', '#60a5fa', '#facc15', '#2dd4bf', '#f87171', '#fb7185'
];

export interface Corrida {
  corrida: number;
  de: number;
  a: number;
  rec_m: number;
  rqd_m: number;
  lrf_m: number;
  frac_nat: number;
  [key: string]: any;
}

export interface DashPoint {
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

export interface TaladroSummary {
  name: string;
  corridas_count: number;
  [key: string]: any;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const col = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * col).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const chan = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

/**
 * Ajusta cualquier color (especialmente los pasteles del Excel) para garantizar
 * contraste >= 3.5:1 en gráficos sobre fondo blanco (Modo Claro) o fondo oscuro (Modo Oscuro).
 */
export function ensureChartContrast(hex: string, darkMode: boolean): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return darkMode ? '#38bdf8' : '#0284c7';
  const [r, g, b] = rgb;
  const lum = relativeLuminance(r, g, b);
  const [h, s, l] = rgbToHsl(r, g, b);

  if (!darkMode) {
    // En fondo blanco (#FFFFFF), lum <= 0.21 garantiza contraste >= 3.5:1
    if (lum > 0.21) {
      const targetS = s < 25 ? Math.max(s, 35) : Math.min(92, Math.max(s, 68));
      // Amarillos/cremas necesitan mayor oscurecimiento percibido
      const maxL = h >= 42 && h <= 85 ? 36 : 42;
      let nextL = Math.min(l, maxL);
      let candidate = hslToHex(h, targetS, nextL);
      let cRgb = hexToRgb(candidate);
      while (cRgb && relativeLuminance(...cRgb) > 0.21 && nextL > 18) {
        nextL -= 4;
        candidate = hslToHex(h, targetS, nextL);
        cRgb = hexToRgb(candidate);
      }
      return candidate;
    }
    return hex;
  }

  // En fondo oscuro (#090f1d), lum >= 0.16 garantiza buena visibilidad
  if (lum < 0.16) {
    const targetS = Math.min(92, Math.max(s, 65));
    return hslToHex(h, targetS, Math.max(l, 56));
  }
  return hex;
}

export function getDrillColor(name: string): string {
  if (!name) return '#38bdf8';
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % DRILL_COLORS.length;
  return DRILL_COLORS[index];
}

export function getDrillChartColor(name: string, darkMode: boolean): string {
  return ensureChartContrast(getDrillColor(name), darkMode);
}

export function getLitoColor(lito: string): string {
  const clean = (lito || '').trim().toUpperCase();
  const entry = resolveLithologyStyleEntry(clean);
  if (entry?.bg) {
    return entry.bg;
  }
  return getDrillColor(clean);
}

export function getLitoChartColor(lito: string, darkMode: boolean): string {
  return ensureChartContrast(getLitoColor(lito), darkMode);
}

export function getChartTheme(darkMode: boolean) {
  return {
    bgCard: darkMode ? '#090f1d' : '#ffffff',
    bgSubtle: darkMode ? '#0f172a' : '#f1f5f9',
    gridStroke: darkMode ? '#1e293b' : '#cbd5e1',
    axisStroke: darkMode ? '#64748b' : '#475569',
    tickFill: darkMode ? '#cbd5e1' : '#1e293b',
    labelFill: darkMode ? '#cbd5e1' : '#0f172a',
    tooltipBg: darkMode ? '#090f1d' : '#ffffff',
    tooltipBorder: darkMode ? '#334155' : '#94a3b8',
    tooltipText: darkMode ? '#f1f5f9' : '#0f172a',
    tooltipMuted: darkMode ? '#94a3b8' : '#475569',
    cursorStroke: darkMode ? '#475569' : '#64748b',
    pointStroke: darkMode ? '#090f1d' : '#ffffff',
    pointOutline: darkMode ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.45)',
    boxFillOpacity: darkMode ? 0.58 : 0.72,
    scatterOpacity: darkMode ? 0.88 : 0.92,
    trendStroke: darkMode ? '#94a3b8' : '#475569',
  };
}

export function phTeoricoFn(ff: number): number {
  if (ff <= 0) return 100;
  return Math.min(100, 100 * Math.exp(-0.1 * ff) * (0.1 * ff + 1));
}

export function interpolateY(ctrlPoints: { x: number; y: number }[], targetX: number, isLog: boolean = false): number {
  if (targetX <= ctrlPoints[0].x) return ctrlPoints[0].y;
  if (targetX >= ctrlPoints[ctrlPoints.length - 1].x) return ctrlPoints[ctrlPoints.length - 1].y;

  for (let i = 0; i < ctrlPoints.length - 1; i++) {
    const p1 = ctrlPoints[i];
    const p2 = ctrlPoints[i + 1];
    if (targetX >= p1.x && targetX <= p2.x) {
      if (isLog) {
        const logX1 = Math.log10(p1.x);
        const logX2 = Math.log10(p2.x);
        const logTarget = Math.log10(targetX);
        const t = (logTarget - logX1) / (logX2 - logX1);
        return p1.y + t * (p2.y - p1.y);
      } else {
        const t = (targetX - p1.x) / (p2.x - p1.x);
        return p1.y + t * (p2.y - p1.y);
      }
    }
  }
  return 0;
}

export function bandStatus(rqd: number, spacingMm: number): 'dentro' | 'sobre' | 'bajo' {
  if (!spacingMm || spacingMm <= 0 || !isFinite(spacingMm)) return 'dentro';
  if (spacingMm < 14) return 'sobre';

  const rMin = interpolateY(BIENIAWSKI_CTRL_MIN, spacingMm, true);
  const rMax = interpolateY(BIENIAWSKI_CTRL_MAX, spacingMm, true);

  if (rqd > rMax) return 'sobre';
  if (rqd < rMin) return 'bajo';
  return 'dentro';
}

export function bandStatusPh(rqd: number, ff: number): 'dentro' | 'sobre' | 'bajo' {
  if (ff < 0 || !isFinite(ff)) return 'dentro';
  if (ff > 40) return 'bajo';

  const rMin = interpolateY(LAMBDA_CTRL_MIN, ff, false);
  const rMax = interpolateY(LAMBDA_CTRL_MAX, ff, false);

  if (rqd > rMax) return 'sobre';
  if (rqd < rMin) return 'bajo';
  return 'dentro';
}

export function downsampleScatterData(points: DashPoint[], xKey: string, yKey: string): any[] {
  const totalPoints = points.length;
  if (totalPoints < 600) {
    return points.map(p => ({ ...p, x: p[xKey as keyof DashPoint], y: p[yKey as keyof DashPoint] }));
  }

  const binScale = xKey === 'spacing_mm' ? 40 : (xKey === 'rmr89' ? 1.5 : 1.2);
  const seen = new Set<string>();
  const downsampled: any[] = [];

  for (const p of points) {
    const yVal = parseFloat(String(p[yKey as keyof DashPoint] || 0));
    const xVal = parseFloat(String(p[xKey as keyof DashPoint] || 0));

    const yBin = Math.round(yVal / 2.5);
    let xBin = 0;

    if (xKey === 'spacing_mm') {
      xBin = xVal > 0 ? Math.round(Math.log10(xVal) * binScale) : 0;
    } else {
      xBin = Math.round(xVal * binScale);
    }

    const key = `${xBin}_${yBin}`;

    if (!seen.has(key)) {
      seen.add(key);
      downsampled.push({
        ...p,
        x: xVal,
        y: yVal
      });
    }
  }
  return downsampled;
}

export function rqdClass(rqd: number): { label: string; color: string; textClass: string; badgeClass: string } {
  if (rqd >= 90) return { label: 'Excelente (I)', color: '#10b981', textClass: 'text-emerald-400', badgeClass: 'bg-emerald-500/15 text-emerald-400' };
  if (rqd >= 75) return { label: 'Buena (II)', color: '#3b82f6', textClass: 'text-blue-400', badgeClass: 'bg-blue-500/15 text-blue-400' };
  if (rqd >= 50) return { label: 'Regular (III)', color: '#eab308', textClass: 'text-amber-400', badgeClass: 'bg-amber-500/15 text-amber-400' };
  if (rqd >= 25) return { label: 'Mala (IV)', color: '#f97316', textClass: 'text-orange-400', badgeClass: 'bg-orange-500/15 text-orange-400' };
  return { label: 'Muy Mala (V)', color: '#ef4444', textClass: 'text-red-400', badgeClass: 'bg-red-500/15 text-red-400' };
}

export function spacingClass(s: number): { label: string; color: string; textClass: string } {
  if (s > 500) return { label: 'Muy Amplio', color: '#10b981', textClass: 'text-emerald-400' };
  if (s > 200) return { label: 'Amplio', color: '#3b82f6', textClass: 'text-blue-400' };
  if (s > 60) return { label: 'Moderado', color: '#eab308', textClass: 'text-amber-400' };
  return { label: 'Muy Cerrado', color: '#ef4444', textClass: 'text-red-400' };
}

export const LITHOLOGY_COLORS: Record<string, { fill: string; solid: string; textClass: string; label: string }> = {
  INTRUSIVOS: LITHOLOGY_GROUP_COLORS.INTRUSIVOS,
  SEDIMENTARIOS: LITHOLOGY_GROUP_COLORS.SEDIMENTARIOS,
  METAMORFICAS: LITHOLOGY_GROUP_COLORS.METAMORFICAS,
  BRECHAS: LITHOLOGY_GROUP_COLORS.BRECHAS,
  ENDOSKARN: LITHOLOGY_GROUP_COLORS.ENDOSKARN,
  DESCONOCIDO: LITHOLOGY_GROUP_COLORS.DESCONOCIDO,
};

export const getRqdColorClass = (pct: number): string => {
  if (pct <= 40) return 'text-red-500';
  if (pct <= 70) return 'text-amber-400';
  return 'text-emerald-400';
};

export function computePointsFromCorridas(corridas: Corrida[], taladroName: string): DashPoint[] {
  const points: DashPoint[] = [];
  for (const row of corridas) {
    try {
      const res = calculateRowRmr(row, 97.0);
      if ('error' in res) continue;
      if (!isFinite(res.rqd_pct) || !isFinite(res.spacing_mm) || res.spacing_mm <= 0) continue;
      const ff = res.total_frac > 0 ? res.total_frac / res.perf : 0;
      if (!isFinite(ff)) continue;
      points.push({
        taladro: taladroName,
        corrida: `${row.de}-${row.a}`,
        prof_m: parseFloat(((row.de + row.a) / 2).toFixed(2)),
        rqd_pct: res.rqd_pct,
        spacing_mm: res.spacing_mm,
        ff_per_m: parseFloat(ff.toFixed(4)),
        ph_teorico: parseFloat(phTeoricoFn(ff).toFixed(2)),
        lito1: row.lito1 || 'S/D',
        lito2: row.lito2 || '',
        lito3: row.lito3 || 'S/D',
        rmr89: res.rmr_89,
        elev_m: 4000.0 - parseFloat(((row.de + row.a) / 2).toFixed(2))
      });
    } catch {
      // Ignorar errores
    }
  }
  return points;
}

export function getHeatmapBg(val: number): string {
  if (val >= 80) return "bg-[#15803d] text-[#ffffff]";
  if (val >= 65) return "bg-[#4ade80] text-[#0f172a]";
  if (val >= 50) return "bg-[#facc15] text-[#0f172a]";
  if (val >= 40) return "bg-[#ea580c] text-[#ffffff]";
  if (val >= 25) return "bg-[#b91c1c] text-[#ffffff]";
  return "bg-[#4c1d95] text-[#f3e8ff]";
}
