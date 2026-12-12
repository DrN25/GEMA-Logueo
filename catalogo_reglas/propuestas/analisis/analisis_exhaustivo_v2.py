# -*- coding: utf-8 -*-
"""
analisis_exhaustivo_v2.py
Script maestro de análisis geomecánico y estadístico para la propuesta v2 (de, a, rec_m).
Implementa:
1. Normalización estricta con Decimal y ROUND_HALF_UP en centímetros enteros.
2. Análisis trifásico de rec_m <= perf (crudo, normalizado, normalizado + 0.02).
3. Exportación de CSV de filas sobrevivientes en rec_m > perf normalizado.
4. Análisis multicriterio de avances cortos (umbrales 0.10, 0.20, 0.30, 0.50 m) con justificaciones geológicas y fin de hoyo.
5. Análisis detallado de rec_m == 0 con parámetros de discontinuidad (frac_nat, abertura, rugosidad, etc.).
6. Impacto de decisiones del usuario (ej. perf <= 1.60m como CRITICA) con exportación de CSV de maniobras de tubo largo.
"""

import os
import openpyxl
import pandas as pd
from decimal import Decimal, ROUND_HALF_UP

ANALISIS_DIR = os.path.abspath(os.path.dirname(__file__))
BASE_DIR = os.path.abspath(os.path.join(ANALISIS_DIR, "..", "..", "..", "..", "Material", "logueo_excels"))
LGG_PATH = os.path.join(BASE_DIR, "LGG_2020-2025_V2.xlsx")
COLLAR_PATH = os.path.join(BASE_DIR, "Collar_ferrob_chalco.xlsx")

def to_decimal(val):
    if val is None or str(val).strip() == "":
        return None
    try:
        # Convertir a float primero para manejar notaciones científicas si las hubiera, luego a str
        f_val = float(val)
        return Decimal(str(f_val))
    except (ValueError, TypeError):
        return None

def quantize_2dec(d):
    if d is None:
        return None
    return d.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

print("Cargando LGG_2020-2025_V2.xlsx...")
wb = openpyxl.load_workbook(LGG_PATH, read_only=True, data_only=True)
ws = wb['BD LGG']

rows = []
# Encabezados en fila 6 (1-indexed)
# Col 1: ID, Col 2: Taladro, Col 3: de, Col 4: a, Col 5: rec_m, Col 6: rqd_m, Col 7: lrf_m
# Col 9: frac_nat, Col 10: lito1, Col 13: resistencia, Col 14: tipo_est1, Col 15: tipo_est2
# Col 16: frac_buz30, Col 17: frac_buz60, Col 18: frac_buz90, Col 19: abertura, Col 20: rugosidad
# Col 21: jrc10, Col 22: intemperismo, Col 23: relleno1, Col 24: relleno2, Col 25: espesor
# Col 26: agua, Col 28: comentarios, Col 29: campana
for idx, r in enumerate(ws.iter_rows(values_only=True)):
    if idx < 6:
        continue
    if len(r) < 5 or (r[1] is None and r[2] is None and r[3] is None):
        continue
    
    rows.append({
        'fila_excel': idx + 1,
        'corrida': r[0],
        'taladro': str(r[1]).strip() if r[1] is not None else '',
        'de_raw': r[2],
        'a_raw': r[3],
        'rec_raw': r[4],
        'rqd_raw': r[5] if len(r) > 5 else None,
        'lrf_raw': r[6] if len(r) > 6 else None,
        'frac_nat_raw': r[8] if len(r) > 8 else None,
        'lito1_raw': r[9] if len(r) > 9 else None,
        'res_raw': r[12] if len(r) > 12 else None,
        'tipo_est1_raw': r[13] if len(r) > 13 else None,
        'tipo_est2_raw': r[14] if len(r) > 14 else None,
        'frac_buz30_raw': r[15] if len(r) > 15 else None,
        'frac_buz60_raw': r[16] if len(r) > 16 else None,
        'frac_buz90_raw': r[17] if len(r) > 17 else None,
        'abertura_raw': r[18] if len(r) > 18 else None,
        'rugosidad_raw': r[19] if len(r) > 19 else None,
        'jrc10_raw': r[20] if len(r) > 20 else None,
        'relleno1_raw': r[22] if len(r) > 22 else None,
        'relleno2_raw': r[23] if len(r) > 23 else None,
        'espesor_raw': r[24] if len(r) > 24 else None,
        'comentarios': str(r[27]).strip() if len(r) > 27 and r[27] is not None else '',
        'campana': str(r[28]).strip() if len(r) > 28 and r[28] is not None else ''
    })
