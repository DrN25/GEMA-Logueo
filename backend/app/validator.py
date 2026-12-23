from app.services.audit_artifact_store import new_sequence, write_json_atomic
from contextlib import ExitStack
from app.core.adapters.excel.stream_reader import open_read_workbook
"""
app.validator
Orquestador central del pipeline de validación y auditoría geomecánica DDH y PLT.
Arquitectura Limpia desacoplada: delega I/O a app.core.adapters.excel y lógica de negocio a app.core.engine.rules.
"""

import os
import math
import openpyxl
from collections import defaultdict
from typing import List, Dict, Any, Optional

from app.core.engine.rules.common import safe_float, safe_int, safe_str  # safe_* re-exported for app.routers.auditoria

from app.core.adapters.excel import (
    LGG_PATTERNS, EST_PATTERNS,
    get_sheet_safe, find_header_row_and_mapping,
    FaltantesCollector, find_rmr_sheet_name,
    read_lgg_sheet, read_est_sheet, read_rmr_sheet, read_collar_sheet, read_survey_sheet
)


def validate_lgg_sheet_data(
    ws_lgg,
    is_2026: bool,
    resumen_celdas: dict,
    incidencias: list,
    l_counters: dict,
    collector: Optional[FaltantesCollector] = None,
    filas_por_campana: Optional[dict] = None,
    filas_por_geotecnico: Optional[dict] = None,
    max_lgg: Optional[dict] = None,
    default_proyecto: str = "",
    custom_map: Optional[dict] = None,
    header_row_idx: Optional[int] = None,
):
    """Escanea la hoja LGG mediante el adaptador Excel y evalúa las reglas SSOT (02_01)."""
    from app.validation.adapters.excel_adapter import evaluate_excel_lgg_runs

    total_lgg_filas, lgg_runs, lgg_runs_by_taladro, max_lgg, l_map = read_lgg_sheet(
        ws_lgg, is_2026, resumen_celdas, collector=collector,
        filas_por_campana=filas_por_campana, filas_por_geotecnico=filas_por_geotecnico, max_lgg=max_lgg,
        custom_map=custom_map, header_row_idx=header_row_idx,
    )

    ssot_incidencias, rows_with_alert = evaluate_excel_lgg_runs(
        lgg_runs_by_taladro, l_map=l_map, default_proyecto=default_proyecto
    )

    for back in ssot_incidencias:
        incidencias.append(back)
        sev_val = back.get("tipo_incidencia")
        celda_padre = back.get("celda_padre", "")
        if sev_val == "VACIO":
            l_counters["total_vacios"] += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["vacios"] += 1
        elif sev_val == "SIN_INFORMACION":
            l_counters["total_sin_informacion"] += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre].setdefault("sin_informacion", 0)
                resumen_celdas[celda_padre]["sin_informacion"] += 1
        elif sev_val == "ADVERTENCIA":
            l_counters["total_advertencias"] += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["advertencias"] += 1
        elif sev_val == "ALERTA":
            l_counters["total_alertas"] += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["alertas"] += 1

    l_counters["total_ok"] += max(0, total_lgg_filas - len(rows_with_alert))

    unique_lgg_runs = new_sequence()
    for run in lgg_runs:
        r = run["_fila_excel"]
        has_err = r in rows_with_alert
        de_val = run.get("de")
        a_val = run.get("a")
        c_num = run.get("corrida")
        unique_lgg_runs.append({
            "fila_excel": r,
            "taladro": run.get("taladro"),
            "de": de_val,
            "a": a_val,
            "corrida": f"{de_val:.2f} - {a_val:.2f}" if (de_val is not None and a_val is not None) else f"C{c_num}",
            "longitud": round(a_val - de_val, 2) if (de_val is not None and a_val is not None) else 0.0,
            "rec_m": run.get("rec_m"),
            "rqd_m": run.get("rqd_m"),
            "lito1": run.get("lito1"),
            "lito2": run.get("lito2"),
            "lito3": run.get("lito3"),
            "resistencia": run.get("resistencia"),
            "estado": "NO CONFORME" if has_err else "CONFORME"
        })

    return total_lgg_filas, lgg_runs, lgg_runs_by_taladro, max_lgg, unique_lgg_runs


