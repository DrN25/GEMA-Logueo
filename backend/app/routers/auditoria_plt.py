"""
app/routers/auditoria_plt.py — Endpoints API para Auditoría QA/QC de Ensayos PLT Regulares (DDH).
Soporta subida de archivos Excel, validación geomecánica, consulta de KPIs, paginación de anomalías y descarga de reportes Excel.
"""
from app.services.audit_artifact_store import audit_page, bounded_audit, copy_file_atomic, diagnostic_items, load_diagnostic, new_sequence, write_json_atomic

import os
import io
import json
import shutil
import uuid
from itertools import chain
from datetime import datetime
from typing import Optional, List, Any
from collections import defaultdict, Counter
import pandas as pd
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Query, BackgroundTasks
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse, FileResponse, JSONResponse

from app.core.validator_plt_regulares import PltRegularesValidator, extract_lgg_dataframe
from app.services.plt_excel_exporter_regulares import export_plt_regulares_to_excel
from app.services.audit_index import (
    campaigns_cache_hash, ensure_incident_index, list_history_indexed, query_incident_page,
)

router = APIRouter(prefix="/api", tags=["Auditoría PLT Regulares"])

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
uploads_dir = os.path.join(BASE_DIR, "uploads")
plt_history_dir = os.path.join(uploads_dir, "plt_history")
os.makedirs(plt_history_dir, exist_ok=True)

# Archivos de caché persistentes en uploads/
LATEST_PLT_DIAG = os.path.join(plt_history_dir, "plt_diagnostico_ultimo.json")
LATEST_PLT_COMPACT = os.path.join(plt_history_dir, "plt_compact_ultimo.json")
LATEST_PLT_EXCEL = os.path.join(plt_history_dir, "plt_reporte_completo_ultimo.xlsx")


def _pregenerate_plt_excel(diag: dict, excel_out_path: str, public_out_path: str):
    """Genera y guarda el libro Excel completo en disco."""
    try:
        export_plt_regulares_to_excel(diag, excel_out_path)
        try:
            copy_file_atomic(excel_out_path, public_out_path)
        except Exception:
            pass
        size_kb = os.path.getsize(excel_out_path) / 1024.0
        print(f"[QAQC PLT] [PRE-GENERACIÓN EXCEL] Reporte Excel guardado ({size_kb:.1f} KB) -> '{os.path.basename(excel_out_path)}'")
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"[QAQC PLT] [ERROR PRE-GENERACIÓN] Error al generar Excel: {e}")


def _matches_campaign(val: Any, target_camps: list) -> bool:
    if val is None:
        return False
    s = str(val).strip().upper()
    if s in target_camps:
        return True
    try:
        f = float(s)
        if str(int(round(f))).upper() in target_camps:
            return True
    except (ValueError, TypeError):
        pass
    return False


