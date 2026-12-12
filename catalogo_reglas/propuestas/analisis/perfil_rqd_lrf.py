# -*- coding: utf-8 -*-
"""
perfil_rqd_lrf.py
Perfilado estadístico y geomecánico exhaustivo de rqd_m y lrf_m en LGG_2020-2025_V2.xlsx.
Aplica normalización estricta en Decimal y centímetros enteros (ROUND_HALF_UP).
Evalúa:
1. Perfil de vacíos, ceros, centinelas y distribuciones estadísticas.
2. Cruces de RQD: rqd <= rec_m, rqd vs frac_nat, rqd vs resistencia (R141).
3. Cruces de LRF: lrf <= rec_m, lrf vs rec_m == 0, lrf vs frac_nat.
4. Cruces combinados RQD + LRF: rqd + lrf <= rec_m, balance de fragmentos.
5. Inconsistencias geomecánicas potenciales y exportación de CSVs de respaldo.
"""

import os
import openpyxl
import pandas as pd
from decimal import Decimal, ROUND_HALF_UP

ANALISIS_DIR = os.path.abspath(os.path.dirname(__file__))
BASE_DIR = os.path.abspath(os.path.join(ANALISIS_DIR, "..", "..", "..", "..", "Material", "logueo_excels"))
LGG_PATH = os.path.join(BASE_DIR, "LGG_2020-2025_V2.xlsx")

def to_decimal(val):
    if val is None or str(val).strip() == "" or str(val).strip() in ['-1', '-1.0', 'nan', 'None']:
        return None
    try:
        return Decimal(str(float(val)))
    except (ValueError, TypeError):
        return None

def quantize_2dec(d):
    if d is None:
        return None
    return d.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

def to_cm(d):
    return int(d * 100) if d is not None else None

print("Cargando LGG_2020-2025_V2.xlsx...")
wb = openpyxl.load_workbook(LGG_PATH, read_only=True, data_only=True)
ws = wb['BD LGG']

rows = []
for idx, r in enumerate(ws.iter_rows(values_only=True)):
    if idx < 6:
        continue
    if len(r) < 5 or (r[1] is None and r[2] is None and r[3] is None):
        continue
    
    rows.append({
        'fila_excel': idx + 1,
        'corrida': r[0],
        'taladro': str(r[1]).strip() if r[1] is not None else '',
        'de_raw': r[2],
        'a_raw': r[3],
        'rec_raw': r[4],
        'rqd_raw': r[5] if len(r) > 5 else None,
        'lrf_raw': r[6] if len(r) > 6 else None,
        'frf_raw': r[7] if len(r) > 7 else None,
        'frac_nat_raw': r[8] if len(r) > 8 else None,
        'lito1_raw': str(r[9]).strip() if len(r) > 9 and r[9] is not None else '',
        'res_raw': str(r[12]).strip() if len(r) > 12 and r[12] is not None else '',
        'tipo_est1_raw': str(r[13]).strip() if len(r) > 13 and r[13] is not None else '',
        'comentarios': str(r[27]).strip() if len(r) > 27 and r[27] is not None else '',
        'campana': str(r[28]).strip() if len(r) > 28 and r[28] is not None else ''
    })
wb.close()

df = pd.DataFrame(rows)
total_filas = len(df)
print(f"Total registros: {total_filas}")

# Normalización
for col in ['de', 'a', 'rec', 'rqd', 'lrf', 'frac_nat']:
    df[f'{col}_dec'] = df[f'{col}_raw'].apply(to_decimal).apply(quantize_2dec)
    df[f'{col}_cm'] = df[f'{col}_dec'].apply(to_cm)

df['perf_cm'] = df.apply(lambda r: (r['a_cm'] - r['de_cm']) if r['a_cm'] is not None and r['de_cm'] is not None else None, axis=1)

# Helper para categorizar celdas
def get_cat(val):
    if val is None or str(val).strip() in ['', 'None', 'nan']:
        return 'VACIO'
    s = str(val).strip()
    if s in ['-1', '-1.0']:
        return 'MENOS_UNO'
    try:
        if float(s) == 0.0:
            return 'CERO'
        return 'POSITIVO'
    except ValueError:
        return 'TEXTO'

for col in ['rqd', 'lrf']:
    df[f'{col}_cat'] = df[f'{col}_raw'].apply(get_cat)