def validate_est_sheet_data(
    ws_est,
    is_2026: bool,
    lgg_runs: list,
    lgg_runs_by_taladro: dict,
    max_lgg: dict,
    resumen_celdas: dict,
    incidencias: list,
    e_counters: dict,
    collector: Optional[FaltantesCollector] = None,
    max_est: Optional[dict] = None,
    default_proyecto: str = "",
    est_by_taladro_out: Optional[dict] = None,
    custom_map: Optional[dict] = None,
    header_row_idx: Optional[int] = None,
):
    """
    Escanea la hoja Estructural mediante el adaptador Excel y evalúa las reglas SSOT (03_01).
    """
    from app.validation.adapters.excel_adapter import evaluate_excel_est_structures

    total_est_filas, est_structures, est_by_taladro, max_est, e_map = read_est_sheet(
        ws_est, is_2026, resumen_celdas, collector=collector, max_est=max_est,
        custom_map=custom_map, header_row_idx=header_row_idx,
    )
    if est_by_taladro_out is not None:
        est_by_taladro_out.update(est_by_taladro)

    ssot_incidencias, rows_with_alert = evaluate_excel_est_structures(
        est_by_taladro, lgg_runs_by_taladro, default_proyecto=default_proyecto
    )

    for back in ssot_incidencias:
        incidencias.append(back)
        sev_val = back.get("tipo_incidencia")
        celda_padre = back.get("celda_padre", "")
        if sev_val == "VACIO":
            e_counters["total_vacios"] += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["vacios"] += 1
        elif sev_val == "SIN_INFORMACION":
            e_counters["total_sin_informacion"] += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre].setdefault("sin_informacion", 0)
                resumen_celdas[celda_padre]["sin_informacion"] += 1
        elif sev_val == "ADVERTENCIA":
            e_counters["total_advertencias"] += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["advertencias"] += 1
        elif sev_val == "ALERTA":
            e_counters["total_alertas"] += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["alertas"] += 1

    e_counters["total_ok"] += max(0, total_est_filas - len(rows_with_alert))

    unique_est_structures = new_sequence()
    for s in est_structures:
        r = s["_fila_excel"]
        has_err = r in rows_with_alert
        est_de = s.get("de")
        est_a = s.get("a")
        unique_est_structures.append({
            "fila_excel": r,
            "taladro": s.get("taladro"),
            "de": est_de,
            "a": est_a,
            "profundidad": s.get("profundidad"),
            "corrida": f"{est_de:.2f} - {est_a:.2f}" if (est_de is not None and est_a is not None) else (f"C{s.get('corrida')}" if s.get("corrida") else "N/A"),
            "tipo_est": s.get("tipo_estructura"),
            "alfa": s.get("alfa"),
            "beta": s.get("beta"),
            "dip": s.get("dip") if not is_2026 else None,
            "azimuth": s.get("azimuth") if not is_2026 else None,
            "abertura": s.get("abertura"),
            "espesor": s.get("espesor"),
            "relleno": s.get("relleno1"),
            "dureza_pared": s.get("dureza_pared"),
            "lito1": s.get("lito1"),
            "lito2": s.get("lito2") if not is_2026 else None,
            "lito3": s.get("lito3") if not is_2026 else None,
            "estado": "NO CONFORME" if has_err else "CONFORME"
        })

    return total_est_filas, unique_est_structures, max_est


