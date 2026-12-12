"""Shared parsing, LGG interval indexing, and prepared per-row state for EST (03_01)."""
from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any, Callable, Dict, Iterable, List, Mapping, Optional, Tuple

from app.validation.contracts import (
    FieldStatus,
    Operation,
    PreparedField,
    RuleFinding,
    RuleSpec,
    ValidationSnapshot,
)
from app.validation.engine import EvaluatorResult, make_finding
from app.validation.evaluators.lgg_common import (
    _normalize_catalog_code,
    parse_campana_year,
    to_dec,
)
from app.validation.policy import PolicyCatalogs, ProjectLithologyIndex, resolve_strict_project_key
from app.validation.rounding import (
    parse_integer_field,
    parse_numeric_field,
    parse_text_field,
    round_half_up,
)

DISCRETE_ANGLE_STRUCTS = frozenset({"JN", "F-10", "F+10", "SZ", "BED", "VN", "CON", "DQ"})
EXCEPTED_THICK_STRUCTS = frozenset({"RF", "F-10", "F+10", "SZ", "BED", "VN"})
ROCK_COV_STRUCTS = frozenset({"VN", "BED", "SZ"})
CWC_RS = frozenset({"CWC", "RS"})

MAX_ALFA = Decimal("90")
MAX_BETA = Decimal("360")
MAX_JRC = Decimal("20")
MILLI = Decimal("1000")

STRENGTH_RANK: Dict[str, int] = {f"R{i}": i for i in range(7)}


def _norm_taladro(raw: Any) -> Tuple[PreparedField, str]:
    pf = parse_text_field(raw, uppercase=True, treat_null_literals_as_empty=True)
    if pf.is_empty or pf.is_no_data:
        return pf, ""
    return pf, str(pf.value or "")


@dataclass(frozen=True)
class EstLggRunRef:
    taladro_norm: str
    de_dec: Decimal
    a_dec: Decimal
    de_2dp: Decimal
    a_2dp: Decimal
    corrida: Optional[int]
    lito1: str
    lito2: str
    lito3: str
    lito_valid: bool
    resistencia: str
    res_valid: bool
    campana_year: Optional[int]


@dataclass(frozen=True)
class EstPreparedRow:
    index: int
    row_excel: int
    raw: Mapping[str, Any]
    campania_label: str
    geotecnico_label: str
    celda_padre: str
    celda_hija: str

    taladro: PreparedField
    taladro_norm: str

    de: PreparedField
    de_dec: Optional[Decimal]
    a: PreparedField
    a_dec: Optional[Decimal]
    perf_dec: Optional[Decimal]
    valid_interval: bool  # 0 <= de < a

    matched_lgg: Optional[EstLggRunRef]
    overlap_lgg: Tuple[EstLggRunRef, ...]

    profundidad: PreparedField
    prof_dec: Optional[Decimal]

    lito1: PreparedField
    lito2: PreparedField
    lito3: PreparedField
    lito_combo: Optional[Dict[str, Any]]
    is_coverage: bool

    tipo_estructura: PreparedField
    struct_valid_code: bool

    alfa: PreparedField
    alfa_dec: Optional[Decimal]
    alfa_valid_range: bool  # 0 <= alfa <= 90

    beta: PreparedField
    beta_dec: Optional[Decimal]
    beta_valid_range: bool  # 0 <= beta <= 360

    dip: PreparedField
    dip_dec: Optional[Decimal]
    dip_valid_range: bool  # 0 <= dip <= 90

    azimuth: PreparedField
    azimuth_dec: Optional[Decimal]
    azimuth_valid_range: bool  # 0 <= azimuth <= 360

    forma_num: PreparedField
    forma_int: PreparedField
    forma_valid_code: bool

    rugosidad_num: PreparedField
    rugosidad_int: PreparedField
    rug_valid_code: bool

    jrc10: PreparedField
    jrc10_dec: Optional[Decimal]
    jrc10_int_val: Optional[int]
    jrc_valid_range: bool

    abertura: PreparedField
    abertura_dec: Optional[Decimal]

    weathering: PreparedField
    weathering_valid_code: bool

    espesor: PreparedField
    espesor_dec: Optional[Decimal]

    relleno1: PreparedField
    rel1_canon: Optional[str]
    rel1_is_mineral: bool

    relleno2: PreparedField
    rel2_canon: Optional[str]
    rel2_is_mineral: bool

    dureza_pared: PreparedField
    dureza_valid_code: bool

    agua: PreparedField
    agua_valid_code: bool

    geotecnico: PreparedField
    comentario: PreparedField

    campana_raw: Any
    campana_status: FieldStatus
    campana_year: Optional[int]


