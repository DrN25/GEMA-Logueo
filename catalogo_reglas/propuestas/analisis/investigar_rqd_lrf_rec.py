# -*- coding: utf-8 -*-
"""
investigar_rqd_lrf_rec.py
Investiga en profundidad por qué 847 filas tienen (rqd_m + lrf_m) > rec_m en LGG_2020-2025_V2.xlsx.
"""

import pandas as pd
import openpyxl

csv_path = 'Logueo/GEMA-Logueo/catalogo_reglas/propuestas/analisis/filas_rqd_mas_lrf_excede_rec.csv'
df = pd.read_csv(csv_path)

print(f"Total filas con rqd + lrf > rec: {len(df)}")
print("\nDistribución del exceso (cm):")
print(df['exceso_cm'].describe())

print("\nConteo por rangos de exceso:")
print(f"  Exceso <= 2 cm (posible redondeo): {(df['exceso_cm'] <= 2).sum()}")
print(f"  2 cm < Exceso <= 5 cm: {((df['exceso_cm'] > 2) & (df['exceso_cm'] <= 5)).sum()}")
print(f"  5 cm < Exceso <= 15 cm: {((df['exceso_cm'] > 5) & (df['exceso_cm'] <= 15)).sum()}")
print(f"  Exceso > 15 cm: {(df['exceso_cm'] > 15).sum()}")
print(f"  Exceso > 50 cm: {(df['exceso_cm'] > 50).sum()}")

print("\nPrimeras 20 filas con mayor exceso:")
df_sorted = df.sort_values(by='exceso_cm', ascending=False)
for _, r in df_sorted.head(20).iterrows():
    print(f"Fila {r['fila_excel']} | Taladro {r['taladro']} C{r['corrida']} | De={r['de_raw']} A={r['a_raw']} Rec={r['rec_raw']} | RQD={r['rqd_raw']} LRF={r['lrf_raw']} | Suma={r['sum_rqd_lrf_cm']/100:.2f}m Exceso={r['exceso_cm']}cm | Com: {r['comentarios']}")

print("\nPrimeras 20 filas con exceso menor (cercanas a 0):")
df_sorted_asc = df.sort_values(by='exceso_cm', ascending=True)
for _, r in df_sorted_asc.head(15).iterrows():
    print(f"Fila {r['fila_excel']} | Taladro {r['taladro']} C{r['corrida']} | De={r['de_raw']} A={r['a_raw']} Rec={r['rec_raw']} | RQD={r['rqd_raw']} LRF={r['lrf_raw']} | Suma={r['sum_rqd_lrf_cm']/100:.2f}m Exceso={r['exceso_cm']}cm | Com: {r['comentarios']}")

