"""Phase 3 SSOT tests for ESTRUCTURAL (03_01 §§1-25) across Preview, Save, and Excel Review."""
from __future__ import annotations

import copy
from typing import Any, Dict, List

import pytest

from app.validation.contracts import Operation, RuleStatus, Severity, ValidationSnapshot
from app.validation.service import get_validation_service


def _valid_lgg_run(
    *,
    de: float = 0.0,
    a: float = 1.5,
    lito1: str = "MZB",
    lito2: str = "MZB",
    lito3: str = "MZB_EQ",
    res: Any = "R3",
    campana: Any = 2025,
) -> Dict[str, Any]:
    rec_m = round(a - de, 2)
    return {
        "taladro": "DDGT-CBIS26-001",
        "de": de,
        "a": a,
        "rec_m": rec_m,
        "rec_pct": 100.0,
        "rqd_m": 0.8,
        "rqd_pct": round(0.8 / rec_m * 100.0, 2),
        "lrf_m": 0.5,
        "lrf_pct": round(0.5 / rec_m * 100.0, 2),
        "small_frag_m": 0.2,
        "lito1": lito1,
        "lito2": lito2,
        "lito3": lito3,
        "tipo_est1": "JN",
        "frac_nat": 3,
        "frac_buz30": 3,
        "frac_buz60": 0,
        "frac_buz90": 0,
        "resistencia": res,
        "intemperismo": "SWD",
        "grado_alt": "ARG",
        "est_abierta": "c",
        "rugosidad": 8,
        "jrc10": 3,
        "tipo_est2": -1,
        "relleno1": "ca",
        "relleno2": -1,
        "abertura": 1.0,
        "espesor": 0.5,
        "frf": 11,
        "agua_obs": "CDC",
        "geologo": "GEO",
        "geotecnico": "TA",
        "comentario": "",
        "campana": campana,
    }


def _valid_est_row(**overrides: Any) -> Dict[str, Any]:
    base: Dict[str, Any] = {
        "taladro": "DDGT-CBIS26-001",
        "de": 0.0,
        "a": 1.5,
        "profundidad": 0.8,
        "lito1": "MZB",
        "lito2": "MZB",
        "lito3": "MZB_EQ",
        "tipo_estructura": "JN",
        "alfa": 45,
        "beta": 120,
        "dip": 42.5,
        "azimuth": 210.3,
        "forma": 1,
        "rugosidad": 8,
        "jrc10": 3,
        "abertura": 1.0,
        "weathering": "SWD",
        "espesor": 0.5,
        "relleno1": "ca",
        "relleno2": -1,
        "dureza_pared": "R3",
        "agua": "CDC",
        "geotecnico": "TA",
        "comentario": "",
        "campana": 2025,
    }
    base.update(overrides)
    return base


def _eval(
    est_rows: List[Dict[str, Any]],
    *,
    lgg_runs: List[Dict[str, Any]] | None = None,
    proyecto: str = "Ferrobamba",
    taladro: str = "DDGT-CBIS26-001",
    op: Operation = Operation.PREVIEW,
):
    if lgg_runs is None:
        lgg_runs = [
            _valid_lgg_run(de=0.0, a=1.5),
            _valid_lgg_run(de=1.5, a=3.0),
        ]
    max_a = max(
        (float(r["a"]) for r in lgg_runs if isinstance(r, dict) and isinstance(r.get("a"), (int, float)) and float(r["a"]) > 0),
        default=3.0,
    )
    snap = ValidationSnapshot(
        taladro=taladro,
        proyecto=proyecto,
        collar={
            "name": taladro,
            "proyecto": proyecto,
            "geologo": "J.PEREZ",
            "diametro": "HQ3",
            "inclinacion": -60.0,
            "campana": "2025",
            "collar_este": 790000.0,
            "collar_norte": 8440000.0,
            "collar_cota": 4200.0,
            "prof_final_eoh": max_a,
        },
        lgg_runs=copy.deepcopy(lgg_runs),
        est_structures=copy.deepcopy(est_rows),
    )
    return get_validation_service().evaluate_taladro(snap, op)


def _est_findings(res) -> list:
    return [f for f in res.findings if f.module == "ESTRUCTURAL"]


def _codes(res) -> set[str]:
    return {f.rule_code for f in _est_findings(res)}


def test_valid_baseline_has_zero_est_findings():
    for op in (Operation.PREVIEW, Operation.SAVE, Operation.EXCEL_REVIEW):
        res = _eval([_valid_est_row()], op=op)
        assert _est_findings(res) == [], f"Unexpected findings for {op}: {_est_findings(res)}"
        assert res.can_save is True


def test_sec1_taladro_rules():
    for val in ("", "   ", -1):
        res_f = _eval([_valid_est_row(taladro=val)], op=Operation.PREVIEW)
        res_b = _eval([_valid_est_row(taladro=val)], op=Operation.EXCEL_REVIEW)
        assert "est.taladro.OBL.1" in _codes(res_f)
        assert "taladro.OBL.2" in _codes(res_b)
        assert res_f.can_save is False
        # Dependency gating: LGG cross checks marked INDETERMINADO
        assert res_f.outcomes["est.de.CRU.1"].status == RuleStatus.INDETERMINADO

    # Case & whitespace normalization works
    res_norm = _eval([_valid_est_row(taladro=" ddgt-cbis26-001 ")])
    assert _est_findings(res_norm) == []

    # Taladro absent in LGG
    res_nolgg_f = _eval([_valid_est_row(taladro="FEGT99-999")], taladro="FEGT99-999")
    res_nolgg_b = _eval(
        [_valid_est_row(taladro="FEGT99-999")],
        taladro="FEGT99-999",
        op=Operation.EXCEL_REVIEW,
    )
    assert "est.taladro.CRU.1" in _codes(res_nolgg_f)
    assert "taladro.CRU.2" in _codes(res_nolgg_b)
    assert res_nolgg_f.outcomes["est.de.CRU.1"].status == RuleStatus.INDETERMINADO


