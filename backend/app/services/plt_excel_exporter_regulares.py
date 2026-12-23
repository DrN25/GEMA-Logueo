"""
excel_exporter_plt_regulares.py — Generador de Reporte Excel Profesional Multi-Hoja QA/QC para PLT Regulares.
Estructura y estilos 100% calcados del motor de auditoría de Mapeo Geomecánico (plt_excel_exporter.py).
Incluye:
- 📊 Dashboard Ejecutivo con 5 Tarjetas KPI, tablas de distribución, Top Desviaciones y BarChart nativo de Excel.
- 📋 Catálogo de Errores con ordenamiento por frecuencia descendente (errores arriba) e hipervínculos dinámicos.
- 📑 Detalle de Incidencias plano con autofiltros y formato condicional.
- Pestañas individuales dedicadas por categoría de error con botones de navegación '⬅ Volver al Catálogo'.
"""

from app.services.audit_artifact_store import new_sequence

import tempfile
from app.reportes.stream_writer import StreamingReportWorkbook

from collections import Counter, defaultdict
from datetime import datetime
import os
import openpyxl
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from typing import Dict, Any, List

from app.core.rules_plt_regulares import CATEGORIES_REGISTRY_PLT_REGULARES


def get_safe_sheet_name(name: str, index: int = 1) -> str:
    """Genera un nombre de pestaña seguro y recortado para Excel (<= 31 caracteres)."""
    clean_name = str(name).replace(":", " ").replace("/", " ").replace("\\", " ").replace("?", "").replace("*", "").replace("[", "").replace("]", "")
    clean_name = " ".join(clean_name.split())
    if len(clean_name) > 26:
        clean_name = clean_name[:26].strip()
    return f"{index:02d}. {clean_name}"[:31]


def safe_int(val, default=0):
    try:
        return int(val)
    except Exception:
        return default


def safe_float(val, default=0.0):
    try:
        return float(val)
    except Exception:
        return default


def get_styles():
    """Paleta corporativa ejecutiva estándar de GEMA."""
    return {
        "font_title": Font(name="Segoe UI", size=16, bold=True, color="1B365D"),
        "font_subtitle": Font(name="Segoe UI", size=10, italic=True, color="555555"),
        "font_section": Font(name="Segoe UI", size=11, bold=True, color="1B365D"),
        "font_header": Font(name="Segoe UI", size=10, bold=True, color="FFFFFF"),
        "font_bold": Font(name="Segoe UI", size=10, bold=True, color="000000"),
        "font_regular": Font(name="Segoe UI", size=10, color="000000"),
        "font_kpi_lbl": Font(name="Segoe UI", size=9, bold=True, color="555555"),
        "font_kpi_blue": Font(name="Segoe UI", size=18, bold=True, color="1B365D"),
        "font_kpi_green": Font(name="Segoe UI", size=18, bold=True, color="375623"),
        "font_kpi_red": Font(name="Segoe UI", size=18, bold=True, color="C00000"),
        "font_kpi_orange": Font(name="Segoe UI", size=18, bold=True, color="C65911"),
        "font_link": Font(name="Segoe UI", size=10, bold=True, color="1B365D", underline="single"),
        "font_back_link": Font(name="Segoe UI", size=10, bold=True, color="1B365D", underline="single"),
        
        "fill_primary": PatternFill(start_color="1B365D", end_color="1B365D", fill_type="solid"),
        "fill_green": PatternFill(start_color="E2EFDA", end_color="E2EFDA", fill_type="solid"),
        "fill_yellow": PatternFill(start_color="FFF2CC", end_color="FFF2CC", fill_type="solid"),
        "fill_orange": PatternFill(start_color="FCE4D6", end_color="FCE4D6", fill_type="solid"),
        "fill_red": PatternFill(start_color="F2DCDB", end_color="F2DCDB", fill_type="solid"),
        "fill_zebra": PatternFill(start_color="F9FAFB", end_color="F9FAFB", fill_type="solid"),
        "fill_kpi_gray": PatternFill(start_color="F2F4F7", end_color="F2F4F7", fill_type="solid"),
        
        "border_thin": Border(
            left=Side(style="thin", color="D9D9D9"),
            right=Side(style="thin", color="D9D9D9"),
            top=Side(style="thin", color="D9D9D9"),
            bottom=Side(style="thin", color="D9D9D9")
        ),
        "border_kpi": Border(
            left=Side(style="thin", color="B0C4DE"),
            right=Side(style="thin", color="B0C4DE"),
            top=Side(style="thin", color="B0C4DE"),
            bottom=Side(style="thin", color="B0C4DE")
        ),
        
        "align_center": Alignment(horizontal="center", vertical="center"),
        "align_left": Alignment(horizontal="left", vertical="center"),
        "align_right": Alignment(horizontal="right", vertical="center")
    }


def write_kpi_card(ws, start_row, start_col, label, value, bg_fill, val_font, s):
    """Escribe una tarjeta KPI estándar de 2 columnas x 2 filas."""
    ws.merge_cells(start_row=start_row, start_column=start_col, end_row=start_row, end_column=start_col + 1)
    c_lbl = ws.cell(row=start_row, column=start_col, value=label)
    c_lbl.font = s["font_kpi_lbl"]
    c_lbl.alignment = s["align_center"]

    ws.merge_cells(start_row=start_row + 1, start_column=start_col, end_row=start_row + 1, end_column=start_col + 1)
    c_val = ws.cell(row=start_row + 1, column=start_col, value=value)
    c_val.font = val_font
    c_val.alignment = s["align_center"]

    for r in range(start_row, start_row + 2):
        for c in range(start_col, start_col + 2):
            cell = ws.cell(row=r, column=c)
            cell.fill = bg_fill
            cell.border = s["border_kpi"]


def export_plt_regulares_to_excel(diag: Dict[str, Any], output_path: str):
    wb = StreamingReportWorkbook()
    try:
        _build_plt_report(wb, diag, output_path)
    finally:
        wb.close()


