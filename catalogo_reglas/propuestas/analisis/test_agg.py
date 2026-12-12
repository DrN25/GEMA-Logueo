import json

with open(r'Logueo\GEMA-Logueo\catalogo_reglas\propuestas\analisis\frecuencias_catalogos.json', encoding='utf-8') as f:
    data = json.load(f)

def get_aggregated_stats(field):
    tot_map = {}
    rec0_map = {}
    for c, cnt in data[field]['top_total']:
        key = str(c).strip().upper()
        tot_map[key] = tot_map.get(key, 0) + cnt
    for c, cnt in data[field]['rec0']:
        key = str(c).strip().upper()
        rec0_map[key] = rec0_map.get(key, 0) + cnt
    return tot_map, rec0_map

print("=== RELLENOS AGREGADOS ===")
tot, rec0 = get_aggregated_stats('relleno1')
for k in sorted(tot.keys(), key=lambda x: -tot[x]):
    print(f"  {k}: total={tot[k]}, rec0={rec0.get(k, 0)}")

