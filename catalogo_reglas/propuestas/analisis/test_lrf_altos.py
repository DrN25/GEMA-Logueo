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

lrf_altos = []
for r_idx, row in enumerate(ws.iter_rows(min_row=7), start=7):
    taladro = row[1].value
    corrida = row[0].value
    de = to_dec(row[2].value)
    a = to_dec(row[3].value)
    rec = to_dec(row[4].value)
    rqd = to_dec(row[5].value)
    lrf = to_dec(row[6].value)
    com = str(row[27].value).strip() if row[27].value is not None else ''
    
    if lrf is not None and lrf > Decimal('3.00'):
        lrf_altos.append({
            'fila': r_idx, 'taladro': taladro, 'corrida': corrida,
            'de': de, 'a': a, 'rec': rec, 'rqd': rqd, 'lrf': lrf, 'com': com
        })

print(f"Filas con LRF > 3.0m: {len(lrf_altos)}")
for x in lrf_altos:
    print(f"  Fila {x['fila']} | {x['taladro']} C{x['corrida']} | De={x['de']} A={x['a']} Rec={x['rec']} LRF={x['lrf']} | Com: {x['com']}")

