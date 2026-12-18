import { apiFetch } from '../../utils/apiClient';
import { ISRM_PALETTE, UNIFIED_ISRM_PALETTE, type UnifiedIsrmPaletteEntry } from '../../utils/isrmPalette';
import { buildPltUnitPaletteMap } from '../../utils/lithologyUnitPalette';

export { ISRM_PALETTE, UNIFIED_ISRM_PALETTE, type UnifiedIsrmPaletteEntry };

export type PltSubTab = 'resumen' | 'registro' | 'explorador';

export interface PltTaladroPickerItem {
  codigo: string;
  proyecto: string | null;
  campana: string | null;
  diametro: string | null;
  plt_count: number;
  corridas_count: number;
}

export interface PltCampanaItem {
  id: number;
  nombre: string;
  anio: string;
}

export interface PltIsrmBucket {
  indice: string;
  denominacion: string;
  ensayos: number;
}

export interface PltUnidadBucket {
  grupo: string;
  ensayos: number;
  pct: number;
  ucs_prom: number | null;
  lito_top: string | null;
}

export interface PltProfundidadBucket {
  etiqueta: string;
  from_min: number;
  from_max: number | null;
  ensayos: number;
  pct: number;
}

export interface PltDiametroBucket {
  codigo: string;
  ensayos: number;
  pct: number;
  d_prom: number | null;
}

export interface PltCampanaBucket {
  etiqueta: string;
  anio: string;
  ensayos: number;
  sondajes: number;
  is50_prom: number | null;
}

export interface PltRegularRow {
  id: number;
  taladro: string | null;
  proyecto: string | null;
  campana: string | null;
  campana_nombre: string | null;
  fecha: string | null;
  nro_muestra: string | null;
  codigo_muestra: string | null;
  nro_caja: string | number | null;
  corrida_desde: number | null;
  corrida_hasta: number | null;
  from_m: number | null;
  to_m: number | null;
  long_corrida_m: number | null;
  este_m: number | null;
  norte_m: number | null;
  elevacion_msnm: number | null;
  long_muestra_mm: number | null;
  d_mm: number | null;
  ld_ratio: number | null;
  val_long: string;
  tipo_ensayo: string;
  diametro: string;
  litologia_1: string | null;
  litologia_2: string | null;
  litologia_3: string | null;
  tipo_litologico: string | null;
  p_kn: number | null;
  fact_corr: number | null;
  is_mpa: number | null;
  is_50: number | null;
  factor_k: number | null;
  ucs: number | null;
  resistencia_isrm: string | null;
  tipo_fractura: string;
  direccion_rotura: string;
  ejecutado_por: string | null;
  observaciones: string | null;
}

export interface PltResumenData {
  filtro: {
    proyecto: string;
    campana: string;
  };
  catalogs: {
    proyectos: string[];
    campanas: PltCampanaItem[];
    litologias: string[];
    diametros: string[];
  };
  total_ensayos: number;
  vinculados_sondaje: number;
  cobertura: {
    sondajes: number;
    campanas: number;
    litologias: number;
    ejecutores: number;
    prof_min: number | null;
    prof_max: number | null;
    pct_valido_long: number | null;
    pct_tipo_m: number | null;
  };
  tipo_rotura: {
    M: number;
    E: number;
    C: number;
    'M-E': number;
    'E-M': number;
    SIN: number;
  };
  metricas_tipo_m: {
    ensayos: number;
    is50_prom: number | null;
    is50_min: number | null;
    is50_max: number | null;
    ucs_prom: number | null;
    ucs_min: number | null;
    ucs_max: number | null;
    ucs_mediana: number | null;
    ucs_cv: number | null;
    factor_k_prom: number | null;
  };
  geometria: {
    d_prom: number | null;
    d_min: number | null;
    d_max: number | null;
    l_prom: number | null;
    l_min: number | null;
    l_max: number | null;
    ld_prom: number | null;
    p_prom: number | null;
    p_max: number | null;
    validez_long_ok: number;
    validez_long_total: number;
    diametro_top: string | null;
  };
  isrm_predominante: {
    indice: string;
    denominacion: string;
    ensayos: number;
    pct: number;
  } | null;
  unidad_predominante: {
    grupo: string;
    ensayos: number;
    pct: number;
    lito_top: string | null;
  } | null;
  por_campana: PltCampanaBucket[];
  por_profundidad: PltProfundidadBucket[];
  por_diametro: PltDiametroBucket[];
  por_unidad: PltUnidadBucket[];
  por_isrm: PltIsrmBucket[];
  recientes: PltRegularRow[];
}

