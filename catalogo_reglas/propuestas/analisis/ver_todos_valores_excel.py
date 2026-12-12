import json

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\frecuencias_catalogos.json', encoding='utf-8') as f:
    freqs = json.load(f)

# Let's inspect all unique values in Excel for each field
for k, data in freqs.items():
    print(f"\nCampo {k} - Todos los valores únicos en Excel ({len(data['top_total'])}):")
    for val, count in data['top_total']:
        print(f"  '{val}': {count}")

