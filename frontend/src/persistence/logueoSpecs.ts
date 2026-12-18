/**
 * logueoSpecs.ts — Contratos canónicos exhaustivos de campos persistibles en BD para GEMA-Logueo.
 *
 * Garantiza:
 *  - Separación estricta entre dominio Core (Collar + Surveys + Corridas LGG + Discontinuidades EST)
 *    y dominio PLT (Ensayos PLT Regulares).
 *  - 100% de cobertura sobre cada campo que se envía/persiste en SQL Server.
 *  - Una sola fuente de verdad alimenta el hash (cyrb53), el diff modal y el draftStore.
 */
import {
  canonStr,
  computeCanonicalHash,
  diffArraysBySpec,
  diffRecordsBySpec,
  projectRecordBySpec,
  type ArrayDiffSummary,
  type FieldSpec,
  type ScalarFieldChange,
} from './canonical';
import { createDraftStore } from './draftStore';
import type { Corrida, Discontinuidad, EnsayoPlt, Survey, Taladro } from '../types/taladro';

export const logueoDraftStore = createDraftStore('gema_logueo');

export const COLLAR_SPECS: readonly FieldSpec<Taladro>[] = [
  { key: 'name', label: 'Taladro', kind: 'upper' },
  { key: 'proyecto', label: 'Proyecto', kind: 'str' },
  { key: 'geologo', label: 'Geólogo', kind: 'str' },
  { key: 'diametro', label: 'Diámetro', kind: 'str' },
  { key: 'inclinacion', label: 'Inclinación', kind: 'num' },
  { key: 'campana', label: 'Campaña', kind: 'str' },
  { key: 'fecha_registro', label: 'Fecha Registro', kind: 'date' },
  { key: 'collar_este_proyectado', label: 'Este Proyectado', kind: 'num' },
  { key: 'collar_norte_proyectado', label: 'Norte Proyectado', kind: 'num' },
  { key: 'collar_cota_proyectado', label: 'Cota Proyectada', kind: 'num' },
  { key: 'prof_final_eoh_proyectada', label: 'EOH Proyectada', kind: 'num' },
  { key: 'comentarios_proyectado', label: 'Comentarios Proyectado', kind: 'str' },
  { key: 'collar_este', label: 'Collar Este', kind: 'num' },
  { key: 'collar_norte', label: 'Collar Norte', kind: 'num' },
  { key: 'collar_cota', label: 'Collar Cota', kind: 'num' },
  { key: 'prof_final_eoh', label: 'Profundidad Final (EOH)', kind: 'num' },
  { key: 'comentarios', label: 'Comentarios', kind: 'str' },
  { key: 'turno', label: 'Turno', kind: 'upper' },
  { key: 'nivel_freatico', label: 'Nivel Freático', kind: 'num' },
  { key: 'collar_eoh', label: 'Collar EOH', kind: 'num' },
];

export const SURVEY_SPECS: readonly FieldSpec<Survey>[] = [
  { key: 'depth', label: 'Profundidad', kind: 'num' },
  { key: 'dip', label: 'Inclinación (Dip)', kind: 'num' },
  { key: 'azimuth', label: 'Azimut', kind: 'num' },
];