def test_sec2_de_rules_and_no_fallback():
    # OBL on empty / -1
    for val in ("", -1):
        res_f = _eval([_valid_est_row(de=val)])
        res_b = _eval([_valid_est_row(de=val)], op=Operation.EXCEL_REVIEW)
        assert "est.de.OBL.1" in _codes(res_f)
        assert "de.OBL.2" in _codes(res_b)
        assert res_f.outcomes["est.de.CRU.1"].status == RuleStatus.INDETERMINADO

    # COD / LIM on negative / non-numeric
    for val in (-0.01, "abc"):
        res_f = _eval([_valid_est_row(de=val)])
        res_b = _eval([_valid_est_row(de=val)], op=Operation.EXCEL_REVIEW)
        assert "est.de.COD.1" in _codes(res_f)
        assert "de.LIM.2" in _codes(res_b)

    # Exact match on second run
    assert _est_findings(_eval([_valid_est_row(de=1.5, a=3.0, profundidad=2.1)])) == []

    # CRU.1/.2: crosses 2+ LGG runs
    bde_lgg = [
        _valid_lgg_run(de=0.0, a=1.5),
        _valid_lgg_run(de=1.5, a=3.0),
        _valid_lgg_run(de=4.5, a=6.0),
    ]
    for de_v, a_v, p_v in ((0.0, 3.0, 1.2), (1.0, 2.0, 1.4)):
        res_f = _eval(
            [_valid_est_row(de=de_v, a=a_v, profundidad=p_v, lito1="AND", lito2="AND", lito3="AND_EQ", dureza_pared="R6", campana=2024)],
            lgg_runs=bde_lgg,
        )
        res_b = _eval([_valid_est_row(de=de_v, a=a_v, profundidad=p_v)], lgg_runs=bde_lgg, op=Operation.EXCEL_REVIEW)
        assert "est.de.CRU.1" in _codes(res_f)
        assert "de.CRU.2" in _codes(res_b)
        # Mutually exclusive classification
        assert not (_codes(res_f) & {"est.de.CRU.3", "est.de.CRU.5", "est.de.CRU.7"})
        # NO-FALLBACK rule: dependent LGG cross rules remain INDETERMINADO
        assert res_f.outcomes["est.lito1.CRU.1"].status == RuleStatus.INDETERMINADO
        assert res_f.outcomes["est.dureza_pared.CRU.5"].status == RuleStatus.INDETERMINADO
        assert res_f.outcomes["est.campana.CRU.3"].status == RuleStatus.INDETERMINADO

    # CRU.3/.4: interpolated inside 1 LGG run
    res_interp = _eval([_valid_est_row(de=0.0, a=1.0, profundidad=0.5)], lgg_runs=bde_lgg)
    assert "est.de.CRU.3" in _codes(res_interp)
    assert "de.CRU.4" in _codes(_eval([_valid_est_row(de=0.0, a=1.0, profundidad=0.5)], lgg_runs=bde_lgg, op=Operation.EXCEL_REVIEW))

    # CRU.5/.6: offset protruding out of 1 LGG run ([4.0, 5.0] overlaps ONLY [4.5, 6.0])
    res_off = _eval([_valid_est_row(de=4.0, a=5.0, profundidad=4.7)], lgg_runs=bde_lgg)
    assert "est.de.CRU.5" in _codes(res_off)
    assert "de.CRU.6" in _codes(_eval([_valid_est_row(de=4.0, a=5.0, profundidad=4.7)], lgg_runs=bde_lgg, op=Operation.EXCEL_REVIEW))

    # CRU.7/.8: missing in LGG gap [3.0, 4.5)
    res_gap = _eval([_valid_est_row(de=3.2, a=4.0, profundidad=3.5)], lgg_runs=bde_lgg)
    assert "est.de.CRU.7" in _codes(res_gap)
    assert "de.CRU.8" in _codes(_eval([_valid_est_row(de=3.2, a=4.0, profundidad=3.5)], lgg_runs=bde_lgg, op=Operation.EXCEL_REVIEW))


def test_sec3_a_rules():
    for val in ("", -1):
        assert "est.a.OBL.1" in _codes(_eval([_valid_est_row(a=val)]))
        assert "a.OBL.2" in _codes(_eval([_valid_est_row(a=val)], op=Operation.EXCEL_REVIEW))

    for val in (-0.5, "xyz"):
        assert "est.a.COD.1" in _codes(_eval([_valid_est_row(a=val)]))
        assert "a.LIM.2" in _codes(_eval([_valid_est_row(a=val)], op=Operation.EXCEL_REVIEW))

    res_le = _eval([_valid_est_row(de=1.5, a=1.5, profundidad=1.5)])
    assert "est.a.CRU.1" in _codes(res_le)
    assert "a.CRU.2" in _codes(_eval([_valid_est_row(de=1.5, a=1.5, profundidad=1.5)], op=Operation.EXCEL_REVIEW))
    assert res_le.outcomes["est.de.CRU.1"].status == RuleStatus.INDETERMINADO


