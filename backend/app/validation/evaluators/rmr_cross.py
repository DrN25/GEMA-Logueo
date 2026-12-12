"""RMR §§1-2 evaluators: existence/matching with LGG and inherited field fidelity."""
from __future__ import annotations

from decimal import Decimal
from typing import Any, Dict, Tuple

from app.validation.contracts import Operation, RuleSpec, ValidationSnapshot
from app.validation.engine import EvaluatorFn, EvaluatorResult
from app.validation.evaluators.rmr_common import (
    RMR_SCAN_FIELDS,
    RmrContext,
    RmrPreparedRow,
    TOL_DEC,
    evaluate_rmr_rows,
    prepare_rmr_context,
    rmr_finding,
    rmr_taladro_finding,
)
from app.validation.policy import PolicyCatalogs
from app.validation.rounding import round_half_up

_NUMERIC_HERITAGE_FIELDS: Tuple[Tuple[str, str, bool], ...] = (
    ("rec_m", "rec_m", False),
    ("rqd_m", "rqd_m", False),
    ("lrf_m", "lrf_m", False),
    ("frf", "frf", True),
    ("frac_nat", "frac_nat", True),
    ("abertura_mm", "abertura", False),
    ("jrc10", "jrc10", False),
    ("espesor_relleno", "espesor", False),
)

_CATEGORICAL_HERITAGE_FIELDS: Tuple[Tuple[str, str, str], ...] = (
    ("lito1", "lito1", "text"),
    ("lito2", "lito2", "text"),
    ("lito3", "lito3", "text"),
    ("resistencia", "resistencia", "text"),
    ("tipo_estructura", "tipo_est1", "text"),
    ("rugosidad", "rugosidad", "int"),
    ("relleno", "relleno1", "filling"),
    ("intemperismo", "intemperismo", "text"),
    ("campana", "campana", "year"),
)


