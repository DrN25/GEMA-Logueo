# -*- coding: utf-8 -*-
import pandas as pd
import os

csv_path = os.path.join(os.path.dirname(__file__), "filas_rec0_discontinuidades_detalle.csv")
df = pd.read_csv(csv_path)

def is_positive(val):
    try:
        return float(val) > 0
    except:
        return False

def is_valid_text(val):
    s = str(val).strip().upper()
    return s not in ['', '-1', '-1.0', 'S/D', 'NAN', 'NONE']

has_any = (
    df['abertura_raw'].apply(is_positive) |
    df['rugosidad_raw'].apply(is_positive) |
    df['jrc10_raw'].apply(is_positive) |
    df['espesor_raw'].apply(is_positive) |
    df['relleno1_raw'].apply(is_valid_text)
)

sub = df[has_any]
print(f"Total filas con discontinuidades pobladas: {len(sub)}")
for _, r in sub.iterrows():
    print(f"Fila {r['fila_excel']} | Taladro {r['taladro']} C{r['corrida']} | De={r['de_raw']} A={r['a_raw']} | Ab={r['abertura_raw']} Rug={r['rugosidad_raw']} JRC={r['jrc10_raw']} Rel={r['relleno1_raw']} Esp={r['espesor_raw']} | Com: {r['comentarios']}")

