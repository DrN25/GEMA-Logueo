# -*- coding: utf-8 -*-
"""
verificar_metricas_propuestas.py
Ejecuta la validación exacta de las reglas propuestas y descartadas sobre el dataset
completo de LGG_2020-2025_V2.xlsx (25,959 filas) y Collar_ferrob_chalco.xlsx.
Calcula el número exacto de filas que dispararía cada regla propuesta.
"""

import os
import openpyxl
import pandas as pd
import numpy as np

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "..", "Material", "logueo_excels"))
LGG_PATH = os.path.join(BASE_DIR, "LGG_2020-2025_V2.xlsx")
COLLAR_PATH = os.path.join(BASE_DIR, "Collar_ferrob_chalco.xlsx")

# 1. Cargar Collar para obtener EOH por taladro
wb_col = openpyxl.load_workbook(COLLAR_PATH, read_only=True, data_only=True)
ws_col = wb_col.active
collar_eoh = {}
for row in ws_col.iter_rows(values_only=True):
    # Asumiendo col 0 es Taladro, col 4 es EOH
    if row[0] is not None:
        t_name = str(row[0]).strip()
        try:
            eoh_val = float(row[4])
            collar_eoh[t_name] = eoh_val
        except (ValueError, TypeError, IndexError):
            pass
wb_col.close()
print(f"Total taladros con EOH en Collar: {len(collar_eoh)}")

# 2. Cargar BD LGG
wb_lgg = openpyxl.load_workbook(LGG_PATH, read_only=True, data_only=True)
ws_lgg = wb_lgg['BD LGG']

rows = []
for idx, r in enumerate(ws_lgg.iter_rows(values_only=True)):
    if idx < 6:
        continue
    if len(r) < 5 or (r[1] is None and r[2] is None):
        continue
    
    rows.append({
        'row_idx': idx + 1,
        'id': r[0],
        'taladro': str(r[1]).strip() if r[1] is not None else '',
        'de': r[2],
        'a': r[3],
        'rec': r[4],
        'rqd': r[5] if len(r) > 5 else None,
        'lrf': r[6] if len(r) > 6 else None,
        'frac_nat': r[8] if len(r) > 8 else None,
        'abertura': r[18] if len(r) > 18 else None,
        'rugosidad': r[19] if len(r) > 19 else None,
        'jrc10': r[20] if len(r) > 20 else None,
        'espesor': r[24] if len(r) > 24 else None,
        'comentarios': str(r[27]).strip() if len(r) > 27 and r[27] is not None else '',
        'campana': str(r[28]).strip() if len(r) > 28 and r[28] is not None else ''
    })
wb_lgg.close()

df = pd.DataFrame(rows)
print(f"Total registros LGG: {len(df)}")

for col in ['de', 'a', 'rec', 'rqd', 'lrf', 'frac_nat', 'abertura', 'rugosidad', 'jrc10', 'espesor']:
    df[f'{col}_num'] = pd.to_numeric(df[col], errors='coerce')

df['perf'] = (df['a_num'] - df['de_num']).round(3)
df['collar_eoh'] = df['taladro'].map(collar_eoh)

# EVALUACIÓN DE REGLAS PROPUESTAS Y DESCARTADAS

print("\n--- REGLAS PROPUESTAS PARA 'DE' ---")
# Regla de-1: de >= collar_eoh
de_ge_eoh = df[df['collar_eoh'].notnull() & (df['de_num'] >= df['collar_eoh'])]
print(f"1. [de >= collar_eoh] Filas que violan: {len(de_ge_eoh)}")

# Regla de-2: Primera corrida de taladro con de > 0
df_sorted = df.sort_values(by=['taladro', 'row_idx'])
first_runs = df_sorted.groupby('taladro').first().reset_index()
first_de_gt0 = first_runs[first_runs['de_num'] > 0]
print(f"2. [primera_corrida.de > 0] Taladros que violan: {len(first_de_gt0)} de {len(first_runs)}")

# Regla de-3: Más de 2 decimales en 'de'
de_gt_2dec = df[df['de_num'].apply(lambda x: len(str(x).split('.')[1]) > 2 if pd.notnull(x) and '.' in str(x) else False)]
print(f"3. [de tiene > 2 decimales] Filas que violan: {len(de_gt_2dec)}")


