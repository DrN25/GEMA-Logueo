"""
app.routers.auditoria
Controlador REST para la auditoría geomecánica DDH (Logueo General, Estructural y Cruces).
Arquitectura Limpia: endpoints HTTP delegando I/O de Excel a ddh_excel_exporter y pipelines a ddh_audit_service.
"""

import os
import io
import json
import shutil
import uuid
from datetime import datetime
from typing import Optional, Any, List

import openpyxl
from fastapi import APIRouter, HTTPException, UploadFile, File, BackgroundTasks, Form
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse, JSONResponse, FileResponse

from starlette.background import BackgroundTask
from pathlib import Path
from tempfile import mkstemp
from app.services.audit_artifact_store import (
    audit_page, bounded_audit, diagnostic_items, load_diagnostic, write_json_atomic,
)
from app.services.audit_index import (
    ensure_incident_index, list_history_indexed, query_incident_page,
)

from app.validator import safe_float, safe_int, safe_str
from app.services.ddh_excel_exporter import (
    simplify_message,
    strip_rule_code_prefix,
    incident_group_key,
    generar_excel_reporte_core,
    export_ddh_reporte_excel
)
from app.services.ddh_audit_service import (
    history_dir,
    uploads_dir,
    temp_dir,
    is_year_match,
    build_ddh_compact_metrics,
    run_logueo_audit_pipeline,
    run_revision_audit_pipeline
)

router = APIRouter(prefix="/api", tags=["Auditoria"])


@router.get("/logueo/estado-reporte")
def verificar_estado_reporte(audit_id: str):
    """Verifica si el reporte Excel pre-generado ya existe en disco."""
    file_path = os.path.join(history_dir, f"{audit_id}_reporte_completo.xlsx")
    return {"excel_ready": os.path.exists(file_path)}


@router.post("/logueo/cancelar-auditoria")
def cancelar_auditoria(audit_id: str):
    """Marca cancelación cooperativa y elimina archivos del historial no bloqueados."""
    t_str = lambda: datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[*] [{t_str()}] Petición de cancelación recibida para {audit_id}", flush=True)

    cancel_flag = os.path.join(history_dir, f"{audit_id}.cancel")
    try:
        os.makedirs(history_dir, exist_ok=True)
        with open(cancel_flag, "w", encoding="utf-8") as f:
            f.write("1")
    except OSError:
        pass

    extensiones_a_limpiar = [
        ".xlsx",
        "_diagnostico.json",
        "_diagnostico.json.idx.sqlite",
        "_compact.json",
        "_compact.json.clean_v1",
        "_reporte_completo.xlsx",
        "_lgg_est.xlsx",
        "_collar.xlsx",
        "_survey.xlsx",
    ]
    for ext in extensiones_a_limpiar:
        path = os.path.join(history_dir, f"{audit_id}{ext}")
        if os.path.exists(path):
            try:
                os.remove(path)
                print(f"[+] [{t_str()}] Archivo eliminado: {path}", flush=True)
            except Exception as e:
                print(f"[-] [{t_str()}] No se pudo eliminar {path}: {e}", flush=True)

    return {"status": "cancelado"}


@router.post("/logueo/sheets")
async def obtener_nombres_hojas(file: UploadFile = File(...)):
    """Sube un excel y extrae sus nombres de hoja sin bloquear el event loop."""
    safe_name = os.path.basename(file.filename or "")
    if not safe_name.lower().endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Formato de archivo no soportado. Debe ser Excel.")

    temp_filename = f"temp_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}_{safe_name}"
    file_path = os.path.join(temp_dir, temp_filename)

    def _save_and_read():
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        wb = None
        try:
            wb = openpyxl.load_workbook(file_path, read_only=True)
            return wb.sheetnames
        finally:
            if wb:
                try:
                    wb.close()
                except Exception:
                    pass

    try:
        sheet_names = await run_in_threadpool(_save_and_read)
        return {"filename": temp_filename, "sheets": sheet_names}
    except Exception as e:
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except Exception:
                pass
        raise HTTPException(status_code=500, detail=f"Error leyendo el archivo Excel: {str(e)}")


