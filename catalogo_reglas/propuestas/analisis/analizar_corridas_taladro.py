import openpyxl
from decimal import Decimal, ROUND_HALF_UP
from collections import defaultdict
import numpy as np

wb = openpyxl.load_workbook(r'c:\Users\DrN\UNSA\TRABAJO\GEMA\Logueo\Material\logueo_excels\LGG_2020-2025_V2.xlsx', read_only=True, data_only=True)
ws = wb['BD LGG']

def to_dec(val):
    if val is None or str(val).strip() == '':
        return None
    try:
        return Decimal(str(val).strip()).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    except:
        return None

drillholes = defaultdict(list)

for r_idx, row in enumerate(ws.iter_rows(min_row=7), start=7):
    taladro = str(row[1].value).strip() if row[1].value is not None else ''
    if not taladro:
        continue
    corrida_val = row[0].value
    de = to_dec(row[2].value)
    a = to_dec(row[3].value)
    rec = to_dec(row[4].value)
    
    drillholes[taladro].append({
        'fila': r_idx,
        'corrida': corrida_val,
        'de': de,
        'a': a,
        'rec': rec
    })

print(f"Total taladros únicos encontrados: {len(drillholes)}")

hole_stats = []
run_lengths = []
corrida_number_jumps = []
corrida_duplicates = []
corrida_non_integer = []
corrida_start_not_one = []

for taladro, runs in drillholes.items():
    n_runs = len(runs)
    max_a = max([r['a'] for r in runs if r['a'] is not None], default=Decimal('0'))
    min_de = min([r['de'] for r in runs if r['de'] is not None], default=Decimal('0'))
    
    corr_nums = []
    for r in runs:
        c = r['corrida']
        try:
            c_int = int(c)
            corr_nums.append((c_int, r['fila']))
        except:
            corrida_non_integer.append((taladro, r['fila'], c))
            
    if corr_nums and corr_nums[0][0] != 1:
        corrida_start_not_one.append((taladro, corr_nums[0][0], corr_nums[0][1]))
        
    seen = {}
    for c_int, f_idx in corr_nums:
        if c_int in seen:
            corrida_duplicates.append((taladro, c_int, seen[c_int], f_idx))
        else:
            seen[c_int] = f_idx
            
    for i in range(len(corr_nums) - 1):
        c_curr = corr_nums[i][0]
        c_next = corr_nums[i+1][0]
        if c_next != c_curr + 1:
            corrida_number_jumps.append((taladro, c_curr, c_next, corr_nums[i+1][1]))
            
    for r in runs:
        if r['de'] is not None and r['a'] is not None and r['a'] > r['de']:
            run_lengths.append(float(r['a'] - r['de']))
            
    hole_stats.append({
        'taladro': taladro,
        'n_runs': n_runs,
        'prof_max': float(max_a),
        'prof_min': float(min_de)
    })

depths = [h['prof_max'] for h in hole_stats]
runs_per_hole = [h['n_runs'] for h in hole_stats]

print("\n--- DISTRIBUCIÓN DE PROFUNDIDAD FINAL POR TALADRO (metros) ---")
print(f"Mínimo: {np.min(depths):.2f} m")
print(f"p10: {np.percentile(depths, 10):.2f} m")
print(f"p25: {np.percentile(depths, 25):.2f} m")
print(f"Mediana (p50): {np.percentile(depths, 50):.2f} m")
print(f"Media: {np.mean(depths):.2f} m")
print(f"p75: {np.percentile(depths, 75):.2f} m")
print(f"p90: {np.percentile(depths, 90):.2f} m")
print(f"p95: {np.percentile(depths, 95):.2f} m")
print(f"p99: {np.percentile(depths, 99):.2f} m")
print(f"Máximo: {np.max(depths):.2f} m")

holes_gt_500_le_750 = [h for h in hole_stats if 500.0 < h['prof_max'] <= 750.0]
holes_gt_750 = [h for h in hole_stats if h['prof_max'] > 750.0]
holes_le_500 = [h for h in hole_stats if h['prof_max'] <= 500.0]

print(f"\nTaladros con Profundidad <= 500m: {len(holes_le_500)} ({len(holes_le_500)/len(hole_stats)*100:.1f}%)")
print(f"Taladros con 500m < Profundidad <= 750m: {len(holes_gt_500_le_750)} ({len(holes_gt_500_le_750)/len(hole_stats)*100:.1f}%)")
for h in holes_gt_500_le_750:
    print(f"  {h['taladro']}: Prof={h['prof_max']}m, Corridas={h['n_runs']}")

