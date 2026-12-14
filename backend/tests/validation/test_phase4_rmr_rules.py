"""Phase 4 SSOT tests for Validación RMR (04_01 §§1-8), Excel adapter, and calculator parity."""
from __future__ import annotations

import copy
from typing import Any, Dict, List

from app.calculator import calculate_row_rmr, resolve_filling_class
from app.validation.contracts import Operation, RuleStatus, ValidationSnapshot
from app.validation.service import get_validation_service


def _valid_lgg_run(
    *,
    corrida: int = 1,
    de: float = 0.0,
    a: float = 1.5,
    lito1: str = "MZB",
    lito2: str = "MZB",
    lito3: str = "MZB_EQ",
    res: Any = "R4",
    abertura: Any = 2.0,
    rugosidad: Any = 4,
    relleno1: Any = "ca",
    espesor: Any = 2.0,
    intemperismo: Any = "SWD",
    rec_m: Any = 1.5,
    rqd_m: Any = 0.35,
    lrf_m: Any = 0.2,
    frf: Any = 5,
    frac_nat: Any = 3,
    jrc10: Any = 7,
    campana: Any = 2025,
) -> Dict[str, Any]:
    return {
        "taladro": "DDGT-CBIS26-001",
        "corrida": corrida,
        "de": de,
        "a": a,
        "rec_m": rec_m,
        "rqd_m": rqd_m,
        "lrf_m": lrf_m,
        "small_frag_m": 0.2,
        "frf": frf,
        "frac_nat": frac_nat,
        "frac_buz30": frac_nat if isinstance(frac_nat, int) and frac_nat >= 0 else frac_nat,
        "frac_buz60": 0,
        "frac_buz90": 0,
        "lito1": lito1,
        "lito2": lito2,
        "lito3": lito3,
        "resistencia": res,
        "tipo_est1": "JN",
        "tipo_est2": -1,
        "abertura": abertura,
        "rugosidad": rugosidad,
        "jrc10": jrc10,
        "relleno1": relleno1,
        "relleno2": -1,
        "espesor": espesor,
        "intemperismo": intemperismo,
        "agua_obs": "CDC",
        "geologo": "GEO",
        "comentarios": "",
        "campana": campana,
    }


def _valid_rmr_row(**overrides: Any) -> Dict[str, Any]:
    # Matching C1 = [0.0, 1.5] with NF default = 97.0 (dry < 92 -> CDC)
    # R4->7, RQD 23%->6, TF=8, FF=5, S=188mm -> sp76=12, sp89=8
    # ab=2.0->1/1, rug=4->4/5, rel=ca(2.0)->2/2, int=SWD->4/5 => p76=3, J76=14; p89=3, J89=16
    # water=CDC->10/15 => RMR76 = 7+6+12+14+10 = 49 (Regular), RMR89 = 7+6+8+16+15 = 52 (Regular)
    base: Dict[str, Any] = {
        "sondaje": "DDGT-CBIS26-001",
        "corrida": 1,
        "de": 0.0,
        "a": 1.5,
        "long_corrida": 1.5,
        "rec_m": 1.5,
        "rec_pct": 100,
        "rqd_m": 0.35,
        "rqd_pct": 23,
        "lrf_m": 0.2,
        "frf": 5,
        "frac_nat": 3,
        "total_frac": 8,
        "ff_1m": 5,
        "espaciamiento_mm": 188,
        "lito1": "MZB",
        "lito2": "MZB",
        "lito3": "MZB_EQ",
        "resistencia": "R4",
        "tipo_estructura": "JN",
        "abertura_mm": 2.0,
        "rugosidad": 4,
        "jrc10": 7,
        "relleno": "ca",
        "clasificacion_relleno": 1,
        "espesor_relleno": 2.0,
        "intemperismo": "SWD",
        "presencia_agua": "CDC",
        "campana": 2025,
        "r76_resistencia": 7,
        "r76_rqd": 6,
        "r76_espaciamiento": 12,
        "r76_abertura": 1,
        "r76_rugosidad": 4,
        "r76_relleno": 2,
        "r76_intemperismo": 4,
        "r76_persistencia": 3,
        "r76_juntas": 14,
        "r76_agua": 10,
        "rmr76": 49,
        "r76_calidad_roca": "Regular",
        "r89_resistencia": 7,
        "r89_rqd": 6,
        "r89_espaciamiento": 8,
        "r89_abertura": 1,
        "r89_rugosidad": 5,
        "r89_relleno": 2,
        "r89_intemperismo": 5,
        "r89_persistencia": 3,
        "r89_juntas": 16,
        "r89_agua": 15,
        "rmr89": 52,
        "r89_calidad_roca": "Regular",
    }
    base.update(overrides)
    return base


