import { LOGUEO_POLICY } from '../../utils/generated/logueoPolicy.generated';
import { matchCorridaExactInterval } from '../../utils/excelImportNormalizer';

export interface EstCorridaLike {
  corrida: number;
  de: number | string;
  a: number | string;
  lito1: string;
  lito2?: string;
  lito3?: string;
  resistencia?: string;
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
  options?: { preserveExistingDureza?: boolean }
): T {
  const lito1 = String(match.lito1 ?? '').trim().toUpperCase();
  const lito2 = String(match.lito2 ?? '').trim().toUpperCase();
  const lito3 = String(match.lito3 ?? '').trim().toUpperCase();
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
  options?: { clearOrphans?: boolean; preserveExistingDureza?: boolean }
): T[] {
  const clearOrphans = options?.clearOrphans ?? false;
  const matchOpts = { preserveExistingDureza: options?.preserveExistingDureza ?? false };
  return discs.map((disc) => {
    const exactMatch = matchCorridaExactInterval(disc.de, disc.a, corridas);
    if (isNoDataValue(disc.profundidad)) {
      return exactMatch ? applyMatchedRunToRow(disc, exactMatch, matchOpts) : disc;
    }
    const depth = Number(disc.profundidad);
    if (!isBlankValue(disc.profundidad) && Number.isFinite(depth) && depth >= 0) {
      const match = findMatchingLggRunByDepth(depth, corridas);
      if (match) {
        return applyMatchedRunToRow(disc, match, matchOpts);
      }
      return clearOrphans ? clearLinkedRunFields(disc) : disc;
    }
    return disc;
  });
}
