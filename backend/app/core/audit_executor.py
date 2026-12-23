"""
app/core/audit_executor.py
Ejecutor aislado en proceso hijo único (ProcessPoolExecutor(max_workers=1)) para tareas
pesadas de CPU/RAM en Excel (DDH V1/V2, PLT Regulares y generación de reportes Excel).

Compatible con Windows (start method 'spawn'):
  - NO importar app.main, app.database ni modelos ORM en este módulo a nivel superior.
  - Todas las funciones worker_* son de nivel superior y reciben argumentos serializables.
  - Serializa trabajos pesados para respetar Docker mem_limit (1536m) sin bloquear el event loop.
  - Se recupera automáticamente de BrokenProcessPool y se apaga limpiamente en lifespan.
"""
from __future__ import annotations

import asyncio
import json
import os
import shutil
import threading
import time
import traceback
from concurrent.futures import ProcessPoolExecutor
from concurrent.futures.process import BrokenProcessPool
from datetime import datetime
from typing import Any, Callable, Dict, List, Optional

_POOL_LOCK = threading.Lock()
_POOL: Optional[ProcessPoolExecutor] = None
_ACTIVE_JOBS = 0
_QUEUED_JOBS = 0
_STATS_LOCK = threading.Lock()


def _get_pool() -> ProcessPoolExecutor:
    global _POOL
    with _POOL_LOCK:
        if _POOL is None:
            _POOL = ProcessPoolExecutor(max_workers=1)
        return _POOL


def _reset_pool_if_same(broken_pool: ProcessPoolExecutor) -> None:
    global _POOL
    with _POOL_LOCK:
        if _POOL is broken_pool:
            try:
                _POOL.shutdown(wait=False, cancel_futures=True)
            except Exception:
                pass
            _POOL = None


def shutdown_audit_executor() -> None:
    global _POOL
    with _POOL_LOCK:
        pool = _POOL
        _POOL = None
    if pool is not None:
        try:
            pool.shutdown(wait=False, cancel_futures=True)
        except Exception:
            pass


def get_executor_status() -> Dict[str, Any]:
    with _STATS_LOCK:
        return {
            "active_jobs": _ACTIVE_JOBS,
            "queued_jobs": _QUEUED_JOBS,
            "pool_initialized": _POOL is not None,
        }


def submit_heavy_sync(fn: Callable[..., Any], *args: Any) -> Any:
    """Ejecuta fn(*args) en el proceso hijo único y bloquea solo al hilo llamante."""
    global _ACTIVE_JOBS, _QUEUED_JOBS
    with _STATS_LOCK:
        _QUEUED_JOBS += 1
    pool = _get_pool()
    try:
        future = pool.submit(fn, *args)
        with _STATS_LOCK:
            _QUEUED_JOBS = max(0, _QUEUED_JOBS - 1)
            _ACTIVE_JOBS += 1
        try:
            return future.result()
        finally:
            with _STATS_LOCK:
                _ACTIVE_JOBS = max(0, _ACTIVE_JOBS - 1)
    except BrokenProcessPool as exc:
        _reset_pool_if_same(pool)
        raise RuntimeError(
            "El proceso aislado de revisión se detuvo inesperadamente (posible falta de memoria). Intenta nuevamente."
        ) from exc
    except Exception:
        with _STATS_LOCK:
            if _QUEUED_JOBS > 0 and _ACTIVE_JOBS == 0:
                _QUEUED_JOBS = max(0, _QUEUED_JOBS - 1)
        raise


async def run_heavy_async(fn: Callable[..., Any], *args: Any) -> Any:
    """Ejecuta fn(*args) en el proceso hijo único sin bloquear el event loop."""
    global _ACTIVE_JOBS, _QUEUED_JOBS
    loop = asyncio.get_running_loop()
    with _STATS_LOCK:
        _QUEUED_JOBS += 1
    pool = _get_pool()
    try:
        fut = loop.run_in_executor(pool, fn, *args)
        with _STATS_LOCK:
            _QUEUED_JOBS = max(0, _QUEUED_JOBS - 1)
            _ACTIVE_JOBS += 1
        try:
            return await fut
        finally:
            with _STATS_LOCK:
                _ACTIVE_JOBS = max(0, _ACTIVE_JOBS - 1)
    except BrokenProcessPool as exc:
        _reset_pool_if_same(pool)
        raise RuntimeError(
            "El proceso aislado de revisión se detuvo inesperadamente (posible falta de memoria). Intenta nuevamente."
        ) from exc
    except Exception:
        with _STATS_LOCK:
            if _QUEUED_JOBS > 0 and _ACTIVE_JOBS == 0:
                _QUEUED_JOBS = max(0, _QUEUED_JOBS - 1)
        raise


def _cleanup_ddh_files(history_dir: str, audit_id: str) -> None:
    for ext in (
        ".xlsx", "_diagnostico.json", "_diagnostico.json.idx.sqlite",
        "_compact.json", "_compact.json.clean_v1", "_reporte_completo.xlsx",
        "_lgg_est.xlsx", "_collar.xlsx", "_survey.xlsx", ".cancel",
    ):
        p = os.path.join(history_dir, f"{audit_id}{ext}")
        if os.path.exists(p):
            try:
                os.remove(p)
            except OSError:
                pass


