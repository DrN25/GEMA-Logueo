export const STRENGTH_RATINGS: Record<string, number> = {
  'R0': 0, 'R1': 1, 'R2': 2, 'R3': 4, 'R4': 7, 'R5': 12, 'R6': 15,
  '0': 0, '1': 1, '2': 2, '3': 4, '4': 7, '5': 12, '6': 15, '-1': 0
};

export const WEATHERING_RATINGS_76: Record<string, number> = {
  'UWF': 5, 'SWD': 4, 'MWM': 3, 'HWA': 1, 'CWC': 0, 'RS': 0, '-1': 0
};

export const WEATHERING_RATINGS_89: Record<string, number> = {
  'UWF': 6, 'SWD': 5, 'MWM': 3, 'HWA': 1, 'CWC': 0, 'RS': 0, '-1': 0
};

export const ROUGHNESS_RATINGS_76: Record<number, number> = {
  1: 5, 2: 4, 3: 3, 4: 4, 5: 3, 6: 1, 7: 3, 8: 1, 9: 0, [-1]: 0
};

export const ROUGHNESS_RATINGS_89: Record<number, number> = {
  1: 6, 2: 5, 3: 3, 4: 5, 5: 3, 6: 1, 7: 3, 8: 1, 9: 0, [-1]: 0
};

export const FILLING_CLASSES: Record<string, number> = {
  'ca': 1, 'sand': 1, 'ch': 1, 'cl': 1, 'gy': 1, 'rxf': 1, 'gou': 1, 'pat': 1,
  'CA': 1, 'SAND': 1, 'CH': 1, 'CL': 1, 'GY': 1, 'RXF': 1, 'GOU': 1, 'PAT': 1,
  'CALCITA': 1, 'ARENA': 1, 'CLORITA': 1, 'ARCILLA': 1, 'YESO': 1,
  'ROCA TRITURADA': 1, 'PANIZO': 1, 'PATINAS': 1,
  'fbx': 2, 'sio': 2, 'qz': 2, 'su': 2, 'ox': 2, 'ep': 2,
  'FBX': 2, 'SIO': 2, 'QZ': 2, 'SU': 2, 'OX': 2, 'EP': 2,
  'BRECHA DE FALLA': 2, 'SILICATOS': 2, 'CUARZO': 2, 'SULFUROS': 2,
  'OXIDO DE COBRE': 2, 'OXIDOS DE COBRE': 2, 'EPIDOTA': 2, 'EPÍDOTA': 2,
  'cwf': 3, 'CWF': 3, 'LIMPIA, SIN RELLENO': 3, 'SIN RELLENO': 3
};

// Normalización case-insensitive para códigos de catálogo (ca/CA, cwf/CWF...)
const normCode = (v: any): string => String(v ?? '').trim().toUpperCase();

export function getFillingClass(fillingCode: any): number | null {
  const code = normCode(fillingCode);
  if (!code || code === '-1') return null;
  const cls = FILLING_CLASSES[code];
  return cls !== undefined ? cls : null;
}

export function roundHalfUpInt(val: number): number {
  return Math.round(Number(val.toFixed(8)));
}

export function calculateRqdRating(rqdPct: number): number {
  if (rqdPct < 0) return 3;
  if (rqdPct > 100) return 20;
  const val = -0.000006 * Math.pow(rqdPct, 3) + 0.0015 * Math.pow(rqdPct, 2) + 0.0806 * rqdPct + 3.0282;
  return roundHalfUpInt(val);
}

export function calculateSpacingRating76(spacingMm: number): number {
  if (spacingMm <= 50) return 5;
  if (spacingMm >= 3000) return 30;
  return roundHalfUpInt(6.038 * Math.log(spacingMm) - 19.63);
}

export function calculateSpacingRating89(spacingMm: number): number {
  if (spacingMm <= 0) return 5;
  if (spacingMm < 850) {
    return roundHalfUpInt(-0.000005 * Math.pow(spacingMm, 2) + 0.0136 * spacingMm + 5.2849);
  } else if (spacingMm <= 2000) {
    return roundHalfUpInt(0.0056 * spacingMm + 8.8775);
  } else {
    return 20;
  }
}