def _build_lgg_index(
    snapshot: ValidationSnapshot,
    policy: PolicyCatalogs,
    proj_idx: Optional[ProjectLithologyIndex],
) -> Tuple[
    Dict[str, List[EstLggRunRef]],
    Dict[Tuple[str, Decimal, Decimal], EstLggRunRef],
    Dict[str, Decimal],
]:
    by_tal: Dict[str, List[EstLggRunRef]] = defaultdict(list)
    exact_map: Dict[Tuple[str, Decimal, Decimal], EstLggRunRef] = {}
    max_a_map: Dict[str, Decimal] = {}

    default_tal_norm = str(snapshot.taladro or "").strip().upper()
    for r in snapshot.lgg_runs:
        if not isinstance(r, Mapping):
            continue
        raw_t = r.get("taladro") or r.get("_celda_padre") or default_tal_norm
        tal_norm = str(raw_t or "").strip().upper()
        if not tal_norm:
            continue

        de_pf = parse_numeric_field(r.get("de"))
        a_pf = parse_numeric_field(r.get("a"))
        de_dec = to_dec(de_pf) if de_pf.is_valid else None
        a_dec = to_dec(a_pf) if a_pf.is_valid else None
        if de_dec is None or a_dec is None or de_dec < 0 or a_dec <= de_dec:
            continue

        de_2 = round_half_up(de_dec, 2)
        a_2 = round_half_up(a_dec, 2)
        corrida_pf = parse_integer_field(r.get("corrida"))
        corrida_num = int(corrida_pf.value) if corrida_pf.is_valid and corrida_pf.value is not None else None

        l1_pf = parse_text_field(r.get("lito1"), uppercase=True, treat_null_literals_as_empty=False)
        l2_pf = parse_text_field(r.get("lito2"), uppercase=True, treat_null_literals_as_empty=False)
        l3_pf = parse_text_field(r.get("lito3"), uppercase=True, treat_null_literals_as_empty=False)
        l1 = str(l1_pf.value or "") if l1_pf.is_valid else ""
        l2 = str(l2_pf.value or "") if l2_pf.is_valid else ""
        l3 = str(l3_pf.value or "") if l3_pf.is_valid else ""
        lito_valid = bool(proj_idx is not None and l1 and l2 and l3 and (l1, l2, l3) in proj_idx.triples)

        res_pf, _, res_valid = _normalize_catalog_code(r.get("resistencia"), allowed_set=policy.strengths)
        res_str = str(res_pf.value or "") if res_valid else ""

        camp_raw = r.get("campana") if "campana" in r else snapshot.collar.get("campana")
        camp_st, camp_yr, _ = parse_campana_year(camp_raw)
        camp_year = camp_yr if camp_st == FieldStatus.VALID else None

        ref = EstLggRunRef(
            taladro_norm=tal_norm,
            de_dec=de_dec,
            a_dec=a_dec,
            de_2dp=de_2,
            a_2dp=a_2,
            corrida=corrida_num,
            lito1=l1,
            lito2=l2,
            lito3=l3,
            lito_valid=lito_valid,
            resistencia=res_str,
            res_valid=res_valid,
            campana_year=camp_year,
        )
        by_tal[tal_norm].append(ref)
        exact_map.setdefault((tal_norm, de_2, a_2), ref)
        if tal_norm not in max_a_map or a_dec > max_a_map[tal_norm]:
            max_a_map[tal_norm] = a_dec

    return by_tal, exact_map, max_a_map


