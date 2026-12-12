# -*- coding: utf-8 -*-
"""
inspeccionar_bd_lgg.py
Inspecciona la cabecera completa y las filas de BD LGG y Validación_RMR.
"""

import os
import openpyxl

EXCEL_PATH = os.path.abspath(os.path.join(
    os.path.dirname(__file__), "..", "..", "..", "..",
    "Material", "logueo_excels", "LGG_2020-2025_V2.xlsx"
))

wb = openpyxl.load_workbook(EXCEL_PATH, data_only=True)

for sheet_name in ['BD LGG', 'Validación_RMR']:
    ws = wb[sheet_name]
    print(f"\n=================== {sheet_name} ===================")
    print(f"Dimensiones estimadas: max_row={ws.max_row}, max_column={ws.max_column}")
    
    # Inspeccionar primeras 10 filas, primeras 30 columnas
    for r in range(1, 12):
        row_vals = [ws.cell(row=r, column=c).value for c in range(1, min(ws.max_column + 1, 35))]
        # Mostrar celdas no nulas
        cells = [(c+1, val) for c, val in enumerate(row_vals) if val is not None]
        print(f"Fila {r}: {cells}")

wb.close()

