from __future__ import annotations

import io
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from typing import Any, Dict, List, Optional, Sequence, Tuple

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.oxml.text.parfmt import CT_PPr
from docx.shared import Inches, Pt, RGBColor, Twips

LOGO_PATH = Path(__file__).resolve().parent / "templates" / "gema_logo.png"

# Paleta y métricas exactas de la plantilla oficial (Fiel_v9: Carta 8.5x11", 10080 dxa útiles)
HEX_NAVY = "23395B"
HEX_SLATE = "D9DEE5"
HEX_BLACK = "000000"
HEX_INK = "111111"
HEX_MUTED = "4A4A4A"

COLOR_NAVY = RGBColor(0x23, 0x39, 0x5B)
COLOR_INK = RGBColor(0x11, 0x11, 0x11)
COLOR_MUTED = RGBColor(0x4A, 0x4A, 0x4A)
COLOR_WHITE = RGBColor(0xFF, 0xFF, 0xFF)

FONT_FAMILY = "Calibri"
TEXT_WIDTH_DXA = 10080

_PPR_AFTER_PBDR = (
    "w:shd", "w:tabs", "w:suppressAutoHyphens", "w:kinsoku", "w:wordWrap", "w:overflowPunct",
    "w:topLinePunct", "w:autoSpaceDE", "w:autoSpaceDN", "w:bidi", "w:adjustRightInd", "w:snapToGrid",
    "w:spacing", "w:ind", "w:contextualSpacing", "w:mirrorIndents", "w:suppressOverlap", "w:jc",
    "w:textDirection", "w:textAlignment", "w:textboxTightWrap", "w:outlineLvl", "w:divId",
    "w:cnfStyle", "w:rPr", "w:sectPr", "w:pPrChange",
)


def _fmt_run(
    run: Any,
    *,
    size: float = 9.0,
    bold: bool = False,
    italic: bool = False,
    color: RGBColor = COLOR_INK,
) -> None:
    run.font.name = FONT_FAMILY
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color


def _border_paragraph(p: Any, side: str, sz: int, color: str, space: int = 4) -> None:
    pPr = p._p.get_or_add_pPr()
    for el in pPr.findall(qn("w:pBdr")):
        pPr.remove(el)
    bdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}><w:{side} w:val="single" w:sz="{sz}" w:space="{space}" w:color="{color}"/></w:pBdr>'
    )
    pPr.insert_element_before(bdr, *_PPR_AFTER_PBDR)


def _set_cell_shading(cell: Any, fill_hex: str) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    for existing in tcPr.findall(qn("w:shd")):
        tcPr.remove(existing)
    tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}" w:color="auto" w:val="clear"/>'))


def _set_cell_width(cell: Any, width_dxa: int) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    for existing in tcPr.findall(qn("w:tcW")):
        tcPr.remove(existing)
    tcW = OxmlElement("w:tcW")
    tcW.set(qn("w:w"), str(int(width_dxa)))
    tcW.set(qn("w:type"), "dxa")
    tcPr.append(tcW)


def _set_cell_margins(cell: Any, top: int = 55, bottom: int = 55, left: int = 100, right: int = 100) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    for existing in tcPr.findall(qn("w:tcMar")):
        tcPr.remove(existing)
    tcPr.append(
        parse_xml(
            f'<w:tcMar {nsdecls("w")}>'
            f'<w:top w:w="{top}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/>'
            f'<w:bottom w:w="{bottom}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/>'
            "</w:tcMar>"
        )
    )


def _set_cell_valign_center(cell: Any) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    for existing in tcPr.findall(qn("w:vAlign")):
        tcPr.remove(existing)
    v = OxmlElement("w:vAlign")
    v.set(qn("w:val"), "center")
    tcPr.append(v)


def _set_row_cant_split(row: Any) -> None:
    trPr = row._tr.get_or_add_trPr()
    if trPr.find(qn("w:cantSplit")) is None:
        trPr.append(OxmlElement("w:cantSplit"))


