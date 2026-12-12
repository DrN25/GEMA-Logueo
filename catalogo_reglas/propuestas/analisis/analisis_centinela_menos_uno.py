# -*- coding: utf-8 -*-
"""
analisis_centinela_menos_uno.py
Analiza la presencia y significado de -1 en todas las columnas de la hoja 'BD LGG'
de LGG_2020-2025_V2.xlsx (25,959 filas).
Identifica:
1. Columnas donde aparece -1 y su frecuencia (% de filas).
2. Columnas donde NUNCA aparece -1.
3. Diferencia entre celdas vacías (blanco/None) y -1 en los datos reales.
4. Correlación geológica de -1 (OVD/suelo, tramo no recuperado, ausencia de rasgos secundarios).
"""

import os
import openpyxl
import pandas as pd
from collections import Counter

ANALISIS_DIR = os.path.abspath(os.path.dirname(__file__))
BASE_DIR = os.path.abspath(os.path.join(ANALISIS_DIR, "..", "..", "..", "..", "Material", "logueo_excels"))
LGG_PATH = os.path.join(BASE_DIR, "LGG_2020-2025_V2.xlsx")

print("Cargando LGG_2020-2025_V2.xlsx...")
wb = openpyxl.load_workbook(LGG_PATH, read_only=True, data_only=True)
ws = wb['BD LGG']

# Leer encabezados en fila 6 (1-indexed)
headers = []
rows_data = []

for idx, r in enumerate(ws.iter_rows(values_only=True)):
    if idx == 5: # Fila 6 es la fila de encabezados
        headers = [str(c).replace('\n', ' ').strip() if c is not None else f"Col_{i+1}" for i, c in enumerate(r)]
        print(f"Encabezados encontrados ({len(headers)}): {headers}")
        continue
    if idx < 6:
        continue
    # Validar si fila no está completamente vacía
    if len(r) < 3 or (r[1] is None and r[2] is None and r[3] is None):
        continue
    rows_data.append(r[:len(headers)])

wb.close()
total_filas = len(rows_data)
print(f"Total filas cargadas: {total_filas}")

# Convertir a DataFrame
df = pd.DataFrame(rows_data, columns=headers)

# Función para categorizar el valor de cada celda
# Categorías: 'MENOS_UNO', 'VACIO', 'CERO', 'OTRO_VALOR'
def categorizar_celda(val):
    if val is None:
        return 'VACIO'
    s_val = str(val).strip()
    if s_val == '' or s_val.lower() == 'nan':
        return 'VACIO'
    if s_val in ['-1', '-1.0', '-1,0']:
        return 'MENOS_UNO'
    try:
        f_val = float(s_val)
        if f_val == 0.0:
            return 'CERO'
    except ValueError:
        pass
    return 'VALOR'

resumen_columnas = []

for col in headers:
    cat_series = df[col].apply(categorizar_celda)
    counts = cat_series.value_counts().to_dict()
    n_neg1 = counts.get('MENOS_UNO', 0)
    n_vacio = counts.get('VACIO', 0)
    n_cero = counts.get('CERO', 0)
    n_valor = counts.get('VALOR', 0)
    
    pct_neg1 = (n_neg1 / total_filas) * 100
    pct_vacio = (n_vacio / total_filas) * 100
    pct_cero = (n_cero / total_filas) * 100
    pct_valor = (n_valor / total_filas) * 100
    
    # Muestra de valores cuando no es -1 ni vacío
    valores_no_neg1 = df[df[col].apply(categorizar_celda) == 'VALOR'][col].dropna()
    top_vals = [str(x)[:20] for x, _ in Counter(valores_no_neg1).most_common(5)]
    
    resumen_columnas.append({
        'columna': col,
        'n_neg1': n_neg1,
        'pct_neg1': pct_neg1,
        'n_vacio': n_vacio,
        'pct_vacio': pct_vacio,
        'n_cero': n_cero,
        'pct_cero': pct_cero,
        'n_valor': n_valor,
        'pct_valor': pct_valor,
        'top_valores': ", ".join(top_vals)
    })

df_res = pd.DataFrame(resumen_columnas)

# Guardar en CSV
csv_resumen = os.path.join(ANALISIS_DIR, "resumen_menos_uno_por_columna.csv")
df_res.to_csv(csv_resumen, index=False, encoding='utf-8-sig')
print(f"Resumen guardado en: {csv_resumen}")

# Mostrar ordenado por porcentaje de -1 descendente
df_res_sorted = df_res.sort_values(by='n_neg1', ascending=False)
print("\n--- COLUMNAS ORDENADAS POR FRECUENCIA DE -1 ---")
for _, r in df_res_sorted.iterrows():
    print(f"{r['columna']:<35} | -1: {r['n_neg1']:>5} ({r['pct_neg1']:>5.1f}%) | Vacío: {r['n_vacio']:>5} ({r['pct_vacio']:>4.1f}%) | 0: {r['n_cero']:>5} ({r['pct_cero']:>4.1f}%) | Valor: {r['n_valor']:>5} ({r['pct_valor']:>5.1f}%)")

# ==============================================================================
# ANÁLISIS DE CORRELACIONES GEOLÓGICAS DE -1
# ==============================================================================
print("\n=== CORRELACIONES GEOLÓGICAS DE -1 ===")

# 1. Cuando Lito1 es OVD (Overburden / suelo / relleno superficial)
col_lito1 = [c for c in headers if 'Lito 1' in c or 'lito1' in c.lower()][0]
mask_ovd = df[col_lito1].astype(str).str.strip().str.upper() == 'OVD'
df_ovd = df[mask_ovd]
print(f"\nTotal corridas con Lito1 == 'OVD': {len(df_ovd)} ({len(df_ovd)/total_filas*100:.2f}%)")
print("Frecuencia de -1 en OVD:")
for col in headers:
    neg1_ovd = (df_ovd[col].apply(categorizar_celda) == 'MENOS_UNO').sum()
    if neg1_ovd > 0:
        print(f"  {col:<30}: {neg1_ovd} de {len(df_ovd)} ({neg1_ovd/len(df_ovd)*100:.1f}%)")

# 2. Cuando Lito1 NO es OVD (es roca competente)
df_roca = df[~mask_ovd]
print(f"\nTotal corridas en ROCA (Lito1 != 'OVD'): {len(df_roca)}")
print("Columnas donde -1 aparece comúnmente en ROCA (ausencia de rasgos secundarios o sin datos):")
for col in headers:
    neg1_roca = (df_roca[col].apply(categorizar_celda) == 'MENOS_UNO').sum()
    if neg1_roca > 100:
        print(f"  {col:<30}: {neg1_roca} de {len(df_roca)} ({neg1_roca/len(df_roca)*100:.1f}%)")

# 3. ¿En qué columnas NUNCA o CASI NUNCA aparece -1?
print("\nColumnas donde NUNCA aparece -1 (o <= 5 casos anómalos):")
for col in headers:
    neg1_tot = (df[col].apply(categorizar_celda) == 'MENOS_UNO').sum()
    if neg1_tot <= 5:
        print(f"  {col:<30}: {neg1_tot} filas con -1")

