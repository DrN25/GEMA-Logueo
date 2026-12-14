from __future__ import annotations

from collections import Counter
import math
from datetime import date
from typing import Any, Dict, List, Optional, Tuple

from app.calculator import calculate_row_rmr, round_half_up
from app.core.campana_service import extract_campana_year
from app.validation.policy import PolicyCatalogs, get_policy

RMR_CLASSES: List[Tuple[str, int, int]] = [
    ("Muy mala", 0, 20),
    ("Mala", 21, 40),
    ("Regular", 41, 60),
    ("Buena", 61, 80),
    ("Muy buena", 81, 100),
]

DEFAULT_LITHOLOGY_PALETTE = [
    "#89C2D9",
    "#5E81AC",
    "#A68A73",
    "#C8A4BA",
    "#7FA2A2",
    "#C9BFA9",
    "#D08770",
    "#A3BE8C",
    "#EBCB8B",
    "#B48EAD",
]


def _to_float(val: Any) -> Optional[float]:
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        f = float(val)
        return f if math.isfinite(f) else None
    text = str(val).strip()
    if not text or text.upper() in {"NONE", "NULL", "NAN", "N/A", "UNDEFINED"}:
        return None
    text = text.replace(",", ".")
    try:
        f = float(text)
        return f if math.isfinite(f) else None
    except ValueError:
        return None


def _clean_code(val: Any, empty_fallback: str = "-1") -> str:
    if val is None:
        return empty_fallback
    text = str(val).strip()
    if not text or text.upper() in {"NONE", "NULL", "NAN", "N/A", "UNDEFINED"}:
        return empty_fallback
    return text


def _is_informed_code(val: Any) -> bool:
    code = _clean_code(val, "")
    return bool(code and code != "-1")


def fmt_es(value: Optional[float], decimals: int = 2, default: str = "Pendiente") -> str:
    if value is None or not math.isfinite(value):
        return default
    if decimals == 0:
        return f"{int(round_half_up(value, 0)):,}".replace(",", " ")
    formatted = f"{value:.{decimals}f}"
    int_part, frac_part = formatted.split(".")
    return f"{int_part},{frac_part}"


def fmt_clean_num_es(value: float, max_decimals: int = 2) -> str:
    rounded = round(value, max_decimals)
    if abs(rounded - round(rounded)) < 1e-9:
        return str(int(round(rounded)))
    s = f"{rounded:.{max_decimals}f}".rstrip("0").rstrip(".")
    return s.replace(".", ",")


def _classify_rmr(score: int) -> str:
    if score <= 20:
        return "Muy mala"
    if score <= 40:
        return "Mala"
    if score <= 60:
        return "Regular"
    if score <= 80:
        return "Buena"
    return "Muy buena"


def _top_freq_summary(values: List[Any], is_numeric: bool = False, limit: int = 4) -> str:
    if not values:
        return "Sin datos"
    counter: Counter[str] = Counter()
    for v in values:
        if is_numeric:
            num = _to_float(v)
            if num is None:
                counter["-1"] += 1
            elif abs(num - (-1.0)) < 1e-9:
                counter["-1"] += 1
            else:
                counter[f"{num:.1f}" if abs(num - round(num)) < 1e-9 or abs(num * 10 - round(num * 10)) < 1e-9 else f"{num:g}"] += 1
        else:
            counter[_clean_code(v, "-1")] += 1
    parts = [f"{k}: {cnt}" for k, cnt in counter.most_common(limit)]
    return "; ".join(parts)


def _compute_survey_trajectory(
    collar_este: Optional[float],
    collar_norte: Optional[float],
    collar_cota: Optional[float],
    surveys: List[Dict[str, Any]],
) -> List[Dict[str, float]]:
    if collar_este is None or collar_norte is None or collar_cota is None or not surveys:
        return []
    valid_surveys = []
    for s in surveys:
        md = _to_float(s.get("depth"))
        dip = _to_float(s.get("dip"))
        az = _to_float(s.get("azimuth"))
        if md is None or dip is None or az is None or md < 0:
            continue
        valid_surveys.append((md, dip, az))
    if not valid_surveys:
        return []
    valid_surveys.sort(key=lambda item: item[0])

    # Convención geotécnica: inclinación negativa = hacia abajo; si positiva, tratar igual como inmersión descendente
    def _incl_rad(dip_val: float) -> float:
        return math.radians(abs(dip_val))

    points: List[Dict[str, float]] = []
    e, n, z = float(collar_este), float(collar_norte), float(collar_cota)
    prev_md, prev_dip, prev_az = valid_surveys[0]
    if prev_md > 0:
        # Extrapolar primer tramo desde collar (0 m) hasta la primera lectura
        d_md = prev_md
        inc = _incl_rad(prev_dip)
        az_r = math.radians(prev_az % 360.0)
        horiz = d_md * math.cos(inc)
        e += horiz * math.sin(az_r)
        n += horiz * math.cos(az_r)
        z -= d_md * math.sin(inc)
    points.append({
        "depth": round(prev_md, 2),
        "azimuth": round(prev_az, 2),
        "dip": round(prev_dip, 2),
        "este": round(e, 3),
        "norte": round(n, 3),
        "cota": round(z, 3),
    })

    for md, dip, az in valid_surveys[1:]:
        d_md = md - prev_md
        if d_md <= 0:
            continue
        i1 = math.pi / 2.0 - _incl_rad(prev_dip)
        i2 = math.pi / 2.0 - _incl_rad(dip)
        a1 = math.radians(prev_az % 360.0)
        a2 = math.radians(az % 360.0)
        cos_dogleg = max(-1.0, min(1.0, math.cos(i2 - i1) - math.sin(i1) * math.sin(i2) * (1.0 - math.cos(a2 - a1))))
        dl = math.acos(cos_dogleg)
        rf = 1.0 if dl < 1e-6 else (2.0 / dl) * math.tan(dl / 2.0)
        d_n = 0.5 * d_md * (math.sin(i1) * math.cos(a1) + math.sin(i2) * math.cos(a2)) * rf
        d_e = 0.5 * d_md * (math.sin(i1) * math.sin(a1) + math.sin(i2) * math.sin(a2)) * rf
        d_tvd = 0.5 * d_md * (math.cos(i1) + math.cos(i2)) * rf
        n += d_n
        e += d_e
        z -= d_tvd
        points.append({
            "depth": round(md, 2),
            "azimuth": round(az, 2),
            "dip": round(dip, 2),
            "este": round(e, 3),
            "norte": round(n, 3),
            "cota": round(z, 3),
        })
        prev_md, prev_dip, prev_az = md, dip, az

    return points