wb.close()

df = pd.DataFrame(rows)
total_filas = len(df)
print(f"Total registros cargados: {total_filas}")

# Cargar Collar para cruce de fin de taladro (EOH)
wb_col = openpyxl.load_workbook(COLLAR_PATH, read_only=True, data_only=True)
ws_col = wb_col.active
collar_eoh = {}
for r in ws_col.iter_rows(values_only=True):
    if r[0] is not None:
        try:
            collar_eoh[str(r[0]).strip()] = float(r[4])
        except (ValueError, TypeError, IndexError):
            pass
wb_col.close()

# Normalización con Decimal
df['de_dec'] = df['de_raw'].apply(to_decimal).apply(quantize_2dec)
df['a_dec'] = df['a_raw'].apply(to_decimal).apply(quantize_2dec)
df['rec_dec'] = df['rec_raw'].apply(to_decimal).apply(quantize_2dec)

# Decimal floats convertidos a centímetros enteros
def to_cm(d):
    return int(d * 100) if d is not None else None

df['de_cm'] = df['de_dec'].apply(to_cm)
df['a_cm'] = df['a_dec'].apply(to_cm)
df['rec_cm'] = df['rec_dec'].apply(to_cm)
df['perf_cm'] = df.apply(lambda r: (r['a_cm'] - r['de_cm']) if r['a_cm'] is not None and r['de_cm'] is not None else None, axis=1)

# Floats crudos para comparación a
df['de_flt'] = pd.to_numeric(df['de_raw'], errors='coerce')
df['a_flt'] = pd.to_numeric(df['a_raw'], errors='coerce')
df['rec_flt'] = pd.to_numeric(df['rec_raw'], errors='coerce')
df['perf_flt'] = df['a_flt'] - df['de_flt']

# Detectar última corrida de cada taladro
df['es_ultima_corrida'] = False
for tal, group in df.groupby('taladro'):
    if not tal:
        continue
    last_idx = group.index[-1]
    df.loc[last_idx, 'es_ultima_corrida'] = True

print(f"Total taladros identificados: {df['taladro'].nunique()}")
print(f"Total corridas finales (fin de hoyo): {df['es_ultima_corrida'].sum()}")

# ==============================================================================
# PARTE 1: TOLERANCIAS Y COMPARACIÓN rec_m <= perf
# ==============================================================================
print("\n=== PARTE 1: COMPARACIÓN rec_m <= perf ===")
# (a) Comparación cruda
# rec_flt > perf_flt
mask_cruda = (df['rec_flt'].notnull()) & (df['perf_flt'].notnull()) & (df['rec_flt'] > df['perf_flt'])
conteo_crudo = mask_cruda.sum()

# (b) Comparación normalizada en cm enteros
# rec_cm > perf_cm
mask_norm = (df['rec_cm'].notnull()) & (df['perf_cm'].notnull()) & (df['rec_cm'] > df['perf_cm'])
conteo_norm = mask_norm.sum()

# (c) Comparación normalizada + 0.02 (cm_rec > cm_perf + 2)
mask_norm_02 = (df['rec_cm'].notnull()) & (df['perf_cm'].notnull()) & (df['rec_cm'] > (df['perf_cm'] + 2))
conteo_norm_02 = mask_norm_02.sum()

print(f"(a) Comparación cruda (float > float): {conteo_crudo} filas")
print(f"(b) Comparación normalizada en cm enteros (rec_cm > perf_cm): {conteo_norm} filas")
print(f"(c) Comparación normalizada + 0.02m (rec_cm > perf_cm + 2cm): {conteo_norm_02} filas")

