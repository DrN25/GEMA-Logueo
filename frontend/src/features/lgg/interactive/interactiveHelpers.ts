import { LOGUEO_POLICY } from '../../../utils/generated/logueoPolicy.generated';
import { parseScalarState, roundHalfUp } from '../../../utils/numericCell';
import { normalizeSeverityKey, type QaqcSeverityFilter } from '../../../utils/qaqcHelpers';
import type { Corrida } from '../useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import type { ValidationAlert } from '../../../types/validation';
import { asNonNegativeNum, computeFrfFromLrf } from '../lggUiHelpers';

export const STRUCTURE_VISUAL_META: Record<
  string,
  { color: string; label: string; short: string }
> = {
  JN: { color: '#0ea5e9', label: 'Junta', short: 'JN' },
  'F-10': { color: '#f97316', label: 'Falla < 10 cm', short: 'F-10' },
  'F+10': { color: '#ef4444', label: 'Falla > 10 cm', short: 'F+10' },
  SZ: { color: '#dc2626', label: 'Zona de Cizalla', short: 'SZ' },
  RF: { color: '#eab308', label: 'Roca Fracturada', short: 'RF' },
  VN: { color: '#a855f7', label: 'Vena', short: 'VN' },
  CON: { color: '#14b8a6', label: 'Contacto', short: 'CON' },
  BED: { color: '#6366f1', label: 'Estratos', short: 'BED' },
  Dq: { color: '#ec4899', label: 'Dique', short: 'Dq' },
  DQ: { color: '#ec4899', label: 'Dique', short: 'Dq' },
  SE: { color: '#64748b', label: 'Sin estructuras', short: 'SE' },
};

export const WEATHERING_LABELS: Record<string, string> = {
  UWF: 'Fresca (UWF)',
  SWD: 'Ligeramente meteorizada (SWD)',
  MWM: 'Moderadamente meteorizada (MWM)',
  HWA: 'Altamente meteorizada (HWA)',
  CWC: 'Completamente meteorizada (CWC)',
  RS: 'Suelo residual (RS)',
};

export const ROUGHNESS_LABELS: Record<number, string> = {
  1: 'Escalonada rugosa',
  2: 'Escalonada lisa',
  3: 'Escalonada pulida',
  4: 'Ondulada rugosa',
  5: 'Ondulada lisa',
  6: 'Ondulada pulida',
  7: 'Planar rugosa',
  8: 'Planar lisa',
  9: 'Planar pulida',
};

export interface RunPhotoInfo {
  url: string;
  caption: string;
  pendingSync?: boolean;
}

export function getRunPhotoKey(corrida: Partial<Corrida> | null | undefined, fallbackIdx?: number): string {
  if (!corrida) return `temp_${fallbackIdx ?? 0}`;
  if (corrida.id !== undefined && corrida.id !== null) {
    return `id_${corrida.id}`;
  }
  const pk = String(corrida.photo_key || '').trim();
  if (pk) return pk;
  return `temp_${corrida.corrida ?? fallbackIdx ?? 0}`;
}

export function getDefaultGeologoForNewRun(
  corridas: readonly Partial<Corrida>[],
  taladroGeologo?: string | null
): string {
  for (let i = corridas.length - 1; i >= 0; i--) {
    const g = String(corridas[i]?.geologo ?? '').trim().toUpperCase();
    if (g && g !== '-1') return g.slice(0, 25);
  }
  const creator = String(taladroGeologo ?? '').trim().toUpperCase();
  return creator && creator !== '-1' ? creator.slice(0, 25) : '';
}

