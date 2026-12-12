with open('Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md', encoding='utf-8') as f:
    text = f.read()

start = text.find('#### `corrida`')
end = text.find('#### `de`')
print(text[start:end])

