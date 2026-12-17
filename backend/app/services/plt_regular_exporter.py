"""
plt_regular_exporter.py — Exportador oficial de Ensayos PLT Regulares usando plantilla Excel.

Genera archivos `.xlsx` estandarizados a partir de `backend/templates/plt_regular_template.xlsx`
(rango A1:AJ2, hoja `PLT_R`), preservando:
- Encabezados, anchos, congelado A2, zoom 130%, bordes y formatos decimales originales.
- Fórmulas de Excel iguales al archivo histórico: AD (=AC*AB), AG (SUELO/R0..R6) y AI (=C&"-"&D).
- Proyectos Ferrobamba (FBB), Chalcobamba (CHB) y Charcas (CHA); con filtro "Todos" genera 1 libro
  `GT_PLT_REGULAR.xlsx` con hojas separadas (`PLT_R_FBB`, `PLT_R_CHB`, `PLT_R_CHA` en ese orden),
  omitiendo hojas sin datos y ubicando ensayos sin proyecto en `PLT_R_FBB` con columna Proyecto vacía.
"""
from __future__ import annotations

from copy import copy
from datetime import date, datetime
import io
import os
import re
from typing import Any, Dict, Iterable, List, Optional, Tuple

import openpyxl
from openpyxl.cell.cell import Cell
from openpyxl.formatting.formatting import ConditionalFormattingList


BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEMPLATE_PATH = os.path.join(BASE_DIR, "templates", "plt_regular_template.xlsx")

_PROJECT_ORDER: Tuple[str, ...] = ("FBB", "CHB", "CHA")

_PROJECT_SPECS: Dict[str, Dict[str, str]] = {
    "FBB": {
        "prefix": "FBB",
        "project_name": "Ferrobamba",
        "sheet_multi": "PLT_R_FBB",
        "filename": "GT_FBB_PLT_REGULAR.xlsx",
    },
    "CHB": {
        "prefix": "CHB",
        "project_name": "Chalcobamba",
        "sheet_multi": "PLT_R_CHB",
        "filename": "GT_CHB_PLT_REGULAR.xlsx",
    },
    "CHA": {
        "prefix": "CHA",
        "project_name": "Charcas",
        "sheet_multi": "PLT_R_CHA",
        "filename": "GT_CHA_PLT_REGULAR.xlsx",
    },
}


def _to_mapping(item: Any) -> Dict[str, Any]:
    if isinstance(item, dict):
        return item
    if hasattr(item, "model_dump"):
        return item.model_dump()
    if hasattr(item, "dict"):
        return item.dict()
    return vars(item)


