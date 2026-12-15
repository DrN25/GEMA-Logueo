from __future__ import annotations

import io
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

from fpdf import FPDF
import matplotlib
from PIL import Image

from .docx_builder import (
    LOGO_PATH,
    TEXT_WIDTH_DXA,
)

# Conversión exacta dxa -> pt (1 pt = 20 twips/dxa)
_DXA_PER_PT = 20.0
PAGE_W = 612.0   # 8.5 in (US Letter)
PAGE_H = 792.0   # 11.0 in
MARGIN_L = 54.0  # 0.75 in
MARGIN_R = 54.0  # 0.75 in
MARGIN_T = 49.68  # 0.69 in
MARGIN_B = 49.68  # 0.69 in
TEXT_W = TEXT_WIDTH_DXA / _DXA_PER_PT  # 504.0 pt = 7.0 in
MAX_Y = PAGE_H - MARGIN_B

RGBTuple = Tuple[int, int, int]
RGB_NAVY: RGBTuple = (0x23, 0x39, 0x5B)
RGB_SLATE: RGBTuple = (0xD9, 0xDE, 0xE5)
RGB_BLACK: RGBTuple = (0x00, 0x00, 0x00)
RGB_INK: RGBTuple = (0x11, 0x11, 0x11)
RGB_MUTED: RGBTuple = (0x4A, 0x4A, 0x4A)
RGB_WHITE: RGBTuple = (0xFF, 0xFF, 0xFF)

FONT_FAMILY_PDF = "DejaVu"
# DejaVu Sans es ~7% más ancho que Calibri; este factor mantiene saltos de línea y páginas fieles al DOCX
_FONT_SCALE = 0.93


def _dxa_to_pt(widths_dxa: Sequence[int]) -> List[float]:
    return [w / _DXA_PER_PT for w in widths_dxa]


def _resolve_dejavu_fonts() -> Dict[str, Path]:
    font_dir = Path(matplotlib.__file__).resolve().parent / "mpl-data" / "fonts" / "ttf"
    mapping = {
        "": font_dir / "DejaVuSans.ttf",
        "B": font_dir / "DejaVuSans-Bold.ttf",
        "I": font_dir / "DejaVuSans-Oblique.ttf",
        "BI": font_dir / "DejaVuSans-BoldOblique.ttf",
    }
    missing = [str(p) for p in mapping.values() if not p.exists()]
    if missing:
        raise FileNotFoundError(f"No se encontraron las fuentes DejaVu requeridas: {missing}")
    return mapping


def _safe_text(value: Any) -> str:
    if value is None:
        return "—"
    return str(value)


def _image_aspect_size(image_bytes: bytes, target_width_pt: float) -> Tuple[float, float]:
    with Image.open(io.BytesIO(image_bytes)) as img:
        px_w, px_h = img.size
    if px_w <= 0:
        return target_width_pt, target_width_pt * 0.5
    return target_width_pt, target_width_pt * (px_h / px_w)


class _IndividualReportPDF(FPDF):
    """Canvas FPDF US Letter que replica encabezados, pies y paginación de la plantilla Fiel_v9."""

    def __init__(self, meta: Dict[str, Any]) -> None:
        super().__init__(orientation="P", unit="pt", format="letter")
        self.meta = meta
        self.alias_nb_pages()
        self.set_margins(MARGIN_L, MARGIN_T, MARGIN_R)
        self.set_auto_page_break(auto=False)
        for style, path in _resolve_dejavu_fonts().items():
            self.add_font(FONT_FAMILY_PDF, style=style, fname=str(path))
        self.set_text_color(*RGB_INK)

    def set_doc_font(self, size_pt: float, style: str = "", color: RGBTuple = RGB_INK) -> None:
        self.set_font(FONT_FAMILY_PDF, style=style, size=size_pt * _FONT_SCALE)
        self.set_text_color(*color)

    def header(self) -> None:
        if self.page_no() == 1:
            self.set_y(MARGIN_T)
            return
        header_text = _safe_text(
            self.meta.get("header_text")
            or f"Informe técnico individual de sondaje · {self.meta.get('codigo', '')}"
        )
        self.set_y(23.0)
        self.set_doc_font(7.5, "", RGB_MUTED)
        self.set_x(MARGIN_L)
        self.cell(TEXT_W, 11.0, header_text, align="R")
        self.set_draw_color(*RGB_BLACK)
        self.set_line_width(0.6)
        self.line(MARGIN_L, 37.5, MARGIN_L + TEXT_W, 37.5)
        self.set_y(MARGIN_T)

    def footer(self) -> None:
        footer_prefix = _safe_text(
            self.meta.get("footer_prefix") or "GEMA · Logueo geotécnico · Documento preliminar"
        )
        line_y = PAGE_H - 39.0
        self.set_draw_color(*RGB_BLACK)
        self.set_line_width(0.5)
        self.line(MARGIN_L, line_y, MARGIN_L + TEXT_W, line_y)

        self.set_y(line_y + 4.0)
        self.set_doc_font(7.5, "", RGB_MUTED)
        self.set_x(MARGIN_L)
        self.cell(TEXT_W * 0.72, 11.0, footer_prefix, align="L")
        self.set_x(MARGIN_L + TEXT_W * 0.72)
        self.cell(TEXT_W * 0.28, 11.0, f"Página {self.page_no()} de {{nb}}", align="R")