export function getRunStructuralMatches(
  corrida: Partial<Corrida> | null | undefined,
  discontinuidades: readonly Discontinuidad[]
): { disc: Discontinuidad; index: number }[] {
  if (!corrida) return [];
  const deNum = Number(corrida.de);
  const aNum = Number(corrida.a);
  const hasInterval = Number.isFinite(deNum) && Number.isFinite(aNum) && aNum >= deNum;
  const eps = 1e-4;

  const matches: { disc: Discontinuidad; index: number }[] = [];
  discontinuidades.forEach((disc, index) => {
    const pState = parseScalarState(disc.profundidad);
    if (pState.status === 'VALID' && pState.value !== null && hasInterval) {
      if (pState.value >= deNum - eps && pState.value <= aNum + eps) {
        matches.push({ disc, index });
      }
      return;
    }
    const dDe = Number(disc.de);
    const dA = Number(disc.a);
    if (
      hasInterval &&
      Number.isFinite(dDe) &&
      Number.isFinite(dA) &&
      Math.abs(dDe - deNum) <= eps &&
      Math.abs(dA - aNum) <= eps
    ) {
      matches.push({ disc, index });
    }
  });
  return matches;
}

export function isLggAlertForRow(alert: ValidationAlert, rowIndex: number): boolean {
  const fid = String(alert.fieldId || '');
  if (fid.startsWith('struct-') || fid.startsWith('plt-') || fid.startsWith('survey-') || fid.startsWith('collar-')) {
    return false;
  }
  if (fid.startsWith('lgg-cell-')) {
    const parts = fid.split('-');
    const parsed = parseInt(parts[parts.length - 1], 10);
    return parsed === rowIndex;
  }
  if (typeof alert.corridaIndex === 'number') {
    return alert.corridaIndex === rowIndex;
  }
  return false;
}

export function extractLggAlertFieldName(alert: ValidationAlert): string | null {
  const fid = String(alert.fieldId || '');
  if (fid.startsWith('lgg-cell-')) {
    const parts = fid.split('-');
    if (parts.length >= 4) return parts[2];
  }
  return alert.field ? String(alert.field) : null;
}

export function getRunAlerts(alerts: readonly ValidationAlert[], rowIndex: number): ValidationAlert[] {
  return alerts.filter((a) => isLggAlertForRow(a, rowIndex));
}

export function getFieldAlerts(runAlerts: readonly ValidationAlert[], field: string): ValidationAlert[] {
  return runAlerts.filter((a) => extractLggAlertFieldName(a) === field);
}

export type RunSeverityKey = Exclude<QaqcSeverityFilter, 'ALL'>;

export function isBlockingSeverity(type: ValidationAlert['type']): boolean {
  return type === 'CRITICAL' || type === 'CRITICA' || type === 'ALERTA' || type === 'VACIO';
}

export function partitionRunAlerts(alerts: readonly ValidationAlert[]): {
  critical: ValidationAlert[];
  warning: ValidationAlert[];
  vacio: ValidationAlert[];
} {
  const critical: ValidationAlert[] = [];
  const warning: ValidationAlert[] = [];
  const vacio: ValidationAlert[] = [];
  for (const al of alerts) {
    const sev = normalizeSeverityKey(al.type);
    if (sev === 'CRITICA') critical.push(al);
    else if (sev === 'ADVERTENCIA') warning.push(al);
    else vacio.push(al);
  }
  return { critical, warning, vacio };
}

export function getPredominantRunSeverity(
  criticalCount: number,
  vacioCount: number,
  warningCount: number
): RunSeverityKey | null {
  if (criticalCount > 0) return 'CRITICA';
  if (vacioCount > 0) return 'VACIO';
  if (warningCount > 0) return 'ADVERTENCIA';
  return null;
}

export interface RunMetricBalance {
  de: number | null;
  a: number | null;
  perf: number | null;
  rec: number | null;
  rqd: number | null;
  lrf: number | null;
  smallFrag: number | null;
  frf: number | '';
  recPct: number | null;
  tcrPct: number | null;
  rqdPct: number | null;
  sumClassified: number | null;
  rqdPlusSmall: number | null;
  hasGapWithPrev: boolean;
  hasOverlapWithPrev: boolean;
  prevA: number | null;
  exceedsMaxRun: boolean;
  recExceedsPerf: boolean;
  rqdExceedsRec: boolean;
  rqdSmallExceedsRec: boolean;
  sumExceedsRec: boolean;
  sumUnderRec: boolean;
  isZeroRec: boolean;
}

