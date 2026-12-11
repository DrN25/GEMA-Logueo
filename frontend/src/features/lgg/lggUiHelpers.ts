import { LOGUEO_POLICY } from '../../utils/generated/logueoPolicy.generated';
import { parseScalarState, roundHalfUp } from '../../utils/numericCell';

export type StrictProjectKey = 'ferrobamba' | 'chalcobamba';

export interface LithologyCombo {
  grupo: string;
  lito1: string;
  lito2: string;
  lito3: string;
  k: number;
}

const FRAC_FIELDS = ['frac_nat', 'frac_buz30', 'frac_buz60', 'frac_buz90'] as const;

export function resolveStrictProjectKeyFE(proyecto?: string | null): StrictProjectKey | null {
  const norm = String(proyecto ?? '').trim().toLowerCase();
  if (!norm) return null;
  for (const key of Object.keys(LOGUEO_POLICY.projects) as StrictProjectKey[]) {
    const cfg = LOGUEO_POLICY.projects[key];
    if (key === norm || cfg.label.toLowerCase() === norm) return key;
    if (cfg.aliases.some((alias) => alias.toLowerCase() === norm)) return key;
  }
  return null;
}

export function getProjectCombinations(proyecto?: string | null): readonly LithologyCombo[] {
  const strictKey = resolveStrictProjectKeyFE(proyecto);
  if (strictKey) {
    return LOGUEO_POLICY.projects[strictKey].combinations;
  }
  const combined: LithologyCombo[] = [];
  for (const key of Object.keys(LOGUEO_POLICY.projects) as StrictProjectKey[]) {
    combined.push(...LOGUEO_POLICY.projects[key].combinations);
  }
  return combined;
}

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values.filter((v) => v !== ''))).sort();
}

export function getProjectLithologyOptions(
  proyecto?: string | null,
  currentLito1?: unknown,
  currentLito2?: unknown
): { lito1Options: string[]; lito2Options: string[]; lito3Options: string[] } {
  const combos = getProjectCombinations(proyecto);
  const lito1Options = uniqueSorted(combos.map((c) => c.lito1));

  const l1 = String(currentLito1 ?? '').trim().toUpperCase();
  const l1Matches = l1 && l1 !== '-1' ? combos.filter((c) => c.lito1 === l1) : [];
  const lito2Options = uniqueSorted((l1Matches.length > 0 ? l1Matches : combos).map((c) => c.lito2));

  const l2 = String(currentLito2 ?? '').trim().toUpperCase();
  const l2Pool = l1Matches.length > 0 ? l1Matches : combos;
  const l2Matches = l2 && l2 !== '-1' ? l2Pool.filter((c) => c.lito2 === l2) : [];
  const lito3Options = uniqueSorted((l2Matches.length > 0 ? l2Matches : l2Pool).map((c) => c.lito3));

  return { lito1Options, lito2Options, lito3Options };
}

export function resolveLithologyDerived(
  lito1: unknown,
  lito2: unknown,
  lito3: unknown,
  proyecto?: string | null
): { grupo: string; factorK: number | null; factorKDisplay: string } {
  const l1 = String(lito1 ?? '').trim().toUpperCase();
  const l2 = String(lito2 ?? '').trim().toUpperCase();
  const l3 = String(lito3 ?? '').trim().toUpperCase();
  if (!l1 || !l2 || !l3 || l1 === '-1' || l2 === '-1' || l3 === '-1') {
    return { grupo: '—', factorK: null, factorKDisplay: '—' };
  }
  const combos = getProjectCombinations(proyecto);
  const match = combos.find((c) => c.lito1 === l1 && c.lito2 === l2 && c.lito3 === l3);
  if (!match) {
    return { grupo: '—', factorK: null, factorKDisplay: '—' };
  }
  return {
    grupo: match.grupo,
    factorK: match.k,
    factorKDisplay: match.k === -1 ? 'S/D (-1)' : String(match.k),
  };
}

/** SSOT frf.CAL.1: -1 -> -1, 0 -> 0, >0 -> floor(lrf_cm / 5) + 1, empty/invalid -> '' */
export function computeFrfFromLrf(lrf: unknown): number | '' {
  const state = parseScalarState(lrf);
  if (state.status === 'NO_DATA') return -1;
  if (state.status !== 'VALID' || state.value === null || state.value < 0) return '';
  if (state.value === 0) return 0;
  const lrfCm = roundHalfUp(state.value * 100, 0);
  return Math.floor(lrfCm / 5) + 1;
}

