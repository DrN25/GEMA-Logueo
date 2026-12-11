/**
 * Pure Excel row normalizers for LGG and Structural imports.
 * Preserves empty (''), no-data (-1), and malformed values verbatim for SSOT validation,
 * removing legacy silent defaults ('LMT', 'JN', 'UWF', 'cwf', 'R4', 'CDC', 'X', 0, etc.)
 * and removing structural depth fallback when matching LGG intervals.
 */
import { parseScalarState, roundHalfUp } from './numericCell';

export function preserveExcelNumeric(raw: unknown, decimals = 2): number | string {
  const state = parseScalarState(raw);
  if (state.status === 'EMPTY') return '';
  if (state.status === 'NO_DATA') return -1;
  if (state.status === 'VALID' && state.value !== null) {
    return roundHalfUp(state.value, decimals);
  }
  return String(raw ?? '').trim();
}

export function preserveExcelInt(raw: unknown): number | string {
  const state = parseScalarState(raw);
  if (state.status === 'EMPTY') return '';
  if (state.status === 'NO_DATA') return -1;
  if (state.status === 'VALID' && state.value !== null) {
    return Number.isInteger(state.value) ? Math.trunc(state.value) : state.value;
  }
  return String(raw ?? '').trim();
}

const NULL_LITERALS = new Set(['NONE', 'NULL', 'NAN', 'UNDEFINED']);

export function preserveExcelText(
  raw: unknown,
  options?: { uppercase?: boolean; collapseNewlines?: boolean; treatNaAsEmpty?: boolean }
): string {
  if (raw === undefined || raw === null) return '';
  if (typeof raw === 'number') {
    if (Number.isNaN(raw)) return '';
    if (Math.abs(raw + 1) < 1e-9) return '-1';
    return String(raw);
  }
  let text = String(raw);
  if (options?.collapseNewlines) {
    text = text.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ');
  }
  const trimmed = text.trim();
  if (trimmed === '') return '';
  const upper = trimmed.toUpperCase();
  if (NULL_LITERALS.has(upper) || (options?.treatNaAsEmpty && upper === 'N/A')) {
    return '';
  }
  if (trimmed === '-1' || trimmed === '-1.0' || trimmed === '-1.00') return '-1';
  if (options?.uppercase) return upper;
  return trimmed;
}

export function normalizeImportedStructureCode(raw: unknown): string {
  const code = preserveExcelText(raw, { uppercase: true });
  return code === 'J' ? 'JN' : code;
}

export function preserveCampana(raw: unknown): number | string {
  const cleaned = preserveExcelText(raw, { uppercase: true, treatNaAsEmpty: true });
  if (cleaned === '' || cleaned === 'SIN-CAMPANA') return '';
  if (cleaned === '-1') return -1;
  const stripped = cleaned.replace(/^CAMPA[NÑ]A\s+/i, '').trim();
  if (/^\d{4}$/.test(stripped)) {
    return parseInt(stripped, 10);
  }
  return cleaned;
}

export function preserveOptionalTurno(raw: unknown): string {
  const cleaned = preserveExcelText(raw, { uppercase: true });
  if (!cleaned) return '';
  if (cleaned === 'DIA' || cleaned === 'DAY' || cleaned === 'D') return 'D';
  if (cleaned === 'NOCHE' || cleaned === 'NIGHT' || cleaned === 'N') return 'N';
  return cleaned;
}

/**
 * Exact (de, a) interval matching against LGG runs. Never falls back to depth-contained heuristic.
 */
export function matchCorridaExactInterval<T extends { de: unknown; a: unknown }>(
  rowDe: unknown,
  rowA: unknown,
  corridas: T[]
): T | null {
  const deState = parseScalarState(rowDe);
  const aState = parseScalarState(rowA);
  if (
    deState.status !== 'VALID' ||
    aState.status !== 'VALID' ||
    deState.value === null ||
    aState.value === null
  ) {
    return null;
  }
  const targetDe = roundHalfUp(deState.value, 2);
  const targetA = roundHalfUp(aState.value, 2);

  for (const run of corridas) {
    const rDe = parseScalarState(run.de);
    const rA = parseScalarState(run.a);
    if (
      rDe.status === 'VALID' &&
      rA.status === 'VALID' &&
      rDe.value !== null &&
      rA.value !== null &&
      Math.abs(roundHalfUp(rDe.value, 2) - targetDe) < 1e-4 &&
      Math.abs(roundHalfUp(rA.value, 2) - targetA) < 1e-4
    ) {
      return run;
    }
  }
  return null;
}

