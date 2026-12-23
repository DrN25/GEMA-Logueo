/**
 * Reusable utility for parsing, mapping, and filtering geotech Excel sheets.
 * Handles large volume sheets by pre-filtering in memory and prevents collisions.
 */

export interface RawExcelData {
  headers: string[];
  rows: any[][];
  headerRowIndex: number;
}

export interface MappingField {
  key: string;
  label: string;
  required: boolean;
  synonyms: string[];
}

export const EXPECTED_FIELDS: MappingField[] = [
  { key: 'taladro', label: 'Taladro / Sondaje', required: true, synonyms: ['taladro', 'sondaje', 'drillhole', 'holeid', 'taladroid'] },
  { key: 'de', label: 'Desde (de:)', required: true, synonyms: ['de', 'desde', 'de(m)', 'desde(m)', 'from', 'depthfrom'] },
  { key: 'a', label: 'Hasta (a:)', required: true, synonyms: ['a', 'hasta', 'a(m)', 'hasta(m)', 'to', 'depthto'] },
  { key: 'rec_m', label: 'Long. Recuperada (m)', required: true, synonyms: ['longitudrecuperadam', 'recuperacionm', 'recm', 'recupm', 'recuperacion', 'recuperada', 'longitudrecuperada', 'longitudrecuperdadam', 'longitudrecuperdada'] },
  { key: 'rqd_m', label: 'RQD (m)', required: true, synonyms: ['rqdm', 'rqd', 'rqdmfragmentos10cm', 'frag10cmm', 'rqdsumfrags10cmm', 'fragmentos10cmm', 'rqdsumfragsmayorigual10cmm', 'fragmayorigual10cmm', 'fragsmayor10cmm', 'fragmayor10cmm', 'sumfragsmayorigual10cmm', 'sumfragsmayor10cmm'] },
  { key: 'lrf_m', label: 'Roca Fracturada (m)', required: false, synonyms: ['longitudrocafracturadam', 'lrfm', 'lrf', 'longitudrocafracturada', 'rocafracturadam', 'rocafracturada'] },
  { key: 'small_frag_m', label: 'Frag. < 10cm (m)', required: false, synonyms: ['sumfragsmenor10cmquenoentranalrqdm', 'sumfrags10cmquenoentranalrqd', 'sumfrags10cmquenoentranalrqdm', 'frags10cmquenoentranalrqdm', 'smallfragm', 'smallfrag', 'fragmenor10cmm', 'fragmentosmenores10cm', 'fragmenores10cm'] },
  { key: 'frac_nat', label: 'N° Fracturas Natural.', required: false, synonyms: ['ndefracnaturales', 'nfracnatur', 'nfracnaturales', 'fracnat', 'fracturasnaturales', 'naturales'] },
  { key: 'lito1', label: 'Litología 1', required: true, synonyms: ['lito1', 'lito12023', 'litologia1', 'litologia12023', 'litologia'] },
  { key: 'lito2', label: 'Litología 2', required: false, synonyms: ['lito2', 'lito22023', 'litologia2', 'litologia22023'] },
  { key: 'lito3', label: 'Litología 3', required: false, synonyms: ['lito3', 'lito32023', 'litologia3', 'litologia32023'] },
  { key: 'resistencia', label: 'Resist. Estimada (ISRM)', required: true, synonyms: ['resistencia', 'resistestimadaisrm', 'resistmaxestimadaisrm', 'resistestimada', 'resistmax', 'resist', 'dureza', 'isrm', 'durezamaterial'] },
  { key: 'orientacion', label: 'Línea de Orientac.', required: false, synonyms: ['lineadeorientacion', 'lineadeorientac', 'orientacion', 'orientacionlinea'] },
  { key: 'offset', label: 'Offset / Desfase', required: false, synonyms: ['desplazamiento0360offsetoffset', 'offset', 'desfase'] },
  { key: 'tipo_est1', label: 'Estructura Tipo 1', required: false, synonyms: ['tipodeestruct', 'tipoestructura1', 'tipoest1', 'estructura1'] },
  { key: 'tipo_est2', label: 'Estructura Tipo 2', required: false, synonyms: ['tipodeestruct2', 'tipoestructura2', 'tipoest2', 'estructura2'] },
  { key: 'frac_buz30', label: 'Buz < 30°', required: false, synonyms: ['nfracnatbuz30', 'nfracnaturalbuz30', 'buz30', 'naturalesbuz30'] },
  { key: 'frac_buz60', label: '30° < Buz < 60°', required: false, synonyms: ['nfracn30buz60', 'nfracnatural30buz60', 'buz3060', 'buz30a60'] },
  { key: 'frac_buz90', label: 'Buz > 60°', required: false, synonyms: ['nfracnatbuz60', 'nfracnaturalbuz60', 'buz60', 'nfracnatbuz90', 'nfracnaturalbuz90', 'buz90'] },
  { key: 'abertura', label: 'Abertura (mm)', required: false, synonyms: ['aberturamm', 'aberturamm', 'abertura', 'abert'] },
  { key: 'rugosidad', label: 'Rugosidad (ISRM)', required: false, synonyms: ['rugosidadisrm', 'rugosidad', 'rugos'] },
  { key: 'jrc10', label: 'JRC10', required: false, synonyms: ['jrc10', 'jrc', 'jrc10rugosidad'] },
  { key: 'intemperismo', label: 'Grado Intemp. (ISRM)', required: false, synonyms: ['gradointempisrm', 'gradointemp', 'intemperismo', 'alteracion', 'weathering'] },
  { key: 'relleno1', label: 'Tipo Relleno 1', required: false, synonyms: ['tipoderelleno1', 'relleno1', 'tiporelleno1'] },
  { key: 'relleno2', label: 'Tipo Relleno 2', required: false, synonyms: ['tipoderelleno2', 'relleno2', 'tiporelleno2'] },
  { key: 'espesor', label: 'Espesor Relleno (mm)', required: false, synonyms: ['espesorrellenomm', 'espesorrelleno', 'espesor', 'espesormm'] },
  { key: 'agua_obs', label: 'Presencia Agua (ISRM)', required: false, synonyms: ['presenciadeaguaisrm', 'presenaguaisrm', 'presenciaagua', 'aguaobs', 'agua'] },
  { key: 'turno', label: 'Turno', required: false, synonyms: ['turno', 'shift'] },
  { key: 'perf', label: 'Perf. (Avance m)', required: false, synonyms: ['perf', 'perfm', 'perforacion', 'avance', 'avancem'] },
  { key: 'sum_frags_total', label: "∑ RQD+LRF+Frag's", required: false, synonyms: ['sumrqdlrfsumfrags10cm', 'sumrqdlrfquenoentranalrqdm', 'sumrqdlrffrags10cm', 'rqdlrffrags', 'rqdlrfsumfrags10cm'] },
  { key: 'sum_frac_nat', label: '∑ Fracturas Natural.', required: false, synonyms: ['sumfracturasnaturales', 'sumfracnat', 'sumfn'] },
  { key: 'fecha', label: 'Fecha', required: false, synonyms: ['fecha', 'date', 'fechalog'] },
  { key: 'proyecto', label: 'Proyecto', required: false, synonyms: ['proyecto', 'project', 'proy'] },
  { key: 'comentarios', label: 'Comentarios', required: false, synonyms: ['comentarios', 'comentario', 'observaciones', 'observacion', 'comments'] },
  { key: 'campana', label: 'Campaña / Año', required: false, synonyms: ['campana', 'anio', 'campan', 'campaign', 'year'] }
];

