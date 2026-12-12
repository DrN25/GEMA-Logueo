# -*- coding: utf-8 -*-
"""
perfil_de_a_rec.py
Perfilado exhaustivo de los campos 'de', 'a' y 'rec' en el archivo LGG_2020-2025_V2.xlsx.
Analiza hoja 'BD LGG' y 'Validación_RMR', calculando métricas estadísticas,
distribuciones, anomalías empíricas, casos extremos y tasas de violación de posibles reglas.
"""

import os
import openpyxl
import pandas as pd
import numpy as np

EXCEL_PATH = os.path.abspath(os.path.join(
    os.path.dirname(__file__), "..", "..", "..", "..",
    "Material", "logueo_excels", "LGG_2020-2025_V2.xlsx"
))

print(f"Cargando BD LGG desde: {EXCEL_PATH}...")

# Usamos openpyxl con read_only=True para velocidad y bajo consumo de memoria
wb = openpyxl.load_workbook(EXCEL_PATH, read_only=True, data_only=True)
ws = wb['BD LGG']

data = []
# Encabezados en fila 6 (1-indexed)
# Col 1: ID, Col 2: Taladro, Col 3: de, Col 4: a, Col 5: rec_m, Col 6: rqd_m, Col 7: lrf_m, Col 9: frac_nat, Col 10: lito1, Col 13: res, Col 28: comentarios, Col 29: campana
for idx, row in enumerate(ws.iter_rows(values_only=True)):
    if idx < 6: # filas 0 a 5 son encabezados
        continue
    
    # Extraer valores clave
    # row tiene índice 0 para col 1
    if len(row) < 5:
        continue
    
    row_id = row[0]
    taladro = row[1]
    de_val = row[2]
    a_val = row[3]
    rec_val = row[4]
    rqd_val = row[5] if len(row) > 5 else None
    lrf_val = row[6] if len(row) > 6 else None
    lito1_val = row[9] if len(row) > 9 else None
    camp_val = row[28] if len(row) > 28 else None
    
    # Si taladro y de_val y a_val son None, es fila vacía al final
    if taladro is None and de_val is None and a_val is None:
        continue
    
    data.append({
        'row_idx': idx + 1,
        'id': row_id,
        'taladro': str(taladro).strip() if taladro is not None else '',
        'de': de_val,
        'a': a_val,
        'rec': rec_val,
        'rqd': rqd_val,
        'lrf': lrf_val,
        'lito1': str(lito1_val).strip() if lito1_val is not None else '',
        'campana': str(camp_val).strip() if camp_val is not None else ''
    })

wb.close()

df = pd.DataFrame(data)
print(f"Total filas leídas: {len(df)}")
print(f"Taladros únicos: {df['taladro'].nunique()}")

