"""Phase 2 tests: exhaustive LGG (02_01 §§1-29) SSOT rule coverage, tri-state gating, and Front/Back parity."""
from __future__ import annotations

import pytest

from app.validation.adapters.payload_adapter import snapshot_from_payload
from app.validation.contracts import Operation, RuleStatus, Severity
from app.validation.service import get_validation_service


def _valid_row(**overrides) -> dict:
    row = {
        "corrida": 1,
        "de": 0.0,
        "a": 1.5,
        "rec_m": 1.4,
        "rqd_m": 0.9,
        "lrf_m": 0.5,
        "frf": 11,
        "small_frag_m": 0.0,
        "frac_nat": 3,
        "frac_buz30": 1,
        "frac_buz60": 1,
        "frac_buz90": 1,
        "lito1": "MZB",
        "lito2": "MZB",
        "lito3": "MZB_EQ",
        "resistencia": "R4",
        "intemperismo": "SWD",
        "tipo_est1": "JN",
        "tipo_est2": "-1",
        "relleno1": "cwf",
        "relleno2": "-1",
        "abertura": 0.5,
        "espesor": 0.0,
        "rugosidad": 6,
        "jrc10": 9.0,
        "agua_obs": "CDC",
        "geologo": "J.PEREZ",
        "campana": "2026",
        "comentarios": "",
    }
    row.update(overrides)
    return row


def _eval(rows, *, proyecto="Ferrobamba", op=Operation.PREVIEW, extra_collar=None):
    svc = get_validation_service()
    max_a = max(
        (float(r["a"]) for r in rows if isinstance(r, dict) and isinstance(r.get("a"), (int, float)) and float(r["a"]) > 0),
        default=1.5,
    )
    payload = {
        "name": "FEGT26-001",
        "proyecto": proyecto,
        "geologo": "J.PEREZ",
        "diametro": "HQ3",
        "inclinacion": -60.0,
        "campana": "2026",
        "collar_este": 790000.0,
        "collar_norte": 8440000.0,
        "collar_cota": 4200.0,
        "prof_final_eoh": max_a,
        "corridas": rows,
        "surveys": [],
        "discontinuidades": [],
        "ensayos_plt": [],
    }
    if extra_collar:
        payload.update(extra_collar)
    return svc.evaluate_taladro(snapshot_from_payload(payload), op)


def _codes(result):
    return {f.rule_code for f in result.findings}


def _back_codes(result):
    return {f.to_back_dict()["rule_code"] for f in result.findings}


def test_canonical_row_is_100_percent_valid_across_operations():
    for op in (Operation.PREVIEW, Operation.SAVE, Operation.EXCEL_REVIEW):
        res = _eval([_valid_row()], op=op)
        assert res.can_save is True
        assert res.findings == []
        non_val = [k for k, o in res.outcomes.items() if o.status != RuleStatus.VALIDO]
        assert non_val == []