def test_sec4_profundidad_rules():
    assert "est.profundidad.OBL.1" in _codes(_eval([_valid_est_row(profundidad="")]))
    assert "profundidad.OBL.2" in _codes(_eval([_valid_est_row(profundidad="")], op=Operation.EXCEL_REVIEW))

    for bad in (-0.1, -2, "abc"):
        assert "est.profundidad.COD.2" in _codes(_eval([_valid_est_row(profundidad=bad)]))
        assert "profundidad.LIM.1" in _codes(_eval([_valid_est_row(profundidad=bad)], op=Operation.EXCEL_REVIEW))

    # -1 invalid in rock when tipo_estructura != SE
    res_m1_rock = _eval([_valid_est_row(profundidad=-1)])
    assert "est.profundidad.COD.3" in _codes(res_m1_rock)
    assert "profundidad.COD.4" in _codes(_eval([_valid_est_row(profundidad=-1)], op=Operation.EXCEL_REVIEW))
    assert res_m1_rock.can_save is False

    # -1 VALID in SE (with -1 rock traits) and in OVD (with -1 coverage traits)
    se_row = _valid_est_row(
        profundidad=-1,
        tipo_estructura="SE",
        alfa=-1,
        beta=-1,
        dip=-1,
        azimuth=-1,
        forma=-1,
        rugosidad=-1,
        jrc10=-1,
        abertura=-1,
        espesor=-1,
        relleno1=-1,
        relleno2=-1,
    )
    assert _est_findings(_eval([se_row])) == []

    ovd_lgg = [_valid_lgg_run(de=0.0, a=1.5, lito1="OVD", lito2="OVD", lito3="OVD", res=-1)]
    ovd_row = _valid_est_row(
        profundidad=-1,
        lito1="OVD",
        lito2="OVD",
        lito3="OVD",
        tipo_estructura=-1,
        alfa=-1,
        beta=-1,
        dip=-1,
        azimuth=-1,
        forma=-1,
        rugosidad=-1,
        jrc10=-1,
        abertura=-1,
        weathering=-1,
        espesor=-1,
        relleno1=-1,
        relleno2=-1,
        dureza_pared=-1,
        agua=-1,
    )
    assert _est_findings(_eval([ovd_row], lgg_runs=ovd_lgg)) == []

    # Out of [de, a]
    res_out = _eval([_valid_est_row(de=0.0, a=1.5, profundidad=1.6)])
    assert "est.profundidad.CRU.1" in _codes(res_out)
    assert "profundidad.CRU.2" in _codes(_eval([_valid_est_row(de=0.0, a=1.5, profundidad=1.6)], op=Operation.EXCEL_REVIEW))

    gap_lgg = [_valid_lgg_run(de=0.0, a=1.5), _valid_lgg_run(de=1.5, a=3.0), _valid_lgg_run(de=4.5, a=6.0)]

    # > EOH LGG (max LGG is 6.0)
    res_eoh = _eval([_valid_est_row(de=4.5, a=6.0, profundidad=6.1)], lgg_runs=gap_lgg)
    assert "est.profundidad.CRU.3" in _codes(res_eoh)
    assert "profundidad.CRU.4" in _codes(_eval([_valid_est_row(de=4.5, a=6.0, profundidad=6.1)], lgg_runs=gap_lgg, op=Operation.EXCEL_REVIEW))

    # Orphan depth inside LGG gap [3.0, 4.5)
    res_orp = _eval([_valid_est_row(de=3.0, a=4.5, profundidad=3.5)], lgg_runs=gap_lgg)
    assert "est.profundidad.CRU.5" in _codes(res_orp)
    assert "profundidad.CRU.6" in _codes(_eval([_valid_est_row(de=3.0, a=4.5, profundidad=3.5)], lgg_runs=gap_lgg, op=Operation.EXCEL_REVIEW))

    # Duplicate signature (taladro, profundidad, tipo_estructura, alfa, beta)
    r1 = _valid_est_row(profundidad=0.80)
    r2 = _valid_est_row(profundidad=0.80)
    res_dup = _eval([r1, r2])
    assert "est.profundidad.CRU.7" in _codes(res_dup)
    assert res_dup.can_save is True
    assert "profundidad.CRU.8" in _codes(_eval([r1, r2], op=Operation.EXCEL_REVIEW))
    # Different tipo_estructura or different angles at same profundidad are NOT duplicate
    assert _est_findings(_eval([r1, _valid_est_row(profundidad=0.80, tipo_estructura="VN")])) == []
    assert _est_findings(_eval([r1, _valid_est_row(profundidad=0.80, alfa=70, beta=210)])) == []
    # Two SE rows with profundidad=-1 are not duplicate
    assert _est_findings(_eval([se_row, copy.deepcopy(se_row)])) == []


