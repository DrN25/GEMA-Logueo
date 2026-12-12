"""SSOT rules and evaluators for Collar & Survey (01_COLLAR_Y_SURVEY.md)."""
from __future__ import annotations

from decimal import Decimal
from typing import Any, Dict, List, Optional, Tuple

from app.validation.contracts import (
    FieldStatus,
    Operation,
    PreparedField,
    RuleSpec,
    Scope,
    Severity,
    ValidationSnapshot,
)
from app.validation.engine import EvaluatorFn, EvaluatorResult, make_finding
from app.validation.evaluators.lgg_common import to_dec
from app.validation.policy import PolicyCatalogs
from app.validation.registry import ValidationRegistry
from app.validation.rounding import is_blank_or_no_info, parse_numeric_field, parse_text_field

MODULE_COLLAR_SURVEY = "Collar & Survey"
EOH_TOLERANCE_M = Decimal("0.05")
DIP_JUMP_MAX_DEG = Decimal("2")
MAX_DRILLHOLE_NAME_LEN = 50


def _collar_value(collar: Dict[str, Any], key: str, *synonyms: str) -> Any:
    if key in collar and collar[key] is not None:
        return collar[key]
    for syn in synonyms:
        if syn in collar and collar[syn] is not None:
            return collar[syn]
    return collar.get(key)


def _is_survey_row_vacant(row: Dict[str, Any]) -> bool:
    return all(is_blank_or_no_info(row.get(k)) for k in ("depth", "dip", "azimuth"))


def _non_vacant_surveys(snapshot: ValidationSnapshot) -> List[Tuple[int, Dict[str, Any]]]:
    return [
        (idx, row)
        for idx, row in enumerate(snapshot.surveys)
        if isinstance(row, dict) and not _is_survey_row_vacant(row)
    ]


def _extract_valid_eoh(snapshot: ValidationSnapshot) -> Optional[Decimal]:
    raw_eoh = _collar_value(snapshot.collar, "prof_final_eoh", "prof_final_eoh_oficial", "eoh", "collar_eoh")
    pf = parse_numeric_field(raw_eoh)
    if not pf.is_valid:
        return None
    dec = to_dec(pf)
    if dec is None or dec <= 0:
        return None
    return dec


def _eval_collar_name_obl(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    raw = _collar_value(snapshot.collar, "name", "taladro") or snapshot.taladro
    if is_blank_or_no_info(raw):
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                "Collar: El campo 'Código de Taladro' es obligatorio.",
                valor_actual=raw, entity_id="collar", field_id="input-sondaje-name",
            )
        ])
    return EvaluatorResult.valid()


def _eval_collar_name_len(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    raw = _collar_value(snapshot.collar, "name", "taladro") or snapshot.taladro
    pf = parse_text_field(raw)
    if not pf.is_valid:
        return EvaluatorResult.valid()
    if len(str(pf.value)) > MAX_DRILLHOLE_NAME_LEN:
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                f"El código de taladro '{pf.value}' excede el máximo de {MAX_DRILLHOLE_NAME_LEN} caracteres en BD.",
                valor_actual=pf.value, entity_id="collar", field_id="input-sondaje-name",
            )
        ])
    return EvaluatorResult.valid()


def _eval_collar_text_required(key: str, label: str, *synonyms: str) -> EvaluatorFn:
    def _eval(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
        raw = _collar_value(snapshot.collar, key, *synonyms)
        if is_blank_or_no_info(raw):
            return EvaluatorResult.error([
                make_finding(
                    rule, operation,
                    f"Collar: El campo '{label}' es obligatorio.",
                    valor_actual=raw, entity_id="collar", field_id=f"header-{key}",
                )
            ])
        return EvaluatorResult.valid()
    return _eval


def _eval_collar_inclinacion_obl(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    raw = snapshot.collar.get("inclinacion")
    if is_blank_or_no_info(raw):
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                "Collar: El campo 'Inclinación' es obligatorio (0° es válido).",
                valor_actual=raw, entity_id="collar", field_id="header-inclinacion",
            )
        ])
    return EvaluatorResult.valid()