export function normalizeHeader(str: any): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .toLowerCase()
    .replace(/%/g, 'pct')
    .replace(/≥/g, 'mayorigual')
    .replace(/≤/g, 'menorigual')
    .replace(/>=/g, 'mayorigual')
    .replace(/<=/g, 'menorigual')
    .replace(/>/g, 'mayor')
    .replace(/</g, 'menor')
    .replace(/[∑Σσς]/g, 'sum')
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove accents
    .replace(/[^a-z0-9]/g, "")      // Keep only letters/numbers
    .trim();
}

/**
 * Scans the first 15 rows of the parsed sheet grid to identify which row behaves like headers.
 * Selects the row containing the maximum number of matched geotech column names.
 */
export function findHeaderRow(rows: any[][]): number {
  let bestRowIndex = 0;
  let maxMatches = -1;

  // Scan top 15 rows
  const maxScanRows = Math.min(HEADER_SCAN_ROWS, rows.length);
  for (let r = 0; r < maxScanRows; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    let matches = 0;
    const normalizedCells = row.map(cell => normalizeHeader(cell));

    // Count how many expected fields match at least one cell in this row
    EXPECTED_FIELDS.forEach(field => {
      const hasMatch = field.synonyms.some(synonym =>
        normalizedCells.some(cellVal => cellVal === synonym)
      );
      if (hasMatch) matches++;
    });

    if (matches > maxMatches) {
      maxMatches = matches;
      bestRowIndex = r;
    }
  }

  return bestRowIndex;
}

/**
 * Suggests an initial mapping from EXPECTED_FIELDS keys to index of headers in the sheet.
 * Prevents multiple keys from mapping to the same index by priorizing exact matches first.
 */