def test_sec5_7_lithology_project_isolation_and_combos():
    # Empty/-1 on lito1/2/3
    for col in ("lito1", "lito2", "lito3"):
        res_f = _eval([_valid_est_row(**{col: -1})])
        res_b = _eval([_valid_est_row(**{col: ""})], op=Operation.EXCEL_REVIEW)
        assert f"est.{col}.OBL.1" in _codes(res_f)
        assert f"{col}.OBL.2" in _codes(res_b)

    # Catalog & project isolation: Ferrobamba vs Chalcobamba emit cross-project warning (COD.7), unknown emits ALERTA (COD.1)
    from app.validation.policy import get_policy
    pol = get_policy()
    fer_only = sorted(pol.projects["ferrobamba"].lito1_set - pol.projects["chalcobamba"].lito1_set - {"-1"})
    cha_only = sorted(pol.projects["chalcobamba"].lito1_set - pol.projects["ferrobamba"].lito1_set - {"-1"})
    assert fer_only and cha_only
    res_cross_ch = _eval([_valid_est_row(lito1=fer_only[0])], proyecto="Chalcobamba")
    assert "est.lito1.COD.7" in _codes(res_cross_ch)
    assert "est.lito1.COD.1" not in _codes(res_cross_ch)
    res_cross_fe = _eval([_valid_est_row(lito1=cha_only[0])], proyecto="Ferrobamba")
    assert "est.lito1.COD.7" in _codes(res_cross_fe)
    assert "est.lito1.COD.1" not in _codes(res_cross_fe)
    assert "est.lito1.COD.1" in _codes(_eval([_valid_est_row(lito1="LA", lito2="LA", lito3="LA")], proyecto="Chalcobamba"))
    # HBX in lito3 belongs to Ferrobamba -> warning est.lito3.COD.7 in Chalcobamba
    res_hbx = _eval([_valid_est_row(lito1="MZB", lito2="MZB", lito3="HBX")], proyecto="Chalcobamba")
    assert "est.lito3.COD.7" in _codes(res_hbx)
    assert "est.lito3.COD.1" not in _codes(res_hbx)
    # Cross-project valid code in Ferrobamba (DI) vs Chalcobamba (MBF1)
    assert _eval([_valid_est_row(lito1="DI", lito2="DI", lito3="DIO_1")], proyecto="Ferrobamba").can_save is True
    # Cross-project (lito1, lito2) pair (SHL, HBX) in Ferrobamba -> est.lito2.COD.7; triple (LMT, GSK, LMT_MG) in Chalcobamba -> est.lito3.COD.9
    res_pair_fe = _eval(
        [_valid_est_row(lito1="SHL", lito2="HBX", lito3="HBX_CG")],
        lgg_runs=[_valid_lgg_run(lito1="SHL", lito2="HBX", lito3="HBX_CG")],
        proyecto="Ferrobamba",
    )
    assert "est.lito2.COD.7" in _codes(res_pair_fe)
    res_triple_ch = _eval(
        [_valid_est_row(lito1="LMT", lito2="GSK", lito3="LMT_MG")],
        lgg_runs=[_valid_lgg_run(lito1="LMT", lito2="GSK", lito3="LMT_MG")],
        proyecto="Chalcobamba",
    )
    assert "est.lito3.COD.9" in _codes(res_triple_ch)

    # OVD with rock traits (VN / UWF / R5) -> warning lito1.COD.3 / COD.4
    ovd_lgg = [_valid_lgg_run(de=0.0, a=1.5, lito1="OVD", lito2="OVD", lito3="OVD", res=-1)]
    res_ovd_rock = _eval(
        [_valid_est_row(lito1="OVD", lito2="OVD", lito3="OVD", tipo_estructura="VN")],
        lgg_runs=ovd_lgg,
    )
    assert "est.lito1.COD.3" in _codes(res_ovd_rock)
    assert "lito1.COD.4" in _codes(
        _eval([_valid_est_row(lito1="OVD", lito2="OVD", lito3="OVD", tipo_estructura="VN")], lgg_runs=ovd_lgg, op=Operation.EXCEL_REVIEW)
    )

    # Lito diff vs LGG on exact run: Lito 1 mismatch outside CON/VN warns; Lito 2/3 diff or CON/VN are valid
    res_diff = _eval([_valid_est_row(lito1="LMT", lito2="LMT", lito3="LMT")])
    assert "est.lito1.CRU.1" in _codes(res_diff)
    assert "lito1.CRU.2" in _codes(_eval([_valid_est_row(lito1="LMT", lito2="LMT", lito3="LMT")], op=Operation.EXCEL_REVIEW))
    assert "est.lito1.CRU.1" not in _codes(_eval([_valid_est_row(tipo_estructura="CON", lito1="LMT", lito2="LMT", lito3="LMT")]))
    assert "est.lito1.CRU.1" not in _codes(
        _eval(
            [_valid_est_row(lito1="LMT", lito2="LMT", lito3="LMT_M")],
            lgg_runs=[_valid_lgg_run(lito1="LMT", lito2="GSK", lito3="LMT_M")],
        )
    )

    # Invalid combo lito1-lito2 and lito1-lito2-lito3
    res_c2 = _eval([_valid_est_row(lito1="MZB", lito2="AN", lito3="MZB_EQ")])
    assert "est.lito2.COD.3" in _codes(res_c2)
    assert "lito2.COD.4" in _codes(_eval([_valid_est_row(lito1="MZB", lito2="AN", lito3="MZB_EQ")], op=Operation.EXCEL_REVIEW))

    res_c3 = _eval([_valid_est_row(lito1="MZB", lito2="MZB", lito3="LAM")])
    assert "est.lito3.COD.3" in _codes(res_c3)
    assert "lito3.COD.4" in _codes(_eval([_valid_est_row(lito1="MZB", lito2="MZB", lito3="LAM")], op=Operation.EXCEL_REVIEW))

    # BED in intrusive rock -> error in tipo_estructura!
    res_bed = _eval([_valid_est_row(tipo_estructura="BED")])
    bed_f = [f for f in _est_findings(res_bed) if f.rule_code == "est.lito3.COD.5"]
    assert len(bed_f) == 1
    assert bed_f[0].field == "tipo_estructura"
    assert bed_f[0].severity == Severity.ADVERTENCIA
    assert "lito3.COD.6" in _codes(_eval([_valid_est_row(tipo_estructura="BED")], op=Operation.EXCEL_REVIEW))


