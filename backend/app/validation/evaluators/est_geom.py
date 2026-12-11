"""SSOT evaluators for EST Sections 1-4, 9-12, and 25: intervals, LGG correspondence, depth, angles, and campaign."""
from __future__ import annotations

from decimal import Decimal
from typing import Dict

from app.validation.contracts import FieldStatus, Operation, PreparedField, RuleSpec, ValidationSnapshot
from app.validation.engine import EvaluatorFn, EvaluatorResult
from app.validation.evaluators.est_common import (
    DISCRETE_ANGLE_STRUCTS,
    MAX_ALFA,
    MAX_BETA,
    EstContext,
    EstPreparedRow,
    est_finding,
    evaluate_est_rows,
    prepare_est_context,
)
from app.validation.policy import PolicyCatalogs
from app.validation.rounding import round_half_up


def _make_obl_eval(attr: str, allow_m1: bool) -> EvaluatorFn:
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


def _make_neg_eval(attr: str, dec_attr: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            pf: PreparedField = getattr(row, attr)
            dec = getattr(row, dec_attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if pf.is_invalid or (dec is not None and dec < Decimal("0")):
                return [est_finding(rl, oper, row, f"Valor inválido o negativo en '{rl.field}': {pf.raw}.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


# ── §1 taladro & §2 de & §3 a ─────────────────────────────────────────────────

def eval_taladro_no_lgg(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.taladro_norm:
            return (), True
        if not ctx.lgg_by_taladro.get(row.taladro_norm):
            return [est_finding(rl, oper, row, f"No existen corridas en LGG para el taladro '{row.taladro.value}'.", valor_actual=row.taladro.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def _needs_non_exact_check(row: EstPreparedRow, ctx: EstContext) -> bool:
    if not row.taladro_norm or not row.valid_interval:
        return False
    if not ctx.lgg_by_taladro.get(row.taladro_norm):
        return False
    return row.matched_lgg is None


def eval_de_cross_runs(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.taladro_norm or not ctx.lgg_by_taladro.get(row.taladro_norm) or not row.valid_interval:
            return (), True
        if _needs_non_exact_check(row, ctx) and len(row.overlap_lgg) >= 2:
            return [est_finding(rl, oper, row, f"Tramo [{row.de_dec}, {row.a_dec}] cruza {len(row.overlap_lgg)} corridas de LGG.", valor_actual=row.de.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_de_interp_run(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.taladro_norm or not ctx.lgg_by_taladro.get(row.taladro_norm) or not row.valid_interval:
            return (), True
        if _needs_non_exact_check(row, ctx) and len(row.overlap_lgg) == 1:
            ref = row.overlap_lgg[0]
            if ref.de_dec <= row.de_dec and row.a_dec <= ref.a_dec:
                return [est_finding(rl, oper, row, f"Tramo [{row.de_dec}, {row.a_dec}] interpolado dentro de corrida LGG [{ref.de_dec}, {ref.a_dec}].", valor_actual=row.de.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_de_offset_run(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.taladro_norm or not ctx.lgg_by_taladro.get(row.taladro_norm) or not row.valid_interval:
            return (), True
        if _needs_non_exact_check(row, ctx) and len(row.overlap_lgg) == 1:
            ref = row.overlap_lgg[0]
            if row.de_dec < ref.de_dec or row.a_dec > ref.a_dec:
                return [est_finding(rl, oper, row, f"Tramo [{row.de_dec}, {row.a_dec}] desfasado respecto a corrida LGG [{ref.de_dec}, {ref.a_dec}].", valor_actual=row.de.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_de_missing_run(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.taladro_norm or not ctx.lgg_by_taladro.get(row.taladro_norm) or not row.valid_interval:
            return (), True
        if _needs_non_exact_check(row, ctx) and len(row.overlap_lgg) == 0:
            return [est_finding(rl, oper, row, f"Tramo [{row.de_dec}, {row.a_dec}] no coincide con ninguna corrida declarada en LGG.", valor_actual=row.de.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_a_le_de(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.de_dec is None or row.de_dec < 0 or row.a_dec is None or row.a_dec < 0:
            return (), True
        if row.a_dec <= row.de_dec:
            return [est_finding(rl, oper, row, f"A ({row.a_dec} m) debe ser mayor que De ({row.de_dec} m).", valor_actual=row.a.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


# ── §4 profundidad ────────────────────────────────────────────────────────────

def eval_prof_m1_rock(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.profundidad.is_no_data:
            return (), False
        if (
            ctx.proj_idx is None
            or not row.lito1.is_valid
            or row.lito1.value not in ctx.proj_idx.lito1_set
            or (not row.struct_valid_code and not row.tipo_estructura.is_no_data)
        ):
            return (), True
        if row.tipo_estructura.value != "SE" and row.lito1.value not in {"OVD", "QT"}:
            return [est_finding(rl, oper, row, "Profundidad = -1 solo permitida en SE o cobertura OVD/QT.", valor_actual=row.profundidad.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_prof_out_interval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.valid_interval or row.prof_dec is None or row.prof_dec < 0:
            return (), True
        if row.prof_dec < row.de_dec or row.prof_dec > row.a_dec:
            return [est_finding(rl, oper, row, f"Profundidad ({row.prof_dec} m) fuera de [{row.de_dec}, {row.a_dec}].", valor_actual=row.profundidad.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_prof_gt_eoh_lgg(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        max_a = ctx.lgg_max_a.get(row.taladro_norm)
        if not row.taladro_norm or max_a is None or max_a <= 0 or row.prof_dec is None or row.prof_dec < 0:
            return (), True
        if row.prof_dec > max_a:
            return [est_finding(rl, oper, row, f"Profundidad ({row.prof_dec} m) excede EOH de LGG ({max_a} m).", valor_actual=row.profundidad.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_prof_orphan_lgg(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        runs = ctx.lgg_by_taladro.get(row.taladro_norm)
        max_a = ctx.lgg_max_a.get(row.taladro_norm)
        if not row.taladro_norm or not runs or max_a is None or row.prof_dec is None or row.prof_dec < 0 or row.prof_dec > max_a:
            return (), True
        contained = any(r.de_dec <= row.prof_dec <= r.a_dec for r in runs)
        if not contained:
            return [est_finding(rl, oper, row, f"Profundidad ({row.prof_dec} m) huérfana dentro de hueco en corridas LGG.", valor_actual=row.profundidad.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_prof_dup(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    ctx = prepare_est_context(snap, policy)
    if not ctx.rows:
        return EvaluatorResult.valid()
    seen = set()
    findings = []
    indet = 0
    for row in ctx.rows:
        if (
            not row.taladro_norm
            or row.prof_dec is None or row.prof_dec < 0
            or not row.struct_valid_code
            or not row.alfa_valid_range
            or not row.beta_valid_range
        ):
            indet += 1
            continue
        key = (
            row.taladro_norm,
            round_half_up(row.prof_dec, 2),
            str(row.tipo_estructura.value),
            round_half_up(row.alfa_dec, 1),
            round_half_up(row.beta_dec, 1),
        )
        if key in seen:
            findings.append(
                est_finding(
                    rule,
                    op,
                    row,
                    f"Estructura duplicada ({key[2]}, Prof={key[1]}m, Alfa={key[3]}°, Beta={key[4]}°).",
                    valor_actual=row.profundidad.raw,
                )
            )
        else:
            seen.add(key)
    if findings:
        return EvaluatorResult.error(findings, indeterminate_count=indet)
    if indet > 0:
        return EvaluatorResult.indeterminate(count=indet)
    return EvaluatorResult.valid()


# ── §§9-12 alfa, beta, dip, azimuth ────────────────────────────────────────────

def _make_angle_dom_eval(pf_attr: str, dec_attr: str, max_deg: Decimal, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            pf: PreparedField = getattr(row, pf_attr)
            dec = getattr(row, dec_attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if pf.is_invalid or dec is None or dec < 0 or dec > max_deg:
                return [est_finding(rl, oper, row, f"{label} fuera de dominio [0, {max_deg}] o -1 (actual: {pf.raw}).", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def _make_non_int_eval(dec_attr: str, valid_attr: str, pf_attr: str, label: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            if not getattr(row, valid_attr):
                return (), True
            dec = getattr(row, dec_attr)
            pf: PreparedField = getattr(row, pf_attr)
            if dec != dec.to_integral_value():
                return [est_finding(rl, oper, row, f"{label} ({dec}°) tiene decimales distintos de .00.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def eval_alfa_m1_discrete(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if (
            ctx.proj_idx is None
            or not row.lito1.is_valid or row.lito1.value not in ctx.proj_idx.lito1_set
            or not row.struct_valid_code
        ):
            return (), True
        if not row.is_coverage and row.tipo_estructura.value in DISCRETE_ANGLE_STRUCTS and row.alfa.is_no_data:
            return [est_finding(rl, oper, row, f"Alfa sin dato (-1) en estructura discreta '{row.tipo_estructura.value}'.", valor_actual=row.alfa.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_beta_no_alfa(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        alfa_ok = row.alfa.is_no_data or row.alfa_valid_range
        beta_ok = row.beta.is_no_data or row.beta_valid_range
        if not alfa_ok or not beta_ok:
            return (), True
        if row.alfa.is_no_data and row.beta_valid_range:
            return [est_finding(rl, oper, row, f"Beta ({row.beta_dec}°) informado sin medición de Alfa (-1).", valor_actual=row.beta.raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def _make_missing_calc_angle_eval(
    src_pf_attr: str,
    src_valid_attr: str,
    calc_pf_attr: str,
    calc_valid_attr: str,
    src_label: str,
    calc_label: str,
) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            src_pf: PreparedField = getattr(row, src_pf_attr)
            calc_pf: PreparedField = getattr(row, calc_pf_attr)
            calc_dom_ok = calc_pf.is_empty or calc_pf.is_no_data or getattr(row, calc_valid_attr)
            if not getattr(row, src_valid_attr) or not calc_dom_ok:
                return (), True
            if calc_pf.is_empty or calc_pf.is_no_data:
                return [est_finding(rl, oper, row, f"{src_label} medido pero {calc_label} está vacío o vale -1.", valor_actual=calc_pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


def _make_orphan_calc_angle_eval(
    src_pf_attr: str,
    src_valid_attr: str,
    calc_pf_attr: str,
    calc_valid_attr: str,
    src_label: str,
    calc_label: str,
) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
            src_pf: PreparedField = getattr(row, src_pf_attr)
            calc_pf: PreparedField = getattr(row, calc_pf_attr)
            src_dom_ok = src_pf.is_no_data or getattr(row, src_valid_attr)
            if not src_dom_ok or not getattr(row, calc_valid_attr):
                return (), True
            if src_pf.is_no_data:
                return [est_finding(rl, oper, row, f"{calc_label} informado sin {src_label} (-1).", valor_actual=calc_pf.raw)], False
            return (), False
        return evaluate_est_rows(snap, rule, policy, op, check)
    return _eval


# ── §25 campana ───────────────────────────────────────────────────────────────

def eval_camp_obl(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.campana_status in (FieldStatus.EMPTY, FieldStatus.NO_DATA):
            return [est_finding(rl, oper, row, "El campo obligatorio 'campana' está vacío o vale -1.", valor_actual=row.campana_raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_camp_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.campana_status == FieldStatus.INVALID:
            return [est_finding(rl, oper, row, f"Campaña inválida '{row.campana_raw}': se espera año entre 2000 y 2035.", valor_actual=row.campana_raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


def eval_camp_multi(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    ctx = prepare_est_context(snap, policy)
    if len(ctx.rows) <= 1:
        return EvaluatorResult.valid()
    findings = []
    indet = 0
    first_by_tal: Dict[str, int] = {}
    for row in ctx.rows:
        if not row.taladro_norm or row.campana_status != FieldStatus.VALID or row.campana_year is None:
            indet += 1
            continue
        if row.taladro_norm not in first_by_tal:
            first_by_tal[row.taladro_norm] = row.campana_year
        elif row.campana_year != first_by_tal[row.taladro_norm]:
            findings.append(
                est_finding(
                    rule,
                    op,
                    row,
                    f"Múltiples campañas en Estructural ({first_by_tal[row.taladro_norm]} vs {row.campana_year}).",
                    valor_actual=row.campana_raw,
                )
            )
    if findings:
        return EvaluatorResult.error(findings, indeterminate_count=indet)
    if indet > 0:
        return EvaluatorResult.indeterminate(count=indet)
    return EvaluatorResult.valid()


def eval_camp_diff_lgg(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: EstPreparedRow, idx: int, ctx: EstContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if (
            row.matched_lgg is None
            or row.matched_lgg.campana_year is None
            or row.campana_status != FieldStatus.VALID
            or row.campana_year is None
        ):
            return (), True
        if row.campana_year != row.matched_lgg.campana_year:
            return [est_finding(rl, oper, row, f"Campaña EST ({row.campana_year}) difiere de corrida LGG ({row.matched_lgg.campana_year}).", valor_actual=row.campana_raw)], False
        return (), False
    return evaluate_est_rows(snap, rule, policy, op, check)


EST_GEOM_EVALUATORS: Dict[str, EvaluatorFn] = {
    "est.taladro.obl": _make_obl_eval("taladro", allow_m1=False),
    "est.taladro.no_lgg": eval_taladro_no_lgg,
    "est.de.obl": _make_obl_eval("de", allow_m1=False),
    "est.de.neg": _make_neg_eval("de", "de_dec"),
    "est.de.cross_runs": eval_de_cross_runs,
    "est.de.interp_run": eval_de_interp_run,
    "est.de.offset_run": eval_de_offset_run,
    "est.de.missing_run": eval_de_missing_run,
    "est.a.obl": _make_obl_eval("a", allow_m1=False),
    "est.a.neg": _make_neg_eval("a", "a_dec"),
    "est.a.le_de": eval_a_le_de,
    "est.prof.obl": _make_obl_eval("profundidad", allow_m1=True),
    "est.prof.neg": _make_neg_eval("profundidad", "prof_dec"),
    "est.prof.m1_rock": eval_prof_m1_rock,
    "est.prof.out_interval": eval_prof_out_interval,
    "est.prof.gt_eoh_lgg": eval_prof_gt_eoh_lgg,
    "est.prof.orphan_lgg": eval_prof_orphan_lgg,
    "est.prof.dup": eval_prof_dup,
    "est.alfa.obl": _make_obl_eval("alfa", allow_m1=True),
    "est.alfa.dom": _make_angle_dom_eval("alfa", "alfa_dec", MAX_ALFA, "Alfa"),
    "est.alfa.non_int": _make_non_int_eval("alfa_dec", "alfa_valid_range", "alfa", "Alfa"),
    "est.alfa.m1_discrete": eval_alfa_m1_discrete,
    "est.beta.obl": _make_obl_eval("beta", allow_m1=True),
    "est.beta.dom": _make_angle_dom_eval("beta", "beta_dec", MAX_BETA, "Beta"),
    "est.beta.non_int": _make_non_int_eval("beta_dec", "beta_valid_range", "beta", "Beta"),
    "est.beta.no_alfa": eval_beta_no_alfa,
    "est.dip.dom": _make_angle_dom_eval("dip", "dip_dec", MAX_ALFA, "Dip"),
    "est.dip.missing_with_alfa": _make_missing_calc_angle_eval("alfa", "alfa_valid_range", "dip", "dip_valid_range", "Alfa", "Dip"),
    "est.dip.with_alfa_m1": _make_orphan_calc_angle_eval("alfa", "alfa_valid_range", "dip", "dip_valid_range", "Alfa", "Dip"),
    "est.az.dom": _make_angle_dom_eval("azimuth", "azimuth_dec", MAX_BETA, "Azimuth"),
    "est.az.missing_with_beta": _make_missing_calc_angle_eval("beta", "beta_valid_range", "azimuth", "azimuth_valid_range", "Beta", "Azimuth"),
    "est.az.with_beta_m1": _make_orphan_calc_angle_eval("beta", "beta_valid_range", "azimuth", "azimuth_valid_range", "Beta", "Azimuth"),
    "est.camp.obl": eval_camp_obl,
    "est.camp.lim": eval_camp_lim,
    "est.camp.multi": eval_camp_multi,
    "est.camp.diff_lgg": eval_camp_diff_lgg,
}