def _build_plt_report(wb, diag: Dict[str, Any], output_path: str):
    """Genera el libro Excel (.xlsx) completo de auditoría QA/QC idéntico a Mapeo."""
    s = get_styles()
    font_title = s["font_title"]
    font_subtitle = s["font_subtitle"]
    font_section = s["font_section"]
    font_header = s["font_header"]
    font_bold = s["font_bold"]
    font_regular = s["font_regular"]

    font_kpi_val_blue = s["font_kpi_blue"]
    font_kpi_val_green = s["font_kpi_green"]
    font_kpi_val_red = s["font_kpi_red"]
    font_kpi_val_orange = s["font_kpi_orange"]

    fill_primary = s["fill_primary"]
    fill_accent_green = s["fill_green"]
    fill_accent_yellow = s["fill_yellow"]
    fill_accent_orange = s["fill_orange"]
    fill_accent_red = s["fill_red"]
    fill_zebra = s["fill_zebra"]
    fill_kpi_gray = s["fill_kpi_gray"]

    border_thin = s["border_thin"]
    alignment_center = s["align_center"]
    alignment_left = s["align_left"]
    alignment_right = s["align_right"]


    total_filas = diag.get("total_rows", 0)
    total_alertas = diag.get("severity_counts", {}).get("ALERTA", 0)
    total_advertencias = diag.get("severity_counts", {}).get("ADVERTENCIA", 0)
    total_vacios = diag.get("severity_counts", {}).get("VACIO", 0)
    pct_integridad = diag.get("quality_index", 100.0)
    total_taladros = len(diag.get("drillhole_stats", {}))

    # =========================================================================
    # --- HOJA 1: 📊 DASHBOARD EJECUTIVO ---
    # =========================================================================
    ws_dash = wb.active
    ws_dash.title = "📊 Dashboard Ejecutivo"
    ws_dash.views.sheetView[0].showGridLines = True

    ws_dash.cell(row=2, column=2, value="SISTEMA DE REVISIÓN GEOTÉCNICA — ENSAYOS PLT REGULARES").font = font_title
    ws_dash.cell(
        row=3, column=2,
        value=f"Dashboard Ejecutivo de Control de Calidad, Consistencia Geomecánica y Diámetros de Perforación (Logueo DDH) | Generado: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
    ).font = font_subtitle

    # 5 Tarjetas KPI Superiores
    write_kpi_card(ws_dash, 5, 2, "TALADROS EVALUADOS", f"{total_taladros:,}", fill_kpi_gray, font_kpi_val_blue, s)
    write_kpi_card(ws_dash, 5, 4, "MUESTRAS REGISTRADAS", f"{total_filas:,}", fill_kpi_gray, font_kpi_val_blue, s)
    write_kpi_card(ws_dash, 5, 6, "INTEGRIDAD GLOBAL", f"{pct_integridad:.2f}%", fill_accent_green, font_kpi_val_green, s)
    write_kpi_card(ws_dash, 5, 8, "ALERTAS CRÍTICAS", total_alertas, fill_accent_red, font_kpi_val_red, s)
    write_kpi_card(ws_dash, 5, 10, "ADVERTENCIAS", total_advertencias, fill_accent_orange, font_kpi_val_orange, s)

    # 1. Tabla: Desempeño por Campaña
    ws_dash.cell(row=9, column=2, value="DESEMPEÑO DE CONTROL POR CAMPAÑA").font = font_section
    headers_camp = ["Campaña", "Muestras", "Taladros Afectados", "Alertas (N)", "% Alertas", "Vacíos (N)", "% Vacíos", "Calidad %"]
    for idx, col in enumerate(headers_camp, start=2):
        cell = ws_dash.cell(row=10, column=idx, value=col)
        cell.font = font_header
        cell.fill = fill_primary
        cell.alignment = alignment_center
        cell.border = border_thin

    camp_stats = diag.get("campaign_stats", {})
    r_camp = 11
    for camp_name in sorted(camp_stats.keys()):
        c_data = camp_stats[camp_name]
        tot = c_data["total"]
        al = c_data["alertas"]
        va = c_data["vacios"]
        q_camp = max(0.0, (tot - (al + va)) / tot * 100.0) if tot > 0 else 100.0

        ws_dash.cell(row=r_camp, column=2, value=str(camp_name)).font = font_bold
        ws_dash.cell(row=r_camp, column=2).alignment = alignment_center

        ws_dash.cell(row=r_camp, column=3, value=safe_int(tot)).number_format = '#,##0'
        ws_dash.cell(row=r_camp, column=3).alignment = alignment_right

        ws_dash.cell(row=r_camp, column=4, value=safe_int(len([dh for dh, d in diag.get("drillhole_stats", {}).items() if d.get("alertas", 0) > 0]))).number_format = '#,##0'
        ws_dash.cell(row=r_camp, column=4).alignment = alignment_right

        ws_dash.cell(row=r_camp, column=5, value=safe_int(al)).number_format = '#,##0'
        ws_dash.cell(row=r_camp, column=5).alignment = alignment_right

        ws_dash.cell(row=r_camp, column=6, value=(al / max(1, tot))).number_format = '0.00%'
        ws_dash.cell(row=r_camp, column=6).alignment = alignment_right

        ws_dash.cell(row=r_camp, column=7, value=safe_int(va)).number_format = '#,##0'
        ws_dash.cell(row=r_camp, column=7).alignment = alignment_right

        ws_dash.cell(row=r_camp, column=8, value=(va / max(1, tot))).number_format = '0.00%'
        ws_dash.cell(row=r_camp, column=8).alignment = alignment_right

        c_q = ws_dash.cell(row=r_camp, column=9, value=q_camp / 100.0)
        c_q.number_format = '0.00%'
        c_q.alignment = alignment_right
        c_q.font = font_bold

        for col_idx in range(2, 10):
            ws_dash.cell(row=r_camp, column=col_idx).border = border_thin
            if r_camp % 2 == 0:
                ws_dash.cell(row=r_camp, column=col_idx).fill = fill_zebra
        r_camp += 1

    # 2. Tabla: Top 5 Taladros con Mayor Incidencia
    r_worst = r_camp + 2
    ws_dash.cell(row=r_worst, column=2, value="TOP 5 TALADROS CON MAYOR INCIDENCIA").font = font_section
    headers_worst = ["Taladro (DDH)", "Muestras", "Alertas (N)", "Advertencias (N)", "Vacíos (N)", "Salud %"]
    for idx, col in enumerate(headers_worst, start=2):
        cell = ws_dash.cell(row=r_worst + 1, column=idx, value=col)
        cell.font = font_header
        cell.fill = fill_primary
        cell.alignment = alignment_center
        cell.border = border_thin

    dh_sorted = sorted(
        diag.get("drillhole_stats", {}).items(),
        key=lambda x: (x[1].get("alertas", 0) + x[1].get("vacios", 0)),
        reverse=True
    )

    curr_w_r = r_worst + 2
    for dh_name, d_val in dh_sorted[:5]:
        t_dh = d_val.get("total", 0)
        al_dh = d_val.get("alertas", 0)
        ad_dh = d_val.get("advertencias", 0)
        va_dh = d_val.get("vacios", 0)
        score = max(0.0, (t_dh - (al_dh + va_dh)) / t_dh * 100.0) if t_dh > 0 else 100.0

        ws_dash.cell(row=curr_w_r, column=2, value=str(dh_name)).font = font_bold
        ws_dash.cell(row=curr_w_r, column=2).alignment = alignment_left

        ws_dash.cell(row=curr_w_r, column=3, value=safe_int(t_dh)).number_format = '#,##0'
        ws_dash.cell(row=curr_w_r, column=3).alignment = alignment_right

        ws_dash.cell(row=curr_w_r, column=4, value=safe_int(al_dh)).number_format = '#,##0'
        ws_dash.cell(row=curr_w_r, column=4).alignment = alignment_right

        ws_dash.cell(row=curr_w_r, column=5, value=safe_int(ad_dh)).number_format = '#,##0'
        ws_dash.cell(row=curr_w_r, column=5).alignment = alignment_right

        ws_dash.cell(row=curr_w_r, column=6, value=safe_int(va_dh)).number_format = '#,##0'
        ws_dash.cell(row=curr_w_r, column=6).alignment = alignment_right

        c_sc = ws_dash.cell(row=curr_w_r, column=7, value=score / 100.0)
        c_sc.number_format = '0.00%'
        c_sc.alignment = alignment_right
        c_sc.font = font_bold

        for col_idx in range(2, 8):
            ws_dash.cell(row=curr_w_r, column=col_idx).border = border_thin
            if curr_w_r % 2 == 0:
                ws_dash.cell(row=curr_w_r, column=col_idx).fill = fill_zebra
        curr_w_r += 1

    # 3. Tabla: Principales Desviaciones Críticas (Columna Derecha J)
    ws_dash.cell(row=9, column=10, value="PRINCIPALES DESVIACIONES CRÍTICAS").font = font_section
    headers_top = ["Regla de Consistencia", "Cantidad (N)", "% Incidencia"]
    for idx, col in enumerate(headers_top, start=10):
        cell = ws_dash.cell(row=10, column=idx, value=col)
        cell.font = font_header
        cell.fill = fill_primary
        cell.alignment = alignment_center
        cell.border = border_thin

    cat_counts_sorted = sorted(diag.get("category_counts", {}).items(), key=lambda x: x[1], reverse=True)
    top_deviations = cat_counts_sorted[:5]

    for idx, (cat_code, count_val) in enumerate(top_deviations):
        r_top = 11 + idx
        cat_obj = CATEGORIES_REGISTRY_PLT_REGULARES.get(cat_code)
        rule_label = cat_obj.name if cat_obj else cat_code

        ws_dash.cell(row=r_top, column=10, value=rule_label).font = font_regular
        ws_dash.cell(row=r_top, column=10).alignment = alignment_left

        ws_dash.cell(row=r_top, column=11, value=safe_int(count_val)).number_format = '#,##0'
        ws_dash.cell(row=r_top, column=11).alignment = alignment_right

        pct = count_val / max(1, sum(diag.get("category_counts", {}).values()))
        ws_dash.cell(row=r_top, column=12, value=pct).number_format = '0.00%'
        ws_dash.cell(row=r_top, column=12).alignment = alignment_right

        for col_idx in range(10, 13):
            ws_dash.cell(row=r_top, column=col_idx).border = border_thin
            if r_top % 2 == 0:
                ws_dash.cell(row=r_top, column=col_idx).fill = fill_zebra

    # Gráfica Nativa de Excel BarChart
    if len(top_deviations) > 0:
        chart = BarChart()
        chart.type = "col"
        chart.style = 10
        chart.title = "Frecuencia de Desviaciones Críticas Detectadas"
        chart.y_axis.title = "Cantidad de Ocurrencias"
        chart.x_axis.title = "Regla de Consistencia"
        max_r_chart = 10 + len(top_deviations)
        chart_data = Reference(ws_dash, min_col=11, min_row=10, max_row=max_r_chart)
        chart_cats = Reference(ws_dash, min_col=10, min_row=11, max_row=max_r_chart)
        chart.add_data(chart_data, titles_from_data=True)
        chart.set_categories(chart_cats)
        chart.legend = None
        chart.width = 16
        chart.height = 10
        ws_dash.add_chart(chart, "J18")

    # =========================================================================
    # --- HOJA 2: 📋 CATÁLOGO DE ERRORES ---
    # =========================================================================
    ws_cat = wb.create_sheet(title="📋 Catálogo de Errores")
    ws_cat.views.sheetView[0].showGridLines = True

    ws_cat.cell(row=2, column=2, value="REGISTRO MAESTRO DE REGLAS DE CONSISTENCIA PLT REGULARES").font = font_title
    ws_cat.cell(
        row=3, column=2,
        value="Catálogo canónico de inconsistencias geomecánicas ordenadas por frecuencia. Use los hipervínculos para revisar registros específicos."
    ).font = font_subtitle

    all_campaigns = sorted(list(diag.get("campaign_stats", {}).keys()))

    headers_cat = ["N°", "Gravedad", "Regla de Consistencia Geomecánica", "Total Incidencias"] + [f"Campaña {c}" for c in all_campaigns] + ["Navegación / Vínculo"]
    for idx, col in enumerate(headers_cat, start=2):
        cell = ws_cat.cell(row=5, column=idx, value=col)
        cell.font = font_header
        cell.fill = fill_primary
        cell.alignment = alignment_center
        cell.border = border_thin

    anomalies = diag.get("anomalies", [])
    incidencias_por_cat = defaultdict(new_sequence)
    cat_camp_counts = defaultdict(Counter)
    for anom in anomalies:
        cc = anom["category_code"]
        incidencias_por_cat[cc].append(anom)
        cat_camp_counts[cc][str(anom.get("campana"))] += 1

    # Construir lista completa de categorías con conteo y ordenar DESCENDENTE por count
    catalog_frequencies = []
    for cat_code, cat_obj in CATEGORIES_REGISTRY_PLT_REGULARES.items():
        matches = incidencias_por_cat.get(cat_code, [])
        catalog_frequencies.append({
            "code": cat_code,
            "obj": cat_obj,
            "count": len(matches),
            "matches": matches
        })

    # Ordenar: Errores (count > 0) ARRIBA de mayor a menor frecuencia
    catalog_frequencies = sorted(catalog_frequencies, key=lambda x: x["count"], reverse=True)

    active_sheets_mapping = {}
    r_cat = 6

    for c_idx, rule_item in enumerate(catalog_frequencies, start=1):
        cat_code = rule_item["code"]
        cat_obj = rule_item["obj"]
        cnt = rule_item["count"]
        matches = rule_item["matches"]

        ws_cat.cell(row=r_cat, column=2, value=c_idx).font = font_regular
        ws_cat.cell(row=r_cat, column=2).alignment = alignment_center
        ws_cat.cell(row=r_cat, column=2).border = border_thin

        c_sev = ws_cat.cell(row=r_cat, column=3, value=cat_obj.severity)
        c_sev.font = font_bold
        c_sev.alignment = alignment_center
        c_sev.border = border_thin
        if cat_obj.severity == "ALERTA":
            c_sev.fill = fill_accent_red
        elif cat_obj.severity == "ADVERTENCIA":
            c_sev.fill = fill_accent_orange
        else:
            c_sev.fill = fill_accent_yellow

        ws_cat.cell(row=r_cat, column=4, value=cat_obj.name).font = font_bold if cnt > 0 else font_regular
        ws_cat.cell(row=r_cat, column=4).border = border_thin

        c_cnt = ws_cat.cell(row=r_cat, column=5, value=cnt)
        c_cnt.font = font_bold
        c_cnt.alignment = alignment_right
        c_cnt.number_format = '#,##0'
        c_cnt.border = border_thin

        # Columnas por campaña (O(1) lookup desde cat_camp_counts)
        c_counter = cat_camp_counts.get(cat_code, {})
        for y_offset, camp_key in enumerate(all_campaigns):
            camp_cnt = c_counter.get(str(camp_key), 0)
            c_yr = ws_cat.cell(row=r_cat, column=6 + y_offset, value=camp_cnt)
            c_yr.font = font_regular
            c_yr.alignment = alignment_right
            c_yr.number_format = '#,##0'
            c_yr.border = border_thin
            if camp_cnt == 0:
                c_yr.font = Font(name="Segoe UI", size=9, color="AAAAAA")

        link_col = 6 + len(all_campaigns)
        c_link = ws_cat.cell(row=r_cat, column=link_col)
        if cnt > 0:
            tab_name = get_safe_sheet_name(cat_obj.name, c_idx)
            active_sheets_mapping[cat_code] = {
                "tab_name": tab_name,
                "rule_name": cat_obj.name,
                "severity": cat_obj.severity,
                "records": matches
            }
            c_link.value = f'=HYPERLINK("#{chr(39)}{tab_name}{chr(39)}!B2", "👉 Navegar a Registros")'
            c_link.font = s["font_link"]
            c_link.alignment = alignment_center
        else:
            c_link.value = "Limpio / 0 Incidencias"
            c_link.font = Font(name="Segoe UI", size=9, italic=True, color="2E7D32")
            c_link.alignment = alignment_center
            c_link.fill = fill_accent_green

        c_link.border = border_thin
        r_cat += 1

    last_col_letter = get_column_letter(5 + len(all_campaigns) + 1)
    ws_cat.auto_filter.ref = f"B5:{last_col_letter}{r_cat - 1}"

    # =========================================================================
    # --- HOJA: 🗂️ TALADROS ÚNICOS PLT (CONSOLIDADO 1 FILA POR TALADRO) ---
    # =========================================================================
    ws_plt_taladros = wb.create_sheet(title="🗂️ Taladros Únicos PLT")
    ws_plt_taladros.views.sheetView[0].showGridLines = True

    ws_plt_taladros.cell(row=2, column=2, value="TALADROS EXCLUSIVOS EN PLT (NO REGISTRADOS EN LGG)").font = font_title
    ws_plt_taladros.cell(
        row=3, column=2,
        value="Sondajes con ensayos de carga puntual (PLT) que no cuentan con corridas registradas en Logueo General."
    ).font = font_subtitle

    c_back_samples = ws_plt_taladros.cell(row=2, column=16)
    c_back_samples.value = '=HYPERLINK("#' + "'📋 Catálogo de Errores'" + '!B2", "⬅ Volver al Catálogo de Errores")'
    c_back_samples.font = s["font_back_link"]
    c_back_samples.alignment = alignment_right

    headers_plt_dh = [
        "N°", "Taladro", "Campaña", "Desde Mín (m)", "Hasta Máx (m)", "Metraje Muestreado (m)",
        "Total Muestras", "Carga P Prom (kN)", "Diámetro D Prom (mm)", "Is(50) Prom (MPa)", "UCS Prom (MPa)",
        "Litología Dominante", "Muestras con Incidencias", "Estado QA/QC", "Cruce con LGG"
    ]

    for c_idx, h_text in enumerate(headers_plt_dh, start=2):
        cell = ws_plt_taladros.cell(row=5, column=c_idx, value=h_text)
        cell.font = font_header
        cell.fill = fill_primary
        cell.alignment = alignment_center
        cell.border = border_thin

    # Indexar corridas LGG por taladro
    lgg_runs_by_dh = defaultdict(int)
    for l_item in diag.get("unique_runs_lgg", []):
        t_clean = str(l_item.get("taladro", "")).strip().upper()
        if t_clean:
            lgg_runs_by_dh[t_clean] += 1

    # Agrupar muestras de PLT por taladro
    plt_by_dh = defaultdict(lambda: {
        "muestras": 0, "desde_min": 999999.0, "hasta_max": -1.0, "campana": "S/C",
        "p_sum": 0.0, "p_cnt": 0, "d_sum": 0.0, "d_cnt": 0,
        "is50_sum": 0.0, "is50_cnt": 0, "ucs_sum": 0.0, "ucs_cnt": 0,
        "litos": Counter(), "alertas": 0, "advertencias": 0, "anom_total": 0
    })

    for s_item in diag.get("unique_samples_plt", []):
        t_clean = str(s_item.get("taladro", "")).strip().upper()
        if not t_clean:
            continue
        st = plt_by_dh[t_clean]
        st["muestras"] += 1
        f_m = s_item.get("from_m")
        t_m = s_item.get("to_m")
        if f_m is not None: st["desde_min"] = min(st["desde_min"], float(f_m))
        if t_m is not None: st["hasta_max"] = max(st["hasta_max"], float(t_m))

        if st["campana"] == "S/C" and s_item.get("campana"):
            st["campana"] = str(s_item.get("campana"))

        p = s_item.get("p_kn")
        if p is not None: st["p_sum"] += float(p); st["p_cnt"] += 1

        d = s_item.get("d_mm")
        if d is not None: st["d_sum"] += float(d); st["d_cnt"] += 1

        is50 = s_item.get("is50_mpa")
        if is50 is not None: st["is50_sum"] += float(is50); st["is50_cnt"] += 1

        ucs = s_item.get("ucs_mpa")
        if ucs is not None: st["ucs_sum"] += float(ucs); st["ucs_cnt"] += 1

        l1 = str(s_item.get("lito1") or "").strip()
        if l1: st["litos"][l1] += 1

        n_inc = s_item.get("incidencias_cant") or 0
        if n_inc > 0:
            st["anom_total"] += 1
        if s_item.get("estado") == "NO CONFORME":
            st["alertas"] += 1
        elif s_item.get("estado") == "CON OBSERVACIONES":
            st["advertencias"] += 1

    # FILTRAR ÚNICAMENTE TALADROS EXCLUSIVOS EN PLT (NO EXISTEN EN LGG)
    plt_only_dh = [
        (t_name, data_dh)
        for t_name, data_dh in sorted(plt_by_dh.items())
        if lgg_runs_by_dh.get(t_name, 0) == 0
    ]

    r_plt_dh = 6
    if plt_only_dh:
        for idx_dh, (t_name, data_dh) in enumerate(plt_only_dh, start=1):
            ws_plt_taladros.cell(row=r_plt_dh, column=2, value=idx_dh).alignment = alignment_center
            ws_plt_taladros.cell(row=r_plt_dh, column=3, value=t_name).alignment = alignment_left
            ws_plt_taladros.cell(row=r_plt_dh, column=4, value=data_dh["campana"]).alignment = alignment_center

            c_d = ws_plt_taladros.cell(row=r_plt_dh, column=5, value=data_dh["desde_min"] if data_dh["desde_min"] != 999999.0 else 0)
            c_d.alignment = alignment_right
            c_d.number_format = '0.00'

            c_h = ws_plt_taladros.cell(row=r_plt_dh, column=6, value=data_dh["hasta_max"] if data_dh["hasta_max"] != -1.0 else 0)
            c_h.alignment = alignment_right
            c_h.number_format = '0.00'

            metraje = max(0, data_dh["hasta_max"] - data_dh["desde_min"]) if data_dh["hasta_max"] != -1.0 else 0
            c_met = ws_plt_taladros.cell(row=r_plt_dh, column=7, value=metraje)
            c_met.alignment = alignment_right
            c_met.number_format = '0.00'

            ws_plt_taladros.cell(row=r_plt_dh, column=8, value=data_dh["muestras"]).alignment = alignment_center

            p_prom = (data_dh["p_sum"] / data_dh["p_cnt"]) if data_dh["p_cnt"] > 0 else 0
            c_p = ws_plt_taladros.cell(row=r_plt_dh, column=9, value=p_prom)
            c_p.alignment = alignment_right
            c_p.number_format = '0.00'

            d_prom = (data_dh["d_sum"] / data_dh["d_cnt"]) if data_dh["d_cnt"] > 0 else 0
            c_d_p = ws_plt_taladros.cell(row=r_plt_dh, column=10, value=d_prom)
            c_d_p.alignment = alignment_right
            c_d_p.number_format = '0.00'

            is50_prom = (data_dh["is50_sum"] / data_dh["is50_cnt"]) if data_dh["is50_cnt"] > 0 else 0
            c_is50 = ws_plt_taladros.cell(row=r_plt_dh, column=11, value=is50_prom)
            c_is50.alignment = alignment_right
            c_is50.number_format = '0.00'

            ucs_prom = (data_dh["ucs_sum"] / data_dh["ucs_cnt"]) if data_dh["ucs_cnt"] > 0 else 0
            c_ucs = ws_plt_taladros.cell(row=r_plt_dh, column=12, value=ucs_prom)
            c_ucs.alignment = alignment_right
            c_ucs.number_format = '0.00'

            lito_dom = data_dh["litos"].most_common(1)[0][0] if data_dh["litos"] else "—"
            ws_plt_taladros.cell(row=r_plt_dh, column=13, value=lito_dom).alignment = alignment_center

            ws_plt_taladros.cell(row=r_plt_dh, column=14, value=data_dh["anom_total"]).alignment = alignment_center

            if data_dh["alertas"] > 0:
                est_qa = "NO CONFORME"
                fill_st = fill_accent_red
            elif data_dh["advertencias"] > 0:
                est_qa = "CON OBSERVACIONES"
                fill_st = fill_accent_orange
            else:
                est_qa = "CONFORME"
                fill_st = fill_accent_green

            c_st = ws_plt_taladros.cell(row=r_plt_dh, column=15, value=est_qa)
            c_st.alignment = alignment_center
            c_st.font = font_bold
            c_st.fill = fill_st

            # Cruce con LGG (Exclusivo PLT)
            c_cruce = ws_plt_taladros.cell(row=r_plt_dh, column=16)
            c_cruce.alignment = alignment_center
            c_cruce.font = font_bold
            c_cruce.value = "❌ NO REGISTRADO EN LGG"
            c_cruce.fill = fill_accent_red

            for col_idx in range(2, 17):
                cell = ws_plt_taladros.cell(row=r_plt_dh, column=col_idx)
                cell.border = border_thin
                if cell.font != font_bold:
                    cell.font = font_regular
                if r_plt_dh % 2 == 0 and col_idx not in (15, 16):
                    cell.fill = fill_zebra

            r_plt_dh += 1
    else:
        c_msg = ws_plt_taladros.cell(row=r_plt_dh, column=2, value="✅ CONFORME: Todos los taladros ensayados en PLT tienen correspondencia en Logueo General (0 taladros huérfanos).")
        c_msg.font = font_bold
        c_msg.alignment = alignment_left
        ws_plt_taladros.merge_cells(start_row=r_plt_dh, start_column=2, end_row=r_plt_dh, end_column=16)
        c_msg.fill = fill_accent_green
        for col_idx in range(2, 17):
            ws_plt_taladros.cell(row=r_plt_dh, column=col_idx).border = border_thin
        r_plt_dh += 1

    if r_plt_dh > 6 and plt_only_dh:
        ws_plt_taladros.auto_filter.ref = f"B5:P{r_plt_dh - 1}"

    for col in ws_plt_taladros.iter_cols(min_col=2, max_col=16, min_row=5, max_row=min(r_plt_dh, 100)):
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = get_column_letter(col[0].column)
        ws_plt_taladros.column_dimensions[col_letter].width = max(12, min(max_len + 3, 30))

    # =========================================================================
    # --- HOJA: 🗂️ TALADROS ÚNICOS LGG (CONSOLIDADO 1 FILA POR TALADRO vs PLT) ---
    # =========================================================================
    unique_lgg_runs = diag.get("unique_runs_lgg", [])
    if unique_lgg_runs:
        ws_lgg_sheet = wb.create_sheet(title="🗂️ Taladros Únicos LGG")
        ws_lgg_sheet.views.sheetView[0].showGridLines = True

        ws_lgg_sheet.cell(row=2, column=2, value="TALADROS EXCLUSIVOS EN LGG (SIN ENSAYOS PLT)").font = font_title
        ws_lgg_sheet.cell(
            row=3, column=2,
            value="Sondajes perforados en Logueo General que no cuentan con muestras ensayadas en Ensayos PLT."
        ).font = font_subtitle

        c_back_lgg = ws_lgg_sheet.cell(row=2, column=11)
        c_back_lgg.value = '=HYPERLINK("#' + "'📋 Catálogo de Errores'" + '!B2", "⬅ Volver al Catálogo de Errores")'
        c_back_lgg.font = s["font_back_link"]
        c_back_lgg.alignment = alignment_right

        headers_lgg_dh_plt = [
            "N°", "Taladro", "Campaña", "Desde Mín (m)", "Hasta Máx (m)", "Metraje Perforado (m)",
            "Total Corridas", "Muestras PLT Ensayadas", "Estado de Muestreo PLT", "Cruce con PLT"
        ]

        for c_idx, h_text in enumerate(headers_lgg_dh_plt, start=2):
            cell = ws_lgg_sheet.cell(row=5, column=c_idx, value=h_text)
            cell.font = font_header
            cell.fill = fill_primary
            cell.alignment = alignment_center
            cell.border = border_thin

        # Agrupar LGG por taladro
        lgg_dh_map = defaultdict(lambda: {
            "corridas": 0, "desde_min": 999999.0, "hasta_max": -1.0, "campana": "S/C"
        })

        for run in unique_lgg_runs:
            t_clean = str(run.get("taladro", "")).strip().upper()
            if not t_clean:
                continue
            st = lgg_dh_map[t_clean]
            st["corridas"] += 1
            d = run.get("desde_m") if run.get("desde_m") is not None else run.get("de")
            h = run.get("hasta_m") if run.get("hasta_m") is not None else run.get("a")
            if d is not None: st["desde_min"] = min(st["desde_min"], float(d))
            if h is not None: st["hasta_max"] = max(st["hasta_max"], float(h))
            if st["campana"] == "S/C":
                import re
                m_c = re.search(r'FE[A-Z]{2}(\d{2})-', t_clean)
                if m_c:
                    st["campana"] = f"20{m_c.group(1)}"

        # FILTRAR ÚNICAMENTE TALADROS EXCLUSIVOS EN LGG (SIN ENSAYOS PLT)
        lgg_only_dh = [
            (t_name, data_lgg)
            for t_name, data_lgg in sorted(lgg_dh_map.items())
            if (plt_by_dh[t_name]["muestras"] if t_name in plt_by_dh else 0) == 0
        ]

        r_lgg_row = 6
        if lgg_only_dh:
            for idx_lgg, (t_name, data_lgg) in enumerate(lgg_only_dh, start=1):
                ws_lgg_sheet.cell(row=r_lgg_row, column=2, value=idx_lgg).alignment = alignment_center
                ws_lgg_sheet.cell(row=r_lgg_row, column=3, value=t_name).alignment = alignment_left
                ws_lgg_sheet.cell(row=r_lgg_row, column=4, value=data_lgg["campana"]).alignment = alignment_center

                c_d = ws_lgg_sheet.cell(row=r_lgg_row, column=5, value=data_lgg["desde_min"] if data_lgg["desde_min"] != 999999.0 else 0)
                c_d.alignment = alignment_right
                c_d.number_format = '0.00'

                c_h = ws_lgg_sheet.cell(row=r_lgg_row, column=6, value=data_lgg["hasta_max"] if data_lgg["hasta_max"] != -1.0 else 0)
                c_h.alignment = alignment_right
                c_h.number_format = '0.00'

                metraje_lgg = max(0, data_lgg["hasta_max"] - data_lgg["desde_min"]) if data_lgg["hasta_max"] != -1.0 else 0
                c_met_lgg = ws_lgg_sheet.cell(row=r_lgg_row, column=7, value=metraje_lgg)
                c_met_lgg.alignment = alignment_right
                c_met_lgg.number_format = '0.00'

                ws_lgg_sheet.cell(row=r_lgg_row, column=8, value=data_lgg["corridas"]).alignment = alignment_center

                # Conteo de muestras PLT asociadas a este taladro (es 0 por definición)
                ws_lgg_sheet.cell(row=r_lgg_row, column=9, value=0).alignment = alignment_center

                c_est_m = ws_lgg_sheet.cell(row=r_lgg_row, column=10)
                c_est_m.alignment = alignment_center
                c_est_m.font = font_bold
                c_est_m.value = "SIN ENSAYOS PLT"
                c_est_m.fill = fill_accent_orange

                c_cruce_plt = ws_lgg_sheet.cell(row=r_lgg_row, column=11)
                c_cruce_plt.alignment = alignment_center
                c_cruce_plt.font = font_bold
                c_cruce_plt.value = "⚠️ SIN ENSAYOS PLT"
                c_cruce_plt.fill = fill_accent_orange

                for col_idx in range(2, 12):
                    cell = ws_lgg_sheet.cell(row=r_lgg_row, column=col_idx)
                    cell.border = border_thin
                    if cell.font != font_bold:
                        cell.font = font_regular
                    if r_lgg_row % 2 == 0 and col_idx not in (10, 11):
                        cell.fill = fill_zebra

                r_lgg_row += 1
        else:
            c_msg_lgg = ws_lgg_sheet.cell(row=r_lgg_row, column=2, value="✅ CONFORME: Todos los taladros de Logueo General cuentan con muestras ensayadas en PLT (100% de cobertura).")
            c_msg_lgg.font = font_bold
            c_msg_lgg.alignment = alignment_left
            ws_lgg_sheet.merge_cells(start_row=r_lgg_row, start_column=2, end_row=r_lgg_row, end_column=11)
            c_msg_lgg.fill = fill_accent_green
            for col_idx in range(2, 12):
                ws_lgg_sheet.cell(row=r_lgg_row, column=col_idx).border = border_thin
            r_lgg_row += 1

        if r_lgg_row > 6 and lgg_only_dh:
            ws_lgg_sheet.auto_filter.ref = f"B5:K{r_lgg_row - 1}"

        for col in ws_lgg_sheet.iter_cols(min_col=2, max_col=11, min_row=5, max_row=min(r_lgg_row, 100)):
            max_len = max(len(str(cell.value or '')) for cell in col)
            col_letter = get_column_letter(col[0].column)
            ws_lgg_sheet.column_dimensions[col_letter].width = max(12, min(max_len + 3, 30))

    # =========================================================================
    # --- HOJA 3: 📑 DETALLE PLANO COMPLETO DE INCIDENCIAS ---
    # =========================================================================
    ws_detail = wb.create_sheet(title="📑 Detalle de Incidencias")
    ws_detail.views.sheetView[0].showGridLines = True

    ws_detail.cell(row=2, column=2, value="REGISTRO DETALLADO DE TODAS LAS INCIDENCIAS DETECTADAS").font = font_title
    ws_detail.cell(
        row=3, column=2,
        value="Base de datos plana de inconsistencias. Utilice los filtros en los encabezados para revisar registros específicos."
    ).font = font_subtitle

    headers_detail = [
        "ID", "Fila Excel", "Gravedad", "Taladro", "Muestra", "Campaña",
        "From (m)", "To (m)", "Columna de Falla", "Valor Actual", "Código Regla", "Mensaje de Inconsistencia Geomecánica"
    ]

    grid_heading_row = 5
    for idx, col in enumerate(headers_detail, start=2):
        cell = ws_detail.cell(row=grid_heading_row, column=idx, value=col)
        cell.font = font_header
        cell.fill = fill_primary
        cell.alignment = alignment_center
        cell.border = border_thin

    for d_idx, inc in enumerate(anomalies, start=1):
        r_d = grid_heading_row + d_idx
        ws_detail.cell(row=r_d, column=2, value=d_idx).alignment = alignment_center
        ws_detail.cell(row=r_d, column=3, value=safe_int(inc.get("row_index"))).alignment = alignment_center

        c_sev = ws_detail.cell(row=r_d, column=4, value=inc.get("severity", "ALERTA"))
        c_sev.font = font_bold
        c_sev.alignment = alignment_center
        if inc.get("severity") == "ALERTA":
            c_sev.fill = fill_accent_red
        elif inc.get("severity") == "ADVERTENCIA":
            c_sev.fill = fill_accent_orange
        else:
            c_sev.fill = fill_accent_yellow

        ws_detail.cell(row=r_d, column=5, value=str(inc.get("taladro", "—"))).alignment = alignment_left
        ws_detail.cell(row=r_d, column=6, value=str(inc.get("muestra", "—"))).alignment = alignment_center
        ws_detail.cell(row=r_d, column=7, value=str(inc.get("campana", "—"))).alignment = alignment_center
        
        ws_detail.cell(row=r_d, column=8, value=inc.get("from_m") if inc.get("from_m") is not None else "").alignment = alignment_right
        ws_detail.cell(row=r_d, column=9, value=inc.get("to_m") if inc.get("to_m") is not None else "").alignment = alignment_right
        ws_detail.cell(row=r_d, column=10, value=str(inc.get("columna", "—"))).alignment = alignment_left
        ws_detail.cell(row=r_d, column=11, value=str(inc.get("valor_actual", "—"))).alignment = alignment_center
        ws_detail.cell(row=r_d, column=12, value=str(inc.get("category_code", "—"))).alignment = alignment_center
        ws_detail.cell(row=r_d, column=13, value=str(inc.get("message", "—"))).alignment = alignment_left

        for col_idx in range(2, 14):
            cell_d = ws_detail.cell(row=r_d, column=col_idx)
            cell_d.border = border_thin
            if r_d % 2 == 0 and col_idx != 4:
                cell_d.fill = fill_zebra

    end_detail_row = max(grid_heading_row + 1, grid_heading_row + len(anomalies))
    ws_detail.auto_filter.ref = f"B{grid_heading_row}:L{end_detail_row}"

    # =========================================================================
    # --- HOJAS 4+: 🚨 PESTAÑAS INDIVIDUALES POR REGLA DE ERROR ---
    # =========================================================================
    for cat_code, mapping_data in active_sheets_mapping.items():
        sh_name = mapping_data["tab_name"]
        rule_name = mapping_data["rule_name"]
        sev = mapping_data["severity"]
        err_records = mapping_data["records"]

        ws_err = wb.create_sheet(title=sh_name)
        ws_err.views.sheetView[0].showGridLines = True

        # Botón de Retorno al Catálogo
        c_back = ws_err.cell(row=2, column=2)
        c_back.value = '=HYPERLINK("#' + "'📋 Catálogo de Errores'" + '!B2", "⬅ Volver al Catálogo de Errores")'
        c_back.font = Font(name="Segoe UI", size=11, bold=True, color="1B365D", underline="single")

        ws_err.cell(row=4, column=2, value=f"REPORTE ESPECÍFICO: {rule_name.upper()}").font = font_title
        ws_err.cell(row=5, column=2, value=f"Código de Regla: {cat_code} | Severidad: {sev}").font = font_subtitle

        # Tarjeta KPI de Registros Afectados
        write_kpi_card(
            ws_err, 7, 2, "REGISTROS AFECTADOS", f"{len(err_records):,}",
            fill_accent_red if sev == "ALERTA" else (fill_accent_orange if sev == "ADVERTENCIA" else fill_accent_yellow),
            font_kpi_val_red if sev == "ALERTA" else (font_kpi_val_orange if sev == "ADVERTENCIA" else font_kpi_val_blue),
            s
        )

        # Tabla: Distribución por Campaña
        ws_err.cell(row=10, column=2, value="DISTRIBUCIÓN POR CAMPAÑA").font = font_section
        headers_err_camp = ["Campaña", "Muestras Afectadas (N)", "% del Total de esta Inconsistencia"]
        for idx, col in enumerate(headers_err_camp, start=2):
            cell = ws_err.cell(row=11, column=idx, value=col)
            cell.font = font_header
            cell.fill = fill_primary
            cell.alignment = alignment_center
            cell.border = border_thin

        r_err_c = 12
        err_camp_counter = cat_camp_counts.get(cat_code, {})
        for camp_key in all_campaigns:
            c_matches = err_camp_counter.get(str(camp_key), 0)
            if c_matches > 0:
                ws_err.cell(row=r_err_c, column=2, value=str(camp_key)).font = font_bold
                ws_err.cell(row=r_err_c, column=2).alignment = alignment_center

                ws_err.cell(row=r_err_c, column=3, value=c_matches).number_format = '#,##0'
                ws_err.cell(row=r_err_c, column=3).alignment = alignment_right

                ws_err.cell(row=r_err_c, column=4, value=c_matches / len(err_records)).number_format = '0.00%'
                ws_err.cell(row=r_err_c, column=4).alignment = alignment_right

                for col_idx in range(2, 5):
                    ws_err.cell(row=r_err_c, column=col_idx).border = border_thin
                r_err_c += 1

        # Tabla: Registros Individuales Afectados
        r_indiv = r_err_c + 2
        ws_err.cell(row=r_indiv, column=2, value="REGISTROS INDIVIDUALES AFECTADOS (LISTADO COMPLETO)").font = font_section

        headers_indiv = ["N°", "Fila Excel", "Taladro", "Muestra", "Campaña", "From (m)", "To (m)", "Columna de Falla", "Valor Actual", "Diagnóstico Detallado"]
        for idx, col in enumerate(headers_indiv, start=2):
            cell = ws_err.cell(row=r_indiv + 1, column=idx, value=col)
            cell.font = font_header
            cell.fill = fill_primary
            cell.alignment = alignment_center
            cell.border = border_thin

        r_indiv_cur = r_indiv + 2
        for idx_rec, rec in enumerate(err_records, start=1):
            ws_err.cell(row=r_indiv_cur, column=2, value=idx_rec).alignment = alignment_center
            ws_err.cell(row=r_indiv_cur, column=3, value=safe_int(rec.get("row_index"))).alignment = alignment_center
            ws_err.cell(row=r_indiv_cur, column=4, value=str(rec.get("taladro", "—"))).alignment = alignment_left
            ws_err.cell(row=r_indiv_cur, column=5, value=str(rec.get("muestra", "—"))).alignment = alignment_center
            ws_err.cell(row=r_indiv_cur, column=6, value=str(rec.get("campana", "—"))).alignment = alignment_center
            ws_err.cell(row=r_indiv_cur, column=7, value=rec.get("from_m") if rec.get("from_m") is not None else "").alignment = alignment_right
            ws_err.cell(row=r_indiv_cur, column=8, value=rec.get("to_m") if rec.get("to_m") is not None else "").alignment = alignment_right
            ws_err.cell(row=r_indiv_cur, column=9, value=str(rec.get("columna", "—"))).alignment = alignment_left
            ws_err.cell(row=r_indiv_cur, column=10, value=str(rec.get("valor_actual", "—"))).alignment = alignment_center
            ws_err.cell(row=r_indiv_cur, column=11, value=str(rec.get("message", "—"))).alignment = alignment_left

            for col_idx in range(2, 12):
                cell_i = ws_err.cell(row=r_indiv_cur, column=col_idx)
                cell_i.border = border_thin
                if r_indiv_cur % 2 == 0:
                    cell_i.fill = fill_zebra
            r_indiv_cur += 1

        ws_err.auto_filter.ref = f"B{r_indiv + 1}:K{r_indiv_cur - 1}"

    # Recorrer solo celdas existentes, sin reconstruir columnas en memoria.
    for ws in wb.worksheets:
        ws.fit_report_columns()

    # Emitir una sola vez; reemplazar el destino solo cuando el ZIP esté completo.
    fd, temporary = tempfile.mkstemp(suffix=".xlsx", dir=os.path.dirname(os.path.abspath(output_path)))
    os.close(fd)
    try:
        wb.save(temporary)
        try:
            os.replace(temporary, output_path)
        except PermissionError:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            alt_path = os.path.join(os.path.dirname(output_path), f"Reporte_Revision_PLT_Regulares_{timestamp}.xlsx")
            os.replace(temporary, alt_path)
            print(f">> AVISO: '{output_path}' está abierto en Excel. Copia: {alt_path}")
    finally:
        if os.path.exists(temporary):
            os.remove(temporary)