def _configure_table(
    table: Any,
    widths: Sequence[int],
    *,
    with_borders: bool = True,
    border_sz: str = "6",
) -> None:
    tblPr = table._tbl.tblPr
    for tag in ("w:tblW", "w:jc", "w:tblLayout", "w:tblBorders"):
        for el in tblPr.findall(qn(tag)):
            tblPr.remove(el)

    tblW = OxmlElement("w:tblW")
    tblW.set(qn("w:w"), str(sum(widths)))
    tblW.set(qn("w:type"), "dxa")
    tblPr.append(tblW)

    jc = OxmlElement("w:jc")
    jc.set(qn("w:val"), "center")
    tblPr.append(jc)

    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblPr.append(layout)

    if with_borders:
        b = (
            f'<w:tblBorders {nsdecls("w")}>'
            f'<w:top w:val="single" w:color="{HEX_BLACK}" w:sz="{border_sz}"/>'
            f'<w:left w:val="single" w:color="{HEX_BLACK}" w:sz="{border_sz}"/>'
            f'<w:bottom w:val="single" w:color="{HEX_BLACK}" w:sz="{border_sz}"/>'
            f'<w:right w:val="single" w:color="{HEX_BLACK}" w:sz="{border_sz}"/>'
            f'<w:insideH w:val="single" w:color="{HEX_BLACK}" w:sz="{border_sz}"/>'
            f'<w:insideV w:val="single" w:color="{HEX_BLACK}" w:sz="{border_sz}"/>'
            "</w:tblBorders>"
        )
    else:
        b = (
            f'<w:tblBorders {nsdecls("w")}>'
            '<w:top w:val="none" w:color="FFFFFF" w:sz="0"/>'
            '<w:left w:val="none" w:color="FFFFFF" w:sz="0"/>'
            '<w:bottom w:val="none" w:color="FFFFFF" w:sz="0"/>'
            '<w:right w:val="none" w:color="FFFFFF" w:sz="0"/>'
            '<w:insideH w:val="none" w:color="FFFFFF" w:sz="0"/>'
            '<w:insideV w:val="none" w:color="FFFFFF" w:sz="0"/>'
            "</w:tblBorders>"
        )
    tblPr.append(parse_xml(b))

    grid = table._tbl.tblGrid
    for gc in list(grid):
        grid.remove(gc)
    for w in widths:
        gc = OxmlElement("w:gridCol")
        gc.set(qn("w:w"), str(int(w)))
        grid.append(gc)


def _cell_text(
    cell: Any,
    text: Any,
    *,
    size: float = 9.0,
    bold: bool = False,
    color: RGBColor = COLOR_INK,
    align: WD_ALIGN_PARAGRAPH = WD_ALIGN_PARAGRAPH.LEFT,
) -> None:
    p = cell.paragraphs[0]
    p.text = ""
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    pf.line_spacing = 1.12
    _fmt_run(p.add_run(str(text)), size=size, bold=bold, color=color)


def _add_spacer(doc: Document, after_pt: float = 5.0) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(after_pt)
    p.paragraph_format.line_spacing = 1.0


def _even_widths(n: int) -> List[int]:
    base = TEXT_WIDTH_DXA // n
    widths = [base] * n
    widths[-1] += TEXT_WIDTH_DXA - base * n
    return widths


# ───────────────────────── bloques de la plantilla Fiel_v9 ─────────────────────────

