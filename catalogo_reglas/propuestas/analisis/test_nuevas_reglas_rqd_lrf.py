# -*- coding: utf-8 -*-
"""
test_nuevas_reglas_rqd_lrf.py
Mide con precisión el número de filas en LGG_2020-2025_V2.xlsx que disparan cada regla candidata.
"""

import pandas as pd
from decimal import Decimal, ROUND_HALF_UP

csv_path = 'Logueo/GEMA-Logueo/catalogo_reglas/propuestas/analisis/filas_rqd_mas_lrf_excede_rec.csv'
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
        'frac_nat': r[8],
        'lito1': str(r[9]).strip() if len(r) > 9 and r[9] is not None else '',
        'res': str(r[12]).strip() if len(r) > 12 and r[12] is not None else '',
        'com': str(r[27]).strip() if len(r) > 27 and r[27] is not None else ''
    })
wb.close()
df = pd.DataFrame(rows)

for col in ['de', 'a', 'rec', 'rqd', 'lrf', 'frac_nat']:
    df[f'{col}_num'] = pd.to_numeric(df[col], errors='coerce')

# Regla Candidata 1: RQD > 0 en suelo OVD
r1_ovd = df[(df['lito1'].str.upper() == 'OVD') & (df['rqd_num'] > 0)]
print(f"Candidata 1 [RQD > 0 en OVD]: {len(r1_ovd)} filas")
for _, r in r1_ovd.iterrows():
    print(f"  Fila {r['fila']} | {r['taladro']} C{r['corrida']} | De={r['de']} A={r['a']} Rec={r['rec']} RQD={r['rqd']} | Lito={r['lito1']} | Com: {r['com']}")

# Regla Candidata 2: (rqd + lrf) > rec + 0.02
df_valid = df[(df['rqd_num'].notnull()) & (df['lrf_num'].notnull()) & (df['rec_num'].notnull())].copy()
r2_sum = df_valid[round(df_valid['rqd_num'] + df_valid['lrf_num'], 2) > round(df_valid['rec_num'] + 0.02, 2)]
print(f"\nCandidata 2 [(rqd + lrf) > rec + 0.02]: {len(r2_sum)} filas")

# Regla Candidata 3: frac_nat == 0 con rec >= 0.50m y rqd == 0 y lrf == 0 en roca
r3_fn0_rqd0 = df[
    (df['lito1'].str.upper() != 'OVD') & 
    (df['frac_nat_num'] == 0) & 
    (df['rec_num'] >= 0.50) & 
    (df['rqd_num'] == 0) & 
    (df['lrf_num'] == 0)
]
print(f"\nCandidata 3 [Roca masiva con frac_nat == 0 y rec >= 0.50m pero rqd == 0 y lrf == 0]: {len(r3_fn0_rqd0)} filas")
for _, r in r3_fn0_rqd0.head(10).iterrows():
    print(f"  Fila {r['fila']} | {r['taladro']} C{r['corrida']} | De={r['de']} A={r['a']} Rec={r['rec']} RQD={r['rqd']} LRF={r['lrf']} FN={r['frac_nat']} | Lito={r['lito1']} Res={r['res']} | Com: {r['com']}")

# Regla Candidata 4: rqd_m > 0 con lrf_m == rec_m y rec_m >= 0.20m
# Si toda la corrida es roca triturada (LRF == rec), no puede haber RQD > 0
r4_lrf_full_rqd = df[(df['rec_num'] >= 0.20) & (df['lrf_num'] == df['rec_num']) & (df['rqd_num'] > 0)]
print(f"\nCandidata 4 [LRF == rec pero RQD > 0]: {len(r4_lrf_full_rqd)} filas")
for _, r in r4_lrf_full_rqd.head(10).iterrows():
    print(f"  Fila {r['fila']} | {r['taladro']} C{r['corrida']} | De={r['de']} A={r['a']} Rec={r['rec']} RQD={r['rqd']} LRF={r['lrf']} | Lito={r['lito1']} | Com: {r['com']}")