export function normalizeImportedLggRows(rawRows: any[], startingCorrida = 1): any[] {
  return rawRows.map((r, index) => {
    const turno = preserveOptionalTurno(r.turno);
    const row: Record<string, any> = {
      corrida: startingCorrida + index,
      de: preserveExcelNumeric(r.de, 2),
      a: preserveExcelNumeric(r.a, 2),
      rec_m: preserveExcelNumeric(r.rec_m, 2),
      rqd_m: preserveExcelNumeric(r.rqd_m, 2),
      lrf_m: preserveExcelNumeric(r.lrf_m, 2),
      small_frag_m: preserveExcelNumeric(r.small_frag_m, 2),
      lito1: preserveExcelText(r.lito1, { uppercase: true }),
      lito2: preserveExcelText(r.lito2, { uppercase: true }),
      lito3: preserveExcelText(r.lito3, { uppercase: true }),
      resistencia: preserveExcelText(r.resistencia, { uppercase: true }),
      tipo_est1: normalizeImportedStructureCode(r.tipo_est1),
      tipo_est2: normalizeImportedStructureCode(r.tipo_est2),
      frac_nat: preserveExcelInt(r.frac_nat),
      frac_buz30: preserveExcelInt(r.frac_buz30),
      frac_buz60: preserveExcelInt(r.frac_buz60),
      frac_buz90: preserveExcelInt(r.frac_buz90),
      abertura: preserveExcelNumeric(r.abertura, 2),
      rugosidad: preserveExcelInt(r.rugosidad),
      jrc10: preserveExcelNumeric(r.jrc10, 2),
      intemperismo: preserveExcelText(r.intemperismo, { uppercase: true }),
      relleno1: preserveExcelText(r.relleno1),
      relleno2: preserveExcelText(r.relleno2),
      espesor: preserveExcelNumeric(r.espesor, 2),
      agua_obs: preserveExcelText(r.agua_obs, { uppercase: true }),
      comentarios: preserveExcelText(r.comentarios, { collapseNewlines: true }),
      geologo: preserveExcelText(r.geologo, { uppercase: true, treatNaAsEmpty: true }),
      campana: preserveCampana(r.campana),
    };
    if (turno !== '') {
      row.turno = turno;
    }
    return row;
  });
}

export function normalizeImportedStructuralRows(
  rawRows: any[],
  corridas: any[] = [],
  options?: { preserveUnmappedUndefined?: boolean }
): any[] {
  const keepUndef = options?.preserveUnmappedUndefined ?? false;
  return rawRows.map((r, index) => {
    const de = preserveExcelNumeric(r.de, 2);
    const a = preserveExcelNumeric(r.a, 2);
    const matchedRun = matchCorridaExactInterval(de, a, corridas);

    const hasExplicitLito1 = r.lito1 !== undefined || r.litologia !== undefined;
    const rawLito1 = hasExplicitLito1
      ? preserveExcelText(r.lito1 !== undefined ? r.lito1 : r.litologia, { uppercase: true })
      : '';
    const rawLito2 = r.lito2 !== undefined ? preserveExcelText(r.lito2, { uppercase: true }) : '';
    const rawLito3 = r.lito3 !== undefined ? preserveExcelText(r.lito3, { uppercase: true }) : '';
    const rawDureza =
      r.dureza_pared !== undefined ? preserveExcelText(r.dureza_pared, { uppercase: true }) : '';

    const inheritedLito1 =
      !hasExplicitLito1 && matchedRun
        ? preserveExcelText(matchedRun.lito1, { uppercase: true })
        : !hasExplicitLito1 && keepUndef
          ? undefined
          : rawLito1;
    const inheritedLito2 =
      r.lito2 === undefined && matchedRun
        ? preserveExcelText(matchedRun.lito2, { uppercase: true })
        : r.lito2 === undefined && keepUndef
          ? undefined
          : rawLito2;
    const inheritedLito3 =
      r.lito3 === undefined && matchedRun
        ? preserveExcelText(matchedRun.lito3, { uppercase: true })
        : r.lito3 === undefined && keepUndef
          ? undefined
          : rawLito3;
    const inheritedDureza =
      r.dureza_pared === undefined && matchedRun
        ? preserveExcelText(matchedRun.resistencia, { uppercase: true })
        : r.dureza_pared === undefined && keepUndef
          ? undefined
          : rawDureza;

    const rawCorrida = preserveExcelInt(r.corrida);
    const resolvedCorrida = matchedRun
      ? matchedRun.corrida
      : typeof rawCorrida === 'number' && rawCorrida > 0
        ? rawCorrida
        : 0;

    const row: Record<string, any> = {
      id: index + 1,
      de,
      a,
      corrida: resolvedCorrida,
      profundidad: preserveExcelNumeric(r.profundidad, 2),
      litologia: inheritedLito1,
      lito1: inheritedLito1,
      lito2: inheritedLito2,
      lito3: inheritedLito3,
      tipo_estructura: normalizeImportedStructureCode(r.tipo_estructura),
      alfa: preserveExcelNumeric(r.alfa, 2),
      beta: preserveExcelNumeric(r.beta, 2),
      forma: preserveExcelInt(r.forma),
      rugosidad: preserveExcelInt(r.rugosidad),
      jrc10: preserveExcelNumeric(r.jrc10, 2),
      abertura: preserveExcelNumeric(r.abertura, 2),
      weathering: preserveExcelText(r.weathering, { uppercase: true }),
      espesor: preserveExcelNumeric(r.espesor, 2),
      relleno1: preserveExcelText(r.relleno1),
      relleno2: preserveExcelText(r.relleno2),
      dureza_pared: inheritedDureza,
      agua: preserveExcelText(r.agua, { uppercase: true }),
      geotecnico: preserveExcelText(r.geotecnico, { collapseNewlines: true }),
      comentario: preserveExcelText(r.comentario, { collapseNewlines: true }),
    };

    if (r.dip !== undefined) {
      row.dip = preserveExcelNumeric(r.dip, 2);
    }
    if (r.azimuth !== undefined) {
      row.azimuth = preserveExcelNumeric(r.azimuth, 2);
    }
    if (r.campana !== undefined) {
      row.campana = preserveCampana(r.campana);
    } else if (matchedRun && matchedRun.campana !== undefined) {
      row.campana = preserveCampana(matchedRun.campana);
    }
    return row;
  });
}
