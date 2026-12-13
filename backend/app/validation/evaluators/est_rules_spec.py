"""Declarative SSOT rule specifications for EST / LG EST (03_01) across Front, Save, and Back."""
from __future__ import annotations

from typing import Tuple

from app.validation.contracts import Operation, RuleSpec, Scope, Severity
from app.validation.registry import ValidationRegistry


def _r(
    code: str,
    back_code: str,
    name: str,
    field: str,
    severity: Severity,
    evaluator_id: str,
    *,
    scope: Tuple[Scope, ...] = (Scope.FRONT, Scope.BACK),
    operations: Tuple[Operation, ...] = (Operation.PREVIEW, Operation.SAVE, Operation.EXCEL_REVIEW),
) -> RuleSpec:
    return RuleSpec(
        code=f"est.{code}" if not code.startswith("est.") else code,
        back_code=back_code,
        legacy_code=None,
        name=name,
        module="ESTRUCTURAL",
        field=field,
        severity=severity,
        evaluator_id=evaluator_id,
        scope=scope,
        operations=operations,
    )


EST_RULE_SPECS: Tuple[RuleSpec, ...] = (
    # §1 taladro
    _r("taladro.OBL.1", "taladro.OBL.2", "Taladro vacío o sin dato (-1)", "taladro", Severity.VACIO, "est.taladro.obl"),
    _r("taladro.CRU.1", "taladro.CRU.2", "Taladro sin corridas en LGG", "taladro", Severity.ALERTA, "est.taladro.no_lgg"),
    # §2 de
    _r("de.OBL.1", "de.OBL.2", "De vacío o sin dato (-1)", "de", Severity.VACIO, "est.de.obl"),
    _r("de.COD.1", "de.LIM.2", "De negativo o no numérico", "de", Severity.ALERTA, "est.de.neg"),
    _r("de.CRU.1", "de.CRU.2", "Tramo cruza corridas de LGG", "de", Severity.ALERTA, "est.de.cross_runs"),
    _r("de.CRU.3", "de.CRU.4", "Tramo interpolado en corrida LGG", "de", Severity.ALERTA, "est.de.interp_run"),
    _r("de.CRU.5", "de.CRU.6", "Tramo desfasado con corrida LGG", "de", Severity.ALERTA, "est.de.offset_run"),
    _r("de.CRU.7", "de.CRU.8", "Tramo inexistente en LGG", "de", Severity.ALERTA, "est.de.missing_run"),
    # §3 a
    _r("a.OBL.1", "a.OBL.2", "A vacío o sin dato (-1)", "a", Severity.VACIO, "est.a.obl"),
    _r("a.COD.1", "a.LIM.2", "A negativo o no numérico", "a", Severity.ALERTA, "est.a.neg"),
    _r("a.CRU.1", "a.CRU.2", "A menor o igual que De", "a", Severity.ALERTA, "est.a.le_de"),
    # §4 profundidad
    _r("profundidad.OBL.1", "profundidad.OBL.2", "Profundidad vacía", "profundidad", Severity.VACIO, "est.prof.obl"),
    _r("profundidad.COD.2", "profundidad.LIM.1", "Profundidad negativa o no numérica", "profundidad", Severity.ALERTA, "est.prof.neg"),
    _r("profundidad.COD.3", "profundidad.COD.4", "Profundidad sin dato (-1) fuera de SE/OVD", "profundidad", Severity.ALERTA, "est.prof.m1_rock"),
    _r("profundidad.CRU.1", "profundidad.CRU.2", "Profundidad fuera de [de, a]", "profundidad", Severity.ALERTA, "est.prof.out_interval"),
    _r("profundidad.CRU.3", "profundidad.CRU.4", "Profundidad excede fin de LGG", "profundidad", Severity.ALERTA, "est.prof.gt_eoh_lgg"),
    _r("profundidad.CRU.5", "profundidad.CRU.6", "Profundidad huérfana en LGG", "profundidad", Severity.ALERTA, "est.prof.orphan_lgg"),
    _r("profundidad.CRU.7", "profundidad.CRU.8", "Estructura duplicada en taladro", "profundidad", Severity.ADVERTENCIA, "est.prof.dup"),
    # §5-7 lito1..3
    _r("lito1.OBL.1", "lito1.OBL.2", "Lito 1 vacío o sin dato (-1)", "lito1", Severity.VACIO, "est.lito1.obl"),
    _r("lito1.COD.1", "lito1.COD.2", "Lito 1 fuera de catálogo", "lito1", Severity.ALERTA, "est.lito1.cat"),
    _r("lito1.COD.7", "lito1.COD.8", "Lito 1 no perteneciente a este proyecto", "lito1", Severity.ADVERTENCIA, "est.lito1.other_proj"),
    _r("lito1.COD.3", "lito1.COD.4", "Cobertura (OVD/QT) con rasgos de roca", "lito1", Severity.ADVERTENCIA, "est.lito1.cov_rock_traits"),
    _r("lito1.CRU.1", "lito1.CRU.2", "Litología primaria distinta a LGG", "lito1", Severity.ADVERTENCIA, "est.lito1.diff_lgg"),
    _r("lito2.OBL.1", "lito2.OBL.2", "Lito 2 vacío o sin dato (-1)", "lito2", Severity.VACIO, "est.lito2.obl"),
    _r("lito2.COD.1", "lito2.COD.2", "Lito 2 fuera de catálogo", "lito2", Severity.ALERTA, "est.lito2.cat"),
    _r("lito2.COD.5", "lito2.COD.6", "Lito 2 no perteneciente a este proyecto", "lito2", Severity.ADVERTENCIA, "est.lito2.other_proj"),
    _r("lito2.COD.3", "lito2.COD.4", "Combinación Lito 1-Lito 2 inválida", "lito2", Severity.ALERTA, "est.lito2.combo"),
    _r("lito2.COD.7", "lito2.COD.8", "Combinación Lito 1-Lito 2 de otro proyecto", "lito2", Severity.ADVERTENCIA, "est.lito2.combo_other_proj"),
    _r("lito3.OBL.1", "lito3.OBL.2", "Lito 3 vacío o sin dato (-1)", "lito3", Severity.VACIO, "est.lito3.obl"),
    _r("lito3.COD.1", "lito3.COD.2", "Lito 3 fuera de catálogo", "lito3", Severity.ALERTA, "est.lito3.cat"),
    _r("lito3.COD.7", "lito3.COD.8", "Lito 3 no perteneciente a este proyecto", "lito3", Severity.ADVERTENCIA, "est.lito3.other_proj"),
    _r("lito3.COD.3", "lito3.COD.4", "Combinación Lito 1-Lito 2-Lito 3 inválida", "lito3", Severity.ALERTA, "est.lito3.combo"),
    _r("lito3.COD.9", "lito3.COD.10", "Combinación Lito 1-Lito 2-Lito 3 de otro proyecto", "lito3", Severity.ADVERTENCIA, "est.lito3.combo_other_proj"),
    _r("lito3.COD.5", "lito3.COD.6", "Estratificación BED en rocas intrusivas", "tipo_estructura", Severity.ADVERTENCIA, "est.lito3.bed_intrusive"),
    # §8 tipo_estructura
    _r("tipo_estructura.OBL.1", "tipo_estructura.OBL.2", "Estructura vacía", "tipo_estructura", Severity.VACIO, "est.struct.obl"),
    _r("tipo_estructura.COD.1", "tipo_estructura.COD.2", "Estructura fuera de catálogo", "tipo_estructura", Severity.ALERTA, "est.struct.cat"),
    _r("tipo_estructura.COD.3", "tipo_estructura.COD.4", "Estructura sin dato (-1) en roca", "tipo_estructura", Severity.ADVERTENCIA, "est.struct.m1_rock"),
    _r("tipo_estructura.CRU.1", "tipo_estructura.CRU.2", "Tipo SE con ángulos orientados medidos", "alfa", Severity.ADVERTENCIA, "est.struct.se_angles"),
    # §9 alfa
    _r("alfa.OBL.1", "alfa.OBL.2", "Alfa vacío", "alfa", Severity.VACIO, "est.alfa.obl"),
    _r("alfa.COD.1", "alfa.LIM.2", "Alfa fuera de dominio (0-90 o -1)", "alfa", Severity.ALERTA, "est.alfa.dom"),
    _r("alfa.COD.2", "alfa.LIM.3", "Alfa no entero", "alfa", Severity.ADVERTENCIA, "est.alfa.non_int"),
    _r("alfa.COD.3", "alfa.COD.4", "Alfa sin dato (-1) en estructura discreta", "alfa", Severity.ADVERTENCIA, "est.alfa.m1_discrete"),
    # §10 beta
    _r("beta.OBL.1", "beta.OBL.2", "Beta vacío", "beta", Severity.VACIO, "est.beta.obl"),
    _r("beta.COD.1", "beta.LIM.2", "Beta fuera de dominio (0-360 o -1)", "beta", Severity.ALERTA, "est.beta.dom"),
    _r("beta.COD.2", "beta.LIM.3", "Beta no entero", "beta", Severity.ADVERTENCIA, "est.beta.non_int"),
    _r("beta.CRU.1", "beta.CRU.2", "Beta informado sin Alfa (-1)", "beta", Severity.ADVERTENCIA, "est.beta.no_alfa"),
    # §11 dip
    _r("dip.COD.1", "dip.LIM.2", "Dip fuera de dominio (0-90 o -1)", "dip", Severity.ALERTA, "est.dip.dom"),
    _r("dip.CRU.3", "dip.CRU.4", "Dip informado sin Alfa (-1)", "dip", Severity.ADVERTENCIA, "est.dip.with_alfa_m1"),
    # §12 azimuth
    _r("azimuth.COD.1", "azimuth.LIM.2", "Azimuth fuera de dominio (0-360 o -1)", "azimuth", Severity.ALERTA, "est.az.dom"),
    _r("azimuth.CRU.3", "azimuth.CRU.4", "Azimuth informado sin Beta (-1)", "azimuth", Severity.ADVERTENCIA, "est.az.with_beta_m1"),
    # §13 forma
    _r("forma.OBL.1", "forma.OBL.2", "Forma vacía", "forma", Severity.VACIO, "est.forma.obl"),
    _r("forma.COD.1", "forma.LIM.2", "Forma fuera de catálogo (1-6 o -1)", "forma", Severity.ALERTA, "est.forma.dom"),
    _r("forma.COD.2", "forma.COD.3", "Forma sin dato (-1) en estructura", "forma", Severity.ADVERTENCIA, "est.forma.m1_struct"),
    _r("forma.COD.4", "forma.CRU.1", "Forma no corresponde a Rugosidad", "forma", Severity.ADVERTENCIA, "est.forma.rug_mismatch"),
    _r("forma.COD.5", "forma.CRU.2", "Marcador -1 parcial entre Forma y Rugosidad", "forma", Severity.ADVERTENCIA, "est.forma.partial_m1"),
    # §14 rugosidad
    _r("rugosidad.OBL.1", "rugosidad.OBL.2", "Rugosidad vacía", "rugosidad", Severity.VACIO, "est.rug.obl"),
    _r("rugosidad.COD.1", "rugosidad.LIM.2", "Rugosidad fuera de catálogo (1-9 o -1)", "rugosidad", Severity.ALERTA, "est.rug.dom"),
    _r("rugosidad.COD.2", "rugosidad.COD.3", "Rugosidad sin dato (-1) en estructura", "rugosidad", Severity.ADVERTENCIA, "est.rug.m1_struct"),
    # §15 jrc10
    _r("jrc10.OBL.1", "jrc10.OBL.2", "JRC10 vacío", "jrc10", Severity.VACIO, "est.jrc.obl"),
    _r("jrc10.COD.1", "jrc10.LIM.2", "JRC10 fuera de dominio (0-20 o -1)", "jrc10", Severity.ALERTA, "est.jrc.dom"),
    _r("jrc10.COD.2", "jrc10.COD.3", "JRC10 sin dato (-1) en estructura", "jrc10", Severity.ADVERTENCIA, "est.jrc.m1_struct"),
    _r("jrc10.COD.4", "jrc10.CRU.1", "JRC10 no corresponde a Rugosidad", "jrc10", Severity.ADVERTENCIA, "est.jrc.rug_mismatch"),
    _r("jrc10.COD.5", "jrc10.CRU.2", "Marcador -1 parcial entre Rugosidad y JRC10", "jrc10", Severity.ADVERTENCIA, "est.jrc.partial_m1"),
    # §16 abertura
    _r("abertura.OBL.1", "abertura.OBL.2", "Abertura vacía", "abertura", Severity.VACIO, "est.ab.obl"),
    _r("abertura.COD.1", "abertura.LIM.2", "Abertura negativa o no numérica", "abertura", Severity.ALERTA, "est.ab.neg"),
    _r("abertura.COD.2", "abertura.COD.3", "Abertura sin dato (-1) en estructura", "abertura", Severity.ADVERTENCIA, "est.ab.m1_struct"),
    _r("abertura.CRU.1", "abertura.CRU.2", "Abertura excede longitud de corrida", "abertura", Severity.ADVERTENCIA, "est.ab.gt_perf"),
    _r("abertura.CRU.3", "abertura.CRU.4", "Abertura positiva con estructura SE", "abertura", Severity.ADVERTENCIA, "est.ab.se_pos"),
    _r("abertura.CRU.5", "abertura.CRU.6", "Abertura en cero con espesor mayor a cero", "abertura", Severity.ADVERTENCIA, "est.ab.zero_with_esp"),
    _r("abertura.CRU.7", "abertura.CRU.8", "Abertura en cero con relleno mineral", "abertura", Severity.ADVERTENCIA, "est.ab.zero_with_rel"),
    # §17 weathering
    _r("weathering.OBL.1", "weathering.OBL.2", "Weathering vacío", "weathering", Severity.VACIO, "est.wth.obl"),
    _r("weathering.COD.1", "weathering.LIM.2", "Weathering fuera de catálogo", "weathering", Severity.ALERTA, "est.wth.cat"),
    _r("weathering.COD.2", "weathering.COD.3", "Weathering sin dato (-1) en roca", "weathering", Severity.ADVERTENCIA, "est.wth.m1_rock"),
    _r("weathering.CRU.1", "weathering.CRU.2", "Weathering CWC/RS con estructura SE", "weathering", Severity.ADVERTENCIA, "est.wth.cwc_rs_se"),
    # §18 espesor
    _r("espesor.OBL.1", "espesor.OBL.2", "Espesor vacío", "espesor", Severity.VACIO, "est.esp.obl"),
    _r("espesor.COD.1", "espesor.LIM.2", "Espesor negativo o no numérico", "espesor", Severity.ALERTA, "est.esp.neg"),
    _r("espesor.COD.2", "espesor.COD.3", "Espesor sin dato (-1) en estructura", "espesor", Severity.ADVERTENCIA, "est.esp.m1_struct"),
    _r("espesor.CRU.1", "espesor.CRU.2", "Espesor excede abertura sin estructura exenta", "espesor", Severity.ALERTA, "est.esp.gt_ab"),
    _r("espesor.CRU.3", "espesor.CRU.4", "Espesor positivo con estructura SE", "espesor", Severity.ADVERTENCIA, "est.esp.se_pos"),
    _r("espesor.CRU.5", "espesor.CRU.6", "Espesor en cero con relleno mineral", "espesor", Severity.ADVERTENCIA, "est.esp.zero_with_rel"),
    _r("espesor.CRU.7", "espesor.CRU.8", "Marcador -1 parcial entre Abertura y Espesor", "espesor", Severity.ADVERTENCIA, "est.esp.partial_m1"),
    _r("espesor.CRU.9", "espesor.CRU.10", "Espesor excede longitud de corrida", "espesor", Severity.ADVERTENCIA, "est.esp.gt_perf"),
    # §19 relleno1
    _r("relleno1.OBL.1", "relleno1.OBL.2", "Relleno 1 vacío", "relleno1", Severity.VACIO, "est.rel1.obl"),
    _r("relleno1.COD.1", "relleno1.LIM.2", "Relleno 1 fuera de catálogo", "relleno1", Severity.ALERTA, "est.rel1.cat"),
    _r("relleno1.COD.2", "relleno1.COD.3", "Relleno 1 sin dato (-1) en estructura", "relleno1", Severity.ADVERTENCIA, "est.rel1.m1_struct"),
    _r("relleno1.CRU.1", "relleno1.CRU.2", "Relleno cwf con weathering CWC/RS", "relleno1", Severity.ADVERTENCIA, "est.rel1.cwf_cwc_rs"),
    _r("relleno1.CRU.3", "relleno1.CRU.4", "Relleno mineral con estructura SE", "relleno1", Severity.ADVERTENCIA, "est.rel1.mineral_se"),
    _r("relleno1.CRU.5", "relleno1.CRU.6", "Relleno 1 en cwf/-1 con espesor > 0", "relleno1", Severity.ADVERTENCIA, "est.rel1.no_fill_esp"),
    # §20 relleno2
    _r("relleno2.OBL.1", "relleno2.OBL.2", "Relleno 2 vacío", "relleno2", Severity.VACIO, "est.rel2.obl"),
    _r("relleno2.COD.1", "relleno2.LIM.2", "Relleno 2 fuera de catálogo", "relleno2", Severity.ALERTA, "est.rel2.cat"),
    _r("relleno2.COD.2", "relleno2.COD.3", "Relleno 2 con valor cwf no permitido", "relleno2", Severity.ALERTA, "est.rel2.cwf"),
    _r("relleno2.CRU.1", "relleno2.CRU.2", "Relleno 2 mineral sin Relleno 1", "relleno2", Severity.ALERTA, "est.rel2.with_rel1_m1"),
    _r("relleno2.CRU.3", "relleno2.CRU.4", "Relleno 2 duplicado con Relleno 1", "relleno2", Severity.ALERTA, "est.rel2.dup"),
    # §21 dureza_pared
    _r("dureza_pared.OBL.1", "dureza_pared.OBL.2", "Dureza de pared vacía", "dureza_pared", Severity.VACIO, "est.dur.obl"),
    _r("dureza_pared.COD.1", "dureza_pared.LIM.2", "Dureza de pared fuera de catálogo", "dureza_pared", Severity.ALERTA, "est.dur.cat"),
    _r("dureza_pared.COD.2", "dureza_pared.COD.3", "Dureza sin dato (-1) en roca", "dureza_pared", Severity.ADVERTENCIA, "est.dur.m1_rock"),
    _r("dureza_pared.CRU.1", "dureza_pared.CRU.2", "Contradicción extrema Dureza-Weathering", "dureza_pared", Severity.ALERTA, "est.dur.wth_alerta"),
    _r("dureza_pared.CRU.3", "dureza_pared.CRU.4", "Desajuste leve Dureza-Weathering", "weathering", Severity.ADVERTENCIA, "est.dur.wth_adv"),
    _r("dureza_pared.CRU.5", "dureza_pared.CRU.6", "Dureza supera en 2 rangos resistencia LGG", "dureza_pared", Severity.ADVERTENCIA, "est.dur.gt_lgg_res_2"),
    _r("dureza_pared.CRU.7", "dureza_pared.CRU.8", "Dureza supera en 3+ rangos resistencia LGG", "dureza_pared", Severity.ALERTA, "est.dur.gt_lgg_res_3"),
    # §22 agua
    _r("agua.OBL.1", "agua.OBL.2", "Agua vacía", "agua", Severity.VACIO, "est.agua.obl"),
    _r("agua.COD.1", "agua.LIM.2", "Agua fuera de catálogo", "agua", Severity.ALERTA, "est.agua.cat"),
    _r("agua.COD.2", "agua.COD.3", "Agua sin dato (-1) en roca", "agua", Severity.ADVERTENCIA, "est.agua.m1_rock"),
    # §23 geotecnico
    _r("geotecnico.OBL.1", "geotecnico.OBL.2", "Geotécnico vacío o sin dato (-1)", "geotecnico", Severity.VACIO, "est.geo.obl"),
    _r("geotecnico.COD.1", "geotecnico.LIM.2", "Geotécnico excede 25 caracteres", "geotecnico", Severity.ALERTA, "est.geo.len"),
    _r("geotecnico.COD.2", "geotecnico.LIM.3", "Geotécnico puramente numérico", "geotecnico", Severity.ALERTA, "est.geo.num"),
    # §24 comentario
    _r("comentario.COD.1", "comentario.COD.2", "Comentario con marcador sin dato (-1)", "comentario", Severity.ADVERTENCIA, "est.com.m1"),
    # §25 campana
    _r("campana.OBL.1", "campana.OBL.2", "Campaña vacía o sin dato (-1)", "campana", Severity.VACIO, "est.camp.obl"),
    _r("campana.COD.1", "campana.LIM.2", "Campaña fuera de rango permitido", "campana", Severity.ALERTA, "est.camp.lim"),
    _r("campana.CRU.1", "campana.CRU.2", "Múltiples campañas en el taladro", "campana", Severity.ADVERTENCIA, "est.camp.multi"),
    _r("campana.CRU.3", "campana.CRU.4", "Campaña distinta a corrida LGG", "campana", Severity.ADVERTENCIA, "est.camp.diff_lgg"),
)


def register_est_rules(registry: ValidationRegistry) -> None:
    registry.register_many(EST_RULE_SPECS)