@router.post("/logueo/importar-excel-bulk")
async def importar_excel_bulk(
    background_tasks: BackgroundTasks,
    payload: dict
):
    """Dispara el pipeline de auditoría de fondo con las hojas mapeadas."""
    filename = payload.get("filename")
    lgg_sheet = payload.get("lgg_sheet")
    est_sheet = payload.get("est_sheet")
    
    if not filename or not lgg_sheet or not est_sheet:
        raise HTTPException(status_code=400, detail="Faltan parámetros obligatorios.")
        
    temp_path = os.path.join(temp_dir, filename)
    if not os.path.exists(temp_path):
        raise HTTPException(status_code=404, detail="El archivo subido ya no existe en el servidor temporal.")
        
    audit_id = f"audit_logueo_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    file_path = os.path.join(history_dir, f"{audit_id}.xlsx")
    
    await run_in_threadpool(shutil.move, temp_path, file_path)
    
    formato = payload.get("formato", "auto")
    background_tasks.add_task(run_logueo_audit_pipeline, file_path, lgg_sheet, est_sheet, audit_id, formato)
    return {"status": "procesando", "audit_id": audit_id}


@router.get("/logueo/auditorias")
def listar_auditorias():
    """Lista las auditorías registradas en el historial usando índice cacheado en disco."""
    def _extract(fname: str, meta: dict) -> dict:
        return {
            "audit_id": fname.replace("_compact.json", ""),
            "fecha": meta.get("fecha_auditoria", "Desconocida"),
            "archivo": meta.get("nombre_archivo", "Desconocido.xlsx"),
            "formato": meta.get("formato_evaluado", "2026"),
            "total_filas": meta.get("familia1", {}).get("total_discontinuidades", 0),
            "total_vacios": meta.get("familia2", {}).get("total_vacios", 0),
            "total_advertencias": meta.get("familia2", {}).get("total_advertencias", 0),
            "total_alertas": meta.get("familia2", {}).get("total_alertas", 0),
        }

    return list_history_indexed(history_dir, _extract, lambda x: x["fecha"], reverse=True)


@router.get("/logueo/resumen-ligero")
@bounded_audit
def obtener_resumen_ligero(audit_id: str = None, years: str = None):
    result = _obtener_resumen(audit_id, years, as_file=True)
    if isinstance(result, (FileResponse, JSONResponse)):
        return result
    fd, path = mkstemp(prefix="gema-summary-", suffix=".json")
    os.close(fd)
    try:
        write_json_atomic(path, result)
    except BaseException:
        Path(path).unlink(missing_ok=True)
        raise
    return FileResponse(path, media_type="application/json",
                        background=BackgroundTask(Path(path).unlink, missing_ok=True))


def _clean_compact_rule_labels(data: dict) -> dict:
    """Elimina prefijos '[code] ' de resúmenes compactos cacheados previamente."""
    if not isinstance(data, dict):
        return data

    def _clean_list(items):
        if not isinstance(items, list):
            return items
        cleaned = []
        for entry in items:
            if isinstance(entry, dict) and "mensaje" in entry:
                cleaned.append({**entry, "mensaje": strip_rule_code_prefix(entry["mensaje"])})
            else:
                cleaned.append(entry)
        return cleaned

    out = {k: v for k, v in data.items() if k != "faltantes_extra"}
    for k in ("top_5_alertas", "lista_alertas", "lista_advertencias"):
        if k in out:
            out[k] = _clean_list(out[k])
    etd = out.get("error_types_detailed")
    if isinstance(etd, dict):
        out["error_types_detailed"] = {
            **etd,
            "alertas": _clean_list(etd.get("alertas")),
            "advertencias": _clean_list(etd.get("advertencias")),
        }
    cons = out.get("consolidado_observaciones")
    if isinstance(cons, dict):
        new_cons = {}
        for yr, row_map in cons.items():
            if isinstance(row_map, dict):
                yr_dict = {}
                for obs_k, obs_v in row_map.items():
                    clean_k = obs_k if obs_k in ("severity", "total_incidents") else strip_rule_code_prefix(obs_k)
                    yr_dict[clean_k] = obs_v
                new_cons[yr] = yr_dict
            else:
                new_cons[yr] = row_map
        out["consolidado_observaciones"] = new_cons
    return out


