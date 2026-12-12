import openpyxl
from decimal import Decimal, ROUND_HALF_UP

wb = openpyxl.load_workbook(r'c:\Users\DrN\UNSA\TRABAJO\GEMA\Logueo\Material\logueo_excels\LGG_2020-2025_V2.xlsx', read_only=True, data_only=True)
ws = wb['BD LGG']

def to_dec(val):
    if val is None or str(val).strip() == '':
        return None
    try:
        return Decimal(str(val).strip()).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    except:
        return None

# Test 1: BED con litologias no sedimentarias
# Litologias sedimentarias tipicas: LMT, LMT_C, LMT_M, LMT_MG, LMT_S1..4, MARA, SHL, SND
bed_non_sed = []

# Test 2: RQD alto (> 80% o rqd == rec con rec >= 1m) con estructuras F-10, F+10, SZ
rqd_alto_falla = []

# Test 3: rec == 0 con Resistencia >= R3 o UWF
rec0_alta_res_o_uwf = []

# Test 4: rec == 0 con frac_nat > 0
rec0_fn_pos = []

for r_idx, row in enumerate(ws.iter_rows(min_row=7), start=7):
    taladro = row[1].value
    corrida = row[0].value
    de = to_dec(row[2].value)
    a = to_dec(row[3].value)
    rec = to_dec(row[4].value)
    rqd = to_dec(row[5].value)
    lrf = to_dec(row[6].value)
    fn_raw = row[8].value
    fn = to_dec(fn_raw)
    lito1 = str(row[9].value).strip().upper() if row[9].value is not None else ''
    res = str(row[12].value).strip().upper() if row[12].value is not None else ''
    est1 = str(row[13].value).strip().upper() if row[13].value is not None else ''
    est2 = str(row[14].value).strip().upper() if row[14].value is not None else ''
    w = str(row[21].value).strip().upper() if row[21].value is not None else ''
    com = str(row[27].value).strip() if row[27].value is not None else ''
    
    # Check 1: BED
    sed_litos = ['LMT', 'LMT_C', 'LMT_M', 'LMT_MG', 'LMT_S', 'LMT_S1', 'LMT_S2', 'LMT_S3', 'LMT_S4', 'MARA', 'MARA_BX', 'SHL', 'SND', 'CALIZA']
    if (est1 == 'BED' or est2 == 'BED'):
        is_sed = any(lito1.startswith(s) for s in sed_litos)
        if not is_sed:
            bed_non_sed.append({
                'fila': r_idx, 'taladro': taladro, 'corrida': corrida,
                'de': de, 'a': a, 'lito1': lito1, 'est1': est1, 'est2': est2, 'com': com
            })
            
    # Check 2: RQD alto con falla
    perf = (a - de) if (a is not None and de is not None and a > de) else None
    if rqd is not None and rec is not None and rec >= Decimal('1.00') and rqd >= Decimal('0.80') * rec:
        if any(e in ['F+10', 'SZ'] for e in [est1, est2]):
            rqd_alto_falla.append({
                'fila': r_idx, 'taladro': taladro, 'corrida': corrida,
                'de': de, 'a': a, 'rec': rec, 'rqd': rqd, 'est1': est1, 'est2': est2, 'com': com
            })

    # Check 3: rec == 0 con resistencia >= R3 o UWF
    if rec is not None and rec == Decimal('0.00'):
        if res in ['R3', 'R4', 'R5', 'R6'] or w in ['UWF']:
            rec0_alta_res_o_uwf.append({
                'fila': r_idx, 'taladro': taladro, 'corrida': corrida,
                'de': de, 'a': a, 'res': res, 'w': w, 'com': com
            })

    # Check 4: rec == 0 con fn > 0
    if rec is not None and rec == Decimal('0.00'):
        if fn is not None and fn > Decimal('0.00'):
            rec0_fn_pos.append({
                'fila': r_idx, 'taladro': taladro, 'corrida': corrida,
                'de': de, 'a': a, 'fn': fn, 'com': com
            })

print(f"1. Filas con BED en litología NO sedimentaria: {len(bed_non_sed)}")
for x in bed_non_sed[:8]:
    print(f"   Fila {x['fila']} | {x['taladro']} C{x['corrida']} | Lito={x['lito1']} Est1={x['est1']} Est2={x['est2']} | Com: {x['com'][:50]}")

print(f"\n2. Filas con RQD alto (>= 80% de rec y rec >= 1m) con F+10 o SZ: {len(rqd_alto_falla)}")
for x in rqd_alto_falla[:8]:
    print(f"   Fila {x['fila']} | {x['taladro']} C{x['corrida']} | Rec={x['rec']} RQD={x['rqd']} Est1={x['est1']} Est2={x['est2']} | Com: {x['com'][:50]}")

print(f"\n3. Filas con rec == 0 y Resistencia >= R3 o Intemperismo UWF: {len(rec0_alta_res_o_uwf)}")
for x in rec0_alta_res_o_uwf:
    print(f"   Fila {x['fila']} | {x['taladro']} C{x['corrida']} | Res={x['res']} W={x['w']} | Com: {x['com'][:50]}")

print(f"\n4. Filas con rec == 0 y frac_nat > 0: {len(rec0_fn_pos)}")