# ---------------------------------------------------------------------------
# Workers: Auditoría DDH (V1 mono-archivo y V2 multi-archivo)
# ---------------------------------------------------------------------------

def worker_run_logueo_pipeline(
    file_path: str,
    lgg_sheet: str,
    est_sheet: str,
    audit_id: str,
    formato: str,
    uploads_dir: str,
    history_dir: str,
) -> Dict[str, Any]:
    from app.services.audit_artifact_store import AuditStorage, copy_file_atomic, write_json_atomic
    from app.services.ddh_audit_service import build_ddh_compact_metrics, pregenerate_ddh_excel, safe_replace
    from app.validator import validate_logueo_bulk_sheets

    cancel_flag = os.path.join(history_dir, f"{audit_id}.cancel")
    raw_json_out = os.path.join(history_dir, f"{audit_id}_diagnostico.json")
    compact_json_out = os.path.join(history_dir, f"{audit_id}_compact.json")
    excel_pregenerated_out = os.path.join(history_dir, f"{audit_id}_reporte_completo.xlsx")
    public_excel = os.path.join(uploads_dir, "reporte_completo_ultimo.xlsx")
    public_compact = os.path.join(uploads_dir, "resumen_geomecanico_ligero.json")

    start_time = time.time()
    t_str = lambda: datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[*] [{t_str()}] Inicio de validación DDH aislada para {audit_id}", flush=True)

    with AuditStorage():
        try:
            if os.path.exists(cancel_flag):
                _cleanup_ddh_files(history_dir, audit_id)
                return {"status": "cancelled"}

            diag = validate_logueo_bulk_sheets(file_path, lgg_sheet, est_sheet, raw_json_out, formato=formato)
            print(f"[+] [{t_str()}] Validación DDH finalizada ({round(time.time() - start_time, 2)}s)", flush=True)

            if os.path.exists(cancel_flag):
                _cleanup_ddh_files(history_dir, audit_id)
                return {"status": "cancelled"}

            copy_file_atomic(raw_json_out, os.path.join(uploads_dir, "diagnostico_geomecanico.json"))
            compact = build_ddh_compact_metrics(diag, audit_id=audit_id, file_name=file_path)

            if os.path.exists(cancel_flag):
                _cleanup_ddh_files(history_dir, audit_id)
                return {"status": "cancelled"}

            compact_tmp = f"{compact_json_out}.{os.getpid()}.tmp"
            with open(compact_tmp, "w", encoding="utf-8") as f:
                json.dump(compact, f, ensure_ascii=False)
            safe_replace(compact_tmp, compact_json_out)

            copy_file_atomic(compact_json_out, public_compact)
            pregenerate_ddh_excel(diag, compact, diag.get("incidencias", []), excel_pregenerated_out, public_excel)
            return {"status": "ok"}
        except Exception as e:
            traceback.print_exc()
            err_payload = {
                "status": "error",
                "audit_id": audit_id,
                "message": f"Error en la validación DDH: {str(e)}",
                "error_detail": str(e),
                "total_filas_procesadas": 0,
                "incidencias": [],
            }
            try:
                write_json_atomic(raw_json_out, err_payload)
                write_json_atomic(compact_json_out, err_payload)
            except Exception:
                pass
            return {"status": "error", "detail": str(e)}


