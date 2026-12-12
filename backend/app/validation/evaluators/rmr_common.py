"""Shared row preparation, Excel error inspection, and policy-backed RMR calculations."""
from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from decimal import Decimal
import math
from typing import Any, Callable, Dict, Iterable, List, Mapping, Optional, Set, Tuple

from app.validation.contracts import (
    FieldStatus,
    Operation,
    PreparedField,
    RuleFinding,
    RuleSpec,
    ValidationSnapshot,
)
from app.validation.engine import EvaluatorResult, make_finding
from app.validation.evaluators.lgg_common import parse_campana_year, to_dec
from app.validation.policy import PolicyCatalogs
from app.validation.rounding import (
    parse_integer_field,
    parse_numeric_field,
    parse_text_field,
    round_half_up,
)

EXCEL_ERROR_TOKENS = frozenset({
    "#VALUE!", "#REF!", "#N/A", "#DIV/0!", "#NAME?", "#NUM!", "#NULL!",
    "ERROR", "CHECK", "REVISAR",
})

RMR_SCAN_FIELDS: Tuple[str, ...] = (
    "sondaje", "corrida", "logueador", "fecha",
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

TOL_DEC = Decimal("0.001")
TOL_LONG = Decimal("0.01")
TOL_PCT = Decimal("1")
TOL_SPACING = Decimal("2")
TOL_SUM = Decimal("0.5")


def is_excel_formula_error(val: Any) -> bool:
    if isinstance(val, bool) and val is False:
        return True
    if isinstance(val, str):
        return val.strip().upper() in EXCEL_ERROR_TOKENS
    return False


def rhu_dec(val: float | int | Decimal | None, decimals: int = 0) -> Decimal:
    return Decimal(str(round_half_up(val, decimals)))


def round_half_up_float(value: float, decimals: int = 0) -> Decimal:
    return Decimal(str(round_half_up(Decimal(repr(float(value))), decimals)))


def build_filling_class_lookup(policy: PolicyCatalogs) -> Dict[str, int]:
    lookup: Dict[str, int] = {}
    for code, info in policy.filling_classes.items():
        clase = int(info["clase"])
        lookup[code.strip().upper()] = clase
        for alias in info.get("aliases", []):
            lookup[str(alias).strip().upper()] = clase
    for alias_up, canon in policy.filling_aliases.items():
        if canon in policy.filling_classes:
            lookup[alias_up.strip().upper()] = int(policy.filling_classes[canon]["clase"])
    lookup.setdefault("EPIDOTA", 2)
    lookup.setdefault("EPÍDOTA", 2)
    lookup.setdefault("OXIDO DE COBRE", 2)
    lookup.setdefault("ÓXIDO DE COBRE", 2)
    lookup.setdefault("BRECHA DE FALLA", 2)
    return lookup


def build_filling_canon_lookup(policy: PolicyCatalogs) -> Dict[str, str]:
    lookup: Dict[str, str] = {}
    for code, info in policy.filling_classes.items():
        canon_up = code.strip().upper()
        lookup[canon_up] = canon_up
        for alias in info.get("aliases", []):
            lookup[str(alias).strip().upper()] = canon_up
    for alias_up, canon in policy.filling_aliases.items():
        lookup[alias_up.strip().upper()] = canon.strip().upper()
    return lookup


def expected_rqd_rating(rqd_pct: Decimal) -> int:
    p = float(rqd_pct)
    val = -0.000006 * (p ** 3) + 0.0015 * (p ** 2) + 0.0806 * p + 3.0282
    return int(round_half_up(Decimal(repr(val)), 0))


def expected_spacing_rating_76(spacing_mm: Decimal) -> int:
    s = float(spacing_mm)
    if s <= 50.0:
        return 5
    if s >= 3000.0:
        return 30
    val = 6.038 * math.log(s) - 19.63
    return int(round_half_up(Decimal(repr(val)), 0))


def expected_spacing_rating_89(spacing_mm: Decimal) -> int:
    s = float(spacing_mm)
    if s < 850.0:
        val = -0.000005 * (s ** 2) + 0.0136 * s + 5.2849
    else:
        val = 0.0056 * s + 8.8775
    return int(round_half_up(Decimal(repr(val)), 0))


def expected_aperture_ratings(abertura_mm: Decimal) -> Tuple[int, int]:
    if abertura_mm == 0:
        return 5, 6
    if abertura_mm < Decimal("0.1"):
        return 4, 5
    if abertura_mm <= Decimal("1.0"):
        return 3, 3
    if abertura_mm <= Decimal("5.0"):
        return 1, 1
    return 0, 0


def expected_filling_ratings(clase: int, espesor_mm: Decimal) -> Tuple[int, int]:
    if espesor_mm == 0 or clase == 3:
        return 5, 6
    if clase == 2:
        return (4, 4) if espesor_mm <= 5 else (2, 2)
    return (2, 2) if espesor_mm <= 5 else (0, 0)


def expected_rock_class(rmr_score: Decimal, policy: PolicyCatalogs) -> str:
    bands = policy.rmr.get("quality_bands", [])
    score_int = int(round_half_up(rmr_score, 0))
    for band in bands:
        if score_int >= int(band["min"]):
            return str(band["label"])
    return "Muy Mala"


@dataclass
class RmrLggRunRef:
    taladro_norm: str
    corrida: Optional[int]
    de_dec: Decimal
    a_dec: Decimal
    de_2dp: Decimal
    a_2dp: Decimal
    raw: Mapping[str, Any]
    num_vals: Dict[str, Optional[Decimal]]
    int_vals: Dict[str, Optional[int]]
    text_vals: Dict[str, Tuple[FieldStatus, str]]
    campana_status: FieldStatus
    campana_year: Optional[int]


@dataclass
class RmrPreparedRow:
    index: int
    row_excel: int
    raw: Mapping[str, Any]
    celda_padre: str
    celda_hija: str
    campania_label: str
    geotecnico_label: str
    taladro: PreparedField
    taladro_norm: str
    corrida_pf: PreparedField
    corrida_num: Optional[int]
    de_pf: PreparedField
    de_dec: Optional[Decimal]
    a_pf: PreparedField
    a_dec: Optional[Decimal]
    has_valid_key: bool
    matched_lgg: Optional[RmrLggRunRef]
    matched_by: str
    excel_errors: Dict[str, Any] = field(default_factory=dict)
    nums: Dict[str, Optional[Decimal]] = field(default_factory=dict)
    pfs: Dict[str, PreparedField] = field(default_factory=dict)
    texts: Dict[str, str] = field(default_factory=dict)
    campana_status: FieldStatus = FieldStatus.EMPTY
    campana_year: Optional[int] = None


@dataclass
class RmrContext:
    rows: List[RmrPreparedRow]
    lgg_by_taladro: Dict[str, List[RmrLggRunRef]]
    lgg_max_a: Dict[str, Decimal]
    rmr_by_taladro: Dict[str, List[RmrPreparedRow]]
    has_lgg_sheet: bool
    dry_threshold: Decimal
    nf_threshold: Decimal
    filling_class_lookup: Dict[str, int]
    filling_canon_lookup: Dict[str, str]


def _raw_cell(raw_row: Mapping[str, Any], *keys: str) -> Any:
    raw_dict = raw_row.get("_raw_dict") if isinstance(raw_row.get("_raw_dict"), Mapping) else None
    for k in keys:
        if raw_dict is not None and k in raw_dict:
            return raw_dict.get(k)
        if k in raw_row:
            return raw_row.get(k)
    return None


def _norm_struct_j(val: str) -> str:
    return "JN" if val == "J" else val


def _build_lgg_index(
    snapshot: ValidationSnapshot,
) -> Tuple[Dict[str, List[RmrLggRunRef]], Dict[str, Decimal]]:
    by_tal: Dict[str, List[RmrLggRunRef]] = defaultdict(list)
    max_a: Dict[str, Decimal] = {}
    default_tal = str(snapshot.taladro or "").strip().upper()

    for r in snapshot.lgg_runs:
        if not isinstance(r, Mapping):
            continue
        raw_t = _raw_cell(r, "taladro") or r.get("_celda_padre") or default_tal
        tal_norm = str(raw_t or "").strip().upper()
        if not tal_norm:
            continue

        de_pf = parse_numeric_field(_raw_cell(r, "de"))
        a_pf = parse_numeric_field(_raw_cell(r, "a"))
        de_dec = to_dec(de_pf) if de_pf.is_valid else None
        a_dec = to_dec(a_pf) if a_pf.is_valid else None
        if de_dec is None or a_dec is None or a_dec <= de_dec:
            continue

        corr_pf = parse_integer_field(_raw_cell(r, "corrida"))
        corr_num = int(corr_pf.value) if corr_pf.is_valid and corr_pf.value is not None else None

        num_vals: Dict[str, Optional[Decimal]] = {}
        for k in ("rec_m", "rqd_m", "lrf_m", "abertura", "espesor", "jrc10"):
            pf = parse_numeric_field(_raw_cell(r, k))
            num_vals[k] = to_dec(pf) if pf.is_valid else (-Decimal(1) if pf.is_no_data else None)

        int_vals: Dict[str, Optional[int]] = {}
        for k in ("frf", "frac_nat", "rugosidad"):
            pf = parse_integer_field(_raw_cell(r, k))
            int_vals[k] = int(pf.value) if pf.is_valid and pf.value is not None else (-1 if pf.is_no_data else None)

        text_vals: Dict[str, Tuple[FieldStatus, str]] = {}
        for k in ("lito1", "lito2", "lito3", "resistencia", "tipo_est1", "relleno1", "intemperismo"):
            pf = parse_text_field(_raw_cell(r, k), uppercase=True, treat_null_literals_as_empty=True)
            val = _norm_struct_j(str(pf.value or "")) if k == "tipo_est1" and pf.is_valid else str(pf.value or "")
            text_vals[k] = (pf.status, val)

        camp_st, camp_yr, _ = parse_campana_year(_raw_cell(r, "campana") if _raw_cell(r, "campana") is not None else snapshot.collar.get("campana"))

        ref = RmrLggRunRef(
            taladro_norm=tal_norm,
            corrida=corr_num,
            de_dec=de_dec,
            a_dec=a_dec,
            de_2dp=round_half_up(de_dec, 2),
            a_2dp=round_half_up(a_dec, 2),
            raw=r,
            num_vals=num_vals,
            int_vals=int_vals,
            text_vals=text_vals,
            campana_status=camp_st,
            campana_year=camp_yr,
        )
        by_tal[tal_norm].append(ref)
        if tal_norm not in max_a or a_dec > max_a[tal_norm]:
            max_a[tal_norm] = a_dec

    return by_tal, max_a


def _drillhole_uses_global_id(runs: List[RmrLggRunRef], first_rmr_corrida: Optional[int], first_rmr_de: Optional[Decimal], first_rmr_a: Optional[Decimal]) -> bool:
    """Detect whether LGG 'corrida' carries global row IDs instead of local 1..N drillhole runs."""
    if not runs:
        return False
    first_c = runs[0].corrida
    if first_c is None or first_c <= 1:
        return False
    if first_rmr_corrida == 1 and first_rmr_de is not None and first_rmr_a is not None:
        if abs(runs[0].de_dec - first_rmr_de) <= TOL_DEC and abs(runs[0].a_dec - first_rmr_a) <= TOL_DEC:
            return True
    return all(r.corrida is not None and r.corrida > len(runs) for r in runs)


def _match_lgg_run(
    tal_norm: str,
    corrida_num: Optional[int],
    de_dec: Optional[Decimal],
    a_dec: Optional[Decimal],
    by_tal: Dict[str, List[RmrLggRunRef]],
    uses_global_id: bool = False,
) -> Tuple[Optional[RmrLggRunRef], str]:
    runs = by_tal.get(tal_norm, [])
    if not runs:
        return None, ""
    has_interval = de_dec is not None and a_dec is not None
    if corrida_num is not None and corrida_num > 0 and has_interval:
        for ref in runs:
            if (
                ref.corrida == corrida_num
                and abs(ref.de_dec - de_dec) <= TOL_DEC
                and abs(ref.a_dec - a_dec) <= TOL_DEC
            ):
                return ref, "corrida_interval"
    if has_interval:
        for ref in runs:
            if abs(ref.de_dec - de_dec) <= TOL_DEC and abs(ref.a_dec - a_dec) <= TOL_DEC:
                return ref, "interval"
    if uses_global_id:
        if corrida_num is not None and 1 <= corrida_num <= len(runs):
            return runs[corrida_num - 1], "corrida_ordinal"
        return None, ""
    if corrida_num is not None and corrida_num > 0:
        for ref in runs:
            if ref.corrida == corrida_num:
                return ref, "corrida"
    return None, ""


def _resolve_thresholds(snapshot: ValidationSnapshot, policy: PolicyCatalogs) -> Tuple[Decimal, Decimal]:
    meta = snapshot.metadata or {}
    if meta.get("dry_threshold") is not None and meta.get("nf_threshold") is not None:
        return Decimal(str(meta["dry_threshold"])), Decimal(str(meta["nf_threshold"]))
    if meta.get("water_table_m") is not None:
        nf = Decimal(str(meta["water_table_m"]))
        dry_off = Decimal(str(policy.rmr.get("dry_offset_m", 5.0)))
        return nf - dry_off, nf
    default_nf = Decimal(str(policy.rmr.get("water_table_default_m", 97.0)))
    dry_off = Decimal(str(policy.rmr.get("dry_offset_m", 5.0)))
    return default_nf - dry_off, default_nf


def prepare_rmr_context(snapshot: ValidationSnapshot, policy: PolicyCatalogs) -> RmrContext:
    cache = snapshot.metadata.get("_rmr_cache")
    if isinstance(cache, tuple) and len(cache) == 3 and cache[1] == len(snapshot.rmr_rows) and cache[2] == len(snapshot.lgg_runs):
        return cache[0]

    by_tal, max_a = _build_lgg_index(snapshot)
    meta = snapshot.metadata or {}
    has_lgg_sheet = bool(meta["has_lgg_sheet"]) if "has_lgg_sheet" in meta else bool(snapshot.lgg_runs)
    dry_thresh, nf_thresh = _resolve_thresholds(snapshot, policy)

    num_fields = (
        "long_corrida", "rec_m", "rec_pct", "rqd_m", "rqd_pct", "lrf_m",
        "frf", "frac_nat", "total_frac", "ff_1m", "espaciamiento_mm",
        "abertura_mm", "rugosidad", "clasificacion_relleno", "espesor_relleno", "jrc10",
        "r76_resistencia", "r76_rqd", "r76_espaciamiento", "r76_abertura", "r76_rugosidad",
        "r76_relleno", "r76_intemperismo", "r76_persistencia", "r76_juntas", "r76_agua", "rmr76",
        "r89_resistencia", "r89_rqd", "r89_espaciamiento", "r89_abertura", "r89_rugosidad",
        "r89_relleno", "r89_intemperismo", "r89_persistencia", "r89_juntas", "r89_agua", "rmr89",
    )
    text_fields = (
        "lito1", "lito2", "lito3", "resistencia", "tipo_estructura",
        "relleno", "intemperismo", "presencia_agua",
        "r76_calidad_roca", "r89_calidad_roca", "r76_litologia", "logueador",
    )

    rows: List[RmrPreparedRow] = []
    rmr_by_tal: Dict[str, List[RmrPreparedRow]] = defaultdict(list)
    global_id_by_tal: Dict[str, bool] = {}

    for idx, raw in enumerate(snapshot.rmr_rows):
        if not isinstance(raw, Mapping):
            continue
        row_excel = int(raw.get("fila_excel") or raw.get("_fila_excel") or (idx + 1))

        excel_errors: Dict[str, Any] = {}
        for col in RMR_SCAN_FIELDS:
            v = _raw_cell(raw, col)
            if col == "sondaje" and v is None:
                v = _raw_cell(raw, "taladro")
            if is_excel_formula_error(v):
                excel_errors[col] = v

        raw_tal = _raw_cell(raw, "sondaje", "taladro")
        if raw_tal is None and "sondaje" not in raw and "taladro" not in raw:
            raw_tal = raw.get("_celda_padre") or snapshot.taladro
        tal_pf = parse_text_field(raw_tal, uppercase=True, treat_null_literals_as_empty=True)
        tal_norm = str(tal_pf.value or "").strip().upper() if tal_pf.is_valid else ""

        corr_raw = _raw_cell(raw, "corrida")
        corr_pf = parse_integer_field(corr_raw)
        corr_num = int(corr_pf.value) if corr_pf.is_valid and corr_pf.value is not None else None

        de_pf = parse_numeric_field(_raw_cell(raw, "de"))
        a_pf = parse_numeric_field(_raw_cell(raw, "a"))
        de_dec = to_dec(de_pf) if de_pf.is_valid else None
        a_dec = to_dec(a_pf) if a_pf.is_valid else None

        has_valid_key = bool(
            tal_norm
            and corr_pf.is_valid and corr_num is not None and corr_num > 0
            and de_pf.is_valid and de_dec is not None
            and a_pf.is_valid and a_dec is not None
        )

        if tal_norm and tal_norm not in global_id_by_tal:
            global_id_by_tal[tal_norm] = _drillhole_uses_global_id(
                by_tal.get(tal_norm, []), corr_num, de_dec, a_dec
            )

        matched_lgg, matched_by = (
            _match_lgg_run(
                tal_norm,
                corr_num,
                de_dec,
                a_dec,
                by_tal,
                uses_global_id=global_id_by_tal.get(tal_norm, False),
            )
            if tal_norm
            else (None, "")
        )

        pfs: Dict[str, PreparedField] = {}
        nums: Dict[str, Optional[Decimal]] = {}
        for k in num_fields:
            raw_v = _raw_cell(raw, k)
            if k in excel_errors:
                pfs[k] = PreparedField(raw=raw_v, status=FieldStatus.INVALID, value=None)
                nums[k] = None
            else:
                pf = parse_numeric_field(raw_v)
                pfs[k] = pf
                nums[k] = to_dec(pf) if pf.is_valid else (-Decimal(1) if pf.is_no_data else None)

        texts: Dict[str, str] = {}
        for k in text_fields:
            raw_v = _raw_cell(raw, k)
            if k in excel_errors:
                pfs[k] = PreparedField(raw=raw_v, status=FieldStatus.INVALID, value=None)
                texts[k] = ""
            else:
                pf = parse_text_field(raw_v, uppercase=True, treat_null_literals_as_empty=True)
                pfs[k] = pf
                if pf.is_valid and pf.value is not None:
                    val = str(pf.value)
                    if k == "tipo_estructura":
                        val = _norm_struct_j(val)
                    texts[k] = val
                elif pf.is_no_data:
                    texts[k] = "-1"
                else:
                    texts[k] = ""

        camp_st, camp_yr, _ = parse_campana_year(_raw_cell(raw, "campana"))
        camp_lbl = str(camp_yr) if camp_yr is not None else str(_raw_cell(raw, "campana") or "N/A").strip() or "N/A"
        geo_lbl = texts.get("logueador") or "N/A"
        celda_padre = str(raw.get("_celda_padre") or tal_pf.value or snapshot.taladro or "").strip()
        corr_lbl = corr_num if (corr_num is not None and corr_num > 0) else row_excel
        celda_hija = str(raw.get("_celda_hija") or (f"{celda_padre}-RMR{corr_lbl}" if celda_padre else f"RMR{row_excel}")).strip()

        prep = RmrPreparedRow(
            index=idx,
            row_excel=row_excel,
            raw=raw,
            celda_padre=celda_padre,
            celda_hija=celda_hija,
            campania_label=camp_lbl,
            geotecnico_label=geo_lbl,
            taladro=tal_pf,
            taladro_norm=tal_norm,
            corrida_pf=corr_pf,
            corrida_num=corr_num,
            de_pf=de_pf,
            de_dec=de_dec,
            a_pf=a_pf,
            a_dec=a_dec,
            has_valid_key=has_valid_key,
            matched_lgg=matched_lgg,
            matched_by=matched_by,
            excel_errors=excel_errors,
            nums=nums,
            pfs=pfs,
            texts=texts,
            campana_status=camp_st,
            campana_year=camp_yr,
        )
        rows.append(prep)
        if tal_norm:
            rmr_by_tal[tal_norm].append(prep)

    ctx = RmrContext(
        rows=rows,
        lgg_by_taladro=by_tal,
        lgg_max_a=max_a,
        rmr_by_taladro=rmr_by_tal,
        has_lgg_sheet=has_lgg_sheet,
        dry_threshold=dry_thresh,
        nf_threshold=nf_thresh,
        filling_class_lookup=build_filling_class_lookup(policy),
        filling_canon_lookup=build_filling_canon_lookup(policy),
    )
    snapshot.metadata["_rmr_cache"] = (ctx, len(snapshot.rmr_rows), len(snapshot.lgg_runs))
    return ctx


def rmr_finding(
    rule: RuleSpec,
    op: Operation,
    row: RmrPreparedRow,
    mensaje: str,
    *,
    field_override: Optional[str] = None,
    valor_actual: Any = None,
) -> RuleFinding:
    target = field_override or rule.field
    return make_finding(
        rule,
        op,
        mensaje=mensaje,
        valor_actual=valor_actual,
        row_index=row.index,
        row_excel=row.row_excel,
        entity_id=f"rmr-row-{row.index}",
        celda_padre=row.celda_padre,
        celda_hija=row.celda_hija,
        field_id=f"rmr-cell-{target}-{row.index}",
        field=field_override,
        campania=row.campania_label,
        geotecnico=row.geotecnico_label,
    )


def rmr_taladro_finding(
    rule: RuleSpec,
    op: Operation,
    first_row: RmrPreparedRow,
    mensaje: str,
    *,
    field_override: Optional[str] = None,
    valor_actual: Any = None,
) -> RuleFinding:
    target = field_override or rule.field
    tal = first_row.celda_padre or first_row.taladro_norm
    return make_finding(
        rule,
        op,
        mensaje=mensaje,
        valor_actual=valor_actual,
        row_index=-1,
        row_excel=0,
        entity_id=tal,
        celda_padre=tal,
        celda_hija=tal,
        field_id=f"rmr-cell-{target}-{tal}",
        field=field_override,
        campania=first_row.campania_label,
        geotecnico=first_row.geotecnico_label,
    )


RowRmrCheckFn = Callable[
    [RmrPreparedRow, RmrContext, PolicyCatalogs, RuleSpec, Operation],
    Tuple[Iterable[RuleFinding], bool],
]


def evaluate_rmr_rows(
    snapshot: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    op: Operation,
    check_fn: RowRmrCheckFn,
) -> EvaluatorResult:
    ctx = prepare_rmr_context(snapshot, policy)
    if not ctx.rows:
        return EvaluatorResult.valid()

    findings: List[RuleFinding] = []
    indet = 0
    for row in ctx.rows:
        row_findings, is_indet = check_fn(row, ctx, policy, rule, op)
        findings.extend(row_findings)
        if is_indet:
            indet += 1

    if findings:
        return EvaluatorResult.error(findings, indeterminate_count=indet)
    if indet > 0:
        return EvaluatorResult.indeterminate(count=indet)
    return EvaluatorResult.valid()