def _wrap_cell_lines(
    pdf: _IndividualReportPDF,
    text: str,
    col_w: float,
    pad_x: float,
    font_pt: float,
    bold: bool,
    line_h: float,
) -> List[str]:
    pdf.set_doc_font(font_pt, "B" if bold else "")
    usable_w = max(8.0, col_w - 2.0 * pad_x)
    lines = pdf.multi_cell(usable_w, line_h, text, dry_run=True, output="LINES")
    return lines or [""]


def _draw_cell_box(
    pdf: _IndividualReportPDF,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    *,
    font_pt: float = 9.0,
    bold: bool = False,
    color: RGBTuple = RGB_INK,
    fill_rgb: Optional[RGBTuple] = None,
    border: bool = True,
    border_lw: float = 0.6,
    pad_x: float = 4.0,
    line_h: Optional[float] = None,
    align: str = "L",
) -> None:
    lh = line_h or (font_pt * 1.18)
    if fill_rgb is not None:
        pdf.set_fill_color(*fill_rgb)
        pdf.rect(x, y, w, h, style="F")
    if border:
        pdf.set_draw_color(*RGB_BLACK)
        pdf.set_line_width(border_lw)
        pdf.rect(x, y, w, h, style="D")

    if not text:
        return
    lines = _wrap_cell_lines(pdf, text, w, pad_x, font_pt, bold, lh)
    pdf.set_doc_font(font_pt, "B" if bold else "", color)
    text_block_h = len(lines) * lh
    start_y = y + max(1.0, (h - text_block_h) / 2.0)
    usable_w = max(8.0, w - 2.0 * pad_x)
    for idx, line in enumerate(lines):
        pdf.set_xy(x + pad_x, start_y + idx * lh)
        pdf.cell(usable_w, lh, line, align=align)


def _measure_row_height(
    pdf: _IndividualReportPDF,
    values: Sequence[str],
    widths: Sequence[float],
    *,
    font_pt: float,
    bold_cols: Sequence[bool],
    pad_x: float,
    pad_y: float,
    line_h: float,
) -> float:
    max_lines = 1
    for col_idx, val in enumerate(values):
        lines = _wrap_cell_lines(pdf, val, widths[col_idx], pad_x, font_pt, bold_cols[col_idx], line_h)
        if len(lines) > max_lines:
            max_lines = len(lines)
    return max_lines * line_h + 2.0 * pad_y


def _ensure_space(pdf: _IndividualReportPDF, needed_h: float) -> None:
    if pdf.get_y() + needed_h > MAX_Y:
        pdf.add_page()