def eval_rmr_taladro_no_lgg(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    ctx = prepare_rmr_context(snap, policy)
    if not ctx.rows:
        return EvaluatorResult.valid()
    if not ctx.has_lgg_sheet:
        return EvaluatorResult.indeterminate(count=len(ctx.rows))

    findings = []
    for tal_norm, rmr_rows in ctx.rmr_by_taladro.items():
        if tal_norm not in ctx.lgg_by_taladro or ctx.lgg_max_a.get(tal_norm, Decimal(0)) <= 0:
            findings.append(
                rmr_taladro_finding(
                    rule,
                    op,
                    rmr_rows[0],
                    f"Taladro sin LGG: '{rmr_rows[0].celda_padre}' registra datos en Validación RMR pero no existe o tiene avance 0 en LGG.",
                    valor_actual=rmr_rows[0].celda_padre,
                )
            )
    return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()


def eval_rmr_taladro_count_mismatch(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    ctx = prepare_rmr_context(snap, policy)
    if not ctx.rows:
        return EvaluatorResult.valid()
    if not ctx.has_lgg_sheet:
        return EvaluatorResult.indeterminate(count=len(ctx.rows))

    findings = []
    indet = 0
    for tal_norm, rmr_rows in ctx.rmr_by_taladro.items():
        lgg_runs = ctx.lgg_by_taladro.get(tal_norm, [])
        if not lgg_runs:
            indet += 1
            continue
        if len(rmr_rows) != len(lgg_runs):
            findings.append(
                rmr_taladro_finding(
                    rule,
                    op,
                    rmr_rows[0],
                    f"Inconsistencia total de corridas: '{rmr_rows[0].celda_padre}' registra {len(rmr_rows)} corridas en Validación RMR vs {len(lgg_runs)} corridas en LGG.",
                    valor_actual=len(rmr_rows),
                )
            )
    if findings:
        return EvaluatorResult.error(findings, indeterminate_count=indet)
    if indet > 0:
        return EvaluatorResult.indeterminate(count=indet)
    return EvaluatorResult.valid()


def eval_rmr_corrida_obl(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        findings = []
        checks = (
            ("sondaje", row.taladro, row.taladro.is_empty or row.taladro.is_no_data),
            ("corrida", row.corrida_pf, row.corrida_pf.is_empty or row.corrida_pf.is_no_data),
            ("de", row.de_pf, row.de_pf.is_empty or row.de_pf.is_no_data),
            ("a", row.a_pf, row.a_pf.is_empty or row.a_pf.is_no_data),
        )
        for col, pf, is_bad in checks:
            if col not in row.excel_errors and is_bad:
                findings.append(
                    rmr_finding(
                        rl,
                        oper,
                        row,
                        f"El campo clave '{col}' en RMR está vacío o marcado como -1.",
                        field_override=col,
                        valor_actual=pf.raw,
                    )
                )
        return findings, False

    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rmr_corrida_no_match(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        lgg_runs = ctx.lgg_by_taladro.get(row.taladro_norm, [])
        if not ctx.has_lgg_sheet or not lgg_runs or not row.has_valid_key:
            return (), True
        if row.matched_lgg is None:
            return [
                rmr_finding(
                    rl,
                    oper,
                    row,
                    f"Corrida RMR (#{row.corrida_num}, [{row.de_dec}, {row.a_dec}]) sin par en LGG para '{row.celda_padre}'.",
                    valor_actual=row.corrida_num,
                )
            ], False
        return (), False

    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rmr_corrida_interval_diff(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if row.matched_lgg is None or row.de_dec is None or row.a_dec is None:
            return (), True
        l_de = row.matched_lgg.de_dec
        l_a = row.matched_lgg.a_dec
        if abs(row.de_dec - l_de) > TOL_DEC or abs(row.a_dec - l_a) > TOL_DEC:
            return [
                rmr_finding(
                    rl,
                    oper,
                    row,
                    f"Tramo ({row.de_dec}-{row.a_dec}m) en RMR difiere de LGG ({l_de}-{l_a}m).",
                    valor_actual=f"{row.de_dec}-{row.a_dec}",
                )
            ], False
        return (), False

    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rmr_corrida_dup(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    ctx = prepare_rmr_context(snap, policy)
    if not ctx.rows:
        return EvaluatorResult.valid()

    seen_corridas = set()
    seen_intervals = set()
    findings = []
    indet = 0

    for row in ctx.rows:
        if not row.has_valid_key or row.de_dec is None or row.a_dec is None:
            indet += 1
            continue
        ckey = (row.taladro_norm, row.corrida_num)
        ikey = (row.taladro_norm, round_half_up(row.de_dec, 2), round_half_up(row.a_dec, 2))
        if ckey in seen_corridas or ikey in seen_intervals:
            findings.append(
                rmr_finding(
                    rule,
                    op,
                    row,
                    f"Corrida RMR duplicada (#{row.corrida_num}, {ikey[1]}-{ikey[2]}m) para el taladro '{row.celda_padre}'.",
                    valor_actual=row.corrida_num,
                )
            )
        else:
            seen_corridas.add(ckey)
            seen_intervals.add(ikey)

    if findings:
        return EvaluatorResult.error(findings, indeterminate_count=indet)
    if indet > 0:
        return EvaluatorResult.indeterminate(count=indet)
    return EvaluatorResult.valid()


def eval_rmr_excel_formula_errors(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        if not row.excel_errors:
            return (), False
        findings = []
        for col in RMR_SCAN_FIELDS:
            if col in row.excel_errors:
                raw_err = row.excel_errors[col]
                findings.append(
                    rmr_finding(
                        rl,
                        oper,
                        row,
                        f"Celda '{col}' contiene error de fórmula Excel o marcador inválido ({raw_err}).",
                        field_override=col,
                        valor_actual=raw_err,
                    )
                )
        return findings, False

    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rmr_numeric_heritage(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        lgg = row.matched_lgg
        if lgg is None:
            return (), True
        findings = []
        indet = False
        for rmr_col, lgg_col, is_int in _NUMERIC_HERITAGE_FIELDS:
            lgg_val: Any = lgg.int_vals.get(lgg_col) if is_int else lgg.num_vals.get(lgg_col)
            if lgg_val is None:
                indet = True
                continue
            if rmr_col in row.excel_errors:
                indet = True
                continue
            rmr_pf = row.pfs[rmr_col]
            rmr_num = row.nums[rmr_col]

            lgg_is_m1 = Decimal(str(lgg_val)) == -1
            if lgg_is_m1:
                if rmr_pf.is_empty or rmr_pf.is_no_data:
                    continue
                if rmr_pf.is_valid and rmr_num is not None:
                    findings.append(
                        rmr_finding(
                            rl,
                            oper,
                            row,
                            f"{rmr_col} en RMR ({rmr_num}) debería estar vacío o -1 según LGG (-1).",
                            field_override=rmr_col,
                            valor_actual=rmr_pf.raw,
                        )
                    )
                else:
                    indet = True
                continue

            # LGG >= 0
            if rmr_pf.is_empty or rmr_pf.is_no_data or not rmr_pf.is_valid or rmr_num is None:
                if rmr_pf.is_invalid:
                    indet = True
                else:
                    findings.append(
                        rmr_finding(
                            rl,
                            oper,
                            row,
                            f"{rmr_col} en RMR está vacío/-1 mientras LGG registra {lgg_val}.",
                            field_override=rmr_col,
                            valor_actual=rmr_pf.raw,
                        )
                    )
                continue

            if is_int:
                if int(round_half_up(rmr_num, 0)) != int(lgg_val):
                    findings.append(
                        rmr_finding(
                            rl,
                            oper,
                            row,
                            f"{rmr_col} en RMR ({rmr_num}) no coincide con LGG ({lgg_val}).",
                            field_override=rmr_col,
                            valor_actual=rmr_pf.raw,
                        )
                    )
            else:
                if abs(rmr_num - Decimal(str(lgg_val))) > TOL_DEC:
                    findings.append(
                        rmr_finding(
                            rl,
                            oper,
                            row,
                            f"{rmr_col} en RMR ({rmr_num}) no coincide con LGG ({lgg_val}).",
                            field_override=rmr_col,
                            valor_actual=rmr_pf.raw,
                        )
                    )
        return findings, indet

    return evaluate_rmr_rows(snap, rule, policy, op, check)


def eval_rmr_categorical_heritage(
    snap: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    outcomes: Dict[str, Any],
) -> EvaluatorResult:
    def check(row: RmrPreparedRow, ctx: RmrContext, pol: PolicyCatalogs, rl: RuleSpec, oper: Operation):
        lgg = row.matched_lgg
        if lgg is None:
            return (), True
        findings = []
        indet = False

        for rmr_col, lgg_col, kind in _CATEGORICAL_HERITAGE_FIELDS:
            if rmr_col in row.excel_errors:
                indet = True
                continue

            if kind == "int":
                l_val = lgg.int_vals.get(lgg_col)
                if l_val is None:
                    indet = True
                    continue
                r_pf = row.pfs[rmr_col]
                r_num = row.nums[rmr_col]
                if l_val == -1:
                    if r_pf.is_empty or r_pf.is_no_data:
                        continue
                    if r_pf.is_valid and r_num is not None:
                        findings.append(
                            rmr_finding(
                                rl, oper, row,
                                f"{rmr_col} en RMR ({r_num}) debería ser vacío/-1 según LGG (-1).",
                                field_override=rmr_col, valor_actual=r_pf.raw,
                            )
                        )
                else:
                    if r_pf.is_empty or r_pf.is_no_data or r_num is None or int(round_half_up(r_num, 0)) != l_val:
                        findings.append(
                            rmr_finding(
                                rl, oper, row,
                                f"{rmr_col} en RMR ({r_pf.raw}) difiere de LGG ({l_val}).",
                                field_override=rmr_col, valor_actual=r_pf.raw,
                            )
                        )
                continue

            if kind == "year":
                if row.raw.get("_has_campana_col") is False:
                    indet = True
                    continue
                if lgg.campana_status.value != "VALID" or lgg.campana_year is None:
                    indet = True
                    continue
                if row.campana_status.value in ("EMPTY", "NO_DATA") or (
                    row.campana_status.value == "VALID" and row.campana_year != lgg.campana_year
                ) or row.campana_status.value == "INVALID":
                    findings.append(
                        rmr_finding(
                            rl, oper, row,
                            f"campana en RMR ({row.campania_label}) difiere de LGG ({lgg.campana_year}).",
                            field_override=rmr_col, valor_actual=row.campania_label,
                        )
                    )
                continue

            # text or filling
            l_status, l_text = lgg.text_vals.get(lgg_col, (None, ""))
            if l_status is None or l_status.value in ("EMPTY", "INVALID"):
                indet = True
                continue
            r_pf = row.pfs[rmr_col]
            r_text = row.texts[rmr_col]

            if l_status.value == "NO_DATA":
                if r_pf.is_empty or r_pf.is_no_data:
                    continue
                findings.append(
                    rmr_finding(
                        rl, oper, row,
                        f"{rmr_col} en RMR ({r_pf.raw}) debería ser vacío/-1 según LGG (-1).",
                        field_override=rmr_col, valor_actual=r_pf.raw,
                    )
                )
                continue

            # LGG valid text
            if r_pf.is_empty or r_pf.is_no_data:
                findings.append(
                    rmr_finding(
                        rl, oper, row,
                        f"{rmr_col} en RMR está vacío/-1 mientras LGG registra '{l_text}'.",
                        field_override=rmr_col, valor_actual=r_pf.raw,
                    )
                )
                continue

            if kind == "filling":
                r_cmp = ctx.filling_canon_lookup.get(r_text, r_text)
                l_cmp = ctx.filling_canon_lookup.get(l_text, l_text)
            else:
                r_cmp = r_text
                l_cmp = l_text

            if r_cmp != l_cmp:
                findings.append(
                    rmr_finding(
                        rl, oper, row,
                        f"{rmr_col} en RMR ('{r_pf.raw}') difiere de LGG ('{l_text}').",
                        field_override=rmr_col, valor_actual=r_pf.raw,
                    )
                )

        return findings, indet

    return evaluate_rmr_rows(snap, rule, policy, op, check)


RMR_CROSS_EVALUATORS: Dict[str, EvaluatorFn] = {
    "rmr.taladro.no_lgg": eval_rmr_taladro_no_lgg,
    "rmr.taladro.count_mismatch": eval_rmr_taladro_count_mismatch,
    "rmr.corrida.obl": eval_rmr_corrida_obl,
    "rmr.corrida.no_match": eval_rmr_corrida_no_match,
    "rmr.corrida.interval_diff": eval_rmr_corrida_interval_diff,
    "rmr.corrida.dup": eval_rmr_corrida_dup,
    "rmr.herencia.excel_err": eval_rmr_excel_formula_errors,
    "rmr.herencia.num_diff": eval_rmr_numeric_heritage,
    "rmr.herencia.cat_diff": eval_rmr_categorical_heritage,
}