export function suggestMapping(headers: string[]): Record<string, number> {
  const mapping: Record<string, number> = {};
  const normalizedHeaders = headers.map(h => normalizeHeader(h));
  const usedIndices = new Set<number>();

  // Helper to match fields
  const matchField = (field: MappingField, prioritizeExact: boolean) => {
    // Try exact matches first
    for (let i = 0; i < normalizedHeaders.length; i++) {
      if (usedIndices.has(i)) continue;
      const normHeader = normalizedHeaders[i];
      if (normHeader === field.key) {
        mapping[field.key] = i;
        usedIndices.add(i);
        return true;
      }
    }

    if (prioritizeExact) return false;

    // Try synonym matches
    for (const synonym of field.synonyms) {
      for (let i = 0; i < normalizedHeaders.length; i++) {
        if (usedIndices.has(i)) continue;
        const normHeader = normalizedHeaders[i];
        if (normHeader === synonym) {
          mapping[field.key] = i;
          usedIndices.add(i);
          return true;
        }
      }
    }

    // Try substring matching as fallback
    for (let i = 0; i < normalizedHeaders.length; i++) {
      if (usedIndices.has(i)) continue;
      const normHeader = normalizedHeaders[i];
      const hasSubstring = field.synonyms.some(syn => normHeader.includes(syn) || syn.includes(normHeader));
      if (hasSubstring && normHeader.length > 2) {
        mapping[field.key] = i;
        usedIndices.add(i);
        return true;
      }
    }

    return false;
  };

  // Step 1: Prioritize exact key name matches (e.g. "de", "a", "rqd_m")
  EXPECTED_FIELDS.forEach(field => {
    matchField(field, true);
  });

  // Step 2: Try synonym and substring matches
  EXPECTED_FIELDS.forEach(field => {
    if (mapping[field.key] === undefined) {
      matchField(field, false);
    }
  });

  return mapping;
}

export interface ImportSummary {
  totalRows: number;
  uniqueTaladros: string[];
  uniqueCampanas: string[];
  rowsByTaladro: Record<string, any[]>;
}

/**
 * Parses and filters a massive sheet data grid, returning unique groups and counts.
 */
export function processExcelData(
  rows: any[][],
  headerRowIndex: number,
  mappings: Record<string, number>
): ImportSummary {
  const rowsByTaladro: Record<string, any[]> = {};
  const taladrosSet = new Set<string>();
  const campanasSet = new Set<string>();
  let validRowsCount = 0;

  // Start parsing from row after headers
  for (let r = headerRowIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    // Extract basic fields
    const getVal = (key: string) => {
      const idx = mappings[key];
      return idx !== undefined ? row[idx] : undefined;
    };

    // Skip row if it doesn't have start/end depths
    const deVal = getVal('de');
    const aVal = getVal('a');
    if (deVal === undefined || deVal === null || deVal === '' ||
      aVal === undefined || aVal === null || aVal === '') {
      continue;
    }

    // Extract Taladro and Campana names (use default if missing)
    let taladroName = String(getVal('taladro') || '').trim();
    if (!taladroName || taladroName === 'Comentarios' || taladroName === 'None') {
      // Look for a fallback or default
      taladroName = 'FEGT-SIN-NOMBRE';
    }

    let campanaName = String(getVal('campana') || '').trim();
    if (!campanaName || campanaName === 'None') {
      campanaName = '';
    }

    taladrosSet.add(taladroName);
    if (campanaName) campanasSet.add(campanaName);

    // Build the raw mapped object
    const rawRecord: Record<string, any> = {};
    EXPECTED_FIELDS.forEach(field => {
      const idx = mappings[field.key];
      rawRecord[field.key] = idx !== undefined ? row[idx] : undefined;
    });

    if (!rowsByTaladro[taladroName]) {
      rowsByTaladro[taladroName] = [];
    }
    rowsByTaladro[taladroName].push(rawRecord);
    validRowsCount++;
  }

  return {
    totalRows: validRowsCount,
    uniqueTaladros: Array.from(taladrosSet).sort(),
    uniqueCampanas: Array.from(campanasSet).sort(),
    rowsByTaladro
  };
}