def test_sec8_to_12_structure_and_angles():
    assert "est.tipo_estructura.OBL.1" in _codes(_eval([_valid_est_row(tipo_estructura="")]))
    assert "tipo_estructura.OBL.2" in _codes(_eval([_valid_est_row(tipo_estructura="")], op=Operation.EXCEL_REVIEW))

    # Bare 'J' not valid in closed catalog
    assert "est.tipo_estructura.COD.1" in _codes(_eval([_valid_est_row(tipo_estructura="J")]))
    assert "tipo_estructura.COD.2" in _codes(_eval([_valid_est_row(tipo_estructura="J")], op=Operation.EXCEL_REVIEW))

    # -1 in rock -> COD.3 / COD.4 warning
    assert "est.tipo_estructura.COD.3" in _codes(_eval([_valid_est_row(tipo_estructura=-1)]))
    assert "tipo_estructura.COD.4" in _codes(_eval([_valid_est_row(tipo_estructura=-1)], op=Operation.EXCEL_REVIEW))

    # SE with positive angle -> tipo_estructura.CRU.1 on measured angle fields
    res_se_ang = _eval(
        [_valid_est_row(tipo_estructura="SE", alfa=30, beta=-1, dip=-1, azimuth=-1, forma=-1, rugosidad=-1, jrc10=-1, abertura=-1, espesor=-1, relleno1=-1, relleno2=-1)]
    )
    se_findings = [f for f in _est_findings(res_se_ang) if f.rule_code == "est.tipo_estructura.CRU.1"]
    assert len(se_findings) == 1
    assert se_findings[0].field == "alfa"
    assert "tipo_estructura.CRU.2" in _codes(
        _eval(
            [_valid_est_row(tipo_estructura="SE", alfa=30, beta=-1, dip=-1, azimuth=-1, forma=-1, rugosidad=-1, jrc10=-1, abertura=-1, espesor=-1, relleno1=-1, relleno2=-1)],
            op=Operation.EXCEL_REVIEW,
        )
    )
    # Option 1 (CHHI25-005): SE with dip/azimuth and alfa/beta=-1 only emits tipo_estructura.CRU.1 (no double CRU.3 warning)
    res_se_calc = _eval(
        [_valid_est_row(tipo_estructura="SE", alfa=-1, beta=-1, dip=74.55, azimuth=292.63, forma=-1, rugosidad=-1, jrc10=-1, abertura=0.0, espesor=0.0, relleno1=-1, relleno2=-1)]
    )
    assert [f.rule_code for f in _est_findings(res_se_calc)] == ["est.tipo_estructura.CRU.1", "est.tipo_estructura.CRU.1"]
    assert res_se_calc.outcomes["est.dip.CRU.3"].status == RuleStatus.INDETERMINADO
    assert res_se_calc.outcomes["est.azimuth.CRU.3"].status == RuleStatus.INDETERMINADO

    # Alfa & Beta OBL / DOM / Non-Int
    assert "est.alfa.OBL.1" in _codes(_eval([_valid_est_row(alfa="")]))
    assert "est.beta.OBL.1" in _codes(_eval([_valid_est_row(beta="")]))
    assert "est.alfa.COD.1" in _codes(_eval([_valid_est_row(alfa=91)]))
    assert "alfa.LIM.2" in _codes(_eval([_valid_est_row(alfa=91)], op=Operation.EXCEL_REVIEW))
    assert "est.beta.COD.1" in _codes(_eval([_valid_est_row(beta=361)]))
    assert "beta.LIM.2" in _codes(_eval([_valid_est_row(beta=361)], op=Operation.EXCEL_REVIEW))
    assert "est.alfa.COD.2" in _codes(_eval([_valid_est_row(alfa=45.5)]))
    assert "alfa.LIM.3" in _codes(_eval([_valid_est_row(alfa=45.5)], op=Operation.EXCEL_REVIEW))
    assert "est.beta.COD.2" in _codes(_eval([_valid_est_row(beta=120.4)]))
    assert "beta.LIM.3" in _codes(_eval([_valid_est_row(beta=120.4)], op=Operation.EXCEL_REVIEW))

    # Alfa=-1 in discrete structure warns, whereas Beta=-1 does NOT emit R222 warning
    assert "est.alfa.COD.3" in _codes(_eval([_valid_est_row(alfa=-1, beta=-1, dip=-1, azimuth=-1)]))
    assert "alfa.COD.4" in _codes(_eval([_valid_est_row(alfa=-1, beta=-1, dip=-1, azimuth=-1)], op=Operation.EXCEL_REVIEW))
    assert _est_findings(_eval([_valid_est_row(beta=-1, azimuth=-1)])) == []

    # Beta informed without Alfa (-1)
    assert "est.beta.CRU.1" in _codes(_eval([_valid_est_row(alfa=-1, dip=-1)]))
    assert "beta.CRU.2" in _codes(_eval([_valid_est_row(alfa=-1, dip=-1)], op=Operation.EXCEL_REVIEW))

    # Dip & Azimuth optional when blank + -1 (even with alfa/beta >= 0), and inverse cross checks when Dip/Azimuth >= 0 with alfa/beta = -1
    assert _est_findings(_eval([_valid_est_row(alfa=-1, beta=-1, dip="", azimuth="", tipo_estructura="SE", forma=-1, rugosidad=-1, jrc10=-1, abertura=-1, espesor=-1, relleno1=-1, relleno2=-1)])) == []
    assert _est_findings(_eval([_valid_est_row(alfa=45, beta=120, dip="", azimuth="")])) == []
    assert "est.dip.COD.1" in _codes(_eval([_valid_est_row(dip=95)]))
    assert "dip.LIM.2" in _codes(_eval([_valid_est_row(dip=95)], op=Operation.EXCEL_REVIEW))
    assert "est.dip.CRU.3" in _codes(_eval([_valid_est_row(alfa=-1, beta=-1, dip=40, azimuth=-1)]))
    assert "dip.CRU.4" in _codes(_eval([_valid_est_row(alfa=-1, beta=-1, dip=40, azimuth=-1)], op=Operation.EXCEL_REVIEW))

    assert "est.azimuth.COD.1" in _codes(_eval([_valid_est_row(azimuth=365)]))
    assert "azimuth.LIM.2" in _codes(_eval([_valid_est_row(azimuth=365)], op=Operation.EXCEL_REVIEW))
    assert "est.azimuth.CRU.3" in _codes(_eval([_valid_est_row(alfa=45, beta=-1, dip=42, azimuth=100)]))
    assert "azimuth.CRU.4" in _codes(_eval([_valid_est_row(alfa=45, beta=-1, dip=42, azimuth=100)], op=Operation.EXCEL_REVIEW))