@pytest.mark.parametrize(
    "case_id,rows,expected_front,expected_back,expected_field,expected_sev,expected_can_save",
    [
        # §1 de + §2 a
        ("de.empty", [_valid_row(de="")], "lgg.de.OBL.1", "de.OBL.2", "de", Severity.VACIO, False),
        ("de.m1", [_valid_row(de="-1")], "lgg.de.OBL.1", "de.OBL.2", "de", Severity.VACIO, False),
        ("de.neg", [_valid_row(de=-0.5)], "lgg.de.COD.4", "de.LIM.1", "de", Severity.ALERTA, False),
        ("de.init_nz", [_valid_row(de=0.5, a=2.0)], "lgg.de.COD.1", "de.COD.2", "de", Severity.ALERTA, False),
        ("de.gap", [_valid_row(de=0.0, a=1.5), _valid_row(corrida=2, de=1.6, a=3.0)], "lgg.de.COD.6", "de.CRU.1", "de", Severity.ALERTA, False),
        ("de.overlap", [_valid_row(de=0.0, a=1.5), _valid_row(corrida=2, de=1.2, a=2.7)], "lgg.de.COD.7", "de.CRU.2", "de", Severity.ALERTA, False),
        ("de.deep", [_valid_row(de=750.0, a=751.5)], "lgg.de.COD.8", "de.COD.9", "de", Severity.ADVERTENCIA, False),
        ("a.empty", [_valid_row(a="")], "lgg.a.OBL.1", "a.OBL.2", "a", Severity.VACIO, False),
        ("a.le_de", [_valid_row(de=1.0, a=1.0)], "lgg.a.COD.4", "a.CRU.1", "a", Severity.ALERTA, False),
        ("a.gt_160", [_valid_row(de=0.0, a=1.61)], "lgg.a.COD.5", "a.CRU.2", "a", Severity.ALERTA, False),
        ("a.deep", [_valid_row(corrida=i + 1, de=i * 1.5, a=(i + 1) * 1.5, rec_m=1.5, rqd_m=0.9, lrf_m=0.6, frf=13) for i in range(500)], "lgg.a.COD.9", "a.COD.10", "a", Severity.ADVERTENCIA, True),
        # §3 rec_m
        ("rec.empty", [_valid_row(rec_m="")], "lgg.rec_m.OBL.1", "rec_m.OBL.2", "rec_m", Severity.VACIO, False),
        ("rec.gt_perf", [_valid_row(rec_m=1.6)], "lgg.rec_m.COD.4", "rec_m.CRU.1", "rec_m", Severity.ALERTA, False),
        ("rec.sum_lt", [_valid_row(rec_m=1.4, rqd_m=0.5, lrf_m=0.5, small_frag_m=0.1)], "lgg.rec_m.COD.39", "rec_m.COD.40", "rec_m", Severity.ADVERTENCIA, True),
        ("rec.sum_gt", [_valid_row(rec_m=1.4, rqd_m=0.9, lrf_m=0.4, frf=9, small_frag_m=0.2)], "lgg.rec_m.COD.12", "small_frag_m.CRU.2", "small_frag_m", Severity.ADVERTENCIA, True),
        ("rec.rqd_sf_gt_rec", [_valid_row(rec_m=1.4, rqd_m=1.0, lrf_m=0.0, frf=0, small_frag_m=0.5)], "lgg.rec_m.COD.10", "rec_m.COD.11", "small_frag_m", Severity.ALERTA, False),
        # §4 rqd_m
        ("rqd.empty", [_valid_row(rqd_m="")], "lgg.rqd_m.OBL.1", "rqd_m.OBL.2", "rqd_m", Severity.VACIO, False),
        ("rqd.lt_10cm", [_valid_row(rqd_m=0.05)], "lgg.rqd_m.COD.5", "rqd_m.COD.6", "rqd_m", Severity.ALERTA, False),
        ("rqd.gt_rec", [_valid_row(rqd_m=1.45)], "lgg.rqd_m.COD.3", "rqd_m.CRU.1", "rqd_m", Severity.ALERTA, False),
        ("rqd.high_r01", [_valid_row(rqd_m=1.3, lrf_m=0.1, frf=3, resistencia="R1", intemperismo="HWA")], "lgg.rqd_m.COD.7", "rqd_m.COD.8", "resistencia", Severity.ADVERTENCIA, True),
        ("rqd.high_cwc", [_valid_row(rqd_m=1.3, lrf_m=0.1, frf=3, resistencia="R1", intemperismo="CWC", relleno1="-1")], "lgg.rqd_m.COD.11", "rqd_m.COD.12", "intemperismo", Severity.ADVERTENCIA, True),
        ("rqd.high_rs", [_valid_row(rqd_m=1.3, lrf_m=0.1, frf=3, resistencia="R0", intemperismo="RS", relleno1="-1")], "lgg.rqd_m.COD.13", "rqd_m.COD.14", "intemperismo", Severity.ALERTA, False),
        ("rqd.low_r56", [_valid_row(rqd_m=0.2, lrf_m=0.5, frf=11, small_frag_m=0.7, resistencia="R5", intemperismo="SWD")], "lgg.rqd_m.COD.15", "rqd_m.COD.16", "resistencia", Severity.ADVERTENCIA, True),
        ("rqd.low_swd", [_valid_row(rqd_m=0.2, lrf_m=0.5, frf=11, small_frag_m=0.7, resistencia="R4", intemperismo="SWD")], "lgg.rqd_m.COD.19", "rqd_m.COD.20", "intemperismo", Severity.ADVERTENCIA, True),
        ("rqd.low_uwf", [_valid_row(rqd_m=0.2, lrf_m=0.5, frf=11, small_frag_m=0.7, resistencia="R5", intemperismo="UWF")], "lgg.rqd_m.COD.21", "rqd_m.COD.22", "intemperismo", Severity.ALERTA, False),
        ("rqd.high_fr", [_valid_row(rqd_m=1.4, lrf_m=0.0, frf=0, frac_nat=14, frac_buz30=14, frac_buz60=0, frac_buz90=0)], "lgg.rqd_m.COD.23", "rqd_m.COD.24", "rqd_m", Severity.ADVERTENCIA, True),
        ("rqd.low_fr", [_valid_row(rqd_m=0.2, lrf_m=0.0, frf=0, small_frag_m=1.2, frac_nat=2, frac_buz30=2, frac_buz60=0, frac_buz90=0)], "lgg.rqd_m.COD.25", "rqd_m.COD.26", "rqd_m", Severity.ADVERTENCIA, True),
        # §5-7 lrf_m, small_frag_m, frf
        ("lrf.gt_rec", [_valid_row(rec_m=1.0, rqd_m=0.0, lrf_m=1.2, frf=25)], "lgg.rec_m.COD.9", "lrf_m.CRU.1", "lrf_m", Severity.ADVERTENCIA, True),
        ("lrf.gt_perf", [_valid_row(lrf_m=1.6, frf=33)], "lgg.lrf_m.COD.4", "lrf_m.COD.5", "lrf_m", Severity.ALERTA, False),
        ("sf.gt_cap", [_valid_row(small_frag_m=1.5)], "lgg.small_frag_m.COD.7", "small_frag_m.COD.8", "small_frag_m", Severity.ALERTA, False),
        ("sf.ge_80pct", [_valid_row(rec_m=1.0, rqd_m=0.1, lrf_m=0.0, frf=0, small_frag_m=0.9, frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0)], "lgg.small_frag_m.COD.5", "small_frag_m.COD.6", "small_frag_m", Severity.ADVERTENCIA, True),
        ("frf.formula", [_valid_row(lrf_m=0.5, frf=10)], "lgg.frf.COD.6", "frf.CRU.1", "frf", Severity.ALERTA, False),
        ("frf.dec", [_valid_row(frf=11.5)], "lgg.frf.COD.4", "frf.TIP.1", "frf", Severity.ALERTA, False),
        ("frf.lrf_m1", [_valid_row(lrf_m=-1, frf=0)], "lgg.frf.COD.7", "frf.COD.8", "frf", Severity.ALERTA, False),
        ("frf.m1_when_lrf_pos", [_valid_row(lrf_m=0.5, frf=-1)], "lgg.frf.COD.1", "frf.COD.2", "frf", Severity.VACIO, False),
        # §§8-11 frac_*
        ("frac.dec", [_valid_row(frac_nat=3.5)], "lgg.frac_nat.COD.1", "frac_nat.TIP.2", "frac_nat", Severity.ALERTA, False),
        ("frac.high", [_valid_row(frac_nat=55, frac_buz30=55, frac_buz60=0, frac_buz90=0)], "lgg.frac_nat.COD.9", "frac_nat.COD.10", "frac_nat", Severity.ADVERTENCIA, True),
        ("frac.gt99", [_valid_row(frac_nat=100, frac_buz30=50, frac_buz60=50, frac_buz90=0)], "lgg.frac_nat.COD.11", "frac_nat.COD.12", "frac_nat", Severity.ALERTA, False),
        ("frac.mixed_m1", [_valid_row(frac_nat=3, frac_buz30=3, frac_buz60=-1, frac_buz90=0)], "lgg.frac_nat.COD.5", "frac_nat.COD.6", "frac_nat", Severity.ALERTA, False),
        ("frac.sum_mismatch", [_valid_row(frac_nat=4, frac_buz30=1, frac_buz60=1, frac_buz90=1)], "lgg.frac_nat.COD.4", "frac_nat.CRU.1", "frac_nat", Severity.ALERTA, False),
        # §§12-17 lithology, res, est
        ("lito1.cat", [_valid_row(lito1="NOEXISTE")], "lgg.lito1.COD.1", "lito1.COD.2", "lito1", Severity.ALERTA, False),
        ("lito2.combo", [_valid_row(lito1="MZB", lito2="QZT", lito3="-")], "lgg.lito2.COD.3", "lito2.COD.4", "lito2", Severity.ALERTA, False),
        ("lito3.bed_intrusive", [_valid_row(tipo_est1="BED")], "lgg.lito3.COD.5", "lito3.COD.6", "tipo_est1", Severity.ADVERTENCIA, True),
        ("est1.se_frac", [_valid_row(tipo_est1="SE", frac_nat=1, frac_buz30=1, frac_buz60=0, frac_buz90=0)], "lgg.tipo_est1.COD.6", "tipo_est1.CRU.2", "tipo_est1", Severity.ALERTA, False),
        ("est1.se_fn_m1", [_valid_row(tipo_est1="SE", frac_nat=-1, frac_buz30=-1, frac_buz60=-1, frac_buz90=-1, lrf_m=0.0, frf=0)], "lgg.tipo_est1.COD.7", "tipo_est1.COD.8", "frac_nat", Severity.ADVERTENCIA, True),
        ("est1.se_lrf", [_valid_row(tipo_est1="SE", frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0, lrf_m=0.2, frf=5)], "lgg.tipo_est1.COD.10", "tipo_est1.CRU.4", "lrf_m", Severity.ADVERTENCIA, True),
        ("est1.f10_no_lrf", [_valid_row(tipo_est1="F+10", lrf_m=0.0, frf=0, rqd_m=1.4)], "lgg.tipo_est1.COD.13", "tipo_est1.CRU.7", "lrf_m", Severity.ADVERTENCIA, True),
        ("est1.rf_no_lrf_fn", [_valid_row(tipo_est1="RF", lrf_m=0.0, frf=0, rqd_m=1.4, frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0)], "lgg.tipo_est1.COD.14", "tipo_est1.CRU.8", "tipo_est1", Severity.ADVERTENCIA, True),
        ("est2.se", [_valid_row(tipo_est2="SE")], "lgg.tipo_est2.COD.3", "tipo_est2.COD.4", "tipo_est2", Severity.ALERTA, False),
        ("est2.with_est1_m1", [_valid_row(tipo_est1="-1", tipo_est2="VN", frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0)], "lgg.tipo_est2.COD.5", "tipo_est2.CRU.1", "tipo_est2", Severity.ALERTA, False),
        ("est2.dup", [_valid_row(tipo_est1="JN", tipo_est2="JN")], "lgg.tipo_est2.COD.7", "tipo_est2.CRU.3", "tipo_est2", Severity.ALERTA, False),
        # §§18-29 weathering, filling, aperture, thickness, rugosity, jrc, water, meta
        ("intemp.rs_rqd", [_valid_row(rqd_m=0.9, resistencia="R0", intemperismo="RS", relleno1="-1")], "lgg.intemperismo.COD.5", "intemperismo.CRU.1", "intemperismo", Severity.ADVERTENCIA, True),
        ("rel1.cwf_cwc", [_valid_row(resistencia="R1", intemperismo="CWC", relleno1="cwf", rqd_m=0.9)], "lgg.relleno1.COD.5", "relleno1.CRU.1", "relleno1", Severity.ADVERTENCIA, True),
        ("rel1.mineral_se", [_valid_row(tipo_est1="SE", relleno1="QZ", espesor=0.2, frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0, lrf_m=0.0, frf=0)], "lgg.relleno1.COD.6", "relleno1.CRU.2", "relleno1", Severity.ADVERTENCIA, True),
        ("rel2.cwf", [_valid_row(relleno1="QZ", espesor=0.2, relleno2="cwf")], "lgg.relleno2.COD.3", "relleno2.COD.4", "relleno2", Severity.ALERTA, False),
        ("rel2.dup", [_valid_row(relleno1="QZ", espesor=0.2, relleno2="QZ")], "lgg.relleno2.COD.7", "relleno2.CRU.3", "relleno2", Severity.ALERTA, False),
        ("ab.zero_with_esp", [_valid_row(abertura=0.0, espesor=0.2, relleno1="QZ", tipo_est1="RF")], "lgg.abertura.COD.7", "abertura.CRU.2", "abertura", Severity.ADVERTENCIA, True),
        ("esp.gt_ab", [_valid_row(abertura=0.2, espesor=0.5, relleno1="QZ")], "lgg.espesor.COD.6", "espesor.CRU.1", "espesor", Severity.ALERTA, False),
        ("esp.partial_m1", [_valid_row(abertura=-1, espesor=0.0)], "lgg.espesor.COD.9", "espesor.CRU.4", "abertura", Severity.ADVERTENCIA, True),
        ("rug.dom", [_valid_row(rugosidad=10)], "lgg.rugosidad.COD.2", "rugosidad.LIM.1", "rugosidad", Severity.ALERTA, False),
        ("jrc.rug_mismatch", [_valid_row(rugosidad=6, jrc10=15.0)], "lgg.jrc10.COD.6", "jrc10.CRU.1", "jrc10", Severity.ADVERTENCIA, True),
        ("agua.cat", [_valid_row(agua_obs="SECO")], "lgg.agua_obs.COD.1", "agua_obs.COD.2", "agua_obs", Severity.ALERTA, False),
        ("com.m1", [_valid_row(comentarios="-1")], "lgg.comentarios.COD.2", "comentarios.COD.3", "comentarios", Severity.ADVERTENCIA, True),
        ("geo.numeric", [_valid_row(geologo="12345")], "lgg.geologo.LIM.1", "geologo.LIM.2", "geologo", Severity.ALERTA, False),
        ("camp.oob", [_valid_row(campana="1999")], "lgg.campana.LIM.1", "campana.LIM.2", "campana", Severity.ALERTA, False),
        ("camp.multi", [_valid_row(de=0.0, a=1.5, campana="2025"), _valid_row(corrida=2, de=1.5, a=3.0, campana="2026")], "lgg.campana.CRU.1", "campana.CRU.2", "campana", Severity.ADVERTENCIA, True),
    ],
)
def test_lgg_rules_front_back_parity(
    case_id, rows, expected_front, expected_back, expected_field, expected_sev, expected_can_save
):
    front_res = _eval(rows, op=Operation.PREVIEW)
    assert expected_front in _codes(front_res), f"{case_id}: got {_codes(front_res)}"
    matching = [f for f in front_res.findings if f.rule_code == expected_front]
    assert matching[0].field == expected_field
    assert matching[0].severity == expected_sev
    assert front_res.can_save is expected_can_save

    back_res = _eval(rows, op=Operation.EXCEL_REVIEW)
    assert expected_back in _codes(back_res), f"{case_id} back: got {_codes(back_res)}"
    assert expected_back in _back_codes(back_res)


