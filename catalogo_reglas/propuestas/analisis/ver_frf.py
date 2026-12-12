# -*- coding: utf-8 -*-
import pandas as pd
import openpyxl

wb = openpyxl.load_workbook('Logueo/Material/logueo_excels/LGG_2020-2025_V2.xlsx', read_only=True, data_only=True)
ws = wb['BD LGG']

rows = []
for idx, r in enumerate(ws.iter_rows(values_only=True)):
    if idx < 6:
        continue
    if len(r) < 9 or (r[1] is None and r[2] is None):
        continue
    rows.append({
        'fila': idx + 1,
        'taladro': r[1],
        'corrida': r[0],
        'de': r[2],
        'a': r[3],
        'rec': r[4],
        'rqd': r[5],
        'lrf': r[6],
        'frf': r[7],
        'frac_nat': r[8]
    })
    if len(rows) >= 30:
        break
wb.close()

df = pd.DataFrame(rows)
print(df.to_string())

