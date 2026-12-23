"""Adapter translating openpyxl Excel reader outputs into SSOT ValidationSnapshots."""
from __future__ import annotations

from typing import Any, Dict, Iterable, List, Mapping, Optional, Set, Tuple

from app.validation.contracts import Operation, ValidationSnapshot
from app.validation.service import ValidationService, get_validation_service

EXCEL_LGG_FIELDS: Tuple[str, ...] = (
    "corrida",
    "de",
    "a",
    "rec_m",
    "rqd_m",
    "lrf_m",
    "frf",
    "small_frag_m",
    "frac_nat",
    "frac_buz30",
    "frac_buz60",
    "frac_buz90",
    "lito1",
    "lito2",
    "lito3",
    "resistencia",
    "tipo_est1",
    "tipo_est2",
    "intemperismo",
    "relleno1",
    "relleno2",
    "abertura",
    "espesor",
    "rugosidad",
    "jrc10",
    "agua_obs",
    "turno",
    "comentarios",
    "geologo",
    "campana",
    "proyecto",
)

EXCEL_EST_FIELDS: Tuple[str, ...] = (
    "taladro",
    "de",
    "a",
    "profundidad",
    "lito1",
    "lito2",
    "lito3",
    "tipo_estructura",
    "alfa",
    "beta",
    "dip",
    "azimuth",
    "forma",
    "rugosidad",
    "jrc10",
    "abertura",
    "weathering",
    "espesor",
    "relleno1",
    "relleno2",
    "dureza_pared",
    "agua",
    "geotecnico",
    "comentario",
    "campana",
    "proyecto",
    "corrida",
)

EXCEL_RMR_FIELDS: Tuple[str, ...] = (
    "sondaje", "taladro", "corrida", "logueador", "fecha",
    "lito1", "lito2", "lito3",
    "de", "a", "long_corrida", "rec_m", "rec_pct", "rqd_m", "rqd_pct",
    "lrf_m", "frf", "frac_nat", "total_frac", "ff_1m", "espaciamiento_mm",
    "resistencia", "tipo_estructura", "abertura_mm", "rugosidad", "relleno",
    "clasificacion_relleno", "intemperismo", "jrc10", "espesor_relleno", "presencia_agua",
    "r76_resistencia", "r76_rqd", "r76_espaciamiento", "r76_abertura", "r76_rugosidad",
    "r76_relleno", "r76_intemperismo", "r76_persistencia", "r76_juntas", "r76_agua",
    "rmr76", "r76_calidad_roca", "r76_litologia",
    "r89_resistencia", "r89_rqd", "r89_espaciamiento", "r89_abertura", "r89_rugosidad",
    "r89_relleno", "r89_intemperismo", "r89_persistencia", "r89_juntas", "r89_agua",
    "rmr89", "r89_calidad_roca", "campana",
)


def _normalize_excel_structure_j(raw_val: Any) -> Any:
    """§§16-17 Excel import translation (tipo_est1.TRN.2, tipo_est2.TRN.1): standalone 'J' -> 'JN'."""
    if isinstance(raw_val, str) and raw_val.strip().upper() == "J":
        return "JN"
    return raw_val


