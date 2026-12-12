"""Shared parsing, Decimal arithmetic helpers, and prepared per-row state for LGG (02_01)."""
from __future__ import annotations

import math
import re
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any, Callable, Dict, Iterable, List, Mapping, Optional, Tuple

from app.core.campana_service import MIN_CAMPANA_YEAR, max_campana_year
from app.validation.contracts import (
    FieldStatus,
    Operation,
    PreparedField,
    RuleFinding,
    RuleSpec,
    ValidationSnapshot,
)
from app.validation.engine import EvaluatorResult, make_finding
from app.validation.policy import PolicyCatalogs, ProjectLithologyIndex, resolve_strict_project_key
from app.validation.rounding import (
    parse_integer_field,
    parse_numeric_field,
    parse_text_field,
    round_half_up,
)

EXCEPTED_THICK_STRUCTS = frozenset({"RF", "F-10", "F+10", "SZ", "BED", "VN"})
ROCK_COV_STRUCTS = frozenset({"VN", "BED", "SZ"})
ROCK_ZERO_REC_STRUCTS = frozenset({"F-10", "JN", "BED", "VN", "CON", "DQ"})
HIGH_STRENGTHS_ZERO_REC = frozenset({"R3", "R4", "R5", "R6"})
LOW_RQD_STRENGTHS = frozenset({"R5", "R6"})
HIGH_RQD_STRENGTHS = frozenset({"R0", "R1"})
HIGH_WEATHERING_ZERO_REC = frozenset({"SWD", "UWF"})
CWC_RS = frozenset({"CWC", "RS"})
COMPETENT_LITO2 = frozenset({"GSK", "PSK", "MSK", "ESK", "HFL", "QZT", "EPG", "EGT"})

MAX_RUN_LEN = Decimal("1.60")
DEEP_THRESHOLD = Decimal("750.00")
MIN_RQD_POSITIVE = Decimal("0.10")
PCT_HIGH_RQD = Decimal("80")
PCT_LOW_RQD = Decimal("20")
MIN_REC_FOR_FRAC = Decimal("0.50")
PCT_REC_HIGH = Decimal("0.80")
FRAC_DENSITY_HIGH = Decimal("10")
FRAC_DENSITY_LOW = Decimal("2")
FRAC_HIGH_COUNT = 50
FRAC_MAX_COUNT = 99
JRC_MAX = Decimal("20")
MILLI = Decimal("1000")

_CAMPANA_RE = re.compile(r"^(?:CAMPA[NÑ]A\s+)?(\d{4})$", re.IGNORECASE)


def to_dec(pf: PreparedField) -> Optional[Decimal]:
    """Convert a VALID PreparedField into exact Decimal for binary-noise-free boundary checks."""
    if not pf.is_valid or pf.value is None:
        return None
    if isinstance(pf.raw, (int, float)) and not isinstance(pf.raw, bool):
        f = float(pf.raw)
        if not math.isfinite(f):
            return None
        return Decimal(str(round(f, 10)))
    try:
        s = str(pf.raw).strip()
        return Decimal(s)
    except (InvalidOperation, ValueError):
        try:
            return Decimal(str(round(float(pf.value), 10)))
        except (InvalidOperation, ValueError, TypeError):
            return None


