"""
Pruebas integradas del motor de validación (SSOT + heavy_rules + rmr_reader).
"""

from app.core.engine.context import ValidationContext
from app.core.engine.models import Severity
from app.core.engine.rules.heavy_rules import (
    AbruptCompetenceDropRule,
    ContinuousCrushedZoneAnomalyRule,
    DependentFieldsIncompleteRule,
)
from app.validation.adapters.excel_adapter import (
    evaluate_excel_est_structures,
    evaluate_excel_lgg_runs,
    evaluate_excel_rmr_rows,
)


def test_heavy_dependent_fields_rule():
    lgg_runs = [
        {"_fila_excel": 2, "taladro": "T1", "corrida": 1, "de": 0.0, "a": 1.5, "lrf_m": -1, "frf": -19, "frac_nat": 0}
    ]
    ctx = ValidationContext(lgg_runs=lgg_runs, lgg_by_taladro={"T1": lgg_runs})
    anomalies = DependentFieldsIncompleteRule().evaluate(ctx)
    assert len(anomalies) == 1
    assert anomalies[0].rule_code == "R130"
    assert anomalies[0].severity == Severity.ALERTA


def test_heavy_continuous_crushed_zone_rule():
    lgg_runs = [
        {"_fila_excel": 2, "taladro": "T1", "corrida": 1, "de": 10.0, "a": 11.5, "perf": 1.5, "lrf_m": 1.0, "rqd_m": 0.0},
        {"_fila_excel": 3, "taladro": "T1", "corrida": 2, "de": 11.5, "a": 13.0, "perf": 1.5, "lrf_m": 0.9, "rqd_m": 0.0},
        {"_fila_excel": 4, "taladro": "T1", "corrida": 3, "de": 13.0, "a": 14.5, "perf": 1.5, "lrf_m": 1.1, "rqd_m": 0.0},
    ]
    ctx = ValidationContext(lgg_runs=lgg_runs, est_structures=[])
    anomalies = ContinuousCrushedZoneAnomalyRule().evaluate(ctx)
    assert len(anomalies) == 1
    assert anomalies[0].rule_code == "R_HVY_CRUSHED_ZONE"
    assert anomalies[0].severity == Severity.ADVERTENCIA


def test_heavy_abrupt_competence_drop_rule():
    lgg_runs = [
        {"_fila_excel": 2, "taladro": "T1", "corrida": 1, "de": 0.0, "a": 1.5, "perf": 1.5, "rqd_m": 1.3, "lito1": "MZM"},
        {"_fila_excel": 3, "taladro": "T1", "corrida": 2, "de": 1.5, "a": 3.0, "perf": 1.5, "rqd_m": 0.1, "lito1": "MZM"},
    ]
    ctx = ValidationContext(lgg_runs=lgg_runs)
    anomalies = AbruptCompetenceDropRule().evaluate(ctx)
    assert len(anomalies) == 1
    assert anomalies[0].rule_code == "R_HVY_COMPETENCE_DROP"


def test_rqd_weak_weathered_compatibility_ssot():
    def _base(row_num, rqd_m, res, intemp):
        small_frag = round(1.5 - rqd_m, 2) if rqd_m is not None else 0.0
        return {
            "_fila_excel": row_num, "taladro": "T1", "proyecto": "Ferrobamba", "corrida": row_num - 1,
            "de": (row_num - 2) * 1.5, "a": (row_num - 1) * 1.5, "perf": 1.5,
            "rec_m": 1.5, "rqd_m": rqd_m, "lrf_m": 0.0, "frf": 0, "small_frag_m": small_frag,
            "frac_nat": 3, "frac_buz30": 1, "frac_buz60": 1, "frac_buz90": 1,
            "lito1": "MZB", "lito2": "MZB", "lito3": "MZB_EQ",
            "resistencia": res, "intemperismo": intemp, "tipo_est1": "JN", "tipo_est2": "-1",
            "abertura": 0.5, "espesor": 0.0, "relleno1": "cwf", "relleno2": "-1",
            "rugosidad": 6, "jrc10": 9.0, "agua_obs": "CDC", "geologo": "JP", "campana": "2026",
            "_raw_dict": {"resistencia": res, "intemperismo": intemp},
        }

    runs = [
        _base(2, 0.0, "R1", "HWA"),
        _base(3, 1.3, "R1", "HWA"),
        _base(4, 0.4, "R0", "SWD"),
        _base(5, 0.5, "R3", "CWC"),
        _base(6, 1.2, "R3", "SWD"),
        _base(7, None, "R1", "HWA"),
    ]
    incidencias, _ = evaluate_excel_lgg_runs({"T1": runs}, default_proyecto="Ferrobamba")
    soft_rqd = [i for i in incidencias if i["fila_excel"] in {3, 4, 5} and i["columna"] in ("resistencia", "intemperismo", "rqd_m")]
    assert len(soft_rqd) >= 3
    assert all("procedimiento" not in i["mensaje"].lower() for i in soft_rqd)