export const EXPECTED_STRUCT_FIELDS: MappingField[] = [
  { key: 'taladro', label: 'Taladro / Sondaje', required: true, synonyms: ['taladro', 'sondaje', 'drillhole', 'holeid', 'taladroid'] },
  { key: 'de', label: 'Desde / De (m)', required: false, synonyms: ['de', 'desde', 'dem', 'desdem', 'from'] },
  { key: 'a', label: 'Hasta / A (m)', required: false, synonyms: ['a', 'hasta', 'am', 'hastam', 'to'] },
  { key: 'corrida', label: 'Corrida (Avance)', required: false, synonyms: ['corrida', 'corridam', 'avance'] },
  { key: 'profundidad', label: 'Profundidad (m)', required: true, synonyms: ['profundidad', 'profundidadm', 'depth', 'depthm', 'prof'] },
  { key: 'litologia', label: 'Litología', required: false, synonyms: ['litologia', 'lito', 'litho', 'lito1', 'litologia1'] },
  { key: 'tipo_estructura', label: 'Tipo Estructura', required: true, synonyms: ['tipodeestructura', 'tipoestructura', 'tipoest', 'estructura', 'structuretype', 'structtype'] },
  { key: 'alfa', label: 'Alfa (deg)', required: true, synonyms: ['alfa', 'alpha', 'buzamientoalfa', 'alfao', 'alfae'] },
  { key: 'beta', label: 'Beta (deg)', required: false, synonyms: ['beta', 'buzamientobeta', 'betao', 'betae'] },
  { key: 'dip', label: 'Dip (°) (Tradicional)', required: false, synonyms: ['dip', 'inclinacion', 'dipdeg', 'inc'] },
  { key: 'azimuth', label: 'Azimut (°) (Tradicional)', required: false, synonyms: ['azimuth', 'azimut', 'azimutm', 'azi', 'azm'] },
  { key: 'forma', label: 'Forma', required: true, synonyms: ['forma', 'shape'] },
  { key: 'rugosidad', label: 'Rugosidad (ISRM)', required: true, synonyms: ['rugosidadisrm', 'rugosidad', 'roughness'] },
  { key: 'jrc10', label: 'JNRC10 / JRC', required: false, synonyms: ['jrc10', 'jnrc10', 'jrc', 'jrc10rugosidad'] },
  { key: 'abertura', label: 'Abertura (mm)', required: false, synonyms: ['abertura', 'aberturamm', 'aperture', 'aperturemm'] },
  { key: 'weathering', label: 'Grado Intemp. (ISRM)', required: false, synonyms: ['weathering', 'gradointempisrm', 'gradointemp', 'intemperismo', 'meteorizacion'] },
  { key: 'espesor', label: 'Espesor Relleno (mm)', required: false, synonyms: ['espesorrellenomm', 'espesorrelleno', 'espesor', 'espesormm', 'thickness'] },
  { key: 'relleno1', label: 'Relleno 1', required: false, synonyms: ['relleno1', 'relleno_1', 'tipoderelleno1', 'tiporelleno1'] },
  { key: 'relleno2', label: 'Relleno 2', required: false, synonyms: ['relleno2', 'relleno_2', 'tipoderelleno2', 'tiporelleno2'] },
  { key: 'dureza_pared', label: 'Dureza Pared (ISRM)', required: false, synonyms: ['durezadepared', 'durezadepareddeestructura', 'durezapared', 'wallstrength', 'dureza'] },
  { key: 'agua', label: 'Presen. Agua (ISRM)', required: false, synonyms: ['presenaguaisrm', 'presenciadeaguaisrm', 'agua', 'aguaobs', 'water'] },
  { key: 'geotecnico', label: 'Geotécnico', required: false, synonyms: ['geotecnico', 'geologo', 'loggedby', 'geotechnician'] },
  { key: 'comentario', label: 'Comentario / Intervalo', required: false, synonyms: ['comentarios', 'comentario', 'intervalocomentario', 'observacion', 'observaciones', 'remarks'] },
  { key: 'proyecto', label: 'Proyecto', required: false, synonyms: ['proyecto', 'project', 'proy'] }
];

export const EXPECTED_RMR_FIELDS: MappingField[] = [
  { key: 'sondaje', label: 'Taladro / Sondaje', required: true, synonyms: ['sondaje', 'taladro', 'drillhole', 'holeid', 'taladroid'] },
  { key: 'corrida', label: 'N° Corrida', required: true, synonyms: ['corrida', 'run', 'nrocorrida', 'numcorrida'] },
  { key: 'lito1', label: 'Litho 1', required: true, synonyms: ['litho1', 'lito1', 'litologia1'] },
  { key: 'lito2', label: 'Litho 2', required: false, synonyms: ['litho2', 'lito2', 'litologia2'] },
  { key: 'lito3', label: 'Litho 3', required: false, synonyms: ['litho3', 'lito3', 'litologia3'] },
  { key: 'de', label: 'Desde (m)', required: true, synonyms: ['desde', 'desdem', 'de', 'from'] },
  { key: 'a', label: 'Hasta (m)', required: true, synonyms: ['hasta', 'hastam', 'a', 'to'] },
  { key: 'long_corrida', label: 'Long. Corrida (m)', required: true, synonyms: ['longcorrida', 'longcorridam', 'longitudcorrida', 'longitudcorridam'] },
  { key: 'rec_m', label: 'Rec (m)', required: true, synonyms: ['recm', 'rec', 'recuperada', 'recuperacionm'] },
  { key: 'rec_pct', label: 'Rec (%)', required: true, synonyms: ['recpct', 'rec%', 'recuperacion%'] },
  { key: 'rqd_m', label: 'RQD (m)', required: true, synonyms: ['rqdm', 'rqd'] },
  { key: 'rqd_pct', label: 'RQD (%)', required: true, synonyms: ['rqdpct', 'rqd%'] },
  { key: 'lrf_m', label: 'Long. Tramo fracturado (m)', required: true, synonyms: ['longtramofracturadom', 'lrfm', 'lrf'] },
  { key: 'frf', label: 'FRF (zonas trituradas)', required: true, synonyms: ['frf', 'frfzonastrituradas'] },
  { key: 'frac_nat', label: 'Fracturas naturales', required: true, synonyms: ['fracturasnaturales', 'fracnat', 'fn'] },
  { key: 'total_frac', label: 'Total de Fracturas', required: true, synonyms: ['toraldefracturas', 'totaldefracturas', 'totalfracturas'] },
  { key: 'ff_1m', label: 'FF/1m', required: true, synonyms: ['ff1m', 'ff/1m'] },
  { key: 'espaciamiento_mm', label: 'Espaciamiento (mm)', required: true, synonyms: ['espaciamientomm', 'espaciamiento'] },
  { key: 'resistencia', label: 'Resistencia', required: true, synonyms: ['resistencia', 'resistisrm'] },
  { key: 'tipo_estructura', label: 'Tipo de Estructura', required: true, synonyms: ['tipodeestructura', 'tipoestructura'] },
  { key: 'abertura_mm', label: 'Abertura (mm)', required: true, synonyms: ['aberturamm', 'abertura'] },
  { key: 'rugosidad', label: 'Rugosidad', required: true, synonyms: ['rugosidad', 'rugosidadisrm'] },
  { key: 'relleno', label: 'Relleno', required: true, synonyms: ['relleno', 'tiporelleno'] },
  { key: 'clasificacion_relleno', label: 'Clasificación Relleno', required: true, synonyms: ['clasificacionrelleno', 'clasifrelleno'] },
  { key: 'intemperismo', label: 'Intemperismo', required: true, synonyms: ['intemperismo', 'alteracion', 'weathering'] },
  { key: 'jrc10', label: 'JRC10', required: true, synonyms: ['jrc10', 'jrc'] },
  { key: 'espesor_relleno', label: 'Espesor de relleno', required: true, synonyms: ['espesorderelleno', 'espesorrellenomm', 'espesorrelleno'] },
  { key: 'presencia_agua', label: 'Presencia de Agua', required: false, synonyms: ['presenciadeagua', 'presenciaagua', 'agua'] },
  { key: 'rmr76', label: "RMR'76 Total", required: false, synonyms: ['rmr76', 'rmr76total', "rmr'76"] },
  { key: 'rmr89', label: "RMR'89 Total", required: false, synonyms: ['rmr89', 'rmr89total', "rmr'89"] }
];

