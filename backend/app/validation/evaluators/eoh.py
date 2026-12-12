"""SSOT Cross-Module EOH evaluators (06_CRUCE_GENERAL_Y_EOH.md, Decisions D0-D9)."""
from __future__ import annotations

import re
from typing import Any, Dict, List, Mapping, Optional, Tuple

from app.validation.contracts import (
    Operation,
    RuleFinding,
    RuleSpec,
    Scope,
    Severity,
    ValidationSnapshot,
)
from app.validation.engine import EvaluatorFn, EvaluatorResult, make_finding
from app.validation.registry import ValidationRegistry

MODULE_EOH = "Cruce General"
TOLERANCIA_EOH_METROS = 0.05

_YEAR_RE = re.compile(r"(?:20\d{2}|19\d{2})")


def extract_campaign_info(lgg_rows: List[Mapping[str, Any]]) -> Tuple[Optional[str], List[str]]:
    """
    Decision D4:
    Return (single_campaign_year_or_None, sorted_unique_years).
    Never emits 'N/A', 'NA', 'Varias', or 'Sin campaña'.
    """
    years: set[str] = set()
    for row in lgg_rows:
        if not isinstance(row, Mapping):
            continue
        raw = row.get("campana") if "campana" in row else (row.get("campania") if "campania" in row else row.get("Campania"))
        if raw is None:
            continue
        s = str(raw).strip()
        if not s or s.upper() in ("N/A", "NA", "NONE", "NULL", "-1", "-"):
            continue
        match = _YEAR_RE.search(s)
        if match:
            years.add(match.group(0))
        elif s.isdigit() and len(s) == 4:
            years.add(s)

    sorted_years = sorted(years)
    if len(sorted_years) == 1:
        return sorted_years[0], sorted_years
    return None, sorted_years


def _build_eoh_finding(
    rule: RuleSpec,
    taladro: str,
    columna: str,
    valor_actual: Any,
    mensaje: str,
    campania: Optional[str],
    geotecnico: str = "",
) -> RuleFinding:
    finding = make_finding(
        rule,
        Operation.EXCEL_REVIEW,
        mensaje,
        field=columna,
        valor_actual=valor_actual,
        row_excel=0,
        entity_id=taladro,
        celda_padre=taladro,
        celda_hija=taladro,
        field_id=f"eoh-{taladro}",
        campania="",
        geotecnico=geotecnico or "",
        sector_geotecnico="",
    )
    # Preserve D4 contract: campania is exact 4-digit year string or None for EOH incidents
    return RuleFinding(
        rule_code=finding.rule_code,
        rule_name=finding.rule_name,
        module=finding.module,
        field=finding.field,
        severity=finding.severity,
        mensaje=finding.mensaje,
        valor_actual=finding.valor_actual,
        row_index=finding.row_index,
        row_excel=finding.row_excel,
        entity_id=finding.entity_id,
        celda_padre=finding.celda_padre,
        celda_hija=finding.celda_hija,
        field_id=finding.field_id,
        legacy_code=finding.legacy_code,
        campania=campania,  # type: ignore[arg-type]
        geotecnico=finding.geotecnico,
        sector_geotecnico=finding.sector_geotecnico,
    )