def _eval_rmr(
    rmr_rows: List[Dict[str, Any]],
    *,
    lgg_runs: List[Dict[str, Any]] | None = None,
    taladro: str = "DDGT-CBIS26-001",
    op: Operation = Operation.EXCEL_REVIEW,
    metadata: Dict[str, Any] | None = None,
):
    if lgg_runs is None:
        lgg_runs = [_valid_lgg_run(corrida=1, de=0.0, a=1.5)]
    meta = {"has_lgg_sheet": bool(lgg_runs), **(metadata or {})}
    snap = ValidationSnapshot(
        taladro=taladro,
        proyecto="Ferrobamba",
        lgg_runs=copy.deepcopy(lgg_runs),
        rmr_rows=copy.deepcopy(rmr_rows),
        metadata=meta,
    )
    return get_validation_service().evaluate_taladro(snap, op)


def _rmr_findings(res) -> list:
    return [f for f in res.findings if f.module == "Validación RMR"]


def _rmr_codes(res) -> set[str]:
    return {f.rule_code for f in _rmr_findings(res)}


def test_front_and_save_do_not_emit_rmr_findings():
    broken_rmr = _valid_rmr_row(sondaje="", rmr76=999)
    for op in (Operation.PREVIEW, Operation.SAVE):
        res = _eval_rmr([broken_rmr], op=op)
        assert _rmr_findings(res) == []


def test_valid_baseline_has_zero_rmr_findings():
    res = _eval_rmr([_valid_rmr_row()])
    assert _rmr_findings(res) == []


