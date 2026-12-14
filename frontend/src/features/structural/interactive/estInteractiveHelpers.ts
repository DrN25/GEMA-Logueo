import { LOGUEO_POLICY } from '../../../utils/generated/logueoPolicy.generated';
import { matchCorridaExactInterval } from '../../../utils/excelImportNormalizer';
import { parseScalarState, roundHalfUp } from '../../../utils/numericCell';
import type { ValidationAlert } from '../../../types/validation';
import {
  extractModuleAlertFieldName,
  getModuleFieldAlerts,
  getModuleRowAlerts,
} from '../../shared/interactive/sharedInteractiveHelpers';
import {
  findMatchingLggRunByDepth,
  isBlankValue,
  isNoDataValue,
  type EstCorridaLike,
} from '../estUiHelpers';
import type { Discontinuidad } from '../structuralColumns';

export const EST_EXEMPT_ESPESOR_ABERTURA = new Set([
  'RF',
  'F-10',
  'F+10',
  'SZ',
  'BED',
  'VN',
]);

export function getEstAlerts(
  alerts: readonly ValidationAlert[],
  rowIndex: number
): ValidationAlert[] {
  return getModuleRowAlerts(alerts, 'struct-cell', rowIndex);
}

export function extractEstAlertFieldName(alert: ValidationAlert): string | null {
  return extractModuleAlertFieldName(alert, 'struct-cell');
}

export function getEstFieldAlerts(
  estAlerts: readonly ValidationAlert[],
  field: string
): ValidationAlert[] {
  return getModuleFieldAlerts(estAlerts, field, 'struct-cell');
}

export interface AllowedFormaState {
  status: 'ANY' | 'ONLY_SI' | 'OPTIONS';
  allowed: number[];
}

export function getAllowedFormaState(rugosidad: unknown): AllowedFormaState {
  const st = parseScalarState(rugosidad);
  if (st.status === 'NO_DATA') {
    return { status: 'ONLY_SI', allowed: [-1] };
  }
  if (st.status === 'VALID' && st.value !== null) {
    const key = String(Math.trunc(st.value));
    const map = LOGUEO_POLICY.compatibility.rugosity_forma as Record<
      string,
      readonly number[]
    >;
    const list = map[key];
    if (list && list.length > 0) {
      return { status: 'OPTIONS', allowed: [...list] };
    }
  }
  return { status: 'ANY', allowed: [1, 2, 3, 4, 5, 6] };
}

export function isEstDepthNoDataAllowed(disc: Partial<Discontinuidad> | null | undefined): boolean {
  if (!disc) return false;
  const est = String(disc.tipo_estructura ?? '').trim().toUpperCase();
  const lito1 = String(disc.lito1 ?? disc.litologia ?? '').trim().toUpperCase();
  return est === 'SE' || lito1 === 'OVD' || lito1 === 'QT';
}

function parseStrengthRank(raw: unknown): number | null {
  const clean = String(raw ?? '').trim().toUpperCase();
  const m = /^R([0-6])$/.exec(clean);
  if (!m) return null;
  return parseInt(m[1], 10);
}

export function getEstDurezaVsLggCompat(
  durezaPared: unknown,
  lggResistencia: unknown
): {
  diff: number | null;
  status: 'VALIDO' | 'ADVERTENCIA' | 'ALERTA' | null;
} {
  const dRank = parseStrengthRank(durezaPared);
  const rRank = parseStrengthRank(lggResistencia);
  if (dRank === null || rRank === null) {
    return { diff: null, status: null };
  }
  const diff = dRank - rRank;
  if (diff >= 3) return { diff, status: 'ALERTA' };
  if (diff === 2) return { diff, status: 'ADVERTENCIA' };
  return { diff, status: 'VALIDO' };
}