def test_sec13_to_15_forma_rugosidad_jrc10():
    # Forma catalog strictly 1..6 + -1 (7..9 rejected!)
    assert "est.forma.OBL.1" in _codes(_eval([_valid_est_row(forma="")]))
    assert "forma.OBL.2" in _codes(_eval([_valid_est_row(forma="")], op=Operation.EXCEL_REVIEW))
    for bad_f in (0, 7, 9, "x"):
        assert "est.forma.COD.1" in _codes(_eval([_valid_est_row(forma=bad_f)]))
        assert "forma.LIM.2" in _codes(_eval([_valid_est_row(forma=bad_f)], op=Operation.EXCEL_REVIEW))

    # Forma=1 (Plana) with Rugosidad=9 (Pulida, JRC10 in {1, 3}) is valid
    assert _est_findings(_eval([_valid_est_row(forma=1, rugosidad=9, jrc10=1)])) == []

    # Mismatch Forma=1 vs Rugosidad=4 (Ondonada)
    assert "est.forma.COD.4" in _codes(_eval([_valid_est_row(forma=1, rugosidad=4, jrc10=10)]))
    assert "forma.CRU.1" in _codes(_eval([_valid_est_row(forma=1, rugosidad=4, jrc10=10)], op=Operation.EXCEL_REVIEW))

    # Partial -1 between Forma & Rugosidad
    assert "est.forma.COD.5" in _codes(_eval([_valid_est_row(forma=-1, rugosidad=8, jrc10=3)]))
    assert "forma.CRU.2" in _codes(_eval([_valid_est_row(forma=1, rugosidad=-1, jrc10=-1)], op=Operation.EXCEL_REVIEW))

    # Rugosidad outside 1..9 or -1
    assert "est.rugosidad.OBL.1" in _codes(_eval([_valid_est_row(rugosidad="")]))
    assert "est.rugosidad.COD.1" in _codes(_eval([_valid_est_row(rugosidad=10)]))
    assert "rugosidad.LIM.2" in _codes(_eval([_valid_est_row(rugosidad=10)], op=Operation.EXCEL_REVIEW))

    # JRC10 outside 0..20 or -1
    assert "est.jrc10.OBL.1" in _codes(_eval([_valid_est_row(jrc10="")]))
    assert "est.jrc10.COD.1" in _codes(_eval([_valid_est_row(jrc10=21)]))
    assert "jrc10.LIM.2" in _codes(_eval([_valid_est_row(jrc10=21)], op=Operation.EXCEL_REVIEW))

    # Rugosidad=8 requires JRC10 in [1, 4]; value 8 mismatches
    assert "est.jrc10.COD.4" in _codes(_eval([_valid_est_row(forma=1, rugosidad=8, jrc10=8)]))
    assert "jrc10.CRU.1" in _codes(_eval([_valid_est_row(forma=1, rugosidad=8, jrc10=8)], op=Operation.EXCEL_REVIEW))

    # Partial -1 between Rugosidad & JRC10
    assert "est.jrc10.COD.5" in _codes(_eval([_valid_est_row(forma=1, rugosidad=8, jrc10=-1)]))
    assert "jrc10.CRU.2" in _codes(_eval([_valid_est_row(forma=-1, rugosidad=-1, jrc10=3)], op=Operation.EXCEL_REVIEW))


def test_sec16_to_20_abertura_weathering_espesor_relleno():
    # Abertura (mm) vs perf (m * 1000 = 1500 mm)
    assert "est.abertura.OBL.1" in _codes(_eval([_valid_est_row(abertura="")]))
    assert "est.abertura.COD.1" in _codes(_eval([_valid_est_row(abertura=-0.2)]))
    assert "abertura.LIM.2" in _codes(_eval([_valid_est_row(abertura=-0.2)], op=Operation.EXCEL_REVIEW))
    assert "est.abertura.COD.2" in _codes(_eval([_valid_est_row(abertura=-1, espesor=-1)]))
    assert "est.abertura.CRU.1" in _codes(_eval([_valid_est_row(abertura=1501.0)]))
    assert "est.abertura.CRU.3" in _codes(_eval([_valid_est_row(tipo_estructura="SE", alfa=-1, beta=-1, dip=-1, azimuth=-1, forma=-1, rugosidad=-1, jrc10=-1, abertura=0.5, espesor=0.5, relleno1="ca")]))
    assert "est.abertura.CRU.5" in _codes(_eval([_valid_est_row(abertura=0.0, espesor=0.2)]))
    assert "est.abertura.CRU.7" in _codes(_eval([_valid_est_row(abertura=0.0, espesor=0.0, relleno1="ca")]))

    # Weathering
    assert "est.weathering.OBL.1" in _codes(_eval([_valid_est_row(weathering="")]))
    assert "est.weathering.COD.1" in _codes(_eval([_valid_est_row(weathering="BAD")]))
    assert "weathering.LIM.2" in _codes(_eval([_valid_est_row(weathering="BAD")], op=Operation.EXCEL_REVIEW))
    assert "est.weathering.COD.2" in _codes(_eval([_valid_est_row(weathering=-1)]))
    assert "est.weathering.CRU.1" in _codes(
        _eval([_valid_est_row(tipo_estructura="SE", alfa=-1, beta=-1, dip=-1, azimuth=-1, forma=-1, rugosidad=-1, jrc10=-1, abertura=-1, espesor=-1, relleno1=-1, weathering="CWC", dureza_pared="R1")])
    )

    # Espesor & exemptions
    assert "est.espesor.OBL.1" in _codes(_eval([_valid_est_row(espesor="")]))
    assert "est.espesor.COD.1" in _codes(_eval([_valid_est_row(espesor=-0.5)]))
    assert "est.espesor.COD.2" in _codes(_eval([_valid_est_row(espesor=-1, abertura=-1)]))
    assert "est.espesor.CRU.1" in _codes(_eval([_valid_est_row(tipo_estructura="JN", abertura=0.2, espesor=0.5)]))
    # VN is exempt from espesor > abertura
    assert "est.espesor.CRU.1" not in _codes(_eval([_valid_est_row(tipo_estructura="VN", abertura=0.2, espesor=0.5)]))
    assert "est.espesor.CRU.3" in _codes(_eval([_valid_est_row(tipo_estructura="SE", alfa=-1, beta=-1, dip=-1, azimuth=-1, forma=-1, rugosidad=-1, jrc10=-1, abertura=0, espesor=0.2, relleno1="ca")]))
    assert "est.espesor.CRU.5" in _codes(_eval([_valid_est_row(abertura=1.0, espesor=0.0, relleno1="ca")]))
    assert "est.espesor.CRU.7" in _codes(_eval([_valid_est_row(abertura=1.0, espesor=-1)]))
    assert "est.espesor.CRU.9" in _codes(_eval([_valid_est_row(tipo_estructura="VN", abertura=1.0, espesor=1600.0)]))

    # Relleno1 & Relleno2
    assert "est.relleno1.OBL.1" in _codes(_eval([_valid_est_row(relleno1="")]))
    assert "est.relleno1.COD.1" in _codes(_eval([_valid_est_row(relleno1="BAD")]))
    assert "est.relleno1.COD.2" in _codes(_eval([_valid_est_row(relleno1=-1, espesor=0)]))
    assert "est.relleno1.CRU.1" in _codes(_eval([_valid_est_row(weathering="CWC", dureza_pared="R1", relleno1="cwf", espesor=0)]))
    assert "est.relleno1.CRU.3" in _codes(_eval([_valid_est_row(tipo_estructura="SE", alfa=-1, beta=-1, dip=-1, azimuth=-1, forma=-1, rugosidad=-1, jrc10=-1, abertura=-1, espesor=-1, relleno1="ca")]))
    assert "est.relleno1.CRU.5" in _codes(_eval([_valid_est_row(relleno1="cwf", espesor=0.2)]))

    assert "est.relleno2.OBL.1" in _codes(_eval([_valid_est_row(relleno2="")]))
    assert "est.relleno2.COD.1" in _codes(_eval([_valid_est_row(relleno2="BAD")]))
    assert "est.relleno2.COD.2" in _codes(_eval([_valid_est_row(relleno2="cwf")]))
    assert "est.relleno2.CRU.1" in _codes(_eval([_valid_est_row(relleno1=-1, relleno2="ca", espesor=0)]))
    assert "est.relleno2.CRU.3" in _codes(_eval([_valid_est_row(relleno1="ca", relleno2="ca")]))