export function computeRunMetricBalance(
  corrida: Partial<Corrida> | null | undefined,
  prevCorrida?: Partial<Corrida> | null
): RunMetricBalance {
  const de = asNonNegativeNum(corrida?.de);
  const a = asNonNegativeNum(corrida?.a);
  const perf = de !== null && a !== null && a > de ? roundHalfUp(a - de, 2) : de !== null && a !== null ? roundHalfUp(a - de, 2) : null;
  const rec = asNonNegativeNum(corrida?.rec_m);
  const rqd = asNonNegativeNum(corrida?.rqd_m);
  const lrf = asNonNegativeNum(corrida?.lrf_m);
  const smallFrag = asNonNegativeNum(corrida?.small_frag_m);
  const frf = computeFrfFromLrf(corrida?.lrf_m);

  const prevDe = asNonNegativeNum(prevCorrida?.de);
  const prevA = asNonNegativeNum(prevCorrida?.a);
  const hasGapWithPrev =
    prevA !== null && de !== null && Math.abs(de - prevA) > 1e-4 && de > prevA;
  const hasOverlapWithPrev =
    prevDe !== null &&
    prevA !== null &&
    de !== null &&
    a !== null &&
    Math.max(prevDe, de) < Math.min(prevA, a) - 1e-4;

  const recPct = perf !== null && perf > 0 && rec !== null ? roundHalfUp((rec / perf) * 100, 1) : null;
  const tcrPct = perf !== null && perf > 0 && rec !== null ? roundHalfUp((rec / perf) * 100, 2) : null;
  const rqdPct = perf !== null && perf > 0 && rqd !== null ? roundHalfUp((rqd / perf) * 100, 1) : null;

  const rqdPlusSmall = rqd !== null && smallFrag !== null ? roundHalfUp(rqd + smallFrag, 2) : null;
  const sumClassified =
    rqd !== null && lrf !== null && smallFrag !== null
      ? roundHalfUp(rqd + lrf + smallFrag, 2)
      : null;

  return {
    de,
    a,
    perf,
    rec,
    rqd,
    lrf,
    smallFrag,
    frf,
    recPct,
    tcrPct,
    rqdPct,
    sumClassified,
    rqdPlusSmall,
    hasGapWithPrev,
    hasOverlapWithPrev,
    prevA,
    exceedsMaxRun: perf !== null && perf > LOGUEO_POLICY.thresholds.max_run_length_m,
    recExceedsPerf: perf !== null && perf > 0 && rec !== null && rec > perf + 1e-6,
    rqdExceedsRec: rec !== null && rqd !== null && rqd > rec + 1e-6,
    rqdSmallExceedsRec: rec !== null && rqdPlusSmall !== null && rqdPlusSmall > rec + 1e-6,
    sumExceedsRec: rec !== null && sumClassified !== null && sumClassified > rec + 1e-6,
    sumUnderRec: rec !== null && rec > 0 && sumClassified !== null && sumClassified < rec - 1e-6,
    isZeroRec: rec !== null && rec === 0,
  };
}

export function getTcrInterpretation(tcrPct: number | null): string {
  if (tcrPct === null) return '—';
  if (tcrPct >= 100 - 1e-4) return 'Recuperación completa';
  if (tcrPct >= 80) return 'Recuperación parcial';
  return 'Recuperación baja: revisar';
}

export function computeDrillholeWeightedTcr(corridas: readonly Partial<Corrida>[]): {
  totalRecM: number;
  totalPerfM: number;
  weightedTcrPct: number | null;
} {
  let totalRec = 0;
  let totalPerf = 0;
  for (const r of corridas) {
    const de = asNonNegativeNum(r.de);
    const a = asNonNegativeNum(r.a);
    const rec = asNonNegativeNum(r.rec_m);
    if (de !== null && a !== null && a > de && rec !== null) {
      totalPerf += a - de;
      totalRec += rec;
    }
  }
  const totalPerfM = roundHalfUp(totalPerf, 2);
  const totalRecM = roundHalfUp(totalRec, 2);
  const weightedTcrPct = totalPerfM > 0 ? roundHalfUp((totalRecM / totalPerfM) * 100, 2) : null;
  return { totalRecM, totalPerfM, weightedTcrPct };
}