def _eval_batch_eoh_for_snapshot(
    snapshot: ValidationSnapshot,
    registry_map: Mapping[str, RuleSpec],
) -> Tuple[List[RuleFinding], Dict[str, Any]]:
    """
    Execute the complete Cross-Module EOH evaluation (R301..R307 + D0..D9 summary dict).
    Works both when called via ValidationSnapshot (batch metadata) or single taladro Excel review.
    """
    meta = snapshot.metadata or {}
    collar_data: Dict[str, Optional[float]] = dict(meta.get("collar_data") or {})
    survey_data: Dict[str, Optional[float]] = dict(meta.get("survey_data") or {})
    lgg_by_taladro: Dict[str, List[Dict[str, Any]]] = dict(meta.get("lgg_by_taladro") or {})
    est_by_taladro: Dict[str, List[Dict[str, Any]]] = dict(meta.get("est_by_taladro") or {})
    rmr_by_taladro: Dict[str, List[Dict[str, Any]]] = dict(meta.get("rmr_by_taladro") or {})

    if snapshot.taladro and snapshot.lgg_runs and snapshot.taladro not in lgg_by_taladro:
        lgg_by_taladro[snapshot.taladro] = list(snapshot.lgg_runs)

    max_lgg_map: Dict[str, float] = dict(meta.get("max_lgg") or {})
    for t_name, rows in lgg_by_taladro.items():
        if t_name not in max_lgg_map:
            vals = [float(r["a"]) for r in rows if isinstance(r, Mapping) and isinstance(r.get("a"), (int, float))]
            if vals:
                max_lgg_map[t_name] = max(vals)

    max_est_map: Dict[str, float] = dict(meta.get("max_est") or {})
    has_collar = bool(meta.get("has_collar", False))
    has_survey = bool(meta.get("has_survey", False))
    collar_meta = dict(meta.get("collar_meta") or {})
    survey_meta = dict(meta.get("survey_meta") or {})
    tol = float(meta.get("tolerance", TOLERANCIA_EOH_METROS))

    collar_dup_discrepant: Dict[str, List[float]] = dict(collar_meta.get("duplicates_discrepant") or {})
    collar_vacios = set(collar_meta.get("vacios") or [])
    survey_vacios = set(survey_meta.get("vacios") or [])

    findings: List[RuleFinding] = []
    taladros_cruce: Dict[str, Dict[str, Any]] = {}

    resumen = {
        "total_taladros": 0,
        "coinciden": 0,
        "discrepancias": 0,
        "sin_referencia": 0,
        "huerfanos": 0,
        "solo_collar_survey": 0,
    }

    # D3: Orphan drillholes in EST or RMR without LGG
    est_keys = set(est_by_taladro.keys()) | set(max_est_map.keys())
    rmr_keys = set(rmr_by_taladro.keys())
    orphan_keys = (est_keys | rmr_keys) - set(max_lgg_map.keys())
    for t in sorted(orphan_keys):
        in_est = t in est_keys
        in_rmr = t in rmr_keys
        if in_est and in_rmr:
            mod_str = "Logueo Estructural y Validación RMR"
        elif in_est:
            mod_str = "Logueo Estructural"
        else:
            mod_str = "Validación RMR"

        findings.append(
            _build_eoh_finding(
                registry_map["eoh.taladro_huerfano.EXI.1"],
                taladro=t,
                columna="Taladro",
                valor_actual=t,
                mensaje=f"El taladro {t} figura registrado en {mod_str}, pero no existe en Logueo General (LGG).",
                campania=None,
            )
        )
        taladros_cruce[t] = {
            "taladro": t,
            "campania": None,
            "lgg_max": None,
            "est_max": max_est_map.get(t),
            "collar_eoh": collar_data.get(t),
            "survey_max": survey_data.get(t),
            "estado_global": "SIN_REFERENCIA",
            "comparaciones": {
                "lgg_vs_collar": {"estado": "SIN_REFERENCIA", "delta_m": None},
                "lgg_vs_survey": {"estado": "SIN_REFERENCIA", "delta_m": None},
                "lgg_vs_est": {"estado": "SIN_REFERENCIA", "delta_m": None},
            },
        }
        resumen["huerfanos"] += 1
        resumen["sin_referencia"] += 1

    # D3: Evaluate every drillhole present in LGG
    for t in sorted(max_lgg_map.keys()):
        lgg_m = float(max_lgg_map[t])
        est_m = max_est_map.get(t)
        lgg_rows = lgg_by_taladro.get(t, [])
        camp_single, camp_list = extract_campaign_info(lgg_rows)

        col_val: Optional[float] = None
        sur_val: Optional[float] = None

        # --- 1. LGG vs Collar ---
        if not has_collar:
            cmp_collar = {"estado": "NO_CARGADO", "delta_m": None}
        elif t not in collar_data and t not in collar_vacios:
            cmp_collar = {"estado": "SIN_REFERENCIA", "delta_m": None}
            findings.append(
                _build_eoh_finding(
                    registry_map["eoh.collar_ausente.EXI.1"],
                    taladro=t,
                    columna="Taladro",
                    valor_actual=t,
                    mensaje=f"No existe Collar para el taladro {t}.",
                    campania=camp_single,
                )
            )
        elif t in collar_dup_discrepant:
            cmp_collar = {"estado": "SIN_REFERENCIA", "delta_m": None}
            vals_str = ", ".join(str(v) for v in collar_dup_discrepant[t])
            findings.append(
                _build_eoh_finding(
                    registry_map["eoh.collar_duplicado.UNI.1"],
                    taladro=t,
                    columna="Taladro",
                    valor_actual=vals_str,
                    mensaje=f"El taladro {t} está repetido en Collar con distintos EOH ({vals_str}).",
                    campania=camp_single,
                )
            )
        elif collar_data.get(t) is None or t in collar_vacios:
            cmp_collar = {"estado": "SIN_REFERENCIA", "delta_m": None}
            findings.append(
                _build_eoh_finding(
                    registry_map["eoh.collar_eoh.OBL.1"],
                    taladro=t,
                    columna="EOH (Collar)",
                    valor_actual=None,
                    mensaje=f"La profundidad final EOH del taladro {t} en Collar está vacía o no es numérica.",
                    campania=camp_single,
                )
            )
        else:
            col_val = float(collar_data[t])  # type: ignore[arg-type]
            delta = round(lgg_m - col_val, 4)
            estado = "COINCIDE" if abs(delta) <= tol else "DISCREPANCIA"
            cmp_collar = {"estado": estado, "delta_m": delta}

        # --- 2. LGG vs Survey ---
        if not has_survey:
            cmp_survey = {"estado": "NO_CARGADO", "delta_m": None}
        elif t not in survey_data and t not in survey_vacios:
            cmp_survey = {"estado": "SIN_REFERENCIA", "delta_m": None}
            findings.append(
                _build_eoh_finding(
                    registry_map["eoh.survey_ausente.EXI.1"],
                    taladro=t,
                    columna="Taladro",
                    valor_actual=t,
                    mensaje=f"No existe Survey para el taladro {t}.",
                    campania=camp_single,
                )
            )
        elif survey_data.get(t) is None or t in survey_vacios:
            cmp_survey = {"estado": "SIN_REFERENCIA", "delta_m": None}
            findings.append(
                _build_eoh_finding(
                    registry_map["eoh.survey_depth.OBL.1"],
                    taladro=t,
                    columna="Depth (Survey)",
                    valor_actual=None,
                    mensaje=f"El taladro {t} en Survey no tiene profundidades numéricas válidas.",
                    campania=camp_single,
                )
            )
        else:
            sur_val = float(survey_data[t])  # type: ignore[arg-type]
            delta = round(lgg_m - sur_val, 4)
            estado = "COINCIDE" if abs(delta) <= tol else "DISCREPANCIA"
            cmp_survey = {"estado": estado, "delta_m": delta}

        # --- 3. LGG vs Estructural ---
        if est_m is None or est_m <= 0:
            cmp_est = {"estado": "SIN_REFERENCIA", "delta_m": None}
        else:
            delta_est = round(lgg_m - float(est_m), 4)
            estado_est = "COINCIDE" if abs(delta_est) <= tol else "DISCREPANCIA"
            cmp_est = {"estado": estado_est, "delta_m": delta_est}

        estados_comp = [cmp_collar["estado"], cmp_survey["estado"], cmp_est["estado"]]
        if "DISCREPANCIA" in estados_comp:
            estado_global = "DISCREPANCIA"
            resumen["discrepancias"] += 1
        elif any(e == "COINCIDE" for e in estados_comp):
            # Preserve exact existing behavior when at least one reference disagrees/missing:
            # Wait: check test_d1_collar_ausente_y_eoh_vacio:
            # DH-VACIO has lgg_vs_collar=SIN_REFERENCIA, lgg_vs_survey=NO_CARGADO, lgg_vs_est=SIN_REFERENCIA -> SIN_REFERENCIA
            # DH-VALIDO has lgg_vs_collar=COINCIDE -> COINCIDE
            # If has_collar or has_survey or est present and NO DISCREPANCIA: COINCIDE if any COINCIDE and no SIN_REFERENCIA on loaded refs
            active_states = [s for s in estados_comp if s != "NO_CARGADO"]
            if active_states and all(s == "COINCIDE" for s in active_states):
                estado_global = "COINCIDE"
                resumen["coinciden"] += 1
            elif cmp_collar["estado"] == "COINCIDE" or cmp_survey["estado"] == "COINCIDE":
                if (not has_collar or cmp_collar["estado"] == "COINCIDE") and (not has_survey or cmp_survey["estado"] == "COINCIDE"):
                    estado_global = "COINCIDE"
                    resumen["coinciden"] += 1
                else:
                    estado_global = "SIN_REFERENCIA"
                    resumen["sin_referencia"] += 1
            else:
                estado_global = "SIN_REFERENCIA"
                resumen["sin_referencia"] += 1
        else:
            estado_global = "SIN_REFERENCIA"
            resumen["sin_referencia"] += 1

        if estado_global == "DISCREPANCIA":
            parts = [f"LGG: {lgg_m:.2f}m"]
            if has_collar and col_val is not None:
                parts.append(f"Collar EOH: {col_val:.2f}m")
            if has_survey and sur_val is not None:
                parts.append(f"Survey Max: {sur_val:.2f}m")
            if est_m is not None and est_m > 0:
                parts.append(f"Estructural Max: {float(est_m):.2f}m")
            msg = f"Discrepancia en profundidad final EOH ({' | '.join(parts)}) [tol {tol:.2f}m]."
            if len(camp_list) > 1:
                msg += f" — Campañas registradas en LGG: {', '.join(camp_list)}"
            findings.append(
                _build_eoh_finding(
                    registry_map["eoh.cruce_cuadruple.CRU.1"],
                    taladro=t,
                    columna="Profundidad Final EOH",
                    valor_actual=lgg_m,
                    mensaje=msg,
                    campania=camp_single,
                )
            )

        taladros_cruce[t] = {
            "taladro": t,
            "campania": camp_single,
            "lgg_max": lgg_m,
            "est_max": est_m,
            "collar_eoh": col_val,
            "survey_max": sur_val,
            "estado_global": estado_global,
            "comparaciones": {
                "lgg_vs_collar": cmp_collar,
                "lgg_vs_survey": cmp_survey,
                "lgg_vs_est": cmp_est,
            },
        }

    # D8: Informational inventory for drillholes only present in Collar/Survey (not LGG, EST, or RMR)
    seen = set(taladros_cruce.keys())
    only_cs = (set(collar_data.keys()) | set(survey_data.keys())) - seen
    for t in sorted(only_cs):
        taladros_cruce[t] = {
            "taladro": t,
            "campania": None,
            "lgg_max": None,
            "est_max": None,
            "collar_eoh": collar_data.get(t),
            "survey_max": survey_data.get(t),
            "estado_global": "SOLO EN COLLAR/SURVEY",
            "comparaciones": {},
        }
        resumen["solo_collar_survey"] += 1

    resumen["total_taladros"] = len(taladros_cruce)

    cruce_dict = {
        "archivos": {
            "collar": {
                "cargado": has_collar,
                "status": collar_meta.get("status", "ok" if has_collar else "no_cargado"),
                "total_registros": collar_meta.get("total_taladros", len(collar_data)),
            },
            "survey": {
                "cargado": has_survey,
                "status": survey_meta.get("status", "ok" if has_survey else "no_cargado"),
                "total_registros": survey_meta.get("total_taladros", len(survey_data)),
            },
        },
        "taladros": taladros_cruce,
        "resumen": resumen,
    }
    return findings, cruce_dict