def _obtener_resumen(audit_id, years, *, as_file=False):
    """Resuelve el mismo resumen para la API JSON y el informe Markdown."""
    if audit_id:
        raw_file = os.path.join(history_dir, f"{audit_id}_diagnostico.json")
        compact_file = os.path.join(history_dir, f"{audit_id}_compact.json")
        excel_file_v1 = os.path.join(history_dir, f"{audit_id}.xlsx")
        excel_file_v2 = os.path.join(history_dir, f"{audit_id}_lgg_est.xlsx")
        
        if not os.path.exists(compact_file) or not os.path.exists(raw_file):
            if os.path.exists(excel_file_v1) or os.path.exists(excel_file_v2):
                if os.path.exists(compact_file):
                    with open(compact_file, "r", encoding="utf-8") as f:
                        c_data = json.load(f)
                        if c_data.get("status") == "error":
                            return c_data
                return JSONResponse(status_code=202, content={"status": "procesando", "message": "Revisión geotécnica en proceso..."})
            raise HTTPException(status_code=404, detail="La revisión no existe o fue eliminada.")
    else:
        raw_file = os.path.join(uploads_dir, "diagnostico_geomecanico.json")
        compact_file = os.path.join(uploads_dir, "resumen_geomecanico_ligero.json")
        if not os.path.exists(raw_file) or not os.path.exists(compact_file):
            jsons = [f for f in os.listdir(history_dir) if f.endswith("_diagnostico.json")]
            if jsons:
                jsons.sort(key=lambda x: os.path.getmtime(os.path.join(history_dir, x)), reverse=True)
                latest_id = jsons[0].replace("_diagnostico.json", "")
                raw_file = os.path.join(history_dir, f"{latest_id}_diagnostico.json")
                compact_file = os.path.join(history_dir, f"{latest_id}_compact.json")
            else:
                return JSONResponse(status_code=202, content={"status": "procesando", "message": "Esperando inicialización de datos de revisión..."})

    # Si no hay filtro de años y ya existe el compact, evitar re-parsear 45+ MB en cada polling:
    # usar un marcador sidecar (.clean_v1) indexado por (mtime_ns, size).
    if (not years or years.strip().upper() in ("TODOS", "TODAS", "ALL", "")) and os.path.exists(compact_file):
        st = os.stat(compact_file)
        sig = f"{st.st_mtime_ns}:{st.st_size}"
        marker_path = compact_file + ".clean_v1"
        already_clean = False
        if os.path.exists(marker_path):
            try:
                with open(marker_path, "r", encoding="utf-8") as mf:
                    already_clean = mf.read().strip() == sig
            except OSError:
                already_clean = False

        if already_clean and as_file:
            return FileResponse(compact_file, media_type="application/json")

        if already_clean and not as_file:
            with open(compact_file, "r", encoding="utf-8") as cf:
                return json.load(cf)

        loaded = load_diagnostic(compact_file)
        cleaned = _clean_compact_rule_labels(loaded)
        if cleaned != loaded:
            write_json_atomic(compact_file, cleaned)
            st = os.stat(compact_file)
            sig = f"{st.st_mtime_ns}:{st.st_size}"
        try:
            with open(marker_path, "w", encoding="utf-8") as mf:
                mf.write(sig)
        except OSError:
            pass
        if as_file:
            return FileResponse(compact_file, media_type="application/json")
        return cleaned

    diag = load_diagnostic(raw_file)

    if diag.get("status") == "error":
        return diag
        
    return build_ddh_compact_metrics(diag, audit_id=audit_id or "default", file_name=raw_file, years_filter=years)


def _norm_ddh_camp(val: Any) -> str:
    if val is None:
        return ""
    s = str(val).strip()
    try:
        return str(int(round(float(s))))
    except (ValueError, TypeError):
        return s.upper()


def _ddh_incident_row(item: dict):
    msg = str(item.get("mensaje", "") or "")
    search_blob = " ".join((
        msg,
        str(item.get("rule_name", "") or ""),
        str(item.get("columna", "") or ""),
        str(item.get("celda_padre", "") or ""),
        str(item.get("celda_hija", "") or ""),
        incident_group_key(item),
        simplify_message(msg),
    )).lower()
    return (
        str(item.get("tipo_incidencia", "") or ""),
        _norm_ddh_camp(item.get("campania")),
        str(item.get("celda_padre", "") or ""),
        str(item.get("celda_hija", "") or ""),
        str(item.get("columna", "") or ""),
        str(item.get("geotecnico", "") or ""),
        str(item.get("sector_geotecnico", "") or ""),
        str(item.get("celda_padre", "") or ""),
        str(item.get("rule_code", "") or ""),
        search_blob,
    )


