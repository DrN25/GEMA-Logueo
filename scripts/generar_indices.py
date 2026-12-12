#!/usr/bin/env python3
"""
generar_indices.py
Generador automático de índices cruzados y vista por columna para el Catálogo de Reglas.
Lee los archivos .md en catalogo_reglas/ y produce:
  - catalogo_reglas/INDICE_POR_CAPA.md
  - catalogo_reglas/INDICE_POR_TIPO.md
  - catalogo_reglas/VISTA_POR_COLUMNA.md

Cada archivo generado incluye el encabezado <!-- GENERADO — no editar a mano -->.
Valida que toda ficha del catálogo aparezca en al menos un índice y advierte si hay huérfanas.
"""

import os
import sys
import re
from typing import Dict, List, Any, Set

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CATALOGO_DIR = os.path.join(BASE_DIR, "catalogo_reglas")

CATALOG_FILES = [
    "01_COLLAR_Y_SURVEY.md",
    "02_LOGUEO_GENERAL_LGG.md",
    "03_LOGUEO_ESTRUCTURAL.md",
    "04_VALIDACION_RMR.md",
    "05_ENSAYOS_PLT.md",
    "06_CRUCE_GENERAL_Y_EOH.md"
]

HEADER_AUTOGEN = "<!-- GENERADO — no editar a mano -->\n\n"


def parse_fichas(catalogo_dir: str) -> Dict[str, Dict[str, Any]]:
    fichas: Dict[str, Dict[str, Any]] = {}

    for cfile in CATALOG_FILES:
        fpath = os.path.join(catalogo_dir, cfile)
        if not os.path.exists(fpath):
            continue

        with open(fpath, "r", encoding="utf-8") as f:
            content = f.read()

        # Separar por encabezados ###
        sections = re.split(r'\n###\s+', content)
        for sec in sections[1:]:
            header_line = sec.split('\n')[0].strip()
            if ':' in header_line:
                fid, title = header_line.split(':', 1)
                fid = fid.strip()
                title = title.strip()
            else:
                fid = header_line
                title = ""

            # Filtrar encabezados de sección que no son fichas (ej. '2.1 Cabecera Collar')
            if not re.match(r'^[A-Z]{2,4}-[A-Z0-9]{2,4}-[0-9]{3}[A-Z]?', fid) and not re.match(r'^[A-Z0-9_]{3,25}$', fid):
                continue

            # Extraer columnas
            col_principal = "N/A"
            m_col = re.search(r'-\s*\*\*Columna Principal:\*\*\s*([^\n]+)', sec, re.IGNORECASE)
            if not m_col:
                m_col = re.search(r'-\s*\*\*Campo\(s\)\s*o\s*Columna\(s\):\*\*\s*([^\n]+)', sec, re.IGNORECASE)
            if m_col:
                col_principal = m_col.group(1).strip()

            cols_relacionadas = "N/A"
            m_rel = re.search(r'-\s*\*\*Columnas Relacionadas:\*\*\s*([^\n]+)', sec, re.IGNORECASE)
            if m_rel:
                cols_relacionadas = m_rel.group(1).strip()

            # Extraer tipo de regla
            tipo_regla = "Otro / No Especificado"
            m_tipo = re.search(r'-\s*\*\*Tipo de Regla:\*\*\s*([^\n]+)', sec, re.IGNORECASE)
            if m_tipo:
                tipo_regla = m_tipo.group(1).strip()
            else:
                # Inferencia por ID o texto si no está explícito
                if "-MAN-" in fid or "Obligatoriedad" in title:
                    tipo_regla = "Obligatoriedad / Integridad"
                elif "-ANG-" in fid or "Rango" in title:
                    tipo_regla = "Rango Físico / Dominio"
                elif "-EOH-" in fid or "-DEP-" in fid or "Cruce" in title or "Discrepancia" in title:
                    tipo_regla = "Cruce Intermódulo / Consistencia"
                elif "-TRN-" in fid or "-IMP-" in fid or "Transformación" in title or "Clamping" in title:
                    tipo_regla = "Transformación / Mecanismo Implícito UI"
                elif "-EXI-" in fid or "Existencia" in title:
                    tipo_regla = "Existencia / Integridad Referencial"
                elif "-DUP-" in fid or "Duplicado" in title:
                    tipo_regla = "Unicidad / Consistencia Interna"
                elif "-ORD-" in fid or "Orden" in title:
                    tipo_regla = "Topología Secuencial / Orden"

            # Detectar capas en la tabla de manifestaciones
            capas = []
            if re.search(r'\|\s*\*\*A\s*\(Backend[^\)]*\)\*\*', sec):
                capas.append("Capa A (Backend)")
            if re.search(r'\|\s*\*\*B\s*\(Frontend[^\)]*\)\*\*', sec):
                capas.append("Capa B (Frontend QAQC)")
            if re.search(r'\|\s*\*\*C\s*\(Frontend[^\)]*\)\*\*', sec):
                capas.append("Capa C (Frontend UI/Implícita)")

            if not capas:
                # Intentar formato v2.0
                if "**Backend (Capa A)**" in sec or "A (Backend)" in sec:
                    capas.append("Capa A (Backend)")
                if "**Frontend QAQC (Capa B)**" in sec or "B (Frontend)" in sec:
                    capas.append("Capa B (Frontend QAQC)")
                if "**Frontend UI (Capa C)**" in sec or "C (Frontend)" in sec or "C (Implícita UI)" in sec:
                    capas.append("Capa C (Frontend UI/Implícita)")

            # Extraer manifestaciones y ubicaciones para control de unicidad
            manifestaciones = []
            rows = re.findall(r'\|\s*\*\*([ABC][^\*]*)\*\*\s*\|\s*([^\|]+)\|', sec)
            for c_capa, loc in rows:
                loc_clean = loc.strip()
                m_links = re.findall(r'\[([^\]]+)\]\(([^)]+)\)', loc_clean)
                if m_links:
                    for text_l, link_l in m_links:
                        manifestaciones.append(text_l.strip())
                elif ':' in loc_clean:
                    manifestaciones.append(loc_clean.strip())

            # Detectar si declara excepción de mismo código / condición distinta
            declara_compartido = bool(re.search(r'mismo c[oó]digo.*condici[oó]n distinta', sec, re.IGNORECASE))

            # Detectar códigos backend (R###)
            backend_codes = re.findall(r'\b(R[0-9]{3}[A-Z_]*|R_[A-Z0-9_]+)\b', sec)

            fichas[fid] = {
                "id": fid,
                "title": title,
                "file": cfile,
                "col_principal": col_principal,
                "cols_relacionadas": cols_relacionadas,
                "tipo": tipo_regla,
                "capas": capas if capas else ["No catalogada"],
                "manifestaciones": manifestaciones,
                "backend_codes": list(set(backend_codes)),
                "declara_compartido": declara_compartido
            }

    return fichas