def _add_cover_table(pdf: _IndividualReportPDF, meta: Dict[str, Any]) -> None:
    widths = _dxa_to_pt([1900, 5480, 1300, 1400])
    row_h = 21.0
    total_h = row_h * 4
    x0 = MARGIN_L
    y0 = pdf.get_y()

    # Columna 0: Logo (4 filas combinadas)
    pdf.set_draw_color(*RGB_BLACK)
    pdf.set_line_width(0.6)
    pdf.rect(x0, y0, widths[0], total_h, style="D")
    if LOGO_PATH.exists():
        logo_bytes = LOGO_PATH.read_bytes()
        logo_w = 79.2  # 1.10 in
        _, logo_h = _image_aspect_size(logo_bytes, logo_w)
        if logo_h > total_h - 8.0:
            logo_h = total_h - 8.0
            with Image.open(io.BytesIO(logo_bytes)) as im:
                logo_w = logo_h * (im.width / max(1, im.height))
        lx = x0 + (widths[0] - logo_w) / 2.0
        ly = y0 + (total_h - logo_h) / 2.0
        pdf.image(io.BytesIO(logo_bytes), x=lx, y=ly, w=logo_w, h=logo_h)

    # Columna 1: Título central (4 filas combinadas)
    x_mid = x0 + widths[0]
    pdf.rect(x_mid, y0, widths[1], total_h, style="D")

    title_doc = _safe_text(meta.get("titulo_documento") or "INFORME TÉCNICO INDIVIDUAL DE SONDAJE GEOTÉCNICO")
    title_hole = f"Sondaje {_safe_text(meta.get('codigo'))}"
    subtitle = _safe_text(meta.get("subtitulo_portada"))

    line_h0, line_h1, line_h2 = 10.5, 16.0, 11.5
    gap01, gap12 = 3.0, 3.0
    block_h = line_h0 + gap01 + line_h1 + gap12 + line_h2
    cur_y = y0 + (total_h - block_h) / 2.0

    pdf.set_doc_font(8.0, "", RGB_MUTED)
    pdf.set_xy(x_mid + 7.0, cur_y)
    pdf.cell(widths[1] - 14.0, line_h0, title_doc, align="C")

    cur_y += line_h0 + gap01
    pdf.set_doc_font(13.0, "B", RGB_NAVY)
    pdf.set_xy(x_mid + 7.0, cur_y)
    pdf.cell(widths[1] - 14.0, line_h1, title_hole, align="C")

    cur_y += line_h1 + gap12
    pdf.set_doc_font(9.0, "", RGB_INK)
    pdf.set_xy(x_mid + 7.0, cur_y)
    pdf.cell(widths[1] - 14.0, line_h2, subtitle, align="C")

    # Columnas 2 y 3: Control documental (4 filas)
    x_ctrl_k = x_mid + widths[1]
    x_ctrl_v = x_ctrl_k + widths[2]
    control_rows = (
        ("Versión", "01"),
        ("Código", _safe_text(meta.get("codigo"))),
        ("Estado", "Preliminar"),
        ("Fecha", _safe_text(meta.get("fecha_emision") or "—")),
    )
    for idx, (k, v) in enumerate(control_rows):
        ry = y0 + idx * row_h
        _draw_cell_box(
            pdf, x_ctrl_k, ry, widths[2], row_h, k,
            font_pt=8.0, bold=False, color=RGB_INK, fill_rgb=RGB_SLATE, pad_x=4.0,
        )
        _draw_cell_box(
            pdf, x_ctrl_v, ry, widths[3], row_h, v,
            font_pt=8.5, bold=False, color=RGB_INK, fill_rgb=None, pad_x=4.0,
        )

    pdf.set_y(y0 + total_h + 10.0)


def _add_section_bar(pdf: _IndividualReportPDF, title: str, *, min_follow_h: float = 65.0) -> None:
    bar_h = 19.5
    gap_after = 6.0
    _ensure_space(pdf, bar_h + gap_after + min_follow_h)
    w_left, w_right = _dxa_to_pt([6900, 3180])
    x0 = MARGIN_L
    y0 = pdf.get_y()
    _draw_cell_box(
        pdf, x0, y0, w_left, bar_h, title,
        font_pt=10.0, bold=True, color=RGB_WHITE, fill_rgb=RGB_NAVY, border=False, pad_x=7.0,
    )
    _draw_cell_box(
        pdf, x0 + w_left, y0, w_right, bar_h, "",
        font_pt=10.0, fill_rgb=RGB_SLATE, border=False,
    )
    pdf.set_y(y0 + bar_h + gap_after)


def _add_subheading(pdf: _IndividualReportPDF, text: str, *, min_follow_h: float = 55.0) -> None:
    h = 16.0
    _ensure_space(pdf, 5.0 + h + 3.0 + min_follow_h)
    pdf.set_y(pdf.get_y() + 5.0)
    pdf.set_doc_font(11.0, "B", RGB_INK)
    pdf.set_x(MARGIN_L)
    pdf.cell(TEXT_W, h, text, align="L")
    pdf.set_y(pdf.get_y() + h + 3.0)