def test_ieee754_run_length_boundary_1_60_and_deep_750():
    # 750.0 - 748.4 in binary float has representation noise; SSOT Decimal keeps it valid (= 1.60 m).
    ok_res = _eval([_valid_row(de=748.4, a=750.0, rec_m=1.6, rqd_m=1.0, lrf_m=0.6, frf=13)])
    assert "lgg.a.COD.5" not in _codes(ok_res)
    assert "lgg.a.COD.9" in _codes(ok_res)  # >= 750.0 warning
    assert "lgg.de.COD.8" not in _codes(ok_res)

    bad_res = _eval([_valid_row(de=748.39, a=750.0, rec_m=1.6, rqd_m=1.0, lrf_m=0.6, frf=13)])
    assert "lgg.a.COD.5" in _codes(bad_res)


def test_lgg_rec_zero_cascade_and_lithology_targets():
    # Competent GSK targets lito2; competent INTRUSIVO targets lito3.
    row_gsk = _valid_row(
        rec_m=0.0, rqd_m=0.0, lrf_m=0.0, frf=0, small_frag_m=0.0,
        frac_nat=1, frac_buz30=1, frac_buz60=0, frac_buz90=0,
        lito1="LMT", lito2="GSK", lito3="LMT_M",
        resistencia="R4", intemperismo="UWF", tipo_est1="JN",
        relleno1="QZ", abertura=0.5, espesor=0.2, rugosidad=6, jrc10=9.0,
    )
    res_gsk = _eval([row_gsk])
    by_code = {f.rule_code: f for f in res_gsk.findings}
    assert {
        "lgg.rec_m.COD.5", "lgg.rec_m.COD.13", "lgg.rec_m.COD.15",
        "lgg.rec_m.COD.21", "lgg.rec_m.COD.23", "lgg.rec_m.COD.25",
        "lgg.rec_m.COD.27", "lgg.rec_m.COD.29", "lgg.rec_m.COD.31",
        "lgg.rec_m.COD.33", "lgg.rec_m.COD.35", "lgg.rec_m.COD.37",
    }.issubset(by_code.keys())
    assert by_code["lgg.rec_m.COD.31"].field == "lito2"

    row_int = _valid_row(
        rec_m=0.0, rqd_m=0.0, lrf_m=0.0, frf=0, small_frag_m=0.0,
        frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0,
        lito1="MZB", lito2="MZB", lito3="MZB_EQ",
        resistencia="R2", intemperismo="WDR", tipo_est1="FOL",
        relleno1="cwf", abertura=0.0, espesor=0.0, rugosidad=-1, jrc10=-1,
    )
    res_int = _eval([row_int])
    cod31 = [f for f in res_int.findings if f.rule_code == "lgg.rec_m.COD.31"]
    assert len(cod31) == 1 and cod31[0].field == "lito3"

    # Marble (MBL) / Limestone (MBC) are excluded from competent rec_m=0 alert.
    row_mbl = _valid_row(
        rec_m=0.0, rqd_m=0.0, lrf_m=0.0, frf=0, small_frag_m=0.0,
        frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0,
        lito1="LMT", lito2="MBL", lito3="LMT_M",
        resistencia="R2", intemperismo="CWC", tipo_est1="-1",
        relleno1="-1", abertura=-1, espesor=-1, rugosidad=-1, jrc10=-1, agua_obs="SLD",
    )
    res_mbl = _eval([row_mbl])
    assert "lgg.rec_m.COD.31" not in _codes(res_mbl)


