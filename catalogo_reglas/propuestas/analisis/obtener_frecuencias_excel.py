import openpyxl
from decimal import Decimal, ROUND_HALF_UP
from collections import Counter

# Load Excel
wb = openpyxl.load_workbook(r'c:\Users\DrN\UNSA\TRABAJO\GEMA\Logueo\Material\logueo_excels\LGG_2020-2025_V2.xlsx', read_only=True, data_only=True)
ws = wb['BD LGG']

def to_dec(val):
    if val is None or str(val).strip() == '':
        return None
    try:
        return Decimal(str(val).strip()).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    except:
        return None

total_rows = 0
rec_zero_rows = 0

counters_total = {
    'lito1': Counter(),
    'lito2': Counter(),
    'lito3': Counter(),
    'res': Counter(),
    'tipo_est1': Counter(),
    'tipo_est2': Counter(),
    'intemp': Counter(),
    'relleno1': Counter(),
    'relleno2': Counter(),
    'agua': Counter()
}

counters_rec0 = {
    'lito1': Counter(),
    'lito2': Counter(),
    'lito3': Counter(),
    'res': Counter(),
    'tipo_est1': Counter(),
    'tipo_est2': Counter(),
    'intemp': Counter(),
    'relleno1': Counter(),
    'relleno2': Counter(),
    'agua': Counter()
}

for row in ws.iter_rows(min_row=7):
    total_rows += 1
    rec = to_dec(row[4].value)
    is_rec0 = (rec is not None and rec == Decimal('0.00'))
    if is_rec0:
        rec_zero_rows += 1
        
    vals = {
        'lito1': str(row[9].value).strip() if row[9].value is not None else '',
        'lito2': str(row[10].value).strip() if row[10].value is not None else '',
        'lito3': str(row[11].value).strip() if row[11].value is not None else '',
        'res': str(row[12].value).strip() if row[12].value is not None else '',
        'tipo_est1': str(row[13].value).strip() if row[13].value is not None else '',
        'tipo_est2': str(row[14].value).strip() if row[14].value is not None else '',
        'intemp': str(row[21].value).strip() if row[21].value is not None else '',
        'relleno1': str(row[22].value).strip() if row[22].value is not None else '',
        'relleno2': str(row[23].value).strip() if row[23].value is not None else '',
        'agua': str(row[25].value).strip() if row[25].value is not None else ''
    }
    
    for k, v in vals.items():
        counters_total[k][v] += 1
        if is_rec0:
            counters_rec0[k][v] += 1

print(f"Total filas: {total_rows}")
print(f"Total rec_m == 0: {rec_zero_rows}")

import json
summary = {}
for k in counters_total:
    summary[k] = {
        'total_unique': len(counters_total[k]),
        'top_total': counters_total[k].most_common(25),
        'rec0': counters_rec0[k].most_common(25)
    }

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\frecuencias_catalogos.json', 'w', encoding='utf-8') as f:
    json.dump(summary, f, indent=2, ensure_ascii=False)

print("Resumen de frecuencias guardado en frecuencias_catalogos.json")