def _eval_eoh_placeholder(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    """Per-snapshot hook for single-taladro EXCEL_REVIEW when EOH batch metadata is supplied."""
    meta = snapshot.metadata or {}
    if not meta.get("_eoh_single_eval"):
        return EvaluatorResult.valid()
    reg_map = {r.code: r for r in EOH_RULES}
    findings, cruce = _eval_batch_eoh_for_snapshot(snapshot, reg_map)
    meta["cruce_collar_survey"] = cruce
    matched = [f for f in findings if f.rule_code == rule.code_for(operation)]
    return EvaluatorResult.error(matched) if matched else EvaluatorResult.valid()


_BACK_ONLY = (Scope.BACK,)
_BACK_OPS = (Operation.EXCEL_REVIEW,)

EOH_RULES: Tuple[RuleSpec, ...] = (
    RuleSpec("eoh.cruce_cuadruple.CRU.1", "Discrepancia de EOH en cruce cuádruple", MODULE_EOH, "Profundidad Final EOH", Severity.ALERTA, "eoh.cruce", back_code="R301", legacy_code="R301", scope=_BACK_ONLY, operations=_BACK_OPS),
    RuleSpec("eoh.collar_ausente.EXI.1", "Taladro sin registro en hoja Collar", MODULE_EOH, "Taladro", Severity.ALERTA, "eoh.collar_ausente", back_code="R302", legacy_code="R302", scope=_BACK_ONLY, operations=_BACK_OPS),
    RuleSpec("eoh.survey_ausente.EXI.1", "Taladro sin registro en hoja Survey", MODULE_EOH, "Taladro", Severity.ALERTA, "eoh.survey_ausente", back_code="R303", legacy_code="R303", scope=_BACK_ONLY, operations=_BACK_OPS),
    RuleSpec("eoh.collar_eoh.OBL.1", "EOH vacío o no numérico en Collar", MODULE_EOH, "EOH (Collar)", Severity.VACIO, "eoh.collar_vacio", back_code="R304", legacy_code="R304", scope=_BACK_ONLY, operations=_BACK_OPS),
    RuleSpec("eoh.survey_depth.OBL.1", "Survey sin profundidades numéricas válidas", MODULE_EOH, "Depth (Survey)", Severity.VACIO, "eoh.survey_vacio", back_code="R305", legacy_code="R305", scope=_BACK_ONLY, operations=_BACK_OPS),
    RuleSpec("eoh.collar_duplicado.UNI.1", "Collar duplicado con EOH discrepante", MODULE_EOH, "Taladro", Severity.ALERTA, "eoh.collar_duplicado", back_code="R306", legacy_code="R306", scope=_BACK_ONLY, operations=_BACK_OPS),
    RuleSpec("eoh.taladro_huerfano.EXI.1", "Taladro en EST/RMR sin LGG", MODULE_EOH, "Taladro", Severity.ALERTA, "eoh.taladro_huerfano", back_code="R307", legacy_code="R307", scope=_BACK_ONLY, operations=_BACK_OPS),
)


def evaluate_batch_eoh_cruce(
    *,
    collar_data: Mapping[str, Optional[float]],
    survey_data: Mapping[str, Optional[float]],
    lgg_by_taladro: Mapping[str, List[Dict[str, Any]]],
    est_by_taladro: Optional[Mapping[str, List[Dict[str, Any]]]] = None,
    rmr_by_taladro: Optional[Mapping[str, List[Dict[str, Any]]]] = None,
    max_lgg: Optional[Mapping[str, float]] = None,
    max_est: Optional[Mapping[str, float]] = None,
    has_collar: bool = False,
    has_survey: bool = False,
    collar_meta: Optional[Mapping[str, Any]] = None,
    survey_meta: Optional[Mapping[str, Any]] = None,
    tolerance: float = TOLERANCIA_EOH_METROS,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """Run batch EOH cross-module SSOT validation and return (back_incidencia_dicts, cruce_collar_survey_dict)."""
    snap = ValidationSnapshot(
        taladro="",
        metadata={
            "collar_data": dict(collar_data or {}),
            "survey_data": dict(survey_data or {}),
            "lgg_by_taladro": dict(lgg_by_taladro or {}),
            "est_by_taladro": dict(est_by_taladro or {}),
            "rmr_by_taladro": dict(rmr_by_taladro or {}),
            "max_lgg": dict(max_lgg or {}),
            "max_est": dict(max_est or {}),
            "has_collar": has_collar,
            "has_survey": has_survey,
            "collar_meta": dict(collar_meta or {}),
            "survey_meta": dict(survey_meta or {}),
            "tolerance": tolerance,
        },
    )
    reg_map = {r.code: r for r in EOH_RULES}
    findings, cruce = _eval_batch_eoh_for_snapshot(snap, reg_map)
    incidencias: List[Dict[str, Any]] = []
    for f in findings:
        d = f.to_back_dict()
        d["campania"] = f.campania
        incidencias.append(d)
    return incidencias, cruce


def register_eoh_rules(registry: ValidationRegistry) -> None:
    registry.register_many(EOH_RULES)


def get_eoh_evaluators() -> Dict[str, EvaluatorFn]:
    return {r.evaluator_id: _eval_eoh_placeholder for r in EOH_RULES}
