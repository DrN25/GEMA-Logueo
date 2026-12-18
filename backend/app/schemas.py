from pydantic import BeforeValidator, BaseModel, Field, field_validator
from typing import Annotated, Any, List, Optional


def _blank_to_none(val: Any) -> Any:
    """Convierte cadena vacía o espacios a None sin mutar 0 ni -1."""
    if isinstance(val, str) and val.strip() == "":
        return None
    return val


def _blank_to_empty_str(val: Any) -> Any:
    if val is None:
        return None
    return str(val).strip()


def _coerce_jrc_int_to_float(val: Any) -> Any:
    return _blank_to_none(val)


BlankFloat = Annotated[Optional[float], BeforeValidator(_blank_to_none)]
BlankInt = Annotated[Optional[int], BeforeValidator(_blank_to_none)]
BlankStr = Annotated[Optional[str], BeforeValidator(_blank_to_empty_str)]


class SurveySchema(BaseModel):
    id: Optional[int] = None          # SurveyID (para UPSERT: UPDATE vs INSERT)
    depth: BlankFloat = Field(default=None, description="Profundidad de la lectura de survey en metros")
    dip: BlankFloat = Field(default=None, description="Dip / Inclinación (0 a 90 grados)")
    azimuth: BlankFloat = Field(default=None, description="Azimut (0 a 360 grados)")


class CorridaSchema(BaseModel):
    id: Optional[int] = None          # LogueoGeneralID (para UPSERT: UPDATE vs INSERT)
    corrida: BlankInt = None
    de: BlankFloat = None
    a: BlankFloat = None
    rec_m: BlankFloat = None
    rqd_m: BlankFloat = None
    lrf_m: BlankFloat = None
    frf: BlankInt = None
    small_frag_m: BlankFloat = None
    lito1: Optional[str] = None
    lito2: Optional[str] = None
    lito3: Optional[str] = None
    resistencia: Optional[str] = None
    orientacion: Optional[str] = None
    offset: BlankFloat = None
    tipo_est1: Optional[str] = None
    tipo_est2: Optional[str] = None
    frac_nat: BlankInt = None
    frac_buz30: BlankInt = None
    frac_buz60: BlankInt = None
    frac_buz90: BlankInt = None
    abertura: BlankFloat = None
    rugosidad: BlankInt = None
    jrc10: Annotated[Optional[float], BeforeValidator(_coerce_jrc_int_to_float)] = None
    intemperismo: Optional[str] = None
    relleno1: Optional[str] = None
    relleno2: Optional[str] = None
    espesor: BlankFloat = None
    agua_obs: Optional[str] = None
    geologo: Optional[str] = None
    campana: Optional[str] = None
    comentarios: Optional[str] = ""
    photo_key: Optional[str] = None


class DiscontinuidadSchema(BaseModel):
    id: Optional[int] = None
    de: BlankFloat = None
    a: BlankFloat = None
    profundidad: BlankFloat = None
    litologia: Optional[str] = None
    lito1: Optional[str] = None
    lito2: Optional[str] = None
    litologia2: Optional[str] = None
    lito3: Optional[str] = None
    litologia3: Optional[str] = None
    tipo_estructura: Optional[str] = None
    alfa: BlankFloat = None
    beta: BlankFloat = None
    dip: BlankFloat = None
    azimuth: BlankFloat = None
    forma: BlankInt = None
    rugosidad: BlankInt = None
    jrc10: Annotated[Optional[float], BeforeValidator(_coerce_jrc_int_to_float)] = None
    abertura: BlankFloat = None
    weathering: Optional[str] = None
    espesor: BlankFloat = None
    relleno1: Optional[str] = None
    relleno2: Optional[str] = None
    dureza_pared: Optional[str] = None
    agua: Optional[str] = None
    geotecnico: Optional[str] = None
    comentario: Optional[str] = ""
    campana: Optional[str] = None
    corrida: BlankInt = None