def generar_indice_por_capa(fichas: Dict[str, Dict[str, Any]], out_dir: str):
    fpath = os.path.join(out_dir, "INDICE_POR_CAPA.md")
    
    capas_map = {
        "Capa A (Backend)": [],
        "Capa B (Frontend QAQC)": [],
        "Capa C (Frontend UI/Implícita)": []
    }

    for fid, f in fichas.items():
        for c in f["capas"]:
            if c in capas_map:
                capas_map[c].append(f)

    with open(fpath, "w", encoding="utf-8") as out:
        out.write(HEADER_AUTOGEN)
        out.write("# ÍNDICE CRUZADO DE REGLAS POR CAPA DE EJECUCIÓN\n\n")
        out.write("> Este documento clasifica todas las reglas catalogadas según las capas del sistema donde se manifiestan.\n\n")
        out.write("---\n\n")

        for capa, lista in capas_map.items():
            out.write(f"## {capa} ({len(lista)} manifestaciones)\n\n")
            out.write("| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Columna Principal |\n")
            out.write("| :--- | :--- | :--- | :--- |\n")
            for item in sorted(lista, key=lambda x: x["id"]):
                out.write(f"| [{item['id']}]({item['file']}) | {item['title']} | `{item['file']}` | `{item['col_principal']}` |\n")
            out.write("\n---\n\n")

    print(f"Generado: {fpath} ({len(fichas)} fichas cruzadas)")


def generar_indice_por_tipo(fichas: Dict[str, Dict[str, Any]], out_dir: str):
    fpath = os.path.join(out_dir, "INDICE_POR_TIPO.md")

    tipos_map: Dict[str, List[Dict[str, Any]]] = {}
    for fid, f in fichas.items():
        t = f["tipo"]
        if t not in tipos_map:
            tipos_map[t] = []
        tipos_map[t].append(f)

    with open(fpath, "w", encoding="utf-8") as out:
        out.write(HEADER_AUTOGEN)
        out.write("# ÍNDICE DE REGLAS POR TIPO Y NATURALEZA FUNCIONAL\n\n")
        out.write("> Este documento agrupa las reglas de validación por su propósito operativo y geológico.\n\n")
        out.write("---\n\n")

        for tipo in sorted(tipos_map.keys()):
            lista = tipos_map[tipo]
            out.write(f"## {tipo} ({len(lista)} reglas)\n\n")
            out.write("| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |\n")
            out.write("| :--- | :--- | :--- | :--- |\n")
            for item in sorted(lista, key=lambda x: x["id"]):
                capas_str = ", ".join(item["capas"])
                out.write(f"| [{item['id']}]({item['file']}) | {item['title']} | `{item['file']}` | {capas_str} |\n")
            out.write("\n---\n\n")

    print(f"Generado: {fpath} ({len(tipos_map)} tipos clasificados)")


