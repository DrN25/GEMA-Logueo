with open(r'Logueo\GEMA-Logueo\frontend\src\utils\catalogData.ts', encoding='utf-8') as f:
    text = f.read()

# Let's inspect LITHOLOGY_CATALOG
import re
lito_start = text.find('export const LITHOLOGY_CATALOG')
lito_end = text.find('};', lito_start)
lito_block = text[lito_start:lito_end]
litos = re.findall(r'^\s*([A-Za-z0-9_]+):\s*\{([^}]+)\}', lito_block, re.MULTILINE)
print(f"LITHOLOGY_CATALOG: {len(litos)} códigos")
for k, v in litos:
    name_m = re.search(r'name:\s*"([^"]+)"', v)
    name = name_m.group(1) if name_m else ""
    print(f"  {k}: {name}")

# STRENGTH_CATALOG
s_start = text.find('export const STRENGTH_CATALOG')
s_end = text.find('};', s_start)
s_block = text[s_start:s_end]
strengths = re.findall(r'^\s*([A-Za-z0-9_]+):\s*\{([^}]+)\}', s_block, re.MULTILINE)
print(f"\nSTRENGTH_CATALOG: {len(strengths)} códigos")
for k, v in strengths:
    desc_m = re.search(r'desc:\s*"([^"]+)"', v)
    desc = desc_m.group(1) if desc_m else ""
    print(f"  {k}: {desc}")

# RELLENO_CATALOG
r_start = text.find('export const RELLENO_CATALOG')
r_end = text.find('};', r_start)
r_block = text[r_start:r_end]
rellenos = re.findall(r'^\s*([A-Za-z0-9_]+):\s*\{([^}]+)\}', r_block, re.MULTILINE)
print(f"\nRELLENO_CATALOG: {len(rellenos)} códigos")
for k, v in rellenos:
    name_m = re.search(r'name:\s*"([^"]+)"', v)
    name = name_m.group(1) if name_m else ""
    clase_m = re.search(r'clase:\s*([0-9]+)', v)
    clase = clase_m.group(1) if clase_m else ""
    tipo_m = re.search(r'tipo:\s*"([^"]+)"', v)
    tipo = tipo_m.group(1) if tipo_m else ""
    print(f"  {k}: {name} (Clase {clase}, Tipo {tipo})")

# GROUNDWATER_CATALOG
gw_start = text.find('export const GROUNDWATER_CATALOG')
gw_end = text.find('};', gw_start)
gw_block = text[gw_start:gw_end]
gws = re.findall(r'^\s*([A-Za-z0-9_]+):\s*\{([^}]+)\}', gw_block, re.MULTILINE)
print(f"\nGROUNDWATER_CATALOG: {len(gws)} códigos")
for k, v in gws:
    desc_m = re.search(r'desc:\s*"([^"]+)"', v)
    desc = desc_m.group(1) if desc_m else ""
    print(f"  {k}: {desc}")

