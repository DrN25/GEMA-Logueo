# LG EST — Especificación funcional y casos de prueba

**Alcance:** `taladro`, `de`, `a`, `profundidad`, `lito1`, `lito2`, `lito3`, `tipo_estructura`, `alfa`, `beta`, `dip`, `azimuth`, `forma`, `rugosidad`, `jrc10`, `abertura`, `weathering`, `espesor`, `relleno1`, `relleno2`, `dureza_pared`, `agua`, `geotecnico`, `comentario` y `campana` (según columnas de `LGG_2020-2025_V2.xlsx`, hoja `BD LG EST. (2)`, más cruces propuestos en §26).  
**Versión:** homologación con LGG v4 · 29/11/2026.

## 0. Convenciones generales

### 0.1. Evaluación de reglas

Cada regla QAQC produce uno de tres resultados:

- **`VALIDO`:** puede evaluarse y no detecta incumplimiento.
- **`ERROR`:** puede evaluarse y detecta incumplimiento.
- **`INDETERMINADO`:** no puede evaluarse porque alguna dependencia necesaria está vacía, vale `-1` (`SIN INFORMACIÓN`) o es inválida.

Solo `ERROR` emite una incidencia. Sus severidades son `VACIO`, `ADVERTENCIA` y `ALERTA`. En **UI + Front**, `VACIO` y `ALERTA` impiden guardar, mientras que `ADVERTENCIA` no bloquea. **Back no guarda ni bloquea operaciones:** registra las incidencias de la revisión Excel con su severidad.

Cada regla utiliza solo sus dependencias. Las validaciones que comprueban expresamente ausencia o `-1` pueden evaluar esos valores. Las restricciones de la UI no son incidencias QAQC.

### 0.2. Valores sin información, formato de referencia y dependencias LGG

`-1` significa **SIN INFORMACIÓN**; no equivale a `0` ni a una celda vacía. Su admisión y la obligatoriedad se indican en cada campo.

- Una celda con solo espacios equivale a **vacía**. La obligatoriedad aplica incluso en cobertura (`OVD`, `QT`) o `tipo_estructura = SE`.
- **Campos de ingreso:** si admiten `-1`, este es un valor válido por sí mismo (salvo advertencia explícita de dato faltante).
- Una regla numérica o de cruce que necesita un dato vacío, `-1` o inválido devuelve `INDETERMINADO`, sin sustituirlo por cero ni asumir valores por defecto.
- **Formato oficial y columnas derivadas:** se toman exactamente las `25` columnas de datos de `BD LG EST. (2)` en `LGG_2020-2025_V2.xlsx`. En UI, la columna visual `corrida` muestra el número correlativo heredado de LGG en solo lectura; no forman parte de este catálogo `corrida_avance` ni `proyecto`.
- **Prohibición de respaldo (*fallback*) por profundidad en cruces con LGG:** si el tramo `(de, a)` no coincide exactamente con una corrida válida de LGG del mismo `taladro`, los cruces con atributos de LGG (`lito1..3`, `dureza_pared × resistencia`, `campana`) resultan **`INDETERMINADO`** y no se evalúan contra otra corrida que contenga la `profundidad`.

### 0.3. Capas y origen de los datos

| Capa | Función |
|---|---|
| **UI** | Edición, importación Excel y autocompletado desde LGG en pantalla. |
| **Front (Motor QAQC)** | Validación de filas estructurales en el flujo que permite guardar. |
| **Back (Revisión Excel)** | Revisión de valores importados y reporte de incidencias; no guarda datos ni los modifica. |
| **BD** | Almacenamiento (`dbo.LogueoEstructural`); no se incluyen TC de BD. |

Cuando una regla existe en Front y Back, ambos utilizan la misma condición y severidad. Pueden existir reglas exclusivas de una capa, identificadas en el catálogo. En los TC, Front/Back pueden evaluarse directamente aunque la UI rechace una entrada. «Sí (campo)» indica aprobación local; no garantiza ausencia de incidencias en otros campos.

**Precisión UI y carga Excel:** al confirmar edición manual, los campos decimales redondean al número de decimales definido (mitades hacia arriba) y rechazan negativos no admitidos antes del redondeo y excesos de enteros después de redondear. Front valida el valor confirmado; Back revisa el valor original del Excel sin redondearlo. Al importar Excel, la UI conserva códigos inválidos, vacíos y `-1` tal cual, sin sustituirlos por valores por defecto (`JN`, `R4`, `CDC`, `cwf`, `4`, `0`, `10` o `-1`).

| Origen | Definición |
|---|---|
| **Ingreso manual** | El usuario introduce o modifica el dato. |
| **Autocompletado UI** | La interfaz asigna el valor desde LGG o cabecera al ingresar `profundidad`, manteniendo editables o heredables según el campo. |

### 0.4. Formato de descripciones de reglas

Las descripciones del catálogo usan formato Gherkin simplificado en español:
- **`Dado:`** contexto o dependencias válidas necesarias para evaluar (se omite si aplica siempre).
- **`Cuando:`** condición o evento que dispara la regla (se omite en requisitos incondicionales).
- **`Entonces:`** exigencia obligatoria o acción exacta del sistema.
- La línea final en cursiva indica cuándo la evaluación devuelve `INDETERMINADO`.

---
## 1. `taladro` — Identificador de Sondaje

- **Columna BD:** `dbo.LogueoEstructural.SondajeID` (`INT`, `NOT NULL`, FK a `dbo.Sondajes`)
- **Tipo:** texto identificador · **Origen:** contexto activo / Excel · **Obligatorio:** sí · **Admite `-1`:** no
- **Normalización:** antes de comparar o validar, recortar espacios externos y comparar sin distinguir mayúsculas ni minúsculas.

### 1.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `taladro.OBL.1` / `taladro.OBL.2` | Taladro vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `taladro` |
| `taladro.LIM.1` | UI Taladro: contexto activo y carga Excel | **Cuando:** edita en grilla<br>**Entonces:** asigna el taladro activo en solo lectura.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el identificador recortado sin rellenar vacíos ni `-1`. | UI | — | — |
| `taladro.CRU.1` / `taladro.CRU.2` | Taladro sin corridas en LGG | **Dado:** `taladro` no vacío ni `-1`<br>**Cuando:** no existe ninguna corrida declarada en LGG para ese taladro<br>**Entonces:** emite alerta en `taladro`.<br>*Faltante o `-1` en `taladro` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `taladro` |

### 1.2. Casos de prueba

**Contexto base `BTal`:** existe taladro `DDGT-CBIS26-001` en LGG con corridas `[0.00, 1.50)` y `[1.50, 3.00)`; fila estructural en `de=0.00, a=1.50, profundidad=0.80` con atributos geotécnicos válidos (`lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`). Cada caso modifica solo lo indicado.

| ID | Caso | `taladro` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.taladro.001` | Campo obligatorio vacío | `(vacío)` | `BTal` (Excel) | Conserva vacío | `taladro.OBL.1` · VACIO (`de`, `profundidad` = `INDETERMINADO`) | `taladro.OBL.2` · VACIO | **No** |
| `TC.taladro.002` | Solo espacios equivale a vacío | `"   "` | `BTal` (Excel) | Recorta a vacío | `taladro.OBL.1` · VACIO | `taladro.OBL.2` · VACIO | **No** |
| `TC.taladro.003` | Marcador `-1` no admitido | `-1` | `BTal` (Excel) | Conserva literal | `taladro.OBL.1` · VACIO | `taladro.OBL.2` · VACIO | **No** |
| `TC.taladro.004` | Espacios externos y minúsculas normalizados | `" ddgt-cbis26-001 "` | `BTal` (Excel) | Normaliza al taladro activo | — | — | Sí |
| `TC.taladro.005` | Taladro inexistente en LGG | `FEGT99-999` | `BTal` (Excel; sin corridas LGG para `FEGT99-999`) | Muestra literal | `taladro.CRU.1` · ALERTA (cruces LGG = `INDETERMINADO`) | `taladro.CRU.2` · ALERTA | **No** |
| `TC.taladro.006` | Taladro válido en UI en solo lectura (solo UI) | `DDGT-CBIS26-001` | Captura en grilla `LG EST` | Columna fija en solo lectura con el taladro activo | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 2. `de` — Cota Inicial de Corrida LGG Asociada (m)

- **Columna BD:** `dbo.LogueoEstructural.IntervaloDe`
- **Tipo:** `NUMERIC(10,2)` · **Origen:** autocompletado UI desde LGG / Excel · **Obligatorio:** sí · **Admite `-1`:** no

**Regla central de correspondencia con LGG:** todo tramo `(de, a)` en Estructural debe coincidir exactamente (`2` decimales) con una corrida existente `(L_de, L_a)` del mismo `taladro` en LGG. No se permiten cruces entre `2` o más corridas, subintervalos o interpolaciones dentro de una corrida, desfases parciales ni tramos inexistentes. Si `(de, a)` es válido y no coincide, se clasifica en una única regla mutuamente excluyente sobre `de`.

### 2.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `de.OBL.1` / `de.OBL.2` | De vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1` (`0.00` es válido). | Front / Back | `VACIO` | `de` |
| `de.LIM.1` | UI De: herencia desde LGG y carga Excel | **Cuando:** edita `profundidad` en UI<br>**Entonces:** copia en solo lectura `de` de la corrida LGG que contiene esa profundidad (si es cota huérfana `≥ 0`, deja vacío sin rellenar `0.00`; si cambia a `-1` en una fila ya vinculada, conserva `de`; si cae en límite compartido entre dos corridas contiguas, asigna por defecto la corrida que abre y permite conmutar al cierre anterior en la estación interactiva).<br>**Cuando:** importa Excel<br>**Entonces:** conserva `de` original a `2` decimales sin sustituirlo por `0.00` ni por otra corrida. | UI | — | — |
| `de.COD.1` / `de.LIM.2` | De negativo o no numérico | **Cuando:** no está vacío ni vale `-1`<br>**Entonces:** debe ser número `≥ 0`. | Front / Back | `ALERTA` | `de` |
| `de.CRU.1` / `de.CRU.2` | Tramo cruza corridas de LGG | **Dado:** `taladro` con corridas LGG y `0 ≤ de < a` válidos sin coincidencia exacta en LGG<br>**Cuando:** `[de, a]` solapa (`max(de, L_de) < min(a, L_a)`) con `2` o más corridas de LGG<br>**Entonces:** emite alerta en `de`.<br>*Faltante o falla en `taladro`, `de` o `a` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `de` |
| `de.CRU.3` / `de.CRU.4` | Tramo interpolado en corrida LGG | **Dado:** `taladro` con corridas LGG y `0 ≤ de < a` válidos sin coincidencia exacta en LGG<br>**Cuando:** `[de, a]` solapa con `1` sola corrida LGG y queda dentro de ella (`L_de ≤ de` y `a ≤ L_a`, con `(de, a) ≠ (L_de, L_a)`)<br>**Entonces:** emite alerta en `de`.<br>*Faltante o falla en `taladro`, `de` o `a` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `de` |
| `de.CRU.5` / `de.CRU.6` | Tramo desfasado con corrida LGG | **Dado:** `taladro` con corridas LGG y `0 ≤ de < a` válidos sin coincidencia exacta en LGG<br>**Cuando:** `[de, a]` solapa con `1` sola corrida LGG pero sobresale de algún extremo (`de < L_de` o `a > L_a`)<br>**Entonces:** emite alerta en `de`.<br>*Faltante o falla en `taladro`, `de` o `a` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `de` |
| `de.CRU.7` / `de.CRU.8` | Tramo inexistente en LGG | **Dado:** `taladro` con corridas LGG y `0 ≤ de < a` válidos<br>**Cuando:** `[de, a]` no solapa con ninguna corrida declarada en LGG del taladro<br>**Entonces:** emite alerta en `de`.<br>*Faltante o falla en `taladro`, `de` o `a` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `de` |

*Reglas relacionadas en otras secciones:* `a.CRU.1/.2` (`a ≤ de` en `§3`), `profundidad.CRU.1/.2` (`profundidad` fuera de `[de, a]` en `§4`), suspensión sin *fallback* en `lito1` (`§5`), `dureza_pared` (`§21`) y `campana` (`§25`).

### 2.2. Casos de prueba

**Contexto base `BDe`:** taladro `DDGT-CBIS26-001` con corridas LGG `[0.00, 1.50)`, `[1.50, 3.00)` y `[4.50, 6.00)` (hueco declarado entre `3.00` y `4.50`, `EOH LGG = 6.00`); fila estructural con atributos geotécnicos válidos (`lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`). Cada caso modifica solo lo indicado.

| ID | Caso | `de` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.de.001` | Campo obligatorio vacío | `(vacío)` | `BDe` (Excel); `a=1.50, profundidad=0.80` | Queda vacío | `de.OBL.1` · VACIO (cruces de tramo = `INDETERMINADO`) | `de.OBL.2` · VACIO (cruces = `INDETERMINADO`) | **No** |
| `TC.de.002` | Marcador `-1` no permitido | `-1` | `BDe` (Excel); `a=1.50, profundidad=0.80` | Conserva `-1` | `de.OBL.1` · VACIO | `de.OBL.2` · VACIO | **No** |
| `TC.de.003` | Inicio exacto en `0.00` coincidente con LGG | `0.00` | `BDe`; `a=1.50, profundidad=0.80` | Muestra `0.00` | — | — | Sí |
| `TC.de.004` | Coincidencia exacta en corrida posterior (`1.50–3.00`) | `1.50` | `BDe`; `a=3.00, profundidad=2.10` | Muestra `1.50` | — | — | Sí |
| `TC.de.005` | Negativo distinto de `-1` o texto no numérico | `-0.01` | `BDe` (Excel; igual con `"abc"`); `a=1.50, profundidad=0.80` | Conserva literal | `de.COD.1` · ALERTA (cruces = `INDETERMINADO`) | `de.LIM.2` · ALERTA (cruces = `INDETERMINADO`) | **No** |
| `TC.de.006` | `de` mayor o igual que `a` deja cruces de tramo en `INDETERMINADO` | `1.50` | `BDe`; `a=1.50, profundidad=1.50` | Acepta en Excel | `a.CRU.1` · ALERTA (externa en `a`; `de.CRU.*` = `INDETERMINADO`) | `a.CRU.2` · ALERTA | **No** |
| `TC.de.007` | Cruce entre `2` corridas LGG contiguas (`[0.00, 3.00]`) | `0.00` | `BDe` (Excel); `a=3.00, profundidad=1.20` | Conserva `[0.00, 3.00]` sin corregir | `de.CRU.1` · ALERTA (cruces `lito/dureza/campana` = `INDETERMINADO`) | `de.CRU.2` · ALERTA | **No** |
| `TC.de.008` | Cruce parcial sobre `2` corridas (`[1.00, 2.00]`) | `1.00` | `BDe` (Excel); `a=2.00, profundidad=1.40` | Conserva `[1.00, 2.00]` | `de.CRU.1` · ALERTA | `de.CRU.2` · ALERTA | **No** |
| `TC.de.009` | Subintervalo o interpolación interna (`[0.00, 1.00]` dentro de `[0.00, 1.50)`) | `0.00` | `BDe` (Excel); `a=1.00, profundidad=0.50` | Conserva `[0.00, 1.00]` | `de.CRU.3` · ALERTA | `de.CRU.4` · ALERTA | **No** |
| `TC.de.010` | Subintervalo flotante interno (`[1.60, 2.80]` dentro de `[1.50, 3.00)`) | `1.60` | `BDe` (Excel); `a=2.80, profundidad=2.20` | Conserva `[1.60, 2.80]` | `de.CRU.3` · ALERTA | `de.CRU.4` · ALERTA | **No** |
| `TC.de.011` | Diferencia mínima de `0.01 m` dentro de corrida (`[0.00, 1.49]`) | `0.00` | `BDe` (Excel); `a=1.49, profundidad=1.00` | Conserva `[0.00, 1.49]` | `de.CRU.3` · ALERTA | `de.CRU.4` · ALERTA | **No** |
| `TC.de.012` | Desfase en un extremo sobre `1` corrida (`[4.00, 6.00]` vs `[4.50, 6.00)`) | `4.00` | `BDe` (Excel); `a=6.00, profundidad=5.00` | Conserva `[4.00, 6.00]` | `de.CRU.5` · ALERTA | `de.CRU.6` · ALERTA | **No** |
| `TC.de.013` | Desfase por `0.01 m` pasado de `EOH` (`[4.50, 6.01]` vs `[4.50, 6.00)`) | `4.50` | `BDe` (Excel); `a=6.01, profundidad=5.50` | Conserva `[4.50, 6.01]` | `de.CRU.5` · ALERTA | `de.CRU.6` · ALERTA | **No** |
| `TC.de.014` | Tramo inexistente en hueco LGG (`[3.00, 4.50]`) | `3.00` | `BDe` (Excel); `a=4.50, profundidad=3.80` | Conserva `[3.00, 4.50]` | `de.CRU.7` · ALERTA<br>`profundidad.CRU.5` · ALERTA (externa) | `de.CRU.8` · ALERTA<br>`profundidad.CRU.6` · ALERTA (externa) | **No** |
| `TC.de.015` | Tramo inexistente más allá de `EOH LGG` (`[6.00, 7.50]`) | `6.00` | `BDe` (Excel); `a=7.50, profundidad=6.40` | Conserva `[6.00, 7.50]` | `de.CRU.7` · ALERTA<br>`profundidad.CRU.3` · ALERTA (externa) | `de.CRU.8` · ALERTA<br>`profundidad.CRU.4` · ALERTA (externa) | **No** |
| `TC.de.016` | Tramo no coincidente bloquea *fallback* en `lito1` y `dureza_pared` | `0.00` | `BDe` (Excel); `a=1.40, profundidad=0.80, lito1=LMT` (distinta a LGG), `dureza_pared=R6` (mayor a LGG `R3`) | Conserva valores | `de.CRU.3` · ALERTA (`lito1.CRU.1` y `dureza_pared.CRU.1` = `INDETERMINADO`) | `de.CRU.4` · ALERTA (mismos `INDETERMINADO`) | **No** |
| `TC.de.017` | UI asigna `de` desde LGG y deja vacío si es huérfana (solo UI) | `(auto)` | Edición manual de `profundidad=2.10` luego `profundidad=3.80` | En `2.10` asigna `de=1.50`; en `3.80` limpia a vacío (no pone `0.00`) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 3. `a` — Cota Final de Corrida LGG Asociada (m)

- **Columna BD:** `dbo.LogueoEstructural.IntervaloA`
- **Tipo:** `NUMERIC(10,2)` · **Origen:** autocompletado UI desde LGG / Excel · **Obligatorio:** sí · **Admite `-1`:** no

### 3.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `a.OBL.1` / `a.OBL.2` | A vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1` (`0.00` también falla por `a ≤ de`). | Front / Back | `VACIO` | `a` |
| `a.LIM.1` | UI A: herencia desde LGG y carga Excel | **Cuando:** edita `profundidad` en UI<br>**Entonces:** copia en solo lectura `a` de la corrida LGG que contiene esa profundidad (si es cota huérfana `≥ 0`, deja vacío sin rellenar `0.00`; si cambia a `-1` en una fila ya vinculada, conserva `a`; en límite compartido permite conmutar entre cierre `#N` e inicio `#(N+1)` en la estación interactiva).<br>**Cuando:** importa Excel<br>**Entonces:** conserva `a` original a `2` decimales sin sustituirlo. | UI | — | — |
| `a.COD.1` / `a.LIM.2` | A negativo o no numérico | **Cuando:** no está vacío ni vale `-1`<br>**Entonces:** debe ser número `≥ 0`. | Front / Back | `ALERTA` | `a` |
| `a.CRU.1` / `a.CRU.2` | A menor o igual que De | **Dado:** `de ≥ 0` y `a ≥ 0` válidos<br>**Cuando:** `a ≤ de`<br>**Entonces:** emite alerta en `a`.<br>*Faltante o falla en `de` o `a` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `a` |

*Reglas externas relacionadas:* la correspondencia exacta de `(de, a)` contra LGG (`de.CRU.1–8`) se evalúa y reporta en `§2`.

### 3.2. Casos de prueba

**Contexto base `BA`:** taladro `DDGT-CBIS26-001` con corridas LGG `[0.00, 1.50)` y `[1.50, 3.00)`; fila estructural en `de=0.00` con atributos geotécnicos válidos de `BDe`. Cada caso modifica solo lo indicado.

