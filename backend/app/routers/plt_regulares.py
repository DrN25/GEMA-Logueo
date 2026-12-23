"""
routers/plt_regulares.py — Consulta, analítica y exportación de Ensayos PLT Regulares (OrigenPLT = 'REGULAR').
Reutiliza la arquitectura limpia de SQL Server (plt.EnsayoPLT JOIN dbo.Sondajes) adaptada a testigos DDH.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timedelta
import io
import math
import re
import statistics
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Body, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import ValidationError
from sqlalchemy import asc, case, desc, func, or_
from sqlalchemy.exc import DataError, IntegrityError
from sqlalchemy.orm import Session

from app import models
from app.core.campana_service import current_calendar_year
from app.core.migration_service import GemaMigrationEngine
from app.core.projects import (
    CANONICAL_PROJECTS,
    apply_project_filter,
    normalize_concrete_project,
    parse_project_scope,
    projects_match,
    resolve_request_project_scope,
)
from app.database import get_db
from app.schemas import EnsayoPltSchema
from app.services.plt_regular_serializer import (
    build_plt_validation_context_from_db,
    serialize_regular_plt_rows,
)
from app.validation.policy import get_policy
from app.validation.service import ValidationService, get_validation_service

router = APIRouter(tags=["PLT Regulares"])

_ISRM_SPECS: Tuple[Tuple[str, str, float, float], ...] = (
    ("Suelo", "Suelo", 0.0, 0.25),
    ("R0", "Extremadamente débil", 0.25, 1.0),
    ("R1", "Muy débil", 1.0, 5.0),
    ("R2", "Débil", 5.0, 25.0),
    ("R3", "Moderadamente resistente", 25.0, 50.0),
    ("R4", "Resistente", 50.0, 100.0),
    ("R5", "Muy resistente", 100.0, 250.0),
    ("R6", "Extremadamente resistente", 250.0, float("inf")),
)

_ISRM_DENOM_BY_CODE: Dict[str, str] = {code: denom for code, denom, _, _ in _ISRM_SPECS}

_DEPTH_BUCKETS: Tuple[Tuple[str, float, Optional[float]], ...] = (
    ("0 – 50 m", 0.0, 50.0),
    ("50 – 100 m", 50.0, 100.0),
    ("100 – 200 m", 100.0, 200.0),
    ("200 – 300 m", 200.0, 300.0),
    ("300 – 450 m", 300.0, 450.0),
    ("> 450 m", 450.0, None),
)


def _extract_year(raw: Optional[str]) -> str:
    if not raw:
        return ""
    m = re.search(r"(20\d{2})", str(raw))
    return m.group(1) if m else str(raw).strip()


def _normalize_unit_group(raw: Optional[str]) -> str:
    cleaned = str(raw or "").strip().upper()
    if not cleaned:
        return ""
    if "SEDIMENT" in cleaned:
        return "SEDIMENTARIAS"
    if "METAMORF" in cleaned or "EXOSKARN" in cleaned:
        return "METAMORFICAS"
    if "ENDOSKARN" in cleaned:
        return "ENDOSKARN"
    if "INTRUS" in cleaned:
        return "INTRUSIVOS"
    if "BRECH" in cleaned:
        return "BRECHAS"
    return cleaned


def _unit_filter_variants(raw: Optional[str]) -> List[str]:
    norm = _normalize_unit_group(raw)
    if norm == "SEDIMENTARIAS":
        return ["SEDIMENTARIAS", "SEDIMENTARIOS", "Sedimentarias", "Sedimentarios"]
    if norm:
        return [norm, norm.title(), norm.capitalize()]
    return []


def _to_float(val: Any) -> Optional[float]:
    if val is None or isinstance(val, bool):
        return None
    try:
        f = float(val)
        return f if math.isfinite(f) else None
    except (ValueError, TypeError):
        return None


def _classify_isrm_from_ucs(ucs: Optional[float]) -> Optional[str]:
    if ucs is None or ucs <= 0:
        return None
    for code, _denom, low, high in _ISRM_SPECS:
        if ucs <= high and (low == 0.0 or ucs > low):
            return code
    return "R6"


def _build_lito_group_fallback() -> Dict[Tuple[str, str], str]:
    """Build (project_key_lower, lito1_upper) -> canonical grupo map from SSOT policy."""
    out: Dict[Tuple[str, str], str] = {}
    try:
        policy = get_policy()
        for pkey, pindex in policy.projects.items():
            for (l1, _l2, _l3), combo in pindex.triples.items():
                grp = _normalize_unit_group(combo.get("grupo"))
                if grp:
                    out.setdefault((pkey.lower(), str(l1).strip().upper()), grp)
    except Exception:
        pass
    return out


def _resolve_grupo(
    raw_tipo: Optional[str],
    l1: Optional[str],
    proyecto: Optional[str],
    lito_fallback: Dict[Tuple[str, str], str],
) -> str:
    norm = _normalize_unit_group(raw_tipo)
    if norm:
        return norm
    if l1:
        pkey = "chalcobamba" if proyecto and "chalco" in proyecto.lower() else "ferrobamba"
        hit = lito_fallback.get((pkey, l1.strip().upper()))
        if hit:
            return hit
        other_key = "ferrobamba" if pkey == "chalcobamba" else "chalcobamba"
        hit_other = lito_fallback.get((other_key, l1.strip().upper()))
        if hit_other:
            return hit_other
    return ""


def _load_catalog_maps(db: Session) -> Dict[str, Any]:
    camp_rows = db.query(models.Campaña).all()
    camp_map: Dict[int, str] = {}
    camp_year_map: Dict[int, str] = {}
    camp_list: List[Dict[str, Any]] = []
    for c in camp_rows:
        nombre = (c.NombreCampaña or "").strip()
        anio = _extract_year(nombre)
        camp_map[c.CampañaID] = nombre
        camp_year_map[c.CampañaID] = anio
        camp_list.append({"id": c.CampañaID, "nombre": nombre, "anio": anio})
    camp_list.sort(key=lambda item: (item["anio"] or item["nombre"]), reverse=True)

    lito_rows = db.query(models.Litologia).all()
    lito_map = {l.LitologiaID: (l.CodigoLitologia or "").strip() for l in lito_rows}
    lito_codes = sorted({code for code in lito_map.values() if code})

    diam_rows = db.query(models.DiametroPerfora).all()
    diam_map = {d.DiametroID: (d.Codigo or "").strip() for d in diam_rows}
    diam_codes = sorted({code for code in diam_map.values() if code})

    dir_map = {d.DireccionID: (d.Codigo or "").strip() for d in db.query(models.DireccionRuptura).all()}
    frac_map = {f.TipoFracturaPLT_ID: (f.Codigo or "").strip() for f in db.query(models.TipoFracturaPLT).all()}
    isrm_map = {r.ResistenciaISRM_ID: (r.Codigo or "").strip() for r in db.query(models.ResistenciaISRM).all()}
    te_map = {t.TipoEnsayoPLT_ID: (t.Codigo or "").strip() for t in db.query(models.TipoEnsayoPLT).all()}
    fk_map = {fk.FactorK_ID: float(fk.FactorK) for fk in db.query(models.FactorK_PLT).all() if fk.FactorK is not None}

    return {
        "camp_map": camp_map,
        "camp_year_map": camp_year_map,
        "camp_list": camp_list,
        "lito_map": lito_map,
        "lito_codes": lito_codes,
        "diam_map": diam_map,
        "diam_codes": diam_codes,
        "dir_map": dir_map,
        "frac_map": frac_map,
        "isrm_map": isrm_map,
        "te_map": te_map,
        "fk_map": fk_map,
    }


def _matching_campana_ids(camp_map: Dict[int, str], camp_year_map: Dict[int, str], campana: Optional[str]) -> Optional[List[int]]:
    if not campana or not campana.strip():
        return None
    target = _extract_year(campana) or campana.strip()
    target_low = target.lower()
    matched = [
        cid
        for cid, nombre in camp_map.items()
        if camp_year_map.get(cid, "").lower() == target_low or nombre.lower() == campana.strip().lower()
    ]
    return matched


def _safe_mean(vals: List[float], digits: int = 2) -> Optional[float]:
    if not vals:
        return None
    return round(sum(vals) / len(vals), digits)


def _format_plt_row(
    p: models.EnsayoPLT,
    codigo_sondaje: Optional[str],
    proyecto: Optional[str],
    maps: Dict[str, Any],
    lito_fallback: Dict[Tuple[str, str], str],
) -> Dict[str, Any]:
    l1 = maps["lito_map"].get(p.LitologiaID_1, "") if p.LitologiaID_1 else ""
    l2 = maps["lito_map"].get(p.LitologiaID_2, "") if p.LitologiaID_2 else ""
    l3 = maps["lito_map"].get(p.LitologiaID_3, "") if p.LitologiaID_3 else ""
    d_cm = _to_float(p.Espesor_D_cm)
    d_mm = round(d_cm * 10.0, 2) if d_cm is not None else None
    long_mm = _to_float(p.LongMuestra_mm)
    ld_ratio = round(long_mm / d_mm, 2) if (long_mm is not None and d_mm and d_mm > 0) else None

    if p.MuestraValidaLong is True:
        val_long = "OK"
    elif p.MuestraValidaLong is False:
        val_long = "Error"
    elif long_mm is not None and d_mm is not None:
        val_long = "OK" if long_mm >= d_mm else "Error"
    else:
        val_long = ""

    ucs_val = _to_float(p.UCS_MPa)
    isrm_code = maps["isrm_map"].get(p.ResistenciaISRM_ID, "") if p.ResistenciaISRM_ID else ""
    if not isrm_code and ucs_val is not None:
        isrm_code = _classify_isrm_from_ucs(ucs_val) or ""

    camp_anio = maps["camp_year_map"].get(p.CampañaID, "") if p.CampañaID else ""
    camp_nombre = maps["camp_map"].get(p.CampañaID, "") if p.CampañaID else ""

    return {
        "id": p.EnsayoPLT_ID,
        "taladro": (codigo_sondaje or "").strip() or None,
        "proyecto": (proyecto or "").strip() or None,
        "campana": camp_anio or camp_nombre or None,
        "campana_nombre": camp_nombre or None,
        "fecha": p.FechaEnsayo.strftime("%Y-%m-%d") if p.FechaEnsayo else None,
        "nro_muestra": (p.NroMuestra or "").strip() or None,
        "codigo_muestra": (p.CodigoMuestra or "").strip() or None,
        "nro_caja": p.NroCaja,
        "corrida_desde": _to_float(p.CorridaDesde_m),
        "corrida_hasta": _to_float(p.CorridaHasta_m),
        "from_m": _to_float(p.From_m),
        "to_m": _to_float(p.To_m),
        "long_corrida_m": _to_float(p.LongCorrida_m),
        "este_m": _to_float(p.CoordenadaEste),
        "norte_m": _to_float(p.CoordenadaNorte),
        "elevacion_msnm": _to_float(p.Elevacion),
        "long_muestra_mm": long_mm,
        "d_mm": d_mm,
        "ld_ratio": ld_ratio,
        "val_long": val_long,
        "tipo_ensayo": maps["te_map"].get(p.TipoEnsayoPLT_ID, "") if p.TipoEnsayoPLT_ID else "",
        "diametro": maps["diam_map"].get(p.DiametroID, "") if p.DiametroID else "",
        "litologia_1": l1 or None,
        "litologia_2": l2 or None,
        "litologia_3": l3 or None,
        "tipo_litologico": _resolve_grupo(p.TipoLitologico, l1, proyecto, lito_fallback) or None,
        "p_kn": _to_float(p.FuerzaP_kN),
        "fact_corr": _to_float(p.FactorCorr),
        "is_mpa": _to_float(p.Is_MPa),
        "is_50": _to_float(p.Is50_MPa),
        "factor_k": maps["fk_map"].get(p.FactorK_ID) if p.FactorK_ID else None,
        "ucs": ucs_val,
        "resistencia_isrm": isrm_code or None,
        "tipo_fractura": maps["frac_map"].get(p.TipoFracturaPLT_ID, "") if p.TipoFracturaPLT_ID else "",
        "direccion_rotura": maps["dir_map"].get(p.DireccionID, "") if p.DireccionID else "",
        "ejecutado_por": (p.EjecutadoPor or "").strip() or None,
        "observaciones": (p.Observaciones or "").strip() or None,
    }


def _build_filtered_search_query(
    db: Session,
    maps: Dict[str, Any],
    *,
    q: Optional[str],
    taladro: Optional[str],
    proyecto: Optional[str],
    campana: Optional[str],
    diametro: Optional[str],
    lito1: Optional[str],
    tipo_litologico: Optional[str],
    tipo_fractura: Optional[str],
    direccion: Optional[str],
    isrm: Optional[str],
    ucs_min: Optional[float],
    ucs_max: Optional[float],
    from_min: Optional[float],
    from_max: Optional[float],
    fecha_desde: Optional[str],
    fecha_hasta: Optional[str],
):
    query = (
        db.query(
            models.EnsayoPLT,
            models.Sondaje.CodigoSondaje.label("cod_sondaje"),
            models.Sondaje.Proyecto.label("proy_sondaje"),
        )
        .outerjoin(models.Sondaje, models.Sondaje.SondajeID == models.EnsayoPLT.SondajeID)
        .filter(models.EnsayoPLT.OrigenPLT == "REGULAR")
    )

    norm_proy = parse_project_scope(proyecto)
    if norm_proy:
        query = apply_project_filter(query, models.Sondaje.Proyecto, norm_proy)

    camp_ids = _matching_campana_ids(maps["camp_map"], maps["camp_year_map"], campana)
    if camp_ids is not None:
        if not camp_ids:
            return query.filter(models.EnsayoPLT.EnsayoPLT_ID == -1)
        query = query.filter(models.EnsayoPLT.CampañaID.in_(camp_ids))

    if taladro and taladro.strip():
        t_clean = taladro.strip()
        query = query.filter(models.Sondaje.CodigoSondaje.ilike(t_clean))

    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                models.EnsayoPLT.CodigoMuestra.ilike(term),
                models.EnsayoPLT.NroMuestra.ilike(term),
                models.Sondaje.CodigoSondaje.ilike(term),
                models.EnsayoPLT.EjecutadoPor.ilike(term),
                models.EnsayoPLT.Observaciones.ilike(term),
            )
        )

    if diametro and diametro.strip():
        d_target = diametro.strip().upper()
        d_ids = [did for did, code in maps["diam_map"].items() if code.upper() == d_target]
        if not d_ids:
            return query.filter(models.EnsayoPLT.EnsayoPLT_ID == -1)
        query = query.filter(models.EnsayoPLT.DiametroID.in_(d_ids))

    if lito1 and lito1.strip():
        l_target = lito1.strip().upper()
        l_ids = [lid for lid, code in maps["lito_map"].items() if code.upper() == l_target]
        if not l_ids:
            return query.filter(models.EnsayoPLT.EnsayoPLT_ID == -1)
        query = query.filter(models.EnsayoPLT.LitologiaID_1.in_(l_ids))

    if tipo_litologico and tipo_litologico.strip():
        variants = _unit_filter_variants(tipo_litologico)
        if variants:
            query = query.filter(
                or_(*[models.EnsayoPLT.TipoLitologico.ilike(v) for v in variants])
            )

    if tipo_fractura and tipo_fractura.strip():
        tf_clean = tipo_fractura.strip().upper()
        if tf_clean == "SIN":
            query = query.filter(models.EnsayoPLT.TipoFracturaPLT_ID.is_(None))
        else:
            tf_ids = [tid for tid, code in maps["frac_map"].items() if code.upper() == tf_clean]
            if not tf_ids:
                return query.filter(models.EnsayoPLT.EnsayoPLT_ID == -1)
            query = query.filter(models.EnsayoPLT.TipoFracturaPLT_ID.in_(tf_ids))

    if direccion and direccion.strip():
        dir_clean = direccion.strip().upper()
        dir_ids = [did for did, code in maps["dir_map"].items() if code.upper() == dir_clean]
        if not dir_ids:
            return query.filter(models.EnsayoPLT.EnsayoPLT_ID == -1)
        query = query.filter(models.EnsayoPLT.DireccionID.in_(dir_ids))

    if isrm and isrm.strip():
        r_clean = isrm.strip().upper()
        r_ids = [rid for rid, code in maps["isrm_map"].items() if code.upper() == r_clean]
        if r_ids:
            query = query.filter(models.EnsayoPLT.ResistenciaISRM_ID.in_(r_ids))
        elif r_clean == "SUELO":
            query = query.filter(models.EnsayoPLT.UCS_MPa <= 0.25)
        else:
            return query.filter(models.EnsayoPLT.EnsayoPLT_ID == -1)

    if ucs_min is not None:
        query = query.filter(models.EnsayoPLT.UCS_MPa >= ucs_min)
    if ucs_max is not None:
        query = query.filter(models.EnsayoPLT.UCS_MPa <= ucs_max)

    if from_min is not None:
        query = query.filter(models.EnsayoPLT.From_m >= from_min)
    if from_max is not None:
        query = query.filter(models.EnsayoPLT.From_m < from_max)

    if fecha_desde:
        try:
            dt_from = datetime.strptime(fecha_desde, "%Y-%m-%d")
            query = query.filter(models.EnsayoPLT.FechaEnsayo >= dt_from)
        except ValueError:
            pass
    if fecha_hasta:
        try:
            dt_to = datetime.strptime(fecha_hasta, "%Y-%m-%d") + timedelta(days=1)
            query = query.filter(models.EnsayoPLT.FechaEnsayo < dt_to)
        except ValueError:
            pass

    return query


@router.get("/api/taladros/picker")
def get_taladros_picker(
    q: Optional[str] = Query(None, description="Filtro opcional de búsqueda rápida"),
    db: Session = Depends(get_db),
):
    """Lista ligera de todos los sondajes disponibles con conteo real de PLT Regulares."""
    plt_sub = (
        db.query(
            models.EnsayoPLT.SondajeID.label("sid"),
            func.count(models.EnsayoPLT.EnsayoPLT_ID).label("plt_count"),
        )
        .filter(
            models.EnsayoPLT.OrigenPLT == "REGULAR",
            models.EnsayoPLT.SondajeID.isnot(None),
        )
        .group_by(models.EnsayoPLT.SondajeID)
        .subquery()
    )
    lgg_sub = (
        db.query(
            models.LogueoGeotecnicoGeneral.SondajeID.label("sid"),
            func.count(models.LogueoGeotecnicoGeneral.LogueoGeneralID).label("corridas_count"),
        )
        .group_by(models.LogueoGeotecnicoGeneral.SondajeID)
        .subquery()
    )
    camp_map = {c.CampañaID: _extract_year(c.NombreCampaña) or c.NombreCampaña for c in db.query(models.Campaña).all()}

    query = (
        db.query(
            models.Sondaje.CodigoSondaje,
            models.Sondaje.Proyecto,
            models.Sondaje.CampañaID,
            models.Sondaje.DiametroPerfora,
            func.coalesce(plt_sub.c.plt_count, 0).label("plt_count"),
            func.coalesce(lgg_sub.c.corridas_count, 0).label("corridas_count"),
        )
        .outerjoin(plt_sub, plt_sub.c.sid == models.Sondaje.SondajeID)
        .outerjoin(lgg_sub, lgg_sub.c.sid == models.Sondaje.SondajeID)
    )
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                models.Sondaje.CodigoSondaje.ilike(term),
                models.Sondaje.Proyecto.ilike(term),
            )
        )

    rows = query.order_by(
        case((func.coalesce(plt_sub.c.plt_count, 0) > 0, 0), else_=1),
        models.Sondaje.CodigoSondaje.asc(),
    ).all()

    return {
        "items": [
            {
                "codigo": (r.CodigoSondaje or "").strip(),
                "proyecto": (r.Proyecto or "").strip() or None,
                "campana": camp_map.get(r.CampañaID) if r.CampañaID else None,
                "diametro": (r.DiametroPerfora or "").strip() or None,
                "plt_count": int(r.plt_count or 0),
                "corridas_count": int(r.corridas_count or 0),
            }
            for r in rows
            if r.CodigoSondaje
        ]
    }


@router.get("/api/ensayos-plt/resumen")
def get_plt_resumen(
    proyecto: Optional[str] = Query(None, description="Ferrobamba, Chalcobamba, Charcas o Todos"),
    campana: Optional[str] = Query(None, description="Año o nombre de campaña"),
    db: Session = Depends(get_db),
):
    """Analítica ejecutiva agregada de Ensayos PLT Regulares directo desde SQL Server."""
    maps = _load_catalog_maps(db)
    lito_fallback = _build_lito_group_fallback()
    norm_proy = parse_project_scope(proyecto)
    camp_ids = _matching_campana_ids(maps["camp_map"], maps["camp_year_map"], campana)

    query = (
        db.query(
            models.EnsayoPLT.EnsayoPLT_ID,
            models.EnsayoPLT.SondajeID,
            models.EnsayoPLT.CampañaID,
            models.EnsayoPLT.FechaEnsayo,
            models.EnsayoPLT.CodigoMuestra,
            models.EnsayoPLT.NroMuestra,
            models.EnsayoPLT.From_m,
            models.EnsayoPLT.To_m,
            models.EnsayoPLT.LongMuestra_mm,
            models.EnsayoPLT.Espesor_D_cm,
            models.EnsayoPLT.MuestraValidaLong,
            models.EnsayoPLT.FuerzaP_kN,
            models.EnsayoPLT.Is50_MPa,
            models.EnsayoPLT.UCS_MPa,
            models.EnsayoPLT.FactorK_ID,
            models.EnsayoPLT.ResistenciaISRM_ID,
            models.EnsayoPLT.TipoFracturaPLT_ID,
            models.EnsayoPLT.DiametroID,
            models.EnsayoPLT.LitologiaID_1,
            models.EnsayoPLT.TipoLitologico,
            models.EnsayoPLT.EjecutadoPor,
            models.Sondaje.CodigoSondaje,
            models.Sondaje.Proyecto,
        )
        .outerjoin(models.Sondaje, models.Sondaje.SondajeID == models.EnsayoPLT.SondajeID)
        .filter(models.EnsayoPLT.OrigenPLT == "REGULAR")
    )

    if norm_proy:
        query = apply_project_filter(query, models.Sondaje.Proyecto, norm_proy)
    if camp_ids is not None:
        query = query.filter(models.EnsayoPLT.CampañaID.in_(camp_ids) if camp_ids else models.EnsayoPLT.EnsayoPLT_ID == -1)

    rows = query.all()

    total_ensayos = len(rows)
    sondajes_set = set()
    camp_set = set()
    lito_set = set()
    ejec_set = set()
    from_vals: List[float] = []
    to_vals: List[float] = []

    rotura_counts: Counter = Counter()
    is50_m: List[float] = []
    ucs_m: List[float] = []
    fk_m: List[float] = []
    isrm_counts: Counter = Counter()

    d_mm_vals: List[float] = []
    l_mm_vals: List[float] = []
    ld_vals: List[float] = []
    p_vals: List[float] = []
    val_long_ok = 0
    val_long_total = 0

    diam_counts: Counter = Counter()
    diam_d_sums: Dict[str, List[float]] = defaultdict(list)

    camp_counts: Counter = Counter()
    camp_sondajes: Dict[str, set] = defaultdict(set)
    camp_is50: Dict[str, List[float]] = defaultdict(list)

    depth_counts: Counter = Counter()

    unit_counts: Counter = Counter()
    unit_ucs: Dict[str, List[float]] = defaultdict(list)
    unit_lito_counter: Dict[str, Counter] = defaultdict(Counter)

    for r in rows:
        sid = r.SondajeID
        cod_sondaje = (r.CodigoSondaje or "").strip()
        proy = (r.Proyecto or "").strip()
        if sid is not None:
            sondajes_set.add(sid)

        camp_anio = maps["camp_year_map"].get(r.CampañaID, "") if r.CampañaID else ""
        camp_nombre = maps["camp_map"].get(r.CampañaID, "") if r.CampañaID else ""
        camp_key = camp_anio or camp_nombre or "S/D"
        if camp_anio:
            camp_set.add(camp_anio)
        camp_counts[camp_key] += 1
        if cod_sondaje:
            camp_sondajes[camp_key].add(cod_sondaje)

        l1 = maps["lito_map"].get(r.LitologiaID_1, "") if r.LitologiaID_1 else ""
        if l1:
            lito_set.add(l1)
        ej = (r.EjecutadoPor or "").strip()
        if ej:
            ejec_set.add(ej)

        fm = _to_float(r.From_m)
        tm = _to_float(r.To_m)
        if fm is not None:
            from_vals.append(fm)
            for label, b_min, b_max in _DEPTH_BUCKETS:
                if b_max is None:
                    if fm >= b_min:
                        depth_counts[label] += 1
                        break
                elif b_min <= fm < b_max:
                    depth_counts[label] += 1
                    break
        if tm is not None:
            to_vals.append(tm)

        d_cm = _to_float(r.Espesor_D_cm)
        d_mm = round(d_cm * 10.0, 2) if d_cm is not None else None
        l_mm = _to_float(r.LongMuestra_mm)
        p_kn = _to_float(r.FuerzaP_kN)
        is50 = _to_float(r.Is50_MPa)
        ucs = _to_float(r.UCS_MPa)
        fk = maps["fk_map"].get(r.FactorK_ID) if r.FactorK_ID else None

        if d_mm is not None and d_mm > 0:
            d_mm_vals.append(d_mm)
        if l_mm is not None and l_mm > 0:
            l_mm_vals.append(l_mm)
        if d_mm and d_mm > 0 and l_mm is not None and l_mm > 0:
            ld_vals.append(l_mm / d_mm)
        if p_kn is not None and p_kn > 0:
            p_vals.append(p_kn)

        if r.MuestraValidaLong is not None:
            val_long_total += 1
            if r.MuestraValidaLong:
                val_long_ok += 1
        elif l_mm is not None and d_mm is not None:
            val_long_total += 1
            if l_mm >= d_mm:
                val_long_ok += 1

        diam = maps["diam_map"].get(r.DiametroID, "") if r.DiametroID else ""
        if diam:
            diam_counts[diam] += 1
            if d_mm is not None and d_mm > 0:
                diam_d_sums[diam].append(d_mm)

        frac = maps["frac_map"].get(r.TipoFracturaPLT_ID, "") if r.TipoFracturaPLT_ID else ""
        frac_key = frac.upper() if frac else "SIN"
        rotura_counts[frac_key] += 1

        grupo = _resolve_grupo(r.TipoLitologico, l1, proy, lito_fallback)
        if grupo:
            unit_counts[grupo] += 1
            if ucs is not None and ucs > 0:
                unit_ucs[grupo].append(ucs)
            if l1:
                unit_lito_counter[grupo][l1] += 1

        if frac_key == "M":
            if is50 is not None and is50 > 0:
                is50_m.append(is50)
                camp_is50[camp_key].append(is50)
            if ucs is not None and ucs > 0:
                ucs_m.append(ucs)
            if fk is not None and fk > 0:
                fk_m.append(fk)

            isrm_code = maps["isrm_map"].get(r.ResistenciaISRM_ID, "") if r.ResistenciaISRM_ID else ""
            if not isrm_code and ucs is not None:
                isrm_code = _classify_isrm_from_ucs(ucs) or ""
            isrm_counts[isrm_code or "Sin clase"] += 1

    # Métricas estadísticas Tipo M
    ucs_cv = None
    if len(ucs_m) >= 2:
        mean_u = sum(ucs_m) / len(ucs_m)
        if mean_u > 0:
            ucs_cv = round((statistics.stdev(ucs_m) / mean_u) * 100.0, 1)

    total_m = rotura_counts.get("M", 0)
    por_isrm = [
        {
            "indice": code,
            "denominacion": _ISRM_DENOM_BY_CODE.get(code, code),
            "ensayos": int(isrm_counts.get(code, 0)),
        }
        for code, _denom, _, _ in _ISRM_SPECS
        if code != "Suelo" or isrm_counts.get("Suelo", 0) > 0
    ]

    isrm_predominante = None
    if total_m > 0:
        ranked_isrm = [(b["indice"], b["denominacion"], b["ensayos"]) for b in por_isrm if b["ensayos"] > 0]
        if ranked_isrm:
            top_idx, top_den, top_n = max(ranked_isrm, key=lambda item: item[2])
            isrm_predominante = {
                "indice": top_idx,
                "denominacion": top_den,
                "ensayos": top_n,
                "pct": round((top_n / total_m) * 100.0, 1),
            }

    total_unit_classified = sum(unit_counts.values())
    por_unidad = []
    for grupo, count in unit_counts.most_common():
        top_lito = unit_lito_counter[grupo].most_common(1)[0][0] if unit_lito_counter[grupo] else None
        por_unidad.append({
            "grupo": grupo,
            "ensayos": int(count),
            "pct": round((count / total_unit_classified) * 100.0, 1) if total_unit_classified > 0 else 0.0,
            "ucs_prom": _safe_mean(unit_ucs[grupo], 1),
            "lito_top": top_lito,
        })

    unidad_predominante = None
    if por_unidad:
        top_u = por_unidad[0]
        unidad_predominante = {
            "grupo": top_u["grupo"],
            "ensayos": top_u["ensayos"],
            "pct": top_u["pct"],
            "lito_top": top_u["lito_top"],
        }

    por_campana = []
    for key in sorted(camp_counts.keys()):
        if key == "S/D":
            continue
        etiqueta = key if key.lower().startswith("campaña") else f"Campaña {key}"
        por_campana.append({
            "etiqueta": etiqueta,
            "anio": _extract_year(key) or key,
            "ensayos": int(camp_counts[key]),
            "sondajes": len(camp_sondajes[key]),
            "is50_prom": _safe_mean(camp_is50[key], 2),
        })
    if camp_counts.get("S/D"):
        por_campana.append({
            "etiqueta": "Sin campaña",
            "anio": "",
            "ensayos": int(camp_counts["S/D"]),
            "sondajes": len(camp_sondajes["S/D"]),
            "is50_prom": _safe_mean(camp_is50["S/D"], 2),
        })

    por_profundidad = [
        {
            "etiqueta": label,
            "from_min": b_min,
            "from_max": b_max,
            "ensayos": int(depth_counts.get(label, 0)),
            "pct": round((depth_counts.get(label, 0) / total_ensayos) * 100.0, 1) if total_ensayos > 0 else 0.0,
        }
        for label, b_min, b_max in _DEPTH_BUCKETS
        if depth_counts.get(label, 0) > 0
    ]

    por_diametro = [
        {
            "codigo": diam_code,
            "ensayos": int(cnt),
            "pct": round((cnt / total_ensayos) * 100.0, 1) if total_ensayos > 0 else 0.0,
            "d_prom": _safe_mean(diam_d_sums[diam_code], 2),
        }
        for diam_code, cnt in diam_counts.most_common()
    ]

    # Últimos 10 ensayos procesados (query corta separada para todos los campos de la tabla)
    rec_q = (
        db.query(
            models.EnsayoPLT,
            models.Sondaje.CodigoSondaje.label("cod_sondaje"),
            models.Sondaje.Proyecto.label("proy_sondaje"),
        )
        .outerjoin(models.Sondaje, models.Sondaje.SondajeID == models.EnsayoPLT.SondajeID)
        .filter(models.EnsayoPLT.OrigenPLT == "REGULAR")
    )
    if norm_proy:
        rec_q = apply_project_filter(rec_q, models.Sondaje.Proyecto, norm_proy)
    if camp_ids is not None:
        rec_q = rec_q.filter(models.EnsayoPLT.CampañaID.in_(camp_ids) if camp_ids else models.EnsayoPLT.EnsayoPLT_ID == -1)

    rec_rows = rec_q.order_by(
        desc(models.EnsayoPLT.FechaEnsayo),
        desc(models.EnsayoPLT.EnsayoPLT_ID),
    ).limit(10).all()

    return {
        "filtro": {
            "proyecto": norm_proy or "Todos",
            "campana": _extract_year(campana) or (campana or ""),
        },
        "catalogs": {
            "proyectos": list(CANONICAL_PROJECTS),
            "campanas": maps["camp_list"],
            "litologias": maps["lito_codes"],
            "diametros": maps["diam_codes"],
        },
        "total_ensayos": total_ensayos,
        "vinculados_sondaje": sum(1 for r in rows if r.SondajeID is not None),
        "cobertura": {
            "sondajes": len(sondajes_set),
            "campanas": len(camp_set),
            "litologias": len(lito_set),
            "ejecutores": len(ejec_set),
            "prof_min": round(min(from_vals), 1) if from_vals else None,
            "prof_max": round(max(to_vals), 1) if to_vals else None,
            "pct_valido_long": round((val_long_ok / val_long_total) * 100.0, 1) if val_long_total > 0 else None,
            "pct_tipo_m": round((total_m / total_ensayos) * 100.0, 1) if total_ensayos > 0 else None,
        },
        "tipo_rotura": {
            "M": int(rotura_counts.get("M", 0)),
            "E": int(rotura_counts.get("E", 0)),
            "C": int(rotura_counts.get("C", 0)),
            "M-E": int(rotura_counts.get("M-E", 0)),
            "E-M": int(rotura_counts.get("E-M", 0)),
            "SIN": int(rotura_counts.get("SIN", 0)),
        },
        "metricas_tipo_m": {
            "ensayos": int(total_m),
            "is50_prom": _safe_mean(is50_m, 2),
            "is50_min": round(min(is50_m), 2) if is50_m else None,
            "is50_max": round(max(is50_m), 2) if is50_m else None,
            "ucs_prom": _safe_mean(ucs_m, 1),
            "ucs_min": round(min(ucs_m), 1) if ucs_m else None,
            "ucs_max": round(max(ucs_m), 1) if ucs_m else None,
            "ucs_mediana": round(statistics.median(ucs_m), 1) if ucs_m else None,
            "ucs_cv": ucs_cv,
            "factor_k_prom": _safe_mean(fk_m, 2),
        },
        "geometria": {
            "d_prom": _safe_mean(d_mm_vals, 2),
            "d_min": round(min(d_mm_vals), 2) if d_mm_vals else None,
            "d_max": round(max(d_mm_vals), 2) if d_mm_vals else None,
            "l_prom": _safe_mean(l_mm_vals, 1),
            "l_min": round(min(l_mm_vals), 1) if l_mm_vals else None,
            "l_max": round(max(l_mm_vals), 1) if l_mm_vals else None,
            "ld_prom": _safe_mean(ld_vals, 2),
            "p_prom": _safe_mean(p_vals, 2),
            "p_max": round(max(p_vals), 2) if p_vals else None,
            "validez_long_ok": val_long_ok,
            "validez_long_total": val_long_total,
            "diametro_top": por_diametro[0]["codigo"] if por_diametro else None,
        },
        "isrm_predominante": isrm_predominante,
        "unidad_predominante": unidad_predominante,
        "por_campana": por_campana,
        "por_profundidad": por_profundidad,
        "por_diametro": por_diametro,
        "por_unidad": por_unidad,
        "por_isrm": por_isrm,
        "recientes": [
            _format_plt_row(p, cod_s, proy_s, maps, lito_fallback)
            for p, cod_s, proy_s in rec_rows
        ],
    }


def _resolve_order_clauses(sort_by: str, sort_dir: str):
    dir_fn = asc if str(sort_dir).lower() == "asc" else desc
    col_map = {
        "id": models.EnsayoPLT.EnsayoPLT_ID,
        "codigo_muestra": models.EnsayoPLT.CodigoMuestra,
        "nro_muestra": models.EnsayoPLT.NroMuestra,
        "taladro": models.Sondaje.CodigoSondaje,
        "campana": models.EnsayoPLT.CampañaID,
        "fecha": models.EnsayoPLT.FechaEnsayo,
        "from_m": models.EnsayoPLT.From_m,
        "d_mm": models.EnsayoPLT.Espesor_D_cm,
        "long_muestra_mm": models.EnsayoPLT.LongMuestra_mm,
        "p_kn": models.EnsayoPLT.FuerzaP_kN,
        "is50_mpa": models.EnsayoPLT.Is50_MPa,
        "ucs_mpa": models.EnsayoPLT.UCS_MPa,
    }
    primary = col_map.get(sort_by, models.EnsayoPLT.EnsayoPLT_ID)
    if primary is models.EnsayoPLT.EnsayoPLT_ID:
        return [dir_fn(models.EnsayoPLT.EnsayoPLT_ID)]
    return [dir_fn(primary), dir_fn(models.EnsayoPLT.EnsayoPLT_ID)]


@router.get("/api/ensayos-plt/search")
def search_plt_regulares(
    q: Optional[str] = Query(None),
    taladro: Optional[str] = Query(None),
    proyecto: Optional[str] = Query(None),
    campana: Optional[str] = Query(None),
    diametro: Optional[str] = Query(None),
    lito1: Optional[str] = Query(None),
    tipo_litologico: Optional[str] = Query(None),
    tipo_fractura: Optional[str] = Query(None),
    direccion: Optional[str] = Query(None),
    isrm: Optional[str] = Query(None),
    ucs_min: Optional[float] = Query(None),
    ucs_max: Optional[float] = Query(None),
    from_min: Optional[float] = Query(None),
    from_max: Optional[float] = Query(None),
    fecha_desde: Optional[str] = Query(None),
    fecha_hasta: Optional[str] = Query(None),
    sort_by: str = Query("id"),
    sort_dir: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Consulta global paginada en servidor para Ensayos PLT Regulares."""
    maps = _load_catalog_maps(db)
    lito_fallback = _build_lito_group_fallback()

    filtered = _build_filtered_search_query(
        db,
        maps,
        q=q,
        taladro=taladro,
        proyecto=proyecto,
        campana=campana,
        diametro=diametro,
        lito1=lito1,
        tipo_litologico=tipo_litologico,
        tipo_fractura=tipo_fractura,
        direccion=direccion,
        isrm=isrm,
        ucs_min=ucs_min,
        ucs_max=ucs_max,
        from_min=from_min,
        from_max=from_max,
        fecha_desde=fecha_desde,
        fecha_hasta=fecha_hasta,
    )

    total_global = int(
        db.query(func.count(models.EnsayoPLT.EnsayoPLT_ID))
        .filter(models.EnsayoPLT.OrigenPLT == "REGULAR")
        .scalar()
        or 0
    )
    total_filtered = int(filtered.count())
    total_pages = max(1, math.ceil(total_filtered / page_size)) if total_filtered > 0 else 1
    safe_page = min(page, total_pages)
    offset = (safe_page - 1) * page_size

    order_clauses = _resolve_order_clauses(sort_by, sort_dir)
    rows = filtered.order_by(*order_clauses).offset(offset).limit(page_size).all()

    return {
        "page": safe_page,
        "page_size": page_size,
        "total_global": total_global,
        "total_filtered": total_filtered,
        "total_pages": total_pages,
        "items": [
            _format_plt_row(p, cod_s, proy_s, maps, lito_fallback)
            for p, cod_s, proy_s in rows
        ],
    }


