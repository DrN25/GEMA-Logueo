import { LOGUEO_POLICY } from '../../../utils/generated/logueoPolicy.generated';
import { parseScalarState, roundHalfUp } from '../../../utils/numericCell';
import type { Corrida } from '../useLggState';
import type { Discontinuidad } from '../../../types/taladro';
import type { ValidationAlert } from '../../../types/validation';
import { asNonNegativeNum, computeFrfFromLrf } from '../lggUiHelpers';
import {
  extractModuleAlertFieldName,
  getModuleFieldAlerts,
  getModuleRowAlerts,
  isModuleAlertForRow,
} from '../../shared/interactive/sharedInteractiveHelpers';

export {
  STRUCTURE_VISUAL_META,
  WEATHERING_LABELS,
  ROUGHNESS_LABELS,
  type RunSeverityKey,
  isBlockingSeverity,
  partitionRunAlerts,
  getPredominantRunSeverity,
  getSuggestedJrc10ForRugosity,
  getAllowedJrc10State,
  type AllowedJrc10State,
  getFilling2Availability,
  getContrastTextForHex,
  hexToRgba,
  formatDepth2,
  getResWeatheringCompat,
  formatValueForInput,
} from '../../shared/interactive/sharedInteractiveHelpers';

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
  return isModuleAlertForRow(alert, 'lgg-cell', rowIndex);
}

export function extractLggAlertFieldName(alert: ValidationAlert): string | null {
  return extractModuleAlertFieldName(alert, 'lgg-cell');
}

export function getRunAlerts(alerts: readonly ValidationAlert[], rowIndex: number): ValidationAlert[] {
  return getModuleRowAlerts(alerts, 'lgg-cell', rowIndex);
}

export function getFieldAlerts(runAlerts: readonly ValidationAlert[], field: string): ValidationAlert[] {
  return getModuleFieldAlerts(runAlerts, field, 'lgg-cell');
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