def validate_rmr_sheet_data(
    ws_rmr,
    lgg_runs: list,
    resumen_celdas: dict,
    incidencias: list,
    r_counters: dict,
    custom_map: Optional[dict] = None,
    header_row_idx: Optional[int] = None,
    collector: Optional[FaltantesCollector] = None,
    rmr_by_taladro_out: Optional[dict] = None,
    lgg_runs_by_taladro: Optional[dict] = None,
) -> int:
    """
    Escanea la hoja Validación_RMR mediante el adaptador Excel y evalúa las reglas SSOT (04_01).
    """
    from app.validation.adapters.excel_adapter import evaluate_excel_rmr_rows

    total_rmr_filas, all_rmr_runs, rmr_by_taladro, rmr_map, dry_thresh, nf_thresh = read_rmr_sheet(
        ws_rmr, resumen_celdas=resumen_celdas, collector=collector, custom_map=custom_map, header_row_idx=header_row_idx
    )
    if rmr_by_taladro_out is not None:
        rmr_by_taladro_out.update(rmr_by_taladro)
    if total_rmr_filas == 0:
        return 0

    ssot_incidencias, rows_with_alert = evaluate_excel_rmr_rows(
        rmr_by_taladro,
        lgg_runs,
        lgg_runs_by_taladro=lgg_runs_by_taladro,
        dry_threshold=dry_thresh,
        nf_threshold=nf_thresh,
    )

    for back in ssot_incidencias:
        incidencias.append(back)
        sev_val = back.get("tipo_incidencia")
        celda_padre = back.get("celda_padre", "")
        if sev_val == "VACIO":
            r_counters["total_vacios"] += 1
            if isinstance(resumen_celdas, dict) and celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["vacios"] += 1
        elif sev_val == "SIN_INFORMACION":
            r_counters["total_sin_informacion"] += 1
            if isinstance(resumen_celdas, dict) and celda_padre in resumen_celdas:
                resumen_celdas[celda_padre].setdefault("sin_informacion", 0)
                resumen_celdas[celda_padre]["sin_informacion"] += 1
        elif sev_val == "ADVERTENCIA":
            r_counters["total_advertencias"] += 1
            if isinstance(resumen_celdas, dict) and celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["advertencias"] += 1
        elif sev_val == "ALERTA":
            r_counters["total_alertas"] += 1
            if isinstance(resumen_celdas, dict) and celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["alertas"] += 1

    r_counters["total_ok"] += max(0, total_rmr_filas - len(rows_with_alert))
    return total_rmr_filas


def validate_logueo_bulk_sheets(file_path: str, lgg_sheet: str, est_sheet: str, output_json_path: str, formato: str = "auto"):
    """Función de compatibilidad unificada que delega la ejecución de archivo único al motor V2."""
    file_paths = {"lgg_est": file_path}
    config = {
        "formato": formato,
        "lgg": {"sheet": lgg_sheet},
        "est": {"sheet": est_sheet}
    }
    return validate_revision_bulk_v2(file_paths, config, output_json_path)


def validate_revision_bulk_v2(file_paths: dict, config: dict, output_json_path: str):
    """Read worksheets lazily and close every archive, including on validation failure."""
    with ExitStack() as stack:
        wb_main = open_read_workbook(stack, file_paths["lgg_est"])
        wb_col = open_read_workbook(stack, file_paths["collar"]) if file_paths.get("collar") else None
        wb_sur = open_read_workbook(stack, file_paths["survey"]) if file_paths.get("survey") else None
        return _validate_revision_workbooks(wb_main, wb_col, wb_sur, config, output_json_path)