export const CORRIDA_SPECS: readonly FieldSpec<Corrida>[] = [
  { key: 'corrida', label: 'N° Corrida', kind: 'num' },
  { key: 'de', label: 'Desde (m)', kind: 'num' },
  { key: 'a', label: 'Hasta (m)', kind: 'num' },
  { key: 'rec_m', label: 'Rec. (m)', kind: 'num' },
  { key: 'rqd_m', label: 'RQD (m)', kind: 'num' },
  { key: 'lrf_m', label: 'LRF (m)', kind: 'num' },
  { key: 'frf', label: 'FRF', kind: 'num' },
  { key: 'small_frag_m', label: 'Small Frag. (m)', kind: 'num' },
  { key: 'lito1', label: 'Lito 1', kind: 'str' },
  { key: 'lito2', label: 'Lito 2', kind: 'str' },
  { key: 'lito3', label: 'Lito 3', kind: 'str' },
  { key: 'resistencia', label: 'Resistencia', kind: 'str', fallback: '-1' },
  { key: 'orientacion', label: 'Orientación', kind: 'upper' },
  { key: 'offset', label: 'Offset', kind: 'num' },
  { key: 'tipo_est1', label: 'Est. 1', kind: 'str', fallback: '-1' },
  { key: 'tipo_est2', label: 'Est. 2', kind: 'str', fallback: '-1' },
  { key: 'frac_nat', label: 'Frac. Nat.', kind: 'num' },
  { key: 'frac_buz30', label: 'Buz 0-30°', kind: 'num' },
  { key: 'frac_buz60', label: 'Buz 30-60°', kind: 'num' },
  { key: 'frac_buz90', label: 'Buz 60-90°', kind: 'num' },
  { key: 'abertura', label: 'Abertura', kind: 'num' },
  { key: 'rugosidad', label: 'Rugosidad', kind: 'num' },
  { key: 'jrc10', label: 'JRC10', kind: 'num' },
  { key: 'intemperismo', label: 'Intemperismo', kind: 'str', fallback: '-1' },
  { key: 'relleno1', label: 'Relleno 1', kind: 'str', fallback: '-1' },
  { key: 'relleno2', label: 'Relleno 2', kind: 'str', fallback: '-1' },
  { key: 'espesor', label: 'Espesor', kind: 'num' },
  { key: 'agua_obs', label: 'Agua', kind: 'str', fallback: '-1' },
  { key: 'geologo', label: 'Geólogo Corrida', kind: 'str' },
  { key: 'campana', label: 'Campaña Corrida', kind: 'str' },
  { key: 'comentarios', label: 'Comentarios', kind: 'str' },
  { key: 'photo_key', label: 'Foto Caja', kind: 'str' },
];

export const DISCONTINUIDAD_SPECS: readonly FieldSpec<Discontinuidad>[] = [
  { key: 'corrida', label: 'Corrida', kind: 'num' },
  { key: 'de', label: 'Desde', kind: 'num' },
  { key: 'a', label: 'Hasta', kind: 'num' },
  { key: 'profundidad', label: 'Prof.', kind: 'num' },
  { key: 'lito1', label: 'Lito 1', kind: 'str' },
  { key: 'lito2', label: 'Lito 2', kind: 'str' },
  { key: 'lito3', label: 'Lito 3', kind: 'str' },
  { key: 'tipo_estructura', label: 'Estructura', kind: 'str', fallback: '-1' },
  { key: 'alfa', label: 'Alfa', kind: 'num' },
  { key: 'beta', label: 'Beta', kind: 'num' },
  { key: 'dip', label: 'Dip', kind: 'num' },
  { key: 'azimuth', label: 'Azimuth', kind: 'num' },
  { key: 'forma', label: 'Forma', kind: 'num' },
  { key: 'rugosidad', label: 'Rugosidad', kind: 'num' },
  { key: 'jrc10', label: 'JRC10', kind: 'num' },
  { key: 'abertura', label: 'Abertura', kind: 'num' },
  { key: 'weathering', label: 'Intemp.', kind: 'str', fallback: '-1' },
  { key: 'espesor', label: 'Espesor', kind: 'num' },
  { key: 'relleno1', label: 'Relleno 1', kind: 'str', fallback: '-1' },
  { key: 'relleno2', label: 'Relleno 2', kind: 'str', fallback: '-1' },
  { key: 'dureza_pared', label: 'Dureza', kind: 'str', fallback: '-1' },
  { key: 'agua', label: 'Agua', kind: 'str', fallback: '-1' },
  { key: 'geotecnico', label: 'Geotécnico', kind: 'str' },
  { key: 'campana', label: 'Campaña EST', kind: 'str' },
  { key: 'comentario', label: 'Comentario', kind: 'str' },
];