def _measure_paragraph_height(pdf: _IndividualReportPDF, text: str, font_pt: float, line_h: float, italic: bool = False) -> float:
    pdf.set_doc_font(font_pt, "I" if italic else "")
    lines = pdf.multi_cell(TEXT_W, line_h, text, dry_run=True, output="LINES")
    return max(1, len(lines)) * line_h


def _add_body(pdf: _IndividualReportPDF, text: str, *, keep_with_next_h: float = 0.0) -> None:
    line_h = 13.0
    text_h = _measure_paragraph_height(pdf, text, 10.0, line_h)
    _ensure_space(pdf, 2.0 + text_h + 6.0 + keep_with_next_h)
    pdf.set_y(pdf.get_y() + 2.0)
    pdf.set_doc_font(10.0, "", RGB_INK)
    pdf.set_x(MARGIN_L)
    pdf.multi_cell(TEXT_W, line_h, text, align="L")
    pdf.set_y(pdf.get_y() + 6.0)


def _add_caption(pdf: _IndividualReportPDF, text: str) -> None:
    line_h = 9.5
    text_h = _measure_paragraph_height(pdf, text, 8.0, line_h, italic=True)
    _ensure_space(pdf, text_h + 6.0)
    pdf.set_doc_font(8.0, "I", RGB_MUTED)
    pdf.set_x(MARGIN_L)
    pdf.multi_cell(TEXT_W, line_h, text, align="L")
    pdf.set_y(pdf.get_y() + 6.0)


def _figure_block_height(png_bytes: bytes, caption: str, pdf: _IndividualReportPDF, width_pt: float) -> Tuple[float, float, float]:
    _, img_h = _image_aspect_size(png_bytes, width_pt)
    cap_h = _measure_paragraph_height(pdf, caption, 8.0, 9.5, italic=True)
    return 4.0 + img_h + 3.0 + cap_h + 6.0, width_pt, img_h


def _add_figure(pdf: _IndividualReportPDF, png_bytes: bytes, caption: str, width_inches: float = 6.9) -> None:
    width_pt = width_inches * 72.0
    total_h, img_w, img_h = _figure_block_height(png_bytes, caption, pdf, width_pt)
    _ensure_space(pdf, total_h)
    y0 = pdf.get_y() + 4.0
    x0 = MARGIN_L + (TEXT_W - img_w) / 2.0
    pdf.image(io.BytesIO(png_bytes), x=x0, y=y0, w=img_w, h=img_h)
    pdf.set_y(y0 + img_h + 3.0)
    _add_caption(pdf, caption)


def _add_ficha_grid(pdf: _IndividualReportPDF, rows_list: Sequence[Dict[str, str]]) -> None:
    pairs = [
        (rows_list[i], rows_list[i + 1] if i + 1 < len(rows_list) else None)
        for i in range(0, len(rows_list), 2)
    ]
    widths = _dxa_to_pt([2400, 2640, 2400, 2640])
    font_pt = 8.8
    pad_x, pad_y, line_h = 4.5, 4.0, 11.2
    bold_cols = [True, False, True, False]

    for left, right in pairs:
        vals = [
            _safe_text(left["identificacion"]) if left else "",
            _safe_text(left["dato"]) if left else "",
            _safe_text(right["identificacion"]) if right else "",
            _safe_text(right["dato"]) if right else "",
        ]
        row_h = max(21.0, _measure_row_height(
            pdf, vals, widths, font_pt=font_pt, bold_cols=bold_cols, pad_x=pad_x, pad_y=pad_y, line_h=line_h,
        ))
        _ensure_space(pdf, row_h)
        y = pdf.get_y()
        x = MARGIN_L
        for c_idx, val in enumerate(vals):
            is_key = c_idx in (0, 2)
            _draw_cell_box(
                pdf, x, y, widths[c_idx], row_h, val,
                font_pt=font_pt,
                bold=is_key,
                color=RGB_INK,
                fill_rgb=RGB_SLATE if is_key else None,
                pad_x=pad_x,
                line_h=line_h,
            )
            x += widths[c_idx]
        pdf.set_y(y + row_h)
    pdf.set_y(pdf.get_y() + 8.0)


