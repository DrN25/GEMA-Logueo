"""RMR §§3-8 evaluators: derived run metrics, fractures, water/filling, sub-ratings, and totals."""
from __future__ import annotations

from decimal import Decimal
from typing import Any, Dict, List, Optional, Tuple

from app.validation.contracts import Operation, RuleSpec, ValidationSnapshot
from app.validation.engine import EvaluatorFn, EvaluatorResult
from app.validation.evaluators.rmr_common import (
    RmrContext,
    RmrPreparedRow,
    TOL_DEC,
    TOL_LONG,
    TOL_PCT,
    TOL_SPACING,
    TOL_SUM,
    evaluate_rmr_rows,
    expected_aperture_ratings,
    expected_filling_ratings,
    expected_rock_class,
    expected_rqd_rating,
    expected_spacing_rating_76,
    expected_spacing_rating_89,
    rhu_dec,
    rmr_finding,
)
from app.validation.policy import PolicyCatalogs
from app.validation.rounding import round_half_up


def _is_valid_nonneg(row: RmrPreparedRow, col: str) -> Optional[Decimal]:
    pf = row.pfs[col]
    val = row.nums[col]
    if pf.is_valid and val is not None and val >= 0:
        return val
    return None


def _is_valid_num(row: RmrPreparedRow, col: str) -> Optional[Decimal]:
    pf = row.pfs[col]
    val = row.nums[col]
    if pf.is_valid and val is not None:
        return val
    return None


def _is_present_num_or_err_check(row: RmrPreparedRow, col: str) -> Tuple[bool, Optional[Decimal]]:
    if col in row.excel_errors:
        return False, None
    pf = row.pfs[col]
    if pf.is_empty or pf.is_no_data:
        return False, None
    if pf.is_valid and row.nums[col] is not None:
        return True, row.nums[col]
    return False, None


# ─── §3. Métricas derivadas ───────────────────────────────────────────────────