export const EXPECTED_PLT_FIELDS: MappingField[] = [
  { key: 'taladro', label: 'Taladro / Sondaje', required: true, synonyms: ['taladro', 'sondaje', 'drillhole', 'holeid', 'taladroid'] },
  { key: 'campana', label: 'Campaña / Año', required: false, synonyms: ['campana', 'campaña', 'campaign', 'year', 'anio'] },
  { key: 'fecha', label: 'Fecha', required: false, synonyms: ['fecha', 'date'] },
  { key: 'nro_muestra', label: 'Nro Muestra', required: true, synonyms: ['nromuestra', 'nro_muestra', 'nromuest', 'muestra', 'sample', 'sampleno'] },
  { key: 'nro_caja', label: 'Nro Caja', required: false, synonyms: ['nrocaja', 'nro_caja', 'caja', 'box', 'boxno'] },
  { key: 'corrida_desde', label: 'Corrida Desde (m)', required: false, synonyms: ['corridadesde', 'corrida_desde', 'run_from', 'c_desde', 'corridadesdem'] },
  { key: 'corrida_hasta', label: 'Corrida Hasta (m)', required: false, synonyms: ['corridahasta', 'corrida_hasta', 'run_to', 'c_hasta', 'corridahastam'] },
  { key: 'from_m', label: 'From (de: m)', required: true, synonyms: ['from', 'desde', 'de', 'from_m', 'de_m', 'fromm', 'dem'] },
  { key: 'to_m', label: 'To (a: m)', required: true, synonyms: ['to', 'hasta', 'a', 'to_m', 'a_m', 'tom', 'am'] },
  { key: 'este_m', label: 'Este (m)', required: false, synonyms: ['este_m', 'estem', 'este', 'east', 'east_m', 'eastings', 'easting'] },
  { key: 'norte_m', label: 'Norte (m)', required: false, synonyms: ['norte_m', 'nortem', 'norte', 'north', 'north_m', 'northings', 'northing'] },
  { key: 'elevacion_msnm', label: 'Elevación (msnm)', required: false, synonyms: ['elevacion_msnm', 'elevacionmsnm', 'elevacion', 'elevation', 'cota', 'msnm', 'z'] },
  { key: 'tipo_de_ensayo', label: 'Tipo de Ensayo', required: true, synonyms: ['tipo_de_ensayo', 'tipodeensayo', 'tipo_ensayo', 'tipoensayo', 'test_type', 'testtype'] },
  { key: 'diametro_taladro_nominacion', label: 'Diám. Taladro (Nom)', required: false, synonyms: ['diametro_taladro_nominacion', 'diametrotaladronominacion', 'diametro_nominacion', 'diametro_taladro', 'diametrotaladro', 'size', 'diametrodetaladro', 'diametro_de_taladro'] },
  { key: 'd_mm', label: 'D (mm)', required: true, synonyms: ['d_mm', 'dmm', 'd', 'diametro_mm', 'diametromm', 'caliper_mm'] },
  { key: 'p_instr_kn', label: 'P instr (kN)', required: true, synonyms: ['p_instr_kn', 'pinstrkn', 'p_instr', 'pinstr', 'p_kn', 'load_kn', 'load', 'carga_kn', 'carga'] },
  { key: 'tipo_rotura_code', label: 'Tipo de Rotura', required: false, synonyms: ['tipo_rotura_code', 'tiporoturacode', 'tipo_rotura', 'rotura_tipo', 'failure_type', 'failurecode', 'tipoderotura', 'tiporotura'] },
  { key: 'direccion_rotura_code', label: 'Dirección Rotura', required: false, synonyms: ['direccion_rotura_code', 'direccionroturacode', 'direccion_rotura', 'rotura_direccion', 'failure_dir', 'direccionderotura', 'direccionrotura'] },
  { key: 'ejecutadoPor', label: 'Ejecutado por', required: false, synonyms: ['ejecutadopor', 'ejecutado', 'usuario', 'tested_by', 'testedby'] },
  { key: 'observaciones', label: 'Observaciones', required: false, synonyms: ['observaciones', 'observacion', 'comentarios', 'comentario', 'comments', 'remarks'] }
];

