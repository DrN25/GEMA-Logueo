from __future__ import annotations

import io
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Pt, RGBColor

TEMPLATE_PATH = Path(__file__).resolve().parent / "templates" / "Reporte_individual_base.docx"

COLOR_NAVY = RGBColor(0x17, 0x3B, 0x55)
COLOR_INK = RGBColor(0x24, 0x38, 0x48)
COLOR_MUTED = RGBColor(0x58, 0x6B, 0x7A)
COLOR_WHITE = RGBColor(0xFF, 0xFF, 0xFF)


def _clear_body_preserve_sectpr(doc: Document) -> None:
    body = doc.element.body
    for child in list(body):
        if not child.tag.endswith("sectPr"):
            body.remove(child)


def _set_cell_shading(cell: Any, fill_hex: str) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    for existing in tcPr.findall(qn("w:shd")):
        tcPr.remove(existing)
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)


def _set_cell_width_dxa(cell: Any, width_dxa: int) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    for existing in tcPr.findall(qn("w:tcW")):
        tcPr.remove(existing)
    tcW = OxmlElement("w:tcW")
    tcW.set(qn("w:w"), str(int(width_dxa)))
    tcW.set(qn("w:type"), "dxa")
    tcPr.append(tcW)


def _set_cell_valign_center(cell: Any) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    for existing in tcPr.findall(qn("w:vAlign")):
        tcPr.remove(existing)
    vAlign = OxmlElement("w:vAlign")
    vAlign.set(qn("w:val"), "center")
    tcPr.append(vAlign)


def _set_row_cant_split(row: Any) -> None:
    trPr = row._tr.get_or_add_trPr()
    if trPr.find(qn("w:cantSplit")) is None:
        trPr.append(OxmlElement("w:cantSplit"))


def _configure_table_layout(table: Any, col_widths_dxa: Sequence[int]) -> None:
    tblPr = table._tbl.tblPr
    for tag in ("w:tblW", "w:jc", "w:tblLayout", "w:tblBorders"):
        for el in tblPr.findall(qn(tag)):
            tblPr.remove(el)
    tblW = OxmlElement("w:tblW")
    tblW.set(qn("w:w"), "0")
    tblW.set(qn("w:type"), "auto")
    tblPr.append(tblW)

    jc = OxmlElement("w:jc")
    jc.set(qn("w:val"), "center")
    tblPr.append(jc)

    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblPr.append(layout)

    # Sin bordes visibles para replicar el estilo limpio de Reporte_individual_CHGT25-002.docx
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        '<w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '<w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        "</w:tblBorders>"
    )
    tblPr.append(borders)

    # Fijar gridCol exacto
    tblGrid = table._tbl.tblGrid
    for gc in list(tblGrid):
        tblGrid.remove(gc)
    for w_dxa in col_widths_dxa:
        gc = OxmlElement("w:gridCol")
        gc.set(qn("w:w"), str(int(w_dxa)))
        tblGrid.append(gc)


def _format_cell_text(
    cell: Any,
    text: str,
    *,
    bold: bool = False,
    color: RGBColor = COLOR_INK,
    size_pt: float = 9.0,
) -> None:
    p = cell.paragraphs[0]
    p.text = ""
    pPr = p._p.get_or_add_pPr()
    for sp in pPr.findall(qn("w:spacing")):
        pPr.remove(sp)
    sp = OxmlElement("w:spacing")
    sp.set(qn("w:before"), "60")
    sp.set(qn("w:after"), "60")
    sp.set(qn("w:line"), "240")
    sp.set(qn("w:lineRule"), "auto")
    pPr.append(sp)

    run = p.add_run(str(text))
    run.font.name = "Calibri"
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.color.rgb = color