def _add_cover_table(doc: Document, meta: Dict[str, Any]) -> None:
    """Cuadro de portada 4x4 idéntico a Informe_FEGT22-019_Fiel_v9.docx."""
    widths = [1900, 5480, 1300, 1400]
    table = doc.add_table(rows=4, cols=4)
    _configure_table(table, widths, with_borders=True, border_sz="6")

    for r in table.rows:
        _set_row_cant_split(r)

    c_logo = table.cell(0, 0).merge(table.cell(3, 0))
    _set_cell_width(c_logo, widths[0])
    _set_cell_valign_center(c_logo)
    _set_cell_margins(c_logo, top=60, bottom=60, left=80, right=80)
    p_logo = c_logo.paragraphs[0]
    p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_logo.paragraph_format.space_after = Pt(0)
    if LOGO_PATH.exists():
        p_logo.add_run().add_picture(str(LOGO_PATH), width=Inches(0.917))

    c_mid = table.cell(0, 1).merge(table.cell(3, 1))
    _set_cell_width(c_mid, widths[1])
    _set_cell_valign_center(c_mid)
    _set_cell_margins(c_mid, top=80, bottom=80, left=140, right=140)

    p0 = c_mid.paragraphs[0]
    p0.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p0.paragraph_format.space_before = Pt(0)
    p0.paragraph_format.space_after = Pt(2)
    _fmt_run(p0.add_run(meta.get("titulo_documento") or "INFORME TÉCNICO INDIVIDUAL DE SONDAJE GEOTÉCNICO"), size=8.0, color=COLOR_MUTED)

    p1 = c_mid.add_paragraph()
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p1.paragraph_format.space_before = Pt(0)
    p1.paragraph_format.space_after = Pt(2)
    _fmt_run(p1.add_run(f"Sondaje {meta['codigo']}"), size=13.0, bold=True, color=COLOR_NAVY)

    p2 = c_mid.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_before = Pt(0)
    p2.paragraph_format.space_after = Pt(0)
    _fmt_run(p2.add_run(meta["subtitulo_portada"]), size=9.0, color=COLOR_INK)

    control_rows = (
        ("Versión", "01"),
        ("Código", meta["codigo"]),
        ("Estado", "Preliminar"),
        ("Fecha", meta.get("fecha_emision") or "—"),
    )
    for idx, (k, v) in enumerate(control_rows):
        ck = table.cell(idx, 2)
        cv = table.cell(idx, 3)
        _set_cell_width(ck, widths[2])
        _set_cell_width(cv, widths[3])
        _set_cell_shading(ck, HEX_SLATE)
        _set_cell_valign_center(ck)
        _set_cell_valign_center(cv)
        _set_cell_margins(ck, top=45, bottom=45, left=80, right=80)
        _set_cell_margins(cv, top=45, bottom=45, left=80, right=80)
        _cell_text(ck, k, size=8.0, bold=False, color=COLOR_INK)
        _cell_text(cv, v, size=8.5, bold=False, color=COLOR_INK)

    _add_spacer(doc, after_pt=8.0)


def _add_section_bar(doc: Document, title: str) -> None:
    """Barra de sección bicapa (#23395B 69% + #D9DEE5 31%) sin bordes."""
    widths = [6900, 3180]
    table = doc.add_table(rows=1, cols=2)
    _configure_table(table, widths, with_borders=False)
    row = table.rows[0]
    _set_row_cant_split(row)

    c_left, c_right = row.cells[0], row.cells[1]
    _set_cell_width(c_left, widths[0])
    _set_cell_width(c_right, widths[1])
    _set_cell_shading(c_left, HEX_NAVY)
    _set_cell_shading(c_right, HEX_SLATE)
    _set_cell_valign_center(c_left)
    _set_cell_margins(c_left, top=70, bottom=70, left=140, right=140)
    _set_cell_margins(c_right, top=70, bottom=70, left=140, right=140)
    _cell_text(c_left, title, size=10.0, bold=True, color=COLOR_WHITE)
    _cell_text(c_right, "", size=10.0)

    _add_spacer(doc, after_pt=5.0)


