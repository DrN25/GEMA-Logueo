import { LOGUEO_POLICY } from './generated/logueoPolicy.generated';
import {
  UNIFIED_LITHO_UNIT_PALETTE,
  normalizeLithologyUnitKey,
} from './lithologyUnitPalette';

export interface LithologyItem {
  name: string;
  bg: string;
  text: string;
}

export interface LithologyGroupColor {
  key: 'INTRUSIVOS' | 'SEDIMENTARIOS' | 'METAMORFICAS' | 'BRECHAS' | 'ENDOSKARN' | 'DESCONOCIDO';
  label: string;
  bg: string;
  text: string;
  solid: string;
  fill: string;
  textClass: string;
}

/**
 * Catálogo SSOT de colores por código litológico derivado de `LOGUEO_POLICY.lithology_styles`
 * (colores oficiales Excel Ferrobamba y Chalcobamba + armoniosos para códigos no listados en Excel).
 */
export const LITHOLOGY_CATALOG: Record<string, LithologyItem> = Object.fromEntries(
  Object.entries(LOGUEO_POLICY.lithology_styles).map(([code, item]) => [
    code,
    { name: item.name, bg: item.bg, text: item.text },
  ])
);

/**
 * Paleta oficial por grupo/tipo litológico derivada del Excel (Ferrobamba & Chalcobamba),
 * utilizada en columnas `tipo_litologico` (PLT), `grupo_geologico` (LGG), catálogos y gráficos RQD/RMR.
 */
export const LITHOLOGY_GROUP_COLORS: Record<string, LithologyGroupColor> = {
  INTRUSIVOS: {
    key: 'INTRUSIVOS',
    label: UNIFIED_LITHO_UNIT_PALETTE.INTRUSIVOS.label,
    bg: UNIFIED_LITHO_UNIT_PALETTE.INTRUSIVOS.hex,
    text: UNIFIED_LITHO_UNIT_PALETTE.INTRUSIVOS.solidInk,
    solid: UNIFIED_LITHO_UNIT_PALETTE.INTRUSIVOS.hex,
    fill: UNIFIED_LITHO_UNIT_PALETTE.INTRUSIVOS.fill,
    textClass: UNIFIED_LITHO_UNIT_PALETTE.INTRUSIVOS.textClass,
  },
  SEDIMENTARIOS: {
    key: 'SEDIMENTARIOS',
    label: 'Sedimentarios',
    bg: UNIFIED_LITHO_UNIT_PALETTE.SEDIMENTARIOS.hex,
    text: UNIFIED_LITHO_UNIT_PALETTE.SEDIMENTARIOS.solidInk,
    solid: UNIFIED_LITHO_UNIT_PALETTE.SEDIMENTARIOS.hex,
    fill: UNIFIED_LITHO_UNIT_PALETTE.SEDIMENTARIOS.fill,
    textClass: UNIFIED_LITHO_UNIT_PALETTE.SEDIMENTARIOS.textClass,
  },
  METAMORFICAS: {
    key: 'METAMORFICAS',
    label: UNIFIED_LITHO_UNIT_PALETTE.METAMORFICAS.label,
    bg: UNIFIED_LITHO_UNIT_PALETTE.METAMORFICAS.hex,
    text: UNIFIED_LITHO_UNIT_PALETTE.METAMORFICAS.solidInk,
    solid: UNIFIED_LITHO_UNIT_PALETTE.METAMORFICAS.hex,
    fill: UNIFIED_LITHO_UNIT_PALETTE.METAMORFICAS.fill,
    textClass: UNIFIED_LITHO_UNIT_PALETTE.METAMORFICAS.textClass,
  },
  BRECHAS: {
    key: 'BRECHAS',
    label: UNIFIED_LITHO_UNIT_PALETTE.BRECHAS.label,
    bg: UNIFIED_LITHO_UNIT_PALETTE.BRECHAS.hex,
    text: UNIFIED_LITHO_UNIT_PALETTE.BRECHAS.solidInk,
    solid: UNIFIED_LITHO_UNIT_PALETTE.BRECHAS.hex,
    fill: UNIFIED_LITHO_UNIT_PALETTE.BRECHAS.fill,
    textClass: UNIFIED_LITHO_UNIT_PALETTE.BRECHAS.textClass,
  },
  ENDOSKARN: {
    key: 'ENDOSKARN',
    label: UNIFIED_LITHO_UNIT_PALETTE.ENDOSKARN.label,
    bg: UNIFIED_LITHO_UNIT_PALETTE.ENDOSKARN.hex,
    text: UNIFIED_LITHO_UNIT_PALETTE.ENDOSKARN.solidInk,
    solid: UNIFIED_LITHO_UNIT_PALETTE.ENDOSKARN.hex,
    fill: UNIFIED_LITHO_UNIT_PALETTE.ENDOSKARN.fill,
    textClass: UNIFIED_LITHO_UNIT_PALETTE.ENDOSKARN.textClass,
  },
  DESCONOCIDO: {
    key: 'DESCONOCIDO',
    label: 'Otros / Sin clasificar',
    bg: UNIFIED_LITHO_UNIT_PALETTE.DESCONOCIDO.hex,
    text: UNIFIED_LITHO_UNIT_PALETTE.DESCONOCIDO.solidInk,
    solid: UNIFIED_LITHO_UNIT_PALETTE.DESCONOCIDO.hex,
    fill: UNIFIED_LITHO_UNIT_PALETTE.DESCONOCIDO.fill,
    textClass: UNIFIED_LITHO_UNIT_PALETTE.DESCONOCIDO.textClass,
  },
};

