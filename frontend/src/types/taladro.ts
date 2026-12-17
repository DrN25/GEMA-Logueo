/**
 * Shared domain types for geotechnical logging, collar metadata,
 * structural discontinuities, point load tests (PLT), and drillholes.
 */

export interface Survey {
  id?: number;
  depth: number;
  dip: number;
  azimuth: number;
}

export interface Corrida {
  id?: number;
  corrida: number;
  de: number;
  a: number;
  rec_m: number;
  rqd_m: number;
  lrf_m: number;
  frf?: number;
  small_frag_m: number;
  lito1: string;
  lito2?: string;
  lito3?: string;
  resistencia: string;
  orientacion?: string;
  offset?: number;
  tipo_est1: string;
  tipo_est2?: string;
  frac_nat: number;
  frac_buz30: number;
  frac_buz60: number;
  frac_buz90: number;
  abertura: number;
  rugosidad: number;
  jrc10: number;
  intemperismo: string;
  relleno1: string;
  relleno2?: string;
  espesor: number;
  agua_obs: string;
  turno?: string;
  geologo?: string | null;
  campana?: string | null;
  comentarios?: string;
  photo_key?: string;
}

export interface Discontinuidad {
  id: number;
  de: number | string;
  a: number | string;
  profundidad: number | string;
  litologia: string;
  tipo_estructura: string;
  alfa: number | string;
  beta: number | string;
  dip?: number | string;
  azimuth?: number | string;
  forma: number | string;
  rugosidad: number | string;
  jrc10: number | string;
  abertura: number | string;
  weathering: string;
  espesor: number | string;
  relleno1: string;
  relleno2?: string;
  dureza_pared: string;
  agua: string;
  geotecnico: string;
  comentario?: string;
  corrida: number | string;
  campana?: number | string;
  lito1?: string;
  lito2?: string;
  lito3?: string;
}

export interface Collar {
  name: string;
  proyecto: string;
  geologo: string;
  diametro: string;
  inclinacion: number;
  campana: string;
  fecha_registro: string;
  nivel_freatico?: number;
  collar_eoh?: number;
  collar_este_proyectado?: number;
  collar_norte_proyectado?: number;
  collar_cota_proyectado?: number;
  prof_final_eoh_proyectada?: number;
  comentarios_proyectado?: string;
  collar_este: number;
  collar_norte: number;
  collar_cota: number;
  prof_final_eoh?: number;
  comentarios?: string;
  turno: string;
}

export interface EnsayoPlt {
  id?: number;
  taladro?: string;
  fecha: string;
  nro_muestra: string;
  nro_caja: number;
  from_m: number;
  to_m: number;
  verif_corrida: string;
  long_de_corrida_m: number;
  este_m: number;
  norte_m: number;
  elevacion_msnm: number;
  long_de_muestra_mm: number;
  tipo_de_ensayo: string;
  diametro_taladro_nominacion: string;
  litologia_1?: string;
  litologia_2?: string;
  litologia_3?: string;
  tipo_litologico?: string;
  d_mm: number;
  verif_de_longitud: string;
  p_instr_kn: number;
  tipo_rotura_code: string;
  direccion_rotura_code: string;
  ejecutadoPor: string;
  is_mpa: number;
  fact_corr: number;
  is_50_mpa: number;
  factor_k?: number;
  ucs: number;
  isrm_indice_r: string;
  observaciones?: string;
  corrida_desde?: number;
  corrida_hasta?: number;
}

export interface Taladro extends Collar {
  surveys: Survey[];
  corridas: Corrida[];
  discontinuidades: Discontinuidad[];
  ensayos_plt: EnsayoPlt[];
}

export interface TaladroSummary {
  name: string;
  campana?: string;
  proyecto: string;
  geologo: string;
  diametro: string;
  inclinacion: number;
  fecha_registro: string;
  corridas_count: number;
  estructuras_count?: number;
  plt_count?: number;
  surveys_count: number;
  perf_total?: number;
  rqd_pct?: number | null;
  rmr_76?: number | null;
  rmr_89?: number | null;
}