@router.get("/logueo/incidencias-paginadas")
def obtener_incidencias_paginadas(
    page: int = 1, limit: int = 50, tipo: str = None, celda: str = None, columna: str = None,
    campania: str = None, geotecnico: str = None, search: str = None, audit_id: str = None
):
    """Retorna incidencias con paginación y filtros dinámicos vía índice SQLite (<5 ms)."""
    if audit_id:
        raw_file = os.path.join(history_dir, f"{audit_id}_diagnostico.json")
        if not os.path.exists(raw_file):
            return {"data": [], "page": 1, "total_pages": 1, "total_records": 0}
    else:
        raw_file = os.path.join(uploads_dir, "diagnostico_geomecanico.json")
        if not os.path.exists(raw_file):
            jsons = [f for f in os.listdir(history_dir) if f.endswith("_diagnostico.json")]
            if jsons:
                jsons.sort(key=lambda x: os.path.getmtime(os.path.join(history_dir, x)), reverse=True)
                raw_file = os.path.join(history_dir, jsons[0])
            else:
                return {"data": [], "page": 1, "total_pages": 1, "total_records": 0}

    if limit < 1:
        raise HTTPException(status_code=422, detail="El límite debe ser mayor que cero.")

    db_path = ensure_incident_index(raw_file, "incidencias", row_mapper=_ddh_incident_row)
    where = []
    params: list = []
    if tipo:
        where.append("tipo = ?")
        params.append(tipo)
    if celda:
        where.append("celda_padre = ?")
        params.append(celda)
    if columna:
        where.append("columna = ?")
        params.append(columna)
    if campania and campania not in ("TODOS", "TODAS", "ALL", ""):
        norm_camps = [_norm_ddh_camp(c) for c in campania.split(",") if c.strip()]
        if norm_camps:
            ph = ",".join("?" for _ in norm_camps)
            where.append(f"campania IN ({ph})")
            params.extend(norm_camps)
    if geotecnico:
        where.append("geotecnico = ?")
        params.append(geotecnico)
    if search:
        where.append("search_blob LIKE ?")
        params.append(f"%{search.lower()}%")

    paginated, total_records, page, total_pages = query_incident_page(db_path, where, params, page, limit)

    return {
        "data": paginated,
        "page": page,
        "total_pages": total_pages,
        "total_records": total_records
    }


@router.get("/logueo/reporte-excel")
def descargar_reporte_excel(audit_id: str = None):
    """Sirve el libro Excel pre-generado completo."""
    if audit_id:
        file_path = os.path.join(history_dir, f"{audit_id}_reporte_completo.xlsx")
    else:
        file_path = os.path.join(uploads_dir, "reporte_completo_ultimo.xlsx")
        
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="El reporte Excel solicitado no se encuentra en el servidor. Espere a que termine el procesamiento.")
        
    return FileResponse(
        path=file_path,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename="Reporte_Revision_Geotecnica_Logueo.xlsx"
    )