export function normalizeLithologyGroup(rawGroup: string | undefined | null): LithologyGroupColor['key'] {
  return normalizeLithologyUnitKey(rawGroup);
}

const CHALCO_STYLE_OVERRIDES: Record<string, LithologyItem> = {
  LMT_S: { name: 'Caliza sucia', bg: '#A6A6A6', text: '#000000' },
  LMT_S1: { name: 'Caliza sucia 1', bg: '#A6A6A6', text: '#000000' },
  LMT_S2: { name: 'Caliza sucia 2', bg: '#A6A6A6', text: '#000000' },
  LMT_S3: { name: 'Caliza sucia 3', bg: '#A6A6A6', text: '#000000' },
  LMT_S4: { name: 'Caliza sucia 4', bg: '#A6A6A6', text: '#000000' },
  LMT_C: { name: 'Caliza carbonosa', bg: '#A6A6A6', text: '#000000' },
  HFL: { name: 'Hornfels', bg: '#0080FF', text: '#FFFFFF' },
};

function isChalcobambaProject(proyecto?: string | null): boolean {
  const norm = String(proyecto || '').trim().toLowerCase();
  return norm.includes('chalco');
}

/**
 * Resuelve el estilo visual oficial (Excel Ferrobamba / Chalcobamba) para un código litológico
 * individual o un nombre de grupo (`tipo_litologico` / `grupo_geologico`).
 */
export function resolveLithologyStyleEntry(
  rawCode: string | undefined | null,
  proyecto?: string | null
): LithologyItem | null {
  const trimmed = String(rawCode || '').trim();
  if (!trimmed || trimmed === '-1' || trimmed === '-' || trimmed === '—' || trimmed === '---') {
    return null;
  }
  const upper = trimmed.toUpperCase();

  if (isChalcobambaProject(proyecto) && CHALCO_STYLE_OVERRIDES[upper]) {
    return CHALCO_STYLE_OVERRIDES[upper];
  }

  if (LITHOLOGY_CATALOG[upper]) {
    return LITHOLOGY_CATALOG[upper];
  }

  // Soporte para etiquetas de grupo (`tipo_litologico`, `grupo_geologico`, e.g. 'Intrusivas', 'Sedimentarias')
  const groupKey = normalizeLithologyGroup(trimmed);
  if (groupKey !== 'DESCONOCIDO') {
    const grp = LITHOLOGY_GROUP_COLORS[groupKey];
    return { name: grp.label, bg: grp.bg, text: grp.text };
  }

  // Combinaciones tipo "MBX / varios" o "HBX / LMT": tomar primer token válido
  if (upper.includes('/')) {
    const firstToken = upper.split('/')[0].trim();
    if (LITHOLOGY_CATALOG[firstToken]) {
      return LITHOLOGY_CATALOG[firstToken];
    }
  }

  return null;
}

