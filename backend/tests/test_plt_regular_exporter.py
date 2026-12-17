"""
tests/test_plt_regular_exporter.py — Pruebas unitarias para el exportador oficial PLT Regulares
basado en `backend/templates/plt_regular_template.xlsx`.
"""
import io

from fastapi.testclient import TestClient
import openpyxl

from app.main import app
from app.services.plt_regular_exporter import export_plt_regulares_to_excel


def _sample_reg_row(
    *,
    proyecto=None,
    taladro="CHGT25-002",
    nro_muestra="M01",
    fecha="2025-08-06",
    d_mm=60.9,
    long_mm=160.0,
    p_kn=7.463,
    is_mpa=2.01,
    fact_corr=1.094,
    factor_k=12.63,
    ucs=27.81,
):
    return {
        "campana": "2025",
        "fecha": fecha,
        "taladro": taladro,
        "nro_muestra": nro_muestra,
        "nro_caja": -1,
        "corrida_desde": 12.5,
        "corrida_hasta": 13.9,
        "from_m": 12.7,
        "to_m": 12.9,
        "long_corrida_m": 1.4,
        "este_m": 785948.9,
        "norte_m": 8443345.5,
        "elevacion_msnm": 4512.8,
        "long_muestra_mm": long_mm,
        "tipo_ensayo": "D",
        "diametro": "HQ3",
        "litologia_1": "LMT",
        "litologia_2": "MSK",
        "litologia_3": "LMT_M",
        "tipo_litologico": "Metamórficas",
        "d_mm": d_mm,
        "val_long": "OK",
        "p_kn": p_kn,
        "tipo_fractura": "M",
        "direccion_rotura": "NA",
        "ejecutado_por": "RM",
        "is_mpa": is_mpa,
        "fact_corr": fact_corr,
        "is_50": 2.2,
        "factor_k": factor_k,
        "ucs": ucs,
        "resistencia_isrm": "R3",
        "observaciones": "Prueba regular",
        "codigo_muestra": f"{taladro}-{nro_muestra}",
        "proyecto": proyecto,
    }


def test_export_todos_respeta_orden_fbb_chb_cha_y_omite_vacias():
    # CHA primero y CHB segundo en entrada -> debe ordenar FBB, CHB, CHA; y sin proyecto va en FBB con AJ vacío
    rows = [
        _sample_reg_row(proyecto="Charcas", taladro="CHAGT25-001", nro_muestra="M01"),
        _sample_reg_row(proyecto="Chalcobamba", taladro="CHGT25-002", nro_muestra="M01"),
        _sample_reg_row(proyecto=None, taladro="SIN-01", nro_muestra="M01"),
    ]
    buf, fname = export_plt_regulares_to_excel(rows)
    assert fname == "GT_PLT_REGULAR.xlsx"
    wb = openpyxl.load_workbook(buf)
    assert wb.sheetnames == ["PLT_R_FBB", "PLT_R_CHB", "PLT_R_CHA"]
    assert wb["PLT_R_FBB"]["AJ2"].value is None
    assert wb["PLT_R_CHB"]["AJ2"].value == "Chalcobamba"
    assert wb["PLT_R_CHA"]["AJ2"].value == "Charcas"

    # Si Charcas está vacío -> no crea PLT_R_CHA
    buf2, _ = export_plt_regulares_to_excel([
        _sample_reg_row(proyecto="Chalcobamba", taladro="CHGT25-002", nro_muestra="M01"),
        _sample_reg_row(proyecto="Ferrobamba", taladro="FEGT25-001", nro_muestra="M01"),
    ])
    wb2 = openpyxl.load_workbook(buf2)
    assert wb2.sheetnames == ["PLT_R_FBB", "PLT_R_CHB"]

    # Si solo Chalcobamba tiene datos en Todos -> solo hoja PLT_R_CHB
    buf3, _ = export_plt_regulares_to_excel([
        _sample_reg_row(proyecto="Chalcobamba", taladro="CHGT25-002", nro_muestra="M01"),
    ])
    wb3 = openpyxl.load_workbook(buf3)
    assert wb3.sheetnames == ["PLT_R_CHB"]


def test_export_proyecto_y_estilos_formulas_originales():
    # Simula también payload del frontend por taladro (usePltState / EnsayoPlt)
    taladro_row = {
        "fecha": "2025-08-06",
        "taladro": "CHAGT25-003",
        "nro_muestra": "M02",
        "nro_caja": 4,
        "corrida_desde": 20.0,
        "corrida_hasta": 22.0,
        "from_m": 20.5,
        "to_m": 20.7,
        "este_m": 780000.1,
        "norte_m": 8440000.2,
        "elevacion_msnm": 4100.3,
        "tipo_de_ensayo": "D",
        "diametro_taladro_nominacion": "HQ",
        "litologia_1": "MZB",
        "tipo_litologico": "Intrusivo",
        "d_mm": 63.5,
        "verif_de_longitud": "OK",
        "p_instr_kn": 10.0,
        "tipo_rotura_code": "M",
        "direccion_rotura_code": "Pa",
        "ejecutadoPor": "GEMA",
        "is_mpa": 2.48,
        "fact_corr": 1.113,
        "is_50_mpa": 2.76,
        "factor_k": 14.0,
        "ucs": 38.64,
        "proyecto": "Charcas",
    }
    buf, fname = export_plt_regulares_to_excel(
        [taladro_row], proyecto_filtro="Charcas", taladro_filtro="CHAGT25-003"
    )
    assert fname == "GT_CHA_PLT_REGULAR_CHAGT25-003.xlsx"
    wb = openpyxl.load_workbook(buf)
    assert wb.sheetnames == ["PLT_R"]
    ws = wb["PLT_R"]
    assert ws.max_column == 36
    assert ws.freeze_panes == "A2"
    assert ws.auto_filter.ref == "A1:AJ2"
    # Fórmulas exactas del Excel histórico: solo AD, AG y AI
    assert ws["AD2"].value == "=AC2*AB2"
    assert "SUELO" in str(ws["AG2"].value) and "R6" in str(ws["AG2"].value)
    assert ws["AI2"].value == '=C2&"-"&D2'
    # Resto valores directos (no fórmulas inventadas) y estilos originales
    assert ws["J2"].value == "OK"
    assert ws["K2"].value == 2.0
    assert ws["O2"].value == 200.0
    assert ws["L2"].number_format == "0.00"
    assert ws["AB2"].number_format == "0.00"
    assert ws["B2"].number_format == "mm-dd-yy"
    assert ws["AJ2"].value == "Charcas"


def test_post_exportar_template_regulares_endpoint():
    client = TestClient(app)
    res = client.post(
        "/api/ensayos-plt/exportar-template",
        json={
            "proyecto": "Ferrobamba",
            "taladro": "FEGT25-010",
            "items": [
                _sample_reg_row(proyecto="Ferrobamba", taladro="FEGT25-010", nro_muestra="M01"),
            ],
        },
    )
    assert res.status_code == 200
    assert "GT_FBB_PLT_REGULAR_FEGT25-010.xlsx" in res.headers.get("content-disposition", "")
    wb = openpyxl.load_workbook(io.BytesIO(res.content))
    assert wb.sheetnames == ["PLT_R"]
    assert wb["PLT_R"]["C2"].value == "FEGT25-010"
