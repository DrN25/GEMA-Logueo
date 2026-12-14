import { LOGUEO_POLICY } from '../../utils/generated/logueoPolicy.generated';
import { matchCorridaExactInterval } from '../../utils/excelImportNormalizer';
import { getProjectLithologyOptions } from '../lgg/lggUiHelpers';

export interface EstCorridaLike {
  corrida: number;
  de: number | string;
  a: number | string;
  lito1: string;
  lito2?: string;
  lito3?: string;
  resistencia?: string;
  rec_pct?: number;
  rqd_pct?: number;
  geologo?: string | null;
}

const formaCatalog = LOGUEO_POLICY.catalogs.forma as Record<string, string>;

export const EST_FORMA_LABELS: Record<number, string> = {
  1: `1 - ${formaCatalog['1'] || 'Plano'}`,
  2: `2 - ${formaCatalog['2'] || 'Curva'}`,
  3: `3 - ${formaCatalog['3'] || 'Ondulada'}`,
  4: `4 - ${formaCatalog['4'] || 'Escalonada'}`,
  5: `5 - ${formaCatalog['5'] || 'Ambos (1+2+3+4)'}`,
  6: `6 - ${formaCatalog['6'] || 'Irregular'}`,
  [-1]: 'S/D (-1)',
};

export const EST_FORMA_OPTIONS: Array<'' | number> = ['', 1, 2, 3, 4, 5, 6, -1];
export const EST_RUGOSIDAD_OPTIONS: Array<'' | number> = ['', 1, 2, 3, 4, 5, 6, 7, 8, 9, -1];
export const EST_STRUCTURE_OPTIONS: string[] = [
  '',
  ...Object.keys(LOGUEO_POLICY.catalogs.structures),
  '-1',
];
export const EST_WEATHERING_OPTIONS: string[] = [
  '',
  ...Object.keys(LOGUEO_POLICY.catalogs.weathering),
  '-1',
];
export const EST_RELLENO1_OPTIONS: string[] = [
  '',
  ...Object.keys(LOGUEO_POLICY.catalogs.filling),
  '-1',
];
export const EST_RELLENO2_OPTIONS: string[] = [
  '',
  ...Object.keys(LOGUEO_POLICY.catalogs.filling).filter(
    (k) => !(LOGUEO_POLICY.catalogs.filling_secondary_excluded as readonly string[]).includes(k)
  ),
  '-1',
];
export const EST_STRENGTH_OPTIONS: string[] = [
  '',
  ...Object.keys(LOGUEO_POLICY.catalogs.strengths),
  '-1',
];
export const EST_WATER_OPTIONS: string[] = [
  '',
  ...Object.keys(LOGUEO_POLICY.catalogs.water),
  '-1',
];

export function roundHalfUpEst(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Math.sign(value) * Number.EPSILON) * factor) / factor;
}

export function normalizeEstStrengthOrKeep(val: any): string {
  if (val === undefined || val === null) return '';
  const trimmed = String(val).trim().toUpperCase();
  if (!trimmed || trimmed === 'NONE' || trimmed === 'NULL' || trimmed === 'NAN') return '';
  if (trimmed === '-1' || trimmed === 'S/D') return '-1';
  if (/^[0-6]$/.test(trimmed)) return `R${trimmed}`;
  return trimmed;
}