def _build_compact_metrics(diag: dict, campania_filter: Optional[str] = None) -> dict:
    """Construye las métricas compactas y KPIs para el dashboard, con soporte multi-campaña."""
    anomalies = diag.get("anomalies") or diag.get("incidencias") or []
    
    # Aplicar filtro de campaña si se especifica
    if campania_filter and campania_filter.strip().upper() not in ("", "TODAS", "NONE", "NULL", "TODOS", "ALL"):
        camps = [c.strip().upper() for c in campania_filter.split(",") if c.strip()]
        filtered_anomalies = new_sequence(a for a in anomalies if _matches_campaign(a.get("campana"), camps))
    else:
        camps = []
        filtered_anomalies = anomalies

    if camps:
        total_rows = sum(
            c_stats.get("total", 0)
            for camp_name, c_stats in diag.get("campaign_stats", {}).items()
            if _matches_campaign(camp_name, camps)
        )
        if total_rows == 0 and filtered_anomalies:
            total_rows = len(filtered_anomalies)
        camp_row_errs = set(a.get("row_index") for a in filtered_anomalies if a.get("row_index") is not None)
        invalid_rows = len(camp_row_errs)
        valid_rows = max(0, total_rows - invalid_rows)
        quality_index = round(valid_rows / max(1, total_rows) * 100.0, 2)
    else:
        total_rows = diag.get("total_rows", 0)
        valid_rows = diag.get("valid_rows", 0)
        invalid_rows = diag.get("invalid_rows", 0)
        quality_index = diag.get("quality_index", 100.0)

    severity_counts = {"ALERTA": 0, "ADVERTENCIA": 0, "VACIO": 0}
    category_counts = {}
    category_meta = {}
    drillholes_affected = set()

    for a in filtered_anomalies:
        sev = a.get("severity", "ALERTA")
        severity_counts[sev] = severity_counts.get(sev, 0) + 1
        cat_code = a.get("category_code", "")
        category_counts[cat_code] = category_counts.get(cat_code, 0) + 1
        if cat_code not in category_meta:
            category_meta[cat_code] = (a.get("category_name") or cat_code, sev)
        if a.get("taladro"):
            drillholes_affected.add(a["taladro"])

    # Top desviaciones (una sola pasada, sin next() repetido sobre DiskSequence)
    top_deviations = []
    total_anoms = len(filtered_anomalies)
    for cat_code, cnt in sorted(category_counts.items(), key=lambda x: x[1], reverse=True)[:10]:
        cat_name, sev = category_meta.get(cat_code, (cat_code, "ALERTA"))
        top_deviations.append({
            "code": cat_code,
            "name": cat_name,
            "severity": sev,
            "count": cnt,
            "percentage": round(cnt / max(1, total_anoms) * 100.0, 2)
        })

    # Distribución por campaña
    dist_camp = []
    for camp_name, c_stats in sorted(diag.get("campaign_stats", {}).items()):
        if camps and not _matches_campaign(camp_name, camps):
            continue
        dist_camp.append({
            "campania": camp_name,
            "registros": c_stats.get("total", 0),
            "alertas": c_stats.get("alertas", 0),
            "advertencias": c_stats.get("advertencias", 0),
            "vacios": c_stats.get("vacios", 0),
            "calidad_pct": round(max(0.0, (c_stats.get("total", 0) - (c_stats.get("alertas", 0) + c_stats.get("vacios", 0))) / max(1, c_stats.get("total", 1)) * 100.0), 2)
        })

    # Top 5 taladros
    worst_drillholes = []
    if camps:
        dh_stats = defaultdict(lambda: {"total": 0, "alertas": 0, "advertencias": 0, "vacios": 0})
        for a in filtered_anomalies:
            dh = a.get("taladro")
            if not dh:
                continue
            sev = a.get("severity", "ALERTA")
            if sev == "ALERTA":
                dh_stats[dh]["alertas"] += 1
            elif sev == "VACIO":
                dh_stats[dh]["vacios"] += 1
            elif sev == "ADVERTENCIA":
                dh_stats[dh]["advertencias"] += 1
        for dh, st in dh_stats.items():
            st["total"] = diag.get("drillhole_stats", {}).get(dh, {}).get("total", st["alertas"] + st["vacios"] + st["advertencias"])
        for dh_name, dh_data in sorted(dh_stats.items(), key=lambda x: (x[1].get("alertas", 0) + x[1].get("vacios", 0)), reverse=True)[:5]:
            tot = max(1, dh_data.get("total", 1))
            worst_drillholes.append({
                "taladro": dh_name,
                "total_muestras": dh_data.get("total", 0),
                "alertas": dh_data.get("alertas", 0),
                "advertencias": dh_data.get("advertencias", 0),
                "vacios": dh_data.get("vacios", 0),
                "salud_pct": round(max(0.0, (dh_data.get("total", 0) - (dh_data.get("alertas", 0) + dh_data.get("vacios", 0))) / tot * 100.0), 2)
            })
        total_taladros = len(dh_stats)
    else:
        for dh_name, dh_data in sorted(diag.get("drillhole_stats", {}).items(), key=lambda x: (x[1].get("alertas", 0) + x[1].get("vacios", 0)), reverse=True)[:5]:
            worst_drillholes.append({
                "taladro": dh_name,
                "total_muestras": dh_data.get("total", 0),
                "alertas": dh_data.get("alertas", 0),
                "advertencias": dh_data.get("advertencias", 0),
                "vacios": dh_data.get("vacios", 0),
                "salud_pct": round(max(0.0, (dh_data.get("total", 0) - (dh_data.get("alertas", 0) + dh_data.get("vacios", 0))) / max(1, dh_data.get("total", 1)) * 100.0), 2)
            })
        total_taladros = len(diag.get("drillhole_stats", {}))

    return {
        "total_registros_evaluados": total_rows,
        "registros_conformes": valid_rows,
        "registros_con_incidencias": invalid_rows,
        "total_taladros_evaluados": total_taladros,
        "taladros_afectados": len(drillholes_affected),
        "integridad_global_pct": quality_index,
        "total_alertas": severity_counts.get("ALERTA", 0),
        "total_advertencias": severity_counts.get("ADVERTENCIA", 0),
        "total_vacios": severity_counts.get("VACIO", 0),
        "total_incidencias": total_anoms,
        "top_deviations": top_deviations,
        "distribucion_campania": dist_camp,
        "worst_drillholes": worst_drillholes,
        "has_lgg_crosscheck": diag.get("has_lgg_crosscheck", False),
        "lgg_archivo": diag.get("lgg_archivo"),
        "proyecto": diag.get("proyecto", "auto"),
    }