export const EXPECTED_SURVEY_FIELDS: MappingField[] = [
  {
    key: 'taladro',
    label: 'Taladro / HOLEID',
    required: true,
    synonyms: [
      'holeid', 'hole_id', 'bhid', 'dhid', 'taladro', 'sondaje',
      'cod_sondaje', 'codigo_sondaje', 'codigo_taladro', 'id_sondaje', 'id_taladro',
      'drillhole', 'drill_hole', 'taladroid', 'hole_name', 'hole', 'codigo', 'id'
    ]
  },
  {
    key: 'depth',
    label: 'Profundidad (m)',
    required: true,
    synonyms: [
      'depth', 'profundidad', 'depth_m', 'profundidad_m', 'prof_m', 'prof',
      'measured_depth', 'md', 'at', 'at_m', 'distancia', 'distance', 'longitud', 'length'
    ]
  },
  {
    key: 'dip',
    label: 'Dip / Inclinación (°)',
    required: true,
    synonyms: [
      'dip', 'inclinacion', 'dip_deg', 'inclinacion_deg', 'dip_grados', 'inclinacion_grados',
      'incl', 'inc', 'plunge', 'buzamiento', 'angulo_dip'
    ]
  },
  {
    key: 'azimuth',
    label: 'Azimut UTM (°)',
    required: true,
    synonyms: [
      'azimuth', 'azimut', 'azim_utm', 'azimut_utm', 'azimuth_utm', 'azimutm',
      'brg_utm', 'bearing', 'brg', 'azim', 'azi', 'azm', 'az', 'dir',
      'azimuth_deg', 'azimut_deg', 'rumbo', 'azimut_real', 'true_azimuth'
    ]
  }
];

const COLLAR_TALADRO_SYNONYMS = [
  'holeid', 'hole_id', 'bhid', 'dhid', 'taladro', 'sondaje',
  'cod_sondaje', 'codigo_sondaje', 'codigo_taladro', 'id_sondaje', 'id_taladro',
  'drillhole', 'drill_hole', 'taladroid', 'hole_name', 'nombre_sondaje',
  'hole', 'codigo', 'id'
];

export type CollarImportTarget = 'PROYECTADO' | 'OFICIAL';