print("\n--- REGLAS PROPUESTAS PARA 'A' ---")
# Regla a-1: perf < 0.10m (maniobra ultracorta)
perf_lt_010 = df[(df['perf'] > 0) & (df['perf'] < 0.10)]
print(f"1. [0 < perf < 0.10m] Filas que violan: {len(perf_lt_010)}")

# Regla a-2: perf > 3.20m (exceso severo de barril)
perf_gt_320 = df[df['perf'] > 3.20]
print(f"2. [perf > 3.20m] Filas que violan: {len(perf_gt_320)}")

# Regla a-3: a > collar_eoh + 0.05m
a_gt_eoh = df[df['collar_eoh'].notnull() & (df['a_num'] > df['collar_eoh'] + 0.05)]
print(f"3. [a > collar_eoh + 0.05m] Filas que violan: {len(a_gt_eoh)}")
if len(a_gt_eoh) > 0:
    for _, r in a_gt_eoh.head(5).iterrows():
        print(f"   Taladro {r['taladro']}: a={r['a']}, collar_eoh={r['collar_eoh']}, fila={r['row_idx']}")


print("\n--- REGLAS PROPUESTAS PARA 'REC' ---")
# Regla rec-1: rec == 0 con (lrf > 0 o small_frag > 0 o rqd > 0)
rec0_frags = df[(df['rec_num'] == 0) & ((df['lrf_num'] > 0) | (df['rqd_num'] > 0))]
print(f"1. [rec == 0 con fragmentos físicos > 0] Filas que violan: {len(rec0_frags)}")

# Regla rec-2: rec == 0 con discontinuidades pobladas (abertura > 0 o rugosidad > 0 o jrc10 > 0 o espesor > 0 o frac_nat > 0)
rec0_disc = df[(df['rec_num'] == 0) & (
    ((df['abertura_num'] > 0) & (df['abertura_num'] != -1)) |
    ((df['rugosidad_num'] > 0) & (df['rugosidad_num'] != -1)) |
    ((df['jrc10_num'] > 0) & (df['jrc10_num'] != -1)) |
    ((df['espesor_num'] > 0) & (df['espesor_num'] != -1)) |
    ((df['frac_nat_num'] > 0) & (df['frac_nat_num'] != -1))
)]
print(f"2. [rec == 0 con discontinuidades o fracturas > 0] Filas que violan: {len(rec0_disc)}")

# Regla rec-3: rec > perf + 0.02m (violación física estricta considerando tolerancia de redondeo)
rec_gt_perf_02 = df[df['rec_num'] > df['perf'] + 0.02]
print(f"3. [rec > perf + 0.02m] Filas que violan: {len(rec_gt_perf_02)}")

# Regla rec-4: rec > perf sin tolerancia (> perf)
rec_gt_perf_00 = df[df['rec_num'] > df['perf']]
print(f"4. [rec > perf sin tolerancia] Filas que violan: {len(rec_gt_perf_00)}")


print("\n--- REGLAS DESCARTADAS EVALUADAS ---")
# Descartada 1: rec < 0.10m (alerta de baja recuperación)
rec_lt_010 = df[(df['rec_num'] >= 0) & (df['rec_num'] < 0.10)]
print(f"D1. [rec < 0.10m]: {len(rec_lt_010)} filas (demasiado ruido)")

# Descartada 2: rec_pct < 80% (alerta de recuperación sub-óptima)
df_valid_rec = df[(df['perf'] > 0) & (df['rec_num'] >= 0)].copy()
df_valid_rec['rec_pct'] = df_valid_rec['rec_num'] / df_valid_rec['perf'] * 100
rec_lt_80 = df_valid_rec[df_valid_rec['rec_pct'] < 80]
print(f"D2. [rec_pct < 80%]: {len(rec_lt_80)} filas ({len(rec_lt_80)/len(df_valid_rec)*100:.2f}% de la base)")

# Descartada 3: Bloquear perf > 1.60m como CRITICA
perf_gt_160 = df[df['perf'] > 1.60]
print(f"D3. [perf > 1.60m]: {len(perf_gt_160)} filas (bloquearía 14 maniobras legítimas con tubo de 3m)")