def _add_data_table(
    pdf: _IndividualReportPDF,
    headers: Sequence[str],
    rows: Sequence[Sequence[Any]],
    widths_dxa: Sequence[int],
    *,
    font_pt: float = 9.0,
) -> None:
    widths = _dxa_to_pt(widths_dxa)
    pad_x, pad_y = 4.5, 4.0
    line_h = font_pt * 1.22
    hdr_strs = [_safe_text(h) for h in headers]
    hdr_h = max(21.0, _measure_row_height(
        pdf, hdr_strs, widths,
        font_pt=font_pt, bold_cols=[True] * len(headers), pad_x=pad_x, pad_y=pad_y, line_h=line_h,
    ))

    def _draw_header() -> None:
        y = pdf.get_y()
        x = MARGIN_L
        for idx, title in enumerate(hdr_strs):
            _draw_cell_box(
                pdf, x, y, widths[idx], hdr_h, title,
                font_pt=font_pt, bold=True, color=RGB_INK, fill_rgb=RGB_SLATE, pad_x=pad_x, line_h=line_h,
            )
            x += widths[idx]
        pdf.set_y(y + hdr_h)

    first_row_h = 20.0
    if rows:
        first_strs = [_safe_text(v) for v in rows[0]]
        first_row_h = max(20.0, _measure_row_height(
            pdf, first_strs, widths,
            font_pt=font_pt, bold_cols=[False] * len(headers), pad_x=pad_x, pad_y=pad_y, line_h=line_h,
        ))
    _ensure_space(pdf, hdr_h + first_row_h)
    _draw_header()

    for row_vals in rows:
        vals = [_safe_text(v) for v in row_vals]
        row_h = max(20.0, _measure_row_height(
            pdf, vals, widths,
            font_pt=font_pt, bold_cols=[False] * len(headers), pad_x=pad_x, pad_y=pad_y, line_h=line_h,
        ))
        if pdf.get_y() + row_h > MAX_Y:
            pdf.add_page()
            _draw_header()
        y = pdf.get_y()
        x = MARGIN_L
        for c_idx, val in enumerate(vals):
            _draw_cell_box(
                pdf, x, y, widths[c_idx], row_h, val,
                font_pt=font_pt, bold=False, color=RGB_INK, fill_rgb=None, pad_x=pad_x, line_h=line_h,
            )
            x += widths[c_idx]
        pdf.set_y(y + row_h)

    pdf.set_y(pdf.get_y() + 8.0)


def _add_signatures(pdf: _IndividualReportPDF) -> None:
    block_h = 74.0
    _ensure_space(pdf, block_h)
    y0 = pdf.get_y() + 8.0
    col_w = TEXT_W / 2.0
    specs = (
        ("Elaborado por", "Responsable de logueo geotécnico"),
        ("Revisado por", "Supervisión geomecánica"),
    )
    for idx, (top_label, role_label) in enumerate(specs):
        cx = MARGIN_L + idx * col_w
        pdf.set_doc_font(9.0, "B", RGB_NAVY)
        pdf.set_xy(cx, y0)
        pdf.cell(col_w, 12.0, top_label, align="C")

        line_y = y0 + 38.0
        pdf.set_draw_color(*RGB_BLACK)
        pdf.set_line_width(0.6)
        pdf.line(cx + 8.0, line_y, cx + col_w - 8.0, line_y)

        pdf.set_doc_font(7.5, "", RGB_MUTED)
        pdf.set_xy(cx, line_y + 4.0)
        pdf.cell(col_w, 10.0, "Firma", align="C")

        pdf.set_doc_font(9.0, "", RGB_INK)
        pdf.set_xy(cx, line_y + 16.0)
        pdf.cell(col_w, 12.0, role_label, align="C")

    pdf.set_y(y0 + block_h - 8.0)


def _even_widths(cols: int) -> List[int]:
    base = TEXT_WIDTH_DXA // cols
    rem = TEXT_WIDTH_DXA - base * cols
    return [base + (1 if i < rem else 0) for i in range(cols)]