def _validate_revision_workbooks(wb_main, wb_col, wb_sur, config, output_json_path):
    """
    Versión 2.0 desacoplada: coordina la ingesta de archivos Excel (LGG/EST, Collar y Survey)
    y ejecuta el pipeline de validación geomecánica modular.
    """
    incidencias = new_sequence()
    lgg_runs = new_sequence()
    lgg_runs_by_taladro = defaultdict(new_sequence)
    unique_lgg_runs = new_sequence()
    unique_est_structures = new_sequence()
    total_lgg_filas = 0
    total_est_filas = 0
    total_rmr_filas = 0

    total_vacios = 0
    total_sin_informacion = 0
    total_advertencias = 0
    total_alertas = 0
    total_ok = 0

    resumen_celdas = {}
    filas_por_campana = {}
    filas_por_geotecnico = {}
    collector = FaltantesCollector()

    max_lgg = {}
    max_est = {}

    conf_lgg = config.get("lgg")
    conf_est = config.get("est")

    # Autodetección de esquema 2026 vs Tradicional
    formato_param = config.get("formato", "auto")
    if formato_param == "2026":
        is_2026 = True
    elif formato_param == "tradicional":
        is_2026 = False
    else:
        is_2026 = False
        if conf_lgg and conf_lgg.get("sheet") in wb_main.sheetnames:
            _, l_map_pre = find_header_row_and_mapping(wb_main[conf_lgg["sheet"]], LGG_PATTERNS)
            if "perf" in l_map_pre or "sum_frags_total" in l_map_pre or "linea_orientacion" in l_map_pre:
                is_2026 = True
        if not is_2026 and conf_est and conf_est.get("sheet") in wb_main.sheetnames:
            _, e_map_pre = find_header_row_and_mapping(wb_main[conf_est["sheet"]], EST_PATTERNS)
            if "corrida_avance" in e_map_pre or ("dip" not in e_map_pre and "azimuth" not in e_map_pre and "alfa" in e_map_pre):
                is_2026 = True

    # 1. PROCESAR HOJA LGG
    base_proyecto = safe_str(config.get("proyecto") or "")
    ws_lgg = get_sheet_safe(wb_main, conf_lgg.get("sheet") if conf_lgg else None, ["lgg", "general"])
    if ws_lgg:
        l_counters = {"total_ok": 0, "total_vacios": 0, "total_sin_informacion": 0, "total_advertencias": 0, "total_alertas": 0}
        default_proyecto = safe_str((conf_lgg.get("proyecto") if conf_lgg else "") or base_proyecto)
        total_lgg_filas, lgg_runs, lgg_runs_by_taladro, max_lgg, unique_lgg_runs = validate_lgg_sheet_data(
            ws_lgg, is_2026, resumen_celdas, incidencias, l_counters, collector=collector,
            filas_por_campana=filas_por_campana, filas_por_geotecnico=filas_por_geotecnico, max_lgg=max_lgg,
            default_proyecto=default_proyecto,
            custom_map=conf_lgg.get("mappings") if conf_lgg else None,
            header_row_idx=conf_lgg.get("headerRowIdx") if conf_lgg else None,
        )
        total_vacios += l_counters["total_vacios"]
        total_sin_informacion += l_counters["total_sin_informacion"]
        total_advertencias += l_counters["total_advertencias"]
        total_alertas += l_counters["total_alertas"]
        total_ok += l_counters["total_ok"]

    # 2. PROCESAR HOJA ESTRUCTURAL
    est_by_taladro = {}
    ws_est = get_sheet_safe(wb_main, conf_est.get("sheet") if conf_est else None, ["est"])
    if ws_est:
        e_counters = {"total_ok": 0, "total_vacios": 0, "total_sin_informacion": 0, "total_advertencias": 0, "total_alertas": 0}
        default_proyecto_est = safe_str((conf_est.get("proyecto") if conf_est else "") or (conf_lgg.get("proyecto") if conf_lgg else "") or base_proyecto)
        total_est_filas, unique_est_structures, max_est = validate_est_sheet_data(
            ws_est, is_2026, lgg_runs, lgg_runs_by_taladro, max_lgg, resumen_celdas, incidencias, e_counters,
            collector=collector, max_est=max_est, default_proyecto=default_proyecto_est,
            est_by_taladro_out=est_by_taladro,
            custom_map=conf_est.get("mappings") if conf_est else None,
            header_row_idx=conf_est.get("headerRowIdx") if conf_est else None,
        )
        total_vacios += e_counters["total_vacios"]
        total_sin_informacion += e_counters["total_sin_informacion"]
        total_advertencias += e_counters["total_advertencias"]
        total_alertas += e_counters["total_alertas"]
        total_ok += e_counters["total_ok"]

    # 3. PROCESAR HOJA RMR
    rmr_by_taladro = {}
    conf_rmr = config.get("rmr")
    rmr_hint = conf_rmr.get("sheet") if conf_rmr else None
    ws_rmr = get_sheet_safe(wb_main, rmr_hint, ["rmr", "validacion"]) if (rmr_hint or find_rmr_sheet_name(wb_main.sheetnames)) else None
    if ws_rmr:
        custom_rmr_map = conf_rmr.get("mappings") if conf_rmr else None
        rmr_hdr_idx = conf_rmr.get("headerRowIdx") if conf_rmr else None
        r_counters = {"total_ok": 0, "total_vacios": 0, "total_sin_informacion": 0, "total_advertencias": 0, "total_alertas": 0}
        total_rmr_filas = validate_rmr_sheet_data(
            ws_rmr, lgg_runs, resumen_celdas, incidencias, r_counters,
            custom_map=custom_rmr_map, header_row_idx=rmr_hdr_idx, collector=collector,
            rmr_by_taladro_out=rmr_by_taladro,
            lgg_runs_by_taladro=lgg_runs_by_taladro,
        )
        total_vacios += r_counters["total_vacios"]
        total_sin_informacion += r_counters["total_sin_informacion"]
        total_advertencias += r_counters["total_advertencias"]
        total_alertas += r_counters["total_alertas"]
        total_ok += r_counters["total_ok"]

    # 4. PROCESAR COLLAR Y SURVEY
    eoh_collar, collar_meta = read_collar_sheet(wb_col, config.get("collar"))
    max_survey, survey_meta = read_survey_sheet(wb_sur, config.get("survey"))

    # 5. REGLA DESACOPLADA DE CRUCE CUÁDRUPLE (EOH - SSOT)
    from app.validation.adapters.excel_adapter import evaluate_excel_eoh_cruce

    eoh_incidencias, cruce_collar_survey = evaluate_excel_eoh_cruce(
        collar_data=eoh_collar,
        survey_data=max_survey,
        lgg_by_taladro=lgg_runs_by_taladro,
        est_by_taladro=est_by_taladro,
        rmr_by_taladro=rmr_by_taladro,
        max_lgg=max_lgg,
        max_est=max_est,
        has_collar=bool(wb_col),
        has_survey=bool(wb_sur),
        collar_meta=collar_meta,
        survey_meta=survey_meta,
    )
    for back in eoh_incidencias:
        incidencias.append(back)
        sev_val = back.get("tipo_incidencia")
        celda_padre = back.get("celda_padre", "")
        if sev_val == "ALERTA":
            total_alertas += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["alertas"] += 1
        elif sev_val == "ADVERTENCIA":
            total_advertencias += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["advertencias"] += 1
        elif sev_val == "VACIO":
            total_vacios += 1
            if celda_padre in resumen_celdas:
                resumen_celdas[celda_padre]["vacios"] += 1

    # 6. RESOLUCIÓN DE ESTADOS POR CELDA PADRE
    total_celdas_ok = 0
    for c_id, stats in resumen_celdas.items():
        if stats["alertas"] > 0:
            stats["estado_celda"] = "NO CONFORME"
        elif stats["advertencias"] > 0:
            stats["estado_celda"] = "OBSERVADO"
        else:
            stats["estado_celda"] = "OK"
            total_celdas_ok += 1

    total_filas = total_lgg_filas + total_est_filas + total_rmr_filas
    pct_ok = round((total_ok / total_filas) * 100, 2) if total_filas > 0 else 0.0

    diag = {
        "cruce_collar_survey": cruce_collar_survey,
        "resumen_celdas": resumen_celdas,
        "incidencias": incidencias,
        "faltantes_extra": collector.dump() if collector else [],
        "metricas_globales": {
            "total_ok": total_ok,
            "total_vacios": total_vacios,
            "total_sin_informacion": total_sin_informacion,
            "total_advertencias": total_advertencias,
            "total_alertas": total_alertas,
            "total_celdas_ok": total_celdas_ok,
            "total_celdas": len(resumen_celdas),
            "porcentaje_ok": pct_ok
        },
        "tablas_unicas": {
            "lgg": unique_lgg_runs,
            "est": unique_est_structures
        },
        "distribucion_campana": filas_por_campana,
        "distribucion_geotecnico": filas_por_geotecnico,
        "total_filas_procesadas": total_filas,
        "formato_detectado": "2026" if is_2026 else "tradicional"
    }

    if output_json_path:
        write_json_atomic(output_json_path, diag)

    return diag