/** SSOT de.TRN.1: copy previous row's `a` only when valid numeric >= 0, else leave empty (''). */
export function resolveNextRunDe(prevRow?: { a?: unknown } | null): number | '' {
  if (!prevRow) return 0;
  const state = parseScalarState(prevRow.a);
  if (state.status === 'VALID' && state.value !== null && state.value >= 0) {
    return roundHalfUp(state.value, 2);
  }
  return '';
}

export function applyLggCascadeOnCellChange<T extends Record<string, any>>(
  rows: T[],
  index: number,
  field: string,
  value: any,
  proyecto?: string | null
): T[] {
  return rows.map((row, idx) => {
    if (idx !== index) return row;
    const next: Record<string, any> = { ...row, [field]: value };

    if (field === 'lrf_m') {
      next.frf = computeFrfFromLrf(value);
    }

    if (field === 'tipo_est1' && String(value).trim().toUpperCase() === 'SE') {
      next.tipo_est1 = 'SE';
      for (const fk of FRAC_FIELDS) {
        if (parseScalarState(next[fk]).status === 'NO_DATA') {
          next[fk] = 0;
        }
      }
    }

    if (field === 'lito1') {
      const upperL1 = String(value ?? '').trim().toUpperCase();
      next.lito1 = upperL1;
      if (upperL1 && upperL1 !== '-1') {
        const { lito2Options } = getProjectLithologyOptions(proyecto, upperL1);
        const curL2 = String(next.lito2 ?? '').trim().toUpperCase();
        if (!lito2Options.includes(curL2)) {
          next.lito2 = lito2Options.length === 1 ? lito2Options[0] : '';
        }
        const { lito3Options } = getProjectLithologyOptions(proyecto, upperL1, next.lito2);
        const curL3 = String(next.lito3 ?? '').trim().toUpperCase();
        if (!lito3Options.includes(curL3)) {
          next.lito3 = lito3Options.length === 1 ? lito3Options[0] : '';
        }
      }
    } else if (field === 'lito2') {
      const upperL2 = String(value ?? '').trim().toUpperCase();
      next.lito2 = upperL2;
      const curL1 = String(next.lito1 ?? '').trim().toUpperCase();
      if (curL1 && curL1 !== '-1' && upperL2 && upperL2 !== '-1') {
        const { lito3Options } = getProjectLithologyOptions(proyecto, curL1, upperL2);
        const curL3 = String(next.lito3 ?? '').trim().toUpperCase();
        if (!lito3Options.includes(curL3)) {
          next.lito3 = lito3Options.length === 1 ? lito3Options[0] : '';
        }
      }
    }

    return next as T;
  });
}

export const SSOT_TIPO_EST1_OPTIONS: string[] = [
  ...Object.keys(LOGUEO_POLICY.catalogs.structures),
  '-1',
];

const EXCLUDED_EST2 = new Set<string>(LOGUEO_POLICY.catalogs.structure_secondary_excluded);
export const SSOT_TIPO_EST2_OPTIONS: string[] = [
  ...Object.keys(LOGUEO_POLICY.catalogs.structures).filter((k) => !EXCLUDED_EST2.has(k)),
  '-1',
];

export const SSOT_RELLENO1_OPTIONS: string[] = [
  ...Object.keys(LOGUEO_POLICY.catalogs.filling),
  '-1',
];

const EXCLUDED_REL2 = new Set<string>(LOGUEO_POLICY.catalogs.filling_secondary_excluded);
export const SSOT_RELLENO2_OPTIONS: string[] = [
  ...Object.keys(LOGUEO_POLICY.catalogs.filling).filter((k) => !EXCLUDED_REL2.has(k)),
  '-1',
];

export const SSOT_RESISTENCIA_OPTIONS: string[] = [
  ...Object.keys(LOGUEO_POLICY.catalogs.strengths),
  '-1',
];

export const SSOT_INTEMPERISMO_OPTIONS: string[] = [
  ...Object.keys(LOGUEO_POLICY.catalogs.weathering),
  '-1',
];

export const SSOT_AGUA_OPTIONS: string[] = [
  ...Object.keys(LOGUEO_POLICY.catalogs.water),
  '-1',
];

export function asNonNegativeNum(raw: unknown): number | null {
  const st = parseScalarState(raw);
  if (st.status !== 'VALID' || st.value === null || st.value < 0) return null;
  return st.value;
}

export function formatCodeDisplay(raw: unknown): { text: string; isNoData: boolean; isEmpty: boolean } {
  const str = String(raw ?? '').trim();
  if (str === '') return { text: '—', isNoData: false, isEmpty: true };
  if (str === '-1' || str === '-1.0' || str === '-1.00') return { text: 'S/D (-1)', isNoData: true, isEmpty: false };
  return { text: str, isNoData: false, isEmpty: false };
}