export function getBlockedStrengthsForContext(
  weathering: unknown,
  lggResistencia?: unknown
): { blocked: Set<string>; reasons: Record<string, string> } {
  const blocked = new Set<string>();
  const reasons: Record<string, string> = {};
  const wUp = String(weathering ?? '').trim().toUpperCase();
  const matrix = LOGUEO_POLICY.compatibility.resistance_weathering as Record<
    string,
    Record<string, 'VALIDO' | 'ADVERTENCIA' | 'ALERTA'>
  >;
  const rRank = parseStrengthRank(lggResistencia);

  for (let i = 0; i <= 6; i++) {
    const code = `R${i}`;
    if (wUp && wUp !== '-1' && matrix[code]?.[wUp] === 'ALERTA') {
      blocked.add(code);
      reasons[code] = `Contradicción extrema con intemperismo ${wUp} (ALERTA ISRM)`;
      continue;
    }
    if (rRank !== null && i - rRank >= 3) {
      blocked.add(code);
      reasons[code] = `Supera en ≥ 3 rangos la resistencia LGG (${lggResistencia})`;
    }
  }
  return { blocked, reasons };
}

export function getBlockedWeatheringForStrength(durezaPared: unknown): {
  blocked: Set<string>;
  reasons: Record<string, string>;
} {
  const blocked = new Set<string>();
  const reasons: Record<string, string> = {};
  const dUp = String(durezaPared ?? '').trim().toUpperCase();
  if (!dUp || dUp === '-1') return { blocked, reasons };
  const matrix = LOGUEO_POLICY.compatibility.resistance_weathering as Record<
    string,
    Record<string, 'VALIDO' | 'ADVERTENCIA' | 'ALERTA'>
  >;
  const row = matrix[dUp];
  if (!row) return { blocked, reasons };
  for (const [wCode, status] of Object.entries(row)) {
    if (status === 'ALERTA') {
      blocked.add(wCode);
      reasons[wCode] = `Contradicción extrema con dureza ${dUp} (ALERTA ISRM)`;
    }
  }
  return { blocked, reasons };
}

export interface SameDepthMatch {
  index: number;
  id: number | string;
  tipo: string;
  alfa: unknown;
  beta: unknown;
  isExactDup: boolean;
}

export function findSameDepthStructures(
  disc: Partial<Discontinuidad> | null | undefined,
  allDiscs: readonly Partial<Discontinuidad>[],
  currentIndex: number
): SameDepthMatch[] {
  if (!disc) return [];
  const pSt = parseScalarState(disc.profundidad);
  if (pSt.status !== 'VALID' || pSt.value === null || pSt.value < 0) return [];
  const targetDepth = roundHalfUp(pSt.value, 2);

  const curTipo = String(disc.tipo_estructura ?? '').trim().toUpperCase();
  const curA = asNonNegativeEstNum(disc.alfa);
  const curB = asNonNegativeEstNum(disc.beta);

  const matches: SameDepthMatch[] = [];
  for (let i = 0; i < allDiscs.length; i++) {
    if (i === currentIndex) continue;
    const other = allDiscs[i];
    if (!other) continue;
    const oSt = parseScalarState(other.profundidad);
    if (oSt.status !== 'VALID' || oSt.value === null || oSt.value < 0) continue;
    if (Math.abs(roundHalfUp(oSt.value, 2) - targetDepth) > 1e-6) continue;

    const oTipo = String(other.tipo_estructura ?? '').trim().toUpperCase();
    const oA = asNonNegativeEstNum(other.alfa);
    const oB = asNonNegativeEstNum(other.beta);
    const isExactDup =
      Boolean(curTipo) &&
      curTipo !== '-1' &&
      curTipo === oTipo &&
      curA !== null &&
      curB !== null &&
      oA !== null &&
      oB !== null &&
      Math.abs(roundHalfUp(curA, 1) - roundHalfUp(oA, 1)) <= 1e-6 &&
      Math.abs(roundHalfUp(curB, 1) - roundHalfUp(oB, 1)) <= 1e-6;

    matches.push({
      index: i,
      id: i + 1,
      tipo: oTipo || '—',
      alfa: other.alfa,
      beta: other.beta,
      isExactDup,
    });
  }
  return matches;
}

