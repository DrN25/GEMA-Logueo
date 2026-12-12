import re

with open(r'Logueo\GEMA-Logueo\frontend\src\utils\catalogData.ts', encoding='utf-8') as f:
    ts_code = f.read()

# 1. LITHOLOGY_CATALOG
lito_cat_match = re.search(r'export const LITHOLOGY_CATALOG: Record<string, LithologyItem> = \{([^}]+)\};', ts_code, re.DOTALL)
lito_dict = {}
if lito_cat_match:
    lines = lito_cat_match.group(1).splitlines()
    for l in lines:
        m = re.search(r'^\s*([A-Za-z0-9_]+):\s*\{\s*name:\s*"([^"]+)"', l)
        if m:
            lito_dict[m.group(1)] = m.group(2)

# LITO1_OPTIONS, LITO2_OPTIONS, LITO3_OPTIONS
def get_array(name):
    m = re.search(rf'export const {name}\s*=\s*\[([^\]]+)\];', ts_code)
    if m:
        items = [x.strip().strip("'\"") for x in m.group(1).split(',')]
        return [x for x in items if x]
    return []

lito1_opts = get_array('LITO1_OPTIONS')
lito2_opts = get_array('LITO2_OPTIONS')
lito3_opts = get_array('LITO3_OPTIONS')

# STRUCTURE_CATALOG
struct_match = re.search(r'export const STRUCTURE_CATALOG: Record<string, string> = \{([^}]+)\};', ts_code, re.DOTALL)
struct_dict = {}
if struct_match:
    lines = struct_match.group(1).splitlines()
    for l in lines:
        m = re.search(r'^\s*["\']?([A-Za-z0-9_+\-]+)["\']?:\s*"([^"]+)"', l)
        if m:
            struct_dict[m.group(1)] = m.group(2)

# STRENGTH_CATALOG
strength_match = re.search(r'export const STRENGTH_CATALOG: Record<string, StrengthItem> = \{([^}]+)\};', ts_code, re.DOTALL)
strength_dict = {}
if strength_match:
    lines = strength_match.group(1).splitlines()
    for l in lines:
        m = re.search(r'^\s*([A-Za-z0-9_]+):\s*\{\s*desc:\s*"([^"]+)"', l)
        if m:
            strength_dict[m.group(1)] = m.group(2)

# RELLENO_CATALOG
relleno_match = re.search(r'export const RELLENO_CATALOG: Record<string, RellenoItem> = \{([^}]+)\};', ts_code, re.DOTALL)
relleno_dict = {}
if relleno_match:
    lines = relleno_match.group(1).splitlines()
    for l in lines:
        m = re.search(r'^\s*([A-Za-z0-9_]+):\s*\{\s*name:\s*"([^"]+)"', l)
        if m:
            relleno_dict[m.group(1)] = m.group(2)

# GROUNDWATER_CATALOG
gw_match = re.search(r'export const GROUNDWATER_CATALOG: Record<string, GroundwaterItem> = \{([^}]+)\};', ts_code, re.DOTALL)
gw_dict = {}
if gw_match:
    lines = gw_match.group(1).splitlines()
    for l in lines:
        m = re.search(r'^\s*([A-Za-z0-9_]+):\s*\{\s*desc:\s*"([^"]+)"', l)
        if m:
            gw_dict[m.group(1)] = m.group(2)

# INTEMPERISMO_OPTIONS
intemp_opts = get_array('INTEMPERISMO_OPTIONS')

print(f"LITHOLOGY_CATALOG ({len(lito_dict)} codigos):")
for k, v in lito_dict.items():
    print(f"  {k}: {v}")

print(f"\nLITO1_OPTIONS ({len(lito1_opts)}): {lito1_opts}")
print(f"LITO2_OPTIONS ({len(lito2_opts)}): {lito2_opts}")
print(f"LITO3_OPTIONS ({len(lito3_opts)}): {lito3_opts}")

print(f"\nSTRUCTURE_CATALOG ({len(struct_dict)} codigos):")
for k, v in struct_dict.items():
    print(f"  {k}: {v}")

print(f"\nSTRENGTH_CATALOG ({len(strength_dict)} codigos):")
for k, v in strength_dict.items():
    print(f"  {k}: {v}")

print(f"\nRELLENO_CATALOG ({len(relleno_dict)} codigos):")
for k, v in relleno_dict.items():
    print(f"  {k}: {v}")

print(f"\nGROUNDWATER_CATALOG ({len(gw_dict)} codigos):")
for k, v in gw_dict.items():
    print(f"  {k}: {v}")

print(f"\nINTEMPERISMO_OPTIONS ({len(intemp_opts)} codigos): {intemp_opts}")

