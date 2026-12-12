# -*- coding: utf-8 -*-
"""
analisis_profundo_de_a_rec.py
Investiga en profundidad:
1. Las 21 filas con rec == 0 pero lrf > 0.
2. Las 3 filas con rec > perf.
3. El taladro FEGT21-019 que inicia en 40.1m (pre-collar vs DDH).
4. El comportamiento de frac_nat, rqd, lito1, comentarios cuando rec == 0.
5. Maniobras muy cortas (perf < 0.10m).
6. Los 6 casos de gaps / discontinuidad espacial.
"""

import os
import openpyxl
import pandas as pd

EXCEL_PATH = os.path.abspath(os.path.join(
    os.path.dirname(__file__), "..", "..", "..", "..",
    "Material", "logueo_excels", "LGG_2020-2025_V2.xlsx"
))

wb = openpyxl.load_workbook(EXCEL_PATH, read_only=True, data_only=True)
ws = wb['BD LGG']

rows = []
for idx, row in enumerate(ws.iter_rows(values_only=True)):
    if idx < 6:
        continue
    if len(row) < 5 or (row[1] is None and row[2] is None):
        continue
    
    rows.append({
        'row_idx': idx + 1,
        'id': row[0],
        'taladro': str(row[1]).strip() if row[1] is not None else '',
        'de': row[2],
        'a': row[3],
        'rec': row[4],
        'rqd': row[5] if len(row) > 5 else None,
        'lrf': row[6] if len(row) > 6 else None,
        'frf': row[7] if len(row) > 7 else None,
        'frac_nat': row[8] if len(row) > 8 else None,
        'lito1': str(row[9]).strip() if len(row) > 9 and row[9] is not None else '',
        'res': str(row[12]).strip() if len(row) > 12 and row[12] is not None else '',
        'comentarios': str(row[27]).strip() if len(row) > 27 and row[27] is not None else '',
        'campana': str(row[28]).strip() if len(row) > 28 and row[28] is not None else ''
    })

wb.close()
df = pd.DataFrame(rows)

for col in ['de', 'a', 'rec', 'rqd', 'lrf', 'frac_nat']:
    df[f'{col}_num'] = pd.to_numeric(df[col], errors='coerce')

df['perf'] = (df['a_num'] - df['de_num']).round(3)

print("=== 1. DETALLE DE LAS 21 FILAS CON REC == 0 PERO LRF > 0 ===")
mask_lrf = (df['rec_num'] == 0) & (df['lrf_num'] > 0)
sub_lrf = df[mask_lrf][['row_idx', 'taladro', 'de', 'a', 'perf', 'rec', 'rqd', 'lrf', 'lito1', 'res', 'comentarios']]
print(f"Total: {len(sub_lrf)}")
for _, r in sub_lrf.head(15).iterrows():
    print(f"Fila {r['row_idx']} | {r['taladro']} | De={r['de']} A={r['a']} Perf={r['perf']} | Rec={r['rec']} RQD={r['rqd']} LRF={r['lrf']} | Lito={r['lito1']} Res={r['res']} | Com: {r['comentarios']}")

print("\n=== 2. DETALLE DE LAS 3 FILAS CON REC > PERF ===")
mask_over = df['rec_num'] > df['perf']
sub_over = df[mask_over][['row_idx', 'taladro', 'de', 'a', 'perf', 'rec', 'rqd', 'lrf', 'lito1', 'comentarios']]
for _, r in sub_over.iterrows():
    diff = round(r['rec'] - r['perf'], 3)
    print(f"Fila {r['row_idx']} | {r['taladro']} | De={r['de']} A={r['a']} Perf={r['perf']} | Rec={r['rec']} (Exceso={diff}m) | RQD={r['rqd']} LRF={r['lrf']} | Com: {r['comentarios']}")

print("\n=== 3. DETALLE DE TALADRO FEGT21-019 (INICIO EN 40.1m) ===")
sub_tal = df[df['taladro'] == 'FEGT21-019'].head(5)
for _, r in sub_tal.iterrows():
    print(f"Fila {r['row_idx']} | Corrida={r['id']} | De={r['de']} A={r['a']} Perf={r['perf']} | Rec={r['rec']} | Lito={r['lito1']} | Com: {r['comentarios']}")

print("\n=== 4. MANIOBRAS MICROSCOPICAS (PERF < 0.10m) ===")
sub_micro = df[(df['perf'] > 0) & (df['perf'] < 0.10)][['row_idx', 'taladro', 'de', 'a', 'perf', 'rec', 'rqd', 'lito1', 'comentarios']]
for _, r in sub_micro.iterrows():
    print(f"Fila {r['row_idx']} | {r['taladro']} | De={r['de']} A={r['a']} Perf={r['perf']} | Rec={r['rec']} | Com: {r['comentarios']}")

print("\n=== 5. BRECHAS / GAPS (curr_de > prev_a) ===")
df_sorted = df.sort_values(by=['taladro', 'row_idx']).copy()
gaps_detail = []
for tal, group in df_sorted.groupby('taladro'):
    t_rows = group.to_dict('records')
    for i in range(1, len(t_rows)):
        p_a = t_rows[i-1]['a_num']
        c_de = t_rows[i]['de_num']
        if pd.notnull(p_a) and pd.notnull(c_de) and c_de > p_a + 0.005:
            gaps_detail.append({
                'taladro': tal,
                'prev_row': t_rows[i-1]['row_idx'],
                'prev_de': t_rows[i-1]['de'],
                'prev_a': p_a,
                'prev_rec': t_rows[i-1]['rec'],
                'prev_com': t_rows[i-1]['comentarios'],
                'curr_row': t_rows[i]['row_idx'],
                'curr_de': c_de,
                'curr_a': t_rows[i]['a'],
                'curr_rec': t_rows[i]['rec'],
                'curr_com': t_rows[i]['comentarios'],
                'gap': round(c_de - p_a, 3)
            })

for g in gaps_detail:
    print(f"\nGap de {g['gap']}m en {g['taladro']}:")
    print(f"  Corrida previa (Fila {g['prev_row']}): De={g['prev_de']} A={g['prev_a']} Rec={g['prev_rec']} | Com: {g['prev_com']}")
    print(f"  Corrida actual (Fila {g['curr_row']}): De={g['curr_de']} A={g['curr_a']} Rec={g['curr_rec']} | Com: {g['curr_com']}")

print("\n=== 6. CASOS DE REC == 0 (37 FILAS) - ESTADO DE DEMÁS CAMPOS ===")
rec0_df = df[df['rec_num'] == 0]
print(f"rec == 0 con rqd > 0: {(rec0_df['rqd_num'] > 0).sum()}")
print(f"rec == 0 con rqd == 0: {(rec0_df['rqd_num'] == 0).sum()}")
print(f"rec == 0 con rqd == -1: {(rec0_df['rqd_num'] == -1).sum()}")
print(f"rec == 0 con frac_nat > 0: {(rec0_df['frac_nat_num'] > 0).sum()}")
print(f"rec == 0 con frac_nat == 0: {(rec0_df['frac_nat_num'] == 0).sum()}")
print(f"rec == 0 con frac_nat == -1: {(rec0_df['frac_nat_num'] == -1).sum()}")
print(f"rec == 0 con lrf > 0: {(rec0_df['lrf_num'] > 0).sum()}")
print(f"rec == 0 con lrf == 0: {(rec0_df['lrf_num'] == 0).sum()}")
print(f"rec == 0 con lrf == -1: {(rec0_df['lrf_num'] == -1).sum()}")

