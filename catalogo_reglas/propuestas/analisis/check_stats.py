import json

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\frecuencias_catalogos.json', encoding='utf-8') as f:
    data = json.load(f)

def get_stats(field):
    tot_map = {str(k).strip().upper(): v for k, v in data[field]['top_total']}
    rec0_map = {str(k).strip().upper(): v for k, v in data[field]['rec0']}
    return tot_map, rec0_map

# Test for each catalog
for cat_name, field in [('Litología', 'lito1'), ('Estructuras', 'tipo_est1'), ('Resistencia', 'res'), ('Meteorización', 'intemp'), ('Rellenos', 'relleno1'), ('Agua', 'agua')]:
    tot, rec0 = get_stats(field)
    print(f"\n=== {cat_name} ===")
    for k in tot:
        print(f"  {k}: total={tot[k]}, rec0={rec0.get(k, 0)}")

