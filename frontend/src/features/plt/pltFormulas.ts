import type { EnsayoPlt } from '../../types/taladro';
import { NOMINAL_DIAMETERS } from '../../utils/catalogData';
import { getFieldSpec, roundHalfUp } from '../../utils/numericCell';
import { resolveLithologyDerived } from '../lgg/lggUiHelpers';
import { ISRM_PALETTE, UNIFIED_ISRM_PALETTE, type UnifiedIsrmPaletteEntry } from '../../utils/isrmPalette';

export { ISRM_PALETTE, UNIFIED_ISRM_PALETTE, type UnifiedIsrmPaletteEntry as IsrmPaletteStyle };

export interface PltFieldLimits {
  intDigits: number;
  decDigits: number;
  min?: number;
  max?: number;
}

const FALLBACK_LIMITS: Record<string, PltFieldLimits> = {
  corrida_desde: { intDigits: 4, decDigits: 3, min: 0, max: 9999.999 },
  corrida_hasta: { intDigits: 4, decDigits: 3, min: 0, max: 9999.999 },
  from_m: { intDigits: 4, decDigits: 3, min: 0, max: 9999.999 },
  to_m: { intDigits: 4, decDigits: 3, min: 0, max: 9999.999 },
  este_m: { intDigits: 6, decDigits: 4, min: 0 },
  norte_m: { intDigits: 7, decDigits: 4, min: 0 },
  elevacion_msnm: { intDigits: 6, decDigits: 2, min: 0 },
  d_mm: { intDigits: 3, decDigits: 2, min: 0.01, max: 999.99 },
  p_instr_kn: { intDigits: 4, decDigits: 4, min: 0.0001, max: 9999.9999 },
  factor_k: { intDigits: 2, decDigits: 2, min: 5, max: 30 },
};

export function getPltFieldLimits(field: string): PltFieldLimits {
  const spec = getFieldSpec('plt', field);
  if (spec) {
    return {
      intDigits: spec.int_digits ?? 4,
      decDigits: spec.decimals ?? 2,
      min: spec.min ?? undefined,
      max: spec.max ?? undefined,
    };
  }
  return FALLBACK_LIMITS[field] || { intDigits: 5, decDigits: 2 };
}

export function sanitizePltDecimal(
  raw: string,
  intDigits: number,
  decDigits: number
): string {
  const cleaned = String(raw || '')
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '');
  if (!cleaned) return '';

  const firstDot = cleaned.indexOf('.');
  if (firstDot === -1) {
    return cleaned.slice(0, intDigits);
  }

  const intPart = cleaned.slice(0, firstDot).slice(0, intDigits) || '0';
  const decPart = cleaned
    .slice(firstDot + 1)
    .replace(/\./g, '')
    .slice(0, decDigits);

  return decDigits > 0 ? `${intPart}.${decPart}` : intPart;
}

export const PLT_TEST_TYPE_OPTIONS = [
  { code: 'D', label: 'D · Diametral' },
  { code: 'A', label: 'A · Axial' },
  { code: 'B', label: 'B · Bloque' },
  { code: 'I', label: 'I · Irregular' },
] as const;

export const PLT_DIAMETER_OPTIONS = ['BQ', 'NQ', 'HQ', 'HQ3', 'NQ3', 'PQ', 'PQ3'] as const;

export const PLT_ROTURE_OPTIONS = [
  { code: 'M', label: 'M · Matriz', tone: 'emerald' as const },
  { code: 'E', label: 'E · Estructura', tone: 'amber' as const },
  { code: 'C', label: 'C · Combinada', tone: 'sky' as const },
] as const;

export const PLT_DIRECTION_OPTIONS = [
  { code: 'Pa', label: 'Pa · Paralela' },
  { code: 'Pe', label: 'Pe · Perpendicular' },
  { code: 'NA', label: 'NA · No aplica' },
  { code: 'I', label: 'I · Inclinada' },
] as const;

export interface IsrmEntry {
  indice: string;
  denominacion: string;
  rango: string;
}

export const ISRM_TABLE: IsrmEntry[] = [
  { indice: 'Suelo', denominacion: 'Suelo muy blando a duro', rango: '≤ 0.25 MPa' },
  { indice: 'R0', denominacion: 'Extremadamente débil', rango: '0.25 – 1 MPa' },
  { indice: 'R1', denominacion: 'Muy débil', rango: '1 – 5 MPa' },
  { indice: 'R2', denominacion: 'Débil', rango: '5 – 25 MPa' },
  { indice: 'R3', denominacion: 'Moderadamente resistente', rango: '25 – 50 MPa' },
  { indice: 'R4', denominacion: 'Resistente', rango: '50 – 100 MPa' },
  { indice: 'R5', denominacion: 'Muy resistente', rango: '100 – 250 MPa' },
  { indice: 'R6', denominacion: 'Extremadamente resistente', rango: '> 250 MPa' },
];