def test_sec21_to_25_dureza_agua_geotecnico_comentario_campana():
    # Dureza pared
    assert "est.dureza_pared.OBL.1" in _codes(_eval([_valid_est_row(dureza_pared="")]))
    assert "est.dureza_pared.COD.1" in _codes(_eval([_valid_est_row(dureza_pared="BAD")]))
    assert "est.dureza_pared.COD.2" in _codes(_eval([_valid_est_row(dureza_pared=-1)]))

    # Extreme contradiction: R0 vs UWF
    assert "est.dureza_pared.CRU.1" in _codes(_eval([_valid_est_row(weathering="UWF", dureza_pared="R0")], lgg_runs=[_valid_lgg_run(res="R6")]))
    assert "dureza_pared.CRU.2" in _codes(_eval([_valid_est_row(weathering="UWF", dureza_pared="R0")], lgg_runs=[_valid_lgg_run(res="R6")], op=Operation.EXCEL_REVIEW))

    # R0 + HWA is valid (calibrated); mild mismatch R2 vs CWC -> error reported on field='weathering'
    assert "est.dureza_pared.CRU.3" not in _codes(_eval([_valid_est_row(weathering="HWA", dureza_pared="R0")]))
    res_mild = _eval([_valid_est_row(weathering="CWC", dureza_pared="R2")])
    mild_f = [f for f in _est_findings(res_mild) if f.rule_code == "est.dureza_pared.CRU.3"]
    assert len(mild_f) == 1
    assert mild_f[0].field == "weathering"
    assert "dureza_pared.CRU.4" in _codes(_eval([_valid_est_row(weathering="CWC", dureza_pared="R2")], op=Operation.EXCEL_REVIEW))

    # Dureza vs LGG res max: +1 valid (R4 vs R3), +2 warn CRU.5/.6 (R5 vs R3), +3+ alert CRU.7/.8 (R6 vs R3)
    assert "est.dureza_pared.CRU.5" not in _codes(_eval([_valid_est_row(weathering="UWF", dureza_pared="R4")]))
    assert "est.dureza_pared.CRU.5" in _codes(_eval([_valid_est_row(weathering="UWF", dureza_pared="R5")]))
    assert "dureza_pared.CRU.6" in _codes(_eval([_valid_est_row(weathering="UWF", dureza_pared="R5")], op=Operation.EXCEL_REVIEW))
    assert "est.dureza_pared.CRU.7" in _codes(_eval([_valid_est_row(weathering="UWF", dureza_pared="R6")]))
    assert "dureza_pared.CRU.8" in _codes(_eval([_valid_est_row(weathering="UWF", dureza_pared="R6")], op=Operation.EXCEL_REVIEW))

    # Agua
    assert "est.agua.OBL.1" in _codes(_eval([_valid_est_row(agua="")]))
    assert "est.agua.COD.1" in _codes(_eval([_valid_est_row(agua="WET")]))
    assert "est.agua.COD.2" in _codes(_eval([_valid_est_row(agua=-1)]))

    # Geotecnico
    assert "est.geotecnico.OBL.1" in _codes(_eval([_valid_est_row(geotecnico=-1)]))
    assert "est.geotecnico.COD.1" in _codes(_eval([_valid_est_row(geotecnico="A" * 26)]))
    assert "est.geotecnico.COD.2" in _codes(_eval([_valid_est_row(geotecnico="12345")]))

    # Comentario
    assert _est_findings(_eval([_valid_est_row(comentario="")])) == []
    res_com = _eval([_valid_est_row(comentario=-1)])
    assert "est.comentario.COD.1" in _codes(res_com)
    assert res_com.can_save is True
    assert "comentario.COD.2" in _codes(_eval([_valid_est_row(comentario=-1)], op=Operation.EXCEL_REVIEW))

    # Campana
    for blank_camp in ("", -1, "SIN-CAMPANA"):
        assert "est.campana.OBL.1" in _codes(_eval([_valid_est_row(campana=blank_camp)]))
        assert "campana.OBL.2" in _codes(_eval([_valid_est_row(campana=blank_camp)], op=Operation.EXCEL_REVIEW))

    assert _est_findings(_eval([_valid_est_row(campana="Campaña 2025")])) == []
    assert "est.campana.COD.1" in _codes(_eval([_valid_est_row(campana=1999)]))
    from app.core.campana_service import max_campana_year
    assert "campana.LIM.2" in _codes(_eval([_valid_est_row(campana=max_campana_year() + 1)], op=Operation.EXCEL_REVIEW))

    # Multi-campana & diff LGG
    lggs = [_valid_lgg_run(de=0.0, a=1.5, campana=2025), _valid_lgg_run(de=1.5, a=3.0, campana=2025)]
    res_mc = _eval(
        [_valid_est_row(campana=2025), _valid_est_row(de=1.5, a=3.0, profundidad=2.2, campana=2024)],
        lgg_runs=lggs,
    )
    assert "est.campana.CRU.1" in _codes(res_mc)
    assert "est.campana.CRU.3" in _codes(res_mc)
    assert "campana.CRU.2" in _codes(
        _eval(
            [_valid_est_row(campana=2025), _valid_est_row(de=1.5, a=3.0, profundidad=2.2, campana=2024)],
            lgg_runs=lggs,
            op=Operation.EXCEL_REVIEW,
        )
    )
    assert "campana.CRU.4" in _codes(
        _eval(
            [_valid_est_row(campana=2025), _valid_est_row(de=1.5, a=3.0, profundidad=2.2, campana=2024)],
            lgg_runs=lggs,
            op=Operation.EXCEL_REVIEW,
        )
    )