# Exportar CSV de sobrevivientes en (b)
sobrevivientes_b = df[mask_norm][[
    'fila_excel', 'taladro', 'corrida', 'de_raw', 'a_raw', 'perf_flt', 
    'rec_raw', 'de_cm', 'a_cm', 'perf_cm', 'rec_cm', 'comentarios', 'campana'
]].copy()
sobrevivientes_b['diferencia_cm'] = sobrevivientes_b['rec_cm'] - sobrevivientes_b['perf_cm']
csv_rec_perf_path = os.path.join(ANALISIS_DIR, "filas_rec_mayor_perf_normalizado.csv")
sobrevivientes_b.to_csv(csv_rec_perf_path, index=False, encoding='utf-8-sig')
print(f"Exportado CSV de sobrevivientes en (b): {csv_rec_perf_path} ({len(sobrevivientes_b)} filas)")

for _, r in sobrevivientes_b.iterrows():
    print(f"  Fila {r['fila_excel']} | Taladro {r['taladro']} C{r['corrida']} | De={r['de_raw']} A={r['a_raw']} Perf_cm={r['perf_cm']} Rec_cm={r['rec_cm']} | Dif={r['diferencia_cm']}cm | Com: {r['comentarios']}")

# ==============================================================================
# PARTE 2: REGLA DE AVANCE MUY CORTO (perf < umbral)
# ==============================================================================
print("\n=== PARTE 2: ANÁLISIS DE AVANCES CORTOS ===")

# Criterios de justificación geológica:
# 1. Comentario que mencione fallas, contactos, trituración, cavidades, acuñamientos
keywords_justif = [
    'falla', 'fault', 'contacto', 'rf', 'sz', 'fbx', 'f-10', 'zona de debilidad', 
    'cizalla', 'karst', 'cavern', 'vacio', 'atasc', 'acuñ', 'bloque', 'fractur', 'tritur'
]

def tiene_comentario_justif(com):
    com_low = str(com).lower()
    return any(k in com_low for k in keywords_justif)

# 2. Estructura geológica tipo_est1 o tipo_est2 en estructuras de debilidad/falla
estructuras_falla = ['F', 'F-10', 'RF', 'SZ', 'FBX', 'FZ', 'VN', 'SL']
def tiene_estructura_justif(est1, est2):
    e1 = str(est1).strip().upper()
    e2 = str(est2).strip().upper()
    return (e1 in estructuras_falla) or (e2 in estructuras_falla)

df['justif_comentario'] = df['comentarios'].apply(tiene_comentario_justif)
df['justif_estructura'] = df.apply(lambda r: tiene_estructura_justif(r['tipo_est1_raw'], r['tipo_est2_raw']), axis=1)
df['justif_rec0'] = (df['rec_cm'] == 0)

# Justificación total (excluyendo fin de hoyo)
df['tiene_justif_geologica'] = df['justif_comentario'] | df['justif_estructura'] | df['justif_rec0']

umbrales_m = [0.10, 0.20, 0.30, 0.50]
tabla_umbrales = []

for u in umbrales_m:
    u_cm = int(u * 100)
    # Filtrar maniobras válidas positivas: 0 < perf_cm < u_cm
    mask_u = (df['perf_cm'].notnull()) & (df['perf_cm'] > 0) & (df['perf_cm'] < u_cm)
    sub = df[mask_u]
    n_total = len(sub)
    pct_total = (n_total / total_filas) * 100
    
    n_fin_hoyo = sub['es_ultima_corrida'].sum()
    
    # Intermedias
    sub_inter = sub[~sub['es_ultima_corrida']]
    n_inter = len(sub_inter)
    n_inter_justif = sub_inter['tiene_justif_geologica'].sum()
    n_inter_sin_justif = n_inter - n_inter_justif
    pct_inter_justif = (n_inter_justif / n_inter * 100) if n_inter > 0 else 0
    
    tabla_umbrales.append({
        'umbral_m': u,
        'umbral_cm': u_cm,
        'n_filas': n_total,
        'pct_total': pct_total,
        'n_fin_hoyo': n_fin_hoyo,
        'n_inter': n_inter,
        'n_inter_justif': n_inter_justif,
        'n_inter_sin_justif': n_inter_sin_justif,
        'pct_inter_justif': pct_inter_justif
    })
    
    # Exportar CSV para cada umbral
    csv_u_path = os.path.join(ANALISIS_DIR, f"filas_avance_menor_{int(u*100)}cm.csv")
    sub[[
        'fila_excel', 'taladro', 'corrida', 'de_raw', 'a_raw', 'perf_cm', 'rec_cm',
        'es_ultima_corrida', 'tipo_est1_raw', 'tipo_est2_raw', 'comentarios', 'tiene_justif_geologica'
    ]].to_csv(csv_u_path, index=False, encoding='utf-8-sig')