export function calculateApertureRating76(apertureMm: number): number {
  if (apertureMm < 0) return 0;
  if (apertureMm === 0) return 5;
  if (apertureMm < 0.1) return 4;
  if (apertureMm <= 1.0) return 3;
  if (apertureMm <= 5.0) return 1;
  return 0;
}

export function calculateApertureRating89(apertureMm: number): number {
  if (apertureMm < 0) return 0;
  if (apertureMm === 0) return 6;
  if (apertureMm < 0.1) return 5;
  if (apertureMm <= 1.0) return 3;
  if (apertureMm <= 5.0) return 1;
  return 0;
}

export function calculateFillingRating76(fillingCode: string, thicknessMm: number): number {
  const fClass = getFillingClass(fillingCode);
  if (fClass === null) return 0;
  if (fClass === 3 || thicknessMm === 0) return 5;
  if (thicknessMm < 0) return 0;
  if (fClass === 2) {
    return thicknessMm <= 5 ? 4 : 2;
  } else {
    return thicknessMm <= 5 ? 2 : 0;
  }
}

export function calculateFillingRating89(fillingCode: string, thicknessMm: number): number {
  const fClass = getFillingClass(fillingCode);
  if (fClass === null) return 0;
  if (fClass === 3 || thicknessMm === 0) return 6;
  if (thicknessMm < 0) return 0;
  if (fClass === 2) {
    return thicknessMm <= 5 ? 4 : 2;
  } else {
    return thicknessMm <= 5 ? 2 : 0;
  }
}

export function calculateWaterRating(depthM: number, waterTableM: number = 97.0) {
  const dryThreshold = waterTableM - 5.0; // 92m
  if (depthM < dryThreshold) {
    return { code: 'CDC', score_76: 10, score_89: 15 };
  } else if (depthM < waterTableM) {
    return { code: 'DPH', score_76: 7, score_89: 10 };
  } else {
    return { code: 'WTM', score_76: 7, score_89: 7 };
  }
}

export function getRockClass(rmrScore: number): string {
  if (rmrScore >= 81) return "Muy Buena";
  if (rmrScore >= 61) return "Buena";
  if (rmrScore >= 41) return "Regular";
  if (rmrScore >= 21) return "Mala";
  return "Muy Mala";
}