export function getSuggestedJrc10ForRugosity(rugosidad: unknown): number[] {
  const st = parseScalarState(rugosidad);
  if (st.status !== 'VALID' || st.value === null) return [];
  const key = String(Math.trunc(st.value));
  const map = LOGUEO_POLICY.compatibility.rugosity_jrc10 as Record<string, readonly number[]>;
  const list = map[key];
  return list ? [...list] : [];
}

export interface AllowedJrc10State {
  status: 'LOCKED_NO_RUG' | 'ONLY_SI' | 'OPTIONS';
  allowed: number[];
}

export function getAllowedJrc10State(rugosidad: unknown): AllowedJrc10State {
  const st = parseScalarState(rugosidad);
  if (st.status === 'NO_DATA') {
    return { status: 'ONLY_SI', allowed: [-1] };
  }
  if (st.status !== 'VALID' || st.value === null) {
    return { status: 'LOCKED_NO_RUG', allowed: [] };
  }
  const key = String(Math.trunc(st.value));
  const map = LOGUEO_POLICY.compatibility.rugosity_jrc10 as Record<string, readonly number[]>;
  const list = map[key];
  if (!list || list.length === 0) {
    return { status: 'LOCKED_NO_RUG', allowed: [] };
  }
  return { status: 'OPTIONS', allowed: [...list] };
}

const EXEMPT_ESPESOR_ABERTURA_EST = new Set(['RF', 'F-10', 'F+10', 'SZ', 'BED', 'VN']);

export interface DynamicFieldBounds {
  min?: number;
  max?: number;
  disabled?: boolean;
  disabledReason?: string;
  lockedValue?: number;
  lockReason?: string;
  fixValue?: number;
  fixLabel?: string;
  rejectBetween?: { gt: number; lt: number; message: string };
  allowMinusOneOverride?: boolean;
}