export const PLT_REGULAR_SPECS: readonly FieldSpec<EnsayoPlt>[] = [
  { key: 'fecha', label: 'Fecha Ensayo', kind: 'date' },
  { key: 'nro_muestra', label: 'N° Muestra', kind: 'str' },
  { key: 'nro_caja', label: 'N° Caja', kind: 'num' },
  { key: 'corrida_desde', label: 'Corrida Desde', kind: 'num' },
  { key: 'corrida_hasta', label: 'Corrida Hasta', kind: 'num' },
  { key: 'from_m', label: 'Desde (m)', kind: 'num' },
  { key: 'to_m', label: 'Hasta (m)', kind: 'num' },
  { key: 'verif_corrida', label: 'Verif. Corrida', kind: 'str' },
  { key: 'long_de_corrida_m', label: 'Long. Corrida (m)', kind: 'num' },
  { key: 'este_m', label: 'Este (m)', kind: 'num' },
  { key: 'norte_m', label: 'Norte (m)', kind: 'num' },
  { key: 'elevacion_msnm', label: 'Elevación (msnm)', kind: 'num' },
  { key: 'long_de_muestra_mm', label: 'Long. Muestra (mm)', kind: 'num' },
  { key: 'tipo_de_ensayo', label: 'Tipo Ensayo', kind: 'upper' },
  { key: 'diametro_taladro_nominacion', label: 'Diámetro Nominal', kind: 'upper' },
  { key: 'litologia_1', label: 'Litología 1', kind: 'str' },
  { key: 'litologia_2', label: 'Litología 2', kind: 'str' },
  { key: 'litologia_3', label: 'Litología 3', kind: 'str' },
  { key: 'tipo_litologico', label: 'Tipo Litológico', kind: 'str' },
  { key: 'd_mm', label: 'D (mm)', kind: 'num' },
  { key: 'verif_de_longitud', label: 'Verif. Longitud', kind: 'str' },
  { key: 'p_instr_kn', label: 'P instr (kN)', kind: 'num' },
  { key: 'tipo_rotura_code', label: 'Tipo Rotura', kind: 'upper' },
  { key: 'direccion_rotura_code', label: 'Dirección Rotura', kind: 'upper' },
  { key: 'ejecutadoPor', label: 'Ejecutado Por', kind: 'str' },
  { key: 'is_mpa', label: 'Is (MPa)', kind: 'num' },
  { key: 'fact_corr', label: 'Factor Corr.', kind: 'num' },
  { key: 'is_50_mpa', label: 'Is(50) MPa', kind: 'num' },
  { key: 'factor_k', label: 'Factor K', kind: 'num' },
  { key: 'ucs', label: 'UCS (MPa)', kind: 'num' },
  { key: 'isrm_indice_r', label: 'ISRM R', kind: 'upper' },
  { key: 'observaciones', label: 'Observaciones', kind: 'str' },
];

export function normalizeDiscontinuidadAliases(d: Partial<Discontinuidad>): Partial<Discontinuidad> {
  return {
    ...d,
  lito1: canonStr(d.lito1) || canonStr(d.litologia),
    lito2: canonStr(d.lito2) || canonStr((d as Record<string, any>).litologia2),
    lito3: canonStr(d.lito3) || canonStr((d as Record<string, any>).litologia3),
  };
}

export interface CanonicalCoreTaladro {
  collar: Record<string, number | string>;
  surveys: Record<string, number | string>[];
  corridas: Record<string, number | string>[];
  discontinuidades: Record<string, number | string>[];
}

export function canonicalizeCoreTaladro(t: Partial<Taladro> | null | undefined): CanonicalCoreTaladro | null {
  if (!t) return null;
  return {
    collar: projectRecordBySpec(t, COLLAR_SPECS),
    surveys: (Array.isArray(t.surveys) ? t.surveys : []).map((s) => projectRecordBySpec(s, SURVEY_SPECS)),
    corridas: (Array.isArray(t.corridas) ? t.corridas : []).map((c) => projectRecordBySpec(c, CORRIDA_SPECS)),
    discontinuidades: (Array.isArray(t.discontinuidades) ? t.discontinuidades : []).map((d) =>
      projectRecordBySpec(normalizeDiscontinuidadAliases(d), DISCONTINUIDAD_SPECS)
    ),
  };
}

