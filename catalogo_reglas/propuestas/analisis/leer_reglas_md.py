with open(r'Logueo\GEMA-Logueo\Reglas.md', encoding='utf-8') as f:
    text = f.read()

print("Reglas.md length:", len(text))
print("First 2000 chars of Reglas.md:")
print(text[:2000])

