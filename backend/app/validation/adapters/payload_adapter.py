"""Translate web draft / API payloads into an immutable ValidationSnapshot without mutating inputs."""
from __future__ import annotations

from typing import Any, Dict, List, Mapping

from app.validation.contracts import ValidationSnapshot
from app.validation.policy import resolve_project_key


_COLLAR_KEYS = (
    "name",
    "taladro",
    "proyecto",
    "geologo",
    "geologo_principal",
    "diametro",
    "inclinacion",
    "azimut",
    "buzamiento",
    "campana",
    "fecha_registro",
    "fecha",
    "nivel_freatico",
    "collar_eoh",
    "collar_este_proyectado",
    "collar_norte_proyectado",
    "collar_cota_proyectado",
    "prof_final_eoh_proyectada",
    "comentarios_proyectado",
    "collar_este",
    "collar_norte",
    "collar_cota",
    "este",
    "norte",
    "cota",
    "longitud",
    "prof_final_eoh",
    "zona",
    "comentarios",
    "turno",
)


def _copy_rows(rows: Any) -> List[Dict[str, Any]]:
    if not isinstance(rows, list):
        return []
    out: List[Dict[str, Any]] = []
    for item in rows:
        if isinstance(item, Mapping):
            out.append(dict(item))
    return out


def snapshot_from_payload(payload: Mapping[str, Any]) -> ValidationSnapshot:
    """
    Build a ValidationSnapshot from JSON preview/save payloads.
    Accepts either flat Collar properties on root (frontend Taladro model) or a nested `collar` dict.
    Never converts '', ' ', '-1', or malformed text into default numeric values.
    """
    collar: Dict[str, Any] = {}
    for key in _COLLAR_KEYS:
        if key in payload:
            collar[key] = payload[key]

    nested_collar = payload.get("collar")
    if isinstance(nested_collar, Mapping):
        for key, val in nested_collar.items():
            collar[key] = val

    raw_taladro = collar.get("taladro") or collar.get("name") or payload.get("taladro") or payload.get("name") or ""
    taladro = str(raw_taladro).strip()

    raw_project = collar.get("proyecto") or payload.get("proyecto")
    proyecto = resolve_project_key(str(raw_project) if raw_project is not None else None, taladro)

    lgg_runs = _copy_rows(payload.get("lgg_runs") or payload.get("corridas"))
    est_structures = _copy_rows(
        payload.get("est_structures") or payload.get("discontinuidades")
    )
    surveys = _copy_rows(payload.get("surveys"))
    rmr_rows = _copy_rows(payload.get("rmr_rows"))
    ensayos_plt = _copy_rows(payload.get("ensayos_plt"))

    metadata: Dict[str, Any] = {}
    if isinstance(payload.get("metadata"), Mapping):
        metadata.update(payload["metadata"])
    metadata.setdefault("raw_proyecto", raw_project)

    return ValidationSnapshot(
        taladro=taladro,
        proyecto=proyecto,
        collar=collar,
        surveys=surveys,
        lgg_runs=lgg_runs,
        est_structures=est_structures,
        rmr_rows=rmr_rows,
        ensayos_plt=ensayos_plt,
        metadata=metadata,
    )