def test_sec1_existence_and_matching():
    # TC.rmr_existencia.002: taladro in RMR without LGG
    res_nolgg = _eval_rmr(
        [_valid_rmr_row(sondaje="FEGT99-999")],
        lgg_runs=[_valid_lgg_run()],
        metadata={"has_lgg_sheet": True},
    )
    assert "rmr_taladro.CRU.1" in _rmr_codes(res_nolgg)

    # TC.rmr_existencia.003: count mismatch (2 in LGG vs 1 in RMR)
    two_lgg = [_valid_lgg_run(corrida=1, de=0.0, a=1.5), _valid_lgg_run(corrida=2, de=1.5, a=3.0)]
    res_cnt = _eval_rmr([_valid_rmr_row()], lgg_runs=two_lgg)
    assert "rmr_taladro.CRU.2" in _rmr_codes(res_cnt)

    # TC.rmr_existencia.004: extra corrida #3 in RMR without match
    res_nomatch = _eval_rmr(
        [_valid_rmr_row(), _valid_rmr_row(corrida=2, de=1.5, a=3.0), _valid_rmr_row(corrida=3, de=3.0, a=4.5)],
        lgg_runs=two_lgg,
    )
    assert "rmr_corrida.CRU.1" in _rmr_codes(res_nomatch)

    # TC.rmr_existencia.005: same corrida #2 with altered de/a [1.55, 3.00]
    res_intdiff = _eval_rmr(
        [_valid_rmr_row(), _valid_rmr_row(corrida=2, de=1.55, a=3.0)],
        lgg_runs=two_lgg,
    )
    assert "rmr_corrida.CRU.2" in _rmr_codes(res_intdiff)

    # TC.rmr_existencia.006: key blank / -1 -> VACIO on missing field
    res_obl = _eval_rmr([_valid_rmr_row(corrida=-1, de="")])
    assert "rmr_corrida.OBL.1" in _rmr_codes(res_obl)
    assert res_obl.outcomes["rmr.rmr_corrida.CRU.1"].status == RuleStatus.INDETERMINADO

    # TC.rmr_existencia.007: duplicate corrida / interval in RMR
    res_dup = _eval_rmr([_valid_rmr_row(), _valid_rmr_row()], lgg_runs=two_lgg)
    assert "rmr_corrida.CRU.3" in _rmr_codes(res_dup)

    # TC.rmr_existencia.008: OVD corrida with -1 in LGG copied as "" in Excel
    ovd_lgg = [_valid_lgg_run(lito1="OVD", lito2="OVD", lito3="OVD", res=-1, rqd_m=-1, lrf_m=-1, frf=-1, frac_nat=-1, abertura=-1, rugosidad=-1, jrc10=-1, relleno1=-1, espesor=-1, intemperismo=-1)]
    ovd_rmr = _valid_rmr_row(
        lito1="OVD", lito2="OVD", lito3="OVD",
        resistencia="", rqd_m="", rqd_pct="", lrf_m="", frf="", frac_nat="",
        total_frac="", ff_1m="", espaciamiento_mm="", abertura_mm="", rugosidad="",
        jrc10="", relleno="", clasificacion_relleno="", espesor_relleno="", intemperismo="",
        r76_resistencia="", r76_rqd="", r76_espaciamiento="", r76_abertura="", r76_rugosidad="",
        r76_relleno="", r76_intemperismo="", r76_persistencia="", r76_juntas="", r76_agua="",
        rmr76="", r76_calidad_roca="",
        r89_resistencia="", r89_rqd="", r89_espaciamiento="", r89_abertura="", r89_rugosidad="",
        r89_relleno="", r89_intemperismo="", r89_persistencia="", r89_juntas="", r89_agua="",
        rmr89="", r89_calidad_roca="",
    )
    assert _rmr_findings(_eval_rmr([ovd_rmr], lgg_runs=ovd_lgg)) == []


def test_sec2_formula_errors_and_heritage_fidelity():
    # TC.rmr_herencia.003 & 004: Excel errors (#VALUE!, CHECK, ERROR, FALSE)
    res_err = _eval_rmr([_valid_rmr_row(total_frac="#VALUE!", rec_m="CHECK", r76_calidad_roca=False)])
    err_cols = {f.field for f in _rmr_findings(res_err) if f.rule_code == "rmr_herencia.LIM.1"}
    assert {"total_frac", "rec_m", "r76_calidad_roca"} <= err_cols

    # TC.rmr_herencia.005 & 006: numerical & categorical heritage diff
    res_diff = _eval_rmr([_valid_rmr_row(rqd_m=0.7, lito1="LMT")])
    assert "rmr_herencia.CRU.1" in _rmr_codes(res_diff)
    assert "rmr_herencia.CRU.2" in _rmr_codes(res_diff)

    # TC.rmr_herencia.007: whitespace/case & alias equivalent on filling
    assert _rmr_findings(_eval_rmr([_valid_rmr_row(relleno=" CA ")])) == []
    assert _rmr_findings(_eval_rmr([_valid_rmr_row(relleno="Calcita")])) == []