# Guardar resumen en archivo de texto para inspección
OUTPUT_TXT = os.path.join(os.path.dirname(__file__), "perfil_de_a_rec_resultados.txt")
with open(OUTPUT_TXT, "w", encoding="utf-8") as out:
    out.write(f"=== PERFIL ESTADÍSTICO Y OPERACIONAL: DE, A, REC ===\n")
    out.write(f"Total registros analizados: {len(df)}\n")
    out.write(f"Taladros únicos: {df['taladro'].nunique()}\n\n")

    # Función de limpieza y conversión numérica
    for col in ['de', 'a', 'rec', 'rqd', 'lrf']:
        df[f'{col}_num'] = pd.to_numeric(df[col], errors='coerce')

    # 1. ANÁLISIS DE VACÍOS, CEROS Y CENTINELAS
    out.write("--- 1. VACÍOS, CEROS Y VALORES CENTINELA (-1, strings) ---\n")
    for col in ['de', 'a', 'rec']:
        total = len(df)
        n_null = df[col].isnull().sum()
        n_neg1 = (df[f'{col}_num'] == -1).sum()
        n_neg_other = ((df[f'{col}_num'] < 0) & (df[f'{col}_num'] != -1)).sum()
        n_zero = (df[f'{col}_num'] == 0).sum()
        n_non_num = df[col].apply(lambda x: isinstance(x, str) and not x.replace('.','',1).replace('-','',1).isdigit()).sum()
        out.write(f"\nCampo '{col}':\n")
        out.write(f"  Nulos/Vacíos: {n_null} ({n_null/total*100:.3f}%)\n")
        out.write(f"  Centinela -1: {n_neg1} ({n_neg1/total*100:.3f}%)\n")
        out.write(f"  Otros negativos (<0 y != -1): {n_neg_other} ({n_neg_other/total*100:.3f}%)\n")
        out.write(f"  Ceros exactos (0.0): {n_zero} ({n_zero/total*100:.3f}%)\n")
        out.write(f"  Strings no numéricos: {n_non_num}\n")

    # 2. DISTRIBUCIÓN ESTADÍSTICA DE VALORES VÁLIDOS (>= 0)
    out.write("\n--- 2. DISTRIBUCIÓN ESTADÍSTICA DE VALORES VÁLIDOS (>= 0) ---\n")
    for col in ['de', 'a', 'rec']:
        valid_s = df[f'{col}_num'][df[f'{col}_num'] >= 0]
        out.write(f"\nCampo '{col}' (N válidos={len(valid_s)}):\n")
        out.write(f"  Mín: {valid_s.min()}\n")
        out.write(f"  p1:  {valid_s.quantile(0.01):.2f}\n")
        out.write(f"  p5:  {valid_s.quantile(0.05):.2f}\n")
        out.write(f"  p25: {valid_s.quantile(0.25):.2f}\n")
        out.write(f"  p50 (Mediana): {valid_s.quantile(0.50):.2f}\n")
        out.write(f"  p75: {valid_s.quantile(0.75):.2f}\n")
        out.write(f"  p95: {valid_s.quantile(0.95):.2f}\n")
        out.write(f"  p99: {valid_s.quantile(0.99):.2f}\n")
        out.write(f"  Máx: {valid_s.max()}\n")
        out.write(f"  Media ± Desv: {valid_s.mean():.2f} ± {valid_s.std():.2f}\n")

    # 3. AVANCE PERFORADO: perf = a - de
    out.write("\n--- 3. ANÁLISIS DE AVANCE PERFORADO (perf = a - de) ---\n")
    valid_perf_mask = (df['de_num'] >= 0) & (df['a_num'] >= 0)
    df_perf = df[valid_perf_mask].copy()
    df_perf['perf'] = (df_perf['a_num'] - df_perf['de_num']).round(3)

    out.write(f"Total registros con De y A válidos: {len(df_perf)}\n")
    out.write(f"  perf <= 0 (a <= de): {(df_perf['perf'] <= 0).sum()}\n")
    out.write(f"  perf == 0: {(df_perf['perf'] == 0).sum()}\n")
    out.write(f"  perf < 0: {(df_perf['perf'] < 0).sum()}\n")
    out.write(f"  perf < 0.10m (maniobras microscópicas): {((df_perf['perf'] > 0) & (df_perf['perf'] < 0.10)).sum()}\n")
    out.write(f"  perf entre 0.10m y 0.50m: {((df_perf['perf'] >= 0.10) & (df_perf['perf'] < 0.50)).sum()}\n")
    out.write(f"  perf entre 0.50m y 1.60m (estándar barril corto / normal): {((df_perf['perf'] >= 0.50) & (df_perf['perf'] <= 1.60)).sum()}\n")
    out.write(f"  perf entre 1.60m y 3.05m (barril largo 3m / 10ft): {((df_perf['perf'] > 1.60) & (df_perf['perf'] <= 3.05)).sum()}\n")
    out.write(f"  perf entre 3.05m y 3.20m (posible sobre-perforación barril 3m): {((df_perf['perf'] > 3.05) & (df_perf['perf'] <= 3.20)).sum()}\n")
    out.write(f"  perf > 3.20m (atípicos / posibles errores de digitación): {(df_perf['perf'] > 3.20).sum()}\n")
    out.write(f"  perf > 6.00m (físicamente casi imposible en diamantina): {(df_perf['perf'] > 6.00).sum()}\n")
    
    # Detalle de perf > 3.20m
    high_perf = df_perf[df_perf['perf'] > 3.20][['row_idx', 'taladro', 'de', 'a', 'perf', 'rec', 'campana']]
    out.write(f"\nDetalle de casos con perf > 3.20m (primeros 20):\n")
    for _, r in high_perf.head(20).iterrows():
        out.write(f"  Fila {r['row_idx']}: Taladro={r['taladro']}, De={r['de']}, A={r['a']}, Perf={r['perf']}, Rec={r['rec']}, Campaña={r['campana']}\n")

    # 4. RECUPERACIÓN Y PORCENTAJE (rec_m vs perf)
    out.write("\n--- 4. RELACIÓN RECUPERACIÓN VS AVANCE PERFORADO (rec vs perf) ---\n")
    valid_rec_mask = valid_perf_mask & (df['rec_num'] >= 0)
    df_rec = df[valid_rec_mask].copy()
    df_rec['perf'] = (df_rec['a_num'] - df_rec['de_num']).round(3)
    df_rec['diff_rec_perf'] = (df_rec['rec_num'] - df_rec['perf']).round(3)
    df_rec['rec_pct'] = np.where(df_rec['perf'] > 0, (df_rec['rec_num'] / df_rec['perf'] * 100).round(1), np.nan)

    out.write(f"Total registros con De, A y Rec válidos: {len(df_rec)}\n")
    out.write(f"  rec == 0 (recuperación nula): {(df_rec['rec_num'] == 0).sum()} ({(df_rec['rec_num'] == 0).sum()/len(df_rec)*100:.2f}%)\n")
    out.write(f"  rec == perf (recuperación exactamente 100%): {(df_rec['diff_rec_perf'] == 0).sum()} ({(df_rec['diff_rec_perf'] == 0).sum()/len(df_rec)*100:.2f}%)\n")
    out.write(f"  rec < perf (recuperación parcial): {(df_rec['diff_rec_perf'] < 0).sum()} ({(df_rec['diff_rec_perf'] < 0).sum()/len(df_rec)*100:.2f}%)\n")
    out.write(f"  rec > perf (recuperación > 100%): {(df_rec['diff_rec_perf'] > 0).sum()} ({(df_rec['diff_rec_perf'] > 0).sum()/len(df_rec)*100:.2f}%)\n")
    
    # Análisis de excesos de rec > perf
    out.write(f"    - rec > perf + 0.00m y <= perf + 0.02m (tolerancia redondeo/desglose): {((df_rec['diff_rec_perf'] > 0) & (df_rec['diff_rec_perf'] <= 0.02)).sum()}\n")
    out.write(f"    - rec > perf + 0.02m y <= perf + 0.05m (posible esponjamiento leve): {((df_rec['diff_rec_perf'] > 0.02) & (df_rec['diff_rec_perf'] <= 0.05)).sum()}\n")
    out.write(f"    - rec > perf + 0.05m y <= perf + 0.15m (esponjamiento alto / testigo arrastrado): {((df_rec['diff_rec_perf'] > 0.05) & (df_rec['diff_rec_perf'] <= 0.15)).sum()}\n")
    out.write(f"    - rec > perf + 0.15m (anomalía severa / error de medición): {(df_rec['diff_rec_perf'] > 0.15).sum()}\n")
    out.write(f"    - rec_pct > 110%: {(df_rec['rec_pct'] > 110).sum()}\n")
    out.write(f"    - rec_pct > 120%: {(df_rec['rec_pct'] > 120).sum()}\n")
    out.write(f"    - rec_pct > 150%: {(df_rec['rec_pct'] > 150).sum()}\n")

    # Detalle de rec_pct > 120%
    high_rec = df_rec[df_rec['rec_pct'] > 120][['row_idx', 'taladro', 'de', 'a', 'perf', 'rec', 'rec_pct', 'lito1', 'campana']]
    out.write(f"\nDetalle de casos con rec_pct > 120% (primeros 20):\n")
    for _, r in high_rec.head(20).iterrows():
        out.write(f"  Fila {r['row_idx']}: Taladro={r['taladro']}, De={r['de']}, A={r['a']}, Perf={r['perf']}, Rec={r['rec']}, Rec%={r['rec_pct']}%, Lito={r['lito1']}, Camp={r['campana']}\n")

    # 5. ANÁLISIS DE CONTINUIDAD ENTRE CORRIDAS (de[i] vs a[i-1]) POR TALADRO
    out.write("\n--- 5. CONTINUIDAD ENTRE CORRIDAS CONSECUTIVAS POR TALADRO ---\n")
    
    # Ordenar por taladro y row_idx
    df_sorted = df.sort_values(by=['taladro', 'row_idx']).copy()
    
    first_run_starts = []
    gaps = []
    overlaps = []
    exact_continuity = 0
    total_transitions = 0
    
    for tal, group in df_sorted.groupby('taladro'):
        if not tal or tal == '':
            continue
        rows = group.to_dict('records')
        if len(rows) == 0:
            continue
        
        # Primera corrida del taladro
        first_de = rows[0]['de_num']
        first_run_starts.append({
            'taladro': tal,
            'first_de': first_de,
            'row_idx': rows[0]['row_idx']
        })
        
        # Transiciones
        for i in range(1, len(rows)):
            prev_a = rows[i-1]['a_num']
            curr_de = rows[i]['de_num']
            
            if pd.notnull(prev_a) and pd.notnull(curr_de) and prev_a >= 0 and curr_de >= 0:
                total_transitions += 1
                diff = round(curr_de - prev_a, 3)
                if abs(diff) < 0.005:
                    exact_continuity += 1
                elif diff > 0.005:
                    gaps.append({
                        'taladro': tal,
                        'row_idx': rows[i]['row_idx'],
                        'prev_a': prev_a,
                        'curr_de': curr_de,
                        'gap': diff
                    })
                else: # diff < -0.005
                    overlaps.append({
                        'taladro': tal,
                        'row_idx': rows[i]['row_idx'],
                        'prev_a': prev_a,
                        'curr_de': curr_de,
                        'overlap': abs(diff)
                    })

    first_df = pd.DataFrame(first_run_starts)
    out.write(f"Total taladros analizados: {len(first_df)}\n")
    non_zero_starts = first_df[first_df['first_de'] != 0]
    out.write(f"  Taladros que NO empiezan en 0.00m: {len(non_zero_starts)} ({len(non_zero_starts)/len(first_df)*100:.2f}%)\n")
    for _, r in non_zero_starts.head(15).iterrows():
        out.write(f"    - Taladro {r['taladro']}: Inicia en {r['first_de']}m (Fila {r['row_idx']})\n")

    out.write(f"\nTransiciones consecutivas evaluadas: {total_transitions}\n")
    out.write(f"  Continuidad exacta (|curr_de - prev_a| < 0.005m): {exact_continuity} ({exact_continuity/total_transitions*100:.2f}%)\n")
    out.write(f"  Brechas / Gaps (curr_de > prev_a): {len(gaps)} ({len(gaps)/total_transitions*100:.2f}%)\n")
    out.write(f"  Solapamientos (curr_de < prev_a): {len(overlaps)} ({len(overlaps)/total_transitions*100:.2f}%)\n")

    # Distribución de tamaños de gap
    if gaps:
        gap_sizes = pd.Series([g['gap'] for g in gaps])
        out.write(f"\nDistribución de brechas (gaps):\n")
        out.write(f"  gap <= 0.05m (pequeño desajuste métrico): {(gap_sizes <= 0.05).sum()}\n")
        out.write(f"  0.05m < gap <= 1.00m (tramo corto no logueado): {((gap_sizes > 0.05) & (gap_sizes <= 1.00)).sum()}\n")
        out.write(f"  gap > 1.00m (salto severo de metraje): {(gap_sizes > 1.00).sum()}\n")
        out.write(f"  Máx gap: {gap_sizes.max():.2f}m\n")
        for g in sorted(gaps, key=lambda x: x['gap'], reverse=True)[:10]:
            out.write(f"    - Fila {g['row_idx']} ({g['taladro']}): De={g['curr_de']} vs Prev_A={g['prev_a']} (Gap={g['gap']}m)\n")

    # Distribución de solapamientos
    if overlaps:
        overlap_sizes = pd.Series([o['overlap'] for o in overlaps])
        out.write(f"\nDistribución de solapamientos (overlaps):\n")
        out.write(f"  overlap <= 0.05m: {(overlap_sizes <= 0.05).sum()}\n")
        out.write(f"  overlap > 0.05m: {(overlap_sizes > 0.05).sum()}\n")
        out.write(f"  Máx overlap: {overlap_sizes.max():.2f}m\n")
        for o in sorted(overlaps, key=lambda x: x['overlap'], reverse=True)[:10]:
            out.write(f"    - Fila {o['row_idx']} ({o['taladro']}): De={o['curr_de']} vs Prev_A={o['prev_a']} (Solape={o['overlap']}m)\n")

    # 6. ANÁLISIS DE PRECISIÓN DECIMAL Y ESCALARES ATÍPICOS
    out.write("\n--- 6. ANÁLISIS DE DECIMALES / PRECISIÓN ---\n")
    for col in ['de', 'a', 'rec']:
        valid_s = df[f'{col}_num'][df[f'{col}_num'] >= 0]
        # Chequear cuántos tienen más de 2 decimales
        has_more_than_2dec = valid_s.apply(lambda x: len(str(x).split('.')[1]) > 2 if '.' in str(x) else False).sum()
        out.write(f"Campo '{col}': valores con > 2 decimales: {has_more_than_2dec}\n")

    # 7. CRUCE ENTRE REC Y OTROS PARÁMETROS GEOMECÁNICOS
    out.write("\n--- 7. CRUCE EMPÍRICO DE RECUPERACIÓN CON FRAGMENTOS Y LITOLOGÍA ---\n")
    # Caso rec == 0 pero rqd > 0
    rec0_rqd_gt0 = df[(df['rec_num'] == 0) & (df['rqd_num'] > 0)]
    out.write(f"Filas con rec == 0 pero rqd > 0: {len(rec0_rqd_gt0)}\n")
    
    # Caso rec == 0 pero lrf > 0
    rec0_lrf_gt0 = df[(df['rec_num'] == 0) & (df['lrf_num'] > 0)]
    out.write(f"Filas con rec == 0 pero lrf > 0: {len(rec0_lrf_gt0)}\n")

    # Caso rec > 0 pero lito1 == 'S/D' o vacía
    rec_gt0_no_lito = df[(df['rec_num'] > 0) & ((df['lito1'] == '') | (df['lito1'] == '-1') | (df['lito1'] == 'S/D'))]
    out.write(f"Filas con rec > 0 pero lito1 vacía o '-1': {len(rec_gt0_no_lito)}\n")

    # Distribución de litologías cuando rec == 0
    rec0_litos = df[df['rec_num'] == 0]['lito1'].value_counts()
    out.write(f"\nLitologías cuando rec == 0 (top 10):\n")
    for lit, count in rec0_litos.head(10).items():
        out.write(f"  {lit}: {count}\n")

print(f"Análisis completado exitosamente. Resultados guardados en: {OUTPUT_TXT}")

