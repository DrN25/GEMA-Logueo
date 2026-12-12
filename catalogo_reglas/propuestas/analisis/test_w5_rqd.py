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

cwc_rqd_pos = []
rs_rqd_pos = []

for r_idx, row in enumerate(ws.iter_rows(min_row=7), start=7):
    taladro = row[1].value
    corrida = row[0].value
    de = to_dec(row[2].value)
    a = to_dec(row[3].value)
    rec = to_dec(row[4].value)
    rqd = to_dec(row[5].value)
    w_val = str(row[21].value).strip().upper() if row[21].value is not None else ''
    com = str(row[27].value).strip() if row[27].value is not None else ''
    
    if w_val == 'CWC' and rqd is not None and rqd > Decimal('0.00'):
        cwc_rqd_pos.append({
            'fila': r_idx, 'taladro': taladro, 'corrida': corrida,
            'de': de, 'a': a, 'rec': rec, 'rqd': rqd, 'w': w_val, 'com': com
        })
    elif w_val == 'RS' and rqd is not None and rqd > Decimal('0.00'):
        rs_rqd_pos.append({
            'fila': r_idx, 'taladro': taladro, 'corrida': corrida,
            'de': de, 'a': a, 'rec': rec, 'rqd': rqd, 'w': w_val, 'com': com
        })

print(f"Filas con CWC (Completely Weathered) y RQD > 0: {len(cwc_rqd_pos)}")
for x in cwc_rqd_pos[:10]:
    print(f"  Fila {x['fila']} | {x['taladro']} C{x['corrida']} | De={x['de']} A={x['a']} Rec={x['rec']} RQD={x['rqd']} W={x['w']} | Com: {x['com']}")

print(f"\nFilas con RS (Residual Soil) y RQD > 0: {len(rs_rqd_pos)}")
for x in rs_rqd_pos[:10]:
    print(f"  Fila {x['fila']} | {x['taladro']} C{x['corrida']} | De={x['de']} A={x['a']} Rec={x['rec']} RQD={x['rqd']} W={x['w']} | Com: {x['com']}")