export interface ProjectFactorKRow {
  grupo: string;
  lito1: string;
  lito2: string;
  lito3: string;
  k: number;
}

export function getProjectFactorKCombinations(projectKey: 'ferrobamba' | 'chalco'): ProjectFactorKRow[] {
  const proj =
    projectKey === 'chalco'
      ? LOGUEO_POLICY.projects.chalcobamba
      : LOGUEO_POLICY.projects.ferrobamba;
  return proj.combinations.map((c) => ({
    grupo: c.grupo,
    lito1: c.lito1,
    lito2: c.lito2,
    lito3: c.lito3,
    k: Number(c.k),
  }));
}

export interface GroundwaterItem {
  desc: string;
  rmr76: number;
  rmr89: number;
}

export const GROUNDWATER_CATALOG: Record<string, GroundwaterItem> = {
  CDC: { desc: "Completamente seco", rmr76: 10, rmr89: 15 },
  DPH: { desc: "Apenas Húmedo", rmr76: 7, rmr89: 10 },
  WTM: { desc: "Mojado (Goteo)", rmr76: 7, rmr89: 7 },
  DGE: { desc: "Presión moderada", rmr76: 4, rmr89: 4 },
  FGF: { desc: "Flujo continuo", rmr76: 0, rmr89: 0 }
};

export interface StrengthItem {
  desc: string;
  score: number;
}

export const STRENGTH_CATALOG: Record<string, StrengthItem> = {
  R0: { desc: "Extremadamente débil", score: 0 },
  R1: { desc: "Muy débil", score: 1 },
  R2: { desc: "Débil", score: 2 },
  R3: { desc: "Media / Moderadamente resistente", score: 4 },
  R4: { desc: "Fuerte / Resistente", score: 7 },
  R5: { desc: "Muy fuerte / Muy resistente", score: 12 },
  R6: { desc: "Extremadamente fuerte", score: 15 }
};

export const STRUCTURE_CATALOG: Record<string, string> = {
  JN: "Junta",
  "F-10": "Fallas < 10.0 cm",
  SZ: "Zona de Cizalla",
  BED: "Estratos",
  VN: "Venas",
  CON: "Contacto",
  SE: "Sin estructuras",
  "F+10": "Fallas > 10.0 cm",
  RF: "Roca Fracturada",
  Dq: "Dique"
};

export interface RellenoItem {
  name: string;
  clase: number;
  tipo: string;
  rmr76: number;
  rmr89: number;
  rmr76_gt5: number;
  rmr89_gt5: number;
}