| ID | Caso | `a` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.a.001` | Campo obligatorio vacío | `(vacío)` | `BA` (Excel); `de=0.00, profundidad=0.80` | Queda vacío | `a.OBL.1` · VACIO (`de.CRU.*` = `INDETERMINADO`) | `a.OBL.2` · VACIO (`de.CRU.*` = `INDETERMINADO`) | **No** |
| `TC.a.002` | Marcador `-1` no permitido | `-1` | `BA` (Excel); `de=0.00, profundidad=0.80` | Conserva `-1` | `a.OBL.1` · VACIO | `a.OBL.2` · VACIO | **No** |
| `TC.a.003` | Negativo distinto de `-1` o texto no numérico | `-0.01` | `BA` (Excel; igual con `"abc"`); `de=0.00, profundidad=0.80` | Conserva literal | `a.COD.1` · ALERTA (`a.CRU.1` y `de.CRU.*` = `INDETERMINADO`) | `a.LIM.2` · ALERTA | **No** |
| `TC.a.004` | Intervalo nulo (`a = de = 0.00`) | `0.00` | `BA` (Excel); `de=0.00, profundidad=0.00` | Conserva `0.00` | `a.CRU.1` · ALERTA (`de.CRU.*` = `INDETERMINADO`) | `a.CRU.2` · ALERTA | **No** |
| `TC.a.005` | Intervalo nulo en cota positiva (`a = de = 1.50`) | `1.50` | `BA` (Excel); `de=1.50, profundidad=1.50` | Conserva `1.50` | `a.CRU.1` · ALERTA | `a.CRU.2` · ALERTA | **No** |
| `TC.a.006` | Intervalo invertido por `0.01 m` (`a = 1.49 < de = 1.50`) | `1.49` | `BA` (Excel); `de=1.50, profundidad=1.50` | Conserva `1.49` | `a.CRU.1` · ALERTA<br>`profundidad.CRU.1` · `INDETERMINADO` | `a.CRU.2` · ALERTA | **No** |
| `TC.a.007` | Cota final exacta coincidente con LGG (`1.50`) | `1.50` | `BA`; `de=0.00, profundidad=0.80` | Muestra `1.50` | — | — | Sí |
| `TC.a.008` | Cota final `a` provoca interpolación o cruce en LGG | `1.40` | `BA` (Excel); `de=0.00, profundidad=0.80` | Conserva `1.40` | `de.CRU.3` · ALERTA (en `de`) | `de.CRU.4` · ALERTA (en `de`) | **No** |
| `TC.a.009` | UI autocompleta `a` desde LGG y limpia si es huérfana (solo UI) | `(auto)` | Edición manual de `profundidad=0.80` luego `profundidad=9.00` | En `0.80` asigna `a=1.50`; en `9.00` limpia a vacío | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 4. `profundidad` — Profundidad Puntual de Discontinuidad (m)

- **Columna BD:** `dbo.LogueoEstructural.Profundidad`
- **Tipo:** `NUMERIC(10,2)` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** condicional (solo con `tipo_estructura = SE` o cobertura `lito1 ∈ {OVD, QT}`)

### 4.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `profundidad.OBL.1` / `profundidad.OBL.2` | Profundidad vacía | **Entonces:** no debe estar vacío; acepta `-1` (`0.00` es válido). | Front / Back | `VACIO` | `profundidad` |
| `profundidad.COD.1` | UI Profundidad: formato decimal, tope EOH LGG y carga Excel | **Cuando:** edita manualmente y confirma en grilla<br>**Entonces:** redondea a `2` decimales, admite `-1` exacto (si aplica) y valores `≥ 0` hasta `999.99`, rechazando negativos `≠ -1`.<br>**Cuando:** edita en estación interactiva con corridas LGG declaradas<br>**Entonces:** acota el máximo permitido a `max_a_LGG` (`EOH LGG`), solo habilita `-1` cuando `tipo_estructura = SE` o `lito1 ∈ {OVD, QT}`, limpia `-1` a vacío si cambia `tipo_estructura`/`lito1` fuera de esos casos, avanza automáticamente la cota sugerida al añadir `+ Siguiente estructura` sin repetir la anterior, y advierte en vivo si la cota ya existe en otra fila del taladro.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor original sin sustituirlo. | UI | — | — |
| `profundidad.TRN.1` | UI Profundidad: autocompletado de tramo y desempate en extremo | **Cuando:** cambia `profundidad` en UI hacia una cota `≥ 0` válida en LGG<br>**Entonces:** asigna `de`, `a`, `corrida` (solo lectura), `lito1..3` y `dureza_pared` de la corrida LGG coincidente (si cae en límite exacto entre corridas contiguas, toma por defecto la nueva `[de, a)`, usa `a` inclusivo solo en el cierre final, y en estación interactiva muestra conmutador para elegir entre el cierre `#N` y el inicio `#(N+1)`); si es `≥ 0` huérfana fuera de LGG, limpia tramo y derivados sin poner `0.00`; si cambia a `-1`, conserva `(de, a)` y derivados ya vinculados a LGG. | UI | — | — |
| `profundidad.COD.2` / `profundidad.LIM.1` | Profundidad negativa o no numérica | **Cuando:** no está vacío ni vale `-1`<br>**Entonces:** debe ser número `≥ 0`. | Front / Back | `ALERTA` | `profundidad` |
| `profundidad.COD.3` / `profundidad.COD.4` | Profundidad sin dato (-1) fuera de SE/OVD | **Dado:** `lito1` en catálogo del proyecto y `tipo_estructura` válido (no vacío, incluido `-1`)<br>**Cuando:** `profundidad = -1`, `tipo_estructura ≠ SE` y `lito1 ∉ {OVD, QT}`<br>**Entonces:** emite alerta en `profundidad` (`-1` solo se admite en tramos `SE` o cobertura `OVD`/`QT`).<br>*Vacío o fuera de catálogo en `lito1` o `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `profundidad` |
| `profundidad.CRU.1` / `profundidad.CRU.2` | Profundidad fuera de [de, a] | **Dado:** `0 ≤ de < a` y `profundidad ≥ 0` válidos<br>**Cuando:** `profundidad < de` o `profundidad > a` (`profundidad = de` y `profundidad = a` son válidos)<br>**Entonces:** emite alerta en `profundidad`.<br>*Faltante, `-1` o falla en `de`, `a` o `profundidad` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `profundidad` |
| `profundidad.CRU.3` / `profundidad.CRU.4` | Profundidad excede fin de LGG | **Dado:** `taladro` con corridas LGG (`max_a_LGG` > 0) y `profundidad ≥ 0` válido<br>**Cuando:** `profundidad > max_a_LGG`<br>**Entonces:** emite alerta en `profundidad`.<br>*Faltante, `-1` o falla en `taladro` o `profundidad` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `profundidad` |
| `profundidad.CRU.5` / `profundidad.CRU.6` | Profundidad huérfana en LGG | **Dado:** `taladro` con corridas LGG y `0 ≤ profundidad ≤ max_a_LGG` válido<br>**Cuando:** ninguna corrida LGG cumple `L_de ≤ profundidad ≤ L_a` (hueco entre corridas)<br>**Entonces:** emite alerta en `profundidad`.<br>*Faltante, `-1` o falla en `taladro` o `profundidad` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `profundidad` |
| `profundidad.CRU.7` / `profundidad.CRU.8` | Estructura duplicada en taladro | **Dado:** fila posterior del mismo `taladro` con `profundidad ≥ 0`, `tipo_estructura ∉ {-1}` y ángulos `alfa`, `beta` válidos<br>**Cuando:** coincide `(taladro, profundidad a 2 dec., tipo_estructura, alfa a 1 dec., beta a 1 dec.)` con otra fila anterior<br>**Entonces:** advierte en `profundidad` de la fila duplicada.<br>*Faltante, `-1` o falla en algún campo clave → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `profundidad` |

### 4.2. Casos de prueba

**Contexto base `BPr`:** taladro `DDGT-CBIS26-001` con corridas LGG `[0.00, 1.50)`, `[1.50, 3.00)` y `[4.50, 6.00)` (`EOH LGG = 6.00`, hueco `[3.00, 4.50)`); fila estructural en `de=1.50, a=3.00` con atributos geotécnicos válidos de `BDe`. Cada caso modifica solo lo indicado.

| ID | Caso | `profundidad` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.profundidad.001` | Campo obligatorio vacío | `(vacío)` | `BPr` | Queda vacío | `profundidad.OBL.1` · VACIO (`COD.3`, `CRU.*` = `INDETERMINADO`) | `profundidad.OBL.2` · VACIO (`INDETERMINADO`) | **No** |
| `TC.profundidad.002` | Marcador `-1` permitido en `SE` o cobertura `OVD`/`QT` | `-1` | `BPr`; `de=0.00, a=1.50, tipo_estructura=SE, alfa=-1, beta=-1, dip="", azimuth="", abertura=-1, espesor=-1, relleno1=-1` (igual con `lito1=OVD/QT` y `tipo_estructura=-1`) | Acepta `-1` conservando `[0.00, 1.50]` | — (`CRU.*` = `INDETERMINADO`) | — | Sí |
| `TC.profundidad.003` | Marcador `-1` prohibido en estructura real o `-1` sobre roca | `-1` | `BPr` (Excel; `lito1=MZB, tipo_estructura=JN`; aplica igual con `RF`, `VN` o `tipo_estructura=-1`) | Conserva `-1` | `profundidad.COD.3` · ALERTA (`CRU.*` = `INDETERMINADO`) | `profundidad.COD.4` · ALERTA | **No** |
| `TC.profundidad.004` | Marcador `-1` con `lito1` vacío o inválido suspende `COD.3/.4` | `-1` | `BPr` (Excel); `lito1=GD` | Conserva literal | — (en `profundidad`; `lito1.COD.1` externa) | — (en `profundidad`; `lito1.COD.2` externa) | **No** |
| `TC.profundidad.005` | Profundidad en extremo inicial `de = 0.00` | `0.00` | `BPr`; `de=0.00, a=1.50` | Acepta `0.00` | — | — | Sí |
| `TC.profundidad.006` | Profundidad en extremo final `a = 3.00` (con tramo exacto `[1.50, 3.00]`) | `3.00` | `BPr`; `de=1.50, a=3.00` (Excel con tramo `[1.50, 3.00]` explícito) | Conserva tramo `[1.50, 3.00]` | — | — | Sí |
| `TC.profundidad.007` | Profundidad en extremo final del taladro (`6.00`) | `6.00` | `BPr`; `de=4.50, a=6.00` | Acepta `6.00` | — | — | Sí |
| `TC.profundidad.008` | Negativo distinto de `-1` o cadena no numérica | `-0.50` | `BPr` (Excel; igual con `"12;3"`) | Manual rechaza; Excel conserva literal | `profundidad.COD.2` · ALERTA (cruces = `INDETERMINADO`) | `profundidad.LIM.1` · ALERTA (cruces = `INDETERMINADO`) | **No** |
| `TC.profundidad.009` | Fuera del tramo por `0.01 m` por debajo (`1.49` en `[1.50, 3.00]`) | `1.49` | `BPr` (Excel; contenido en `[0.00, 1.50)` LGG pero no en su fila) | Conserva `[1.50, 3.00]` | `profundidad.CRU.1` · ALERTA | `profundidad.CRU.2` · ALERTA | **No** |
| `TC.profundidad.010` | Fuera del tramo por `0.01 m` por encima (`3.01` en `[1.50, 3.00]`) | `3.01` | `BPr` (Excel; cae además en hueco LGG) | Conserva `[1.50, 3.00]` | `profundidad.CRU.1` · ALERTA<br>`profundidad.CRU.5` · ALERTA | `profundidad.CRU.2` · ALERTA<br>`profundidad.CRU.6` · ALERTA | **No** |
| `TC.profundidad.011` | Profundidad excede fin de `LGG` (`6.01 > 6.00`) | `6.01` | `BPr`; `de=4.50, a=6.00` | Acepta valor | `profundidad.CRU.1` · ALERTA<br>`profundidad.CRU.3` · ALERTA | `profundidad.CRU.2` · ALERTA<br>`profundidad.CRU.4` · ALERTA | **No** |
| `TC.profundidad.012` | Profundidad huérfana en hueco LGG (`3.80` dentro de tramo inexistente `[3.00, 4.50]`) | `3.80` | `BPr` (Excel); `de=3.00, a=4.50` | Conserva valores | `profundidad.CRU.5` · ALERTA<br>`de.CRU.7` · ALERTA (externa) | `profundidad.CRU.6` · ALERTA<br>`de.CRU.8` · ALERTA (externa) | **No** |
| `TC.profundidad.013` | Dos estructuras distintas a igual profundidad (`JN` y `VN` en `2.10`) | `2.10` | `BPr`; Fila 1 `(JN, 45, 120)` y Fila 2 `(VN, 45, 120)` en `2.10` | Acepta ambas | — | — | Sí |
| `TC.profundidad.014` | Mismo tipo con ángulos distintos a igual profundidad (`JN (45,120)` y `JN (70,210)`) | `2.10` | `BPr`; Fila 1 `(JN, 45, 120)` y Fila 2 `(JN, 70, 210)` en `2.10` | Acepta ambas | — | — | Sí |
| `TC.profundidad.015` | Estructura idéntica duplicada en el taladro | `2.10` | `BPr`; Fila 1 y Fila 2 ambas `(JN, 45, 120)` en `2.10` | Acepta fila | `profundidad.CRU.7` · ADVERTENCIA (Fila 2) | `profundidad.CRU.8` · ADVERTENCIA (Fila 2) | Sí |
| `TC.profundidad.016` | Redondeo UI a `2` decimales, aceptación de `-1` y rechazo de negativos `≠ -1` y `> 999.99` (solo UI) | `2.125` / `-1` / `-0.50` / `1000.00` | Edición aislada en grilla `LG EST` | `2.125 → 2.13`; acepta `-1`; rechaza `-0.50` y `1000.00` sin *clamping* | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.profundidad.017` | Autocompletado UI al escribir `1.50`, limpieza en `3.80` y conservación de tramo al cambiar a `-1` (solo UI) | `1.50` / `3.80` / `-1` | Grilla UI con LGG `[0.00, 1.50)` y `[1.50, 3.00)` | En `1.50` asigna `[1.50, 3.00)`; en `-1` conserva `[1.50, 3.00)`; en `3.80` limpia tramo y derivados | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.profundidad.018` | Estación interactiva: avance sin repetir cota, tope `EOH LGG`, desempate en extremo y aviso de coincidencia (solo UI) | `1.50` | Estación interactiva `LG EST` con LGG `[0.00, 1.50)` y `[1.50, 3.00)` | `+ Siguiente estructura` propone siguiente cota libre (`+0.10 m`); rechaza `> 3.00`; en `1.50` permite alternar entre `#1 (cierre)` y `#2 (inicio)`; si repite cota advierte en vivo sin bloquear intersecciones distintas | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 5. `lito1` — Litología Primaria de la Estructura

- **Columna BD:** `dbo.LogueoEstructural.Litologia1ID` (`INT`, FK a `dbo.Litologias`)
- **Tipo:** código cerrado de catálogo por proyecto · **Origen:** autocompletado UI por defecto desde LGG + edición manual / Excel · **Obligatorio:** sí · **Admite `-1`:** no
- **Normalización:** recortar espacios externos y pasar a mayúsculas sin emitir alerta.

### 5.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `lito1.OBL.1` / `lito1.OBL.2` | Lito 1 vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `lito1` |
| `lito1.LIM.1` | UI Lito 1: herencia inicial LGG, edición en cascada y carga Excel | **Cuando:** asigna o modifica `profundidad` en UI<br>**Entonces:** autocompleta `lito1` por defecto desde la corrida LGG coincidente (sin poner `-1` ni `-`) y permite editarla manualmente según el catálogo del proyecto con aviso visual y botón de restaurar cuando difiere de LGG; al hidratar desde BD/borrador conserva litologías propias ya registradas.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor original de la fila sin sustituirlo por LGG ni `-1`. | UI | — | — |
| `lito1.COD.1` / `lito1.COD.2` | Lito 1 fuera de catálogo | **Dado:** `proyecto` reconocido (`Ferrobamba`, `Chalcobamba` o `Charcas`)<br>**Cuando:** `lito1` no está vacío ni vale `-1` y no pertenece a `Lito 1` de ningún catálogo oficial<br>**Entonces:** emite alerta en `lito1`.<br>*`proyecto` faltante o no reconocido → `INDETERMINADO`.* | Front / Back | `ALERTA` | `lito1` |
| `lito1.COD.7` / `lito1.COD.8` | Lito 1 no perteneciente a este proyecto | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito1` no está en `Lito 1` del catálogo del proyecto actual, pero sí pertenece a `Lito 1` de otro proyecto válido<br>**Entonces:** advierte en `lito1`.<br>*`proyecto` faltante o no reconocido → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito1` |
| `lito1.COD.3` / `lito1.COD.4` | Cobertura (OVD/QT) con rasgos de roca | **Dado:** `lito1 ∈ {OVD, QT}` válido<br>**Cuando:** `weathering = UWF`, `dureza_pared ∈ {R5, R6}` o `tipo_estructura ∈ {VN, BED, SZ}`<br>**Entonces:** advierte en `lito1` (vacíos o `-1` no disparan).<br>*Faltante o falla en `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito1` |
| `lito1.CRU.1` / `lito1.CRU.2` | Litología primaria distinta a LGG | **Dado:** tramo `(de, a)` coincide exactamente con una corrida LGG del taladro, `lito1` válida en Estructural y LGG, y `tipo_estructura ∉ {CON, VN}` válido<br>**Cuando:** `lito1` en Estructural `≠` `lito1` de esa corrida LGG<br>**Entonces:** advierte en `lito1` (en `lito2`/`lito3` la UI también muestra aviso de diferencia contra LGG y permite restaurar; en contactos/vetas `CON`/`VN` es válida sin advertencia QA/QC).<br>*Sin coincidencia exacta `(de, a)` en LGG, `CON`/`VN`, o dependencia faltante/inválida → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito1` |

### 5.2. Casos de prueba

**Contexto base `BL1`:** proyecto `Ferrobamba`, taladro `DDGT-CBIS26-001` con corrida LGG `[0.00, 1.50)` en `MZB / MZB / MZB_EQ` (`res=R3`) y `[1.50, 3.00)` en `LMT / GSK / LMT_M` (`res=R4`); fila estructural en `de=0.00, a=1.50, profundidad=0.80, lito2=MZB, lito3=MZB_EQ`, `tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. **Subcontexto `COv`:** corrida LGG `[0.00, 1.50)` con `OVD/OVD/OVD`, `res=-1`, fila en `OVD/OVD/OVD, tipo_estructura=-1, alfa=-1, beta=-1, dip="", azimuth="", forma=-1, rugosidad=-1, jrc10=-1, abertura=-1, weathering=RS, espesor=-1, relleno1=-1, dureza_pared=-1, agua=-1`. Cada caso modifica solo lo indicado.