_PLT_HEADER_KEYWORDS = (
    "TALADRO", "SONDAJE", "HOLEID", "CAMPANA", "FECHA", "MUESTRA",
    "FROM", "TO", "CORRIDA", "FUERZA", "ESPESOR", "ANCHO", "LONGITUD",
    "DIAMETRO", "IS(50)", "IS50", "UCS", "RCS", "LITOLOGIA", "LITO 1", "ISRM",
)


def _norm_header_token(val: Any) -> str:
    if val is None:
        return ""
    import unicodedata
    s = "".join(c for c in unicodedata.normalize("NFD", str(val)) if unicodedata.category(c) != "Mn")
    return " ".join(s.replace("\r", " ").replace("\n", " ").split()).upper()


def _score_plt_reg_header_row(row_vals) -> int:
    norm_cells = [_norm_header_token(v) for v in row_vals if v is not None and str(v).strip() != ""]
    if not norm_cells:
        return 0
    hits = 0
    for kw in _PLT_HEADER_KEYWORDS:
        if any(kw in c for c in norm_cells):
            hits += 1
    return hits


def _select_plt_reg_sheet_and_header(rows_by_sheet: list) -> tuple:
    """Elige la mejor (sheet_name, rows, header_idx) evaluando hasta las primeras 12 filas."""
    best = (-1, -1, None, None, 0)  # (score, name_bonus, sheet_name, rows, header_idx)
    for sheet_name, rows in rows_by_sheet:
        name_up = _norm_header_token(sheet_name)
        name_bonus = 3 if "ENSAYO PLT" in name_up else (2 if ("PLT_R" in name_up or "PLT R" in name_up or "REGULAR" in name_up) else (1 if "PLT" in name_up else 0))
        for idx, row in enumerate(rows[:12]):
            score = _score_plt_reg_header_row(row)
            cand = (score, name_bonus, sheet_name, rows, idx)
            if cand > best:
                best = cand
    return best[0], best[2], best[3], best[4]


