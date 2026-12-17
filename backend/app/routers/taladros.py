import math
import re
from datetime import date, datetime, timedelta
from fastapi import APIRouter, Body, HTTPException, Depends, Query
from pydantic import ValidationError
from sqlalchemy.orm import Session
from sqlalchemy import func, case, or_
from sqlalchemy.exc import IntegrityError
from typing import Any, Dict, List, Optional

from app.schemas import TaladroSchema, CorridaSchema, SurveySchema, DiscontinuidadSchema, EnsayoPltSchema
from app.database import get_db
from app import models
from app.core.campana_service import current_calendar_year
from app.core.migration_service import GemaMigrationEngine
from app.core.projects import (
    CANONICAL_PROJECTS,
    apply_project_filter,
    normalize_concrete_project,
    projects_match,
    resolve_request_project_scope,
)
from app.validation.adapters.payload_adapter import snapshot_from_payload
from app.validation.contracts import Operation
from app.validation.service import ValidationService, get_validation_service
from app.routers.lgg_photos import delete_sondaje_photos, promote_draft_photos, rename_sondaje_photos

router = APIRouter(
    prefix="/api/taladros",
    tags=["Taladros"]
)

# ──────────────────────────────────────────────────────────────────────────────
# Helpers de normalización y parseo de nombres
# ──────────────────────────────────────────────────────────────────────────────
def parse_taladro_name(name: str):
    match = re.match(r"^([A-Za-z]+)(\d+)-(\d+)$", name.strip())
    if match:
        prefix, year_str, num_str = match.groups()
        year = int("20" + year_str)
        number = int(num_str)
        return prefix, year, number
    else:
        return "FEGT", 2020, 1

def make_taladro_name(prefix: str, year: int, number: int) -> str:
    year_str = str(year)[-2:]
    return f"{prefix}{year_str}-{number:03d}"

def normalize_strength(val) -> str:
    if val is None:
        return "-1"
    val_str = str(val).strip().upper()
    if val_str in ("", "-1", "-1.0", "NONE", "NULL", "S/D", "-"):
        return "-1"
    if val_str in ("0", "1", "2", "3", "4", "5", "6"):
        return f"R{val_str}"
    if val_str in ("R0", "R1", "R2", "R3", "R4", "R5", "R6"):
        return val_str
    return "-1"

def to_m(val) -> Optional[float]:
    """Convierte valor numérico a float finito sin mutar negativos ni vacíos a 0.0."""
    if val is None or isinstance(val, bool):
        return None
    try:
        f = float(val)
    except (ValueError, TypeError):
        return None
    if not math.isfinite(f):
        return None
    return round(f, 4)

def to_int0(val) -> Optional[int]:
    if val is None or isinstance(val, bool):
        return None
    try:
        v = int(val)
    except (ValueError, TypeError):
        return None
    return v

def calc_frf(lrf_val) -> int:
    """Calcula el número de fragmentos de roca fracturada (FRF) a partir de LRF (m)."""
    lrf = lrf_val or 0.0
    return math.floor(round(lrf * 100) / 5) + 1 if lrf > 0 else 0

def safe_int(val, default: int = -1) -> int:
    """Convierte valores numéricos/string a entero; devuelve default si no es numérico."""
    if val is None:
        return default
    try:
        f = float(str(val).strip())
        return int(f) if f.is_integer() else round(f)
    except (ValueError, TypeError):
        return default

# ──────────────────────────────────────────────────────────────────────────────
# Endpoints de Dashboard e Historial
# ──────────────────────────────────────────────────────────────────────────────

def _build_dashboard_aggs(db: Session):
    """Subqueries agregadas por SondajeID para listado y KPIs (sin consultas N+1)."""
    interval_len = case(
        (models.LogueoGeotecnicoGeneral.IntervaloA > models.LogueoGeotecnicoGeneral.IntervaloDe,
         models.LogueoGeotecnicoGeneral.IntervaloA - models.LogueoGeotecnicoGeneral.IntervaloDe),
        else_=0.0,
    )
    has_valid_rqd = (
        models.LogueoGeotecnicoGeneral.SumaFragmentos10cm.isnot(None)
        & (models.LogueoGeotecnicoGeneral.SumaFragmentos10cm >= 0)
        & (models.LogueoGeotecnicoGeneral.IntervaloA > models.LogueoGeotecnicoGeneral.IntervaloDe)
    )
    lgg_agg = db.query(
        models.LogueoGeotecnicoGeneral.SondajeID.label("sid"),
        func.sum(interval_len).label("perf_total"),
        func.sum(case((has_valid_rqd, models.LogueoGeotecnicoGeneral.SumaFragmentos10cm), else_=0.0)).label("rqd_valid_m"),
        func.sum(case((has_valid_rqd, interval_len), else_=0.0)).label("rqd_base_m"),
        func.count().label("corridas_count"),
    ).group_by(models.LogueoGeotecnicoGeneral.SondajeID).subquery()

    rmr_run_len = case(
        (models.ValidacionRMR.IntervaloA > models.ValidacionRMR.IntervaloDe,
         models.ValidacionRMR.IntervaloA - models.ValidacionRMR.IntervaloDe),
        else_=func.coalesce(models.ValidacionRMR.LongitudCorrida, 1.0),
    )
    valid_rmr76 = models.ValidacionRMR.RMR76_Total.isnot(None) & (models.ValidacionRMR.RMR76_Total >= 0)
    valid_rmr89 = models.ValidacionRMR.RMR89_Total.isnot(None) & (models.ValidacionRMR.RMR89_Total >= 0)
    rmr_agg = db.query(
        models.ValidacionRMR.SondajeID.label("sid"),
        func.sum(case((valid_rmr76, models.ValidacionRMR.RMR76_Total * rmr_run_len), else_=0.0)).label("rmr76_num"),
        func.sum(case((valid_rmr76, rmr_run_len), else_=0.0)).label("rmr76_den"),
        func.sum(case((valid_rmr89, models.ValidacionRMR.RMR89_Total * rmr_run_len), else_=0.0)).label("rmr89_num"),
        func.sum(case((valid_rmr89, rmr_run_len), else_=0.0)).label("rmr89_den"),
    ).group_by(models.ValidacionRMR.SondajeID).subquery()

    est_agg = db.query(
        models.LogueoEstructural.SondajeID.label("sid"),
        func.count().label("estructuras_count"),
    ).group_by(models.LogueoEstructural.SondajeID).subquery()

    plt_agg = db.query(
        models.EnsayoPLT.SondajeID.label("sid"),
        func.count().label("plt_count"),
    ).filter(
        models.EnsayoPLT.SondajeID.isnot(None),
        models.EnsayoPLT.OrigenPLT == "REGULAR",
    ).group_by(models.EnsayoPLT.SondajeID).subquery()

    survey_agg = db.query(
        models.Survey.SondajeID.label("sid"),
        func.count().label("surveys_count"),
    ).group_by(models.Survey.SondajeID).subquery()

    raw_rqd = (lgg_agg.c.rqd_valid_m * 100.0) / func.nullif(lgg_agg.c.rqd_base_m, 0)
    rqd_pct_expr = case(
        (lgg_agg.c.rqd_base_m > 0, case((raw_rqd > 100.0, 100.0), else_=raw_rqd)),
        else_=None,
    )
    rmr76_expr = case(
        (rmr_agg.c.rmr76_den > 0, rmr_agg.c.rmr76_num / func.nullif(rmr_agg.c.rmr76_den, 0)),
        else_=None,
    )
    rmr89_expr = case(
        (rmr_agg.c.rmr89_den > 0, rmr_agg.c.rmr89_num / func.nullif(rmr_agg.c.rmr89_den, 0)),
        else_=None,
    )
    return lgg_agg, rmr_agg, est_agg, plt_agg, survey_agg, rqd_pct_expr, rmr76_expr, rmr89_expr