def _eval_collar_inclinacion_dom(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    raw = snapshot.collar.get("inclinacion")
    if is_blank_or_no_info(raw):
        return EvaluatorResult.valid()
    pf = parse_numeric_field(raw)
    if pf.is_invalid:
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                f"Inclinación '{raw}' debe ser un valor numérico válido.",
                valor_actual=raw, entity_id="collar", field_id="header-inclinacion",
            )
        ])
    dec = to_dec(pf)
    if dec is not None and (dec < Decimal("-90") or dec > Decimal("90")):
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                f"Inclinación ({dec}°) fuera de rango [-90°, 90°].",
                valor_actual=pf.value, entity_id="collar", field_id="header-inclinacion",
            )
        ])
    return EvaluatorResult.valid()


def _eval_collar_coord_obl(key: str, label: str) -> EvaluatorFn:
    def _eval(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
        raw = snapshot.collar.get(key)
        if is_blank_or_no_info(raw):
            return EvaluatorResult.error([
                make_finding(
                    rule, operation,
                    f"Collar: El campo '{label}' es obligatorio.",
                    valor_actual=raw, entity_id="collar", field_id=f"header-{key}",
                )
            ])
        pf = parse_numeric_field(raw)
        if pf.is_valid and pf.value == 0:
            return EvaluatorResult.error([
                make_finding(
                    rule, operation,
                    f"Collar: El campo '{label}' es obligatorio y no puede ser 0.",
                    valor_actual=raw, entity_id="collar", field_id=f"header-{key}",
                )
            ])
        return EvaluatorResult.valid()
    return _eval


def _eval_collar_coord_dom(key: str, label: str) -> EvaluatorFn:
    def _eval(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
        raw = snapshot.collar.get(key)
        if is_blank_or_no_info(raw):
            return EvaluatorResult.valid()
        pf = parse_numeric_field(raw)
        if pf.is_invalid:
            return EvaluatorResult.error([
                make_finding(
                    rule, operation,
                    f"{label} '{raw}' no es un valor numérico válido.",
                    valor_actual=raw, entity_id="collar", field_id=f"header-{key}",
                )
            ])
        dec = to_dec(pf)
        if dec is not None and dec < 0:
            return EvaluatorResult.error([
                make_finding(
                    rule, operation,
                    f"{label} ({dec}) no puede ser negativo.",
                    valor_actual=pf.value, entity_id="collar", field_id=f"header-{key}",
                )
            ])
        return EvaluatorResult.valid()
    return _eval


def _eval_collar_eoh_obl(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    raw = _collar_value(snapshot.collar, "prof_final_eoh", "prof_final_eoh_oficial", "eoh", "collar_eoh")
    if is_blank_or_no_info(raw):
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                "Collar: El campo 'Prof. Final EOH' es obligatorio.",
                valor_actual=raw, entity_id="collar", field_id="header-prof_final_eoh",
            )
        ])
    return EvaluatorResult.valid()


def _eval_collar_eoh_pos(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    raw = _collar_value(snapshot.collar, "prof_final_eoh", "prof_final_eoh_oficial", "eoh", "collar_eoh")
    if is_blank_or_no_info(raw):
        return EvaluatorResult.valid()
    pf = parse_numeric_field(raw)
    if pf.is_invalid:
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                f"Prof. Final EOH '{raw}' no es un número válido.",
                valor_actual=raw, entity_id="collar", field_id="header-prof_final_eoh",
            )
        ])
    dec = to_dec(pf)
    if dec is not None and dec <= 0:
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                f"La profundidad final EOH ({dec} m) debe ser mayor a 0 m.",
                valor_actual=pf.value, entity_id="collar", field_id="header-prof_final_eoh",
            )
        ])
    return EvaluatorResult.valid()