def _add_subheading(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    _fmt_run(p.add_run(text), size=11.0, bold=True, color=COLOR_INK)


def _add_body(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.line_spacing = 1.15
    _fmt_run(p.add_run(text), size=10.0, color=COLOR_INK)


def _add_caption(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.1
    _fmt_run(p.add_run(text), size=8.0, italic=True, color=COLOR_MUTED)


def _add_figure(doc: Document, png_bytes: bytes, caption: str, width_inches: float = 6.9) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(io.BytesIO(png_bytes), width=Inches(width_inches))
    _add_caption(doc, caption)


def _add_ficha_grid(doc: Document, rows_list: Sequence[Dict[str, str]]) -> None:
    """Grilla 6x4 de ficha general (#D9DEE5 etiquetas, bordes #000000)."""
    pairs = [
        (rows_list[i], rows_list[i + 1] if i + 1 < len(rows_list) else None)
        for i in range(0, len(rows_list), 2)
    ]
    widths = [2400, 2640, 2400, 2640]
    table = doc.add_table(rows=len(pairs), cols=4)
    _configure_table(table, widths, with_borders=True, border_sz="6")

    for r_idx, (left, right) in enumerate(pairs):
        row = table.rows[r_idx]
        _set_row_cant_split(row)
        for offset, entry in ((0, left), (2, right)):
            ck, cv = row.cells[offset], row.cells[offset + 1]
            _set_cell_width(ck, widths[offset])
            _set_cell_width(cv, widths[offset + 1])
            _set_cell_shading(ck, HEX_SLATE)
            _set_cell_valign_center(ck)
            _set_cell_valign_center(cv)
            _set_cell_margins(ck, top=50, bottom=50, left=80, right=80)
            _set_cell_margins(cv, top=50, bottom=50, left=80, right=80)
            if entry:
                _cell_text(ck, entry["identificacion"], size=8.8, bold=True, color=COLOR_INK)
                _cell_text(cv, entry["dato"], size=8.8, bold=False, color=COLOR_INK)
            else:
                _cell_text(ck, "", size=8.8)
                _cell_text(cv, "", size=8.8)
    _add_spacer(doc, after_pt=6.0)


def _add_data_table(
    doc: Document,
    headers: Sequence[str],
    rows: Sequence[Sequence[Any]],
    widths: Sequence[int],
    *,
    font_pt: float = 9.0,
) -> None:
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    _configure_table(table, widths, with_borders=True, border_sz="6")

    hdr = table.rows[0]
    _set_row_cant_split(hdr)
    trPr = hdr._tr.get_or_add_trPr()
    if trPr.find(qn("w:tblHeader")) is None:
        trPr.append(OxmlElement("w:tblHeader"))
    for idx, title in enumerate(headers):
        cell = hdr.cells[idx]
        _set_cell_width(cell, widths[idx])
        _set_cell_shading(cell, HEX_SLATE)
        _set_cell_valign_center(cell)
        _set_cell_margins(cell, top=55, bottom=55, left=80, right=80)
        _cell_text(cell, title, size=font_pt, bold=True, color=COLOR_INK)

    for r_idx, row_vals in enumerate(rows):
        row = table.rows[r_idx + 1]
        _set_row_cant_split(row)
        for c_idx, val in enumerate(row_vals):
            cell = row.cells[c_idx]
            _set_cell_width(cell, widths[c_idx])
            _set_cell_valign_center(cell)
            _set_cell_margins(cell, top=48, bottom=48, left=80, right=80)
            _cell_text(cell, val, size=font_pt, bold=False, color=COLOR_INK)
    _add_spacer(doc, after_pt=6.0)


def _add_signatures(doc: Document) -> None:
    _add_spacer(doc, after_pt=12.0)
    widths = [5040, 5040]
    table = doc.add_table(rows=1, cols=2)
    _configure_table(table, widths, with_borders=False)
    row = table.rows[0]
    _set_row_cant_split(row)

    specs = (
        ("Elaborado por", "Responsable de logueo geotécnico"),
        ("Revisado por", "Supervisión geomecánica"),
    )
    for col_idx, (top_label, role_label) in enumerate(specs):
        cell = row.cells[col_idx]
        _set_cell_width(cell, widths[col_idx])
        _set_cell_margins(cell, top=60, bottom=60, left=160, right=160)

        p1 = cell.paragraphs[0]
        p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p1.paragraph_format.space_before = Pt(0)
        p1.paragraph_format.space_after = Pt(0)
        _fmt_run(p1.add_run(top_label), size=9.0, bold=True, color=COLOR_NAVY)

        p_line = cell.add_paragraph()
        p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_line.paragraph_format.space_before = Pt(45)
        p_line.paragraph_format.space_after = Pt(0)
        _border_paragraph(p_line, "top", 6, HEX_BLACK, space=4)

        p_sig = cell.add_paragraph()
        p_sig.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_sig.paragraph_format.space_before = Pt(0)
        p_sig.paragraph_format.space_after = Pt(3)
        _fmt_run(p_sig.add_run("Firma"), size=7.5, color=COLOR_MUTED)

        p_role = cell.add_paragraph()
        p_role.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_role.paragraph_format.space_before = Pt(0)
        p_role.paragraph_format.space_after = Pt(0)
        _fmt_run(p_role.add_run(role_label), size=9.0, color=COLOR_INK)


def _prepare_hf_paragraph(doc: Document, container: Any) -> Any:
    p = container.paragraphs[0] if container.paragraphs else container.add_paragraph()
    for ch in list(p._p):
        if not ch.tag.endswith("}pPr"):
            p._p.remove(ch)
    p.style = doc.styles["Normal"]
    pPr = p._p.get_or_add_pPr()
    for el in pPr.findall(qn("w:pBdr")):
        pPr.remove(el)
    pf = p.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    return p


def _append_field(p: Any, instr: str, size_pt: float = 7.5) -> None:
    p._p.append(
        parse_xml(
            f'<w:fldSimple {nsdecls("w")} w:instr="{instr}"><w:r><w:rPr>'
            f'<w:rFonts w:ascii="{FONT_FAMILY}" w:hAnsi="{FONT_FAMILY}" w:cs="{FONT_FAMILY}"/>'
            f'<w:color w:val="{HEX_MUTED}"/><w:sz w:val="{int(size_pt * 2)}"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>'
        )
    )


def _fill_footer(doc: Document, footer: Any, meta: Dict[str, Any]) -> None:
    p = _prepare_hf_paragraph(doc, footer)
    p.paragraph_format.tab_stops.clear_all()
    p.paragraph_format.tab_stops.add_tab_stop(Twips(TEXT_WIDTH_DXA), WD_TAB_ALIGNMENT.RIGHT)
    _fmt_run(p.add_run(meta.get("footer_prefix") or "GEMA · Logueo geotécnico · Documento preliminar"), size=7.5, color=COLOR_MUTED)
    _fmt_run(p.add_run("\tPágina "), size=7.5, color=COLOR_MUTED)
    _append_field(p, "PAGE", 7.5)
    _fmt_run(p.add_run(" de "), size=7.5, color=COLOR_MUTED)
    _append_field(p, "NUMPAGES", 7.5)
    _border_paragraph(p, "top", 4, HEX_BLACK, space=4)


def _setup_headers_footers(doc: Document, meta: Dict[str, Any]) -> None:
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11.0)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)
    section.top_margin = Inches(0.69)
    section.bottom_margin = Inches(0.69)
    section.different_first_page_header_footer = True

    # Páginas 2+: encabezado alineado a la derecha con línea inferior
    p_hdr = _prepare_hf_paragraph(doc, section.header)
    p_hdr.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    _fmt_run(p_hdr.add_run(meta.get("header_text") or f"Informe técnico individual de sondaje · {meta['codigo']}"), size=7.5, color=COLOR_MUTED)
    _border_paragraph(p_hdr, "bottom", 6, HEX_BLACK, space=4)

    # Página 1 sin encabezado superior (ya tiene el cuadro de portada)
    _prepare_hf_paragraph(doc, section.first_page_header)

    _fill_footer(doc, section.footer, meta)
    _fill_footer(doc, section.first_page_footer, meta)


def build_individual_docx_bytes(report_data: Dict[str, Any], figures: Dict[str, bytes]) -> bytes:
    doc = Document()
    meta = report_data["meta"]
    _setup_headers_footers(doc, meta)

    _add_cover_table(doc, meta)

    # 1. DATOS GENERALES DEL SONDAJE
    _add_section_bar(doc, "1.  DATOS GENERALES DEL SONDAJE")
    sec01 = report_data["sec01"]
    ficha_rows = sec01.get("ficha_rows") or sec01.get("rows") or []
    _add_ficha_grid(doc, ficha_rows)

    _add_subheading(doc, "1.1 Trayectoria y ubicación del sondaje")
    _add_body(doc, sec01["trajectory_note"])
    if sec01.get("trajectory_points"):
        pts = sec01["trajectory_points"]
        if len(pts) > 8:
            step = max(1, (len(pts) - 2) // 6)
            sampled = [pts[0]] + pts[1:-1:step][:6] + [pts[-1]]
        else:
            sampled = pts
        _add_data_table(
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
            [1400, 1450, 1650, 1950, 1950, 1680],
            font_pt=8.5,
        )
    _add_caption(doc, sec01["fuente_caption"])

    # 2. REGISTROS ESTRUCTURALES
    _add_section_bar(doc, "2.  REGISTROS ESTRUCTURALES")
    sec02 = report_data["sec02"]
    k2 = sec02["kpis"]
    _add_data_table(
        doc,
        ["Corridas LGG", "Registros LG EST", "Tipos informados", "Dip y azimut en rango"],
        [[k2["corridas_lgg"], k2["registros_est"], k2["tipos_informados"], k2["dip_azimuth_rango"]]],
        _even_widths(4),
    )
    _add_data_table(
        doc,
        ["Tipo", "N° registros", "% total", "Tipo", "N° registros", "% total"],
        [
            [
                pair["left"]["tipo"], pair["left"]["count"], pair["left"]["pct_str"],
                pair["right"]["tipo"], pair["right"]["count"], pair["right"]["pct_str"],
            ]
            for pair in sec02["tipo_paired_rows"]
        ],
        [1520, 1590, 1930, 1520, 1590, 1930],
    )
    _add_body(doc, sec02["resumen_texto"])
    _add_figure(doc, figures["fig1"], sec02["fig1_caption"])
    _add_body(doc, sec02["conteos_lgg_texto"])

    # 3. CARACTERIZACIÓN DE DISCONTINUIDADES
    _add_section_bar(doc, "3.  CARACTERIZACIÓN DE DISCONTINUIDADES")
    sec03 = report_data["sec03"]
    _add_subheading(doc, "3.1 Orientación registrada")
    _add_body(doc, sec03["orientacion_texto"])
    _add_figure(doc, figures["fig2"], sec03["fig2_caption"])

    _add_subheading(doc, "3.2 Condición de las discontinuidades")
    _add_data_table(
        doc,
        ["Parámetro (LG EST)", "Distribución de códigos más frecuentes"],
        [[r["parametro"], r["distribucion"]] for r in sec03["condicion_rows"]],
        [3040, 7040],
    )
    _add_body(doc, sec03["condicion_nota"])

    _add_subheading(doc, "3.3 Análisis estructural a completar")
    _add_body(doc, sec03["analisis_completar_texto"])

    # 4. LOGUEO GEOLÓGICO Y GEOTÉCNICO
    _add_section_bar(doc, "4.  LOGUEO GEOLÓGICO Y GEOTÉCNICO")
    sec04 = report_data["sec04"]
    k4 = sec04["kpis"]
    _add_data_table(
        doc,
        ["Longitud logueada", "Recuperación ponderada", "RQD ponderado", "Roca fracturada"],
        [[k4["longitud_logueada"], k4["recuperacion_ponderada"], k4["rqd_ponderado"], k4["roca_fracturada"]]],
        _even_widths(4),
    )
    _add_figure(doc, figures["fig3"], sec04["fig3_caption"])

    _add_subheading(doc, "4.1 Litología principal y resistencia de campo")
    _add_data_table(
        doc,
        ["LITO 1", "Longitud (m)", "Resistencia ISRM", "Longitud (m)"],
        [[r["lito"], r["lito_m"], r["resistencia"], r["res_m"]] for r in sec04["lito_res_paired_rows"]],
        [2100, 2240, 3480, 2260],
    )
    _add_body(doc, sec04["dom_texto"])
    _add_caption(doc, sec04["formulas_caption"])

    # 5. CLASIFICACIÓN GEOMECÁNICA
    _add_section_bar(doc, "5.  CLASIFICACIÓN GEOMECÁNICA")
    sec05 = report_data["sec05"]
    _add_data_table(
        doc,
        ["Clasificación", "Rango registrado", "Promedio ponderado"],
        [[r["clasificacion"], r["rango"], r["promedio"]] for r in sec05["summary_rows"]],
        _even_widths(3),
    )
    _add_figure(doc, figures["fig4"], sec05["fig4_caption"])

    _add_subheading(doc, "5.1 Calidad del macizo rocoso")
    _add_data_table(
        doc,
        ["Calidad", "RMR 1976 (m)", "RMR 1989 (m)"],
        [[r["calidad"], r["rmr76_str"], r["rmr89_str"]] for r in sec05["quality_rows"]],
        _even_widths(3),
    )

    _add_subheading(doc, "5.2 Tramos prioritarios: RMR 1989 ≤ 40")
    if sec05["priority_rows"]:
        _add_data_table(
            doc,
            ["Desde (m)", "Hasta (m)", "RMR 1989 mín.–máx."],
            [[r["desde"], r["hasta"], r["rmr_rango"]] for r in sec05["priority_rows"]],
            _even_widths(3),
        )
    _add_body(doc, sec05["priority_summary"])
    _add_caption(doc, sec05["rmr_caption"])

    # 6. ENSAYOS, QA/QC Y CONCLUSIONES
    _add_section_bar(doc, "6.  ENSAYOS, QA/QC Y CONCLUSIONES")
    sec06 = report_data["sec06"]
    _add_subheading(doc, "6.1 Ensayos asociados al sondaje")
    _add_body(doc, sec06["ensayos_intro"])
    if sec06["plt_rows"]:
        _add_data_table(
            doc,
            ["Muestra", "Tramo (m)", "Lito", "Is(50) (MPa)", "UCS (MPa)", "ISRM", "Rotura"],
            [[r["muestra"], r["tramo"], r["lito"], r["is50"], r["ucs"], r["isrm"], r["rotura"]] for r in sec06["plt_rows"]],
            [1460, 1660, 1160, 1460, 1460, 1160, 1720],
            font_pt=8.5,
        )
    _add_data_table(
        doc,
        ["Ensayo", "Resultados a vincular"],
        [[r["ensayo"], r["resultados"]] for r in sec06["ensayos_pendientes_rows"]],
        [3180, 6900],
    )

    _add_subheading(doc, "6.2 Control de calidad de registros")
    _add_data_table(
        doc,
        ["Verificación", "Resultado"],
        [[r["verificacion"], r["resultado"]] for r in sec06["qaqc_rows"]],
        [3200, 6880],
    )

    _add_subheading(doc, "6.3 Conclusión técnica preliminar")
    _add_body(doc, sec06["conclusion_text"])
    _add_caption(doc, sec06["anexos_caption"])
    _add_signatures(doc)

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
