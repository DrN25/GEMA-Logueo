import openpyxl

wb = openpyxl.load_workbook(r'c:\Users\DrN\UNSA\TRABAJO\GEMA\Logueo\Material\logueo_excels\LGG_2020-2025_V2.xlsx', read_only=True, data_only=True)
ws = wb['BD LGG']
for r_idx, row in enumerate(ws.iter_rows(min_row=6, max_row=8), start=6):
    vals = [(c_idx, c.value) for c_idx, c in enumerate(row) if c.value is not None]
    print(f"Fila {r_idx}: {vals}")