df_umbrales = pd.DataFrame(tabla_umbrales)
print(df_umbrales.to_string(index=False))

# ==============================================================================
# PARTE 3: ANÁLISIS DE rec_m == 0 CON DISCONTINUIDADES REGISTRADAS
# ==============================================================================
print("\n=== PARTE 3: ANÁLISIS DE rec_m == 0 CON DISCONTINUIDADES ===")

# Filtrar filas donde rec_cm == 0
df_rec0 = df[df['rec_cm'] == 0].copy()
print(f"Total filas con rec_m == 0: {len(df_rec0)}")

# Qué cuenta como registrado:
# En el sistema GEMA:
# - Celdas vacías o con -1 son placeholders de Sin Datos / Vacío / No aplica.
# - Para conteo numérico (frac_nat, buz30, buz60, buz90):
#   - ¿El 0 cuenta como registrado? No, si no hay roca, no se contaron fracturas (0 fracturas). Pero si se ingresó un entero > 0, sí es un registro explícito de planos de fractura.
# - Para abertura, espesor:
#   - Si valor > 0 (y != -1).
# - Para rugosidad, jrc10:
#   - Si valor > 0 (y != -1).
# - Para relleno1, relleno2:
#   - Si texto no vacío y no es '-1' ni 'S/D'. ¿Qué pasa con 'LIMPIO'? 'LIMPIO' significa discontinuidad limpia sin relleno mineral. Si no hay testigo, ¿puede haber discontinuidad limpia?
# Analicemos caso por caso en las 37 filas:

def eval_discontinuidades_rec0(r):
    res = {}
    
    # frac_nat
    fn = r['frac_nat_raw']
    res['frac_nat_val'] = fn
    res['frac_nat_reg'] = (fn is not None and str(fn).strip() not in ['', '-1', '0'])
    res['frac_nat_es_cero'] = (str(fn).strip() == '0')
    res['frac_nat_es_neg1'] = (str(fn).strip() == '-1')
    
    # buz30, 60, 90
    b30 = r['frac_buz30_raw']
    b60 = r['frac_buz60_raw']
    b90 = r['frac_buz90_raw']
    res['buz_reg'] = any(b is not None and str(b).strip() not in ['', '-1', '0'] for b in [b30, b60, b90])
    
    # abertura
    ab = r['abertura_raw']
    res['abertura_val'] = ab
    res['abertura_reg'] = (ab is not None and str(ab).strip() not in ['', '-1', '0'])
    
    # rugosidad
    rug = r['rugosidad_raw']
    res['rugosidad_val'] = rug
    res['rugosidad_reg'] = (rug is not None and str(rug).strip() not in ['', '-1'])
    
    # jrc10
    jrc = r['jrc10_raw']
    res['jrc10_val'] = jrc
    res['jrc10_reg'] = (jrc is not None and str(jrc).strip() not in ['', '-1'])
    
    # relleno1, relleno2
    rel1 = r['relleno1_raw']
    rel2 = r['relleno2_raw']
    res['relleno1_val'] = rel1
    res['relleno2_val'] = rel2
    res['relleno_reg'] = any(rel is not None and str(rel).strip() not in ['', '-1', 'S/D'] for rel in [rel1, rel2])
    
    # espesor
    esp = r['espesor_raw']
    res['espesor_val'] = esp
    res['espesor_reg'] = (esp is not None and str(esp).strip() not in ['', '-1', '0'])
    
    # total registrado estricto (>0 o texto descriptivo)
    res['cualquier_discontinuidad_estricta'] = (
        res['frac_nat_reg'] or res['buz_reg'] or res['abertura_reg'] or 
        res['rugosidad_reg'] or res['jrc10_reg'] or res['relleno_reg'] or res['espesor_reg']
    )
    
    # total incluyendo si pusieron '0' explícito en lugar de -1
    res['cualquier_parametro_distinto_de_neg1'] = any(
        x is not None and str(x).strip() != '-1' and str(x).strip() != ''
        for x in [fn, b30, b60, b90, ab, rug, jrc, rel1, rel2, esp]
    )
    
    return pd.Series(res)