export interface PltSearchParams {
  q?: string;
  taladro?: string;
  proyecto?: string;
  campana?: string;
  diametro?: string;
  lito1?: string;
  tipo_litologico?: string;
  tipo_fractura?: string;
  direccion?: string;
  isrm?: string;
  ucs_min?: number | string;
  ucs_max?: number | string;
  from_min?: number | string;
  from_max?: number | string;
  fecha_desde?: string;
  fecha_hasta?: string;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PltSearchResponse {
  page: number;
  page_size: number;
  total_global?: number;
  total_filtered: number;
  total_pages: number;
  items: PltRegularRow[];
}

export const ISRM_TABLE: { indice: string; rango: string; denominacion: string }[] = [
  { indice: 'R0', rango: '0.25 – 1 MPa', denominacion: 'Extremadamente débil' },
  { indice: 'R1', rango: '1 – 5 MPa', denominacion: 'Muy débil' },
  { indice: 'R2', rango: '5 – 25 MPa', denominacion: 'Débil' },
  { indice: 'R3', rango: '25 – 50 MPa', denominacion: 'Moderadamente resistente' },
  { indice: 'R4', rango: '50 – 100 MPa', denominacion: 'Resistente' },
  { indice: 'R5', rango: '100 – 250 MPa', denominacion: 'Muy resistente' },
  { indice: 'R6', rango: '> 250 MPa', denominacion: 'Extremadamente resistente' },
];

export const LITHOLOGY_UNIT_PALETTE: Record<
  string,
  { bar: string; label: string; text: string }
> = buildPltUnitPaletteMap();

function normalizeBase(apiBase: string): string {
  return apiBase ? apiBase.replace(/\/+$/, '') : '';
}

function buildQueryString(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    const s = String(v).trim();
    if (!s) return;
    sp.set(k, s);
  });
  return sp.toString();
}