def test_field_id_format():
    res = _eval([_valid_est_row(abertura=-5)])
    ab_f = [f for f in _est_findings(res) if f.rule_code == "est.abertura.COD.1"]
    assert len(ab_f) == 1
    assert ab_f[0].field == "abertura"
    assert ab_f[0].field_id == "struct-cell-abertura-0"


def test_excel_est_adapter_and_validator_integration():
    from openpyxl import Workbook
    from app.validator import validate_lgg_sheet_data, validate_est_sheet_data

    wb = Workbook()
    ws_lgg = wb.active
    ws_lgg.title = "LGG"
    ws_lgg.append([
        "Corrida", "Taladro", "De", "A", "Rec_m", "RQD_m", "LRF_m", "small_frag_m", "FRF",
        "Frac Nat", "Frac Buz 30", "Frac Buz 60", "Frac Buz 90",
        "Lito 1", "Lito 2", "Lito 3", "Resistencia", "Tipo Est 1", "Tipo Est 2",
        "Intemperismo", "Relleno 1", "Relleno 2", "Abertura", "Espesor",
        "Rugosidad", "JRC10", "Agua Obs", "Geologo", "Comentarios", "Campaña", "Proyecto",
    ])
    ws_lgg.append([
        1, "DDGT-CBIS26-001", 0.0, 1.5, 1.5, 0.8, 0.5, 0.2, 11,
        3, 3, 0, 0,
        "MZB", "MZB", "MZB_EQ", "R3", "J", -1,
        "SWD", "ca", -1, 1.0, 0.5,
        8, 3, "CDC", "GEO", "", "Campaña 2025", "Ferrobamba",
    ])

    ws_est = wb.create_sheet("ESTRUCTURAL")
    ws_est.append([
        "Taladro", "De", "A", "Profundidad", "Lito1", "Lito2", "Lito3",
        "Tipo de Estructura", "Alfa", "Beta", "Dip", "Azimuth",
        "Forma", "Rugosidad", "JRC10", "Abertura", "Weathering", "Espesor",
        "Relleno1", "Relleno2", "Dureza de Pared", "Agua",
        "Geotecnico", "Comentarios", "Campaña", "Proyecto",
    ])
    # Row 2: completely valid (including Excel 'J' -> 'JN' and 'Campaña 2025')
    ws_est.append([
        "DDGT-CBIS26-001", 0.0, 1.5, 0.8, "MZB", "MZB", "MZB_EQ",
        "J", 45, 120, 42.5, 210.3,
        1, 8, 3, 1.0, "SWD", 0.5,
        "ca", -1, "R3", "CDC",
        "TA", "", "Campaña 2025", "Ferrobamba",
    ])
    # Row 3: interpolated tramo [0.0, 1.0] + forma=7 invalid + weather='SWD' mild mismatch 'R2'
    ws_est.append([
        "DDGT-CBIS26-001", 0.0, 1.0, 0.5, "MZB", "MZB", "MZB_EQ",
        "JN", 50, 120, 42.5, 210.3,
        7, 8, 3, 1.0, "CWC", 0.5,
        "ca", -1, "R2", "CDC",
        "TA", -1, 2025, "Ferrobamba",
    ])

    resumen_celdas: Dict[str, Any] = {}
    incidencias: List[Dict[str, Any]] = []
    l_counters = {"total_ok": 0, "total_vacios": 0, "total_sin_informacion": 0, "total_advertencias": 0, "total_alertas": 0}
    _, lgg_runs, lgg_by_tal, max_lgg, _ = validate_lgg_sheet_data(
        ws_lgg, False, resumen_celdas, incidencias, l_counters, default_proyecto="Ferrobamba"
    )
    assert [i for i in incidencias if i.get("modulo") == "LGG"] == []

    e_counters = {"total_ok": 0, "total_vacios": 0, "total_sin_informacion": 0, "total_advertencias": 0, "total_alertas": 0}
    total_est, unique_est, _ = validate_est_sheet_data(
        ws_est, False, lgg_runs, lgg_by_tal, max_lgg, resumen_celdas, incidencias, e_counters,
        default_proyecto="Ferrobamba",
    )
    assert total_est == 2
    assert len(unique_est) == 2
    assert unique_est[0]["estado"] == "CONFORME"
    assert unique_est[1]["estado"] == "NO CONFORME"

    est_inc = [i for i in incidencias if i.get("modulo") == "ESTRUCTURAL"]
    est_codes = {i.get("rule_code") for i in est_inc}
    assert {"de.CRU.4", "forma.LIM.2", "dureza_pared.CRU.4", "comentario.COD.2"} <= est_codes
    assert e_counters["total_ok"] == 1
    assert e_counters["total_alertas"] >= 2