disc_analysis = df_rec0.apply(eval_discontinuidades_rec0, axis=1)
df_rec0_full = pd.concat([df_rec0, disc_analysis], axis=1)

print("\n--- Conteo de campos poblados en filas con rec_m == 0 (Total filas=37) ---")
print(f"  frac_nat > 0: {df_rec0_full['frac_nat_reg'].sum()}")
print(f"  frac_nat == 0: {df_rec0_full['frac_nat_es_cero'].sum()}")
print(f"  frac_nat == -1 o vacío: {df_rec0_full['frac_nat_es_neg1'].sum() + df_rec0_full['frac_nat_raw'].isnull().sum()}")
print(f"  buz30/60/90 > 0: {df_rec0_full['buz_reg'].sum()}")
print(f"  abertura > 0 (distinto de -1 y 0): {df_rec0_full['abertura_reg'].sum()}")
print(f"  rugosidad registrada (distinto de -1): {df_rec0_full['rugosidad_reg'].sum()}")
print(f"  jrc10 registrado (distinto de -1): {df_rec0_full['jrc10_reg'].sum()}")
print(f"  relleno1/2 registrado (distinto de -1 y S/D): {df_rec0_full['relleno_reg'].sum()}")
print(f"  espesor > 0 (distinto de -1 y 0): {df_rec0_full['espesor_reg'].sum()}")
print(f"  TOTAL filas con AL MENOS UN parámetro estricto (>0 o código de junta): {df_rec0_full['cualquier_discontinuidad_estricta'].sum()}")
print(f"  TOTAL filas con parámetros distintos de -1 (incluyendo ceros): {df_rec0_full['cualquier_parametro_distinto_de_neg1'].sum()}")

# Exportar CSV de detalle de rec == 0
csv_rec0_path = os.path.join(ANALISIS_DIR, "filas_rec0_discontinuidades_detalle.csv")
df_rec0_full[[
    'fila_excel', 'taladro', 'corrida', 'de_raw', 'a_raw', 'perf_cm', 'rec_cm',
    'frac_nat_raw', 'abertura_raw', 'rugosidad_raw', 'jrc10_raw', 'relleno1_raw', 'espesor_raw',
    'comentarios', 'cualquier_discontinuidad_estricta'
]].to_csv(csv_rec0_path, index=False, encoding='utf-8-sig')
print(f"Exportado CSV de detalle rec == 0: {csv_rec0_path}")

# ==============================================================================
# PARTE 4: OBSERVACIONES SOBRE DECISIONES DEL USUARIO (perf <= 1.60m)
# ==============================================================================
print("\n=== PARTE 4: OBSERVACIONES SOBRE DECISIÓN a.CRU.2 (perf <= 1.60m) ===")
# Si perf <= 1.60m es CRITICA, bloquea cualquier fila con perf > 1.60m
mask_bloqueadas_160 = df['perf_cm'] > 160
n_bloqueadas_160 = mask_bloqueadas_160.sum()
print(f"Filas con perf > 1.60m que serían bloqueadas como CRÍTICA: {n_bloqueadas_160}")

df_tubo_largo = df[mask_bloqueadas_160][[
    'fila_excel', 'taladro', 'corrida', 'de_raw', 'a_raw', 'perf_cm', 'rec_cm',
    'lito1_raw', 'res_raw', 'comentarios', 'campana'
]].copy()
df_tubo_largo['perf_m'] = df_tubo_largo['perf_cm'] / 100

csv_tubo_largo_path = os.path.join(ANALISIS_DIR, "filas_afectadas_perf_gt_160cm.csv")
df_tubo_largo.to_csv(csv_tubo_largo_path, index=False, encoding='utf-8-sig')
print(f"Exportado CSV de filas afectadas por perf > 1.60m: {csv_tubo_largo_path}")

for _, r in df_tubo_largo.iterrows():
    print(f"  Fila {r['fila_excel']} | Taladro {r['taladro']} C{r['corrida']} | De={r['de_raw']} A={r['a_raw']} Perf={r['perf_m']}m Rec_cm={r['rec_cm']} | Lito={r['lito1_raw']} Res={r['res_raw']} | Com: {r['comentarios']}")

print("\nAnálisis completado exitosamente.")