def test_sec3_4_derived_metrics_fractures_and_pend_rmr_08():
    # TC.rmr_metricas.002: exact .5 half-up (0.60 / 1.60 = 37.5 -> 38)
    lgg_16 = [_valid_lgg_run(de=0.0, a=1.6, rec_m=1.6, rqd_m=0.6)]
    rmr_16 = _valid_rmr_row(a=1.6, long_corrida=1.6, rec_m=1.6, rec_pct=100, rqd_m=0.6, rqd_pct=38, r76_rqd=8, r89_rqd=8, rmr76=51, rmr89=54)
    assert _rmr_codes(_eval_rmr([rmr_16], lgg_runs=lgg_16)) & {"rec_pct.CAL.1", "rqd_pct.CAL.1", "long_corrida.CAL.1"} == set()
    rmr_36 = _valid_rmr_row(a=1.6, long_corrida=1.6, rec_m=1.6, rec_pct=100, rqd_m=0.6, rqd_pct=36)
    assert "rqd_pct.CAL.1" in _rmr_codes(_eval_rmr([rmr_36], lgg_runs=lgg_16))

    # TC.rmr_metricas.003 & 004: long_corrida tampered & > 1.60
    assert "long_corrida.CAL.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(de=39.1, a=40.3, long_corrida=1.6)]))
    assert "long_corrida.LIM.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(a=1.61, long_corrida=1.61)]))

    # TC.rmr_metricas.006 & 007: rec > long & rqd > rec
    assert "rec_pct.LIM.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(rec_m=1.6, rec_pct=107)]))
    assert "rqd_pct.LIM.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(rec_m=0.8, rqd_m=1.0)]))

    # TC.rmr_fracturacion.004: spacing tolerance 2mm vs 3mm (expected S=188: 190 ok, 191 error)
    assert "espaciamiento_mm.CAL.1" not in _rmr_codes(_eval_rmr([_valid_rmr_row(espaciamiento_mm=190)]))
    assert "espaciamiento_mm.CAL.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(espaciamiento_mm=191)]))

    # TC.rmr_fracturacion.005 & 006: negative root cause vs suppression on negative FRF
    assert "espaciamiento_mm.LIM.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(espaciamiento_mm=-10)]))
    res_sup = _eval_rmr([_valid_rmr_row(frf=-1, total_frac=-1)], lgg_runs=[_valid_lgg_run(frf=-1)])
    assert "total_frac.LIM.1" not in _rmr_codes(res_sup)

    # TC.rmr_fracturacion.007 / PEND.RMR.08: total_frac = 0 with ff_1m = 5 caught!
    lgg_z = [_valid_lgg_run(lrf_m=0.0, frf=0, frac_nat=0)]
    rmr_z = _valid_rmr_row(lrf_m=0.0, frf=0, frac_nat=0, total_frac=0, ff_1m=5, espaciamiento_mm=1500)
    assert "ff_1m.CAL.1" in _rmr_codes(_eval_rmr([rmr_z], lgg_runs=lgg_z))