def _apply_dashboard_filters(
    query,
    *,
    rqd_pct_expr,
    rmr76_expr,
    rmr89_expr,
    fecha_desde: Optional[str],
    fecha_hasta: Optional[str],
    q: Optional[str],
    search_global: bool,
    project_scope: Optional[str],
    campana: Optional[str],
    geologo: Optional[str],
    diametro: Optional[str],
    rqd_min: Optional[float],
    rqd_max: Optional[float],
    rmr76_min: Optional[float],
    rmr76_max: Optional[float],
    rmr89_min: Optional[float],
    rmr89_max: Optional[float],
):
    if not search_global:
        if fecha_desde:
            try:
                desde = datetime.strptime(fecha_desde, "%Y-%m-%d")
                query = query.filter(models.Sondaje.FechaRegistro >= desde)
            except ValueError:
                pass
        if fecha_hasta:
            try:
                hasta = datetime.strptime(fecha_hasta, "%Y-%m-%d") + timedelta(days=1)
                query = query.filter(models.Sondaje.FechaRegistro < hasta)
            except ValueError:
                pass

    if campana and campana.strip():
        camp_clean = campana.strip()
        query = query.filter(models.Campaña.NombreCampaña.ilike(f"%{camp_clean}%"))

    if q and q.strip():
        q_clean = q.strip()
        query = query.filter(
            or_(
                models.Sondaje.CodigoSondaje.ilike(f"%{q_clean}%"),
                models.Sondaje.Geotecnico.ilike(f"%{q_clean}%"),
                models.Sondaje.DiametroPerfora.ilike(f"%{q_clean}%"),
                models.Campaña.NombreCampaña.ilike(f"%{q_clean}%"),
            )
        )

    query = apply_project_filter(query, models.Sondaje.Proyecto, project_scope)
    if geologo and geologo.strip():
        query = query.filter(models.Sondaje.Geotecnico.ilike(f"%{geologo.strip()}%"))
    if diametro and diametro.strip():
        query = query.filter(models.Sondaje.DiametroPerfora.ilike(f"%{diametro.strip()}%"))

    if rqd_min is not None:
        query = query.filter(rqd_pct_expr >= rqd_min)
    if rqd_max is not None:
        query = query.filter(rqd_pct_expr <= rqd_max)
    if rmr76_min is not None:
        query = query.filter(rmr76_expr >= rmr76_min)
    if rmr76_max is not None:
        query = query.filter(rmr76_expr <= rmr76_max)
    if rmr89_min is not None:
        query = query.filter(rmr89_expr >= rmr89_min)
    if rmr89_max is not None:
        query = query.filter(rmr89_expr <= rmr89_max)
    return query