def _read_plt_input(temp_path):
    """Detecta automáticamente la hoja y fila de encabezado (filas 1..12) sin cargar hojas innecesarias en RAM."""
    rows_preview_by_sheet = []
    wb_cal = None
    try:
        from python_calamine import CalamineWorkbook
        wb_cal = CalamineWorkbook.from_path(temp_path)
        for sname in wb_cal.sheet_names:
            # iter_rows / to_python en calamine: leer solo las primeras 12 filas al puntuar
            sheet = wb_cal.get_sheet_by_name(sname)
            if hasattr(sheet, "iter_rows"):
                preview = []
                for idx, row in enumerate(sheet.iter_rows()):
                    if idx >= 12:
                        break
                    preview.append(row)
            else:
                preview = sheet.to_python()[:12]
            if preview:
                rows_preview_by_sheet.append((sname, preview))

        if not rows_preview_by_sheet:
            raise ValueError("El archivo Excel no contiene hojas con datos.")

        score, sheet_name, _, header_idx = _select_plt_reg_sheet_and_header(rows_preview_by_sheet)
        if score < 3 or not sheet_name:
            raise ValueError(
                "No se reconocieron las columnas mínimas de Ensayos PLT Regulares en el archivo "
                "(se esperan columnas como Taladro, Nro Muestra, From, To, Espesor, Fuerza P, UCS/ISRM)."
            )
        rows = wb_cal.get_sheet_by_name(sheet_name).to_python()
    except ValueError:
        raise
    except Exception:
        import openpyxl
        wb_ox = openpyxl.load_workbook(temp_path, read_only=True, data_only=True)
        try:
            for sname in wb_ox.sheetnames:
                ws = wb_ox[sname]
                preview = [list(r) for r in ws.iter_rows(min_row=1, max_row=12, max_col=120, values_only=True)]
                if preview:
                    rows_preview_by_sheet.append((sname, preview))
        finally:
            wb_ox.close()

        if not rows_preview_by_sheet:
            raise ValueError("El archivo Excel no contiene hojas con datos.")

        score, sheet_name, _, header_idx = _select_plt_reg_sheet_and_header(rows_preview_by_sheet)
        if score < 3 or not sheet_name:
            raise ValueError(
                "No se reconocieron las columnas mínimas de Ensayos PLT Regulares en el archivo "
                "(se esperan columnas como Taladro, Nro Muestra, From, To, Espesor, Fuerza P, UCS/ISRM)."
            )
        with pd.ExcelFile(temp_path) as xls:
            rows = pd.read_excel(xls, sheet_name=sheet_name, header=None).values.tolist()
    finally:
        if wb_cal is not None:
            del wb_cal

    if not rows or header_idx >= len(rows):
        raise ValueError("No se reconocieron las columnas mínimas de Ensayos PLT Regulares en el archivo.")

    raw_hdr = rows[header_idx]
    header = [str(c).replace("\n", " ").strip() if c is not None and str(c).strip() != "" else f"COL_{idx}" for idx, c in enumerate(raw_hdr)]
    data_rows = rows[header_idx + 1:]
    # Trim completely empty trailing rows
    while data_rows and all(v is None or str(v).strip() == "" for v in data_rows[-1]):
        data_rows.pop()
    return pd.DataFrame(data_rows, columns=header)


@router.post("/auditoria/plt/upload")
@router.post("/audit/plt/upload-and-audit")
async def upload_plt_audit_file(
    file: UploadFile = File(...),
    lgg_file: Optional[UploadFile] = File(None),
    proyecto: Optional[str] = Form(None)
):
    """
    Recibe un archivo Excel de Ensayos PLT y opcionalmente la base de Logueo General (LGG),
    ejecuta la validación integral (autónoma o cruzada) y pre-genera el reporte Excel.
    Soporta selección de proyecto ('ferrobamba', 'chalco' o autodetección).
    """
    return await _process_plt_audit(file, lgg_file, proyecto)


