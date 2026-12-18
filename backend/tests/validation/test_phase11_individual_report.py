"""Tests for the Individual Drillhole Technical Report (aggregator, matplotlib charts, DOCX and PDF export)."""
from __future__ import annotations

import io
import zipfile
from fastapi.testclient import TestClient

from app.main import app
from app.reports.aggregator import build_individual_report_data
from app.reports.charts import render_all_report_figures
from app.reports.pdf_builder import build_individual_pdf_bytes
import app.routers.reports as reports_router


def _sample_taladro_payload() -> dict:
    return {
        "name": "CHGT25-002",
        "proyecto": "Chalcobamba",
        "geologo": "HEADER_GEO",
        "diametro": "HQ3",
        "inclinacion": -60.0,
        "campana": "Campaña 2025",
        "fecha_registro": "2025-08-14",
        "collar_este": 791234.5,
        "collar_norte": 8445678.25,
        "collar_cota": 4210.5,
        "prof_final_eoh": 6.0,
        "turno": "D",
        "surveys": [
            {"depth": 0.0, "dip": -60.0, "azimuth": 125.5},
            {"depth": 6.0, "dip": -61.5, "azimuth": 127.0},
        ],
        "corridas": [
            {
                "corrida": 1,
                "de": 0.0,
                "a": 1.5,
                "rec_m": 1.45,
                "rqd_m": 1.1,
                "lrf_m": 0.35,
                "small_frag_m": 0.0,
                "frf": 2,
                "lito1": "MZQ",
                "lito2": "MZQ",
                "lito3": "MZQ",
                "resistencia": "R4",
                "tipo_est1": "JN",
                "tipo_est2": "-1",
                "frac_nat": 3,
                "frac_buz30": 1,
                "frac_buz60": 1,
                "frac_buz90": 1,
                "abertura": 0.5,
                "rugosidad": 7,
                "jrc10": 5.0,
                "intemperismo": "SWD",
                "relleno1": "OX",
                "relleno2": "-1",
                "espesor": 0.5,
                "agua_obs": "CDC",
                "geologo": "RM",
                "campana": "Campaña 2025",
            },
            {
                "corrida": 2,
                "de": 1.5,
                "a": 3.0,
                "rec_m": 1.0,
                "rqd_m": 0.3,
                "lrf_m": 0.7,
                "small_frag_m": 0.0,
                "frf": 8,
                "lito1": "LMT",
                "lito2": "LMT",
                "lito3": "LMT_M",
                "resistencia": "R1",
                "tipo_est1": "SZ",
                "tipo_est2": "-1",
                "frac_nat": 12,
                "frac_buz30": 6,
                "frac_buz60": 4,
                "frac_buz90": 2,
                "abertura": 3.0,
                "rugosidad": 8,
                "jrc10": 3.0,
                "intemperismo": "HWA",
                "relleno1": "CL",
                "relleno2": "-1",
                "espesor": 3.0,
                "agua_obs": "CGP",
                "geologo": "JCH",
                "campana": "Campaña 2025",
            },
            {
                "corrida": 3,
                "de": 3.0,
                "a": 4.5,
                "rec_m": 1.5,
                "rqd_m": 1.45,
                "lrf_m": 0.0,
                "small_frag_m": 0.0,
                "frf": 0,
                "lito1": "MZQ",
                "lito2": "MZQ",
                "lito3": "MZQ",
                "resistencia": "R4",
                "tipo_est1": "JN",
                "tipo_est2": "-1",
                "frac_nat": 1,
                "frac_buz30": 0,
                "frac_buz60": 1,
                "frac_buz90": 0,
                "abertura": 0.2,
                "rugosidad": 7,
                "jrc10": 5.0,
                "intemperismo": "UWF",
                "relleno1": "CWF",
                "relleno2": "-1",
                "espesor": 0.2,
                "agua_obs": "CDC",
                "geologo": "RM",
                "campana": "Campaña 2025",
            },
        ],
        "discontinuidades": [
            {
                "de": 0.0,
                "a": 1.5,
                "profundidad": 0.8,
                "lito1": "MZQ",
                "tipo_estructura": "JN",
                "alfa": 40.0,
                "beta": 110.0,
                "dip": 65.0,
                "azimuth": 210.0,
                "forma": 1,
                "rugosidad": 7,
                "jrc10": 5.0,
                "abertura": 0.5,
                "espesor": 0.5,
                "relleno1": "OX",
                "relleno2": "-1",
                "dureza_pared": "R4",
                "weathering": "SWD",
                "agua": "CDC",
                "geotecnico": "EST_ONLY_GEO",
                "campana": "Campaña 2025",
            },
            {
                "de": 1.5,
                "a": 3.0,
                "profundidad": -1.0,
                "lito1": "LMT",
                "tipo_estructura": "RF",
                "alfa": -1.0,
                "beta": -1.0,
                "dip": -1.0,
                "azimuth": -1.0,
                "forma": 3,
                "rugosidad": 8,
                "jrc10": 3.0,
                "abertura": 1.0,
                "espesor": 1.0,
                "relleno1": "CL",
                "relleno2": "-1",
                "dureza_pared": "R2",
                "weathering": "MWM",
                "agua": "CDC",
                "geotecnico": "EST_ONLY_GEO_2",
                "campana": "Campaña 2025",
            },
        ],
        "ensayos_plt": [
            {
                "nro_muestra": "PLT-01",
                "from_m": 0.5,
                "to_m": 0.7,
                "litologia_1": "MZQ",
                "is_50_mpa": 5.25,
                "ucs": 64.5,
                "isrm_indice_r": "R4",
                "tipo_rotura_code": "V",
                "ejecutadoPor": "PLT_ONLY_GEO",
            }
        ],
    }


