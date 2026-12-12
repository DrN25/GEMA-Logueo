import openpyxl
from decimal import Decimal, ROUND_HALF_UP
from collections import Counter

wb = openpyxl.load_workbook(r'c:\Users\DrN\UNSA\TRABAJO\GEMA\Logueo\Material\logueo_excels\LGG_2020-2025_V2.xlsx', read_only=True, data_only=True)
ws = wb['BD LGG']

def to_dec(val):
    if val is None or str(val).strip() == '':
        return None
    try:
        return Decimal(str(val).strip()).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    except:
        return None

rows_rec_zero = []
total_rows = 0

for r_idx, row in enumerate(ws.iter_rows(min_row=7), start=7):
    total_rows += 1
    rec = to_dec(row[4].value)
    if rec is not None and rec == Decimal('0.00'):
        # row data
        row_dict = {
            'fila': r_idx,
            'taladro': row[1].value,
            'corrida': row[0].value,
            'de': to_dec(row[2].value),
            'a': to_dec(row[3].value),
            'rec': rec,
            'rqd': to_dec(row[5].value),
            'lrf': to_dec(row[6].value),
            'frf': str(row[7].value).strip() if row[7].value is not None else '',
            'fn': str(row[8].value).strip() if row[8].value is not None else '',
            'lito1': str(row[9].value).strip() if row[9].value is not None else '',
            'lito2': str(row[10].value).strip() if row[10].value is not None else '',
            'lito3': str(row[11].value).strip() if row[11].value is not None else '',
            'res': str(row[12].value).strip() if row[12].value is not None else '',
            'tipo_est1': str(row[13].value).strip() if row[13].value is not None else '',
            'tipo_est2': str(row[14].value).strip() if row[14].value is not None else '',
            'buz30': str(row[15].value).strip() if row[15].value is not None else '',
            'buz60': str(row[16].value).strip() if row[16].value is not None else '',
            'buz90': str(row[17].value).strip() if row[17].value is not None else '',
            'abertura': str(row[18].value).strip() if row[18].value is not None else '',
            'rugosidad': str(row[19].value).strip() if row[19].value is not None else '',
            'jrc10': str(row[20].value).strip() if row[20].value is not None else '',
            'intemp': str(row[21].value).strip() if row[21].value is not None else '',
            'relleno1': str(row[22].value).strip() if row[22].value is not None else '',
            'relleno2': str(row[23].value).strip() if row[23].value is not None else '',
            'espesor_rell': str(row[24].value).strip() if row[24].value is not None else '',
            'agua': str(row[25].value).strip() if row[25].value is not None else '',
            'geotecnico': str(row[26].value).strip() if row[26].value is not None else '',
            'com': str(row[27].value).strip() if row[27].value is not None else ''
        }
        rows_rec_zero.append(row_dict)

print(f"Total corridas evaluadas: {total_rows}")
print(f"Total corridas con rec_m == 0: {len(rows_rec_zero)} ({len(rows_rec_zero)/total_rows*100:.2f}%)")

# Value distribution per field in rec_m == 0
fields_to_check = ['rqd', 'lrf', 'frf', 'fn', 'lito1', 'res', 'tipo_est1', 'tipo_est2',
                   'buz30', 'buz60', 'buz90', 'abertura', 'rugosidad', 'jrc10',
                   'intemp', 'relleno1', 'relleno2', 'espesor_rell', 'agua']

for f in fields_to_check:
    c = Counter(str(r[f]) for r in rows_rec_zero)
    print(f"\n--- Campo '{f}' cuando rec_m == 0 (Top 8 valores) ---")
    for val, count in c.most_common(8):
        print(f"    '{val}': {count} ({count/len(rows_rec_zero)*100:.1f}%)")

