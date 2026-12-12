"""SSOT rules and evaluators for Ensayos PLT (05_ENSAYOS_PLT.md + UI QA/QC)."""
from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
import re
from typing import Any, Dict, List, Optional, Tuple

from app.validation.contracts import (
    Operation,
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

MODULE_PLT = "PLT"

VALID_TIPOS_ENSAYO = frozenset({"D", "A", "B", "I"})
VALID_NOMINACIONES = frozenset({"BQ", "NQ", "HQ", "PQ", "HQ3", "NQ3", "PQ3"})
VALID_ROTURAS = frozenset({"M", "E", "C"})
VALID_DIRECCIONES_ROTURA = frozenset({"PA", "PE", "NA", "I"})

MAX_IS50_MPA = Decimal("25")
MIN_UCS_MPA = Decimal("0")
MAX_UCS_MPA = Decimal("500")
MIN_FACTOR_K = Decimal("5")
MAX_FACTOR_K = Decimal("30")
DIST_XY_COLLAR_MAX_M = Decimal("1000")
DIST_Z_COLLAR_MAX_M = Decimal("500")
CORRIDA_LEN_TOL_M = Decimal("0.02")

_R_INDEX_RE = re.compile(r"^R([0-6])$", re.IGNORECASE)

PLT_MANDATORY_FIELDS: Tuple[Tuple[str, str], ...] = (
    ("fecha", "Fecha"),
    ("nro_muestra", "Nro Muestra"),
    ("nro_caja", "Nro Caja"),
    ("corrida_desde", "Corrida Desde"),
    ("corrida_hasta", "Corrida Hasta"),
    ("from_m", "From"),
    ("to_m", "To"),
    ("este_m", "Este"),
    ("norte_m", "Norte"),
    ("elevacion_msnm", "Elevación"),
    ("tipo_de_ensayo", "Tipo de Ensayo"),
    ("diametro_taladro_nominacion", "Diám. Taladro"),
    ("litologia_1", "Litología 1"),
    ("d_mm", "D (mm)"),
    ("p_instr_kn", "P instr (kN)"),
    ("tipo_rotura_code", "Tipo de Rotura"),
    ("direccion_rotura_code", "Dirección Rotura"),
    ("ejecutadoPor", "Ejecutado por"),
)


def _plt_id(row: Dict[str, Any], idx: int) -> str:
    raw = row.get("nro_muestra")
    s = str(raw).strip() if raw is not None else ""
    return s if s and s != "-1" else f"Muestra #{idx + 1}"


def _valid_dec(val: Any) -> Optional[Decimal]:
    if is_blank_or_no_info(val):
        return None
    return to_dec(parse_numeric_field(val))


def _valid_lgg_intervals(snapshot: ValidationSnapshot) -> List[Tuple[Decimal, Decimal, Dict[str, Any]]]:
    intervals: List[Tuple[Decimal, Decimal, Dict[str, Any]]] = []
    for run in snapshot.lgg_runs:
        if not isinstance(run, dict):
            continue
        de_d = _valid_dec(run.get("de"))
        a_d = _valid_dec(run.get("a"))
        if de_d is not None and a_d is not None:
            intervals.append((de_d, a_d, run))
    return intervals


def _find_containing_lgg(intervals: List[Tuple[Decimal, Decimal, Dict[str, Any]]], frm: Decimal, to: Decimal) -> Optional[Tuple[Decimal, Decimal, Dict[str, Any]]]:
    for de_d, a_d, run in intervals:
        if de_d <= frm and to <= a_d:
            return de_d, a_d, run
    return None


def _eval_plt_mandatory(field: str, label: str) -> EvaluatorFn:
    def _eval(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
        findings = []
        for idx, row in enumerate(snapshot.ensayos_plt):
            if not isinstance(row, dict):
                continue
            if field == "direccion_rotura_code":
                rotura = str(row.get("tipo_rotura_code") or "").strip().upper()
                if rotura == "M":
                    continue
            raw = row.get(field)
            if is_blank_or_no_info(raw):
                findings.append(
                    make_finding(
                        rule, operation,
                        f"PLT (Fila {idx + 1}): El campo '{label}' es obligatorio.",
                        valor_actual=raw, row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-{field}-{idx}",
                    )
                )
        return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()
    return _eval


def _eval_plt_from_mayor_to(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        frm = _valid_dec(row.get("from_m"))
        to = _valid_dec(row.get("to_m"))
        if frm is None or to is None:
            continue
        if frm < 0 or to < 0:
            findings.append(
                make_finding(
                    rule, operation,
                    f"PLT {_plt_id(row, idx)}: Las profundidades From ({float(frm)}m) y To ({float(to)}m) no pueden ser negativas.",
                    valor_actual=float(frm), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-from_m-{idx}",
                )
            )
        elif frm > to:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Profundidad inicial (From: {float(frm)}m) es mayor que la final (To: {float(to)}m).",
                    valor_actual=float(frm), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-from_m-{idx}",
                )
            )
        elif frm == to:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Profundidad inicial (From: {float(frm)}m) debe ser estrictamente menor que la final (To: {float(to)}m).",
                    valor_actual=float(frm), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-from_m-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_corrida_incongruente(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        cd = _valid_dec(row.get("corrida_desde"))
        ch = _valid_dec(row.get("corrida_hasta"))
        if cd is None or ch is None:
            continue
        if cd < 0 or ch <= cd:
            findings.append(
                make_finding(
                    rule, operation,
                    f"PLT {_plt_id(row, idx)}: Tramo de corrida inválido [{float(cd)}m - {float(ch)}m].",
                    valor_actual=float(cd), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-corrida_desde-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_long_corrida(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        cd = _valid_dec(row.get("corrida_desde"))
        ch = _valid_dec(row.get("corrida_hasta"))
        lc = _valid_dec(row.get("long_de_corrida_m"))
        if cd is None or ch is None or lc is None or ch <= cd:
            continue
        expected = ch - cd
        if abs(lc - expected) > CORRIDA_LEN_TOL_M:
            findings.append(
                make_finding(
                    rule, operation,
                    f"PLT {_plt_id(row, idx)}: Longitud de corrida ({float(lc):.2f}m) no coincide con ({float(expected):.2f}m).",
                    valor_actual=float(lc), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-long_de_corrida_m-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_diametro_rango(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        raw = row.get("d_mm")
        if is_blank_or_no_info(raw):
            continue
        pf = parse_numeric_field(raw)
        if pf.is_invalid or (pf.is_valid and pf.value <= 0):
            findings.append(
                make_finding(
                    rule, operation,
                    f"PLT {_plt_id(row, idx)}: Diámetro D ({raw} mm) debe ser mayor que 0.",
                    valor_actual=raw, row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-d_mm-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_longitud_menor_d(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        lm = _valid_dec(row.get("long_de_muestra_mm"))
        d = _valid_dec(row.get("d_mm"))
        if lm is None:
            continue
        if lm <= 0:
            findings.append(
                make_finding(
                    rule, operation,
                    f"PLT {_plt_id(row, idx)}: La longitud de la muestra ({float(lm)} mm) debe ser mayor a 0 mm.",
                    valor_actual=float(lm), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-long_de_muestra_mm-{idx}",
                )
            )
        elif d is not None and d > 0 and lm < d:
            findings.append(
                make_finding(
                    rule, operation,
                    f"La longitud de la muestra ({float(lm)} mm) es menor que el diámetro D ({float(d)} mm). Condición L < D inválida.",
                    valor_actual=float(lm), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-long_de_muestra_mm-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_p_instr(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        raw = row.get("p_instr_kn")
        if is_blank_or_no_info(raw):
            continue
        pf = parse_numeric_field(raw)
        if pf.is_valid and pf.value <= 0:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Carga instrumental P instr ({pf.value} kN) debe ser mayor que 0.",
                    valor_actual=pf.value, row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-p_instr_kn-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_is50_anomalo(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        is50 = _valid_dec(row.get("is_50_mpa"))
        if is50 is not None and is50 > MAX_IS50_MPA:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Is(50) anómalo detectado ({float(is50):.2f} MPa > 25 MPa). Verifique los datos de carga e ingresos.",
                    valor_actual=float(is50), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-is_50_mpa-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_ucs_rango(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        ucs = _valid_dec(row.get("ucs"))
        if ucs is not None and (ucs < MIN_UCS_MPA or ucs > MAX_UCS_MPA):
            findings.append(
                make_finding(
                    rule, operation,
                    f"UCS fuera de rango físico ({float(ucs):.1f} MPa). Verifique las dimensiones o la carga aplicada.",
                    valor_actual=float(ucs), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-ucs-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_code_set(field: str, allowed: frozenset[str], msg_template: str) -> EvaluatorFn:
    def _eval(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
        findings = []
        for idx, row in enumerate(snapshot.ensayos_plt):
            if not isinstance(row, dict):
                continue
            raw = row.get(field)
            if is_blank_or_no_info(raw):
                continue
            pf = parse_text_field(raw)
            if not pf.is_valid:
                continue
            up = str(pf.value).strip().upper()
            if up not in allowed:
                findings.append(
                    make_finding(
                        rule, operation,
                        msg_template.format(val=pf.value),
                        valor_actual=pf.value, row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-{field}-{idx}",
                    )
                )
        return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()
    return _eval


def _eval_plt_factor_k_rango(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        k = _valid_dec(row.get("factor_k"))
        if k is not None and (k < MIN_FACTOR_K or k > MAX_FACTOR_K):
            findings.append(
                make_finding(
                    rule, operation,
                    f"PLT {_plt_id(row, idx)}: Factor K ({float(k):.2f}) fuera de rango [5.0, 30.0].",
                    valor_actual=float(k), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-factor_k-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_intervalo_huerfano(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    intervals = _valid_lgg_intervals(snapshot)
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        frm = _valid_dec(row.get("from_m"))
        to = _valid_dec(row.get("to_m"))
        if frm is None or to is None:
            continue
        if _find_containing_lgg(intervals, frm, to) is not None:
            continue
        partial = next(((d, a) for d, a, _ in intervals if d <= to and a >= frm), None)
        if partial is not None:
            # Partially overlaps a corrida -> handled by PLT_INTERVALO_FUERA_CORRIDA
            continue
        findings.append(
            make_finding(
                rule, operation,
                f"El intervalo [{float(frm)}m - {float(to)}m] es huérfano (no coincide con ninguna corrida registrada en LGG).",
                valor_actual=float(frm), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-from_m-{idx}",
            )
        )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_intervalo_fuera_corrida(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    intervals = _valid_lgg_intervals(snapshot)
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        frm = _valid_dec(row.get("from_m"))
        to = _valid_dec(row.get("to_m"))
        if frm is None or to is None:
            continue
        contained = _find_containing_lgg(intervals, frm, to)
        if contained is not None:
            cd = _valid_dec(row.get("corrida_desde"))
            ch = _valid_dec(row.get("corrida_hasta"))
            if cd is not None and ch is not None and (frm < cd or to > ch):
                findings.append(
                    make_finding(
                        rule, operation,
                        f"El intervalo [{float(frm)}m - {float(to)}m] se encuentra fuera de los límites de la corrida [{float(cd)}m - {float(ch)}m].",
                        valor_actual=float(frm), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-from_m-{idx}",
                    )
                )
            continue
        partial = next(((d, a) for d, a, _ in intervals if d <= to and a >= frm), None)
        if partial is not None:
            findings.append(
                make_finding(
                    rule, operation,
                    f"El intervalo [{float(frm)}m - {float(to)}m] se encuentra fuera de los límites de la corrida [{float(partial[0])}m - {float(partial[1])}m].",
                    valor_actual=float(frm), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-from_m-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_litologia_discrepa(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    intervals = _valid_lgg_intervals(snapshot)
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        frm = _valid_dec(row.get("from_m"))
        to = _valid_dec(row.get("to_m"))
        if frm is None or to is None:
            continue
        matched = _find_containing_lgg(intervals, frm, to)
        if matched is None:
            continue
        _, _, run = matched
        plt_l1 = str(row.get("litologia_1") or "").strip().upper()
        lgg_l1 = str(run.get("lito1") or "").strip().upper()
        if not plt_l1 or not lgg_l1 or plt_l1 in ("-", "-1") or lgg_l1 in ("-", "-1"):
            continue
        if plt_l1 != lgg_l1:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Discrepancia de Litología. El ensayo registra \"{plt_l1}\", pero la corrida correspondiente en LGG registra \"{lgg_l1}\".",
                    valor_actual=plt_l1, row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-litologia_1-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_discrepancia_geomecanica(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    intervals = _valid_lgg_intervals(snapshot)
    findings = []
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        frm = _valid_dec(row.get("from_m"))
        to = _valid_dec(row.get("to_m"))
        ucs = _valid_dec(row.get("ucs"))
        if frm is None or to is None or ucs is None:
            continue
        matched = _find_containing_lgg(intervals, frm, to)
        if matched is None:
            continue
        _, _, run = matched
        plt_res = str(row.get("isrm_indice_r") or "").strip().upper()
        lgg_res = str(run.get("resistencia") or "").strip().upper()
        m_plt = _R_INDEX_RE.match(plt_res)
        m_lgg = _R_INDEX_RE.match(lgg_res)
        if not m_plt or not m_lgg:
            continue
        if abs(int(m_plt.group(1)) - int(m_lgg.group(1))) > 1:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Discrepancia Geomecánica. El UCS calculado de {float(ucs):.1f} MPa clasifica como \"{plt_res}\", pero el geólogo estimó visualmente \"{lgg_res}\" en LGG.",
                    valor_actual=plt_res, row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-ucs-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def _eval_plt_coord_collar(plt_key: str, collar_key: str, max_delta: Decimal, msg_template: str) -> EvaluatorFn:
    def _eval(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
        collar_val = _valid_dec(snapshot.collar.get(collar_key))
        if collar_val is None or collar_val == 0:
            return EvaluatorResult.valid()
        findings = []
        for idx, row in enumerate(snapshot.ensayos_plt):
            if not isinstance(row, dict):
                continue
            v = _valid_dec(row.get(plt_key))
            if v is None or v == 0:
                continue
            if abs(v - collar_val) > max_delta:
                findings.append(
                    make_finding(
                        rule, operation,
                        msg_template.format(val=float(v), collar=float(collar_val)),
                        valor_actual=float(v), row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-{plt_key}-{idx}",
                    )
                )
        return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()
    return _eval


def _eval_plt_muestra_duplicada(snapshot: ValidationSnapshot, rule: RuleSpec, _policy: PolicyCatalogs, operation: Operation, _outcomes: Any) -> EvaluatorResult:
    by_code: Dict[str, List[int]] = defaultdict(list)
    for idx, row in enumerate(snapshot.ensayos_plt):
        if not isinstance(row, dict):
            continue
        raw = row.get("nro_muestra")
        if is_blank_or_no_info(raw):
            continue
        code = str(raw).strip().upper()
        if code:
            by_code[code].append(idx)
    findings = []
    for code, indices in by_code.items():
        if len(indices) <= 1:
            continue
        for idx in indices[1:]:
            findings.append(
                make_finding(
                    rule, operation,
                    f"Nro de muestra duplicado '{code}' (ya registrado en fila {indices[0] + 1}).",
                    valor_actual=code, row_index=idx, entity_id=f"plt-{idx}", field_id=f"plt-cell-nro_muestra-{idx}",
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


_FRONT_ONLY = (Scope.FRONT,)
_FRONT_OPS = (Operation.PREVIEW, Operation.SAVE)

PLT_RULES: Tuple[RuleSpec, ...] = tuple(
    [
        RuleSpec(
            f"plt.{field}.OBL",
            "Dirección Rotura obligatoria si Tipo de Rotura != 'M'" if field == "direccion_rotura_code" else f"{label} obligatorio en PLT",
            MODULE_PLT,
            field,
            Severity.VACIO,
            f"plt.{field}.OBL",
            scope=_FRONT_ONLY,
            operations=_FRONT_OPS,
        )
        for field, label in PLT_MANDATORY_FIELDS
    ]
    + [
        RuleSpec("PLT_FROM_MAYOR_TO", "From mayor o igual a To en PLT", MODULE_PLT, "from_m", Severity.ALERTA, "plt.from_mayor_to", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_CORRIDA_INCONGRUENTE", "Tramo de corrida incongruente en PLT", MODULE_PLT, "corrida_desde", Severity.ALERTA, "plt.corrida_incongruente", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_LONGITUD_CORRIDA_INCONGRUENTE", "Longitud de corrida inconsistente en PLT", MODULE_PLT, "long_de_corrida_m", Severity.ADVERTENCIA, "plt.long_corrida", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_DIAMETRO_RANGO", "Diámetro D (mm) debe ser > 0", MODULE_PLT, "d_mm", Severity.ALERTA, "plt.diametro_rango", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_LONGITUD_MENOR_D", "Longitud de muestra menor que diámetro D", MODULE_PLT, "long_de_muestra_mm", Severity.ALERTA, "plt.longitud_menor_d", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_P_INSTR_INVALIDO", "Carga instrumental P instr debe ser > 0", MODULE_PLT, "p_instr_kn", Severity.ADVERTENCIA, "plt.p_instr", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_TIPO_ENSAYO_INVALIDO", "Tipo de ensayo inválido en PLT", MODULE_PLT, "tipo_de_ensayo", Severity.ADVERTENCIA, "plt.tipo_ensayo", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_NOMINACION_INVALIDA", "Diámetro de taladro inválido en PLT", MODULE_PLT, "diametro_taladro_nominacion", Severity.ADVERTENCIA, "plt.nominacion", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_TIPO_ROTURA_INVALIDO", "Tipo de rotura inválido en PLT", MODULE_PLT, "tipo_rotura_code", Severity.ADVERTENCIA, "plt.tipo_rotura", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_DIRECCION_ROTURA_INVALIDA", "Dirección de rotura inválida en PLT", MODULE_PLT, "direccion_rotura_code", Severity.ADVERTENCIA, "plt.direccion_rotura", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_FACTOR_K_RANGO", "Factor K fuera de rango [5.0, 30.0]", MODULE_PLT, "factor_k", Severity.ADVERTENCIA, "plt.factor_k", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_IS50_ANOMALO", "Is(50) anómalo (> 25 MPa)", MODULE_PLT, "is_50_mpa", Severity.ADVERTENCIA, "plt.is50_anomalo", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_UCS_FUERA_RANGO", "UCS fuera de rango físico [0, 500] MPa", MODULE_PLT, "ucs", Severity.ALERTA, "plt.ucs_rango", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_INTERVALO_HUERFANO", "Intervalo PLT huérfano sin corrida LGG", MODULE_PLT, "from_m", Severity.ALERTA, "plt.intervalo_huerfano", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_INTERVALO_FUERA_CORRIDA", "Intervalo PLT excede límites de corrida", MODULE_PLT, "from_m", Severity.ALERTA, "plt.intervalo_fuera", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_LITOLOGIA_DISCREPA", "Litología PLT discrepa con LGG", MODULE_PLT, "litologia_1", Severity.ADVERTENCIA, "plt.litologia_discrepa", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_DISCREPANCIA_GEOMECANICA", "Resistencia PLT discrepa con LGG", MODULE_PLT, "ucs", Severity.ADVERTENCIA, "plt.discrepancia_geo", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_ESTE_LEJOS_COLLAR", "Coordenada Este PLT lejana al Collar", MODULE_PLT, "este_m", Severity.ADVERTENCIA, "plt.este_collar", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_NORTE_LEJOS_COLLAR", "Coordenada Norte PLT lejana al Collar", MODULE_PLT, "norte_m", Severity.ADVERTENCIA, "plt.norte_collar", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_ELEVACION_LEJOS_COLLAR", "Elevación PLT lejana a Cota del Collar", MODULE_PLT, "elevacion_msnm", Severity.ADVERTENCIA, "plt.elev_collar", scope=_FRONT_ONLY, operations=_FRONT_OPS),
        RuleSpec("PLT_MUESTRA_DUPLICADA", "Nro de muestra duplicado en PLT", MODULE_PLT, "nro_muestra", Severity.ADVERTENCIA, "plt.muestra_dup", scope=_FRONT_ONLY, operations=_FRONT_OPS),
    ]
)


def register_plt_rules(registry: ValidationRegistry) -> None:
    registry.register_many(PLT_RULES)


def get_plt_evaluators() -> Dict[str, EvaluatorFn]:
    mapping: Dict[str, EvaluatorFn] = {
        f"plt.{field}.OBL": _eval_plt_mandatory(field, label)
        for field, label in PLT_MANDATORY_FIELDS
    }
    mapping.update({
        "plt.from_mayor_to": _eval_plt_from_mayor_to,
        "plt.corrida_incongruente": _eval_plt_corrida_incongruente,
        "plt.long_corrida": _eval_plt_long_corrida,
        "plt.diametro_rango": _eval_plt_diametro_rango,
        "plt.longitud_menor_d": _eval_plt_longitud_menor_d,
        "plt.p_instr": _eval_plt_p_instr,
        "plt.tipo_ensayo": _eval_plt_code_set("tipo_de_ensayo", VALID_TIPOS_ENSAYO, "Tipo de ensayo no reconocido (\"{val}\"). Debe ser D, A, B o I."),
        "plt.nominacion": _eval_plt_code_set("diametro_taladro_nominacion", VALID_NOMINACIONES, "Diámetro de taladro no reconocido (\"{val}\")."),
        "plt.tipo_rotura": _eval_plt_code_set("tipo_rotura_code", VALID_ROTURAS, "Código de tipo de rotura no reconocido (\"{val}\"). Debe ser M (Matriz), E (Estructura) o C (Combinada)."),
        "plt.direccion_rotura": _eval_plt_code_set("direccion_rotura_code", VALID_DIRECCIONES_ROTURA, "Dirección de rotura no reconocida (\"{val}\")."),
        "plt.factor_k": _eval_plt_factor_k_rango,
        "plt.is50_anomalo": _eval_plt_is50_anomalo,
        "plt.ucs_rango": _eval_plt_ucs_rango,
        "plt.intervalo_huerfano": _eval_plt_intervalo_huerfano,
        "plt.intervalo_fuera": _eval_plt_intervalo_fuera_corrida,
        "plt.litologia_discrepa": _eval_plt_litologia_discrepa,
        "plt.discrepancia_geo": _eval_plt_discrepancia_geomecanica,
        "plt.este_collar": _eval_plt_coord_collar("este_m", "collar_este", DIST_XY_COLLAR_MAX_M, "Coordenada Este ({val}m) difiere en más de 1 km del collar ({collar}m)."),
        "plt.norte_collar": _eval_plt_coord_collar("norte_m", "collar_norte", DIST_XY_COLLAR_MAX_M, "Coordenada Norte ({val}m) difiere en más de 1 km del collar ({collar}m)."),
        "plt.elev_collar": _eval_plt_coord_collar("elevacion_msnm", "collar_cota", DIST_Z_COLLAR_MAX_M, "Elevación ({val} msnm) difiere significativamente de la cota del collar ({collar} msnm)."),
        "plt.muestra_dup": _eval_plt_muestra_duplicada,
    })
    return mapping
