"""SSOT evaluators for LGG Sections 12-29: lithology, rock mass, joint wall, and header/campaign."""
from __future__ import annotations

from decimal import Decimal
from typing import Dict

from app.validation.contracts import FieldStatus, Operation, PreparedField, RuleFinding, RuleSpec, ValidationSnapshot
from app.validation.engine import EvaluatorFn, EvaluatorResult
from app.validation.evaluators.lgg_common import (
    CWC_RS,
    EXCEPTED_THICK_STRUCTS,
    JRC_MAX,
    LOW_RQD_STRENGTHS,
    MILLI,
    ROCK_COV_STRUCTS,
    LggPreparedRow,
    evaluate_lgg_rows,
    lgg_finding,
    prepare_lgg_context,
)
from app.validation.policy import (
    PolicyCatalogs,
    ProjectLithologyIndex,
    find_other_project_with_l1_l2,
    find_other_project_with_lito,
    find_other_project_with_triple,
)


def _make_text_obl_eval(attr: str, allow_m1: bool) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, attr)
            if pf.is_empty or (not allow_m1 and pf.is_no_data):
                msg = (
                    f"El campo '{rl.field}' no admite -1."
                    if pf.is_no_data
                    else f"El campo obligatorio '{rl.field}' está vacío."
                )
                return [lgg_finding(rl, oper, row, msg, valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def _has_valid_rock_context(row: LggPreparedRow, proj_idx: ProjectLithologyIndex | None) -> bool | None:
    """Return True if rec_m > 0 & non-coverage valid lito1; False if excluded (rec_m==0 or OVD/QT); None if INDETERMINADO."""
    if not row.valid_rec_phys:
        return None
    if proj_idx is None or not row.lito1.is_valid or row.lito1.value not in proj_idx.lito1_set:
        return None
    if row.rec_dec == Decimal("0") or row.is_coverage:
        return False
    return True


def _has_rock_struct_context(row: LggPreparedRow, proj_idx: ProjectLithologyIndex | None) -> bool | None:
    """Return True if rec_m > 0, non-coverage lito1, and tipo_est1 != 'SE'; False if exempt; None if INDETERMINADO."""
    rock_ok = _has_valid_rock_context(row, proj_idx)
    if rock_ok is None:
        return None
    if not rock_ok:
        return False
    if row.tipo_est1.is_empty or (not row.tipo_est1.is_no_data and not row.est1_valid_code):
        return None
    if row.tipo_est1.value == "SE":
        return False
    return True


# ── §§12-14 Litología ──────────────────────────────────────────────────────────

def _make_lito_cat_eval(level: int, *, cross_project_only: bool = False) -> EvaluatorFn:
    attr = f"lito{level}"
    set_attr = f"lito{level}_set"

    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if proj_idx is None:
                return (), True
            valid_set = getattr(proj_idx, set_attr)
            if pf.value not in valid_set:
                other = find_other_project_with_lito(pol, proj_idx.key, level, pf.value)
                if cross_project_only:
                    if other is not None:
                        return [lgg_finding(rl, oper, row, f"'{pf.value}' en {attr.upper()} no pertenece a {proj_idx.label} (pertenece a {other.label}).", valor_actual=pf.raw)], False
                    return (), False
                if other is None:
                    return [lgg_finding(rl, oper, row, f"'{pf.value}' no existe en {attr.upper()} del catálogo {proj_idx.label}.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def eval_lito1_cov_under_rock(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    proj_idx, rows = prepare_lgg_context(snap, policy)
    if not rows:
        return EvaluatorResult.valid()
    if proj_idx is None:
        return EvaluatorResult.indeterminate(count=len(rows))

    findings = []
    indet = 0
    valid_de_rows = [r for r in rows if r.de_dec is not None and r.de_dec >= 0]
    indet += len(rows) - len(valid_de_rows)

    valid_de_rows.sort(key=lambda r: (r.de_dec, r.index))
    seen_firm_rock = False
    for row in valid_de_rows:
        if not row.lito1.is_valid or row.lito1.value not in proj_idx.lito1_set:
            continue
        if row.is_coverage:
            if seen_firm_rock:
                findings.append(
                    lgg_finding(rule, op, row, f"Cobertura ({row.lito1.value}) registrada por debajo de roca firme.", valor_actual=row.lito1.raw)
                )
        else:
            seen_firm_rock = True

    if findings:
        return EvaluatorResult.error(findings, indeterminate_count=indet)
    if indet > 0:
        return EvaluatorResult.indeterminate(count=indet)
    return EvaluatorResult.valid()


def eval_lito1_cov_rock_traits(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if proj_idx is None or not row.lito1.is_valid or row.lito1.value not in proj_idx.lito1_set:
            return (), True
        if not row.is_coverage:
            return (), False
        has_trait = (
            row.intemperismo.value == "UWF"
            or (row.resistencia_valid_code and row.resistencia.value in LOW_RQD_STRENGTHS)
            or (row.est1_valid_code and row.tipo_est1.value in ROCK_COV_STRUCTS)
            or (row.est2_valid_code and row.tipo_est2.value in ROCK_COV_STRUCTS)
        )
        if has_trait:
            return [lgg_finding(rl, oper, row, f"Cobertura ({row.lito1.value}) con rasgos de roca firme (UWF, R5/R6 o VN/BED/SZ).", valor_actual=row.lito1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def _make_lito2_combo_eval(*, cross_project_only: bool = False) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            if (
                proj_idx is None
                or not row.lito1.is_valid or row.lito1.value not in proj_idx.lito1_set
                or not row.lito2.is_valid or row.lito2.value not in proj_idx.lito2_set
            ):
                return (), True
            l1, l2 = str(row.lito1.value), str(row.lito2.value)
            if (l1, l2) not in proj_idx.pairs_l1_l2:
                other = find_other_project_with_l1_l2(pol, proj_idx.key, l1, l2)
                if cross_project_only:
                    if other is not None:
                        return [lgg_finding(rl, oper, row, f"Combinación Lito 1/Lito 2 '{l1}/{l2}' no pertenece a {proj_idx.label} (pertenece a {other.label}).", valor_actual=row.lito2.raw)], False
                    return (), False
                if other is None:
                    return [lgg_finding(rl, oper, row, f"Combinación Lito 1/Lito 2 '{l1}/{l2}' inválida en {proj_idx.label}.", valor_actual=row.lito2.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def _make_lito3_combo_eval(*, cross_project_only: bool = False) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            if (
                proj_idx is None
                or not row.lito1.is_valid or not row.lito2.is_valid or not row.lito3.is_valid
                or (str(row.lito1.value), str(row.lito2.value)) not in proj_idx.pairs_l1_l2
                or row.lito3.value not in proj_idx.lito3_set
            ):
                return (), True
            if row.lito_combo is None:
                l1, l2, l3 = str(row.lito1.value), str(row.lito2.value), str(row.lito3.value)
                other = find_other_project_with_triple(pol, proj_idx.key, l1, l2, l3)
                if cross_project_only:
                    if other is not None:
                        return [lgg_finding(rl, oper, row, f"Combinación '{l1}/{l2}/{l3}' no pertenece a {proj_idx.label} (pertenece a {other.label}).", valor_actual=row.lito3.raw)], False
                    return (), False
                if other is None:
                    return [lgg_finding(rl, oper, row, f"Combinación '{l1}/{l2}/{l3}' inválida en {proj_idx.label}.", valor_actual=row.lito3.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def eval_lito3_bed_intrusive(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if proj_idx is None or row.lito_combo is None:
            return (), True
        if row.lito_combo.get("grupo") != "INTRUSIVOS":
            return (), False
        findings = []
        for col, pf, valid in (
            ("tipo_est1", row.tipo_est1, row.est1_valid_code),
            ("tipo_est2", row.tipo_est2, row.est2_valid_code),
        ):
            if valid and pf.value == "BED":
                findings.append(
                    lgg_finding(rl, oper, row, "Estratificación 'BED' no es coherente con rocas intrusivas.", field_override=col, valor_actual=pf.raw)
                )
        return findings, False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §15 resistencia ────────────────────────────────────────────────────────────

def _make_cat_or_m1_eval(pf_attr: str, valid_flag_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, pf_attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if not getattr(row, valid_flag_attr):
                return [lgg_finding(rl, oper, row, f"Código inválido en {label}: '{pf.raw}'.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def eval_res_m1_rock(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.resistencia.is_no_data:
            return (), False
        rock = _has_valid_rock_context(row, proj_idx)
        if rock is None:
            return (), True
        if rock:
            return [lgg_finding(rl, oper, row, "Resistencia sin información (-1) en roca recuperada.", valor_actual=row.resistencia.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def _make_res_intemp_eval(target_status: str, error_col: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            if not row.resistencia_valid_code or not row.intemp_valid_code:
                return (), True
            res_code = str(row.resistencia.value)
            int_code = str(row.intemperismo.value)
            status = pol.resistance_weathering.get((res_code, int_code), "OK")
            if status == target_status:
                raw_val = row.resistencia.raw if error_col == "resistencia" else row.intemperismo.raw
                return [
                    lgg_finding(
                        rl, oper, row,
                        f"Resistencia ({res_code}) vs intemperismo ({int_code}) incompatible.",
                        field_override=error_col,
                        valor_actual=raw_val,
                    )
                ], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


# ── §16 tipo_est1 ──────────────────────────────────────────────────────────────

def eval_est1_m1_rock(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.tipo_est1.is_no_data or row.any_frac_pos:
            return (), False
        rock = _has_valid_rock_context(row, proj_idx)
        if rock is None:
            return (), True
        if rock:
            return [lgg_finding(rl, oper, row, "Estructura primaria sin información (-1) en roca recuperada.", valor_actual=row.tipo_est1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est1_m1_frac(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.tipo_est1.is_no_data and row.any_frac_pos:
            return [lgg_finding(rl, oper, row, "Est. 1 = -1 pero existen fracturas registradas (> 0).", valor_actual=row.tipo_est1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est1_se_frac(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.est1_valid_code and row.tipo_est1.value == "SE" and row.any_frac_pos:
            return [lgg_finding(rl, oper, row, "Est. 1 = SE (Sin Estructuras) incompatible con fracturas > 0.", valor_actual=row.tipo_est1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est1_se_fn_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.est1_valid_code:
            return (), not row.tipo_est1.is_no_data
        if row.tipo_est1.value != "SE":
            return (), False
        if not row.valid_rec_phys:
            return (), True
        if row.rec_dec > 0 and row.frac_nat.is_no_data:
            return [lgg_finding(rl, oper, row, "Est. 1 = SE requiere Frac. Nat. explícito (0 en lugar de -1).", valor_actual=row.frac_nat.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est1_se_zero_rec(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0 or not row.est1_valid_code:
            return (), True
        if row.rec_dec == Decimal("0") and row.tipo_est1.value == "SE":
            return [lgg_finding(rl, oper, row, "Est. 1 = SE (roca maciza) registrado con recuperación = 0.", valor_actual=row.tipo_est1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est1_se_lrf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.est1_valid_code:
            return (), not row.tipo_est1.is_no_data
        if row.tipo_est1.value != "SE":
            return (), False
        if not row.valid_lrf_phys:
            return (), True
        if row.lrf_dec > 0:
            return [lgg_finding(rl, oper, row, f"LRF ({row.lrf_dec} m) > 0 con Est. 1 = SE.", valor_actual=row.lrf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est1_se_ab(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.est1_valid_code:
            return (), not row.tipo_est1.is_no_data
        if row.tipo_est1.value != "SE":
            return (), False
        if row.abertura_dec is None or row.abertura_dec < 0:
            return (), True
        if row.abertura_dec > 0:
            return [lgg_finding(rl, oper, row, f"Abertura ({row.abertura_dec} mm) > 0 con Est. 1 = SE.", valor_actual=row.abertura.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est1_se_esp(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.est1_valid_code:
            return (), not row.tipo_est1.is_no_data
        if row.tipo_est1.value != "SE":
            return (), False
        if row.espesor_dec is None or row.espesor_dec < 0:
            return (), True
        if row.espesor_dec > 0:
            return [lgg_finding(rl, oper, row, f"Espesor ({row.espesor_dec} mm) > 0 con Est. 1 = SE.", valor_actual=row.espesor.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est1_f10_no_lrf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_rec_phys or row.rec_dec <= 0 or row.lrf_dec is None or row.lrf_dec < 0:
            return (), True
        has_f10 = (row.est1_valid_code and row.tipo_est1.value == "F+10") or (
            row.est2_valid_code and row.tipo_est2.value == "F+10"
        )
        if has_f10 and row.lrf_dec == Decimal("0"):
            return [lgg_finding(rl, oper, row, "Falla mayor F+10 registrada con LRF = 0.00 m.", valor_actual=row.lrf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def _make_rf_no_lrf_fn_eval(attr: str, valid_attr: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, attr)
            if not getattr(row, valid_attr):
                return (), not pf.is_no_data
            if pf.value != "RF":
                return (), False
            if (
                not row.valid_rec_phys or row.rec_dec <= 0
                or row.lrf_dec is None or row.lrf_dec < 0
                or not row.frac_nat.is_valid or row.frac_nat.value is None or int(row.frac_nat.value) < 0
            ):
                return (), True
            if row.lrf_dec == Decimal("0") and int(row.frac_nat.value) == 0:
                return [lgg_finding(rl, oper, row, "Roca fracturada (RF) sin LRF ni fracturas naturales (> 0).", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


# ── §17 tipo_est2 ──────────────────────────────────────────────────────────────

def eval_est2_se(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.est2_valid_code and row.tipo_est2.value == "SE":
            return [lgg_finding(rl, oper, row, "El código 'SE' no está permitido en Est. 2.", valor_actual=row.tipo_est2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est2_with_est1_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.tipo_est1.is_empty or (not row.tipo_est1.is_no_data and not row.est1_valid_code):
            return (), True
        if row.tipo_est1.is_no_data and row.est2_valid_code and row.tipo_est2.value in policy.structures_secondary:
            return [lgg_finding(rl, oper, row, f"Est. 2 ('{row.tipo_est2.value}') registrada con Est. 1 = -1.", valor_actual=row.tipo_est2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est2_with_est1_se(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.est1_valid_code:
            return (), True
        if row.tipo_est1.value == "SE" and row.est2_valid_code and row.tipo_est2.value in policy.structures_secondary:
            return [lgg_finding(rl, oper, row, f"Est. 2 ('{row.tipo_est2.value}') incompatible con Est. 1 = SE.", valor_actual=row.tipo_est2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_est2_dup(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (not row.est1_valid_code and not row.tipo_est1.is_no_data) or (not row.est2_valid_code and not row.tipo_est2.is_no_data):
            return (), True
        e1 = str(row.tipo_est1.value or "")
        e2 = str(row.tipo_est2.value or "")
        if e1 in policy.structures_secondary and e2 in policy.structures_secondary and e1 == e2:
            return [lgg_finding(rl, oper, row, f"Est. 2 ('{e2}') duplica a Est. 1.", valor_actual=row.tipo_est2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §18 intemperismo ───────────────────────────────────────────────────────────

def eval_intemp_m1_rock(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.intemperismo.is_no_data:
            return (), False
        rock = _has_valid_rock_context(row, proj_idx)
        if rock is None:
            return (), True
        if rock:
            return [lgg_finding(rl, oper, row, "Intemperismo sin dato (-1) en roca recuperada.", valor_actual=row.intemperismo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_intemp_rs_rqd(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        rock = _has_valid_rock_context(row, proj_idx)
        if (
            rock is None
            or not row.valid_rqd_phys or row.rqd_dec <= 0 or row.rqd_pct is None
            or not row.intemp_valid_code
        ):
            return (), True
        if rock and row.intemperismo.value == "RS" and row.rqd_pct <= Decimal("80"):
            return [lgg_finding(rl, oper, row, f"Suelo residual (RS) con RQD positivo ({row.rqd_dec} m, {float(row.rqd_pct):.1f}%).", valor_actual=row.intemperismo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_intemp_cwc_rs_se(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_rec_phys or row.rec_dec <= 0 or not row.est1_valid_code or not row.intemp_valid_code:
            return (), True
        if row.tipo_est1.value == "SE" and row.intemperismo.value in CWC_RS:
            return [lgg_finding(rl, oper, row, f"Intemperismo '{row.intemperismo.value}' incongruente con Est. 1 = SE.", valor_actual=row.intemperismo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §§19-20 relleno1 & relleno2 ────────────────────────────────────────────────

def eval_rel1_cat(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.relleno1.is_empty or row.relleno1.is_no_data:
            return (), False
        if row.rel1_canon is None:
            return [lgg_finding(rl, oper, row, f"Código inválido en Relleno 1: '{row.relleno1.raw}'.", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel1_m1_struct(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.relleno1.is_no_data:
            return (), False
        ctx = _has_rock_struct_context(row, proj_idx)
        if ctx is None:
            return (), True
        if ctx:
            return [lgg_finding(rl, oper, row, "Relleno 1 sin dato (-1) en roca con estructuras.", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel1_cwf_cwc_rs(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.intemp_valid_code:
            return (), True
        if row.rel1_canon == policy.filling_clean and row.intemperismo.value in CWC_RS:
            return [lgg_finding(rl, oper, row, f"Relleno 'cwf' incompatible con intemperismo '{row.intemperismo.value}'.", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel1_mineral_se(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.est1_valid_code:
            return (), True
        if row.tipo_est1.value == "SE" and row.rel1_is_mineral:
            return [lgg_finding(rl, oper, row, f"Relleno mineral '{row.rel1_canon}' registrado con Est. 1 = SE.", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel1_no_fill_esp(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.espesor_dec is None or row.espesor_dec < 0:
            return (), True
        if row.espesor_dec > 0 and (row.rel1_canon == policy.filling_clean or row.relleno1.is_no_data):
            return [lgg_finding(rl, oper, row, f"Relleno 1 = '{row.relleno1.raw}' incompatible con espesor > 0 ({row.espesor_dec} mm).", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel2_cat(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.relleno2.is_empty or row.relleno2.is_no_data:
            return (), False
        if row.rel2_canon is None:
            return [lgg_finding(rl, oper, row, f"Código inválido en Relleno 2: '{row.relleno2.raw}'.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel2_cwf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rel2_canon == policy.filling_clean:
            return [lgg_finding(rl, oper, row, "El código 'cwf' no está permitido en Relleno 2.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel2_with_rel1_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.relleno1.is_empty or (not row.relleno1.is_no_data and row.rel1_canon is None):
            return (), True
        if row.relleno1.is_no_data and row.rel2_is_mineral:
            return [lgg_finding(rl, oper, row, f"Relleno 2 ('{row.rel2_canon}') registrado con Relleno 1 = -1.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel2_with_rel1_cwf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rel1_canon is None:
            return (), True
        if row.rel1_canon == policy.filling_clean and row.rel2_is_mineral:
            return [lgg_finding(rl, oper, row, f"Relleno 2 ('{row.rel2_canon}') registrado con Relleno 1 = cwf.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rel2_dup(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        r1_bad = row.relleno1.is_empty or (not row.relleno1.is_no_data and row.rel1_canon is None)
        r2_bad = row.relleno2.is_empty or (not row.relleno2.is_no_data and row.rel2_canon is None)
        if r1_bad or r2_bad:
            return (), True
        if not row.rel1_is_mineral or not row.rel2_is_mineral:
            return (), False
        if row.rel1_canon == row.rel2_canon:
            return [lgg_finding(rl, oper, row, f"Relleno 2 ('{row.rel2_canon}') duplica a Relleno 1.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §§21-22 abertura & espesor ────────────────────────────────────────────────

def _make_neg_eval(pf_attr: str, dec_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, pf_attr)
            dec = getattr(row, dec_attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if pf.is_invalid or (dec is not None and dec < 0):
                return [lgg_finding(rl, oper, row, f"Valor negativo o no numérico en {label}: {pf.raw}.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def _make_m1_struct_eval(pf_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, pf_attr)
            if not pf.is_no_data:
                return (), False
            ctx = _has_rock_struct_context(row, proj_idx)
            if ctx is None:
                return (), True
            if ctx:
                return [lgg_finding(rl, oper, row, f"{label} sin dato (-1) en roca con estructuras.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def eval_ab_gt_perf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.abertura_dec is None or row.abertura_dec < 0:
            return (), True
        if row.abertura_dec > (row.perf_dec * MILLI):
            return [lgg_finding(rl, oper, row, f"Abertura ({row.abertura_dec} mm) supera largo de corrida ({row.perf_dec * MILLI} mm).", valor_actual=row.abertura.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_ab_zero_with_esp(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.abertura_dec is None or row.abertura_dec < 0 or row.espesor_dec is None or row.espesor_dec < 0:
            return (), True
        if row.abertura_dec == Decimal("0") and row.espesor_dec > 0:
            return [lgg_finding(rl, oper, row, f"Abertura = 0.00 mm con espesor > 0 ({row.espesor_dec} mm).", valor_actual=row.abertura.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_ab_zero_with_rel(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        r1_bad = row.relleno1.is_empty or (not row.relleno1.is_no_data and row.rel1_canon is None)
        if r1_bad:
            return (), True
        if not row.rel1_is_mineral:
            return (), False
        ctx = _has_rock_struct_context(row, proj_idx)
        if ctx is None:
            return (), True
        if not ctx:
            return (), False
        if row.abertura_dec is None or row.abertura_dec < 0:
            return (), True
        if row.abertura_dec == Decimal("0"):
            return [lgg_finding(rl, oper, row, f"Abertura = 0.00 mm con relleno mineral '{row.rel1_canon}'.", valor_actual=row.abertura.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_esp_gt_ab(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        e1_valid_or_m1 = row.est1_valid_code or row.tipo_est1.is_no_data
        e2_valid_or_m1 = row.est2_valid_code or row.tipo_est2.is_no_data
        if (
            row.abertura_dec is None or row.abertura_dec < 0
            or row.espesor_dec is None or row.espesor_dec < 0
            or not e1_valid_or_m1 or not e2_valid_or_m1
        ):
            return (), True
        if (
            row.tipo_est1.value in EXCEPTED_THICK_STRUCTS
            or row.tipo_est2.value in EXCEPTED_THICK_STRUCTS
        ):
            return (), False
        if row.espesor_dec > row.abertura_dec:
            return [lgg_finding(rl, oper, row, f"Espesor de relleno ({row.espesor_dec} mm) supera abertura ({row.abertura_dec} mm).", valor_actual=row.espesor.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_esp_gt_perf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.espesor_dec is None or row.espesor_dec < 0:
            return (), True
        if row.espesor_dec > (row.perf_dec * MILLI):
            return [lgg_finding(rl, oper, row, f"Espesor ({row.espesor_dec} mm) supera largo de corrida ({row.perf_dec * MILLI} mm).", valor_actual=row.espesor.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_esp_zero_with_rel(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        r1_bad = row.relleno1.is_empty or (not row.relleno1.is_no_data and row.rel1_canon is None)
        if r1_bad:
            return (), True
        if not row.rel1_is_mineral:
            return (), False
        ctx = _has_rock_struct_context(row, proj_idx)
        if ctx is None:
            return (), True
        if not ctx:
            return (), False
        if row.espesor_dec is None or row.espesor_dec < 0:
            return (), True
        if row.espesor_dec == Decimal("0"):
            return [lgg_finding(rl, oper, row, f"Espesor = 0.00 mm con relleno mineral '{row.rel1_canon}'.", valor_actual=row.espesor.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_esp_partial_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        ab_ok = row.abertura.is_no_data or (row.abertura_dec is not None and row.abertura_dec >= 0)
        esp_ok = row.espesor.is_no_data or (row.espesor_dec is not None and row.espesor_dec >= 0)
        if not ab_ok or not esp_ok:
            return (), True
        if row.abertura.is_no_data and row.espesor_dec is not None and row.espesor_dec >= 0:
            return [lgg_finding(rl, oper, row, "Abertura = -1 mientras Espesor tiene dato numérico.", field_override="abertura", valor_actual=row.abertura.raw)], False
        if row.espesor.is_no_data and row.abertura_dec is not None and row.abertura_dec >= 0:
            return [lgg_finding(rl, oper, row, "Espesor = -1 mientras Abertura tiene dato numérico.", field_override="espesor", valor_actual=row.espesor.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §§23-25 rugosidad, jrc10, agua_obs ─────────────────────────────────────────

def eval_rug_dom(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rugosidad_num.is_empty or row.rugosidad_num.is_no_data:
            return (), False
        if not row.rugosidad_int.is_valid or int(row.rugosidad_int.value) not in pol.roughness:
            return [lgg_finding(rl, oper, row, f"Rugosidad debe ser entero 1..9 o -1 (actual: {row.rugosidad_num.raw}).", valor_actual=row.rugosidad_num.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_jrc_dom(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.jrc10.is_empty or row.jrc10.is_no_data:
            return (), False
        if row.jrc10.is_invalid or row.jrc10_dec is None or row.jrc10_dec < 0 or row.jrc10_dec > JRC_MAX:
            return [lgg_finding(rl, oper, row, f"JRC10 debe estar entre 0 y 20 o ser -1 (actual: {row.jrc10.raw}).", valor_actual=row.jrc10.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_jrc_rug_mismatch(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (
            not row.rugosidad_int.is_valid or int(row.rugosidad_int.value) not in pol.roughness
            or row.jrc10_dec is None or row.jrc10_dec < 0 or row.jrc10_dec > JRC_MAX
        ):
            return (), True
        rug = int(row.rugosidad_int.value)
        allowed = pol.rugosity_jrc10.get(rug, frozenset())
        if row.jrc10_int_val is None or row.jrc10_int_val not in allowed:
            return [lgg_finding(rl, oper, row, f"JRC10 ({row.jrc10.raw}) no corresponde a rugosidad {rug} (esperado: {sorted(allowed)}).", valor_actual=row.jrc10.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_jrc_partial_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        rug_ok = row.rugosidad_int.is_no_data or (
            row.rugosidad_int.is_valid and int(row.rugosidad_int.value) in pol.roughness
        )
        jrc_ok = row.jrc10.is_no_data or (
            row.jrc10_dec is not None and Decimal("0") <= row.jrc10_dec <= JRC_MAX
        )
        if not rug_ok or not jrc_ok:
            return (), True
        if row.rugosidad_int.is_no_data and not row.jrc10.is_no_data:
            return [lgg_finding(rl, oper, row, "Rugosidad = -1 mientras JRC10 tiene dato numérico.", field_override="rugosidad", valor_actual=row.rugosidad_num.raw)], False
        if row.jrc10.is_no_data and not row.rugosidad_int.is_no_data:
            return [lgg_finding(rl, oper, row, "JRC10 = -1 mientras Rugosidad tiene dato numérico.", field_override="jrc10", valor_actual=row.jrc10.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_agua_m1_rock(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.agua_obs.is_no_data:
            return (), False
        rock = _has_valid_rock_context(row, proj_idx)
        if rock is None:
            return (), True
        if rock:
            return [lgg_finding(rl, oper, row, "Presencia de agua sin dato (-1) en roca recuperada.", valor_actual=row.agua_obs.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §§26-29 turno, comentarios, geologo, campana ───────────────────────────────

def eval_turno_cat(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.has_turno_col or row.turno.is_empty:
            return (), False
        if row.turno.is_no_data or str(row.turno.value) not in pol.turno_excel:
            return [lgg_finding(rl, oper, row, f"Turno inválido '{row.turno.raw}' (esperado D, N, TD, TN o vacío).", valor_actual=row.turno.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_com_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.comentarios.is_no_data:
            return [lgg_finding(rl, oper, row, "Comentario registrado como -1 en lugar de texto o vacío.", valor_actual=row.comentarios.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_geo_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    max_len = int(policy.thresholds["max_geologist_len"])

    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.geologo.is_empty or row.geologo.is_no_data:
            return (), False
        val = str(row.geologo.value)
        if val.isdigit():
            return [lgg_finding(rl, oper, row, f"Geotécnico no puede ser puramente numérico ('{val}').", valor_actual=row.geologo.raw)], False
        if len(val) > max_len:
            return [lgg_finding(rl, oper, row, f"Geotécnico excede {max_len} caracteres ({len(val)}).", valor_actual=row.geologo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_camp_obl(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.campana_status in (FieldStatus.EMPTY, FieldStatus.NO_DATA):
            return [lgg_finding(rl, oper, row, "El campo obligatorio 'campana' está vacío o vale -1.", valor_actual=row.campana_raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_camp_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.campana_status == FieldStatus.INVALID:
            return [lgg_finding(rl, oper, row, f"Campaña inválida '{row.campana_raw}': se espera año válido (>= 2000).", valor_actual=row.campana_raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_camp_multi(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    _, rows = prepare_lgg_context(snap, policy)
    if len(rows) <= 1:
        return EvaluatorResult.valid()
    if any(r.campana_status != FieldStatus.VALID for r in rows):
        return EvaluatorResult.indeterminate(count=1)
    first_year = rows[0].campana_year
    findings = [
        lgg_finding(
            rule,
            op,
            r,
            f"Se registran múltiples campañas en el mismo taladro ({first_year} vs {r.campana_year}).",
            valor_actual=r.campana_raw,
        )
        for r in rows[1:]
        if r.campana_year != first_year
    ]
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


LGG_GEO_EVALUATORS: Dict[str, EvaluatorFn] = {
    "lgg.lito1.obl": _make_text_obl_eval("lito1", allow_m1=False),
    "lgg.lito1.cat": _make_lito_cat_eval(1),
    "lgg.lito1.other_proj": _make_lito_cat_eval(1, cross_project_only=True),
    "lgg.lito1.cov_under_rock": eval_lito1_cov_under_rock,
    "lgg.lito1.cov_rock_traits": eval_lito1_cov_rock_traits,
    "lgg.lito2.obl": _make_text_obl_eval("lito2", allow_m1=False),
    "lgg.lito2.cat": _make_lito_cat_eval(2),
    "lgg.lito2.other_proj": _make_lito_cat_eval(2, cross_project_only=True),
    "lgg.lito2.combo": _make_lito2_combo_eval(),
    "lgg.lito2.combo_other_proj": _make_lito2_combo_eval(cross_project_only=True),
    "lgg.lito3.obl": _make_text_obl_eval("lito3", allow_m1=False),
    "lgg.lito3.cat": _make_lito_cat_eval(3),
    "lgg.lito3.other_proj": _make_lito_cat_eval(3, cross_project_only=True),
    "lgg.lito3.combo": _make_lito3_combo_eval(),
    "lgg.lito3.combo_other_proj": _make_lito3_combo_eval(cross_project_only=True),
    "lgg.lito3.bed_intrusive": eval_lito3_bed_intrusive,
    "lgg.res.obl": _make_text_obl_eval("resistencia", allow_m1=True),
    "lgg.res.cat": _make_cat_or_m1_eval("resistencia", "resistencia_valid_code", "resistencia ISRM"),
    "lgg.res.m1_rock": eval_res_m1_rock,
    "lgg.res.intemp_alerta": _make_res_intemp_eval("ALERTA", "resistencia"),
    "lgg.res.intemp_adv": _make_res_intemp_eval("ADVERTENCIA", "intemperismo"),
    "lgg.est1.obl": _make_text_obl_eval("tipo_est1", allow_m1=True),
    "lgg.est1.cat": _make_cat_or_m1_eval("tipo_est1", "est1_valid_code", "Est. 1"),
    "lgg.est1.m1_rock": eval_est1_m1_rock,
    "lgg.est1.m1_frac": eval_est1_m1_frac,
    "lgg.est1.se_frac": eval_est1_se_frac,
    "lgg.est1.se_fn_m1": eval_est1_se_fn_m1,
    "lgg.est1.se_zero_rec": eval_est1_se_zero_rec,
    "lgg.est1.se_lrf": eval_est1_se_lrf,
    "lgg.est1.se_ab": eval_est1_se_ab,
    "lgg.est1.se_esp": eval_est1_se_esp,
    "lgg.est1.f10_no_lrf": eval_est1_f10_no_lrf,
    "lgg.est1.rf_no_lrf_fn": _make_rf_no_lrf_fn_eval("tipo_est1", "est1_valid_code"),
    "lgg.est2.obl": _make_text_obl_eval("tipo_est2", allow_m1=True),
    "lgg.est2.cat": _make_cat_or_m1_eval("tipo_est2", "est2_valid_code", "Est. 2"),
    "lgg.est2.se": eval_est2_se,
    "lgg.est2.with_est1_m1": eval_est2_with_est1_m1,
    "lgg.est2.with_est1_se": eval_est2_with_est1_se,
    "lgg.est2.dup": eval_est2_dup,
    "lgg.est2.rf_no_lrf_fn": _make_rf_no_lrf_fn_eval("tipo_est2", "est2_valid_code"),
    "lgg.intemp.obl": _make_text_obl_eval("intemperismo", allow_m1=True),
    "lgg.intemp.cat": _make_cat_or_m1_eval("intemperismo", "intemp_valid_code", "intemperismo ISRM"),
    "lgg.intemp.m1_rock": eval_intemp_m1_rock,
    "lgg.intemp.rs_rqd": eval_intemp_rs_rqd,
    "lgg.intemp.cwc_rs_se": eval_intemp_cwc_rs_se,
    "lgg.rel1.obl": _make_text_obl_eval("relleno1", allow_m1=True),
    "lgg.rel1.cat": eval_rel1_cat,
    "lgg.rel1.m1_struct": eval_rel1_m1_struct,
    "lgg.rel1.cwf_cwc_rs": eval_rel1_cwf_cwc_rs,
    "lgg.rel1.mineral_se": eval_rel1_mineral_se,
    "lgg.rel1.no_fill_esp": eval_rel1_no_fill_esp,
    "lgg.rel2.obl": _make_text_obl_eval("relleno2", allow_m1=True),
    "lgg.rel2.cat": eval_rel2_cat,
    "lgg.rel2.cwf": eval_rel2_cwf,
    "lgg.rel2.with_rel1_m1": eval_rel2_with_rel1_m1,
    "lgg.rel2.with_rel1_cwf": eval_rel2_with_rel1_cwf,
    "lgg.rel2.dup": eval_rel2_dup,
    "lgg.ab.obl": _make_text_obl_eval("abertura", allow_m1=True),
    "lgg.ab.neg": _make_neg_eval("abertura", "abertura_dec", "abertura"),
    "lgg.ab.m1_struct": _make_m1_struct_eval("abertura", "Abertura"),
    "lgg.ab.gt_perf": eval_ab_gt_perf,
    "lgg.ab.zero_with_esp": eval_ab_zero_with_esp,
    "lgg.ab.zero_with_rel": eval_ab_zero_with_rel,
    "lgg.esp.obl": _make_text_obl_eval("espesor", allow_m1=True),
    "lgg.esp.neg": _make_neg_eval("espesor", "espesor_dec", "espesor"),
    "lgg.esp.m1_struct": _make_m1_struct_eval("espesor", "Espesor"),
    "lgg.esp.gt_ab": eval_esp_gt_ab,
    "lgg.esp.gt_perf": eval_esp_gt_perf,
    "lgg.esp.zero_with_rel": eval_esp_zero_with_rel,
    "lgg.esp.partial_m1": eval_esp_partial_m1,
    "lgg.rug.obl": _make_text_obl_eval("rugosidad_num", allow_m1=True),
    "lgg.rug.dom": eval_rug_dom,
    "lgg.rug.m1_struct": _make_m1_struct_eval("rugosidad_num", "Rugosidad"),
    "lgg.jrc.obl": _make_text_obl_eval("jrc10", allow_m1=True),
    "lgg.jrc.dom": eval_jrc_dom,
    "lgg.jrc.m1_struct": _make_m1_struct_eval("jrc10", "JRC10"),
    "lgg.jrc.rug_mismatch": eval_jrc_rug_mismatch,
    "lgg.jrc.partial_m1": eval_jrc_partial_m1,
    "lgg.agua.obl": _make_text_obl_eval("agua_obs", allow_m1=True),
    "lgg.agua.cat": _make_cat_or_m1_eval("agua_obs", "agua_valid_code", "agua subterránea"),
    "lgg.agua.m1_rock": eval_agua_m1_rock,
    "lgg.turno.cat": eval_turno_cat,
    "lgg.com.m1": eval_com_m1,
    "lgg.geo.obl": _make_text_obl_eval("geologo", allow_m1=False),
    "lgg.geo.lim": eval_geo_lim,
    "lgg.camp.obl": eval_camp_obl,
    "lgg.camp.lim": eval_camp_lim,
    "lgg.camp.multi": eval_camp_multi,
}