| ID | Caso | `lito1` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.lito1.001` | Campo obligatorio vacío | `(vacío)` | `BL1` (Excel) | Queda vacío | `lito1.OBL.1` · VACIO (`COD.3`, `CRU.1` = `INDETERMINADO`) | `lito1.OBL.2` · VACIO (`INDETERMINADO`) | **No** |
| `TC.lito1.002` | Solo espacios equivale a vacío | `"   "` | `BL1` (Excel) | Recorta a vacío | `lito1.OBL.1` · VACIO | `lito1.OBL.2` · VACIO | **No** |
| `TC.lito1.003` | Marcador `-1` prohibido | `-1` | `BL1` (Excel) | Conserva literal | `lito1.OBL.1` · VACIO | `lito1.OBL.2` · VACIO | **No** |
| `TC.lito1.004` | Coincidencia exacta con corrida LGG en Ferrobamba (`MZB/MZB/MZB_EQ`) | `MZB` | `BL1` | Acepta `MZB` | — | — | Sí |
| `TC.lito1.005` | Minúsculas y espacios externos normalizados (`" mzq "` en `Charcas`) | `" mzq "` | `BL1` (Excel); `proyecto=Charcas`; LGG y EST ambas en `MZQ/MZQ/MZQ_1A` | Muestra `MZQ` | — | — | Sí |
| `TC.lito1.006` | Código fuera de catálogos (`GD`, `LA`) vs código de otro proyecto (`DI` en Ferro) | `GD` | `BL1` (Excel; `LA` en `Chalcobamba`/`Charcas` igual `ALERTA`; `DI` en Ferro o `MBF1` en Chalco emiten `lito1.COD.7/.8 · ADVERTENCIA` y permiten guardar) | Conserva literal | `lito1.COD.1` · ALERTA | `lito1.COD.2` · ALERTA | **No** |
| `TC.lito1.007` | Cobertura `OVD` o `QT` con `UWF`, `R5/R6` o `VN/BED/SZ` (`COD.3/.4`) | `OVD` | `BL1` + `COv`; `weathering=UWF` (aplica igual con `dureza_pared=R5` o `tipo_estructura=VN`, y en `Chalcobamba`/`Charcas`) | Acepta | `lito1.COD.3` · ADVERTENCIA | `lito1.COD.4` · ADVERTENCIA | Sí |
| `TC.lito1.008` | Discrepancia válida de `lito1` contra corrida LGG (`LMT` dentro de `MZB`, no `CON/VN`) | `LMT` | `BL1` (Excel o edición manual); `lito2=GSK, lito3=LMT_M, tipo_estructura=JN` en tramo `0.00–1.50` (`MZB/MZB/MZB_EQ`) | Permite elegir `LMT` con aviso visual contra LGG | `lito1.CRU.1` · ADVERTENCIA | `lito1.CRU.2` · ADVERTENCIA | Sí |
| `TC.lito1.009` | Igual `lito1` con distinto `lito2`/`lito3` respecto a LGG (`LMT/LMT` vs `LMT/GSK`) o contacto/vetilla `CON`/`VN` exento | `LMT` | `BL1` (Excel o edición manual); `de=1.50, a=3.00, profundidad=2.10` (LGG `LMT/GSK/LMT_M`), EST `LMT/LMT/LMT_M` (o `MZB` con `tipo_estructura=CON`/`VN`) | Permite editar y muestra indicador de diferencia contra LGG en UI | — | — | Sí |
| `TC.lito1.010` | Tramo interpolado o inexistente suspende cruce `CRU.1/.2` sin *fallback* | `LMT` | `BL1` (Excel); `de=0.00, a=1.00, profundidad=0.80`, `lito2=GSK, lito3=LMT_M` | Conserva valores | `de.CRU.3` · ALERTA (externa; `lito1.CRU.1` = `INDETERMINADO`) | `de.CRU.4` · ALERTA (`CRU.2` = `INDETERMINADO`) | **No** |
| `TC.lito1.011` | Herencia UI inicial al asignar `profundidad`, edición en cascada y carga Excel literal (solo UI) | `MZB` / `LMT` | Edición manual en `profundidad=2.10`, cambio a `MZB` e importación Excel con `lito1=GD` | Al asignar `2.10` precarga `LMT` desde LGG; permite cambiar a `MZB` con aviso de diferencia y restaurar LGG; Excel conserva `GD` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 6. `lito2` — Litología Secundaria de la Estructura

- **Columna BD:** `dbo.LogueoEstructural.Litologia2ID` (`INT`, FK a `dbo.Litologias`)
- **Tipo:** código cerrado de catálogo por proyecto · **Origen:** autocompletado UI por defecto desde LGG + edición manual en cascada / Excel · **Obligatorio:** sí · **Admite `-1`:** no

### 6.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `lito2.OBL.1` / `lito2.OBL.2` | Lito 2 vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `lito2` |
| `lito2.LIM.1` | UI Lito 2: herencia LGG, edición en cascada y carga Excel | **Cuando:** asigna o modifica `profundidad` en UI<br>**Entonces:** autocompleta `lito2` desde la corrida LGG coincidente (sin poner `-1`), permite editarla en cascada bajo `lito1` mostrando aviso cuando difiere de LGG (al hidratar desde BD/borrador conserva el código propio).<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor original sin sustituirlo. | UI | — | — |
| `lito2.COD.1` / `lito2.COD.2` | Lito 2 fuera de catálogo | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito2` no está vacío ni vale `-1` y no pertenece a `Lito 2` de ningún catálogo válido<br>**Entonces:** emite alerta en `lito2`.<br>*`proyecto` faltante o no reconocido → `INDETERMINADO`.* | Front / Back | `ALERTA` | `lito2` |
| `lito2.COD.5` / `lito2.COD.6` | Lito 2 no perteneciente a este proyecto | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito2` no está en `Lito 2` del proyecto actual, pero sí pertenece a `Lito 2` de otro proyecto válido<br>**Entonces:** advierte en `lito2`.<br>*`proyecto` faltante o no reconocido → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito2` |
| `lito2.COD.3` / `lito2.COD.4` | Combinación Lito 1–Lito 2 inválida | **Dado:** `proyecto`, `lito1` y `lito2` válidos en el proyecto actual<br>**Cuando:** `(lito1, lito2)` no existe en el catálogo del proyecto ni en el de otro proyecto válido<br>**Entonces:** emite alerta en `lito2`.<br>*Faltante o falla en alguna dependencia → `INDETERMINADO`.* | Front / Back | `ALERTA` | `lito2` |
| `lito2.COD.7` / `lito2.COD.8` | Combinación Lito 1–Lito 2 de otro proyecto | **Dado:** `proyecto`, `lito1` y `lito2` válidos en el proyecto actual<br>**Cuando:** `(lito1, lito2)` no existe en el catálogo del proyecto actual, pero sí es válida en otro proyecto<br>**Entonces:** advierte en `lito2`.<br>*Faltante o falla en alguna dependencia → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito2` |

*Reglas externas relacionadas:* la discrepancia de `lito1` contra la corrida LGG (excluyendo `CON`/`VN`) se evalúa y reporta en `lito1.CRU.1/.2` (`§5`).

### 6.2. Casos de prueba

**Contexto base `BL2`:** igual que `BL1` (`Ferrobamba`, corrida `[1.50, 3.00)` en `LMT / GSK / LMT_M`), con `de=1.50, a=3.00, profundidad=2.10, lito1=LMT, lito3=LMT_M`. Cada caso modifica solo lo indicado.

| ID | Caso | `lito2` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.lito2.001` | Campo obligatorio vacío | `(vacío)` | `BL2` (Excel) | Queda vacío | `lito2.OBL.1` · VACIO (`COD.3` = `INDETERMINADO`) | `lito2.OBL.2` · VACIO (`INDETERMINADO`) | **No** |
| `TC.lito2.002` | Marcador `-1` o guion `-` no permitidos | `-1` | `BL2` (Excel; igual con `"-"`) | Conserva literal | `lito2.OBL.1` · VACIO (para `"-"` emite `lito2.COD.1` · ALERTA) | `lito2.OBL.2` · VACIO (`lito2.COD.2` para `"-"`) | **No** |
| `TC.lito2.003` | Combinación válida coincidente con LGG (`LMT/GSK/LMT_M`) | `GSK` | `BL2` | Acepta `GSK` | — | — | Sí |
| `TC.lito2.004` | Código válido con espacios externos y minúsculas (`" gsk "`) | `" gsk "` | `BL2` (Excel) | Muestra `GSK` | — | — | Sí |
| `TC.lito2.005` | Código fuera de catálogos (`EEP`) vs código de otro proyecto (`DI` en Ferro) | `EEP` | `BL2` (Excel; `DI` en Ferro emite `lito2.COD.5/.6 · ADVERTENCIA` y permite guardar) | Conserva literal | `lito2.COD.1` · ALERTA | `lito2.COD.2` · ALERTA | **No** |
| `TC.lito2.006` | Combinación incompatible con `lito1` (`LMT/HFL` en Ferro) | `HFL` | `BL2` (Excel); `lito1=LMT, lito3=LMT_M` | Conserva `HFL` | `lito2.COD.3` · ALERTA (`lito3` y `lito1.CRU.1` = `INDETERMINADO`) | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.007` | Combinación válida en cascada distinta de LGG en `Lito 2` (`LMT/MBL/LMT_M` en tramo `LMT/GSK/LMT_M`) | `MBL` | `BL2` (Excel) | Conserva `MBL` | — (`lito1` coincide) | — (`lito1` coincide) | Sí |
| `TC.lito2.008` | `lito1` vacío o inválido deja cascada de `lito2` en `INDETERMINADO` | `GSK` | `BL2` (Excel); `lito1=GD` | Conserva `GSK` | — (en `lito2`; `lito1.COD.1` externa) | — (en `lito2`; `lito1.COD.2` externa) | **No** |

---
## 7. `lito3` — Litología Terciaria de la Estructura

- **Columna BD:** `dbo.LogueoEstructural.Litologia3ID` (`INT`, FK a `dbo.Litologias`)
- **Tipo:** código cerrado de catálogo por proyecto · **Origen:** autocompletado UI por defecto desde LGG + edición manual en cascada / Excel · **Obligatorio:** sí · **Admite `-1`:** no · **Admite `-`:** sí (solo cuando la combinación del catálogo lo define)

### 7.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `lito3.OBL.1` / `lito3.OBL.2` | Lito 3 vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1` (`"-"` es válido si la combinación lo define). | Front / Back | `VACIO` | `lito3` |
| `lito3.LIM.1` | UI Lito 3: herencia LGG, edición en cascada y carga Excel | **Cuando:** asigna o modifica `profundidad` en UI<br>**Entonces:** autocompleta `lito3` desde la corrida LGG coincidente conservando `"-"` sin pasarlo a `-1`, y permite editarla en cascada bajo `(lito1, lito2)` mostrando aviso visual si difiere de LGG (al hidratar desde BD/borrador conserva el código propio).<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor original sin sustituirlo. | UI | — | — |
| `lito3.COD.1` / `lito3.COD.2` | Lito 3 fuera de catálogo | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito3` no está vacío ni vale `-1` y no pertenece a `Lito 3` de ningún catálogo válido<br>**Entonces:** emite alerta en `lito3`.<br>*`proyecto` faltante o no reconocido → `INDETERMINADO`.* | Front / Back | `ALERTA` | `lito3` |
| `lito3.COD.7` / `lito3.COD.8` | Lito 3 no perteneciente a este proyecto | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito3` no está en `Lito 3` del proyecto actual, pero sí pertenece a `Lito 3` de otro proyecto válido (p. ej. `HBX` en `Chalcobamba`/`Charcas`)<br>**Entonces:** advierte en `lito3`.<br>*`proyecto` faltante o no reconocido → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito3` |
| `lito3.COD.3` / `lito3.COD.4` | Combinación Lito 1–Lito 2–Lito 3 inválida | **Dado:** `proyecto`, `(lito1, lito2)` combinando y `lito3` válidos en el proyecto actual<br>**Cuando:** `(lito1, lito2, lito3)` no existe en el catálogo del proyecto ni en el de otro proyecto válido<br>**Entonces:** emite alerta en `lito3`.<br>*Faltante o falla en alguna dependencia → `INDETERMINADO`.* | Front / Back | `ALERTA` | `lito3` |
| `lito3.COD.9` / `lito3.COD.10` | Combinación Lito 1–Lito 2–Lito 3 de otro proyecto | **Dado:** `proyecto`, `(lito1, lito2)` combinando y `lito3` válidos en el proyecto actual<br>**Cuando:** `(lito1, lito2, lito3)` no existe en el catálogo del proyecto actual, pero sí es válida en otro proyecto<br>**Entonces:** advierte en `lito3`.<br>*Faltante o falla en alguna dependencia → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito3` |
| `lito3.COD.5` / `lito3.COD.6` | Estratificación BED en rocas intrusivas | **Dado:** `(lito1, lito2, lito3)` válida cuyo `Grupo Geológico` es `INTRUSIVOS`<br>**Cuando:** `tipo_estructura = BED`<br>**Entonces:** advierte en `tipo_estructura`.<br>*Combinación inválida → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `tipo_estructura` |

*Reglas externas relacionadas:* la discrepancia de `lito1` contra la corrida LGG se evalúa en `lito1.CRU.1/.2` (`§5`).

### 7.2. Casos de prueba

**Contexto base `BL3`:** igual que `BL1` (`Ferrobamba`, corrida `[0.00, 1.50)` en `MZB/MZB/MZB_EQ`), con `lito1=MZB, lito2=MZB`. Cada caso modifica solo lo indicado.

| ID | Caso | `lito3` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.lito3.001` | Campo obligatorio vacío | `(vacío)` | `BL3` (Excel) | Queda vacío | `lito3.OBL.1` · VACIO | `lito3.OBL.2` · VACIO | **No** |
| `TC.lito3.002` | Marcador `-1` prohibido incluso en combinaciones con `"-"` | `-1` | `BL3` (Excel); LGG y EST en `SHL/HFL` | Conserva `-1` | `lito3.OBL.1` · VACIO | `lito3.OBL.2` · VACIO | **No** |
| `TC.lito3.003` | Guion `"-"` aceptado en `SHL/HFL/-` o `QT/QT/-` | `-` | `BL3`; LGG y EST en `SHL/HFL` (aplica igual a `MZB/EPG/-` y `QT/QT/-`) | Muestra `"-"` sin pasar a `-1` | — | — | Sí |
| `TC.lito3.004` | Normalización de minúsculas (`LMT_Mg` → `LMT_MG`) | `LMT_Mg` | `BL3` (Excel); LGG y EST en `LMT/GSK` | Muestra `LMT_MG` | — | — | Sí |
| `TC.lito3.005` | Código inexistente fuera de catálogo (`LMT-M`, `Varios`) | `LMT-M` | `BL3` (Excel) | Conserva literal | `lito3.COD.1` · ALERTA | `lito3.COD.2` · ALERTA | **No** |
| `TC.lito3.006` | Guion `"-"` inválido donde la combinación no lo admite (`MZB/MZB/-`) | `-` | `BL3` (Excel); `MZB/MZB` en Ferro | Conserva `"-"` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.007` | Subtipo válido pero cruzado con otra roca (`MZM_F` bajo `MZB/MZB`) | `MZM_F` | `BL3` (Excel) | Conserva `MZM_F` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.008` | `tipo_estructura = BED` en `INTRUSIVOS` (`MZB/MZB/MZB_EQ`) | `MZB_EQ` | `BL3`; `tipo_estructura=BED` | Acepta | `lito3.COD.5` · ADVERTENCIA (en `tipo_estructura`) | `lito3.COD.6` · ADVERTENCIA (en `tipo_estructura`) | Sí |
| `TC.lito3.009` | Subtipo distinto a LGG manteniendo igual `lito1` (`MZB_P` vs `MZB_EQ`) | `MZB_P` | `BL3` (Excel); LGG tiene `MZB/MZB/MZB_EQ` | Conserva `MZB_P` | — (`lito1` coincide) | — (`lito1` coincide) | Sí |

---
## 8. `tipo_estructura` — Tipo de Estructura Geológica

- **Columna BD:** `dbo.LogueoEstructural.TipoEstructuraID` (`INT`, FK a `dbo.TiposEstructura`)
- **Tipo:** código cerrado de catálogo · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Catálogo oficial (compartido con LGG):** `{JN, RF, F-10, F+10, SZ, BED, VN, CON, SE, DQ, -1}` (`-1` = SIN INFORMACIÓN; antes de validar, recortar espacios externos y pasar a mayúsculas, de modo que `" dq "` pasa a `DQ` sin alerta; los espacios internos fallan). Al importar Excel, convierte `'J'` en `'JN'` antes de validar; fuera de importación solo vale `'JN'`.

### 8.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `tipo_estructura.OBL.1` / `tipo_estructura.OBL.2` | Estructura vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `tipo_estructura` |
| `tipo_estructura.LIM.1` | UI Estructura: lista cerrada, automatización SE y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{JN, RF, F-10, F+10, SZ, BED, VN, CON, SE, DQ, -1}`; en estación interactiva evita limpiar a vacío al pulsar de nuevo la opción activa, al seleccionar `SE` fija ángulos en `alfa=-1, beta=-1, dip="", azimuth=""` y al salir de `SE` limpia `profundidad = -1` si `lito1 ∉ {OVD, QT}`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva cualquier otro código sin sustituirlo por `-1` ni `JN`. | UI | — | — |
| `tipo_estructura.TRN.1` | UI Estructura: convertir J a JN en Excel | **Cuando:** importa `'J'` desde Excel (sin distinguir mayúsculas ni espacios)<br>**Entonces:** convierte `'J'` a `'JN'`; nunca convierte `'J'` ni inválidos en `-1`. | UI | — | — |
| `tipo_estructura.COD.1` / `tipo_estructura.COD.2` | Estructura fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{JN, RF, F-10, F+10, SZ, BED, VN, CON, SE, DQ, -1}`. | Front / Back | `ALERTA` | `tipo_estructura` |
| `tipo_estructura.COD.3` / `tipo_estructura.COD.4` | Estructura sin dato (-1) en roca | **Dado:** `lito1 ∉ {OVD, QT}` válido<br>**Cuando:** `tipo_estructura = -1`<br>**Entonces:** advierte en `tipo_estructura`.<br>*Faltante o falla en `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `tipo_estructura` |
| `tipo_estructura.CRU.1` / `tipo_estructura.CRU.2` | Tipo SE con ángulos orientados medidos | **Dado:** `tipo_estructura = SE`<br>**Cuando:** algún campo en `{alfa, beta, dip, azimuth}` es numérico válido `≥ 0`<br>**Entonces:** advierte en cada ángulo afectado (`alfa` / `beta` / `dip` / `azimuth`).<br>*Faltante o falla en `tipo_estructura` → `INDETERMINADO`; ángulo faltante o inválido → `INDETERMINADO` en ese campo (`-1` es válido).* | Front / Back | `ADVERTENCIA` | `alfa` / `beta` / `dip` / `azimuth` |

*Reglas externas relacionadas:* `lito1.COD.3/.4` (`OVD/QT` con `{VN, BED, SZ}` en `§5`), `lito3.COD.5/.6` (`BED` en `INTRUSIVOS` en `§7`), `alfa.COD.3/.4` (`alfa = -1` en estructuras discretas en `§9`), `abertura.CRU.3/.4` (`SE` con `abertura > 0` en `§16`), `weathering.CRU.1/.2` (`SE` con `{CWC, RS}` en `§17`), `espesor.CRU.1/.2` (excepción `espesor > abertura` para `{RF, F-10, F+10, SZ, BED, VN}`) y `espesor.CRU.3/.4` (`SE` con `espesor > 0` en `§18`), y `relleno1.CRU.3/.4` (`SE` con relleno mineral en `§19`).

### 8.2. Casos de prueba

**Contexto base `BTe`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `tipo_estructura` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.tipo_estructura.001` | Campo obligatorio vacío | `(vacío)` | `BTe` | Queda vacío | `tipo_estructura.OBL.1` · VACIO (`COD.1`, `CRU.1` = `INDETERMINADO`) | `tipo_estructura.OBL.2` · VACIO | **No** |
| `TC.tipo_estructura.002` | Solo espacios equivale a vacío | `"   "` | `BTe` (Excel) | Recorta a vacío | `tipo_estructura.OBL.1` · VACIO | `tipo_estructura.OBL.2` · VACIO | **No** |
| `TC.tipo_estructura.003` | Códigos oficiales en roca (`JN`, `RF`, `F-10`, `F+10`, `SZ`, `VN`, `CON`, `DQ`) | `VN` | `BTe` (aplica igual a `JN`, `RF`, `F-10`, `F+10`, `SZ`, `CON`, `DQ`) | Acepta `VN` | — | — | Sí |
| `TC.tipo_estructura.004` | Normalización de minúsculas y espacios (`" dq "`) | `" dq "` | `BTe` (Excel; aplica igual a `Dq`, `" jn "`) | Muestra `DQ` | — | — | Sí |
| `TC.tipo_estructura.005` | `BED` válido en sedimentarias y advertido en intrusivos | `BED` | `BTe`; LGG y EST en `LMT/MBL/LMT_M` (sin alerta; en `MZB/MZB/MZB_EQ` emite `lito3.COD.5/.6` · ADVERTENCIA) | Acepta `BED` | — | — | Sí |
| `TC.tipo_estructura.006` | Código legado `F` o no oficial (`FBX`, `VE`, `"F +10"`) | `F` | `BTe` (Excel; igual `FBX`, `VE`, `"F +10"`) | Conserva literal | `tipo_estructura.COD.1` · ALERTA | `tipo_estructura.COD.2` · ALERTA | **No** |
| `TC.tipo_estructura.007` | Código `J` rechazado fuera de importación Excel | `J` | `BTe` (envío directo sin importación) | Conserva `J` | `tipo_estructura.COD.1` · ALERTA | `tipo_estructura.COD.2` · ALERTA | **No** |
| `TC.tipo_estructura.008` | Marcador `-1` en roca advierte (`COD.3/.4`) | `-1` | `BTe`; `alfa=-1, beta=-1, dip="", azimuth=""` | Acepta `-1` | `tipo_estructura.COD.3` · ADVERTENCIA | `tipo_estructura.COD.4` · ADVERTENCIA | Sí |
| `TC.tipo_estructura.009` | Marcador `-1` en cobertura `OVD` o `QT` sin advertencia | `-1` | `BTe` + `COv` (`OVD/OVD/OVD` en LGG y EST, `alfa=-1, beta=-1, dip="", azimuth=""`) | Acepta `-1` | — | — | Sí |
| `TC.tipo_estructura.010` | `-1` con `lito1` inválido deja `COD.3/.4` en `INDETERMINADO` | `-1` | `BTe` (Excel); `lito1=GD`, `alfa=-1, beta=-1, dip="", azimuth=""` | Conserva valores | — (en `tipo_estructura`; `lito1.COD.1` externa) | — (en `tipo_estructura`; `lito1.COD.2` externa) | **No** |
| `TC.tipo_estructura.011` | `SE` válido con ángulos `-1`/vacíos e indicadores en cero | `SE` | `BTe`; `alfa=-1, beta=-1, dip="", azimuth="", forma=6, rugosidad=1, jrc10=19, abertura=0.00, espesor=0.00, relleno1=-1` | Acepta `SE` | — | — | Sí |
| `TC.tipo_estructura.012` | `SE` con ángulo `alfa=45` o `beta=120` dispara `CRU.1/.2` | `SE` | `BTe`; `alfa=45, beta=-1, dip="", azimuth="", abertura=0.00, espesor=0.00, relleno1=-1` | Acepta | `tipo_estructura.CRU.1` · ADVERTENCIA (en `alfa`) | `tipo_estructura.CRU.2` · ADVERTENCIA (en `alfa`) | Sí |
| `TC.tipo_estructura.013` | `SE` con `abertura`, `espesor`, `relleno1` mineral o `CWC/RS` dispara externas | `SE` | `BTe`; `alfa=-1, beta=-1, dip="", azimuth="", weathering=RS, dureza_pared=R0, abertura=1.00, espesor=0.50, relleno1=ca` | Acepta | `abertura.CRU.3`, `weathering.CRU.1`, `espesor.CRU.3`, `relleno1.CRU.3` · ADVERTENCIAS (externas) | `abertura.CRU.4`, `weathering.CRU.2`, `espesor.CRU.4`, `relleno1.CRU.4` · ADVERTENCIAS (externas) | Sí |
| `TC.tipo_estructura.014` | Importar Excel convierte `" j "` en `JN` y conserva `F` (solo UI) | `" j "` / `F` | Importación Excel en grilla `LG EST` | `" j "` pasa a `JN`; `F` se conserva literal sin pasar a `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---

## 9. `alfa` — Ángulo Alfa de Estructura (°)

- **Columna BD:** `dbo.LogueoEstructural.Alpha` (`NUMERIC(6,2)`)
- **Tipo:** `NUMERIC(6,2)` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Alcance y formato:** valores válidos en `[0, 90]` o `-1` (`-1` = SIN INFORMACIÓN; equivalencias `-1.0`, `"-1.00"`). Fuera de `SE`, `RF`, `-1` y cobertura (`OVD`, `QT`), se espera medición entera de `alfa`.

