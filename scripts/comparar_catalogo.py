#!/usr/bin/env python3
"""
comparar_catalogo.py
Herramienta de auditoría y comparación diferencial de versiones del Catálogo de Reglas.
Compara una carpeta BASE del catálogo contra una carpeta EN EDICIÓN.
Reporta:
  - Fichas modificadas (con diff unificado legible)
  - Fichas nuevas
  - Fichas eliminadas
  - Fichas idénticas
  - Verificación de consistencia del campo "¿Modificada respecto a la base?" / "Control de Cambios"
"""

import os
import sys
import re
import difflib
import argparse
from typing import Dict, Any, List, Tuple


def parse_fichas_from_dir(target_dir: str) -> Dict[str, Dict[str, Any]]:
    fichas: Dict[str, Dict[str, Any]] = {}
    if not os.path.exists(target_dir):
        return fichas

    md_files = [f for f in os.listdir(target_dir) if f.endswith(".md") and not f.startswith("INDICE_") and not f.startswith("VISTA_") and not f.startswith("CAMBIOS_")]

    for cfile in md_files:
        fpath = os.path.join(target_dir, cfile)
        with open(fpath, "r", encoding="utf-8") as f:
            content = f.read()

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

            if not re.match(r'^[A-Z]{2,4}-[A-Z0-9]{2,4}-[0-9]{3}[A-Z]?', fid) and not re.match(r'^[A-Z0-9_]{3,25}$', fid):
                continue

            # Detectar si declara "¿Modificada respecto a la base?" o "Control de Cambios"
            has_mod_field = False
            mod_val = ""
            m_mod = re.search(r'-\s*\*\*¿Modificada respecto a la base\?:\*\*\s*([^\n]+)', sec, re.IGNORECASE)
            if m_mod:
                has_mod_field = True
                mod_val = m_mod.group(1).strip()
            else:
                m_ctrl = re.search(r'\*\*6\.\s*Control de Cambios\*\*\s*\n(.*?)(?=\n---|###|$)', sec, re.DOTALL | re.IGNORECASE)
                if m_ctrl:
                    has_mod_field = True
                    mod_val = m_ctrl.group(1).strip()

            fichas[fid] = {
                "id": fid,
                "title": title,
                "file": cfile,
                "content": sec.strip(),
                "has_mod_field": has_mod_field,
                "mod_val": mod_val
            }

    return fichas