export const RELLENO_CATALOG: Record<string, RellenoItem> = {
  ca: { name: "Calcita", clase: 1, tipo: "Blando", rmr76: 2, rmr89: 2, rmr76_gt5: 0, rmr89_gt5: 0 },
  sand: { name: "Arena", clase: 1, tipo: "Blando", rmr76: 2, rmr89: 2, rmr76_gt5: 0, rmr89_gt5: 0 },
  ch: { name: "Clorita", clase: 1, tipo: "Blando", rmr76: 2, rmr89: 2, rmr76_gt5: 0, rmr89_gt5: 0 },
  cl: { name: "Arcilla", clase: 1, tipo: "Blando", rmr76: 2, rmr89: 2, rmr76_gt5: 0, rmr89_gt5: 0 },
  gy: { name: "Yeso", clase: 1, tipo: "Blando", rmr76: 2, rmr89: 2, rmr76_gt5: 0, rmr89_gt5: 0 },
  RXF: { name: "Roca triturada", clase: 1, tipo: "Blando", rmr76: 2, rmr89: 2, rmr76_gt5: 0, rmr89_gt5: 0 },
  FBX: { name: "Brecha de falla", clase: 2, tipo: "Duro", rmr76: 4, rmr89: 4, rmr76_gt5: 2, rmr89_gt5: 2 },
  GOU: { name: "Panizo", clase: 1, tipo: "Blando", rmr76: 2, rmr89: 2, rmr76_gt5: 0, rmr89_gt5: 0 },
  PAT: { name: "Patinas", clase: 1, tipo: "Blando", rmr76: 2, rmr89: 2, rmr76_gt5: 0, rmr89_gt5: 0 },
  SIO: { name: "Silicatos", clase: 2, tipo: "Duro", rmr76: 4, rmr89: 4, rmr76_gt5: 2, rmr89_gt5: 2 },
  QZ: { name: "Cuarzo", clase: 2, tipo: "Duro", rmr76: 4, rmr89: 4, rmr76_gt5: 2, rmr89_gt5: 2 },
  SU: { name: "Sulfuros", clase: 2, tipo: "Duro", rmr76: 4, rmr89: 4, rmr76_gt5: 2, rmr89_gt5: 2 },
  OX: { name: "Óxidos de cobre", clase: 2, tipo: "Duro", rmr76: 4, rmr89: 4, rmr76_gt5: 2, rmr89_gt5: 2 },
  ep: { name: "Epidota", clase: 2, tipo: "Duro", rmr76: 4, rmr89: 4, rmr76_gt5: 2, rmr89_gt5: 2 },
  cwf: { name: "Limpia, sin relleno", clase: 3, tipo: "Sin relleno", rmr76: 5, rmr89: 6, rmr76_gt5: 5, rmr89_gt5: 6 }
};

// ENSAYOS PLT (Point Load Test)
export interface LithoMapping {
  clase: string;
  lito1: string;
  lito2: string;
  lito3: string;
  k: number;
}

export const PLT_LITHO_TABLE: LithoMapping[] = [
  { clase: "Intrusivas", lito1: "MZB", lito2: "MZB", lito3: "MZB_EQ", k: 8.29 },
  { clase: "Intrusivas", lito1: "MZB", lito2: "MZB", lito3: "MZB_P", k: 8.53 },
  { clase: "Intrusivas", lito1: "MBF1", lito2: "MBF", lito3: "MBF1", k: 9.20 },
  { clase: "Intrusivas", lito1: "MBF2", lito2: "MBF", lito3: "MBF2", k: 10.73 },
  { clase: "Intrusivas", lito1: "MBF2", lito2: "MBF", lito3: "MBF_P", k: 9.31 },
  { clase: "Intrusivas", lito1: "MZM", lito2: "MZM", lito3: "MZM_F", k: 9.31 },
  { clase: "Intrusivas", lito1: "MZM", lito2: "MZM", lito3: "MZM_M", k: 8.61 },
  { clase: "Intrusivas", lito1: "MZH", lito2: "MZH", lito3: "MZH_1", k: 11.62 },
  { clase: "Intrusivas", lito1: "MZH", lito2: "MZH", lito3: "MZH_2", k: 9.31 },
  { clase: "Intrusivas", lito1: "MZD", lito2: "MZD", lito3: "MZD", k: 7.60 },
  { clase: "Intrusivas", lito1: "MZQ", lito2: "MZQ", lito3: "MZQ", k: 12.29 },
  { clase: "Intrusivas", lito1: "AN", lito2: "AN", lito3: "LAM", k: 9.31 },
  { clase: "Sedimentarias", lito1: "LMT", lito2: "LMT", lito3: "LMT_M", k: 14.74 },
  { clase: "Sedimentarias", lito1: "LMT", lito2: "LMT", lito3: "LMT_MG", k: 14.25 },
  { clase: "Sedimentarias", lito1: "LMT", lito2: "LMT", lito3: "LMT_S", k: 14.84 },
  { clase: "Sedimentarias", lito1: "LMT", lito2: "LMT", lito3: "LMT_C", k: 16.83 },
  { clase: "Sedimentarias", lito1: "LMT", lito2: "LMT", lito3: "LMT_U", k: 14.84 },
  { clase: "Sedimentarias", lito1: "SHL", lito2: "HFL", lito3: "SHL_MA", k: 14.84 },
  { clase: "Metamórficas", lito1: "LMT", lito2: "GSK", lito3: "Varios", k: 11.15 },
  { clase: "Metamórficas", lito1: "LMT", lito2: "PSK", lito3: "Varios", k: 12.63 },
  { clase: "Metamórficas", lito1: "LMT", lito2: "MSK", lito3: "Varios", k: 12.63 },
  { clase: "Metamórficas", lito1: "LMT", lito2: "ESK", lito3: "Varios", k: 12.63 },
  { clase: "Metamórficas", lito1: "LMT", lito2: "MBC", lito3: "Varios", k: 11.78 },
  { clase: "Metamórficas", lito1: "LMT", lito2: "MBL", lito3: "Varios", k: 13.34 },
  { clase: "Metamórficas", lito1: "SHL", lito2: "HFL", lito3: "-", k: 12.63 },
  { clase: "Metamórficas", lito1: "SND", lito2: "QZT", lito3: "-", k: 12.63 },
  { clase: "Brechas", lito1: "TBX", lito2: "TBX", lito3: "TBX", k: 13.72 },
  { clase: "Brechas", lito1: "HBX", lito2: "HBX", lito3: "HBX", k: 11.41 },
  { clase: "Brechas", lito1: "MBX / varios", lito2: "MBX", lito3: "MBX", k: 11.41 },
  { clase: "Endoskarn", lito1: "MZM", lito2: "EPG", lito3: "-", k: 9.87 },
  { clase: "Endoskarn", lito1: "MZM", lito2: "EGT", lito3: "-", k: 9.87 }
];

