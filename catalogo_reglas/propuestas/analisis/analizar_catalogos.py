import re

with open(r'Logueo\GEMA-Logueo\frontend\src\components\common\CatalogsModal.tsx', encoding='utf-8') as f:
    text = f.read()

# Find tabs or sections
matches = re.findall(r'id:\s*[\'"](\w+)[\'"],\s*label:\s*[\'"]([^\'"]+)[\'"]', text)
print("Tabs en CatalogsModal:", matches)

# Find any static data arrays
consts = re.findall(r'const\s+([A-Z0-9_]+)\s*=', text)
print("Constantes en CatalogsModal:", consts)