def expected_frf(lrf_dec: Decimal) -> int:
    """Compute official FRF integer value from valid non-negative LRF (m)."""
    if lrf_dec == 0:
        return 0
    lrf_cm = int(round_half_up(lrf_dec * Decimal("100"), 0))
    return (lrf_cm // 5) + 1


def parse_campana_year(raw: Any) -> Tuple[FieldStatus, Optional[int], bool]:
    """
    Parse campana into (FieldStatus, year_int_or_None, is_out_of_range_or_bad_format).
    EMPTY: blank/whitespace/None/NaN/N/A; NO_DATA: -1; VALID: int in MIN_CAMPANA_YEAR..max_campana_year();
    INVALID: malformed, decimal, or year outside [MIN_CAMPANA_YEAR, max_campana_year()].
    """
    upper_year = max_campana_year()
    if raw is None:
        return FieldStatus.EMPTY, None, False
    if isinstance(raw, bool):
        return FieldStatus.INVALID, None, True
    if isinstance(raw, (int, float)):
        f = float(raw)
        if math.isnan(f):
            return FieldStatus.EMPTY, None, False
        if not math.isfinite(f):
            return FieldStatus.INVALID, None, True
        if abs(f + 1.0) < 1e-9:
            return FieldStatus.NO_DATA, None, False
        if not f.is_integer():
            return FieldStatus.INVALID, None, True
        year = int(round(f))
        if MIN_CAMPANA_YEAR <= year <= upper_year:
            return FieldStatus.VALID, year, False
        return FieldStatus.INVALID, year, True

    text = str(raw).strip()
    if text == "" or text.upper() in {"NONE", "NULL", "NAN", "N/A", "UNDEFINED", "SIN-CAMPANA"}:
        return FieldStatus.EMPTY, None, False
    if text in {"-1", "-1.0", "-1.00"}:
        return FieldStatus.NO_DATA, None, False

    m = _CAMPANA_RE.match(text)
    if not m:
        # Check float representation like "2026.0" vs "2026.5"
        try:
            dec = Decimal(text)
            if dec == -1:
                return FieldStatus.NO_DATA, None, False
            if dec == dec.to_integral_value():
                year = int(dec)
                if MIN_CAMPANA_YEAR <= year <= upper_year:
                    return FieldStatus.VALID, year, False
                return FieldStatus.INVALID, year, True
        except InvalidOperation:
            pass
        return FieldStatus.INVALID, None, True

    year = int(m.group(1))
    if MIN_CAMPANA_YEAR <= year <= upper_year:
        return FieldStatus.VALID, year, False
    return FieldStatus.INVALID, year, True


@dataclass(frozen=True)
class LggPreparedRow:
    index: int
    row_excel: int
    raw: Mapping[str, Any]
    campania_label: str
    geotecnico_label: str
    celda_padre: str
    celda_hija: str

    # Geometry & recovery numeric PreparedFields + Decimals
    de: PreparedField
    de_dec: Optional[Decimal]
    a: PreparedField
    a_dec: Optional[Decimal]
    perf_dec: Optional[Decimal]
    valid_run_geom: bool  # 0 < a - de <= 1.60

    rec: PreparedField
    rec_dec: Optional[Decimal]
    valid_rec_phys: bool  # valid_run_geom and 0 <= rec <= perf

    rqd: PreparedField
    rqd_dec: Optional[Decimal]
    valid_rqd_phys: bool  # valid_rec_phys, rqd >= 0, rqd == 0 or >= 0.10, rqd <= rec
    rqd_pct: Optional[Decimal]

    lrf: PreparedField
    lrf_dec: Optional[Decimal]
    valid_lrf_phys: bool  # valid_run_geom and 0 <= lrf <= perf

    small_frag: PreparedField
    small_frag_dec: Optional[Decimal]
    valid_small_phys: bool  # valid_run_geom, 0 <= small_frag <= rec (or perf if rec missing/invalid)

    frf: PreparedField
    frf_int_pf: PreparedField

    # Fracture counts
    frac_nat: PreparedField
    frac_buz30: PreparedField
    frac_buz60: PreparedField
    frac_buz90: PreparedField
    any_frac_pos: bool

    # Categorical & geomechanical fields
    lito1: PreparedField
    lito2: PreparedField
    lito3: PreparedField
    lito_combo: Optional[Dict[str, Any]]
    is_coverage: bool

    resistencia: PreparedField
    resistencia_valid_code: bool

    tipo_est1: PreparedField
    est1_valid_code: bool
    tipo_est2: PreparedField
    est2_valid_code: bool

    intemperismo: PreparedField
    intemp_valid_code: bool

    relleno1: PreparedField
    rel1_canon: Optional[str]  # canonical code when mineral or 'cwf'; None otherwise
    rel1_is_mineral: bool

    relleno2: PreparedField
    rel2_canon: Optional[str]
    rel2_is_mineral: bool

    abertura: PreparedField
    abertura_dec: Optional[Decimal]
    espesor: PreparedField
    espesor_dec: Optional[Decimal]

    rugosidad_num: PreparedField
    rugosidad_int: PreparedField
    jrc10: PreparedField
    jrc10_dec: Optional[Decimal]
    jrc10_int_val: Optional[int]

    agua_obs: PreparedField
    agua_valid_code: bool

    has_turno_col: bool
    turno: PreparedField

    comentarios: PreparedField
    geologo: PreparedField

    campana_raw: Any
    campana_status: FieldStatus
    campana_year: Optional[int]


def _normalize_catalog_code(
    raw: Any,
    canonical_lower_map: Optional[Mapping[str, str]] = None,
    allowed_set: Optional[frozenset[str]] = None,
) -> Tuple[PreparedField, Optional[str], bool]:
    pf = parse_text_field(raw, uppercase=False, treat_null_literals_as_empty=False)
    if pf.is_empty:
        return pf, None, False
    if pf.is_no_data:
        return pf, "-1", False
    text = str(pf.value)
    if canonical_lower_map is not None:
        canon = canonical_lower_map.get(text.lower())
        if canon is not None:
            return PreparedField(raw=pf.raw, status=FieldStatus.VALID, value=canon), canon, True
        return PreparedField(raw=pf.raw, status=FieldStatus.VALID, value=text), None, False
    upper = text.upper()
    pf_up = PreparedField(raw=pf.raw, status=FieldStatus.VALID, value=upper)
    if allowed_set is not None:
        return pf_up, upper if upper in allowed_set else None, upper in allowed_set
    return pf_up, upper, True


def _prepare_row(
    idx: int,
    raw: Mapping[str, Any],
    snapshot: ValidationSnapshot,
    policy: PolicyCatalogs,
    proj_idx: Optional[ProjectLithologyIndex],
) -> LggPreparedRow:
    row_excel = int(raw.get("fila_excel") or raw.get("_row_excel") or (idx + 1))

    de_pf = parse_numeric_field(raw.get("de"))
    de_dec = to_dec(de_pf) if de_pf.is_valid else None
    a_pf = parse_numeric_field(raw.get("a"))
    a_dec = to_dec(a_pf) if a_pf.is_valid else None

    perf_dec: Optional[Decimal] = None
    valid_run_geom = False
    if de_dec is not None and a_dec is not None and de_dec >= 0 and a_dec >= 0:
        perf_dec = a_dec - de_dec
        if Decimal("0") < perf_dec <= MAX_RUN_LEN:
            valid_run_geom = True

    rec_pf = parse_numeric_field(raw.get("rec_m"))
    rec_dec = to_dec(rec_pf) if rec_pf.is_valid else None
    valid_rec_phys = bool(valid_run_geom and rec_dec is not None and Decimal("0") <= rec_dec <= perf_dec)

    rqd_pf = parse_numeric_field(raw.get("rqd_m"))
    rqd_dec = to_dec(rqd_pf) if rqd_pf.is_valid else None
    valid_rqd_phys = bool(
        valid_rec_phys
        and rqd_dec is not None
        and rqd_dec >= Decimal("0")
        and (rqd_dec == Decimal("0") or rqd_dec >= MIN_RQD_POSITIVE)
        and rqd_dec <= rec_dec
    )
    rqd_pct: Optional[Decimal] = None
    if valid_rqd_phys and perf_dec and rqd_dec is not None:
        rqd_pct = (Decimal("100") * rqd_dec) / perf_dec

    lrf_pf = parse_numeric_field(raw.get("lrf_m"))
    lrf_dec = to_dec(lrf_pf) if lrf_pf.is_valid else None
    valid_lrf_phys = bool(valid_run_geom and lrf_dec is not None and Decimal("0") <= lrf_dec <= perf_dec)

    sf_pf = parse_numeric_field(raw.get("small_frag_m"))
    sf_dec = to_dec(sf_pf) if sf_pf.is_valid else None
    sf_cap = rec_dec if valid_rec_phys else perf_dec
    valid_small_phys = bool(
        valid_run_geom and sf_dec is not None and sf_cap is not None and Decimal("0") <= sf_dec <= sf_cap
    )

    frf_pf = parse_numeric_field(raw.get("frf"))
    frf_int_pf = parse_integer_field(raw.get("frf"))

    fn_pf = parse_integer_field(raw.get("frac_nat"))
    b30_pf = parse_integer_field(raw.get("frac_buz30"))
    b60_pf = parse_integer_field(raw.get("frac_buz60"))
    b90_pf = parse_integer_field(raw.get("frac_buz90"))
    any_frac_pos = any(p.is_valid and int(p.value) > 0 for p in (fn_pf, b30_pf, b60_pf, b90_pf))

    lito1_pf = parse_text_field(raw.get("lito1"), uppercase=True, treat_null_literals_as_empty=False)
    lito2_pf = parse_text_field(raw.get("lito2"), uppercase=True, treat_null_literals_as_empty=False)
    lito3_pf = parse_text_field(raw.get("lito3"), uppercase=True, treat_null_literals_as_empty=False)

    lito_combo: Optional[Dict[str, Any]] = None
    is_coverage = False
    if proj_idx is not None:
        if lito1_pf.is_valid and lito1_pf.value in proj_idx.coverage_codes:
            is_coverage = True
        if lito1_pf.is_valid and lito2_pf.is_valid and lito3_pf.is_valid:
            lito_combo = proj_idx.triples.get(
                (str(lito1_pf.value), str(lito2_pf.value), str(lito3_pf.value))
            )

    res_pf, _, res_valid = _normalize_catalog_code(raw.get("resistencia"), allowed_set=policy.strengths)
    est1_pf, _, est1_valid = _normalize_catalog_code(raw.get("tipo_est1"), allowed_set=policy.structures)
    est2_pf, _, est2_valid = _normalize_catalog_code(raw.get("tipo_est2"), allowed_set=policy.structures)
    intemp_pf, _, intemp_valid = _normalize_catalog_code(
        raw.get("intemperismo"), allowed_set=policy.weathering
    )

    rel1_pf, rel1_canon, _ = _normalize_catalog_code(
        raw.get("relleno1"), canonical_lower_map=policy.filling_canonical
    )
    rel1_is_mineral = bool(
        not rel1_pf.is_no_data and rel1_canon is not None and rel1_canon != policy.filling_clean
    )

    rel2_pf, rel2_canon, _ = _normalize_catalog_code(
        raw.get("relleno2"), canonical_lower_map=policy.filling_canonical
    )
    rel2_is_mineral = bool(
        not rel2_pf.is_no_data and rel2_canon is not None and rel2_canon != policy.filling_clean
    )

    ab_pf = parse_numeric_field(raw.get("abertura"))
    ab_dec = to_dec(ab_pf) if ab_pf.is_valid else None
    esp_pf = parse_numeric_field(raw.get("espesor"))
    esp_dec = to_dec(esp_pf) if esp_pf.is_valid else None

    rug_num_pf = parse_numeric_field(raw.get("rugosidad"))
    rug_int_pf = parse_integer_field(raw.get("rugosidad"))

    jrc_pf = parse_numeric_field(raw.get("jrc10"))
    jrc_dec = to_dec(jrc_pf) if jrc_pf.is_valid else None
    jrc_int_val: Optional[int] = None
    if jrc_dec is not None and jrc_dec == jrc_dec.to_integral_value():
        jrc_int_val = int(jrc_dec)

    agua_pf, _, agua_valid = _normalize_catalog_code(raw.get("agua_obs"), allowed_set=policy.water)

    has_turno_col = "turno" in raw and bool(raw.get("_has_turno_col", True))
    turno_pf = parse_text_field(
        raw.get("turno"), uppercase=True, treat_null_literals_as_empty=False
    )

    com_pf = parse_text_field(
        raw.get("comentarios"), uppercase=False, collapse_newlines=True, treat_null_literals_as_empty=True
    )

    is_excel_source = str(snapshot.metadata.get("source") or "").startswith("excel")
    raw_geo = raw.get("geologo")
    if raw_geo is None and not is_excel_source:
        raw_geo = snapshot.collar.get("geologo") or snapshot.collar.get("geologo_principal")
    geo_pf = parse_text_field(raw_geo, uppercase=True, treat_null_literals_as_empty=True)

    raw_camp = raw.get("campana")
    if raw_camp is None and not is_excel_source:
        raw_camp = snapshot.collar.get("campana")
    camp_status, camp_year, _ = parse_campana_year(raw_camp)

    camp_label = str(camp_year) if camp_year is not None else str(raw_camp or "N/A").strip() or "N/A"
    geo_label = str(geo_pf.value or "N/A") if geo_pf.is_valid else "N/A"
    celda_padre = str(raw.get("_celda_padre") or snapshot.taladro or "").strip()
    celda_hija = str(raw.get("_celda_hija") or "").strip()

    return LggPreparedRow(
        index=idx,
        row_excel=row_excel,
        raw=raw,
        campania_label=camp_label,
        geotecnico_label=geo_label,
        celda_padre=celda_padre,
        celda_hija=celda_hija,
        de=de_pf,
        de_dec=de_dec,
        a=a_pf,
        a_dec=a_dec,
        perf_dec=perf_dec,
        valid_run_geom=valid_run_geom,
        rec=rec_pf,
        rec_dec=rec_dec,
        valid_rec_phys=valid_rec_phys,
        rqd=rqd_pf,
        rqd_dec=rqd_dec,
        valid_rqd_phys=valid_rqd_phys,
        rqd_pct=rqd_pct,
        lrf=lrf_pf,
        lrf_dec=lrf_dec,
        valid_lrf_phys=valid_lrf_phys,
        small_frag=sf_pf,
        small_frag_dec=sf_dec,
        valid_small_phys=valid_small_phys,
        frf=frf_pf,
        frf_int_pf=frf_int_pf,
        frac_nat=fn_pf,
        frac_buz30=b30_pf,
        frac_buz60=b60_pf,
        frac_buz90=b90_pf,
        any_frac_pos=any_frac_pos,
        lito1=lito1_pf,
        lito2=lito2_pf,
        lito3=lito3_pf,
        lito_combo=lito_combo,
        is_coverage=is_coverage,
        resistencia=res_pf,
        resistencia_valid_code=res_valid,
        tipo_est1=est1_pf,
        est1_valid_code=est1_valid,
        tipo_est2=est2_pf,
        est2_valid_code=est2_valid,
        intemperismo=intemp_pf,
        intemp_valid_code=intemp_valid,
        relleno1=rel1_pf,
        rel1_canon=rel1_canon,
        rel1_is_mineral=rel1_is_mineral,
        relleno2=rel2_pf,
        rel2_canon=rel2_canon,
        rel2_is_mineral=rel2_is_mineral,
        abertura=ab_pf,
        abertura_dec=ab_dec,
        espesor=esp_pf,
        espesor_dec=esp_dec,
        rugosidad_num=rug_num_pf,
        rugosidad_int=rug_int_pf,
        jrc10=jrc_pf,
        jrc10_dec=jrc_dec,
        jrc10_int_val=jrc_int_val,
        agua_obs=agua_pf,
        agua_valid_code=agua_valid,
        has_turno_col=has_turno_col,
        turno=turno_pf,
        comentarios=com_pf,
        geologo=geo_pf,
        campana_raw=raw_camp,
        campana_status=camp_status,
        campana_year=camp_year,
    )


def prepare_lgg_context(
    snapshot: ValidationSnapshot,
    policy: PolicyCatalogs,
) -> Tuple[Optional[ProjectLithologyIndex], List[LggPreparedRow]]:
    """Build or retrieve cached per-snapshot prepared LGG rows for rule evaluation."""
    cache = snapshot.metadata.get("_lgg_cache")
    if isinstance(cache, tuple) and len(cache) == 3 and cache[2] == len(snapshot.lgg_runs):
        return cache[0], cache[1]

    if "raw_proyecto" in snapshot.metadata:
        raw_proj = snapshot.metadata.get("raw_proyecto")
    else:
        raw_proj = snapshot.collar.get("proyecto") or snapshot.proyecto
    strict_key = resolve_strict_project_key(raw_proj)
    proj_idx = policy.projects.get(strict_key) if strict_key else None

    rows = [
        _prepare_row(idx, r, snapshot, policy, proj_idx)
        for idx, r in enumerate(snapshot.lgg_runs)
    ]
    snapshot.metadata["_lgg_cache"] = (proj_idx, rows, len(snapshot.lgg_runs))
    return proj_idx, rows


LggRowChecker = Callable[
    [LggPreparedRow, int, List[LggPreparedRow], Optional[ProjectLithologyIndex], PolicyCatalogs, RuleSpec, Operation],
    Tuple[Iterable[RuleFinding], bool],
]


def evaluate_lgg_rows(
    snapshot: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    operation: Operation,
    checker: LggRowChecker,
) -> EvaluatorResult:
    """Shared tri-state row-loop runner preventing boilerplate duplication across LGG rules."""
    proj_idx, rows = prepare_lgg_context(snapshot, policy)
    if not rows:
        return EvaluatorResult.valid()

    all_findings: List[RuleFinding] = []
    indet_count = 0
    for idx, row in enumerate(rows):
        row_findings, is_indet = checker(row, idx, rows, proj_idx, policy, rule, operation)
        if row_findings:
            all_findings.extend(row_findings)
        if is_indet:
            indet_count += 1

    if all_findings:
        return EvaluatorResult.error(all_findings, indeterminate_count=indet_count)
    if indet_count > 0:
        return EvaluatorResult.indeterminate(count=indet_count)
    return EvaluatorResult.valid()


def lgg_finding(
    rule: RuleSpec,
    operation: Operation,
    row: LggPreparedRow,
    mensaje: str,
    *,
    field_override: Optional[str] = None,
    valor_actual: Any = None,
) -> RuleFinding:
    """Create a normalized LGG RuleFinding targeting the exact cell/fieldId."""
    target_field = field_override or rule.field
    return make_finding(
        rule,
        operation,
        mensaje,
        field=target_field,
        valor_actual=valor_actual,
        row_index=row.index,
        row_excel=row.row_excel,
        entity_id=f"lgg-row-{row.index}",
        celda_padre=row.celda_padre,
        celda_hija=row.celda_hija,
        field_id=f"lgg-cell-{target_field}-{row.index}",
        campania=row.campania_label,
        geotecnico=row.geotecnico_label,
    )
