with open(r'Logueo\GEMA-Logueo\frontend\src\components\common\CatalogsModal.tsx', encoding='utf-8') as f:
    text = f.read()

# Let's inspect sections: struct_estructuras, struct_weathering, struct_relleno, rmr_resistencia, rmr_agua, struct_rugosidad
sections = ['struct_estructuras', 'struct_weathering', 'struct_relleno', 'rmr_resistencia', 'rmr_agua', 'struct_rugosidad', 'struct_forma']

for s in sections:
    pos = text.find(f"activeTab === '{s}'")
    if pos != -1:
        print(f"\n==================== TAB: {s} ====================")
        snippet = text[pos:pos+2500]
        # print first 1500 chars
        print(snippet[:1500])