def test_sec5_to_8_water_subratings_totals_and_nf_config():
    # TC.rmr_derivados.002 & 003: case-insensitive filling + unknown -> INDETERMINADO
    assert "clasificacion_relleno.CAL.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(relleno="qz", clasificacion_relleno=1)]))
    assert _rmr_codes(_eval_rmr([_valid_rmr_row(relleno="cwf", clasificacion_relleno=3)])) & {"clasificacion_relleno.CAL.1"} == set()
    res_unk = _eval_rmr([_valid_rmr_row(relleno="XYZ", clasificacion_relleno=1)])
    assert res_unk.outcomes["rmr.clasificacion_relleno.CAL.1"].status == RuleStatus.INDETERMINADO

    # TC.rmr_derivados.006 / PEND.RMR.02: NF = 80 (dry=75, nf=80) -> a=76 is DPH!
    res_nf80 = _eval_rmr(
        [_valid_rmr_row(de=74.5, a=76.0, presencia_agua="DPH")],
        lgg_runs=[_valid_lgg_run(de=74.5, a=76.0)],
        metadata={"dry_threshold": 75.0, "nf_threshold": 80.0},
    )
    assert "presencia_agua.CAL.1" not in _rmr_codes(res_nf80)
    assert "presencia_agua.COD.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(presencia_agua="SECO")]))

    # TC.rmr_base.005 & 006: RMR'89 spacing piecewise 849->13, 850->14, 2001->ALERTA
    assert "r89_espaciamiento.CAL.1" not in _rmr_codes(_eval_rmr([_valid_rmr_row(espaciamiento_mm=849, r89_espaciamiento=13)]))
    assert "r89_espaciamiento.CAL.1" not in _rmr_codes(_eval_rmr([_valid_rmr_row(espaciamiento_mm=850, r89_espaciamiento=14)]))
    assert "r89_espaciamiento.CAL.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(espaciamiento_mm=2001)]))

    # TC.rmr_juntas.008 & 011 & 012: persistencia half-up .5 -> 3, juntas mismatch, joints range
    assert "r_persistencia.CAL.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(r76_persistencia=2)]))  # (1+4+2+4)/4=2.75->3
    assert "r_juntas.CAL.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(r89_juntas=22)]))
    assert "r_juntas.LIM.2" in _rmr_codes(_eval_rmr([_valid_rmr_row(r76_juntas=32)]))

    # TC.rmr_total.002 & 003 & 005 & 006: WTM in '76=7, OVD without r_res skips r_agua, totals mismatch/range
    res_wtm = _eval_rmr([_valid_rmr_row(de=96.0, a=97.5, presencia_agua="WTM", r76_agua=4)], lgg_runs=[_valid_lgg_run(de=96.0, a=97.5)])
    assert "r_agua.CAL.1" in _rmr_codes(res_wtm)

    res_ovd_agua = _eval_rmr([_valid_rmr_row(lito1="OVD", resistencia="", r76_resistencia="", r89_resistencia="", presencia_agua="CDC", r76_agua="", r89_agua="")])
    assert res_ovd_agua.outcomes["rmr.r_agua.CAL.1"].status == RuleStatus.INDETERMINADO

    assert "rmr_total.CAL.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(rmr76=45)]))
    assert "rmr_total.LIM.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(rmr89=105)]))
    assert "calidad_roca.CAL.1" in _rmr_codes(_eval_rmr([_valid_rmr_row(r76_calidad_roca="Buena")]))


def test_calculator_and_excel_rmr_integration():
    # calculator.py: unknown filling returns error; 'ep' lowercase returns class 2 (4pts <= 5mm); perf<=0 errors
    assert resolve_filling_class("XYZ") is None
    assert resolve_filling_class("ep") == 2
    res_bad_fill = calculate_row_rmr({
        "de": 0, "a": 1.5, "rec_m": 1.5, "rqd_m": 0.35, "lrf_m": 0.2,
        "frac_nat": 3, "abertura": 2.0, "rugosidad": 4, "espesor": 2.0,
        "lito1": "MZB", "resistencia": "R4", "tipo_est1": "JN",
        "intemperismo": "SWD", "relleno1": "XYZ", "agua_obs": "CDC",
    })
    assert "error" in res_bad_fill

    # Excel workbook integration via read_rmr_sheet -> _raw_dict -> SSOT validate_rmr_sheet_data
    # System SSOT NF = 97.0m (dry < 92.0m, DPH 92-97m, WTM >= 97m), independent of DATOS LG sheet,
    # plus missing Campana col stays INDETERMINADO and restarted Corrida=1 matches exact (de, a).
    from openpyxl import Workbook
    from app.validator import validate_rmr_sheet_data

    wb = Workbook()
    ws_rmr = wb.active
    ws_rmr.title = "Validación_RMR"
    ws_rmr.append([
        "Sondaje", "Corrida", "Lito 1", "Lito 2", "Lito 3", "Desde", "Hasta", "Long Corrida",
        "Rec m", "Rec %", "RQD m", "RQD %", "LRF m", "FRF", "Frac Nat", "Total Fracturas",
        "FF/1m", "Espaciamiento mm", "Resistencia", "Tipo Estructura", "Abertura mm",
        "Rugosidad", "Relleno", "Clasificación Relleno", "Intemperismo", "JRC10",
        "Espesor Relleno", "Presencia Agua",
        "Resistencia", "RQD", "Espaciamiento", "Abertura", "Rugosidad", "Relleno",
        "Intemperismo", "Persistencia", "Condición de Juntas", "Agua", "RMR 76 Total", "Calidad de Roca",
        "Resistencia", "RQD", "Espaciamiento", "Abertura", "Rugosidad", "Relleno",
        "Intemperismo", "Persistencia", "Condición de Juntas", "Agua", "RMR 89 Total", "Calidad de Roca",
    ])
    ws_rmr.append([
        "DDGT-CBIS26-001", 1, "MZB", "MZB", "MZB_EQ", 91.5, 93.0, 1.5,
        1.5, 100, 0.35, 23, 0.2, 5, 3, "#VALUE!",
        5, 188, "R4", "JN", 2.0,
        4, "qz", 1, "SWD", 7,
        2.0, "DPH",
        7, 6, 12, 1, 4, 2, 4, 3, 14, 7, 46, "Regular",
        7, 6, 8, 1, 5, 2, 5, 3, 16, 10, 47, "Regular",
    ])
    lgg_runs = [
        _valid_lgg_run(corrida=1, de=0.0, a=1.5, relleno1="ca"),
        _valid_lgg_run(corrida=1, de=91.5, a=93.0, relleno1="qz"),
    ]
    resumen: Dict[str, Any] = {}
    inc: List[Dict[str, Any]] = []
    r_cnt = {"total_ok": 0, "total_vacios": 0, "total_sin_informacion": 0, "total_advertencias": 0, "total_alertas": 0}
    total = validate_rmr_sheet_data(ws_rmr, lgg_runs, resumen, inc, r_cnt)
    assert total == 1
    codes = {i.get("rule_code") for i in inc}
    # Raw #VALUE! survived, 'qz' != clasif 1 caught, SSOT NF=97 (DPH @ 93m) honored,
    # missing Campana column does NOT trigger rmr_herencia.CRU.2, and restarted Corrida=1 matched (91.5, 93.0)
    assert "rmr_herencia.LIM.1" in codes
    assert "clasificacion_relleno.CAL.1" in codes
    assert "presencia_agua.CAL.1" not in codes
    assert "rmr_herencia.CRU.2" not in codes
    assert "rmr_herencia.CRU.1" not in codes