def test_lithology_project_isolation_coverage_and_indeterminado():
    # Ferrobamba, Chalcobamba, and Charcas accept OVD as coverage (k=-1 in Chalcobamba/Charcas).
    ovd_row = _valid_row(
        lito1="OVD", lito2="OVD", lito3="-",
        resistencia="-1", tipo_est1="-1", intemperismo="-1",
        relleno1="-1", abertura=-1, espesor=-1, rugosidad=-1, jrc10=-1, agua_obs="-1",
        rqd_m=0.0, lrf_m=0.0, frf=0, small_frag_m=1.4,
        frac_nat=-1, frac_buz30=-1, frac_buz60=-1, frac_buz90=-1,
    )
    assert _eval([ovd_row], proyecto="Ferrobamba").findings == []
    assert _eval([ovd_row], proyecto="Chalcobamba").findings == []
    assert _eval([ovd_row], proyecto="Charcas").findings == []

    # Invalid/non-catalog lithology like LA is still rejected in Chalcobamba/Charcas
    res_ch = _eval([_valid_row(lito1="LA", lito2="LA", lito3="LA")], proyecto="Chalcobamba")
    assert "lgg.lito1.COD.1" in _codes(res_ch)

    # Cross-project lithologies warn via COD.7/.5/.9 instead of ALERTA, while can_save remains True
    res_mbf_ch = _eval([_valid_row(lito1="MBF1", lito2="MBF", lito3="MBF1")], proyecto="Chalcobamba")
    assert {"lgg.lito1.COD.7", "lgg.lito2.COD.5", "lgg.lito3.COD.7"} <= _codes(res_mbf_ch)
    assert not ({"lgg.lito1.COD.1", "lgg.lito2.COD.1", "lgg.lito3.COD.1"} & _codes(res_mbf_ch))
    assert res_mbf_ch.can_save is True

    # Cross-project (lito1, lito2) pair -> lito2.COD.7; cross-project (lito1, lito2, lito3) triple -> lito3.COD.9
    res_pair_fe = _eval([_valid_row(lito1="SHL", lito2="HBX", lito3="HBX_CG")], proyecto="Ferrobamba")
    assert "lgg.lito2.COD.7" in _codes(res_pair_fe)
    assert "lgg.lito2.COD.3" not in _codes(res_pair_fe)
    res_triple_ch = _eval([_valid_row(lito1="LMT", lito2="GSK", lito3="LMT_MG")], proyecto="Chalcobamba")
    assert "lgg.lito3.COD.9" in _codes(res_triple_ch)
    assert "lgg.lito3.COD.3" not in _codes(res_triple_ch)
    assert res_triple_ch.can_save is True

    # Chalcobamba DI/DI/DIO_1 is valid in Chalcobamba.
    res_ch_ok = _eval([_valid_row(lito1="DI", lito2="DI", lito3="DIO_1")], proyecto="Chalcobamba")
    assert res_ch_ok.findings == []

    # Charcas maps to chalcobamba catalog.
    res_chr = _eval([_valid_row(lito1="DI", lito2="DI", lito3="DIO_1")], proyecto="Charcas")
    assert res_chr.findings == []

    # Empty or unknown project forces catalog & dependent rules to INDETERMINADO (no false positive).
    for bad_proj in ("", "PROYECTO_X"):
        res_indet = _eval([_valid_row()], proyecto=bad_proj)
        assert res_indet.outcomes["lgg.lito1.COD.1"].status == RuleStatus.INDETERMINADO
        assert res_indet.outcomes["lgg.lito2.COD.3"].status == RuleStatus.INDETERMINADO
        assert res_indet.outcomes["lgg.lito3.COD.3"].status == RuleStatus.INDETERMINADO
        assert "lgg.lito1.COD.1" not in _codes(res_indet)

    # OVD/QT under firm rock triggers lito1.COD.3
    rows_cov = [
        _valid_row(corrida=1, de=0.0, a=1.5),
        _valid_row(
            corrida=2, de=1.5, a=3.0, lito1="QT", lito2="QT", lito3="-",
            resistencia="-1", tipo_est1="-1", intemperismo="-1",
            relleno1="-1", abertura=-1, espesor=-1, rugosidad=-1, jrc10=-1, agua_obs="-1",
            rqd_m=0.0, lrf_m=0.0, frf=0, small_frag_m=1.4,
            frac_nat=-1, frac_buz30=-1, frac_buz60=-1, frac_buz90=-1,
        ),
    ]
    res_cov = _eval(rows_cov, proyecto="Ferrobamba")
    assert "lgg.lito1.COD.3" in _codes(res_cov)


