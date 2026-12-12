import openpyxl
import csv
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

rows_ovd = []
rows_cwc_rs = []
rows_lrf_rec_rqd = []
rows_masiva_rqd0 = []

for r_idx, row in enumerate(ws.iter_rows(min_row=7), start=7):
    taladro = row[1].value
    corrida = row[0].value
    de = to_dec(row[2].value)
    a = to_dec(row[3].value)
    rec = to_dec(row[4].value)
    rqd = to_dec(row[5].value)
    lrf = to_dec(row[6].value)
    fn = to_dec(row[8].value)
    lito1 = str(row[9].value).strip().upper() if row[9].value is not None else ''
    res = str(row[12].value).strip() if row[12].value is not None else ''
    w = str(row[21].value).strip().upper() if row[21].value is not None else ''
    com = str(row[27].value).strip() if row[27].value is not None else ''

    perf = (a - de) if (a is not None and de is not None) else None

    # Candidata 1: RQD en OVD
    if lito1 == 'OVD' and rqd is not None and rqd > Decimal('0.00'):
        rows_ovd.append([r_idx, taladro, corrida, de, a, perf, rec, rqd, lrf, lito1, res, w, com])

    # Candidata 2: RQD en CWC o RS
    if w in ['CWC', 'RS'] and rqd is not None and rqd > Decimal('0.00'):
        rows_cwc_rs.append([r_idx, taladro, corrida, de, a, perf, rec, rqd, lrf, lito1, res, w, com])

    # Candidata 3: LRF == rec y RQD > 0 (con rec >= 0.20)
    if lrf is not None and rec is not None and lrf == rec and rec >= Decimal('0.20') and rqd is not None and rqd > Decimal('0.00'):
        rows_lrf_rec_rqd.append([r_idx, taladro, corrida, de, a, perf, rec, rqd, lrf, lito1, res, w, com])

    # Candidata 4: Roca masiva fn=0, rec>=0.50, rqd=0, lrf=0
    if lito1 != 'OVD' and fn is not None and fn == Decimal('0.00') and rec is not None and rec >= Decimal('0.50') and rqd is not None and rqd == Decimal('0.00') and (lrf is None or lrf == Decimal('0.00')):
        rows_masiva_rqd0.append([r_idx, taladro, corrida, de, a, perf, rec, rqd, lrf, fn, lito1, res, w, com])

headers_base = ['fila_excel', 'taladro', 'corrida', 'de', 'a', 'perf', 'rec_m', 'rqd_m', 'lrf_m', 'lito1', 'resistencia', 'grado_intemp', 'comentarios']

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\filas_rqd_en_ovd.csv', 'w', newline='', encoding='utf-8') as f:
    writer = csv.writer(f)
    writer.writerow(headers_base)
    writer.writerows(rows_ovd)

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\filas_rqd_en_cwc_rs.csv', 'w', newline='', encoding='utf-8') as f:
    writer = csv.writer(f)
    writer.writerow(headers_base)
    writer.writerows(rows_cwc_rs)

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\filas_lrf_igual_rec_rqd_pos.csv', 'w', newline='', encoding='utf-8') as f:
    writer = csv.writer(f)
    writer.writerow(headers_base)
    writer.writerows(rows_lrf_rec_rqd)

headers_masiva = ['fila_excel', 'taladro', 'corrida', 'de', 'a', 'perf', 'rec_m', 'rqd_m', 'lrf_m', 'frac_nat', 'lito1', 'resistencia', 'grado_intemp', 'comentarios']
with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\filas_roca_masiva_rqd0.csv', 'w', newline='', encoding='utf-8') as f:
    writer = csv.writer(f)
    writer.writerow(headers_masiva)
    writer.writerows(rows_masiva_rqd0)

print(f"Exportados CSVs:")
print(f"  filas_rqd_en_ovd.csv: {len(rows_ovd)} filas")
print(f"  filas_rqd_en_cwc_rs.csv: {len(rows_cwc_rs)} filas")
print(f"  filas_lrf_igual_rec_rqd_pos.csv: {len(rows_lrf_rec_rqd)} filas")
print(f"  filas_roca_masiva_rqd0.csv: {len(rows_masiva_rqd0)} filas")

