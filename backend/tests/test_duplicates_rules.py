"""
tests/test_duplicates_rules.py
Pruebas unitarias para detección de solapes/brechas en LGG y duplicados estructurales en EST (motor SSOT).
"""

from app.validation.adapters.excel_adapter import (
    evaluate_excel_est_structures,
    evaluate_excel_lgg_runs,
)


def _lgg_run(**overrides):
    row = {
        "_fila_excel": 9,
        "taladro": "DH-01",
        "proyecto": "Ferrobamba",
        "corrida": 4,
        "de": 10.0,
        "a": 11.5,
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
        "tipo_est1": "JN",
        "tipo_est2": "-1",
        "abertura": 0.5,
        "espesor": 0.0,
        "relleno1": "cwf",
        "relleno2": "-1",
        "intemperismo": "SWD",
        "rugosidad": 6,
        "jrc10": 9.0,
        "agua_obs": "CDC",
        "geologo": "J.PEREZ",
        "campana": "2026",
        "comentarios": "",
    }
    row.update(overrides)
    return row


def test_overlap_vs_gap_lgg_ssot():
    """Diferencia estricta entre solape (de < prev_a -> de.CRU.2) y brecha limpia (de > prev_a -> de.CRU.1 sin de.CRU.2)."""
    runs_overlap = [
        _lgg_run(_fila_excel=10, taladro="DH-OVERLAP", corrida=1, de=0.0, a=1.5),
        _lgg_run(_fila_excel=11, taladro="DH-OVERLAP", corrida=2, de=1.2, a=2.7),
    ]
    inc_ov, _ = evaluate_excel_lgg_runs({"DH-OVERLAP": runs_overlap}, default_proyecto="Ferrobamba")
    ov_codes = {i["rule_code"] for i in inc_ov}
    assert "de.CRU.2" in ov_codes

    runs_gap = [
        _lgg_run(_fila_excel=10, taladro="DH-GAP", corrida=1, de=0.0, a=1.5),
        _lgg_run(_fila_excel=11, taladro="DH-GAP", corrida=2, de=2.0, a=3.5),
    ]
    inc_gap, _ = evaluate_excel_lgg_runs({"DH-GAP": runs_gap}, default_proyecto="Ferrobamba")
    gap_codes = {i["rule_code"] for i in inc_gap}
    assert "de.CRU.1" in gap_codes
    assert "de.CRU.2" not in gap_codes


def test_duplicate_structure_est_ssot():
    lgg_runs = [
        _lgg_run(_fila_excel=2, taladro="DH-01", corrida=1, de=0.0, a=1.5),
        _lgg_run(_fila_excel=3, taladro="DH-01", corrida=2, de=1.5, a=3.0),
    ]

    def _est(**overrides):
        row = {
            "_fila_excel": 100,
            "taladro": "DH-01",
            "proyecto": "Ferrobamba",
            "de": 0.0,
            "a": 1.5,
            "profundidad": 0.75,
            "lito1": "MZB",
            "lito2": "MZB",
            "lito3": "MZB_EQ",
            "tipo_estructura": "JN",
            "alfa": 80.0,
            "beta": 45.0,
            "dip": 40.0,
            "azimuth": 120.0,
            "forma": 1,
            "rugosidad": 6,
            "jrc10": 6,
            "abertura": 1.0,
            "weathering": "SWD",
            "espesor": 1.0,
            "relleno1": "ca",
            "relleno2": -1,
            "dureza_pared": "R3",
            "agua": "CDC",
            "geotecnico": "JP",
            "comentario": "",
            "campana": 2026,
        }
        row.update(overrides)
        return row

    structures = [
        _est(_fila_excel=100, profundidad=0.75, tipo_estructura="JN", alfa=80.0, beta=45.0),
        _est(_fila_excel=101, profundidad=0.75, tipo_estructura="JN", alfa=80.0, beta=45.0),
        _est(_fila_excel=102, de=1.5, a=3.0, profundidad=2.25, tipo_estructura="SZ", alfa=52.0, beta=25.0),
        _est(_fila_excel=103, de=1.5, a=3.0, profundidad=2.25, tipo_estructura="SZ", alfa=78.0, beta=110.0),
    ]
    incidencias, _ = evaluate_excel_est_structures(
        {"DH-01": structures}, {"DH-01": lgg_runs}, default_proyecto="Ferrobamba"
    )
    dup_anoms = [i for i in incidencias if i["rule_code"] == "profundidad.CRU.8" or "duplicad" in i["mensaje"].lower()]
    dup_rows = {i["fila_excel"] for i in dup_anoms}
    assert 101 in dup_rows
    assert 102 not in dup_rows
    assert 103 not in dup_rows