def test_resistance_weathering_matrix_and_rugosity_jrc_table():
    svc = get_validation_service()
    # Resistance x Weathering matrix spot checks
    res_alert = _eval([_valid_row(resistencia="R6", intemperismo="RS", rqd_m=0.9)])
    assert "lgg.resistencia.COD.5" in _codes(res_alert)
    assert res_alert.can_save is False

    # LRF > 0, FRF > 0, or coverage OVD exempt rqd.low_fr (COD.25/.26)
    assert "lgg.rqd_m.COD.25" not in _codes(_eval([_valid_row(rqd_m=0.2, lrf_m=0.5, frf=11, small_frag_m=0.7, frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0)]))
    assert "lgg.rqd_m.COD.25" not in _codes(_eval([_valid_row(
        lito1="OVD", lito2="OVD", lito3="OVD", rqd_m=0.1, rec_m=1.5, lrf_m=0.0, frf=0, small_frag_m=1.4,
        frac_nat=0, frac_buz30=0, frac_buz60=0, frac_buz90=0, resistencia="-1", intemperismo="MWM", tipo_est1="-1",
    )]))

    res_adv = _eval([_valid_row(resistencia="R4", intemperismo="HWA", rqd_m=0.9)])
    assert "lgg.resistencia.CRU.1" in _codes(res_adv)
    # R0+HWA, R1+SWD, R1+MWM, R2+UWF, R3+HWA are now accepted without warning; R0+SWD still warns
    assert "lgg.resistencia.CRU.1" not in _codes(_eval([_valid_row(resistencia="R0", intemperismo="HWA", rqd_m=0.9)]))
    assert "lgg.resistencia.CRU.1" in _codes(_eval([_valid_row(resistencia="R0", intemperismo="SWD", rqd_m=0.9)]))
    assert "lgg.resistencia.CRU.1" not in _codes(_eval([_valid_row(resistencia="R1", intemperismo="SWD", rqd_m=0.9)]))
    assert "lgg.resistencia.CRU.1" not in _codes(_eval([_valid_row(resistencia="R1", intemperismo="MWM", rqd_m=0.9)]))
    assert "lgg.resistencia.CRU.1" not in _codes(_eval([_valid_row(resistencia="R2", intemperismo="UWF", rqd_m=0.9)]))
    assert "lgg.resistencia.CRU.1" not in _codes(_eval([_valid_row(resistencia="R3", intemperismo="HWA", rqd_m=0.9)]))

    # Verify every rugosity 1..9 valid pair passes and mismatched pair warns
    for rug, allowed in svc.policy.rugosity_jrc10.items():
        valid_jrc = next(iter(sorted(allowed)))
        assert "lgg.jrc10.COD.6" not in _codes(_eval([_valid_row(rugosidad=rug, jrc10=valid_jrc)]))
    bad_jrc = _eval([_valid_row(rugosidad=1, jrc10=3.0)])
    assert "lgg.jrc10.COD.6" in _codes(bad_jrc)