def comparar_catalogos(dir_base: str, dir_edicion: str, out_report: str = None) -> Dict[str, Any]:
    fichas_base = parse_fichas_from_dir(dir_base)
    fichas_edicion = parse_fichas_from_dir(dir_edicion)

    ids_base = set(fichas_base.keys())
    ids_edicion = set(fichas_edicion.keys())

    nuevas_ids = sorted(list(ids_edicion - ids_base))
    eliminadas_ids = sorted(list(ids_base - ids_edicion))
    comunes_ids = sorted(list(ids_base & ids_edicion))

    modificadas: List[Dict[str, Any]] = []
    identicas: List[str] = []
    inconsistencias_control: List[str] = []

    for fid in comunes_ids:
        fb = fichas_base[fid]
        fe = fichas_edicion[fid]

        # Comparar texto ignorando saltos de línea triviales
        c_base = fb["content"].replace("\r\n", "\n").strip()
        c_edicion = fe["content"].replace("\r\n", "\n").strip()

        if c_base != c_edicion:
            # Generar diff unificado
            diff_lines = list(difflib.unified_diff(
                c_base.splitlines(keepends=True),
                c_edicion.splitlines(keepends=True),
                fromfile=f"BASE/{fb['file']}::{fid}",
                tofile=f"EDICION/{fe['file']}::{fid}",
                n=3
            ))
            diff_text = "".join(diff_lines)

            # Verificar consistencia de control de cambios
            es_consistente = fe["has_mod_field"]
            if not es_consistente:
                inconsistencias_control.append(f"Ficha {fid} fue modificada pero NO tiene campo de 'Control de Cambios' / '¿Modificada respecto a la base?'")

            modificadas.append({
                "id": fid,
                "title": fe["title"],
                "file": fe["file"],
                "diff": diff_text,
                "control_cambios": fe["mod_val"] if fe["has_mod_field"] else "*No documentado*"
            })
        else:
            identicas.append(fid)

    reporte = {
        "dir_base": dir_base,
        "dir_edicion": dir_edicion,
        "total_base": len(ids_base),
        "total_edicion": len(ids_edicion),
        "nuevas": nuevas_ids,
        "eliminadas": eliminadas_ids,
        "modificadas": modificadas,
        "identicas": identicas,
        "inconsistencias": inconsistencias_control
    }

    # Renderizar Markdown
    md_lines = [
        "# REPORTE COMPARATIVO DE VERSIONES DEL CATÁLOGO DE REGLAS\n",
        f"- **Carpeta Base:** `{dir_base}` ({len(ids_base)} fichas)\n",
        f"- **Carpeta Edición:** `{dir_edicion}` ({len(ids_edicion)} fichas)\n\n",
        "## RESUMEN EJECUTIVO\n",
        f"- **Fichas Idénticas:** {len(identicas)}\n",
        f"- **Fichas Modificadas:** {len(modificadas)}\n",
        f"- **Fichas Nuevas:** {len(nuevas_ids)}\n",
        f"- **Fichas Eliminadas:** {len(eliminadas_ids)}\n",
        f"- **Inconsistencias de Control de Cambios:** {len(inconsistencias_control)}\n\n",
        "---\n\n"
    ]

    if nuevas_ids:
        md_lines.append("## 1. FICHAS NUEVAS (En edición, no en base)\n\n")
        md_lines.append("| ID Ficha | Título | Archivo |\n| :--- | :--- | :--- |\n")
        for nid in nuevas_ids:
            fe = fichas_edicion[nid]
            md_lines.append(f"| `{nid}` | {fe['title']} | `{fe['file']}` |\n")
        md_lines.append("\n---\n\n")

    if eliminadas_ids:
        md_lines.append("## 2. FICHAS ELIMINADAS (En base, no en edición)\n\n")
        md_lines.append("| ID Ficha | Título | Archivo Base |\n| :--- | :--- | :--- |\n")
        for eid in eliminadas_ids:
            fb = fichas_base[eid]
            md_lines.append(f"| `{eid}` | {fb['title']} | `{fb['file']}` |\n")
        md_lines.append("\n---\n\n")

    if modificadas:
        md_lines.append("## 3. FICHAS MODIFICADAS\n\n")
        for m in modificadas:
            md_lines.append(f"### Ficha `{m['id']}`: {m['title']}\n")
            md_lines.append(f"- **Archivo:** `{m['file']}`\n")
            md_lines.append(f"- **Registro de Control de Cambios:**\n> {m['control_cambios']}\n\n")
            md_lines.append("```diff\n")
            md_lines.append(m["diff"])
            md_lines.append("```\n\n")
        md_lines.append("---\n\n")

    if inconsistencias_control:
        md_lines.append("## 4. ADVERTENCIAS DE CONTROL DE CAMBIOS\n\n")
        for inc in inconsistencias_control:
            md_lines.append(f"- [!] {inc}\n")
        md_lines.append("\n---\n\n")

    md_content = "".join(md_lines)

    if out_report:
        with open(out_report, "w", encoding="utf-8") as f:
            f.write(md_content)
        print(f"Reporte de comparación generado en: {out_report}")

    return reporte


def main():
    parser = argparse.ArgumentParser(description="Compara dos versiones del catálogo de reglas.")
    parser.add_argument("dir_base", nargs="?", default="catalogo_reglas_base", help="Ruta al catálogo base")
    parser.add_argument("dir_edicion", nargs="?", default="catalogo_reglas", help="Ruta al catálogo en edición")
    parser.add_argument("--out", "-o", default=None, help="Archivo de salida para el reporte .md")

    args = parser.parse_args()

    dir_base = os.path.abspath(args.dir_base)
    dir_edicion = os.path.abspath(args.dir_edicion)

    out_file = args.out
    if not out_file:
        out_file = os.path.join(dir_edicion, "CAMBIOS_vs_BASE.md")

    print(f"Iniciando comparación:\n  BASE:    {dir_base}\n  EDICION: {dir_edicion}\n")
    res = comparar_catalogos(dir_base, dir_edicion, out_file)

    print("Resumen de comparación:")
    print(f"  - Idénticas:   {len(res['identicas'])}")
    print(f"  - Modificadas: {len(res['modificadas'])}")
    print(f"  - Nuevas:      {len(res['nuevas'])}")
    print(f"  - Eliminadas:  {len(res['eliminadas'])}")
    print(f"  - Inconsistencias: {len(res['inconsistencias'])}")


if __name__ == "__main__":
    main()