export function getCollarMappingFields(target: CollarImportTarget = 'OFICIAL'): MappingField[] {
  const isProy = target === 'PROYECTADO';
  return [
    {
      key: 'taladro',
      label: 'Taladro / HOLEID',
      required: true,
      synonyms: COLLAR_TALADRO_SYNONYMS
    },
    {
      key: 'este',
      label: isProy ? 'Este Proyectado (m)' : 'Este Oficial (m)',
      required: true,
      synonyms: isProy
        ? [
            'este_proyectado', 'este_proy', 'east_proy', 'east_planned', 'planned_east',
            'x_proy', 'x_plan', 'collar_este_proyectado', 'este_planificado',
            'este_m', 'east_m', 'este', 'east', 'east_utm', 'este_utm',
            'x_utm', 'utme', 'utm_e', 'easting', 'coord_este', 'coordenada_este',
            'coord_x', 'coordenada_x', 'x'
          ]
        : [
            'este_oficial', 'este_real', 'este_final', 'east_actual', 'east_final',
            'collar_este', 'este_collar',
            'este_m', 'east_m', 'este', 'east', 'east_utm', 'este_utm',
            'x_utm', 'utme', 'utm_e', 'easting', 'coord_este', 'coordenada_este',
            'coord_x', 'coordenada_x', 'x'
          ]
    },
    {
      key: 'norte',
      label: isProy ? 'Norte Proyectado (m)' : 'Norte Oficial (m)',
      required: true,
      synonyms: isProy
        ? [
            'norte_proyectado', 'norte_proy', 'north_proy', 'north_planned', 'planned_north',
            'y_proy', 'y_plan', 'collar_norte_proyectado', 'norte_planificado',
            'norte_m', 'north_m', 'norte', 'north', 'north_utm', 'norte_utm',
            'y_utm', 'utmn', 'utm_n', 'northing', 'coord_norte', 'coordenada_norte',
            'coord_y', 'coordenada_y', 'y'
          ]
        : [
            'norte_oficial', 'norte_real', 'norte_final', 'north_actual', 'north_final',
            'collar_norte', 'norte_collar',
            'norte_m', 'north_m', 'norte', 'north', 'north_utm', 'norte_utm',
            'y_utm', 'utmn', 'utm_n', 'northing', 'coord_norte', 'coordenada_norte',
            'coord_y', 'coordenada_y', 'y'
          ]
    },
    {
      key: 'cota',
      label: isProy ? 'Cota Proyectada (msnm)' : 'Cota Oficial (msnm)',
      required: true,
      synonyms: isProy
        ? [
            'cota_proyectada', 'cota_proyectado', 'cota_proy', 'rl_proy', 'elev_proy',
            'z_proy', 'planned_rl', 'planned_elev', 'collar_cota_proyectado',
            'cota_msnm', 'elevacion_msnm', 'cota_rl', 'rl_m', 'rl_msnm',
            'cota', 'rl', 'elevacion', 'elevation', 'elev', 'z_utm', 'utm_z',
            'msnm', 'altura', 'altitud', 'coord_z', 'coordenada_z', 'z'
          ]
        : [
            'cota_oficial', 'cota_real', 'cota_final', 'rl_actual', 'rl_final',
            'elev_oficial', 'collar_cota', 'cota_collar',
            'cota_msnm', 'elevacion_msnm', 'cota_rl', 'rl_m', 'rl_msnm',
            'cota', 'rl', 'elevacion', 'elevation', 'elev', 'z_utm', 'utm_z',
            'msnm', 'altura', 'altitud', 'coord_z', 'coordenada_z', 'z'
          ]
    },
    {
      key: 'eoh',
      label: isProy ? 'Prof. Final Proyectada (EOH)' : 'Prof. Final EOH (m)',
      required: true,
      synonyms: isProy
        ? [
            'prof_final_proyectada', 'prof_proyectada', 'eoh_proyectado', 'eoh_proyectada',
            'eoh_proy', 'prof_proy', 'planned_depth', 'planned_eoh', 'profundidad_proyectada',
            'eoh', 'prof_final_eoh', 'profundidad_final', 'prof_final', 'prof_total',
            'longitud_total', 'total_depth', 'final_depth', 'max_depth', 'end_of_hole',
            'td', 'profundidad', 'depth'
          ]
        : [
            'prof_final_oficial', 'eoh_oficial', 'eoh_real', 'eoh_final',
            'prof_final_eoh', 'profundidad_final', 'prof_final', 'eoh',
            'final_depth', 'total_depth', 'max_depth', 'end_of_hole',
            'prof_total', 'longitud_total', 'td', 'profundidad', 'depth'
          ]
    },
    {
      key: 'comentarios',
      label: isProy ? 'Comentarios Proyectado' : 'Comentarios Oficial',
      required: false,
      synonyms: isProy
        ? [
            'comentarios_proyectado', 'comentario_proyectado', 'comentarios_proy',
            'obs_proyectado', 'observaciones_proy',
            'comentarios', 'comentario', 'observaciones', 'observacion', 'notas', 'nota',
            'comments', 'comment', 'remarks', 'notes'
          ]
        : [
            'comentarios_oficial', 'comentario_oficial', 'obs_oficial', 'observaciones_oficial',
            'comentarios', 'comentario', 'observaciones', 'observacion', 'notas', 'nota',
            'comments', 'comment', 'remarks', 'notes'
          ]
    }
  ];
}

export const EXPECTED_COLLAR_FIELDS: MappingField[] = getCollarMappingFields('OFICIAL');

export const HEADER_SCAN_ROWS = 15;

export function findHeaderRowGeneric(rows: any[][], expectedFields: MappingField[]): number {
  let bestRowIndex = 0;
  let maxScore = -1;

  const maxScanRows = Math.min(HEADER_SCAN_ROWS, rows.length);
  for (let r = 0; r < maxScanRows; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    let score = 0;
    const normalizedCells = row.map(cell => normalizeHeader(cell));

    expectedFields.forEach(field => {
      const normKey = normalizeHeader(field.key);
      const hasExact =
        (normKey.length > 0 && normalizedCells.some(cellVal => cellVal === normKey)) ||
        field.synonyms.some(synonym => {
          const normSyn = normalizeHeader(synonym);
          return normSyn.length > 0 && normalizedCells.some(cellVal => cellVal === normSyn);
        });

      if (hasExact) {
        score += 2;
        return;
      }

      const hasSubstring = field.synonyms.some(synonym => {
        const normSyn = normalizeHeader(synonym);
        if (normSyn.length < 3) return false;
        return normalizedCells.some(
          cellVal => cellVal.length >= 3 && (cellVal.includes(normSyn) || normSyn.includes(cellVal))
        );
      });
      if (hasSubstring) {
        score += 1;
      }
    });

    if (score > maxScore) {
      maxScore = score;
      bestRowIndex = r;
    }
  }

  return bestRowIndex;
}