export interface DynamicEstFieldBounds {
  min?: number;
  max?: number;
  disabled?: boolean;
  disabledReason?: string;
  lockedValue?: number;
  lockReason?: string;
  fixValue?: number;
  fixLabel?: string;
  helperText?: string;
  allowMinusOneOverride?: boolean;
}

function asNonNegativeEstNum(val: unknown): number | null {
  const st = parseScalarState(val);
  if (st.status !== 'VALID' || st.value === null || st.value < 0) return null;
  return st.value;
}

export function resolveDynamicEstFieldBounds(
  field: keyof Discontinuidad,
  disc: Partial<Discontinuidad> | null | undefined,
  matchedRun?: EstCorridaLike | null,
  corridas?: readonly EstCorridaLike[]
): DynamicEstFieldBounds {
  if (!disc) return {};
  const est = String(disc.tipo_estructura ?? '').trim().toUpperCase();
  const isSe = est === 'SE';
  const rel1 = String(disc.relleno1 ?? '').trim().toLowerCase();

  let runLenMm: number | null = null;
  if (matchedRun) {
    const de = Number(matchedRun.de);
    const a = Number(matchedRun.a);
    if (Number.isFinite(de) && Number.isFinite(a) && a > de) {
      runLenMm = roundHalfUp((a - de) * 1000, 2);
    }
  }

  const alfaSt = parseScalarState(disc.alfa);
  const betaSt = parseScalarState(disc.beta);
  const alfaVal = asNonNegativeEstNum(disc.alfa);
  const betaVal = asNonNegativeEstNum(disc.beta);
  const dipVal = asNonNegativeEstNum(disc.dip);
  const azVal = asNonNegativeEstNum(disc.azimuth);
  const abVal = asNonNegativeEstNum(disc.abertura);
  const espVal = asNonNegativeEstNum(disc.espesor);

  if (field === 'profundidad') {
    const maxLgg = corridas && corridas.length > 0 ? getLggMaxDepth(corridas) : null;
    return {
      min: 0,
      max: maxLgg !== null && maxLgg > 0 ? Math.min(999.99, roundHalfUp(maxLgg, 2)) : 999.99,
      allowMinusOneOverride: isEstDepthNoDataAllowed(disc),
    };
  }

  if (field === 'alfa') {
    if (isSe) {
      return {
        min: 0,
        max: 90,
        lockedValue: -1,
        lockReason: 'Tipo SE requiere ángulos en S/I (-1)',
        fixValue: alfaVal !== null && alfaVal >= 0 ? -1 : undefined,
        fixLabel: alfaVal !== null && alfaVal >= 0 ? 'Fijar en S/I (-1)' : undefined,
      };
    }
    return { min: 0, max: 90 };
  }

  if (field === 'beta') {
    if (isSe) {
      return {
        min: 0,
        max: 360,
        lockedValue: -1,
        lockReason: 'Tipo SE requiere ángulos en S/I (-1)',
        fixValue: betaVal !== null && betaVal >= 0 ? -1 : undefined,
        fixLabel: betaVal !== null && betaVal >= 0 ? 'Fijar en S/I (-1)' : undefined,
      };
    }
    if (alfaSt.status === 'NO_DATA') {
      return {
        min: 0,
        max: 360,
        helperText: 'Alfa está en S/I (-1)',
        fixValue: betaVal !== null && betaVal >= 0 ? -1 : undefined,
        fixLabel: betaVal !== null && betaVal >= 0 ? 'Pasar a S/I (-1)' : undefined,
      };
    }
    return { min: 0, max: 360 };
  }

  if (field === 'dip') {
    if (isSe) {
      return { disabled: true, disabledReason: 'No aplica en tipo SE' };
    }
    if (alfaSt.status === 'NO_DATA' && dipVal !== null && dipVal >= 0) {
      return {
        min: 0,
        max: 90,
        helperText: 'Alfa está en S/I (-1)',
        fixValue: -1,
        fixLabel: 'Pasar a S/I (-1)',
      };
    }
    return { min: 0, max: 90 };
  }

  if (field === 'azimuth') {
    if (isSe) {
      return { disabled: true, disabledReason: 'No aplica en tipo SE' };
    }
    if (betaSt.status === 'NO_DATA' && azVal !== null && azVal >= 0) {
      return {
        min: 0,
        max: 360,
        helperText: 'Beta está en S/I (-1)',
        fixValue: -1,
        fixLabel: 'Pasar a S/I (-1)',
      };
    }
    return { min: 0, max: 360 };
  }

  if (field === 'abertura') {
    if (isSe) {
      return {
        min: 0,
        max: 0,
        fixValue: abVal !== null && abVal > 0 ? 0 : undefined,
        fixLabel: abVal !== null && abVal > 0 ? 'Fijar en 0.00 mm' : undefined,
      };
    }
    return {
      min: 0,
      max: runLenMm !== null ? Math.min(9999.99, runLenMm) : 9999.99,
    };
  }

  if (field === 'espesor') {
    if (rel1 === 'cwf') {
      const espSt = parseScalarState(disc.espesor);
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
    if (isSe) {
      return {
        min: 0,
        max: 0,
        fixValue: espVal !== null && espVal > 0 ? 0 : undefined,
        fixLabel: espVal !== null && espVal > 0 ? 'Fijar en 0.00 mm' : undefined,
      };
    }
    if (!EST_EXEMPT_ESPESOR_ABERTURA.has(est) && abVal !== null) {
      return {
        min: 0,
        max: abVal,
        fixValue: espVal !== null && espVal > abVal + 1e-6 ? abVal : undefined,
        fixLabel:
          espVal !== null && espVal > abVal + 1e-6
            ? `Igualar a abertura (${abVal.toFixed(2)})`
            : undefined,
      };
    }
    return {
      min: 0,
      max: runLenMm !== null ? Math.min(9999.99, runLenMm) : 9999.99,
    };
  }

  void betaSt;
  return {};
}

export function getDefaultGeotecnicoForNewEst(
  discs: readonly Partial<Discontinuidad>[],
  taladroGeologo?: string | null
): string {
  for (let i = discs.length - 1; i >= 0; i--) {
    const g = String(discs[i]?.geotecnico ?? '').trim().toUpperCase();
    if (g && g !== '-1') return g.slice(0, 25);
  }
  const creator = String(taladroGeologo ?? '').trim().toUpperCase();
  return creator && creator !== '-1' ? creator.slice(0, 25) : '';
}

export function getLggMaxDepth<T extends EstCorridaLike>(corridas: readonly T[]): number | null {
  let maxA: number | null = null;
  for (const c of corridas) {
    const aNum = Number(c.a);
    if (Number.isFinite(aNum) && (maxA === null || aNum > maxA)) {
      maxA = aNum;
    }
  }
  return maxA;
}

export function resolveMatchedCorridaForEst<T extends EstCorridaLike>(
  disc: Partial<Discontinuidad> | null | undefined,
  corridas: T[]
): { corrida: T; index: number } | null {
  if (!disc || !Array.isArray(corridas) || corridas.length === 0) return null;

  const exact = matchCorridaExactInterval(disc.de, disc.a, corridas);
  if (exact) {
    const idx = corridas.indexOf(exact);
    return { corrida: exact, index: idx >= 0 ? idx : 0 };
  }

  const depthSt = parseScalarState(disc.profundidad);
  if (depthSt.status === 'VALID' && depthSt.value !== null && depthSt.value >= 0) {
    const byDepth = findMatchingLggRunByDepth(depthSt.value, corridas);
    if (byDepth) {
      const idx = corridas.indexOf(byDepth);
      return { corrida: byDepth, index: idx >= 0 ? idx : 0 };
    }
  }

  return null;
}

export function isEstFieldBlank(val: unknown): boolean {
  return isBlankValue(val);
}

export function isEstFieldNoData(val: unknown): boolean {
  return isNoDataValue(val);
}
