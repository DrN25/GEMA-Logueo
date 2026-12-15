from __future__ import annotations

import re
from typing import Any, Dict, List

from fastapi import APIRouter, Body, Depends
from fastapi.responses import Response

from app.reports.aggregator import build_individual_report_data
from app.reports.charts import figures_to_data_urls, render_all_report_figures
from app.reports.docx_builder import build_individual_docx_bytes, convert_docx_bytes_to_pdf_bytes
from app.reports.pdf_builder import build_individual_pdf_bytes
from app.validation.adapters.payload_adapter import snapshot_from_payload
from app.validation.contracts import Operation
from app.validation.service import ValidationService, get_validation_service

router = APIRouter(
    prefix="/api/reports",
    tags=["Reportes"],
)


def _safe_filename(taladro_name: str, ext: str) -> str:
    clean = re.sub(r"[^A-Za-z0-9._-]+", "_", str(taladro_name or "sondaje").strip())
    return f"Reporte_individual_{clean}.{ext}"


def _prepare_report_bundle(
    payload: Dict[str, Any],
    service: ValidationService,
) -> tuple[Dict[str, Any], Dict[str, bytes]]:
    snap = snapshot_from_payload(payload)
    val_result = service.evaluate_taladro(snap, Operation.SAVE)
    issues_dicts: List[Dict[str, Any]] = [
        {"severity": finding.severity.value, "rule_id": finding.rule_code, "message": finding.mensaje}
        for finding in val_result.findings
    ]
    report_data = build_individual_report_data(
        payload,
        policy=service.policy,
        validation_issues=issues_dicts,
    )
    figures = render_all_report_figures(report_data)
    return report_data, figures


@router.post("/individual/preview")
def preview_individual_report(
    payload: Dict[str, Any] = Body(...),
    service: ValidationService = Depends(get_validation_service),
):
    """Calcula las 5 secciones y los 3 gráficos PNG (base64) del Informe Técnico Individual."""
    report_data, figures = _prepare_report_bundle(payload, service)
    public_data = {k: v for k, v in report_data.items() if not k.startswith("_")}
    return {
        "report": public_data,
        "figures": figures_to_data_urls(figures),
    }


@router.post("/individual/docx")
def export_individual_report_docx(
    payload: Dict[str, Any] = Body(...),
    service: ValidationService = Depends(get_validation_service),
):
    """Genera y descarga el Informe Técnico Individual en formato DOCX usando la plantilla oficial."""
    report_data, figures = _prepare_report_bundle(payload, service)
    docx_bytes = build_individual_docx_bytes(report_data, figures)
    filename = _safe_filename(report_data["meta"]["codigo"], "docx")
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/individual/pdf")
def export_individual_report_pdf(
    payload: Dict[str, Any] = Body(...),
    service: ValidationService = Depends(get_validation_service),
):
    """Genera el PDF desde DOCX (Word/LibreOffice) o mediante motor Python nativo si no están disponibles."""
    report_data, figures = _prepare_report_bundle(payload, service)
    docx_bytes = build_individual_docx_bytes(report_data, figures)
    try:
        pdf_bytes = convert_docx_bytes_to_pdf_bytes(docx_bytes)
    except RuntimeError:
        pdf_bytes = build_individual_pdf_bytes(report_data, figures)
    filename = _safe_filename(report_data["meta"]["codigo"], "pdf")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