def normalize_excel_lgg_row(
    run: Mapping[str, Any],
    *,
    index: int = 0,
    l_map: Optional[Mapping[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Reconstruct an un-coerced LGG row dict from read_lgg_sheet() output.
    Uses `_raw_dict` first so -1 is never masked as None/0 and blank strings remain intact.
    """
    raw_dict = run.get("_raw_dict") if isinstance(run.get("_raw_dict"), Mapping) else None
    out: Dict[str, Any] = {}

    for field in EXCEL_LGG_FIELDS:
        if raw_dict is not None and field in raw_dict:
            val = raw_dict.get(field)
        else:
            val = run.get(field)

        if field in ("tipo_est1", "tipo_est2"):
            val = _normalize_excel_structure_j(val)
        out[field] = val

    taladro = str(run.get("taladro") or run.get("_celda_padre") or "").strip()
    corrida_val = out.get("corrida")
    fila_excel = int(run.get("_fila_excel") or run.get("fila_excel") or (index + 1))

    out["fila_excel"] = fila_excel
    out["_celda_padre"] = str(run.get("_celda_padre") or taladro or "").strip()
    default_hija = f"{taladro}-C{corrida_val}" if corrida_val not in (None, "") else f"{taladro}-F{fila_excel}"
    out["_celda_hija"] = str(run.get("_celda_hija") or default_hija).strip()
    out["_has_turno_col"] = bool("turno" in l_map) if l_map is not None else bool("turno" in (raw_dict or run))
    out["_has_small_frag_col"] = bool("small_frag_m" in l_map) if l_map is not None else True
    return out


def snapshot_from_excel_lgg_runs(
    taladro: str,
    runs: Iterable[Mapping[str, Any]],
    *,
    l_map: Optional[Mapping[str, Any]] = None,
    default_proyecto: str = "",
) -> ValidationSnapshot:
    """Build an immutable SSOT ValidationSnapshot for one drillhole's Excel LGG runs."""
    adapted_rows: List[Dict[str, Any]] = []
    raw_proyecto = ""

    for idx, run in enumerate(runs):
        row = normalize_excel_lgg_row(run, index=idx, l_map=l_map)
        adapted_rows.append(row)
        if not raw_proyecto:
            cand = str(row.get("proyecto") or "").strip()
            if cand and cand.upper() not in {"NONE", "NULL", "NAN", "N/A"}:
                raw_proyecto = cand

    if not raw_proyecto and default_proyecto:
        raw_proyecto = str(default_proyecto).strip()

    return ValidationSnapshot(
        taladro=str(taladro or "").strip(),
        proyecto=raw_proyecto,
        collar={"taladro": str(taladro or "").strip(), "proyecto": raw_proyecto},
        lgg_runs=adapted_rows,
        metadata={"raw_proyecto": raw_proyecto, "source": "excel_lgg"},
    )


def evaluate_excel_lgg_runs(
    lgg_runs_by_taladro: Mapping[str, Iterable[Mapping[str, Any]]],
    *,
    l_map: Optional[Mapping[str, Any]] = None,
    default_proyecto: str = "",
    service: Optional[ValidationService] = None,
) -> Tuple[List[Dict[str, Any]], Set[int]]:
    """
    Evaluate all Excel LGG runs grouped by drillhole via SSOT Operation.EXCEL_REVIEW.
    Returns (back_incidencias, rows_with_alert).
    """
    svc = service or get_validation_service()
    findings_out: List[Dict[str, Any]] = []
    rows_with_alert: Set[int] = set()

    for taladro, runs in lgg_runs_by_taladro.items():
        snap = snapshot_from_excel_lgg_runs(
            taladro, runs, l_map=l_map, default_proyecto=default_proyecto
        )
        res = svc.evaluate_taladro(snap, Operation.EXCEL_REVIEW, include_modules={"LGG"})
        for finding in res.findings:
            if finding.module != "LGG":
                continue
            back = finding.to_back_dict()
            findings_out.append(back)
            if back.get("tipo_incidencia") == "ALERTA" and int(back.get("fila_excel") or 0) > 0:
                rows_with_alert.add(int(back["fila_excel"]))

    return findings_out, rows_with_alert


def normalize_excel_est_row(
    struct_row: Mapping[str, Any],
    *,
    index: int = 0,
) -> Dict[str, Any]:
    """
    Reconstruct an un-coerced EST row dict from read_est_sheet() output.
    Uses `_raw_dict` first so -1 is preserved and fields left out of top-level summary remain accessible.
    """
    raw_dict = struct_row.get("_raw_dict") if isinstance(struct_row.get("_raw_dict"), Mapping) else None
    out: Dict[str, Any] = {}

    for field in EXCEL_EST_FIELDS:
        if raw_dict is not None and field in raw_dict:
            val = raw_dict.get(field)
        else:
            val = struct_row.get(field)

        if field == "tipo_estructura":
            val = _normalize_excel_structure_j(val)
        out[field] = val

    taladro = str(out.get("taladro") or struct_row.get("taladro") or struct_row.get("_celda_padre") or "").strip()
    fila_excel = int(struct_row.get("_fila_excel") or struct_row.get("fila_excel") or (index + 1))

    out["fila_excel"] = fila_excel
    out["_celda_padre"] = str(struct_row.get("_celda_padre") or taladro or "").strip()
    default_hija = f"{taladro}-E{fila_excel}" if taladro else f"E{fila_excel}"
    out["_celda_hija"] = str(struct_row.get("_celda_hija") or default_hija).strip()
    return out


def snapshot_from_excel_est_structures(
    taladro: str,
    structures: Iterable[Mapping[str, Any]],
    lgg_runs: Iterable[Mapping[str, Any]] = (),
    *,
    l_map: Optional[Mapping[str, Any]] = None,
    default_proyecto: str = "",
) -> ValidationSnapshot:
    """Build an immutable SSOT ValidationSnapshot for one drillhole's Excel EST rows + its LGG runs."""
    adapted_est: List[Dict[str, Any]] = []
    adapted_lgg: List[Dict[str, Any]] = []
    raw_proyecto = ""

    for idx, s in enumerate(structures):
        row = normalize_excel_est_row(s, index=idx)
        adapted_est.append(row)
        if not raw_proyecto:
            cand = str(row.get("proyecto") or "").strip()
            if cand and cand.upper() not in {"NONE", "NULL", "NAN", "N/A"}:
                raw_proyecto = cand

    for idx, run in enumerate(lgg_runs):
        l_row = normalize_excel_lgg_row(run, index=idx, l_map=l_map)
        adapted_lgg.append(l_row)
        if not raw_proyecto:
            cand = str(l_row.get("proyecto") or "").strip()
            if cand and cand.upper() not in {"NONE", "NULL", "NAN", "N/A"}:
                raw_proyecto = cand

    if not raw_proyecto and default_proyecto:
        raw_proyecto = str(default_proyecto).strip()

    return ValidationSnapshot(
        taladro=str(taladro or "").strip(),
        proyecto=raw_proyecto,
        collar={"taladro": str(taladro or "").strip(), "proyecto": raw_proyecto},
        lgg_runs=adapted_lgg,
        est_structures=adapted_est,
        metadata={"raw_proyecto": raw_proyecto, "source": "excel_est"},
    )


def evaluate_excel_est_structures(
    est_by_taladro: Mapping[str, Iterable[Mapping[str, Any]]],
    lgg_runs_by_taladro: Mapping[str, Iterable[Mapping[str, Any]]],
    *,
    l_map: Optional[Mapping[str, Any]] = None,
    default_proyecto: str = "",
    service: Optional[ValidationService] = None,
) -> Tuple[List[Dict[str, Any]], Set[int]]:
    """
    Evaluate all Excel EST rows grouped by drillhole via SSOT Operation.EXCEL_REVIEW.
    Returns (back_incidencias, rows_with_alert).
    """
    svc = service or get_validation_service()
    findings_out: List[Dict[str, Any]] = []
    rows_with_alert: Set[int] = set()

    lgg_by_norm: Dict[str, Iterable[Mapping[str, Any]]] = {}
    for k, v in lgg_runs_by_taladro.items():
        norm_k = str(k or "").strip().upper()
        if norm_k:
            lgg_by_norm.setdefault(norm_k, v)

    for taladro, structs in est_by_taladro.items():
        norm_t = str(taladro or "").strip().upper()
        matching_lgg = lgg_runs_by_taladro.get(taladro)
        if matching_lgg is None:
            matching_lgg = lgg_by_norm.get(norm_t, ())
        snap = snapshot_from_excel_est_structures(
            taladro,
            structs,
            matching_lgg,
            l_map=l_map,
            default_proyecto=default_proyecto,
        )
        res = svc.evaluate_taladro(snap, Operation.EXCEL_REVIEW, include_modules={"ESTRUCTURAL"})
        for finding in res.findings:
            if finding.module != "ESTRUCTURAL":
                continue
            back = finding.to_back_dict()
            findings_out.append(back)
            if back.get("tipo_incidencia") == "ALERTA" and int(back.get("fila_excel") or 0) > 0:
                rows_with_alert.add(int(back["fila_excel"]))

    return findings_out, rows_with_alert


def normalize_excel_rmr_row(
    rmr_row: Mapping[str, Any],
    *,
    index: int = 0,
) -> Dict[str, Any]:
    """
    Reconstruct an un-coerced RMR row dict from read_rmr_sheet() output.
    Uses `_raw_dict` first so formula errors (#VALUE!, CHECK, ERROR, FALSE), -1, and blanks stay verbatim.
    """
    raw_dict = rmr_row.get("_raw_dict") if isinstance(rmr_row.get("_raw_dict"), Mapping) else None
    out: Dict[str, Any] = {}

    for field in EXCEL_RMR_FIELDS:
        if raw_dict is not None and field in raw_dict:
            val = raw_dict.get(field)
        else:
            val = rmr_row.get(field)
        if field == "tipo_estructura":
            val = _normalize_excel_structure_j(val)
        out[field] = val

    taladro = str(out.get("sondaje") or out.get("taladro") or rmr_row.get("_celda_padre") or "").strip()
    fila_excel = int(rmr_row.get("_fila_excel") or rmr_row.get("fila_excel") or (index + 1))
    corrida_val = rmr_row.get("corrida")
    corr_lbl = corrida_val if corrida_val not in (None, "", 0) else fila_excel

    out["fila_excel"] = fila_excel
    out["_celda_padre"] = str(rmr_row.get("_celda_padre") or taladro or "").strip()
    default_hija = f"{taladro}-RMR{corr_lbl}" if taladro else f"RMR{fila_excel}"
    out["_celda_hija"] = str(rmr_row.get("_celda_hija") or default_hija).strip()
    out["_has_campana_col"] = bool(rmr_row["_has_campana_col"]) if "_has_campana_col" in rmr_row else True
    return out


def snapshot_from_excel_rmr_rows(
    taladro: str,
    rmr_rows: Iterable[Mapping[str, Any]],
    lgg_runs: Iterable[Mapping[str, Any]] = (),
    *,
    dry_threshold: Optional[float] = None,
    nf_threshold: Optional[float] = None,
    has_lgg_sheet: bool = True,
) -> ValidationSnapshot:
    """Build an immutable SSOT ValidationSnapshot for one drillhole's Excel RMR rows + its LGG runs."""
    adapted_rmr = [normalize_excel_rmr_row(r, index=idx) for idx, r in enumerate(rmr_rows)]
    adapted_lgg = [normalize_excel_lgg_row(r, index=idx) for idx, r in enumerate(lgg_runs)]

    metadata: Dict[str, Any] = {"source": "excel_rmr", "has_lgg_sheet": has_lgg_sheet}
    if dry_threshold is not None and nf_threshold is not None:
        metadata["dry_threshold"] = dry_threshold
        metadata["nf_threshold"] = nf_threshold

    return ValidationSnapshot(
        taladro=str(taladro or "").strip(),
        proyecto="",
        collar={"taladro": str(taladro or "").strip()},
        lgg_runs=adapted_lgg,
        rmr_rows=adapted_rmr,
        metadata=metadata,
    )


def evaluate_excel_rmr_rows(
    rmr_by_taladro: Mapping[str, Iterable[Mapping[str, Any]]],
    lgg_runs: Iterable[Mapping[str, Any]] = (),
    *,
    lgg_runs_by_taladro: Optional[Mapping[str, Iterable[Mapping[str, Any]]]] = None,
    dry_threshold: Optional[float] = None,
    nf_threshold: Optional[float] = None,
    has_lgg_sheet: Optional[bool] = None,
    service: Optional[ValidationService] = None,
) -> Tuple[List[Dict[str, Any]], Set[int]]:
    """
    Evaluate all Excel RMR rows grouped by drillhole via SSOT Operation.EXCEL_REVIEW.
    Returns (back_incidencias, rows_with_alert).
    """
    svc = service or get_validation_service()
    findings_out: List[Dict[str, Any]] = []
    rows_with_alert: Set[int] = set()

    if lgg_runs_by_taladro is not None:
        lgg_by_norm: Dict[str, Iterable[Mapping[str, Any]]] = {}
        for k, v in lgg_runs_by_taladro.items():
            tk = str(k or "").strip().upper()
            if tk:
                lgg_by_norm.setdefault(tk, v)
        effective_has_lgg = bool(lgg_by_norm) if has_lgg_sheet is None else bool(has_lgg_sheet)
    else:
        lgg_list = list(lgg_runs or ())
        effective_has_lgg = bool(lgg_list) if has_lgg_sheet is None else bool(has_lgg_sheet)
        lgg_by_norm = {}
        for r in lgg_list:
            if isinstance(r, Mapping):
                tk = str(r.get("taladro") or r.get("_celda_padre") or "").strip().upper()
                if tk:
                    lgg_by_norm.setdefault(tk, []).append(r)

    for taladro, rmr_rows in rmr_by_taladro.items():
        norm_t = str(taladro or "").strip().upper()
        matching_lgg = (lgg_runs_by_taladro.get(taladro) if lgg_runs_by_taladro is not None else None)
        if matching_lgg is None:
            matching_lgg = lgg_by_norm.get(norm_t, ())
        snap = snapshot_from_excel_rmr_rows(
            taladro,
            rmr_rows,
            matching_lgg,
            dry_threshold=dry_threshold,
            nf_threshold=nf_threshold,
            has_lgg_sheet=effective_has_lgg,
        )
        res = svc.evaluate_taladro(snap, Operation.EXCEL_REVIEW, include_modules={"Validación RMR"})
        for finding in res.findings:
            if finding.module != "Validación RMR":
                continue
            back = finding.to_back_dict()
            findings_out.append(back)
            if back.get("tipo_incidencia") == "ALERTA" and int(back.get("fila_excel") or 0) > 0:
                rows_with_alert.add(int(back["fila_excel"]))

    return findings_out, rows_with_alert


def evaluate_excel_eoh_cruce(
    *,
    collar_data: Mapping[str, Optional[float]],
    survey_data: Mapping[str, Optional[float]],
    lgg_by_taladro: Mapping[str, List[Dict[str, Any]]],
    est_by_taladro: Optional[Mapping[str, List[Dict[str, Any]]]] = None,
    rmr_by_taladro: Optional[Mapping[str, List[Dict[str, Any]]]] = None,
    max_lgg: Optional[Mapping[str, float]] = None,
    max_est: Optional[Mapping[str, float]] = None,
    has_collar: bool = False,
    has_survey: bool = False,
    collar_meta: Optional[Mapping[str, Any]] = None,
    survey_meta: Optional[Mapping[str, Any]] = None,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """Run batch Cross-Module EOH evaluation (R301..R307 + D0..D9 summary) via SSOT."""
    from app.validation.evaluators.eoh import evaluate_batch_eoh_cruce

    return evaluate_batch_eoh_cruce(
        collar_data=collar_data,
        survey_data=survey_data,
        lgg_by_taladro=lgg_by_taladro,
        est_by_taladro=est_by_taladro,
        rmr_by_taladro=rmr_by_taladro,
        max_lgg=max_lgg,
        max_est=max_est,
        has_collar=has_collar,
        has_survey=has_survey,
        collar_meta=collar_meta,
        survey_meta=survey_meta,
    )
