"""HTTP endpoints exposing real-time SSOT validation preview and active rule catalog."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel, ConfigDict, Field

from app.validation.adapters.payload_adapter import snapshot_from_payload
from app.validation.contracts import Operation
from app.validation.service import get_validation_service


router = APIRouter(prefix="/api/validation", tags=["Validation"])


class TaladroPreviewRequest(BaseModel):
    """
    Loose schema accepting raw draft cell values (including '', '-1', malformed strings)
    so SSOT evaluators emit structured VACIO/ALERTA findings rather than 422 errors.
    """

    model_config = ConfigDict(extra="allow")

    request_id: str = ""
    draft_revision: int = 0
    taladro: str = ""
    name: str = ""
    proyecto: Optional[str] = None
    collar: Dict[str, Any] = Field(default_factory=dict)
    surveys: List[Dict[str, Any]] = Field(default_factory=list)
    corridas: List[Dict[str, Any]] = Field(default_factory=list)
    lgg_runs: List[Dict[str, Any]] = Field(default_factory=list)
    discontinuidades: List[Dict[str, Any]] = Field(default_factory=list)
    est_structures: List[Dict[str, Any]] = Field(default_factory=list)
    rmr_rows: List[Dict[str, Any]] = Field(default_factory=list)
    ensayos_plt: List[Dict[str, Any]] = Field(default_factory=list)
    metadata: Dict[str, Any] = Field(default_factory=dict)


@router.post("/taladro/preview")
def preview_taladro_validation(
    payload: TaladroPreviewRequest,
    scope: Literal["all", "core", "plt"] = Query("all"),
) -> Dict[str, Any]:
    """Evaluate a live in-memory taladro draft with zero database queries."""
    service = get_validation_service()
    raw = payload.model_dump()
    snapshot = snapshot_from_payload(raw)
    result = service.evaluate_taladro(
        snapshot,
        Operation.PREVIEW,
        request_id=payload.request_id,
        draft_revision=payload.draft_revision,
        scope=scope,
    )
    return result.to_preview_response()


@router.get("/rules")
def list_validation_rules() -> Dict[str, Any]:
    """Return active SSOT rule metadata, severities, and ruleset fingerprint."""
    return get_validation_service().list_rules_catalog()