export function normalizeEstGeotecnico(val: unknown): string {
  const cleaned = String(val ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .toUpperCase()
    .slice(0, 25);
  if (!cleaned || cleaned === 'NONE' || cleaned === 'NULL' || cleaned === 'NAN' || cleaned === 'N/A') {
    return '';
  }
  return cleaned;
}

export function isNoDataValue(val: any): boolean {
  return val === -1 || String(val ?? '').trim() === '-1';
}

export function isBlankValue(val: any): boolean {
  return val === undefined || val === null || String(val).trim() === '';
}

export function formatEstFixedDisplay(val: any, decimals = 2): string {
  if (isBlankValue(val)) return '—';
  if (isNoDataValue(val)) return 'S/D (-1)';
  const num = Number(val);
  if (Number.isFinite(num)) return num.toFixed(decimals);
  return String(val);
}

export function formatEstValueDisplay(val: any, suffix = ''): string {
  if (isBlankValue(val)) return '—';
  if (isNoDataValue(val)) return 'S/D (-1)';
  return `${val}${suffix}`;
}

export function findMatchingLggRunByDepth<T extends EstCorridaLike>(
  depth: number,
  corridas: T[]
): T | null {
  if (!Number.isFinite(depth) || depth < 0 || !Array.isArray(corridas) || corridas.length === 0) {
    return null;
  }
  const d = roundHalfUpEst(depth, 2);
  const eps = 1e-6;
  const halfOpen = corridas.find((c) => {
    const cDe = Number(c.de);
    const cA = Number(c.a);
    return Number.isFinite(cDe) && Number.isFinite(cA) && cA > cDe && d >= cDe - eps && d < cA - eps;
  });
  if (halfOpen) return halfOpen;

  const closing = corridas.find((c) => {
    const cDe = Number(c.de);
    const cA = Number(c.a);
    return Number.isFinite(cDe) && Number.isFinite(cA) && cA > cDe && Math.abs(d - cA) <= eps;
  });
  return closing ?? null;
}

export function findBoundaryMatchingLggRuns<T extends EstCorridaLike>(
  depth: number,
  corridas: T[]
): {
  closing: { corrida: T; index: number } | null;
  opening: { corrida: T; index: number } | null;
} {
  if (!Number.isFinite(depth) || depth < 0 || !Array.isArray(corridas) || corridas.length === 0) {
    return { closing: null, opening: null };
  }
  const d = roundHalfUpEst(depth, 2);
  const eps = 1e-6;
  let closing: { corrida: T; index: number } | null = null;
  let opening: { corrida: T; index: number } | null = null;

  for (let i = 0; i < corridas.length; i++) {
    const c = corridas[i];
    const cDe = Number(c.de);
    const cA = Number(c.a);
    if (!Number.isFinite(cDe) || !Number.isFinite(cA) || cA <= cDe) continue;
    if (Math.abs(d - cA) <= eps) {
      closing = { corrida: c, index: i };
    }
    if (!opening && Math.abs(d - cDe) <= eps) {
      opening = { corrida: c, index: i };
    }
  }

  return { closing, opening };
}

export function suggestNextEstDepth<T extends EstCorridaLike>(
  corridas: readonly T[],
  existingDiscs: readonly { profundidad?: unknown }[]
): number | '' {
  const used = new Set<string>();
  let lastValidDepth: number | null = null;
  for (const row of existingDiscs) {
    const raw = row?.profundidad;
    if (raw === undefined || raw === null || String(raw).trim() === '') continue;
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0) {
      const r = roundHalfUpEst(num, 2);
      used.add(r.toFixed(2));
      lastValidDepth = r;
    }
  }

  if (lastValidDepth === null) {
    if (corridas.length === 0) return '';
    const firstDe = roundHalfUpEst(Number(corridas[0].de), 2);
    if (!Number.isFinite(firstDe)) return '';
    return used.has(firstDe.toFixed(2)) ? '' : firstDe;
  }

  const maxA = corridas.reduce((acc, c) => {
    const aNum = Number(c.a);
    return Number.isFinite(aNum) && aNum > acc ? aNum : acc;
  }, -Infinity);
  const limit = Number.isFinite(maxA) && maxA > 0 ? roundHalfUpEst(maxA, 2) : 999.99;

  let candidate = roundHalfUpEst(lastValidDepth + 0.1, 2);
  for (let iter = 0; iter < 250 && candidate <= limit + 1e-6; iter++) {
    if (corridas.length > 0) {
      const match = findMatchingLggRunByDepth(candidate, [...corridas]);
      if (!match) {
        const nextRun = corridas.find((c) => {
          const cDe = Number(c.de);
          const cA = Number(c.a);
          return Number.isFinite(cDe) && Number.isFinite(cA) && cA > cDe && cDe > candidate - 1e-6;
        });
        if (!nextRun) break;
        candidate = roundHalfUpEst(Number(nextRun.de), 2);
      }
    }
    if (!used.has(candidate.toFixed(2))) {
      return candidate;
    }
    candidate = roundHalfUpEst(candidate + 0.1, 2);
  }

  return '';
}