print(f"\nTaladros con Profundidad > 750m: {len(holes_gt_750)} ({len(holes_gt_750)/len(hole_stats)*100:.1f}%)")
for h in holes_gt_750:
    print(f"  {h['taladro']}: Prof={h['prof_max']}m, Corridas={h['n_runs']}")

print("\n--- DISTRIBUCIÓN DE CANTIDAD DE CORRIDAS POR TALADRO ---")
print(f"Mínimo: {np.min(runs_per_hole)}")
print(f"p10: {np.percentile(runs_per_hole, 10):.0f}")
print(f"p25: {np.percentile(runs_per_hole, 25):.0f}")
print(f"Mediana (p50): {np.percentile(runs_per_hole, 50):.0f}")
print(f"Media: {np.mean(runs_per_hole):.1f}")
print(f"p75: {np.percentile(runs_per_hole, 75):.0f}")
print(f"p90: {np.percentile(runs_per_hole, 90):.0f}")
print(f"p95: {np.percentile(runs_per_hole, 95):.0f}")
print(f"p99: {np.percentile(runs_per_hole, 99):.0f}")
print(f"Máximo: {np.max(runs_per_hole)}")

top_runs = sorted(hole_stats, key=lambda x: -x['n_runs'])[:10]
print("\nTop 10 taladros con más corridas:")
for h in top_runs:
    print(f"  {h['taladro']}: {h['n_runs']} corridas, Prof Max: {h['prof_max']}m (Longitud promedio por corrida: {h['prof_max']/h['n_runs']:.2f}m)")

print("\n--- DISTRIBUCIÓN DE LONGITUD DE CORRIDA (perf = a - de) ---")
print(f"Total corridas evaluadas: {len(run_lengths)}")
print(f"Mínimo: {np.min(run_lengths):.2f}m")
print(f"p1: {np.percentile(run_lengths, 1):.2f}m")
print(f"p5: {np.percentile(run_lengths, 5):.2f}m")
print(f"Mediana (p50): {np.percentile(run_lengths, 50):.2f}m")
print(f"Media: {np.mean(run_lengths):.2f}m")
print(f"p90: {np.percentile(run_lengths, 90):.2f}m")
print(f"p95: {np.percentile(run_lengths, 95):.2f}m")
print(f"p99: {np.percentile(run_lengths, 99):.2f}m")
print(f"Máximo: {np.max(run_lengths):.2f}m")

runs_gt_160 = [x for x in run_lengths if x > 1.60]
runs_gt_165 = [x for x in run_lengths if x > 1.65]
runs_gt_200 = [x for x in run_lengths if x > 2.00]
runs_gt_300 = [x for x in run_lengths if x > 3.00]
print(f"\nCorridas con perf > 1.60m: {len(runs_gt_160)} ({len(runs_gt_160)/len(run_lengths)*100:.2f}%)")
print(f"Corridas con perf > 1.65m: {len(runs_gt_165)} ({len(runs_gt_165)/len(run_lengths)*100:.2f}%)")
print(f"Corridas con perf > 2.00m: {len(runs_gt_200)} ({len(runs_gt_200)/len(run_lengths)*100:.2f}%)")
print(f"Corridas con perf > 3.00m: {len(runs_gt_300)} ({len(runs_gt_300)/len(run_lengths)*100:.2f}%)")

print("\n--- ANOMALÍAS EN SECUENCIA DE NÚMEROS DE CORRIDA ---")
print(f"Taladros que NO empiezan en corrida 1: {len(corrida_start_not_one)}")
for x in corrida_start_not_one[:5]:
    print(f"  Taladro {x[0]}: empieza en corrida {x[1]} (Fila Excel {x[2]})")

print(f"Total saltos en número de corrida: {len(corrida_number_jumps)}")
for x in corrida_number_jumps[:10]:
    print(f"  Taladro {x[0]}: salto de corrida {x[1]} a {x[2]} (Fila Excel {x[3]})")

print(f"Total números de corrida duplicados dentro del mismo taladro: {len(corrida_duplicates)}")
for x in corrida_duplicates[:10]:
    print(f"  Taladro {x[0]}: corrida {x[1]} duplicada en filas Excel {x[2]} y {x[3]}")