def worker_run_revision_pipeline(
    file_paths: Dict[str, str],
    config: Dict[str, Any],
    audit_id: str,
    original_filename: str,
    uploads_dir: str,
    history_dir: str,
) -> Dict[str, Any]:
    from app.services.audit_artifact_store import AuditStorage, copy_file_atomic, write_json_atomic
    from app.services.ddh_audit_service import build_ddh_compact_metrics, pregenerate_ddh_excel, safe_replace
    from app.validator import validate_revision_bulk_v2

    cancel_flag = os.path.join(history_dir, f"{audit_id}.cancel")
    raw_json_out = os.path.join(history_dir, f"{audit_id}_diagnostico.json")
    compact_json_out = os.path.join(history_dir, f"{audit_id}_compact.json")
    excel_pregenerated_out = os.path.join(history_dir, f"{audit_id}_reporte_completo.xlsx")
    public_excel = os.path.join(uploads_dir, "reporte_completo_ultimo.xlsx")
    public_compact = os.path.join(uploads_dir, "resumen_geomecanico_ligero.json")

    start_time = time.time()
    t_str = lambda: datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[*] [{t_str()}] Inicio de revisión DDH V2 aislada para {audit_id}", flush=True)

    with AuditStorage():
        try:
            if os.path.exists(cancel_flag):
                _cleanup_ddh_files(history_dir, audit_id)
                return {"status": "cancelled"}

            diag = validate_revision_bulk_v2(file_paths, config, raw_json_out)
            print(f"[+] [{t_str()}] Validación DDH V2 finalizada ({round(time.time() - start_time, 2)}s)", flush=True)

            if os.path.exists(cancel_flag):
                _cleanup_ddh_files(history_dir, audit_id)
                return {"status": "cancelled"}

            copy_file_atomic(raw_json_out, os.path.join(uploads_dir, "diagnostico_geomecanico.json"))
            compact = build_ddh_compact_metrics(diag, audit_id=audit_id, file_name=original_filename)

            if os.path.exists(cancel_flag):
                _cleanup_ddh_files(history_dir, audit_id)
                return {"status": "cancelled"}

            compact_tmp = f"{compact_json_out}.{os.getpid()}.tmp"
            with open(compact_tmp, "w", encoding="utf-8") as f:
                json.dump(compact, f, ensure_ascii=False)
            safe_replace(compact_tmp, compact_json_out)

            copy_file_atomic(compact_json_out, public_compact)
            pregenerate_ddh_excel(diag, compact, diag.get("incidencias", []), excel_pregenerated_out, public_excel)
            return {"status": "ok"}
        except Exception as ex:
            error_msg = f"Error crítico en pipeline de revisión DDH: {str(ex)}\n{traceback.format_exc()}"
            print(error_msg, flush=True)
            error_diag = {
                "total_filas_procesadas": 0,
                "incidencias": [],
                "resumen_por_celda_padre": {},
                "status": "error",
                "message": "Fallo inesperado durante la lectura del Excel. Asegúrese de que el formato coincida con el estándar.",
                "error_detail": str(ex),
            }
            error_compact = {
                "audit_id": audit_id,
                "status": "error",
                "message": "Fallo inesperado durante la lectura del Excel. Asegúrese de que el formato coincida con el estándar.",
                "error_detail": str(ex),
                "nombre_archivo": original_filename,
                "fecha_auditoria": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            }
            try:
                write_json_atomic(raw_json_out, error_diag)
                write_json_atomic(compact_json_out, error_compact)
            except Exception:
                pass
            return {"status": "error", "detail": str(ex)}


# ---------------------------------------------------------------------------
# Workers: Auditoría QA/QC PLT Regulares
# ---------------------------------------------------------------------------

def worker_run_plt_reg_audit(
    temp_path: str,
    temp_lgg_path: Optional[str],
    safe_filename: str,
    safe_lgg_name: Optional[str],
    proyecto: Optional[str],
    audit_id: str,
    plt_history_dir: str,
    latest_diag: str,
    latest_compact: str,
    latest_excel: str,
    column_config: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    from app.core.validator_plt_regulares import PltRegularesValidator, extract_lgg_dataframe
    from app.routers.auditoria_plt import _build_compact_metrics, _pregenerate_plt_excel, _read_plt_input
    from app.services.audit_artifact_store import AuditStorage, copy_file_atomic, write_json_atomic

    with AuditStorage():
        try:
            df_lgg = None
            if temp_lgg_path:
                df_lgg = extract_lgg_dataframe(temp_lgg_path)
                if df_lgg is not None:
                    print(f"[QAQC PLT] Archivo LGG cargado y procesado: {len(df_lgg)} corridas extraídas.")

            df = _read_plt_input(temp_path, column_config=column_config)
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
            copy_file_atomic(hist_diag, latest_diag)
            copy_file_atomic(hist_comp, latest_compact)
            _pregenerate_plt_excel(diag, hist_excel, latest_excel)

            return {
                "status": "success",
                "metricas": metricas,
                "used_lgg": bool(df_lgg is not None),
                "has_lgg_crosscheck": bool(diag.get("has_lgg_crosscheck", False)),
            }
        except ValueError as ve:
            return {"status": "bad_request", "detail": str(ve)}
        except Exception as e:
            traceback.print_exc()
            return {"status": "error", "detail": str(e)}


def worker_generate_plt_reg_excel(
    diag_path: str,
    camps: List[str],
    gen_path: str,
) -> Dict[str, Any]:
    from app.routers.auditoria_plt import _matches_campaign
    from app.services.audit_artifact_store import AuditStorage, load_diagnostic, new_sequence
    from app.services.ddh_audit_service import safe_replace
    from app.services.plt_excel_exporter_regulares import export_plt_regulares_to_excel

    with AuditStorage():
        try:
            diag = load_diagnostic(diag_path)
            if camps:
                filtered_diag = dict(diag)
                filtered_diag["anomalies"] = new_sequence(
                    a for a in (diag.get("anomalies") or []) if _matches_campaign(a.get("campana"), camps)
                )
                filtered_diag["unique_samples_plt"] = new_sequence(
                    s for s in (diag.get("unique_samples_plt") or []) if _matches_campaign(s.get("campana"), camps)
                )
            else:
                filtered_diag = diag

            tmp_gen = f"{gen_path}.{os.getpid()}.{threading.get_ident()}.tmp"
            try:
                export_plt_regulares_to_excel(filtered_diag, tmp_gen)
                safe_replace(tmp_gen, gen_path)
            finally:
                if os.path.exists(tmp_gen):
                    try:
                        os.remove(tmp_gen)
                    except OSError:
                        pass
            return {"status": "ok", "path": gen_path}
        except Exception as e:
            traceback.print_exc()
            return {"status": "error", "detail": str(e)}