def _prepare_row(
    idx: int,
    raw: Mapping[str, Any],
    snapshot: ValidationSnapshot,
    policy: PolicyCatalogs,
    proj_idx: Optional[ProjectLithologyIndex],
    by_tal: Mapping[str, List[EstLggRunRef]],
    exact_map: Mapping[Tuple[str, Decimal, Decimal], EstLggRunRef],
) -> EstPreparedRow:
    row_excel = int(raw.get("fila_excel") or raw.get("_row_excel") or (idx + 1))

    raw_tal = raw.get("taladro") if "taladro" in raw else (raw.get("_celda_padre") or snapshot.taladro)
    tal_pf, tal_norm = _norm_taladro(raw_tal)

    de_pf = parse_numeric_field(raw.get("de"))
    de_dec = to_dec(de_pf) if de_pf.is_valid else None
    a_pf = parse_numeric_field(raw.get("a"))
    a_dec = to_dec(a_pf) if a_pf.is_valid else None

    perf_dec: Optional[Decimal] = None
    valid_interval = False
    if de_dec is not None and a_dec is not None and de_dec >= 0 and a_dec >= 0:
        perf_dec = a_dec - de_dec
        if perf_dec > Decimal("0"):
            valid_interval = True

    matched_lgg: Optional[EstLggRunRef] = None
    overlap_lgg: Tuple[EstLggRunRef, ...] = ()
    if tal_norm and valid_interval:
        de_2 = round_half_up(de_dec, 2)
        a_2 = round_half_up(a_dec, 2)
        matched_lgg = exact_map.get((tal_norm, de_2, a_2))
        if matched_lgg is None:
            runs = by_tal.get(tal_norm, [])
            overlap_lgg = tuple(
                r for r in runs if max(de_dec, r.de_dec) < min(a_dec, r.a_dec)
            )

    prof_pf = parse_numeric_field(raw.get("profundidad"))
    prof_dec = to_dec(prof_pf) if prof_pf.is_valid else None

    raw_l1 = raw.get("lito1") if "lito1" in raw else raw.get("litologia")
    l1_pf = parse_text_field(raw_l1, uppercase=True, treat_null_literals_as_empty=False)
    l2_pf = parse_text_field(raw.get("lito2"), uppercase=True, treat_null_literals_as_empty=False)
    l3_pf = parse_text_field(raw.get("lito3"), uppercase=True, treat_null_literals_as_empty=False)

    lito_combo: Optional[Dict[str, Any]] = None
    is_coverage = False
    if proj_idx is not None:
        if l1_pf.is_valid and l1_pf.value in proj_idx.coverage_codes:
            is_coverage = True
        if l1_pf.is_valid and l2_pf.is_valid and l3_pf.is_valid:
            lito_combo = proj_idx.triples.get((str(l1_pf.value), str(l2_pf.value), str(l3_pf.value)))

    est_pf, _, est_valid = _normalize_catalog_code(raw.get("tipo_estructura"), allowed_set=policy.structures)

    alfa_pf = parse_numeric_field(raw.get("alfa"))
    alfa_dec = to_dec(alfa_pf) if alfa_pf.is_valid else None
    alfa_valid_range = bool(alfa_dec is not None and Decimal("0") <= alfa_dec <= MAX_ALFA)

    beta_pf = parse_numeric_field(raw.get("beta"))
    beta_dec = to_dec(beta_pf) if beta_pf.is_valid else None
    beta_valid_range = bool(beta_dec is not None and Decimal("0") <= beta_dec <= MAX_BETA)

    dip_pf = parse_numeric_field(raw.get("dip"))
    dip_dec = to_dec(dip_pf) if dip_pf.is_valid else None
    dip_valid_range = bool(dip_dec is not None and Decimal("0") <= dip_dec <= MAX_ALFA)

    az_pf = parse_numeric_field(raw.get("azimuth"))
    az_dec = to_dec(az_pf) if az_pf.is_valid else None
    az_valid_range = bool(az_dec is not None and Decimal("0") <= az_dec <= MAX_BETA)

    forma_num_pf = parse_numeric_field(raw.get("forma"))
    forma_int_pf = parse_integer_field(raw.get("forma"))
    forma_valid_code = bool(forma_int_pf.is_valid and int(forma_int_pf.value) in policy.forma)

    rug_num_pf = parse_numeric_field(raw.get("rugosidad"))
    rug_int_pf = parse_integer_field(raw.get("rugosidad"))
    rug_valid_code = bool(rug_int_pf.is_valid and int(rug_int_pf.value) in policy.roughness)

    jrc_pf = parse_numeric_field(raw.get("jrc10"))
    jrc_dec = to_dec(jrc_pf) if jrc_pf.is_valid else None
    jrc_int_val: Optional[int] = None
    if jrc_dec is not None and jrc_dec == jrc_dec.to_integral_value():
        jrc_int_val = int(jrc_dec)
    jrc_valid_range = bool(jrc_dec is not None and Decimal("0") <= jrc_dec <= MAX_JRC)

    ab_pf = parse_numeric_field(raw.get("abertura"))
    ab_dec = to_dec(ab_pf) if ab_pf.is_valid else None

    wth_pf, _, wth_valid = _normalize_catalog_code(raw.get("weathering"), allowed_set=policy.weathering)

    esp_pf = parse_numeric_field(raw.get("espesor"))
    esp_dec = to_dec(esp_pf) if esp_pf.is_valid else None

    rel1_pf, rel1_canon, _ = _normalize_catalog_code(
        raw.get("relleno1"), canonical_lower_map=policy.filling_canonical
    )
    rel1_is_mineral = bool(not rel1_pf.is_no_data and rel1_canon is not None and rel1_canon != policy.filling_clean)

    rel2_pf, rel2_canon, _ = _normalize_catalog_code(
        raw.get("relleno2"), canonical_lower_map=policy.filling_canonical
    )
    rel2_is_mineral = bool(not rel2_pf.is_no_data and rel2_canon is not None and rel2_canon != policy.filling_clean)

    dur_pf, _, dur_valid = _normalize_catalog_code(raw.get("dureza_pared"), allowed_set=policy.strengths)
    agua_pf, _, agua_valid = _normalize_catalog_code(raw.get("agua"), allowed_set=policy.water)

    is_excel_source = str(snapshot.metadata.get("source") or "").startswith("excel")
    raw_geo = raw.get("geotecnico")
    if raw_geo is None and not is_excel_source:
        raw_geo = snapshot.collar.get("geologo") or snapshot.collar.get("geologo_principal")
    geo_pf = parse_text_field(raw_geo, uppercase=True, treat_null_literals_as_empty=True)

    com_pf = parse_text_field(
        raw.get("comentario"), uppercase=False, collapse_newlines=True, treat_null_literals_as_empty=True
    )

    raw_camp = raw.get("campana")
    if raw_camp is None and not is_excel_source:
        raw_camp = snapshot.collar.get("campana")
    camp_status, camp_year, _ = parse_campana_year(raw_camp)

    camp_label = str(camp_year) if camp_year is not None else str(raw_camp or "N/A").strip() or "N/A"
    geo_label = str(geo_pf.value or "N/A") if geo_pf.is_valid else "N/A"
    celda_padre = str(raw.get("_celda_padre") or raw.get("taladro") or snapshot.taladro or "").strip()
    if raw.get("_celda_hija"):
        celda_hija = str(raw["_celda_hija"]).strip()
    elif prof_dec is not None and prof_dec >= 0:
        celda_hija = f"{celda_padre}-{prof_dec:.2f}"
    else:
        celda_hija = f"{celda_padre}-F{row_excel}"

    return EstPreparedRow(
        index=idx,
        row_excel=row_excel,
        raw=raw,
        campania_label=camp_label,
        geotecnico_label=geo_label,
        celda_padre=celda_padre,
        celda_hija=celda_hija,
        taladro=tal_pf,
        taladro_norm=tal_norm,
        de=de_pf,
        de_dec=de_dec,
        a=a_pf,
        a_dec=a_dec,
        perf_dec=perf_dec,
        valid_interval=valid_interval,
        matched_lgg=matched_lgg,
        overlap_lgg=overlap_lgg,
        profundidad=prof_pf,
        prof_dec=prof_dec,
        lito1=l1_pf,
        lito2=l2_pf,
        lito3=l3_pf,
        lito_combo=lito_combo,
        is_coverage=is_coverage,
        tipo_estructura=est_pf,
        struct_valid_code=est_valid,
        alfa=alfa_pf,
        alfa_dec=alfa_dec,
        alfa_valid_range=alfa_valid_range,
        beta=beta_pf,
        beta_dec=beta_dec,
        beta_valid_range=beta_valid_range,
        dip=dip_pf,
        dip_dec=dip_dec,
        dip_valid_range=dip_valid_range,
        azimuth=az_pf,
        azimuth_dec=az_dec,
        azimuth_valid_range=az_valid_range,
        forma_num=forma_num_pf,
        forma_int=forma_int_pf,
        forma_valid_code=forma_valid_code,
        rugosidad_num=rug_num_pf,
        rugosidad_int=rug_int_pf,
        rug_valid_code=rug_valid_code,
        jrc10=jrc_pf,
        jrc10_dec=jrc_dec,
        jrc10_int_val=jrc_int_val,
        jrc_valid_range=jrc_valid_range,
        abertura=ab_pf,
        abertura_dec=ab_dec,
        weathering=wth_pf,
        weathering_valid_code=wth_valid,
        espesor=esp_pf,
        espesor_dec=esp_dec,
        relleno1=rel1_pf,
        rel1_canon=rel1_canon,
        rel1_is_mineral=rel1_is_mineral,
        relleno2=rel2_pf,
        rel2_canon=rel2_canon,
        rel2_is_mineral=rel2_is_mineral,
        dureza_pared=dur_pf,
        dureza_valid_code=dur_valid,
        agua=agua_pf,
        agua_valid_code=agua_valid,
        geotecnico=geo_pf,
        comentario=com_pf,
        campana_raw=raw_camp,
        campana_status=camp_status,
        campana_year=camp_year,
    )