def eval_long_corrida_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        lc = _is_valid_num(row, "long_corrida")
        if row.de_dec is None or row.a_dec is None or lc is None:
            return (), True
        max_len = Decimal(str(pol.rmr.get("max_run_length_m", 1.6)))
        if lc <= 0 or lc > max_len:
            return [rmr_finding(rl, oper, row, f"Long. Corrida ({lc}m) fuera de rango permitido (0, {max_len}].", valor_actual=row.pfs["long_corrida"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_long_corrida_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        lc = _is_valid_num(row, "long_corrida")
        if row.de_dec is None or row.a_dec is None or row.de_dec < 0 or row.a_dec <= row.de_dec or lc is None:
            return (), True
        expected = rhu_dec(row.a_dec - row.de_dec, 2)
        if abs(lc - expected) > TOL_LONG:
            return [rmr_finding(rl, oper, row, f"Long. Corrida ({lc}m) no coincide con a - de ({expected}m).", valor_actual=row.pfs["long_corrida"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rec_pct_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        rec_m = _is_valid_nonneg(row, "rec_m")
        lc = _is_valid_num(row, "long_corrida")
        rec_pct = _is_valid_num(row, "rec_pct")
        if rec_m is None or lc is None or lc <= 0:
            return (), True
        if rec_m > lc + TOL_DEC or (rec_pct is not None and rec_pct > Decimal(100)):
            return [rmr_finding(rl, oper, row, f"Recuperación ({rec_m}m, {rec_pct}%) supera Long. Corrida ({lc}m).", valor_actual=row.pfs["rec_pct"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rec_pct_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        rec_m = _is_valid_nonneg(row, "rec_m")
        lc = _is_valid_num(row, "long_corrida")
        rec_pct = _is_valid_num(row, "rec_pct")
        if rec_m is None or lc is None or lc <= 0 or rec_m > lc + TOL_DEC or rec_pct is None:
            return (), True
        expected = rhu_dec((rec_m / lc) * Decimal(100), 0)
        if abs(rec_pct - expected) > TOL_PCT:
            return [rmr_finding(rl, oper, row, f"Rec (%) = {rec_pct}% no coincide con round_half_up(rec_m/long*100) = {expected}%.", valor_actual=row.pfs["rec_pct"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rqd_pct_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        rqd_m = _is_valid_nonneg(row, "rqd_m")
        rec_m = _is_valid_nonneg(row, "rec_m")
        lc = _is_valid_num(row, "long_corrida")
        rqd_pct = _is_valid_num(row, "rqd_pct")
        if rqd_m is None or rec_m is None or lc is None or lc <= 0:
            return (), True
        if rqd_m > rec_m + TOL_DEC or rqd_m > lc + TOL_DEC or (rqd_pct is not None and rqd_pct > Decimal(100)):
            return [rmr_finding(rl, oper, row, f"RQD ({rqd_m}m, {rqd_pct}%) supera Rec ({rec_m}m) o Corrida ({lc}m).", valor_actual=row.pfs["rqd_pct"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rqd_pct_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        rqd_m = _is_valid_nonneg(row, "rqd_m")
        rec_m = _is_valid_nonneg(row, "rec_m")
        lc = _is_valid_num(row, "long_corrida")
        rqd_pct = _is_valid_num(row, "rqd_pct")
        if rqd_m is None or rec_m is None or lc is None or lc <= 0 or rqd_m > rec_m + TOL_DEC or rqd_pct is None:
            return (), True
        expected = rhu_dec((rqd_m / lc) * Decimal(100), 0)
        if abs(rqd_pct - expected) > TOL_PCT:
            return [rmr_finding(rl, oper, row, f"RQD (%) = {rqd_pct}% no coincide con round_half_up(rqd_m/long*100) = {expected}%.", valor_actual=row.pfs["rqd_pct"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


# ─── §4. Fracturación, frecuencia y espaciamiento ─────────────────────────────

def eval_total_frac_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        frf = _is_valid_nonneg(row, "frf")
        fn = _is_valid_nonneg(row, "frac_nat")
        tf = _is_valid_num(row, "total_frac")
        if frf is None or fn is None or tf is None:
            return (), True
        if tf < 0:
            return [rmr_finding(rl, oper, row, f"Total de Fracturas ({tf}) negativo con dependencias válidas.", valor_actual=row.pfs["total_frac"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_total_frac_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        frf = _is_valid_nonneg(row, "frf")
        fn = _is_valid_nonneg(row, "frac_nat")
        tf = _is_valid_nonneg(row, "total_frac")
        if frf is None or fn is None or tf is None:
            return (), True
        expected = rhu_dec(frf + fn, 0)
        if abs(tf - expected) > TOL_LONG:
            return [rmr_finding(rl, oper, row, f"Total Fracturas ({tf}) no coincide con FRF ({frf}) + Frac. Nat. ({fn}) = {expected}.", valor_actual=row.pfs["total_frac"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_ff_1m_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        tf = _is_valid_nonneg(row, "total_frac")
        lc = _is_valid_num(row, "long_corrida")
        ff = _is_valid_num(row, "ff_1m")
        if tf is None or lc is None or lc <= 0 or ff is None:
            return (), True
        if ff < 0:
            return [rmr_finding(rl, oper, row, f"FF/1m ({ff}) negativo con dependencias válidas.", valor_actual=row.pfs["ff_1m"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_ff_1m_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        tf = _is_valid_nonneg(row, "total_frac")
        lc = _is_valid_num(row, "long_corrida")
        ff = _is_valid_nonneg(row, "ff_1m")
        if tf is None or lc is None or lc <= 0 or ff is None:
            return (), True
        expected = Decimal(0) if tf == 0 else rhu_dec(tf / lc, 0)
        if abs(ff - expected) > TOL_PCT:
            return [rmr_finding(rl, oper, row, f"FF/1m ({ff}) no coincide con TotalFracturas ({tf}) / Long ({lc}m) = {expected}.", valor_actual=row.pfs["ff_1m"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_espaciamiento_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        tf = _is_valid_nonneg(row, "total_frac")
        lc = _is_valid_num(row, "long_corrida")
        esp = _is_valid_num(row, "espaciamiento_mm")
        if tf is None or lc is None or lc <= 0 or esp is None:
            return (), True
        if esp < 0:
            return [rmr_finding(rl, oper, row, f"Espaciamiento ({esp} mm) negativo con dependencias válidas.", valor_actual=row.pfs["espaciamiento_mm"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_espaciamiento_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        tf = _is_valid_nonneg(row, "total_frac")
        lc = _is_valid_num(row, "long_corrida")
        esp = _is_valid_nonneg(row, "espaciamiento_mm")
        if tf is None or lc is None or lc <= 0 or esp is None:
            return (), True
        expected = rhu_dec(lc * Decimal(1000), 0) if tf == 0 else rhu_dec((lc / tf) * Decimal(1000), 0)
        if abs(esp - expected) > TOL_SPACING:
            return [rmr_finding(rl, oper, row, f"Espaciamiento ({esp} mm) no coincide con cálculo ({expected} mm).", valor_actual=row.pfs["espaciamiento_mm"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


# ─── §5. Clasificación de relleno y agua teórica ─────────────────────────────

def eval_clasif_relleno_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        rel = row.texts.get("relleno", "")
        if not rel or rel == "-1" or rel not in ctx.filling_class_lookup:
            return (), True
        cls_val = _is_valid_num(row, "clasificacion_relleno")
        if cls_val is None:
            return (), True
        expected_cls = ctx.filling_class_lookup[rel]
        if int(round_half_up(cls_val, 0)) != expected_cls:
            return [rmr_finding(rl, oper, row, f"Clasificación de Relleno ({cls_val}) no coincide con '{row.pfs['relleno'].raw}' (esperada: {expected_cls}).", valor_actual=row.pfs["clasificacion_relleno"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_presencia_agua_cod(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if "presencia_agua" in row.excel_errors:
            return (), True
        pf = row.pfs["presencia_agua"]
        agua = row.texts.get("presencia_agua", "")
        if pf.is_empty or pf.is_no_data:
            return (), False
        if agua not in pol.water:
            return [rmr_finding(rl, oper, row, f"Presencia de Agua '{pf.raw}' fuera de catálogo ISRM.", valor_actual=pf.raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_presencia_agua_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        agua = row.texts.get("presencia_agua", "")
        if row.a_dec is None or row.a_dec < 0 or not agua or agua == "-1" or agua not in pol.water:
            return (), True
        if row.a_dec < ctx.dry_threshold:
            expected = "CDC"
        elif row.a_dec < ctx.nf_threshold:
            expected = "DPH"
        else:
            expected = "WTM"
        if agua != expected:
            return [rmr_finding(rl, oper, row, f"Presencia de Agua '{agua}' no coincide con cota teórica '{expected}' (a={row.a_dec}m, seco<{ctx.dry_threshold}m, NF={ctx.nf_threshold}m).", valor_actual=row.pfs["presencia_agua"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


# ─── §6. Sub-ratings base ─────────────────────────────────────────────────────

def eval_r_resistencia_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        res = row.texts.get("resistencia", "")
        if not res or res not in pol.strength_scores:
            return (), True
        expected = Decimal(pol.strength_scores[res])
        findings: List = []
        any_present = False
        for col in ("r76_resistencia", "r89_resistencia"):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                if abs(val - expected) > TOL_LONG:
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) difiere de puntaje esperado ({expected}) para '{res}'.", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r_rqd_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        rqd_pct = _is_valid_num(row, "rqd_pct")
        if rqd_pct is None:
            return (), True
        if rqd_pct < 0 or rqd_pct > Decimal(100):
            return [rmr_finding(rl, oper, row, f"RQD% ({rqd_pct}%) fuera de [0, 100] para cálculo de sub-rating.", field_override="r76_rqd", valor_actual=row.pfs["rqd_pct"].raw)], False
        expected = Decimal(expected_rqd_rating(rqd_pct))
        findings = []
        any_present = False
        for col in ("r76_rqd", "r89_rqd"):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                if abs(val - expected) > TOL_LONG:
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) difiere de puntaje esperado ({expected}) para RQD={rqd_pct}%.", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r76_espaciamiento_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        esp = _is_valid_nonneg(row, "espaciamiento_mm")
        ok, val = _is_present_num_or_err_check(row, "r76_espaciamiento")
        if esp is None or not ok or val is None:
            return (), True
        expected = Decimal(expected_spacing_rating_76(esp))
        if abs(val - expected) > TOL_LONG:
            return [rmr_finding(rl, oper, row, f"r76_espaciamiento ({val}) difiere de esperado ({expected}) para S={esp}mm.", valor_actual=row.pfs["r76_espaciamiento"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r89_espaciamiento_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        esp = _is_valid_nonneg(row, "espaciamiento_mm")
        if esp is None:
            return (), True
        if esp > Decimal(2000):
            return [rmr_finding(rl, oper, row, f"Espaciamiento ({esp} mm) excede 2000 mm permitido en fórmula RMR'89.", valor_actual=row.pfs["espaciamiento_mm"].raw)], False
        ok, val = _is_present_num_or_err_check(row, "r89_espaciamiento")
        if not ok or val is None:
            return (), True
        expected = Decimal(expected_spacing_rating_89(esp))
        if abs(val - expected) > TOL_LONG:
            return [rmr_finding(rl, oper, row, f"r89_espaciamiento ({val}) difiere de esperado ({expected}) para S={esp}mm.", valor_actual=row.pfs["r89_espaciamiento"].raw)], False
        return (), False
    return evaluate_rmr_rows(snap, rule, policy, op, check)


# ─── §7. Sub-ratings de condición de juntas ───────────────────────────────────

def eval_r_abertura_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        ab = _is_valid_nonneg(row, "abertura_mm")
        if ab is None:
            return (), True
        exp76, exp89 = expected_aperture_ratings(ab)
        findings = []
        any_present = False
        for col, exp in (("r76_abertura", Decimal(exp76)), ("r89_abertura", Decimal(exp89))):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                if abs(val - exp) > TOL_LONG:
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) difiere de esperado ({exp}) para abertura={ab}mm.", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r_rugosidad_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        rug_num = _is_valid_num(row, "rugosidad")
        if rug_num is None:
            return (), True
        rug_int = int(round_half_up(rug_num, 0))
        if rug_int not in pol.roughness_scores_76:
            return (), True
        exp76 = Decimal(pol.roughness_scores_76[rug_int])
        exp89 = Decimal(pol.roughness_scores_89[rug_int])
        findings = []
        any_present = False
        for col, exp in (("r76_rugosidad", exp76), ("r89_rugosidad", exp89)):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                if abs(val - exp) > TOL_LONG:
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) difiere de esperado ({exp}) para rugosidad={rug_int}.", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r_relleno_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        esp = _is_valid_nonneg(row, "espesor_relleno")
        cls_val = _is_valid_num(row, "clasificacion_relleno")
        cls_int = int(round_half_up(cls_val, 0)) if cls_val is not None else None
        if cls_int not in (1, 2, 3):
            cls_int = ctx.filling_class_lookup.get(row.texts.get("relleno", ""))
        if esp is None or cls_int not in (1, 2, 3):
            return (), True
        exp76, exp89 = expected_filling_ratings(cls_int, esp)
        findings = []
        any_present = False
        for col, exp in (("r76_relleno", Decimal(exp76)), ("r89_relleno", Decimal(exp89))):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                if abs(val - exp) > TOL_LONG:
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) difiere de esperado ({exp}) para clase={cls_int}, esp={esp}mm.", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r_intemperismo_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        w = row.texts.get("intemperismo", "")
        if not w or w not in pol.weathering_scores_76:
            return (), True
        exp76 = Decimal(pol.weathering_scores_76[w])
        exp89 = Decimal(pol.weathering_scores_89[w])
        findings = []
        any_present = False
        for col, exp in (("r76_intemperismo", exp76), ("r89_intemperismo", exp89)):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                if abs(val - exp) > TOL_LONG:
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) difiere de esperado ({exp}) para intemperismo='{w}'.", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r_persistencia_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        findings = []
        indet = False
        for prefix in ("r76", "r89"):
            sub_cols = (f"{prefix}_abertura", f"{prefix}_rugosidad", f"{prefix}_relleno", f"{prefix}_intemperismo")
            vals: List[Decimal] = []
            missing = False
            for sc in sub_cols:
                ok, v = _is_present_num_or_err_check(row, sc)
                if not ok or v is None:
                    missing = True
                    break
                vals.append(v)
            if missing:
                indet = True
                continue
            per_col = f"{prefix}_persistencia"
            if per_col in row.excel_errors:
                indet = True
                continue
            expected = rhu_dec(sum(vals, Decimal(0)) / Decimal(4), 0)
            per_pf = row.pfs[per_col]
            per_val = row.nums[per_col]
            if per_pf.is_empty or per_pf.is_no_data:
                findings.append(rmr_finding(rl, oper, row, f"{per_col} vacío cuando sus 4 sub-ratings suman {sum(vals, Decimal(0))}.", field_override=per_col, valor_actual=per_pf.raw))
            elif per_pf.is_valid and per_val is not None:
                if abs(per_val - expected) > TOL_SUM:
                    findings.append(rmr_finding(rl, oper, row, f"{per_col} ({per_val}) difiere de promedio half-up ({expected}).", field_override=per_col, valor_actual=per_pf.raw))
            else:
                indet = True
        return findings, indet and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r_juntas_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        findings = []
        any_present = False
        for col in ("r76_juntas", "r89_juntas"):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                if val < 0 or val > Decimal(30):
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) fuera de rango permitido [0, 30].", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_r_juntas_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        findings = []
        indet = False
        for prefix in ("r76", "r89"):
            sub_cols = (f"{prefix}_persistencia", f"{prefix}_abertura", f"{prefix}_rugosidad", f"{prefix}_relleno", f"{prefix}_intemperismo")
            sub_vals: List[Optional[Decimal]] = [row.nums[c] if _is_present_num_or_err_check(row, c)[0] else None for c in sub_cols]
            if not any(v is not None for v in sub_vals):
                indet = True
                continue
            exp_sum = sum((v or Decimal(0)) for v in sub_vals)
            j_col = f"{prefix}_juntas"
            if j_col in row.excel_errors:
                indet = True
                continue
            j_pf = row.pfs[j_col]
            j_val = row.nums[j_col]
            if j_pf.is_empty or j_pf.is_no_data:
                if exp_sum > 0:
                    findings.append(rmr_finding(rl, oper, row, f"{j_col} vacío en Excel pero los 5 parámetros de juntas suman {exp_sum}.", field_override=j_col, valor_actual=j_pf.raw))
            elif j_pf.is_valid and j_val is not None:
                if Decimal(0) <= j_val <= Decimal(30) and abs(j_val - exp_sum) > TOL_SUM:
                    findings.append(rmr_finding(rl, oper, row, f"Descuadre en {j_col}: Excel registra {j_val} vs suma {exp_sum}.", field_override=j_col, valor_actual=j_pf.raw))
            else:
                indet = True
        return findings, indet and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


# ─── §8. Agua sub-rating, totales RMR y calidad de roca ───────────────────────

def eval_r_agua_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        agua = row.texts.get("presencia_agua", "")
        r76_res_ok, _ = _is_present_num_or_err_check(row, "r76_resistencia")
        r89_res_ok, _ = _is_present_num_or_err_check(row, "r89_resistencia")
        if not agua or agua not in pol.water_scores_76 or (not r76_res_ok and not r89_res_ok):
            return (), True
        findings = []
        any_present = False
        for col, scores in (("r76_agua", pol.water_scores_76), ("r89_agua", pol.water_scores_89)):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                exp = Decimal(scores[agua])
                if abs(val - exp) > TOL_LONG:
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) difiere de esperado ({exp}) para agua='{agua}'.", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rmr_total_lim(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        findings = []
        any_present = False
        for col in ("rmr76", "rmr89"):
            ok, val = _is_present_num_or_err_check(row, col)
            if ok and val is not None:
                any_present = True
                if val < 0 or val > Decimal(100):
                    findings.append(rmr_finding(rl, oper, row, f"{col} ({val}) fuera de rango permitido [0, 100].", field_override=col, valor_actual=row.pfs[col].raw))
        return findings, not any_present and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rmr_total_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        findings = []
        indet = False
        for prefix, tot_col in (("r76", "rmr76"), ("r89", "rmr89")):
            comp_cols = (f"{prefix}_resistencia", f"{prefix}_rqd", f"{prefix}_espaciamiento", f"{prefix}_juntas", f"{prefix}_agua")
            comp_vals: List[Optional[Decimal]] = [row.nums[c] if _is_present_num_or_err_check(row, c)[0] else None for c in comp_cols]
            if not any(v is not None for v in comp_vals):
                indet = True
                continue
            exp_sum = sum((v or Decimal(0)) for v in comp_vals)
            if tot_col in row.excel_errors:
                indet = True
                continue
            t_pf = row.pfs[tot_col]
            t_val = row.nums[tot_col]
            if t_pf.is_empty or t_pf.is_no_data:
                findings.append(rmr_finding(rl, oper, row, f"{tot_col} vacío en Excel cuando sus componentes suman {exp_sum}.", field_override=tot_col, valor_actual=t_pf.raw))
            elif t_pf.is_valid and t_val is not None:
                if Decimal(0) <= t_val <= Decimal(100) and abs(t_val - exp_sum) > TOL_SUM:
                    findings.append(rmr_finding(rl, oper, row, f"Descuadre en {tot_col}: Excel registra {t_val} vs suma componentes {exp_sum}.", field_override=tot_col, valor_actual=t_pf.raw))
            else:
                indet = True
        return findings, indet and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_calidad_roca_cal(snap: ValidationSnapshot, rule: RuleSpec, policy: PolicyCatalogs, op: Operation, outcomes) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        findings = []
        indet = False
        for rmr_col, q_col in (("rmr76", "r76_calidad_roca"), ("rmr89", "r89_calidad_roca")):
            ok, rmr_val = _is_present_num_or_err_check(row, rmr_col)
            if not ok or rmr_val is None or rmr_val < 0 or rmr_val > Decimal(100):
                indet = True
                continue
            if q_col in row.excel_errors:
                indet = True
                continue
            q_pf = row.pfs[q_col]
            q_txt = row.texts.get(q_col, "")
            if q_pf.is_empty or q_pf.is_no_data:
                indet = True
                continue
            exp_cls = expected_rock_class(rmr_val, pol)
            if q_txt != exp_cls.upper():
                findings.append(rmr_finding(rl, oper, row, f"{q_col} ('{q_pf.raw}') difiere de clase esperada '{exp_cls}' para {rmr_col}={rmr_val}.", field_override=q_col, valor_actual=q_pf.raw))
        return findings, indet and not findings
    return evaluate_rmr_rows(snap, rule, policy, op, check)


RMR_FORMULA_EVALUATORS: Dict[str, EvaluatorFn] = {
    "rmr.long.lim": eval_long_corrida_lim,
    "rmr.long.cal": eval_long_corrida_cal,
    "rmr.rec_pct.lim": eval_rec_pct_lim,
    "rmr.rec_pct.cal": eval_rec_pct_cal,
    "rmr.rqd_pct.lim": eval_rqd_pct_lim,
    "rmr.rqd_pct.cal": eval_rqd_pct_cal,
    "rmr.tot_frac.lim": eval_total_frac_lim,
    "rmr.tot_frac.cal": eval_total_frac_cal,
    "rmr.ff.lim": eval_ff_1m_lim,
    "rmr.ff.cal": eval_ff_1m_cal,
    "rmr.esp.lim": eval_espaciamiento_lim,
    "rmr.esp.cal": eval_espaciamiento_cal,
    "rmr.clasif_rel.cal": eval_clasif_relleno_cal,
    "rmr.agua.cod": eval_presencia_agua_cod,
    "rmr.agua.cal": eval_presencia_agua_cal,
    "rmr.r_res.cal": eval_r_resistencia_cal,
    "rmr.r_rqd.cal": eval_r_rqd_cal,
    "rmr.r76_esp.cal": eval_r76_espaciamiento_cal,
    "rmr.r89_esp.cal": eval_r89_espaciamiento_cal,
    "rmr.r_ab.cal": eval_r_abertura_cal,
    "rmr.r_rug.cal": eval_r_rugosidad_cal,
    "rmr.r_rel.cal": eval_r_relleno_cal,
    "rmr.r_int.cal": eval_r_intemperismo_cal,
    "rmr.r_per.cal": eval_r_persistencia_cal,
    "rmr.r_juntas.lim": eval_r_juntas_lim,
    "rmr.r_juntas.cal": eval_r_juntas_cal,
    "rmr.r_agua.cal": eval_r_agua_cal,
    "rmr.total.lim": eval_rmr_total_lim,
    "rmr.total.cal": eval_rmr_total_cal,
    "rmr.calidad.cal": eval_calidad_roca_cal,
}