def _build_litho_color_map(corridas: List[Dict[str, Any]], policy: PolicyCatalogs) -> Dict[str, str]:
    styles = (policy.raw or {}).get("lithology_styles") or {}
    used_codes: List[str] = []
    for c in corridas:
        code = _clean_code(c.get("lito1"), "")
        if code and code not in used_codes:
            used_codes.append(code)
    color_map: Dict[str, str] = {}
    fallback_idx = 0
    for code in used_codes:
        entry = styles.get(code.upper())
        if isinstance(entry, dict) and entry.get("bg"):
            color_map[code] = str(entry["bg"])
        else:
            color_map[code] = DEFAULT_LITHOLOGY_PALETTE[fallback_idx % len(DEFAULT_LITHOLOGY_PALETTE)]
            fallback_idx += 1
    return color_map


def build_individual_report_data(
    taladro: Dict[str, Any],
    policy: Optional[PolicyCatalogs] = None,
    validation_issues: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    pol = policy or get_policy()

    name = str(taladro.get("name") or "SIN-CODIGO").strip().upper()
    proyecto = str(taladro.get("proyecto") or "Sin proyecto").strip() or "Sin proyecto"
    campana_raw = str(taladro.get("campana") or "").strip()
    campana_yr = extract_campana_year(campana_raw)
    campana_display = f"Campaña {campana_yr}" if campana_yr else (campana_raw or "Pendiente")
    campana_year_str = str(campana_yr) if campana_yr else (campana_raw or "Pendiente")

    surveys_raw = list(taladro.get("surveys") or [])
    surveys_sorted = sorted(
        [s for s in surveys_raw if _to_float(s.get("depth")) is not None],
        key=lambda s: float(_to_float(s.get("depth")) or 0.0),
    )

    corridas_raw = list(taladro.get("corridas") or [])
    corridas_sorted = sorted(
        corridas_raw,
        key=lambda c: (_to_float(c.get("de")) or 0.0, _to_float(c.get("a")) or 0.0),
    )
    discs_raw = list(taladro.get("discontinuidades") or [])
    ensayos_plt_raw = list(taladro.get("ensayos_plt") or [])
    issues = list(validation_issues or [])

    # ── Datos de Collar y LGG básicos ──
    collar_este = _to_float(taladro.get("collar_este"))
    collar_norte = _to_float(taladro.get("collar_norte"))
    collar_cota = _to_float(taladro.get("collar_cota"))
    prof_eoh = _to_float(taladro.get("prof_final_eoh"))
    diametro = str(taladro.get("diametro") or "").strip()
    incl_collar = _to_float(taladro.get("inclinacion"))
    fecha_registro = str(taladro.get("fecha_registro") or "").strip()

    first_srv = surveys_sorted[0] if surveys_sorted else None
    last_srv = surveys_sorted[-1] if surveys_sorted else None
    az_ini = _to_float(first_srv.get("azimuth")) if first_srv else None
    dip_ini = _to_float(first_srv.get("dip")) if first_srv else incl_collar
    az_fin = _to_float(last_srv.get("azimuth")) if last_srv else None
    dip_fin = _to_float(last_srv.get("dip")) if last_srv else None

    lgg_des = [_to_float(c.get("de")) for c in corridas_sorted if _to_float(c.get("de")) is not None]
    lgg_as = [_to_float(c.get("a")) for c in corridas_sorted if _to_float(c.get("a")) is not None]
    prof_ini_lgg = min(lgg_des) if lgg_des else None
    prof_fin_lgg = max(lgg_as) if lgg_as else None

    # ── Responsables únicamente de LGG (no EST ni PLT) ──
    lgg_geologos: List[str] = []
    seen_geo = set()
    for c in corridas_sorted:
        g = _clean_code(c.get("geologo"), "")
        if g and g != "-1" and g.upper() not in seen_geo:
            seen_geo.add(g.upper())
            lgg_geologos.append(g)
    if not lgg_geologos:
        fallback_g = _clean_code(taladro.get("geologo"), "")
        if fallback_g and fallback_g != "-1":
            lgg_geologos.append(fallback_g)
    responsables_lgg = ", ".join(lgg_geologos) if lgg_geologos else "Pendiente"

    # ── Cálculos por corrida (LGG + RMR) ──
    enriched_runs: List[Dict[str, Any]] = []
    water_table_m = _to_float(taladro.get("nivel_freatico"))
    if water_table_m is None:
        water_table_m = 97.0

    total_lgg_m = 0.0
    total_rec_m = 0.0
    total_rqd_m = 0.0
    total_lrf_m = 0.0
    total_frac_nat = 0
    total_frf = 0
    runs_continuous = True
    prev_a: Optional[float] = None
    esp_con_cero_frac = 0
    corridas_menos_uno_juntas = 0

    for c in corridas_sorted:
        de_v = _to_float(c.get("de"))
        a_v = _to_float(c.get("a"))
        if de_v is None or a_v is None or a_v <= de_v:
            continue
        length = a_v - de_v
        if prev_a is not None and abs(de_v - prev_a) > 0.015:
            runs_continuous = False
        prev_a = a_v

        rec_v = _to_float(c.get("rec_m"))
        rqd_v = _to_float(c.get("rqd_m"))
        lrf_v = _to_float(c.get("lrf_m"))
        fn_v = _to_float(c.get("frac_nat"))
        frf_v = _to_float(c.get("frf"))
        ab_v = _to_float(c.get("abertura"))

        total_lgg_m += length
        rec_pos = max(0.0, rec_v) if (rec_v is not None and rec_v >= 0) else 0.0
        rqd_pos = max(0.0, rqd_v) if (rqd_v is not None and rqd_v >= 0) else 0.0
        lrf_pos = max(0.0, lrf_v) if (lrf_v is not None and lrf_v >= 0) else 0.0

        total_rec_m += min(rec_pos, length)
        total_rqd_m += min(rqd_pos, length)
        total_lrf_m += lrf_pos

        if fn_v is not None and fn_v >= 0:
            total_frac_nat += int(round(fn_v))
        if frf_v is not None and frf_v >= 0:
            total_frf += int(round(frf_v))

        # Cómputo de métricas geomecánicas / RMR usando la lógica exacta del sistema
        calc_payload = {
            "de": de_v,
            "a": a_v,
            "rec_m": rec_v if rec_v is not None else -1,
            "rqd_m": rqd_v if rqd_v is not None else -1,
            "lrf_m": lrf_v if lrf_v is not None else -1,
            "frf": int(frf_v) if (frf_v is not None and frf_v >= 0) else 0,
            "frac_nat": int(fn_v) if (fn_v is not None and fn_v >= 0) else -1,
            "abertura": ab_v if ab_v is not None else -1,
            "rugosidad": int(_to_float(c.get("rugosidad"))) if _to_float(c.get("rugosidad")) is not None else -1,
            "relleno1": _clean_code(c.get("relleno1"), "-1"),
            "espesor": _to_float(c.get("espesor")) if _to_float(c.get("espesor")) is not None else -1,
            "intemperismo": _clean_code(c.get("intemperismo"), "-1"),
            "lito1": _clean_code(c.get("lito1"), "-1"),
            "tipo_est1": _clean_code(c.get("tipo_est1"), "-1"),
            "resistencia": _clean_code(c.get("resistencia"), "-1"),
            "agua_obs": _clean_code(c.get("agua_obs"), "-1"),
        }
        rmr_res = calculate_row_rmr(calc_payload, water_table_m)
        total_fr = calc_payload["frf"] + calc_payload["frac_nat"]
        ff1m = round((total_fr / length) if length > 0 else 0.0, 2)
        if "error" not in rmr_res and rmr_res.get("spacing_mm") is not None:
            spacing_mm = float(rmr_res["spacing_mm"])
        else:
            spacing_mm = float(round_half_up((length / total_fr * 1000.0) if total_fr > 0 else length * 1000.0))

        rmr76 = rmr_res.get("rmr_76") if "error" not in rmr_res else None
        rmr89 = rmr_res.get("rmr_89") if "error" not in rmr_res else None
        if total_fr == 0 and spacing_mm > 0:
            esp_con_cero_frac += 1
        if ab_v is not None and ab_v < 0:
            corridas_menos_uno_juntas += 1

        rec_pct = (rec_pos / length) * 100.0 if length > 0 else 0.0
        rqd_pct = (rqd_pos / length) * 100.0 if length > 0 else 0.0

        enriched_runs.append({
            "corrida": c.get("corrida"),
            "de": de_v,
            "a": a_v,
            "length": length,
            "lito1": _clean_code(c.get("lito1"), "-1"),
            "resistencia": _clean_code(c.get("resistencia"), "-1"),
            "rec_pct": min(100.0, max(0.0, rec_pct)),
            "rqd_pct": min(100.0, max(0.0, rqd_pct)),
            "ff_1m": max(0.0, ff1m),
            "spacing_mm": max(0.0, spacing_mm),
            "rmr76": int(rmr76) if rmr76 is not None else None,
            "rmr89": int(rmr89) if rmr89 is not None else None,
            "agua_obs": _clean_code(c.get("agua_obs"), "-1"),
            "water_rmr_code": rmr_res.get("water_code", ""),
        })

    n_runs = len(enriched_runs)
    rec_ponderada_pct = (total_rec_m / total_lgg_m) * 100.0 if total_lgg_m > 0 else None
    rqd_ponderado_pct = (total_rqd_m / total_lgg_m) * 100.0 if total_lgg_m > 0 else None
    lrf_pct = (total_lrf_m / total_lgg_m) * 100.0 if total_lgg_m > 0 else None

    # ── Sección 01: ficha general + trayectoria ──
    datum_str = "Pendiente"
    az_ini_str = fmt_clean_num_es(az_ini, 2) if az_ini is not None else "Pendiente"
    dip_ini_str = fmt_clean_num_es(dip_ini, 2) if dip_ini is not None else "Pendiente"
    az_fin_str = fmt_clean_num_es(az_fin, 2) if az_fin is not None else "Pendiente"
    dip_fin_str = fmt_clean_num_es(dip_fin, 2) if dip_fin is not None else "Pendiente"
    fechas_str = f"{fecha_registro} / Contratista pendiente" if fecha_registro else "Pendiente"

    general_rows = [
        {"identificacion": "Código del sondaje", "dato": name, "fuente": "LGG / LG EST / RMR"},
        {"identificacion": "Proyecto / campaña", "dato": f"{proyecto} / {campana_year_str}", "fuente": "Collar / LGG"},
        {
            "identificacion": "Este (m) / Norte (m)",
            "dato": f"{fmt_es(collar_este, 3)} / {fmt_es(collar_norte, 3)}",
            "fuente": "Collar",
        },
        {"identificacion": "Cota (m s. n. m.)", "dato": fmt_es(collar_cota, 3), "fuente": "Collar"},
        {"identificacion": "Datum / zona UTM", "dato": datum_str, "fuente": "Collar"},
        {
            "identificacion": "Azimut inicial (°) / inclinación (°)",
            "dato": f"{az_ini_str} / {dip_ini_str}",
            "fuente": "Collar / Survey" if first_srv else "Collar",
        },
        {
            "identificacion": "Azimut final (°) / inclinación final (°)",
            "dato": f"{az_fin_str} / {dip_fin_str}",
            "fuente": "Survey",
        },
        {
            "identificacion": "Profundidad final perforada (m)",
            "dato": fmt_es(prof_eoh, 2) if (prof_eoh is not None and prof_eoh > 0) else "Pendiente de confirmar",
            "fuente": "Collar",
        },
        {
            "identificacion": "Profundidad inicial / final logueada (m)",
            "dato": f"{fmt_es(prof_ini_lgg, 2)} / {fmt_es(prof_fin_lgg, 2)}",
            "fuente": "LGG",
        },
        {"identificacion": "Longitud total logueada (m)", "dato": fmt_es(total_lgg_m, 2), "fuente": "LGG"},
        {"identificacion": "Tipo / diámetro de testigo", "dato": diametro or "Pendiente", "fuente": "Perforación"},
        {"identificacion": "Sistema de orientación / calidad", "dato": "Pendiente", "fuente": "Perforación"},
        {"identificacion": "Responsables del LGG", "dato": responsables_lgg, "fuente": "LGG (códigos)"},
        {"identificacion": "Fechas y contratista", "dato": fechas_str, "fuente": "Perforación"},
    ]

    ficha_rows = [
        {"identificacion": "Código del sondaje", "dato": name},
        {"identificacion": "Proyecto / campaña", "dato": f"{proyecto} / {campana_year_str}"},
        {"identificacion": "Este (m) / Norte (m)", "dato": f"{fmt_es(collar_este, 3)} / {fmt_es(collar_norte, 3)}"},
        {"identificacion": "Cota (m s. n. m.)", "dato": fmt_es(collar_cota, 3)},
        {"identificacion": "Azimut inicial (°) / inclinación (°)", "dato": f"{az_ini_str} / {dip_ini_str}"},
        {"identificacion": "Azimut final (°) / inclinación final (°)", "dato": f"{az_fin_str} / {dip_fin_str}"},
        {
            "identificacion": "Profundidad final perforada (m)",
            "dato": fmt_es(prof_eoh, 2) if (prof_eoh is not None and prof_eoh > 0) else "Pendiente",
        },
        {"identificacion": "Profundidad inicial / final logueada (m)", "dato": f"{fmt_es(prof_ini_lgg, 2)} / {fmt_es(prof_fin_lgg, 2)}"},
        {"identificacion": "Longitud total logueada (m)", "dato": fmt_es(total_lgg_m, 2)},
        {"identificacion": "Tipo / diámetro de testigo", "dato": diametro or "Pendiente"},
        {"identificacion": "Responsables del LGG", "dato": responsables_lgg},
        {"identificacion": "Fecha del logueo", "dato": fecha_registro or "Pendiente"},
    ]

    trajectory_points = _compute_survey_trajectory(collar_este, collar_norte, collar_cota, surveys_sorted)

    # ── Sección 02 & 03: Logueo Estructural (LG EST) ──
    n_est = len(discs_raw)
    tipo_counter: Counter[str] = Counter()
    tipos_informados = 0
    prof_valid_count = 0
    dip_az_in_range = 0
    alfa_beta_in_range = 0
    eq_ab_espesor = 0
    max_abertura_seen: Optional[float] = None
    est_intervals_covered = set()

    run_intervals = [(r["de"], r["a"]) for r in enriched_runs]

    est_scatter_tipo: List[Tuple[str, float]] = []
    est_scatter_dip: List[Tuple[float, float]] = []
    est_scatter_az: List[Tuple[float, float]] = []
    dip_az_pairs: List[Dict[str, Any]] = []
    weathering_counter: Counter[str] = Counter()

    forma_vals, rug_vals, jrc_vals = [], [], []
    ab_vals, esp_vals, rel1_vals, rel2_vals, dur_vals, wat_vals = [], [], [], [], [], []

    for d in discs_raw:
        tipo = _clean_code(d.get("tipo_estructura"), "-1")
        tipo_counter[tipo] += 1
        if tipo != "-1":
            tipos_informados += 1

        prof = _to_float(d.get("profundidad"))
        dip = _to_float(d.get("dip"))
        az = _to_float(d.get("azimuth"))
        alfa = _to_float(d.get("alfa"))
        beta = _to_float(d.get("beta"))

        if prof is not None and prof >= 0:
            prof_valid_count += 1
            est_scatter_tipo.append((tipo, prof))
            if dip is not None and 0.0 <= dip <= 90.0:
                est_scatter_dip.append((dip, prof))
            if az is not None and 0.0 <= az <= 360.0:
                est_scatter_az.append((az, prof))

        if alfa is not None and beta is not None and 0.0 <= alfa <= 90.0 and 0.0 <= beta <= 360.0:
            alfa_beta_in_range += 1
        if dip is not None and az is not None and 0.0 <= dip <= 90.0 and 0.0 <= az <= 360.0:
            dip_az_in_range += 1
            dip_az_pairs.append({"tipo": tipo, "dip": dip, "azimuth": az})

        w_code = _clean_code(d.get("weathering"), "-1")
        weathering_counter[w_code] += 1

        ab = _to_float(d.get("abertura"))
        es = _to_float(d.get("espesor"))
        if ab is not None and es is not None and ab >= 0 and abs(ab - es) < 1e-6:
            eq_ab_espesor += 1
        if ab is not None and ab >= 0:
            if max_abertura_seen is None or ab > max_abertura_seen:
                max_abertura_seen = ab

        forma_vals.append(d.get("forma"))
        rug_vals.append(d.get("rugosidad"))
        jrc_vals.append(d.get("jrc10"))
        ab_vals.append(ab)
        esp_vals.append(es)
        rel1_vals.append(d.get("relleno1"))
        rel2_vals.append(d.get("relleno2"))
        dur_vals.append(d.get("dureza_pared"))
        wat_vals.append(d.get("agua"))

        d_de = _to_float(d.get("de"))
        d_a = _to_float(d.get("a"))
        if d_de is not None and d_a is not None:
            for r_de, r_a in run_intervals:
                if d_de >= r_de - 0.015 and d_a <= r_a + 0.015:
                    est_intervals_covered.add((r_de, r_a))
                    break

    tipo_items_sorted = sorted(tipo_counter.items(), key=lambda kv: (-kv[1], kv[0]))
    tipo_rows_flat = [
        {
            "tipo": k,
            "count": cnt,
            "pct_str": f"{fmt_es((cnt / n_est) * 100.0, 1)} %" if n_est > 0 else "0,0 %",
        }
        for k, cnt in tipo_items_sorted
    ]
    # Emparejar en 2 columnas paralelas exactamente como el DOCX
    half_t = (len(tipo_rows_flat) + 1) // 2
    tipo_paired_rows = []
    for i in range(half_t):
        left = tipo_rows_flat[i]
        right = tipo_rows_flat[i + half_t] if (i + half_t) < len(tipo_rows_flat) else {"tipo": "—", "count": "—", "pct_str": "—"}
        tipo_paired_rows.append({"left": left, "right": right})

    condition_rows = [
        {"parametro": "Forma", "distribucion": _top_freq_summary(forma_vals, is_numeric=True)},
        {"parametro": "Rugosidad ISRM", "distribucion": _top_freq_summary(rug_vals, is_numeric=True)},
        {"parametro": "JNRC10", "distribucion": _top_freq_summary(jrc_vals, is_numeric=True)},
        {"parametro": "Abertura (mm)", "distribucion": _top_freq_summary(ab_vals, is_numeric=True)},
        {"parametro": "Espesor de relleno (mm)", "distribucion": _top_freq_summary(esp_vals, is_numeric=True)},
        {"parametro": "Tipo de relleno 1", "distribucion": _top_freq_summary(rel1_vals, is_numeric=False)},
        {"parametro": "Tipo de relleno 2", "distribucion": _top_freq_summary(rel2_vals, is_numeric=False)},
        {"parametro": "Dureza de pared", "distribucion": _top_freq_summary(dur_vals, is_numeric=False)},
        {"parametro": "Intemperismo", "distribucion": _top_freq_summary(list(weathering_counter.elements()), is_numeric=False)},
        {"parametro": "Presencia de agua", "distribucion": _top_freq_summary(wat_vals, is_numeric=False)},
    ]

    cond_notes = [
        "Los códigos se conservan sin asignar nombres no confirmados.",
    ]
    if n_est > 0 and eq_ab_espesor / n_est >= 0.5:
        cond_notes.append(
            "Abertura y espesor de relleno presentan valores idénticos en la mayoría de registros; revisar si responde a la práctica de medición."
        )
    if max_abertura_seen is not None and max_abertura_seen >= 100:
        cond_notes.append(
            f"Se observa una abertura máxima de {fmt_clean_num_es(max_abertura_seen)} mm; verificar el registro y el tipo de estructura antes de interpretarlo."
        )

    # ── Sección 04: Litología y resistencia ponderadas ──
    lito_len: Counter[str] = Counter()
    res_len: Counter[str] = Counter()
    for r in enriched_runs:
        lito_len[r["lito1"] if r["lito1"] != "-1" else "—"] += r["length"]
        res_len[r["resistencia"] if r["resistencia"] != "-1" else "—"] += r["length"]

    lito_sorted = sorted(lito_len.items(), key=lambda kv: (-kv[1], kv[0]))
    res_sorted = sorted(res_len.items(), key=lambda kv: (-kv[1], kv[0]))
    max_41 = max(len(lito_sorted), len(res_sorted), 1)
    lito_res_paired_rows = []
    for i in range(max_41):
        l_item = lito_sorted[i] if i < len(lito_sorted) else None
        r_item = res_sorted[i] if i < len(res_sorted) else None
        lito_res_paired_rows.append({
            "lito": l_item[0] if l_item else "—",
            "lito_m": fmt_es(l_item[1], 2) if l_item else "—",
            "resistencia": r_item[0] if r_item else "—",
            "res_m": fmt_es(r_item[1], 2) if r_item else "—",
        })

    dom_lito = lito_sorted[0] if lito_sorted else ("—", 0.0)
    dom_res = res_sorted[0] if res_sorted else ("—", 0.0)
    dom_lito_pct = (dom_lito[1] / total_lgg_m * 100.0) if total_lgg_m > 0 else 0.0
    dom_res_pct = (dom_res[1] / total_lgg_m * 100.0) if total_lgg_m > 0 else 0.0

    # ── Sección 05: RMR 76 / RMR 89 ──
    rmr76_vals = [(r["rmr76"], r["length"]) for r in enriched_runs if r["rmr76"] is not None]
    rmr89_vals = [(r["rmr89"], r["length"]) for r in enriched_runs if r["rmr89"] is not None]

    rmr76_range = f"{min(v for v, _ in rmr76_vals)}–{max(v for v, _ in rmr76_vals)}" if rmr76_vals else "—"
    rmr89_range = f"{min(v for v, _ in rmr89_vals)}–{max(v for v, _ in rmr89_vals)}" if rmr89_vals else "—"
    rmr76_wavg = (sum(v * l for v, l in rmr76_vals) / sum(l for _, l in rmr76_vals)) if rmr76_vals else None
    rmr89_wavg = (sum(v * l for v, l in rmr89_vals) / sum(l for _, l in rmr89_vals)) if rmr89_vals else None

    cls76: Dict[str, float] = {cls_name: 0.0 for cls_name, _, _ in RMR_CLASSES}
    cls89: Dict[str, float] = {cls_name: 0.0 for cls_name, _, _ in RMR_CLASSES}
    for r in enriched_runs:
        if r["rmr76"] is not None:
            cls76[_classify_rmr(r["rmr76"])] += r["length"]
        if r["rmr89"] is not None:
            cls89[_classify_rmr(r["rmr89"])] += r["length"]

    rmr_quality_rows = [
        {
            "calidad": cls_name,
            "rmr76_m": cls76[cls_name],
            "rmr89_m": cls89[cls_name],
            "rmr76_str": fmt_clean_num_es(cls76[cls_name], 2),
            "rmr89_str": fmt_clean_num_es(cls89[cls_name], 2),
        }
        for cls_name, _, _ in RMR_CLASSES
    ]

    # Tramos prioritarios contiguos con RMR 1989 <= 40
    priority_segments: List[Dict[str, Any]] = []
    cur_seg: Optional[Dict[str, Any]] = None
    total_priority_m = 0.0
    for r in enriched_runs:
        if r["rmr89"] is not None and r["rmr89"] <= 40:
            total_priority_m += r["length"]
            if cur_seg and abs(r["de"] - cur_seg["hasta"]) <= 0.02:
                cur_seg["hasta"] = r["a"]
                cur_seg["scores"].append(r["rmr89"])
            else:
                if cur_seg:
                    priority_segments.append(cur_seg)
                cur_seg = {"desde": r["de"], "hasta": r["a"], "scores": [r["rmr89"]]}
        else:
            if cur_seg:
                priority_segments.append(cur_seg)
                cur_seg = None
    if cur_seg:
        priority_segments.append(cur_seg)

    priority_rows = [
        {
            "desde": fmt_es(seg["desde"], 2),
            "hasta": fmt_es(seg["hasta"], 2),
            "rmr_rango": (
                f"{min(seg['scores'])}–{max(seg['scores'])}"
                if min(seg["scores"]) != max(seg["scores"])
                else str(min(seg["scores"]))
            ),
        }
        for seg in priority_segments
    ]

    # ── Sección 06: Ensayos PLT + QA/QC ──
    plt_rows = []
    for p in ensayos_plt_raw:
        lito_p = _clean_code(p.get("litologia_1"), "-")
        from_v = _to_float(p.get("from_m"))
        to_v = _to_float(p.get("to_m"))
        is50 = _to_float(p.get("is_50_mpa"))
        ucs = _to_float(p.get("ucs"))
        plt_rows.append({
            "muestra": str(p.get("nro_muestra") or "S/C"),
            "tramo": f"{fmt_es(from_v, 2)}–{fmt_es(to_v, 2)}" if (from_v is not None and to_v is not None) else "—",
            "lito": lito_p,
            "is50": fmt_es(is50, 2, "—"),
            "ucs": fmt_es(ucs, 2, "—"),
            "isrm": str(p.get("isrm_indice_r") or "—"),
            "rotura": str(p.get("tipo_rotura_code") or "—"),
        })

    # Verificaciones QA/QC (cruzadas + SSOT)
    water_diff_count = sum(
        1 for r in enriched_runs if _is_informed_code(r["agua_obs"]) and r["agua_obs"] != "CDC"
    )
    not_in_pair_count = n_est - dip_az_in_range
    no_prof_count = n_est - prof_valid_count

    blocking_issues = sum(
        1 for it in issues if str(it.get("severity") or "").upper() in {"BLOQUEANTE", "CRITICO"}
    )
    warn_issues = sum(
        1 for it in issues if str(it.get("severity") or "").upper() in {"ALERTA", "ADVERTENCIA", "VACIO"}
    )

    qaqc_rows = [
        {
            "verificacion": "Continuidad LGG / LG EST",
            "resultado": (
                f"{n_runs} corridas {'continuas' if runs_continuous else 'con discontinuidades de profundidad'}; "
                f"{len(est_intervals_covered)}/{n_runs} tramos LGG cubiertos por {n_est} registros LG EST."
            ),
        },
        {
            "verificacion": "LGG y RMR",
            "resultado": (
                f"{len(rmr89_vals)}/{n_runs} intervalos calculados; recuperación ({fmt_es(rec_ponderada_pct, 2)} %) "
                f"y RQD ({fmt_es(rqd_ponderado_pct, 2)} %) consistentes con longitudes."
            ),
        },
        {
            "verificacion": "Agua LGG vs RMR",
            "resultado": (
                f"{water_diff_count} corridas con condición de agua distinta a CDC en LGG; validar frente a nivel freático RMR."
                if water_diff_count > 0
                else "Sin discrepancias de condición de agua observadas en LGG respecto al estándar base."
            ),
        },
        {
            "verificacion": "Orientación estructural",
            "resultado": (
                f"{not_in_pair_count} registros sin par angular Dip–Azimuth en rango; confirmar aplicabilidad por tipo."
                if not_in_pair_count > 0
                else f"Todos los {n_est} registros presentan par Dip–Azimuth dentro de rango."
            ),
        },
        {
            "verificacion": "Profundidad estructural",
            "resultado": (
                f"{no_prof_count} registros con profundidad −1 o vacía; no graficados como puntos."
                if no_prof_count > 0
                else "Todos los registros estructurales cuentan con profundidad puntual válida."
            ),
        },
        {
            "verificacion": "Espaciamiento",
            "resultado": (
                f"{esp_con_cero_frac} corridas sin fracturas con espaciamiento calculado por longitud de corrida; revisar convención."
                if esp_con_cero_frac > 0
                else "Espaciamientos consistentes con los conteos de fracturas naturales y FRF."
            ),
        },
        {
            "verificacion": "Condición de juntas",
            "resultado": (
                f"{corridas_menos_uno_juntas} corrida(s) con −1 en condición de juntas (aporte 0 en RMR)."
                if corridas_menos_uno_juntas > 0
                else "Todas las corridas informan condición de juntas completa."
            ),
        },
        {
            "verificacion": "Motor de reglas SSOT",
            "resultado": (
                f"Sin observaciones activas (0 críticas, 0 advertencias)."
                if (blocking_issues == 0 and warn_issues == 0)
                else f"{blocking_issues} hallazgo(s) crítico(s)/bloqueante(s) y {warn_issues} alerta(s)/advertencia(s)."
            ),
        },
    ]

    lito_colors = _build_litho_color_map(enriched_runs, pol)

    has_collar = collar_este is not None and collar_norte is not None and collar_cota is not None
    has_survey = len(surveys_sorted) > 0
    geom_status_txt = (
        "Collar y Survey registrados."
        if (has_collar and has_survey)
        else "la validación de Collar y/o Survey permanece pendiente de completarse."
    )

    conclusion_text = (
        f"El tramo logueado de {fmt_es(total_lgg_m, 2)} m presenta recuperación ponderada de "
        f"{fmt_es(rec_ponderada_pct, 2)} % y RQD de {fmt_es(rqd_ponderado_pct, 2)} %. "
        f"Se registran {n_est} filas estructurales y {fmt_es(total_priority_m, 2)} m con RMR 1989 ≤ 40. "
        f"La continuidad LGG es {'consistente' if runs_continuous else 'discontinua en uno o más tramos'}; "
        f"{geom_status_txt}"
    )

    return {
        "meta": {
            "codigo": name,
            "proyecto": proyecto,
            "campana": campana_display,
            "campana_year": campana_year_str,
            "titulo_documento": "INFORME TÉCNICO INDIVIDUAL DE SONDAJE GEOTÉCNICO",
            "subtitulo_portada": f"{proyecto} · {campana_display} · Revisión preliminar",
            "header_text": f"Informe técnico individual de sondaje · {name} · {proyecto} {campana_year_str}".strip(),
            "fecha_emision": date.today().strftime("%d/%m/%Y"),
            "footer_prefix": "GEMA · Logueo geotécnico · Documento preliminar",
        },
        "sec01": {
            "rows": general_rows,
            "ficha_rows": ficha_rows,
            "trajectory_points": trajectory_points,
            "trajectory_note": (
                "Tabla de control calculada mediante curvatura mínima a partir del Collar y lecturas de Survey registradas."
                if trajectory_points
                else "Incorporar planta con collar y topografía, sección longitudinal y vista 3D calculadas a partir del Survey. "
                     "Tabla de control: profundidad medida, azimut, inclinación, Este, Norte y cota calculada. No se representa una trayectoria ficticia."
            ),
            "fuente_caption": (
                f"Fuente de generación automática: registros vigentes del sondaje {name} en GEMA Logueo Geotécnico. "
                "Los campos sin registro en base de datos se mantienen como Pendiente. La profundidad logueada no sustituye la profundidad final perforada."
            ),
        },
        "sec02": {
            "kpis": {
                "corridas_lgg": n_runs,
                "registros_est": n_est,
                "tipos_informados": tipos_informados,
                "dip_azimuth_rango": f"{dip_az_in_range} ({fmt_es((dip_az_in_range / n_est * 100.0) if n_est > 0 else 0.0, 2)} %)",
            },
            "tipo_paired_rows": tipo_paired_rows,
            "resumen_texto": (
                f"De {n_runs} corridas LGG, {len(est_intervals_covered)} presentan registros en LG EST. "
                f"De las {n_est} filas estructurales, {prof_valid_count} presentan profundidad puntual válida; "
                f"{no_prof_count} no se ubican como puntos. Los tipos incluyen estructuras y otros registros; "
                f"{n_est} no equivale necesariamente a {n_est} planos orientados."
            ),
            "fig1_caption": (
                "Figura 1. Registros estructurales por profundidad, Dip y Azimuth, frecuencia de fracturas y espaciamiento. "
                "Se conservan las unidades y los valores registrados en LG EST y RMR. Los ángulos se grafican cuando son válidos individualmente."
            ),
            "conteos_lgg_texto": (
                f"Conteos de LGG: {total_frac_nat} fracturas naturales y {total_frf} FRF; "
                f"{fmt_es(total_lrf_m, 2)} m de roca fracturada. Se muestran de manera independiente al número de filas del logueo estructural."
            ),
        },
        "sec03": {
            "orientacion_texto": (
                f"{alfa_beta_in_range} registros tienen Alfa y Beta dentro de rango. Hay {dip_az_in_range} pares Dip–Azimuth dentro de rango; "
                f"{not_in_pair_count} no cumplen dicha condición o no contienen el par. Verificar la convención de Azimuth y la calidad del testigo orientado antes de derivar familias estructurales."
            ),
            "fig2_caption": (
                "Figura 1. Pares Dip–Azimuth dentro de rango e intemperismo por registro. Sin interpretación de familias ni corrección de sesgo de orientación."
            ),
            "condicion_rows": condition_rows,
            "condicion_nota": " ".join(cond_notes),
            "analisis_completar_texto": (
                "Con Collar, Survey, referencia Alfa/Beta y control de orientación: verificar Dip/Dip Direction, generar estereograma de polos, "
                "diagrama de rosetas, familias y estadísticas por dominio litológico. No se asume que Azimuth corresponde a dirección de buzamiento."
            ),
        },
        "sec04": {
            "kpis": {
                "longitud_logueada": f"{fmt_es(total_lgg_m, 2)} m",
                "recuperacion_ponderada": f"{fmt_es(rec_ponderada_pct, 2)} %" if rec_ponderada_pct is not None else "Pendiente",
                "rqd_ponderado": f"{fmt_es(rqd_ponderado_pct, 2)} %" if rqd_ponderado_pct is not None else "Pendiente",
                "roca_fracturada": (
                    f"{fmt_es(total_lrf_m, 2)} m ({fmt_es(lrf_pct, 2)} %)" if lrf_pct is not None else "Pendiente"
                ),
            },
            "fig3_caption": (
                f"Figura 2. Perfil por profundidad: litología principal, recuperación, RQD, frecuencia de fracturas y RMR 1976/1989. "
                f"Elaborado con las {n_runs} corridas del sondaje."
            ),
            "lito_res_paired_rows": lito_res_paired_rows,
            "dom_texto": (
                f"Predominan {dom_lito[0]} ({fmt_es(dom_lito_pct, 2)} % de la longitud logueada) y resistencia de campo "
                f"{dom_res[0]} ({fmt_es(dom_res_pct, 2)} %). LITO 2 y LITO 3 deben conservarse en la planilla detallada; "
                "se requiere catálogo litológico para interpretar los códigos. La estimación ISRM no equivale a un ensayo UCS."
            ),
            "formulas_caption": (
                "Recuperación global = Σ longitud recuperada / Σ longitud de corrida × 100. "
                "RQD global = Σ longitud RQD / Σ longitud de corrida × 100."
            ),
        },
        "sec05": {
            "summary_rows": [
                {
                    "clasificacion": "RMR 1976",
                    "rango": rmr76_range,
                    "promedio": fmt_es(rmr76_wavg, 2, "—"),
                },
                {
                    "clasificacion": "RMR 1989",
                    "rango": rmr89_range,
                    "promedio": fmt_es(rmr89_wavg, 2, "—"),
                },
            ],
            "fig4_caption": (
                "Figura 3. Comparación de longitudes por calidad de roca registrada en RMR 1976 y RMR 1989."
            ),
            "quality_rows": rmr_quality_rows,
            "priority_rows": priority_rows,
            "priority_summary": (
                f"Estos sectores suman {fmt_es(total_priority_m, 2)} m. Revisar recuperación, condición de juntas, agua, fotografías y registros originales. "
                "La calidad RMR es descriptiva del sondaje, no un diagnóstico directo de estabilidad del talud."
                if priority_rows
                else "No se registran tramos con RMR 1989 ≤ 40 en las corridas evaluadas."
            ),
            "rmr_caption": (
                "RMR ponderado = Σ(RMR × longitud de corrida) / Σ(longitud de corrida)."
                + (f" {corridas_menos_uno_juntas} corrida(s) contiene(n) −1 en condición de juntas; los resultados son preliminares." if corridas_menos_uno_juntas else "")
            ),
        },
        "sec06": {
            "plt_count": len(plt_rows),
            "plt_rows": plt_rows,
            "ensayos_intro": (
                f"Se registran {len(plt_rows)} ensayo(s) PLT vinculados al sondaje en GEMA. "
                "Para ensayos de laboratorio adicionales, incorporar muestras por código, intervalo FROM–TO, litología y certificado."
                if plt_rows
                else "Incorporar muestras por código, intervalo FROM–TO, litología, tipo de ensayo y certificado. "
                     "No hay resultados de ensayos PLT registrados en el sondaje actual."
            ),
            "ensayos_pendientes_rows": [
                {"ensayo": "PLT / UCS", "resultados": "Is(50), UCS estimada o ensayada (MPa), modo de rotura"},
                {"ensayo": "Triaxial / corte directo", "resultados": "σ₃, σ₁ a rotura, c, φ; pico y residual cuando corresponda"},
                {"ensayo": "Tracción indirecta / CE", "resultados": "Resistencia a tracción (MPa), E (GPa), ν"},
                {"ensayo": "Registro fotográfico", "resultados": "Cajas, muestras, testigos orientados y certificados"},
            ],
            "qaqc_rows": qaqc_rows,
            "conclusion_text": conclusion_text,
            "anexos_caption": (
                "Anexos para emisión definitiva: planillas LGG, LG EST, RMR filtradas por taladro; Collar y Survey; "
                "fotografías; certificados de ensayos; registro de orientación y trazabilidad QA/QC."
            ),
        },
        "_chart_inputs": {
            "max_depth": max([r["a"] for r in enriched_runs] + [p[1] for p in est_scatter_tipo] + [1.0]),
            "runs": enriched_runs,
            "lito_colors": lito_colors,
            "est_scatter_tipo": est_scatter_tipo,
            "est_scatter_dip": est_scatter_dip,
            "est_scatter_az": est_scatter_az,
            "tipo_order": [row["tipo"] for row in tipo_rows_flat],
            "dip_az_pairs": dip_az_pairs,
            "weathering_counts": sorted(weathering_counter.items(), key=lambda kv: (-kv[1], kv[0])),
            "rmr_quality_rows": rmr_quality_rows,
        },
    }