print("\n=== 1. PERFIL GENERAL RQD Y LRF ===")
for col in ['rqd', 'lrf']:
    cats = df[f'{col}_cat'].value_counts()
    print(f"\nCampo '{col}_m':")
    print(f"  Positivos (>0): {cats.get('POSITIVO', 0)} ({cats.get('POSITIVO', 0)/total_filas*100:.2f}%)")
    print(f"  Ceros exactos (0.0): {cats.get('CERO', 0)} ({cats.get('CERO', 0)/total_filas*100:.2f}%)")
    print(f"  Centinela -1: {cats.get('MENOS_UNO', 0)} ({cats.get('MENOS_UNO', 0)/total_filas*100:.2f}%)")
    print(f"  Vacíos / Blancos: {cats.get('VACIO', 0)} ({cats.get('VACIO', 0)/total_filas*100:.2f}%)")
    
    # Distribución en positivos
    sub_pos = df[df[f'{col}_cm'] > 0][f'{col}_cm'] / 100
    print(f"  Métricas en positivos (N={len(sub_pos)}):")
    print(f"    Mín: {sub_pos.min():.2f}m")
    print(f"    p1:  {sub_pos.quantile(0.01):.2f}m | p5:  {sub_pos.quantile(0.05):.2f}m")
    print(f"    p25: {sub_pos.quantile(0.25):.2f}m | p50: {sub_pos.quantile(0.50):.2f}m (Mediana)")
    print(f"    p75: {sub_pos.quantile(0.75):.2f}m | p95: {sub_pos.quantile(0.95):.2f}m | p99: {sub_pos.quantile(0.99):.2f}m")
    print(f"    Máx: {sub_pos.max():.2f}m | Media: {sub_pos.mean():.2f}m ± {sub_pos.std():.2f}m")

# ==============================================================================
# EVALUACIÓN DE CRUCES Y REGLAS CANDIDATAS
# ==============================================================================
print("\n=== 2. EVALUACIÓN DE CRUCES GEOMECÁNICOS ===")

# CRUCE 1: rqd_m > rec_m (normalizado en cm enteros)
mask_rqd_gt_rec = (df['rqd_cm'].notnull()) & (df['rec_cm'].notnull()) & (df['rqd_cm'] > df['rec_cm'])
print(f"1. rqd_m > rec_m (normalizado): {mask_rqd_gt_rec.sum()} filas")

# CRUCE 2: lrf_m > rec_m (normalizado en cm enteros)
mask_lrf_gt_rec = (df['lrf_cm'].notnull()) & (df['rec_cm'].notnull()) & (df['lrf_cm'] > df['rec_cm'])
print(f"2. lrf_m > rec_m (normalizado): {mask_lrf_gt_rec.sum()} filas")

# CRUCE 3: rqd_m + lrf_m > rec_m (normalizado en cm enteros)
# Físicamente, los trozos >=10cm más los trozos triturados NO pueden exceder el testigo total recuperado
df['sum_rqd_lrf_cm'] = df.apply(
    lambda r: (r['rqd_cm'] + r['lrf_cm']) if r['rqd_cm'] is not None and r['lrf_cm'] is not None else None, 
    axis=1
)
mask_rqd_lrf_gt_rec = (df['sum_rqd_lrf_cm'].notnull()) & (df['rec_cm'].notnull()) & (df['sum_rqd_lrf_cm'] > df['rec_cm'])
print(f"3. (rqd_m + lrf_m) > rec_m (normalizado en cm): {mask_rqd_lrf_gt_rec.sum()} filas")

# Con tolerancia de +0.02m (+2cm):
mask_rqd_lrf_gt_rec_02 = (df['sum_rqd_lrf_cm'].notnull()) & (df['rec_cm'].notnull()) & (df['sum_rqd_lrf_cm'] > (df['rec_cm'] + 2))
print(f"   Con tolerancia +0.02m (+2cm): {mask_rqd_lrf_gt_rec_02.sum()} filas")

# Exportar CSV de (rqd + lrf) > rec
if mask_rqd_lrf_gt_rec.sum() > 0:
    sub_rqd_lrf = df[mask_rqd_lrf_gt_rec][[
        'fila_excel', 'taladro', 'corrida', 'de_raw', 'a_raw', 'rec_raw', 
        'rqd_raw', 'lrf_raw', 'sum_rqd_lrf_cm', 'rec_cm', 'lito1_raw', 'comentarios'
    ]].copy()
    sub_rqd_lrf['exceso_cm'] = sub_rqd_lrf['sum_rqd_lrf_cm'] - sub_rqd_lrf['rec_cm']
    csv_rqd_lrf_path = os.path.join(ANALISIS_DIR, "filas_rqd_mas_lrf_excede_rec.csv")
    sub_rqd_lrf.to_csv(csv_rqd_lrf_path, index=False, encoding='utf-8-sig')
    print(f"   Exportado CSV: {csv_rqd_lrf_path}")

# CRUCE 4: Incompatibilidad Geomecánica RQD y Fracturas Naturales
# Caso 4A: frac_nat == 0 con rec_m >= 0.10m pero rqd_m == 0 (Roca masiva sin fracturas pero con 0 RQD!)
mask_fn0_rqd0 = (
    (df['frac_nat_cm'] == 0) & 
    (df['rec_cm'] >= 10) & 
    (df['rqd_cm'] == 0) & 
    (df['lito1_raw'].str.upper() != 'OVD')
)
print(f"4A. frac_nat == 0 y rec_m >= 0.10m pero rqd_m == 0 (en roca): {mask_fn0_rqd0.sum()} filas")
if mask_fn0_rqd0.sum() > 0:
    for _, r in df[mask_fn0_rqd0].head(5).iterrows():
        print(f"    Fila {r['fila_excel']} | Taladro {r['taladro']} C{r['corrida']} | De={r['de_raw']} A={r['a_raw']} Rec={r['rec_raw']} | RQD={r['rqd_raw']} FN={r['frac_nat_raw']} LRF={r['lrf_raw']} | Lito={r['lito1_raw']} | Com: {r['comentarios']}")