def test_aggregator_extracts_lgg_geologists_pending_fields_and_sections():
    data = build_individual_report_data(_sample_taladro_payload())
    rows_map = {r["identificacion"]: r["dato"] for r in data["sec01"]["rows"]}

    assert rows_map["Código del sondaje"] == "CHGT25-002"
    assert rows_map["Proyecto / campaña"] == "Chalcobamba / 2025"
    assert rows_map["Datum / zona UTM"] == "Pendiente"
    assert rows_map["Sistema de orientación / calidad"] == "Pendiente"
    assert rows_map["Azimut inicial (°) / inclinación (°)"] == "125,5 / -60"
    assert rows_map["Azimut final (°) / inclinación final (°)"] == "127 / -61,5"
    # Solo geólogos de LGG en orden de aparición (sin EST_ONLY_GEO ni PLT_ONLY_GEO)
    assert rows_map["Responsables del LGG"] == "RM, JCH"
    assert len(data["sec01"]["trajectory_points"]) == 2
    assert data["sec04"]["kpis"]["longitud_logueada"] == "4,50 m"
    assert data["sec06"]["plt_count"] == 1
    assert any(p["desde"] == "1,50" and p["hasta"] == "3,00" for p in data["sec05"]["priority_rows"])


def test_individual_report_preview_docx_and_pdf_endpoints():
    payload = _sample_taladro_payload()
    with TestClient(app) as client:
        # 1. Preview JSON + 3 PNG base64 charts
        res_prev = client.post("/api/reports/individual/preview", json=payload)
        assert res_prev.status_code == 200
        body = res_prev.json()
        assert body["report"]["meta"]["codigo"] == "CHGT25-002"
        assert "fig1" not in body["figures"]
        for fig_key in ("fig2", "fig3", "fig4"):
            assert body["figures"][fig_key].startswith("data:image/png;base64,")

        # 2. Export DOCX
        res_docx = client.post("/api/reports/individual/docx", json=payload)
        assert res_docx.status_code == 200
        assert "wordprocessingml.document" in res_docx.headers["content-type"]
        with zipfile.ZipFile(io.BytesIO(res_docx.content)) as zf:
            names = zf.namelist()
            assert "word/document.xml" in names
            media_imgs = [n for n in names if n.startswith("word/media/image")]
            assert len(media_imgs) == 4
            doc_xml = zf.read("word/document.xml").decode("utf-8")
            assert "CHGT25-002" in doc_xml
            assert "5.  CLASIFICACIÓN GEOMECÁNICA" in doc_xml
            assert "1.1 Trayectoria" not in doc_xml
            assert "3.2 Condición" not in doc_xml
            assert "4.1 Litología principal" not in doc_xml
            assert "5.2 Tramos prioritarios" not in doc_xml
            assert "6.  ENSAYOS, QA/QC Y CONCLUSIONES" not in doc_xml

        # 3. Export PDF (conversión directa del DOCX)
        res_pdf = client.post("/api/reports/individual/pdf", json=payload)
        assert res_pdf.status_code == 200
        assert res_pdf.headers["content-type"].startswith("application/pdf")
        assert res_pdf.content.startswith(b"%PDF-")


def test_individual_report_handles_empty_drillhole_gracefully():
    empty_payload = {
        "name": "EMPTY-01",
        "proyecto": "Ferrobamba",
        "geologo": "AB",
        "diametro": "NQ3",
        "inclinacion": -90,
        "campana": "Campaña 2026",
        "fecha_registro": "",
        "surveys": [],
        "corridas": [],
        "discontinuidades": [],
        "ensayos_plt": [],
    }
    with TestClient(app) as client:
        res_prev = client.post("/api/reports/individual/preview", json=empty_payload)
        assert res_prev.status_code == 200
        res_docx = client.post("/api/reports/individual/docx", json=empty_payload)
        assert res_docx.status_code == 200
        res_pdf = client.post("/api/reports/individual/pdf", json=empty_payload)
        assert res_pdf.status_code == 200
        assert res_pdf.content.startswith(b"%PDF-")


def test_individual_report_pdf_falls_back_to_native_builder(monkeypatch):
    payload = _sample_taladro_payload()
    report_data = build_individual_report_data(payload)
    figures = render_all_report_figures(report_data)
    native_pdf = build_individual_pdf_bytes(report_data, figures)
    assert native_pdf.startswith(b"%PDF-")

    def _fail_converter(_docx_bytes: bytes) -> bytes:
        raise RuntimeError("No converter available in container")

    monkeypatch.setattr(reports_router, "convert_docx_bytes_to_pdf_bytes", _fail_converter)
    with TestClient(app) as client:
        res_pdf = client.post("/api/reports/individual/pdf", json=payload)
        assert res_pdf.status_code == 200
        assert res_pdf.headers["content-type"].startswith("application/pdf")
        assert res_pdf.content.startswith(b"%PDF-")
        assert len(res_pdf.content) > 50_000
