import { LOGUEO_POLICY } from '../../../utils/generated/logueoPolicy.generated';
import { parseScalarState, roundHalfUp } from '../../../utils/numericCell';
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

export function isBlockingSeverity(type: ValidationAlert['type']): boolean {
  return type === 'CRITICAL' || type === 'CRITICA' || type === 'ALERTA' || type === 'VACIO';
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

export function getSuggestedJrc10ForRugosity(rugosidad: unknown): number[] {
  const st = parseScalarState(rugosidad);
  if (st.status !== 'VALID' || st.value === null) return [];
  const key = String(Math.trunc(st.value));
  const map = LOGUEO_POLICY.compatibility.rugosity_jrc10 as Record<string, readonly number[]>;
  const list = map[key];
  return list ? [...list] : [];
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