@bounded_audit
async def _process_plt_audit(
    file: UploadFile, lgg_file: Optional[UploadFile], proyecto: Optional[str]
):
    safe_filename = os.path.basename(file.filename or "")
    if not safe_filename.lower().endswith(('.xlsx', '.xlsm', '.xls')):
        raise HTTPException(status_code=400, detail="Formato no soportado. Debe ser un archivo Excel (.xlsx, .xlsm, .xls).")

    safe_lgg_name = os.path.basename(lgg_file.filename or "") if lgg_file else None
    if lgg_file and not (safe_lgg_name or "").lower().endswith(('.xlsx', '.xlsm', '.xls')):
        raise HTTPException(status_code=400, detail="Formato de archivo LGG no soportado. Debe ser un archivo Excel (.xlsx, .xlsm, .xls).")

    audit_id = f"plt_reg_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    temp_path = os.path.join(plt_history_dir, f"temp_{audit_id}_{safe_filename}")
    temp_lgg_path = os.path.join(plt_history_dir, f"temp_lgg_{audit_id}_{safe_lgg_name}") if lgg_file else None

    try:
        with open(temp_path, "wb") as f:
            while chunk := await file.read(1024 * 1024):
                f.write(chunk)

        if lgg_file and temp_lgg_path:
            with open(temp_lgg_path, "wb") as f:
                while chunk := await lgg_file.read(1024 * 1024):
                    f.write(chunk)

        def _execute_plt_sync():
            df_lgg = None
            if temp_lgg_path:
                df_lgg = extract_lgg_dataframe(temp_lgg_path)
                if df_lgg is not None:
                    print(f"[QAQC PLT] Archivo LGG cargado y procesado: {len(df_lgg)} corridas extraídas.")

            df = _read_plt_input(temp_path)
            validator = PltRegularesValidator()
            diag = validator.audit_dataframe(df, df_lgg=df_lgg, project=proyecto)
            del df

            diag["nombre_archivo"] = safe_filename
            diag["lgg_archivo"] = safe_lgg_name
            diag["proyecto"] = proyecto or "auto"
            diag["fecha_auditoria"] = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
            diag["audit_id"] = audit_id

            metricas = _build_compact_metrics(diag)
            metricas["nombre_archivo"] = safe_filename
            metricas["lgg_archivo"] = safe_lgg_name
            metricas["has_lgg_crosscheck"] = diag.get("has_lgg_crosscheck", False)
            metricas["fecha_auditoria"] = diag["fecha_auditoria"]
            metricas["audit_id"] = audit_id

            hist_diag = os.path.join(plt_history_dir, f"{audit_id}_diag.json")
            hist_comp = os.path.join(plt_history_dir, f"{audit_id}_compact.json")
            hist_excel = os.path.join(plt_history_dir, f"{audit_id}_reporte.xlsx")

            write_json_atomic(hist_diag, diag)
            write_json_atomic(hist_comp, metricas)
            copy_file_atomic(hist_diag, LATEST_PLT_DIAG)
            copy_file_atomic(hist_comp, LATEST_PLT_COMPACT)
            _pregenerate_plt_excel(diag, hist_excel, LATEST_PLT_EXCEL)
            return metricas, bool(df_lgg is not None), diag.get("has_lgg_crosscheck", False)

        metricas, used_lgg, has_cross = await run_in_threadpool(_execute_plt_sync)

        return JSONResponse(
            content={
                "status": "success",
                "message": "Revisión PLT ejecutada correctamente" + (" (con cruce LGG)" if used_lgg else " (modo autónomo)"),
                "audit_id": audit_id,
                "filename": safe_filename,
                "lgg_filename": safe_lgg_name,
                "has_lgg_crosscheck": has_cross,
                "metricas": metricas,
                "summary": metricas
            }
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error durante el procesamiento del archivo PLT: {str(e)}")
    finally:
        if os.path.exists(temp_path):
            try: os.remove(temp_path)
            except Exception: pass
        if temp_lgg_path and os.path.exists(temp_lgg_path):
            try: os.remove(temp_lgg_path)
            except Exception: pass


@router.get("/auditoria/plt/diagnostico/ultimo")
def get_latest_plt_diagnostic():
    """Retorna el diagnóstico completo de la última auditoría PLT."""
    if not os.path.exists(LATEST_PLT_DIAG):
        raise HTTPException(status_code=404, detail="No se encontró ninguna revisión PLT activa.")
    return FileResponse(LATEST_PLT_DIAG, media_type="application/json")


@router.get("/auditoria/plt/status")
def get_plt_audit_status(audit_id: Optional[str] = Query(None)):
    """Estado liviano de la revisión PLT Regular (contrato unificado con Mapeo)."""
    if audit_id:
        compact_file = os.path.join(plt_history_dir, f"{audit_id}_compact.json")
        reporte_p1 = os.path.join(plt_history_dir, f"{audit_id}_reporte.xlsx")
        reporte_p2 = os.path.join(plt_history_dir, f"{audit_id}_reporte_completo.xlsx")
        reporte_ready = os.path.exists(reporte_p1) or os.path.exists(reporte_p2)
    else:
        compact_file = LATEST_PLT_COMPACT
        reporte_ready = os.path.exists(LATEST_PLT_EXCEL)

    if os.path.exists(compact_file):
        try:
            with open(compact_file, "r", encoding="utf-8") as f:
                meta = json.load(f)
        except Exception:
            meta = {}
        if meta.get("status") == "error":
            return {"status": "error", "detail": meta.get("detail") or meta.get("message") or "Error en el procesamiento."}
        return {
            "status": "listo",
            "reporte_listo": reporte_ready,
            "nombre_archivo": meta.get("nombre_archivo"),
            "fecha_auditoria": meta.get("fecha_auditoria"),
            "audit_id": meta.get("audit_id", audit_id),
        }

    raise HTTPException(status_code=404, detail="No se encontró la revisión PLT solicitada.")


@router.get("/auditoria/plt/resumen-ligero")
@bounded_audit
def get_plt_resumen_ligero(
    audit_id: Optional[str] = Query(None),
    campania: Optional[str] = Query(None)
):
    """Retorna las métricas ejecutivas para las tarjetas KPI y gráficos."""
    if audit_id:
        diag_path = os.path.join(plt_history_dir, f"{audit_id}_diag.json")
        compact_path = os.path.join(plt_history_dir, f"{audit_id}_compact.json")
    else:
        diag_path = LATEST_PLT_DIAG
        compact_path = LATEST_PLT_COMPACT

    is_unfiltered = not campania or campania.strip().upper() in ("", "TODAS", "ALL", "TODOS", "NONE", "NULL")
    if is_unfiltered and os.path.exists(compact_path):
        try:
            return FileResponse(compact_path, media_type="application/json")
        except Exception:
            pass

    if not os.path.exists(diag_path):
        raise HTTPException(status_code=404, detail="No se encontró la revisión solicitada.")

    diag = load_diagnostic(diag_path)

    metricas = _build_compact_metrics(diag, campania_filter=campania)
    metricas["nombre_archivo"] = diag.get("nombre_archivo", "")
    metricas["fecha_auditoria"] = diag.get("fecha_auditoria", "")
    metricas["audit_id"] = diag.get("audit_id", audit_id or "latest")
    return JSONResponse(content=metricas)


def _norm_plt_camp(val: Any) -> str:
    if val is None:
        return ""
    s = str(val).strip().upper()
    try:
        return str(int(round(float(s)))).upper()
    except (ValueError, TypeError):
        return s


def _plt_reg_row(item: dict):
    muestra = str(item.get("sample_code", item.get("muestra", "")) or "")
    search_blob = " ".join((
        muestra,
        str(item.get("taladro", "") or ""),
        str(item.get("columna", "") or ""),
        str(item.get("message", "") or ""),
        str(item.get("category_code", "") or ""),
    )).upper()
    return (
        str(item.get("severity", "") or "").strip().upper(),
        _norm_plt_camp(item.get("campana")),
        str(item.get("taladro", "") or "").strip().upper(),
        muestra,
        str(item.get("columna", "") or ""),
        "",
        "",
        str(item.get("taladro", "") or "").strip().upper(),
        str(item.get("category_code", "") or "").strip().upper(),
        search_blob,
    )


@router.get("/auditoria/plt/incidencias-paginadas")
def get_plt_paginated_incidencias(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=500),
    audit_id: Optional[str] = Query(None),
    tipo_incidencia: Optional[str] = Query(None),
    campania: Optional[str] = Query(None),
    taladro: Optional[str] = Query(None),
    rule_code: Optional[str] = Query(None),
    search: Optional[str] = Query(None)
):
    """Retorna anomalías paginadas con filtrado dinámico vía índice SQLite (<5 ms)."""
    if audit_id:
        diag_path = os.path.join(plt_history_dir, f"{audit_id}_diag.json")
    else:
        diag_path = LATEST_PLT_DIAG

    if not os.path.exists(diag_path):
        return JSONResponse(content={"items": [], "total_items": 0, "page": 1, "total_pages": 1})

    db_path = ensure_incident_index(diag_path, "anomalies", fallback_key="incidencias", row_mapper=_plt_reg_row)
    where = []
    params: list = []

    severity = (tipo_incidencia or "").strip().upper()
    if severity not in ("", "TODOS", "ALL"):
        where.append("tipo = ?")
        params.append(severity)

    if campania and campania.strip().upper() not in ("", "TODAS", "ALL", "TODOS"):
        norm_camps = [_norm_plt_camp(c) for c in campania.split(",") if c.strip()]
        if norm_camps:
            ph = ",".join("?" for _ in norm_camps)
            where.append(f"campania IN ({ph})")
            params.extend(norm_camps)

    hole = (taladro or "").strip().upper()
    if hole:
        where.append("taladro LIKE ?")
        params.append(f"%{hole}%")

    rule = (rule_code or "").strip().upper()
    if rule:
        where.append("rule_code = ?")
        params.append(rule)

    term = (search or "").strip().upper()
    if term:
        where.append("search_blob LIKE ?")
        params.append(f"%{term}%")

    page_items, total_items, page, total_pages = query_incident_page(db_path, where, params, page, limit)

    for a in page_items:
        if "muestra" not in a and "sample_code" in a:
            a["muestra"] = a["sample_code"]

    return JSONResponse(
        content={
            "items": page_items,
            "total_items": total_items,
            "page": page,
            "total_pages": total_pages
        }
    )


