"""SSOT evaluators for EST Sections 5-8 and 13-24: lithology, structure, wall condition, and metadata."""
from __future__ import annotations

from decimal import Decimal
from typing import Dict

from app.validation.contracts import Operation, PreparedField, RuleSpec, ValidationSnapshot
from app.validation.engine import EvaluatorFn, EvaluatorResult
from app.validation.evaluators.est_common import (
    CWC_RS,
    EXCEPTED_THICK_STRUCTS,
    MAX_JRC,
    MILLI,
    ROCK_COV_STRUCTS,
    STRENGTH_RANK,
    EstContext,
    EstPreparedRow,
    est_finding,
    evaluate_est_rows,
    is_pure_number_text,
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
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            pf: PreparedField = getattr(row, attr)
            if pf.is_empty or (not allow_m1 and pf.is_no_data):
                msg = (
                    f"El campo '{rl.field}' no admite -1."
                    if pf.is_no_data
                    else f"El campo obligatorio '{rl.field}' está vacío."
                )
                return [est_finding(rl, oper, row, msg, valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def _make_cat_or_m1_eval(pf_attr: str, valid_flag_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            pf: PreparedField = getattr(row, pf_attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if not getattr(row, valid_flag_attr):
                return [est_finding(rl, oper, row, f"Código inválido en {label}: '{pf.raw}'.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def _rock_ctx(row: EstPreparedRow, proj_idx: ProjectLithologyIndex | None) -> bool | None:
    if proj_idx is None or not row.lito1.is_valid or row.lito1.value not in proj_idx.lito1_set:
        return None
    return not row.is_coverage


def _rock_non_se_ctx(row: EstPreparedRow, proj_idx: ProjectLithologyIndex | None) -> bool | None:
    rock = _rock_ctx(row, proj_idx)
    if rock is None:
        return None
    if not rock:
        return False
    if row.tipo_estructura.is_empty or (not row.struct_valid_code and not row.tipo_estructura.is_no_data):
        return None
    if row.tipo_estructura.value == "SE":
        return False
    return True


def _make_m1_rock_eval(pf_attr: str, label: str, *, require_non_se: bool) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            pf: PreparedField = getattr(row, pf_attr)
            if not pf.is_no_data:
                return (), False
            flag = _rock_non_se_ctx(row, ctx.proj_idx) if require_non_se else _rock_ctx(row, ctx.proj_idx)
            if flag is None:
                return (), True
            if flag:
                return [est_finding(rl, oper, row, f"{label} sin dato (-1) en roca.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def _make_neg_eval(pf_attr: str, dec_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            pf: PreparedField = getattr(row, pf_attr)
            dec = getattr(row, dec_attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if pf.is_invalid or (dec is not None and dec < 0):
                return [est_finding(rl, oper, row, f"Valor negativo o no numérico en {label}: {pf.raw}.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


# ── §§5-7 lito1..3 ────────────────────────────────────────────────────────────

def _make_lito_cat_eval(level: int, *, cross_project_only: bool = False) -> EvaluatorFn:
    attr = f"lito{level}"
    set_attr = f"lito{level}_set"

    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            pf: PreparedField = getattr(row, attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if ctx.proj_idx is None:
                return (), True
            if pf.value not in getattr(ctx.proj_idx, set_attr):
                other = find_other_project_with_lito(pol, ctx.proj_idx.key, level, pf.value)
                if cross_project_only:
                    if other is not None:
                        return [est_finding(rl, oper, row, f"'{pf.value}' en {attr.upper()} no pertenece a {ctx.proj_idx.label} (pertenece a {other.label}).", valor_actual=pf.raw)], False
                    return (), False
                if other is None:
                    return [est_finding(rl, oper, row, f"'{pf.value}' no existe en {attr.upper()} del catálogo {ctx.proj_idx.label}.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def eval_lito1_cov_rock_traits(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if ctx.proj_idx is None or not row.lito1.is_valid or row.lito1.value not in ctx.proj_idx.lito1_set:
            return (), True
        if not row.is_coverage:
            return (), False
        has_trait = (
            (row.weathering_valid_code and row.weathering.value == "UWF")
            or (row.dureza_valid_code and row.dureza_pared.value in {"R5", "R6"})
            or (row.struct_valid_code and row.tipo_estructura.value in ROCK_COV_STRUCTS)
        )
        if has_trait:
            return [est_finding(rl, oper, row, f"Cobertura ({row.lito1.value}) con rasgos de roca firme (UWF, R5/R6 o VN/BED/SZ).", valor_actual=row.lito1.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_lito1_diff_lgg(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if (
            row.matched_lgg is None
            or ctx.proj_idx is None
            or not row.lito1.is_valid
            or row.lito1.value not in ctx.proj_idx.lito1_set
            or row.matched_lgg.lito1 not in ctx.proj_idx.lito1_set
            or not row.struct_valid_code
        ):
            return (), True
        if row.tipo_estructura.value in {"CON", "VN"}:
            return (), False
        est_l1 = str(row.lito1.value)
        lgg_l1 = row.matched_lgg.lito1
        if est_l1 != lgg_l1:
            return [est_finding(rl, oper, row, f"Lito 1 EST ({est_l1}) difiere de corrida LGG ({lgg_l1}).", valor_actual=row.lito1.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def _make_lito2_combo_eval(*, cross_project_only: bool = False) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            if (
                ctx.proj_idx is None
                or not row.lito1.is_valid or row.lito1.value not in ctx.proj_idx.lito1_set
                or not row.lito2.is_valid or row.lito2.value not in ctx.proj_idx.lito2_set
            ):
                return (), True
            l1, l2 = str(row.lito1.value), str(row.lito2.value)
            if (l1, l2) not in ctx.proj_idx.pairs_l1_l2:
                other = find_other_project_with_l1_l2(pol, ctx.proj_idx.key, l1, l2)
                if cross_project_only:
                    if other is not None:
                        return [est_finding(rl, oper, row, f"Combinación Lito 1/Lito 2 '{l1}/{l2}' no pertenece a {ctx.proj_idx.label} (pertenece a {other.label}).", valor_actual=row.lito2.raw)], False
                    return (), False
                if other is None:
                    return [est_finding(rl, oper, row, f"Combinación Lito 1/Lito 2 '{l1}/{l2}' inválida en {ctx.proj_idx.label}.", valor_actual=row.lito2.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def _make_lito3_combo_eval(*, cross_project_only: bool = False) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            if (
                ctx.proj_idx is None
                or not row.lito1.is_valid or not row.lito2.is_valid or not row.lito3.is_valid
                or (str(row.lito1.value), str(row.lito2.value)) not in ctx.proj_idx.pairs_l1_l2
                or row.lito3.value not in ctx.proj_idx.lito3_set
            ):
                return (), True
            if row.lito_combo is None:
                l1, l2, l3 = str(row.lito1.value), str(row.lito2.value), str(row.lito3.value)
                other = find_other_project_with_triple(pol, ctx.proj_idx.key, l1, l2, l3)
                if cross_project_only:
                    if other is not None:
                        return [est_finding(rl, oper, row, f"Combinación '{l1}/{l2}/{l3}' no pertenece a {ctx.proj_idx.label} (pertenece a {other.label}).", valor_actual=row.lito3.raw)], False
                    return (), False
                if other is None:
                    return [est_finding(rl, oper, row, f"Combinación '{l1}/{l2}/{l3}' inválida en {ctx.proj_idx.label}.", valor_actual=row.lito3.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def eval_lito3_bed_intrusive(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.lito_combo is None or not row.struct_valid_code:
            return (), True
        if row.lito_combo.get("grupo") == "INTRUSIVOS" and row.tipo_estructura.value == "BED":
            return [est_finding(rl, oper, row, "Estratificación 'BED' no es coherente con rocas intrusivas.", field_override="tipo_estructura", valor_actual=row.tipo_estructura.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


# ── §8 tipo_estructura ────────────────────────────────────────────────────────

def eval_struct_se_angles(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.struct_valid_code:
            return (), True
        if row.tipo_estructura.value != "SE":
            return (), False
        findings = []
        indet = False
        for col, dec, pf in (
            ("alfa", row.alfa_dec, row.alfa),
            ("beta", row.beta_dec, row.beta),
            ("dip", row.dip_dec, row.dip),
            ("azimuth", row.azimuth_dec, row.azimuth),
        ):
            if pf.is_empty or pf.is_no_data:
                continue
            if pf.is_invalid or dec is None or dec < 0:
                indet = True
                continue
            findings.append(
                est_finding(rl, oper, row, f"Ángulo '{col}' ({dec}°) registrado con Tipo Estructura = SE.", field_override=col, valor_actual=pf.raw)
            )
        return findings, indet
    return evaluate_est_rows(snap, rule, policy, op, check)


# ── §§13-15 forma, rugosidad, jrc10 ───────────────────────────────────────────

def eval_forma_dom(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.forma_num.is_empty or row.forma_num.is_no_data:
            return (), False
        if not row.forma_valid_code:
            return [est_finding(rl, oper, row, f"Forma debe ser entero 1..6 o -1 (actual: {row.forma_num.raw}).", valor_actual=row.forma_num.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_forma_rug_mismatch(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.rug_valid_code or not row.forma_valid_code:
            return (), True
        rug = int(row.rugosidad_int.value)
        forma = int(row.forma_int.value)
        allowed = pol.rugosity_forma.get(rug, frozenset())
        if forma not in allowed:
            return [est_finding(rl, oper, row, f"Forma ({forma}) no corresponde a rugosidad {rug} (esperado: {sorted(allowed)}).", valor_actual=row.forma_num.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_forma_partial_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        forma_ok = row.forma_num.is_no_data or row.forma_valid_code
        rug_ok = row.rugosidad_num.is_no_data or row.rug_valid_code
        if not forma_ok or not rug_ok:
            return (), True
        if row.forma_num.is_no_data and row.rug_valid_code:
            return [est_finding(rl, oper, row, "Forma = -1 mientras Rugosidad tiene valor válido.", field_override="forma", valor_actual=row.forma_num.raw)], False
        if row.rugosidad_num.is_no_data and row.forma_valid_code:
            return [est_finding(rl, oper, row, "Rugosidad = -1 mientras Forma tiene valor válido.", field_override="rugosidad", valor_actual=row.rugosidad_num.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rug_dom(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.rugosidad_num.is_empty or row.rugosidad_num.is_no_data:
            return (), False
        if not row.rug_valid_code:
            return [est_finding(rl, oper, row, f"Rugosidad debe ser entero 1..9 o -1 (actual: {row.rugosidad_num.raw}).", valor_actual=row.rugosidad_num.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_jrc_dom(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.jrc10.is_empty or row.jrc10.is_no_data:
            return (), False
        if row.jrc10.is_invalid or not row.jrc_valid_range:
            return [est_finding(rl, oper, row, f"JRC10 debe estar entre 0 y 20 o ser -1 (actual: {row.jrc10.raw}).", valor_actual=row.jrc10.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_jrc_rug_mismatch(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.rug_valid_code or not row.jrc_valid_range:
            return (), True
        rug = int(row.rugosidad_int.value)
        allowed = pol.rugosity_jrc10.get(rug, frozenset())
        if row.jrc10_int_val is None or row.jrc10_int_val not in allowed:
            return [est_finding(rl, oper, row, f"JRC10 ({row.jrc10.raw}) no corresponde a rugosidad {rug} (esperado: {sorted(allowed)}).", valor_actual=row.jrc10.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_jrc_partial_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        rug_ok = row.rugosidad_num.is_no_data or row.rug_valid_code
        jrc_ok = row.jrc10.is_no_data or row.jrc_valid_range
        if not rug_ok or not jrc_ok:
            return (), True
        if row.rugosidad_num.is_no_data and row.jrc_valid_range:
            return [est_finding(rl, oper, row, "Rugosidad = -1 mientras JRC10 tiene dato numérico.", field_override="rugosidad", valor_actual=row.rugosidad_num.raw)], False
        if row.jrc10.is_no_data and row.rug_valid_code:
            return [est_finding(rl, oper, row, "JRC10 = -1 mientras Rugosidad tiene dato numérico.", field_override="jrc10", valor_actual=row.jrc10.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


# ── §16 abertura & §18 espesor ────────────────────────────────────────────────

def _make_gt_perf_eval(dec_attr: str, pf_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            dec = getattr(row, dec_attr)
            pf: PreparedField = getattr(row, pf_attr)
            if not row.valid_interval or dec is None or dec < 0:
                return (), True
            if dec > (row.perf_dec * MILLI):
                return [est_finding(rl, oper, row, f"{label} ({dec} mm) supera largo de corrida ({row.perf_dec * MILLI} mm).", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def _make_se_pos_eval(dec_attr: str, pf_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            dec = getattr(row, dec_attr)
            pf: PreparedField = getattr(row, pf_attr)
            if not row.struct_valid_code:
                return (), True
            if row.tipo_estructura.value != "SE":
                return (), False
            if dec is None or dec < 0:
                return (), True
            if dec > 0:
                return [est_finding(rl, oper, row, f"{label} ({dec} mm) > 0 con Tipo Estructura = SE.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def eval_ab_zero_with_esp(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.abertura_dec is None or row.abertura_dec < 0 or row.espesor_dec is None or row.espesor_dec < 0:
            return (), True
        if row.abertura_dec == Decimal("0") and row.espesor_dec > 0:
            return [est_finding(rl, oper, row, f"Abertura = 0.00 mm con espesor > 0 ({row.espesor_dec} mm).", valor_actual=row.abertura.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def _make_zero_with_mineral_eval(dec_attr: str, pf_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            r1_bad = row.relleno1.is_empty or (not row.relleno1.is_no_data and row.rel1_canon is None)
            if not row.struct_valid_code and not row.tipo_estructura.is_no_data:
                return (), True
            if row.tipo_estructura.value == "SE":
                return (), False
            if r1_bad:
                return (), True
            if not row.rel1_is_mineral:
                return (), False
            dec = getattr(row, dec_attr)
            pf: PreparedField = getattr(row, pf_attr)
            if dec is None or dec < 0:
                return (), True
            if dec == Decimal("0"):
                return [est_finding(rl, oper, row, f"{label} = 0.00 mm con relleno mineral '{row.rel1_canon}'.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def eval_esp_gt_ab(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if (
            row.abertura_dec is None or row.abertura_dec < 0
            or row.espesor_dec is None or row.espesor_dec < 0
            or not row.struct_valid_code
        ):
            return (), True
        if row.tipo_estructura.value in EXCEPTED_THICK_STRUCTS:
            return (), False
        if row.espesor_dec > row.abertura_dec:
            return [est_finding(rl, oper, row, f"Espesor ({row.espesor_dec} mm) supera abertura ({row.abertura_dec} mm).", valor_actual=row.espesor.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_esp_partial_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        ab_ok = row.abertura.is_no_data or (row.abertura_dec is not None and row.abertura_dec >= 0)
        esp_ok = row.espesor.is_no_data or (row.espesor_dec is not None and row.espesor_dec >= 0)
        if not ab_ok or not esp_ok:
            return (), True
        if row.abertura.is_no_data and row.espesor_dec is not None and row.espesor_dec >= 0:
            return [est_finding(rl, oper, row, "Abertura = -1 mientras Espesor tiene dato numérico.", field_override="abertura", valor_actual=row.abertura.raw)], False
        if row.espesor.is_no_data and row.abertura_dec is not None and row.abertura_dec >= 0:
            return [est_finding(rl, oper, row, "Espesor = -1 mientras Abertura tiene dato numérico.", field_override="espesor", valor_actual=row.espesor.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


# ── §17 weathering & §§19-20 relleno1..2 & §21 dureza_pared ───────────────────

def eval_wth_cwc_rs_se(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.struct_valid_code:
            return (), True
        if row.tipo_estructura.value != "SE":
            return (), False
        if not row.weathering_valid_code:
            return (), True
        if row.weathering.value in CWC_RS:
            return [est_finding(rl, oper, row, f"Weathering '{row.weathering.value}' incompatible con Tipo Estructura = SE.", valor_actual=row.weathering.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rel1_cat(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.relleno1.is_empty or row.relleno1.is_no_data:
            return (), False
        if row.rel1_canon is None:
            return [est_finding(rl, oper, row, f"Código inválido en Relleno 1: '{row.relleno1.raw}'.", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rel1_cwf_cwc_rs(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.weathering_valid_code or (not row.relleno1.is_no_data and row.rel1_canon is None):
            return (), True
        if row.rel1_canon == pol.filling_clean and row.weathering.value in CWC_RS:
            return [est_finding(rl, oper, row, f"Relleno 'cwf' incompatible con weathering '{row.weathering.value}'.", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rel1_mineral_se(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.struct_valid_code:
            return (), True
        if row.tipo_estructura.value != "SE":
            return (), False
        if row.rel1_is_mineral:
            return [est_finding(rl, oper, row, f"Relleno mineral '{row.rel1_canon}' registrado con Tipo Estructura = SE.", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rel1_no_fill_esp(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.espesor_dec is None or row.espesor_dec < 0:
            return (), True
        if row.espesor_dec > 0 and (row.rel1_canon == pol.filling_clean or row.relleno1.is_no_data):
            return [est_finding(rl, oper, row, f"Relleno 1 = '{row.relleno1.raw}' incompatible con espesor > 0 ({row.espesor_dec} mm).", valor_actual=row.relleno1.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rel2_cat(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.relleno2.is_empty or row.relleno2.is_no_data:
            return (), False
        if row.rel2_canon is None:
            return [est_finding(rl, oper, row, f"Código inválido en Relleno 2: '{row.relleno2.raw}'.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rel2_cwf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.rel2_canon == pol.filling_clean:
            return [est_finding(rl, oper, row, "El código 'cwf' no está permitido en Relleno 2.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rel2_with_rel1_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.relleno1.is_empty or (not row.relleno1.is_no_data and row.rel1_canon is None):
            return (), True
        if (row.relleno1.is_no_data or row.rel1_canon == pol.filling_clean) and row.rel2_is_mineral:
            return [est_finding(rl, oper, row, f"Relleno 2 mineral ('{row.rel2_canon}') con Relleno 1 = '{row.relleno1.raw}'.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_rel2_dup(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        r1_bad = row.relleno1.is_empty or (not row.relleno1.is_no_data and row.rel1_canon is None)
        r2_bad = row.relleno2.is_empty or (not row.relleno2.is_no_data and row.rel2_canon is None)
        if r1_bad or r2_bad:
            return (), True
        if not row.rel1_is_mineral or not row.rel2_is_mineral:
            return (), False
        if row.rel1_canon == row.rel2_canon:
            return [est_finding(rl, oper, row, f"Relleno 2 ('{row.rel2_canon}') duplica a Relleno 1.", valor_actual=row.relleno2.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def _make_dur_wth_eval(target_status: str, error_col: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            if not row.dureza_valid_code or not row.weathering_valid_code:
                return (), True
            d_code = str(row.dureza_pared.value)
            w_code = str(row.weathering.value)
            status = pol.resistance_weathering.get((d_code, w_code), "OK")
            if status == target_status:
                raw_val = row.dureza_pared.raw if error_col == "dureza_pared" else row.weathering.raw
                return [est_finding(rl, oper, row, f"Dureza ({d_code}) vs weathering ({w_code}) incompatible.", field_override=error_col, valor_actual=raw_val)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def _make_dur_gt_lgg_res_eval(min_diff: int, max_diff: Optional[int] = None) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            if row.matched_lgg is None or not row.matched_lgg.res_valid or not row.dureza_valid_code:
                return (), True
            d_rank = STRENGTH_RANK.get(str(row.dureza_pared.value))
            l_rank = STRENGTH_RANK.get(row.matched_lgg.resistencia)
            if d_rank is None or l_rank is None:
                return (), True
            diff = d_rank - l_rank
            if diff >= min_diff and (max_diff is None or diff <= max_diff):
                return [est_finding(rl, oper, row, f"Dureza de pared ({row.dureza_pared.value}) supera en +{diff} rangos a resistencia LGG ({row.matched_lgg.resistencia}).", valor_actual=row.dureza_pared.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


# ── §§23-24 geotecnico & comentario ───────────────────────────────────────────

def eval_geo_len(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    max_len = int(policy.thresholds["max_geologist_len"])

    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.geotecnico.is_empty or row.geotecnico.is_no_data:
            return (), False
        val = str(row.geotecnico.value)
        if len(val) > max_len:
            return [est_finding(rl, oper, row, f"Geotécnico excede {max_len} caracteres ({len(val)}).", valor_actual=row.geotecnico.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_geo_num(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.geotecnico.is_empty or row.geotecnico.is_no_data:
            return (), False
        val = str(row.geotecnico.value)
        if is_pure_number_text(val):
            return [est_finding(rl, oper, row, f"Geotécnico no puede ser puramente numérico ('{val}').", valor_actual=row.geotecnico.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_com_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.comentario.is_no_data:
            return [est_finding(rl, oper, row, "Comentario registrado como -1 en lugar de texto o vacío.", valor_actual=row.comentario.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


EST_GEO_EVALUATORS: Dict[str, EvaluatorFn] = {
    "est.lito1.obl": _make_text_obl_eval("lito1", allow_m1=False),
    "est.lito1.cat": _make_lito_cat_eval(1),
    "est.lito1.other_proj": _make_lito_cat_eval(1, cross_project_only=True),
    "est.lito1.cov_rock_traits": eval_lito1_cov_rock_traits,
    "est.lito1.diff_lgg": eval_lito1_diff_lgg,
    "est.lito2.obl": _make_text_obl_eval("lito2", allow_m1=False),
    "est.lito2.cat": _make_lito_cat_eval(2),
    "est.lito2.other_proj": _make_lito_cat_eval(2, cross_project_only=True),
    "est.lito2.combo": _make_lito2_combo_eval(),
    "est.lito2.combo_other_proj": _make_lito2_combo_eval(cross_project_only=True),
    "est.lito3.obl": _make_text_obl_eval("lito3", allow_m1=False),
    "est.lito3.cat": _make_lito_cat_eval(3),
    "est.lito3.other_proj": _make_lito_cat_eval(3, cross_project_only=True),
    "est.lito3.combo": _make_lito3_combo_eval(),
    "est.lito3.combo_other_proj": _make_lito3_combo_eval(cross_project_only=True),
    "est.lito3.bed_intrusive": eval_lito3_bed_intrusive,
    "est.struct.obl": _make_text_obl_eval("tipo_estructura", allow_m1=True),
    "est.struct.cat": _make_cat_or_m1_eval("tipo_estructura", "struct_valid_code", "Tipo Estructura"),
    "est.struct.m1_rock": _make_m1_rock_eval("tipo_estructura", "Tipo Estructura", require_non_se=False),
    "est.struct.se_angles": eval_struct_se_angles,
    "est.forma.obl": _make_text_obl_eval("forma_num", allow_m1=True),
    "est.forma.dom": eval_forma_dom,
    "est.forma.m1_struct": _make_m1_rock_eval("forma_num", "Forma", require_non_se=True),
    "est.forma.rug_mismatch": eval_forma_rug_mismatch,
    "est.forma.partial_m1": eval_forma_partial_m1,
    "est.rug.obl": _make_text_obl_eval("rugosidad_num", allow_m1=True),
    "est.rug.dom": eval_rug_dom,
    "est.rug.m1_struct": _make_m1_rock_eval("rugosidad_num", "Rugosidad", require_non_se=True),
    "est.jrc.obl": _make_text_obl_eval("jrc10", allow_m1=True),
    "est.jrc.dom": eval_jrc_dom,
    "est.jrc.m1_struct": _make_m1_rock_eval("jrc10", "JRC10", require_non_se=True),
    "est.jrc.rug_mismatch": eval_jrc_rug_mismatch,
    "est.jrc.partial_m1": eval_jrc_partial_m1,
    "est.ab.obl": _make_text_obl_eval("abertura", allow_m1=True),
    "est.ab.neg": _make_neg_eval("abertura", "abertura_dec", "abertura"),
    "est.ab.m1_struct": _make_m1_rock_eval("abertura", "Abertura", require_non_se=True),
    "est.ab.gt_perf": _make_gt_perf_eval("abertura_dec", "abertura", "Abertura"),
    "est.ab.se_pos": _make_se_pos_eval("abertura_dec", "abertura", "Abertura"),
    "est.ab.zero_with_esp": eval_ab_zero_with_esp,
    "est.ab.zero_with_rel": _make_zero_with_mineral_eval("abertura_dec", "abertura", "Abertura"),
    "est.wth.obl": _make_text_obl_eval("weathering", allow_m1=True),
    "est.wth.cat": _make_cat_or_m1_eval("weathering", "weathering_valid_code", "weathering ISRM"),
    "est.wth.m1_rock": _make_m1_rock_eval("weathering", "Weathering", require_non_se=False),
    "est.wth.cwc_rs_se": eval_wth_cwc_rs_se,
    "est.esp.obl": _make_text_obl_eval("espesor", allow_m1=True),
    "est.esp.neg": _make_neg_eval("espesor", "espesor_dec", "espesor"),
    "est.esp.m1_struct": _make_m1_rock_eval("espesor", "Espesor", require_non_se=True),
    "est.esp.gt_ab": eval_esp_gt_ab,
    "est.esp.se_pos": _make_se_pos_eval("espesor_dec", "espesor", "Espesor"),
    "est.esp.zero_with_rel": _make_zero_with_mineral_eval("espesor_dec", "espesor", "Espesor"),
    "est.esp.partial_m1": eval_esp_partial_m1,
    "est.esp.gt_perf": _make_gt_perf_eval("espesor_dec", "espesor", "Espesor"),
    "est.rel1.obl": _make_text_obl_eval("relleno1", allow_m1=True),
    "est.rel1.cat": eval_rel1_cat,
    "est.rel1.m1_struct": _make_m1_rock_eval("relleno1", "Relleno 1", require_non_se=True),
    "est.rel1.cwf_cwc_rs": eval_rel1_cwf_cwc_rs,
    "est.rel1.mineral_se": eval_rel1_mineral_se,
    "est.rel1.no_fill_esp": eval_rel1_no_fill_esp,
    "est.rel2.obl": _make_text_obl_eval("relleno2", allow_m1=True),
    "est.rel2.cat": eval_rel2_cat,
    "est.rel2.cwf": eval_rel2_cwf,
    "est.rel2.with_rel1_m1": eval_rel2_with_rel1_m1,
    "est.rel2.dup": eval_rel2_dup,
    "est.dur.obl": _make_text_obl_eval("dureza_pared", allow_m1=True),
    "est.dur.cat": _make_cat_or_m1_eval("dureza_pared", "dureza_valid_code", "dureza de pared ISRM"),
    "est.dur.m1_rock": _make_m1_rock_eval("dureza_pared", "Dureza de pared", require_non_se=False),
    "est.dur.wth_alerta": _make_dur_wth_eval("ALERTA", "dureza_pared"),
    "est.dur.wth_adv": _make_dur_wth_eval("ADVERTENCIA", "weathering"),
    "est.dur.gt_lgg_res_2": _make_dur_gt_lgg_res_eval(2, 2),
    "est.dur.gt_lgg_res_3": _make_dur_gt_lgg_res_eval(3, None),
    "est.agua.obl": _make_text_obl_eval("agua", allow_m1=True),
    "est.agua.cat": _make_cat_or_m1_eval("agua", "agua_valid_code", "agua subterránea"),
    "est.agua.m1_rock": _make_m1_rock_eval("agua", "Presencia de agua", require_non_se=False),
    "est.geo.obl": _make_text_obl_eval("geotecnico", allow_m1=False),
    "est.geo.len": eval_geo_len,
    "est.geo.num": eval_geo_num,
    "est.com.m1": eval_com_m1,
}