@router.get("/logueo/reporte-markdown")
@bounded_audit
def descargar_reporte_markdown(audit_id: str = None, years: str = None):
    """Genera y descarga un informe ejecutivo en formato Markdown."""
    resumen = _obtener_resumen(audit_id, years)
    if isinstance(resumen, JSONResponse):
        return resumen
        
    title = resumen.get("nombre_archivo", "Archivo de Logueo")
    m = resumen.get("metricas_globales", {})
    correct_pct = ((m.get("total_ok", 0) / max(1, m.get("total_celdas_hija_procesadas", 0))) * 100)
    
    md_content = f"""# REPORTE DE REVISIÓN GEOTÉCNICA Y CONTROL DE CALIDAD (QA/QC)
Generado el: {resumen.get("fecha_auditoria", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))}
Archivo evaluado: {title}
Código de Revisión: {resumen.get("audit_id", "default")}

---

## 1. RESUMEN EJECUTIVO DE INTEGRIDAD
El sistema de revisión ha evaluado la consistencia física de las corridas de logueo general (LGG) y la relación espacial de las discontinuidades estructurales (Logueo Estructural), cruzando durezas, litologías, e intervalos.

*   **Total de Taladros Evaluados:** {resumen.get("familia1", {}).get("num_celdas_padre", 0)}
*   **Total de Registros de Logueo Procesados:** {resumen.get("familia1", {}).get("total_discontinuidades", 0)}
*   **Mapeo Lineal Equivalente:** {resumen.get("familia1", {}).get("total_metros", 0.0)} metros perforados.
*   **Integridad Global de Registros:** {correct_pct:.2f}% de filas sin desviaciones críticas.
*   **Total de Desviaciones Críticas (Alertas):** {m.get("total_alertas", 0)}
*   **Total de Advertencias de Consistencia:** {m.get("total_advertencias", 0)}
*   **Campos Obligatorios Vacíos:** {m.get("total_vacios", 0)}

---

## 2. PRINCIPALES ANOMALÍAS CRÍTICAS DETECTADAS
A continuación se listan las reglas que más frecuentemente se han incumplido:

"""
    for idx, item in enumerate(resumen.get("top_5_alertas", []), start=1):
        md_content += f"{idx}. **{item['mensaje']}** - {item['cantidad']} casos ({item['pct']:.2f}% de las alertas críticas).\n"
        
    md_content += """
---

## 3. DESEMPEÑO POR CAMPAÑA Y RESPONSABLE
A continuación se detalla la cantidad de desviaciones encontradas agrupadas por campaña de perforación:

| Campaña / Año | Registros | Alertas (N) | % Alertas | Vacíos (N) | % Vacíos |
|---|---|---|---|---|---|
"""
    for c in resumen.get("distribucion_campania", []):
        md_content += f"| {c['campania']} | {c['discontinuidades']} | {c['alertas_cant']} | {c['alertas_pct']:.2f}% | {c['vacios_cant']} | {c['vacios_pct']:.2f}% |\n"
        
    md_content += """
---
*Fin del Reporte Técnico de Revisión. Geolog Pro 2.0.*
"""
    headers = {
        'Content-Disposition': f'attachment; filename="Reporte_Revision_{resumen.get("audit_id", "logueo")}.md"'
    }
    return StreamingResponse(io.BytesIO(md_content.encode("utf-8")), media_type="text/markdown", headers=headers)


@router.post("/logueo/importar-excel-bulk-v2")
async def importar_excel_bulk_v2(
    background_tasks: BackgroundTasks,
    file_lgg_est: UploadFile = File(...),
    file_collar: Optional[UploadFile] = File(None),
    file_survey: Optional[UploadFile] = File(None),
    config_json: str = Form(...)
):
    """Importación integral multi-archivo V2 con verificación de collar y survey."""
    try:
        config = json.loads(config_json)
    except Exception as e:
        raise HTTPException(status_code=400, detail="El objeto config_json no tiene un formato válido.")

    audit_id = f"audit_logueo_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    safe_lgg_name = os.path.basename(file_lgg_est.filename or "lgg_est.xlsx")

    def _save_uploads() -> dict:
        saved = {}
        path_lgg = os.path.join(history_dir, f"{audit_id}_lgg_est.xlsx")
        with open(path_lgg, "wb") as buffer:
            shutil.copyfileobj(file_lgg_est.file, buffer)
        saved["lgg_est"] = path_lgg

        if file_collar and (file_collar.filename or "").strip():
            path_collar = os.path.join(history_dir, f"{audit_id}_collar.xlsx")
            with open(path_collar, "wb") as buffer:
                shutil.copyfileobj(file_collar.file, buffer)
            if os.path.getsize(path_collar) > 0:
                saved["collar"] = path_collar
            else:
                os.remove(path_collar)

        if file_survey and (file_survey.filename or "").strip():
            path_survey = os.path.join(history_dir, f"{audit_id}_survey.xlsx")
            with open(path_survey, "wb") as buffer:
                shutil.copyfileobj(file_survey.file, buffer)
            if os.path.getsize(path_survey) > 0:
                saved["survey"] = path_survey
            else:
                os.remove(path_survey)
        return saved

    paths = await run_in_threadpool(_save_uploads)
    background_tasks.add_task(run_revision_audit_pipeline, paths, config, audit_id, safe_lgg_name)
    
    return {"status": "procesando", "audit_id": audit_id}