@router.get("/auditoria/plt/reporte-excel")
@bounded_audit
def download_plt_excel_report(
    audit_id: Optional[str] = Query(None),
    campania: Optional[str] = Query(None)
):
    """Sirve o genera el archivo Excel de auditoría PLT, con soporte para filtrar por campañas."""
    camps = [c.strip().upper() for c in campania.split(",") if c.strip()] if (campania and campania.strip().upper() not in ("", "TODAS", "ALL", "TODOS")) else []
    diag_path = os.path.join(plt_history_dir, f"{audit_id}_diag.json") if audit_id else LATEST_PLT_DIAG

    if camps and os.path.exists(diag_path):
        try:
            cache_hash = campaigns_cache_hash(camps)
            gen_path = os.path.join(plt_history_dir, f"{audit_id or 'latest'}_reporte_f_{cache_hash}.xlsx")
            if not (os.path.exists(gen_path) and os.path.getmtime(gen_path) >= os.path.getmtime(diag_path)):
                diag = load_diagnostic(diag_path)
                filtered_diag = dict(diag)
                filtered_diag["anomalies"] = new_sequence(a for a in (diag.get("anomalies") or []) if _matches_campaign(a.get("campana"), camps))
                filtered_diag["unique_samples_plt"] = new_sequence(s for s in (diag.get("unique_samples_plt") or []) if _matches_campaign(s.get("campana"), camps))
                tmp_gen = gen_path + ".tmp"
                export_plt_regulares_to_excel(filtered_diag, tmp_gen)
                os.replace(tmp_gen, gen_path)
            return FileResponse(
                gen_path,
                media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                filename=f"Reporte_Revision_PLT_{cache_hash}.xlsx"
            )
        except Exception as e:
            print(f"[QAQC PLT] Error al generar reporte filtrado: {e}")

    target_file = None
    if audit_id:
        p1 = os.path.join(plt_history_dir, f"{audit_id}_reporte.xlsx")
        p2 = os.path.join(plt_history_dir, f"{audit_id}_reporte_completo.xlsx")
        if os.path.exists(p1):
            target_file = p1
        elif os.path.exists(p2):
            target_file = p2
    else:
        if os.path.exists(LATEST_PLT_EXCEL):
            target_file = LATEST_PLT_EXCEL

    if not target_file or not os.path.exists(target_file):
        # Si no existe pregenerado, intentar generarlo en tiempo real a partir del json
        diag_path = os.path.join(plt_history_dir, f"{audit_id}_diag.json") if audit_id else LATEST_PLT_DIAG
        if os.path.exists(diag_path):
            try:
                diag = load_diagnostic(diag_path)
                gen_path = os.path.join(plt_history_dir, f"{audit_id or 'latest'}_reporte.xlsx")
                export_plt_regulares_to_excel(diag, gen_path)
                target_file = gen_path
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"Error generando reporte Excel: {str(e)}")

    if not target_file or not os.path.exists(target_file):
        raise HTTPException(status_code=404, detail="No se encontró el reporte Excel para la revisión solicitada.")

    filename = f"Reporte_Revision_PLT_Regulares_{audit_id or 'ultimo'}.xlsx"
    return FileResponse(
        target_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename=filename
    )