def _add_styled_table(
    doc: Document,
    headers: Sequence[str],
    rows: Sequence[Sequence[Any]],
    col_widths_dxa: Sequence[int],
    *,
    font_pt: float = 9.0,
) -> None:
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    _configure_table_layout(table, col_widths_dxa)

    # Header row
    hdr_row = table.rows[0]
    _set_row_cant_split(hdr_row)
    trPr = hdr_row._tr.get_or_add_trPr()
    if trPr.find(qn("w:tblHeader")) is None:
        trPr.append(OxmlElement("w:tblHeader"))

    for idx, title in enumerate(headers):
        cell = hdr_row.cells[idx]
        _set_cell_width_dxa(cell, col_widths_dxa[idx])
        _set_cell_shading(cell, "173B55")
        _set_cell_valign_center(cell)
        _format_cell_text(cell, str(title), bold=True, color=COLOR_WHITE, size_pt=font_pt)

    # Data rows (bandas alternadas #EEF4F6 / blanco exactas como la plantilla)
    for r_idx, row_vals in enumerate(rows):
        row = table.rows[r_idx + 1]
        _set_row_cant_split(row)
        use_zebra = (r_idx % 2 == 0)
        for c_idx, val in enumerate(row_vals):
            cell = row.cells[c_idx]
            _set_cell_width_dxa(cell, col_widths_dxa[c_idx])
            if use_zebra:
                _set_cell_shading(cell, "EEF4F6")
            _set_cell_valign_center(cell)
            _format_cell_text(cell, str(val), bold=False, color=COLOR_INK, size_pt=font_pt)


def _add_heading_1(doc: Document, text: str, page_break: bool = False) -> None:
    if page_break:
        doc.add_page_break()
    p = doc.add_paragraph(style="Heading 1")
    run = p.add_run(text)
    run.font.name = "Calibri"
    # Borde inferior sutil azul acorde al estilo del reporte
    pPr = p._p.get_or_add_pPr()
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="8" w:space="3" w:color="173B55"/></w:pBdr>'
    )
    pPr.append(pBdr)


def _add_heading_2(doc: Document, text: str) -> None:
    p = doc.add_paragraph(style="Heading 2")
    run = p.add_run(text)
    run.font.name = "Calibri"


def _add_body_text(doc: Document, text: str, bold: bool = False, size_pt: float = 10.0) -> None:
    p = doc.add_paragraph(style="Normal")
    run = p.add_run(text)
    run.font.name = "Calibri"
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.color.rgb = COLOR_INK


def _add_caption(doc: Document, text: str) -> None:
    p = doc.add_paragraph(style="Caption")
    run = p.add_run(text)
    run.font.name = "Calibri"


def _add_figure(doc: Document, png_bytes: bytes, caption: str, width_inches: float = 6.95) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pPr = p._p.get_or_add_pPr()
    sp = OxmlElement("w:spacing")
    sp.set(qn("w:before"), "40")
    sp.set(qn("w:after"), "40")
    pPr.append(sp)
    run = p.add_run()
    run.add_picture(io.BytesIO(png_bytes), width=Inches(width_inches))
    _add_caption(doc, caption)


def _update_header_footer(doc: Document, meta: Dict[str, Any]) -> None:
    section = doc.sections[0]

    # Header
    hdr = section.header
    hdr_p = hdr.paragraphs[0] if hdr.paragraphs else hdr.add_paragraph()
    hdr_p.text = ""
    left_label = meta.get("header_text") or "GEOTECNIA  /  REPORTE INDIVIDUAL DE SONDAJE"
    codigo = meta.get("codigo") or ""
    r_hdr = hdr_p.add_run(f"{left_label}                                  {codigo}")
    r_hdr.font.name = "Calibri"
    r_hdr.font.size = Pt(8)
    r_hdr.font.color.rgb = COLOR_MUTED

    # Footer
    ftr = section.footer
    ftr_p = ftr.paragraphs[0] if ftr.paragraphs else ftr.add_paragraph()
    ftr_p.text = ""
    ftr_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    # Remover campos XML previos en footer
    for ch in list(ftr_p._p):
        if not ch.tag.endswith("pPr"):
            ftr_p._p.remove(ch)

    prefix = meta.get("footer_prefix") or ""
    r_ftr = ftr_p.add_run(f"{prefix}   |   Página ")
    r_ftr.font.name = "Calibri"
    r_ftr.font.size = Pt(8)
    r_ftr.font.color.rgb = COLOR_MUTED
    fld = parse_xml(f'<w:fldSimple {nsdecls("w")} w:instr="PAGE"/>')
    ftr_p._p.append(fld)