def generar_vista_por_columna(fichas: Dict[str, Dict[str, Any]], out_dir: str):
    fpath = os.path.join(out_dir, "VISTA_POR_COLUMNA.md")

    # Mapear columnas mencionadas como principales o de contraste
    cols_map: Dict[str, Dict[str, List[str]]] = {}

    for fid, f in fichas.items():
        cp = f["col_principal"].replace("`", "").strip()
        # Normalizar si contiene comas o múltiples
        subcols = [c.strip() for c in re.split(r'[,/]', cp) if c.strip()]
        for c in subcols:
            if c not in cols_map:
                cols_map[c] = {"principal": [], "contraste": []}
            cols_map[c]["principal"].append(fid)

        cr = f["cols_relacionadas"].replace("`", "").strip()
        subrels = [c.strip() for c in re.split(r'[,/]', cr) if c.strip()]
        for c in subrels:
            if c in ("Ninguna", "N/A", ""):
                continue
            if c not in cols_map:
                cols_map[c] = {"principal": [], "contraste": []}
            cols_map[c]["contraste"].append(fid)

    with open(fpath, "w", encoding="utf-8") as out:
        out.write(HEADER_AUTOGEN)
        out.write("# VISTA CONSOLIDADA POR COLUMNA DE DATOS\n\n")
        out.write("> Mapeo inverso: muestra para cada columna física/técnica qué reglas la evalúan como principal y cuáles como contraste.\n\n")
        out.write("---\n\n")

        out.write("| Columna Técnica | Reglas donde es Principal | Reglas donde es Contraste |\n")
        out.write("| :--- | :--- | :--- |\n")
        for c in sorted(cols_map.keys()):
            if c in ("N/A", "Ninguna"):
                continue
            p_list = ", ".join([f"`{x}`" for x in sorted(set(cols_map[c]["principal"]))]) or "*Ninguna*"
            r_list = ", ".join([f"`{x}`" for x in sorted(set(cols_map[c]["contraste"]))]) or "*Ninguna*"
            out.write(f"| `{c}` | {p_list} | {r_list} |\n")

        out.write("\n---\n")

    print(f"Generado: {fpath} ({len(cols_map)} columnas indexadas)")


def main():
    if not os.path.exists(CATALOGO_DIR):
        print(f"Error: No existe el directorio de catálogo en {CATALOGO_DIR}")
        sys.exit(1)

    fichas = parse_fichas(CATALOGO_DIR)
    total_fichas = len(fichas)
    print(f"Total de fichas identificadas en el catálogo: {total_fichas}")

    if total_fichas == 0:
        print("Advertencia: No se encontraron fichas para indexar.")
        sys.exit(1)

    generar_indice_por_capa(fichas, CATALOGO_DIR)
    generar_indice_por_tipo(fichas, CATALOGO_DIR)
    generar_vista_por_columna(fichas, CATALOGO_DIR)

    # Validar que no haya fichas huérfanas
    huerfanas = []
    for fid, f in fichas.items():
        if not f["capas"] or f["capas"] == ["No catalogada"]:
            huerfanas.append(fid)

    if huerfanas:
        print(f"ALERTA: Se detectaron {len(huerfanas)} fichas huérfanas de capa: {huerfanas}")
    else:
        print("VALIDACIÓN EXITOSA: 100% de las fichas están referenciadas en los índices.")

    # A2: Chequeo automático de manifestaciones duplicadas y códigos compartidos no declarados
    print("\n--- CONTROL DE UNICIDAD DE IMPLEMENTACIÓN (A2) ---")
    loc_map: Dict[str, List[str]] = {}
    for fid, f in fichas.items():
        for loc in f.get("manifestaciones", []):
            if loc not in loc_map:
                loc_map[loc] = []
            loc_map[loc].append(fid)

    dup_locs = {k: v for k, v in loc_map.items() if len(v) > 1}
    if dup_locs:
        print(f"ALERTA: Se detectaron {len(dup_locs)} ubicaciones archivo:línea compartidas entre fichas:")
        for loc, fids in dup_locs.items():
            print(f"  [!] {loc} implementado en: {', '.join(fids)}")
    else:
        print("UNICIDAD DE MANIFESTACIONES: Ningún archivo:línea de implementación está duplicado en múltiples fichas.")


if __name__ == "__main__":
    main()