@router.get("/auditoria/plt/historial")
def get_plt_history():
    """Retorna la lista de auditorías PLT procesadas usando índice cacheado en disco."""
    def _extract(fname: str, data: dict) -> dict:
        a_id = data.get("audit_id", fname.replace("_compact.json", ""))
        return {
            "id": a_id,
            "audit_id": a_id,
            "archivo": data.get("nombre_archivo", "Planilla PLT"),
            "fecha": data.get("fecha_auditoria", "—"),
            "total_registros": data.get("total_registros_evaluados", 0),
            "integridad_global_pct": data.get("integridad_global_pct", 0.0),
            "total_alertas": data.get("total_alertas", 0),
            "total_advertencias": data.get("total_advertencias", 0),
            "total_vacios": data.get("total_vacios", 0),
            "has_lgg_crosscheck": data.get("has_lgg_crosscheck", False),
            "lgg_archivo": data.get("lgg_archivo"),
        }

    history = list_history_indexed(plt_history_dir, _extract, lambda x: str(x.get("audit_id", "")), reverse=True)
    return JSONResponse(content={"history": history})


@router.delete("/auditoria/plt/historial")
def clear_plt_history():
    """Limpia todo el historial de auditorías PLT."""
    try:
        if os.path.exists(plt_history_dir):
            for item in os.listdir(plt_history_dir):
                item_path = os.path.join(plt_history_dir, item)
                try:
                    if os.path.isfile(item_path):
                        os.remove(item_path)
                    elif os.path.isdir(item_path):
                        shutil.rmtree(item_path)
                except Exception:
                    pass
        return JSONResponse(content={"status": "success", "message": "Historial limpiado correctamente."})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al limpiar historial: {str(e)}")
