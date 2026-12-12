import json

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\frecuencias_catalogos.json', encoding='utf-8') as f:
    data = json.load(f)

# Total rows
total_rows = 25964
total_rec0 = 37

def get_count(field, code):
    total = 0
    rec0 = 0
    # Search in top_total
    for c, cnt in data[field]['top_total']:
        if str(c).strip().upper() == str(code).strip().upper():
            total += cnt
    for c, cnt in data[field]['rec0']:
        if str(c).strip().upper() == str(code).strip().upper():
            rec0 += cnt
    return total, rec0

print("Counts loaded successfully.")