export function resolveDynamicLggFieldBounds(
  field: keyof Corrida,
  corrida: Partial<Corrida> | null | undefined,
  prevCorrida?: Partial<Corrida> | null,
  isFirstRun = false
): DynamicFieldBounds {
  if (!corrida) return {};
  const deNum = asNonNegativeNum(corrida.de);
  const aNum = asNonNegativeNum(corrida.a);
  const prevA = asNonNegativeNum(prevCorrida?.a);
  const perf = deNum !== null && aNum !== null && aNum > deNum ? roundHalfUp(aNum - deNum, 2) : null;
  const recNum = asNonNegativeNum(corrida.rec_m);
  const rqdNum = asNonNegativeNum(corrida.rqd_m);
  const abNum = asNonNegativeNum(corrida.abertura);
  const est1 = String(corrida.tipo_est1 ?? '').trim().toUpperCase();
  const est2 = String(corrida.tipo_est2 ?? '').trim().toUpperCase();
  const rel1 = String(corrida.relleno1 ?? '').trim().toLowerCase();

  if (field === 'de') {
    if (isFirstRun) {
      const deSt = parseScalarState(corrida.de);
      const isZero = deSt.status === 'VALID' && deSt.value !== null && Math.abs(deSt.value) < 1e-4;
      return {
        min: 0,
        max: 0,
        lockedValue: 0,
        lockReason: 'La primera corrida inicia en 0.00 m',
        fixValue: !isZero ? 0 : undefined,
        fixLabel: !isZero ? 'Fijar en 0.00 m' : undefined,
      };
    }
    if (prevA !== null) {
      const deSt = parseScalarState(corrida.de);
      const matchesPrev =
        deSt.status === 'VALID' && deSt.value !== null && Math.abs(deSt.value - prevA) <= 1e-4;
      return {
        min: prevA,
        max: prevA,
        lockedValue: prevA,
        lockReason: `Continúa desde A anterior (${prevA.toFixed(2)} m)`,
        fixValue: !matchesPrev ? prevA : undefined,
        fixLabel: !matchesPrev ? `Igualar a ${prevA.toFixed(2)} m` : undefined,
      };
    }
    return { min: 0, max: 999.99 };
  }

  if (field === 'a') {
    if (deNum === null) {
      return {
        disabled: true,
        disabledReason: 'Define Desde (m) primero',
      };
    }
    const minA = roundHalfUp(deNum + 0.01, 2);
    const maxA = Math.min(999.99, roundHalfUp(deNum + LOGUEO_POLICY.thresholds.max_run_length_m, 2));
    return {
      min: minA,
      max: maxA,
      fixValue: perf !== null && perf > LOGUEO_POLICY.thresholds.max_run_length_m ? maxA : undefined,
      fixLabel:
        perf !== null && perf > LOGUEO_POLICY.thresholds.max_run_length_m
          ? `Ajustar a ${maxA.toFixed(2)} m (máx. 1.60)`
          : undefined,
    };
  }

  if (field === 'rec_m') {
    if (perf === null) {
      return {
        disabled: true,
        disabledReason: 'Define el tramo Hasta > Desde primero',
      };
    }
    const maxRec = Math.min(9.99, perf);
    return {
      min: 0,
      max: maxRec,
      fixValue: recNum !== null && recNum > perf + 1e-6 ? maxRec : undefined,
      fixLabel: recNum !== null && recNum > perf + 1e-6 ? `Tope Perforado (${maxRec.toFixed(2)} m)` : undefined,
    };
  }

  if (field === 'rqd_m') {
    if (perf === null || recNum === null) {
      return {
        disabled: true,
        disabledReason: 'Define Recuperado primero',
      };
    }
    const fixRqd =
      rqdNum !== null && rqdNum > recNum + 1e-6
        ? recNum
        : rqdNum !== null && rqdNum > 0 && rqdNum < 0.1
          ? recNum >= 0.1
            ? 0.1
            : 0
          : undefined;
    return {
      min: 0,
      max: Math.min(9.99, recNum),
      rejectBetween: {
        gt: 0,
        lt: 0.1,
        message: 'El RQD válido debe ser 0.00 o ≥ 0.10 m (o S/I).',
      },
      fixValue: fixRqd,
      fixLabel: fixRqd !== undefined ? `Ajustar a ${fixRqd.toFixed(2)} m` : undefined,
    };
  }

  if (field === 'lrf_m') {
    if (perf === null) {
      return {
        disabled: true,
        disabledReason: 'Define el tramo Hasta > Desde primero',
      };
    }
    return {
      min: 0,
      max: Math.min(9.99, perf),
    };
  }

  if (field === 'small_frag_m') {
    if (perf === null || recNum === null) {
      return {
        disabled: true,
        disabledReason: 'Define Recuperado primero',
      };
    }
    const upper = rqdNum !== null ? Math.max(0, roundHalfUp(recNum - rqdNum, 2)) : recNum;
    return {
      min: 0,
      max: Math.min(9.99, upper),
      fixValue:
        asNonNegativeNum(corrida.small_frag_m) !== null && asNonNegativeNum(corrida.small_frag_m)! > upper + 1e-6
          ? upper
          : undefined,
      fixLabel:
        asNonNegativeNum(corrida.small_frag_m) !== null && asNonNegativeNum(corrida.small_frag_m)! > upper + 1e-6
          ? `Ajustar a ${upper.toFixed(2)} m`
          : undefined,
    };
  }

  if (field === 'espesor') {
    if (rel1 === 'cwf') {
      const espSt = parseScalarState(corrida.espesor);
      const isZero = espSt.status === 'VALID' && espSt.value === 0;
      return {
        min: 0,
        max: 0,
        lockedValue: 0,
        lockReason: 'Con relleno cwf (sin relleno) el espesor es 0.00 mm',
        allowMinusOneOverride: false,
        fixValue: !isZero ? 0 : undefined,
        fixLabel: !isZero ? 'Fijar en 0.00 mm' : undefined,
      };
    }
    if (!EXEMPT_ESPESOR_ABERTURA_EST.has(est1) && !EXEMPT_ESPESOR_ABERTURA_EST.has(est2) && abNum !== null) {
      const espNum = asNonNegativeNum(corrida.espesor);
      return {
        min: 0,
        max: abNum,
        fixValue: espNum !== null && espNum > abNum + 1e-6 ? abNum : undefined,
        fixLabel: espNum !== null && espNum > abNum + 1e-6 ? `Igualar a abertura (${abNum.toFixed(2)})` : undefined,
      };
    }
    return { min: 0, max: 9999.99 };
  }

  if (field === 'frac_nat' || field === 'frac_buz30' || field === 'frac_buz60' || field === 'frac_buz90') {
    if (est1 === 'SE') {
      const curSt = parseScalarState(corrida[field]);
      const isZero = curSt.status === 'VALID' && curSt.value === 0;
      return {
        min: 0,
        max: 0,
        lockedValue: 0,
        lockReason: 'Sin Estructuras (SE) requiere conteo en 0',
        allowMinusOneOverride: false,
        fixValue: !isZero ? 0 : undefined,
        fixLabel: !isZero ? 'Fijar en 0' : undefined,
      };
    }
    if (field !== 'frac_nat' && parseScalarState(corrida.frac_nat).status === 'NO_DATA') {
      return {
        disabled: true,
        lockedValue: -1,
        disabledReason: 'Frac. Naturales está en S/I (-1)',
      };
    }
  }

  return {};
}