def build_individual_docx_bytes(report_data: Dict[str, Any], figures: Dict[str, bytes]) -> bytes:
    if TEMPLATE_PATH.exists():
        doc = Document(str(TEMPLATE_PATH))
    else:
        doc = Document()

    _clear_body_preserve_sectpr(doc)
    meta = report_data["meta"]
    _update_header_footer(doc, meta)

    # ── Portada / Encabezado superior ──
    p_title = doc.add_paragraph(style="Title")
    r_title = p_title.add_run(meta["codigo"])
    r_title.font.name = "Calibri"

    p_sub1 = doc.add_paragraph()
    r_sub1 = p_sub1.add_run(meta["titulo_documento"])
    r_sub1.font.name = "Calibri"
    r_sub1.font.size = Pt(11.5)
    r_sub1.font.bold = True
    r_sub1.font.color.rgb = COLOR_INK
    p_sub1.paragraph_format.space_after = Pt(2)

    p_sub2 = doc.add_paragraph()
    r_sub2 = p_sub2.add_run(meta["subtitulo_portada"])
    r_sub2.font.name = "Calibri"
    r_sub2.font.size = Pt(9.5)
    r_sub2.font.color.rgb = COLOR_MUTED
    p_sub2.paragraph_format.space_after = Pt(8)

    # ── 01 Datos generales del sondaje ──
    _add_heading_1(doc, "01  Datos generales del sondaje", page_break=False)
    sec01 = report_data["sec01"]
    _add_styled_table(
        doc,
        ["Identificación", "Dato", "Fuente"],
        [[r["identificacion"], r["dato"], r["fuente"]] for r in sec01["rows"]],
        [3960, 3427, 2635],
    )

    _add_heading_2(doc, "Trayectoria y ubicación del sondaje")
    _add_body_text(doc, sec01["trajectory_note"])
    if sec01.get("trajectory_points"):
        pts = sec01["trajectory_points"]
        # Mostrar hasta 8 estaciones clave (primera, intermedias espaciadas, última) para mantener página 1 limpia
        if len(pts) > 8:
            step = max(1, (len(pts) - 2) // 6)
            sampled = [pts[0]] + pts[1:-1:step][:6] + [pts[-1]]
        else:
            sampled = pts
        _add_styled_table(
            doc,
            ["Prof. (m)", "Azimut (°)", "Inclinación (°)", "Este (m)", "Norte (m)", "Cota (m)"],
            [
                [
                    f"{p['depth']:.2f}",
                    f"{p['azimuth']:.1f}",
                    f"{p['dip']:.1f}",
                    f"{p['este']:.2f}",
                    f"{p['norte']:.2f}",
                    f"{p['cota']:.2f}",
                ]
                for p in sampled
            ],
            [1400, 1450, 1650, 1950, 1950, 1622],
            font_pt=8.5,
        )
    _add_caption(doc, sec01["fuente_caption"])

    # ── 02 Registros estructurales ──
    _add_heading_1(doc, "02  Registros estructurales", page_break=True)
    sec02 = report_data["sec02"]
    k2 = sec02["kpis"]
    _add_styled_table(
        doc,
        ["Corridas LGG", "Registros LG EST", "Tipos informados", "Dip y Azimuth en rango"],
        [[k2["corridas_lgg"], k2["registros_est"], k2["tipos_informados"], k2["dip_azimuth_rango"]]],
        [2160, 2448, 2376, 3038],
    )
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    _add_styled_table(
        doc,
        ["Tipo", "N° registros", "% total", "Tipo", "N° registros", "% total"],
        [
            [
                pair["left"]["tipo"],
                pair["left"]["count"],
                pair["left"]["pct_str"],
                pair["right"]["tipo"],
                pair["right"]["count"],
                pair["right"]["pct_str"],
            ]
            for pair in sec02["tipo_paired_rows"]
        ],
        [1512, 1584, 1800, 1512, 1584, 2030],
    )
    _add_body_text(doc, sec02["resumen_texto"])
    _add_figure(doc, figures["fig1"], sec02["fig1_caption"], width_inches=6.95)
    _add_body_text(doc, sec02["conteos_lgg_texto"])

    # ── 03 Caracterización de discontinuidades ──
    _add_heading_1(doc, "03  Caracterización de discontinuidades", page_break=True)
    sec03 = report_data["sec03"]
    _add_heading_2(doc, "3.1 Orientación registrada")
    _add_body_text(doc, sec03["orientacion_texto"])
    _add_figure(doc, figures["fig2"], sec03["fig2_caption"], width_inches=6.95)

    _add_heading_2(doc, "3.2 Condición de las discontinuidades")
    _add_styled_table(
        doc,
        ["Parámetro (LG EST)", "Distribución de códigos más frecuentes"],
        [[r["parametro"], r["distribucion"]] for r in sec03["condicion_rows"]],
        [3024, 6998],
    )
    _add_body_text(doc, sec03["condicion_nota"])

    _add_heading_2(doc, "3.3 Análisis estructural a completar")
    _add_body_text(doc, sec03["analisis_completar_texto"])

    # ── 04 Logueo geológico y geotécnico ──
    _add_heading_1(doc, "04  Logueo geológico y geotécnico", page_break=True)
    sec04 = report_data["sec04"]
    k4 = sec04["kpis"]
    _add_styled_table(
        doc,
        ["Longitud logueada", "Recuperación ponderada", "RQD ponderado", "Roca fracturada"],
        [[k4["longitud_logueada"], k4["recuperacion_ponderada"], k4["rqd_ponderado"], k4["roca_fracturada"]]],
        [2304, 2592, 2376, 2750],
    )
    _add_figure(doc, figures["fig3"], sec04["fig3_caption"], width_inches=6.95)

    _add_heading_2(doc, "4.1 Litología principal y resistencia de campo")
    _add_styled_table(
        doc,
        ["LITO 1", "Longitud (m)", "Resistencia ISRM", "Longitud (m)"],
        [[r["lito"], r["lito_m"], r["resistencia"], r["res_m"]] for r in sec04["lito_res_paired_rows"]],
        [2088, 2232, 3456, 2246],
    )
    _add_body_text(doc, sec04["dom_texto"])
    _add_caption(doc, sec04["formulas_caption"])

    # ── 05 Clasificación geomecánica ──
    _add_heading_1(doc, "05  Clasificación geomecánica", page_break=True)
    sec05 = report_data["sec05"]
    _add_styled_table(
        doc,
        ["Clasificación", "Rango registrado", "Promedio ponderado"],
        [[r["clasificacion"], r["rango"], r["promedio"]] for r in sec05["summary_rows"]],
        [3312, 3355, 3355],
    )
    _add_figure(doc, figures["fig4"], sec05["fig4_caption"], width_inches=6.95)

    _add_heading_2(doc, "5.1 Calidad del macizo rocoso")
    _add_styled_table(
        doc,
        ["Calidad", "RMR 1976 (m)", "RMR 1989 (m)"],
        [[r["calidad"], r["rmr76_str"], r["rmr89_str"]] for r in sec05["quality_rows"]],
        [3341, 3341, 3340],
    )

    _add_heading_2(doc, "5.2 Tramos prioritarios: RMR 1989 ≤ 40")
    if sec05["priority_rows"]:
        _add_styled_table(
            doc,
            ["Desde (m)", "Hasta (m)", "RMR 1989 mín.–máx."],
            [[r["desde"], r["hasta"], r["rmr_rango"]] for r in sec05["priority_rows"]],
            [3341, 3341, 3340],
        )
    _add_body_text(doc, sec05["priority_summary"])
    _add_caption(doc, sec05["rmr_caption"])

    # ── 06 Ensayos, QA/QC y conclusiones ──
    _add_heading_1(doc, "06  Ensayos, QA/QC y conclusiones", page_break=True)
    sec06 = report_data["sec06"]
    _add_heading_2(doc, "6.1 Ensayos asociados al sondaje")
    _add_body_text(doc, sec06["ensayos_intro"])
    if sec06["plt_rows"]:
        _add_styled_table(
            doc,
            ["Muestra", "Tramo (m)", "Lito", "Is(50) (MPa)", "UCS (MPa)", "ISRM", "Rotura"],
            [[r["muestra"], r["tramo"], r["lito"], r["is50"], r["ucs"], r["isrm"], r["rotura"]] for r in sec06["plt_rows"]],
            [1450, 1650, 1150, 1450, 1450, 1150, 1722],
            font_pt=8.5,
        )
        doc.add_paragraph().paragraph_format.space_after = Pt(2)
    _add_styled_table(
        doc,
        ["Ensayo", "Resultados a vincular"],
        [[r["ensayo"], r["resultados"]] for r in sec06["ensayos_pendientes_rows"]],
        [3168, 6854],
    )

    _add_heading_2(doc, "6.2 Control de calidad de registros")
    _add_styled_table(
        doc,
        ["Verificación", "Resultado"],
        [[r["verificacion"], r["resultado"]] for r in sec06["qaqc_rows"]],
        [3197, 6825],
    )

    _add_heading_2(doc, "6.3 Conclusión técnica preliminar")
    _add_body_text(doc, sec06["conclusion_text"])
    _add_caption(doc, sec06["anexos_caption"])

    out_buf = io.BytesIO()
    doc.save(out_buf)
    return out_buf.getvalue()


def convert_docx_bytes_to_pdf_bytes(docx_bytes: bytes) -> bytes:
    """
    Convierte exactamente el DOCX generado a PDF para garantizar consistencia visual total.
    Usa Microsoft Word (COM) en Windows o LibreOffice (soffice) si está disponible.
    """
    with tempfile.TemporaryDirectory() as tmpdir:
        docx_path = os.path.join(tmpdir, "reporte.docx")
        pdf_path = os.path.join(tmpdir, "reporte.pdf")
        with open(docx_path, "wb") as f:
            f.write(docx_bytes)

        if os.name == "nt":
            ps_script = (
                "$ErrorActionPreference = 'Stop'\n"
                "$word = $null\n"
                "try {\n"
                "  $word = New-Object -ComObject Word.Application\n"
                "  $word.Visible = $false\n"
                "  $word.DisplayAlerts = 0\n"
                f"  $doc = $word.Documents.Open('{docx_path}', $false, $true)\n"
                f"  $doc.SaveAs([ref]'{pdf_path}', [ref]17)\n"
                "  $doc.Close([ref]$false)\n"
                "} finally {\n"
                "  if ($word) { $word.Quit([ref]$false) }\n"
                "}\n"
            )
            res = subprocess.run(
                ["powershell", "-NoProfile", "-Command", ps_script],
                capture_output=True,
                text=True,
                timeout=60,
            )
            if res.returncode == 0 and os.path.exists(pdf_path):
                with open(pdf_path, "rb") as pf:
                    return pf.read()

        soffice = shutil.which("soffice") or shutil.which("libreoffice")
        if soffice:
            res = subprocess.run(
                [soffice, "--headless", "--convert-to", "pdf", "--outdir", tmpdir, docx_path],
                capture_output=True,
                text=True,
                timeout=60,
            )
            if res.returncode == 0 and os.path.exists(pdf_path):
                with open(pdf_path, "rb") as pf:
                    return pf.read()

        raise RuntimeError(
            "No se encontró Microsoft Word ni LibreOffice para convertir el DOCX a PDF en este servidor."
        )