@router.get("/dashboard-stats")
def get_dashboard_stats(
    fecha_desde: Optional[str] = Query(None, description="YYYY-MM-DD"),
    fecha_hasta: Optional[str] = Query(None, description="YYYY-MM-DD"),
    q: Optional[str] = Query(None, description="Buscar por código de sondaje, geólogo o campaña"),
    search_global: bool = Query(False, description="Ignorar filtro de fecha"),
    project_scope: Optional[str] = Depends(resolve_request_project_scope),
    campana: Optional[str] = Query(None, description="Campaña o año (ej. 2023)"),
    geologo: Optional[str] = Query(None),
    diametro: Optional[str] = Query(None),
    rqd_min: Optional[float] = Query(None, ge=0, le=100),
    rqd_max: Optional[float] = Query(None, ge=0, le=100),
    rmr76_min: Optional[float] = Query(None, ge=0, le=100),
    rmr76_max: Optional[float] = Query(None, ge=0, le=100),
    rmr89_min: Optional[float] = Query(None, ge=0, le=100),
    rmr89_max: Optional[float] = Query(None, ge=0, le=100),
    db: Session = Depends(get_db),
):
    """Calcula estadísticas geomecánicas reales directo de SQL Server para el Dashboard.

    Acepta los MISMOS filtros que GET /api/taladros (paginado) para que los KPIs
    reflejen el subconjunto filtrado activo (patrón Mapeo: data.kpis).
    """
    try:
        lgg_agg, rmr_agg, _, _, _, rqd_pct_expr, rmr76_expr, rmr89_expr = _build_dashboard_aggs(db)

        sondaje_q = (
            db.query(models.Sondaje.SondajeID)
            .outerjoin(models.Campaña, models.Campaña.CampañaID == models.Sondaje.CampañaID)
            .outerjoin(lgg_agg, lgg_agg.c.sid == models.Sondaje.SondajeID)
            .outerjoin(rmr_agg, rmr_agg.c.sid == models.Sondaje.SondajeID)
        )
        sondaje_q = _apply_dashboard_filters(
            sondaje_q,
            rqd_pct_expr=rqd_pct_expr,
            rmr76_expr=rmr76_expr,
            rmr89_expr=rmr89_expr,
            fecha_desde=fecha_desde,
            fecha_hasta=fecha_hasta,
            q=q,
            search_global=search_global,
            project_scope=project_scope,
            campana=campana,
            geologo=geologo,
            diametro=diametro,
            rqd_min=rqd_min,
            rqd_max=rqd_max,
            rmr76_min=rmr76_min,
            rmr76_max=rmr76_max,
            rmr89_min=rmr89_min,
            rmr89_max=rmr89_max,
        )

        total_sondajes = sondaje_q.count()

        today_start = datetime.combine(date.today(), datetime.min.time())
        today_end = datetime.combine(date.today(), datetime.max.time())

        # Agregado único LGG (reduce 3 roundtrips SQL a 1 consulta)
        lgg_agg_row = db.query(
            func.sum(models.LogueoGeotecnicoGeneral.IntervaloA - models.LogueoGeotecnicoGeneral.IntervaloDe),
            func.sum(
                case(
                    (
                        (models.LogueoGeotecnicoGeneral.FechaRegistro >= today_start)
                        & (models.LogueoGeotecnicoGeneral.FechaRegistro <= today_end),
                        models.LogueoGeotecnicoGeneral.IntervaloA - models.LogueoGeotecnicoGeneral.IntervaloDe,
                    ),
                    else_=0.0,
                )
            ),
            func.sum(models.LogueoGeotecnicoGeneral.SumaFragmentos10cm),
        ).filter(
            models.LogueoGeotecnicoGeneral.SondajeID.in_(sondaje_q)
        ).one()

        perf_total = float(lgg_agg_row[0]) if lgg_agg_row[0] is not None else 0.0
        perf_hoy = float(lgg_agg_row[1]) if lgg_agg_row[1] is not None else 0.0
        tot_rqd_m = float(lgg_agg_row[2]) if lgg_agg_row[2] is not None else 0.0

        # RMR76 y RMR89 Promedios (del subconjunto filtrado)
        rmr_row = db.query(
            func.avg(case(((models.ValidacionRMR.RMR76_Total >= 0), models.ValidacionRMR.RMR76_Total), else_=None)),
            func.avg(case(((models.ValidacionRMR.RMR89_Total >= 0), models.ValidacionRMR.RMR89_Total), else_=None)),
        ).filter(
            models.ValidacionRMR.SondajeID.in_(sondaje_q)
        ).one()
        rmr_76_avg = round(float(rmr_row[0]), 1) if rmr_row[0] is not None else None
        rmr_avg = float(rmr_row[1]) if rmr_row[1] is not None else 0.0

        # RQD % Promedio: Suma(Fragmentos>=10cm) / Suma(Avance) * 100
        rqd_avg = 0.0
        if perf_total > 0.0:
            rqd_avg = min(100.0, max(0.0, (tot_rqd_m / perf_total) * 100.0))

        # Geólogo / Mapeador más reciente (del subconjunto filtrado)
        last_geo_row = sondaje_q.with_entities(models.Sondaje.Geotecnico).order_by(
            models.Sondaje.FechaRegistro.desc()
        ).first()
        last_geologo = last_geo_row[0] if last_geo_row and last_geo_row[0] else "RD/RB"

        # Total ensayos PLT regulares en el subconjunto filtrado
        total_plt = (
            db.query(func.count(models.EnsayoPLT.EnsayoPLT_ID))
            .filter(
                models.EnsayoPLT.SondajeID.in_(sondaje_q),
                models.EnsayoPLT.OrigenPLT == "REGULAR",
            )
            .scalar()
            or 0
        )

        return {
            "total_taladros": total_sondajes,
            "perf_total_m": round(perf_total, 2),
            "perf_total_hoy": round(perf_hoy, 2),
            "total_plt": int(total_plt),
            "rmr_76_promedio": rmr_76_avg,
            "rmr_promedio": round(rmr_avg, 1),
            "rqd_promedio": round(rqd_avg, 1),
            "geologo_mas_reciente": last_geologo
        }
    except Exception as e:
        print("Error calculando estadísticas del dashboard en GEMA:", e)
        return {
            "total_taladros": 0,
            "perf_total_m": 0.0,
            "perf_total_hoy": 0.0,
            "total_plt": 0,
            "rmr_76_promedio": None,
            "rmr_promedio": 0.0,
            "rqd_promedio": 0.0,
            "geologo_mas_reciente": "N/A"
        }