export function resolveIsrmIndex(ucs: number): string {
  if (ucs <= 0.25) return 'Suelo';
  if (ucs <= 1.0) return 'R0';
  if (ucs <= 5.0) return 'R1';
  if (ucs <= 25.0) return 'R2';
  if (ucs <= 50.0) return 'R3';
  if (ucs <= 100.0) return 'R4';
  if (ucs <= 250.0) return 'R5';
  return 'R6';
}

export function getIsrmDenom(code?: string | null): string {
  const c = String(code || '').trim().toUpperCase();
  if (!c) return '';
  if (c === 'SUELO') return 'Suelo muy blando a duro';
  return ISRM_TABLE.find((x) => x.indice.toUpperCase() === c)?.denominacion || '';
}

export function safePositiveNum(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim().replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

export function safeNumOrNull(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim().replace(',', '.'));
  if (!Number.isFinite(n) || n === -1) return null;
  return n;
}

export function parseNextSampleNumber(rows: Pick<EnsayoPlt, 'nro_muestra'>[]): string {
  let maxNum = 0;
  for (const r of rows) {
    const raw = String(r?.nro_muestra || '').trim().toUpperCase();
    const m = /^M(\d+)$/.exec(raw);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  const next = maxNum > 0 ? maxNum + 1 : rows.length + 1;
  return `M${String(next).padStart(2, '0')}`;
}

export function formatSampleCode(taladro?: string | null, nroMuestra?: string | null): string {
  const t = String(taladro || '').trim();
  const m = String(nroMuestra || '').trim();
  if (t && m) return `${t}-${m}`;
  return m || t || 'SIN-CÓDIGO';
}

export function normalizePltFecha(raw?: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  return m ? m[1] : s;
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isPltSpecimenBlank(row: Partial<EnsayoPlt> | null | undefined): boolean {
  if (!row) return true;
  return (
    safeNumOrNull(row.d_mm) === null &&
    safeNumOrNull(row.p_instr_kn) === null &&
    safeNumOrNull(row.from_m) === null &&
    safeNumOrNull(row.to_m) === null &&
    !String(row.tipo_rotura_code || '').trim() &&
    !String(row.direccion_rotura_code || '').trim() &&
    !String(row.observaciones || '').trim()
  );
}

export function getRotureBadgeStyle(code?: string | null): {
  code: string;
  label: string;
  cls: string;
} {
  const up = String(code || '').trim().toUpperCase();
  if (up === 'M') {
    return {
      code: 'M',
      label: 'Matriz',
      cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    };
  }
  if (up === 'E') {
    return {
      code: 'E',
      label: 'Estructura',
      cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40',
    };
  }
  if (up === 'C') {
    return {
      code: 'C',
      label: 'Combinada',
      cls: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/40',
    };
  }
  return {
    code: '—',
    label: 'Sin rotura',
    cls: 'bg-slate-200/70 text-slate-500 border-slate-300 dark:bg-navy-900 dark:text-slate-400 dark:border-navy-700',
  };
}

export function getDirectionBadgeStyle(code?: string | null): {
  code: string;
  cls: string;
} {
  const raw = String(code || '').trim();
  const up = raw.toUpperCase();
  if (!raw) {
    return {
      code: '—',
      cls: 'bg-slate-200/70 text-slate-500 border-slate-300 dark:bg-navy-900 dark:text-slate-400 dark:border-navy-700',
    };
  }
  if (up === 'PA' || up === 'PE') {
    return {
      code: up === 'PA' ? 'Pa' : 'Pe',
      cls: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-500/40',
    };
  }
  if (up === 'NA') {
    return {
      code: 'NA',
      cls: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/40',
    };
  }
  return {
    code: raw,
    cls: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-500/40',
  };
}

export function getPltMaxDrillDepth(corridas: any[] = [], collar?: any): number | null {
  let maxDepth: number | null = null;
  const eoh = safePositiveNum(collar?.prof_final_eoh);
  if (eoh !== null) {
    maxDepth = eoh;
  }
  if (Array.isArray(corridas)) {
    for (const c of corridas) {
      const cA = safePositiveNum(c?.a);
      if (cA !== null && (maxDepth === null || cA > maxDepth)) {
        maxDepth = cA;
      }
    }
  }
  return maxDepth !== null ? roundHalfUp(maxDepth, 3) : null;
}

export interface PltMatchedCorridaResult {
  status: 'EMPTY' | 'EXACT' | 'PARTIAL' | 'ORPHAN';
  corrida: any | null;
  index: number;
}

export function resolveMatchedLggCorridaForPlt(
  fromM: unknown,
  toM: unknown,
  corridas: any[] = []
): PltMatchedCorridaResult {
  const frm = safeNumOrNull(fromM);
  const to = safeNumOrNull(toM);
  if (frm === null || to === null) {
    return { status: 'EMPTY', corrida: null, index: -1 };
  }
  if (!Array.isArray(corridas) || corridas.length === 0) {
    return { status: 'ORPHAN', corrida: null, index: -1 };
  }

  const exactIdx = corridas.findIndex((c) => {
    const cDe = safeNumOrNull(c?.de);
    const cA = safeNumOrNull(c?.a);
    return cDe !== null && cA !== null && cDe <= frm + 1e-4 && to <= cA + 1e-4;
  });
  if (exactIdx >= 0) {
    return { status: 'EXACT', corrida: corridas[exactIdx], index: exactIdx };
  }

  const partialIdx = corridas.findIndex((c) => {
    const cDe = safeNumOrNull(c?.de);
    const cA = safeNumOrNull(c?.a);
    return cDe !== null && cA !== null && cDe <= to + 1e-4 && cA >= frm - 1e-4;
  });
  if (partialIdx >= 0) {
    return { status: 'PARTIAL', corrida: corridas[partialIdx], index: partialIdx };
  }

  return { status: 'ORPHAN', corrida: null, index: -1 };
}

export interface ApplyPltFormulasOptions {
  syncNominalFromDiameter?: boolean;
  syncDiameterFromNominal?: boolean;
  autoLinkCorrida?: boolean;
  recomputeLithology?: boolean;
  /** Campos editados explícitamente: evita recalcular o truncar otras columnas derivadas de BD. */
  changedKeys?: string[];
}

export function applyPltRowFormulas(
  rawRow: EnsayoPlt,
  corridas: any[] = [],
  proyecto?: string | null,
  options: ApplyPltFormulasOptions = {}
): EnsayoPlt {
  const row: any = { ...rawRow };
  const touches = options.changedKeys ? new Set(options.changedKeys) : null;
  const isUnscoped = touches === null;
  const touched = (...keys: string[]) => (touches ? keys.some((k) => touches.has(k)) : false);

  if (options.syncDiameterFromNominal) {
    const nom = String(row.diametro_taladro_nominacion || '').trim().toUpperCase();
    const nomMm = NOMINAL_DIAMETERS[nom];
    if (nomMm) row.d_mm = nomMm;
  } else if (options.syncNominalFromDiameter) {
    const dVal = safePositiveNum(row.d_mm);
    if (dVal !== null) {
      const closest = Object.entries(NOMINAL_DIAMETERS).find(
        ([_, mm]) => Math.abs(mm - dVal) < 0.25
      );
      if (closest) row.diametro_taladro_nominacion = closest[0];
    }
  }

  const from = safeNumOrNull(row.from_m);
  const to = safeNumOrNull(row.to_m);
  let litoChangedByCorrida = false;

  if (options.autoLinkCorrida) {
    if (from !== null && to !== null) {
      const matchedRes = resolveMatchedLggCorridaForPlt(from, to, corridas);
      if (matchedRes.status === 'EXACT' && matchedRes.corrida) {
        const match = matchedRes.corrida;
        row.corrida_desde = match.de;
        row.corrida_hasta = match.a;
        const runL1 = String(match.lito1 ?? '').trim().toUpperCase();
        const runL2 = String(match.lito2 ?? '').trim().toUpperCase();
        const runL3 = String(match.lito3 ?? '').trim().toUpperCase();
        if (runL1 && runL1 !== '-1') {
          row.litologia_1 = runL1;
          row.litologia_2 = runL2 && runL2 !== '-1' ? runL2 : '';
          row.litologia_3 = runL3 && runL3 !== '-1' ? runL3 : '';
          litoChangedByCorrida = true;
        }
      } else {
        row.corrida_desde = '' as any;
        row.corrida_hasta = '' as any;
      }
    }
  }

  const cDesde = safeNumOrNull(row.corrida_desde);
  const cHasta = safeNumOrNull(row.corrida_hasta);

  const shouldUpdateSampleLen =
    touched('from_m', 'to_m') ||
    (isUnscoped && safeNumOrNull(row.long_de_muestra_mm) === null);
  if (shouldUpdateSampleLen) {
    if (from !== null && to !== null) {
      row.long_de_muestra_mm = roundHalfUp((to - from) * 1000, 1);
    } else {
      row.long_de_muestra_mm = '';
    }
  }

  const shouldUpdateCorrLen =
    touched('corrida_desde', 'corrida_hasta') ||
    Boolean(options.autoLinkCorrida) ||
    (isUnscoped && safeNumOrNull(row.long_de_corrida_m) === null);
  if (shouldUpdateCorrLen) {
    if (cDesde !== null && cHasta !== null) {
      row.long_de_corrida_m = roundHalfUp(cHasta - cDesde, 3);
    } else {
      row.long_de_corrida_m = '';
    }
  }

  const shouldUpdateVerifCorr =
    touched('from_m', 'to_m', 'corrida_desde', 'corrida_hasta') ||
    Boolean(options.autoLinkCorrida) ||
    (isUnscoped && !String(row.verif_corrida || '').trim());
  if (shouldUpdateVerifCorr) {
    if (from !== null && to !== null && cDesde !== null && cHasta !== null) {
      row.verif_corrida =
        cDesde <= from + 1e-4 && from <= to + 1e-4 && to <= cHasta + 1e-4 ? 'OK' : 'Error';
    } else {
      row.verif_corrida = '';
    }
  }

  // Derivación estricta por proyecto (SSOT): nunca cae en 10.0 falso
  const l1 = String(row.litologia_1 || '').trim().toUpperCase();
  const l2 = String(row.litologia_2 || '').trim().toUpperCase();
  const l3 = String(row.litologia_3 || '').trim().toUpperCase();

  const shouldRecomputeLito = Boolean(options.recomputeLithology) || litoChangedByCorrida;
  if (shouldRecomputeLito) {
    if (l1 && l1 !== '-1') {
      const derived = resolveLithologyDerived(l1, l2, l3, proyecto);
      row.tipo_litologico = derived.grupo || '';
      row.factor_k = derived.factorK !== null ? derived.factorK : ('' as any);
    } else {
      row.tipo_litologico = '';
      row.factor_k = '' as any;
    }
  }

  const dVal = safePositiveNum(row.d_mm);
  const pVal = safePositiveNum(row.p_instr_kn);
  const longMuestra = safePositiveNum(row.long_de_muestra_mm);
  const dChanged = touched('d_mm') || Boolean(options.syncDiameterFromNominal);
  const pChanged = touched('p_instr_kn');
  const kChanged = touched('factor_k') || shouldRecomputeLito;

  // Regla ASTM / SQL Server: longitud de muestra >= diámetro D
  const shouldUpdateVerifLong =
    touched('from_m', 'to_m') ||
    dChanged ||
    (isUnscoped && !String(row.verif_de_longitud || '').trim());
  if (shouldUpdateVerifLong) {
    if (longMuestra !== null && dVal !== null) {
      row.verif_de_longitud = longMuestra + 1e-6 >= dVal ? 'OK' : 'Error';
    } else {
      row.verif_de_longitud = '';
    }
  }

  const kVal = safePositiveNum(row.factor_k);

  const shouldRecomputeMech =
    dChanged ||
    pChanged ||
    (isUnscoped &&
      dVal !== null &&
      pVal !== null &&
      (safeNumOrNull(row.is_mpa) === null ||
        safeNumOrNull(row.fact_corr) === null ||
        safeNumOrNull(row.is_50_mpa) === null));

  const shouldRecomputeUcs =
    shouldRecomputeMech ||
    kChanged ||
    (isUnscoped &&
      dVal !== null &&
      pVal !== null &&
      kVal !== null &&
      (safeNumOrNull(row.ucs) === null || !String(row.isrm_indice_r || '').trim()));

  if (shouldRecomputeMech) {
    if (dVal !== null && pVal !== null) {
      const isRaw = (pVal * 1000) / (dVal * dVal);
      const factCorrRaw = Math.pow(dVal / 50.0, 0.45);
      const is50Raw = isRaw * factCorrRaw;

      row.is_mpa = roundHalfUp(isRaw, 4);
      row.fact_corr = roundHalfUp(factCorrRaw, 4);
      row.is_50_mpa = roundHalfUp(is50Raw, 4);

      if (kVal !== null) {
        const ucsVal = roundHalfUp(is50Raw * kVal, 3);
        row.ucs = ucsVal;
        row.isrm_indice_r = resolveIsrmIndex(ucsVal);
      } else {
        row.ucs = '' as any;
        row.isrm_indice_r = '';
      }
    } else {
      row.is_mpa = '' as any;
      row.fact_corr = '' as any;
      row.is_50_mpa = '' as any;
      row.ucs = '' as any;
      row.isrm_indice_r = '';
    }
  } else if (shouldRecomputeUcs) {
    const existingIs50 = safePositiveNum(row.is_50_mpa);
    const is50Base =
      dVal !== null && pVal !== null
        ? ((pVal * 1000) / (dVal * dVal)) * Math.pow(dVal / 50.0, 0.45)
        : existingIs50;
    if (is50Base !== null && kVal !== null) {
      const ucsVal = roundHalfUp(is50Base * kVal, 3);
      row.ucs = ucsVal;
      row.isrm_indice_r = resolveIsrmIndex(ucsVal);
    } else {
      row.ucs = '' as any;
      row.isrm_indice_r = '';
    }
  }

  return row as EnsayoPlt;
}
