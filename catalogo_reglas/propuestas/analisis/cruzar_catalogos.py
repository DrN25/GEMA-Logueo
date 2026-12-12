import json

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\frecuencias_catalogos.json', encoding='utf-8') as f:
    excel_freq = json.load(f)

# Let's read catalogData.ts
with open(r'Logueo\GEMA-Logueo\frontend\src\utils\catalogData.ts', encoding='utf-8') as f:
    cat_ts = f.read()

print("--- ANALISIS DE CATALOGOS VS EXCEL ---")
for k in ['lito1', 'res', 'tipo_est1', 'intemp', 'relleno1', 'agua']:
    print(f"\n==================== CAMPO: {k} ====================")
    print(f"Total valores unicos en Excel: {excel_freq[k]['total_unique']}")
    print("Top 15 en Excel:")
    for code, count in excel_freq[k]['top_total'][:15]:
        print(f"  '{code}': {count} filas")
    print("En rec_m == 0:")
    for code, count in excel_freq[k]['rec0']:
        print(f"  '{code}': {count} filas")