def _eval_collar_eoh_discrepa_lgg(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    eoh = _extract_valid_eoh(snapshot)
    if eoh is None or not snapshot.lgg_runs:
        return EvaluatorResult.valid()

    max_lgg: Optional[Decimal] = None
    for row in snapshot.lgg_runs:
        if not isinstance(row, dict):
            continue
        pf_a = parse_numeric_field(row.get("a"))
        dec_a = to_dec(pf_a)
        if dec_a is not None and (max_lgg is None or dec_a > max_lgg):
            max_lgg = dec_a

    if max_lgg is None or max_lgg <= 0:
        return EvaluatorResult.valid()

    diff = abs(max_lgg - eoh)
    if diff > EOH_TOLERANCE_M:
        delta = float(round(max_lgg - eoh, 2))
        return EvaluatorResult.error([
            make_finding(
                rule, operation,
                (
                    f"Discrepancia EOH: Collar ({float(eoh):.2f}m) difiere del avance final en LGG "
                    f"({float(max_lgg):.2f}m) [Δ = {delta:+.2f}m, tol {float(EOH_TOLERANCE_M):.2f}m]."
                ),
                valor_actual=float(eoh), entity_id="collar", field_id="header-prof_final_eoh",
            )
        ])
    return EvaluatorResult.valid()


def _eval_survey_obl(key: str, label: str) -> EvaluatorFn:
    def _eval(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
        findings = []
        for idx, row in _non_vacant_surveys(snapshot):
            raw = row.get(key)
            if is_blank_or_no_info(raw):
                findings.append(
                    make_finding(
                        rule, operation,
                        f"Survey (Fila {idx + 1}): El campo '{label}' es obligatorio.",
                        valor_actual=raw, row_index=idx, entity_id=f"survey-{idx}", field_id=f"survey-{key}-{idx}",
                    )
                )
        return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()
    return _eval


def _eval_survey_depth_dom(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in _non_vacant_surveys(snapshot):
        raw = row.get("depth")
        if is_blank_or_no_info(raw):
            continue
        pf = parse_numeric_field(raw)
        if pf.is_invalid:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Survey (Fila {idx + 1}): Profundidad '{raw}' no es un número válido.",
                    valor_actual=raw, row_index=idx, entity_id=f"survey-{idx}", field_id=f"survey-depth-{idx}",
                )
            )
            continue
        dec = to_dec(pf)
        if dec is not None and dec < 0:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Survey (Fila {idx + 1}): La profundidad ({dec}m) no puede ser negativa.",
                    valor_actual=pf.value, row_index=idx, entity_id=f"survey-{idx}", field_id=f"survey-depth-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_survey_depth_excede_eoh(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    eoh = _extract_valid_eoh(snapshot)
    if eoh is None:
        return EvaluatorResult.valid()
    findings = []
    for idx, row in _non_vacant_surveys(snapshot):
        raw = row.get("depth")
        if is_blank_or_no_info(raw):
            continue
        pf = parse_numeric_field(raw)
        dec = to_dec(pf)
        if dec is not None and dec > eoh:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Lectura de Survey ({float(dec)}m) excede la profundidad final EOH oficial ({float(eoh)}m).",
                    valor_actual=pf.value, row_index=idx, entity_id=f"survey-{idx}", field_id=f"survey-depth-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_survey_dip_rango(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in _non_vacant_surveys(snapshot):
        raw = row.get("dip")
        if is_blank_or_no_info(raw):
            continue
        pf = parse_numeric_field(raw)
        if pf.is_invalid:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Survey (Fila {idx + 1}): El Dip '{raw}' no es un número válido.",
                    valor_actual=raw, row_index=idx, entity_id=f"survey-{idx}", field_id=f"survey-dip-{idx}",
                )
            )
            continue
        dec = to_dec(pf)
        if dec is not None and (dec < 0 or dec > Decimal("90")):
            findings.append(
                make_finding(
                    rule, operation,
                    f"El Dip / Inclinación ({pf.value}°) debe estar entre 0° y 90°.",
                    valor_actual=pf.value, row_index=idx, entity_id=f"survey-{idx}", field_id=f"survey-dip-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_survey_azimuth_rango(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in _non_vacant_surveys(snapshot):
        raw = row.get("azimuth")
        if is_blank_or_no_info(raw):
            continue
        pf = parse_numeric_field(raw)
        if pf.is_invalid:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Survey (Fila {idx + 1}): El Azimut '{raw}' no es un número válido.",
                    valor_actual=raw, row_index=idx, entity_id=f"survey-{idx}", field_id=f"survey-azimuth-{idx}",
                )
            )
            continue
        dec = to_dec(pf)
        if dec is not None and (dec < 0 or dec > Decimal("360")):
            findings.append(
                make_finding(
                    rule, operation,
                    f"El Azimut ({pf.value}°) debe estar entre 0° y 360°.",
                    valor_actual=pf.value, row_index=idx, entity_id=f"survey-{idx}", field_id=f"survey-azimuth-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_survey_dip_cambio_brusco(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    active = _non_vacant_surveys(snapshot)
    for pos in range(1, len(active)):
        prev_idx, prev_row = active[pos - 1]
        curr_idx, curr_row = active[pos]
        prev_dip_dec = to_dec(parse_numeric_field(prev_row.get("dip")))
        curr_dip_dec = to_dec(parse_numeric_field(curr_row.get("dip")))
        if prev_dip_dec is None or curr_dip_dec is None:
            continue
        if abs(curr_dip_dec - prev_dip_dec) > DIP_JUMP_MAX_DEG:
            prev_depth = to_dec(parse_numeric_field(prev_row.get("depth"))) or Decimal("0")
            curr_depth = to_dec(parse_numeric_field(curr_row.get("depth"))) or Decimal("0")
            findings.append(
                make_finding(
                    rule, operation,
                    (
                        f"Cambio brusco de Dip (>2°) detectado entre profundidad "
                        f"{float(prev_depth):.2f}m ({float(prev_dip_dec)}°) y "
                        f"{float(curr_depth):.2f}m ({float(curr_dip_dec)}°)."
                    ),
                    valor_actual=float(curr_dip_dec), row_index=curr_idx,
                    entity_id=f"survey-{curr_idx}", field_id=f"survey-dip-{curr_idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


_FRONT_ONLY = (Scope.FRONT,)
_FRONT_OPS = (Operation.PREVIEW, Operation.SAVE)

COLLAR_SURVEY_RULES: Tuple[RuleSpec, ...] = (
    RuleSpec("collar.name.OBL", "Código de taladro obligatorio", MODULE_COLLAR_SURVEY, "name", Severity.VACIO, "collar.name.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.name.LEN", "Código de taladro excede longitud máxima", MODULE_COLLAR_SURVEY, "name", Severity.ALERTA, "collar.name.LEN", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.proyecto.OBL", "Proyecto obligatorio en Collar", MODULE_COLLAR_SURVEY, "proyecto", Severity.VACIO, "collar.proyecto.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.geologo.OBL", "Geólogo obligatorio en Collar", MODULE_COLLAR_SURVEY, "geologo", Severity.VACIO, "collar.geologo.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.diametro.OBL", "Diámetro obligatorio en Collar", MODULE_COLLAR_SURVEY, "diametro", Severity.VACIO, "collar.diametro.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.inclinacion.OBL", "Inclinación obligatoria en Collar", MODULE_COLLAR_SURVEY, "inclinacion", Severity.VACIO, "collar.inclinacion.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.inclinacion.DOM", "Inclinación fuera de rango [-90, 90]", MODULE_COLLAR_SURVEY, "inclinacion", Severity.ALERTA, "collar.inclinacion.DOM", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.campana.OBL", "Campaña obligatoria en Collar", MODULE_COLLAR_SURVEY, "campana", Severity.VACIO, "collar.campana.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.collar_este.OBL", "Este oficial obligatorio en Collar", MODULE_COLLAR_SURVEY, "collar_este", Severity.VACIO, "collar.collar_este.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.collar_este.DOM", "Este oficial inválido o negativo", MODULE_COLLAR_SURVEY, "collar_este", Severity.ALERTA, "collar.collar_este.DOM", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.collar_norte.OBL", "Norte oficial obligatorio en Collar", MODULE_COLLAR_SURVEY, "collar_norte", Severity.VACIO, "collar.collar_norte.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.collar_norte.DOM", "Norte oficial inválido o negativo", MODULE_COLLAR_SURVEY, "collar_norte", Severity.ALERTA, "collar.collar_norte.DOM", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.collar_cota.OBL", "Cota oficial obligatoria en Collar", MODULE_COLLAR_SURVEY, "collar_cota", Severity.VACIO, "collar.collar_cota.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.collar_cota.DOM", "Cota oficial inválida o negativa", MODULE_COLLAR_SURVEY, "collar_cota", Severity.ALERTA, "collar.collar_cota.DOM", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.prof_final_eoh.OBL", "Profundidad final EOH obligatoria", MODULE_COLLAR_SURVEY, "prof_final_eoh", Severity.VACIO, "collar.prof_final_eoh.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("collar.prof_final_eoh.POS", "Profundidad final EOH debe ser mayor a 0", MODULE_COLLAR_SURVEY, "prof_final_eoh", Severity.ALERTA, "collar.prof_final_eoh.POS", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("COLLAR_EOH_DISCREPA_LGG", "EOH de Collar discrepa con avance final de LGG", MODULE_COLLAR_SURVEY, "prof_final_eoh", Severity.ADVERTENCIA, "collar.eoh.discrepa_lgg", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("survey.depth.OBL", "Profundidad de Survey obligatoria", MODULE_COLLAR_SURVEY, "depth", Severity.VACIO, "survey.depth.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("survey.depth.DOM", "Profundidad de Survey inválida o negativa", MODULE_COLLAR_SURVEY, "depth", Severity.ALERTA, "survey.depth.DOM", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("SURVEY_DEPTH_EXCEDE_EOH", "Lectura de Survey excede profundidad EOH oficial", MODULE_COLLAR_SURVEY, "depth", Severity.ALERTA, "survey.depth.excede_eoh", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("survey.dip.OBL", "Dip de Survey obligatorio", MODULE_COLLAR_SURVEY, "dip", Severity.VACIO, "survey.dip.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("SURVEY_DIP_RANGO", "Dip de Survey fuera de rango [0, 90]", MODULE_COLLAR_SURVEY, "dip", Severity.ALERTA, "survey.dip.rango", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("SURVEY_DIP_CAMBIO_BRUSCO", "Cambio brusco de Dip (>2°) en Survey", MODULE_COLLAR_SURVEY, "dip", Severity.ADVERTENCIA, "survey.dip.cambio_brusco", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("survey.azimuth.OBL", "Azimut de Survey obligatorio", MODULE_COLLAR_SURVEY, "azimuth", Severity.VACIO, "survey.azimuth.OBL", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    RuleSpec("SURVEY_AZIMUTH_RANGO", "Azimut de Survey fuera de rango [0, 360]", MODULE_COLLAR_SURVEY, "azimuth", Severity.ALERTA, "survey.azimuth.rango", scope=_FRONT_ONLY, operations=_FRONT_OPS),
)


def register_collar_survey_rules(registry: ValidationRegistry) -> None:
    registry.register_many(COLLAR_SURVEY_RULES)


def get_collar_survey_evaluators() -> Dict[str, EvaluatorFn]:
    return {
        "collar.name.OBL": _eval_collar_name_obl,
        "collar.name.LEN": _eval_collar_name_len,
        "collar.proyecto.OBL": _eval_collar_text_required("proyecto", "Proyecto"),
        "collar.geologo.OBL": _eval_collar_text_required("geologo", "Geólogo", "mapeador", "geotecnico"),
        "collar.diametro.OBL": _eval_collar_text_required("diametro", "Diámetro"),
        "collar.inclinacion.OBL": _eval_collar_inclinacion_obl,
        "collar.inclinacion.DOM": _eval_collar_inclinacion_dom,
        "collar.campana.OBL": _eval_collar_text_required("campana", "Campaña", "campania", "campana_id", "campania_id"),
        "collar.collar_este.OBL": _eval_collar_coord_obl("collar_este", "Este Oficial"),
        "collar.collar_este.DOM": _eval_collar_coord_dom("collar_este", "Este Oficial"),
        "collar.collar_norte.OBL": _eval_collar_coord_obl("collar_norte", "Norte Oficial"),
        "collar.collar_norte.DOM": _eval_collar_coord_dom("collar_norte", "Norte Oficial"),
        "collar.collar_cota.OBL": _eval_collar_coord_obl("collar_cota", "Cota Oficial"),
        "collar.collar_cota.DOM": _eval_collar_coord_dom("collar_cota", "Cota Oficial"),
        "collar.prof_final_eoh.OBL": _eval_collar_eoh_obl,
        "collar.prof_final_eoh.POS": _eval_collar_eoh_pos,
        "collar.eoh.discrepa_lgg": _eval_collar_eoh_discrepa_lgg,
        "survey.depth.OBL": _eval_survey_obl("depth", "Profundidad (m)"),
        "survey.depth.DOM": _eval_survey_depth_dom,
        "survey.depth.excede_eoh": _eval_survey_depth_excede_eoh,
        "survey.dip.OBL": _eval_survey_obl("dip", "Dip (°)"),
        "survey.dip.rango": _eval_survey_dip_rango,
        "survey.dip.cambio_brusco": _eval_survey_dip_cambio_brusco,
        "survey.azimuth.OBL": _eval_survey_obl("azimuth", "Azimut (°)"),
        "survey.azimuth.rango": _eval_survey_azimuth_rango,
    }
