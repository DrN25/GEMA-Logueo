with open('Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md', encoding='utf-8') as f:
    text = f.read()

start = text.find('#### `lrf_m`')
end = text.find('#### `rqd_pct`')
print(text[start:end])