export function calculateRowRmr(row: any, waterTableM: number = 97.0) {
  try {
    // --- DETECCIÓN DE DATOS INCOMPLETOS O VACÍOS ---
    // Nota: small_frag_m y jrc10 no se usan en el cálculo de RMR (según Excel de validación).
    // Celdas vacías ("", null, NaN) o métricas/agua/lito1 en -1 suspenden con ERR;
    // -1 (S/I) en parámetros geomecánicos (resistencia, tipo_est1, abertura, rugosidad, relleno1, espesor, intemperismo)
    // aporta 0 al sub-rating correspondiente sin invalidar la corrida.
    const requiredNumeric = ['de', 'a', 'rec_m', 'rqd_m', 'lrf_m', 'frac_nat', 'abertura', 'rugosidad', 'espesor'];
    const noSiNumeric = new Set(['de', 'a', 'rec_m', 'rqd_m', 'lrf_m', 'frac_nat']);
    for (const key of requiredNumeric) {
      const raw = row[key];
      if (raw === undefined || raw === null || String(raw).trim() === '') {
        return { error: "Datos incompletos" };
      }
      const val = parseFloat(raw);
      if (!Number.isFinite(val)) {
        return { error: "Datos incompletos" };
      }
      if (val < 0 && (val !== -1 || noSiNumeric.has(key))) {
        return { error: "Datos incompletos" };
      }
    }

    const stringFields = ['lito1', 'resistencia', 'tipo_est1', 'intemperismo', 'relleno1', 'agua_obs'];
    const noSiString = new Set(['lito1', 'agua_obs']);
    for (const key of stringFields) {
      const norm = normCode(row[key]);
      if (!norm || norm === '-' || (norm === '-1' && noSiString.has(key))) {
        return { error: "Datos incompletos" };
      }
    }

    const de = parseFloat(row.de);
    const a = parseFloat(row.a);
    const perf = parseFloat((a - de).toFixed(2));

    if (perf <= 0 || perf > 1.6) {
      return { error: "Corrida inválida" };
    }

    const rec_m = parseFloat(row.rec_m);
    const rqd_m = parseFloat(row.rqd_m);

    if (rec_m > perf || rqd_m > rec_m) {
      return { error: "Inconsistencia física" };
    }

    const rec_pct = roundHalfUpInt((rec_m / perf) * 100);
    const rqd_pct = roundHalfUpInt((rqd_m / perf) * 100);

    const lrf_m = parseFloat(row.lrf_m);
    const frf = lrf_m > 0 ? Math.floor(roundHalfUpInt(lrf_m * 100) / 5) + 1 : 0;
    const frac_nat = parseInt(row.frac_nat);
    const total_frac = frac_nat + frf;
    const spacing_mm = roundHalfUpInt(total_frac > 0 ? (perf / total_frac) * 1000 : perf * 1000);

    const strength = normCode(row.resistencia);
    const aperture = parseFloat(row.abertura);
    const roughness = parseInt(row.rugosidad);
    const filling = row.relleno1;
    const fillingNorm = normCode(filling);
    const thickness = parseFloat(row.espesor);
    const weathering = normCode(row.intemperismo);

    if (STRENGTH_RATINGS[strength] === undefined) {
      return { error: "Resistencia inválida" };
    }
    if (aperture >= 0) {
      if (ROUGHNESS_RATINGS_76[roughness] === undefined) {
        return { error: "Rugosidad inválida" };
      }
      if (fillingNorm !== '-1' && getFillingClass(filling) === null) {
        return { error: "Relleno inválido" };
      }
      if (WEATHERING_RATINGS_76[weathering] === undefined) {
        return { error: "Intemperismo inválido" };
      }
    }

    const s_score = STRENGTH_RATINGS[strength] || 0;
    const rqd_score = calculateRqdRating(rqd_pct);
    const sp_score_76 = calculateSpacingRating76(spacing_mm);
    const sp_score_89 = calculateSpacingRating89(spacing_mm);

    // 4. Condición de Juntas (Ratings parciales)
    let ab_score_76 = 0;
    let ab_score_89 = 0;
    let rg_score_76 = 0;
    let rg_score_89 = 0;
    let fl_score_76 = 0;
    let fl_score_89 = 0;
    let wt_score_76 = 0;
    let wt_score_89 = 0;
    let p_score_76 = 0;
    let p_score_89 = 0;
    let j_score_76 = 0;
    let j_score_89 = 0;

    if (aperture < 0) {
      // En Excel, W2=-1 anula las celdas de juntas (AI2="", AM2="", AN2=""),
      // aportando 0 al puntaje RMR total sin dar error al tramo.
      ab_score_76 = 0;
      ab_score_89 = 0;
      rg_score_76 = 0;
      rg_score_89 = 0;
      fl_score_76 = 0;
      fl_score_89 = 0;
      wt_score_76 = 0;
      wt_score_89 = 0;
      p_score_76 = 0;
      p_score_89 = 0;
      j_score_76 = 0;
      j_score_89 = 0;
    } else {
      ab_score_76 = calculateApertureRating76(aperture);
      ab_score_89 = calculateApertureRating89(aperture);

      rg_score_76 = ROUGHNESS_RATINGS_76[roughness] || 0;
      rg_score_89 = ROUGHNESS_RATINGS_89[roughness] || 0;

      fl_score_76 = calculateFillingRating76(filling, thickness);
      fl_score_89 = calculateFillingRating89(filling, thickness);

      wt_score_76 = WEATHERING_RATINGS_76[weathering] || 0;
      wt_score_89 = WEATHERING_RATINGS_89[weathering] || 0;

      p_score_76 = roundHalfUpInt((ab_score_76 + rg_score_76 + fl_score_76 + wt_score_76) / 4);
      p_score_89 = roundHalfUpInt((ab_score_89 + rg_score_89 + fl_score_89 + wt_score_89) / 4);

      j_score_76 = ab_score_76 + rg_score_76 + fl_score_76 + wt_score_76 + p_score_76;
      j_score_89 = ab_score_89 + rg_score_89 + fl_score_89 + wt_score_89 + p_score_89;
    }

    const water = calculateWaterRating(a, waterTableM);

    const rmr_76 = s_score + rqd_score + sp_score_76 + j_score_76 + water.score_76;
    const rmr_89 = s_score + rqd_score + sp_score_89 + j_score_89 + water.score_89;

    return {
      perf,
      rec_pct,
      rqd_pct,
      spacing_mm,
      frf,
      total_frac,
      ff_1_m: perf > 0 ? roundHalfUpInt(total_frac / perf) : 0,
      scores: {
        resistencia: s_score,
        rqd: rqd_score,
        spacing_76: sp_score_76,
        spacing_89: sp_score_89,
        juntas_76: j_score_76,
        juntas_89: j_score_89,
        agua_76: water.score_76,
        agua_89: water.score_89,
        abertura_76: ab_score_76,
        abertura_89: ab_score_89,
        rugosidad_76: rg_score_76,
        rugosidad_89: rg_score_89,
        relleno_76: fl_score_76,
        relleno_89: fl_score_89,
        weathering_76: wt_score_76,
        weathering_89: wt_score_89,
        persistencia_76: p_score_76,
        persistencia_89: p_score_89
      },
      rmr_76,
      rmr_89,
      class_76: getRockClass(rmr_76),
      class_89: getRockClass(rmr_89),
      water_code: water.code
    };
  } catch (e) {
    return { error: "Error de cálculo" };
  }
}