@router.get("/api/ensayos-plt/export")
def export_plt_regulares(
    q: Optional[str] = Query(None),
    taladro: Optional[str] = Query(None),
    proyecto: Optional[str] = Query(None),
    campana: Optional[str] = Query(None),
    diametro: Optional[str] = Query(None),
    lito1: Optional[str] = Query(None),
    tipo_litologico: Optional[str] = Query(None),
    tipo_fractura: Optional[str] = Query(None),
    direccion: Optional[str] = Query(None),
    isrm: Optional[str] = Query(None),
    ucs_min: Optional[float] = Query(None),
    ucs_max: Optional[float] = Query(None),
    from_min: Optional[float] = Query(None),
    from_max: Optional[float] = Query(None),
    fecha_desde: Optional[str] = Query(None),
    fecha_hasta: Optional[str] = Query(None),
    sort_by: str = Query("id"),
    sort_dir: str = Query("desc"),
    page: Optional[int] = Query(None, ge=1),
    page_size: Optional[int] = Query(None, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Exporta a Excel multi-hoja los Ensayos PLT Regulares filtrados (completo o página actual)."""
    maps = _load_catalog_maps(db)
    lito_fallback = _build_lito_group_fallback()

    filtered = _build_filtered_search_query(
        db,
        maps,
        q=q,
        taladro=taladro,
        proyecto=proyecto,
        campana=campana,
        diametro=diametro,
        lito1=lito1,
        tipo_litologico=tipo_litologico,
        tipo_fractura=tipo_fractura,
        direccion=direccion,
        isrm=isrm,
        ucs_min=ucs_min,
        ucs_max=ucs_max,
        from_min=from_min,
        from_max=from_max,
        fecha_desde=fecha_desde,
        fecha_hasta=fecha_hasta,
    )

    ordered = filtered.order_by(*_resolve_order_clauses(sort_by, sort_dir))
    if page is not None and page_size is not None:
        ordered = ordered.offset((page - 1) * page_size).limit(page_size)
    rows = ordered.all()

    items = [_format_plt_row(p, cod_s, proy_s, maps, lito_fallback) for p, cod_s, proy_s in rows]
    db.close()

    from app.services.plt_regular_exporter import export_plt_regulares_to_excel

    buf, filename = export_plt_regulares_to_excel(
        items,
        proyecto_filtro=proyecto,
    )
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/api/ensayos-plt/exportar-template")
def export_plt_regulares_template_post(payload: Dict[str, Any] = Body(...)):
    """
    Exporta filas PLT Regulares en memoria usando la plantilla oficial `plt_regular_template.xlsx`.
    Usado por Vista por Taladro (antes o después de guardar) y Página Actual del Explorador.
    """
    from app.services.plt_regular_exporter import export_plt_regulares_to_excel

    items = payload.get("items")
    if items is None:
        items = [payload]
    if not isinstance(items, list):
        raise HTTPException(status_code=400, detail="'items' debe ser una lista de registros PLT.")

    proyecto = payload.get("proyecto")
    taladro = payload.get("taladro")

    buf, filename = export_plt_regulares_to_excel(
        items,
        proyecto_filtro=proyecto,
        taladro_filtro=taladro,
    )
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _find_sondaje_by_name(db: Session, taladro: str) -> Optional[models.Sondaje]:
    clean = str(taladro or "").strip()
    if not clean:
        return None
    s = db.query(models.Sondaje).filter_by(CodigoSondaje=clean).first()
    if s:
        return s
    return (
        db.query(models.Sondaje)
        .filter(func.upper(func.trim(models.Sondaje.CodigoSondaje)) == clean.upper())
        .first()
    )


@router.get("/api/ensayos-plt/registro")
def get_plt_registro_taladro(
    taladro: str = Query(..., description="Código de sondaje a consultar"),
    project_scope: Optional[str] = Depends(resolve_request_project_scope),
    db: Session = Depends(get_db),
):
    """Obtiene únicamente los Ensayos PLT Regulares de un sondaje (módulo desacoplado)."""
    s = _find_sondaje_by_name(db, taladro)
    if not s:
        raise HTTPException(status_code=404, detail=f"Sondaje '{taladro}' no encontrado en GEMA.")
    if not projects_match(s.Proyecto, project_scope):
        raise HTTPException(
            status_code=403,
            detail=f"El sondaje '{s.CodigoSondaje}' pertenece al proyecto '{s.Proyecto or 'Sin proyecto'}', distinto al proyecto activo '{project_scope}'.",
        )
    camp_obj = db.query(models.Campaña).filter_by(CampañaID=s.CampañaID).first() if s.CampañaID else None
    rows = serialize_regular_plt_rows(db, s.SondajeID)
    return {
        "taladro": s.CodigoSondaje,
        "proyecto": normalize_concrete_project(s.Proyecto) or (s.Proyecto or ""),
        "campana": camp_obj.NombreCampaña if camp_obj else "",
        "ensayos_plt": [r.model_dump() for r in rows],
    }


@router.post("/api/ensayos-plt/registro")
def save_plt_registro_taladro(
    raw_payload: Dict[str, Any] = Body(...),
    taladro: Optional[str] = Query(None, description="Código de sondaje destino"),
    project_scope: Optional[str] = Depends(resolve_request_project_scope),
    db: Session = Depends(get_db),
    service: ValidationService = Depends(get_validation_service),
):
    """Guarda únicamente los Ensayos PLT Regulares de un sondaje usando validación SSOT aislada (scope='plt')."""
    target_name = str(taladro or raw_payload.get("taladro") or raw_payload.get("name") or "").strip()
    if not target_name:
        raise HTTPException(status_code=422, detail="Debe indicar el código de 'taladro' para guardar Ensayos PLT.")

    s = _find_sondaje_by_name(db, target_name)
    if not s:
        raise HTTPException(
            status_code=404,
            detail=f"El sondaje '{target_name}' aún no existe en la base de datos. Guarda primero los datos principales del sondaje antes de guardar Ensayos PLT.",
        )

    canonical_proj = normalize_concrete_project(s.Proyecto) or normalize_concrete_project(raw_payload.get("proyecto"))
    if project_scope and not projects_match(s.Proyecto or canonical_proj, project_scope):
        raise HTTPException(
            status_code=409,
            detail=f"No se puede guardar PLT de '{s.CodigoSondaje}' (proyecto '{s.Proyecto or canonical_proj}') mientras el selector activo está en '{project_scope}'.",
        )

    raw_rows = raw_payload.get("ensayos_plt")
    if raw_rows is None or not isinstance(raw_rows, list):
        raise HTTPException(status_code=422, detail="'ensayos_plt' debe ser una lista de registros PLT.")

    # Usar contexto de collar/corridas del payload si se proveyó, o leerlo desde BD para reglas cruzadas
    db_ctx = build_plt_validation_context_from_db(db, s)
    ctx_collar = raw_payload.get("collar") if isinstance(raw_payload.get("collar"), dict) and raw_payload.get("collar") else db_ctx["collar"]
    ctx_corridas = (
        raw_payload.get("corridas")
        if isinstance(raw_payload.get("corridas"), list) and len(raw_payload.get("corridas")) > 0
        else db_ctx["corridas"]
    )
    validation_payload: Dict[str, Any] = {
        "name": s.CodigoSondaje,
        "proyecto": canonical_proj or (s.Proyecto or ""),
        "collar": ctx_collar,
        "corridas": ctx_corridas,
        "ensayos_plt": raw_rows,
    }

    service.enforce_save_gate(
        validation_payload,
        scope="plt",
        error_message="Los Ensayos PLT tienen errores críticos o campos obligatorios vacíos (SSOT).",
    )

    try:
        parsed_rows = [EnsayoPltSchema.model_validate(item) for item in raw_rows]
    except ValidationError as exc:
        clean_errors = [
            {"loc": list(err.get("loc", ())), "msg": str(err.get("msg", "")), "type": str(err.get("type", ""))}
            for err in exc.errors()
        ]
        raise HTTPException(status_code=422, detail=clean_errors) from exc

    engine = GemaMigrationEngine(db)
    camp_obj = db.query(models.Campaña).filter_by(CampañaID=s.CampañaID).first() if s.CampañaID else None
    campana_name = str(raw_payload.get("campana") or (camp_obj.NombreCampaña if camp_obj else "") or current_calendar_year())
    try:
        campana_id = engine.resolve_campana(campana_name)
        engine.migrate_ensayos_plt(s.SondajeID, campana_id, [p.model_dump() for p in parsed_rows])
        db.commit()
    except DataError as de:
        db.rollback()
        raise HTTPException(
            status_code=422,
            detail=f"Valor PLT excede la longitud o rango numérico permitido en SQL Server: {str(de.orig)}",
        ) from de
    except IntegrityError as ie:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=f"Conflicto de integridad al guardar Ensayos PLT: {str(ie.orig)}",
        ) from ie
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Error al guardar Ensayos PLT: {str(exc)}",
        ) from exc

    saved_rows = serialize_regular_plt_rows(db, s.SondajeID)
    return {
        "status": "success",
        "message": f"Ensayos PLT de {s.CodigoSondaje} guardados con éxito ({len(saved_rows)} registros)",
        "taladro": s.CodigoSondaje,
        "ensayos_plt": [r.model_dump() for r in saved_rows],
    }
