# -*- coding: utf-8 -*-
"""
analisis_de_a_rec.py
Inspecciona la estructura de hojas y columnas de LGG_2020-2025_V2.xlsx
enfocándose en los campos 'de', 'a' y 'rec' (recuperación).
"""

import os
import openpyxl
import pandas as pd

EXCEL_PATH = os.path.abspath(os.path.join(
    os.path.dirname(__file__), "..", "..", "..", "..",
    "Material", "logueo_excels", "LGG_2020-2025_V2.xlsx"
))

print(f"Abriendo archivo: {EXCEL_PATH}")
wb = openpyxl.load_workbook(EXCEL_PATH, read_only=True)
sheet_names = wb.sheetnames
print(f"Hojas encontradas ({len(sheet_names)}): {sheet_names}")

for name in sheet_names:
    ws = wb[name]
    # Leer primeras 3 filas
    rows = []
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        rows.append(row)
        if i >= 4:
            break
    print(f"\n--- Hoja: {name} ---")
    for r_idx, r in enumerate(rows):
        # Truncar visualización
        non_empty = [f"Col {idx}: {val}" for idx, val in enumerate(r[:25]) if val is not None]
        print(f"Fila {r_idx}: {non_empty[:10]}")

wb.close()