export async function fetchTaladroPicker(apiBase: string): Promise<PltTaladroPickerItem[]> {
  const res = await apiFetch(`${normalizeBase(apiBase)}/api/taladros/picker`, {
    timeoutMs: 30_000,
    retries: 1,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al cargar lista de sondajes.`);
  }
  const data = await res.json();
  return Array.isArray(data?.items) ? data.items : [];
}

export async function fetchPltResumen(
  apiBase: string,
  filters: { proyecto?: string; campana?: string },
  signal?: AbortSignal
): Promise<PltResumenData> {
  const qs = buildQueryString({
    proyecto: filters.proyecto,
    campana: filters.campana,
  });
  const url = `${normalizeBase(apiBase)}/api/ensayos-plt/resumen${qs ? `?${qs}` : ''}`;
  const res = await apiFetch(url, { timeoutMs: 45_000, retries: 1, signal });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || `HTTP ${res.status} al consultar resumen PLT.`);
  }
  return res.json();
}

export async function fetchPltSearch(
  apiBase: string,
  params: PltSearchParams,
  signal?: AbortSignal
): Promise<PltSearchResponse> {
  const qs = buildQueryString(params as Record<string, unknown>);
  const url = `${normalizeBase(apiBase)}/api/ensayos-plt/search${qs ? `?${qs}` : ''}`;
  const res = await apiFetch(url, { timeoutMs: 45_000, retries: 1, signal });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || `HTTP ${res.status} al buscar ensayos PLT.`);
  }
  return res.json();
}

function extractFilenameFromDisposition(res: Response, fallback: string): string {
  const cd = res.headers.get('Content-Disposition') || res.headers.get('content-disposition') || '';
  const utf8Match = cd.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ''));
    } catch {
      return utf8Match[1].trim();
    }
  }
  const match = cd.match(/filename="?([^";\n]+)"?/i);
  return match?.[1]?.trim() || fallback;
}

function triggerXlsxDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

export async function downloadPltExcel(
  apiBase: string,
  params: PltSearchParams
): Promise<void> {
  const qs = buildQueryString(params as Record<string, unknown>);
  const url = `${normalizeBase(apiBase)}/api/ensayos-plt/export${qs ? `?${qs}` : ''}`;
  const res = await apiFetch(url, { timeoutMs: 90_000, retries: 0 });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || `HTTP ${res.status} al exportar Excel PLT.`);
  }
  const blob = await res.blob();
  const projLow = (params.proyecto || '').toLowerCase();
  const fallback = projLow.includes('chalco')
    ? 'GT_CHB_PLT_REGULAR.xlsx'
    : projLow.includes('charca')
    ? 'GT_CHA_PLT_REGULAR.xlsx'
    : projLow.includes('ferro')
    ? 'GT_FBB_PLT_REGULAR.xlsx'
    : 'GT_PLT_REGULAR.xlsx';
  triggerXlsxDownload(blob, extractFilenameFromDisposition(res, fallback));
}

export async function fetchPltRegistro(
  apiBase: string,
  taladro: string
): Promise<{ taladro: string; proyecto: string; campana: string; ensayos_plt: any[] }> {
  const url = `${normalizeBase(apiBase)}/api/ensayos-plt/registro?taladro=${encodeURIComponent(taladro)}`;
  const res = await apiFetch(url, { timeoutMs: 30_000 });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body?.detail?.message || body?.detail || `HTTP ${res.status} al cargar Ensayos PLT.`);
    (err as any).status = res.status;
    (err as any).detail = body?.detail;
    throw err;
  }
  return res.json();
}

export async function savePltRegistro(
  apiBase: string,
  taladro: string,
  payload: {
    ensayos_plt: any[];
    proyecto?: string;
    campana?: string;
    collar?: Record<string, any>;
    corridas?: any[];
  }
): Promise<{ status: string; message: string; taladro: string; ensayos_plt: any[] }> {
  const url = `${normalizeBase(apiBase)}/api/ensayos-plt/registro?taladro=${encodeURIComponent(taladro)}`;
  const res = await apiFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    timeoutMs: 120_000,
    retries: 0,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body?.detail?.message || body?.detail || `HTTP ${res.status} al guardar Ensayos PLT.`);
    (err as any).status = res.status;
    (err as any).detail = body?.detail;
    throw err;
  }
  return res.json();
}

export async function exportPltRegularFromTemplate(
  apiBase: string,
  payload: {
    items: Record<string, any>[];
    proyecto?: string | null;
    taladro?: string | null;
  },
  fallbackFilename?: string
): Promise<void> {
  const url = `${normalizeBase(apiBase)}/api/ensayos-plt/exportar-template`;
  const res = await apiFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    timeoutMs: 90_000,
    retries: 0,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || `HTTP ${res.status} al exportar plantilla PLT.`);
  }
  const blob = await res.blob();
  const projLow = (payload.proyecto || '').toLowerCase();
  const prefix = projLow.includes('chalco')
    ? 'GT_CHB_PLT_REGULAR'
    : projLow.includes('charca')
    ? 'GT_CHA_PLT_REGULAR'
    : projLow.includes('ferro')
    ? 'GT_FBB_PLT_REGULAR'
    : 'GT_PLT_REGULAR';
  const defaultName = fallbackFilename || `${prefix}.xlsx`;
  triggerXlsxDownload(blob, extractFilenameFromDisposition(res, defaultName));
}