export function applyRunAssignmentToRow<T extends Record<string, any>>(
  row: T,
  targetRun: EstCorridaLike,
  prevRun?: EstCorridaLike | null
): T {
  const prevL1 = prevRun ? String(prevRun.lito1 ?? '').trim().toUpperCase() : '';
  const prevL2 = prevRun ? String(prevRun.lito2 ?? '').trim().toUpperCase() : '';
  const prevL3 = prevRun ? String(prevRun.lito3 ?? '').trim().toUpperCase() : '';
  const curL1 = String(row.lito1 ?? row.litologia ?? '').trim().toUpperCase();
  const curL2 = String(row.lito2 ?? '').trim().toUpperCase();
  const curL3 = String(row.lito3 ?? '').trim().toUpperCase();

  const customLitos =
    Boolean(prevRun) &&
    ((Boolean(curL1) && curL1 !== prevL1) ||
      (Boolean(curL2) && curL2 !== prevL2) ||
      (Boolean(curL3) && curL3 !== prevL3));

  const prevRes = prevRun ? normalizeEstStrengthOrKeep(prevRun.resistencia) : '';
  const curDureza = normalizeEstStrengthOrKeep(row.dureza_pared);
  const customDureza = Boolean(prevRun) && Boolean(curDureza) && curDureza !== prevRes;

  return applyMatchedRunToRow(row, targetRun, {
    preserveExistingLitos: customLitos,
    preserveExistingDureza: customDureza,
  });
}

export function parseEstProfundidadManualInput(raw: any): {
  accept: boolean;
  value: number | '';
} {
  if (raw === undefined || raw === null) {
    return { accept: true, value: '' };
  }
  const str = String(raw).trim();
  if (str === '') {
    return { accept: true, value: '' };
  }
  const num = Number(str);
  if (!Number.isFinite(num)) {
    return { accept: false, value: '' };
  }
  if (num === -1) {
    return { accept: true, value: -1 };
  }
  if (num < 0 || num > 999.99) {
    return { accept: false, value: '' };
  }
  return { accept: true, value: roundHalfUpEst(num, 2) };
}

function applyMatchedRunToRow<T extends Record<string, any>>(
  row: T,
  match: EstCorridaLike,
  options?: { preserveExistingDureza?: boolean; preserveExistingLitos?: boolean }
): T {
  const inheritedL1 = String(match.lito1 ?? '').trim().toUpperCase();
  const inheritedL2 = String(match.lito2 ?? '').trim().toUpperCase();
  const inheritedL3 = String(match.lito3 ?? '').trim().toUpperCase();
  const preserveLitos = options?.preserveExistingLitos ?? false;

  const existingL1 = String(row.lito1 ?? row.litologia ?? '').trim().toUpperCase();
  const existingL2 = String(row.lito2 ?? '').trim().toUpperCase();
  const existingL3 = String(row.lito3 ?? '').trim().toUpperCase();

  const lito1 = preserveLitos && existingL1 ? existingL1 : inheritedL1;
  const lito2 = preserveLitos && existingL2 ? existingL2 : inheritedL2;
  const lito3 = preserveLitos && existingL3 ? existingL3 : inheritedL3;

  const inheritedDureza = normalizeEstStrengthOrKeep(match.resistencia);
  const preserveExistingDureza = options?.preserveExistingDureza ?? false;
  const dureza =
    preserveExistingDureza && !isBlankValue(row.dureza_pared)
      ? row.dureza_pared
      : inheritedDureza;
  const deNum = Number(match.de);
  const aNum = Number(match.a);
  return {
    ...row,
    de: Number.isFinite(deNum) ? roundHalfUpEst(deNum, 2) : '',
    a: Number.isFinite(aNum) ? roundHalfUpEst(aNum, 2) : '',
    corrida: match.corrida ?? '',
    litologia: lito1,
    lito1,
    lito2,
    lito3,
    dureza_pared: dureza,
  };
}

export function applyEstLithoCascadeOnRow<T extends Record<string, any>>(
  row: T,
  field: 'lito1' | 'lito2' | 'lito3',
  value: unknown,
  proyecto?: string | null
): T {
  const cleanVal = String(value ?? '').trim().toUpperCase();
  const next: Record<string, any> = { ...row, [field]: cleanVal };

  if (field === 'lito1') {
    next.litologia = cleanVal;
    if (cleanVal && cleanVal !== '-1') {
      const { lito2Options } = getProjectLithologyOptions(proyecto, cleanVal);
      const curL2 = String(next.lito2 ?? '').trim().toUpperCase();
      if (!lito2Options.includes(curL2)) {
        next.lito2 = lito2Options.length === 1 ? lito2Options[0] : '';
      }
      const { lito3Options } = getProjectLithologyOptions(proyecto, cleanVal, next.lito2);
      const curL3 = String(next.lito3 ?? '').trim().toUpperCase();
      if (!lito3Options.includes(curL3)) {
        next.lito3 = lito3Options.length === 1 ? lito3Options[0] : '';
      }
    }
  } else if (field === 'lito2') {
    const curL1 = String(next.lito1 ?? '').trim().toUpperCase();
    if (curL1 && curL1 !== '-1' && cleanVal && cleanVal !== '-1') {
      const { lito3Options } = getProjectLithologyOptions(proyecto, curL1, cleanVal);
      const curL3 = String(next.lito3 ?? '').trim().toUpperCase();
      if (!lito3Options.includes(curL3)) {
        next.lito3 = lito3Options.length === 1 ? lito3Options[0] : '';
      }
    }
  }

  return next as T;
}