# Caso 4B: frac_nat == 0 y rec_m >= 0.10m pero rqd_m < rec_m (Roca sin fracturas naturales donde RQD no cubre toda la recuperación)
mask_fn0_rqd_lt_rec = (
    (df['frac_nat_cm'] == 0) & 
    (df['rec_cm'] >= 10) & 
    (df['rqd_cm'].notnull()) & 
    (df['rqd_cm'] < df['rec_cm']) & 
    (df['lito1_raw'].str.upper() != 'OVD')
)
print(f"4B. frac_nat == 0 y rec_m >= 0.10m pero rqd_m < rec_m (en roca): {mask_fn0_rqd_lt_rec.sum()} filas")

# Caso 4C: Densidad extrema de fracturas con RQD alto
# Si frac_nat >= 30 fracturas en una corrida estándar (perf <= 1.6m), espaciamiento medio < 5cm.
# ¿Hay corridas con frac_nat >= 30 pero RQD% > 50%?
df['rqd_pct_calc'] = df.apply(
    lambda r: (r['rqd_cm'] / r['perf_cm'] * 100) if r['perf_cm'] is not None and r['perf_cm'] > 0 and r['rqd_cm'] is not None else 0,
    axis=1
)
mask_high_fn_high_rqd = (
    (df['frac_nat_cm'] >= 30) & 
    (df['perf_cm'] <= 160) & 
    (df['rqd_pct_calc'] > 50)
)
print(f"4C. frac_nat >= 30 en perf <= 1.6m pero RQD% > 50%: {mask_high_fn_high_rqd.sum()} filas")

# CRUCE 5: Regla R141 (RQD > 0 con roca blanda R0 o R1)
mask_r141_r0 = (df['rqd_cm'] > 0) & (df['res_raw'].str.upper() == 'R0')
mask_r141_r1 = (df['rqd_cm'] > 0) & (df['res_raw'].str.upper() == 'R1')
print(f"5. RQD > 0 con Resistencia R0 (suelo/roca extremadamente blanda): {mask_r141_r0.sum()} filas")
print(f"   RQD > 0 con Resistencia R1 (roca muy blanda tallable con navaja): {mask_r141_r1.sum()} filas")

# CRUCE 6: LRF > 0 con frac_nat == 0
# Si hay tramo de roca fracturada/triturada, ¿puede haber 0 fracturas naturales?
mask_lrf_gt0_fn0 = (df['lrf_cm'] > 0) & (df['frac_nat_cm'] == 0) & (df['lito1_raw'].str.upper() != 'OVD')
print(f"6. lrf_m > 0 con frac_nat == 0 (en roca competente): {mask_lrf_gt0_fn0.sum()} filas")
if mask_lrf_gt0_fn0.sum() > 0:
    for _, r in df[mask_lrf_gt0_fn0].head(10).iterrows():
        print(f"    Fila {r['fila_excel']} | Taladro {r['taladro']} C{r['corrida']} | De={r['de_raw']} A={r['a_raw']} Rec={r['rec_raw']} | LRF={r['lrf_raw']} FN={r['frac_nat_raw']} RQD={r['rqd_raw']} | Lito={r['lito1_raw']} Res={r['res_raw']} | Com: {r['comentarios']}")

# CRUCE 7: RQD > 0 en suelo OVD
mask_rqd_gt0_ovd = (df['rqd_cm'] > 0) & (df['lito1_raw'].str.upper() == 'OVD')
print(f"7. rqd_m > 0 en litología OVD (suelo/relleno aluvial): {mask_rqd_gt0_ovd.sum()} filas")

# CRUCE 8: FRF inconsistente con lrf_m y rec_m
# FRF calculado = round((lrf_m / rec_m) * 100)
def check_frf(r):
    if r['frf_raw'] is None or str(r['frf_raw']).strip() in ['', '-1', 'nan']:
        return None
    try:
        frf_rep = float(r['frf_raw'])
        if r['rec_cm'] is not None and r['rec_cm'] > 0 and r['lrf_cm'] is not None:
            frf_calc = round((r['lrf_cm'] / r['rec_cm']) * 100)
            return abs(frf_rep - frf_calc)
        return None
    except:
        return None

df['diff_frf'] = df.apply(check_frf, axis=1)
mask_frf_disc = df['diff_frf'] > 1.0 # discrepancia mayor a 1 punto porcentual
print(f"8. Discrepancia entre FRF reportado y (LRF/Rec)*100: {mask_frf_disc.sum()} filas")

print("\nPerfilado completado exitosamente.")