@dataclass(frozen=True)
class EstContext:
    proj_idx: Optional[ProjectLithologyIndex]
    rows: List[EstPreparedRow]
    lgg_by_taladro: Dict[str, List[EstLggRunRef]]
    lgg_max_a: Dict[str, Decimal]


def prepare_est_context(snapshot: ValidationSnapshot, policy: PolicyCatalogs) -> EstContext:
    """Build or reuse cached prepared EST rows + exact LGG index."""
    cache = snapshot.metadata.get("_est_cache")
    if isinstance(cache, tuple) and len(cache) == 3 and cache[1] == len(snapshot.est_structures) and cache[2] == len(snapshot.lgg_runs):
        return cache[0]

    raw_proj = snapshot.metadata.get("raw_proyecto") if "raw_proyecto" in snapshot.metadata else (snapshot.collar.get("proyecto") or snapshot.proyecto)
    strict_key = resolve_strict_project_key(raw_proj)
    proj_idx = policy.projects.get(strict_key) if strict_key else None

    by_tal, exact_map, max_a_map = _build_lgg_index(snapshot, policy, proj_idx)
    rows = [
        _prepare_row(idx, r, snapshot, policy, proj_idx, by_tal, exact_map)
        for idx, r in enumerate(snapshot.est_structures)
    ]
    ctx = EstContext(proj_idx=proj_idx, rows=rows, lgg_by_taladro=by_tal, lgg_max_a=max_a_map)
    snapshot.metadata["_est_cache"] = (ctx, len(snapshot.est_structures), len(snapshot.lgg_runs))
    return ctx