export interface RunTelemetryMetrics {
  rec_pct: number | undefined;
  rqd_pct: number | undefined;
  rmr76Score: number | 'ERR';
  rmr89Score: number | 'ERR';
  rmr76Class: string;
  rmr89Class: string;
}

/**
 * Calcula los porcentajes físicos (Rec %, RQD %) y puntajes/clases RMR de una corrida,
 * reutilizando la lógica SSOT de `calculateRowRmr` con respaldo físico parcial si RMR está incompleto.
 */
export function computeRunTelemetryMetrics(
  row: any,
  waterTableM: number = 97.0
): RunTelemetryMetrics {
  const rmrRes = calculateRowRmr(row, waterTableM);
  const isErr = !!rmrRes.error;

  let rec_pct: number | undefined = !isErr ? rmrRes.rec_pct : undefined;
  let rqd_pct: number | undefined = !isErr ? rmrRes.rqd_pct : undefined;

  if (rec_pct === undefined || rqd_pct === undefined) {
    const de = parseFloat(row?.de);
    const a = parseFloat(row?.a);
    const perf = Number.isFinite(de) && Number.isFinite(a) ? parseFloat((a - de).toFixed(2)) : 0;
    if (perf > 0) {
      if (rec_pct === undefined) {
        const recM = parseFloat(row?.rec_m);
        if (Number.isFinite(recM) && recM >= 0) {
          rec_pct = roundHalfUpInt((recM / perf) * 100);
        }
      }
      if (rqd_pct === undefined) {
        const rqdM = parseFloat(row?.rqd_m);
        if (Number.isFinite(rqdM) && rqdM >= 0) {
          rqd_pct = roundHalfUpInt((rqdM / perf) * 100);
        }
      }
    }
  }

  const rmr76Score: number | 'ERR' = isErr || rmrRes.rmr_76 === undefined ? 'ERR' : rmrRes.rmr_76;
  const rmr89Score: number | 'ERR' = isErr || rmrRes.rmr_89 === undefined ? 'ERR' : rmrRes.rmr_89;
  return {
    rec_pct,
    rqd_pct,
    rmr76Score,
    rmr89Score,
    rmr76Class: isErr || rmr76Score === 'ERR' ? 'ERROR' : rmrRes.class_76 || getRockClass(rmr76Score),
    rmr89Class: isErr || rmr89Score === 'ERR' ? 'ERROR' : rmrRes.class_89 || getRockClass(rmr89Score),
  };
}