export function canonicalizePltRows(rows: Partial<EnsayoPlt>[] | null | undefined): Record<string, number | string>[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((p) => projectRecordBySpec(p, PLT_REGULAR_SPECS));
}

export function canonicalizeFullTaladro(t: Partial<Taladro> | null | undefined) {
  if (!t) return null;
  const core = canonicalizeCoreTaladro(t);
  return {
    ...core,
    ensayos_plt: canonicalizePltRows(t.ensayos_plt),
  };
}

export function computeCoreHash(t: Partial<Taladro> | null | undefined): string {
  return computeCanonicalHash(canonicalizeCoreTaladro(t));
}

export function computePltHash(rows: Partial<EnsayoPlt>[] | null | undefined): string {
  return computeCanonicalHash(canonicalizePltRows(rows));
}

export function diffCoreSections(
  before: Partial<Taladro> | null | undefined,
  after: Partial<Taladro> | null | undefined
): {
  collarChanges: ScalarFieldChange[];
  surveys: ArrayDiffSummary;
  corridas: ArrayDiffSummary;
  discontinuidades: ArrayDiffSummary;
} {
  const bCore = canonicalizeCoreTaladro(before);
  const aCore = canonicalizeCoreTaladro(after);

  const collarChanges = diffRecordsBySpec(bCore?.collar, aCore?.collar, COLLAR_SPECS);
  const surveys = diffArraysBySpec(bCore?.surveys, aCore?.surveys, SURVEY_SPECS, {
    rowLabel: (r, i) => `Survey #${i + 1}${r.depth !== undefined && r.depth !== null && String(r.depth) !== '' ? ` (${r.depth} m)` : ''}`,
  });
  const corridas = diffArraysBySpec(bCore?.corridas, aCore?.corridas, CORRIDA_SPECS, {
    rowLabel: (r, i) => {
      const span =
        r.de !== undefined && r.a !== undefined && String(r.de) !== '' && String(r.a) !== ''
          ? ` (${r.de}-${r.a} m)`
          : '';
      const num = r.corrida !== undefined && r.corrida !== null && String(r.corrida) !== '' ? r.corrida : i + 1;
      return `Corrida #${num}${span}`;
    },
  });
  const discontinuidades = diffArraysBySpec(
    bCore?.discontinuidades,
    aCore?.discontinuidades,
    DISCONTINUIDAD_SPECS,
    {
      rowLabel: (r, i) => {
        const prof =
          r.profundidad !== undefined && r.profundidad !== null && String(r.profundidad) !== ''
            ? ` (${r.profundidad} m)`
            : '';
        return `EST #${i + 1}${prof}`;
      },
    }
  );
  return { collarChanges, surveys, corridas, discontinuidades };
}

export function diffPltSection(
  beforeRows: Partial<EnsayoPlt>[] | null | undefined,
  afterRows: Partial<EnsayoPlt>[] | null | undefined
): ArrayDiffSummary {
  const bPlt = canonicalizePltRows(beforeRows);
  const aPlt = canonicalizePltRows(afterRows);
  const beforeIds = Array.isArray(beforeRows) ? beforeRows.map((r) => (r as any)?.id) : undefined;
  const afterIds = Array.isArray(afterRows) ? afterRows.map((r) => (r as any)?.id) : undefined;
  return diffArraysBySpec(bPlt, aPlt, PLT_REGULAR_SPECS, {
    beforeIds,
    afterIds,
    rowLabel: (r, i) => {
      const label =
        r.nro_muestra !== undefined && r.nro_muestra !== null && String(r.nro_muestra) !== ''
          ? String(r.nro_muestra)
          : `${i + 1}`;
      const span =
        r.from_m !== undefined && r.to_m !== undefined && String(r.from_m) !== '' && String(r.to_m) !== ''
          ? ` (${r.from_m}-${r.to_m} m)`
          : '';
      return `PLT #${label}${span}`;
    },
  });
}