export const NOMINAL_DIAMETERS: Record<string, number> = {
  BQ: 36.5,
  NQ: 47.6,
  HQ: 61.1,
  HQ3: 61.1,
  PQ: 85.0
};

export interface LithologyCascadeResult {
  lito1: string;
  lito2: string;
  lito3: string;
  clase: string;
  k: number;
}

export function resolveLithologyCascade(
  lito1: string,
  lito2: string,
  lito3: string,
  changedField: 'lito1' | 'lito2' | 'lito3' | 'litologia_1' | 'litologia_2' | 'litologia_3',
  newValue: string
): LithologyCascadeResult {
  const norm = (s: string) => (s || "").trim().toUpperCase();
  const clean = (s: string) => norm(s).replace(/[\s_/-]/g, ""); // Normalización robusta

  const fieldMap: Record<string, 'lito1' | 'lito2' | 'lito3'> = {
    'lito1': 'lito1', 'litologia_1': 'lito1',
    'lito2': 'lito2', 'litologia_2': 'lito2',
    'lito3': 'lito3', 'litologia_3': 'lito3'
  };
  const stdField = fieldMap[changedField];

  let nextL1 = lito1;
  let nextL2 = lito2;
  let nextL3 = lito3;

  const checkIsValid = (l1Val: string, l2Val: string, l3Val: string) => {
    return PLT_LITHO_TABLE.some(
      item => clean(item.lito1) === clean(l1Val) &&
        clean(item.lito2) === clean(l2Val) &&
        (clean(item.lito3) === clean(l3Val) || clean(item.lito3) === "VARIOS" || clean(item.lito3) === "-")
    );
  };

  const cleanVal = clean(newValue);

  if (stdField === 'lito3') {
    nextL3 = newValue === "-1" ? "-" : newValue;
    const isValid = checkIsValid(nextL1, nextL2, nextL3);
    if (!isValid) {
      const match = PLT_LITHO_TABLE.find(item => clean(item.lito3) === cleanVal);
      if (match) {
        nextL1 = match.lito1;
        nextL2 = match.lito2;
      }
    }
  } else if (stdField === 'lito2') {
    nextL2 = newValue === "-1" ? "-" : newValue;
    const isValid = checkIsValid(nextL1, nextL2, nextL3);
    if (!isValid) {
      let match = PLT_LITHO_TABLE.find(
        item => clean(item.lito2) === cleanVal && (clean(item.lito3) === clean(nextL3) || clean(item.lito3) === "VARIOS")
      );
      if (!match) {
        match = PLT_LITHO_TABLE.find(item => clean(item.lito2) === cleanVal);
      }
      if (match) {
        nextL1 = match.lito1;
        nextL3 = match.lito3 === "Varios" ? "-" : match.lito3;
      }
    }
  } else if (stdField === 'lito1') {
    nextL1 = newValue;
    const isValid = checkIsValid(nextL1, nextL2, nextL3);
    if (!isValid) {
      let match = PLT_LITHO_TABLE.find(
        item => clean(item.lito1) === cleanVal && clean(item.lito2) === clean(nextL2)
      );
      if (!match) {
        match = PLT_LITHO_TABLE.find(item => clean(item.lito1) === cleanVal);
      }
      if (match) {
        nextL2 = match.lito2;
        nextL3 = match.lito3 === "Varios" ? "-" : match.lito3;
      }
    }
  }

  let matchRow = PLT_LITHO_TABLE.find(
    item => clean(item.lito1) === clean(nextL1) && clean(item.lito2) === clean(nextL2) && clean(item.lito3) === clean(nextL3)
  );

  if (!matchRow) {
    matchRow = PLT_LITHO_TABLE.find(
      item => clean(item.lito1) === clean(nextL1) && clean(item.lito2) === clean(nextL2) && (clean(item.lito3) === "VARIOS" || clean(item.lito3) === "-" || clean(item.lito3) === "")
    );
  }

  if (!matchRow) {
    matchRow = PLT_LITHO_TABLE.find(item => clean(item.lito1) === clean(nextL1));
  }

  const finalMatch = matchRow || { clase: "Intrusivas", k: 10.0 };

  return {
    lito1: nextL1,
    lito2: nextL2,
    lito3: nextL3,
    clase: finalMatch.clase,
    k: finalMatch.k
  };
}

