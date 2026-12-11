"""Declarative SSOT rule specifications for Validación RMR (04_01 §§1-8)."""
from __future__ import annotations

from typing import Tuple

from app.validation.contracts import Operation, RuleSpec, Scope, Severity
from app.validation.registry import ValidationRegistry


def _rmr(
    code: str,
    name: str,
    field: str,
    severity: Severity,
    evaluator_id: str,
    *,
    legacy_code: str | None = None,
) -> RuleSpec:
    return RuleSpec(
        code=f"rmr.{code}",
        back_code=code,
        legacy_code=legacy_code,
        name=name,
        module="Validación RMR",
        field=field,
        severity=severity,
        evaluator_id=evaluator_id,
        scope=(Scope.BACK,),
        operations=(Operation.EXCEL_REVIEW,),
    )


RMR_RULE_SPECS: Tuple[RuleSpec, ...] = (
    # §1 Existencia y correspondencia LGG <-> RMR
    _rmr("rmr_taladro.CRU.1", "Taladro en RMR sin LGG", "sondaje", Severity.ALERTA, "rmr.taladro.no_lgg", legacy_code="R307"),
    _rmr("rmr_taladro.CRU.2", "Cantidad de corridas distinta a LGG", "corrida", Severity.ALERTA, "rmr.taladro.count_mismatch", legacy_code="R401"),
    _rmr("rmr_corrida.OBL.1", "Clave de corrida RMR vacía o -1", "sondaje", Severity.VACIO, "rmr.corrida.obl", legacy_code="R101"),
    _rmr("rmr_corrida.CRU.1", "Corrida RMR sin par en LGG", "corrida", Severity.ALERTA, "rmr.corrida.no_match", legacy_code="R401"),
    _rmr("rmr_corrida.CRU.2", "Tramo (de, a) distinto a LGG", "de", Severity.ALERTA, "rmr.corrida.interval_diff", legacy_code="R402"),
    _rmr("rmr_corrida.CRU.3", "Corrida duplicada en RMR", "corrida", Severity.ALERTA, "rmr.corrida.dup"),
    # §2 Fidelidad con LGG y errores de fórmula Excel
    _rmr("rmr_herencia.LIM.1", "Error de fórmula Excel en celda RMR", "sondaje", Severity.ALERTA, "rmr.herencia.excel_err"),
    _rmr("rmr_herencia.CRU.1", "Campo numérico heredado difiere de LGG", "rec_m", Severity.ALERTA, "rmr.herencia.num_diff", legacy_code="R404"),
    _rmr("rmr_herencia.CRU.2", "Campo categórico o año heredado difiere de LGG", "lito1", Severity.ALERTA, "rmr.herencia.cat_diff", legacy_code="R406"),
    # §3 Métricas derivadas de corrida
    _rmr("long_corrida.LIM.1", "Longitud de corrida fuera de (0, 1.60]", "long_corrida", Severity.ALERTA, "rmr.long.lim", legacy_code="R425"),
    _rmr("long_corrida.CAL.1", "Cálculo de Long. Corrida (a - de)", "long_corrida", Severity.ALERTA, "rmr.long.cal", legacy_code="R403"),
    _rmr("rec_pct.LIM.1", "Recuperación supera longitud de corrida", "rec_pct", Severity.ALERTA, "rmr.rec_pct.lim"),
    _rmr("rec_pct.CAL.1", "Cálculo de Rec (%)", "rec_pct", Severity.ALERTA, "rmr.rec_pct.cal", legacy_code="R423"),
    _rmr("rqd_pct.LIM.1", "RQD supera recuperación o corrida", "rqd_pct", Severity.ALERTA, "rmr.rqd_pct.lim"),
    _rmr("rqd_pct.CAL.1", "Cálculo de RQD (%)", "rqd_pct", Severity.ALERTA, "rmr.rqd_pct.cal", legacy_code="R422"),
    # §4 Fracturación, frecuencia y espaciamiento
    _rmr("total_frac.LIM.1", "Total de fracturas negativo", "total_frac", Severity.ALERTA, "rmr.tot_frac.lim", legacy_code="R130"),
    _rmr("total_frac.CAL.1", "Cálculo de Total de Fracturas", "total_frac", Severity.ALERTA, "rmr.tot_frac.cal", legacy_code="R410"),
    _rmr("ff_1m.LIM.1", "FF/1m negativo", "ff_1m", Severity.ALERTA, "rmr.ff.lim", legacy_code="R130"),
    _rmr("ff_1m.CAL.1", "Cálculo de FF/1m", "ff_1m", Severity.ALERTA, "rmr.ff.cal", legacy_code="R424"),
    _rmr("espaciamiento_mm.LIM.1", "Espaciamiento negativo", "espaciamiento_mm", Severity.ALERTA, "rmr.esp.lim", legacy_code="R130"),
    _rmr("espaciamiento_mm.CAL.1", "Cálculo de Espaciamiento (mm)", "espaciamiento_mm", Severity.ALERTA, "rmr.esp.cal", legacy_code="R411"),
    # §5 Clasificación de relleno y agua teórica
    _rmr("clasificacion_relleno.CAL.1", "Cálculo de Clasificación de Relleno", "clasificacion_relleno", Severity.ALERTA, "rmr.clasif_rel.cal", legacy_code="R421"),
    _rmr("presencia_agua.COD.1", "Presencia de Agua fuera de catálogo", "presencia_agua", Severity.ALERTA, "rmr.agua.cod", legacy_code="R114"),
    _rmr("presencia_agua.CAL.1", "Cálculo de Presencia de Agua por NF", "presencia_agua", Severity.ALERTA, "rmr.agua.cal", legacy_code="R310"),
    # §6 Sub-ratings base
    _rmr("r_resistencia.CAL.1", "Sub-rating de Resistencia (76/89)", "r76_resistencia", Severity.ALERTA, "rmr.r_res.cal"),
    _rmr("r_rqd.CAL.1", "Sub-rating de RQD (76/89)", "r76_rqd", Severity.ALERTA, "rmr.r_rqd.cal"),
    _rmr("r76_espaciamiento.CAL.1", "Sub-rating Espaciamiento RMR'76", "r76_espaciamiento", Severity.ALERTA, "rmr.r76_esp.cal"),
    _rmr("r89_espaciamiento.CAL.1", "Sub-rating Espaciamiento RMR'89", "r89_espaciamiento", Severity.ALERTA, "rmr.r89_esp.cal"),
    # §7 Sub-ratings de condición de juntas
    _rmr("r_abertura.CAL.1", "Sub-rating de Abertura (76/89)", "r76_abertura", Severity.ALERTA, "rmr.r_ab.cal"),
    _rmr("r_rugosidad.CAL.1", "Sub-rating de Rugosidad (76/89)", "r76_rugosidad", Severity.ALERTA, "rmr.r_rug.cal"),
    _rmr("r_relleno.CAL.1", "Sub-rating de Relleno (76/89)", "r76_relleno", Severity.ALERTA, "rmr.r_rel.cal"),
    _rmr("r_intemperismo.CAL.1", "Sub-rating de Intemperismo (76/89)", "r76_intemperismo", Severity.ALERTA, "rmr.r_int.cal"),
    _rmr("r_persistencia.CAL.1", "Cálculo de Persistencia (76/89)", "r76_persistencia", Severity.ALERTA, "rmr.r_per.cal"),
    _rmr("r_juntas.LIM.2", "Condición de Juntas fuera de [0, 30]", "r76_juntas", Severity.ALERTA, "rmr.r_juntas.lim", legacy_code="R_RMR76_JUNTAS_RANGE"),
    _rmr("r_juntas.CAL.1", "Suma Condición de Juntas (76/89)", "r76_juntas", Severity.ALERTA, "rmr.r_juntas.cal", legacy_code="R_RMR76_JUNTAS_MISMATCH"),
    # §8 Agua sub-rating, totales RMR y calidad de roca
    _rmr("r_agua.CAL.1", "Sub-rating de Agua (76/89)", "r76_agua", Severity.ALERTA, "rmr.r_agua.cal"),
    _rmr("rmr_total.LIM.1", "Puntaje total RMR fuera de [0, 100]", "rmr76", Severity.ALERTA, "rmr.total.lim", legacy_code="R_RMR76_RANGE"),
    _rmr("rmr_total.CAL.1", "Suma total RMR'76 y RMR'89", "rmr76", Severity.ALERTA, "rmr.total.cal", legacy_code="R_RMR76_MISMATCH"),
    _rmr("calidad_roca.CAL.1", "Clasificación Calidad de Roca", "r76_calidad_roca", Severity.ALERTA, "rmr.calidad.cal"),
)


def register_rmr_rules(registry: ValidationRegistry) -> None:
    registry.register_many(RMR_RULE_SPECS)