export function getStructure2Availability(tipoEst1: unknown): {
  lockedToSi: boolean;
  blockedCode: string | null;
} {
  const est1 = String(tipoEst1 ?? '').trim().toUpperCase();
  if (!est1 || est1 === 'SE' || est1 === '-1') {
    return { lockedToSi: true, blockedCode: null };
  }
  return { lockedToSi: false, blockedCode: est1 };
}

export function getFilling2Availability(relleno1: unknown): {
  lockedToSi: boolean;
  blockedCode: string | null;
} {
  const raw = String(relleno1 ?? '').trim();
  const lower = raw.toLowerCase();
  if (!raw || raw === '-1' || lower === 'cwf') {
    return { lockedToSi: true, blockedCode: null };
  }
  return { lockedToSi: false, blockedCode: raw.toUpperCase() };
}

export function getContrastTextForHex(hexBg: string): '#0f172a' | '#ffffff' {
  const clean = hexBg.replace('#', '').trim();
  if (clean.length !== 6) return '#0f172a';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return '#0f172a';
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.54 ? '#0f172a' : '#ffffff';
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return `rgba(148, 163, 184, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(148, 163, 184, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function formatDepth2(raw: unknown, emptyFallback = '—'): string {
  if (raw === null || raw === undefined || String(raw).trim() === '') return emptyFallback;
  const st = parseScalarState(raw);
  if (st.status === 'EMPTY') return emptyFallback;
  if (st.status === 'NO_DATA') return '-1';
  if (st.status === 'VALID' && st.value !== null) return st.value.toFixed(2);
  return String(raw).trim();
}

export function getResWeatheringCompat(
  resistencia: unknown,
  intemperismo: unknown
): 'VALIDO' | 'ADVERTENCIA' | 'ALERTA' | null {
  const r = String(resistencia ?? '').trim().toUpperCase();
  const w = String(intemperismo ?? '').trim().toUpperCase();
  if (!r || !w || r === '-1' || w === '-1') return null;
  const matrix = LOGUEO_POLICY.compatibility.resistance_weathering as Record<
    string,
    Record<string, 'VALIDO' | 'ADVERTENCIA' | 'ALERTA'>
  >;
  return matrix[r]?.[w] ?? null;
}

export function formatValueForInput(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  const st = parseScalarState(raw);
  if (st.status === 'EMPTY') return '';
  if (st.status === 'NO_DATA') return '-1';
  if (st.status === 'VALID' && st.value !== null) return String(st.value);
  return String(raw);
}
