"""Phase 5 SSOT validation tests: Collar/Survey, PLT, Cross-Module EOH, API latency & Excel export."""
from __future__ import annotations

import copy
import time
from typing import Any, Dict, List

import openpyxl
from fastapi.testclient import TestClient

from app.main import app
from app.services.ddh_excel_exporter import generar_excel_reporte_core
from app.validation.adapters.payload_adapter import snapshot_from_payload
from app.validation.contracts import Operation, Severity
from app.validation.service import get_validation_service
from app.validator import _validate_revision_workbooks


def _valid_collar(**overrides) -> Dict[str, Any]:
    base: Dict[str, Any] = {
        "name": "FEGT26-001",
        "proyecto": "Ferrobamba",
        "geologo": "J.PEREZ",
        "diametro": "HQ3",
        "inclinacion": -60.0,
        "campana": "2026",
        "collar_este": 790000.0,
        "collar_norte": 8440000.0,
        "collar_cota": 4200.0,
        "prof_final_eoh": 3.0,
    }
    base.update(overrides)
    return base


def _valid_lgg_run(corrida: int = 1, de: float = 0.0, a: float = 1.5, **overrides) -> Dict[str, Any]:
    row = {
        "corrida": corrida,
        "de": de,
        "a": a,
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


def _valid_plt_row(**overrides) -> Dict[str, Any]:
    row: Dict[str, Any] = {
        "fecha": "2026-03-01",
        "nro_muestra": "M01",
        "nro_caja": 1,
        "corrida_desde": 0.0,
        "corrida_hasta": 1.5,
        "long_de_corrida_m": 1.5,
        "from_m": 0.2,
        "to_m": 0.35,
        "este_m": 790010.0,
        "norte_m": 8440010.0,
        "elevacion_msnm": 4205.0,
        "long_de_muestra_mm": 150.0,
        "tipo_de_ensayo": "D",
        "diametro_taladro_nominacion": "HQ",
        "litologia_1": "MZB",
        "litologia_2": "MZB",
        "litologia_3": "MZB_EQ",
        "tipo_litologico": "INTRUSIVOS",
        "factor_k": 8.29,
        "d_mm": 63.5,
        "p_instr_kn": 15.0,
        "tipo_rotura_code": "M",
        "direccion_rotura_code": "Pa",
        "ejecutadoPor": "CBA",
        "is_mpa": 3.72,
        "fact_corr": 1.11,
        "is_50_mpa": 4.13,
        "ucs": 34.2,
        "isrm_indice_r": "R3",
        "observaciones": "",
    }
    row.update(overrides)
    return row


def _eval_payload(payload: Dict[str, Any], op: Operation = Operation.PREVIEW):
    svc = get_validation_service()
    return svc.evaluate_taladro(snapshot_from_payload(payload), op)


def test_collar_and_survey_ssot_rules():
    base = _valid_collar()
    base["corridas"] = [_valid_lgg_run(1, 0.0, 1.5), _valid_lgg_run(2, 1.5, 3.0)]
    base["surveys"] = [{"depth": 1.5, "dip": 60.0, "azimuth": 120.0}, {"depth": 3.0, "dip": 61.0, "azimuth": 120.0}]
    base["discontinuidades"] = []
    base["ensayos_plt"] = []

    res_ok = _eval_payload(base)
    assert res_ok.can_save is True
    assert res_ok.findings == []

    # 1. Required collar fields, EOH=0 rule (01_COLLAR_Y_SURVEY:370), 0° valid inclinacion
    inc_zero = copy.deepcopy(base)
    inc_zero["inclinacion"] = 0.0
    assert _eval_payload(inc_zero).can_save is True

    eoh_zero = copy.deepcopy(base)
    eoh_zero["prof_final_eoh"] = 0
    res_eoh_zero = _eval_payload(eoh_zero)
    assert any(f.rule_code == "collar.prof_final_eoh.POS" and f.severity == Severity.ALERTA for f in res_eoh_zero.findings)
    assert res_eoh_zero.can_save is False

    empty_collar = copy.deepcopy(base)
    empty_collar["geologo"] = ""
    empty_collar["diametro"] = ""
    empty_collar["inclinacion"] = ""
    assert _eval_payload(empty_collar).can_save is True
    assert not (
        {"collar.geologo.OBL", "collar.diametro.OBL", "collar.inclinacion.OBL"}
        & {f.rule_code for f in _eval_payload(empty_collar).findings}
    )

    empty_collar["collar_este"] = 0
    res_vac = _eval_payload(empty_collar)
    assert "collar.collar_este.OBL" in {f.rule_code for f in res_vac.findings}
    assert res_vac.can_save is False

    # 2. COLLAR_EOH_DISCREPA_LGG (warning beyond 0.05m, allowed within 0.05m)
    eoh_disc = copy.deepcopy(base)
    eoh_disc["prof_final_eoh"] = 10.0
    res_disc = _eval_payload(eoh_disc)
    disc_f = [f for f in res_disc.findings if f.rule_code == "COLLAR_EOH_DISCREPA_LGG"]
    assert len(disc_f) == 1
    assert disc_f[0].severity == Severity.ADVERTENCIA
    assert disc_f[0].field_id == "header-prof_final_eoh"
    assert res_disc.can_save is True

    # 3. Survey rules (EXCEDE_EOH, DIP_RANGO, AZIMUTH_RANGO, DIP_CAMBIO_BRUSCO) + vacant row ignored
    bad_sur = copy.deepcopy(base)
    bad_sur["surveys"] = [
        {"depth": 0.0, "dip": 0.0, "azimuth": 0.0},
        {"depth": 5.0, "dip": 95.0, "azimuth": 375.0},
        {"depth": "", "dip": "", "azimuth": ""},
    ]
    res_sur = _eval_payload(bad_sur)
    sur_codes = {f.rule_code for f in res_sur.findings}
    assert {"SURVEY_DEPTH_EXCEDE_EOH", "SURVEY_DIP_RANGO", "SURVEY_AZIMUTH_RANGO", "SURVEY_DIP_CAMBIO_BRUSCO"} <= sur_codes
    assert not any(f.row_index == 2 for f in res_sur.findings)


def test_plt_ssot_rules_and_field_ids():
    base = _valid_collar(prof_final_eoh=1.5)
    base["corridas"] = [_valid_lgg_run(1, 0.0, 1.5)]
    base["ensayos_plt"] = [_valid_plt_row()]
    res_ok = _eval_payload(base)
    assert res_ok.can_save is True
    assert [f for f in res_ok.findings if f.module == "PLT"] == []

    bad_plt = copy.deepcopy(base)
    bad_plt["ensayos_plt"] = [
        _valid_plt_row(
            from_m=1.2,
            to_m=0.8,
            long_de_muestra_mm=30.0,
            d_mm=63.5,
            p_instr_kn=0.0,
            is_50_mpa=30.0,
            ucs=600.0,
            tipo_rotura_code="X",
            direccion_rotura_code="ZZ",
            litologia_1="QT",
            isrm_indice_r="R6",
            este_m=795000.0,
            norte_m=8445000.0,
            elevacion_msnm=5000.0,
        ),
        _valid_plt_row(
            nro_muestra="M01",
            corrida_desde=0.0,
            corrida_hasta=1.5,
            from_m=2.0,
            to_m=2.2,
            tipo_rotura_code="-1",
        ),
        _valid_plt_row(
            nro_muestra="M03",
            corrida_desde=0.0,
            corrida_hasta=1.5,
            from_m=1.4,
            to_m=1.7,
        ),
    ]
    res_bad = _eval_payload(bad_plt)
    codes = {f.rule_code for f in res_bad.findings if f.module == "PLT"}
    assert {
        "PLT_FROM_MAYOR_TO",
        "PLT_LONGITUD_MENOR_D",
        "PLT_P_INSTR_INVALIDO",
        "PLT_IS50_ANOMALO",
        "PLT_UCS_FUERA_RANGO",
        "PLT_TIPO_ROTURA_INVALIDO",
        "PLT_DIRECCION_ROTURA_INVALIDA",
        "PLT_INTERVALO_HUERFANO",
        "PLT_INTERVALO_FUERA_CORRIDA",
        "PLT_LITOLOGIA_DISCREPA",
        "PLT_DISCREPANCIA_GEOMECANICA",
        "PLT_ESTE_LEJOS_COLLAR",
        "PLT_NORTE_LEJOS_COLLAR",
        "PLT_ELEVACION_LEJOS_COLLAR",
        "PLT_MUESTRA_DUPLICADA",
        "plt.tipo_rotura_code.OBL",
    } <= codes
    assert all(f.field_id.startswith("plt-cell-") for f in res_bad.findings if f.module == "PLT")
    assert res_bad.can_save is False


def test_full_workbook_audit_export_and_preview_latency(tmp_path):
    # Build complete DDH workbook + Collar + Survey workbooks -> run _validate_revision_workbooks + Excel export
    wb_main = openpyxl.Workbook()
    ws_lgg = wb_main.active
    ws_lgg.title = "LGG"
    ws_lgg.append([
        "Taladro", "Corrida", "De", "A", "Rec (m)", "RQD (m)", "LRF (m)", "FRF", "Frag<10 (m)",
        "Frac Nat", "Frac 30", "Frac 60", "Frac 90", "Lito 1", "Lito 2", "Lito 3",
        "Resistencia", "Tipo Est 1", "Tipo Est 2", "Abertura", "Espesor", "Relleno 1", "Relleno 2",
        "Intemperismo", "Rugosidad", "JRC10", "Agua", "Geologo", "Campana", "Comentarios",
    ])
    ws_lgg.append([
        "FEGT26-001", 1, 0.0, 1.5, 1.5, 1.0, 0.0, 0, 0.5,
        2, 1, 1, 0, "MZB", "MZB", "MZB_EQ",
        "R3", "JN", -1, 1.0, -1, "ca", -1,
        "SWD", 5, 2, "CDC", "J.PEREZ", 2026, "",
    ])

    ws_est = wb_main.create_sheet("EST")
    ws_est.append([
        "Taladro", "De", "A", "Profundidad", "Lito 1", "Lito 2", "Lito 3",
        "Tipo Estructura", "Alfa", "Beta", "Dip", "Azimuth", "Forma", "Rugosidad", "JRC10",
        "Abertura", "Weathering", "Espesor", "Relleno 1", "Relleno 2", "Dureza Pared", "Agua",
        "Geotecnico", "Comentario", "Campana",
    ])
    ws_est.append([
        "FEGT26-001", 0.0, 1.5, 0.75, "MZB", "MZB", "MZB_EQ",
        "JN", 60, 120, 45, 180, 1, 6, 6,
        1.0, "SWD", 1.0, "ca", -1, "R3", "CDC",
        "JP", "", 2026,
    ])

    wb_col = openpyxl.Workbook()
    ws_col = wb_col.active
    ws_col.title = "Collar"
    ws_col.append(["Taladro", "EOH"])
    ws_col.append(["FEGT26-001", 2.0])  # Triggers R301 via SSOT eoh

    wb_sur = openpyxl.Workbook()
    ws_sur = wb_sur.active
    ws_sur.title = "Survey"
    ws_sur.append(["Taladro", "Depth"])
    ws_sur.append(["FEGT26-001", 1.5])

    out_json = tmp_path / "diag.json"
    diag = _validate_revision_workbooks(
        wb_main,
        wb_col,
        wb_sur,
        {"proyecto": "Ferrobamba", "formato": "tradicional", "lgg": {"sheet": "LGG"}, "est": {"sheet": "EST"}, "collar": {"sheet": "Collar"}, "survey": {"sheet": "Survey"}},
        str(out_json),
    )
    assert out_json.exists()
    assert any(i.get("rule_code") == "R301" for i in diag["incidencias"])
    assert diag["cruce_collar_survey"]["taladros"]["FEGT26-001"]["estado_global"] == "DISCREPANCIA"

    wb_rep = generar_excel_reporte_core(
        diag,
        {"resumen_por_celda_padre": {}, "distribucion_campania": [], "distribucion_geotecnico": []},
        diag["incidencias"],
    )
    try:
        assert "Cruce Collar-Survey" in wb_rep.sheetnames
        assert "❌ Catálogo de Errores" in wb_rep.sheetnames
    finally:
        wb_rep.close()

    # Check API /api/validation/taladro/preview + /api/validate-row latency & parity
    client = TestClient(app)
    preview_payload = _valid_collar(
        prof_final_eoh=1.5,
        corridas=[_valid_lgg_run(1, 0.0, 1.5)],
        surveys=[{"depth": 1.5, "dip": 60.0, "azimuth": 120.0}],
        discontinuidades=[],
        ensayos_plt=[_valid_plt_row()],
    )
    t0 = time.perf_counter()
    res_api = client.post("/api/validation/taladro/preview", json=preview_payload)
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    assert res_api.status_code == 200
    assert res_api.json()["can_save"] is True
    assert elapsed_ms < 500.0

    # Also ensure 'corridas' & 'discontinuidades' aliases are evaluated even when 'lgg_runs'/'est_structures' default to []
    bad_preview = copy.deepcopy(preview_payload)
    bad_preview["corridas"][0]["rec_m"] = 2.0  # > avance 1.5m
    bad_res = client.post("/api/validation/taladro/preview", json=bad_preview)
    assert bad_res.status_code == 200
    assert any(i["rule_id"] == "lgg.rec_m.COD.4" for i in bad_res.json()["issues"])

    row_res = client.post("/api/validate-row", json=_valid_lgg_run(1, 0.0, 1.5))
    assert row_res.status_code == 200
    assert row_res.json()["is_valid"] is True


def test_excel_tradicional_small_frag_and_rmr_global_id_matching():
    from app.validation.adapters.excel_adapter import (
        evaluate_excel_lgg_runs,
        evaluate_excel_rmr_rows,
    )

    # 1. Tradicional LGG sheet without small_frag_m column must NOT emit small_frag_m.OBL.2
    trad_row = _valid_lgg_run(1, 0.0, 1.5, taladro="FEGT20-001", _fila_excel=7)
    trad_row.pop("small_frag_m", None)
    inc_no_sf, _ = evaluate_excel_lgg_runs(
        {"FEGT20-001": [trad_row]},
        l_map={"taladro": 2, "de": 3, "a": 4, "rec_m": 5},
        default_proyecto="Ferrobamba",
    )
    assert not any(i["rule_code"] == "small_frag_m.OBL.2" for i in inc_no_sf)

    # 2026 LGG sheet WITH small_frag_m column mapped MUST emit small_frag_m.OBL.2 when empty
    inc_with_sf, _ = evaluate_excel_lgg_runs(
        {"FEGT20-001": [trad_row]},
        l_map={"taladro": 2, "de": 3, "a": 4, "rec_m": 5, "small_frag_m": 6},
        default_proyecto="Ferrobamba",
    )
    assert any(i["rule_code"] == "small_frag_m.OBL.2" for i in inc_with_sf)

    # 2. LGG using global row ID (e.g. 258..557 across 300 rows) vs RMR local corridas 1..300
    lgg_global = [
        _valid_lgg_run(
            corrida=258 + idx,
            de=round(idx * 1.5, 2),
            a=round((idx + 1) * 1.5, 2),
            taladro="FEGT20-002",
        )
        for idx in range(300)
    ]
    rmr_local = [
        {
            "_fila_excel": 259 + idx,
            "sondaje": "FEGT20-002",
            "corrida": 1 + idx,
            "de": round(idx * 1.5, 2),
            "a": round((idx + 1) * 1.5, 2),
            "long_corrida": 1.5,
            "rec_m": 1.4,
            "rec_pct": 93.3,
            "rqd_m": 0.9,
            "rqd_pct": 60.0,
            "lrf_m": 0.5,
            "frf": 11,
            "frac_nat": 3,
            "total_frac": 14,
            "ff_1m": 9.3,
            "espaciamiento_mm": 107.1,
            "lito1": "MZB",
            "lito2": "MZB",
            "lito3": "MZB_EQ",
            "resistencia": "R4",
            "tipo_estructura": "JN",
            "abertura_mm": 0.5,
            "rugosidad": 6,
            "relleno": "cwf",
            "clasificacion_relleno": 6,
            "intemperismo": "SWD",
            "jrc10": 9.0,
            "espesor_relleno": 0.0,
            "presencia_agua": "CDC",
            "campana": "2026",
        }
        for idx in range(300)
    ]
    inc_ok, _ = evaluate_excel_rmr_rows({"FEGT20-002": rmr_local}, lgg_global, dry_threshold=9999.0, nf_threshold=9999.0, has_lgg_sheet=True)
    assert not any(i["rule_code"] in ("rmr_corrida.CRU.1", "rmr_corrida.CRU.2") for i in inc_ok)

    # Extra orphan corrida #301 must still be flagged as rmr_corrida.CRU.1
    orphan_rmr = dict(rmr_local[0], _fila_excel=600, corrida=301, de=450.0, a=451.5)
    inc_extra, _ = evaluate_excel_rmr_rows({"FEGT20-002": rmr_local + [orphan_rmr]}, lgg_global, dry_threshold=9999.0, nf_threshold=9999.0, has_lgg_sheet=True)
    assert any(i["rule_code"] == "rmr_corrida.CRU.1" and i["fila_excel"] == 600 for i in inc_extra)
