"""
Generate enriched metadata catalog (`rules_catalog_metadata.json`) for GET /api/validation/rules
by combining canonical MD specifications in `catalogo_reglas/*.md`, SSOT registry specs, and
Excel PLT Regulares audit categories.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.core.rules_plt_regulares import CATEGORIES_REGISTRY_PLT_REGULARES  # noqa: E402
from app.validation.evaluators import build_default_registry  # noqa: E402


MD_DIR = ROOT / "catalogo_reglas"
OUT_PATH = ROOT / "backend" / "app" / "validation" / "specs" / "rules_catalog_metadata.json"

ID_PAT = re.compile(r"^[a-zA-Z0-9_]+\.[A-Z]{2,5}\.\d+$")


def clean_md_text(raw: str) -> str:
    txt = raw.replace("<br>", "\n").replace("<br/>", "\n").replace("<br />", "\n")
    txt = re.sub(r"\*\*([^*]+)\*\*", r"\1", txt)
    txt = re.sub(r"\*([^*]+)\*", r"\1", txt)
    txt = re.sub(r"`([^`]+)`", r"\1", txt)
    txt = re.sub(r"\n{3,}", "\n\n", txt)
    return txt.strip()


def clean_cell(raw: str) -> str:
    return clean_md_text(raw).strip()


def extract_columns(raw_error_col: str, fallback_field: str) -> List[str]:
    cleaned = clean_md_text(raw_error_col)
    if not cleaned or cleaned in ("—", "-", "N/A"):
        return [fallback_field] if fallback_field else []
    # Keep field identifiers cleanly
    tokens = re.findall(r"[a-zA-Z_][a-zA-Z0-9_]*", cleaned)
    seen: List[str] = []
    skip = {"y", "o", "en", "con", "sin", "de", "la", "el", "las", "los", "fila", "cualquiera", "todos"}
    for t in tokens:
        if t.lower() in skip and t != "de":
            continue
        if t not in seen:
            seen.append(t)
    if fallback_field and fallback_field not in seen:
        seen.insert(0, fallback_field)
    return seen or ([fallback_field] if fallback_field else [])


def parse_format_a_md(fname: str, module_label: str) -> tuple[Dict[str, Dict[str, Any]], List[Dict[str, Any]]]:
    """Parse Format A catalogs (02_01 LGG, 03_01 EST, 04_01 RMR)."""
    text = (MD_DIR / fname).read_text(encoding="utf-8")
    by_token: Dict[str, Dict[str, Any]] = {}
    ui_rules: List[Dict[str, Any]] = []
    current_field = ""

    in_proposed_section = False
    for line in text.splitlines():
        if line.startswith("## ") or line.startswith("### "):
            heading_l = line.lower()
            if "propuesta" in heading_l or "pendiente" in heading_l:
                in_proposed_section = True
            elif re.match(r"^##\s+\d+\.", line):
                in_proposed_section = False
            m_fld = re.search(r"`([a-z0-9_]+)`", line)
            if m_fld:
                current_field = m_fld.group(1)

        if in_proposed_section or not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.split("|")[1:-1]]
        if len(cells) < 6:
            continue

        raw_codes = re.sub(r"[`*]", "", cells[0]).strip()
        tokens = [t.strip() for t in re.split(r"\s*/\s*", raw_codes) if ID_PAT.match(t.strip())]
        if not tokens:
            continue
        # Exclude retired frac_nat.COD.7 / .8 and any PEND.*
        if any(t.startswith("PEND.") or t in ("frac_nat.COD.7", "frac_nat.COD.8") for t in tokens):
            continue

        regla_name = clean_cell(cells[1])
        desc = clean_md_text(cells[2])
        capa = clean_cell(cells[3])
        sev_raw = clean_cell(cells[4]).upper()
        err_col = clean_cell(cells[5])

        if sev_raw in ("", "—", "-", "UI", "INFO", "INFORMATIVA"):
            sev = "INFORMATIVA"
        elif sev_raw in ("CRITICA", "CRÍTICA", "BLOQUEO"):
            sev = "ALERTA"
        elif "VACIO" in sev_raw:
            sev = "VACIO"
        elif "ALERTA" in sev_raw:
            sev = "ALERTA"
        elif "ADVERTENCIA" in sev_raw:
            sev = "ADVERTENCIA"
        else:
            sev = "INFORMATIVA"

        field_guess = tokens[0].split(".")[0] if "." in tokens[0] else current_field
        cols = extract_columns(err_col, field_guess)

        entry = {
            "code": tokens[0],
            "aliases": tokens,
            "name": regla_name,
            "module": module_label,
            "field": field_guess,
            "columns": cols,
            "description": desc,
            "layer": capa or "UI",
            "severity": sev,
            "source_doc": fname,
        }
        for tok in tokens:
            by_token[tok] = entry

        if capa.upper() == "UI":
            ui_rules.append(entry)

    return by_token, ui_rules


def parse_format_b_md(fname: str, module_label: str) -> Dict[str, Dict[str, Any]]:
    """Parse Format B catalogs (01 Collar & Survey, 05 PLT, 06 EOH)."""
    text = (MD_DIR / fname).read_text(encoding="utf-8")
    by_token: Dict[str, Dict[str, Any]] = {}
    current_field = ""

    for line in text.splitlines():
        if line.startswith("###") or line.startswith("####"):
            m_fld = re.search(r"`([a-z0-9_]+)`", line)
            if m_fld:
                current_field = m_fld.group(1)
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.split("|")[1:-1]]
        if len(cells) < 5:
            continue
        raw_id = re.sub(r"[`*]", "", cells[0]).strip()
        if not ID_PAT.match(raw_id):
            continue
        what = clean_cell(cells[1])
        where_op = clean_cell(cells[2])
        when_app = clean_cell(cells[3])
        sev_effect = clean_cell(cells[4])
        field_guess = raw_id.split(".")[0] if "." in raw_id else current_field
        desc_parts = []
        if when_app:
            desc_parts.append(f"Cuando: {when_app}")
        if what:
            desc_parts.append(f"Entonces: {what}")
        if sev_effect:
            desc_parts.append(f"Efecto: {sev_effect}")
        by_token[raw_id] = {
            "code": raw_id,
            "name": what,
            "module": module_label,
            "field": field_guess,
            "columns": [field_guess] if field_guess else [],
            "description": "\n".join(desc_parts),
            "layer": where_op,
            "source_doc": fname,
        }
    return by_token


# Targeted MD cross-walk for Collar & Survey, EOH, and PLT codes
COLLAR_EOH_PLT_MD_MAP: Dict[str, Dict[str, Any]] = {
    "collar.name.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El código de taladro está vacío o en '-1'.\nEntonces: Emite error VACIO en cabecera Collar y bloquea el guardado."},
    "collar.name.LEN": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El código de taladro supera 50 caracteres.\nEntonces: Emite ALERTA para respetar VARCHAR(50) en base de datos."},
    "collar.proyecto.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El proyecto geológico está vacío.\nEntonces: Emite error VACIO en cabecera Collar y bloquea el guardado."},
    "collar.geologo.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El responsable geotécnico está vacío.\nEntonces: Emite error VACIO en cabecera Collar y bloquea el guardado."},
    "collar.diametro.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El diámetro nominal está vacío.\nEntonces: Emite error VACIO en cabecera Collar y bloquea el guardado."},
    "collar.inclinacion.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La inclinación está vacía (0° sí es válido).\nEntonces: Emite error VACIO en cabecera Collar y bloquea el guardado."},
    "collar.inclinacion.DOM": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La inclinación está fuera del rango [-90, 90] grados.\nEntonces: Emite ALERTA y bloquea el guardado."},
    "collar.campana.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La campaña del taladro está vacía.\nEntonces: Emite error VACIO en cabecera Collar y bloquea el guardado."},
    "collar.collar_este.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La coordenada Este oficial está vacía o en 0.\nEntonces: Emite error VACIO y bloquea el guardado."},
    "collar.collar_este.DOM": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La coordenada Este no es numérica o es negativa.\nEntonces: Emite ALERTA y bloquea el guardado."},
    "collar.collar_norte.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La coordenada Norte oficial está vacía o en 0.\nEntonces: Emite error VACIO y bloquea el guardado."},
    "collar.collar_norte.DOM": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La coordenada Norte no es numérica o es negativa.\nEntonces: Emite ALERTA y bloquea el guardado."},
    "collar.collar_cota.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La cota oficial está vacía o en 0.\nEntonces: Emite error VACIO y bloquea el guardado."},
    "collar.collar_cota.DOM": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La cota oficial no es numérica o es negativa.\nEntonces: Emite ALERTA y bloquea el guardado."},
    "collar.prof_final_eoh.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La profundidad final EOH está vacía.\nEntonces: Emite error VACIO y bloquea el guardado."},
    "collar.prof_final_eoh.POS": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La profundidad final EOH es <= 0 m.\nEntonces: Emite ALERTA y bloquea el guardado."},
    "COLLAR_EOH_DISCREPA_LGG": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Dado: Collar con EOH válido y corridas LGG registradas.\nCuando: |EOH - max(A_LGG)| > 0.05 m.\nEntonces: Emite ADVERTENCIA comparando EOH oficial contra avance final LGG.", "technical_formula": "|EOH_Collar - max(a_LGG)| <= 0.05 m"},
    "survey.depth.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: Una fila activa de Survey tiene profundidad vacía.\nEntonces: Emite VACIO en Survey."},
    "survey.depth.DOM": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: La profundidad de Survey es negativa o no numérica.\nEntonces: Emite ALERTA en Survey."},
    "SURVEY_DEPTH_EXCEDE_EOH": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Dado: Lectura Survey y EOH oficial válido en Collar.\nCuando: Depth_Survey > EOH_Collar + 0.05 m.\nEntonces: Emite ALERTA por exceder profundidad final del sondaje."},
    "survey.dip.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El ángulo Dip está vacío en una fila activa de Survey.\nEntonces: Emite VACIO en Survey."},
    "SURVEY_DIP_RANGO": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El Dip en Survey está fuera de [-90, 90] o [0, 90] según corresponda.\nEntonces: Emite ALERTA en Survey."},
    "SURVEY_DIP_CAMBIO_BRUSCO": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Dado: Estaciones consecutivas de Survey.\nCuando: |Dip[i] - Dip[i-1]| > 2°.\nEntonces: Emite ADVERTENCIA por desviación brusca."},
    "survey.azimuth.OBL": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El Azimut está vacío en una fila activa de Survey.\nEntonces: Emite VACIO en Survey."},
    "SURVEY_AZIMUTH_RANGO": {"source_doc": "01_COLLAR_Y_SURVEY.md", "description": "Cuando: El Azimut está fuera de [0°, 360°].\nEntonces: Emite ALERTA en Survey."},
    "eoh.cruce_cuadruple.CRU.1": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Dado: Lote completo (Collar, Survey, LGG, EST, RMR).\nCuando: EOH oficial de Collar o Survey difiere > 0.05 m del avance máximo en LGG.\nEntonces: Emite ALERTA R301 en hoja Cruce General.", "technical_formula": "|EOH - max(A_LGG)| <= 0.05 m"},
    "eoh.collar_ausente.EXI.1": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Cuando: Un taladro con logueo LGG no existe en la hoja Collar.\nEntonces: Emite ALERTA R302 en auditoría Excel."},
    "eoh.survey_ausente.EXI.1": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Cuando: Un taladro con logueo LGG no tiene lecturas en la hoja Survey.\nEntonces: Emite ALERTA R303 en auditoría Excel."},
    "eoh.collar_eoh.OBL.1": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Cuando: El valor EOH en hoja Collar está vacío o no es numérico.\nEntonces: Emite VACIO R304 en auditoría Excel."},
    "eoh.survey_depth.OBL.1": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Cuando: Las lecturas Depth de un taladro en Survey están vacías o no son numéricas.\nEntonces: Emite VACIO R305 en auditoría Excel."},
    "eoh.collar_duplicado.UNI.1": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Cuando: Un taladro aparece duplicado en Collar con cotas EOH distintas.\nEntonces: Emite ALERTA R306 y suspende el cruce EOH."},
    "eoh.taladro_huerfano.EXI.1": {"source_doc": "06_CRUCE_GENERAL_Y_EOH.md", "description": "Cuando: Un taladro tiene filas en Estructural o RMR pero no existe en LGG.\nEntonces: Emite ALERTA R307."},
}


def main() -> None:
    lgg_map, lgg_ui = parse_format_a_md("02_01_LOGUEO_GENERAL_LGG.md", "LGG")
    est_map, est_ui = parse_format_a_md("03_01_LOGUEO_ESTRUCTURAL.md", "ESTRUCTURAL")
    rmr_map, rmr_ui = parse_format_a_md("04_01_VALIDACION_RMR.md", "Validación RMR")
    col_map = parse_format_b_md("01_COLLAR_Y_SURVEY.md", "Collar & Survey")
    plt_map = parse_format_b_md("05_ENSAYOS_PLT.md", "PLT")
    eoh_map = parse_format_b_md("06_CRUCE_GENERAL_Y_EOH.md", "Cruce General")

    combined_md: Dict[str, Dict[str, Any]] = {}
    for m in (col_map, plt_map, eoh_map, rmr_map, est_map, lgg_map):
        combined_md.update(m)

    reg = build_default_registry()
    rule_metadata: Dict[str, Dict[str, Any]] = {}

    for rule in reg.ordered_rules():
        candidates: List[str] = [rule.code]
        if rule.back_code:
            candidates.append(rule.back_code)
        for pfx in ("lgg.", "est.", "rmr.", "collar.", "survey.", "eoh.", "plt."):
            if rule.code.startswith(pfx):
                candidates.append(rule.code[len(pfx):])

        matched = None
        for cand in candidates:
            if cand in combined_md:
                matched = combined_md[cand]
                break

        meta: Dict[str, Any] = {}
        if matched:
            meta["description"] = matched["description"]
            meta["columns"] = matched.get("columns") or [rule.field]
            meta["source_doc"] = matched.get("source_doc", "")
            meta["layer"] = matched.get("layer", "Front / Back")
        elif rule.code in COLLAR_EOH_PLT_MD_MAP:
            override = COLLAR_EOH_PLT_MD_MAP[rule.code]
            meta["description"] = override["description"]
            meta["columns"] = [rule.field]
            meta["source_doc"] = override.get("source_doc", "")
            if "technical_formula" in override:
                meta["technical_formula"] = override["technical_formula"]
        else:
            # PLT or other rule without exact dot-code match: pull from PLT doc/parameters cleanly
            if rule.code.startswith("plt.") and rule.code.endswith(".OBL"):
                fld = rule.field
                md_obl = plt_map.get(f"{fld}.OBL.1")
                meta["description"] = md_obl["description"] if md_obl else f"Cuando: El campo {fld} está vacío o en '-1'.\nEntonces: Emite VACIO y bloquea guardado en PLT."
                meta["columns"] = [fld]
                meta["source_doc"] = "05_ENSAYOS_PLT.md"
            else:
                meta["description"] = f"Regla activa ({rule.module}): {rule.name}."
                meta["columns"] = [rule.field]
                meta["source_doc"] = "05_ENSAYOS_PLT.md" if rule.module == "PLT" else ""

        rule_metadata[rule.code] = meta

    # Excel PLT Regulares rules (rules_plt_regulares.py) not represented verbatim in live SSOT PLT rules
    existing_codes = {r.code for r in reg.ordered_rules()}
    plt_excel_rules: List[Dict[str, Any]] = []
    for cat_key, cat_obj in CATEGORIES_REGISTRY_PLT_REGULARES.items():
        short_code = cat_key.replace("CAT_", "", 1)
        if short_code in existing_codes or short_code == "CAMPO_OBLIGATORIO_VACIO":
            continue
        plt_excel_rules.append({
            "code": short_code,
            "back_code": cat_key,
            "legacy_code": cat_key,
            "name": cat_obj.name,
            "module": "PLT (Excel)",
            "field": "ensayo_plt",
            "columns": ["Ensayos PLT Regulares"],
            "severity": cat_obj.severity,
            "scope": ["Back"],
            "operations": ["excel_review"],
            "description": f"Cuando: Se audita una fila en la planilla Excel de Ensayos PLT Regulares.\nEntonces: {cat_obj.name}",
            "source_doc": "05_ENSAYOS_PLT.md",
            "enabled": True,
        })

    # Active UI-only rules from MDs (LGG / Estructural / RMR)
    ui_catalog: List[Dict[str, Any]] = []
    seen_ui = set()
    for ui_item in (lgg_ui + est_ui + rmr_ui):
        c = ui_item["code"]
        if c in existing_codes or c in seen_ui:
            continue
        seen_ui.add(c)
        ui_catalog.append({
            "code": c,
            "back_code": None,
            "legacy_code": None,
            "name": ui_item["name"],
            "module": ui_item["module"],
            "field": ui_item["field"],
            "columns": ui_item["columns"],
            "severity": ui_item["severity"],
            "scope": ["UI"],
            "operations": ["preview"],
            "description": ui_item["description"],
            "source_doc": ui_item["source_doc"],
            "enabled": True,
        })

    payload = {
        "ssot_metadata": rule_metadata,
        "extra_catalog_rules": plt_excel_rules + ui_catalog,
    }
    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_PATH} ({len(rule_metadata)} SSOT enriched + {len(plt_excel_rules)} PLT Excel + {len(ui_catalog)} UI rules)")


if __name__ == "__main__":
    main()