def test_ssot_est_and_rmr_formulas_and_containment():
    lgg_runs = [{"_fila_excel": 2, "taladro": "T1", "proyecto": "Ferrobamba", "corrida": 1, "de": 0.0, "a": 1.5, "lito1": "MZB", "lito2": "MZB", "lito3": "MZB_EQ", "resistencia": "R4"}]
    est_rows = [{"_fila_excel": 3, "taladro": "T1", "proyecto": "Ferrobamba", "de": 0.0, "a": 1.5, "profundidad": 2.0, "lito1": "MZB", "lito2": "MZB", "lito3": "MZB_EQ", "tipo_estructura": "JN", "alfa": 60, "beta": 120, "dip": 40, "azimuth": 100, "forma": 1, "rugosidad": 6, "jrc10": 6, "abertura": 1, "weathering": "SWD", "espesor": 1, "relleno1": "ca", "relleno2": -1, "dureza_pared": "R3", "agua": "CDC", "geotecnico": "JP", "comentario": "", "campana": 2026}]
    inc_est, _ = evaluate_excel_est_structures({"T1": est_rows}, {"T1": lgg_runs}, default_proyecto="Ferrobamba")
    assert any(i["rule_code"] == "profundidad.CRU.2" for i in inc_est)

    rmr_rows = [{
        "_fila_excel": 3, "sondaje": "T1", "corrida": 2,
        "r89_persistencia": 4.0, "r89_abertura": 4.0, "r89_rugosidad": 3.0, "r89_relleno": 4.0, "r89_intemperismo": 5.0,
        "r89_juntas": 22.0,
        "_raw_dict": {"r89_persistencia": 4.0, "r89_abertura": 4.0, "r89_rugosidad": 3.0, "r89_relleno": 4.0, "r89_intemperismo": 5.0, "r89_juntas": 22.0},
    }]
    inc_rmr, _ = evaluate_excel_rmr_rows({"T1": rmr_rows}, has_lgg_sheet=False)
    assert any(i["columna"] == "r89_juntas" for i in inc_rmr)


def test_rmr_subratings_column_resolution():
    import openpyxl
    from app.core.adapters.excel.rmr_reader import resolve_rmr_subratings_from_sheet

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Validación_RMR"
    headers = [
        "Sondaje", "De", "A", "Abertura (mm)", "Rugosidad ISRM",
        "R76 Resistencia", "R76 RQD", "Espaciamiento", "Persistencia", "Abertura", "Rugosidad", "Relleno", "Intemperismo", "Condición de Juntas", "Presencia de Agua", "RMR 76",
        "R89 Resistencia", "R89 RQD", "Espaciamiento", "Persistencia", "Abertura", "Rugosidad", "Relleno", "Intemperismo", "Condición de Juntas", "Presencia de Agua", "RMR 89",
    ]
    ws.append(headers)

    res = resolve_rmr_subratings_from_sheet(ws, h_idx=1)
    assert res["rmr76"] == 16
    assert res["rmr89"] == 27
    assert res["r76_persistencia"] == 9
    assert res["r76_juntas"] == 14
    assert res["r89_persistencia"] == 20
    assert res["r89_juntas"] == 25
