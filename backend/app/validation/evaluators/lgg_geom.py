"""SSOT evaluators for LGG Sections 1-11: geometry, recovery metrics, FRF, and fracture counts."""
from __future__ import annotations

from decimal import Decimal
from typing import Dict

from app.validation.contracts import Operation, PreparedField, RuleSpec, ValidationSnapshot
from app.validation.engine import EvaluatorFn, EvaluatorResult
from app.validation.evaluators.lgg_common import (
    COMPETENT_LITO2,
    DEEP_THRESHOLD,
    FRAC_DENSITY_HIGH,
    FRAC_DENSITY_LOW,
    FRAC_HIGH_COUNT,
    FRAC_MAX_COUNT,
    HIGH_STRENGTHS_ZERO_REC,
    HIGH_WEATHERING_ZERO_REC,
    JRC_MAX,
    LOW_RQD_STRENGTHS,
    MAX_RUN_LEN,
    MIN_REC_FOR_FRAC,
    PCT_HIGH_RQD,
    PCT_LOW_RQD,
    PCT_REC_HIGH,
    ROCK_ZERO_REC_STRUCTS,
    LggPreparedRow,
    evaluate_lgg_rows,
    expected_frf,
    HIGH_RQD_STRENGTHS,
    lgg_finding,
    prepare_lgg_context,
    to_dec,
)
from app.validation.policy import PolicyCatalogs
from app.validation.rounding import parse_numeric_field


def _has_rqd_gt_rec(r: LggPreparedRow) -> bool:
    return bool(r.valid_rec_phys and r.rqd_dec is not None and r.rqd_dec > r.rec_dec)


def _has_lrf_gt_perf(r: LggPreparedRow) -> bool:
    return bool(r.valid_run_geom and r.lrf_dec is not None and r.lrf_dec > r.perf_dec)


def _has_lrf_gt_rec(r: LggPreparedRow) -> bool:
    return bool(r.valid_rec_phys and r.valid_lrf_phys and r.lrf_dec > r.rec_dec)


def _has_sf_gt_cap(r: LggPreparedRow) -> bool:
    if not r.valid_run_geom or r.small_frag_dec is None or r.small_frag_dec < 0:
        return False
    cap = r.rec_dec if r.valid_rec_phys else r.perf_dec
    return cap is not None and r.small_frag_dec > cap


def _has_f05_sum_gt_rec(r: LggPreparedRow) -> bool:
    return bool(
        r.valid_rec_phys
        and r.rqd_dec is not None and r.rqd_dec >= 0
        and r.small_frag_dec is not None and r.small_frag_dec >= 0
        and not _has_rqd_gt_rec(r)
        and not _has_sf_gt_cap(r)
        and (r.rqd_dec + r.small_frag_dec) > r.rec_dec
    )


def _has_f07_sum_gt_perf(r: LggPreparedRow) -> bool:
    return bool(
        r.valid_run_geom
        and r.rqd_dec is not None and r.rqd_dec >= 0
        and r.lrf_dec is not None and r.lrf_dec >= 0
        and r.small_frag_dec is not None and r.small_frag_dec >= 0
        and not _has_rqd_gt_rec(r)
        and not _has_lrf_gt_perf(r)
        and not _has_f05_sum_gt_rec(r)
        and not _has_sf_gt_cap(r)
        and (r.rqd_dec + r.lrf_dec + r.small_frag_dec) > r.perf_dec
    )