def _norm_project_code(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    s = str(raw).strip().lower()
    if not s:
        return None
    if "chalco" in s or s in ("chb", "cbb", "chalcobamba"):
        return "CHB"
    if "charca" in s or s in ("cha", "charcas"):
        return "CHA"
    if "ferro" in s or "fase" in s or s in ("fbb", "ferrobamba"):
        return "FBB"
    return None


def resolve_plt_regular_export_project(row: Dict[str, Any]) -> Tuple[str, Optional[str]]:
    """
    Resuelve a qué hoja/proyecto pertenece un ensayo PLT Regular:
    - Ferrobamba -> ("FBB", "Ferrobamba")
    - Chalcobamba -> ("CHB", "Chalcobamba")
    - Charcas -> ("CHA", "Charcas")
    - Sin proyecto detectable -> ("FBB", None) (va en hoja FBB con col. Proyecto vacía)
    """
    code = _norm_project_code(row.get("proyecto"))
    if code in _PROJECT_SPECS:
        return code, _PROJECT_SPECS[code]["project_name"]
    return "FBB", None


def _pick(row: Dict[str, Any], *keys: str) -> Any:
    for k in keys:
        if k in row and row[k] is not None:
            return row[k]
    return None


def _to_num(val: Any) -> Optional[float]:
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return float(val) if val == val else None
    s = str(val).strip()
    if not s or s.lower() in ("none", "null", "nan", "-"):
        return None
    try:
        return float(s.replace(",", "."))
    except ValueError:
        return None


def _to_int_or_str(val: Any) -> Any:
    if val is None or str(val).strip() == "":
        return None
    if isinstance(val, int) and not isinstance(val, bool):
        return val
    s = str(val).strip()
    if s.lstrip("-").isdigit():
        return int(s)
    n = _to_num(s)
    if n is not None and n.is_integer():
        return int(n)
    return s


def _to_campana(val: Any) -> Any:
    if val is None or str(val).strip() == "":
        return None
    s = str(val).strip()
    m = re.search(r"(20\d{2}|19\d{2})", s)
    if m:
        return int(m.group(1))
    if s.isdigit():
        return int(s)
    return s


def _to_date(val: Any) -> Any:
    if val is None or val == "":
        return None
    if isinstance(val, datetime):
        return val.date()
    if isinstance(val, date):
        return val
    s = str(val).strip()
    if not s:
        return None
    for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%d/%m/%Y", "%d-%m-%Y"):
        try:
            return datetime.strptime(s[:19], fmt).date()
        except ValueError:
            continue
    try:
        return date.fromisoformat(s[:10])
    except ValueError:
        return s


def _clean_text(val: Any) -> Optional[str]:
    if val is None:
        return None
    s = str(val).strip()
    return s if s else None


def _norm_ok_error(val: Any) -> Optional[str]:
    s = _clean_text(val)
    if not s:
        return None
    up = s.upper()
    if up in ("OK", "SI", "SÍ", "TRUE", "1"):
        return "OK"
    if up in ("ERROR", "CORTO", "NO", "FALSE", "0"):
        return "Error"
    return s


def _resolve_verif_corrida(
    row: Dict[str, Any],
    c_desde: Optional[float],
    c_hasta: Optional[float],
    from_m: Optional[float],
    to_m: Optional[float],
) -> Optional[str]:
    explicit = _norm_ok_error(_pick(row, "verif_corrida"))
    if explicit:
        return explicit
    if None not in (c_desde, c_hasta, from_m, to_m):
        ok = (c_desde <= from_m + 1e-4) and (from_m <= to_m + 1e-4) and (to_m <= c_hasta + 1e-4)
        return "OK" if ok else "Error"
    return None


def _sanitized_suffix(text: Optional[str]) -> str:
    if not text:
        return ""
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", text.strip().upper()).strip("_")
    return f"_{cleaned}" if cleaned else ""


def _capture_row2_styles(ws) -> List[Any]:
    return [copy(ws.cell(2, col_idx)._style) for col_idx in range(1, 37)]


def _apply_cf_and_filter(
    ws,
    last_row: int,
    orig_cfs: List[Tuple[str, List[Any]]],
) -> None:
    ws.auto_filter.ref = f"A1:AJ{last_row}"
    ws.conditional_formatting = ConditionalFormattingList()
    for orig_sq, rules in orig_cfs:
        if "AG" in orig_sq:
            new_sq = f"AG2:AG{last_row}"
        elif "J" in orig_sq:
            new_sq = f"J2:J{last_row}"
        elif "W" in orig_sq:
            new_sq = f"W2:W{last_row}"
        else:
            continue
        for rule in rules:
            ws.conditional_formatting.add(new_sq, copy(rule))


def _clone_sheet_from_template(wb: openpyxl.Workbook, template_ws, new_title: str) -> Any:
    ws = wb.copy_worksheet(template_ws)
    ws.title = new_title
    ws.freeze_panes = template_ws.freeze_panes
    if template_ws.views.sheetView and ws.views.sheetView:
        ws.views.sheetView[0].zoomScale = template_ws.views.sheetView[0].zoomScale
        ws.views.sheetView[0].zoomScaleNormal = template_ws.views.sheetView[0].zoomScaleNormal
    ws.row_dimensions[1].height = template_ws.row_dimensions[1].height
    ws.row_dimensions[2].height = template_ws.row_dimensions[2].height
    for c_idx in range(1, 37):
        col_let = openpyxl.utils.get_column_letter(c_idx)
        ws.column_dimensions[col_let].width = template_ws.column_dimensions[col_let].width
    return ws


def _populate_sheet(
    ws,
    rows: List[Tuple[Dict[str, Any], Optional[str]]],
    row2_styles: List[Any],
    row_height: Optional[float],
    orig_cfs: List[Tuple[str, List[Any]]],
) -> None:
    if not rows:
        _apply_cf_and_filter(ws, 2, orig_cfs)
        return

    for offset, (row_dict, proyecto_col_val) in enumerate(rows):
        r = 2 + offset
        if row_height:
            ws.row_dimensions[r].height = row_height

        taladro = _clean_text(_pick(row_dict, "taladro", "codigo_sondaje"))
        nro_muestra = _clean_text(_pick(row_dict, "nro_muestra"))
        c_desde = _to_num(_pick(row_dict, "corrida_desde"))
        c_hasta = _to_num(_pick(row_dict, "corrida_hasta"))
        from_m = _to_num(_pick(row_dict, "from_m"))
        to_m = _to_num(_pick(row_dict, "to_m"))

        long_corr = _to_num(_pick(row_dict, "long_corrida_m", "long_de_corrida_m"))
        if long_corr is None and c_desde is not None and c_hasta is not None:
            long_corr = round(c_hasta - c_desde, 2)

        long_muestra = _to_num(_pick(row_dict, "long_muestra_mm", "long_de_muestra_mm"))
        if long_muestra is None and from_m is not None and to_m is not None:
            long_muestra = round((to_m - from_m) * 1000.0, 1)

        d_mm = _to_num(_pick(row_dict, "d_mm"))
        verif_corrida = _resolve_verif_corrida(row_dict, c_desde, c_hasta, from_m, to_m)

        verif_long = _norm_ok_error(_pick(row_dict, "verif_de_longitud", "val_long"))
        if not verif_long and long_muestra is not None and d_mm is not None and d_mm > 0:
            verif_long = "OK" if long_muestra + 1e-6 >= d_mm else "Error"

        is_mpa = _to_num(_pick(row_dict, "is_mpa"))
        fact_corr = _to_num(_pick(row_dict, "fact_corr"))
        is_50 = _to_num(_pick(row_dict, "is_50", "is_50_mpa"))
        factor_k = _to_num(_pick(row_dict, "factor_k"))
        ucs = _to_num(_pick(row_dict, "ucs"))

        # Fórmulas iguales al Excel original GT_ENSAYO_REGULAR (8).xlsx: AD, AG, AI
        val_is50: Any = f"=AC{r}*AB{r}" if (is_mpa is not None and fact_corr is not None) else is_50
        val_isrm: Any = (
            f'=IF(AF{r}="","",IF(AF{r}<=0.25,"SUELO",IF(AF{r}<=1,"R0",IF(AF{r}<=5,"R1",'
            f'IF(AF{r}<=25,"R2",IF(AF{r}<=50,"R3",IF(AF{r}<=100,"R4",IF(AF{r}<=250,"R5","R6"))))))))'
            if ucs is not None
            else _clean_text(_pick(row_dict, "resistencia_isrm", "isrm_indice_r"))
        )
        val_codigo: Any = (
            f'=C{r}&"-"&D{r}'
            if (taladro and nro_muestra)
            else _clean_text(_pick(row_dict, "codigo_muestra"))
        )

        row_values = [
            _to_campana(_pick(row_dict, "campana")),
            _to_date(_pick(row_dict, "fecha")),
            taladro,
            nro_muestra,
            _to_int_or_str(_pick(row_dict, "nro_caja")),
            c_desde,
            c_hasta,
            from_m,
            to_m,
            verif_corrida,
            long_corr,
            _to_num(_pick(row_dict, "este_m")),
            _to_num(_pick(row_dict, "norte_m")),
            _to_num(_pick(row_dict, "elevacion_msnm")),
            long_muestra,
            _clean_text(_pick(row_dict, "tipo_ensayo", "tipo_de_ensayo")),
            _clean_text(_pick(row_dict, "diametro", "diametro_taladro_nominacion")),
            _clean_text(_pick(row_dict, "litologia_1")),
            _clean_text(_pick(row_dict, "litologia_2")),
            _clean_text(_pick(row_dict, "litologia_3")),
            _clean_text(_pick(row_dict, "tipo_litologico")),
            d_mm,
            verif_long,
            _to_num(_pick(row_dict, "p_kn", "p_instr_kn")),
            _clean_text(_pick(row_dict, "tipo_fractura", "tipo_rotura_code")),
            _clean_text(_pick(row_dict, "direccion_rotura", "direccion_rotura_code")),
            _clean_text(_pick(row_dict, "ejecutado_por", "ejecutadoPor")),
            is_mpa,
            fact_corr,
            val_is50,
            factor_k,
            ucs,
            val_isrm,
            _clean_text(_pick(row_dict, "observaciones")),
            val_codigo,
            proyecto_col_val,
        ]

        for col_idx, val in enumerate(row_values, start=1):
            cell: Cell = ws.cell(row=r, column=col_idx, value=val)
            cell._style = row2_styles[col_idx - 1]

    _apply_cf_and_filter(ws, 1 + len(rows), orig_cfs)


def export_plt_regulares_to_excel(
    rows: Iterable[Any],
    *,
    proyecto_filtro: Optional[str] = None,
    taladro_filtro: Optional[str] = None,
) -> Tuple[io.BytesIO, str]:
    """
    Genera el libro `.xlsx` oficial usando `plt_regular_template.xlsx`.
    Retorna `(BytesIO, filename)`.
    """
    if not os.path.exists(TEMPLATE_PATH):
        raise FileNotFoundError(f"Plantilla PLT regular no encontrada en: {TEMPLATE_PATH}")

    wb = openpyxl.load_workbook(TEMPLATE_PATH)
    base_ws = wb["PLT_R"]
    row2_styles = _capture_row2_styles(base_ws)
    row_height = base_ws.row_dimensions[2].height
    orig_cfs = [(str(cf.sqref), list(cf.rules)) for cf in base_ws.conditional_formatting]

    row_dicts = [_to_mapping(r) for r in rows]
    explicit_code = _norm_project_code(proyecto_filtro)
    taladro_sfx = _sanitized_suffix(taladro_filtro)

    # Si es exportación puntual de un taladro sin proyecto filtro pero todas las filas
    # comparten un único proyecto explícito, emitimos el libro directo de ese proyecto.
    effective_mode = explicit_code
    if not effective_mode and taladro_filtro and row_dicts:
        resolved = {resolve_plt_regular_export_project(rd)[1] for rd in row_dicts}
        if resolved == {"Ferrobamba"}:
            effective_mode = "FBB"
        elif resolved == {"Chalcobamba"}:
            effective_mode = "CHB"
        elif resolved == {"Charcas"}:
            effective_mode = "CHA"

    if effective_mode in _PROJECT_SPECS:
        spec = _PROJECT_SPECS[effective_mode]
        sheet_rows: List[Tuple[Dict[str, Any], Optional[str]]] = []
        for rd in row_dicts:
            bucket, col_proj = resolve_plt_regular_export_project(rd)
            if bucket == effective_mode:
                sheet_rows.append((rd, col_proj))
            elif col_proj is None and taladro_filtro:
                sheet_rows.append((rd, spec["project_name"]))
        _populate_sheet(base_ws, sheet_rows, row2_styles, row_height, orig_cfs)
        filename = (
            f"GT_{spec['prefix']}_PLT_REGULAR{taladro_sfx}.xlsx"
            if taladro_sfx
            else spec["filename"]
        )
    else:
        buckets: Dict[str, List[Tuple[Dict[str, Any], Optional[str]]]] = {
            code: [] for code in _PROJECT_ORDER
        }
        for rd in row_dicts:
            bucket, col_proj = resolve_plt_regular_export_project(rd)
            buckets[bucket].append((rd, col_proj))

        non_empty_codes = [code for code in _PROJECT_ORDER if buckets[code]]
        if not non_empty_codes:
            base_ws.title = _PROJECT_SPECS["FBB"]["sheet_multi"]
            _populate_sheet(base_ws, [], row2_styles, row_height, orig_cfs)
        else:
            first_code = non_empty_codes[0]
            # Clonar hojas extra desde la plantilla limpia antes de poblar base_ws
            extra_sheets = [
                (code, _clone_sheet_from_template(wb, base_ws, _PROJECT_SPECS[code]["sheet_multi"]))
                for code in non_empty_codes[1:]
            ]
            base_ws.title = _PROJECT_SPECS[first_code]["sheet_multi"]
            _populate_sheet(base_ws, buckets[first_code], row2_styles, row_height, orig_cfs)
            for code, ws_extra in extra_sheets:
                _populate_sheet(ws_extra, buckets[code], row2_styles, row_height, orig_cfs)

        filename = f"GT_PLT_REGULAR{taladro_sfx}.xlsx" if taladro_sfx else "GT_PLT_REGULAR.xlsx"

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf, filename