def test_turno_back_only_when_column_present_and_mixed_minus_one_fracs():
    # Turno rule never fires in PREVIEW/SAVE, only in EXCEL_REVIEW when column is present
    row_bad_turno = _valid_row(turno="X", _has_turno_col=True)
    assert "lgg.turno.LIM.1" not in _codes(_eval([row_bad_turno], op=Operation.PREVIEW))
    assert "turno.LIM.1" in _codes(_eval([row_bad_turno], op=Operation.EXCEL_REVIEW))

    # Absent Turno header in Excel must not trigger
    row_no_hdr = _valid_row(turno="X", _has_turno_col=False)
    assert "turno.LIM.1" not in _codes(_eval([row_no_hdr], op=Operation.EXCEL_REVIEW))

    # Retired frac_nat.COD.7/.8 stay retired while frac_nat.COD.5 flags mixed -1
    row_mixed = _valid_row(frac_nat=-1, frac_buz30=-1, frac_buz60=-1, frac_buz90=2)
    codes_mixed = _codes(_eval([row_mixed]))
    assert "lgg.frac_nat.COD.5" in codes_mixed
    assert "lgg.frac_nat.COD.7" not in codes_mixed
    assert "lgg.frac_nat.COD.8" not in codes_mixed

    # frac_nat=0 with all three bins=-1 warns via COD.13/.14 instead of ALERTA COD.5
    row_zero_m1 = _valid_row(frac_nat=0, frac_buz30=-1, frac_buz60=-1, frac_buz90=-1)
    res_zero_m1_f = _eval([row_zero_m1], op=Operation.PREVIEW)
    res_zero_m1_b = _eval([row_zero_m1], op=Operation.EXCEL_REVIEW)
    assert "lgg.frac_nat.COD.13" in _codes(res_zero_m1_f)
    assert "lgg.frac_nat.COD.5" not in _codes(res_zero_m1_f)
    assert res_zero_m1_f.can_save is True
    assert "frac_nat.COD.14" in _codes(res_zero_m1_b)
    # Mixed (0, -1, 0, -1) remains ALERTA (COD.5)
    assert "lgg.frac_nat.COD.5" in _codes(_eval([_valid_row(frac_nat=0, frac_buz30=-1, frac_buz60=0, frac_buz90=-1)]))