def _make_obl_eval(attr: str, allow_m1: bool) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            if oper == Operation.EXCEL_REVIEW and attr == "small_frag" and row.raw.get("_has_small_frag_col") is False:
                return (), False
            pf: PreparedField = getattr(row, attr)
            if pf.is_empty or (not allow_m1 and pf.is_no_data):
                msg = (
                    f"El campo '{rl.field}' está vacío o tiene -1 no permitido."
                    if pf.is_no_data
                    else f"El campo obligatorio '{rl.field}' está vacío."
                )
                return [lgg_finding(rl, oper, row, msg, valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def _make_neg_or_invalid_eval(attr: str, dec_attr: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, attr)
            dec = getattr(row, dec_attr)
            if pf.is_empty or pf.is_no_data:
                return (), False
            if pf.is_invalid or (dec is not None and dec < Decimal("0")):
                return [lgg_finding(rl, oper, row, f"Valor inválido o negativo en '{rl.field}': {pf.raw}.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


# ── §1 de ──────────────────────────────────────────────────────────────────────

def eval_de_init(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if idx != 0:
            return (), False
        if row.de_dec is None or row.de_dec < 0:
            return (), True
        if row.de_dec != Decimal("0"):
            return [lgg_finding(rl, oper, row, f"La primera corrida debe iniciar en 0.00 m (actual: {row.de.raw}).", valor_actual=row.de.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_de_cont(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if idx == 0:
            return (), False
        prev = rows[idx - 1]
        if prev.a_dec is None or prev.a_dec < 0 or row.de_dec is None or row.de_dec < 0:
            return (), True
        if row.de_dec != prev.a_dec:
            return [lgg_finding(rl, oper, row, f"De ({row.de_dec}) no continúa exactamente desde A anterior ({prev.a_dec}).", valor_actual=row.de.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_de_overlap(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if idx == 0:
            return (), False
        prev = rows[idx - 1]
        if (
            prev.de_dec is None or prev.a_dec is None or prev.de_dec < 0 or prev.a_dec <= prev.de_dec
            or row.de_dec is None or row.a_dec is None or row.de_dec < 0 or row.a_dec <= row.de_dec
        ):
            return (), True
        if max(prev.de_dec, row.de_dec) < min(prev.a_dec, row.a_dec):
            return [lgg_finding(rl, oper, row, f"Tramo [{row.de_dec}, {row.a_dec}) se solapa con anterior [{prev.de_dec}, {prev.a_dec}).", valor_actual=row.de.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_de_deep(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.de_dec is None or row.de_dec < 0:
            return (), row.de.is_invalid or row.de.is_empty
        if row.de_dec >= DEEP_THRESHOLD:
            return [lgg_finding(rl, oper, row, f"Profundidad De ({row.de_dec} m) >= {DEEP_THRESHOLD} m.", valor_actual=row.de.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §2 a ───────────────────────────────────────────────────────────────────────

def eval_a_le_de(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.de_dec is None or row.de_dec < 0 or row.a_dec is None or row.a_dec < 0:
            return (), True
        if row.a_dec <= row.de_dec:
            return [lgg_finding(rl, oper, row, f"A ({row.a_dec} m) debe ser mayor que De ({row.de_dec} m).", valor_actual=row.a.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_a_max_len(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.perf_dec is None or row.perf_dec <= 0:
            return (), True
        if row.perf_dec > MAX_RUN_LEN:
            return [lgg_finding(rl, oper, row, f"Avance de corrida ({row.perf_dec} m) excede {MAX_RUN_LEN} m.", valor_actual=float(row.perf_dec))], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_a_deep(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.a_dec is None or row.a_dec < 0:
            return (), row.a.is_invalid or row.a.is_empty
        if row.a_dec >= DEEP_THRESHOLD:
            return [lgg_finding(rl, oper, row, f"Profundidad A ({row.a_dec} m) >= {DEEP_THRESHOLD} m.", valor_actual=row.a.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §3 rec_m ───────────────────────────────────────────────────────────────────

def eval_rec_gt_perf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec > row.perf_dec:
            return [lgg_finding(rl, oper, row, f"Rec. ({row.rec_dec} m) supera lo perforado ({row.perf_dec} m).", valor_actual=row.rec.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec == Decimal("0"):
            return [lgg_finding(rl, oper, row, "Recuperación registrada igual a 0.00 m.", valor_actual=row.rec.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_rqd_sf_gt_rec(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (
            not row.valid_rec_phys
            or row.rqd_dec is None or row.rqd_dec < 0
            or row.small_frag_dec is None or row.small_frag_dec < 0
            or _has_rqd_gt_rec(row)
            or _has_sf_gt_cap(row)
        ):
            return (), True
        if (row.rqd_dec + row.small_frag_dec) > row.rec_dec:
            return [lgg_finding(rl, oper, row, f"RQD + Frag. <10 cm ({row.rqd_dec + row.small_frag_dec}) supera Rec. ({row.rec_dec}).", valor_actual=row.small_frag.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_sum_gt_rec(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (
            not row.valid_rec_phys
            or row.rqd_dec is None or row.rqd_dec < 0
            or row.lrf_dec is None or row.lrf_dec < 0
            or row.small_frag_dec is None or row.small_frag_dec < 0
            or _has_rqd_gt_rec(row)
            or _has_lrf_gt_perf(row)
            or _has_lrf_gt_rec(row)
            or _has_f05_sum_gt_rec(row)
            or _has_f07_sum_gt_perf(row)
            or _has_sf_gt_cap(row)
        ):
            return (), True
        total = row.rqd_dec + row.lrf_dec + row.small_frag_dec
        if total > row.rec_dec:
            return [lgg_finding(rl, oper, row, f"Suma clasificada ({total}) supera Rec. ({row.rec_dec}).", valor_actual=row.small_frag.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_sum_lt_rec(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (
            not row.valid_rec_phys or row.rec_dec <= 0
            or row.rqd_dec is None or row.rqd_dec < 0
            or row.lrf_dec is None or row.lrf_dec < 0
            or row.small_frag_dec is None or row.small_frag_dec < 0
        ):
            return (), True
        total = row.rqd_dec + row.lrf_dec + row.small_frag_dec
        if total < row.rec_dec:
            return [lgg_finding(rl, oper, row, f"Suma clasificada ({total}) es menor a Rec. ({row.rec_dec}).", valor_actual=row.rec.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def _make_zero_rec_frac_eval(attr: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
                return (), True
            if row.rec_dec != Decimal("0"):
                return (), False
            pf: PreparedField = getattr(row, attr)
            if not pf.is_valid or pf.value is None:
                return (), not pf.is_no_data
            if int(pf.value) > 0:
                return [lgg_finding(rl, oper, row, f"'{rl.field}' ({pf.value}) positivo con recuperación = 0.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def eval_rec_zero_res(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        if not row.resistencia_valid_code:
            return (), not (row.resistencia.is_empty or row.resistencia.is_no_data)
        if row.resistencia.value in HIGH_STRENGTHS_ZERO_REC:
            return [lgg_finding(rl, oper, row, f"Resistencia {row.resistencia.value} con recuperación = 0.", valor_actual=row.resistencia.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero_ab(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        if row.abertura_dec is None or row.abertura_dec < 0:
            return (), True
        if row.abertura_dec > 0:
            return [lgg_finding(rl, oper, row, f"Abertura ({row.abertura_dec} mm) > 0 con recuperación = 0.", valor_actual=row.abertura.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero_rug(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        if not row.rugosidad_int.is_valid or row.rugosidad_int.value is None:
            return (), True
        if int(row.rugosidad_int.value) in policy.roughness:
            return [lgg_finding(rl, oper, row, f"Rugosidad ({row.rugosidad_int.value}) registrada con recuperación = 0.", valor_actual=row.rugosidad_num.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero_jrc(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        if row.jrc10_dec is None or row.jrc10_dec < 0 or row.jrc10_dec > JRC_MAX:
            return (), True
        return [lgg_finding(rl, oper, row, f"JRC10 ({row.jrc10_dec}) registrado con recuperación = 0.", valor_actual=row.jrc10.raw)], False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero_esp(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        if row.espesor_dec is None or row.espesor_dec < 0:
            return (), True
        if row.espesor_dec > 0:
            return [lgg_finding(rl, oper, row, f"Espesor ({row.espesor_dec} mm) > 0 con recuperación = 0.", valor_actual=row.espesor.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero_lito(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        if proj_idx is None or row.lito_combo is None:
            return (), True
        l2_val = str(row.lito2.value)
        grupo = str(row.lito_combo.get("grupo", ""))
        if l2_val in COMPETENT_LITO2:
            return [lgg_finding(rl, oper, row, f"Litología competente ({l2_val}) con recuperación = 0.", field_override="lito2", valor_actual=row.lito2.raw)], False
        if grupo == "INTRUSIVOS":
            target_col = "lito3" if str(row.lito3.value) != "-" else "lito1"
            raw_val = getattr(row, target_col).raw
            return [lgg_finding(rl, oper, row, f"Roca intrusiva competente ({raw_val}) con recuperación = 0.", field_override=target_col, valor_actual=raw_val)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero_est(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        findings = []
        for col, pf, valid in (
            ("tipo_est1", row.tipo_est1, row.est1_valid_code),
            ("tipo_est2", row.tipo_est2, row.est2_valid_code),
        ):
            if valid and pf.value in ROCK_ZERO_REC_STRUCTS:
                findings.append(
                    lgg_finding(rl, oper, row, f"Estructura de roca '{pf.value}' con recuperación = 0.", field_override=col, valor_actual=pf.raw)
                )
        return findings, False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero_rel(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        findings = []
        for col, pf, canon in (
            ("relleno1", row.relleno1, row.rel1_canon),
            ("relleno2", row.relleno2, row.rel2_canon),
        ):
            if canon in policy.filling_hard:
                findings.append(
                    lgg_finding(rl, oper, row, f"Relleno duro '{canon}' con recuperación = 0.", field_override=col, valor_actual=pf.raw)
                )
        return findings, False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rec_zero_intemp(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.rec_dec is None or row.rec_dec < 0:
            return (), True
        if row.rec_dec != Decimal("0"):
            return (), False
        if not row.intemp_valid_code:
            return (), not (row.intemperismo.is_empty or row.intemperismo.is_no_data)
        if row.intemperismo.value in HIGH_WEATHERING_ZERO_REC:
            return [lgg_finding(rl, oper, row, f"Intemperismo '{row.intemperismo.value}' con recuperación = 0.", valor_actual=row.intemperismo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §4 rqd_m ───────────────────────────────────────────────────────────────────

def eval_rqd_lt_10cm(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rqd_dec is None or row.rqd_dec < 0:
            return (), False
        if Decimal("0") < row.rqd_dec < Decimal("0.10"):
            return [lgg_finding(rl, oper, row, f"RQD ({row.rqd_dec} m) debe ser 0.00, >= 0.10 m o -1.", valor_actual=row.rqd.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_gt_rec(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_rec_phys or row.rqd_dec is None or row.rqd_dec < 0:
            return (), True
        if row.rqd_dec > row.rec_dec:
            return [lgg_finding(rl, oper, row, f"RQD ({row.rqd_dec} m) supera Rec. ({row.rec_dec} m).", valor_actual=row.rqd.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_high_r01(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rqd_pct is None or not row.resistencia_valid_code:
            return (), True
        if row.rqd_pct > PCT_HIGH_RQD and row.resistencia.value in HIGH_RQD_STRENGTHS:
            return [lgg_finding(rl, oper, row, f"RQD > 80% ({float(row.rqd_pct):.1f}%) con roca muy blanda ({row.resistencia.value}).", valor_actual=row.resistencia.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_high_cwc(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rqd_pct is None or not row.intemp_valid_code:
            return (), True
        if row.rqd_pct > PCT_HIGH_RQD and row.intemperismo.value == "CWC":
            return [lgg_finding(rl, oper, row, f"RQD > 80% ({float(row.rqd_pct):.1f}%) con intemperismo CWC.", valor_actual=row.intemperismo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_high_rs(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rqd_pct is None or not row.intemp_valid_code:
            return (), True
        if row.rqd_pct > PCT_HIGH_RQD and row.intemperismo.value == "RS":
            return [lgg_finding(rl, oper, row, f"RQD > 80% ({float(row.rqd_pct):.1f}%) incompatible con suelo residual RS.", valor_actual=row.intemperismo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_low_r56(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rqd_pct is None or not row.rec_dec or row.rec_dec <= 0 or not row.resistencia_valid_code:
            return (), True
        if row.rqd_pct < PCT_LOW_RQD and row.resistencia.value in LOW_RQD_STRENGTHS:
            return [lgg_finding(rl, oper, row, f"RQD < 20% ({float(row.rqd_pct):.1f}%) con roca muy dura ({row.resistencia.value}).", valor_actual=row.resistencia.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_low_swd(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rqd_pct is None or not row.rec_dec or row.rec_dec <= 0 or not row.intemp_valid_code:
            return (), True
        if row.rqd_pct < PCT_LOW_RQD and row.intemperismo.value == "SWD":
            return [lgg_finding(rl, oper, row, f"RQD < 20% ({float(row.rqd_pct):.1f}%) con intemperismo SWD.", valor_actual=row.intemperismo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_low_uwf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.rqd_pct is None or not row.rec_dec or row.rec_dec <= 0 or not row.intemp_valid_code:
            return (), True
        if row.rqd_pct < PCT_LOW_RQD and row.intemperismo.value == "UWF":
            return [lgg_finding(rl, oper, row, f"RQD < 20% ({float(row.rqd_pct):.1f}%) incompatible con roca fresca UWF.", valor_actual=row.intemperismo.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_high_fr(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (
            row.rqd_pct is None
            or row.rec_dec is None or row.rec_dec < MIN_REC_FOR_FRAC
            or row.lrf_dec is None or row.lrf_dec < 0
            or row.small_frag_dec is None or row.small_frag_dec < 0
            or not row.frac_nat.is_valid or row.frac_nat.value is None or int(row.frac_nat.value) < 0
        ):
            return (), True
        if row.rqd_pct > PCT_HIGH_RQD and row.lrf_dec == 0 and row.small_frag_dec == 0:
            density = Decimal(int(row.frac_nat.value)) / row.rec_dec
            if density >= FRAC_DENSITY_HIGH:
                return [lgg_finding(rl, oper, row, f"RQD > 80% con alta densidad de fracturas ({float(density):.1f} frac/m) y sin LRF/frag.", valor_actual=row.rqd.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_rqd_low_fr(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (
            row.rqd_pct is None
            or row.rec_dec is None or row.rec_dec < MIN_REC_FOR_FRAC
            or not row.perf_dec or (row.rec_dec / row.perf_dec) < PCT_REC_HIGH
            or not row.frac_nat.is_valid or row.frac_nat.value is None or int(row.frac_nat.value) < 0
            or row.lrf_dec is None or row.lrf_dec < 0
            or not row.lito1.is_valid
        ):
            return (), True
        frf_pos = bool(row.frf.is_valid and row.frf.value is not None and int(row.frf.value) > 0)
        if row.is_coverage or row.lrf_dec > 0 or frf_pos:
            return (), False
        if row.rqd_pct < PCT_LOW_RQD:
            density = Decimal(int(row.frac_nat.value)) / row.rec_dec
            if density <= FRAC_DENSITY_LOW:
                return [lgg_finding(rl, oper, row, f"RQD < 20% con baja densidad de fracturas ({float(density):.1f} frac/m).", valor_actual=row.rqd.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §5 lrf_m ───────────────────────────────────────────────────────────────────

def eval_lrf_gt_perf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.lrf_dec is None or row.lrf_dec < 0:
            return (), True
        if row.lrf_dec > row.perf_dec:
            return [lgg_finding(rl, oper, row, f"LRF ({row.lrf_dec} m) supera lo perforado ({row.perf_dec} m).", valor_actual=row.lrf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_lrf_gt_rec(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_rec_phys or not row.valid_lrf_phys:
            return (), True
        if row.lrf_dec > row.rec_dec:
            return [lgg_finding(rl, oper, row, f"LRF ({row.lrf_dec} m) supera Rec. ({row.rec_dec} m).", valor_actual=row.lrf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §6 small_frag_m ────────────────────────────────────────────────────────────

def eval_sf_gt_cap(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_run_geom or row.small_frag_dec is None or row.small_frag_dec < 0:
            return (), True
        cap = row.rec_dec if row.valid_rec_phys else row.perf_dec
        label = "Rec." if row.valid_rec_phys else "avance"
        if cap is not None and row.small_frag_dec > cap:
            return [lgg_finding(rl, oper, row, f"Frag. <10 cm ({row.small_frag_dec} m) supera {label} ({cap} m).", valor_actual=row.small_frag.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_sf_sum_gt_perf(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (
            not row.valid_run_geom
            or row.rqd_dec is None or row.rqd_dec < 0
            or row.lrf_dec is None or row.lrf_dec < 0
            or row.small_frag_dec is None or row.small_frag_dec < 0
            or _has_rqd_gt_rec(row)
            or _has_lrf_gt_perf(row)
            or _has_f05_sum_gt_rec(row)
            or _has_sf_gt_cap(row)
        ):
            return (), True
        total = row.rqd_dec + row.lrf_dec + row.small_frag_dec
        if total > row.perf_dec:
            return [lgg_finding(rl, oper, row, f"Suma clasificada ({total} m) supera el avance ({row.perf_dec} m).", valor_actual=row.small_frag.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_sf_ge_80pct(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if (
            not row.valid_rec_phys or row.rec_dec < MIN_REC_FOR_FRAC
            or not row.valid_small_phys
            or row.lrf_dec is None or row.lrf_dec < 0
            or not row.frac_nat.is_valid or row.frac_nat.value is None or int(row.frac_nat.value) < 0
            or _has_f05_sum_gt_rec(row)
            or _has_f07_sum_gt_perf(row)
            or _has_sf_gt_cap(row)
        ):
            return (), True
        if row.lrf_dec == 0 and int(row.frac_nat.value) == 0 and (row.small_frag_dec / row.rec_dec) >= PCT_REC_HIGH:
            return [lgg_finding(rl, oper, row, f"Frag. <10 cm >= 80% de Rec. sin LRF ni fracturas registradas.", valor_actual=row.small_frag.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §7 frf ─────────────────────────────────────────────────────────────────────

def eval_frf_neg(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.frf.is_empty or row.frf.is_no_data:
            return (), False
        dec = to_dec(row.frf)
        if row.frf.is_invalid or (dec is not None and dec < 0):
            return [lgg_finding(rl, oper, row, f"FRF inválido o negativo: {row.frf.raw}.", valor_actual=row.frf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_frf_dec(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if row.frf.is_empty or row.frf.is_no_data or row.frf.is_invalid:
            return (), False
        dec = to_dec(row.frf)
        if dec is not None and dec >= 0 and row.frf_int_pf.is_invalid:
            return [lgg_finding(rl, oper, row, f"FRF debe ser entero sin decimales (actual: {row.frf.raw}).", valor_actual=row.frf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_frf_obl(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        lrf_valid = row.lrf.is_no_data or (row.lrf_dec is not None and row.lrf_dec >= 0)
        if not lrf_valid:
            return (), True
        if row.frf.is_empty:
            return [lgg_finding(rl, oper, row, "El campo obligatorio 'frf' está vacío.", valor_actual=row.frf.raw)], False
        if row.lrf_dec is not None and row.lrf_dec >= 0 and row.frf.is_no_data:
            return [lgg_finding(rl, oper, row, "FRF no puede valer -1 cuando LRF >= 0.", valor_actual=row.frf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_frf_lrf_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.lrf.is_no_data:
            return (), False
        if row.frf_int_pf.is_valid and int(row.frf_int_pf.value) >= 0:
            return [lgg_finding(rl, oper, row, f"FRF ({row.frf_int_pf.value}) debe ser -1 cuando LRF = -1.", valor_actual=row.frf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_frf_formula(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        if not row.valid_lrf_phys or not row.frf_int_pf.is_valid or int(row.frf_int_pf.value) < 0:
            return (), True
        exp = expected_frf(row.lrf_dec)
        if int(row.frf_int_pf.value) != exp:
            return [lgg_finding(rl, oper, row, f"FRF ({row.frf_int_pf.value}) no coincide con fórmula esperada ({exp}) para LRF={row.lrf_dec} m.", valor_actual=row.frf.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


# ── §§8-11 Fracturas ───────────────────────────────────────────────────────────

def _make_frac_neg_eval(field: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            num_pf = parse_numeric_field(row.raw.get(field))
            if num_pf.is_empty or num_pf.is_no_data:
                return (), False
            if num_pf.is_invalid or float(num_pf.value) < 0:
                return [lgg_finding(rl, oper, row, f"Conteo '{field}' inválido o negativo: {num_pf.raw}.", valor_actual=num_pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def _make_frac_dec_eval(field: str, attr: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            num_pf = parse_numeric_field(row.raw.get(field))
            int_pf: PreparedField = getattr(row, attr)
            if num_pf.is_valid and float(num_pf.value) >= 0 and int_pf.is_invalid:
                return [lgg_finding(rl, oper, row, f"Conteo '{field}' debe ser entero sin decimales (actual: {num_pf.raw}).", valor_actual=num_pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def _make_frac_high_eval(attr: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, attr)
            if pf.is_valid and FRAC_HIGH_COUNT < int(pf.value) <= FRAC_MAX_COUNT:
                return [lgg_finding(rl, oper, row, f"Conteo '{rl.field}' inusualmente alto ({pf.value}).", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def _make_frac_gt99_eval(attr: str) -> EvaluatorFn:
    def _eval(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes):
        def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
            pf: PreparedField = getattr(row, attr)
            if pf.is_valid and int(pf.value) > FRAC_MAX_COUNT:
                return [lgg_finding(rl, oper, row, f"Conteo '{rl.field}' ({pf.value}) supera el máximo de {FRAC_MAX_COUNT}.", valor_actual=pf.raw)], False
            return (), False
        return evaluate_lgg_rows(snap, rule, policy, op, check)
    return _eval


def _is_zero_all_m1_bins(row: LggPreparedRow) -> bool:
    counts = (row.frac_nat, row.frac_buz30, row.frac_buz60, row.frac_buz90)
    return (
        row.frac_nat.is_valid
        and int(row.frac_nat.value) == 0
        and all(b.is_no_data for b in counts[1:])
    )


def eval_frac_mixed_m1(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        counts = (row.frac_nat, row.frac_buz30, row.frac_buz60, row.frac_buz90)
        if row.frac_nat.is_no_data and any(b.is_valid and int(b.value) >= 0 for b in counts[1:]):
            return [lgg_finding(rl, oper, row, "No se admiten conteos >= 0 cuando Frac. Nat. es -1.", valor_actual=row.frac_nat.raw)], False
        if any(c.is_empty or c.is_invalid for c in counts):
            return (), True
        if _is_zero_all_m1_bins(row):
            return (), False
        has_m1 = any(c.is_no_data for c in counts)
        has_num = any(c.is_valid for c in counts)
        if has_m1 and has_num:
            return [lgg_finding(rl, oper, row, "Mezcla incoherente de -1 con conteos numéricos en fracturas naturales.", valor_actual=row.frac_nat.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_frac_zero_m1_bins(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        counts = (row.frac_nat, row.frac_buz30, row.frac_buz60, row.frac_buz90)
        if any(c.is_empty or c.is_invalid for c in counts):
            return (), True
        if _is_zero_all_m1_bins(row):
            return [lgg_finding(rl, oper, row, "Frac. Nat. = 0 con los tres buzamientos en -1.", valor_actual=row.frac_nat.raw)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


def eval_frac_sum_mismatch(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: LggPreparedRow, idx, rows, proj_idx, pol, rl, oper):
        counts = (row.frac_nat, row.frac_buz30, row.frac_buz60, row.frac_buz90)
        if not all(c.is_valid for c in counts):
            return (), True
        fn, b30, b60, b90 = (int(c.value) for c in counts)
        if (b30 + b60 + b90) != fn:
            return [lgg_finding(rl, oper, row, f"Suma de buzamientos ({b30 + b60 + b90}) no coincide con Frac. Nat. ({fn}).", valor_actual=fn)], False
        return (), False
    return evaluate_lgg_rows(snap, rule, policy, op, check)


LGG_GEOM_EVALUATORS: Dict[str, EvaluatorFn] = {
    "lgg.de.obl": _make_obl_eval("de", allow_m1=False),
    "lgg.de.neg": _make_neg_or_invalid_eval("de", "de_dec"),
    "lgg.de.init": eval_de_init,
    "lgg.de.cont": eval_de_cont,
    "lgg.de.overlap": eval_de_overlap,
    "lgg.de.deep": eval_de_deep,
    "lgg.a.obl": _make_obl_eval("a", allow_m1=False),
    "lgg.a.neg": _make_neg_or_invalid_eval("a", "a_dec"),
    "lgg.a.le_de": eval_a_le_de,
    "lgg.a.max_len": eval_a_max_len,
    "lgg.a.deep": eval_a_deep,
    "lgg.rec.obl": _make_obl_eval("rec", allow_m1=False),
    "lgg.rec.neg": _make_neg_or_invalid_eval("rec", "rec_dec"),
    "lgg.rec.gt_perf": eval_rec_gt_perf,
    "lgg.rec.zero": eval_rec_zero,
    "lgg.rec.rqd_sf_gt_rec": eval_rec_rqd_sf_gt_rec,
    "lgg.rec.sum_gt_rec": eval_rec_sum_gt_rec,
    "lgg.rec.sum_lt_rec": eval_rec_sum_lt_rec,
    "lgg.rec.zero_fn": _make_zero_rec_frac_eval("frac_nat"),
    "lgg.rec.zero_b30": _make_zero_rec_frac_eval("frac_buz30"),
    "lgg.rec.zero_b60": _make_zero_rec_frac_eval("frac_buz60"),
    "lgg.rec.zero_b90": _make_zero_rec_frac_eval("frac_buz90"),
    "lgg.rec.zero_res": eval_rec_zero_res,
    "lgg.rec.zero_ab": eval_rec_zero_ab,
    "lgg.rec.zero_rug": eval_rec_zero_rug,
    "lgg.rec.zero_jrc": eval_rec_zero_jrc,
    "lgg.rec.zero_esp": eval_rec_zero_esp,
    "lgg.rec.zero_lito": eval_rec_zero_lito,
    "lgg.rec.zero_est": eval_rec_zero_est,
    "lgg.rec.zero_rel": eval_rec_zero_rel,
    "lgg.rec.zero_intemp": eval_rec_zero_intemp,
    "lgg.rqd.obl": _make_obl_eval("rqd", allow_m1=True),
    "lgg.rqd.neg": _make_neg_or_invalid_eval("rqd", "rqd_dec"),
    "lgg.rqd.lt_10cm": eval_rqd_lt_10cm,
    "lgg.rqd.gt_rec": eval_rqd_gt_rec,
    "lgg.rqd.high_r01": eval_rqd_high_r01,
    "lgg.rqd.high_cwc": eval_rqd_high_cwc,
    "lgg.rqd.high_rs": eval_rqd_high_rs,
    "lgg.rqd.low_r56": eval_rqd_low_r56,
    "lgg.rqd.low_swd": eval_rqd_low_swd,
    "lgg.rqd.low_uwf": eval_rqd_low_uwf,
    "lgg.rqd.high_fr": eval_rqd_high_fr,
    "lgg.rqd.low_fr": eval_rqd_low_fr,
    "lgg.lrf.obl": _make_obl_eval("lrf", allow_m1=True),
    "lgg.lrf.neg": _make_neg_or_invalid_eval("lrf", "lrf_dec"),
    "lgg.lrf.gt_perf": eval_lrf_gt_perf,
    "lgg.lrf.gt_rec": eval_lrf_gt_rec,
    "lgg.sf.obl": _make_obl_eval("small_frag", allow_m1=True),
    "lgg.sf.neg": _make_neg_or_invalid_eval("small_frag", "small_frag_dec"),
    "lgg.sf.gt_cap": eval_sf_gt_cap,
    "lgg.sf.sum_gt_perf": eval_sf_sum_gt_perf,
    "lgg.sf.ge_80pct": eval_sf_ge_80pct,
    "lgg.frf.neg": eval_frf_neg,
    "lgg.frf.dec": eval_frf_dec,
    "lgg.frf.obl": eval_frf_obl,
    "lgg.frf.lrf_m1": eval_frf_lrf_m1,
    "lgg.frf.formula": eval_frf_formula,
    "lgg.frac_nat.obl": _make_obl_eval("frac_nat", allow_m1=True),
    "lgg.frac_nat.neg": _make_frac_neg_eval("frac_nat"),
    "lgg.frac_nat.dec": _make_frac_dec_eval("frac_nat", "frac_nat"),
    "lgg.frac_nat.high": _make_frac_high_eval("frac_nat"),
    "lgg.frac_nat.gt_99": _make_frac_gt99_eval("frac_nat"),
    "lgg.frac.mixed_m1": eval_frac_mixed_m1,
    "lgg.frac.zero_m1_bins": eval_frac_zero_m1_bins,
    "lgg.frac.sum_mismatch": eval_frac_sum_mismatch,
    "lgg.frac_b30.obl": _make_obl_eval("frac_buz30", allow_m1=True),
    "lgg.frac_b30.neg": _make_frac_neg_eval("frac_buz30"),
    "lgg.frac_b30.dec": _make_frac_dec_eval("frac_buz30", "frac_buz30"),
    "lgg.frac_b30.high": _make_frac_high_eval("frac_buz30"),
    "lgg.frac_b30.gt_99": _make_frac_gt99_eval("frac_buz30"),
    "lgg.frac_b60.obl": _make_obl_eval("frac_buz60", allow_m1=True),
    "lgg.frac_b60.neg": _make_frac_neg_eval("frac_buz60"),
    "lgg.frac_b60.dec": _make_frac_dec_eval("frac_buz60", "frac_buz60"),
    "lgg.frac_b60.high": _make_frac_high_eval("frac_buz60"),
    "lgg.frac_b60.gt_99": _make_frac_gt99_eval("frac_buz60"),
    "lgg.frac_b90.obl": _make_obl_eval("frac_buz90", allow_m1=True),
    "lgg.frac_b90.neg": _make_frac_neg_eval("frac_buz90"),
    "lgg.frac_b90.dec": _make_frac_dec_eval("frac_buz90", "frac_buz90"),
    "lgg.frac_b90.high": _make_frac_high_eval("frac_buz90"),
    "lgg.frac_b90.gt_99": _make_frac_gt99_eval("frac_buz90"),
}