EstRowChecker = Callable[
    [EstPreparedRow, int, EstContext, PolicyCatalogs, RuleSpec, Operation],
    Tuple[Iterable[RuleFinding], bool],
]


def evaluate_est_rows(
    snapshot: ValidationSnapshot,
    rule: RuleSpec,
    policy: PolicyCatalogs,
    operation: Operation,
    checker: EstRowChecker,
) -> EvaluatorResult:
    """Shared tri-state row-loop runner for EST evaluators."""
    ctx = prepare_est_context(snapshot, policy)
    if not ctx.rows:
        return EvaluatorResult.valid()

    all_findings: List[RuleFinding] = []
    indet_count = 0
    for idx, row in enumerate(ctx.rows):
        row_findings, is_indet = checker(row, idx, ctx, policy, rule, operation)
        if row_findings:
            all_findings.extend(row_findings)
        if is_indet:
            indet_count += 1

    if all_findings:
        return EvaluatorResult.error(all_findings, indeterminate_count=indet_count)
    if indet_count > 0:
        return EvaluatorResult.indeterminate(count=indet_count)
    return EvaluatorResult.valid()


def est_finding(
    rule: RuleSpec,
    operation: Operation,
    row: EstPreparedRow,
    mensaje: str,
    *,
    field_override: Optional[str] = None,
    valor_actual: Any = None,
) -> RuleFinding:
    """Create normalized EST RuleFinding targeting `struct-cell-<field>-<idx>`."""
    target_field = field_override or rule.field
    return make_finding(
        rule,
        operation,
        mensaje,
        field=target_field,
        valor_actual=valor_actual,
        row_index=row.index,
        row_excel=row.row_excel,
        entity_id=f"struct-row-{row.index}",
        celda_padre=row.celda_padre,
        celda_hija=row.celda_hija,
        field_id=f"struct-cell-{target_field}-{row.index}",
        campania=row.campania_label,
        geotecnico=row.geotecnico_label,
    )


def is_pure_number_text(val: str) -> bool:
    """Check if string represents purely digits or signed/decimal number (§23 geotecnico.COD.2)."""
    s = val.strip()
    if not s:
        return False
    if s.isdigit():
        return True
    try:
        Decimal(s)
        return True
    except InvalidOperation:
        return False
