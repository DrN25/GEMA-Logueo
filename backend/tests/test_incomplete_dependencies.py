"""
tests/test_incomplete_dependencies.py
Pruebas unitarias para detección de insumos vacíos/-1 vs negativos manuales y valor 0 legítimo (motor SSOT).
"""

from app.core.engine.rules.common import is_missing_or_no_info
from app.validation.adapters.excel_adapter import evaluate_excel_lgg_runs, evaluate_excel_rmr_rows


def test_is_missing_or_no_info():
    assert is_missing_or_no_info(None) is True
    assert is_missing_or_no_info("") is True
    assert is_missing_or_no_info("   ") is True
    assert is_missing_or_no_info("-") is True
    assert is_missing_or_no_info("—") is True
    assert is_missing_or_no_info("N/A") is True
    assert is_missing_or_no_info("nan") is True
    assert is_missing_or_no_info("NAN") is True
    assert is_missing_or_no_info(float("nan")) is True
    assert is_missing_or_no_info(-1) is True
    assert is_missing_or_no_info(-1.0) is True
    assert is_missing_or_no_info("-1") is True
    assert is_missing_or_no_info("-1.0") is True
    assert is_missing_or_no_info("-1,0") is True

    assert is_missing_or_no_info(0) is False
    assert is_missing_or_no_info(0.0) is False
    assert is_missing_or_no_info("0") is False
    assert is_missing_or_no_info("0.0") is False
    assert is_missing_or_no_info(10) is False
    assert is_missing_or_no_info(0.35) is False
    assert is_missing_or_no_info(-2) is False
    assert is_missing_or_no_info(-19) is False


def test_lgg_frac_nat_and_frf_validation_ssot():
    runs = [
        {
            "_fila_excel": 2, "taladro": "T1", "proyecto": "Ferrobamba", "corrida": 1,
            "de": 0.0, "a": 1.5, "rec_m": 1.5, "rqd_m": 1.0, "lrf_m": 0.0, "frf": 0, "small_frag_m": 0.5,
            "frac_nat": -3, "frac_buz30": -1, "frac_buz60": -1, "frac_buz90": -1,
            "_raw_dict": {"frac_nat": -3, "frac_buz30": -1, "frac_buz60": -1, "frac_buz90": -1},
        },
        {
            "_fila_excel": 3, "taladro": "T1", "proyecto": "Ferrobamba", "corrida": 2,
            "de": 1.5, "a": 3.0, "rec_m": 1.5, "rqd_m": 1.0, "lrf_m": 0.50, "frf": -5, "small_frag_m": 0.0,
            "frac_nat": -5, "frac_buz30": 2, "frac_buz60": 1, "frac_buz90": 0,
            "_raw_dict": {"frac_nat": -5, "frac_buz30": 2, "frac_buz60": 1, "frac_buz90": 0, "frf": -5, "lrf_m": 0.50},
        },
        {
            "_fila_excel": 4, "taladro": "T1", "proyecto": "Ferrobamba", "corrida": 3,
            "de": 3.0, "a": 4.5, "rec_m": 1.5, "rqd_m": 1.0, "lrf_m": 0.0, "frf": 0, "small_frag_m": 0.5,
            "frac_nat": 0, "frac_buz30": 0, "frac_buz60": 0, "frac_buz90": 0,
            "_raw_dict": {"frac_nat": 0, "frac_buz30": 0, "frac_buz60": 0, "frac_buz90": 0, "frf": 0, "lrf_m": 0.0},
        },
    ]
    incidencias, _ = evaluate_excel_lgg_runs({"T1": runs}, default_proyecto="Ferrobamba")

    fn_f2 = [i for i in incidencias if i["fila_excel"] == 2 and i["columna"] == "frac_nat"]
    fn_f3 = [i for i in incidencias if i["fila_excel"] == 3 and i["columna"] == "frac_nat"]
    frf_f3 = [i for i in incidencias if i["fila_excel"] == 3 and i["columna"] == "frf"]
    neg_f4 = [i for i in incidencias if i["fila_excel"] == 4 and i["columna"] in ("frac_nat", "frf")]

    assert len(fn_f2) >= 1
    assert len(fn_f3) >= 1
    assert len(frf_f3) >= 1
    assert neg_f4 == []


def test_rmr_negative_total_frac_detection_ssot():
    rmr_runs = [
        {
            "_fila_excel": 3,
            "sondaje": "T1",
            "corrida": 2,
            "long_corrida": 1.0,
            "frf": 4,
            "frac_nat": 2,
            "total_frac": -5,
            "_raw_dict": {"frf": 4, "frac_nat": 2, "total_frac": -5},
        }
    ]
    incidencias, _ = evaluate_excel_rmr_rows({"T1": rmr_runs}, has_lgg_sheet=False)
    tot_anoms = [i for i in incidencias if i["fila_excel"] == 3 and i["columna"] == "total_frac"]
    assert len(tot_anoms) >= 1