function clearLinkedRunFields<T extends Record<string, any>>(row: T): T {
  return {
    ...row,
    de: '',
    a: '',
    corrida: '',
    litologia: '',
    lito1: '',
    lito2: '',
    lito3: '',
    dureza_pared: '',
  };
}

function hasValidLinkedInterval(row: Record<string, any>): boolean {
  const de = Number(row.de);
  const a = Number(row.a);
  return (
    !isBlankValue(row.de) &&
    !isBlankValue(row.a) &&
    Number.isFinite(de) &&
    Number.isFinite(a) &&
    de >= 0 &&
    a > de
  );
}

/**
 * Sincroniza los campos heredados de LGG al editar `profundidad` en UI (`§2 de.LIM.1`, `§4 TC.profundidad.016/017`).
 * - Si `prof >= 0` coincide con `[de, a)` (o cierre exacto `a`): copia `de`, `a`, `corrida`, `lito1..3`, `dureza_pared`.
 * - Si `prof >= 0` queda huérfano: limpia `de`, `a`, `corrida`, `lito1..3`, `dureza_pared` sin inventar `0.00`.
 * - Si cambia a `-1` en una fila ya vinculada: conserva el tramo y herencia actuales.
 */
export function syncStructuralRowOnDepthChange<T extends Record<string, any>>(
  row: T,
  rawValue: any,
  corridas: EstCorridaLike[]
): T {
  const parsed = parseEstProfundidadManualInput(rawValue);
  if (!parsed.accept) {
    return row;
  }
  if (parsed.value === '') {
    return clearLinkedRunFields({ ...row, profundidad: '' });
  }
  if (parsed.value === -1) {
    if (hasValidLinkedInterval(row)) {
      const exactMatch = matchCorridaExactInterval(row.de, row.a, corridas);
      return exactMatch
        ? applyMatchedRunToRow({ ...row, profundidad: -1 }, exactMatch)
        : { ...row, profundidad: -1 };
    }
    return clearLinkedRunFields({ ...row, profundidad: -1 });
  }

  const match = findMatchingLggRunByDepth(parsed.value, corridas);
  if (match) {
    return applyMatchedRunToRow({ ...row, profundidad: parsed.value }, match);
  }
  return clearLinkedRunFields({ ...row, profundidad: parsed.value });
}

/**
 * Sincroniza discontinuidades cuando cambian corridas LGG o al hidratar desde BD/borrador.
 * Respeta el límite semiabierto `[de, a)` y conserva filas vinculadas con `profundidad = -1`.
 */
export function syncStructuralRowsWithCorridas<T extends Record<string, any>>(
  discs: T[],
  corridas: EstCorridaLike[],
  options?: { clearOrphans?: boolean; preserveExistingDureza?: boolean; preserveExistingLitos?: boolean }
): T[] {
  const clearOrphans = options?.clearOrphans ?? false;
  const matchOpts = {
    preserveExistingDureza: options?.preserveExistingDureza ?? false,
    preserveExistingLitos: options?.preserveExistingLitos ?? false,
  };
  return discs.map((disc) => {
    const exactMatch = matchCorridaExactInterval(disc.de, disc.a, corridas);
    if (isNoDataValue(disc.profundidad)) {
      return exactMatch ? applyMatchedRunToRow(disc, exactMatch, matchOpts) : disc;
    }
    const depth = Number(disc.profundidad);
    if (!isBlankValue(disc.profundidad) && Number.isFinite(depth) && depth >= 0) {
      if (exactMatch) {
        const exDe = Number(exactMatch.de);
        const exA = Number(exactMatch.a);
        const dRound = roundHalfUpEst(depth, 2);
        if (
          Number.isFinite(exDe) &&
          Number.isFinite(exA) &&
          dRound >= exDe - 1e-6 &&
          dRound <= exA + 1e-6
        ) {
          return applyMatchedRunToRow(disc, exactMatch, matchOpts);
        }
      }
      const match = findMatchingLggRunByDepth(depth, corridas);
      if (match) {
        return applyMatchedRunToRow(disc, match, matchOpts);
      }
      return clearOrphans ? clearLinkedRunFields(disc) : disc;
    }
    return disc;
  });
}