class EnsayoPltSchema(BaseModel):
    id: Optional[int] = None
    fecha: Optional[str] = None
    nro_muestra: Optional[str] = None
    nro_caja: BlankInt = None
    corrida_desde: BlankFloat = None
    corrida_hasta: BlankFloat = None
    from_m: BlankFloat = None
    to_m: BlankFloat = None
    verif_corrida: Optional[str] = None
    long_de_corrida_m: BlankFloat = None
    este_m: BlankFloat = None
    norte_m: BlankFloat = None
    elevacion_msnm: BlankFloat = None
    long_de_muestra_mm: BlankFloat = None
    tipo_de_ensayo: Optional[str] = None
    diametro_taladro_nominacion: Optional[str] = None
    litologia_1: Optional[str] = None
    litologia_2: Optional[str] = None
    litologia_3: Optional[str] = None
    tipo_litologico: Optional[str] = None
    d_mm: BlankFloat = None
    verif_de_longitud: Optional[str] = None
    p_instr_kn: BlankFloat = None
    tipo_rotura_code: Optional[str] = None
    direccion_rotura_code: Optional[str] = None
    ejecutadoPor: Optional[str] = None
    is_mpa: BlankFloat = None
    fact_corr: BlankFloat = None
    is_50_mpa: BlankFloat = None
    factor_k: BlankFloat = None
    ucs: BlankFloat = None
    isrm_indice_r: Optional[str] = None
    observaciones: Optional[str] = ""

    @field_validator("nro_muestra")
    @classmethod
    def _validate_nro_muestra_len(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(str(v).strip()) > 8:
            raise ValueError("N° de muestra excede el máximo de 8 caracteres en SQL Server.")
        return v

    @field_validator("nro_caja")
    @classmethod
    def _validate_nro_caja_len(cls, v: Optional[int]) -> Optional[int]:
        if v is not None and len(str(v)) > 10:
            raise ValueError("N° de caja excede el máximo de 10 caracteres en SQL Server.")
        return v

    @field_validator("ejecutadoPor")
    @classmethod
    def _validate_ejecutado_por_len(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(str(v).strip()) > 15:
            raise ValueError("Ejecutado por excede el máximo de 15 caracteres en SQL Server.")
        return v

    @field_validator("tipo_litologico")
    @classmethod
    def _validate_tipo_litologico_len(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(str(v).strip()) > 20:
            raise ValueError("Tipo litológico excede el máximo de 20 caracteres en SQL Server.")
        return v

    @field_validator("observaciones")
    @classmethod
    def _validate_observaciones_len(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(str(v)) > 300:
            raise ValueError("Observaciones PLT excede el máximo de 300 caracteres en SQL Server.")
        return v

    @field_validator("is_mpa", "is_50_mpa", "p_instr_kn")
    @classmethod
    def _validate_decimal_8_4(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and abs(v) >= 10000.0:
            raise ValueError("Valor numérico fuera del rango permitido de SQL Server DECIMAL(8,4) (-9999.9999 a 9999.9999).")
        return v

    @field_validator("fact_corr")
    @classmethod
    def _validate_fact_corr_decimal_7_4(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and abs(v) >= 1000.0:
            raise ValueError("Factor de corrección fuera del rango DECIMAL(7,4) (-999.9999 a 999.9999).")
        return v

    @field_validator("ucs")
    @classmethod
    def _validate_ucs_decimal_9_3(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and abs(v) >= 1000000.0:
            raise ValueError("UCS fuera del rango DECIMAL(9,3) (-999999.999 a 999999.999).")
        return v

    @field_validator("elevacion_msnm")
    @classmethod
    def _validate_elevacion_decimal_8_2(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and abs(v) >= 1000000.0:
            raise ValueError("Elevación fuera del rango DECIMAL(8,2).")
        return v


class TaladroSchema(BaseModel):
    name: str = Field(..., description="Código único del taladro (ej. FEGT25-001)")
    original_name: Optional[str] = Field(
        default=None,
        description="Nombre anterior cuando se renombra el sondaje antes de guardar",
    )
    mode: Optional[str] = Field(
        default=None,
        description="Modo explícito opcional: 'create' o 'update'",
    )
    proyecto: str
    geologo: str
    diametro: str
    inclinacion: BlankFloat = None
    campana: str = ""
    fecha_registro: str

    # Datos de Collar - Proyectado
    collar_este_proyectado: BlankFloat = None
    collar_norte_proyectado: BlankFloat = None
    collar_cota_proyectado: BlankFloat = None
    prof_final_eoh_proyectada: BlankFloat = None
    comentarios_proyectado: Optional[str] = ""

    # Datos de Collar - Oficial
    collar_este: BlankFloat = None
    collar_norte: BlankFloat = None
    collar_cota: BlankFloat = None
    prof_final_eoh: BlankFloat = None
    comentarios: Optional[str] = ""
    turno: Optional[str] = ""

    # Tablas hijas
    surveys: List[SurveySchema] = []
    corridas: List[CorridaSchema] = []
    discontinuidades: List[DiscontinuidadSchema] = []
    ensayos_plt: List[EnsayoPltSchema] = []

    @field_validator("name")
    @classmethod
    def _validate_name_len(cls, v: str) -> str:
        clean = str(v or "").strip()
        if not clean:
            raise ValueError("El código de sondaje es obligatorio.")
        if len(clean) > 50:
            raise ValueError("El código de sondaje excede el máximo de 50 caracteres en SQL Server.")
        return clean

    @field_validator("diametro")
    @classmethod
    def _validate_diametro_len(cls, v: str) -> str:
        if v is not None and len(str(v).strip()) > 10:
            raise ValueError("El diámetro de perforación excede el máximo de 10 caracteres en SQL Server.")
        return v

    @field_validator("geologo")
    @classmethod
    def _validate_geologo_len(cls, v: str) -> str:
        if v is not None and len(str(v).strip()) > 100:
            raise ValueError("El geólogo excede el máximo de 100 caracteres en SQL Server.")
        return v

    @field_validator("comentarios", "comentarios_proyectado")
    @classmethod
    def _validate_comentarios_len(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(str(v)) > 500:
            raise ValueError("Los comentarios del collar exceden el máximo de 500 caracteres en SQL Server.")
        return v

    @field_validator("inclinacion")
    @classmethod
    def _validate_inclinacion_range(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and abs(v) >= 1000.0:
            raise ValueError("La inclinación está fuera del rango DECIMAL(5,2).")
        return v

