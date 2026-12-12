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

for r_idx, row in enumerate(ws.iter_rows(min_row=7), start=7):
    rec = to_dec(row[4].value)
    if rec is not None and rec == Decimal('0.00'):
        taladro = row[1].value
        corrida = row[0].value
        de = to_dec(row[2].value)
        a = to_dec(row[3].value)
        rqd = to_dec(row[5].value)
        lrf = to_dec(row[6].value)
        fn = str(row[8].value).strip()
        lito = str(row[9].value).strip()
        res = str(row[12].value).strip()
        est = str(row[13].value).strip()
        abert = str(row[18].value).strip()
        rug = str(row[19].value).strip()
        jrc = str(row[20].value).strip()
        met = str(row[21].value).strip()
        rel = str(row[22].value).strip()
        esp = str(row[24].value).strip()
        com = str(row[27].value).strip() if row[27].value is not None else ''
        
        print(f"Fila {r_idx} | {taladro} C{corrida} | De={de} A={a} (Perf={a-de}) | Rec={rec} RQD={rqd} LRF={lrf} FN={fn} | Lito={lito} Res={res} Est={est} Met={met} | Ab={abert} Rug={rug} JRC={jrc} Rel={rel} Esp={esp} | Com: {com[:70]}")