def build_individual_pdf_bytes(report_data: Dict[str, Any], figures: Dict[str, bytes]) -> bytes:
    """Genera el PDF técnico individual directamente en Python replicando la plantilla Fiel_v9."""
    meta = report_data["meta"]
    pdf = _IndividualReportPDF(meta)
    pdf.add_page()

    _add_cover_table(pdf, meta)

    # 1. DATOS GENERALES DEL SONDAJE
    _add_section_bar(pdf, "1.  DATOS GENERALES DEL SONDAJE", min_follow_h=105.0)
    sec01 = report_data["sec01"]
    ficha_rows = sec01.get("ficha_rows") or sec01.get("rows") or []
    _add_ficha_grid(pdf, ficha_rows)

    # 2. REGISTROS ESTRUCTURALES
    _add_section_bar(pdf, "2.  REGISTROS ESTRUCTURALES", min_follow_h=95.0)
    sec02 = report_data["sec02"]
    k2 = sec02["kpis"]
    _add_data_table(
        pdf,
        ["Corridas LGG", "Registros LG EST", "Tipos informados", "Dip y azimut en rango"],
        [[k2["corridas_lgg"], k2["registros_est"], k2["tipos_informados"], k2["dip_azimuth_rango"]]],
        _even_widths(4),
    )
    _add_data_table(
        pdf,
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
    _add_body(pdf, sec02["resumen_texto"])

    # 3. CARACTERIZACIÓN DE DISCONTINUIDADES
    sec03 = report_data["sec03"]
    fig2_total_h, _, _ = _figure_block_height(figures["fig2"], sec03["fig2_caption"], pdf, 6.9 * 72.0)
    orient_h = _measure_paragraph_height(pdf, sec03["orientacion_texto"], 10.0, 13.0) + 8.0
    _add_section_bar(pdf, "3.  CARACTERIZACIÓN DE DISCONTINUIDADES", min_follow_h=24.0 + orient_h + fig2_total_h)
    _add_subheading(pdf, "3.1 Orientación registrada", min_follow_h=orient_h + fig2_total_h)
    _add_body(pdf, sec03["orientacion_texto"], keep_with_next_h=fig2_total_h)
    _add_figure(pdf, figures["fig2"], sec03["fig2_caption"])

    # 4. LOGUEO GEOLÓGICO Y GEOTÉCNICO
    sec04 = report_data["sec04"]
    k4 = sec04["kpis"]
    _add_section_bar(pdf, "4.  LOGUEO GEOLÓGICO Y GEOTÉCNICO", min_follow_h=115.0)
    _add_data_table(
        pdf,
        ["Longitud logueada", "Recuperación ponderada", "RQD ponderado", "Roca fracturada"],
        [[k4["longitud_logueada"], k4["recuperacion_ponderada"], k4["rqd_ponderado"], k4["roca_fracturada"]]],
        _even_widths(4),
    )
    _add_figure(pdf, figures["fig3"], sec04["fig3_caption"])

    _add_subheading(pdf, "4.1 Litología principal y resistencia de campo", min_follow_h=55.0)
    _add_data_table(
        pdf,
        ["LITO 1", "Longitud (m)", "Resistencia ISRM", "Longitud (m)"],
        [[r["lito"], r["lito_m"], r["resistencia"], r["res_m"]] for r in sec04["lito_res_paired_rows"]],
        [2100, 2240, 3480, 2260],
    )
    _add_body(pdf, sec04["dom_texto"])
    _add_caption(pdf, sec04["formulas_caption"])

    # 5. CLASIFICACIÓN GEOMECÁNICA
    sec05 = report_data["sec05"]
    fig4_total_h, _, _ = _figure_block_height(figures["fig4"], sec05["fig4_caption"], pdf, 5.85 * 72.0)
    _add_section_bar(pdf, "5.  CLASIFICACIÓN GEOMECÁNICA", min_follow_h=75.0 + fig4_total_h)
    _add_data_table(
        pdf,
        ["Clasificación", "Rango registrado", "Promedio ponderado"],
        [[r["clasificacion"], r["rango"], r["promedio"]] for r in sec05["summary_rows"]],
        _even_widths(3),
    )
    _add_figure(pdf, figures["fig4"], sec05["fig4_caption"], width_inches=5.85)

    _add_subheading(pdf, "5.1 Calidad del macizo rocoso", min_follow_h=85.0)
    _add_data_table(
        pdf,
        ["Calidad", "RMR 1976 (m)", "RMR 1989 (m)"],
        [[r["calidad"], r["rmr76_str"], r["rmr89_str"]] for r in sec05["quality_rows"]],
        _even_widths(3),
    )
    _add_signatures(pdf)

    return bytes(pdf.output())