def test_geologo_and_campana_normalization_and_dependency_gating():
    # Geologo N/A -> VACIO; Campaña 2026 format accepted
    res_na = _eval([_valid_row(geologo="N/A")], extra_collar={"geologo": "N/A"})
    assert "lgg.geologo.OBL.1" in _codes(res_na)

    res_pref = _eval([_valid_row(campana="Campaña 2026")])
    assert "lgg.campana.LIM.1" not in _codes(res_pref)

    # Invalid geometry puts dependent physical rules into INDETERMINADO rather than cascading junk errors
    res_bad_geom = _eval([_valid_row(de=2.0, a=1.0, rec_m=5.0, rqd_m=5.0)])
    assert "lgg.a.COD.4" in _codes(res_bad_geom)
    assert res_bad_geom.outcomes["lgg.rec_m.COD.4"].status == RuleStatus.INDETERMINADO
    assert res_bad_geom.outcomes["lgg.rqd_m.COD.3"].status == RuleStatus.INDETERMINADO
    assert "lgg.rec_m.COD.4" not in _codes(res_bad_geom)


def test_excel_adapter_lgg_sheet_integration_and_exporter_grouping(tmp_path):
    """Verify Excel LGG ingestion preserves -1, normalizes J->JN, honors Turno presence, and groups by rule_name."""
    import openpyxl
    from app.services.ddh_audit_service import build_ddh_compact_metrics
    from app.services.ddh_excel_exporter import generar_excel_reporte_core
    from app.validator import validate_lgg_sheet_data

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "LGG"
    headers = [
        "Proyecto", "Taladro", "Corrida", "De", "A", "Rec_m", "RQD_m", "LRF_m",
        "FRF", "small_frag_m", "frac_nat", "frac_buz30", "frac_buz60", "frac_buz90",
        "Lito1", "Lito2", "Lito3", "Resistencia", "Tipo_Est1", "Tipo_Est2",
        "Intemperismo", "Relleno1", "Relleno2", "Abertura", "Espesor",
        "Rugosidad", "JRC10", "Agua_obs", "Turno", "Comentarios", "Geotecnico", "Campaña",
    ]
    ws.append(headers)
    # Row 2: Valid, with 'J' in Tipo_Est1 -> normalized to 'JN', -1 preserved in tipo_est2/relleno2
    ws.append([
        "Ferrobamba", "FEGT26-001", 1, 0.0, 1.5, 1.4, 0.9, 0.5,
        11, 0.0, 3, 1, 1, 1,
        "MZB", "MZB", "MZB_EQ", "R4", "J", "-1",
        "SWD", "cwf", "-1", 0.5, 0.0,
        6, 9, "CDC", "D", "", "J.PEREZ", 2026,
    ])
    # Row 3: Invalid run length (1.5 -> 3.20 = 1.70 > 1.60 -> a.CRU.2) + bad turno ('X' -> turno.LIM.1)
    ws.append([
        "Ferrobamba", "FEGT26-001", 2, 1.5, 3.2, 1.4, 0.9, 0.5,
        11, 0.0, 3, 1, 1, 1,
        "MZB", "MZB", "MZB_EQ", "R4", "JN", "-1",
        "SWD", "cwf", "-1", 0.5, 0.0,
        6, 9, "CDC", "X", "", "J.PEREZ", 2026,
    ])

    resumen = {}
    incidencias = []
    counters = {"total_ok": 0, "total_vacios": 0, "total_sin_informacion": 0, "total_advertencias": 0, "total_alertas": 0}
    total_filas, _, _, _, _ = validate_lgg_sheet_data(ws, False, resumen, incidencias, counters)
    assert total_filas == 2
    by_row = {}
    for item in incidencias:
        by_row.setdefault(item["fila_excel"], []).append(item)
    assert by_row.get(2, []) == []
    row3_codes = {i["rule_code"] for i in by_row.get(3, [])}
    assert "a.CRU.2" in row3_codes
    assert "turno.LIM.1" in row3_codes

    diag = {
        "total_filas_procesadas": total_filas,
        "incidencias": incidencias,
        "resumen_por_celda_padre": resumen,
        "distribucion_filas_campana": {"2026": 2},
        "unique_lgg_runs": [],
        "unique_est_structures": [],
    }
    compact = build_ddh_compact_metrics(diag, audit_id="t-lgg", file_name="lgg.xlsx")
    out_wb = generar_excel_reporte_core(diag, compact, incidencias)
    try:
        cat_ws = out_wb["❌ Catálogo de Errores"]
        cat_msgs = [cat_ws.cell(row=r, column=5).value for r in range(6, cat_ws.max_row + 1)]
        assert any("[a.CRU.2] Avance mayor a 1.60 m" == m for m in cat_msgs)
    finally:
        out_wb.close()