// Opciones de selección globales para Litologías
export const LITO1_OPTIONS = ['MZB', 'MBF1', 'MBF2', 'MZM', 'MZH', 'MZD', 'MZQ', 'AN', 'LMT', 'SHL', 'SND', 'TBX', 'HBX', 'MBX / varios'];
export const LITO2_OPTIONS = ['MZB', 'MBF', 'MZM', 'MZH', 'MZD', 'MZQ', 'AN', 'LMT', 'HFL', 'GSK', 'PSK', 'MSK', 'ESK', 'MBC', 'MBL', 'QZT', 'TBX', 'HBX', 'MBX', 'EPG', 'EGT'];
export const LITO3_OPTIONS = ['MZB_EQ', 'MZB_P', 'MBF1', 'MBF2', 'MBF_P', 'MZM_F', 'MZM_M', 'MZH_1', 'MZH_2', 'MZD', 'MZQ', 'LAM', 'LMT_M', 'LMT_MG', 'LMT_S', 'LMT_C', 'LMT_U', 'SHL_MA', '-', 'TBX', 'HBX', 'MBX'];

// Opciones de catálogos geotécnicos estructuradas
export const RESISTENCIA_OPTIONS = [...Object.keys(STRENGTH_CATALOG), "-1"];
export const RELLENO_OPTIONS = [...Object.keys(RELLENO_CATALOG), "-1"];
export const INTEMPERISMO_OPTIONS = ["UWF", "SWD", "MWM", "HWA", "CWC", "RS", "-1"];
export const AGUA_OPTIONS = Object.keys(GROUNDWATER_CATALOG);
export const ORIENTACION_OPTIONS = ["N", "S", "X"];
export const ESTRUCTURA_OPTIONS = [...Object.keys(STRUCTURE_CATALOG), "-1"];

/**
 * Normaliza cualquier valor de resistencia (ej: 0..6, "0".."6", "r4", "R4") a su código canónico ("R0".."R6" o "-1")
 */
export function normalizeStrength(val: any): string {
  if (val === undefined || val === null) return '-1';
  const str = String(val).trim().toUpperCase();
  if (!str || str === '-1' || str === 'NONE' || str === 'S/D' || str === '-' || str === 'NULL') return '-1';
  if (/^[0-6]$/.test(str)) {
    return `R${str}`;
  }
  if (/^R[0-6]$/.test(str)) {
    return str;
  }
  return '-1';
}