def test_calculator_si_minus_one_scores_zero_without_error():
    base = {
        "de": 0.0, "a": 1.2, "rec_m": 0.8, "rqd_m": 0.7, "lrf_m": 0.0,
        "frac_nat": 0, "abertura": 2.0, "rugosidad": 2, "espesor": 2.0,
        "lito1": "OVD", "resistencia": "R1", "tipo_est1": "JN",
        "intemperismo": "SWD", "relleno1": "ca", "agua_obs": "DPH",
    }
    # Caso SE con abertura=-1, espesor=-1, relleno1='-1'
    res_se = calculate_row_rmr({**base, "tipo_est1": "SE", "abertura": -1, "espesor": -1, "relleno1": "-1"})
    assert "error" not in res_se
    assert res_se["scores"]["juntas_76"] == 0
    assert res_se["scores"]["juntas_89"] == 0

    # relleno1='-1' con espesor=0 aporta 0
    res_rel = calculate_row_rmr({**base, "abertura": 0, "espesor": 0, "relleno1": "-1"})
    assert "error" not in res_rel
    assert res_rel["scores"]["relleno_76"] == 0
    assert res_rel["scores"]["relleno_89"] == 0

    # relleno mineral con espesor=-1 aporta 0
    res_esp = calculate_row_rmr({**base, "espesor": -1, "relleno1": "ca"})
    assert "error" not in res_esp
    assert res_esp["scores"]["relleno_76"] == 0
    assert res_esp["scores"]["relleno_89"] == 0

    # resistencia='-1' y rugosidad=-1 aportan 0
    res_rr = calculate_row_rmr({**base, "resistencia": "-1", "rugosidad": -1})
    assert "error" not in res_rr
    assert res_rr["scores"]["resistencia"] == 0
    assert res_rr["scores"]["rugosidad_76"] == 0

    # Celda vacía o rqd_m=-1 siguen dando error
    assert "error" in calculate_row_rmr({**base, "espesor": ""})
    assert "error" in calculate_row_rmr({**base, "rqd_m": -1})