@router.get("")
def list_taladros(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    order_by: str = Query(
        "fecha_registro",
        pattern="^(fecha_registro|name|proyecto|perf_total|rqd_pct|rmr_76|rmr_89|corridas_count|estructuras_count|plt_count)$",
    ),
    order_dir: str = Query("desc", pattern="^(asc|desc)$"),
    fecha_desde: Optional[str] = Query(None, description="YYYY-MM-DD"),
    fecha_hasta: Optional[str] = Query(None, description="YYYY-MM-DD"),
    q: Optional[str] = Query(None, description="Buscar por código de sondaje, geólogo o campaña"),
    search_global: bool = Query(False, description="Ignorar filtro de fecha y buscar en todo el historial"),
    project_scope: Optional[str] = Depends(resolve_request_project_scope),
    campana: Optional[str] = Query(None, description="Campaña o año (ej. 2023)"),
    geologo: Optional[str] = Query(None),
    diametro: Optional[str] = Query(None),
    rqd_min: Optional[float] = Query(None, ge=0, le=100),
    rqd_max: Optional[float] = Query(None, ge=0, le=100),
    rmr76_min: Optional[float] = Query(None, ge=0, le=100),
    rmr76_max: Optional[float] = Query(None, ge=0, le=100),
    rmr89_min: Optional[float] = Query(None, ge=0, le=100),
    rmr89_max: Optional[float] = Query(None, ge=0, le=100),
    db: Session = Depends(get_db),
):
    """Listado PAGINADO de sondajes con filtros y métricas agregadas en SQL (patrón GEMA-Mapeo).

    Devuelve {items, total_filtered, total_pages, page, page_size} en una sola consulta sin N+1.
    """
    try:
        lgg_agg, rmr_agg, est_agg, plt_agg, survey_agg, rqd_pct_expr, rmr76_expr, rmr89_expr = _build_dashboard_aggs(db)

        query = (
            db.query(
                models.Sondaje,
                models.Campaña.NombreCampaña,
                lgg_agg.c.perf_total,
                lgg_agg.c.corridas_count,
                rqd_pct_expr.label("rqd_pct"),
                rmr76_expr.label("rmr_76"),
                rmr89_expr.label("rmr_89"),
                est_agg.c.estructuras_count,
                plt_agg.c.plt_count,
                survey_agg.c.surveys_count,
            )
            .outerjoin(models.Campaña, models.Campaña.CampañaID == models.Sondaje.CampañaID)
            .outerjoin(lgg_agg, lgg_agg.c.sid == models.Sondaje.SondajeID)
            .outerjoin(rmr_agg, rmr_agg.c.sid == models.Sondaje.SondajeID)
            .outerjoin(est_agg, est_agg.c.sid == models.Sondaje.SondajeID)
            .outerjoin(plt_agg, plt_agg.c.sid == models.Sondaje.SondajeID)
            .outerjoin(survey_agg, survey_agg.c.sid == models.Sondaje.SondajeID)
        )

        query = _apply_dashboard_filters(
            query,
            rqd_pct_expr=rqd_pct_expr,
            rmr76_expr=rmr76_expr,
            rmr89_expr=rmr89_expr,
            fecha_desde=fecha_desde,
            fecha_hasta=fecha_hasta,
            q=q,
            search_global=search_global,
            project_scope=project_scope,
            campana=campana,
            geologo=geologo,
            diametro=diametro,
            rqd_min=rqd_min,
            rqd_max=rqd_max,
            rmr76_min=rmr76_min,
            rmr76_max=rmr76_max,
            rmr89_min=rmr89_min,
            rmr89_max=rmr89_max,
        )

        # ── Total + ordenamiento (coincidencia exacta primero si hay q, como Mapeo) ──
        total_filtered = query.count()
        total_pages = max(1, (total_filtered + page_size - 1) // page_size)

        order_map = {
            "fecha_registro": models.Sondaje.FechaRegistro,
            "name": models.Sondaje.CodigoSondaje,
            "proyecto": models.Sondaje.Proyecto,
            "perf_total": func.coalesce(lgg_agg.c.perf_total, 0.0),
            "rqd_pct": func.coalesce(rqd_pct_expr, -1.0),
            "rmr_76": func.coalesce(rmr76_expr, -1.0),
            "rmr_89": func.coalesce(rmr89_expr, -1.0),
            "corridas_count": func.coalesce(lgg_agg.c.corridas_count, 0),
            "estructuras_count": func.coalesce(est_agg.c.estructuras_count, 0),
            "plt_count": func.coalesce(plt_agg.c.plt_count, 0),
        }
        order_col = order_map.get(order_by, models.Sondaje.FechaRegistro)
        order_expr = order_col.asc() if order_dir == "asc" else order_col.desc()

        order_clauses = []
        if q and q.strip():
            q_clean = q.strip().lower()
            exact_order = case(
                (func.lower(models.Sondaje.CodigoSondaje) == q_clean, 0),
                (func.lower(models.Sondaje.CodigoSondaje).like(f"{q_clean}%"), 1),
                else_=2,
            )
            order_clauses.append(exact_order)
        order_clauses.extend([order_expr, models.Sondaje.SondajeID.desc()])

        items = (
            query.order_by(*order_clauses)
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        results = []
        for s, campana_nombre, perf_total, corridas_count, rqd_pct, rmr_76, rmr_89, estructuras_count, plt_count, surveys_count in items:
            results.append({
                "name": s.CodigoSondaje,
                "campana": campana_nombre or "",
                "proyecto": normalize_concrete_project(s.Proyecto) or (s.Proyecto or ""),
                "geologo": s.Geotecnico or "RD/RB",
                "diametro": s.DiametroPerfora or "HQ3",
                "inclinacion": float(s.InclinacionTaladro) if s.InclinacionTaladro is not None else -60.0,
                "fecha_registro": s.FechaRegistro.strftime("%Y-%m-%d") if s.FechaRegistro else "",
                "corridas_count": int(corridas_count or 0),
                "estructuras_count": int(estructuras_count or 0),
                "plt_count": int(plt_count or 0),
                "surveys_count": int(surveys_count or 0),
                "perf_total": round(float(perf_total or 0.0), 2),
                "rqd_pct": round(float(rqd_pct), 1) if rqd_pct is not None else None,
                "rmr_76": round(float(rmr_76), 1) if rmr_76 is not None else None,
                "rmr_89": round(float(rmr_89), 1) if rmr_89 is not None else None,
            })

        return {
            "items": results,
            "total_filtered": total_filtered,
            "total_pages": total_pages,
            "page": page,
            "page_size": page_size,
        }
    except Exception as e:
        print("[!] Error en GET /api/taladros:", e)
        return {
            "items": [],
            "total_filtered": 0,
            "total_pages": 0,
            "page": page,
            "page_size": page_size,
        }

@router.get("/existe")
def check_taladro_existe(name: str = Query(..., description="Código de sondaje a verificar"), db: Session = Depends(get_db)):
    """Verifica si un código de sondaje ya existe y retorna su proyecto dueño."""
    clean = name.strip()
    s = db.query(models.Sondaje).filter(models.Sondaje.CodigoSondaje == clean).first()
    proj = (normalize_concrete_project(s.Proyecto) or s.Proyecto) if s else None
    return {"name": clean, "exists": s is not None, "proyecto": proj}

@router.get("/{name}", response_model=TaladroSchema)
def get_taladro(
    name: str,
    project_scope: Optional[str] = Depends(resolve_request_project_scope),
    db: Session = Depends(get_db),
):
    """Obtiene toda la información de un sondaje por su código, respetando el proyecto activo."""
    s = db.query(models.Sondaje).filter_by(CodigoSondaje=name).first()
    if not s:
        raise HTTPException(status_code=404, detail="Sondaje no encontrado en GEMA")
    if not projects_match(s.Proyecto, project_scope):
        raise HTTPException(
            status_code=403,
            detail=f"El sondaje '{name}' pertenece al proyecto '{s.Proyecto or 'Sin proyecto'}', distinto al proyecto activo '{project_scope}'.",
        )
        
    collar = s.collar
    geologo = s.Geotecnico if s.Geotecnico is not None else ""

    campana_obj = db.query(models.Campaña).filter_by(CampañaID=s.CampañaID).first()
    campana_str = campana_obj.NombreCampaña if campana_obj else ""

    turno_global = "D"
    if s.TurnoID:
        turno_obj = db.query(models.Turno).filter_by(TurnoID=s.TurnoID).first()
        if turno_obj:
            turno_global = turno_obj.Codigo.strip()

    # Pre-cargar diccionarios de resolución reversa (ID -> Texto) para evitar N+1 queries
    lito_map = {l.LitologiaID: l.CodigoLitologia.strip() for l in db.query(models.Litologia).all()}
    est_map = {e.TipoEstructuraID: e.CodigoEstructura.strip() for e in db.query(models.TipoEstructura).all()}
    rotura_map = {r.TipoFracturaPLT_ID: r.Codigo.strip() for r in db.query(models.TipoFracturaPLT).all()}
    dir_map = {d.DireccionID: d.Codigo.strip() for d in db.query(models.DireccionRuptura).all()}
    isrm_map = {r.ResistenciaISRM_ID: r.Codigo.strip() for r in db.query(models.ResistenciaISRM).all()}
    geotecnico_map = {g.GeotecnicoID: g.NombreCompleto.strip() for g in db.query(models.Geotecnico).all()}
    tipo_ensayo_map = {t.TipoEnsayoPLT_ID: t.Codigo.strip() for t in db.query(models.TipoEnsayoPLT).all()}
    diametro_map = {d.DiametroID: d.Codigo.strip() for d in db.query(models.DiametroPerfora).all()}
    factor_k_map = {fk.FactorK_ID: float(fk.FactorK) for fk in db.query(models.FactorK_PLT).all()}
    camp_map = {c.CampañaID: c.NombreCampaña.strip() for c in db.query(models.Campaña).all()}

    # 1. Recuperar Trayectorias (Surveys)
    surveys_list = []
    db_surveys = db.query(models.Survey).filter_by(SondajeID=s.SondajeID).order_by(models.Survey.Profundidad).all()
    for srv in db_surveys:
        surveys_list.append(SurveySchema(
            id=srv.SurveyID,
            depth=float(srv.Profundidad) if srv.Profundidad is not None else None,
            dip=float(srv.Inclinacion) if srv.Inclinacion is not None else None,
            azimuth=float(srv.Azimut) if srv.Azimut is not None else None,
        ))

    # 2. Recuperar Corridas (LGG) — Opción A: NULL -> -1 solo donde allow_m1=True; NULL -> None/"" donde allow_m1=False
    corridas_list = []
    db_corridas = db.query(models.LogueoGeotecnicoGeneral).filter_by(SondajeID=s.SondajeID).order_by(models.LogueoGeotecnicoGeneral.IntervaloDe).all()
    for c in db_corridas:
        rec_val = float(c.LongitudRecuperada) if c.LongitudRecuperada is not None else None
        rqd_val = float(c.SumaFragmentos10cm) if c.SumaFragmentos10cm is not None else -1.0
        lrf_val = float(c.LongitudRocaFracturada) if c.LongitudRocaFracturada is not None else -1.0
        if c.FRF is not None:
            frf_val = int(c.FRF)
        elif c.LongitudRocaFracturada is None:
            frf_val = -1
        else:
            frf_val = calc_frf(float(c.LongitudRocaFracturada))
        sf_val = float(c.SmallFrag_m) if c.SmallFrag_m is not None else -1.0

        corridas_list.append(CorridaSchema(
            id=c.LogueoGeneralID,
            corrida=c.NumeroRegistro,
            de=float(c.IntervaloDe),
            a=float(c.IntervaloA),
            rec_m=rec_val,
            rqd_m=rqd_val,
            lrf_m=lrf_val,
            frf=frf_val,
            small_frag_m=sf_val,
            lito1=lito_map.get(c.Litologia1ID, ""),
            lito2=lito_map.get(c.Litologia2ID, ""),
            lito3=lito_map.get(c.Litologia3ID, ""),
            resistencia=normalize_strength(c.ResistenciaEstimada),
            orientacion=None,
            offset=None,
            tipo_est1=est_map.get(c.TipoEstructura1ID) or "-1",
            tipo_est2=est_map.get(c.TipoEstructura2ID) or "-1",
            frac_nat=c.NumFracturasNaturales if c.NumFracturasNaturales is not None else -1,
            frac_buz30=c.NumFracBuz30 if c.NumFracBuz30 is not None else -1,
            frac_buz60=c.NumFrac30a60 if c.NumFrac30a60 is not None else -1,
            frac_buz90=c.NumFracBuz60 if c.NumFracBuz60 is not None else -1,
            abertura=float(c.Abertura) if c.Abertura is not None else -1.0,
            rugosidad=safe_int(c.Rugosidad, -1),
            jrc10=round(float(c.JRC10), 2) if c.JRC10 is not None else -1.0,
            intemperismo=c.GradoIntemperismo or "-1",
            relleno1=c.TipoRelleno1 or "-1",
            relleno2=c.TipoRelleno2 or "-1",
            espesor=float(c.EspesorRelleno) if c.EspesorRelleno is not None else -1.0,
            agua_obs=c.PresenciaAgua or "-1",
            geologo=geotecnico_map.get(c.GeotecnicoID) or None,
            campana=camp_map.get(c.CampañaID) or (campana_str or None),
            comentarios=c.Comentarios if c.Comentarios is not None else "",
        ))

    # 3. Recuperar Discontinuidades Estructurales (EST)
    discontinuidades_list = []
    db_discs = (
        db.query(models.LogueoEstructural)
        .filter_by(SondajeID=s.SondajeID)
        .order_by(
            models.LogueoEstructural.IntervaloDe,
            models.LogueoEstructural.Profundidad,
            models.LogueoEstructural.LogueoEstructuralID,
        )
        .all()
    )

    # Precomputar corridas en floats + mapa de intervalos para derivar el número
    # de corrida de cada discontinuidad sin O(n*m) sobre Decimal (perf: 631x257).
    corr_de = [float(c.IntervaloDe) for c in db_corridas]
    corr_a = [float(c.IntervaloA) for c in db_corridas]
    corr_num = [c.NumeroRegistro for c in db_corridas]
    interval_map = {(round(d, 2), round(a, 2)): num for d, a, num in zip(corr_de, corr_a, corr_num)}

    for d in db_discs:
        prof = float(d.Profundidad) if d.Profundidad is not None else None
        exact_key = (round(float(d.IntervaloDe), 2), round(float(d.IntervaloA), 2))
        corrida_num = interval_map.get(exact_key)
        if corrida_num is None and prof is not None:
            for i, de_ in enumerate(corr_de):
                if de_ <= prof <= corr_a[i]:
                    corrida_num = corr_num[i]
                    break
        if corrida_num is None:
            corrida_num = 1

        l1_code = lito_map.get(d.Litologia1ID, "")
        l2_code = lito_map.get(d.Litologia2ID, "")
        l3_code = lito_map.get(d.Litologia3ID, "")
        discontinuidades_list.append(DiscontinuidadSchema(
            id=d.LogueoEstructuralID,
            de=float(d.IntervaloDe),
            a=float(d.IntervaloA),
            profundidad=float(d.Profundidad) if d.Profundidad is not None else -1.0,
            litologia=l1_code,
            lito1=l1_code,
            lito2=l2_code,
            litologia2=l2_code,
            lito3=l3_code,
            litologia3=l3_code,
            tipo_estructura=est_map.get(d.TipoEstructuraID) or "-1",
            alfa=float(d.Alpha) if d.Alpha is not None else -1.0,
            beta=float(d.Beta) if d.Beta is not None else -1.0,
            dip=float(d.Dip) if d.Dip is not None else None,
            azimuth=float(d.Azimuth) if d.Azimuth is not None else None,
            forma=safe_int(d.Forma, -1),
            rugosidad=safe_int(d.Rugosidad, -1),
            jrc10=round(float(d.JRC10), 2) if d.JRC10 is not None else -1.0,
            abertura=float(d.Abertura) if d.Abertura is not None else -1.0,
            weathering=d.GradoIntemperismo or "-1",
            espesor=float(d.EspesorRelleno) if d.EspesorRelleno is not None else -1.0,
            relleno1=d.TipoRelleno1 or "-1",
            relleno2=d.TipoRelleno2 or "-1",
            dureza_pared=normalize_strength(d.DurezaParedEstructura),
            agua=d.PresenciaAgua or "-1",
            geotecnico=geotecnico_map.get(d.GeotecnicoID, ""),
            comentario=d.IntervaloComentario if d.IntervaloComentario is not None else "",
            campana=camp_map.get(d.CampañaID) or (campana_str or None),
            corrida=corrida_num
        ))

    # 4. Recuperar Ensayos PLT (sin valores inventados cuando BD tiene NULL)
    ensayos_plt_list = []
    db_plts = (
        db.query(models.EnsayoPLT)
        .filter_by(SondajeID=s.SondajeID, OrigenPLT="REGULAR")
        .order_by(models.EnsayoPLT.From_m, models.EnsayoPLT.EnsayoPLT_ID)
        .all()
    )
    for plt in db_plts:
        espesor_mm = round(float(plt.Espesor_D_cm * 10), 2) if plt.Espesor_D_cm is not None else None
        cd_val = float(plt.CorridaDesde_m) if plt.CorridaDesde_m is not None else None
        ch_val = float(plt.CorridaHasta_m) if plt.CorridaHasta_m is not None else None
        from_val = float(plt.From_m) if plt.From_m is not None else None
        to_val = float(plt.To_m) if plt.To_m is not None else None
        verif_corr = ""
        if cd_val is not None and ch_val is not None and from_val is not None and to_val is not None:
            verif_corr = "OK" if (cd_val <= from_val <= to_val <= ch_val) else "Error"
        verif_long = "OK" if plt.MuestraValidaLong is True else ("Error" if plt.MuestraValidaLong is False else "")
        s_caja = str(plt.NroCaja).strip() if plt.NroCaja is not None else ""
        nro_caja_val = int(s_caja) if (s_caja and s_caja.lstrip("-").isdigit()) else None
        raw_dir = dir_map.get(plt.DireccionID, "")
        dir_code = "NA" if raw_dir.upper() == "NA" else raw_dir

        ensayos_plt_list.append(EnsayoPltSchema(
            id=plt.EnsayoPLT_ID,
            fecha=plt.FechaEnsayo.strftime("%Y-%m-%d") if plt.FechaEnsayo else "",
            nro_muestra=plt.NroMuestra if plt.NroMuestra is not None else "",
            nro_caja=nro_caja_val,
            corrida_desde=cd_val,
            corrida_hasta=ch_val,
            from_m=from_val,
            to_m=to_val,
            verif_corrida=verif_corr,
            long_de_corrida_m=float(plt.LongCorrida_m) if plt.LongCorrida_m is not None else None,
            este_m=float(plt.CoordenadaEste) if plt.CoordenadaEste is not None else None,
            norte_m=float(plt.CoordenadaNorte) if plt.CoordenadaNorte is not None else None,
            elevacion_msnm=float(plt.Elevacion) if plt.Elevacion is not None else None,
            long_de_muestra_mm=float(plt.LongMuestra_mm) if plt.LongMuestra_mm is not None else None,
            tipo_de_ensayo=tipo_ensayo_map.get(plt.TipoEnsayoPLT_ID, ""),
            diametro_taladro_nominacion=diametro_map.get(plt.DiametroID, ""),
            litologia_1=lito_map.get(plt.LitologiaID_1, ""),
            litologia_2=lito_map.get(plt.LitologiaID_2, ""),
            litologia_3=lito_map.get(plt.LitologiaID_3, ""),
            tipo_litologico=plt.TipoLitologico if plt.TipoLitologico is not None else "",
            d_mm=espesor_mm,
            verif_de_longitud=verif_long,
            p_instr_kn=float(plt.FuerzaP_kN) if plt.FuerzaP_kN is not None else None,
            tipo_rotura_code=rotura_map.get(plt.TipoFracturaPLT_ID, ""),
            direccion_rotura_code=dir_code,
            ejecutadoPor=plt.EjecutadoPor if plt.EjecutadoPor is not None else "",
            is_mpa=float(plt.Is_MPa) if plt.Is_MPa is not None else None,
            fact_corr=float(plt.FactorCorr) if plt.FactorCorr is not None else None,
            is_50_mpa=float(plt.Is50_MPa) if plt.Is50_MPa is not None else None,
            factor_k=factor_k_map.get(plt.FactorK_ID),
            ucs=float(plt.UCS_MPa) if plt.UCS_MPa is not None else None,
            isrm_indice_r=isrm_map.get(plt.ResistenciaISRM_ID, ""),
            observaciones=plt.Observaciones if plt.Observaciones is not None else ""
        ))

    return TaladroSchema(
        name=name,
        proyecto=normalize_concrete_project(s.Proyecto) or (s.Proyecto if s.Proyecto is not None else ""),
        geologo=geologo,
        diametro=s.DiametroPerfora if s.DiametroPerfora is not None else "",
        inclinacion=float(s.InclinacionTaladro) if s.InclinacionTaladro is not None else None,
        campana=campana_str,
        fecha_registro=s.FechaRegistro.strftime("%Y-%m-%d") if s.FechaRegistro else "",

        # --- COLUMNAS CONECTADAS (Traducción Relacional -> Frontend) ---
        collar_este_proyectado=float(collar.CoordenadaEsteProyectado) if (collar and collar.CoordenadaEsteProyectado is not None) else None,
        collar_norte_proyectado=float(collar.CoordenadaNorteProyectado) if (collar and collar.CoordenadaNorteProyectado is not None) else None,
        collar_cota_proyectado=float(collar.ElevacionProyectado) if (collar and collar.ElevacionProyectado is not None) else None,
        prof_final_eoh_proyectada=float(collar.ProfundidadTotalProyectada) if (collar and collar.ProfundidadTotalProyectada is not None) else None,
        comentarios_proyectado=collar.ComentariosProyectado if (collar and collar.ComentariosProyectado is not None) else "",

        collar_este=float(collar.CoordenadaEste) if (collar and collar.CoordenadaEste is not None) else None,
        collar_norte=float(collar.CoordenadaNorte) if (collar and collar.CoordenadaNorte is not None) else None,
        collar_cota=float(collar.Elevacion) if (collar and collar.Elevacion is not None) else None,
        prof_final_eoh=float(collar.ProfundidadTotal) if (collar and collar.ProfundidadTotal is not None) else None,
        comentarios=collar.Comentarios if (collar and collar.Comentarios is not None) else "",
        turno=turno_global,
        surveys=surveys_list,
        corridas=corridas_list,
        discontinuidades=discontinuidades_list,
        ensayos_plt=ensayos_plt_list
    )

def validate_and_parse_taladro_payload(
    raw_payload: Dict[str, Any],
    service: ValidationService,
) -> TaladroSchema:
    """Evalúa el sondaje en la compuerta SSOT Operation.SAVE antes de tocar Pydantic o BD."""
    snapshot = snapshot_from_payload(raw_payload)
    val_result = service.evaluate_taladro(snapshot, Operation.SAVE)
    if not val_result.can_save:
        blocking_issues = [f.to_front_dict() for f in val_result.findings if f.blocking]
        warnings = [f.to_front_dict() for f in val_result.findings if not f.blocking]
        raise HTTPException(
            status_code=422,
            detail={
                "message": "El sondaje tiene errores críticos o campos obligatorios vacíos (SSOT).",
                "summary": val_result.summary,
                "issues": blocking_issues,
                "warnings": warnings,
                "ruleset_version": val_result.ruleset_version,
            },
        )
    try:
        return TaladroSchema.model_validate(raw_payload)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=exc.errors()) from exc


@router.post("")
def save_taladro(
    raw_payload: Dict[str, Any] = Body(...),
    project_scope: Optional[str] = Depends(resolve_request_project_scope),
    db: Session = Depends(get_db),
    service: ValidationService = Depends(get_validation_service),
):
    """Crea o actualiza un taladro verificando reglas SSOT y proyecto antes de migrar a SQL Server.

    Retry automático: si el INSERT de un sondaje NUEVO colisiona por PK (dos guardados
    simultáneos leyendo el mismo MAX(SondajeID), ya que la tabla no es IDENTITY), se
    reintenta 1 vez — el segundo intento calcula el MAX actualizado y no vuelve a colisionar.
    """
    taladro = validate_and_parse_taladro_payload(raw_payload, service)
    canonical_proj = normalize_concrete_project(taladro.proyecto)
    if not canonical_proj:
        raise HTTPException(
            status_code=422,
            detail={
                "message": f"Proyecto '{taladro.proyecto}' inválido. Seleccione uno de: {', '.join(CANONICAL_PROJECTS)}.",
            },
        )
    if project_scope and not projects_match(canonical_proj, project_scope):
        raise HTTPException(
            status_code=409,
            detail={
                "message": f"No se puede guardar '{taladro.name}' en el proyecto '{canonical_proj}' mientras el selector activo está en '{project_scope}'. Cambia el proyecto a '{canonical_proj}' o a 'Todos'.",
            },
        )
    taladro.proyecto = canonical_proj
    for attempt in range(2):
        try:
            engine = GemaMigrationEngine(db)

            # 1. Guardar Sondaje y Collar (Soporta fallback de proyectados internos)
            sondaje_id = engine.migrate_sondaje_collar(taladro.dict())
            campana_id = engine.resolve_campana(taladro.campana or str(current_calendar_year()))
            geotecnico_id = engine.resolve_geotecnico(taladro.geologo or "RD/RB")

            # 2. Guardar Surveys / Trayectorias
            surveys_list = [s.dict() for s in taladro.surveys]
            engine.migrate_surveys(sondaje_id, surveys_list)

            # 3. Guardar Corridas y calcular RMR en ValidaciónRMR (propagando Proyecto)
            corridas_list = [c.dict() for c in taladro.corridas]
            draft_photo_map = engine.migrate_corridas_and_calculate_rmr(
                sondaje_id, campana_id, geotecnico_id, corridas_list, proyecto=canonical_proj
            )

            # 4. Guardar Discontinuidades Estructurales (propagando Proyecto)
            discontinuidades_list = [d.dict() for d in taladro.discontinuidades]
            engine.migrate_discontinuidades(
                sondaje_id, campana_id, geotecnico_id, discontinuidades_list, proyecto=canonical_proj
            )

            # 5. Guardar Ensayos PLT
            plt_list = [p.dict() for p in taladro.ensayos_plt]
            engine.migrate_ensayos_plt(sondaje_id, campana_id, plt_list)

            db.commit()
            if taladro.original_name and taladro.original_name.strip().upper() != taladro.name.strip().upper():
                try:
                    rename_sondaje_photos(taladro.original_name, taladro.name, draft_photo_map)
                except Exception as rename_exc:
                    print(f"Advertencia renombrando fotos de caja {taladro.original_name} -> {taladro.name}: {rename_exc}")
            if draft_photo_map:
                try:
                    promote_draft_photos(taladro.name, draft_photo_map)
                except Exception as photo_exc:
                    print(f"Advertencia promoviendo fotos de caja para {taladro.name}: {photo_exc}")
            return {
                "status": "success",
                "message": f"Taladro {taladro.name} migrado y guardado con éxito en GEMA ({canonical_proj})",
                "photo_key_map": {k: f"id_{v}" for k, v in (draft_photo_map or {}).items()},
            }

        except IntegrityError as ie:
            db.rollback()
            err_str = str(ie.orig).lower()
            is_pk_sondaje = ("primary key" in err_str) or ("unique constraint" in err_str and "sondajeid" in err_str)
            if attempt == 0 and is_pk_sondaje:
                continue  # colisión de ID concurrente -> reintento con el MAX actualizado
            raise HTTPException(status_code=500, detail=f"Fallo en migración de guardado: {str(ie.orig)}")

        except HTTPException:
            db.rollback()
            raise
        except Exception as e:
            db.rollback()
            raise HTTPException(status_code=500, detail=f"Fallo en migración de guardado: {str(e)}")

@router.delete("/{name}")
def delete_taladro(
    name: str,
    project_scope: Optional[str] = Depends(resolve_request_project_scope),
    db: Session = Depends(get_db),
):
    """Elimina un sondaje de GEMA, validando que pertenezca al proyecto activo."""
    s = db.query(models.Sondaje).filter_by(CodigoSondaje=name).first()
    if not s:
        raise HTTPException(status_code=404, detail="Sondaje no encontrado en GEMA")
    if not projects_match(s.Proyecto, project_scope):
        raise HTTPException(
            status_code=403,
            detail=f"No se puede eliminar '{name}' porque pertenece al proyecto '{s.Proyecto}', distinto al proyecto activo '{project_scope}'.",
        )
        
    try:
        db.delete(s)
        db.commit()
        try:
            delete_sondaje_photos(name)
        except Exception as photo_exc:
            print(f"Advertencia eliminando fotos de caja para {name}: {photo_exc}")
        return {"status": "success", "message": f"Taladro {name} y todas sus dependencias eliminadas correctamente de GEMA"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al eliminar taladro de la base de datos: {str(e)}")