def test_lgg_standard_30col_frf_original_without_small_frag_col():
    """Standard 30-col LGG with 'FRF (original)' and without small_frag_m must not shift into LITO1/Resist even if is_2026=True."""
    from openpyxl import Workbook
    from app.validator import validate_lgg_sheet_data

    wb = Workbook()
    ws = wb.active
    ws.title = "LGG"
    ws.append([
        "ID", "Taladro", "de:", "a:", "Longitud Recuperada (m)", "(RQD)\n∑ Frag's ≥ 10 cm\n(m)",
        "Longitud Roca Fracturada (m)", "FRF (original)", "N° de Frac. Naturales",
        "LITO 1", "LITO 2", "LITO 3", "Resist. Máx. Estimada (ISRM)",
        "Tipo de estruct.", "Tipo de estruct. 2",
        "N° Frac. Nat. (Buz<30°)", "N° Frac. N (30°<Buz<60°)", "N° Frac. Nat. (Buz>60°)",
        "Abertura (mm.)", "Rugosidad (ISRM)", "JRC10", "Grado Intemp. (ISRM)",
        "Tipo de Relleno 1", "Tipo de Relleno 2", "Espesor Relleno (mm)",
        "Presen. Agua (ISRM)", "Geotécnico", "Comentarios", "Campaña", "Proyecto",
    ])
    ws.append([
        1, "CHGT25-002", 0.0, 0.6, 0.55, 0.0, 0.6, 13, 0,
        "OVD", "OVD", "OVD", "R1", -1, -1,
        0, 0, 0, 1.0, -1, 3, "MWM", "ca", -1, 1.0,
        "CDC", "WK", "", 2025, "Chalcobamba",
    ])
    resumen: Dict[str, Any] = {}
    inc: List[Dict[str, Any]] = []
    cnt = {"total_ok": 0, "total_vacios": 0, "total_sin_informacion": 0, "total_advertencias": 0, "total_alertas": 0}
    total, runs, _, _, _ = validate_lgg_sheet_data(ws, True, resumen, inc, cnt)
    assert total == 1
    assert runs[0]["frf"] == 13
    assert runs[0]["small_frag_m"] is None
    codes = {i.get("rule_code") for i in inc}
    assert "small_frag_m.LIM.1" not in codes
    assert "small_frag_m.OBL.2" not in codes
    assert "frf.LIM.1" not in codes
    assert "frf.CRU.1" not in codes
    assert "lito1.COD.2" not in codes
    assert "rqd_m.COD.26" not in codes

