"""Shared serialization and validation-context helpers for PLT Regulares rows."""
from __future__ import annotations

from typing import Any, Dict, List, Mapping, Optional

from sqlalchemy.orm import Session

from app import models
from app.core.catalog_cache import get_cached_catalog
from app.core.projects import normalize_concrete_project
from app.schemas import EnsayoPltSchema


def normalize_strength(val: Any) -> str:
    """Normalize rock strength grade values ('0'..'6' / 'R0'..'R6') with '-1' for missing."""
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


def load_plt_lookup_maps(
    db: Session,
    *,
    lito_map: Optional[Dict[int, str]] = None,
) -> Dict[str, Dict[int, Any]]:
    """Preload PLT catalog lookup dictionaries (ID -> code/factor), cached per engine."""
    resolved_lito = (
        lito_map
        if lito_map is not None
        else get_cached_catalog(
            db,
            "litologia_reverse",
            lambda: {l.LitologiaID: l.CodigoLitologia.strip() for l in db.query(models.Litologia).all()},
        )
    )
    return {
        "lito_map": resolved_lito,
        "rotura_map": get_cached_catalog(
            db,
            "plt_rotura_reverse",
            lambda: {r.TipoFracturaPLT_ID: r.Codigo.strip() for r in db.query(models.TipoFracturaPLT).all()},
        ),
        "dir_map": get_cached_catalog(
            db,
            "plt_dir_reverse",
            lambda: {d.DireccionID: d.Codigo.strip() for d in db.query(models.DireccionRuptura).all()},
        ),
        "isrm_map": get_cached_catalog(
            db,
            "plt_isrm_reverse",
            lambda: {r.ResistenciaISRM_ID: r.Codigo.strip() for r in db.query(models.ResistenciaISRM).all()},
        ),
        "tipo_ensayo_map": get_cached_catalog(
            db,
            "plt_tipo_ensayo_reverse",
            lambda: {t.TipoEnsayoPLT_ID: t.Codigo.strip() for t in db.query(models.TipoEnsayoPLT).all()},
        ),
        "diametro_map": get_cached_catalog(
            db,
            "plt_diametro_reverse",
            lambda: {d.DiametroID: d.Codigo.strip() for d in db.query(models.DiametroPerfora).all()},
        ),
        "factor_k_map": get_cached_catalog(
            db,
            "plt_factor_k_reverse",
            lambda: {fk.FactorK_ID: float(fk.FactorK) for fk in db.query(models.FactorK_PLT).all()},
        ),
    }


def serialize_regular_plt_rows(
    db: Session,
    sondaje_id: int,
    *,
    lookup_maps: Optional[Mapping[str, Mapping[int, Any]]] = None,
) -> List[EnsayoPltSchema]:
    """Serialize all OrigenPLT='REGULAR' rows for a Sondaje without inventing NULL values."""
    maps = dict(lookup_maps) if lookup_maps is not None else load_plt_lookup_maps(db)
    lito_map = maps["lito_map"]
    rotura_map = maps["rotura_map"]
    dir_map = maps["dir_map"]
    isrm_map = maps["isrm_map"]
    tipo_ensayo_map = maps["tipo_ensayo_map"]
    diametro_map = maps["diametro_map"]
    factor_k_map = maps["factor_k_map"]

    db_plts = (
        db.query(models.EnsayoPLT)
        .filter_by(SondajeID=sondaje_id, OrigenPLT="REGULAR")
        .order_by(models.EnsayoPLT.From_m, models.EnsayoPLT.EnsayoPLT_ID)
        .all()
    )

    out: List[EnsayoPltSchema] = []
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

        out.append(
            EnsayoPltSchema(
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
                observaciones=plt.Observaciones if plt.Observaciones is not None else "",
            )
        )
    return out


def build_plt_validation_context_from_db(
    db: Session,
    sondaje: models.Sondaje,
) -> Dict[str, Any]:
    """Load DB Collar + LGG intervals so standalone PLT save evaluates cross-module SSOT checks."""
    collar = sondaje.collar
    canonical_proj = normalize_concrete_project(sondaje.Proyecto) or (sondaje.Proyecto or "")
    lito_map = get_cached_catalog(
        db,
        "litologia_reverse",
        lambda: {l.LitologiaID: l.CodigoLitologia.strip() for l in db.query(models.Litologia).all()},
    )
    db_corridas = (
        db.query(models.LogueoGeotecnicoGeneral)
        .filter_by(SondajeID=sondaje.SondajeID)
        .order_by(models.LogueoGeotecnicoGeneral.IntervaloDe)
        .all()
    )

    collar_ctx: Dict[str, Any] = {
        "name": sondaje.CodigoSondaje,
        "proyecto": canonical_proj,
        "collar_este": float(collar.CoordenadaEste) if (collar and collar.CoordenadaEste is not None) else None,
        "collar_norte": float(collar.CoordenadaNorte) if (collar and collar.CoordenadaNorte is not None) else None,
        "collar_cota": float(collar.Elevacion) if (collar and collar.Elevacion is not None) else None,
    }
    corridas_ctx: List[Dict[str, Any]] = [
        {
            "corrida": c.NumeroRegistro,
            "de": float(c.IntervaloDe),
            "a": float(c.IntervaloA),
            "lito1": lito_map.get(c.Litologia1ID, ""),
            "resistencia": normalize_strength(c.ResistenciaEstimada),
        }
        for c in db_corridas
    ]
    return {"collar": collar_ctx, "corridas": corridas_ctx}