### 9.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `alfa.OBL.1` / `alfa.OBL.2` | Alfa vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `alfa` |
| `alfa.LIM.1` | UI Alfa: formato decimal y carga Excel | **Cuando:** edita manualmente y confirma<br>**Entonces:** redondea a `2` decimales, admite `-1` y hasta `3` enteros (`0.00` a `999.99`), y rechaza negativos `≠ -1` sin aplicar *clamping* a `[0, 90]` ni rellenar vacíos.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor original tal cual, sin sustituir vacíos o `-1` por `45` ni recortar valores fuera de rango. | UI | — | — |
| `alfa.COD.1` / `alfa.LIM.2` | Alfa fuera de dominio (0–90 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser número en `[0, 90]` o `-1` exacto. | Front / Back | `ALERTA` | `alfa` |
| `alfa.COD.2` / `alfa.LIM.3` | Alfa no entero | **Dado:** `0 ≤ alfa ≤ 90` válido<br>**Cuando:** `alfa` tiene parte decimal distinta de `.00`<br>**Entonces:** advierte en `alfa`.<br>*Vacío, `-1` o fuera de `[0, 90]` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `alfa` |
| `alfa.COD.3` / `alfa.COD.4` | Alfa sin dato (-1) en estructura discreta | **Dado:** `lito1 ∉ {OVD, QT}` y `tipo_estructura ∈ {JN, F-10, F+10, SZ, BED, VN, CON, DQ}` válidos<br>**Cuando:** `alfa = -1`<br>**Entonces:** advierte en `alfa` (`RF`, `SE`, `-1`, `OVD` y `QT` no disparan esta regla).<br>*Faltante o falla en `lito1` o `tipo_estructura`, o `tipo_estructura = -1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `alfa` |

*Reglas externas relacionadas:* `profundidad.CRU.7/.8` (duplicado usa `alfa` a `1` dec. en `§4`), `tipo_estructura.CRU.1/.2` (`SE` con `alfa ≥ 0` en `§8`), `beta.CRU.1/.2` (`beta ≥ 0` con `alfa = -1` en `§10`), y `dip.CRU.1/.4` (consistencia `alfa`–`dip` en `§11`).

### 9.2. Casos de prueba

**Contexto base `BAl`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `alfa` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.alfa.001` | Campo obligatorio vacío | `(vacío)` | `BAl` (Excel) | Conserva vacío sin rellenar `45` | `alfa.OBL.1` · VACIO (`COD.2`, `COD.3`, `dip.CRU.3` = `INDETERMINADO`) | `alfa.OBL.2` · VACIO | **No** |
| `TC.alfa.002` | Solo espacios equivale a vacío | `"   "` | `BAl` (Excel) | Recorta a vacío | `alfa.OBL.1` · VACIO | `alfa.OBL.2` · VACIO | **No** |
| `TC.alfa.003` | Límites extremos válidos `0` y `90` | `0` | `BAl` (aplica igual con `90`) | Acepta `0` | — | — | Sí |
| `TC.alfa.004` | Marcador `-1` en decimal `"-1.00"` aceptado como `-1` | `-1.00` | `BAl` + `COv` (`OVD/OVD/OVD, tipo_estructura=-1, beta=-1, dip="", azimuth=""`) | Acepta `-1` | — | — | Sí |
| `TC.alfa.005` | Decimal no entero válido en rango (`45.5`) dispara `COD.2/LIM.3` | `45.5` | `BAl` | Acepta `45.50` sin redondear a `46` | `alfa.COD.2` · ADVERTENCIA | `alfa.LIM.3` · ADVERTENCIA | Sí |
| `TC.alfa.006` | Superior a `90` (`90.01` o `95`) no sufre *clamping* y falla | `90.01` | `BAl` (Excel; igual `95` en UI y Excel) | Conserva `90.01` sin recortar a `90` | `alfa.COD.1` · ALERTA (`COD.2` = `INDETERMINADO`) | `alfa.LIM.2` · ALERTA | **No** |
| `TC.alfa.007` | Negativo distinto de `-1` (`-2`) o texto (`"ANG"`) | `-2` | `BAl` (Excel; igual `"ANG"`) | Manual rechaza `-2`; Excel conserva literal | `alfa.COD.1` · ALERTA | `alfa.LIM.2` · ALERTA | **No** |
| `TC.alfa.008` | `-1` en estructura discreta en roca (`JN`, `VN`, `F+10`, `BED`) | `-1` | `BAl`; `beta=-1, dip="", azimuth=""` | Acepta `-1` | `alfa.COD.3` · ADVERTENCIA | `alfa.COD.4` · ADVERTENCIA | Sí |
| `TC.alfa.009` | `-1` en zona fracturada `RF`, `SE`, `tipo_estructura=-1` u `OVD/QT` | `-1` | `BAl`; `tipo_estructura=RF, beta=-1, dip="", azimuth=""` (igual en `SE`, `tipo_estructura=-1` u `OVD/QT`) | Acepta `-1` | — | — | Sí |
| `TC.alfa.010` | `-1` con `lito1` vacío o inválido deja `COD.3/.4` en `INDETERMINADO` | `-1` | `BAl` (Excel); `lito1=GD, beta=-1, dip="", azimuth=""` | Conserva valores | — (en `alfa`; `lito1.COD.1` externa) | — (en `alfa`; `lito1.COD.2` externa) | **No** |
| `TC.alfa.011` | `-1` manteniendo `beta=120` y `dip=42.50` dispara externas | `-1` | `BAl` (`tipo_estructura=JN, beta=120, dip=42.50`) | Acepta `-1` | `alfa.COD.3` · ADVERTENCIA<br>`beta.CRU.1` · ADVERTENCIA (externa en `beta`)<br>`dip.CRU.3` · ADVERTENCIA (externa en `dip`) | `alfa.COD.4` · ADVERTENCIA<br>`beta.CRU.2` · ADVERTENCIA (externa en `beta`)<br>`dip.CRU.4` · ADVERTENCIA (externa en `dip`) | Sí |
| `TC.alfa.012` | `alfa=45` con `tipo_estructura=SE` dispara `tipo_estructura.CRU.1/.2` | `45` | `BAl`; `tipo_estructura=SE, beta=-1, dip="", azimuth="", abertura=0.00, espesor=0.00, relleno1=-1` | Acepta `45` | `tipo_estructura.CRU.1` · ADVERTENCIA (en `alfa`) | `tipo_estructura.CRU.2` · ADVERTENCIA (en `alfa`) | Sí |
| `TC.alfa.013` | UI conserva `-1`, `95` y vacío en Excel sin sustituir por `45` (solo UI) | `(vacío)` / `-1` / `95` | Importación Excel en grilla `LG EST` | Conserva vacío, `-1` y `95` sin rellenar `45` ni recortar a `90` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 10. `beta` — Ángulo Beta de Estructura (°)

- **Columna BD:** `dbo.LogueoEstructural.Beta` (`NUMERIC(6,2)`)
- **Tipo:** `NUMERIC(6,2)` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Alcance y exclusión `R222`:** valores válidos en `[0, 360]` o `-1` (`-1` = sondaje no orientado o estructura sin medición de `beta`). A diferencia de `alfa`, `beta = -1` en roca **no** emite advertencia por sí solo, ya que en tramos sin línea de orientación se mide `alfa` con `beta = -1`. La antigua regla `R222` (cruce con línea de orientación de LGG) queda **excluida**, pues `orientacion` fue retirada de `02_01_LOGUEO_GENERAL_LGG.md`.

### 10.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `beta.OBL.1` / `beta.OBL.2` | Beta vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `beta` |
| `beta.LIM.1` | UI Beta: formato decimal y carga Excel | **Cuando:** edita manualmente y confirma<br>**Entonces:** redondea a `2` decimales, admite `-1` y hasta `3` enteros (`0.00` a `999.99`), y rechaza negativos `≠ -1` sin aplicar *clamping* a `[0, 360]`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor original sin sustituir vacíos, `-1` ni recortar valores fuera de rango. | UI | — | — |
| `beta.COD.1` / `beta.LIM.2` | Beta fuera de dominio (0–360 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser número en `[0, 360]` o `-1` exacto. | Front / Back | `ALERTA` | `beta` |
| `beta.COD.2` / `beta.LIM.3` | Beta no entero | **Dado:** `0 ≤ beta ≤ 360` válido<br>**Cuando:** `beta` tiene parte decimal distinta de `.00`<br>**Entonces:** advierte en `beta`.<br>*Vacío, `-1` o fuera de `[0, 360]` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `beta` |
| `beta.CRU.1` / `beta.CRU.2` | Beta informado sin Alfa (-1) | **Dado:** `alfa` y `beta` en dominio válido (`-1` o `≥ 0`)<br>**Cuando:** `beta ≥ 0` y `alfa = -1`<br>**Entonces:** advierte en `beta`.<br>*Faltante o fuera de rango en `alfa` o `beta` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `beta` |

*Reglas externas relacionadas:* `profundidad.CRU.7/.8` (duplicado usa `beta` a `1` dec. en `§4`), `tipo_estructura.CRU.1/.2` (`SE` con `beta ≥ 0` en `§8`), y `azimuth.CRU.3/.4` (azimuth informado sin `beta` en `§12`).

### 10.2. Casos de prueba

**Contexto base `BBe`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `beta` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.beta.001` | Campo obligatorio vacío | `(vacío)` | `BBe` (Excel) | Conserva vacío | `beta.OBL.1` · VACIO (`COD.2`, `CRU.1`, `azimuth.CRU.3` = `INDETERMINADO`) | `beta.OBL.2` · VACIO | **No** |
| `TC.beta.002` | Solo espacios equivale a vacío | `"   "` | `BBe` (Excel) | Recorta a vacío | `beta.OBL.1` · VACIO | `beta.OBL.2` · VACIO | **No** |
| `TC.beta.003` | Límites extremos válidos `0` y `360` | `360` | `BBe` (aplica igual con `0`) | Acepta `360` | — | — | Sí |
| `TC.beta.004` | Sondaje no orientado en roca (`alfa=45, dip=42.50, beta=-1, azimuth=""`) | `-1` | `BBe`; `azimuth=""` | Acepta `-1` | — | — | Sí |
| `TC.beta.005` | Decimal no entero válido en rango (`120.5`) dispara `COD.2/LIM.3` | `120.5` | `BBe` | Acepta `120.50` sin truncar a `120` | `beta.COD.2` · ADVERTENCIA | `beta.LIM.3` · ADVERTENCIA | Sí |
| `TC.beta.006` | Superior a `360` (`360.01` o `370`) no sufre *clamping* y falla | `360.01` | `BBe` (Excel; igual `370`) | Conserva literal sin recortar a `360` | `beta.COD.1` · ALERTA (`COD.2`, `CRU.1` = `INDETERMINADO`) | `beta.LIM.2` · ALERTA | **No** |
| `TC.beta.007` | Negativo distinto de `-1` (`-5`) o texto (`"NE"`) | `-5` | `BBe` (Excel; igual `"NE"`) | Manual rechaza `-5`; Excel conserva literal | `beta.COD.1` · ALERTA | `beta.LIM.2` · ALERTA | **No** |
| `TC.beta.008` | `beta ≥ 0` con `alfa = -1` dispara `CRU.1/.2` | `120` | `BBe`; `tipo_estructura=RF, alfa=-1, dip=""` (`RF` evita `alfa.COD.3`) | Acepta `120` | `beta.CRU.1` · ADVERTENCIA | `beta.CRU.2` · ADVERTENCIA | Sí |
| `TC.beta.009` | `beta = 0` con `alfa = -1` también dispara `CRU.1/.2` | `0` | `BBe`; `tipo_estructura=RF, alfa=-1, dip=""` | Acepta `0` | `beta.CRU.1` · ADVERTENCIA | `beta.CRU.2` · ADVERTENCIA | Sí |
| `TC.beta.010` | `beta ≥ 0` con `alfa` vacío o inválido deja `CRU.1/.2` en `INDETERMINADO` | `120` | `BBe` (Excel); `alfa=(vacío), dip=""` | Conserva `120` | — (en `beta`; `alfa.OBL.1` externa) | — (en `beta`; `alfa.OBL.2` externa) | **No** |
| `TC.beta.011` | `beta ≥ 0` con `tipo_estructura=SE` dispara `tipo_estructura.CRU.1/.2` | `120` | `BBe`; `tipo_estructura=SE, alfa=-1, dip="", azimuth="", abertura=0.00, espesor=0.00, relleno1=-1` | Acepta `120` | `tipo_estructura.CRU.1` · ADVERTENCIA (en `beta`)<br>`beta.CRU.1` · ADVERTENCIA | Idem | Sí |
| `TC.beta.012` | `beta ≥ 0` con `azimuth` vacío o `-1` permitido (campo calculado opcional) | `120` | `BBe`; `azimuth=""` (igual con `azimuth=-1`) | Acepta `120` | — | — | Sí |
| `TC.beta.013` | UI no recorta `370` a `360` ni rechaza decimales antes de Front (solo UI) | `370` / `120.5` | Edición manual e importación Excel en grilla `LG EST` | `370` visible con alerta; `120.5` pasa a `120.50` con advertencia | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 11. `dip` — Buzamiento Calculado / Orientado (°)

- **Columna BD:** `dbo.LogueoEstructural.Dip` (`NUMERIC(6,2)`)
- **Tipo:** `NUMERIC(6,2)` · **Origen:** cálculo / ingreso manual / Excel · **Obligatorio:** no (opcional en captura y en campañas `2025–2026` donde se calcula posteriormente) · **Admite `-1`:** sí
- **Alcance decimal y retiro `dip.CRU.1/.2`:** a diferencia de `alfa`, `dip` sí admite decimales (`0.00` a `90.00`) sin advertencia de no entero. Al ser un campo opcional que se calcula posteriormente a partir de `alfa`/`beta`, se retira `dip.CRU.1/.2` (*Alfa medido sin Dip calculado*): `alfa ≥ 0` con `dip` vacío o `-1` es válido sin advertencia.

### 11.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `dip.LIM.1` | UI Dip: formato decimal y carga Excel | **Cuando:** edita manualmente y confirma<br>**Entonces:** redondea a `2` decimales, admite vacío, `-1` y hasta `3` enteros (`0.00` a `999.99`), y rechaza negativos `≠ -1` sin aplicar *clamping* a `[0, 90]`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1` y decimales originales sin sustituirlos. | UI | — | — |
| `dip.COD.1` / `dip.LIM.2` | Dip fuera de dominio (0–90 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser número en `[0, 90]` o `-1` exacto (admite decimales). | Front / Back | `ALERTA` | `dip` |
| `dip.CRU.3` / `dip.CRU.4` | Dip informado sin Alfa (-1) | **Dado:** `tipo_estructura ≠ SE`, `alfa` en dominio válido (`-1` o `[0, 90]`) y `0 ≤ dip ≤ 90` válido<br>**Cuando:** `alfa = -1` y `dip ≥ 0`<br>**Entonces:** advierte en `dip`.<br>*`tipo_estructura = SE`, `alfa` vacío o inválido, o `dip` vacío/`-1`/inválido → `INDETERMINADO` (en `SE` ya lo cubre `tipo_estructura.CRU.1/.2`).* | Front / Back | `ADVERTENCIA` | `dip` |

*Reglas externas relacionadas:* `tipo_estructura.CRU.1/.2` (`SE` con `dip ≥ 0` advierte en `dip` en `§8`).

### 11.2. Casos de prueba

**Contexto base `BDi`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `dip` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.dip.001` | Vacío permitido cuando `alfa = -1` (`SE`, `RF` o cobertura) | `(vacío)` | `BDi` + `COv` (`OVD/OVD/OVD, tipo_estructura=-1, alfa=-1, beta=-1, azimuth=""`, igual con `RF` y `alfa=-1`) | Queda vacío | — | — | Sí |
| `TC.dip.002` | Marcador `-1` permitido cuando `alfa = -1` | `-1` | `BDi` + `COv` (`alfa=-1, beta=-1, azimuth=""`) | Acepta `-1` | — | — | Sí |
| `TC.dip.003` | Decimales válidos en `[0.00, 90.00]` sin advertencia de entero | `42.57` | `BDi` (aplica igual a `0.00` y `90.00`) | Acepta `42.57` | — | — | Sí |
| `TC.dip.004` | Redondeo manual a `2` decimales (`42.575 → 42.58`) (solo UI) | `42.575` | Edición manual en `BDi` | Redondea a `42.58` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | Sí |
| `TC.dip.005` | Superior a `90` (`90.01` o `95`) | `90.01` | `BDi` (Excel) | Conserva `90.01` sin recortar | `dip.COD.1` · ALERTA (`CRU.*` = `INDETERMINADO`) | `dip.LIM.2` · ALERTA | **No** |
| `TC.dip.006` | Negativo distinto de `-1` (`-0.01`, `-2`) o texto (`"N/A"`) | `-0.01` | `BDi` (Excel; igual `"N/A"`) | Manual rechaza negativos; Excel conserva literal | `dip.COD.1` · ALERTA | `dip.LIM.2` · ALERTA | **No** |
| `TC.dip.007` | `alfa ≥ 0` con `dip` vacío o `-1` permitido (campo opcional, regla `CRU.1/.2` retirada) | `(vacío)` | `BDi` (`alfa=45`; aplica igual con `dip=-1` o `alfa=0`) | Queda vacío / `-1` | — | — | Sí |
| `TC.dip.008` | `alfa = -1` con `dip ≥ 0` dispara `CRU.3/.4` | `42.50` | `BDi`; `tipo_estructura=RF, alfa=-1, beta=-1, azimuth=""` (aplica igual con `dip=0.00`) | Acepta `42.50` | `dip.CRU.3` · ADVERTENCIA | `dip.CRU.4` · ADVERTENCIA | Sí |
| `TC.dip.009` | `alfa` vacío o inválido suspende `CRU.3/.4` (`INDETERMINADO`) | `42.50` | `BDi` (Excel); `alfa=95` (o `alfa=""`) | Conserva valores | — (en `dip`; `alfa.COD.1` / `OBL.1` externa) | — (en `dip`; `alfa.LIM.2` / `OBL.2` externa) | **No** |
| `TC.dip.010` | `dip ≥ 0` con `tipo_estructura=SE` dispara `tipo_estructura.CRU.1/.2` | `42.50` | `BDi`; `tipo_estructura=SE, alfa=-1, beta=-1, azimuth="", abertura=0.00, espesor=0.00, relleno1=-1` | Acepta `42.50` | `tipo_estructura.CRU.1` · ADVERTENCIA (en `dip`; `dip.CRU.3` = `INDETERMINADO`) | Idem (`dip.CRU.4` = `INDETERMINADO`) | Sí |

---
## 12. `azimuth` — Dirección de Buzamiento / Azimut Calculado (°)

- **Columna BD:** `dbo.LogueoEstructural.Azimuth` (`NUMERIC(6,2)`)
- **Tipo:** `NUMERIC(6,2)` · **Origen:** cálculo / ingreso manual / Excel · **Obligatorio:** no (opcional en captura y en campañas `2025–2026` donde se calcula posteriormente) · **Admite `-1`:** sí
- **Alcance decimal y retiro `azimuth.CRU.1/.2`:** admite decimales en `[0.00, 360.00]` sin advertencia de no entero. Al ser un campo opcional que se calcula posteriormente desde `(alfa, beta)`, se retira `azimuth.CRU.1/.2` (*Beta medido sin Azimuth calculado*): `beta ≥ 0` con `azimuth` vacío o `-1` es válido sin advertencia.

### 12.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `azimuth.LIM.1` | UI Azimuth: formato decimal y carga Excel | **Cuando:** edita manualmente y confirma<br>**Entonces:** redondea a `2` decimales, admite vacío, `-1` y hasta `3` enteros (`0.00` a `999.99`), y rechaza negativos `≠ -1` sin aplicar *clamping* a `[0, 360]`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1` y decimales originales sin sustituirlos. | UI | — | — |
| `azimuth.COD.1` / `azimuth.LIM.2` | Azimuth fuera de dominio (0–360 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser número en `[0, 360]` o `-1` exacto (admite decimales). | Front / Back | `ALERTA` | `azimuth` |
| `azimuth.CRU.3` / `azimuth.CRU.4` | Azimuth informado sin Beta (-1) | **Dado:** `tipo_estructura ≠ SE`, `beta` en dominio válido (`-1` o `[0, 360]`) y `0 ≤ azimuth ≤ 360` válido<br>**Cuando:** `beta = -1` y `azimuth ≥ 0`<br>**Entonces:** advierte en `azimuth`.<br>*`tipo_estructura = SE`, `beta` vacío o inválido, o `azimuth` vacío/`-1`/inválido → `INDETERMINADO` (en `SE` ya lo cubre `tipo_estructura.CRU.1/.2`).* | Front / Back | `ADVERTENCIA` | `azimuth` |

*Reglas externas relacionadas:* `tipo_estructura.CRU.1/.2` (`SE` con `azimuth ≥ 0` advierte en `azimuth` en `§8`).

### 12.2. Casos de prueba

**Contexto base `BAz`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `azimuth` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.azimuth.001` | Vacío permitido en tramo no orientado (`beta = -1`) | `(vacío)` | `BAz`; `beta=-1` (`alfa=45, dip=42.50`) | Queda vacío | — | — | Sí |
| `TC.azimuth.002` | Marcador `-1` permitido cuando `beta = -1` | `-1` | `BAz`; `beta=-1` (`alfa=45, dip=42.50`) | Acepta `-1` | — | — | Sí |
| `TC.azimuth.003` | Decimales válidos en `[0.00, 360.00]` (`0.00`, `210.30`, `360.00`) | `210.30` | `BAz` (aplica igual con `0.00` y `360.00`) | Acepta `210.30` | — | — | Sí |
| `TC.azimuth.004` | Redondeo manual a `2` decimales (`210.305 → 210.31`) (solo UI) | `210.305` | Edición manual en `BAz` | Redondea a `210.31` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | Sí |
| `TC.azimuth.005` | Superior a `360` (`360.01` o `400`) | `360.01` | `BAz` (Excel) | Conserva `360.01` sin recortar | `azimuth.COD.1` · ALERTA (`CRU.*` = `INDETERMINADO`) | `azimuth.LIM.2` · ALERTA | **No** |
| `TC.azimuth.006` | Negativo distinto de `-1` (`-0.01`, `-2`) o texto (`"SE"`) | `-0.01` | `BAz` (Excel; igual `"SE"`) | Manual rechaza negativos; Excel conserva literal | `azimuth.COD.1` · ALERTA | `azimuth.LIM.2` · ALERTA | **No** |
| `TC.azimuth.007` | `beta ≥ 0` con `azimuth` vacío o `-1` permitido (campo opcional, regla `CRU.1/.2` retirada) | `(vacío)` | `BAz` (`beta=120`; aplica igual con `azimuth=-1` o `beta=0`) | Queda vacío / `-1` | — | — | Sí |
| `TC.azimuth.008` | `beta = -1` con `azimuth ≥ 0` dispara `CRU.3/.4` | `210.30` | `BAz`; `beta=-1` (aplica igual con `azimuth=0.00`) | Acepta `210.30` | `azimuth.CRU.3` · ADVERTENCIA | `azimuth.CRU.4` · ADVERTENCIA | Sí |
| `TC.azimuth.009` | `beta` vacío o inválido suspende `CRU.3/.4` (`INDETERMINADO`) | `210.30` | `BAz` (Excel); `beta=370` (o `beta=""`) | Conserva valores | — (en `azimuth`; `beta.COD.1` / `OBL.1` externa) | — (en `azimuth`; `beta.LIM.2` / `OBL.2` externa) | **No** |
| `TC.azimuth.010` | `azimuth ≥ 0` con `tipo_estructura=SE` dispara `tipo_estructura.CRU.1/.2` | `210.30` | `BAz`; `tipo_estructura=SE, alfa=-1, beta=-1, dip="", abertura=0.00, espesor=0.00, relleno1=-1` | Acepta `210.30` | `tipo_estructura.CRU.1` · ADVERTENCIA (en `azimuth`; `azimuth.CRU.3` = `INDETERMINADO`) | Idem (`azimuth.CRU.4` = `INDETERMINADO`) | Sí |

---

## 13. `forma` — Forma de la Estructura

- **Columna BD:** `dbo.LogueoEstructural.Forma` (`VARCHAR(50)`)
- **Tipo:** código entero cerrado de catálogo · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Catálogo oficial (`CatalogsModal` / `DATOS LG`):** `{1=Plano, 2=Curva, 3=Ondulada, 4=Escalonada, 5=Ambos (1+2+3+4), 6=Irregular, -1=Sin dato}`. Al validar, `"1.0"` o `" 1 "` normalizan a `1`; `{0, 7, 8, 9}` son inválidos.

**Tabla oficial `Rugosidad × Forma` (`DATOS LG`):**

| `rugosidad` | `forma` permitida sin advertencia |
|---|---|
| `1` | `{6}` |
| `2` | `{5, 6}` |
| `3` | `{4, 5}` |
| `4` | `{3, 4}` |
| `5` | `{2, 3}` |
| `6` | `{2}` |
| `7` | `{1, 2}` |
| `8` | `{1}` |
| `9` | `{1}` |
| `-1` | `{-1}` |

### 13.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `forma.OBL.1` / `forma.OBL.2` | Forma vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `forma` |
| `forma.LIM.1` | UI Forma: lista cerrada (1–6, -1), coherencia Rugosidad y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{1..6, -1}` (`Plano` a `Irregular` + `Sin dato`) y distingue vacío de `-1`; en estación interactiva restringe nuevas selecciones según la tabla `Rugosidad × Forma` (y solo `S/I` si `rugosidad = -1`), permitiendo corregir valores heredados.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1` y códigos fuera de rango (`7..9`) tal cual. | UI | — | — |
| `forma.COD.1` / `forma.LIM.2` | Forma fuera de catálogo (1–6 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser entero en `{1, 2, 3, 4, 5, 6}` o `-1` exacto. | Front / Back | `ALERTA` | `forma` |
| `forma.COD.2` / `forma.COD.3` | Forma sin dato (-1) en estructura | **Dado:** `lito1 ∉ {OVD, QT}` y `tipo_estructura ≠ SE` válidos<br>**Cuando:** `forma = -1`<br>**Entonces:** advierte en `forma`.<br>*Faltante o falla en `lito1` o `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `forma` |
| `forma.COD.4` / `forma.CRU.1` | Forma no corresponde a Rugosidad | **Dado:** `rugosidad ∈ {1..9}` y `forma ∈ {1..6}` válidos<br>**Cuando:** `forma` no pertenece al conjunto permitido por la tabla `Rugosidad × Forma` para esa `rugosidad`<br>**Entonces:** advierte en `forma`. *(Nota: corregir `STRUCT_FORMA_JRC10` en `qaQcRules.ts`, que actualmente invierte esta tabla sobre `forma × jrc10`).*<br>*Faltante, `-1` o fuera de catálogo en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `forma` |
| `forma.COD.5` / `forma.CRU.2` | Marcador -1 parcial entre Forma y Rugosidad | **Dado:** `forma` (`-1` o `1..6`) y `rugosidad` (`-1` o `1..9`) en dominio válido<br>**Cuando:** uno vale `-1` y el otro es positivo<br>**Entonces:** advierte en el campo con `-1`.<br>*Faltante o fuera de catálogo en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `forma` / `rugosidad` (campo con `-1`) |

### 13.2. Casos de prueba

**Contexto base `BFo`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `forma` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.forma.001` | Campo obligatorio vacío | `(vacío)` | `BFo` (Excel) | Conserva vacío sin rellenar `4` | `forma.OBL.1` · VACIO (`COD.4`, `COD.5` = `INDETERMINADO`) | `forma.OBL.2` · VACIO | **No** |
| `TC.forma.002` | Solo espacios equivale a vacío | `"   "` | `BFo` (Excel) | Recorta a vacío | `forma.OBL.1` · VACIO | `forma.OBL.2` · VACIO | **No** |
| `TC.forma.003` | Pares válidos extremos `1` (`rug=8..9`), intermedio `4` (`rug=4, jrc=11`) y `6` (`rug=1, jrc=19`) | `1` / `4` / `6` | `BFo` (para `4`: `rug=4, jrc=11`; para `6`: `rug=1, jrc=19`) | Acepta valor | — | — | Sí |
| `TC.forma.004` | Espacios externos y entero `.0` normalizados (`" 1 "`, `"6.0"`) | `" 1 "` | `BFo` (Excel; `"6.0"` con `rug=1, jrc=19`) | Muestra `1` | — | — | Sí |
| `TC.forma.005` | Códigos fuera de catálogo `0`, `7`, `8`, `9`, decimal `1.5`, `-2` o texto (`"Plano"`) | `7` | `BFo` (Excel; aplica igual a `0`, `8`, `9`, `1.5`, `-2`, `"Plano"`) | Conserva literal | `forma.COD.1` · ALERTA (`COD.4`, `COD.5` = `INDETERMINADO`) | `forma.LIM.2` · ALERTA | **No** |
| `TC.forma.006` | Desajuste `rugosidad=8 × forma=6` dispara `COD.4/CRU.1` | `6` | `BFo` (`rugosidad=8, jrc10=3`) | Acepta `6` | `forma.COD.4` · ADVERTENCIA | `forma.CRU.1` · ADVERTENCIA | Sí |
| `TC.forma.007` | Desajuste en frontera `rugosidad=6 × forma=3` (solo admite `{2}`) | `3` | `BFo`; `rugosidad=6, jrc10=7` | Acepta `3` | `forma.COD.4` · ADVERTENCIA | `forma.CRU.1` · ADVERTENCIA | Sí |
| `TC.forma.008` | `-1` permitido sin advertencia en `OVD/QT` o `tipo_estructura=SE` (ambos `-1`) | `-1` | `BFo` + `COv` (`rugosidad=-1, jrc10=-1`; igual `SE` con `rug=-1, jrc=-1, ab=-1, esp=-1, rel1=-1`) | Acepta `-1` | — | — | Sí |
| `TC.forma.009` | `-1` en roca con `JN` (ambos `forma=-1, rug=-1, jrc=-1`) dispara `COD.2/.3` | `-1` | `BFo`; `rugosidad=-1, jrc10=-1` | Acepta `-1` | `forma.COD.2` · ADVERTENCIA<br>`rugosidad.COD.2`, `jrc10.COD.2` · ADVERTENCIAS (externas) | Idem | Sí |
| `TC.forma.010` | `-1` parcial (`forma=-1` con `rugosidad=8`) acumula `COD.2/.3` y `COD.5/CRU.2` | `-1` | `BFo` (`rugosidad=8, jrc10=3`) | Acepta `-1` | `forma.COD.2` · ADVERTENCIA<br>`forma.COD.5` · ADVERTENCIA | `forma.COD.3` · ADVERTENCIA<br>`forma.CRU.2` · ADVERTENCIA | Sí |
| `TC.forma.011` | `-1` parcial en `SE` (`forma=-1, rugosidad=1`) dispara solo `COD.5/CRU.2` | `-1` | `BFo`; `tipo_estructura=SE, alfa=-1, beta=-1, dip="", azimuth="", rugosidad=1, jrc10=19, abertura=-1, espesor=-1, relleno1=-1` | Acepta `-1` | `forma.COD.5` · ADVERTENCIA (en `forma`) | `forma.CRU.2` · ADVERTENCIA (en `forma`) | Sí |
| `TC.forma.012` | Selector UI de `7` opciones `{1..6, -1}` sin expandir a `7..9` ni rellenar `4` en Excel (solo UI) | `(abrir lista)` / `""` | Captura manual e importación Excel | Lista `{1..6, -1}`; Excel vacío queda vacío | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 14. `rugosidad` — Índice de Rugosidad Visual (1 a 9)

- **Columna BD:** `dbo.LogueoEstructural.Rugosidad` (`VARCHAR(50)`)
- **Tipo:** código entero cerrado de catálogo · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Catálogo oficial (compartido con LGG y `CatalogsModal`):** `{1, 2, 3, 4, 5, 6, 7, 8, 9, -1}` (`1` = Muy rugosa/irregular; `9` = Muy lisa/pulida; `-1` = Sin información). No existe el código `0`.

### 14.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `rugosidad.OBL.1` / `rugosidad.OBL.2` | Rugosidad vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `rugosidad` |
| `rugosidad.LIM.1` | UI Rugosidad: lista cerrada (1–9, -1) y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{1..9, -1}` y distingue vacío de `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1`, `0`, decimales y textos fuera de catálogo tal cual, sin sustituirlos por `2` ni `-1`. | UI | — | — |
| `rugosidad.COD.1` / `rugosidad.LIM.2` | Rugosidad fuera de catálogo (1–9 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser entero en `{1, 2, 3, 4, 5, 6, 7, 8, 9}` o `-1` exacto. | Front / Back | `ALERTA` | `rugosidad` |
| `rugosidad.COD.2` / `rugosidad.COD.3` | Rugosidad sin dato (-1) en estructura | **Dado:** `lito1 ∉ {OVD, QT}` y `tipo_estructura ≠ SE` válidos<br>**Cuando:** `rugosidad = -1`<br>**Entonces:** advierte en `rugosidad`.<br>*Faltante o falla en `lito1` o `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `rugosidad` |

*Reglas externas relacionadas:* `forma.COD.4/CRU.1` (coherencia `Rugosidad × Forma` en `§13`), `forma.COD.5/CRU.2` (`-1` parcial entre `forma` y `rugosidad` en `§13`), `jrc10.COD.4/CRU.1` (coherencia `Rug./JRC` en `§15`), y `jrc10.COD.5/CRU.2` (`-1` parcial entre `rugosidad` y `jrc10` en `§15`).

### 14.2. Casos de prueba

**Contexto base `BRg`:** igual que `BFo`, con `forma=1, jrc10=3` (válido para `rugosidad=8`). Cada caso modifica solo lo indicado.

| ID | Caso | `rugosidad` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.rugosidad.001` | Campo obligatorio vacío | `(vacío)` | `BRg` (Excel) | Conserva vacío sin rellenar `2` | `rugosidad.OBL.1` · VACIO (`forma.COD.4/.5` y `jrc10.COD.4/.5` = `INDETERMINADO`) | `rugosidad.OBL.2` · VACIO | **No** |
| `TC.rugosidad.002` | Solo espacios equivale a vacío | `"   "` | `BRg` (Excel) | Recorta a vacío | `rugosidad.OBL.1` · VACIO | `rugosidad.OBL.2` · VACIO | **No** |
| `TC.rugosidad.003` | Límites extremos `1` (`forma=6, jrc10=19`) y `9` (`forma=1, jrc10=1`) | `1` / `9` | `BRg` (para `1`: `forma=6, jrc=19`; para `9`: `forma=1, jrc=1`) | Acepta `1` / `9` | — | — | Sí |
| `TC.rugosidad.004` | Espacios externos y entero `.0` desde Excel (`" 8 "`, `"8.0"`) | `"8.0"` | `BRg` (Excel; igual `" 8 "`) | Conserva válido | — | — | Sí |
| `TC.rugosidad.005` | Valor `0`, `10`, decimal `4.5`, `-2` o texto `"RUG"` fuera de catálogo | `0` | `BRg` (Excel; igual `10`, `4.5`, `-2`, `"RUG"`) | Conserva literal | `rugosidad.COD.1` · ALERTA (`forma.COD.4/.5` y `jrc10.COD.4/.5` = `INDETERMINADO`) | `rugosidad.LIM.2` · ALERTA | **No** |
| `TC.rugosidad.006` | Desajuste simultáneo con `forma` y `jrc10` (`rug=2` con `forma=1, jrc=3`) | `2` | `BRg` (`forma=1, jrc10=3`) | Acepta `2` | `forma.COD.4` · ADVERTENCIA (en `forma`)<br>`jrc10.COD.4` · ADVERTENCIA (en `jrc10`) | `forma.CRU.1` · ADVERTENCIA<br>`jrc10.CRU.1` · ADVERTENCIA | Sí |
| `TC.rugosidad.007` | `-1` permitido sin advertencia en `OVD/QT` o `tipo_estructura=SE` (todos `-1`) | `-1` | `BRg` + `COv` (igual `SE` con `forma=-1, jrc10=-1, ab=-1, esp=-1, rel1=-1`) | Acepta `-1` | — | — | Sí |
| `TC.rugosidad.008` | `-1` en roca con `JN` (cuando `forma=1, jrc10=3` quedan positivos) | `-1` | `BRg` (`forma=1, jrc10=3`) | Acepta `-1` | `rugosidad.COD.2` · ADVERTENCIA<br>`forma.COD.5` · ADVERTENCIA (en `rugosidad`)<br>`jrc10.COD.5` · ADVERTENCIA (en `rugosidad`) | `rugosidad.COD.3`, `forma.CRU.2`, `jrc10.CRU.2` · ADVERTENCIAS | Sí |
| `TC.rugosidad.009` | `-1` en `SE` cuando `forma=6` y `jrc10=19` quedan positivos | `-1` | `BRg`; `tipo_estructura=SE, alfa=-1, beta=-1, dip="", azimuth="", forma=6, jrc10=19, ab=-1, esp=-1, rel1=-1` | Acepta `-1` | `forma.COD.5`, `jrc10.COD.5` · ADVERTENCIAS (en `rugosidad`) | `forma.CRU.2`, `jrc10.CRU.2` · ADVERTENCIAS | Sí |
| `TC.rugosidad.010` | Selector UI de `10` opciones `{1..9, -1}` sin expandir vacío a `2` en Excel (solo UI) | `(abrir lista)` / `""` | Captura manual e importación Excel | Lista `{1..9, -1}`; Excel vacío queda vacío | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 15. `jrc10` — Coeficiente de Rugosidad de Barton JRC10 (0 a 20)

- **Columna BD:** `dbo.LogueoEstructural.JRC10` (`NUMERIC(5,2)`)
- **Tipo:** `NUMERIC(5,2)` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí

**Tabla oficial `Rug./JRC` (`DATOS LG`, compartida con LGG):**

| `rugosidad` | `jrc10` permitidos sin advertencia |
|---|---|
| `1` | `{19}` |
| `2` | `{15, 17}` |
| `3` | `{15, 17}` |
| `4` | `{11, 13}` |
| `5` | `{9, 11}` |
| `6` | `{7, 9}` |
| `7` | `{5, 7}` |
| `8` | `{3, 5}` |
| `9` | `{1, 3}` |
| `-1` | `{-1}` |

### 15.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `jrc10.OBL.1` / `jrc10.OBL.2` | JRC10 vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `jrc10` |
| `jrc10.LIM.1` | UI JRC10: formato decimal, sin clamping y carga Excel | **Cuando:** edita manualmente y confirma<br>**Entonces:** redondea a `2` decimales, admite `-1` y hasta `2` enteros (`0.00` a `99.99`), rechazando negativos `≠ -1` sin aplicar *clamping* a `[0, 20]` *(corregir encabezado visual `JNRC10` a `JRC10` en UI)*.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1`, `> 20` y texto tal cual, sin sustituirlos por `0` ni `10`. | UI | — | — |
| `jrc10.COD.1` / `jrc10.LIM.2` | JRC10 fuera de dominio (0–20 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser número en `[0, 20]` o `-1` exacto. | Front / Back | `ALERTA` | `jrc10` |
| `jrc10.COD.2` / `jrc10.COD.3` | JRC10 sin dato (-1) en estructura | **Dado:** `lito1 ∉ {OVD, QT}` y `tipo_estructura ≠ SE` válidos<br>**Cuando:** `jrc10 = -1`<br>**Entonces:** advierte en `jrc10`.<br>*Faltante o falla en `lito1` o `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `jrc10` |
| `jrc10.COD.4` / `jrc10.CRU.1` | JRC10 no corresponde a Rugosidad | **Dado:** `rugosidad ∈ {1..9}` y `0 ≤ jrc10 ≤ 20` válidos<br>**Cuando:** `jrc10` no coincide con la tabla `Rug./JRC` para esa `rugosidad`<br>**Entonces:** advierte en `jrc10`.<br>*Faltante, `-1` o fuera de dominio en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `jrc10` |
| `jrc10.COD.5` / `jrc10.CRU.2` | Marcador -1 parcial entre Rugosidad y JRC10 | **Dado:** `rugosidad` (`-1` o `1..9`) y `jrc10` (`-1` o `0..20`) válidos<br>**Cuando:** uno vale `-1` y el otro es `≥ 0`<br>**Entonces:** advierte en el campo con `-1`.<br>*Faltante o fuera de dominio en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `rugosidad` / `jrc10` (campo con `-1`) |

### 15.2. Casos de prueba

**Contexto base `BJrc`:** igual que `BFo`, con `forma=1, rugosidad=8` (pares válidos `3` y `5`). Cada caso modifica solo lo indicado.

| ID | Caso | `jrc10` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.jrc10.001` | Campo obligatorio vacío | `(vacío)` | `BJrc` (Excel) | Conserva vacío sin rellenar `10` | `jrc10.OBL.1` · VACIO (`COD.4`, `COD.5` = `INDETERMINADO`) | `jrc10.OBL.2` · VACIO | **No** |
| `TC.jrc10.002` | Solo espacios equivale a vacío | `"   "` | `BJrc` (Excel) | Recorta a vacío | `jrc10.OBL.1` · VACIO | `jrc10.OBL.2` · VACIO | **No** |
| `TC.jrc10.003` | Pares válidos extremos `9×1`, `8×3`, `1×19` y redondeo `3.004 → 3.00` | `3` / `3.004` | `BJrc` (igual `9×1` con `forma=1` y `1×19` con `forma=6`) | Acepta `3` / redondea `3.004 → 3.00` | — | — | Sí |
| `TC.jrc10.004` | En frontera de dominio `0` (`9×0`) y `20` (`1×20`) advierte por `Rug./JRC` | `0` / `20` | `BJrc`; `rugosidad=9, forma=1` (para `20`: `rug=1, forma=6`) | Acepta `0` / `20` | `jrc10.COD.4` · ADVERTENCIA | `jrc10.CRU.1` · ADVERTENCIA | Sí |
| `TC.jrc10.005` | Superior a `20` (`20.01`, `25`), `-2` o texto (`"ABC"`) | `20.01` | `BJrc` (Excel; igual `25`, `-2`, `"ABC"`) | Manual admite hasta `99.99` sin clamping; Excel conserva literal | `jrc10.COD.1` · ALERTA (`COD.4`, `COD.5` = `INDETERMINADO`) | `jrc10.LIM.2` · ALERTA | **No** |
| `TC.jrc10.006` | Desajuste `rugosidad=8 × jrc10=11` o decimal intermedio `4 × 12.50` | `11` | `BJrc` (`rugosidad=8`; igual `rug=4, forma=4, jrc10=12.50`) | Acepta `11` | `jrc10.COD.4` · ADVERTENCIA | `jrc10.CRU.1` · ADVERTENCIA | Sí |
| `TC.jrc10.007` | `-1` permitido sin advertencia en `OVD/QT` o `SE` (ambos `-1`) | `-1` | `BJrc` + `COv` (igual `SE` con `forma=-1, rug=-1, ab=-1, esp=-1, rel1=-1`) | Acepta `-1` | — | — | Sí |
| `TC.jrc10.008` | `-1` en `jrc10` con `rugosidad=8` en roca (`JN`) acumula `COD.2/.3` y `COD.5/CRU.2` | `-1` | `BJrc` (`rugosidad=8`) | Acepta `-1` | `jrc10.COD.2` · ADVERTENCIA<br>`jrc10.COD.5` · ADVERTENCIA | `jrc10.COD.3` · ADVERTENCIA<br>`jrc10.CRU.2` · ADVERTENCIA | Sí |
| `TC.jrc10.009` | `-1` parcial aislado con `tipo_estructura=SE` (`rugosidad=8, jrc10=-1`) | `-1` | `BJrc`; `tipo_estructura=SE, alfa=-1, beta=-1, dip="", azimuth="", forma=1, rugosidad=8, ab=-1, esp=-1, rel1=-1` | Acepta `-1` | `jrc10.COD.5` · ADVERTENCIA (en `jrc10`) | `jrc10.CRU.2` · ADVERTENCIA (en `jrc10`) | Sí |
| `TC.jrc10.010` | `jrc10=-1` con `rugosidad` vacío o inválido suspende `COD.4` y `COD.5` | `-1` | `BJrc` (Excel); `rugosidad=10, forma=1` | Conserva literal | `jrc10.COD.2` · ADVERTENCIA (`rugosidad.COD.1` externa; `COD.4/.5` = `INDETERMINADO`) | `jrc10.COD.3` · ADVERTENCIA (`rugosidad.LIM.2` externa) | **No** |

---
## 16. `abertura` — Abertura de la Discontinuidad (mm)

- **Columna BD:** `dbo.LogueoEstructural.Abertura` (`NUMERIC(10,2)`)
- **Tipo:** `NUMERIC(10,2)` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Unidad y escala:** medida en milímetros (`mm`); al comparar contra la longitud de corrida `(a - de)` (en metros), esta se convierte mediante `(a - de) * 1000`.

### 16.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `abertura.OBL.1` / `abertura.OBL.2` | Abertura vacía | **Entonces:** no debe estar vacío; acepta `-1` (`0.00` es válido). | Front / Back | `VACIO` | `abertura` |
| `abertura.LIM.1` | UI Abertura: formato decimal y carga Excel | **Cuando:** edita manualmente y confirma<br>**Entonces:** redondea a `2` decimales, admite `-1` y hasta `4` enteros (`0.00` a `9999.99`), y rechaza negativos `≠ -1` sin convertir a `0`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1`, negativos y texto tal cual. | UI | — | — |
| `abertura.COD.1` / `abertura.LIM.2` | Abertura negativa o no numérica | **Cuando:** no está vacío ni vale `-1`<br>**Entonces:** debe ser número `≥ 0`. | Front / Back | `ALERTA` | `abertura` |
| `abertura.COD.2` / `abertura.COD.3` | Abertura sin dato (-1) en estructura | **Dado:** `lito1 ∉ {OVD, QT}` y `tipo_estructura ≠ SE` válidos<br>**Cuando:** `abertura = -1`<br>**Entonces:** advierte en `abertura`.<br>*Faltante o falla en `lito1` o `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |
| `abertura.CRU.1` / `abertura.CRU.2` | Abertura excede longitud de corrida | **Dado:** `0 ≤ de < a` y `abertura ≥ 0` válidos<br>**Cuando:** `abertura > (a - de) * 1000`<br>**Entonces:** advierte en `abertura`.<br>*Faltante, `-1` o inválido en `de`, `a` o `abertura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |
| `abertura.CRU.3` / `abertura.CRU.4` | Abertura positiva con estructura SE | **Dado:** `tipo_estructura = SE` y `abertura ≥ 0` válidos<br>**Cuando:** `abertura > 0`<br>**Entonces:** advierte en `abertura`.<br>*Faltante, `-1` o falla en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |
| `abertura.CRU.5` / `abertura.CRU.6` | Abertura en cero con espesor mayor a cero | **Dado:** `abertura = 0` y `espesor > 0` válidos<br>**Cuando:** coexisten en la misma fila<br>**Entonces:** advierte en `abertura`.<br>*Faltante, `-1` o negativo inválido en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |
| `abertura.CRU.7` / `abertura.CRU.8` | Abertura en cero con relleno mineral | **Dado:** `abertura = 0`, `tipo_estructura ≠ SE` y `relleno1 ∈ {ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}` válidos<br>**Cuando:** existe un relleno mineral (excluidos `cwf` y `-1`)<br>**Entonces:** advierte en `abertura`.<br>*Faltante, `-1` o falla en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |

*Reglas externas relacionadas:* `espesor.CRU.1/.2` (`espesor > abertura` excepto en `{RF, F-10, F+10, SZ, BED, VN}` en `§18`).

### 16.2. Casos de prueba

**Contexto base `BAb`:** `Ferrobamba`, fila en `de=0.00, a=1.50` (`1500 mm`), `profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `abertura` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.abertura.001` | Campo obligatorio vacío | `(vacío)` | `BAb` (Excel) | Conserva vacío sin convertir a `0` | `abertura.OBL.1` · VACIO (`CRU.*`, `espesor.CRU.1` = `INDETERMINADO`) | `abertura.OBL.2` · VACIO | **No** |
| `TC.abertura.002` | Solo espacios equivale a vacío | `"   "` | `BAb` (Excel) | Recorta a vacío | `abertura.OBL.1` · VACIO | `abertura.OBL.2` · VACIO | **No** |
| `TC.abertura.003` | `0.00` válido con `espesor=0.00` y `relleno1=cwf` (y redondeo `1.235 → 1.24`) | `0.00` / `1.235` | `BAb`; `espesor=0.00, relleno1=cwf` (para `1.235`: manual en `BAb`) | Acepta `0.00` / redondea `1.24` | — | — | Sí |
| `TC.abertura.004` | Límite físico exacto `1500.00 mm` igual a corrida `1.50 m` | `1500.00` | `BAb` | Acepta `1500.00` | — | — | Sí |
| `TC.abertura.005` | Negativo inválido `-0.01` o texto `"0,5mm"` | `-0.01` | `BAb` (Excel; igual `"0,5mm"`) | Manual rechaza negativos; Excel conserva literal | `abertura.COD.1` · ALERTA (`CRU.*` = `INDETERMINADO`) | `abertura.LIM.2` · ALERTA | **No** |
| `TC.abertura.006` | Excede longitud del tramo (`1500.01 mm > 1.50 m`) | `1500.01` | `BAb` | Acepta `1500.01` | `abertura.CRU.1` · ADVERTENCIA | `abertura.CRU.2` · ADVERTENCIA | Sí |
| `TC.abertura.007` | `abertura > 0` con `tipo_estructura=SE` (`CRU.3/.4`) | `0.50` | `BAb`; `tipo_estructura=SE, alfa=-1, beta=-1, dip="", azimuth="", espesor=0.00, relleno1=-1` | Acepta `0.50` | `abertura.CRU.3` · ADVERTENCIA | `abertura.CRU.4` · ADVERTENCIA | Sí |
| `TC.abertura.008` | `abertura = 0` con `espesor=0.50 > 0` y `relleno1=ca` en `VN` | `0.00` | `BAb`; `tipo_estructura=VN, espesor=0.50, relleno1=ca` (`VN` exime `espesor > abertura`) | Acepta `0.00` | `abertura.CRU.5` · ADVERTENCIA<br>`abertura.CRU.7` · ADVERTENCIA | `abertura.CRU.6` · ADVERTENCIA<br>`abertura.CRU.8` · ADVERTENCIA | Sí |
| `TC.abertura.009` | `abertura = 0` con `espesor=0.00` y `relleno1=ca` dispara solo `CRU.7/.8` | `0.00` | `BAb`; `espesor=0.00, relleno1=ca` | Acepta `0.00` | `abertura.CRU.7` · ADVERTENCIA<br>`espesor.CRU.5` · ADVERTENCIA (externa en `espesor`) | `abertura.CRU.8` · ADVERTENCIA<br>`espesor.CRU.6` · ADVERTENCIA (externa) | Sí |
| `TC.abertura.010` | `-1` permitido sin advertencia en `OVD/QT` o `tipo_estructura=SE` | `-1` | `BAb` + `COv` (igual `SE` con `espesor=-1, relleno1=-1`) | Acepta `-1` | — | — | Sí |
| `TC.abertura.011` | `-1` en roca con `JN` dispara `COD.2/.3` (`espesor=-1`) | `-1` | `BAb`; `espesor=-1` | Acepta `-1` | `abertura.COD.2` · ADVERTENCIA<br>`espesor.COD.2`, `espesor.CRU.7` · ADVERTENCIAS (externas) | Idem | Sí |

---
## 17. `weathering` — Grado de Intemperismo de Pared

- **Columna BD:** `dbo.LogueoEstructural.GradoIntemperismo` (`VARCHAR(50)`)
- **Tipo:** código cerrado de catálogo · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Catálogo oficial (compartido con LGG):** `{UWF, SWD, MWM, HWA, CWC, RS, -1}` (`UWF`=Fresco, `SWD`=Ligeramente intemperizado, `MWM`=Moderadamente intemperizado, `HWA`=Altamente intemperizado, `CWC`=Completamente intemperizado, `RS`=Suelo residual, `-1`=SIN INFORMACIÓN; recortar espacios externos y pasar a mayúsculas sin alerta).

### 17.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `weathering.OBL.1` / `weathering.OBL.2` | Weathering vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `weathering` |
| `weathering.LIM.1` | UI Weathering: lista cerrada, guardas ISRM y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{UWF, SWD, MWM, HWA, CWC, RS, -1}` y distingue vacío de `-1`; en estación interactiva deshabilita nuevas selecciones con contradicción extrema contra `dureza_pared` (`ALERTA`: `UWF` con `R0`, `RS` con `R2..R6`) y advierte `CWC/RS` en `SE`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor original sin sustituir inválidos o vacíos por `UWF` ni `-1`. | UI | — | — |
| `weathering.COD.1` / `weathering.LIM.2` | Weathering fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{UWF, SWD, MWM, HWA, CWC, RS, -1}`. | Front / Back | `ALERTA` | `weathering` |
| `weathering.COD.2` / `weathering.COD.3` | Weathering sin dato (-1) en roca | **Dado:** `lito1 ∉ {OVD, QT}` válido<br>**Cuando:** `weathering = -1`<br>**Entonces:** advierte en `weathering` (aplica también con `tipo_estructura = SE`).<br>*Faltante o falla en `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `weathering` |
| `weathering.CRU.1` / `weathering.CRU.2` | Weathering CWC/RS con estructura SE | **Dado:** `tipo_estructura = SE` y `weathering ∈ {UWF, SWD, MWM, HWA, CWC, RS}` válidos<br>**Cuando:** `weathering ∈ {CWC, RS}`<br>**Entonces:** advierte en `weathering`.<br>*Faltante, `-1` o inválido en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `weathering` |

*Reglas externas relacionadas:* `lito1.COD.3/.4` (`OVD/QT` con `UWF` advierte en `lito1` en `§5`), `relleno1.CRU.1/.2` (`cwf` con `{CWC, RS}` en `§19`), y `dureza_pared.CRU.1/.4` (matriz `dureza_pared × weathering` en `§21`, cuyas incompatibilidades leves advierten en `weathering` y las contradicciones extremas emiten `ALERTA` en `dureza_pared`).

### 17.2. Casos de prueba

**Contexto base `BWe`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `weathering` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.weathering.001` | Campo obligatorio vacío | `(vacío)` | `BWe` (Excel) | Conserva vacío sin rellenar `UWF` | `weathering.OBL.1` · VACIO (`CRU.1`, `dureza_pared.CRU.*` = `INDETERMINADO`) | `weathering.OBL.2` · VACIO | **No** |
| `TC.weathering.002` | Solo espacios equivale a vacío | `"   "` | `BWe` (Excel) | Recorta a vacío | `weathering.OBL.1` · VACIO | `weathering.OBL.2` · VACIO | **No** |
| `TC.weathering.003` | Códigos oficiales compatibles con `dureza_pared` (`SWD/R3`, `MWM/R3`, `UWF/R5`) | `SWD` / `MWM` | `BWe` (para `UWF`: `dureza_pared=R5`) | Acepta código | — | — | Sí |
| `TC.weathering.004` | Normalización de minúsculas y espacios (`" mwm "`) | `" mwm "` | `BWe` (Excel) | Muestra `MWM` | — | — | Sí |
| `TC.weathering.005` | Código fuera de catálogo (`W1`, `"3"`, `"U WF"`) | `W1` | `BWe` (Excel; igual `"3"` y `"U WF"`) | Conserva literal | `weathering.COD.1` · ALERTA | `weathering.LIM.2` · ALERTA | **No** |
| `TC.weathering.006` | `-1` permitido sin advertencia en `OVD/QT` | `-1` | `BWe` + `COv` | Acepta `-1` | — | — | Sí |
| `TC.weathering.007` | `-1` en roca con `JN` o con `SE` dispara `COD.2/.3` | `-1` | `BWe` (aplica igual en `SE` con `abertura=0.00, espesor=0.00, relleno1=-1`) | Acepta `-1` | `weathering.COD.2` · ADVERTENCIA | `weathering.COD.3` · ADVERTENCIA | Sí |
| `TC.weathering.008` | `CWC` o `RS` con `tipo_estructura=SE` y `dureza_pared=R0` dispara `CRU.1/.2` | `CWC` | `BWe`; `tipo_estructura=SE, alfa=-1, beta=-1, dip="", azimuth="", abertura=0.00, espesor=0.00, relleno1=-1, dureza_pared=R0` (igual `RS`) | Acepta `CWC` | `weathering.CRU.1` · ADVERTENCIA | `weathering.CRU.2` · ADVERTENCIA | Sí |
| `TC.weathering.009` | `UWF` en `OVD` o `QT` dispara `lito1.COD.3/.4` | `UWF` | `BWe` + `COv`; `weathering=UWF` | Acepta `UWF` | `lito1.COD.3` · ADVERTENCIA (externa en `lito1`) | `lito1.COD.4` · ADVERTENCIA (externa en `lito1`) | Sí |
| `TC.weathering.010` | Contradicción extrema `RS + R2` o `UWF + R0` dispara `dureza_pared.CRU.1/.2` | `RS` | `BWe`; `dureza_pared=R2` (`R0 + UWF` igual) | Acepta `RS` | `dureza_pared.CRU.1` · ALERTA (externa en `dureza_pared`) | `dureza_pared.CRU.2` · ALERTA (externa en `dureza_pared`) | **No** |
| `TC.weathering.011` | Desajuste de matriz `CWC + R4` advierte en `weathering` | `CWC` | `BWe`; `dureza_pared=R4` | Acepta `CWC` | `dureza_pared.CRU.3` · ADVERTENCIA (externa en `weathering`) | `dureza_pared.CRU.4` · ADVERTENCIA (externa en `weathering`) | Sí |

---

## 18. `espesor` — Espesor del Relleno (mm)

- **Columna BD:** `dbo.LogueoEstructural.EspesorRelleno` (`NUMERIC(10,2)`)
- **Tipo:** `NUMERIC(10,2)` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Unidad y escala:** medida en milímetros (`mm`); cuando se compara contra la longitud del tramo `(a - de)` (en metros), esta se convierte mediante `(a - de) * 1000`.

### 18.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `espesor.OBL.1` / `espesor.OBL.2` | Espesor vacío | **Entonces:** no debe estar vacío; acepta `-1` (`0.00` es válido). | Front / Back | `VACIO` | `espesor` |
| `espesor.LIM.1` | UI Espesor: formato decimal y carga Excel | **Cuando:** edita manualmente y confirma<br>**Entonces:** redondea a `2` decimales, admite `-1` y hasta `4` enteros (`0.00` a `9999.99`), y rechaza negativos `≠ -1` sin convertir a `0`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1`, negativos y texto tal cual. | UI | — | — |
| `espesor.COD.1` / `espesor.LIM.2` | Espesor negativo o no numérico | **Cuando:** no está vacío ni vale `-1`<br>**Entonces:** debe ser número `≥ 0`. | Front / Back | `ALERTA` | `espesor` |
| `espesor.COD.2` / `espesor.COD.3` | Espesor sin dato (-1) en estructura | **Dado:** `lito1 ∉ {OVD, QT}` y `tipo_estructura ≠ SE` válidos<br>**Cuando:** `espesor = -1`<br>**Entonces:** advierte en `espesor`.<br>*Faltante o falla en `lito1` o `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `espesor` |
| `espesor.CRU.1` / `espesor.CRU.2` | Espesor excede abertura sin estructura exenta | **Dado:** `abertura ≥ 0`, `espesor ≥ 0` y `tipo_estructura` válidos (`tipo_estructura ≠ -1`)<br>**Cuando:** `espesor > abertura` y `tipo_estructura ∉ {RF, F-10, F+10, SZ, BED, VN}`<br>**Entonces:** emite alerta en `espesor`.<br>*Faltante, `-1` o inválido en `abertura`, `espesor` o `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `espesor` |
| `espesor.CRU.3` / `espesor.CRU.4` | Espesor positivo con estructura SE | **Dado:** `tipo_estructura = SE` y `espesor ≥ 0` válidos<br>**Cuando:** `espesor > 0`<br>**Entonces:** advierte en `espesor`.<br>*Faltante, `-1` o falla en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `espesor` |
| `espesor.CRU.5` / `espesor.CRU.6` | Espesor en cero con relleno mineral | **Dado:** `espesor = 0`, `tipo_estructura ≠ SE` y `relleno1 ∈ {ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}` válidos<br>**Cuando:** existe relleno mineral (excluidos `cwf` y `-1`)<br>**Entonces:** advierte en `espesor`.<br>*Faltante, `-1` o falla en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `espesor` |
| `espesor.CRU.7` / `espesor.CRU.8` | Marcador -1 parcial entre Abertura y Espesor | **Dado:** `abertura` (`-1` o `≥ 0`) y `espesor` (`-1` o `≥ 0`) en dominio válido<br>**Cuando:** uno vale `-1` y el otro es `≥ 0`<br>**Entonces:** advierte en el campo con `-1`.<br>*Faltante o negativo inválido en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` / `espesor` (campo con `-1`) |
| `espesor.CRU.9` / `espesor.CRU.10` | Espesor excede longitud de corrida | **Dado:** `0 ≤ de < a` y `espesor ≥ 0` válidos<br>**Cuando:** `espesor > (a - de) * 1000`<br>**Entonces:** advierte en `espesor`.<br>*Faltante, `-1` o inválido en `de`, `a` o `espesor` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `espesor` |

*Reglas externas relacionadas:* `abertura.CRU.5/.6` (`abertura = 0` con `espesor > 0` en `§16`), y `relleno1.CRU.5/.6` (`{cwf, -1}` con `espesor > 0` en `§19`).

### 18.2. Casos de prueba

**Contexto base `BEs`:** `Ferrobamba`, fila en `de=0.00, a=1.50` (`1500 mm`), `profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `espesor` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.espesor.001` | Campo obligatorio vacío | `(vacío)` | `BEs` (Excel) | Conserva vacío sin pasar a `0` | `espesor.OBL.1` · VACIO (`CRU.*`, `abertura.CRU.5`, `relleno1.CRU.5` = `INDETERMINADO`) | `espesor.OBL.2` · VACIO | **No** |
| `TC.espesor.002` | Solo espacios equivale a vacío | `"   "` | `BEs` (Excel) | Recorta a vacío | `espesor.OBL.1` · VACIO | `espesor.OBL.2` · VACIO | **No** |
| `TC.espesor.003` | `0.00` válido con `relleno1=cwf` (y límite `espesor = abertura = 1.00`) | `0.00` / `1.00` | `BEs`; para `0.00`: `relleno1=cwf` (para `1.00`: `abertura=1.00`) | Acepta valor | — | — | Sí |
| `TC.espesor.004` | Redondeo manual a `2` decimales (`0.505 → 0.51`) (solo UI) | `0.505` | Edición manual en `BEs` | Redondea a `0.51` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | Sí |
| `TC.espesor.005` | Negativo inválido `-0.01` o texto `"0.5mm"` | `-0.01` | `BEs` (Excel; igual `"0.5mm"`) | Manual rechaza negativos; Excel conserva literal | `espesor.COD.1` · ALERTA | `espesor.LIM.2` · ALERTA | **No** |
| `TC.espesor.006` | `espesor > abertura` en junta `JN` (o `CON`, `DQ`) emite alerta | `1.50` | `BEs` (`abertura=1.00, tipo_estructura=JN`; aplica igual en `CON`, `DQ`) | Acepta `1.50` | `espesor.CRU.1` · ALERTA | `espesor.CRU.2` · ALERTA | **No** |
| `TC.espesor.007` | Excepción `espesor > abertura` en `{RF, F-10, F+10, SZ, BED, VN}` | `2.00` | `BEs`; `tipo_estructura=VN, abertura=1.00` (igual `RF, F-10, F+10, SZ, BED`) | Acepta `2.00` | — | — | Sí |
| `TC.espesor.008` | `espesor > 0` con `tipo_estructura=SE` (`CRU.3/.4`) | `0.50` | `BEs`; `tipo_estructura=SE, alfa=-1, beta=-1, dip="", azimuth="", abertura=0.50, relleno1=-1` | Acepta `0.50` | `espesor.CRU.3` · ADVERTENCIA<br>`abertura.CRU.3`, `relleno1.CRU.5` · ADVERTENCIAS (externas) | Idem | Sí |
| `TC.espesor.009` | `espesor = 0` con relleno mineral `ca` y `abertura=1.00` | `0.00` | `BEs` (`abertura=1.00, relleno1=ca`) | Acepta `0.00` | `espesor.CRU.5` · ADVERTENCIA | `espesor.CRU.6` · ADVERTENCIA | Sí |
| `TC.espesor.010` | Excede longitud de corrida (`1500.01 mm > 1.50 m`) | `1500.01` | `BEs`; `tipo_estructura=SZ, abertura=1500.01` (`SZ` exime `CRU.1` si `abertura` menor) | Acepta `1500.01` | `espesor.CRU.9` · ADVERTENCIA | `espesor.CRU.10` · ADVERTENCIA | Sí |
| `TC.espesor.011` | `-1` permitido sin advertencia en `OVD/QT` o `tipo_estructura=SE` (`abertura=-1`) | `-1` | `BEs` + `COv` (igual `SE` con `abertura=-1, relleno1=-1`) | Acepta `-1` | — | — | Sí |
| `TC.espesor.012` | `-1` parcial (`espesor=-1` con `abertura=1.00` en roca `JN`) | `-1` | `BEs` (`abertura=1.00`) | Acepta `-1` | `espesor.COD.2` · ADVERTENCIA<br>`espesor.CRU.7` · ADVERTENCIA | `espesor.COD.3` · ADVERTENCIA<br>`espesor.CRU.8` · ADVERTENCIA | Sí |
| `TC.espesor.013` | `espesor > abertura` cuando `tipo_estructura = -1` deja `CRU.1/.2` en `INDETERMINADO` | `1.50` | `BEs`; `tipo_estructura=-1, alfa=-1, beta=-1, dip="", azimuth="", abertura=1.00` | Acepta `1.50` | — (en `espesor`; `tipo_estructura.COD.3` externa) | — (en `espesor`; `tipo_estructura.COD.4` externa) | Sí |

---
## 19. `relleno1` — Tipo de Mineral de Relleno Primario

- **Columna BD:** `dbo.LogueoEstructural.TipoRelleno1` (`VARCHAR(100)`)
- **Tipo:** código cerrado de catálogo · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Catálogo oficial (compartido con LGG y `CatalogsModal`):** `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, cwf, -1}` (`Blandos`: `ca, sand, ch, cl, gy, RXF, GOU, PAT`; `Duros`: `FBX, SIO, QZ, SU, OX, ep`; `Sin relleno`: `cwf`; `-1`: sin información / no aplica). Recortar espacios externos y normalizar a la grafía oficial del catálogo sin distinguir mayúsculas ni minúsculas, sin emitir alerta.

### 19.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `relleno1.OBL.1` / `relleno1.OBL.2` | Relleno 1 vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `relleno1` |
| `relleno1.LIM.1` | UI Relleno 1: lista cerrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo los `16` valores `{ca..cwf, -1}` y distingue vacío de `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1` y códigos fuera de catálogo tal cual, sin sustituirlos por `cwf` ni `-1`. | UI | — | — |
| `relleno1.COD.1` / `relleno1.LIM.2` | Relleno 1 fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, cwf, -1}`. | Front / Back | `ALERTA` | `relleno1` |
| `relleno1.COD.2` / `relleno1.COD.3` | Relleno 1 sin dato (-1) en estructura | **Dado:** `lito1 ∉ {OVD, QT}` y `tipo_estructura ≠ SE` válidos<br>**Cuando:** `relleno1 = -1`<br>**Entonces:** advierte en `relleno1`.<br>*Faltante o falla en `lito1` o `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `relleno1` |
| `relleno1.CRU.1` / `relleno1.CRU.2` | Relleno cwf con weathering CWC/RS | **Dado:** `weathering ∈ {CWC, RS}` válido<br>**Cuando:** `relleno1 = cwf`<br>**Entonces:** advierte en `relleno1`.<br>*Faltante, `-1` o falla en `weathering` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `relleno1` |
| `relleno1.CRU.3` / `relleno1.CRU.4` | Relleno mineral con estructura SE | **Dado:** `tipo_estructura = SE` válido<br>**Cuando:** `relleno1 ∈ {ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}`<br>**Entonces:** advierte en `relleno1`.<br>*Faltante o falla en `tipo_estructura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `relleno1` |
| `relleno1.CRU.5` / `relleno1.CRU.6` | Relleno 1 en cwf/-1 con espesor > 0 | **Dado:** `espesor > 0` numérico válido<br>**Cuando:** `relleno1 ∈ {cwf, -1}`<br>**Entonces:** advierte en `relleno1`.<br>*Faltante, `-1` o negativo inválido en `espesor` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `relleno1` |

*Reglas externas relacionadas:* `abertura.CRU.7/.8` (`abertura = 0` con relleno mineral en `§16`), `espesor.CRU.5/.6` (`espesor = 0` con relleno mineral en `§18`), y `relleno2.CRU.1/.4` (`relleno2` mineral sin `relleno1` o duplicado en `§20`).

### 19.2. Casos de prueba

**Contexto base `BR1`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno2=-1, dureza_pared=R3, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `relleno1` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.relleno1.001` | Campo obligatorio vacío | `(vacío)` | `BR1` (Excel) | Conserva vacío sin rellenar `cwf` | `relleno1.OBL.1` · VACIO (`CRU.*`, `relleno2.CRU.*` = `INDETERMINADO`) | `relleno1.OBL.2` · VACIO | **No** |
| `TC.relleno1.002` | Solo espacios equivale a vacío | `"   "` | `BR1` (Excel) | Recorta a vacío | `relleno1.OBL.1` · VACIO | `relleno1.OBL.2` · VACIO | **No** |
| `TC.relleno1.003` | Códigos blandos y duros válidos (`ca`, `sand`, `QZ`, `FBX`) y `cwf` con `espesor=0` | `QZ` / `cwf` | `BR1` (para `cwf`: `abertura=0.00, espesor=0.00`) | Acepta código | — | — | Sí |
| `TC.relleno1.004` | Normalización de grafía y espacios (`" CA "` → `ca`, `"Ep"` → `ep`, `"gou"` → `GOU`) | `" CA "` | `BR1` (Excel; igual `"Ep"`, `"gou"`) | Muestra `ca` / `ep` / `GOU` | — | — | Sí |
| `TC.relleno1.005` | Código fuera de catálogo (`OXFE`, `MO`, `qtz`, `"c a"`, `"-2"`) | `OXFE` | `BR1` (Excel; igual `"c a"`, `"-2"`) | Conserva literal | `relleno1.COD.1` · ALERTA | `relleno1.LIM.2` · ALERTA | **No** |
| `TC.relleno1.006` | `-1` permitido sin advertencia en `OVD/QT` o `tipo_estructura=SE` (`espesor=0`) | `-1` | `BR1` + `COv` (igual `SE` con `abertura=0.00, espesor=0.00`) | Acepta `-1` | — | — | Sí |
| `TC.relleno1.007` | `-1` en roca con `JN` y `espesor=0` dispara `COD.2/.3` | `-1` | `BR1`; `espesor=0.00` | Acepta `-1` | `relleno1.COD.2` · ADVERTENCIA | `relleno1.COD.3` · ADVERTENCIA | Sí |
| `TC.relleno1.008` | `cwf` con `weathering ∈ {CWC, RS}` dispara `CRU.1/.2` | `cwf` | `BR1`; `weathering=CWC, dureza_pared=R1, abertura=0.00, espesor=0.00` (igual `RS, R0`) | Acepta `cwf` | `relleno1.CRU.1` · ADVERTENCIA | `relleno1.CRU.2` · ADVERTENCIA | Sí |
| `TC.relleno1.009` | Relleno mineral (`ca`, `RXF`, `QZ`) con `tipo_estructura=SE` dispara `CRU.3/.4` | `ca` | `BR1`; `tipo_estructura=SE, alfa=-1, beta=-1, dip="", azimuth="", abertura=0.00, espesor=0.00` | Acepta `ca` | `relleno1.CRU.3` · ADVERTENCIA | `relleno1.CRU.4` · ADVERTENCIA | Sí |
| `TC.relleno1.010` | `cwf` o `-1` con `espesor=0.50 > 0` dispara `CRU.5/.6` | `cwf` | `BR1` (`espesor=0.50`) | Acepta `cwf` | `relleno1.CRU.5` · ADVERTENCIA | `relleno1.CRU.6` · ADVERTENCIA | Sí |

---
## 20. `relleno2` — Tipo de Mineral de Relleno Secundario

- **Columna BD:** `dbo.LogueoEstructural.TipoRelleno2` (`VARCHAR(100)`)
- **Tipo:** código cerrado de catálogo · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí (sin advertencia si no hay segundo relleno)
- **Catálogo oficial (compartido con LGG):** en Excel se reconocen los `16` códigos (`14` minerales + `cwf` + `-1`), pero `cwf` se prohíbe en `relleno2` y se oculta en la lista de UI. Recortar espacios externos y normalizar a grafía oficial sin distinguir mayúsculas ni minúsculas.

### 20.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `relleno2.OBL.1` / `relleno2.OBL.2` | Relleno 2 vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `relleno2` |
| `relleno2.LIM.1` | UI Relleno 2: lista sin cwf y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo los `14` rellenos minerales y `-1` (oculta `cwf`), distinguiendo vacío de `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1`, `cwf` y códigos fuera de catálogo tal cual. | UI | — | — |
| `relleno2.COD.1` / `relleno2.LIM.2` | Relleno 2 fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, cwf, -1}`. | Front / Back | `ALERTA` | `relleno2` |
| `relleno2.COD.2` / `relleno2.COD.3` | Relleno 2 con valor cwf no permitido | **Cuando:** `relleno2 = cwf` (normalizado)<br>**Entonces:** emite alerta en `relleno2` (`cwf` solo aplica a `relleno1`). | Front / Back | `ALERTA` | `relleno2` |
| `relleno2.CRU.1` / `relleno2.CRU.2` | Relleno 2 mineral sin Relleno 1 | **Dado:** `relleno1` en catálogo y `relleno2` mineral válido (`≠ -1`, `≠ cwf`)<br>**Cuando:** `relleno1 ∈ {cwf, -1}`<br>**Entonces:** emite alerta en `relleno2`.<br>*Faltante o fuera de catálogo en alguno → `INDETERMINADO`.* | Front / Back | `ALERTA` | `relleno2` |
| `relleno2.CRU.3` / `relleno2.CRU.4` | Relleno 2 duplicado con Relleno 1 | **Dado:** `relleno1` y `relleno2` minerales válidos (`≠ -1`, `≠ cwf`)<br>**Cuando:** `relleno2 = relleno1` (normalizado)<br>**Entonces:** emite alerta en `relleno2`.<br>*Faltante, `-1`, `cwf` o inválido en alguno → `INDETERMINADO`.* | Front / Back | `ALERTA` | `relleno2` |

### 20.2. Casos de prueba

**Contexto base `BR2`:** igual que `BR1`, con `relleno1=ca`. Cada caso modifica solo lo indicado.

| ID | Caso | `relleno2` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.relleno2.001` | Campo obligatorio vacío | `(vacío)` | `BR2` (Excel) | Queda vacío | `relleno2.OBL.1` · VACIO | `relleno2.OBL.2` · VACIO | **No** |
| `TC.relleno2.002` | Solo espacios equivale a vacío | `"   "` | `BR2` (Excel) | Recorta a vacío | `relleno2.OBL.1` · VACIO | `relleno2.OBL.2` · VACIO | **No** |
| `TC.relleno2.003` | Marcador `-1` válido sin advertencia | `-1` | `BR2` (aplica en roca, `SE` u `OVD/QT`) | Acepta `-1` | — | — | Sí |
| `TC.relleno2.004` | Segundo relleno mineral distinto de `relleno1` (`QZ`, `" CL "`) | `QZ` / `" CL "` | `BR2` (`relleno1=ca`) | Muestra `QZ` / normaliza `cl` | — | — | Sí |
| `TC.relleno2.005` | Código fuera de catálogo (`OXFE`, `"-2"`) | `OXFE` | `BR2` (Excel) | Conserva literal | `relleno2.COD.1` · ALERTA | `relleno2.LIM.2` · ALERTA | **No** |
| `TC.relleno2.006` | `cwf` en `relleno2` rechazado por `COD.2/.3` | `cwf` | `BR2` (Excel) | Lista UI oculta `cwf`; Excel conserva `cwf` | `relleno2.COD.2` · ALERTA | `relleno2.COD.3` · ALERTA | **No** |
| `TC.relleno2.007` | Relleno mineral con `relleno1 = -1` o `relleno1 = cwf` | `QZ` | `BR2`; `relleno1=-1, espesor=0.00` (aplica igual si `relleno1=cwf`) | Acepta selección | `relleno2.CRU.1` · ALERTA (`relleno1.COD.2` si `JN` con `-1`) | `relleno2.CRU.2` · ALERTA | **No** |
| `TC.relleno2.008` | Relleno duplicado insensible a mayúsculas (`" CA "` vs `ca`) | `" CA "` | `BR2` (`relleno1=ca`) | Muestra `ca` | `relleno2.CRU.3` · ALERTA | `relleno2.CRU.4` · ALERTA | **No** |
| `TC.relleno2.009` | Relleno mineral cuando `relleno1` está vacío deja `CRU.1/.3` en `INDETERMINADO` | `QZ` | `BR2` (Excel); `relleno1=""` | Conserva `QZ` | — (en `relleno2`; `relleno1.OBL.1` externa) | — (en `relleno2`; `relleno1.OBL.2` externa) | **No** |

---
## 21. `dureza_pared` — Dureza de Pared de Estructura (ISRM R0–R6)

- **Columna BD:** `dbo.LogueoEstructural.DurezaParedEstructura` (`VARCHAR(100)`)
- **Tipo:** código cerrado de catálogo · **Origen:** selector cerrado / autocompletado UI desde LGG / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Catálogo oficial (compartido con `resistencia` en LGG):** `{R0, R1, R2, R3, R4, R5, R6, -1}` (recortar espacios externos y pasar a mayúsculas sin alerta).

**Matriz oficial `dureza_pared × weathering` (compartida con LGG `§15`):**

| `dureza_pared` | `UWF` | `SWD` | `MWM` | `HWA` | `CWC` | `RS` |
|---|---|---|---|---|---|---|
| `R0` | **ALERTA (`dureza_pared`)** | ADVERTENCIA (`weathering`) | ADVERTENCIA (`weathering`) | Válido | Válido | Válido |
| `R1` | ADVERTENCIA (`weathering`) | Válido | Válido | Válido | Válido | ADVERTENCIA (`weathering`) |
| `R2` | Válido | Válido | Válido | Válido | ADVERTENCIA (`weathering`) | **ALERTA (`dureza_pared`)** |
| `R3` | Válido | Válido | Válido | Válido | ADVERTENCIA (`weathering`) | **ALERTA (`dureza_pared`)** |
| `R4` | Válido | Válido | Válido | ADVERTENCIA (`weathering`) | ADVERTENCIA (`weathering`) | **ALERTA (`dureza_pared`)** |
| `R5` | Válido | Válido | ADVERTENCIA (`weathering`) | ADVERTENCIA (`weathering`) | ADVERTENCIA (`weathering`) | **ALERTA (`dureza_pared`)** |
| `R6` | Válido | ADVERTENCIA (`weathering`) | ADVERTENCIA (`weathering`) | ADVERTENCIA (`weathering`) | ADVERTENCIA (`weathering`) | **ALERTA (`dureza_pared`)** |

### 21.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `dureza_pared.OBL.1` / `dureza_pared.OBL.2` | Dureza de pared vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `dureza_pared` |
| `dureza_pared.LIM.1` | UI Dureza: lista cerrada, herencia, guardas ISRM y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{R0..R6, -1}` (sin alias `R3+`), distingue vacío de `-1`, y autocompleta editable desde `resistencia` LGG al ingresar `profundidad`; en estación interactiva deshabilita nuevas selecciones con contradicción extrema contra `weathering` (`ALERTA`) o con `≥ +3` rangos sobre LGG (`ALERTA`), manteniendo corregibles valores heredados.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1` y códigos inválidos tal cual, sin sustituirlos por `R4` ni por LGG. | UI | — | — |
| `dureza_pared.COD.1` / `dureza_pared.LIM.2` | Dureza de pared fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{R0, R1, R2, R3, R4, R5, R6, -1}`. | Front / Back | `ALERTA` | `dureza_pared` |
| `dureza_pared.COD.2` / `dureza_pared.COD.3` | Dureza sin dato (-1) en roca | **Dado:** `lito1 ∉ {OVD, QT}` válido<br>**Cuando:** `dureza_pared = -1`<br>**Entonces:** advierte en `dureza_pared` (aplica también con `tipo_estructura = SE`).<br>*Faltante o falla en `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `dureza_pared` |
| `dureza_pared.CRU.1` / `dureza_pared.CRU.2` | Contradicción extrema Dureza–Weathering | **Dado:** `dureza_pared ∈ {R0..R6}` y `weathering ∈ {UWF..RS}` válidos<br>**Cuando:** `(dureza_pared = R0 y weathering = UWF)` o `(dureza_pared ∈ {R2..R6} y weathering = RS)`<br>**Entonces:** emite alerta en `dureza_pared`.<br>*Faltante, `-1` o fuera de catálogo en alguno → `INDETERMINADO`.* | Front / Back | `ALERTA` | `dureza_pared` |
| `dureza_pared.CRU.3` / `dureza_pared.CRU.4` | Desajuste leve Dureza–Weathering | **Dado:** `dureza_pared ∈ {R0..R6}` y `weathering ∈ {UWF..RS}` válidos<br>**Cuando:** el par no es `Válido` en la matriz oficial ni cae en contradicción extrema (`CRU.1/.2`)<br>**Entonces:** advierte en `weathering`.<br>*Faltante, `-1` o fuera de catálogo en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `weathering` |
| `dureza_pared.CRU.5` / `dureza_pared.CRU.6` | Dureza supera en 2 rangos resistencia LGG | **Dado:** tramo `(de, a)` coincide exactamente con una corrida LGG del taladro, y tanto `dureza_pared` como `resistencia` de esa corrida LGG están en `{R0..R6}`<br>**Cuando:** rango de `dureza_pared` (`0..6`) `-` rango de `resistencia` LGG `= 2` *(tolerancia de `+1` rango entre promedio de corrida y pared puntual)*<br>**Entonces:** advierte en `dureza_pared` *(sin fallback por profundidad si `(de, a)` no coincide exactamente con LGG)*.<br>*Sin coincidencia exacta `(de, a)` en LGG, o alguna resistencia vacía/`-1`/inválida → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `dureza_pared` |
| `dureza_pared.CRU.7` / `dureza_pared.CRU.8` | Dureza supera en 3+ rangos resistencia LGG | **Dado:** tramo `(de, a)` coincide exactamente con una corrida LGG del taladro, y tanto `dureza_pared` como `resistencia` LGG están en `{R0..R6}`<br>**Cuando:** rango de `dureza_pared` `-` rango de `resistencia` LGG `≥ 3`<br>**Entonces:** emite alerta en `dureza_pared`.<br>*Sin coincidencia exacta `(de, a)` en LGG, o alguna resistencia vacía/`-1`/inválida → `INDETERMINADO`.* | Front / Back | `ALERTA` | `dureza_pared` |

*Reglas externas relacionadas:* `lito1.COD.3/.4` (`OVD/QT` con `{R5, R6}` advierte en `lito1` en `§5`), y `weathering.CRU.1/.2` (`§17`).

### 21.2. Casos de prueba

**Contexto base `BDu`:** `Ferrobamba`, taladro `DDGT-CBIS26-001` con corrida LGG `[0.00, 1.50)` en `MZB/MZB/MZB_EQ` y `resistencia=R3`; fila estructural en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, agua=CDC, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `dureza_pared` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.dureza_pared.001` | Campo obligatorio vacío | `(vacío)` | `BDu` (Excel) | Conserva vacío sin rellenar `R4` | `dureza_pared.OBL.1` · VACIO (`CRU.*` = `INDETERMINADO`) | `dureza_pared.OBL.2` · VACIO | **No** |
| `TC.dureza_pared.002` | Solo espacios equivale a vacío | `"   "` | `BDu` (Excel) | Recorta a vacío | `dureza_pared.OBL.1` · VACIO | `dureza_pared.OBL.2` · VACIO | **No** |
| `TC.dureza_pared.003` | Igual o inferior a `resistencia` LGG (`R3` / `R2`) y compatible con `SWD` | `R2` | `BDu` (`resistencia LGG=R3`, `weathering=SWD`; igual `R3`) | Acepta `R2` | — | — | Sí |
| `TC.dureza_pared.004` | Normalización de minúsculas y espacios (`" r3 "`) | `" r3 "` | `BDu` (Excel) | Muestra `R3` | — | — | Sí |
| `TC.dureza_pared.005` | Código fuera de catálogo (`R3+`, `R7`, `3`, `F4`) | `R3+` | `BDu` (Excel; igual `R7`, `3`, `F4`) | Conserva literal | `dureza_pared.COD.1` · ALERTA (`CRU.*` = `INDETERMINADO`) | `dureza_pared.LIM.2` · ALERTA | **No** |
| `TC.dureza_pared.006` | Contradicción extrema `R0 + UWF` o `R2..R6 + RS` (`CRU.1/.2`) | `R0` | `BDu`; `weathering=UWF` (aplica igual a `R2 + RS`) | Acepta `R0` | `dureza_pared.CRU.1` · ALERTA | `dureza_pared.CRU.2` · ALERTA | **No** |
| `TC.dureza_pared.007` | Desajuste leve `R1 + RS` o `R6 + SWD` advierte en `weathering` (`CRU.3/.4`; `R1+SWD/MWM` válidos) | `R6` | `BDu` (`resistencia LGG=R5, weathering=SWD`; igual `R1+RS`, `R4+CWC`) | Acepta `R6` | `dureza_pared.CRU.3` · ADVERTENCIA (en `weathering`) | `dureza_pared.CRU.4` · ADVERTENCIA (en `weathering`) | Sí |
| `TC.dureza_pared.008` | Holgura `+1` rango (`R4` vs `R3`) válida; `+2` rangos (`R5` vs `R3`) dispara `CRU.5/.6` (`ADVERTENCIA`); `+3` (`R6` vs `R3`) dispara `CRU.7/.8` (`ALERTA`) | `R4` / `R5` / `R6` | `BDu` (`resistencia LGG=R3, weathering=SWD`) | Acepta valor editable | `R4`: `—`<br>`R5`: `dureza_pared.CRU.5` · ADVERTENCIA<br>`R6`: `dureza_pared.CRU.7` · ALERTA | `R4`: `—`<br>`R5`: `dureza_pared.CRU.6` · ADVERTENCIA<br>`R6`: `dureza_pared.CRU.8` · ALERTA | `R4`/`R5`: Sí; `R6`: **No** |
| `TC.dureza_pared.009` | Sin coincidencia exacta `(de, a)` suspende `CRU.5/.6` y `CRU.7/.8` sin *fallback* (`R6` vs `R3`) | `R6` | `BDu` (Excel); `de=0.00, a=1.40, profundidad=0.80, weathering=UWF` (`resistencia LGG=R3` en `[0.00, 1.50)`) | Conserva valores | `de.CRU.3` · ALERTA (externa; `dureza_pared.CRU.5/.7` = `INDETERMINADO`) | `de.CRU.4` · ALERTA (`CRU.6/.8` = `INDETERMINADO`) | **No** |
| `TC.dureza_pared.010` | `-1` permitido sin advertencia en `OVD/QT`; advierte en roca (`COD.2/.3`) | `-1` | `BDu` + `COv` (sin alerta) vs `BDu` en `MZB` (con `COD.2/.3`) | Acepta `-1` | En `MZB`: `dureza_pared.COD.2` · ADVERTENCIA | En `MZB`: `dureza_pared.COD.3` · ADVERTENCIA | Sí |
| `TC.dureza_pared.011` | `R5` o `R6` en `OVD` o `QT` dispara `lito1.COD.3/.4` | `R5` | `BDu` + `COv`; `weathering=SWD, dureza_pared=R5` | Acepta `R5` | `lito1.COD.3` · ADVERTENCIA (externa en `lito1`) | `lito1.COD.4` · ADVERTENCIA (externa en `lito1`) | Sí |

---

## 22. `agua` — Condición de Presencia de Agua

- **Columna BD:** `dbo.LogueoEstructural.PresenciaAgua` (`VARCHAR(50)`)
- **Tipo:** código cerrado de catálogo · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Catálogo oficial (compartido con LGG y `CatalogsModal`):** `{CDC, DPH, WTM, DGE, FGF, -1}` (`CDC`=Completamente seca / Capilar, `DPH`=Húmeda, `WTM`=Mojada, `DGE`=Goteo, `FGF`=Flujo continuo, `-1`=SIN INFORMACIÓN; recortar espacios externos y pasar a mayúsculas sin alerta). No existe regla por umbral fijo de profundidad (`92 m` / `97 m`) ni cruce activo contra `agua_obs` de LGG.

### 22.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `agua.OBL.1` / `agua.OBL.2` | Agua vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `agua` |
| `agua.LIM.1` | UI Agua: lista cerrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{CDC, DPH, WTM, DGE, FGF, -1}` y distingue vacío de `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva vacíos, `-1` y códigos fuera de catálogo tal cual, sin sustituirlos por `CDC` ni `-1`. | UI | — | — |
| `agua.COD.1` / `agua.LIM.2` | Agua fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{CDC, DPH, WTM, DGE, FGF, -1}`. | Front / Back | `ALERTA` | `agua` |
| `agua.COD.2` / `agua.COD.3` | Agua sin dato (-1) en roca | **Dado:** `lito1 ∉ {OVD, QT}` válido<br>**Cuando:** `agua = -1`<br>**Entonces:** advierte en `agua` (aplica también con `tipo_estructura = SE`).<br>*Faltante o falla en `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `agua` |

*Propuestas relacionadas:* el eventual cruce de coherencia `agua` vs `agua_obs` de LGG se lista como pendiente en `§26` (`PEND.EST.01`).

### 22.2. Casos de prueba

**Contexto base `BAg`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, geotecnico=TA, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `agua` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.agua.001` | Campo obligatorio vacío | `(vacío)` | `BAg` (Excel) | Conserva vacío sin rellenar `CDC` | `agua.OBL.1` · VACIO | `agua.OBL.2` · VACIO | **No** |
| `TC.agua.002` | Solo espacios equivale a vacío | `"   "` | `BAg` (Excel) | Recorta a vacío | `agua.OBL.1` · VACIO | `agua.OBL.2` · VACIO | **No** |
| `TC.agua.003` | Códigos oficiales válidos (`CDC`, `DPH`, `WTM`, `DGE`, `FGF`) a cualquier profundidad (`95.00 m`) | `CDC` / `FGF` | `BAg` (aplica igual con corrida `[94.50, 96.00)` y `profundidad=95.00` sin umbral `92/97 m`) | Acepta código | — | — | Sí |
| `TC.agua.004` | Normalización de minúsculas y espacios (`" cdc "`, `"fgf"`) | `" cdc "` | `BAg` (Excel) | Muestra `CDC` | — | — | Sí |
| `TC.agua.005` | Código fuera de catálogo (`SECO`, `"1"`, `"WET"`) | `SECO` | `BAg` (Excel; igual `"1"`, `"WET"`) | Conserva literal | `agua.COD.1` · ALERTA | `agua.LIM.2` · ALERTA | **No** |
| `TC.agua.006` | `-1` permitido sin advertencia en cobertura `OVD/QT` | `-1` | `BAg` + `COv` | Acepta `-1` | — | — | Sí |
| `TC.agua.007` | `-1` en roca con `JN` o `SE` dispara `COD.2/.3` | `-1` | `BAg` (aplica igual en `SE` con `abertura=0.00, espesor=0.00, relleno1=-1`) | Acepta `-1` | `agua.COD.2` · ADVERTENCIA | `agua.COD.3` · ADVERTENCIA | Sí |
| `TC.agua.008` | `-1` con `lito1` vacío o inválido deja `COD.2/.3` en `INDETERMINADO` | `-1` | `BAg` (Excel); `lito1=GD` | Conserva valores | — (en `agua`; `lito1.COD.1` externa) | — (en `agua`; `lito1.COD.2` externa) | **No** |

---
## 23. `geotecnico` — Geotécnico Responsable

- **Columna BD:** `dbo.LogueoEstructural.GeotecnicoID` (`INT`, FK a `dbo.Geotecnicos`)
- **Tipo:** texto alfanumérico / siglas · **Origen:** cabecera o ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** no
- **Normalización:** recortar espacios externos, pasar a mayúsculas y convertir nulos literales (`"nan"`, `"none"`, `"null"`) en vacío `""`. Se admiten siglas cortas o combinaciones con dígitos (ej. `TA`, `RD`, `RB`, `GEOT1`), hasta `25` caracteres.

### 23.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `geotecnico.OBL.1` / `geotecnico.OBL.2` | Geotécnico vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `geotecnico` |
| `geotecnico.LIM.1` | UI Geotécnico: límite de texto, bloqueo numérico y carga Excel | **Cuando:** edita manualmente<br>**Entonces:** recorta espacios, pasa a mayúsculas, restringe a `25` caracteres, limpia nulos literales (`nan`, `none`, `null`) a vacío `""` e impide confirmar valores puramente numéricos o `-1` en la estación interactiva.<br>**Cuando:** importa Excel<br>**Entonces:** recorta espacios, convierte nulos literales en vacío y conserva `-1` o cadenas inválidas sin inventar responsable. | UI | — | — |
| `geotecnico.COD.1` / `geotecnico.LIM.2` | Geotécnico excede 25 caracteres | **Cuando:** no está vacío ni vale `-1` y tiene longitud normalizada `> 25`<br>**Entonces:** emite alerta en `geotecnico`. | Front / Back | `ALERTA` | `geotecnico` |
| `geotecnico.COD.2` / `geotecnico.LIM.3` | Geotécnico puramente numérico | **Cuando:** no está vacío ni vale `-1` y consta solo de dígitos (o número con signo/decimal)<br>**Entonces:** emite alerta en `geotecnico`. | Front / Back | `ALERTA` | `geotecnico` |

### 23.2. Casos de prueba

**Contexto base `BGe`:** `Ferrobamba`, fila en `de=0.00, a=1.50, profundidad=0.80, lito1=MZB, lito2=MZB, lito3=MZB_EQ, tipo_estructura=JN, alfa=45, beta=120, dip=42.50, azimuth=210.30, forma=1, rugosidad=8, jrc10=3, abertura=1.00, weathering=SWD, espesor=0.50, relleno1=ca, relleno2=-1, dureza_pared=R3, agua=CDC, comentario="", campana=2025`. Cada caso modifica solo lo indicado.

| ID | Caso | `geotecnico` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.geotecnico.001` | Campo obligatorio vacío, espacios o nulo literal (`"nan"`) | `(vacío)` / `"nan"` | `BGe` (Excel) | Convierte a vacío | `geotecnico.OBL.1` · VACIO | `geotecnico.OBL.2` · VACIO | **No** |
| `TC.geotecnico.002` | Marcador `-1` prohibido | `-1` | `BGe` (Excel) | Conserva `-1` | `geotecnico.OBL.1` · VACIO | `geotecnico.OBL.2` · VACIO | **No** |
| `TC.geotecnico.003` | Iniciales válidas (`" ta "` → `TA`, `RD`, `RB`, `GEOT01`) | `" ta "` | `BGe` (aplica igual a `RD`, `RB`, `GEOT01` y longitud exacta `25`) | Muestra `TA` | — | — | Sí |
| `TC.geotecnico.004` | Longitud `26` caracteres excede máximo `25` | `GEOLOGO_RESPONSABLE_STRUCT` (`26` car.) | `BGe` (Excel) | Conserva literal | `geotecnico.COD.1` · ALERTA | `geotecnico.LIM.2` · ALERTA | **No** |
| `TC.geotecnico.005` | Valor puramente numérico (`"1234"`, `"007"`) rechazado | `1234` | `BGe` (Excel; igual `"007"`) | Conserva literal | `geotecnico.COD.2` · ALERTA | `geotecnico.LIM.3` · ALERTA | **No** |

---
## 24. `comentario` — Observaciones de la Estructura

- **Columna BD:** `dbo.LogueoEstructural.IntervaloComentario` (`VARCHAR(MAX)`)
- **Tipo:** texto libre · **Origen:** ingreso manual / Excel · **Obligatorio:** no (opcional) · **Admite `-1`:** no (si no hay comentario debe quedar vacío)
- **Normalización:** recortar espacios externos, reemplazar saltos de línea por espacio simple y convertir nulos literales (`"nan"`, `"none"`, `"null"`) en vacío `""`.

### 24.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `comentario.LIM.1` | UI Comentario: limpieza de texto y nulos | **Cuando:** edita en UI o importa Excel<br>**Entonces:** recorta espacios externos, sustituye saltos de línea por un espacio y convierte nulos literales (`nan`, `none`, `null`) en vacío `""`, conservando `-1` si viene explícito. | UI | — | — |
| `comentario.COD.1` / `comentario.COD.2` | Comentario con marcador sin dato (-1) | **Cuando:** `comentario = "-1"` (o `"-1.0"`)<br>**Entonces:** advierte en `comentario` (la ausencia de observaciones debe registrarse vacía, no como `-1`). | Front / Back | `ADVERTENCIA` | `comentario` |

### 24.2. Casos de prueba

**Contexto base `BCo`:** igual que `BGe`, con `geotecnico=TA`. Cada caso modifica solo lo indicado.

| ID | Caso | `comentario` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.comentario.001` | Campo vacío o nulo literal (`"nan"`) aceptado sin incidencia | `(vacío)` / `"nan"` | `BCo` | Vacío | — | — | Sí |
| `TC.comentario.002` | Texto libre con espacios y salto de línea normalizado | `" Falla activa\ncon arcilla "` | `BCo` | Muestra `"Falla activa con arcilla"` | — | — | Sí |
| `TC.comentario.003` | Marcador `-1` advierte en `comentario` | `-1` | `BCo` (aplica igual a `"-1.0"`) | Conserva `-1` | `comentario.COD.1` · ADVERTENCIA | `comentario.COD.2` · ADVERTENCIA | Sí |

---
## 25. `campana` — Campaña de Perforación (Año)

- **Columna BD:** `dbo.LogueoEstructural.CampañaID` (`INT`, FK a `dbo.Campañas`)
- **Tipo:** entero año (`INT`) · **Origen:** cabecera / ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** no
- **Normalización:** recortar espacios externos, convertir nulos literales (`"nan"`, `"none"`, `"null"`, `"sin-campana"`) en vacío `""`, y extraer año entero desde formatos `"Campaña 2025"`, `"CAMPANA 2025"` o `"2025.0"` sin alerta. Cadenas no numéricas (ej. `"campaña"`, `"2025A"`) fallan validación de rango.

### 25.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `campana.OBL.1` / `campana.OBL.2` | Campaña vacía o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `campana` |
| `campana.LIM.1` | UI Campaña: año entero y carga Excel | **Cuando:** edita manualmente<br>**Entonces:** admite año entero y conserva vacío sin sustituir por año por defecto ni `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** extrae el año de `"Campaña YYYY"` o `YYYY.0` y conserva vacíos, `-1` e inválidos tal cual *(corregir `excelMapper.ts`, que hoy asigna `"SIN-CAMPANA"` a vacíos)*. | UI | — | — |
| `campana.COD.1` / `campana.LIM.2` | Campaña fuera de rango (2000–2035) | **Cuando:** no está vacío ni vale `-1`<br>**Entonces:** debe ser año entero en `[2000, 2035]`. | Front / Back | `ALERTA` | `campana` |
| `campana.CRU.1` / `campana.CRU.2` | Múltiples campañas en el taladro | **Dado:** `taladro` y `campana` (`2000..2035`) válidos en `2` o más filas del taladro en Estructural<br>**Cuando:** existen `2` o más años distintos en Estructural para ese `taladro`<br>**Entonces:** advierte en `campana` de las filas discordantes.<br>*Faltante o inválido en `taladro` o `campana` → `INDETERMINADO` (la fila afectada no participa).* | Front / Back | `ADVERTENCIA` | `campana` |
| `campana.CRU.3` / `campana.CRU.4` | Campaña distinta a corrida LGG | **Dado:** tramo `(de, a)` coincide exactamente con una corrida LGG del taladro, y ambas campañas (`EST` y `LGG`) son enteros en `[2000, 2035]`<br>**Cuando:** `campana_EST ≠ campana_LGG`<br>**Entonces:** advierte en `campana` *(sin fallback por profundidad si `(de, a)` no coincide exactamente con LGG)*.<br>*Sin coincidencia exacta `(de, a)` en LGG, o alguna campaña vacía/`-1`/inválida → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `campana` |

### 25.2. Casos de prueba

**Contexto base `BCa`:** `Ferrobamba`, taladro `DDGT-CBIS26-001` con corrida LGG `[0.00, 1.50)` en `campana=2025` y `[1.50, 3.00)` en `campana=2025`; fila estructural en `de=0.00, a=1.50, profundidad=0.80` con atributos válidos de `BGe` y `geotecnico=TA`. Cada caso modifica solo lo indicado.

| ID | Caso | `campana` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.campana.001` | Campo obligatorio vacío o nulo literal (`"nan"`, `"SIN-CAMPANA"`) | `(vacío)` | `BCa` (Excel) | Queda vacío sin poner `"SIN-CAMPANA"` | `campana.OBL.1` · VACIO (`CRU.*` = `INDETERMINADO`) | `campana.OBL.2` · VACIO | **No** |
| `TC.campana.002` | Marcador `-1` prohibido | `-1` | `BCa` (Excel) | Conserva `-1` | `campana.OBL.1` · VACIO | `campana.OBL.2` · VACIO | **No** |
| `TC.campana.003` | Año válido coincidente (`2025`), bordes (`2000`, `2035`) y prefijo `"Campaña 2025"` | `"Campaña 2025"` | `BCa` (para `2000`/`2035`: corrida LGG con igual año) | Normaliza a `2025` | — | — | Sí |
| `TC.campana.004` | Fuera de rango (`1999`, `2036`), decimal `2025.5` o texto `"Campaña"` | `1999` | `BCa` (Excel; igual `2036`, `2025.5`, `"Campaña"`) | Conserva literal | `campana.COD.1` · ALERTA (`CRU.*` = `INDETERMINADO`) | `campana.LIM.2` · ALERTA | **No** |
| `TC.campana.005` | Discrepancia con corrida LGG coincidente (`EST=2024` vs `LGG=2025`) | `2024` | `BCa` (`[0.00, 1.50)` en LGG es `2025`; todas las filas EST en `2024` evalúan cruce con LGG) | Acepta `2024` | `campana.CRU.3` · ADVERTENCIA | `campana.CRU.4` · ADVERTENCIA | Sí |
| `TC.campana.006` | Múltiples campañas dentro del mismo taladro EST (`2025` y `2026`) | `2026` | `BCa`; Fila 1 (`[0.00, 1.50)`) = `2025`, Fila 2 (`[1.50, 3.00)`) = `2026` | Acepta ambas | `campana.CRU.1` · ADVERTENCIA (Fila 2)<br>`campana.CRU.3` · ADVERTENCIA (Fila 2 vs LGG `2025`) | `campana.CRU.2` · ADVERTENCIA (Fila 2)<br>`campana.CRU.4` · ADVERTENCIA (Fila 2) | Sí |
| `TC.campana.007` | Tramo interpolado o inexistente suspende `CRU.3/.4` sin *fallback* | `2024` | `BCa` (Excel); `de=0.00, a=1.00, profundidad=0.80` (LGG `[0.00, 1.50)` en `2025`) | Conserva `2024` | `de.CRU.3` · ALERTA (externa; `campana.CRU.3` = `INDETERMINADO`) | `de.CRU.4` · ALERTA (`CRU.4` = `INDETERMINADO`) | **No** |

---
## 26. Otros cruces propuestos — pendientes de clasificar

> **Estado:** **PROPUESTA / NO APROBADA.** Ninguna regla de esta sección forma parte del contrato vigente ni bloquea operaciones hasta su definición en una revisión posterior.

| Código | Regla propuesta | Descripción y punto a definir | Impacto | Origen |
|---|---|---|---|---|
| `PEND.EST.01` | Agua EST vs LGG | Evaluar cruce entre `agua` de Estructural y `agua_obs` de la corrida LGG coincidente (`de, a`), definiendo qué saltos de humedad (`CDC` vs `FGF/WTM`) ameritan advertencia sin penalizar discontinuidades puntuales secas dentro de una corrida húmeda. | Por definir | Brecha EST–LGG |
| `PEND.EST.02` | Zona triturada LGG sin falla/RF en EST | Evaluar si corridas LGG con trituramiento continuo (`RQD` bajo, `FRF` alto o `GOU`, referencia `R_HVY_CRUSHED_ZONE`) deben advertir cuando no existe ninguna fila estructural `{RF, F-10, F+10, SZ}` en ese tramo. | Por definir | Motor backend (`heavy_rules.py`) |
| `PEND.EST.03` | Weathering EST vs Intemperismo LGG | Definir tolerancia entre `weathering` de pared de estructura y `intemperismo` de matriz LGG (aceptar junta más alterada que matriz, evaluando advertencia cuando matriz es `CWC/RS` y junta `UWF`). | Por definir | Revisión geomecánica |
| `PEND.EST.04` | Columna visual `corrida` en UI | Corregir `structuralColumns.tsx` (actualmente muestra `originalIndex + 1`) para que muestre en solo lectura el correlativo `corrida` heredado de LGG al asociar `profundidad`, sin agregarla como campo Excel de `LG EST`. | UI | UI (`structuralColumns.tsx`) |
| `PEND.EST.05` | Herencia UI en `campana`, `geotecnico`, `dip` y `azimuth` | Confirmar en pantalla qué metadatos se precargan desde cabecera/LGG y si el geólogo puede editar `dip` y `azimuth` manualmente o se calculan automáticamente. | UI | UI (`useStructuralState.ts`) |
| `PEND.EST.06` | Validación geométrica `(alfa, beta)` vs `(dip, azimuth)` + Survey | Evaluar si Front/Back deben recalcular `(dip, azimuth)` desde `(alfa, beta)` y el `Survey` del taladro para advertir discrepancias angulares de conversión 3D. | Por definir | Cierre geométrico EOH/Survey |

---
**Procedencia:** homologación de **LG EST** con la estructura `25` columnas de `LGG_2020-2025_V2.xlsx` (`BD LG EST. (2)`), catálogos oficiales compartidos con `02_01_LOGUEO_GENERAL_LGG.md` y reglas de consistencia de `GEMA`. Las entradas `PEND.EST.*` de `§26` permanecen pendientes hasta su aprobación formal.