export function suggestMappingGeneric(headers: string[], expectedFields: MappingField[]): Record<string, number> {
  const mapping: Record<string, number> = {};
  const normalizedHeaders = headers.map(h => normalizeHeader(h));
  const usedIndices = new Set<number>();

  // Pass 1: exact match on normalized field key
  expectedFields.forEach(field => {
    const normKey = normalizeHeader(field.key);
    if (!normKey) return;
    for (let i = 0; i < normalizedHeaders.length; i++) {
      if (usedIndices.has(i)) continue;
      if (normalizedHeaders[i] === normKey) {
        mapping[field.key] = i;
        usedIndices.add(i);
        return;
      }
    }
  });

  // Pass 2: exact match on normalized synonyms (preserves synonym priority order)
  expectedFields.forEach(field => {
    if (mapping[field.key] !== undefined) return;
    for (const synonym of field.synonyms) {
      const normSyn = normalizeHeader(synonym);
      if (!normSyn) continue;
      for (let i = 0; i < normalizedHeaders.length; i++) {
        if (usedIndices.has(i)) continue;
        if (normalizedHeaders[i] === normSyn) {
          mapping[field.key] = i;
          usedIndices.add(i);
          return;
        }
      }
    }
  });

  // Pass 3: substring match restricted to >= 4 chars and matching digit signatures (prevents lito1/lito2, x/y/z/rl collisions)
  expectedFields.forEach(field => {
    if (mapping[field.key] !== undefined) return;
    for (const synonym of field.synonyms) {
      const normSyn = normalizeHeader(synonym);
      if (normSyn.length < 4) continue;
      const synDigits = normSyn.replace(/[^0-9]/g, '');
      for (let i = 0; i < normalizedHeaders.length; i++) {
        if (usedIndices.has(i)) continue;
        const normHeader = normalizedHeaders[i];
        if (normHeader.length < 4) continue;
        if (normHeader.replace(/[^0-9]/g, '') !== synDigits) continue;
        if (normHeader.includes(normSyn) || normSyn.includes(normHeader)) {
          mapping[field.key] = i;
          usedIndices.add(i);
          return;
        }
      }
    }
  });

  return mapping;
}

export function processExcelDataGeneric(
  rows: any[][],
  headerRowIndex: number,
  mappings: Record<string, number>,
  expectedFields: MappingField[],
  requiredRowCheckKeys: string[]
): ImportSummary {
  const rowsByTaladro: Record<string, any[]> = {};
  const taladrosSet = new Set<string>();
  const campanasSet = new Set<string>();
  let validRowsCount = 0;

  for (let r = headerRowIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    const getVal = (key: string) => {
      const idx = mappings[key];
      return idx !== undefined ? row[idx] : undefined;
    };

    let hasRequiredCheck = true;
    if (requiredRowCheckKeys.length > 0) {
      for (const chkKey of requiredRowCheckKeys) {
        const chkVal = getVal(chkKey);
        if (chkVal === undefined || chkVal === null || String(chkVal).trim() === '') {
          hasRequiredCheck = false;
          break;
        }
      }
    } else {
      hasRequiredCheck = Object.values(mappings).some(idx => {
        const cellVal = idx !== undefined ? row[idx] : undefined;
        return cellVal !== undefined && cellVal !== null && String(cellVal).trim() !== '';
      });
    }
    if (!hasRequiredCheck) {
      continue;
    }

    let taladroName = String(getVal('taladro') || '').trim();
    if (!taladroName || taladroName === 'Comentarios' || taladroName === 'None') {
      taladroName = 'FEGT-SIN-NOMBRE';
    }

    let campanaName = String(getVal('campana') || '').trim();
    if (!campanaName || campanaName === 'None') {
      campanaName = '';
    }

    taladrosSet.add(taladroName);
    if (campanaName) campanasSet.add(campanaName);

    const rawRecord: Record<string, any> = {};
    expectedFields.forEach(field => {
      const idx = mappings[field.key];
      rawRecord[field.key] = idx !== undefined ? row[idx] : undefined;
    });

    if (!rowsByTaladro[taladroName]) {
      rowsByTaladro[taladroName] = [];
    }
    rowsByTaladro[taladroName].push(rawRecord);
    validRowsCount++;
  }

  return {
    totalRows: validRowsCount,
    uniqueTaladros: Array.from(taladrosSet).sort(),
    uniqueCampanas: Array.from(campanasSet).sort(),
    rowsByTaladro
  };
}

