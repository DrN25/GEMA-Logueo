# LGG — Especificación funcional y casos de prueba

**Alcance:** `de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `small_frag_m`, `frf`, `frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`, `lito1`, `lito2`, `lito3`, `resistencia`, `tipo_est1`, `tipo_est2`, `intemperismo`, `relleno1`, `relleno2`, `abertura`, `espesor`, `rugosidad`, `jrc10`, `agua_obs`, `turno`, `comentarios`, `geologo` y `campana` (más cruces propuestos en §30).  
**Versión:** continuación de v4 · 17/11/2026.

## 0. Convenciones generales

### 0.1. Evaluación de reglas

Cada regla QAQC produce uno de tres resultados:

- **`VALIDO`:** puede evaluarse y no detecta incumplimiento.
- **`ERROR`:** puede evaluarse y detecta incumplimiento.
- **`INDETERMINADO`:** no puede evaluarse porque alguna dependencia necesaria está vacía, vale `-1` (SIN INFORMACIÓN) o es inválida.

Solo `ERROR` emite una incidencia. Sus severidades son `VACIO`, `ADVERTENCIA` y `ALERTA`. En **UI + Front**, `VACIO` y `ALERTA` impiden guardar, mientras que `ADVERTENCIA` no bloquea. **Back no guarda ni bloquea operaciones:** registra las incidencias de la revisión Excel con su severidad.

Cada regla utiliza solo sus dependencias. Las validaciones que comprueban expresamente ausencia o `-1` pueden evaluar esos valores. Las restricciones de la UI no son incidencias QAQC.

### 0.2. Valores sin información y campos calculados

`-1` significa **SIN INFORMACIÓN**; no equivale a `0` ni a una celda vacía. Su admisión y la obligatoriedad se indican en cada campo.

- Una celda con solo espacios equivale a **vacía**. La obligatoriedad aplica aunque exista recuperación cero, cobertura (`OVD`, `QT`) o sin estructuras (`SE`).

- **Campos de ingreso:** si admiten `-1`, este es un valor válido por sí mismo.
- **Campos autocalculados por fórmula:** solo pueden tener `-1` cuando alguna dependencia requerida vale `-1`; en ese caso la fórmula propaga `-1`. Si una dependencia está vacía o es inválida, no se fabrica un resultado.
- Una regla numérica que necesita un dato sin información devuelve `INDETERMINADO`, sin sustituirlo por cero ni calcular sumas parciales.

### 0.3. Capas y origen de los datos

| Capa | Función |
|---|---|
| **UI** | Edición y autocompletado de campos. |
| **Front (Motor QAQC)** | Validación de las corridas en el flujo que permite guardar. |
| **Back (Revisión Excel)** | Revisión de valores importados y reporte de incidencias; no guarda datos ni los modifica. |
| **BD** | Almacenamiento; no se incluyen TC de BD. |

Cuando una regla existe en Front y Back, ambos utilizan la misma condición y severidad. Pueden existir reglas exclusivas de una capa, identificadas en el catálogo. En los TC, Front/Back pueden evaluarse directamente aunque la UI rechace una entrada. «Sí (campo)» indica aprobación local; no garantiza ausencia de incidencias en otros campos.

**Precisión UI:** al perder el foco o pulsar Enter, el editor redondea al número de decimales definido para el campo (mitades hacia arriba). El límite de enteros se comprueba **después** de redondear. Front valida el valor confirmado después del redondeo; Back revisa el valor original del Excel, sin redondearlo. Se rechazan negativos no admitidos antes del redondeo.

| Origen | Definición |
|---|---|
| **Ingreso manual** | El usuario introduce o modifica el dato. |
| **Autocompletado UI** | La interfaz asigna el valor al cumplirse una condición, sin que necesariamente exista una fórmula. |
| **Autocalculado por fórmula** | La interfaz obtiene el resultado aplicando una fórmula a sus dependencias. |

### 0.4. Formato de descripciones de reglas

Las descripciones de los catálogos usan formato Gherkin simplificado en español:
- **`Dado:`** contexto o dependencias válidas necesarias para evaluar (se omite si la regla aplica siempre).
- **`Cuando:`** condición o evento que dispara la regla (se omite en requisitos incondicionales).
- **`Entonces:`** exigencia obligatoria o acción exacta del sistema.
- La línea final en cursiva indica cuándo la evaluación devuelve `INDETERMINADO`.

## 1. `de` — Profundidad Inicial de Corrida (m)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.IntervaloDe`
- **Tipo:** `NUMERIC(10,2)`
- **Origen:** ingreso manual / autocompletado UI
- **Obligatorio:** sí
- **Admite `-1`:** no

### 1.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `de.OBL.1` / `de.OBL.2` | De vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1` (`0.00` es válido). | Front / Back | `VACIO` | `de` |
| `de.COD.1` / `de.COD.2` | De inicial distinto de 0.00 | **Dado:** fila `1` del taladro con `de` válido<br>**Cuando:** `de ≠ 0.00`<br>**Entonces:** emite alerta en `de`. | Front / Back | `ALERTA` | `de` |
| `de.COD.3` | UI De: redondeo y tope 999.99 | **Cuando:** pierde el foco o pulsa Enter<br>**Entonces:** redondea a `2` decimales y rechaza si excede `3` enteros (`999.99`). | UI | — | — |
| `de.COD.4` / `de.LIM.1` | De negativo | **Cuando:** `de < 0` y `de ≠ -1`<br>**Entonces:** emite alerta en `de`. | Front / Back | `ALERTA` | `de` |
| `de.COD.5` | UI De: bloqueo de negativos | **Cuando:** ingresa `de < 0`<br>**Entonces:** rechaza antes del redondeo, sin pasar a `0`. | UI | — | — |
| `de.COD.6` / `de.CRU.1` | De no continúa A anterior | **Dado:** fila `2` o posterior del mismo taladro, con `de[i]` y `a[i-1]` válidos<br>**Cuando:** `de[i] ≠ a[i-1]`<br>**Entonces:** emite alerta en `de[i]` sin tolerancia.<br>*Si falta o falla `de[i]` o `a[i-1]` → `INDETERMINADO`.* | Front / Back | `ALERTA` | `de[i]` |
| `de.COD.7` / `de.CRU.2` | Corridas solapadas | **Dado:** fila anterior y actual del mismo taladro con cotas válidas<br>**Cuando:** `max(de[i-1], de[i]) < min(a[i-1], a[i])` (extremos iguales no solapan)<br>**Entonces:** emite alerta en `de[i]`.<br>*Si falta o falla alguna cota → `INDETERMINADO`.* | Front / Back | `ALERTA` | `de[i]` |
| `de.TRN.1` | UI De: autocompletar desde A anterior | **Cuando:** agrega fila `i > 1`<br>**Entonces:** copia `a[i-1]` válida en `de[i]`; si falta o es inválida, la deja vacía y editable. | UI | — | — |
| `de.COD.8` / `de.COD.9` | De muy profunda (≥ 750 m) | **Cuando:** `de ≥ 750.00` válido<br>**Entonces:** advierte en `de`. | Front / Back | `ADVERTENCIA` | `de` |

### 1.2. Casos de prueba

**Lectura:** `Anterior=[x,y)` indica la fila inmediatamente anterior del mismo taladro. Si la profundidad anterior empieza por encima de cero, se presupone que existen otras filas previas válidas. Front y Back se comprueban sobre el valor indicado **aunque la UI no permita introducirlo**; Back solo devuelve incidencias y no tiene resultado de guardado. `—` significa que no se emite ninguna incidencia del campo `de`.

La columna **Guardar desde UI + Front** responde si es posible registrar **los valores propuestos por el TC** desde el editor; rechazar una edición no implica borrar un valor anterior. Se presupone que los demás campos no presentan errores, salvo las restricciones expresas del contexto. Si otra columna conocida impide el guardado, se indica en el caso. Los TC marcados «solo UI» verifican la edición, no las reglas QAQC ni el guardado de una corrida.

| ID | Caso | `de` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.de.001` | Campo obligatorio vacío en fila posterior | `(vacío)` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Queda vacío | `de.OBL.1` · VACIO | `de.OBL.2` · VACIO | **No** |
| `TC.de.002` | Marcador de ausencia `-1` | `-1.00` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Rechaza (`de.COD.5`) | `de.OBL.1` · VACIO | `de.OBL.2` · VACIO | **No** |
| `TC.de.003` | Primera corrida con `de` vacío | `(vacío)` | Fila 1; `a=1.00` | Queda vacío | `de.OBL.1` · VACIO | `de.OBL.2` · VACIO | **No** |
| `TC.de.004` | Inicio válido del taladro en `0.00` | `0.00` | Fila 1; `a=1.00` | Acepta | — | — | Sí |
| `TC.de.005` | Inicio mayor a cero por `0.01` | `0.01` | Fila 1; `a=1.00` | Acepta | `de.COD.1` · ALERTA | `de.COD.2` · ALERTA | **No** |
| `TC.de.007` | Valor válido sin decimales | `1` | Fila 2; `Anterior=[0.00,1.00)`; `a=2.00` | Acepta | — | — | Sí |
| `TC.de.008` | Valor válido con un decimal | `1.2` | Fila 2; `Anterior=[0.00,1.20)`; `a=2.00` | Acepta | — | — | Sí |
| `TC.de.009` | Valor válido con dos decimales | `1.23` | Fila 2; `Anterior=[0.00,1.23)`; `a=2.00` | Acepta | — | — | Sí |
| `TC.de.010` | Límite UI de `de` y advertencia | `999.99` | Fila `i>2`; `Anterior=[999.49,999.99)`; `a=1000.49` | Acepta `de`; `a` no es editable con ese valor | `de.COD.8` · ADVERTENCIA | `de.COD.9` · ADVERTENCIA | **No** (`a` excede formato UI) |
| `TC.de.011` | Cuatro enteros en `de` | `1000.00` | Fila `i>2`; `Anterior=[999.50,1000.00)`; `a=1000.50` | Rechaza (`de.COD.3`) | `de.COD.8` · ADVERTENCIA | `de.COD.9` · ADVERTENCIA | **No** |
| `TC.de.013` | Redondeo al confirmar edición | `100.123` | Edición aislada de `de` (solo UI) | Redondea a `100.12` al perder foco o pulsar Enter | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.de.063` | Redondeo en mitad | `1.245` | Edición aislada de `de` (solo UI) | Redondea a `1.25` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.de.064` | Redondeo excede tres enteros | `999.995` | Edición aislada de `de` (solo UI) | Redondea a `1000.00` y rechaza por `de.COD.3` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.de.015` | Valor negativo ordinario | `-2.00` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Rechaza (`de.COD.5`) | `de.COD.4` · ALERTA | `de.LIM.1` · ALERTA | **No** |
| `TC.de.016` | Valor inmediatamente menor a `-1` | `-1.01` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Rechaza (`de.COD.5`) | `de.COD.4` · ALERTA | `de.LIM.1` · ALERTA | **No** |
| `TC.de.058` | Valor inmediatamente mayor a `-1` | `-0.99` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Rechaza (`de.COD.5`) | `de.COD.4` · ALERTA | `de.LIM.1` · ALERTA | **No** |
| `TC.de.018` | Límite inferior a cero por `0.01` | `-0.01` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00`; valor anterior `1.50` | Rechaza (`de.COD.5`); mantiene `1.50` | `de.COD.4` · ALERTA | `de.LIM.1` · ALERTA | **No** |
| `TC.de.019` | Negativo en primera corrida | `-0.01` | Fila 1; `a=1.00` | Rechaza (`de.COD.5`) | `de.COD.4` · ALERTA | `de.LIM.1` · ALERTA | **No** |
| `TC.de.020` | Continuidad exacta | `1.50` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Acepta | — | — | Sí |
| `TC.de.021` | Separación hacia adelante de `0.01` | `1.51` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Acepta | `de.COD.6` · ALERTA | `de.CRU.1` · ALERTA | **No** |
| `TC.de.022` | Retroceso sin intersección | `0.20` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=0.50` | Acepta | `de.COD.6` · ALERTA | `de.CRU.1` · ALERTA | **No** |
| `TC.de.023` | Separación de `0.01` antes del tramo previo | `0.20` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=0.59` | Acepta | `de.COD.6` · ALERTA | `de.CRU.1` · ALERTA | **No** |
| `TC.de.024` | Contacto de extremos sin solapamiento | `0.20` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=0.60` | Acepta | `de.COD.6` · ALERTA | `de.CRU.1` · ALERTA | **No** |
| `TC.de.028` | Solapamiento mínimo en el extremo final | `1.49` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.029` | Solapamiento mínimo en el extremo inicial | `0.20` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=0.61` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.030` | Mismo inicio; tramo actual más corto | `0.60` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=0.80` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.031` | Tramo actual contenido en el previo | `0.80` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=0.99` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.032` | Mismo final; inicio dentro del tramo previo | `0.80` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=1.00` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.033` | Inicio dentro; final más allá del previo | `0.80` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=1.20` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.035` | Tramo actual contiene al previo | `0.00` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=1.01` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.059` | Inicio anterior; mismo final | `0.20` | Fila `i>2`; `Anterior=[0.60,1.00)`; `a=1.00` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.036` | Tramos completamente idénticos | `0.00` | Fila 2; `Anterior=[0.00,1.50)`; `a=1.50` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.037` | Mismo inicio; final más allá del previo | `0.00` | Fila 2; `Anterior=[0.00,1.50)`; `a=2.00` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA | **No** |
| `TC.de.039` | Autocompletar desde `a` anterior | `1.50` | Agregar corrida a partir de `Anterior=[0.00,1.50)` en fila 2; `a` actual aún vacío durante el autocompletado; posteriormente se registra `a=2.00` | Autocompleta `1.50` | — | — | Sí |
| `TC.de.041` | Autocompletar profundidad ≥ 750.00 con advertencia | `750.01` | Agregar corrida; Fila `i>2`; `Anterior=[749.51,750.01)`; `a=750.51` | Autocompleta `750.01` | `de.COD.8` · ADVERTENCIA | `de.COD.9` · ADVERTENCIA | Sí |
| `TC.de.047` | Valor 749.99 inmediatamente fuera de la advertencia | `749.99` | Fila `i>2`; `Anterior=[749.49,749.99)`; `a=750.49` | Acepta | — | — | Sí |
| `TC.de.048` | Primer valor con advertencia de profundidad: 750.00 | `750.00` | Fila `i>2`; `Anterior=[749.50,750.00)`; `a=750.50` | Acepta | `de.COD.8` · ADVERTENCIA | `de.COD.9` · ADVERTENCIA | Sí |
| `TC.de.049` | 750.01 dentro del rango de advertencia | `750.01` | Fila `i>2`; `Anterior=[749.51,750.01)`; `a=750.51` | Acepta | `de.COD.8` · ADVERTENCIA | `de.COD.9` · ADVERTENCIA | Sí |
| `TC.de.060` | Superior a 1000: rechazo UI con advertencia QAQC | `1000.01` | Fila `i>2`; `Anterior=[999.51,1000.01)`; `a=1000.51` | Rechaza (`de.COD.3`) | `de.COD.8` · ADVERTENCIA | `de.COD.9` · ADVERTENCIA | **No** |
| `TC.de.054` | Discontinuidad y advertencia de profundidad | `750.01` | Fila `i>2`; `Anterior=[749.00,750.00)`; `a=750.51` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.8` · ADVERTENCIA | `de.CRU.1` · ALERTA<br>`de.COD.9` · ADVERTENCIA | **No** |
| `TC.de.055` | Solapamiento y advertencia de profundidad | `750.49` | Fila `i>2`; `Anterior=[750.00,750.50)`; `a=750.99` | Acepta | `de.COD.6` · ALERTA<br>`de.COD.7` · ALERTA<br>`de.COD.8` · ADVERTENCIA | `de.CRU.1` · ALERTA<br>`de.CRU.2` · ALERTA<br>`de.COD.9` · ADVERTENCIA | **No** |
| `TC.de.057` | Inicio incorrecto y advertencia de profundidad | `750.01` | Fila 1; `a=750.51` | Acepta | `de.COD.1` · ALERTA<br>`de.COD.8` · ADVERTENCIA | `de.COD.2` · ALERTA<br>`de.COD.9` · ADVERTENCIA | **No** |
| `TC.de.061` | No autocompletar fila 1 | `(vacío)` | Agregar primera corrida del taladro, sin fila anterior; `a` actual aún vacío | No autocompleta; `de` permanece vacío | `de.OBL.1` · VACIO | `de.OBL.2` · VACIO | **No** |
| `TC.de.062` | `a` previa vacía no es cota utilizable | `(vacío)` | Agregar fila 2; `Anterior=[0.00,(vacío))` ; la fila previa es inválida por `a` vacío | No copiar ni fabricar `de=0` o `-1` | `de.OBL.1` · VACIO | `de.OBL.2` · VACIO | **No** |

---

## 2. `a` — Profundidad Final de Corrida (m)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.IntervaloA`
- **Tipo:** `NUMERIC(10,2)`
- **Origen:** Ingreso manual
- **Obligatorio:** sí
- **Admite `-1`:** No

### 2.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `a.OBL.1` / `a.OBL.2` | A vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1` (`0.00` es válido). | Front / Back | `VACIO` | `a` |
| `a.COD.1` | UI A: redondeo y tope 999.99 | **Cuando:** confirma edición<br>**Entonces:** redondea a `2` decimales y rechaza si supera `3` enteros (`999.99`). | UI | — | — |
| `a.COD.2` / `a.LIM.1` | A negativo | **Cuando:** `a < 0` y `a ≠ -1`<br>**Entonces:** emite alerta en `a`. | Front / Back | `ALERTA` | `a` |
| `a.COD.3` | UI A: bloqueo de negativos | **Cuando:** ingresa `a < 0`<br>**Entonces:** rechaza sin pasar a `0`. | UI | — | — |
| `a.COD.4` / `a.CRU.1` | A menor o igual que De | **Dado:** `de` y `a` válidos<br>**Cuando:** `a ≤ de`<br>**Entonces:** emite alerta en `a`. | Front / Back | `ALERTA` | `a` |
| `a.COD.5` / `a.CRU.2` | Avance mayor a 1.60 m | **Dado:** `de` y `a` válidos con `a > de`<br>**Cuando:** `a - de > 1.60`<br>**Entonces:** emite alerta en `a`. | Front / Back | `ALERTA` | `a` |
| `a.COD.9` / `a.COD.10` | A muy profunda (≥ 750 m) | **Cuando:** `a ≥ 750.00` válido<br>**Entonces:** advierte en `a`. | Front / Back | `ADVERTENCIA` | `a` |

### 2.2. Casos de prueba

**Alcance:** EOH y longitud corta se excluyen; sus códigos son históricos/reservados, no reglas de este catálogo. Los TC reservados no tienen resultado esperado.

| ID | Caso | Valor / datos del escenario | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.a.001` | Campo obligatorio vacío | `(vacío)` | Fila 1; `de=0.00` | Vacío | `a.OBL.1` · VACIO | `a.OBL.2` · VACIO | No |
| `TC.a.002` | Marcador numérico de ausencia `-1` | `-1.00` | Fila 1; `de=0.00` | Rechaza `a.COD.3` | `a.OBL.1` · VACIO | `a.OBL.2` · VACIO | No |
| `TC.a.016` | Campo vacío en primera corrida | `(vacío)` | Fila 1; `de=0.00` | Vacío | `a.OBL.1` · VACIO | `a.OBL.2` · VACIO | No |
| `TC.a.017` | Número entero admisible | `1` | Fila 2; `de=0.50` | Acepta | — | — | Sí |
| `TC.a.018` | Valor admisible con un decimal | `1.2` | Fila 2; `de=0.70` | Acepta | — | — | Sí |
| `TC.a.019` | Valor admisible con dos decimales | `1.23` | Fila 2; `de=0.73` | Acepta | — | — | Sí |
| `TC.a.014` | Mayor valor admitido por la UI con advertencia de profundidad | `999.99` | Fila i>2; `de=999.49` | Acepta | `a.COD.9` · ADVERTENCIA | `a.COD.10` · ADVERTENCIA | Sí |
| `TC.a.012` | Cuatro enteros rechazados por UI con advertencia QAQC | `1000.00` | Fila i>2; `de=999.50` | Rechaza `a.COD.1` | `a.COD.9` · ADVERTENCIA | `a.COD.10` · ADVERTENCIA | No |
| `TC.a.013` | Redondeo de tres decimales en UI | `100.123` | Fila i>2; `de=100.00`; prueba UI sobre la entrada antes de confirmar | Redondea a `100.12` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo edición UI) |
| `TC.a.020` | Negativo ordinario | `-2.00` | Fila 1; `de=0.00` | Rechaza `a.COD.3` | `a.COD.2` · ALERTA | `a.LIM.1` · ALERTA | No |
| `TC.a.021` | Inmediatamente por debajo del marcador `-1` | `-1.01` | Fila 1; `de=0.00` | Rechaza `a.COD.3` | `a.COD.2` · ALERTA | `a.LIM.1` · ALERTA | No |
| `TC.a.022` | Inmediatamente por encima del marcador `-1` | `-0.99` | Fila 1; `de=0.00` | Rechaza `a.COD.3` | `a.COD.2` · ALERTA | `a.LIM.1` · ALERTA | No |
| `TC.a.003` | Límite inferior de cero por `0.01` | `-0.01` | Fila 1; `de=0.00` | Rechaza `a.COD.3` | `a.COD.2` · ALERTA | `a.LIM.1` · ALERTA | No |
| `TC.a.004` | Longitud nula con ambas cotas a cero | `0.00` | Fila 1; `de=0.00` | Acepta | `a.COD.4` · ALERTA | `a.CRU.1` · ALERTA | No |
| `TC.a.005` | Longitud negativa de `0.50 m` | `1.00` | Fila 2; `de=1.50` | Acepta | `a.COD.4` · ALERTA | `a.CRU.1` · ALERTA | No |
| `TC.a.024` | Longitud nula en profundidad positiva | `1.50` | Fila 2; `de=1.50` | Acepta | `a.COD.4` · ALERTA | `a.CRU.1` · ALERTA | No |
| `TC.a.025` | Valor `a` menor que `de` por `0.01` | `1.49` | Fila 2; `de=1.50` | Acepta | `a.COD.4` · ALERTA | `a.CRU.1` · ALERTA | No |
| `TC.a.026` | Valor `a` mayor que `de` por `0.01` | `1.51` | Fila 2; `de=1.50` | Acepta | — | — | Sí |
| `TC.a.027` | Mínima longitud positiva con `de=0` | `0.01` | Fila 1; `de=0.00` | Acepta | — | — | Sí |
| `TC.a.028` | Inmediatamente por debajo de `1.60 m` | `1.59` | Fila 1; `de=0.00` | Acepta | — | — | Sí |
| `TC.a.010` | Exactamente `1.60 m` | `1.60` | Fila 1; `de=0.00` | Acepta | — | — | Sí |
| `TC.a.011` | Primer exceso del límite: `1.61 m` | `1.61` | Fila 1; `de=0.00` | Acepta | `a.COD.5` · ALERTA | `a.CRU.2` · ALERTA | No |
| `TC.a.029` | Límite exacto a profundidad intermedia | `3.60` | Fila i>2; `de=2.00` | Acepta | — | — | Sí |
| `TC.a.030` | Exceso a profundidad intermedia | `3.61` | Fila i>2; `de=2.00` | Acepta | `a.COD.5` · ALERTA | `a.CRU.2` · ALERTA | No |
| `TC.a.031` | Exceso amplio de longitud | `4.00` | Fila i>2; `de=2.00` | Acepta | `a.COD.5` · ALERTA | `a.CRU.2` · ALERTA | No |
| `TC.a.036` | 749.99 inmediatamente inferior a la advertencia | `749.99` | Fila i>2; `de=749.49` | Acepta | — | — | Sí |
| `TC.a.037` | 750.00 primer valor de la advertencia | `750.00` | Fila i>2; `de=749.50` | Acepta | `a.COD.9` · ADVERTENCIA | `a.COD.10` · ADVERTENCIA | Sí |
| `TC.a.038` | 750.01 dentro del rango de advertencia | `750.01` | Fila i>2; `de=749.51` | Acepta | `a.COD.9` · ADVERTENCIA | `a.COD.10` · ADVERTENCIA | Sí |
| `TC.a.039` | 800.00 dentro del rango de advertencia | `800.00` | Fila i>2; `de=799.50` | Acepta | `a.COD.9` · ADVERTENCIA | `a.COD.10` · ADVERTENCIA | Sí |
| `TC.a.046` | Primer centímetro superior a 1000: rechazo UI con advertencia QAQC | `1000.01` | Fila i>2; `de=999.51`; `perf=0.50` | Rechaza `a.COD.1` | `a.COD.9` · ADVERTENCIA | `a.COD.10` · ADVERTENCIA | No |
| `TC.a.041` | Longitud negativa más advertencia de profundidad | `750.01` | Fila i>2; `de=750.02` | Acepta | `a.COD.4` · ALERTA<br>`a.COD.9` · ADVERTENCIA | `a.CRU.1` · ALERTA<br>`a.COD.10` · ADVERTENCIA | No |
| `TC.a.043` | Longitud excesiva más advertencia de profundidad | `750.01` | Fila i>2; `de=748.40` | Acepta | `a.COD.5` · ALERTA<br>`a.COD.9` · ADVERTENCIA | `a.CRU.2` · ALERTA<br>`a.COD.10` · ADVERTENCIA | No |
| `TC.a.044` | Longitud excesiva en 750.00 con advertencia | `750.00` | Fila i>2; `de=748.39` | Acepta | `a.COD.5` · ALERTA<br>`a.COD.9` · ADVERTENCIA | `a.CRU.2` · ALERTA<br>`a.COD.10` · ADVERTENCIA | No |

---

## 3. `rec_m` — Longitud Recuperada de Testigo (m)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.LongitudRecuperada`
- **Tipo:** `NUMERIC(10,2)`
- **Origen:** Ingreso manual
- **Obligatorio:** sí
- **Admite `-1`:** No

### 3.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `rec_m.OBL.1` / `rec_m.OBL.2` | Rec. (m) vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1` (`0.00` es válido). | Front / Back | `VACIO` | `rec_m` |
| `rec_m.COD.1` | UI Rec. (m): redondeo y tope 9.99 | **Cuando:** confirma edición<br>**Entonces:** redondea a `2` decimales y rechaza si supera `1` entero (`9.99`). | UI | — | — |
| `rec_m.COD.3` / `rec_m.LIM.1` | Rec. (m) negativa | **Cuando:** `rec_m < 0` y `rec_m ≠ -1`<br>**Entonces:** emite alerta en `rec_m`. | Front / Back | `ALERTA` | `rec_m` |
| `rec_m.COD.2` | UI Rec. (m): bloqueo de negativos | **Cuando:** ingresa cualquier valor negativo<br>**Entonces:** rechaza sin clamping. | UI | — | — |
| `rec_m.COD.4` / `rec_m.CRU.1` | Rec. (m) mayor al avance | **Dado:** `0 < a - de ≤ 1.60` y `rec_m ≥ 0`<br>**Cuando:** `rec_m > a - de`<br>**Entonces:** emite alerta en `rec_m`. | Front / Back | `ALERTA` | `rec_m` |
| `rec_m.COD.5` / `rec_m.COD.6` | Rec. (m) igual a 0.00 | **Dado:** `0 < a - de ≤ 1.60`<br>**Cuando:** `rec_m = 0.00`<br>**Entonces:** advierte en `rec_m`. | Front / Back | `ADVERTENCIA` | `rec_m` |
| `rec_m.COD.10` / `rec_m.COD.11` | RQD + Frag. <10 cm supera Rec. (m) | **Dado:** `0 < a - de ≤ 1.60`, `0 ≤ rec_m ≤ a - de`, `rqd_m ≥ 0`, `small_frag_m ≥ 0` y sin falla previa `F02` ni `small_frag_m.COD.7/.8`<br>**Cuando:** `rqd_m + small_frag_m > rec_m`<br>**Entonces:** emite alerta en `small_frag_m`. | Front / Back | `ALERTA` | `small_frag_m` |
| `rec_m.COD.12` / `small_frag_m.CRU.2` | Suma clasificada supera Rec. (m) | **Dado:** `0 < a - de ≤ 1.60`, `0 ≤ rec_m ≤ a - de`, `3` sumandos `≥ 0` y sin `ERROR` previo en `F02`, `F03`, `F04`, `F05`, `F07` ni `small_frag_m.COD.7/.8`<br>**Cuando:** `rqd_m + lrf_m + small_frag_m > rec_m`<br>**Entonces:** advierte en `small_frag_m`. | Front / Back | `ADVERTENCIA` | `small_frag_m` |
| `rec_m.COD.39` / `rec_m.COD.40` | Suma clasificada menor a Rec. (m) | **Dado:** `0 < a - de ≤ 1.60`, `0 < rec_m ≤ a - de` y `3` sumandos `≥ 0`<br>**Cuando:** `rqd_m + lrf_m + small_frag_m < rec_m`<br>**Entonces:** advierte en `rec_m`. | Front / Back | `ADVERTENCIA` | `rec_m` |
| `rec_m.COD.13` / `rec_m.COD.14` | Frac. Nat. registradas con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `frac_nat > 0`<br>**Entonces:** emite alerta en `frac_nat`. | Front / Back | `ALERTA` | `frac_nat` |
| `rec_m.COD.15` / `rec_m.COD.16` | Buz. <30° registrado con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `frac_buz30 > 0`<br>**Entonces:** emite alerta en `frac_buz30`. | Front / Back | `ALERTA` | `frac_buz30` |
| `rec_m.COD.17` / `rec_m.COD.18` | Buz. 30–60° registrado con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `frac_buz60 > 0`<br>**Entonces:** emite alerta en `frac_buz60`. | Front / Back | `ALERTA` | `frac_buz60` |
| `rec_m.COD.19` / `rec_m.COD.20` | Buz. >60° registrado con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `frac_buz90 > 0`<br>**Entonces:** emite alerta en `frac_buz90`. | Front / Back | `ALERTA` | `frac_buz90` |
| `rec_m.COD.21` / `rec_m.COD.22` | Resistencia ≥ R3 con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `resistencia ∈ {R3, R4, R5, R6}`<br>**Entonces:** emite alerta en `resistencia`. | Front / Back | `ALERTA` | `resistencia` |
| `rec_m.COD.23` / `rec_m.COD.24` | Abertura > 0 con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `abertura > 0`<br>**Entonces:** advierte en `abertura`. | Front / Back | `ADVERTENCIA` | `abertura` |
| `rec_m.COD.25` / `rec_m.COD.26` | Rugosidad registrada con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `rugosidad ∈ {1, 2, 3, 4, 5, 6, 7, 8, 9}`<br>**Entonces:** advierte en `rugosidad`. | Front / Back | `ADVERTENCIA` | `rugosidad` |
| `rec_m.COD.27` / `rec_m.COD.28` | JRC10 registrado con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `0 ≤ jrc10 ≤ 20`<br>**Entonces:** advierte en `jrc10`. | Front / Back | `ADVERTENCIA` | `jrc10` |
| `rec_m.COD.29` / `rec_m.COD.30` | Espesor > 0 con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `espesor > 0`<br>**Entonces:** advierte en `espesor`. | Front / Back | `ADVERTENCIA` | `espesor` |
| `rec_m.COD.31` / `rec_m.COD.32` | Litología competente con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60`, `rec_m = 0` y `(lito1, lito2, lito3)` válido para el proyecto<br>**Cuando:** es roca competente (`INTRUSIVOS`, `ENDOSKARN`, `GSK`, `PSK`, `MSK`, `ESK`, `HFL` o `QZT`; excluye `OVD`, `QT`, calizas `LMT`, mármoles `MBL`/`MBC` y brechas)<br>**Entonces:** advierte en la columna determinante (`lito2` en skarn/metamórfica; `lito3` o `lito1` en intrusivos).<br>*Si falta proyecto o combinación inválida → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito2/lito3/lito1` |
| `rec_m.COD.33` / `rec_m.COD.34` | Estructura de roca con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `tipo_est1` o `tipo_est2 ∈ {F-10, JN, BED, VN, CON, DQ}`<br>**Entonces:** advierte en cada celda coincidente (`tipo_est1`/`tipo_est2`). | Front / Back | `ADVERTENCIA` | `tipo_est1/2` |
| `rec_m.COD.35` / `rec_m.COD.36` | Relleno duro con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `relleno1` o `relleno2 ∈ {FBX, SIO, QZ, SU, OX, ep}`<br>**Entonces:** advierte en cada celda coincidente (`relleno1`/`relleno2`). | Front / Back | `ADVERTENCIA` | `relleno1/2` |
| `rec_m.COD.37` / `rec_m.COD.38` | Intemperismo SWD o UWF con Rec. = 0 | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0`<br>**Cuando:** `intemperismo ∈ {SWD, UWF}`<br>**Entonces:** emite alerta en `intemperismo`. | Front / Back | `ALERTA` | `intemperismo` |

### 3.2. Casos de prueba

**Contextos:** `B0`: `de=0, a=1, rec=0, rqd=lrf=frag=0, frac_nat=0`, demás valores no problemáticos. `B1`: `perf=1.50, rec=1.00, rqd=lrf=frag=0`, resistencia `R3`, intemperismo `MWM`, `frac_nat=5`; F11 puede advertir por suma inferior. Cada caso modifica únicamente lo indicado.

| ID | Caso | Valor / datos del escenario | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.rec_m.001` | Campo obligatorio vacío | `(vacío)` | `B1`; rec vacío | Vacío | `rec_m.OBL.1` · VACIO | `rec_m.OBL.2` · VACIO | No |
| `TC.rec_m.002` | Marcador de ausencia `-1` | `-1.00` | `B1` | Rechaza `rec_m.COD.2` | `rec_m.OBL.1` · VACIO | `rec_m.OBL.2` · VACIO | No |
| `TC.rec_m.003` | Entero válido | `1` | `B1`; `perf=1.50` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.004` | Un decimal válido | `1.2` | `B1`; `perf=1.50` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.005` | Dos decimales válidos | `1.23` | `B1`; `perf=1.50` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.006` | Máximo de un dígito entero | `9.99` | `B1`; `perf=1.50`; `rec_m>perf` suspende F11 | Acepta | `rec_m.COD.4` · ALERTA | `rec_m.CRU.1` · ALERTA | No |
| `TC.rec_m.007` | Primer valor con dos enteros | `10.00` | `B1`; `perf=1.50`; `rec_m>perf` suspende F11 | Rechaza `rec_m.COD.1` | `rec_m.COD.4` · ALERTA | `rec_m.CRU.1` · ALERTA | No |
| `TC.rec_m.008` | Redondeo en el editor | `1.234` | `B1`; `perf=1.50`; prueba de edición UI; Front/Back no evaluados | Redondea a `1.23` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo edición UI) |
| `TC.rec_m.009` | Negativo inferior a -1 | `-1.01` | `B1` | Rechaza `rec_m.COD.2` | `rec_m.COD.3` · ALERTA | `rec_m.LIM.1` · ALERTA | No |
| `TC.rec_m.010` | Negativo superior a -1 | `-0.99` | `B1` | Rechaza `rec_m.COD.2` | `rec_m.COD.3` · ALERTA | `rec_m.LIM.1` · ALERTA | No |
| `TC.rec_m.011` | Negativo mínimo de 0.01 | `-0.01` | `B1` | Rechaza `rec_m.COD.2` | `rec_m.COD.3` · ALERTA | `rec_m.LIM.1` · ALERTA | No |
| `TC.rec_m.012` | Recuperación cero, valor válido | `0.00` | `B0`; `a=1.50`, `perf=1.50`; demás dependencias iguales a B0 | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.013` | Primer centímetro recuperado | `0.01` | `B1`; `perf=1.50` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.014` | Recuperación 0.01 menor que perforación | `1.49` | `B1`; `perf=1.50` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.015` | Recuperación exactamente igual a perforado | `1.50` | `B1`; `perf=1.50` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.016` | Exceso mínimo de 0.01 m | `1.51` | `B1`; `perf=1.50`; `rec_m>perf` suspende F11 | Acepta | `rec_m.COD.4` · ALERTA | `rec_m.CRU.1` · ALERTA | No |
| `TC.rec_m.017` | Recuperación parcial intermedia | `0.75` | `B1`; `perf=1.50` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.018` | RQD igual a recuperación | `1.00` | `B1`; `rqd_m=1.00` | Acepta | — | — | Sí |
| `TC.rec_m.019` | RQD excede por 0.01 | `1.00` | `B1`; `rqd_m=1.01` | Acepta | `rqd_m.COD.3` · ALERTA | `rqd_m.CRU.1` · ALERTA | No |
| `TC.rec_m.020` | RQD positivo válido (≥10 cm) con recuperación cero | `0.00` | `B0`; `rqd_m=0.10` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rqd_m.COD.3` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rqd_m.CRU.1` · ALERTA | No |
| `TC.rec_m.021` | LRF inferior a recuperación | `1.00` | `B1`; `lrf_m=0.99` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.022` | LRF igual a recuperación | `1.00` | `B1`; `lrf_m=1.00` | Acepta | — | — | Sí |
| `TC.rec_m.023` | LRF excede por 0.01 | `1.00` | `B1`; `lrf_m=1.01` | Acepta | `rec_m.COD.9` · ADVERTENCIA | `lrf_m.CRU.1` · ADVERTENCIA | Sí |
| `TC.rec_m.024` | LRF igual al avance | `1.00` | `B1`; `lrf_m=1.50` | Acepta | `rec_m.COD.9` · ADVERTENCIA | `lrf_m.CRU.1` · ADVERTENCIA | Sí |
| `TC.rec_m.025` | LRF positivo con recuperación cero | `0.00` | `B0`; `lrf_m=0.60` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.9` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`lrf_m.CRU.1` · ADVERTENCIA | Sí |
| `TC.rec_m.026` | Fragmentos recuperados en límite | `1.00` | `B1`; `rqd_m=0.60`; `small_frag_m=0.40` | Acepta | — | — | Sí |
| `TC.rec_m.027` | Exceso mínimo de fragmentos recuperados | `1.00` | `B1`; `rqd_m=0.60`; `small_frag_m=0.41` | Acepta | `rec_m.COD.10` · ALERTA | `rec_m.COD.11` · ALERTA | No |
| `TC.rec_m.028` | Solo fragmentos menores positivos sin recuperación | `0.00` | `B0`; `rqd_m=0.00`; `small_frag_m=0.01` (F05 suprimida por cota individual) | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`small_frag_m.COD.7` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`small_frag_m.COD.8` · ALERTA | No |
| `TC.rec_m.029` | Suma recuperada inferior a recuperación | `1.00` | `B1`; `rqd_m=0.60`; `small_frag_m=0.39` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí |
| `TC.rec_m.030` | Suma completa igual a recuperación | `1.00` | `B1`; `rqd_m=0.60`; `lrf_m=0.20`; `small_frag_m=0.20` | Acepta | — | — | Sí |
| `TC.rec_m.031` | Suma completa excede recuperación por 0.01 | `1.00` | `B1`; `rqd_m=0.60`; `lrf_m=0.21`; `small_frag_m=0.20` | Acepta | `rec_m.COD.12` · ADVERTENCIA | `small_frag_m.CRU.2` · ADVERTENCIA | Sí |
| `TC.rec_m.032` | LRF causa advertencia de suma sin exceder por sí mismo | `1.00` | `B1`; `rqd_m=0.60`; `lrf_m=0.30`; `small_frag_m=0.20` | Acepta | `rec_m.COD.12` · ADVERTENCIA | `small_frag_m.CRU.2` · ADVERTENCIA | Sí |
| `TC.rec_m.033` | Suma con LRF lavado del ejemplo | `1.30` | `B1`; `rqd_m=0.95`; `lrf_m=0.40`; `small_frag_m=0.15` | Acepta | `rec_m.COD.12` · ADVERTENCIA | `small_frag_m.CRU.2` · ADVERTENCIA | Sí |
| `TC.rec_m.034` | frac_nat: Conteo cero permitido | `0.00` | `B0`; `frac_nat=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.035` | frac_nat: Primer conteo positivo | `0.00` | `B0`; `frac_nat=1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.13` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.14` · ALERTA | No |
| `TC.rec_m.036` | frac_buz30: Conteo cero permitido | `0.00` | `B0`; `frac_buz30=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.037` | frac_buz30: Primer conteo positivo | `0.00` | `B0`; `frac_buz30=1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.15` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.16` · ALERTA | No |
| `TC.rec_m.038` | frac_buz60: Conteo cero permitido | `0.00` | `B0`; `frac_buz60=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.039` | frac_buz60: Primer conteo positivo | `0.00` | `B0`; `frac_buz60=1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.17` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.18` · ALERTA | No |
| `TC.rec_m.040` | frac_buz90: Conteo cero permitido | `0.00` | `B0`; `frac_buz90=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.041` | frac_buz90: Primer conteo positivo | `0.00` | `B0`; `frac_buz90=1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.19` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.20` · ALERTA | No |
| `TC.rec_m.042` | Resistencia R0 sin recuperación | `0.00` | `B0`; `resistencia=R0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.043` | Resistencia R1 sin recuperación | `0.00` | `B0`; `resistencia=R1` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.044` | Resistencia R2 sin recuperación | `0.00` | `B0`; `resistencia=R2` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.045` | Resistencia R3 sin recuperación | `0.00` | `B0`; `resistencia=R3` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.21` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.22` · ALERTA | No |
| `TC.rec_m.046` | Resistencia R4 sin recuperación | `0.00` | `B0`; `resistencia=R4` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.21` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.22` · ALERTA | No |
| `TC.rec_m.047` | Resistencia R6 sin recuperación | `0.00` | `B0`; `resistencia=R6` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.21` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.22` · ALERTA | No |
| `TC.rec_m.048` | Resistencia -1 sin recuperación | `0.00` | `B0`; `resistencia=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.049` | Abertura nula | `0.00` | `B0`; `abertura=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.050` | Abertura positiva mínima | `0.00` | `B0`; `abertura=0.01` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.23` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.24` · ADVERTENCIA | Sí |
| `TC.rec_m.051` | Rugosidad no determinada | `0.00` | `B0`; `rugosidad=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.052` | Primer perfil ISRM | `0.00` | `B0`; `rugosidad=1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.25` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.26` · ADVERTENCIA | Sí |
| `TC.rec_m.053` | Último perfil ISRM | `0.00` | `B0`; `rugosidad=9` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.25` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.26` · ADVERTENCIA | Sí |
| `TC.rec_m.054` | JRC no determinado | `0.00` | `B0`; `jrc10=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.055` | JRC cero medido | `0.00` | `B0`; `jrc10=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.27` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.28` · ADVERTENCIA | Sí |
| `TC.rec_m.056` | JRC máximo medido | `0.00` | `B0`; `jrc10=20` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.27` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.28` · ADVERTENCIA | Sí |
| `TC.rec_m.057` | Espesor cero | `0.00` | `B0`; `espesor=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.058` | Espesor positivo mínimo | `0.00` | `B0`; `espesor=0.01` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.29` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.30` · ADVERTENCIA | Sí |
| `TC.rec_m.059` | Intrusivo resistente sin recuperación | `0.00` | `B0` (Ferrobamba); `MBF2 \| MBF \| MBF2` (combinación válida) | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.31` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.32` · ADVERTENCIA | Sí |
| `TC.rec_m.060` | Skarn resistente en `lito2` sin recuperación (`GSK` prevalece sobre `LMT_M`) | `0.00` | `B0` (Ferrobamba); `LMT \| GSK \| LMT_M` (combinación válida) | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.31` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.32` · ADVERTENCIA | Sí |
| `TC.rec_m.061` | Mármol `MBL` sin advertencia | `0.00` | `B0` (Ferrobamba); `LMT \| MBL \| LMT_M` (combinación válida) | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.062` | Caliza `LMT_M` sin advertencia | `0.00` | `B0` (Ferrobamba); `LMT \| LMT \| LMT_M` (combinación válida) | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.063` | Litologías inválidas o `-1` dejan `rec_m.COD.31/.32` como `INDETERMINADO` | `0.00` | `B0`; `lito1=lito2=lito3=-1` (o vacías; emiten su propio `VACIO`) | Acepta | `rec_m.COD.5` · ADVERTENCIA (más reglas propias de `lito1/2/3`) | `rec_m.COD.6` · ADVERTENCIA (más reglas propias de `lito1/2/3`) | No (por obligatoriedad de litología) |
| `TC.rec_m.064` | Falla menor registrada | `0.00` | `B0`; `tipo_est1=F-10` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.33` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.34` · ADVERTENCIA | Sí |
| `TC.rec_m.065` | Diaclasa registrada en estructura secundaria | `0.00` | `B0`; `tipo_est2=JN` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.33` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.34` · ADVERTENCIA | Sí |
| `TC.rec_m.066` | Falla mayor F+10 sin advertencia | `0.00` | `B0`; `tipo_est1=F+10` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.067` | Roca fracturada RF sin advertencia | `0.00` | `B0`; `tipo_est1=RF` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.068` | Sin estructuras SE sin recuperación dispara advertencia externa | `0.00` | `B0`; `tipo_est1=SE` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`tipo_est1.COD.9` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA<br>`tipo_est1.CRU.3` · ADVERTENCIA (externa) | Sí |
| `TC.rec_m.069` | Relleno duro en relleno1 | `0.00` | `B0`; `relleno1=QZ` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.35` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.36` · ADVERTENCIA | Sí |
| `TC.rec_m.070` | Relleno duro en relleno2 | `0.00` | `B0`; `relleno2=FBX` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.35` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.36` · ADVERTENCIA | Sí |
| `TC.rec_m.071` | Junta limpia cwf sin advertencia | `0.00` | `B0`; `relleno1=cwf` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.072` | Relleno blando cl sin advertencia | `0.00` | `B0`; `relleno1=cl` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.073` | Intemperismo HWA sin recuperación | `0.00` | `B0`; `intemperismo=HWA` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.074` | Intemperismo MWM sin recuperación | `0.00` | `B0`; `intemperismo=MWM` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí |
| `TC.rec_m.075` | Intemperismo SWD sin recuperación | `0.00` | `B0`; `intemperismo=SWD` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.37` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.38` · ALERTA | No |
| `TC.rec_m.076` | Intemperismo UWF sin recuperación | `0.00` | `B0`; `intemperismo=UWF` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.37` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.38` · ALERTA | No |
| `TC.rec_m.077` | Fracturas naturales y tres buzamientos positivos | `0.00` | `B0`; `frac_nat=1`; buzamientos `1,1,1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.13` · ALERTA<br>`rec_m.COD.15` · ALERTA<br>`rec_m.COD.17` · ALERTA<br>`rec_m.COD.19` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.14` · ALERTA<br>`rec_m.COD.16` · ALERTA<br>`rec_m.COD.18` · ALERTA<br>`rec_m.COD.20` · ALERTA | No |
| `TC.rec_m.078` | Resistencia alta y roca fresca simultáneas | `0.00` | `B0`; `resistencia=R4`; `intemperismo=UWF` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.21` · ALERTA<br>`rec_m.COD.37` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.22` · ALERTA<br>`rec_m.COD.38` · ALERTA | No |
| `TC.rec_m.079` | Litología resistente, estructura específica y relleno duro | `0.00` | `B0`; final `MBF2`; `tipo_est1=JN`; `relleno1=QZ` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.31` · ADVERTENCIA<br>`rec_m.COD.33` · ADVERTENCIA<br>`rec_m.COD.35` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.32` · ADVERTENCIA<br>`rec_m.COD.34` · ADVERTENCIA<br>`rec_m.COD.36` · ADVERTENCIA | Sí |
| `TC.rec_m.080` | Propiedades de junta sin recuperación | `0.00` | `B0`; `abertura=0.01`; `rugosidad=1`; `jrc10=0`; `espesor=1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.23` · ADVERTENCIA<br>`rec_m.COD.25` · ADVERTENCIA<br>`rec_m.COD.27` · ADVERTENCIA<br>`rec_m.COD.29` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.24` · ADVERTENCIA<br>`rec_m.COD.26` · ADVERTENCIA<br>`rec_m.COD.28` · ADVERTENCIA<br>`rec_m.COD.30` · ADVERTENCIA | Sí |
| `TC.rec_m.081` | Advertencia de LRF con recuperación cero y resistencia alta | `0.00` | `B0`; `lrf_m=0.60`; `resistencia=R3` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.9` · ADVERTENCIA<br>`rec_m.COD.21` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`lrf_m.CRU.1` · ADVERTENCIA<br>`rec_m.COD.22` · ALERTA | No |
| `TC.rec_m.082` | Desactivar Z al recuperar 0.01 m | `0.01` | `B1`; `rec_m=0.01`; `R6`, fracturas `1`, `UWF`; Z se desactiva, pero las bandas RQD bajas externas siguen aplicando | Acepta | — (reglas RQD externas)<br>`rec_m.COD.39` · ADVERTENCIA | — (reglas RQD externas)<br>`rec_m.COD.40` · ADVERTENCIA | Sí (campo); No global: `rqd_m.COD.15/16` y `rqd_m.COD.21/22` por RQD 0% |
| `TC.rec_m.083` | RQD desconocido; suma parcial inferior a recuperación | `1.00` | `B1`; `rqd_m=-1`, `small_frag_m=0.40`, `lrf_m=0.20`; suma indeterminada | Acepta | — | — | Sí (campo) |
| `TC.rec_m.084` | RQD sin información; fragmentos exceden recuperación (F05/F06 indeterminadas) | `1.00` | `B1`; `rqd_m=-1`, `small_frag_m=1.01`, `lrf_m=0.00`; aplica cota individual en `small_frag_m` | Acepta | `small_frag_m.COD.7` · ALERTA | `small_frag_m.COD.8` · ALERTA | No (global; `Sí (local rec_m)`) |
| `TC.rec_m.085` | RQD sin información; F06 indeterminada | `1.00` | `B1`; `rqd_m=-1`, `small_frag_m=0.40`, `lrf_m=0.70` ; suma requerida → **INDETERMINADO** | Acepta | — | — | Sí (campo) |
| `TC.rec_m.086` | RQD desconocido; suma parcial exactamente en límite | `1.00` | `B1`; `rqd_m=-1`, `small_frag_m=0.40`, `lrf_m=0.60`; indeterminado | Acepta | — | — | Sí (campo) |
| `TC.rec_m.087` | Fragmentos menores sin información; F06 indeterminada | `1.00` | `B1`; `rqd_m=0.50`, `small_frag_m=-1`, `lrf_m=0.60` ; suma requerida → **INDETERMINADO** | Acepta | — | — | Sí (campo) |
| `TC.rec_m.088` | Fragmentos menores desconocidos; mínimos exactamente en límite | `1.00` | `B1`; `rqd_m=0.50`, `small_frag_m=-1`, `lrf_m=0.50`; indeterminado | Acepta | — | — | Sí (campo) |
| `TC.rec_m.089` | LRF desconocido; RQD y fragmentos exceden | `1.00` | `B1`; `rqd_m=0.50`, `small_frag_m=0.60`, `lrf_m=-1` | Acepta | `rec_m.COD.10` · ALERTA | `rec_m.COD.11` · ALERTA | No |
| `TC.rec_m.090` | LRF desconocido; RQD y fragmentos en límite | `1.00` | `B1`; `rqd_m=0.50`, `small_frag_m=0.50`, `lrf_m=-1`; indeterminado F06 | Acepta | — | — | Sí (campo) |
| `TC.rec_m.091` | Dos componentes desconocidos; no afirmar suma completa | `1.00` | `B1`; `rqd_m=-1`, `small_frag_m=-1`, `lrf_m=0.40` | Acepta | — | — | Sí (campo) |
| `TC.rec_m.092` | RQD desconocido y recuperación cero | `0.00` | `B0`; `rqd_m=-1`, `small_frag_m=0`, `lrf_m=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.093` | Longitud positiva con RQD=-1: F05 indeterminada, aplica cota individual | `0.00` | `B0`; `rqd_m=-1`, `small_frag_m=0.01`, `lrf_m=0`; F05 = INDETERMINADO | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`small_frag_m.COD.7` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`small_frag_m.COD.8` · ALERTA | No (global; local `rec_m` solo ADV) |
| `TC.rec_m.094` | RQD y fragmentos menores desconocidos con recuperación cero | `0.00` | `B0`; `rqd_m=-1`, `small_frag_m=-1`, `lrf_m=0` | Acepta | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.095` | LRF conocido sobre recuperación y RQD desconocido | `0.00` | `B0`; `rqd_m=-1`, `small_frag_m=-1`, `lrf_m=0.60` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.9` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA<br>`lrf_m.CRU.1` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.096` | F07 no opera con RQD=-1 aunque haya suma parcial elevada | `1.00` | `B1`; `rqd_m=-1`, `small_frag_m=0.80`, `lrf_m=0.80`; F06 y F07 → INDETERMINADO (no usar cota 1.60) | Acepta | — | — | Sí (campo) |
| `TC.rec_m.097` | Fragmentación natural RQD elevada es regla de otra hoja | `1.00` | `perf=1.00`; `rqd_m=0.90`, `frac_nat=10`, `small_frag_m=0`, `lrf_m=0`; **advertencia RQD-FR-01 en `rqd_m`** | Acepta | — (validación propia de `rqd_m`)<br>`rec_m.COD.39` · ADVERTENCIA | — (validación propia de `rqd_m`)<br>`rec_m.COD.40` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.098` | RQD bajo con recuperación alta y pocas fracturas pertenece a RQD | `1.00` | `perf=1.00`; `rqd_m=0.10`, `frac_nat=0`, `small_frag_m=0`, `lrf_m=0`; **advertencia RQD-FR-02 en `rqd_m`** | Acepta | — (validación propia de `rqd_m`)<br>`rec_m.COD.39` · ADVERTENCIA | — (validación propia de `rqd_m`)<br>`rec_m.COD.40` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.100` | Faltante mínimo de 0.01 m | `1.00` | `B1`; `rqd_m=0.60`; `lrf_m=0.20`; `small_frag_m=0.19` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.102` | Faltante con LRF cero | `1.00` | `B1`; `rqd_m=0.60`; `lrf_m=0`; `small_frag_m=0.20` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.103` | Faltante con LRF positiva | `1.00` | `B1`; `rqd_m=0.50`; `lrf_m=0.30`; `small_frag_m=0.10` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.105` | Sumandos rqd=-1, faltante no demostrable | `1.00` | `B1`; `rqd_m=-1`; `lrf_m=0.20`; `small_frag_m=0.20` | Acepta | — | — | Sí (campo) |
| `TC.rec_m.106` | Sumando LRF=-1, faltante no demostrable | `1.00` | `B1`; `rqd_m=0.50`; `lrf_m=-1`; `small_frag_m=0.20` | Acepta | — | — | Sí (campo) |
| `TC.rec_m.107` | Sumando fragmentos=-1, faltante no demostrable | `1.00` | `B1`; `rqd_m=0.50`; `lrf_m=0.20`; `small_frag_m=-1` | Acepta | — | — | Sí (campo) |
| `TC.rec_m.112` | Límite exacto del faltante 0.01 en rec 1.20 | `1.20` | `B1`; `rqd_m=0.60`; `lrf_m=0.20`; `small_frag_m=0.39` | Acepta | `rec_m.COD.39` · ADVERTENCIA | `rec_m.COD.40` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.113` | Resistencia R5 con recuperación cero | `0.00` | `B0`; `resistencia=R5` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.21` · ALERTA | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.22` · ALERTA | No |
| `TC.rec_m.114` | Dos estructuras disparan dos incidencias del mismo código | `0.00` | `B0`; `tipo_est1=JN`; `tipo_est2=BED`; **TC condicionado:** validar que la combinación de ambas estructuras esté admitida en catálogo antes de ejecutarlo | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.33` · ADVERTENCIA **en tipo_est1**<br>`rec_m.COD.33` · ADVERTENCIA **en tipo_est2** | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.34` · ADVERTENCIA **en tipo_est1**<br>`rec_m.COD.34` · ADVERTENCIA **en tipo_est2** | Sí (campo) |
| `TC.rec_m.115` | Dos rellenos disparan dos incidencias del mismo código | `0.00` | `B0`; `relleno1=QZ`; `relleno2=FBX`; **TC condicionado:** validar que el catálogo admita ambos rellenos simultáneos antes de ejecutarlo | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.35` · ADVERTENCIA **en relleno1**<br>`rec_m.COD.35` · ADVERTENCIA **en relleno2** | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.36` · ADVERTENCIA **en relleno1**<br>`rec_m.COD.36` · ADVERTENCIA **en relleno2** | Sí (campo) |
| `TC.rec_m.116` | F11 suspendida por perforación no positiva | `1.00` | `B1`; `de=1.50`, `a=1.50`, `perf=0`; `rqd_m=lrf_m=small_frag_m=0` | Acepta `rec_m`; `a` inválida | — por geometría | — por geometría | No global (`a.CRU.1`); sí (local rec_m) |
| `TC.rec_m.117` | `frac_nat=-1` no activa Z02 | `0.00` | `B0`; `frac_nat=-1` permitido como SIN INFORMACIÓN | Acepta `frac_nat=-1` | `rec_m.COD.5` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA | Sí (campo) |
| `TC.rec_m.118` | F05 indeterminada con RQD desconocido; cota individual bloquea exceso | `1.00` | `B1`; `rqd_m=-1`; `small_frag_m=1.01`; `lrf_m=0`; la suma F05 no usa mínimos, pero aplica `COD.7/.8` | Acepta | `small_frag_m.COD.7` · ALERTA | `small_frag_m.COD.8` · ALERTA | No (global; `Sí (local rec_m)`) |
| `TC.rec_m.119` | F06 indeterminada si `lrf_m=-1` | `1.00` | `B1`; `rqd_m=0.60`; `small_frag_m=0.20`; `lrf_m=-1` | Acepta | — | — | Sí (campo) |
| `TC.rec_m.120` | Fallback a `lito1` BUENA cuando `lito3` y `lito2` son `-1` | `0.00` | `B0`; `lito3=-1`; `lito2=-1`; `lito1=GD` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.31` · ADVERTENCIA **en lito1** | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.32` · ADVERTENCIA **en lito1** | Sí (campo) |

---

## 4. `rqd_m` — Metraje RQD (m)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`
- **Tipo:** `NUMERIC(10,2)`
- **Origen:** Ingreso manual
- **Obligatorio:** sí
- **Admite `-1`:** Sí

**Magnitudes utilizadas:** `perf=a-de`; `RQD% = 100×rqd_m/perf` (no `rqd_m/rec_m`); `rec_pct=100×rec_m/perf`. Bandas estrictas: alto `>80%`, bajo `<20%`; sin redondear porcentajes para comparar.

### 4.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `rqd_m.OBL.1` / `rqd_m.OBL.2` | RQD vacío | **Entonces:** no debe estar vacío; acepta `-1` y `0.00`. | Front / Back | `VACIO` | `rqd_m` |
| `rqd_m.COD.1` | UI RQD: redondeo y tope 9.99 | **Cuando:** confirma edición<br>**Entonces:** redondea a `2` decimales; admite hasta `1` entero (`9.99`) o `-1`. | UI | — | — |
| `rqd_m.COD.2` / `rqd_m.LIM.1` | RQD negativo | **Cuando:** `rqd_m < 0` y `rqd_m ≠ -1`<br>**Entonces:** emite alerta en `rqd_m`. | Front / Back | `ALERTA` | `rqd_m` |
| `rqd_m.COD.4` | UI RQD: bloqueo de negativos | **Cuando:** ingresa negativo `≠ -1`<br>**Entonces:** rechaza sin convertirlo en `-1`. | UI | — | — |
| `rqd_m.COD.3` / `rqd_m.CRU.1` | RQD supera Rec. (m) | **Dado:** `0 < a - de ≤ 1.60`, `0 ≤ rec_m ≤ a - de` y `rqd_m ≥ 0`<br>**Cuando:** `rqd_m > rec_m`<br>**Entonces:** emite alerta en `rqd_m`. | Front / Back | `ALERTA` | `rqd_m` |
| `rqd_m.TRN.1` | UI RQD: conservar vacío vs -1 | **Cuando:** lee vacío o `-1`<br>**Entonces:** muestra `-1` solo si fue ingresado; un vacío queda vacío. | UI | — | — |
| `rqd_m.COD.5` / `rqd_m.COD.6` | RQD entre 0 y 0.10 m | **Cuando:** `0 < rqd_m < 0.10`<br>**Entonces:** emite alerta en `rqd_m` (`0` y `-1` son válidos). | Front / Back | `ALERTA` | `rqd_m` |
| `rqd_m.COD.7` / `rqd_m.COD.8` | RQD alto (>80%) con roca R0–R1 | **Dado:** `rqd_m` físico válido con `RQD% > 80`<br>**Cuando:** `resistencia ∈ {R0, R1}`<br>**Entonces:** advierte en `resistencia`. | Front / Back | `ADVERTENCIA` | `resistencia` |
| `rqd_m.COD.11` / `rqd_m.COD.12` | RQD alto (>80%) con intemperismo CWC | **Dado:** `rqd_m` físico válido con `RQD% > 80`<br>**Cuando:** `intemperismo = CWC`<br>**Entonces:** advierte en `intemperismo`. | Front / Back | `ADVERTENCIA` | `intemperismo` |
| `rqd_m.COD.13` / `rqd_m.COD.14` | RQD alto (>80%) con suelo residual RS | **Dado:** `rqd_m` físico válido con `RQD% > 80`<br>**Cuando:** `intemperismo = RS`<br>**Entonces:** emite alerta en `intemperismo`. | Front / Back | `ALERTA` | `intemperismo` |
| `rqd_m.COD.15` / `rqd_m.COD.16` | RQD bajo (<20%) con roca R5–R6 | **Dado:** `rqd_m` físico válido, `rec_m > 0` y `RQD% < 20`<br>**Cuando:** `resistencia ∈ {R5, R6}`<br>**Entonces:** advierte en `resistencia`. | Front / Back | `ADVERTENCIA` | `resistencia` |
| `rqd_m.COD.19` / `rqd_m.COD.20` | RQD bajo (<20%) con intemperismo SWD | **Dado:** `rqd_m` físico válido, `rec_m > 0` y `RQD% < 20`<br>**Cuando:** `intemperismo = SWD`<br>**Entonces:** advierte en `intemperismo`. | Front / Back | `ADVERTENCIA` | `intemperismo` |
| `rqd_m.COD.21` / `rqd_m.COD.22` | RQD bajo (<20%) con roca fresca UWF | **Dado:** `rqd_m` físico válido, `rec_m > 0` y `RQD% < 20`<br>**Cuando:** `intemperismo = UWF`<br>**Entonces:** emite alerta en `intemperismo`. | Front / Back | `ALERTA` | `intemperismo` |
| `rqd_m.COD.23` / `rqd_m.COD.24` | RQD alto (>80%) con ≥ 10 frac./m | **Dado:** `rqd_m` físico válido con `RQD% > 80`, `rec_m ≥ 0.50`, `lrf_m = 0`, `small_frag_m = 0` y `frac_nat ≥ 0`<br>**Cuando:** `frac_nat / rec_m ≥ 10`<br>**Entonces:** advierte en `rqd_m`. | Front / Back | `ADVERTENCIA` | `rqd_m` |
| `rqd_m.COD.25` / `rqd_m.COD.26` | RQD bajo (<20%) con ≤ 2 frac./m | **Dado:** `rqd_m` físico válido con `RQD% < 20`, `rec_m ≥ 0.50`, `rec_m / (a - de) ≥ 0.80`, `lito1 ∉ {OVD, QT}` válido, `lrf_m = 0`, `frf = 0` *(o ausente/sin dato)* y `frac_nat ≥ 0`<br>**Cuando:** `frac_nat / rec_m ≤ 2`<br>**Entonces:** advierte en `rqd_m`.<br>*Cobertura `OVD/QT`, presencia de roca fracturada (`lrf_m > 0` o `frf > 0`), o faltante/inválido en dependencias → `INDETERMINADO` / no aplica.* | Front / Back | `ADVERTENCIA` | `rqd_m` |

### 4.2. Casos de prueba

**Contexto `BR`:** `de=0, a=1.50, rec=1.50, rqd=0.75, resistencia=R3, intemperismo=MWM, frac_nat=4, frag=lrf=0`. Las condiciones adicionales del TC sustituyen estos valores.

| ID | Caso | Valor / datos del escenario | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.rqd_m.001` | Campo vacío dispara obligatoriedad | `(vacío)` | `BR` | Vacío | `rqd_m.OBL.1` · VACIO | `rqd_m.OBL.2` · VACIO | No |
| `TC.rqd_m.002` | Marcador de ausencia explícito aceptado | `-1.00` | `BR` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.003` | RQD cero determinado | `0.00` | `BR` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.004` | Negativo inmediatamente inferior a -1 | `-1.01` | `BR` | Rechaza `rqd_m.COD.4` | `rqd_m.COD.2` · ALERTA | `rqd_m.LIM.1` · ALERTA | No |
| `TC.rqd_m.005` | Negativo inmediatamente superior a -1 | `-0.99` | `BR` | Rechaza `rqd_m.COD.4` | `rqd_m.COD.2` · ALERTA | `rqd_m.LIM.1` · ALERTA | No |
| `TC.rqd_m.006` | Negativo mínimo | `-0.01` | `BR` | Rechaza `rqd_m.COD.4` | `rqd_m.COD.2` · ALERTA | `rqd_m.LIM.1` · ALERTA | No |
| `TC.rqd_m.007` | Primer centímetro positivo, inferior al mínimo | `0.01` | `BR` | Acepta | `rqd_m.COD.5` · ALERTA | `rqd_m.COD.6` · ALERTA | No |
| `TC.rqd_m.008` | Último valor inferior a 10 cm | `0.09` | `BR` | Acepta | `rqd_m.COD.5` · ALERTA | `rqd_m.COD.6` · ALERTA | No |
| `TC.rqd_m.009` | Límite mínimo permitido del RQD | `0.10` | `BR` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.010` | Valor regular sin alerta propia | `0.75` | `BR` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.012` | Valor entero válido | `1` | `BR`; `rec_m=1.50`, `perf=1.50` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.013` | Un decimal válido | `1.2` | `BR` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.014` | Dos decimales válidos | `1.23` | `BR` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.015` | Máximo de editor con un entero | `9.99` | `BR`; `rec_m=9.99`, `perf=9.99`; solo formato; la longitud excedería la restricción de `a` | Acepta | — | — | No (avance incompatible con 1.60) |
| `TC.rqd_m.016` | Primer número de dos enteros | `10.00` | `BR`; `rec_m=10`, `perf=10`; Front/Back evaluados aparte; `a` debe validar longitud | Rechaza `rqd_m.COD.1` | — | — | No |
| `TC.rqd_m.017` | Redondeo de tercer decimal en UI | `1.234` | `BR`; prueba UI sobre la entrada antes de confirmar | Redondea a `1.23` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo edición UI) |
| `TC.rqd_m.019` | RQD menor que recuperación | `1.49` | `BR`; `rec_m=1.50` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.020` | RQD igual a recuperación | `1.50` | `BR` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.021` | RQD excede recuperación por 0.01 | `1.51` | `BR` | Acepta | `rqd_m.COD.3` · ALERTA | `rqd_m.CRU.1` · ALERTA | No |
| `TC.rqd_m.022` | RQD excede recuperación sin testigo | `0.50` | `BR`; `rec_m=0` | Acepta | `rqd_m.COD.3` · ALERTA | `rqd_m.CRU.1` · ALERTA | No |
| `TC.rqd_m.023` | Sin RQD determinado con recuperación positiva | `-1` | `BR`; `rec_m=1.00` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.024` | Sin RQD determinado y recuperación cero | `-1` | `BR`; `rec_m=0`; Z01 externa en `rec_m` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.025` | RQD cero con recuperación cero | `0` | `BR`; `rec_m=0`; Z01 externa en `rec_m` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.026` | Banda alto debajo (R1) | `0.79` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R1` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.027` | Banda alto igual (R1) | `0.80` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R1` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.028` | RQD alto con resistencia R1: advertencia unificada | `0.81` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R1` | Acepta | `rqd_m.COD.7` · ADVERTENCIA | `rqd_m.COD.8` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.029` | RQD alto con R1: advertencia unificada dentro de banda | `0.90` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R1` | Acepta | `rqd_m.COD.7` · ADVERTENCIA | `rqd_m.COD.8` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.030` | RQD alto con R0: misma advertencia que R1 | `0.90` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R0` | Acepta | `rqd_m.COD.7` · ADVERTENCIA | `rqd_m.COD.8` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.031` | Banda alto resistencia R2 (R2) | `0.90` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R2` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.032` | Banda alto intemperismo CWC (CWC) | `0.90` | `BR`; `rec_m=1`, `perf=1`, `intemperismo=CWC` | Acepta | `rqd_m.COD.11` · ADVERTENCIA | `rqd_m.COD.12` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.033` | Banda alto intemperismo RS (RS) | `0.90` | `BR`; `rec_m=1`, `perf=1`, `intemperismo=RS`; `resistencia=R3` | Acepta | `rqd_m.COD.13` · ALERTA | `rqd_m.COD.14` · ALERTA | No |
| `TC.rqd_m.034` | Banda alto intemperismo HWA (HWA) | `0.90` | `BR`; `rec_m=1`, `perf=1`, `intemperismo=HWA` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.035` | RQD alto con resistencia R0 (ADV) e intemperismo RS (ALERTA) | `0.90` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R0`, `intemperismo=RS` | Acepta | `rqd_m.COD.7` · ADVERTENCIA<br>`rqd_m.COD.13` · ALERTA | `rqd_m.COD.8` · ADVERTENCIA<br>`rqd_m.COD.14` · ALERTA | No |
| `TC.rqd_m.036` | RQD alto con RQD al 100 % y R1 | `1.00` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R1` | Acepta | `rqd_m.COD.7` · ADVERTENCIA | `rqd_m.COD.8` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.037` | RQD bajo con R5: advertencia unificada | `0.19` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R5` | Acepta | `rqd_m.COD.15` · ADVERTENCIA | `rqd_m.COD.16` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.038` | Banda bajo igual (R5) | `0.20` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R5` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.039` | Banda bajo primer centésimo superior (R5) | `0.21` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R5` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.040` | RQD bajo con R6: misma advertencia que R5 | `0.10` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R6` | Acepta | `rqd_m.COD.15` · ADVERTENCIA | `rqd_m.COD.16` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.041` | Banda bajo resistencia R4 (R4) | `0.10` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R4` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.042` | Banda bajo intemperismo SWD (SWD) | `0.10` | `BR`; `rec_m=1`, `perf=1`, `intemperismo=SWD` | Acepta | `rqd_m.COD.19` · ADVERTENCIA | `rqd_m.COD.20` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.043` | Banda bajo intemperismo UWF (UWF) | `0.10` | `BR`; `rec_m=1`, `perf=1`, `intemperismo=UWF` | Acepta | `rqd_m.COD.21` · ALERTA | `rqd_m.COD.22` · ALERTA | No |
| `TC.rqd_m.044` | Banda bajo intemperismo MWM (MWM) | `0.10` | `BR`; `rec_m=1`, `perf=1`, `intemperismo=MWM` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.045` | RQD bajo con resistencia R6 (ADV) e intemperismo UWF (ALERTA) | `0.10` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R6`, `intemperismo=UWF` | Acepta | `rqd_m.COD.15` · ADVERTENCIA<br>`rqd_m.COD.21` · ALERTA | `rqd_m.COD.16` · ADVERTENCIA<br>`rqd_m.COD.22` · ALERTA | No |
| `TC.rqd_m.046` | RQD cero determinado con resistencia R5 | `0.00` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R5` | Acepta | `rqd_m.COD.15` · ADVERTENCIA | `rqd_m.COD.16` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.047` | RQD no determinado desactiva banda baja | `-1` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R6`, `intemperismo=UWF` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.048` | Recuperación cero desactiva banda baja | `0.00` | `BR`; `rec_m=0`, `perf=1`, `resistencia=R6`, `intemperismo=UWF`; Z06/Z17 externas en `rec_m` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.049` | Límite mínimo inválido tiene prioridad frente a banda baja | `0.09` | `BR`; `rec_m=1`, `perf=1`, `resistencia=R6`, `intemperismo=UWF` | Acepta | `rqd_m.COD.5` · ALERTA | `rqd_m.COD.6` · ALERTA | No |
| `TC.rqd_m.050` | Fracturas altas justo por debajo del umbral | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=9` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.051` | Fracturas altas exactamente en diez por metro | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=10` | Acepta | `rqd_m.COD.23` · ADVERTENCIA | `rqd_m.COD.24` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.052` | Fracturas altas por encima del umbral | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=11` | Acepta | `rqd_m.COD.23` · ADVERTENCIA | `rqd_m.COD.24` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.053` | RQD = 100 % con fracturas críticas para la advertencia | `1.00` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=10` | Acepta | `rqd_m.COD.23` · ADVERTENCIA | `rqd_m.COD.24` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.054` | Recuperación corta de 0.49 m excluye advertencia | `0.48` | `BR`; `perf=0.59`, `rec_m=0.49`, `frac_nat=5` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.055` | Recuperación de 0.50 m activa advertencia | `0.49` | `BR`; `perf=0.60`, `rec_m=0.50`, `frac_nat=5` | Acepta | `rqd_m.COD.23` · ADVERTENCIA | `rqd_m.COD.24` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.056` | Recuperación de 0.50 m con cuatro fracturas | `0.49` | `BR`; `perf=0.60`, `rec_m=0.50`, `frac_nat=4` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.057` | Recuperación de 1.60 m con 15 fracturas | `1.40` | `BR`; `perf=1.60`, `rec_m=1.60`, `frac_nat=15` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.058` | Recuperación de 1.60 m con 16 fracturas | `1.40` | `BR`; `perf=1.60`, `rec_m=1.60`, `frac_nat=16` | Acepta | `rqd_m.COD.23` · ADVERTENCIA | `rqd_m.COD.24` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.059` | Fragmentos menores positivos desactivan advertencia alta | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=10`, `small_frag_m=0.01` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.060` | LRF positivo desactiva advertencia alta | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=10`, `lrf_m=0.01` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.061` | Fragmentos menores ausentes no equivalen a cero | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=10`, `small_frag_m=-1` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.062` | LRF no determinado no equivale a cero | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=10`, `lrf_m=-1` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.063` | Conteo natural no determinado desactiva advertencia | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=-1` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.064` | RQD de exactamente 80 por ciento no activa advertencia | `0.80` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=15` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.065` | Recuperación 80 por ciento y pocas fracturas | `0.10` | `BR`; `perf=1`, `rec_m=0.80`, `frac_nat=1` | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.066` | Recuperación bajo 80 por ciento excluye la regla | `0.10` | `BR`; `perf=1`, `rec_m=0.79`, `frac_nat=1` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.067` | Recuperación 100 por ciento y dos fracturas | `0.10` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=2` | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.068` | Tres fracturas/m equivalentes en 1 m excluyen la regla | `0.10` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=3` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.069` | Recuperación corta excluye regla aunque densidad baja | `0.10` | `BR`; `perf=0.60`, `rec_m=0.49`, `frac_nat=0` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.070` | Recuperación mínima permite regla de pocas fracturas | `0.10` | `BR`; `perf=0.60`, `rec_m=0.50`, `frac_nat=1` | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.071` | Recuperación 1.60 m con tres fracturas | `0.20` | `BR`; `perf=1.60`, `rec_m=1.60`, `frac_nat=3` | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.072` | Recuperación 1.60 m con cuatro fracturas | `0.20` | `BR`; `perf=1.60`, `rec_m=1.60`, `frac_nat=4` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.073` | RQD de exactamente 20 por ciento desactiva advertencia | `0.20` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=0` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.074` | RQD de 19 por ciento activa advertencia | `0.19` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=0` | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.075` | Conteo no determinado desactiva advertencia de fracturas | `0.10` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=-1` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.076` | RQD bajo con fragmentos menores conocidos | `0.10` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=0`, `small_frag_m=0.50` | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.077` | RQD bajo con LRF o FRF positivo exime `COD.25/.26` | `0.10` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=0`, `lrf_m=0.10` (aplica igual con `lrf_m=0.60, frf=13` u `OVD`) | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.078` | Coincidencia R1 (ADV) y fracturas altas (ADV) | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=10`, `resistencia=R1` | Acepta | `rqd_m.COD.7` · ADVERTENCIA<br>`rqd_m.COD.23` · ADVERTENCIA | `rqd_m.COD.8` · ADVERTENCIA<br>`rqd_m.COD.24` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.079` | Coincidencia R0 (ADV), RS (ALERTA) y fracturas (ADV) | `0.90` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=10`, `resistencia=R0`, `intemperismo=RS` | Acepta | `rqd_m.COD.7` · ADVERTENCIA<br>`rqd_m.COD.13` · ALERTA<br>`rqd_m.COD.23` · ADVERTENCIA | `rqd_m.COD.8` · ADVERTENCIA<br>`rqd_m.COD.14` · ALERTA<br>`rqd_m.COD.24` · ADVERTENCIA | No |
| `TC.rqd_m.080` | Coincidencia R5 (ADV), SWD (ADV) y pocas fracturas (ADV) | `0.10` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=0`, `resistencia=R5`, `intemperismo=SWD` | Acepta | `rqd_m.COD.15` · ADVERTENCIA<br>`rqd_m.COD.19` · ADVERTENCIA<br>`rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.16` · ADVERTENCIA<br>`rqd_m.COD.20` · ADVERTENCIA<br>`rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.081` | Coincidencia R6 (ADV), UWF (ALERTA) y pocas fracturas (ADV) | `0.10` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=0`, `resistencia=R6`, `intemperismo=UWF` | Acepta | `rqd_m.COD.15` · ADVERTENCIA<br>`rqd_m.COD.21` · ALERTA<br>`rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.16` · ADVERTENCIA<br>`rqd_m.COD.22` · ALERTA<br>`rqd_m.COD.26` · ADVERTENCIA | No |
| `TC.rqd_m.082` | RQD menor de 10 cm desactiva comparaciones derivadas | `0.09` | `BR`; `perf=1`, `rec_m=1`, `frac_nat=0`, `resistencia=R6`, `intemperismo=UWF` | Acepta | `rqd_m.COD.5` · ALERTA | `rqd_m.COD.6` · ALERTA | No |
| `TC.rqd_m.083` | RQD excedido desactiva banda porcentual | `1.21` | `BR`; `perf=1.50`, `rec_m=1.20`, `frac_nat=15`, `resistencia=R0` | Acepta | `rqd_m.COD.3` · ALERTA | `rqd_m.CRU.1` · ALERTA | No |
| `TC.rqd_m.084` | RQD bajo con LRF que clasifica toda recuperación | `0.10` | `BR`; `perf=rec_m=1.00`; `frac_nat=0`; `lrf_m=0.90`; `small_frag_m=0`; F11 externa **no activa** | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.085` | RQD bajo y longitud recuperada sin clasificar | `0.10` | `BR`; `perf=rec_m=1.00`; `frac_nat=0`; `lrf_m=0`; `small_frag_m=0`; F11 externa **advierte en rec_m** | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.086` | RQD bajo con fragmentos menores que clasifican recuperación | `0.10` | `BR`; `perf=rec_m=1.00`; `frac_nat=0`; `lrf_m=0`; `small_frag_m=0.90`; F11 externa **no activa** | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.087` | RQD alto con LRF cero y alta fracturación | `0.90` | `BR`; `perf=rec_m=1.00`; `frac_nat=10`; `lrf_m=0`; `small_frag_m=0`; F11 externa advierte por faltante `0.10` | Acepta | `rqd_m.COD.23` · ADVERTENCIA | `rqd_m.COD.24` · ADVERTENCIA | Sí (campo) |
| `TC.rqd_m.088` | RQD alto con LRF positiva no activa advertencia de fracturas | `0.90` | `BR`; `perf=rec_m=1.00`; `frac_nat=10`; `lrf_m=0.10`; `small_frag_m=0`; suma igual a recuperación | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.089` | RQD alto con LRF ausente no equivale a cero | `0.90` | `BR`; `perf=rec_m=1.00`; `frac_nat=10`; `lrf_m=-1`; `frf=-1` por propagación; la condición LRF=0 de FR-01 → **INDETERMINADO**, pero LRF=-1 es válido | Acepta | — | — | Sí (local; LRF=-1 no bloquea) |
| `TC.rqd_m.090` | FR-01 suspendida por fracturas naturales sin información | `0.90` | `BR`; `perf=rec_m=1.00`, `frac_nat=-1`, `lrf_m=0`, `small_frag_m=0`; `resistencia=R3`, `intemperismo=MWM` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.091` | FR-01 suspendida si fragmentos sin información | `0.90` | `BR`; `perf=rec_m=1.00`, `frac_nat=10`, `lrf_m=0`, `small_frag_m=-1`; `resistencia=R3`, `intemperismo=MWM` | Acepta | — | — | Sí (campo) |
| `TC.rqd_m.092` | FR-02 independiente de LRF sin información | `0.10` | `BR`; `perf=rec_m=1.00`, `frac_nat=0`, `lrf_m=-1`, `small_frag_m=0`; FR-02 no utiliza LRF | Acepta | `rqd_m.COD.25` · ADVERTENCIA | `rqd_m.COD.26` · ADVERTENCIA | Sí (campo) |

---

## 5. `lrf_m` — Longitud de Roca Fracturada (m)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada`
- **Tipo:** `NUMERIC(10,2)`
- **Origen:** Ingreso manual
- **Obligatorio:** sí
- **Admite `-1`:** Sí

### 5.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `lrf_m.OBL.1` / `lrf_m.OBL.2` | LRF vacío | **Entonces:** no debe estar vacío; acepta `-1` y `0.00`. | Front / Back | `VACIO` | `lrf_m` |
| `lrf_m.COD.1` | UI LRF: redondeo y tope 9.99 | **Cuando:** confirma edición<br>**Entonces:** redondea a `2` decimales; admite hasta `1` entero (`9.99`) o `-1`. | UI | — | — |
| `lrf_m.COD.3` / `lrf_m.LIM.1` | LRF negativo | **Cuando:** `lrf_m < 0` y `lrf_m ≠ -1`<br>**Entonces:** emite alerta en `lrf_m`. | Front / Back | `ALERTA` | `lrf_m` |
| `lrf_m.COD.2` | UI LRF: bloqueo de negativos | **Cuando:** ingresa negativo `≠ -1`<br>**Entonces:** rechaza sin clamping. | UI | — | — |
| `lrf_m.COD.4` / `lrf_m.COD.5` | LRF mayor al avance | **Dado:** `0 < a - de ≤ 1.60` y `lrf_m ≥ 0`<br>**Cuando:** `lrf_m > a - de`<br>**Entonces:** emite alerta en `lrf_m`. | Front / Back | `ALERTA` | `lrf_m` |
| `rec_m.COD.9` / `lrf_m.CRU.1` | LRF supera Rec. (m) | **Dado:** `0 < a - de ≤ 1.60`, `rec_m ≥ 0` y `lrf_m ≤ a - de`<br>**Cuando:** `lrf_m > rec_m`<br>**Entonces:** advierte en `lrf_m`. | Front / Back | `ADVERTENCIA` | `lrf_m` |

### 5.2. Casos de prueba

**Contextos:** `L0`: `de=0, a=1.50, rec=1.00, rqd=frag=lrf=0, frac_nat=3`. `L1` usa `rec=1.50`; `LZ` usa `rec=0`. Las incidencias de otras columnas se validan en sus respectivos catálogos.

| ID | Caso | Valor / datos del escenario | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.lrf_m.001` | LRF vacío | (vacío) | `L0` | Vacío | `lrf_m.OBL.1` · VACIO | `lrf_m.OBL.2` · VACIO | No |
| `TC.lrf_m.002` | LRF explícitamente SIN INFORMACIÓN aceptado | `-1.00` | `L0` | Acepta `-1` | — | — | Sí (campo) |
| `TC.lrf_m.003` | Cero LRF determinado | `0.00` | `L0` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.004` | Primer centímetro LRF positivo | `0.01` | `L0` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.005` | Valor entero admitido | `1` | `L1` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.006` | Valor con un decimal | `1.2` | `L1` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.007` | Valor con dos decimales | `1.23` | `L1` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.008` | Máximo de un entero | `9.99` | `L0` | Acepta | `lrf_m.COD.4` · ALERTA | `lrf_m.COD.5` · ALERTA | No |
| `TC.lrf_m.009` | Primer valor con dos enteros | `10.00` | `L0` | Rechaza `lrf_m.COD.1` | `lrf_m.COD.4` · ALERTA | `lrf_m.COD.5` · ALERTA | No |
| `TC.lrf_m.010` | Redondeo de tercer decimal en UI | `1.234` | `L1`; prueba UI sobre la entrada antes de confirmar | Redondea a `1.23` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo edición UI) |
| `TC.lrf_m.011` | Negativo inferior al marcador | `-1.01` | `L0` | Rechaza `lrf_m.COD.2` | `lrf_m.COD.3` · ALERTA | `lrf_m.LIM.1` · ALERTA | No |
| `TC.lrf_m.012` | Negativo superior al marcador | `-0.99` | `L0` | Rechaza `lrf_m.COD.2` | `lrf_m.COD.3` · ALERTA | `lrf_m.LIM.1` · ALERTA | No |
| `TC.lrf_m.013` | Negativo mínimo | `-0.01` | `L0` | Rechaza `lrf_m.COD.2` | `lrf_m.COD.3` · ALERTA | `lrf_m.LIM.1` · ALERTA | No |
| `TC.lrf_m.014` | Negativo no se convierte en menos uno | `-0.01` | `L0`; valor previo `0.70` | Rechaza `lrf_m.COD.2`; conserva `0.70` | `lrf_m.COD.3` · ALERTA | `lrf_m.LIM.1` · ALERTA | No |
| `TC.lrf_m.015` | LRF un centímetro menor al perforado | `1.49` | `L1`; `perf=1.50` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.016` | LRF exactamente igual al perforado | `1.50` | `L1`; `perf=1.50` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.017` | LRF excede perforación en 0.01 | `1.51` | `L0`; `perf=1.50` | Acepta | `lrf_m.COD.4` · ALERTA | `lrf_m.COD.5` · ALERTA | No |
| `TC.lrf_m.018` | LRF excede ampliamente perforación | `2.00` | `L0`; `perf=1.50` | Acepta | `lrf_m.COD.4` · ALERTA | `lrf_m.COD.5` · ALERTA | No |
| `TC.lrf_m.019` | Avance de 0.50, LRF igual a avance | `0.50` | `L0`; `perf=0.50`; `rec_m=0.50` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.020` | Avance de 0.50, LRF excede en 0.01 | `0.51` | `L0`; `perf=0.50`; `rec_m=0.50` | Acepta | `lrf_m.COD.4` · ALERTA | `lrf_m.COD.5` · ALERTA | No |
| `TC.lrf_m.021` | LRF por debajo de recuperación en 0.01 | `0.99` | `L0`; `rec_m=1.00` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.022` | LRF igual a recuperación | `1.00` | `L0`; `rec_m=1.00` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.023` | LRF superior a recuperación en 0.01 | `1.01` | `L0`; `rec_m=1.00` | Acepta | `rec_m.COD.9` · ADVERTENCIA | `lrf_m.CRU.1` · ADVERTENCIA | Sí (campo) |
| `TC.lrf_m.024` | LRF igual a avance pero mayor a recuperación | `1.50` | `L0`; `rec_m=1.00` | Acepta | `rec_m.COD.9` · ADVERTENCIA | `lrf_m.CRU.1` · ADVERTENCIA | Sí (campo) |
| `TC.lrf_m.025` | LRF positivo con recuperación cero | `0.60` | `LZ`; `rec_m=0.00` | Acepta | `rec_m.COD.9` · ADVERTENCIA | `lrf_m.CRU.1` · ADVERTENCIA | Sí (campo) |
| `TC.lrf_m.026` | LRF exactamente igual a recuperación cero | `0.00` | `LZ`; `rec_m=0.00` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.029` | Recuperación ausente desactiva F04 | `1.20` | `L0`; `rec_m=-1` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.030` | Recuperación inválida desactiva F04 | `1.20` | `L0`; `rec_m=-0.50` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.032` | LRF de 0.40 con recuperación 1.30 | `0.40` | `L0`; `rec_m=1.30`; `perf=1.50` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.033` | F11 externa por LRF cero y longitud sin clasificar | `0.00` | `L0`; `rec_m=1.00`; `rqd_m=0.40`; `small_frag_m=0.40`; Total=0.80<1.00; F11 en `rec_m` (no emisor LRF) | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.034` | F11 externa con LRF positiva y faltante mínimo | `0.19` | `L0`; `rec_m=1.00`; `rqd_m=0.60`; `small_frag_m=0.20`; Total=0.99<1.00; F11 en `rec_m` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.035` | Suma igual a recuperación sin F11 | `0.20` | `L0`; `rec_m=1.00`; `rqd_m=0.60`; `small_frag_m=0.20`; Total=1.00 | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.036` | F06 externa por suma mayor a recuperación | `0.21` | `L0`; `rec_m=1.00`; `rqd_m=0.60`; `small_frag_m=0.20`; Total=1.01>1.00; F06 en `rec_m` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.037` | F07 externa por suma mayor a avance | `0.51` | `L0`; `perf=1.50`; `rec_m=1.00`; `rqd_m=0.70`; `small_frag_m=0.30`; Total=1.51>perf; F07 en `small_frag_m` | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.039` | LRF desconocida impide comprobar faltante F11 | `-1.00` | `L0`; `rqd_m=0.40`; `small_frag_m=0.40`; F11 indeterminado; no convertir -1 a cero | Acepta `-1` | — | — | Sí (campo) |
| `TC.lrf_m.042` | Cero LRF con fracturas naturales positivas | `0.00` | `L0`; `frac_nat=10`; No hay cruce propio con frac_nat | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.043` | LRF positiva sin fracturas naturales contadas | `0.50` | `L0`; `frac_nat=0`; No obligar frac_nat>0 | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.044` | LRF positiva con intemperismo UWF | `0.50` | `L0`; `intemperismo=UWF`; Sin regla geomecánica LRF-UWF | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.045` | LRF positiva con resistencia R6 | `0.50` | `L0`; `resistencia=R6`; Sin regla LRF-resistencia | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.047` | LRF positivo con RQD y frag menores separados | `0.40` | `L0`; `rec_m=1.30`; `rqd_m=0.95`; `small_frag_m=0.15`; Total=1.50=perf>rec: F06 externa puede advertir; sin F03/F04 | Acepta | — | — | Sí (campo) |
| `TC.lrf_m.048` | LRF sin información no equivale a cero en F04 | `-1.00` | `L0`; `rec_m=0.00`, `perf=1.50`, `rqd_m=0`, `small_frag_m=0`; F03/F04 requieren LRF | Acepta `-1`; FRF UI=`-1` | — | — | Sí (campo) |
| `TC.lrf_m.049` | LRF sin información suspende F06/F07/F11 | `-1.00` | `L0`; `rec_m=1.00`; `rqd_m=0.80`; `small_frag_m=0.30`; `perf=1.50`; F05 se evalúa por separado | Acepta `-1`; FRF UI=`-1` | —; **F05 externo** se evalúa | —; **F05 externo** se evalúa | No global por F05 (ALERTA); sí (local LRF) |
| `TC.lrf_m.050` | LRF sin información no impide FR-02 | `-1.00` | `L0`; `de=0`, `a=1`, `perf=1`, `rec_m=1.00`, `rqd_m=0.10`, `small_frag_m=0`, `frac_nat=0`; RQD-FR-02 externa depende solo de otros campos | Acepta `-1`; FRF UI=`-1` | — (LRF); RQD-FR-02 externa = **ERROR → ADVERTENCIA** | — (LRF); RQD-FR-02 externa = **ERROR → ADVERTENCIA** | Sí (local LRF) |

---

## 6. `small_frag_m` — Fragmentos menores de 10 cm (m)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.LongitudFragmentos`
- **Tipo:** `NUMERIC(10,2)`
- **Origen:** Ingreso manual
- **Obligatorio:** sí
- **Admite `-1`:** Sí

**Identificación SQL y compatibilidad Excel:** el inventario propone `LongitudFragmentos`; verificar correspondencia con el esquema real. En libros Excel de formato estándar (`30` columnas) que no incluyen la columna `small_frag_m`, el lector no debe inferirla por índice posicional (`LITO 1`): toda regla propia de `small_frag_m` queda en `INDETERMINADO` y omitida para ese libro.

### 6.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `small_frag_m.OBL.1` / `small_frag_m.OBL.2` | Frag. <10 cm vacío | **Entonces:** no debe estar vacío; acepta `-1` y `0.00`. | Front / Back | `VACIO` | `small_frag_m` |
| `small_frag_m.COD.1` | UI Frag. <10 cm: redondeo y tope 9.99 | **Cuando:** confirma edición<br>**Entonces:** redondea a `2` decimales; admite hasta `1` entero (`9.99`) o `-1`. | UI | — | — |
| `small_frag_m.COD.2` | UI Frag. <10 cm: bloqueo de negativos | **Cuando:** ingresa negativo `≠ -1`<br>**Entonces:** rechaza sin pasar a `-1`. | UI | — | — |
| `small_frag_m.COD.3` / `small_frag_m.LIM.1` | Frag. <10 cm negativo | **Cuando:** `small_frag_m < 0` y `small_frag_m ≠ -1`<br>**Entonces:** emite alerta en `small_frag_m`. | Front / Back | `ALERTA` | `small_frag_m` |
| `small_frag_m.COD.7` / `small_frag_m.COD.8` | Frag. <10 cm supera Rec. o avance | **Dado:** `0 < a - de ≤ 1.60` y `small_frag_m ≥ 0`<br>**Cuando:** `0 ≤ rec_m ≤ a - de` es válido y `small_frag_m > rec_m`, o bien `rec_m` falta/es inválida y `small_frag_m > a - de`<br>**Entonces:** emite alerta en `small_frag_m`. | Front / Back | `ALERTA` | `small_frag_m` |
| `small_frag_m.COD.4` / `small_frag_m.CRU.1` | Suma clasificada supera avance | **Dado:** `0 < a - de ≤ 1.60`, `3` sumandos `≥ 0` y sin falla previa `F02`, `F03`, `F05` ni `small_frag_m.COD.7/.8`<br>**Cuando:** `rqd_m + lrf_m + small_frag_m > a - de`<br>**Entonces:** emite alerta en `small_frag_m`. | Front / Back | `ALERTA` | `small_frag_m` |
| `small_frag_m.COD.5` / `small_frag_m.COD.6` | Frag. <10 cm ≥ 80% sin fracturas ni LRF | **Dado:** `0 < a - de ≤ 1.60`, `rec_m ≥ 0.50`, `0 ≤ small_frag_m ≤ rec_m`, `lrf_m = 0`, `frac_nat = 0` y sin excesos `F05`, `F07` ni `COD.7/.8`<br>**Cuando:** `small_frag_m / rec_m ≥ 0.80`<br>**Entonces:** advierte en `small_frag_m`. | Front / Back | `ADVERTENCIA` | `small_frag_m` |

### 6.2. Casos de prueba

| ID | Caso | Valor / datos del escenario | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.small_frag_m.001` | Vacío obligatorio | vacío | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=INDETERMINADO; SF80=INDETERMINADO | Queda vacío (obligatorio) | `small_frag_m.OBL.1` · VACIO | `small_frag_m.OBL.2` · VACIO | No |
| `TC.small_frag_m.002` | Marcador -1 aceptado | -1 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=INDETERMINADO; SF80=INDETERMINADO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.003` | Cero medido | 0 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.004` | Centímetro mínimo medido | 0.01 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.005` | Negativo mínimo inválido | -0.01 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=INDETERMINADO; SF80=INDETERMINADO | Rechaza negativo | `small_frag_m.COD.3` · ALERTA | `small_frag_m.LIM.1` · ALERTA | No |
| `TC.small_frag_m.006` | Negativo distinto de -1 | -1.01 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=INDETERMINADO; SF80=INDETERMINADO | Rechaza negativo | `small_frag_m.COD.3` · ALERTA | `small_frag_m.LIM.1` · ALERTA | No |
| `TC.small_frag_m.007` | Negativo próximo a -1 | -0.99 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=INDETERMINADO; SF80=INDETERMINADO | Rechaza negativo | `small_frag_m.COD.3` · ALERTA | `small_frag_m.LIM.1` · ALERTA | No |
| `TC.small_frag_m.009` | Máximo de UI 9.99 | 9.99 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F05/F07 suprimidas por `COD.7/.8`; SF80=VALIDO | Acepta | `small_frag_m.COD.7` · ALERTA | `small_frag_m.COD.8` · ALERTA | No |
| `TC.small_frag_m.010` | Diez metros fuera de UI | 10.00 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F05/F07 suprimidas por `COD.7/.8`; SF80=VALIDO | Rechaza `small_frag_m.COD.1` (dos enteros) | `small_frag_m.COD.7` · ALERTA | `small_frag_m.COD.8` · ALERTA | No |
| `TC.small_frag_m.011` | Redondeo de tres decimales en UI | 0.123 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=— (solo UI); SF80=— (solo UI) | Redondea a `0.12` al confirmar | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.small_frag_m.012` | F07: igualdad contra perforado | 0.30 | `de=0.00; a=1.50; rec=1.50; rqd=0.70; lrf=0.50; frac_nat=2; frf=11`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.013` | F07: exceso de 0.01 m | 0.31 | `de=0.00; a=1.50; rec=1.50; rqd=0.70; lrf=0.50; frac_nat=2; frf=11`; F07=ERROR; SF80=VALIDO | Acepta | `small_frag_m.COD.4` · ALERTA | `small_frag_m.CRU.1` · ALERTA | No |
| `TC.small_frag_m.014` | F07: no usar RQD -1 en suma | 0.80 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.80; frac_nat=2; frf=17`; F07=INDETERMINADO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.015` | F07: no usar LRF -1 en suma | 0.80 | `de=0.00; a=1.50; rec=1.50; rqd=0.80; lrf=-1; frac_nat=2; frf=-1`; F07=INDETERMINADO; SF80=INDETERMINADO | Acepta | `rec_m.COD.10` · ALERTA | `rec_m.COD.11` · ALERTA | No |
| `TC.small_frag_m.016` | F07: no usar frag -1 en suma | -1 | `de=0.00; a=1.50; rec=1.50; rqd=0.80; lrf=0.80; frac_nat=2; frf=17`; F07=INDETERMINADO; SF80=INDETERMINADO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.017` | F05: exceso independiente de LRF | 0.25 | `de=0.00; a=1.50; rec=1.20; rqd=1.00; lrf=-1; frac_nat=2; frf=-1`; F07=INDETERMINADO; SF80=INDETERMINADO | Acepta | `rec_m.COD.10` · ALERTA | `rec_m.COD.11` · ALERTA | No |
| `TC.small_frag_m.018` | F05: exceso y F06 suprimida | 0.25 | `de=0.00; a=1.50; rec=1.20; rqd=1.00; lrf=0.20; frac_nat=2; frf=5`; F07=VALIDO; SF80=VALIDO | Acepta | `rec_m.COD.10` · ALERTA | `rec_m.COD.11` · ALERTA | No |
| `TC.small_frag_m.019` | F06: exceso sin F05 ni F07 | 0.30 | `de=0.00; a=1.50; rec=1.00; rqd=0.50; lrf=0.35; frac_nat=2; frf=8`; F07=VALIDO; SF80=VALIDO | Acepta | `rec_m.COD.12` · ADVERTENCIA | `small_frag_m.CRU.2` · ADVERTENCIA | Sí (campo) |
| `TC.small_frag_m.020` | F11: faltante medible | 0.30 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.021` | F11: LRF no medido | 0.30 | `de=0.00; a=1.50; rec=1.50; rqd=0.40; lrf=-1; frac_nat=2; frf=-1`; F07=INDETERMINADO; SF80=INDETERMINADO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.022` | F07 ERROR pero emisión suprimida por F03 | 0.10 | `de=0.00; a=1.50; rec=1.50; rqd=0; lrf=1.60; frac_nat=2; frf=33`; F07=ERROR; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.023` | Advertencia frag 80 % exacto | 0.80 | `de=0; a=1; rec=1; rqd=0.20; lrf=0; frac_nat=0; frf=0`; F07=VALIDO; SF80=ERROR | Acepta | `small_frag_m.COD.5` · ADVERTENCIA | `small_frag_m.COD.6` · ADVERTENCIA | Sí (campo) |
| `TC.small_frag_m.024` | Frag 79 % no supera umbral | 0.79 | `de=0; a=1; rec=1; rqd=0.21; lrf=0; frac_nat=0; frf=0`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.025` | Recuperación mínima 0.50 | 0.40 | `de=0; a=0.50; rec=0.50; rqd=0.10; lrf=0; frac_nat=0; frf=0`; F07=VALIDO; SF80=ERROR | Acepta | `small_frag_m.COD.5` · ADVERTENCIA | `small_frag_m.COD.6` · ADVERTENCIA | Sí (campo) |
| `TC.small_frag_m.026` | Recuperación inferior a 0.50 | 0.49 | `de=0; a=1; rec=0.49; rqd=0; lrf=0; frac_nat=0; frf=0`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.027` | Fracturas positivas desactivan aviso | 0.80 | `de=0; a=1; rec=1; rqd=0.20; lrf=0; frac_nat=1; frf=0`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.028` | Fracturas -1: indeterminado | 0.80 | `de=0; a=1; rec=1; rqd=0.20; lrf=0; frac_nat=-1; frf=0`; F07=VALIDO; SF80=INDETERMINADO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.029` | LRF positivo desactiva aviso | 0.80 | `de=0; a=1; rec=1; rqd=0.10; lrf=0.10; frac_nat=0; frf=3`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.030` | LRF -1: indeterminado | 0.80 | `de=0; a=1; rec=1; rqd=0.20; lrf=-1; frac_nat=0; frf=-1`; F07=INDETERMINADO; SF80=INDETERMINADO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.031` | RQD -1 no impide aviso propio | 0.80 | `de=0; a=1; rec=1; rqd=-1; lrf=0; frac_nat=0; frf=0`; F07=INDETERMINADO; SF80=ERROR | Acepta | `small_frag_m.COD.5` · ADVERTENCIA | `small_frag_m.COD.6` · ADVERTENCIA | Sí (campo) |
| `TC.small_frag_m.032` | Fragmentos > recuperación suprimen aviso SF80 | 0.60 | `de=0; a=1; rec=0.50; rqd=0; lrf=0; frac_nat=0; frf=0`; F05/F07 suprimidas; SF80=VALIDO | Acepta | `small_frag_m.COD.7` · ALERTA | `small_frag_m.COD.8` · ALERTA | No |
| `TC.small_frag_m.033` | Fragmentos -1 impiden aviso | -1 | `de=0; a=1; rec=1; rqd=0.20; lrf=0; frac_nat=0; frf=0`; F07=INDETERMINADO; SF80=INDETERMINADO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.034` | Fragmentos vacíos impiden aviso | vacío | `de=0; a=1; rec=1; rqd=0.20; lrf=0; frac_nat=0; frf=0`; F07=INDETERMINADO; SF80=INDETERMINADO | Queda vacío (obligatorio) | `small_frag_m.OBL.1` · VACIO | `small_frag_m.OBL.2` · VACIO | No |
| `TC.small_frag_m.035` | F07 no depende de fracturas naturales | 0.21 | `de=0.00; a=1.50; rec=1.50; rqd=0.80; lrf=0.50; frac_nat=-1; frf=11`; F07=ERROR; SF80=INDETERMINADO | Acepta | `small_frag_m.COD.4` · ALERTA | `small_frag_m.CRU.1` · ALERTA | No |
| `TC.small_frag_m.036` | F07 igualdad con fragmentos cero | 0 | `de=0.00; a=1.50; rec=1.50; rqd=1.30; lrf=0.20; frac_nat=2; frf=5`; F07=VALIDO; SF80=VALIDO | Acepta | — | — | Sí (campo) |
| `TC.small_frag_m.037` | Exceso mínimo individual sobre recuperación | 1.01 | `de=0.00; a=1.50; rec=1.00; rqd=0.40; lrf=0.20; frac_nat=2; frf=5`; F05/F06/F07 suprimidas | Acepta | `small_frag_m.COD.7` · ALERTA | `small_frag_m.COD.8` · ALERTA | No |
| `TC.small_frag_m.038` | Respaldo contra perforado si `rec_m` es inválida | 1.51 | `de=0.00; a=1.50; rec=-2; rqd=-1; lrf=-1; frac_nat=-1; frf=-1`; `rec_m` inválida activa respaldo `> perf` | Acepta | `small_frag_m.COD.7` · ALERTA | `small_frag_m.COD.8` · ALERTA | No |
| `TC.small_frag_m.039` | Tres excesos simultáneos: 1 error por campo, 0 en sumas | 1.60 | `de=0.00; a=1.50; rec=1.00; rqd=1.60; lrf=1.60; frac_nat=2; frf=33`; `F02` en `rqd_m` y `F03` en `lrf_m` externas; F05/F06/F07 suprimidas | Acepta | `small_frag_m.COD.7` · ALERTA | `small_frag_m.COD.8` · ALERTA | No |
| `TC.small_frag_m.040` | F07 suprimida si F05 ya bloqueó por suma | 0.80 | `de=0.00; a=1.50; rec=1.50; rqd=0.80; lrf=0.00; frac_nat=2; frf=0`; `small≤rec` y `rqd≤rec`, pero `rqd+small=1.60>rec`; sin doble ALERTA | Acepta | `rec_m.COD.10` · ALERTA | `rec_m.COD.11` · ALERTA | No |

#### 6.2.1. Pruebas específicas de UI

| ID | Entrada | Resultado UI | Incidencias Front / Back |
|---|---|---|---|
| `TC.small_frag_m.UI.01` | `-1` | Acepta SIN INFORMACIÓN. | — |
| `TC.small_frag_m.UI.02` | `-0.01` | Rechaza sin reemplazarlo por `-1`. | Prueba Front/Back separada: `ALERTA` por negativo. |
| `TC.small_frag_m.UI.03` | `9.99` | Acepta el formato; evaluar reglas físicas por separado. | — |
| `TC.small_frag_m.UI.04` | `10.00` | Rechaza por dos enteros. | — |
| `TC.small_frag_m.UI.05` | `0.123` | Redondea a `0.12` al confirmar. | No evaluado (solo UI). |
| `TC.small_frag_m.UI.06` | Vacío | El editor puede quedar temporalmente vacío; Front/Back emiten `VACIO` si se intenta registrar/revisar. | `small_frag_m.OBL.1` / `.OBL.2` · VACIO. |

---

## 7. `frf` — Factor de Roca Fracturada

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.FRF`
- **Tipo:** `NUMERIC(10,2)`
- **Origen:** Autocalculado por fórmula
- **Obligatorio:** sí cuando `lrf_m` tiene valor válido (incluido `-1`)
- **Admite `-1`:** Solo si `lrf_m=-1`

**Fórmula y lectura Excel:** si `lrf_m=-1`, FRF=`-1`; si `lrf_m=0`, FRF=`0`; si `lrf_m>0`, FRF=`floor(LRF_cm/5)+1`, con `LRF_cm=lrf_m×100` en centímetros enteros. `-1` solo se admite por dependencia `-1`. En Excel `LGG`, reconocer la cabecera `'FRF (original)'` directamente sin usar mapeo posicional sobre `Resist. Máx. Estimada`.

### 7.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `frf.CAL.1` | UI FRF: cálculo automático desde LRF | **Cuando:** cambia `lrf_m`<br>**Entonces:** calcula `frf` (`-1 → -1`, `0 → 0`, positivo → `floor(LRF_cm / 5) + 1`) o lo vacía si `lrf_m` falta/es inválido. | UI | — | — |
| `frf.COD.3` | UI FRF: campo de solo lectura | **Entonces:** no admite edición directa; cambia solo al modificar `lrf_m`. | UI | — | — |
| `frf.COD.1` / `frf.COD.2` | FRF vacío o -1 indebido | **Dado:** `lrf_m` válido (incluido `-1`)<br>**Cuando:** `frf` está vacío, o `lrf_m ≥ 0` y `frf = -1`<br>**Entonces:** reporta `VACIO` en `frf`. | Front / Back | `VACIO` | `frf` |
| `frf.COD.4` / `frf.TIP.1` | FRF con decimales | **Cuando:** `frf ≥ 0` tiene parte decimal (`11.50` no vale; `11.00` sí)<br>**Entonces:** emite alerta en `frf`. | Front / Back | `ALERTA` | `frf` |
| `frf.COD.5` / `frf.LIM.1` | FRF negativo | **Cuando:** `frf < 0` y `frf ≠ -1`<br>**Entonces:** emite alerta en `frf` (prevalece sobre decimal si ambos fallan). | Front / Back | `ALERTA` | `frf` |
| `frf.COD.6` / `frf.CRU.1` | FRF no coincide con fórmula | **Dado:** `0 < a - de ≤ 1.60`, `0 ≤ lrf_m ≤ a - de` y `frf` entero `≥ 0`<br>**Cuando:** `lrf_m = 0` con `frf ≠ 0`, o `lrf_m > 0` con `frf ≠ floor(LRF_cm / 5) + 1`<br>**Entonces:** emite alerta en `frf`. | Front / Back | `ALERTA` | `frf` |
| `frf.COD.7` / `frf.COD.8` | FRF registrado con LRF = -1 | **Dado:** `lrf_m = -1` válido<br>**Cuando:** `frf` es entero `≥ 0`<br>**Entonces:** emite alerta en `frf` sin error de fórmula. | Front / Back | `ALERTA` | `frf` |

### 7.2. Casos de prueba

| ID | Caso | Valor / datos del escenario | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.frf.001` | LRF cero, FRF cero | 0 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.002` | LRF cero, FRF distinto | 1 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0; frag=-1; frac_nat=-1`; fórmula: ERROR | Autocalculado / solo lectura | `frf.COD.6` · ALERTA | `frf.CRU.1` · ALERTA | No |
| `TC.frf.003` | LRF 0.01: FRF 1 | 1 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.01; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.004` | LRF 0.04: FRF 1 | 1 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.04; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.005` | LRF 0.05: cambia a FRF 2 | 2 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.05; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.006` | LRF 0.09: FRF 2 | 2 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.09; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.007` | LRF 0.10: FRF 3 | 3 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.10; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.008` | LRF 0.49: FRF 10 | 10 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.49; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.009` | LRF 0.50: FRF 11 | 11 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.50; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.010` | LRF 0.50, FRF 10 | 10 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.50; frag=-1; frac_nat=-1`; fórmula: ERROR | Autocalculado / solo lectura | `frf.COD.6` · ALERTA | `frf.CRU.1` · ALERTA | No |
| `TC.frf.011` | LRF 0.50, FRF 12 | 12 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.50; frag=-1; frac_nat=-1`; fórmula: ERROR | Autocalculado / solo lectura | `frf.COD.6` · ALERTA | `frf.CRU.1` · ALERTA | No |
| `TC.frf.012` | LRF válido, FRF -1 ausente | -1 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.50; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | UI autocálculo evita este valor; escenario Back o QAQC aislado | `frf.COD.1` · VACIO | `frf.COD.2` · VACIO | No |
| `TC.frf.013` | LRF válido, FRF vacío | vacío | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.50; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | UI autocálculo evita este valor; escenario Back o QAQC aislado | `frf.COD.1` · VACIO | `frf.COD.2` · VACIO | No |
| `TC.frf.014` | LRF -1, FRF -1 permitido | -1 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=-1; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.016` | LRF -1, FRF vacío prohibido | vacío | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=-1; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | UI autocálculo evita este valor; escenario Back o QAQC aislado | `frf.COD.1` · VACIO | `frf.COD.2` · VACIO | No |
| `TC.frf.017` | LRF -1, FRF cero incoherente | 0 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=-1; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | `frf.COD.7` · ALERTA | `frf.COD.8` · ALERTA | No |
| `TC.frf.018` | LRF -1, FRF 11 incoherente | 11 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=-1; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | `frf.COD.7` · ALERTA | `frf.COD.8` · ALERTA | No |
| `TC.frf.019` | LRF -1, FRF no entero | 11.50 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=-1; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | `frf.COD.4` · ALERTA | `frf.TIP.1` · ALERTA | No |
| `TC.frf.020` | LRF -1, FRF negativo inválido | -2 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=-1; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | `frf.COD.5` · ALERTA | `frf.LIM.1` · ALERTA | No |
| `TC.frf.021` | LRF -1, FRF negativo fraccionario | -1.50 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=-1; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | `frf.COD.5` · ALERTA | `frf.LIM.1` · ALERTA | No |
| `TC.frf.022` | LRF válido, FRF no entero | 11.50 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.50; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | `frf.COD.4` · ALERTA | `frf.TIP.1` · ALERTA | No |
| `TC.frf.023` | LRF válido, FRF negativo inválido | -2 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=0.50; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | `frf.COD.5` · ALERTA | `frf.LIM.1` · ALERTA | No |
| `TC.frf.024` | LRF máximo admisible, FRF 33 | 33 | `de=0.00; a=1.60; rec=1.60; rqd=-1; lrf=1.60; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.025` | LRF máximo, FRF excedente | 34 | `de=0.00; a=1.60; rec=1.60; rqd=-1; lrf=1.60; frag=-1; frac_nat=-1`; fórmula: ERROR | Autocalculado / solo lectura | `frf.COD.6` · ALERTA | `frf.CRU.1` · ALERTA | No |
| `TC.frf.026` | LRF no validado por F03 | 35 | `de=0.00; a=1.60; rec=1.60; rqd=-1; lrf=1.70; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.027` | LRF vacío, FRF vacío | vacío | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=vacío; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.028` | LRF vacío, FRF numérico | 11 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=vacío; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | Autocalculado / solo lectura | — | — | Sí (FRF) |
| `TC.frf.029` | LRF negativo inválido, FRF -1 | -1 | `de=0.00; a=1.50; rec=1.50; rqd=-1; lrf=-0.20; frag=-1; frac_nat=-1`; fórmula: INDETERMINADO | UI autocálculo evita este valor; escenario Back o QAQC aislado | — | — | Sí (FRF) |
| `TC.frf.031` | FRF funciona con rec_m=0 y frac_nat=-1 (regresión R130) | 11 | `de=0.00; a=1.50; rec=0.00; rqd=-1; lrf=0.50; frag=-1; frac_nat=-1`; fórmula: VALIDO | Autocalculado / solo lectura | — | — | Sí (solo FRF; Z01 advierte por rec=0) |

#### 7.2.1. Autocálculo y UI

| ID | Antes | Acción | Después esperado en UI | QAQC / guardado |
| :--- | :--- | :--- | :--- | :--- |
| `TC.frf.UI.01` | `LRF=0.50, FRF=11` | Cambiar LRF a -1 | FRF automático = -1 | Sin incidencia FRF; guardable |
| `TC.frf.UI.02` | `LRF=-1, FRF=-1` | Cambiar LRF a 0 | FRF automático = 0 | Sin incidencia |
| `TC.frf.UI.03` | `LRF=-1, FRF=-1` | Cambiar LRF a 0.05 | FRF automático = 2 | Sin incidencia |
| `TC.frf.UI.04` | `LRF=0.50, FRF=11` | Intentar editar FRF a 12 | Editor de FRF no permite edición directa | Sin incidencia si valor no cambia |
| `TC.frf.UI.05` | `LRF=0.50, FRF=11` | Vaciar temporalmente LRF en editor | No completar FRF=0 ni mantener 11 como cálculo confiable; regla LRF `VACIO` | Guardado bloqueado por LRF |
| `TC.frf.UI.06` | Excel `LRF=-1,FRF=11` | Ejecutar revisión Back | **No** autocorregir FRF; emitir `.COD.8` ALERTA | Back reporta ALERTA; no participa en guardado |
| `TC.frf.UI.07` | Excel `LRF=-1,FRF=-1` | Ejecutar revisión Back | Preservar ambos -1; fórmula `INDETERMINADO` | Back sin incidencia; no participa en guardado |

---

## 8. `frac_nat` — Número de Fracturas Naturales

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales`
- **Tipo:** `INT` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí

### 8.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Dependencias | Capa | Severidad | Error en |
|---|---|---|---|---|---|---|
| `frac_nat.OBL.1` / `frac_nat.OBL.2` | Frac. Nat. vacío | **Entonces:** no debe estar vacío; acepta `-1` y `0`. | `frac_nat` | Front / Back | `VACIO` | `frac_nat` |
| `frac_nat.COD.3` | UI Frac. Nat.: solo enteros 0–99 o -1 | **Cuando:** edita en UI<br>**Entonces:** admite enteros `0–99` o `-1`; rechaza decimales (sin redondear ni truncar), `≥ 100` y negativos `≠ -1` (sin clamping). | `frac_nat` | UI | — | — |
| `frac_nat.COD.1` / `frac_nat.TIP.2` | Frac. Nat. con decimales | **Cuando:** no está vacío y no es entero (`-1` exacto es válido)<br>**Entonces:** emite alerta en `frac_nat`. | `frac_nat` | Front / Back | `ALERTA` | `frac_nat` |
| `frac_nat.COD.2` / `frac_nat.LIM.1` | Frac. Nat. negativo | **Cuando:** `frac_nat < 0` y `frac_nat ≠ -1`<br>**Entonces:** emite alerta en `frac_nat` (prevalece sobre decimal si ambos fallan). | `frac_nat` | Front / Back | `ALERTA` | `frac_nat` |
| `frac_nat.COD.4` / `frac_nat.CRU.1` | Buzamientos no suman Frac. Nat. | **Dado:** `frac_nat`, `frac_buz30`, `frac_buz60` y `frac_buz90` enteros `≥ 0`<br>**Cuando:** `frac_buz30 + frac_buz60 + frac_buz90 ≠ frac_nat`<br>**Entonces:** emite una alerta en `frac_nat` (la UI resalta sin duplicar).<br>*Faltante, inválido o `-1` → `INDETERMINADO`.* | `frac_nat` + los tres buzamientos | Front / Back | `ALERTA` | `frac_nat` |
| `frac_nat.COD.5` / `frac_nat.COD.6` | Marcador -1 parcial o incoherente en fracturas | **Dado:** `4` conteos determinados (`≥ 0` o `-1`), excluyendo `frac_nat = 0` con los tres buzamientos en `-1` (`COD.13/.14`)<br>**Cuando:** mezcla `-1` con valores `≥ 0` (p. ej. `frac_nat = -1` con algún buzamiento `≥ 0`, `frac_nat > 0` con algún `-1`, o `frac_nat = 0` con mezcla parcial de `-1` y `≥ 0` entre buzamientos)<br>**Entonces:** emite una alerta en `frac_nat` (vacíos o inválidos van aparte). | `frac_nat` + los tres buzamientos | Front / Back | `ALERTA` | `frac_nat` |
| `frac_nat.COD.13` / `frac_nat.COD.14` | Frac. Nat. = 0 con buzamientos sin dato (-1) | **Dado:** `4` conteos determinados (`≥ 0` o `-1`)<br>**Cuando:** `frac_nat = 0` y `frac_buz30 = frac_buz60 = frac_buz90 = -1`<br>**Entonces:** advierte en `frac_nat` (permite guardar). | `frac_nat` + los tres buzamientos | Front / Back | `ADVERTENCIA` | `frac_nat` |
| `frac_nat.COD.9` / `frac_nat.COD.10` | Frac. Nat. muy alto (51–99) | **Cuando:** `frac_nat` es entero válido con `50 < frac_nat ≤ 99`<br>**Entonces:** advierte en `frac_nat`. | `frac_nat` | Front / Back | `ADVERTENCIA` | `frac_nat` |
| `frac_nat.COD.11` / `frac_nat.COD.12` | Frac. Nat. excesivo (> 99) | **Cuando:** `frac_nat` es entero válido `> 99`<br>**Entonces:** emite alerta en `frac_nat`. | `frac_nat` | Front / Back | `ALERTA` | `frac_nat` |

*Nota:* `frac_nat.COD.7` / `frac_nat.COD.8` quedan retiradas sin reutilizar al prohibirse `-1` parcial mediante `frac_nat.COD.5/.6`.

### 8.2. Casos de prueba

En las tablas, `B30/B60/B90` son los tres conteos por buzamiento. Para los TC ordinarios, usar corrida con `de=0`, `a=1`, `rec_m=1`, RQD=0.80 m, LRF=0 m y fragmentos menores=0.20 m; sin otros errores externos. El contexto específico sustituye esos valores. Las incidencias pertenecientes a `rec_m` se señalan como «externas».
| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.frac_nat.001` | Suma exacta | FN=5, B30=2, B60=2, B90=1 | Acepta | — | — | Sí |
| `TC.frac_nat.002` | Cero total, cero en los tres bins | FN=0, B30=0, B60=0, B90=0 | Acepta | — | — | Sí |
| `TC.frac_nat.003` | Todo sin información | FN=-1, B30=-1, B60=-1, B90=-1 | Acepta | — | — | Sí |
| `TC.frac_nat.004` | Total vacío | FN=(vacío), B30=0, B60=0, B90=0 | Acepta | `frac_nat.OBL.1` · VACIO | `frac_nat.OBL.2` · VACIO | **No** |
| `TC.frac_nat.005` | Suma inferior en una unidad | FN=5, B30=2, B60=1, B90=1 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_nat.006` | Suma superior en una unidad | FN=5, B30=3, B60=2, B90=1 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_nat.007` | Total cero con bin positivo | FN=0, B30=1, B60=0, B90=0 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_nat.008` | Total -1, todos los bins cero | FN=-1, B30=0, B60=0, B90=0 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_nat.009` | Total -1, un bin cero | FN=-1, B30=-1, B60=0, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_nat.010` | Total -1, un bin positivo | FN=-1, B30=2, B60=-1, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_nat.011` | Total conocido, bin sin información | FN=5, B30=2, B60=-1, B90=1 | Acepta | — | — | Sí |
| `TC.frac_nat.012` | Total cero, bins parcialmente desconocidos | FN=0, B30=-1, B60=0, B90=-1 | Acepta | — | — | Sí |
| `TC.frac_nat.013` | Bin excede el total, suma indeterminada | FN=2, B30=3, B60=-1, B90=-1 | Acepta | `frac_nat.COD.7` · ALERTA | `frac_nat.COD.8` · ALERTA | **No** |
| `TC.frac_nat.011` | Mezcla total conocido con un bin en -1 | FN=5, B30=2, B60=-1, B90=1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_nat.012` | Mezcla total cero con bins en -1 | FN=0, B30=-1, B60=0, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_nat.013` | Bin positivo con otros bins en -1 (mezcla -1 y ≥0) | FN=2, B30=3, B60=-1, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_nat.014` | Bin excede el total, suma evaluable | FN=2, B30=3, B60=0, B90=0 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_nat.015` | Total negativo inválido | FN=-2, B30=1, B60=0, B90=0 | Rechaza `frac_nat.COD.3` (sin clamping) | `frac_nat.COD.2` · ALERTA | `frac_nat.LIM.1` · ALERTA | **No** |
| `TC.frac_nat.016` | Total negativo fraccionario inválido | FN=-1.5, B30=0, B60=0, B90=0 | Rechaza `frac_nat.COD.3` (negativo/decimal) | `frac_nat.COD.2` · ALERTA | `frac_nat.LIM.1` · ALERTA | **No** |
| `TC.frac_nat.017` | Total decimal en QAQC directo | FN=2.5, B30=1, B60=1, B90=0 | Rechaza `frac_nat.COD.3` (decimal) | `frac_nat.COD.1` · ALERTA | `frac_nat.TIP.2` · ALERTA | **No** |
| `TC.frac_nat.018` | Bin vacío con total -1 | FN=-1, B30=-1, B60=(vacío), B90=-1 | Acepta | `frac_buz60.OBL.1` · VACIO | `frac_buz60.OBL.2` · VACIO | **No** |
| `TC.frac_nat.019` | Bin inválido con total -1 | FN=-1, B30=-2, B60=-1, B90=-1 | Rechaza `frac_buz30.COD.1` (sin clamping) | `frac_buz30.COD.3` · ALERTA | `frac_buz30.LIM.1` · ALERTA | **No** |
| `TC.frac_nat.020` | Total elevado, suma exacta | FN=50, B30=20, B60=20, B90=10 | Acepta | — | — | Sí |
| `TC.frac_nat.021` | Rechazo de decimal en UI | `frac_nat` escrito `5.6`; prueba de edición aislada | Rechaza entrada decimal (no redondea a `6` ni trunca) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.frac_nat.022` | Negativo rechazado sin clamping | FN=-2, B30=0, B60=0, B90=0 | Rechaza `-2`, no convierte a `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.frac_nat.023` | Recuperación cero, fracturas positivas | rec_m=0; FN=2, B30=1, B60=1, B90=0 | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.13` · ALERTA<br>`rec_m.COD.15` · ALERTA<br>`rec_m.COD.17` · ALERTA (externa) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.14` · ALERTA<br>`rec_m.COD.16` · ALERTA<br>`rec_m.COD.18` · ALERTA (externa) | **No** |
| `TC.frac_nat.024` | Recuperación cero, conteos cero | rec_m=0; FN=0, B30=0, B60=0, B90=0 | Acepta | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.frac_nat.025` | Recuperación cero, todo -1 | rec_m=0; FN=-1, B30=-1, B60=-1, B90=-1 | Acepta | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.frac_nat.026` | Máximo de 2 enteros en UI (99) con advertencia | FN=99, B30=33, B60=33, B90=33 | Acepta | `frac_nat.COD.9` · ADVERTENCIA | `frac_nat.COD.10` · ADVERTENCIA | Sí |
| `TC.frac_nat.027` | Primer entero >99 fuera de UI con ALERTA QAQC | FN=100, B30=40, B60=30, B90=30 | Rechaza `frac_nat.COD.3` (>2 enteros) | `frac_nat.COD.11` · ALERTA | `frac_nat.COD.12` · ALERTA | **No** |
| `TC.frac_nat.028` | Primer conteo >50 con advertencia | FN=51, B30=20, B60=20, B90=11 | Acepta | `frac_nat.COD.9` · ADVERTENCIA | `frac_nat.COD.10` · ADVERTENCIA | Sí |
| `TC.frac_nat.029` | Total 0 con los tres bins en -1 | FN=0, B30=-1, B60=-1, B90=-1 | Acepta | `frac_nat.COD.13` · ADVERTENCIA | `frac_nat.COD.14` · ADVERTENCIA | Sí |

---
## 9. `frac_buz30` — Fracturas naturales con buzamiento < 30°

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.NumFracBuz30`
- **Tipo:** `INT` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí

### 9.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `frac_buz30.OBL.1` / `frac_buz30.OBL.2` | Buz. <30° vacío | **Entonces:** no debe estar vacío; acepta `-1` y `0`. | Front / Back | `VACIO` | `frac_buz30` |
| `frac_buz30.COD.1` | UI Buz. <30°: solo enteros 0–99 o -1 | **Cuando:** edita en UI<br>**Entonces:** admite enteros `0–99` o `-1`; rechaza decimales (sin redondear ni truncar), `≥ 100` y negativos `≠ -1` (sin clamping). | UI | — | — |
| `frac_buz30.COD.2` / `frac_buz30.TIP.2` | Buz. <30° con decimales | **Cuando:** no está vacío y no es entero (`-1` exacto es válido)<br>**Entonces:** emite alerta en `frac_buz30`. | Front / Back | `ALERTA` | `frac_buz30` |
| `frac_buz30.COD.3` / `frac_buz30.LIM.1` | Buz. <30° negativo | **Cuando:** `frac_buz30 < 0` y `frac_buz30 ≠ -1`<br>**Entonces:** emite alerta en `frac_buz30` (prevalece sobre decimal si ambos fallan). | Front / Back | `ALERTA` | `frac_buz30` |
| `frac_buz30.COD.4` / `frac_buz30.COD.5` | Buz. <30° muy alto (51–99) | **Cuando:** `frac_buz30` es entero válido con `50 < frac_buz30 ≤ 99`<br>**Entonces:** advierte en `frac_buz30`. | Front / Back | `ADVERTENCIA` | `frac_buz30` |
| `frac_buz30.COD.6` / `frac_buz30.COD.7` | Buz. <30° excesivo (> 99) | **Cuando:** `frac_buz30` es entero válido `> 99`<br>**Entonces:** emite alerta en `frac_buz30`. | Front / Back | `ALERTA` | `frac_buz30` |

### 9.2. Casos de prueba

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.frac_buz30.001` | Entero válido y suma exacta | FN=3, B30=1, B60=1, B90=1 | Acepta | — | — | Sí |
| `TC.frac_buz30.002` | Cero conocido con suma exacta | FN=2, B30=0, B60=1, B90=1 | Acepta | — | — | Sí |
| `TC.frac_buz30.003` | Marcador -1 permitido con total conocido | FN=3, B30=-1, B60=1, B90=1 | Acepta | — | — | Sí |
| `TC.frac_buz30.004` | Marcador -1 con total cero | FN=0, B30=-1, B60=0, B90=0 | Acepta | — | — | Sí |
| `TC.frac_buz30.003` | Marcador -1 en bin con total conocido | FN=3, B30=-1, B60=1, B90=1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz30.004` | Marcador -1 en bin con total cero | FN=0, B30=-1, B60=0, B90=0 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz30.005` | Campo obligatorio vacío | FN=3, B30=(vacío), B60=1, B90=1 | Queda vacío | `frac_buz30.OBL.1` · VACIO | `frac_buz30.OBL.2` · VACIO | **No** |
| `TC.frac_buz30.006` | Valor negativo -2 inválido | FN=3, B30=-2, B60=1, B90=1 | Rechaza negativo, sin clamping | `frac_buz30.COD.3` · ALERTA | `frac_buz30.LIM.1` · ALERTA | **No** |
| `TC.frac_buz30.007` | Valor decimal en UI y QAQC directo | FN=3, B30=1.5, B60=1, B90=1 | Rechaza `frac_buz30.COD.1` (decimal); QAQC directo evalúa `1.5` | `frac_buz30.COD.2` · ALERTA | `frac_buz30.TIP.2` · ALERTA | **No** |
| `TC.frac_buz30.008` | Suma inferior al total | FN=3, B30=0, B60=1, B90=1 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz30.009` | Suma superior al total | FN=3, B30=2, B60=1, B90=1 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz30.010` | Bin supera total, otros bins sin información | FN=2, B30=3, B60=-1, B90=-1 | Acepta | `frac_nat.COD.7` · ALERTA | `frac_nat.COD.8` · ALERTA | **No** |
| `TC.frac_buz30.010` | Bin positivo con otros bins en -1 (mezcla -1 y ≥0) | FN=2, B30=3, B60=-1, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz30.011` | Bin supera total, suma completa | FN=2, B30=3, B60=0, B90=0 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz30.012` | Total -1 y bin positivo | FN=-1, B30=1, B60=-1, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz30.013` | Total -1 y todos bins -1 | FN=-1, B30=-1, B60=-1, B90=-1 | Acepta | — | — | Sí |
| `TC.frac_buz30.014` | Positivo sin recuperación | FN=1, B30=1, B60=0, B90=0; rec_m=0 | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.13` · ALERTA<br>`rec_m.COD.15` · ALERTA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.14` · ALERTA<br>`rec_m.COD.16` · ALERTA (externas) | **No** |
| `TC.frac_buz30.015` | Cero sin recuperación | FN=0, B30=0, B60=0, B90=0; rec_m=0 | Acepta | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.frac_buz30.016` | Rechazo de decimal en UI (solo UI) | `frac_buz30` escrito `2.6` | Rechaza entrada decimal (no redondea a `3` ni trunca) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.frac_buz30.017` | Negativo no transformado en -1 (solo UI) | frac_buz30 escrito `-2` | Rechaza entrada; no la cambia por `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.frac_buz30.018` | Máximo de 2 enteros en UI (99) con advertencia | FN=99, B30=99, B60=0, B90=0 | Acepta | `frac_nat.COD.9` · ADVERTENCIA<br>`frac_buz30.COD.4` · ADVERTENCIA | `frac_nat.COD.10` · ADVERTENCIA<br>`frac_buz30.COD.5` · ADVERTENCIA | Sí |
| `TC.frac_buz30.019` | Primer entero >99 fuera de UI con ALERTA QAQC | FN=100, B30=100, B60=0, B90=0 | Rechaza `frac_buz30.COD.1` (>2 enteros) | `frac_nat.COD.11` · ALERTA<br>`frac_buz30.COD.6` · ALERTA | `frac_nat.COD.12` · ALERTA<br>`frac_buz30.COD.7` · ALERTA | **No** |
| `TC.frac_buz30.020` | Límite 50 sin advertencia | FN=50, B30=50, B60=0, B90=0 | Acepta | — | — | Sí |
| `TC.frac_buz30.021` | Primer conteo >50 con advertencia | FN=51, B30=51, B60=0, B90=0 | Acepta | `frac_nat.COD.9` · ADVERTENCIA<br>`frac_buz30.COD.4` · ADVERTENCIA | `frac_nat.COD.10` · ADVERTENCIA<br>`frac_buz30.COD.5` · ADVERTENCIA | Sí |

---
## 10. `frac_buz60` — Fracturas naturales con buzamiento entre 30° y 60°

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.NumFrac30a60`
- **Tipo:** `INT` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí

### 10.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `frac_buz60.OBL.1` / `frac_buz60.OBL.2` | Buz. 30–60° vacío | **Entonces:** no debe estar vacío; acepta `-1` y `0`. | Front / Back | `VACIO` | `frac_buz60` |
| `frac_buz60.COD.1` | UI Buz. 30–60°: solo enteros 0–99 o -1 | **Cuando:** edita en UI<br>**Entonces:** admite enteros `0–99` o `-1`; rechaza decimales (sin redondear ni truncar), `≥ 100` y negativos `≠ -1` (sin clamping). | UI | — | — |
| `frac_buz60.COD.2` / `frac_buz60.TIP.2` | Buz. 30–60° con decimales | **Cuando:** no está vacío y no es entero (`-1` exacto es válido)<br>**Entonces:** emite alerta en `frac_buz60`. | Front / Back | `ALERTA` | `frac_buz60` |
| `frac_buz60.COD.3` / `frac_buz60.LIM.1` | Buz. 30–60° negativo | **Cuando:** `frac_buz60 < 0` y `frac_buz60 ≠ -1`<br>**Entonces:** emite alerta en `frac_buz60` (prevalece sobre decimal si ambos fallan). | Front / Back | `ALERTA` | `frac_buz60` |
| `frac_buz60.COD.4` / `frac_buz60.COD.5` | Buz. 30–60° muy alto (51–99) | **Cuando:** `frac_buz60` es entero válido con `50 < frac_buz60 ≤ 99`<br>**Entonces:** advierte en `frac_buz60`. | Front / Back | `ADVERTENCIA` | `frac_buz60` |
| `frac_buz60.COD.6` / `frac_buz60.COD.7` | Buz. 30–60° excesivo (> 99) | **Cuando:** `frac_buz60` es entero válido `> 99`<br>**Entonces:** emite alerta en `frac_buz60`. | Front / Back | `ALERTA` | `frac_buz60` |

### 10.2. Casos de prueba

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.frac_buz60.001` | Entero válido y suma exacta | FN=3, B30=1, B60=1, B90=1 | Acepta | — | — | Sí |
| `TC.frac_buz60.002` | Cero conocido con suma exacta | FN=2, B30=1, B60=0, B90=1 | Acepta | — | — | Sí |
| `TC.frac_buz60.003` | Marcador -1 permitido con total conocido | FN=3, B30=1, B60=-1, B90=1 | Acepta | — | — | Sí |
| `TC.frac_buz60.004` | Marcador -1 con total cero | FN=0, B30=0, B60=-1, B90=0 | Acepta | — | — | Sí |
| `TC.frac_buz60.003` | Marcador -1 en bin con total conocido | FN=3, B30=1, B60=-1, B90=1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz60.004` | Marcador -1 en bin con total cero | FN=0, B30=0, B60=-1, B90=0 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz60.005` | Campo obligatorio vacío | FN=3, B30=1, B60=(vacío), B90=1 | Queda vacío | `frac_buz60.OBL.1` · VACIO | `frac_buz60.OBL.2` · VACIO | **No** |
| `TC.frac_buz60.006` | Valor negativo -2 inválido | FN=3, B30=1, B60=-2, B90=1 | Rechaza negativo, sin clamping | `frac_buz60.COD.3` · ALERTA | `frac_buz60.LIM.1` · ALERTA | **No** |
| `TC.frac_buz60.007` | Valor decimal en UI y QAQC directo | FN=3, B30=1, B60=1.5, B90=1 | Rechaza `frac_buz60.COD.1` (decimal); QAQC directo evalúa `1.5` | `frac_buz60.COD.2` · ALERTA | `frac_buz60.TIP.2` · ALERTA | **No** |
| `TC.frac_buz60.008` | Suma inferior al total | FN=3, B30=1, B60=0, B90=1 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz60.009` | Suma superior al total | FN=3, B30=1, B60=2, B90=1 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz60.010` | Bin supera total, otros bins sin información | FN=2, B30=-1, B60=3, B90=-1 | Acepta | `frac_nat.COD.7` · ALERTA | `frac_nat.COD.8` · ALERTA | **No** |
| `TC.frac_buz60.010` | Bin positivo con otros bins en -1 (mezcla -1 y ≥0) | FN=2, B30=-1, B60=3, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz60.011` | Bin supera total, suma completa | FN=2, B30=0, B60=3, B90=0 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz60.012` | Total -1 y bin positivo | FN=-1, B30=-1, B60=1, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz60.013` | Total -1 y todos bins -1 | FN=-1, B30=-1, B60=-1, B90=-1 | Acepta | — | — | Sí |
| `TC.frac_buz60.014` | Positivo sin recuperación | FN=1, B30=0, B60=1, B90=0; rec_m=0 | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.13` · ALERTA<br>`rec_m.COD.17` · ALERTA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.14` · ALERTA<br>`rec_m.COD.18` · ALERTA (externas) | **No** |
| `TC.frac_buz60.015` | Cero sin recuperación | FN=0, B30=0, B60=0, B90=0; rec_m=0 | Acepta | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.frac_buz60.016` | Rechazo de decimal en UI (solo UI) | `frac_buz60` escrito `2.6` | Rechaza entrada decimal (no redondea a `3` ni trunca) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.frac_buz60.017` | Negativo no transformado en -1 (solo UI) | frac_buz60 escrito `-2` | Rechaza entrada; no la cambia por `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.frac_buz60.018` | Máximo de 2 enteros en UI (99) con advertencia | FN=99, B30=0, B60=99, B90=0 | Acepta | `frac_nat.COD.9` · ADVERTENCIA<br>`frac_buz60.COD.4` · ADVERTENCIA | `frac_nat.COD.10` · ADVERTENCIA<br>`frac_buz60.COD.5` · ADVERTENCIA | Sí |
| `TC.frac_buz60.019` | Primer entero >99 fuera de UI con ALERTA QAQC | FN=100, B30=0, B60=100, B90=0 | Rechaza `frac_buz60.COD.1` (>2 enteros) | `frac_nat.COD.11` · ALERTA<br>`frac_buz60.COD.6` · ALERTA | `frac_nat.COD.12` · ALERTA<br>`frac_buz60.COD.7` · ALERTA | **No** |
| `TC.frac_buz60.020` | Límite 50 sin advertencia | FN=50, B30=0, B60=50, B90=0 | Acepta | — | — | Sí |
| `TC.frac_buz60.021` | Primer conteo >50 con advertencia | FN=51, B30=0, B60=51, B90=0 | Acepta | `frac_nat.COD.9` · ADVERTENCIA<br>`frac_buz60.COD.4` · ADVERTENCIA | `frac_nat.COD.10` · ADVERTENCIA<br>`frac_buz60.COD.5` · ADVERTENCIA | Sí |

---
## 11. `frac_buz90` — Fracturas naturales con buzamiento > 60°

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.NumFracBuz60`
- **Tipo:** `INT` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí

### 11.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `frac_buz90.OBL.1` / `frac_buz90.OBL.2` | Buz. >60° vacío | **Entonces:** no debe estar vacío; acepta `-1` y `0`. | Front / Back | `VACIO` | `frac_buz90` |
| `frac_buz90.COD.1` | UI Buz. >60°: solo enteros 0–99 o -1 | **Cuando:** edita en UI<br>**Entonces:** admite enteros `0–99` o `-1`; rechaza decimales (sin redondear ni truncar), `≥ 100` y negativos `≠ -1` (sin clamping). | UI | — | — |
| `frac_buz90.COD.2` / `frac_buz90.TIP.2` | Buz. >60° con decimales | **Cuando:** no está vacío y no es entero (`-1` exacto es válido)<br>**Entonces:** emite alerta en `frac_buz90`. | Front / Back | `ALERTA` | `frac_buz90` |
| `frac_buz90.COD.3` / `frac_buz90.LIM.1` | Buz. >60° negativo | **Cuando:** `frac_buz90 < 0` y `frac_buz90 ≠ -1`<br>**Entonces:** emite alerta en `frac_buz90` (prevalece sobre decimal si ambos fallan). | Front / Back | `ALERTA` | `frac_buz90` |
| `frac_buz90.COD.4` / `frac_buz90.COD.5` | Buz. >60° muy alto (51–99) | **Cuando:** `frac_buz90` es entero válido con `50 < frac_buz90 ≤ 99`<br>**Entonces:** advierte en `frac_buz90`. | Front / Back | `ADVERTENCIA` | `frac_buz90` |
| `frac_buz90.COD.6` / `frac_buz90.COD.7` | Buz. >60° excesivo (> 99) | **Cuando:** `frac_buz90` es entero válido `> 99`<br>**Entonces:** emite alerta en `frac_buz90`. | Front / Back | `ALERTA` | `frac_buz90` |

### 11.2. Casos de prueba

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.frac_buz90.001` | Entero válido y suma exacta | FN=3, B30=1, B60=1, B90=1 | Acepta | — | — | Sí |
| `TC.frac_buz90.002` | Cero conocido con suma exacta | FN=2, B30=1, B60=1, B90=0 | Acepta | — | — | Sí |
| `TC.frac_buz90.003` | Marcador -1 permitido con total conocido | FN=3, B30=1, B60=1, B90=-1 | Acepta | — | — | Sí |
| `TC.frac_buz90.004` | Marcador -1 con total cero | FN=0, B30=0, B60=0, B90=-1 | Acepta | — | — | Sí |
| `TC.frac_buz90.003` | Marcador -1 en bin con total conocido | FN=3, B30=1, B60=1, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz90.004` | Marcador -1 en bin con total cero | FN=0, B30=0, B60=0, B90=-1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz90.005` | Campo obligatorio vacío | FN=3, B30=1, B60=1, B90=(vacío) | Queda vacío | `frac_buz90.OBL.1` · VACIO | `frac_buz90.OBL.2` · VACIO | **No** |
| `TC.frac_buz90.006` | Valor negativo -2 inválido | FN=3, B30=1, B60=1, B90=-2 | Rechaza negativo, sin clamping | `frac_buz90.COD.3` · ALERTA | `frac_buz90.LIM.1` · ALERTA | **No** |
| `TC.frac_buz90.007` | Valor decimal en UI y QAQC directo | FN=3, B30=1, B60=1, B90=1.5 | Rechaza `frac_buz90.COD.1` (decimal); QAQC directo evalúa `1.5` | `frac_buz90.COD.2` · ALERTA | `frac_buz90.TIP.2` · ALERTA | **No** |
| `TC.frac_buz90.008` | Suma inferior al total | FN=3, B30=1, B60=1, B90=0 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz90.009` | Suma superior al total | FN=3, B30=1, B60=1, B90=2 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz90.010` | Bin supera total, otros bins sin información | FN=2, B30=-1, B60=-1, B90=3 | Acepta | `frac_nat.COD.7` · ALERTA | `frac_nat.COD.8` · ALERTA | **No** |
| `TC.frac_buz90.010` | Bin positivo con otros bins en -1 (mezcla -1 y ≥0) | FN=2, B30=-1, B60=-1, B90=3 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz90.011` | Bin supera total, suma completa | FN=2, B30=0, B60=0, B90=3 | Acepta | `frac_nat.COD.4` · ALERTA | `frac_nat.CRU.1` · ALERTA | **No** |
| `TC.frac_buz90.012` | Total -1 y bin positivo | FN=-1, B30=-1, B60=-1, B90=1 | Acepta | `frac_nat.COD.5` · ALERTA | `frac_nat.COD.6` · ALERTA | **No** |
| `TC.frac_buz90.013` | Total -1 y todos bins -1 | FN=-1, B30=-1, B60=-1, B90=-1 | Acepta | — | — | Sí |
| `TC.frac_buz90.014` | Positivo sin recuperación | FN=1, B30=0, B60=0, B90=1; rec_m=0 | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.13` · ALERTA<br>`rec_m.COD.19` · ALERTA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.14` · ALERTA<br>`rec_m.COD.20` · ALERTA (externas) | **No** |
| `TC.frac_buz90.015` | Cero sin recuperación | FN=0, B30=0, B60=0, B90=0; rec_m=0 | Acepta | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.frac_buz90.016` | Rechazo de decimal en UI (solo UI) | `frac_buz90` escrito `2.6` | Rechaza entrada decimal (no redondea a `3` ni trunca) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.frac_buz90.017` | Negativo no transformado en -1 (solo UI) | frac_buz90 escrito `-2` | Rechaza entrada; no la cambia por `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.frac_buz90.018` | Máximo de 2 enteros en UI (99) con advertencia | FN=99, B30=0, B60=0, B90=99 | Acepta | `frac_nat.COD.9` · ADVERTENCIA<br>`frac_buz90.COD.4` · ADVERTENCIA | `frac_nat.COD.10` · ADVERTENCIA<br>`frac_buz90.COD.5` · ADVERTENCIA | Sí |
| `TC.frac_buz90.019` | Primer entero >99 fuera de UI con ALERTA QAQC | FN=100, B30=0, B60=0, B90=100 | Rechaza `frac_buz90.COD.1` (>2 enteros) | `frac_nat.COD.11` · ALERTA<br>`frac_buz90.COD.6` · ALERTA | `frac_nat.COD.12` · ALERTA<br>`frac_buz90.COD.7` · ALERTA | **No** |
| `TC.frac_buz90.020` | Límite 50 sin advertencia | FN=50, B30=0, B60=0, B90=50 | Acepta | — | — | Sí |
| `TC.frac_buz90.021` | Primer conteo >50 con advertencia | FN=51, B30=0, B60=0, B90=51 | Acepta | `frac_nat.COD.9` · ADVERTENCIA<br>`frac_buz90.COD.4` · ADVERTENCIA | `frac_nat.COD.10` · ADVERTENCIA<br>`frac_buz90.COD.5` · ADVERTENCIA | Sí |

---
### Reglas comunes de litología (`lito1`, `lito2` y `lito3`)

- **Catálogo por proyecto:** solo existen 3 proyectos válidos: `Ferrobamba` usa `00_CATALOGO_LITOLOGIAS_FERROBAMBA.md`; `Chalcobamba` y `Charcas` usan `00_CATALOGO_LITOLOGIAS_CHALCOBAMBA.md` (también aplica en Estructural, RMR y PLT). Comparar `proyecto` recortando espacios externos y sin distinguir mayúsculas. Si `proyecto` está vacío o no es uno de esos 3, las reglas de catálogo resultan `INDETERMINADO`.
- **Lectura y obligatoriedad:** antes de validar, recortar espacios externos y pasar a mayúsculas (sin alerta); los espacios internos (ej. `"MZ B"`) no se eliminan y fallan validación. Los tres campos son obligatorios y no admiten `-1`, incluso si `rec_m=0`. El guion `-` significa *sin subtipo* y solo vale en `lito3` cuando el catálogo del proyecto lo define para esa combinación; nunca equivale a vacío ni a `-1`.
- **Derivados:** con `lito1`, `lito2` y `lito3` válidos combinando según el catálogo del proyecto, el sistema calcula en solo lectura `Grupo Geológico` (`Tipo Litológico`) y `Factor K` exactamente según la fila correspondiente del catálogo. Excepción `QT`: `QT/QT/QT` y `QT/QT/-` son válidos en los tres proyectos con `Grupo Geológico = SEDIMENTARIOS` y `Factor K = -1` (sin Factor K asignado; sin alerta ni advertencia en LGG).
- **Siglas usadas:** `OVD` cobertura/relleno superficial; `QT` cuaternario (suelo/cobertura); `BED` estratificación.

---
## 12. `lito1` — Litología Primaria

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.Litologia1ID`
- **Tipo:** `INT` (FK a `dbo.Litologias`; código texto en catálogo) · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** no

### 12.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `lito1.OBL.1` / `lito1.OBL.2` | Lito 1 vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `lito1` |
| `lito1.LIM.1` | UI Lito 1: selector y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo códigos `Lito 1` del catálogo del proyecto.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin cambiarlo por otro código ni por `-1`. | UI | — | — |
| `lito1.TRN.1` | UI Lito 1: limpieza de Lito 2 y Lito 3 | **Cuando:** cambia `lito1`<br>**Entonces:** limpia `lito2` y `lito3` incompatibles según catálogo (editar `lito2` o `lito3` no altera `lito1`). | UI | — | — |
| `lito1.COD.1` / `lito1.COD.2` | Lito 1 fuera de catálogo | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito1` no está vacío ni vale `-1` y no pertenece a `Lito 1` de ningún catálogo válido del sistema<br>**Entonces:** emite alerta en `lito1`. | Front / Back | `ALERTA` | `lito1` |
| `lito1.COD.7` / `lito1.COD.8` | Lito 1 no perteneciente a este proyecto | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito1` no está en `Lito 1` del catálogo del proyecto actual, pero sí pertenece a `Lito 1` de otro proyecto válido (`Ferrobamba` / `Chalcobamba`)<br>**Entonces:** advierte en `lito1`. | Front / Back | `ADVERTENCIA` | `lito1` |
| `lito1.COD.3` / `lito1.COD.4` | Cobertura (OVD/QT) bajo roca firme | **Dado:** corridas del taladro ordenadas por `de` ascendente y `lito1 ∈ {OVD, QT}` válido<br>**Cuando:** existe una corrida previa con roca firme (`lito1 ∉ {OVD, QT}` válido)<br>**Entonces:** advierte en `lito1`.<br>*Si `de` no es válido → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito1` |
| `lito1.COD.5` / `lito1.COD.6` | Cobertura (OVD/QT) con rasgos de roca | **Dado:** `lito1 ∈ {OVD, QT}` válido<br>**Cuando:** `intemperismo = UWF`, `resistencia ∈ {R5, R6}`, `tipo_est1 ∈ {VN, BED, SZ}` o `tipo_est2 ∈ {VN, BED, SZ}`<br>**Entonces:** advierte en `lito1` (vacíos o `-1` no disparan). | Front / Back | `ADVERTENCIA` | `lito1` |

### 12.2. Casos de prueba

**Contexto base `BL1`:** `Ferrobamba`, fila 1 (`de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0, small_frag_m=0.75, frac_nat=3`), `lito2` y `lito3` válidos combinando según el caso, `resistencia=R3`, `intemperismo=MWM`, `tipo_est1=JN`, `tipo_est2=-1`. **Subcontexto `OVD`:** `lito2=OVD, lito3=OVD, rqd_m=-1, small_frag_m=-1, frac_nat=-1, resistencia=-1, intemperismo=RS, tipo_est1=-1, tipo_est2=-1`. Cada caso modifica solo lo indicado.

| ID | Caso | `lito1` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.lito1.001` | Campo obligatorio vacío en fila 1 | `(vacío)` | `BL1` | Queda vacío | `lito1.OBL.1` · VACIO | `lito1.OBL.2` · VACIO | **No** |
| `TC.lito1.002` | Campo obligatorio vacío en fila posterior | `(vacío)` | `BL1`; fila 2 (`de=1.50, a=3.00`) | Queda vacío | `lito1.OBL.1` · VACIO | `lito1.OBL.2` · VACIO | **No** |
| `TC.lito1.003` | Solo espacios equivale a vacío | `"   "` | `BL1` (Excel o entrada directa) | Queda vacío | `lito1.OBL.1` · VACIO | `lito1.OBL.2` · VACIO | **No** |
| `TC.lito1.004` | Marcador `-1` no permitido | `-1` | `BL1` | Rechaza `-1` | `lito1.OBL.1` · VACIO | `lito1.OBL.2` · VACIO | **No** |
| `TC.lito1.005` | Campo vacío con `rec_m=0` | `(vacío)` | `BL1`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Queda vacío | `lito1.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `lito1.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.lito1.006` | Marcador `-1` con `rec_m=0` | `-1` | `BL1`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Rechaza `-1` | `lito1.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `lito1.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.lito1.007` | Vacío con `proyecto` vacío (`OBL` sí evalúa) | `(vacío)` | `BL1`; `proyecto=(vacío)` | Queda vacío | `lito1.OBL.1` · VACIO | `lito1.OBL.2` · VACIO | **No** |
| `TC.lito1.008` | Guion `-` rechazado en `lito1` | `-` | `BL1` | No está en selector | `lito1.COD.1` · ALERTA | `lito1.COD.2` · ALERTA | **No** |
| `TC.lito1.009` | Minúsculas y espacios externos aceptados sin alerta | `" mzb "` | `BL1` (Excel); `lito2=MZB`, `lito3=MZB_EQ` | Muestra `MZB` | — | — | Sí |
| `TC.lito1.010` | Capitalización mixta aceptada en `Charcas` | `Mzq` | `BL1` (Excel); `proyecto=Charcas`; `lito2=MZQ`, `lito3=MZQ_1A` | Muestra `MZQ` | — | — | Sí |
| `TC.lito1.011` | Intrusivo, porfídico y dique válidos en Ferrobamba | `MZB` | `BL1`; `MZB/MZB/MZB_EQ` (aplica igual a `MBF1/MBF/MBF1` y `AN/AN/LAM`) | Acepta | — | — | Sí |
| `TC.lito1.012` | Sedimentario `LMT`, arenisca `SND` y brecha `TBX` válidos en Ferrobamba | `LMT` | `BL1`; `LMT/LMT/LMT_M` (aplica igual a `SND/QZT/-` y `TBX/BX/TBX`) | Acepta | — | — | Sí |
| `TC.lito1.013` | Diorita `DI` y brecha `HBX` válidas en Chalcobamba | `DI` | `BL1`; `proyecto=Chalcobamba`; `DI/DI/DIO_1` (aplica igual a `HBX/HBX/HBX_MM`) | Acepta | — | — | Sí |
| `TC.lito1.014` | `Charcas` usa catálogo de Chalcobamba | `MZQ` | `BL1`; `proyecto=Charcas`; `MZQ/MZQ/MZQ_1A` (aplica igual a `DI` y `MBX`) | Acepta | — | — | Sí |
| `TC.lito1.015` | Códigos fuera de catálogo (`GD`, `NR`, `LA`, `EEP`) | `GD` | `BL1` (Excel) (aplica igual a `NR` en `lito1` y `LA` en `Charcas`) | Conserva texto visible | `lito1.COD.1` · ALERTA | `lito1.COD.2` · ALERTA | **No** |
| `TC.lito1.016` | Literales genéricos o con barra (`MBX / varios`, `Intrusivo`, `Varios`) | `MBX / varios` | `BL1` (Excel); `proyecto=Chalcobamba` | Conserva texto visible | `lito1.COD.1` · ALERTA | `lito1.COD.2` · ALERTA | **No** |
| `TC.lito1.017` | Guion medio o espacio interno (`LMT-M`, `"MZ B"`) | `LMT-M` | `BL1` (Excel) | Conserva texto visible | `lito1.COD.1` · ALERTA | `lito1.COD.2` · ALERTA | **No** |
| `TC.lito1.018` | Código de `Lito 2` o `Lito 3` puesto en `lito1` (`GSK`, `LMT_M`) | `GSK` | `BL1` (Excel); `lito2=LMT`, `lito3=LMT_M` | Conserva texto visible | `lito1.COD.1` · ALERTA | `lito1.COD.2` · ALERTA | **No** |
| `TC.lito1.019` | Código de otro proyecto en Ferrobamba (`DI`) | `DI` | `BL1` | No está en selector Ferro | `lito1.COD.7` · ADVERTENCIA | `lito1.COD.8` · ADVERTENCIA | Sí |
| `TC.lito1.020` | Código de otro proyecto en Chalcobamba / Charcas (`MBF1`, `AN`) vs inexistente (`LA`) | `MBF1` | `BL1`; `proyecto=Chalcobamba` o `Charcas` (`AN` igual: `lito1.COD.7` · ADVERTENCIA; `LA` inexistente en todos: `lito1.COD.1` · ALERTA) | No está en selector | `lito1.COD.7` · ADVERTENCIA | `lito1.COD.8` · ADVERTENCIA | Sí (`LA`: **No**) |
| `TC.lito1.021` | Pegado de `lito1`, `lito2` y `lito3` juntos en celda `lito1` | `"MZB / MZB / MZB_EQ"` | `BL1` | UI rechaza valor fuera de lista; Excel conserva texto | `lito1.COD.1` · ALERTA | `lito1.COD.2` · ALERTA | **No** |
| `TC.lito1.022` | Proyecto vacío o no reconocido con `lito1` válido | `MZB` | `BL1`; `proyecto=(vacío)` o `"Proyecto X"` | Catálogo `INDETERMINADO` | — (en `lito1`; incidencia en `proyecto`) | — (en `lito1`; incidencia en `proyecto`) | No (por `proyecto`) |
| `TC.lito1.023` | Taladro inicia directo en roca (sin `OVD` ni `QT`) | `MZB` | `BL1`; `MZB/MZB/MZB_EQ`; todo el taladro sin `OVD` ni `QT` | Acepta | — | — | Sí |
| `TC.lito1.024` | `OVD` único al inicio del taladro en los tres proyectos (`K=-1` en Chalco/Charcas) | `OVD` | `BL1` + `OVD`; `OVD/OVD/OVD` (aplica igual a `OVD/OVD/-` y en `Chalcobamba`/`Charcas`) | Acepta | — | — | Sí |
| `TC.lito1.025` | Bloque continuo de varias corridas `OVD` desde fila 1 | `OVD` | `BL1` + `OVD`; filas 1–3 `[0, 4.5]` son `OVD`; fila 4 es `MZB` | Acepta las tres filas `OVD` | — | — | Sí |
| `TC.lito1.026` | `OVD` en fila 2 debajo de roca firme (`MZB` en fila 1) | `OVD` | `BL1` + `OVD`; fila 1 `[0, 1.5]` es `MZB`; fila 2 `[1.5, 3.0]` es `OVD` | Acepta | `lito1.COD.3` · ADVERTENCIA | `lito1.COD.4` · ADVERTENCIA | Sí |
| `TC.lito1.027` | `OVD` reaparece debajo de roca tras `OVD` inicial | `OVD` | `BL1` + `OVD`; fila 1 `OVD`; fila 2 `MZB`; fila 3 `OVD` | Acepta (advierte fila 3) | `lito1.COD.3` · ADVERTENCIA (fila 3) | `lito1.COD.4` · ADVERTENCIA (fila 3) | Sí |
| `TC.lito1.028` | `OVD` en fila 2 con `de` inválido (`INDETERMINADO` en `COD.3/.4`) | `OVD` | `BL1` + `OVD`; fila 1 `MZB`; fila 2 `de=(vacío)` | `COD.3/.4` = `INDETERMINADO` | — (en `lito1`; `de.OBL.1` externa) | — (en `lito1`; `de.OBL.2` externa) | **No** (por `de`) |
| `TC.lito1.029` | `OVD` en fila 2 tras fila 1 con `lito1` vacío o inválido | `OVD` | `BL1` + `OVD`; fila 1 tiene `lito1=GD` (no es roca firme válida) | Fila 2 sin incidencia | — (en fila 2; fila 1 falla por `COD.1`) | — (en fila 2; fila 1 falla por `COD.2`) | **No** (por fila 1) |
| `TC.lito1.030` | `OVD` con estructura de roca (`VN`, `BED`, `SZ`) en `tipo_est1` | `OVD` | `BL1` + `OVD`; `tipo_est1=VN` (aplica igual a `BED` y `SZ`) | Acepta | `lito1.COD.5` · ADVERTENCIA | `lito1.COD.6` · ADVERTENCIA | Sí |
| `TC.lito1.031` | `OVD` con estructura de roca (`VN`, `BED`, `SZ`) en `tipo_est2` | `OVD` | `BL1` + `OVD`; `tipo_est1=JN`, `tipo_est2=BED` | Acepta | `lito1.COD.5` · ADVERTENCIA | `lito1.COD.6` · ADVERTENCIA | Sí |
| `TC.lito1.032` | `OVD` con resistencia `R5` o `R6` | `OVD` | `BL1` + `OVD`; `resistencia=R5`, `intemp=-1` (aplica igual a `R6`) | Acepta | `lito1.COD.5` · ADVERTENCIA | `lito1.COD.6` · ADVERTENCIA | Sí |
| `TC.lito1.033` | `OVD` con roca fresca (`UWF`) | `OVD` | `BL1` + `OVD`; `intemperismo=UWF`, `resistencia=-1` | Acepta | `lito1.COD.5` · ADVERTENCIA | `lito1.COD.6` · ADVERTENCIA | Sí |
| `TC.lito1.034` | `OVD` con varias señales simultáneas (`UWF` + `R5` + `VN`) | `OVD` | `BL1` + `OVD`; `intemp=UWF`, `res=R5`, `tipo_est1=VN` (emite una sola advertencia) | Acepta | `lito1.COD.5` · ADVERTENCIA | `lito1.COD.6` · ADVERTENCIA | Sí |
| `TC.lito1.035` | `OVD` con `rec_m=0` y sin roca fresca ni estructuras | `OVD` | `BL1` + `OVD`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, intemp=-1, tipo_est1=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.lito1.036` | Roca competente `MZB` con `rec_m=0` dispara `rec_m.COD.31/.32` externa | `MZB` | `BL1`; `MZB/MZB/MZB_EQ`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.31` · ADVERTENCIA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.32` · ADVERTENCIA (externas) | Sí |
| `TC.lito1.037` | Selector `lito1` filtrado por proyecto en UI (solo UI) | `(abrir lista)` | `proyecto=Ferrobamba` vs `Chalcobamba`/`Charcas` | Muestra solo los códigos `Lito 1` del catálogo del proyecto | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito1.038` | Cambiar `lito1` limpia hijos que ya no combinan (solo UI) | `MZB` | Antes: `LMT/GSK/LMT_M` en `Ferrobamba` | Limpia `lito2` y `lito3` a vacío | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito1.039` | Cambiar `lito1` conserva hijos que siguen siendo válidos (solo UI) | `MZM` | Antes: `MZB/EPG/-` en `Ferrobamba` | Conserva `lito2=EPG` y `lito3=-` (`MZM/EPG/-` es válido) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito1.040` | Cambiar `lito1` conserva `lito2` válido y limpia solo `lito3` incompatible (solo UI) | `MZM` | Antes: `MZB/EPG/MZB_EQ` en `Ferrobamba` | Conserva `lito2=EPG` y limpia solo `lito3` a vacío | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito1.041` | Importar Excel o cambiar proyecto en Collar no sustituye códigos (solo UI) | `GD` / `MBF1` | Importar `lito1=GD` en `Ferrobamba`, o cambiar proyecto a `Chalcobamba` | Conserva textos originales visibles sin cambiarlos ni volverlos `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito1.042` | `QT` válido al inicio en los tres proyectos con `K=-1` | `QT` | `BL1` + `OVD`; `lito2=QT, lito3=QT` (aplica igual a `QT/QT/-` y en `Chalcobamba` o `Charcas`) | Acepta; deriva `SEDIMENTARIOS, K=-1` | — | — | Sí |
| `TC.lito1.043` | `QT` en fila 2 debajo de `OVD` sin advertencia | `QT` | `BL1` + `OVD`; fila 1 `[0, 1.5]` es `OVD/OVD/OVD`; fila 2 `[1.5, 3.0]` es `QT/QT/-` | Acepta | — | — | Sí |
| `TC.lito1.044` | `QT` debajo de roca firme (`MZB`) advierte por `COD.3/.4` | `QT` | `BL1` + `OVD`; `Chalcobamba` (aplica igual en `Ferrobamba` y `Charcas`); fila 1 `MZB/MZB/MZB_1`; fila 2 `QT/QT/-` | Acepta | `lito1.COD.3` · ADVERTENCIA | `lito1.COD.4` · ADVERTENCIA | Sí |
| `TC.lito1.045` | `QT` con `UWF`, `R5/R6` o `VN/BED/SZ` advierte por `COD.5/.6` | `QT` | `BL1` + `OVD`; `Chalcobamba`; `QT/QT/QT, intemperismo=UWF` (aplica igual a `R5/R6` y `VN/BED/SZ`) | Acepta | `lito1.COD.5` · ADVERTENCIA | `lito1.COD.6` · ADVERTENCIA | Sí |

---
## 13. `lito2` — Litología Secundaria

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.Litologia2ID`
- **Tipo:** `INT` (FK a `dbo.Litologias`; código texto en catálogo) · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** no

### 13.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `lito2.OBL.1` / `lito2.OBL.2` | Lito 2 vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `lito2` |
| `lito2.LIM.1` | UI Lito 2: selector filtrado y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo códigos `Lito 2` válidos con `(proyecto, lito1)` (bloqueado sin ambos válidos).<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin sustituirlo. | UI | — | — |
| `lito2.TRN.1` | UI Lito 2: autocompletado y limpieza Lito 3 | **Cuando:** `lito1` deja solo `1` opción en `Lito 2`<br>**Entonces:** completa `lito2` automáticamente.<br>**Cuando:** cambia `lito2`<br>**Entonces:** limpia `lito3` incompatible sin alterar `lito1`. | UI | — | — |
| `lito2.COD.1` / `lito2.COD.2` | Lito 2 fuera de catálogo | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito2` no está vacío ni vale `-1` y no pertenece a `Lito 2` de ningún catálogo válido del sistema<br>**Entonces:** emite alerta en `lito2`. | Front / Back | `ALERTA` | `lito2` |
| `lito2.COD.5` / `lito2.COD.6` | Lito 2 no perteneciente a este proyecto | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito2` no está en `Lito 2` del proyecto actual, pero sí pertenece a `Lito 2` de otro proyecto válido<br>**Entonces:** advierte en `lito2`. | Front / Back | `ADVERTENCIA` | `lito2` |
| `lito2.COD.3` / `lito2.COD.4` | Combinación Lito 1–Lito 2 inválida | **Dado:** `proyecto`, `lito1` y `lito2` válidos en el proyecto actual<br>**Cuando:** `(lito1, lito2)` no existe en el catálogo del proyecto ni en el de otro proyecto válido<br>**Entonces:** emite alerta en `lito2`.<br>*Faltante o falla en alguna dependencia → `INDETERMINADO`.* | Front / Back | `ALERTA` | `lito2` |
| `lito2.COD.7` / `lito2.COD.8` | Combinación Lito 1–Lito 2 de otro proyecto | **Dado:** `proyecto`, `lito1` y `lito2` válidos en el proyecto actual<br>**Cuando:** `(lito1, lito2)` no existe en el catálogo del proyecto actual, pero sí es válida en otro proyecto<br>**Entonces:** advierte en `lito2`.<br>*Faltante o falla en alguna dependencia → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito2` |

### 13.2. Casos de prueba

**Contexto base `BL2`:** `Ferrobamba`, fila 1 (`de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0, small_frag_m=0.75, frac_nat=3`), `lito1` y `lito3` válidos combinando según el caso, `resistencia=R3`, `intemperismo=MWM`, `tipo_est1=JN`, `tipo_est2=-1`. Cada caso modifica solo lo indicado.

| ID | Caso | `lito2` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.lito2.001` | Campo obligatorio vacío | `(vacío)` | `BL2`; `lito1=LMT`, `lito3=LMT_M` | Queda vacío | `lito2.OBL.1` · VACIO | `lito2.OBL.2` · VACIO | **No** |
| `TC.lito2.002` | Solo espacios equivale a vacío | `"  "` | `BL2` (Excel); `lito1=LMT`, `lito3=LMT_M` | Queda vacío | `lito2.OBL.1` · VACIO | `lito2.OBL.2` · VACIO | **No** |
| `TC.lito2.003` | Marcador `-1` no permitido | `-1` | `BL2`; `lito1=LMT`, `lito3=LMT_M` | Rechaza `-1` | `lito2.OBL.1` · VACIO | `lito2.OBL.2` · VACIO | **No** |
| `TC.lito2.004` | Campo vacío con `rec_m=0` | `(vacío)` | `BL2`; `lito1=LMT`, `lito3=LMT_M`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Queda vacío | `lito2.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `lito2.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.lito2.005` | Marcador `-1` con `rec_m=0` | `-1` | `BL2`; `lito1=LMT`, `lito3=LMT_M`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Rechaza `-1` | `lito2.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `lito2.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.lito2.006` | Guion `-` no válido en `lito2` | `-` | `BL2`; `lito1=OVD`, `lito3=-`, `rqd_m=-1, small_frag_m=-1, frac_nat=-1, res=-1, intemp=RS, tipo_est1=-1` | No está en selector | `lito2.COD.1` · ALERTA | `lito2.COD.2` · ALERTA | **No** |
| `TC.lito2.007` | Minúsculas y espacios externos aceptados sin alerta | `" gsk "` | `BL2` (Excel); `lito1=LMT`, `lito3=LMT_M` (aplica igual a `" di "` en `Charcas`) | Muestra `GSK` | — | — | Sí |
| `TC.lito2.008` | Combinación válida igual a `lito1` (`MZB/MZB`) | `MZB` | `BL2`; `lito1=MZB`, `lito3=MZB_EQ` | Acepta | — | — | Sí |
| `TC.lito2.009` | Combinación intrusivo porfídico (`MBF2/MBF`) en Ferrobamba | `MBF` | `BL2`; `lito1=MBF2`, `lito3=MBF2` | Acepta | — | — | Sí |
| `TC.lito2.010` | Combinación skarn cálcico (`LMT/GSK`) válido en ambos depósitos | `GSK` | `BL2`; `Ferrobamba` o `Chalcobamba`; `lito1=LMT`, `lito3=LMT_M` | Acepta | — | — | Sí |
| `TC.lito2.011` | Otras combinaciones metamórficas de `LMT` (`PSK`, `MSK`, `ESK`, `MBC`, `MBL`) | `MBL` | `BL2`; `Ferrobamba` o `Chalcobamba`; `lito1=LMT`, `lito3=LMT_M` | Acepta | — | — | Sí |
| `TC.lito2.012` | Combinaciones `SHL/HFL` y `SND/QZT` válidas en ambos depósitos | `HFL` | `BL2`; `Ferrobamba` o `Chalcobamba`; `lito1=SHL`, `lito3=-` (aplica igual a `SND/QZT/-`) | Acepta | — | — | Sí |
| `TC.lito2.013` | Combinaciones endoskarn en Ferrobamba (`MZH/EGT`, `AN/EPG`) | `EGT` | `BL2`; `lito1=MZH`, `lito3=MZH_1` (aplica igual a `AN/EPG/LAM`) | Acepta | — | — | Sí |
| `TC.lito2.014` | Combinación brecha tectónica (`TBX/BX`) válida en Ferrobamba | `BX` | `BL2`; `lito1=TBX`, `lito3=TBX` | Acepta | — | — | Sí |
| `TC.lito2.015` | Combinaciones `LMT/HBX` y `SHL/HBX` válidas en Chalcobamba / Charcas | `HBX` | `BL2`; `Chalcobamba` o `Charcas`; `lito1=LMT`, `lito3=HBX_CM` (aplica igual a `SHL/HBX/HBX_CS`) | Acepta | — | — | Sí |
| `TC.lito2.016` | Combinaciones intrusivo + brecha (`DI/HBX`, `MZB/MBX`) en Chalcobamba / Charcas | `MBX` | `BL2`; `Charcas`; `lito1=MZB`, `lito3=MBX` (aplica igual a `DI/HBX/HBX_CI`) | Acepta | — | — | Sí |
| `TC.lito2.017` | Combinación endoskarn con diorita (`DI/EPG`) en Chalcobamba / Charcas | `EPG` | `BL2`; `Chalcobamba`; `lito1=DI`, `lito3=DIO_P` | Acepta | — | — | Sí |
| `TC.lito2.018` | Código inexistente fuera de catálogos (`EEP`, `GD`, `NR`, `LA`) | `EEP` | `BL2` (Excel); `Chalcobamba`; `lito1=MZH`, `lito3=MZH` | Conserva texto visible | `lito2.COD.1` · ALERTA | `lito2.COD.2` · ALERTA | **No** |
| `TC.lito2.019` | Literales o variantes de escritura (`Varios`, `GSK-1`, `"EP G"`) | `Varios` | `BL2` (Excel); `lito1=LMT`, `lito3=LMT_M` | Conserva texto visible | `lito2.COD.1` · ALERTA | `lito2.COD.2` · ALERTA | **No** |
| `TC.lito2.020` | Código de `Lito 3` colocado en `lito2` (`LMT_M`, `MZB_EQ`, `DIO_1`) | `LMT_M` | `BL2` (Excel); `lito1=LMT`, `lito3=LMT_M` | Conserva `LMT_M` visible | `lito2.COD.1` · ALERTA | `lito2.COD.2` · ALERTA | **No** |
| `TC.lito2.021` | Código de otro proyecto en Ferrobamba (`DI`) | `DI` | `BL2`; `lito1=MZB`, `lito3=MZB_EQ` | No está en selector Ferro | `lito2.COD.5` · ADVERTENCIA | `lito2.COD.6` · ADVERTENCIA | Sí |
| `TC.lito2.022` | Códigos de otro proyecto en Chalcobamba / Charcas (`BX`, `MBF`, `AN`) | `BX` | `BL2`; `Chalcobamba` o `Charcas`; `lito1=TBX`, `lito3=TBX` | No está en selector | `lito2.COD.5` · ADVERTENCIA | `lito2.COD.6` · ADVERTENCIA | Sí |
| `TC.lito2.023` | Combinación inválida en Ferrobamba: `LMT/HFL` | `HFL` | `BL2`; `lito1=LMT`, `lito3=LMT_S` | `HFL` no aparece bajo `LMT` | `lito2.COD.3` · ALERTA (deja `lito3` `INDETERMINADO`) | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.024` | Combinación inválida en Ferrobamba: `LMT/QZT` o `LMT/EPG` | `EPG` | `BL2`; `lito1=LMT`, `lito3=LMT_M` | No aparece bajo `LMT` | `lito2.COD.3` · ALERTA | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.025` | `LMT/HBX` en Ferrobamba (pertenece a Chalcobamba) | `HBX` | `BL2`; `lito1=LMT`, `lito3=HBX` | `HBX` no aparece bajo `LMT` en Ferro | `lito2.COD.7` · ADVERTENCIA | `lito2.COD.8` · ADVERTENCIA | Sí |
| `TC.lito2.026` | `MZB/MBX` y `SHL/HBX` en Ferrobamba (pertenecen a Chalcobamba) | `MBX` | `BL2`; `lito1=MZB`, `lito3=MBX` (aplica igual a `SHL/HBX`) | No aparece bajo `MZB` en Ferro | `lito2.COD.7` · ADVERTENCIA | `lito2.COD.8` · ADVERTENCIA | Sí |
| `TC.lito2.027` | Combinación inválida en Ferrobamba: `MZB/GSK` o `MZB/MBF` | `GSK` | `BL2`; `lito1=MZB`, `lito3=MZB_EQ` | No aparece bajo `MZB` | `lito2.COD.3` · ALERTA | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.028` | Combinación inválida en Ferrobamba: `SHL/LMT` o `SND/HFL` | `LMT` | `BL2`; `lito1=SHL`, `lito3=LMT_M` | No aparece bajo `SHL` | `lito2.COD.3` · ALERTA | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.029` | Combinación inválida en Ferrobamba: `OVD/LMT` o `TBX/HBX` | `LMT` | `BL2`; `lito1=OVD`, `lito3=LMT_M`, `rqd_m=-1, small_frag_m=-1, frac_nat=-1, res=-1, intemp=RS, tipo_est1=-1` | No aparece bajo `OVD` | `lito2.COD.3` · ALERTA | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.030` | Combinación inválida en Chalcobamba / Charcas: `SHL/GSK` o `SHL/MBL` | `GSK` | `BL2`; `Chalcobamba` o `Charcas`; `lito1=SHL`, `lito3=SHL_MA` | No aparece bajo `SHL` | `lito2.COD.3` · ALERTA | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.031` | Combinación inválida en Chalcobamba: `DI/GSK` o `DI/MZM` | `GSK` | `BL2`; `Chalcobamba`; `lito1=DI`, `lito3=DIO_1` | No aparece bajo `DI` | `lito2.COD.3` · ALERTA | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.032` | Combinación inválida en Chalcobamba: `LMT/MBX` o `TBX/HBX` | `MBX` | `BL2`; `Chalcobamba`; `lito1=LMT`, `lito3=MBX` | No aparece bajo `LMT` | `lito2.COD.3` · ALERTA | `lito2.COD.4` · ALERTA | **No** |
| `TC.lito2.033` | `lito1` vacío con `lito2` válido en lista (`INDETERMINADO` cascada) | `MBL` | `BL2`; `lito1=(vacío)`, `lito3=LMT_M` | `lito2` deshabilitado en UI; Excel conserva `MBL` | — (en `lito2`; `lito1.OBL.1` externa) | — (en `lito2`; `lito1.OBL.2` externa) | **No** (por `lito1`) |
| `TC.lito2.034` | `lito1` vacío con `lito2` inválido fuera de lista (`EEP`) | `EEP` | `BL2` (Excel); `lito1=(vacío)`, `lito3=LMT_M` | Conserva valores | `lito2.COD.1` · ALERTA<br>`lito1.OBL.1` · VACIO (externa) | `lito2.COD.2` · ALERTA<br>`lito1.OBL.2` · VACIO (externa) | **No** |
| `TC.lito2.035` | `lito1=-1` con `lito2` válido en lista | `MBL` | `BL2`; `lito1=-1`, `lito3=LMT_M` | Conserva en Excel | — (en `lito2`; `lito1.OBL.1` externa) | — (en `lito2`; `lito1.OBL.2` externa) | **No** (por `lito1`) |
| `TC.lito2.036` | `lito1` inválido (`GD`) con `lito2` válido en lista (`MBL`) | `MBL` | `BL2` (Excel); `lito1=GD`, `lito3=LMT_M` | Conserva valores | — (en `lito2`; `lito1.COD.1` externa) | — (en `lito2`; `lito1.COD.2` externa) | **No** (por `lito1`) |
| `TC.lito2.037` | `lito1` y `lito2` ambos inválidos (`GD` / `EEP`) | `EEP` | `BL2` (Excel); `lito1=GD`, `lito3=MZB_EQ` | Conserva valores | `lito2.COD.1` · ALERTA<br>`lito1.COD.1` · ALERTA (externa) | `lito2.COD.2` · ALERTA<br>`lito1.COD.2` · ALERTA (externa) | **No** |
| `TC.lito2.038` | `lito1` fuera de catálogo (`DI` en Ferro) con `lito2` válido (`EPG`) | `EPG` | `BL2` (Excel); `lito1=DI`, `lito3=-` | Conserva valores | — (en `lito2`; `lito1.COD.1` externa) | — (en `lito2`; `lito1.COD.2` externa) | **No** (por `lito1`) |
| `TC.lito2.039` | Proyecto vacío con `lito2` válido | `MZB` | `BL2`; `proyecto=(vacío)`; `lito1=MZB`, `lito3=MZB_EQ` | Catálogo `INDETERMINADO` | — (en `lito2`) | — (en `lito2`) | No (por `proyecto`) |
| `TC.lito2.040` | Proyecto vacío con `lito2` vacío (`OBL` sí evalúa) | `(vacío)` | `BL2`; `proyecto=(vacío)`; `lito1=MZB`, `lito3=MZB_EQ` | Queda vacío | `lito2.OBL.1` · VACIO | `lito2.OBL.2` · VACIO | **No** |
| `TC.lito2.041` | Skarn competente `GSK` o endoskarn `EPG` con `rec_m=0` | `GSK` | `BL2`; `LMT/GSK/LMT_M`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.31` · ADVERTENCIA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.32` · ADVERTENCIA (externas) | Sí |
| `TC.lito2.042` | Mármol `MBL` o `MBC` con `rec_m=0` (sin `rec_m.COD.31/.32`) | `MBL` | `BL2`; `LMT/MBL/LMT_M`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.lito2.043` | Selector `lito2` deshabilitado sin `lito1` válido (solo UI) | `(abrir lista)` | `Ferrobamba`; `lito1=(vacío)` | Selector `lito2` deshabilitado | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito2.044` | Selector `lito2` filtrado según proyecto para `lito1=MZB` (solo UI) | `(abrir lista)` | `lito1=MZB` en `Ferrobamba` vs `Chalcobamba` | En Ferro: `MZB, EPG, EGT`; en Chalco: `MZB, EPG, EGT, HBX, MBX` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito2.045` | Autocompletado único de `lito2` (`SND → QZT`, `QT → QT`, `HBX → HBX`, `MBX → MBX`) (solo UI) | `QZT` | Fila vacía; usuario elige `lito1=SND` | Autocompleta `lito2=QZT` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito2.046` | Autocompletado depende de las opciones del proyecto (`SHL` y `TBX`) (solo UI) | `HFL` / `TBX` | Elegir `SHL` en Ferro (`HFL` único) vs Chalco (`HFL, HBX`); o `TBX` en Chalco (`TBX` único) vs Ferro (`TBX, BX`) | Autocompleta solo cuando hay una única opción | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito2.047` | Cambiar `lito2` conserva `lito3` que sigue combinando (solo UI) | `EPG` | `Ferrobamba`; antes `MZB/MZB/MZB_EQ`; cambiar `lito2` a `EPG` | Conserva `lito3=MZB_EQ` y no cambia `lito1=MZB` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito2.048` | Cambiar `lito2` limpia `lito3` incompatible sin volverlo `-1` (solo UI) | `EPG` | `Ferrobamba`; antes `MZB/MZB/NR`; cambiar `lito2` a `EPG` | Limpia `lito3` a vacío y no cambia `lito1=MZB` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito2.049` | Importación Excel con `lito2` inválido conserva el valor original (solo UI) | `EEP` / `HFL` | Importar en `Ferrobamba` con `lito1=LMT` | Conserva valor visible con alerta (no lo cambia a `-1`) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito2.050` | `QT` secundario válido con `lito1=QT` en los tres proyectos | `QT` | `BL2`; `Chalcobamba`; `lito1=QT, lito3=-`, `rqd_m=-1, small_frag_m=-1, frac_nat=-1, res=-1, intemp=RS, tipo_est1=-1` (igual en `Ferrobamba` y `Charcas`; `OVD/QT/QT` falla por `COD.3/.4`) | Acepta `QT` | — | — | Sí |

---
## 14. `lito3` — Litología Terciaria (Subtipo)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.Litologia3ID`
- **Tipo:** `INT` (FK a `dbo.Litologias`; código texto en catálogo) · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** no · **Admite `-`:** sí (solo cuando la combinación lo define)

### 14.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `lito3.OBL.1` / `lito3.OBL.2` | Lito 3 vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1` (`"-"` es válido si está en catálogo). | Front / Back | `VACIO` | `lito3` |
| `lito3.LIM.1` | UI Lito 3: selector filtrado | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `Lito 3` válido con `(proyecto, lito1, lito2)`, queda bloqueado sin ambos combinando y conserva `"-"` sin pasarlo a `-1`. | UI | — | — |
| `lito3.TRN.1` | UI Lito 3: autocompletado, Grupo y Factor K | **Cuando:** `(lito1, lito2)` deja `1` opción en `Lito 3`<br>**Entonces:** completa `lito3` automáticamente.<br>**Cuando:** `(lito1, lito2, lito3)` es válida<br>**Entonces:** calcula `Grupo Geológico` y `Factor K` en solo lectura. | UI | — | — |
| `lito3.COD.1` / `lito3.COD.2` | Lito 3 fuera de catálogo | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito3` no está vacío ni vale `-1` y no pertenece a `Lito 3` de ningún catálogo válido del sistema<br>**Entonces:** emite alerta en `lito3`. | Front / Back | `ALERTA` | `lito3` |
| `lito3.COD.7` / `lito3.COD.8` | Lito 3 no perteneciente a este proyecto | **Dado:** `proyecto` reconocido<br>**Cuando:** `lito3` no está en `Lito 3` del proyecto actual, pero sí pertenece a `Lito 3` de otro proyecto válido (p. ej. `HBX` en `Chalcobamba`/`Charcas`)<br>**Entonces:** advierte en `lito3`. | Front / Back | `ADVERTENCIA` | `lito3` |
| `lito3.COD.3` / `lito3.COD.4` | Combinación Lito 1–Lito 2–Lito 3 inválida | **Dado:** `proyecto`, `(lito1, lito2)` combinando y `lito3` válidos en el proyecto actual<br>**Cuando:** `(lito1, lito2, lito3)` no existe en el catálogo del proyecto ni en el de otro proyecto válido<br>**Entonces:** emite alerta en `lito3`.<br>*Faltante o falla en alguna dependencia → `INDETERMINADO`.* | Front / Back | `ALERTA` | `lito3` |
| `lito3.COD.9` / `lito3.COD.10` | Combinación Lito 1–Lito 2–Lito 3 de otro proyecto | **Dado:** `proyecto`, `(lito1, lito2)` combinando y `lito3` válidos en el proyecto actual<br>**Cuando:** `(lito1, lito2, lito3)` no existe en el catálogo del proyecto actual, pero sí es válida en otro proyecto<br>**Entonces:** advierte en `lito3`.<br>*Faltante o falla en alguna dependencia → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lito3` |
| `lito3.COD.5` / `lito3.COD.6` | Estratificación BED en rocas intrusivas | **Dado:** `(lito1, lito2, lito3)` válida cuyo `Grupo Geológico` sea `INTRUSIVOS`<br>**Cuando:** `tipo_est1 = BED` o `tipo_est2 = BED`<br>**Entonces:** advierte en cada campo coincidente (`tipo_est1` / `tipo_est2`).<br>*Combinación inválida → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `tipo_est1` / `tipo_est2` |

### 14.2. Casos de prueba

**Contexto base `BL3`:** `Ferrobamba`, fila 1 (`de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0, small_frag_m=0.75, frac_nat=3`), `lito1` y `lito2` válidos combinando según el caso, `resistencia=R3`, `intemperismo=MWM`, `tipo_est1=JN`, `tipo_est2=-1`. Cada caso modifica solo lo indicado.

| ID | Caso | `lito3` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.lito3.001` | Campo obligatorio vacío | `(vacío)` | `BL3`; `MZB/MZB` | Queda vacío | `lito3.OBL.1` · VACIO | `lito3.OBL.2` · VACIO | **No** |
| `TC.lito3.002` | Solo espacios equivale a vacío | `"   "` | `BL3` (Excel); `MZB/MZB` | Queda vacío | `lito3.OBL.1` · VACIO | `lito3.OBL.2` · VACIO | **No** |
| `TC.lito3.003` | Marcador `-1` no permitido incluso cuando la combinación usa `-` | `-1` | `BL3`; `SHL/HFL` | Rechaza `-1` | `lito3.OBL.1` · VACIO | `lito3.OBL.2` · VACIO | **No** |
| `TC.lito3.004` | Marcador `-1` no permitido cuando la combinación no usa `-` | `-1` | `BL3`; `MZB/MZB` | Rechaza `-1` | `lito3.OBL.1` · VACIO | `lito3.OBL.2` · VACIO | **No** |
| `TC.lito3.005` | Campo vacío o `-1` con `rec_m=0` | `(vacío)` | `BL3`; `LMT/LMT`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Queda vacío | `lito3.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `lito3.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.lito3.006` | Guion `-` válido en `SHL/HFL/-` (ambos depósitos) | `-` | `BL3`; `Ferrobamba` o `Chalcobamba`; `SHL/HFL` | Acepta `-` sin pasarlo a `-1`; deriva `METAMORFICAS`, `K=12.63` | — | — | Sí |
| `TC.lito3.007` | Guion `-` válido en `SND/QZT/-` (ambos depósitos) | `-` | `BL3`; `Ferrobamba` o `Charcas`; `SND/QZT` | Autocompleta `-`; deriva `METAMORFICAS`, `K=12.63` | — | — | Sí |
| `TC.lito3.008` | Guion `-` válido en `OVD/OVD/-` y endoskarn de Ferrobamba | `-` | `BL3`; `MZB/EPG` (aplica igual a `AN/EGT/-` y `OVD/OVD/-`) | Acepta `-`; deriva `ENDOSKARN`, `K=9.87` (`OVD`: `K=14.84`) | — | — | Sí |
| `TC.lito3.009` | Minúsculas y espacios externos aceptados sin alerta | `LMT_Mg` | `BL3` (Excel); `Ferrobamba` o `Chalcobamba`; `LMT/LMT` (aplica igual a `" hbx_cm "`, `Mzq_1a`) | Muestra `LMT_MG`; deriva `SEDIMENTARIOS`, `K=14.25` | — | — | Sí |
| `TC.lito3.010` | Diferencia de `Grupo` y `K` entre `SHL_MA` y `-` en `SHL/HFL` | `SHL_MA` | `BL3`; `Ferrobamba` o `Chalcobamba`; `SHL/HFL` | Acepta; deriva `SEDIMENTARIOS`, `K=14.84` | — | — | Sí |
| `TC.lito3.011` | Subtipo intrusivo válido en Ferrobamba | `MZB_EQ` | `BL3`; `MZB/MZB` | Acepta; deriva `INTRUSIVOS`, `K=8.29` | — | — | Sí |
| `TC.lito3.012` | `NR` válido en `lito3` de Ferrobamba (`MZB/MZB/NR`, `LMT/LMT/NR`) | `NR` | `BL3`; `MZB/MZB` | Acepta; deriva `INTRUSIVOS`, `K=9.31` | — | — | Sí |
| `TC.lito3.013` | `LMT/LMT/LMT` y `AN/AN/LAM` válidos en Ferrobamba | `LMT` | `BL3`; `LMT/LMT` (aplica igual a `AN/AN/LAM`) | Acepta; deriva `SEDIMENTARIOS`, `K=14.84` | — | — | Sí |
| `TC.lito3.014` | Skarn y brecha válidos en Ferrobamba (`LMT_C`, `TBX`) | `LMT_C` | `BL3`; `LMT/GSK` (aplica igual a `TBX/BX/TBX`) | Acepta; deriva `METAMORFICAS`, `K=11.15` | — | — | Sí |
| `TC.lito3.015` | Subtipos válidos en Chalcobamba y Charcas | `DIO_1` | `BL3`; `Chalcobamba` o `Charcas`; `DI/DI` (aplica igual a `MZH/EGT/MZH_K`, `MZQ/MZQ/MZQ_3B`, `LMT/HBX/HBX_CM`, `HBX/HBX/HBX_U`) | Acepta; deriva `INTRUSIVOS`, `K=7.60` | — | — | Sí |
| `TC.lito3.016` | Guion medio en vez de guion bajo (`LMT-M`, `MZB-EQ`) | `LMT-M` | `BL3` (Excel); `Ferrobamba` o `Chalcobamba`; `LMT/GSK` | Conserva `LMT-M` literal | `lito3.COD.1` · ALERTA | `lito3.COD.2` · ALERTA | **No** |
| `TC.lito3.017` | Omisión de guion bajo (`LTMM`, `MZHK`, `MZBEQ`) | `MZHK` | `BL3` (Excel); `Chalcobamba`; `MZH/MZH` | Conserva `MZHK` literal | `lito3.COD.1` · ALERTA | `lito3.COD.2` · ALERTA | **No** |
| `TC.lito3.018` | Barra o espacio interno (`MZB/P`, `"MZB EQ"`) | `"MZB EQ"` | `BL3` (Excel); `MZB/MZB` | Conserva texto literal | `lito3.COD.1` · ALERTA | `lito3.COD.2` · ALERTA | **No** |
| `TC.lito3.019` | Literales de tabla (`Varios`, `Intrusivo`, `MBX / varios`) | `Varios` | `BL3` (Excel); `Ferrobamba` o `Chalcobamba`; `LMT/GSK` | No está en selector; conserva literal | `lito3.COD.1` · ALERTA | `lito3.COD.2` · ALERTA | **No** |
| `TC.lito3.020` | Sufijos inventados o códigos fuera de catálogo (`MZB_3`, `LA`, `GD`, `EEP`) | `MZB_3` | `BL3` (Excel); `MZB/MZB` | Conserva literal | `lito3.COD.1` · ALERTA | `lito3.COD.2` · ALERTA | **No** |
| `TC.lito3.021` | Código no existente en Ferrobamba (`MZB_1`, `DIO_1`, `HBX_CM`) | `MZB_1` | `BL3`; `MZB/MZB` | No está en selector Ferro | `lito3.COD.1` · ALERTA | `lito3.COD.2` · ALERTA | **No** |
| `TC.lito3.022` | Códigos no existentes en Chalcobamba / Charcas (`MZB_EQ`, `NR`, `LAM`) | `MZB_EQ` | `BL3`; `Chalcobamba` o `Charcas`; `MZB/MZB` (aplica igual a `NR`) | No está en selector | `lito3.COD.1` · ALERTA | `lito3.COD.2` · ALERTA | **No** |
| `TC.lito3.023` | Guion `-` donde la combinación de Ferrobamba no lo admite | `-` | `BL3`; `MZB/MZB` (aplica igual a `LMT/LMT`, `LMT/GSK`, `MZD/MZD`) | `-` no aparece bajo `MZB/MZB` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.024` | Guion `-` donde la combinación de Chalcobamba no lo admite | `-` | `BL3`; `Chalcobamba`; `MZB/EPG` (aplica igual a `DI/EPG`) | `-` no aparece en endoskarn Chalco | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.025` | `NR` usado en endoskarn, skarn o `MZD` de Ferrobamba | `NR` | `BL3`; `MZB/EPG` (aplica igual a `LMT/GSK/NR` y `MZD/MZD/NR`) | No aparece bajo `MZB/EPG` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.026` | Subtipo de otro intrusivo en Ferrobamba (`MBF1/MBF/MBF2`) | `MBF2` | `BL3`; `MBF1/MBF` (aplica igual a `MZB/MZB/MZM_F`) | No aparece bajo `MBF1/MBF` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.027` | Subtipo de otro intrusivo en Chalcobamba (`MZH/EPG/MZQ_1A`) | `MZQ_1A` | `BL3`; `Chalcobamba`; `MZH/EPG` | No aparece bajo `MZH/EPG` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.028` | Subtipo sedimentario en combinación incompatible (`SHL/HFL/LMT_S`) | `LMT_S` | `BL3`; `Ferrobamba` o `Chalcobamba`; `SHL/HFL` (aplica igual a `LMT/GSK/LMT` en Ferro) | No aparece bajo `SHL/HFL` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.029` | Subtipo fuera de `LMT/GSK` o `LMT/MBL` en Chalcobamba | `LMT_MG` | `BL3`; `Chalcobamba`; `LMT/GSK` (aplica igual a `LMT/GSK/LMT_C` y `LMT/MBL/LMT_C`) | Solo muestra `LMT_M, LMT_S, LMT_U` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.030` | Subtipo fuera de `LMT/PSK`, `MSK` o `ESK` en Chalcobamba | `LMT_M` | `BL3`; `Chalcobamba` o `Charcas`; `LMT/PSK` (aplica igual a `LMT/MSK/LMT_S`) | No aparece bajo `LMT/PSK` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.031` | Subtipo de brecha cruzado en Chalcobamba (`LMT/HBX/HBX_CI`) | `HBX_CI` | `BL3`; `Chalcobamba`; `LMT/HBX` (aplica igual a `SHL/HBX/HBX_CM`) | No aparece bajo `LMT/HBX` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |
| `TC.lito3.032` | Combinación `lito1/lito2` inválida (`LMT/HFL`) con `lito3` válido en `L3` | `LMT_S` | `BL3`; `LMT/HFL` (`INDETERMINADO` en `lito3`) | Conserva en Excel | — (en `lito3`; `lito2.COD.3` externa) | — (en `lito3`; `lito2.COD.4` externa) | **No** (por `lito2`) |
| `TC.lito3.033` | Combinación `lito1/lito2` inválida (`LMT/HFL`) con `lito3` inválido (`Varios`) | `Varios` | `BL3` (Excel); `LMT/HFL` | Conserva literal | `lito3.COD.1` · ALERTA<br>`lito2.COD.3` · ALERTA (externa) | `lito3.COD.2` · ALERTA<br>`lito2.COD.4` · ALERTA (externa) | **No** |
| `TC.lito3.034` | `lito2` vacío con `lito3` válido (`INDETERMINADO`) | `LMT_M` | `BL3`; `lito1=LMT`, `lito2=(vacío)` | `lito3` deshabilitado | — (en `lito3`; `lito2.OBL.1` externa) | — (en `lito3`; `lito2.OBL.2` externa) | **No** (por `lito2`) |
| `TC.lito3.035` | `lito1` inválido (`GD`) con `lito2` y `lito3` válidos en lista | `LMT_M` | `BL3` (Excel); `lito1=GD`, `lito2=MBL` | Conserva valores | — (en `lito3`; `lito1.COD.1` externa) | — (en `lito3`; `lito1.COD.2` externa) | **No** (por `lito1`) |
| `TC.lito3.036` | Proyecto vacío con `lito3` válido | `MZB_EQ` | `BL3`; `proyecto=(vacío)`; `MZB/MZB` | Catálogo `INDETERMINADO` | — (en `lito3`) | — (en `lito3`) | No (por `proyecto`) |
| `TC.lito3.037` | Proyecto vacío con `lito3` vacío (`OBL` sí evalúa) | `(vacío)` | `BL3`; `proyecto=(vacío)`; `MZB/MZB` | Queda vacío | `lito3.OBL.1` · VACIO | `lito3.OBL.2` · VACIO | **No** |
| `TC.lito3.038` | `BED` en `tipo_est1` dentro de `INTRUSIVOS` | `MZM_M` | `BL3`; `MZM/MZM`; `tipo_est1=BED`, `tipo_est2=-1` | Acepta | `lito3.COD.5` · ADVERTENCIA (en `tipo_est1`) | `lito3.COD.6` · ADVERTENCIA (en `tipo_est1`) | Sí |
| `TC.lito3.039` | `BED` en `tipo_est2` dentro de `INTRUSIVOS` | `DIO_1` | `BL3`; `Chalcobamba`; `DI/DI`; `tipo_est1=JN`, `tipo_est2=BED` | Acepta | `lito3.COD.5` · ADVERTENCIA (en `tipo_est2`) | `lito3.COD.6` · ADVERTENCIA (en `tipo_est2`) | Sí |
| `TC.lito3.040` | `BED` en ambos campos (`tipo_est1` y `tipo_est2`) en `INTRUSIVOS` | `MZM_M` | `BL3`; `MZM/MZM`; `tipo_est1=BED`, `tipo_est2=BED` | Acepta | `lito3.COD.5` · ADVERTENCIA (en `tipo_est1` y `tipo_est2`)<br>`tipo_est2.COD.7` · ALERTA (externa) | `lito3.COD.6` · ADVERTENCIA (en `tipo_est1` y `tipo_est2`)<br>`tipo_est2.CRU.3` · ALERTA (externa) | **No** (por `tipo_est2`) |
| `TC.lito3.041` | `BED` permitido en `SEDIMENTARIOS`, `METAMORFICAS`, `ENDOSKARN` y `BRECHAS` | `LMT_M` | `BL3`; `LMT/MBL`; `tipo_est1=BED` (aplica igual a `LMT/LMT`, `SHL/HFL/-`, `MZB/EPG/-`, `TBX/TBX/TBX`) | Acepta | — | — | Sí |
| `TC.lito3.042` | Combinación inválida (`MZH/EPG/MZQ_1A`) con `BED` deja `COD.5/.6` en `INDETERMINADO` | `MZQ_1A` | `BL3`; `Chalcobamba`; `MZH/EPG`; `tipo_est1=BED` | Conserva valores | `lito3.COD.3` · ALERTA (`COD.5` = `INDETERMINADO`) | `lito3.COD.4` · ALERTA (`COD.6` = `INDETERMINADO`) | **No** |
| `TC.lito3.043` | Intrusivo o Hornfels competente con `rec_m=0` (`rec_m.COD.31/.32` externa) | `MBF2` | `BL3`; `MBF2/MBF`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` (aplica igual a `SHL/HFL/-`) | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.31` · ADVERTENCIA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.32` · ADVERTENCIA (externas) | Sí |
| `TC.lito3.044` | Caliza `LMT/LMT/LMT_C` con `rec_m=0` (sin `rec_m.COD.31/.32`) | `LMT_C` | `BL3`; `LMT/LMT`; `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, res=-1, intemp=-1, tipo_est1=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.lito3.045` | Selector `lito3` deshabilitado si falta o no combina `lito1` con `lito2` (solo UI) | `(abrir lista)` | `Ferrobamba`; `lito1=LMT`, `lito2=(vacío)` o `HFL` | Selector `lito3` deshabilitado | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito3.046` | Selector `lito3` filtrado según proyecto para `LMT/GSK` (solo UI) | `(abrir lista)` | `LMT/GSK` en `Ferrobamba` vs `Chalcobamba` | Ferro: `LMT_M, LMT_MG, LMT_S, LMT_C, LMT_U`; Chalco: `LMT_M, LMT_S, LMT_U` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito3.047` | Autocompletado único conserva `-` y calcula derivados (`SND/QZT → -`) (solo UI) | `-` | Elegir `lito1=SND` en `Ferrobamba` o `Chalcobamba` | Autocompleta `lito3="-"` (nunca `-1`) y muestra `METAMORFICAS, K=12.63` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito3.048` | Autocompletado único (`MZD/MZD → MZD` en Ferro; `DI/HBX → HBX_CI` en Chalco) (solo UI) | `MZD` / `HBX_CI` | Elegir `MZD/MZD` en Ferro (o `DI/HBX` en Chalco) | Autocompleta `lito3` y calcula `Factor K` automáticamente | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito3.049` | Cambiar `lito3` en `SHL/HFL` actualiza Grupo y K, y nunca cambia `lito1`/`lito2` (solo UI) | `SHL_MA` | `Chalcobamba`; antes `SHL/HFL/-` (`METAMORFICAS, K=12.63`); cambiar a `SHL_MA` | Actualiza derivados a `SEDIMENTARIOS, K=14.84`; `lito1/2` intactos | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito3.050` | Importar Excel conserva valores inválidos (`LMT-M`) y normaliza minúsculas (`LMT_Mg`) (solo UI) | `LMT-M` / `LMT_Mg` | Importar en `Ferrobamba` | `LMT-M` queda literal con alerta; `LMT_Mg` se muestra `LMT_MG` (`K=14.25`) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.lito3.051` | Excepción `QT/QT/QT` y `QT/QT/-` válida en los tres proyectos con `K=-1` | `-` | `BL3`; `Chalcobamba` (aplica igual en `Ferrobamba` y `Charcas`); `QT/QT`, `rqd_m=-1, small_frag_m=-1, frac_nat=-1, res=-1, intemp=RS, tipo_est1=-1` (igual a `QT/QT/QT`) | Acepta `-`; deriva `SEDIMENTARIOS, K=-1` | — | — | Sí |
| `TC.lito3.052` | Mezcla inválida entre coberturas (`QT/QT/OVD` en Ferrobamba) | `OVD` | `BL3`; `QT/QT`, `rqd_m=-1, small_frag_m=-1, frac_nat=-1, res=-1, intemp=RS, tipo_est1=-1` | No aparece bajo `QT/QT` | `lito3.COD.3` · ALERTA | `lito3.COD.4` · ALERTA | **No** |

---
## 15. `resistencia` — Resistencia a la Compresión Simple ISRM (R0 a R6)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.ResistenciaEstimada`
- **Tipo:** `VARCHAR(50)` · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí

- **Valores permitidos:** `{R0, R1, R2, R3, R4, R5, R6, -1}` (antes de validar, recortar espacios externos y pasar a mayúsculas, sin alerta; `-1` = sin información).
- **Tabla de compatibilidad `resistencia` × `intemperismo`** (aplica cuando `resistencia∈{R0..R6}` e `intemperismo∈{UWF, SWD, MWM, HWA, CWC, RS}`; si alguno es vacío, `-1` o inválido, las reglas de cruce resultan `INDETERMINADO`):

| `resistencia` | `UWF` (Fresca) | `SWD` (Leve) | `MWM` (Moderada) | `HWA` (Alta) | `CWC` (Completa) | `RS` (Suelo residual) |
|---|---|---|---|---|---|---|
| `R0` | `ALERTA` | `ADVERTENCIA` | `ADVERTENCIA` | Válido | Válido | Válido |
| `R1` | `ADVERTENCIA` | Válido | Válido | Válido | Válido | `ADVERTENCIA` |
| `R2` | Válido | Válido | Válido | Válido | `ADVERTENCIA` | `ALERTA` |
| `R3` | Válido | Válido | Válido | Válido | `ADVERTENCIA` | `ALERTA` |
| `R4` | Válido | Válido | Válido | `ADVERTENCIA` | `ADVERTENCIA` | `ALERTA` |
| `R5` | Válido | Válido | `ADVERTENCIA` | `ADVERTENCIA` | `ADVERTENCIA` | `ALERTA` |
| `R6` | Válido | `ADVERTENCIA` | `ADVERTENCIA` | `ADVERTENCIA` | `ADVERTENCIA` | `ALERTA` |

### 15.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `resistencia.OBL.1` / `resistencia.OBL.2` | Resistencia vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `resistencia` |
| `resistencia.LIM.1` | UI Resistencia: lista cerrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{R0, R1, R2, R3, R4, R5, R6, -1}`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin cambiarlo a `-1` ni convertir números sueltos (`3 → R3`). | UI | — | — |
| `resistencia.COD.1` / `resistencia.COD.2` | Resistencia fuera de catálogo ISRM | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{R0, R1, R2, R3, R4, R5, R6, -1}`. | Front / Back | `ALERTA` | `resistencia` |
| `resistencia.COD.3` / `resistencia.COD.4` | Resistencia sin dato (-1) en roca | **Dado:** `rec_m > 0` y `lito1 ∉ {OVD, QT}` válidos<br>**Cuando:** `resistencia = -1`<br>**Entonces:** advierte en `resistencia`.<br>*Faltante o falla en `rec_m` o `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `resistencia` |
| `resistencia.COD.5` / `resistencia.COD.6` | Resistencia incompatible con intemperismo | **Dado:** `resistencia ∈ {R0..R6}` e `intemperismo ∈ {UWF, SWD, MWM, HWA, CWC, RS}` válidos<br>**Cuando:** caen en `ALERTA` de la tabla de §15 (`R0 + UWF` o `R2–R6 + RS`)<br>**Entonces:** emite alerta en `resistencia`.<br>*Vacío, `-1` o inválido en alguno → `INDETERMINADO`.* | Front / Back | `ALERTA` | `resistencia` |
| `resistencia.CRU.1` / `resistencia.COD.7` | Resistencia poco coherente con intemperismo | **Dado:** `resistencia ∈ {R0..R6}` e `intemperismo ∈ {UWF, SWD, MWM, HWA, CWC, RS}` válidos<br>**Cuando:** caen en `ADVERTENCIA` de la tabla de §15 (fuera de `Válido` y ≠ `ALERTA`)<br>**Entonces:** advierte en `intemperismo`.<br>*Vacío, `-1` o inválido en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `intemperismo` |

*Cruces en otras secciones:* `resistencia` con `rec_m=0` en `§3` (`rec_m.COD.21/.22`), con `RQD%>80` o `RQD%<20` en `§4` (`rqd_m.COD.7/.8` y `rqd_m.COD.15/.16`), con `lito1∈{OVD, QT}` en `§12` (`lito1.COD.5/.6`), y detalle de referencias de `intemperismo` en `§18`.

### 15.2. Casos de prueba

**Contexto base `BRes`:** `Ferrobamba`, fila 1 (`de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0, small_frag_m=0.75, frac_nat=3`), `lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `intemperismo=SWD`, `tipo_est1=JN`, `tipo_est2=-1`. Cada caso modifica solo lo indicado.

| ID | Caso | `resistencia` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.resistencia.001` | Campo obligatorio vacío en fila 1 | `(vacío)` | `BRes` | Queda vacío | `resistencia.OBL.1` · VACIO | `resistencia.OBL.2` · VACIO | **No** |
| `TC.resistencia.002` | Solo espacios equivale a vacío | `"   "` | `BRes` (Excel) | Queda vacío tras recortar | `resistencia.OBL.1` · VACIO | `resistencia.OBL.2` · VACIO | **No** |
| `TC.resistencia.003` | Campo vacío con `rec_m=0` | `(vacío)` | `BRes`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, intemp=-1, tipo_est1=-1` | Queda vacío | `resistencia.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `resistencia.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.resistencia.004` | Campo vacío en cobertura `OVD` también bloquea | `(vacío)` | `BRes`; `OVD/OVD/OVD, rqd_m=-1, small_frag_m=-1, frac_nat=-1, intemp=RS, tipo_est1=-1` | Queda vacío | `resistencia.OBL.1` · VACIO | `resistencia.OBL.2` · VACIO | **No** |
| `TC.resistencia.005` | Combinación válida `R0` con `HWA`, `CWC` o `RS` | `R0` | `BRes`; `intemperismo=HWA` (aplica igual a `CWC` y `RS`) | Acepta | — | — | Sí |
| `TC.resistencia.006` | Combinación válida `R1` con `SWD`, `MWM`, `HWA` o `CWC` | `R1` | `BRes`; `intemperismo=HWA` (aplica igual a `SWD`, `MWM` y `CWC`) | Acepta | — | — | Sí |
| `TC.resistencia.007` | Combinación válida `R2` con `UWF`, `SWD`, `MWM` o `HWA` | `R2` | `BRes`; `intemperismo=SWD` (aplica igual a `UWF`, `MWM` y `HWA`) | Acepta | — | — | Sí |
| `TC.resistencia.008` | Combinaciones válidas `R3` (`UWF..HWA`) y `R4` (`UWF..MWM`) | `R4` | `BRes`; `intemperismo=SWD` (aplica igual a `R3` con `UWF..HWA`, y `R4` con `MWM`/`UWF`) | Acepta | — | — | Sí |
| `TC.resistencia.009` | Combinaciones válidas `R5` (`UWF`, `SWD`) y `R6` (`UWF`) | `R6` | `BRes`; `intemperismo=UWF` (aplica igual a `R5` con `UWF`/`SWD`) | Acepta | — | — | Sí |
| `TC.resistencia.010` | Minúsculas y espacios externos aceptados sin alerta | `" r4 "` | `BRes` (Excel) | Muestra `R4` | — | — | Sí |
| `TC.resistencia.011` | Código fuera de rango (`R7` o `R-1`) | `R7` | `BRes` (Excel) | No está en selector; conserva `R7` | `resistencia.COD.1` · ALERTA | `resistencia.COD.2` · ALERTA | **No** |
| `TC.resistencia.012` | Índice numérico suelto sin prefijo (`3` o `0`) | `3` | `BRes` (Excel) | No está en selector; conserva `3` | `resistencia.COD.1` · ALERTA | `resistencia.COD.2` · ALERTA | **No** |
| `TC.resistencia.013` | Código de otro catálogo o texto libre (`W1`, `MEDIA`) | `W1` | `BRes` (Excel) | Conserva valor literal | `resistencia.COD.1` · ALERTA | `resistencia.COD.2` · ALERTA | **No** |
| `TC.resistencia.014` | Guion `-`, negativo `-2` o decimal `R3.5` | `-` | `BRes` (aplica igual a `-2` y `R3.5`) | No está en selector; conserva literal | `resistencia.COD.1` · ALERTA | `resistencia.COD.2` · ALERTA | **No** |
| `TC.resistencia.015` | Marcador `-1` permitido en cobertura `OVD` o `QT` | `-1` | `BRes`; `OVD/OVD/OVD` (`Ferrobamba`) o `QT/QT/-` (tres proyectos), `rqd_m=-1, small_frag_m=-1, frac_nat=-1, intemp=RS, tipo_est1=-1` | Acepta `-1` | — | — | Sí |
| `TC.resistencia.016` | Marcador `-1` permitido cuando `rec_m=0` en roca | `-1` | `BRes`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, intemp=-1, tipo_est1=-1` | Acepta `-1` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.resistencia.017` | Marcador `-1` en roca recuperada (`rec_m=1.50`) | `-1` | `BRes`; `intemperismo=-1` | Acepta `-1` | `resistencia.COD.3` · ADVERTENCIA | `resistencia.COD.4` · ADVERTENCIA | Sí |
| `TC.resistencia.018` | Marcador `-1` en límite mínimo `rec_m=0.01` en roca | `-1` | `BRes`; `rec_m=0.01, rqd_m=0, small_frag_m=0.01, frac_nat=0, intemp=-1` | Acepta `-1` | `resistencia.COD.3` · ADVERTENCIA | `resistencia.COD.4` · ADVERTENCIA | Sí |
| `TC.resistencia.019` | `-1` con `lito1` vacío o inválido deja `COD.3/.4` indeterminado | `-1` | `BRes`; `lito1=(vacío)` | Acepta `-1` | — (en `resistencia`; `lito1.OBL.1` externa) | — (en `resistencia`; `lito1.OBL.2` externa) | **No** (por `lito1`) |
| `TC.resistencia.020` | `-1` con `rec_m` vacío o negativo deja `COD.3/.4` indeterminado | `-1` | `BRes`; `rec_m=(vacío)` | Acepta `-1` | — (en `resistencia`; `rec_m.OBL.1` externa) | — (en `resistencia`; `rec_m.OBL.2` externa) | **No** (por `rec_m`) |
| `TC.resistencia.021` | `-1` suspende cruces con `intemperismo` | `-1` | `BRes`; `intemperismo=RS` | Acepta `-1` | `resistencia.COD.3` · ADVERTENCIA | `resistencia.COD.4` · ADVERTENCIA | Sí |
| `TC.resistencia.022` | Contradicción directa `R0` con roca fresca `UWF` | `R0` | `BRes`; `intemperismo=UWF` | Acepta | `resistencia.COD.5` · ALERTA | `resistencia.COD.6` · ALERTA | **No** |
| `TC.resistencia.023` | Contradicción directa `R2` o `R3` con suelo residual `RS` | `R2` | `BRes`; `intemperismo=RS` (aplica igual a `R3`) | Acepta | `resistencia.COD.5` · ALERTA | `resistencia.COD.6` · ALERTA | **No** |
| `TC.resistencia.024` | Contradicción directa `R4`, `R5` o `R6` con suelo residual `RS` | `R4` | `BRes`; `intemperismo=RS` (aplica igual a `R5` y `R6`) | Acepta | `resistencia.COD.5` · ALERTA | `resistencia.COD.6` · ALERTA | **No** |
| `TC.resistencia.025` | Desajuste `R0` con `SWD` o `MWM` (`R0+HWA` admitido) | `R0` | `BRes`; `intemperismo=SWD` (aplica igual a `MWM`) | Acepta | `resistencia.CRU.1` · ADVERTENCIA | `resistencia.COD.7` · ADVERTENCIA | Sí |
| `TC.resistencia.026` | Desajuste `R1` con `UWF` o `RS` (`SWD`/`MWM` admitidos) | `R1` | `BRes`; `intemperismo=RS` (aplica igual a `UWF`) | Acepta | `resistencia.CRU.1` · ADVERTENCIA | `resistencia.COD.7` · ADVERTENCIA | Sí |
| `TC.resistencia.027` | Desajuste `R2` con `CWC` (`UWF` admitido) | `R2` | `BRes`; `intemperismo=CWC` | Acepta | `resistencia.CRU.1` · ADVERTENCIA | `resistencia.COD.7` · ADVERTENCIA | Sí |
| `TC.resistencia.028` | Desajuste `R3` con `CWC`, y `R4` con `HWA` o `CWC` (`R3+HWA` admitido) | `R4` | `BRes`; `intemperismo=HWA` (aplica igual a `R3+CWC` y `R4+CWC`) | Acepta | `resistencia.CRU.1` · ADVERTENCIA | `resistencia.COD.7` · ADVERTENCIA | Sí |
| `TC.resistencia.029` | Desajuste `R5` con `MWM`, `HWA` o `CWC` | `R5` | `BRes`; `intemperismo=MWM` (aplica igual a `HWA` y `CWC`) | Acepta | `resistencia.CRU.1` · ADVERTENCIA | `resistencia.COD.7` · ADVERTENCIA | Sí |
| `TC.resistencia.030` | Desajuste `R6` con `SWD`, `MWM`, `HWA` o `CWC` | `R6` | `BRes`; `intemperismo=HWA` (aplica igual a `SWD`, `MWM` y `CWC`) | Acepta | `resistencia.CRU.1` · ADVERTENCIA | `resistencia.COD.7` · ADVERTENCIA | Sí |
| `TC.resistencia.031` | Intemperismo vacío, `-1` o inválido (`W9`) suspende cruce de tabla | `R4` | `BRes`; `intemperismo=-1` (aplica igual a vacío o `W9`) | Acepta `R4` | — (en `resistencia`; incidencia en `intemperismo` si aplica) | — (en `resistencia`) | Sí (si `intemp=-1`) |
| `TC.resistencia.032` | `R0` con `RQD%>80%` (`1.21 / 1.50`) dispara regla externa de `rqd_m` | `R0` | `BRes`; `rqd_m=1.21, small_frag_m=0.29, intemp=-1` | Acepta | `rqd_m.COD.7` · ADVERTENCIA (externa) | `rqd_m.COD.8` · ADVERTENCIA (externa) | Sí |
| `TC.resistencia.033` | `R3` con `rec_m=0` dispara `rec_m.COD.21/.22` externa | `R3` | `BRes`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, intemp=-1, tipo_est1=-1` | Acepta | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.21` · ALERTA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.22` · ALERTA (externas) | **No** (por `rec_m`) |
| `TC.resistencia.034` | `R5` con `RQD%<20%` (`0.15 / 1.50`) dispara `rqd_m.COD.15/.16` externa | `R5` | `BRes`; `rqd_m=0.15, small_frag_m=1.35, intemp=-1` (`RQD%=10%`) | Acepta | `rqd_m.COD.15` · ADVERTENCIA (externa) | `rqd_m.COD.16` · ADVERTENCIA (externa) | Sí |
| `TC.resistencia.035` | `R5` en `OVD` dispara `lito1.COD.5/.6` externa | `R5` | `BRes`; `OVD/OVD/OVD, rqd_m=-1, small_frag_m=-1, frac_nat=-1, intemp=-1, tipo_est1=-1` | Acepta | `lito1.COD.5` · ADVERTENCIA (externa) | `lito1.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.resistencia.036` | Selector UI muestra solo `R0–R6` y `-1` (solo UI) | `(abrir lista)` | `BRes` | Lista únicamente `R0, R1, R2, R3, R4, R5, R6` y `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.resistencia.037` | Importar Excel con código inválido (`R7`) conserva el valor original (solo UI) | `R7` | `BRes` (Excel) | Conserva `R7` visible con error (no cambia a `-1`) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.resistencia.038` | Importar Excel con número suelto (`3`) no lo convierte a `R3` ni `-1` en silencio (solo UI) | `3` | `BRes` (Excel) | Conserva `3` visible con error (prohibido convertir en silencio) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.resistencia.039` | Importar Excel con minúsculas (`r4`) muestra `R4` sin error (solo UI) | `r4` | `BRes` (Excel) | Muestra `R4` válido sin alerta | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
### Reglas comunes de tipo de estructura (`tipo_est1` y `tipo_est2`)

- **Catálogo oficial:** los únicos valores permitidos en `tipo_est1` y `tipo_est2` son `{JN, RF, F-10, F+10, SZ, BED, VN, CON, SE, DQ, -1}` (`-1` = SIN INFORMACIÓN; `SE` = Sin Estructuras, prohibido en `tipo_est2`). `F-10` y `F+10` indican categorías de espesor de falla, no cantidad de fracturas.
- **Lectura y normalización:** antes de validar, recortar espacios externos y pasar a mayúsculas (sin alerta); los espacios internos (ej. `"F +10"`) no se eliminan y fallan validación. Al importar Excel, convertir `'J'` a `'JN'` antes de validar; en captura manual y en QAQC directo solo vale `'JN'`.
- **Obligatoriedad:** ambos campos son obligatorios y no admiten celda vacía ni solo espacios (`VACIO`), incluso si `rec_m=0` o `lito1∈{OVD, QT}`. En `tipo_est1`, `-1` no advierte cuando `rec_m=0` o `lito1∈{OVD, QT}`.
- **Dependencias cruzadas:** cuando una regla dependa de otro campo y este falte o sea inválido (salvo cuando la regla evalúa `-1`), resulta `INDETERMINADO`. Al comparar `tipo_est1` y `tipo_est2` no se distinguen mayúsculas ni espacios externos.

---
## 16. `tipo_est1` — Tipo de Estructura Principal

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.TipoEstructura1ID`
- **Tipo:** `INT` (FK a `dbo.TiposEstructura`; código texto en catálogo) · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí

### 16.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `tipo_est1.OBL.1` / `tipo_est1.OBL.2` | Est. 1 vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `tipo_est1` |
| `tipo_est1.LIM.1` | UI Est. 1: lista cerrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{JN, RF, F-10, F+10, SZ, BED, VN, CON, SE, DQ, -1}`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva cualquier otro valor sin sustituirlo por `-1`. | UI | — | — |
| `tipo_est1.TRN.1` | UI Est. 1: autocompletar conteos en SE | **Cuando:** selecciona `SE` en `tipo_est1`<br>**Entonces:** cambia a `0` cada conteo `{frac_nat, frac_buz30, frac_buz60, frac_buz90}` que valga `-1`, sin tocar valores `≥ 0` ni ocultar `tipo_est2`. | UI | — | — |
| `tipo_est1.TRN.2` | UI Est. 1: convertir J a JN en Excel | **Cuando:** importa `'J'` desde Excel (sin distinguir mayúsculas ni espacios)<br>**Entonces:** convierte `'J'` a `'JN'`; nunca convierte `'J'` ni inválidos en `-1`. | UI | — | — |
| `tipo_est1.COD.1` / `tipo_est1.COD.2` | Est. 1 fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{JN, RF, F-10, F+10, SZ, BED, VN, CON, SE, DQ, -1}`. | Front / Back | `ALERTA` | `tipo_est1` |
| `tipo_est1.COD.3` / `tipo_est1.COD.4` | Est. 1 sin dato (-1) en roca | **Dado:** `0 < rec_m ≤ a - de ≤ 1.60` y `lito1 ∉ {OVD, QT}` válidos<br>**Cuando:** `tipo_est1 = -1` y ningún conteo `{frac_nat, frac_buz30, frac_buz60, frac_buz90}` es `> 0`<br>**Entonces:** advierte en `tipo_est1`.<br>*Faltante o falla en `de`, `a`, `rec_m` o `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `tipo_est1` |
| `tipo_est1.COD.5` / `tipo_est1.CRU.1` | Est. 1 sin dato (-1) con fracturas > 0 | **Dado:** algún conteo en `{frac_nat, frac_buz30, frac_buz60, frac_buz90}` entero válido `> 0`<br>**Cuando:** `tipo_est1 = -1`<br>**Entonces:** emite alerta en `tipo_est1`. | Front / Back | `ALERTA` | `tipo_est1` |
| `tipo_est1.COD.6` / `tipo_est1.CRU.2` | Est. 1 = SE con fracturas > 0 | **Dado:** algún conteo en `{frac_nat, frac_buz30, frac_buz60, frac_buz90}` entero válido `> 0`<br>**Cuando:** `tipo_est1 = SE`<br>**Entonces:** emite alerta en `tipo_est1`. | Front / Back | `ALERTA` | `tipo_est1` |
| `tipo_est1.COD.7` / `tipo_est1.COD.8` | Frac. Nat. = -1 en Est. 1 = SE | **Dado:** `0 < rec_m ≤ a - de ≤ 1.60` válidos y `tipo_est1 = SE`<br>**Cuando:** `frac_nat = -1`<br>**Entonces:** advierte en `frac_nat` sin convertir `-1` a `0`.<br>*Faltante o falla en `de`, `a` o `rec_m` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `frac_nat` |
| `tipo_est1.COD.9` / `tipo_est1.CRU.3` | Est. 1 = SE sin recuperación | **Dado:** `0 < a - de ≤ 1.60` y `rec_m = 0` válidos<br>**Cuando:** `tipo_est1 = SE`<br>**Entonces:** advierte en `tipo_est1`.<br>*Faltante o falla en `de`, `a` o `rec_m` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `tipo_est1` |
| `tipo_est1.COD.10` / `tipo_est1.CRU.4` | Est. 1 = SE con LRF > 0 | **Dado:** `0 < lrf_m ≤ a - de ≤ 1.60` válido<br>**Cuando:** `tipo_est1 = SE`<br>**Entonces:** advierte en `lrf_m`.<br>*Faltante o falla en `de`, `a` o `lrf_m` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lrf_m` |
| `tipo_est1.COD.11` / `tipo_est1.CRU.5` | Est. 1 = SE con abertura > 0 | **Dado:** `tipo_est1 = SE` y `abertura` numérica válida<br>**Cuando:** `abertura > 0`<br>**Entonces:** advierte en `abertura`.<br>*Si `abertura` no es numérica o es negativa `≠ -1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |
| `tipo_est1.COD.12` / `tipo_est1.CRU.6` | Est. 1 = SE con espesor > 0 | **Dado:** `tipo_est1 = SE` y `espesor` numérico válido<br>**Cuando:** `espesor > 0`<br>**Entonces:** advierte en `espesor`.<br>*Si `espesor` no es numérica o es negativa `≠ -1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `espesor` |
| `tipo_est1.COD.13` / `tipo_est1.CRU.7` | Falla F+10 con LRF = 0 | **Dado:** `0 < rec_m ≤ a - de ≤ 1.60` y `lrf_m = 0` válidos<br>**Cuando:** `tipo_est1 = F+10` o `tipo_est2 = F+10`<br>**Entonces:** advierte en `lrf_m`.<br>*Faltante o falla en `de`, `a`, `rec_m` o `lrf_m` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `lrf_m` |
| `tipo_est1.COD.14` / `tipo_est1.CRU.8` | Est. 1 = RF sin LRF ni fracturas | **Dado:** `0 < rec_m ≤ a - de ≤ 1.60`, `lrf_m = 0` y `frac_nat = 0` válidos<br>**Cuando:** `tipo_est1 = RF`<br>**Entonces:** advierte en `tipo_est1`.<br>*Faltante, `-1` o falla en `de`, `a`, `rec_m`, `lrf_m` o `frac_nat` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `tipo_est1` |

**Reglas externas relacionadas:** `rec_m.COD.33/.34` (`ADVERTENCIA` en `tipo_est1/2` si `rec_m=0` con `{F-10, JN, BED, VN, CON, DQ}`), `lito1.COD.5/.6` (`ADVERTENCIA` en `lito1` si `lito1∈{OVD, QT}` con `{VN, BED, SZ}`) y `lito3.COD.5/.6` (`ADVERTENCIA` en `tipo_est1/2` si `Grupo Geológico=INTRUSIVOS` con `BED`).

### 16.2. Casos de prueba

**Contexto base `BE1`:** `Ferrobamba`, fila 1 (`de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0.00, small_frag_m=0.75, frf=0, frac_nat=3, frac_buz30=1, frac_buz60=1, frac_buz90=1`), `abertura=0.00, espesor=0.00`, `lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `resistencia=R3`, `intemperismo=MWM`, `tipo_est2=-1`. Cada caso modifica solo lo indicado.

| ID | Caso | `tipo_est1` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.tipo_est1.001` | Campo obligatorio vacío | `(vacío)` | `BE1` | Queda vacío | `tipo_est1.OBL.1` · VACIO | `tipo_est1.OBL.2` · VACIO | **No** |
| `TC.tipo_est1.002` | Solo espacios equivale a vacío | `"   "` | `BE1` (Excel) | Queda vacío | `tipo_est1.OBL.1` · VACIO | `tipo_est1.OBL.2` · VACIO | **No** |
| `TC.tipo_est1.003` | Campo vacío no se exime con `rec_m=0` | `(vacío)` | `BE1`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, intemp=-1` | Queda vacío | `tipo_est1.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `tipo_est1.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.tipo_est1.004` | Campo vacío no se exime en cobertura `OVD` | `(vacío)` | `BE1`; `OVD/OVD/OVD, rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, intemp=RS` | Queda vacío | `tipo_est1.OBL.1` · VACIO | `tipo_est1.OBL.2` · VACIO | **No** |
| `TC.tipo_est1.005` | Códigos oficiales en roca firme (`JN`, `VN`, `SZ`, `CON`) | `JN` | `BE1` (aplica igual a `VN`, `SZ` y `CON`) | Acepta `JN` | — | — | Sí |
| `TC.tipo_est1.006` | Falla menor `F-10` con `lrf_m=0` sin alerta | `F-10` | `BE1` (`lrf_m=0.00`) | Acepta `F-10` | — | — | Sí |
| `TC.tipo_est1.007` | Dique `DQ`, minúsculas y espacios externos normalizados | `" dq "` | `BE1` (Excel; aplica igual a `Dq`, `" jn "`, `rf` con `lrf_m=0.20, small_frag_m=0.55, frf=5`) | Muestra `DQ` | — | — | Sí |
| `TC.tipo_est1.008` | Falla mayor `F+10` con `lrf_m` positivo (`0.20`) | `F+10` | `BE1`; `lrf_m=0.20, small_frag_m=0.55, frf=5` | Acepta `F+10` | — | — | Sí |
| `TC.tipo_est1.009` | Roca fracturada `RF` con `lrf_m` o fracturas positivas | `RF` | `BE1`; `lrf_m=0.20, small_frag_m=0.55, frf=5` (igual con `lrf_m=0.00, frac_nat=3`) | Acepta `RF` | — | — | Sí |
| `TC.tipo_est1.010` | Estratificación `BED` en sedimentarias, metamórficas, endoskarn o brechas | `BED` | `BE1`; `LMT/MBL/LMT_M` (aplica igual a `LMT/LMT/LMT`, `SHL/HFL/-`, `MZB/EPG/-`) | Acepta `BED` | — | — | Sí |
| `TC.tipo_est1.011` | Estratificación `BED` en `INTRUSIVOS` advierte por `lito3.COD.5/.6` | `BED` | `BE1` (`MZB/MZB/MZB_EQ`) | Acepta `BED` | `lito3.COD.5` · ADVERTENCIA (externa en `tipo_est1`) | `lito3.COD.6` · ADVERTENCIA (externa en `tipo_est1`) | Sí |
| `TC.tipo_est1.012` | Código `F` fuera de catálogo rechazado | `F` | `BE1` (Excel) | Conserva `F` literal | `tipo_est1.COD.1` · ALERTA | `tipo_est1.COD.2` · ALERTA | **No** |
| `TC.tipo_est1.013` | Código `FBX` fuera de catálogo rechazado | `FBX` | `BE1` (Excel) | Conserva `FBX` literal | `tipo_est1.COD.1` · ALERTA | `tipo_est1.COD.2` · ALERTA | **No** |
| `TC.tipo_est1.014` | Código `J` rechazado en evaluación directa | `J` | `BE1` (envío directo sin importación Excel) | Conserva `J` literal | `tipo_est1.COD.1` · ALERTA | `tipo_est1.COD.2` · ALERTA | **No** |
| `TC.tipo_est1.015` | Espacios internos y texto libre rechazados (`"F +10"`, `"Varios"`) | `"F +10"` | `BE1` (Excel; aplica igual a `"F -10"` y `"Varios"`) | Conserva literal | `tipo_est1.COD.1` · ALERTA | `tipo_est1.COD.2` · ALERTA | **No** |
| `TC.tipo_est1.016` | Marcador `-1` permitido sin advertencia con `rec_m=0` | `-1` | `BE1`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, intemp=-1` | Acepta `-1` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.tipo_est1.017` | Marcador `-1` permitido sin advertencia en cobertura `OVD` o `QT` | `-1` | `BE1`; `OVD/OVD/OVD` (`Ferrobamba`) o `QT/QT/-` (tres proyectos), `rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, intemp=RS` | Acepta `-1` | — | — | Sí |
| `TC.tipo_est1.018` | Marcador `-1` en roca firme recuperada con `frac_nat=-1` (`COD.3/.4`) | `-1` | `BE1`; `frac_nat=-1, frac_buz=(-1,-1,-1)` | Acepta `-1` | `tipo_est1.COD.3` · ADVERTENCIA | `tipo_est1.COD.4` · ADVERTENCIA | Sí |
| `TC.tipo_est1.019` | Marcador `-1` en roca firme recuperada con `frac_nat=0` (`COD.3/.4`) | `-1` | `BE1`; `frac_nat=0, frac_buz=(0,0,0)` | Acepta `-1` | `tipo_est1.COD.3` · ADVERTENCIA | `tipo_est1.COD.4` · ADVERTENCIA | Sí |
| `TC.tipo_est1.020` | Marcador `-1` con `frac_nat>0` dispara `ALERTA` y suprime `COD.3/.4` | `-1` | `BE1` (`rec_m=1.50, lito1=MZB, frac_nat=3, frac_buz=(1,1,1)`) | Acepta `-1` | `tipo_est1.COD.5` · ALERTA | `tipo_est1.CRU.1` · ALERTA | **No** |
| `TC.tipo_est1.021` | Marcador `-1` con buzamiento positivo y `rec_m=-1` (`COD.5/CRU.1`) | `-1` | `BE1`; `rec_m=-1, rqd_m=-1, frac_nat=-1, frac_buz=(1,-1,-1)` | Acepta `-1` | `tipo_est1.COD.5` · ALERTA<br>`frac_nat.COD.5` · ALERTA (externa) | `tipo_est1.CRU.1` · ALERTA<br>`frac_nat.COD.6` · ALERTA (externa) | **No** |
| `TC.tipo_est1.022` | Marcador `-1` con `frac_nat>0` en `OVD` también bloquea (`COD.5/CRU.1`) | `-1` | `BE1`; `OVD/OVD/OVD, rqd_m=-1, small_frag_m=-1, res=-1, intemp=RS, frac_nat=2, frac_buz=(2,0,0)` | Acepta `-1` | `tipo_est1.COD.5` · ALERTA | `tipo_est1.CRU.1` · ALERTA | **No** |
| `TC.tipo_est1.023` | `COD.3/.4` queda `INDETERMINADO` si falta `rec_m` | `-1` | `BE1`; `rec_m=-1, rqd_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1)` (igual si `lito1=(vacío)` o inválido) | Acepta `-1` | — | — | Sí |
| `TC.tipo_est1.024` | `SE` válido con recuperación positiva y demás indicadores en cero | `SE` | `BE1`; `frac_nat=0, frac_buz=(0,0,0), lrf_m=0.00, abertura=0.00, espesor=0.00` | Acepta `SE` | — | — | Sí |
| `TC.tipo_est1.025` | `SE` con `frac_nat>0` dispara `ALERTA` | `SE` | `BE1` (`frac_nat=3, frac_buz=(1,1,1)`) | Acepta `SE` | `tipo_est1.COD.6` · ALERTA | `tipo_est1.CRU.2` · ALERTA | **No** |
| `TC.tipo_est1.026` | `SE` con `frac_nat=0` pero buzamiento positivo | `SE` | `BE1`; `frac_nat=0, frac_buz=(1,0,0)` | Acepta `SE` | `tipo_est1.COD.6` · ALERTA<br>`frac_nat.COD.4` · ALERTA (externa) | `tipo_est1.CRU.2` · ALERTA<br>`frac_nat.CRU.1` · ALERTA (externa) | **No** |
| `TC.tipo_est1.027` | `SE` con `frac_nat=-1` y buzamiento positivo (`rec_m=-1`) | `SE` | `BE1`; `rec_m=-1, rqd_m=-1, frac_nat=-1, frac_buz=(1,-1,-1)` | Acepta `SE` | `tipo_est1.COD.6` · ALERTA<br>`frac_nat.COD.5` · ALERTA (externa) | `tipo_est1.CRU.2` · ALERTA<br>`frac_nat.COD.6` · ALERTA (externa) | **No** |
| `TC.tipo_est1.028` | `SE` con recuperación positiva y `frac_nat=-1` advierte en `frac_nat` (`COD.7/.8`) | `SE` | `BE1`; `frac_nat=-1, frac_buz=(-1,-1,-1)` | Acepta `SE` | `tipo_est1.COD.7` · ADVERTENCIA (en `frac_nat`) | `tipo_est1.COD.8` · ADVERTENCIA (en `frac_nat`) | Sí |
| `TC.tipo_est1.029` | `SE` con `rec_m=0` advierte y suprime `COD.7/.8` (`COD.9/CRU.3`) | `SE` | `BE1`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, intemp=-1` (igual si `frac_nat=0`) | Acepta `SE` | `tipo_est1.COD.9` · ADVERTENCIA<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `tipo_est1.CRU.3` · ADVERTENCIA<br>`rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.tipo_est1.030` | `SE` con recuperación mínima positiva `0.10` no dispara `COD.9/CRU.3` | `SE` | `BE1`; `rec_m=0.10, rqd_m=0.10, lrf_m=0.00, small_frag_m=0.00, frac_nat=0, frac_buz=(0,0,0)` | Acepta `SE` | — | — | Sí |
| `TC.tipo_est1.031` | `SE` con `lrf_m` positivo (`0.20`) advierte en `lrf_m` (`COD.10/CRU.4`) | `SE` | `BE1`; `frac_nat=0, frac_buz=(0,0,0), lrf_m=0.20, small_frag_m=0.55, frf=5` | Acepta `SE` | `tipo_est1.COD.10` · ADVERTENCIA (en `lrf_m`) | `tipo_est1.CRU.4` · ADVERTENCIA (en `lrf_m`) | Sí |
| `TC.tipo_est1.032` | `SE` con `lrf_m=-1` no dispara `COD.10/CRU.4` | `SE` | `BE1`; `frac_nat=0, frac_buz=(0,0,0), lrf_m=-1, frf=-1` | Acepta `SE` | — | — | Sí |
| `TC.tipo_est1.033` | `SE` con `abertura` positiva (`0.01`) advierte en `abertura` (`COD.11/CRU.5`) | `SE` | `BE1`; `frac_nat=0, frac_buz=(0,0,0), abertura=0.01` | Acepta `SE` | `tipo_est1.COD.11` · ADVERTENCIA (en `abertura`) | `tipo_est1.CRU.5` · ADVERTENCIA (en `abertura`) | Sí |
| `TC.tipo_est1.034` | `SE` con `abertura=-1` no dispara `COD.11/CRU.5` | `SE` | `BE1`; `frac_nat=0, frac_buz=(0,0,0), abertura=-1` | Acepta `SE` | — | — | Sí |
| `TC.tipo_est1.035` | `SE` con `espesor` positivo (`0.01`) advierte en `espesor` (`COD.12/CRU.6`) | `SE` | `BE1`; `frac_nat=0, frac_buz=(0,0,0), espesor=0.01` | Acepta `SE` | `tipo_est1.COD.12` · ADVERTENCIA (en `espesor`) | `tipo_est1.CRU.6` · ADVERTENCIA (en `espesor`) | Sí |
| `TC.tipo_est1.036` | `SE` con `espesor=-1` no dispara `COD.12/CRU.6` | `SE` | `BE1`; `frac_nat=0, frac_buz=(0,0,0), espesor=-1` | Acepta `SE` | — | — | Sí |
| `TC.tipo_est1.037` | `F+10` con recuperación y `lrf_m=0` advierte en `lrf_m` (`COD.13/CRU.7`) | `F+10` | `BE1` (`rec_m=1.50, lrf_m=0.00`) | Acepta `F+10` | `tipo_est1.COD.13` · ADVERTENCIA (en `lrf_m`) | `tipo_est1.CRU.7` · ADVERTENCIA (en `lrf_m`) | Sí |
| `TC.tipo_est1.038` | `F+10` con `lrf_m=-1` o `rec_m=0` no dispara `COD.13/CRU.7` | `F+10` | `BE1`; `lrf_m=-1, frf=-1` (tampoco con `rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, intemp=-1` en `LMT/LMT/LMT_M`) | Acepta `F+10` | — | — | Sí |
| `TC.tipo_est1.039` | `RF` con recuperación, `lrf_m=0` y `frac_nat=0` advierte (`COD.14/CRU.8`) | `RF` | `BE1`; `lrf_m=0.00, frac_nat=0, frac_buz=(0,0,0)` | Acepta `RF` | `tipo_est1.COD.14` · ADVERTENCIA | `tipo_est1.CRU.8` · ADVERTENCIA | Sí |
| `TC.tipo_est1.040` | `RF` con `lrf_m=0` y `frac_nat>0` no dispara `COD.14/CRU.8` | `RF` | `BE1` (`lrf_m=0.00, frac_nat=3`) | Acepta `RF` | — | — | Sí |
| `TC.tipo_est1.041` | `RF` con `lrf_m=-1` o `frac_nat=-1` deja `COD.14/CRU.8` en `INDETERMINADO` | `RF` | `BE1`; `lrf_m=0.00, frac_nat=-1, frac_buz=(-1,-1,-1)` (igual si `lrf_m=-1, frf=-1, frac_nat=0`) | Acepta `RF` | — | — | Sí |
| `TC.tipo_est1.042` | Estructura específica con `rec_m=0` dispara `rec_m.COD.33/.34` externa | `JN` | `BE1`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, intemp=-1` | Acepta `JN` | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.33` · ADVERTENCIA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.34` · ADVERTENCIA (externas) | Sí |
| `TC.tipo_est1.043` | Estructura `VN` en `OVD` dispara `lito1.COD.5/.6` externa en `lito1` | `VN` | `BE1`; `OVD/OVD/OVD, rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, intemp=RS` | Acepta `VN` | `lito1.COD.5` · ADVERTENCIA (externa en `lito1`) | `lito1.COD.6` · ADVERTENCIA (externa en `lito1`) | Sí |
| `TC.tipo_est1.044` | Selector cerrado con los 10 códigos oficiales y `-1` (solo UI) | `(abrir lista)` | Captura manual en grilla `LGG` | Lista muestra `{JN, RF, F-10, F+10, SZ, BED, VN, CON, SE, DQ, -1}` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.tipo_est1.045` | Elegir `SE` autocompleta `-1 → 0` sin tocar conteos `≥0` ni ocultar `tipo_est2` (solo UI) | `SE` | Antes: `frac_nat=-1, frac_buz30=2, frac_buz60=-1, frac_buz90=0, tipo_est2=VN` | Pasa `frac_nat=0, frac_buz60=0`; conserva `frac_buz30=2`, `frac_buz90=0` y `tipo_est2=VN` visible | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.tipo_est1.046` | Importar Excel convierte `J` en `JN` y conserva valores inválidos (solo UI) | `" j "` / `F` | Importar Excel en grilla `LGG` | `" j "` pasa a `JN`; `F` se conserva literal sin volverse `-1` ni `JN` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 17. `tipo_est2` — Tipo de Estructura Secundaria

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.TipoEstructura2ID`
- **Tipo:** `INT` (FK a `dbo.TiposEstructura`; código texto en catálogo) · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí

### 17.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `tipo_est2.OBL.1` / `tipo_est2.OBL.2` | Est. 2 vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `tipo_est2` |
| `tipo_est2.LIM.1` | UI Est. 2: lista filtrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{JN, RF, F-10, F+10, SZ, BED, VN, CON, DQ, -1}`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva cualquier otro valor sin sustituirlo por `-1`. | UI | — | — |
| `tipo_est2.TRN.1` | UI Est. 2: convertir J a JN en Excel | **Cuando:** importa `'J'` desde Excel (sin distinguir mayúsculas ni espacios)<br>**Entonces:** convierte `'J'` a `'JN'`; nunca convierte `'J'` ni inválidos en `-1`. | UI | — | — |
| `tipo_est2.COD.1` / `tipo_est2.COD.2` | Est. 2 fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{JN, RF, F-10, F+10, SZ, BED, VN, CON, SE, DQ, -1}`. | Front / Back | `ALERTA` | `tipo_est2` |
| `tipo_est2.COD.3` / `tipo_est2.COD.4` | Est. 2 = SE no permitido | **Cuando:** `tipo_est2 = SE`<br>**Entonces:** emite alerta en `tipo_est2` (evalúa antes que cruces con `tipo_est1`). | Front / Back | `ALERTA` | `tipo_est2` |
| `tipo_est2.COD.5` / `tipo_est2.CRU.1` | Est. 2 con Est. 1 sin dato (-1) | **Dado:** `tipo_est1 = -1` válido<br>**Cuando:** `tipo_est2 ∈ {JN, RF, F-10, F+10, SZ, BED, VN, CON, DQ}`<br>**Entonces:** emite alerta en `tipo_est2`.<br>*Si `tipo_est1` falta o es inválido → `INDETERMINADO`.* | Front / Back | `ALERTA` | `tipo_est2` |
| `tipo_est2.COD.6` / `tipo_est2.CRU.2` | Est. 2 con Est. 1 = SE | **Dado:** `tipo_est1 = SE` válido<br>**Cuando:** `tipo_est2 ∈ {JN, RF, F-10, F+10, SZ, BED, VN, CON, DQ}`<br>**Entonces:** emite alerta en `tipo_est2`.<br>*Si `tipo_est1` falta o es inválido → `INDETERMINADO`.* | Front / Back | `ALERTA` | `tipo_est2` |
| `tipo_est2.COD.7` / `tipo_est2.CRU.3` | Est. 2 duplicada con Est. 1 | **Dado:** `tipo_est1` y `tipo_est2` ambos en `{JN, RF, F-10, F+10, SZ, BED, VN, CON, DQ}`<br>**Cuando:** `tipo_est1 = tipo_est2`<br>**Entonces:** emite alerta en `tipo_est2` (`(-1, -1)` es válido). | Front / Back | `ALERTA` | `tipo_est2` |
| `tipo_est2.COD.8` / `tipo_est2.CRU.4` | Est. 2 = RF sin LRF ni fracturas | **Dado:** `0 < rec_m ≤ a - de ≤ 1.60`, `lrf_m = 0` y `frac_nat = 0` válidos<br>**Cuando:** `tipo_est2 = RF`<br>**Entonces:** advierte en `tipo_est2`.<br>*Faltante, `-1` o falla en `de`, `a`, `rec_m`, `lrf_m` o `frac_nat` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `tipo_est2` |

**Reglas externas relacionadas:** `rec_m.COD.33/.34`, `lito1.COD.5/.6`, `lito3.COD.5/.6` y `tipo_est1.COD.13/CRU.7` (`tipo_est2=F+10` con `lrf_m=0` en `lrf_m`).

### 17.2. Casos de prueba

**Contexto base `BE2`:** igual que `BE1`, pero con `tipo_est1=JN` (`Ferrobamba`, fila 1: `de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0.00, small_frag_m=0.75, frf=0, frac_nat=3, frac_buz30=1, frac_buz60=1, frac_buz90=1`, `abertura=0.00, espesor=0.00`, `lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `resistencia=R3`, `intemperismo=MWM`). Cada caso modifica solo lo indicado.

| ID | Caso | `tipo_est2` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.tipo_est2.001` | Campo obligatorio vacío | `(vacío)` | `BE2` | Queda vacío | `tipo_est2.OBL.1` · VACIO | `tipo_est2.OBL.2` · VACIO | **No** |
| `TC.tipo_est2.002` | Solo espacios equivale a vacío | `"   "` | `BE2` (Excel) | Queda vacío | `tipo_est2.OBL.1` · VACIO | `tipo_est2.OBL.2` · VACIO | **No** |
| `TC.tipo_est2.003` | Campo vacío prohibido aun en `OVD` o `rec_m=0` | `(vacío)` | `BE2`; `OVD/OVD/OVD, rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, intemp=RS, tipo_est1=-1` | Queda vacío | `tipo_est2.OBL.1` · VACIO | `tipo_est2.OBL.2` · VACIO | **No** |
| `TC.tipo_est2.004` | Marcador `-1` aceptado como ausencia de estructura secundaria | `-1` | `BE2` (`tipo_est1=JN`) | Acepta `-1` | — | — | Sí |
| `TC.tipo_est2.005` | Par `(-1, -1)` permitido sin advertencia en `OVD` o `rec_m=0` | `-1` | `BE2`; `OVD/OVD/OVD, rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, intemp=RS, tipo_est1=-1` (igual si `rec_m=0` y `frac_nat=0`) | Acepta `-1` | — | — | Sí |
| `TC.tipo_est2.006` | Estructuras secundarias oficiales distintas de `tipo_est1` | `VN` | `BE2` (`tipo_est1=JN`; aplica igual a `F-10`, `SZ` y `CON`) | Acepta `VN` | — | — | Sí |
| `TC.tipo_est2.007` | Normalización de `DQ`, minúsculas y espacios externos | `" dq "` | `BE2` (Excel; aplica igual a `rf` con `lrf_m=0.20, small_frag_m=0.55, frf=5`) | Muestra `DQ` | — | — | Sí |
| `TC.tipo_est2.008` | `BED` secundario válido en sedimentarias | `BED` | `BE2`; `LMT/MBL/LMT_M` (en `MZB/MZB/MZB_EQ` emite además `lito3.COD.5/.6` · ADVERTENCIA externa en `tipo_est2`) | Acepta `BED` | — | — | Sí |
| `TC.tipo_est2.009` | Código fuera de catálogo rechazado (`COD.1/.2`) | `FBX` | `BE2` (Excel; aplica igual a `F`, `J` sin importación y `"VN 1"`) | Conserva literal | `tipo_est2.COD.1` · ALERTA | `tipo_est2.COD.2` · ALERTA | **No** |
| `TC.tipo_est2.010` | `SE` prohibida en `tipo_est2` con `tipo_est1` de roca | `SE` | `BE2` (`tipo_est1=JN`) | Conserva `SE` en Excel | `tipo_est2.COD.3` · ALERTA | `tipo_est2.COD.4` · ALERTA | **No** |
| `TC.tipo_est2.011` | `SE` en `tipo_est2` con `tipo_est1=SE` o `-1` aplica solo `COD.3/.4` | `SE` | `BE2`; `tipo_est1=SE, frac_nat=0, frac_buz=(0,0,0)` (igual con `tipo_est1=-1` en `OVD`) | Conserva `SE` en Excel | `tipo_est2.COD.3` · ALERTA | `tipo_est2.COD.4` · ALERTA | **No** |
| `TC.tipo_est2.012` | Estructura secundaria válida con `tipo_est1=-1` (`COD.5/CRU.1`) | `CON` | `BE2`; `OVD/OVD/OVD, rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, intemp=RS, tipo_est1=-1` | Acepta `CON` | `tipo_est2.COD.5` · ALERTA | `tipo_est2.CRU.1` · ALERTA | **No** |
| `TC.tipo_est2.013` | Estructura secundaria válida con `tipo_est1=SE` (`COD.6/CRU.2`) | `JN` | `BE2`; `tipo_est1=SE, frac_nat=0, frac_buz=(0,0,0)` (aplica igual a `RF`, `F-10`, `F+10`, `SZ`, `BED`, `VN`, `CON`, `DQ`) | Acepta `JN` | `tipo_est2.COD.6` · ALERTA | `tipo_est2.CRU.2` · ALERTA | **No** |
| `TC.tipo_est2.014` | Estructuras duplicadas `tipo_est1 = tipo_est2` (`COD.7/CRU.3`) | `JN` | `BE2` (`tipo_est1=JN`) | Acepta `JN` | `tipo_est2.COD.7` · ALERTA | `tipo_est2.CRU.3` · ALERTA | **No** |
| `TC.tipo_est2.015` | Duplicado normalizado (`"rf "` con `tipo_est1=RF`) también alerta | `"rf "` | `BE2`; `tipo_est1=RF, lrf_m=0.20, small_frag_m=0.55, frf=5` | Muestra `RF` | `tipo_est2.COD.7` · ALERTA | `tipo_est2.CRU.3` · ALERTA | **No** |
| `TC.tipo_est2.016` | `tipo_est1` vacío o inválido deja `CRU.1/.2/.3` en `INDETERMINADO` | `JN` | `BE2`; `tipo_est1=(vacío)` (o `tipo_est1=FBX`) | Acepta `JN` | — (en `tipo_est2`; `tipo_est1` falla aparte) | — (en `tipo_est2`; `tipo_est1` falla aparte) | **No** (por `tipo_est1`) |
| `TC.tipo_est2.017` | `F+10` secundario con recuperación y `lrf_m=0` dispara `tipo_est1.COD.13/CRU.7` | `F+10` | `BE2` (`tipo_est1=JN, rec_m=1.50, lrf_m=0.00`) | Acepta `F+10` | `tipo_est1.COD.13` · ADVERTENCIA (externa en `lrf_m`) | `tipo_est1.CRU.7` · ADVERTENCIA (externa en `lrf_m`) | Sí |
| `TC.tipo_est2.018` | `F+10` en ambos campos dispara `COD.7/CRU.3` y advertencia en `lrf_m` | `F+10` | `BE2`; `tipo_est1=F+10` (`rec_m=1.50, lrf_m=0.00`) | Acepta `F+10` | `tipo_est2.COD.7` · ALERTA<br>`tipo_est1.COD.13` · ADVERTENCIA (externa en `lrf_m`) | `tipo_est2.CRU.3` · ALERTA<br>`tipo_est1.CRU.7` · ADVERTENCIA (externa en `lrf_m`) | **No** |
| `TC.tipo_est2.019` | `RF` secundario con `rec_m>0`, `lrf_m=0` y `frac_nat=0` (`COD.8/CRU.4`) | `RF` | `BE2`; `frac_nat=0, frac_buz=(0,0,0), lrf_m=0.00` (`tipo_est1=JN`) | Acepta `RF` | `tipo_est2.COD.8` · ADVERTENCIA | `tipo_est2.CRU.4` · ADVERTENCIA | Sí |
| `TC.tipo_est2.020` | `RF` secundario con `frac_nat>0` o `frac_nat=-1` no dispara `COD.8/CRU.4` | `RF` | `BE2` (`frac_nat=3, lrf_m=0.00`; igual con `frac_nat=-1, frac_buz=(-1,-1,-1)`) | Acepta `RF` | — | — | Sí |
| `TC.tipo_est2.021` | Estructura secundaria específica con `rec_m=0` dispara `rec_m.COD.33/.34` | `JN` | `BE2`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, intemp=-1, tipo_est1=F+10` | Acepta `JN` | `rec_m.COD.5` · ADVERTENCIA<br>`rec_m.COD.33` · ADVERTENCIA (externas) | `rec_m.COD.6` · ADVERTENCIA<br>`rec_m.COD.34` · ADVERTENCIA (externas) | Sí |
| `TC.tipo_est2.022` | Selector secundario con los 9 códigos admitidos más `-1` (solo UI) | `(abrir lista)` | Captura manual en grilla `LGG` | Lista muestra `{JN, RF, F-10, F+10, SZ, BED, VN, CON, DQ, -1}` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.tipo_est2.023` | Importar Excel convierte `J` en `JN` y conserva `SE` e inválidos (solo UI) | `"J"` / `SE` | Importar Excel en grilla `LGG` | `"J"` pasa a `JN`; `SE` se conserva literal para revisión QAQC | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 18. `intemperismo` — Grado de Meteorización / Intemperismo ISRM

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.GradoIntemperismo`
- **Tipo:** `VARCHAR(50)` · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Valores permitidos:** `{UWF, SWD, MWM, HWA, CWC, RS, -1}` (`UWF`: Fresca/Inalterada; `SWD`: Débilmente meteorizada; `MWM`: Moderadamente meteorizada; `HWA`: Altamente meteorizada; `CWC`: Completamente meteorizada; `RS`: Suelo residual; `-1`: sin información; antes de validar, recortar espacios externos y pasar a mayúsculas, sin alerta). En pantalla distinguir celda vacía de `-1`.

### 18.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `intemperismo.OBL.1` / `intemperismo.OBL.2` | Intemperismo vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `intemperismo` |
| `intemperismo.LIM.1` | UI Intemperismo: lista cerrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{UWF, SWD, MWM, HWA, CWC, RS, -1}` y distingue vacío de `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin cambiarlo por otro código ni por `-1`. | UI | — | — |
| `intemperismo.COD.1` / `intemperismo.COD.2` | Intemperismo fuera de catálogo ISRM | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{UWF, SWD, MWM, HWA, CWC, RS, -1}`. | Front / Back | `ALERTA` | `intemperismo` |
| `intemperismo.COD.3` / `intemperismo.COD.4` | Intemperismo sin dato (-1) en roca | **Dado:** `rec_m > 0` y `lito1 ∉ {OVD, QT}` válidos<br>**Cuando:** `intemperismo = -1`<br>**Entonces:** advierte en `intemperismo`.<br>*Faltante o falla en `rec_m` o `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `intemperismo` |
| `intemperismo.COD.5` / `intemperismo.CRU.1` | Suelo residual RS con RQD positivo ≤ 80% | **Dado:** `0 < rec_m ≤ a - de ≤ 1.60`, `0.10 ≤ rqd_m ≤ rec_m`, `RQD% ≤ 80` y `lito1 ∉ {OVD, QT}` válidos<br>**Cuando:** `intemperismo = RS`<br>**Entonces:** advierte en `intemperismo`.<br>*Faltante o falla en `de`, `a`, `rec_m`, `rqd_m` o `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `intemperismo` |
| `intemperismo.COD.6` / `intemperismo.CRU.2` | Intemperismo CWC/RS con Est. 1 = SE | **Dado:** `0 < rec_m ≤ a - de ≤ 1.60` válido y `tipo_est1 = SE`<br>**Cuando:** `intemperismo ∈ {CWC, RS}`<br>**Entonces:** advierte en `intemperismo`.<br>*Faltante o falla en `de`, `a`, `rec_m` o `tipo_est1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `intemperismo` |

**Reglas externas relacionadas:** `resistencia.COD.5/.6` (`ALERTA` en `resistencia`: `R0+UWF` y `R2–R6+RS`) y `resistencia.CRU.1` / `resistencia.COD.7` (`ADVERTENCIA` en `intemperismo` según la tabla de compatibilidad de `§15`; `INDETERMINADO` si alguno es vacío, `-1` o inválido); `rec_m.COD.37/.38` (`ALERTA` en `intemperismo` si `rec_m=0` con `{SWD, UWF}`); `rqd_m.COD.11/.12` (`ADVERTENCIA` en `intemperismo` si `RQD%>80` con `CWC`), `rqd_m.COD.13/.14` (`ALERTA` en `intemperismo` si `RQD%>80` con `RS`), `rqd_m.COD.19/.20` (`ADVERTENCIA` en `intemperismo` si `rec_m>0` y `RQD%<20` con `SWD`), `rqd_m.COD.21/.22` (`ALERTA` en `intemperismo` si `rec_m>0` y `RQD%<20` con `UWF`); `lito1.COD.5/.6` (`ADVERTENCIA` en `lito1` si `lito1∈{OVD, QT}` con `intemperismo=UWF`); y `relleno1.COD.5/CRU.1` (`ADVERTENCIA` en `relleno1` si `{CWC, RS}` con `relleno1=cwf` en `§19`).

### 18.2. Casos de prueba

**Contexto base `BInt`:** `Ferrobamba`, fila 1 (`de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0.00, small_frag_m=0.75, frf=0, frac_nat=3, frac_buz30=1, frac_buz60=1, frac_buz90=1`), `lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN, tipo_est2=-1`, `abertura=1.00, rugosidad=4, jrc10=10, relleno1=ca, relleno2=-1, espesor=0.50, agua_obs=CDC`. Cada caso modifica solo lo indicado.

| ID | Caso | `intemperismo` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.intemperismo.001` | Campo obligatorio vacío en fila 1 | `(vacío)` | `BInt` | Queda vacío | `intemperismo.OBL.1` · VACIO | `intemperismo.OBL.2` · VACIO | **No** |
| `TC.intemperismo.002` | Solo espacios equivale a vacío | `"   "` | `BInt` (Excel) | Queda vacío tras recortar | `intemperismo.OBL.1` · VACIO | `intemperismo.OBL.2` · VACIO | **No** |
| `TC.intemperismo.003` | Campo vacío con `rec_m=0` en roca | `(vacío)` | `BInt`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1` | Queda vacío | `intemperismo.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `intemperismo.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.intemperismo.004` | Campo vacío en cobertura `OVD` o `QT` también bloquea | `(vacío)` | `BInt`; `OVD/OVD/OVD` (`Ferrobamba`) o `QT/QT/-` (tres proyectos), `rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, tipo_est1=-1` | Queda vacío | `intemperismo.OBL.1` · VACIO | `intemperismo.OBL.2` · VACIO | **No** |
| `TC.intemperismo.005` | Códigos frescos y medios válidos (`UWF`, `SWD`, `MWM`) | `MWM` | `BInt` (aplica igual a `UWF` y `SWD`, y a `R4`, `R5+UWF/SWD`, `R6+UWF`) | Acepta | — | — | Sí |
| `TC.intemperismo.006` | Meteorización alta `HWA` y completa `CWC` válidas con `R0`/`R1` | `HWA` | `BInt`; `res=R0, rqd_m=0.00, lrf_m=1.50, small_frag_m=0.00, frf=31, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF` (aplica igual a `CWC` con `R0`/`R1` y a `HWA` con `R1`/`R2` y `rqd_m=0.75`) | Acepta | — | — | Sí |
| `TC.intemperismo.007` | Suelo residual `RS` válido con `R0`, `rqd_m=0` y sin `SE` | `RS` | `BInt`; `res=R0, rqd_m=0.00, lrf_m=1.50, small_frag_m=0.00, frf=31, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF` | Acepta `RS` | — | — | Sí |
| `TC.intemperismo.008` | Minúsculas y espacios externos normalizados (`" swd "`) | `" swd "` | `BInt` (Excel; aplica igual a `"Uwf "` y `"rs"` con `R0, rqd_m=0, lrf_m=1.50, small_frag_m=0, frf=31, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF`) | Muestra `SWD` | — | — | Sí |
| `TC.intemperismo.009` | Escala `W1..W5` o texto libre (`W1`, `W5`, `DESCOMPUESTA`) | `W1` | `BInt` (Excel; aplica igual a `W5` y `DESCOMPUESTA`) | Conserva literal | `intemperismo.COD.1` · ALERTA | `intemperismo.COD.2` · ALERTA | **No** |
| `TC.intemperismo.010` | Número suelto (`1..6`, `0`) o abreviatura corta (`f`, `d`) | `3` | `BInt` (Excel; aplica igual a `0`, `1` y `f`) | Conserva literal | `intemperismo.COD.1` · ALERTA | `intemperismo.COD.2` · ALERTA | **No** |
| `TC.intemperismo.011` | Espacios internos (`"U WF"`), guion (`-`) o negativo (`-2`) | `"U WF"` | `BInt` (Excel; aplica igual a `"-"` y `"-2"`) | Conserva literal | `intemperismo.COD.1` · ALERTA | `intemperismo.COD.2` · ALERTA | **No** |
| `TC.intemperismo.012` | Código inválido suspende cruces con resistencia, RQD y recuperación | `W3` | `BInt` (Excel; `res=R6`, aunque sea `rec_m=0` o `RQD%>80`) | Conserva `W3` literal | `intemperismo.COD.1` · ALERTA | `intemperismo.COD.2` · ALERTA | **No** |
| `TC.intemperismo.013` | Marcador `-1` permitido sin advertencia en cobertura `OVD` o `QT` | `-1` | `BInt`; `OVD/OVD/OVD` (`Ferrobamba`) o `QT/QT/-` (tres proyectos), `rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, tipo_est1=-1` | Acepta `-1` | — | — | Sí |
| `TC.intemperismo.014` | Marcador `-1` permitido sin advertencia cuando `rec_m=0` en roca | `-1` | `BInt`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1` | Acepta `-1` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.intemperismo.015` | Marcador `-1` en roca recuperada (`rec_m=1.50`) dispara `COD.3/.4` | `-1` | `BInt` (`res=R3`) | Acepta `-1` | `intemperismo.COD.3` · ADVERTENCIA | `intemperismo.COD.4` · ADVERTENCIA | Sí |
| `TC.intemperismo.016` | Marcador `-1` en límite mínimo `rec_m=0.01` en roca (`COD.3/.4`) | `-1` | `BInt`; `rec_m=0.01, rqd_m=0, lrf_m=0, small_frag_m=0.01, frac_nat=1, frac_buz=(1,0,0)` | Acepta `-1` | `intemperismo.COD.3` · ADVERTENCIA | `intemperismo.COD.4` · ADVERTENCIA | Sí |
| `TC.intemperismo.017` | `-1` con `rec_m` vacío o negativo deja `COD.3/.4` en `INDETERMINADO` | `-1` | `BInt`; `rec_m=(vacío)` (o `rec_m=-0.50`) | Acepta `-1` | — (en `intemperismo`; `rec_m` falla aparte) | — (en `intemperismo`; `rec_m` falla aparte) | **No** (por `rec_m`) |
| `TC.intemperismo.018` | `-1` con `lito1` vacío o inválido deja `COD.3/.4` en `INDETERMINADO` | `-1` | `BInt`; `lito1=(vacío)` (o `lito1=GD`) | Acepta `-1` | — (en `intemperismo`; `lito1` falla aparte) | — (en `intemperismo`; `lito1` falla aparte) | **No** (por `lito1`) |
| `TC.intemperismo.019` | `-1` suspende cruces de matriz `§15` (`res=R4` no advierte) | `-1` | `BInt`; `res=R4` (y en `OVD` con `R1` tampoco emite `COD.3/.4`) | Acepta `-1` | `intemperismo.COD.3` · ADVERTENCIA (en `OVD`: `—`) | `intemperismo.COD.4` · ADVERTENCIA (en `OVD`: `—`) | Sí |
| `TC.intemperismo.020` | `RS` en roca con `RQD=0.10 m` (`6.7%`) dispara `COD.5/CRU.1` | `RS` | `BInt`; `res=R0, rqd_m=0.10, lrf_m=1.40, small_frag_m=0.00, frf=29, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF` | Acepta `RS` | `intemperismo.COD.5` · ADVERTENCIA | `intemperismo.CRU.1` · ADVERTENCIA | Sí |
| `TC.intemperismo.021` | `RS` en roca en límite exacto `RQD%=80.0%` (`1.20/1.50`, `COD.5/CRU.1`) | `RS` | `BInt`; `res=R0, rqd_m=1.20, small_frag_m=0.30, tipo_est1=RF` | Acepta `RS` | `intemperismo.COD.5` · ADVERTENCIA | `intemperismo.CRU.1` · ADVERTENCIA | Sí |
| `TC.intemperismo.022` | `RS` en roca con `RQD%=80.7%` (`1.21/1.50 > 80%`) pasa a `rqd_m.COD.13/.14` sin duplicar `COD.5` | `RS` | `BInt`; `res=R0, rqd_m=1.21, small_frag_m=0.29, tipo_est1=RF` | Acepta `RS` | `rqd_m.COD.13` · ALERTA (externa)<br>`rqd_m.COD.7` · ADVERTENCIA (externa en `resistencia`) | `rqd_m.COD.14` · ALERTA (externa)<br>`rqd_m.COD.8` · ADVERTENCIA (externa en `resistencia`) | **No** |
| `TC.intemperismo.023` | `RS` con `RQD=0.30 m` en cobertura `OVD` o `QT` exento de `COD.5/CRU.1` | `RS` | `BInt`; `OVD/OVD/OVD` (o `QT/QT/-`), `res=R0, rqd_m=0.30, lrf_m=1.20, small_frag_m=0.00, frf=25, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF` | Acepta `RS` | — | — | Sí |
| `TC.intemperismo.024` | `RS` con `rqd_m=0.05` (`<0.10`) o `rqd_m=-1` deja `COD.5/CRU.1` en `INDETERMINADO` | `RS` | `BInt`; `res=R0, rqd_m=0.05, small_frag_m=1.45, tipo_est1=RF` (igual con `rqd_m=-1` si `frac_nat=5`) | Acepta `RS` | — (en `intemperismo`; `rqd_m.COD.5` externa) | — (en `intemperismo`; `rqd_m.COD.6` externa) | **No** (por `rqd_m`) |
| `TC.intemperismo.025` | `CWC` con `RQD%=50%` y `HWA` con `RQD%=90%` permitidos sin advertencia | `HWA` | `BInt`; `res=R2, rqd_m=1.35, small_frag_m=0.15` (y `CWC` con `R0, rqd_m=0.75`) | Acepta | — | — | Sí |
| `TC.intemperismo.026` | `CWC` con `RQD%>80%` (`1.21/1.50`) dispara `rqd_m.COD.11/.12` en `intemperismo` | `CWC` | `BInt`; `res=R0, rqd_m=1.21, small_frag_m=0.29, tipo_est1=RF` | Acepta `CWC` | `rqd_m.COD.11` · ADVERTENCIA (externa)<br>`rqd_m.COD.7` · ADVERTENCIA (externa en `resistencia`) | `rqd_m.COD.12` · ADVERTENCIA (externa)<br>`rqd_m.COD.8` · ADVERTENCIA (externa en `resistencia`) | Sí |
| `TC.intemperismo.027` | `CWC` o `RS` con `tipo_est1=SE` y recuperación positiva (`COD.6/CRU.2`) | `CWC` | `BInt`; `res=R0, rec_m=0.40, rqd_m=0.00, lrf_m=0.00, small_frag_m=0.40, frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, tipo_est1=SE` (aplica igual a `RS`) | Acepta `CWC` | `intemperismo.COD.6` · ADVERTENCIA | `intemperismo.CRU.2` · ADVERTENCIA | Sí |
| `TC.intemperismo.028` | `CWC` o `RS` con `tipo_est1=SE` y `rec_m=0` no duplica `COD.6/CRU.2` | `CWC` | `BInt`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=R0, abertura=0.00, espesor=0.00, tipo_est1=SE` | Acepta `CWC` | `rec_m.COD.5` · ADVERTENCIA (externa)<br>`tipo_est1.COD.9` · ADVERTENCIA (externa en `tipo_est1`) | `rec_m.COD.6` · ADVERTENCIA (externa)<br>`tipo_est1.CRU.3` · ADVERTENCIA (externa en `tipo_est1`) | Sí |
| `TC.intemperismo.029` | `CWC` con `tipo_est1=SE` y `rec_m` vacío deja `COD.6/CRU.2` en `INDETERMINADO` | `CWC` | `BInt`; `res=R0, rec_m=(vacío), tipo_est1=SE` | Acepta `CWC` | — (en `intemperismo`; `rec_m` falla aparte) | — (en `intemperismo`; `rec_m` falla aparte) | **No** (por `rec_m`) |
| `TC.intemperismo.030` | `HWA` con `tipo_est1=SE` y recuperación positiva sin `COD.6/CRU.2` | `HWA` | `BInt`; `res=R1, rec_m=0.40, rqd_m=0.00, lrf_m=0.00, small_frag_m=0.40, frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, tipo_est1=SE` | Acepta `HWA` | — | — | Sí |
| `TC.intemperismo.031` | Desajuste de matriz `§15` (`R4 + CWC` / `R4 + HWA`) advierte en `intemperismo` | `CWC` | `BInt`; `res=R4` (aplica igual a `R3+CWC`, `R4+HWA`, `R5+MWM`, `R6+CWC`) | Acepta `CWC` | `resistencia.CRU.1` · ADVERTENCIA | `resistencia.COD.7` · ADVERTENCIA | Sí |
| `TC.intemperismo.032` | Caso compuesto (`R4 + CWC + RQD%=100% + SE`) acumula reglas independientes | `CWC` | `BInt`; `res=R4, rqd_m=1.50, small_frag_m=0.00, frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, tipo_est1=SE` | Acepta `CWC` | `intemperismo.COD.6` · ADVERTENCIA<br>`resistencia.CRU.1` · ADVERTENCIA<br>`rqd_m.COD.11` · ADVERTENCIA | `intemperismo.CRU.2` · ADVERTENCIA<br>`resistencia.COD.7` · ADVERTENCIA<br>`rqd_m.COD.12` · ADVERTENCIA | Sí |
| `TC.intemperismo.033` | Contradicción directa de matriz `§15` (`R2–R6 + RS` o `R0 + UWF`) | `RS` | `BInt`; `res=R2, rqd_m=0.00, lrf_m=1.50, small_frag_m=0.00, frf=31, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF` (aplica igual a `UWF` con `R0, rqd_m=0.75, tipo_est1=JN`) | Acepta `RS` | `resistencia.COD.5` · ALERTA (externa en `resistencia`) | `resistencia.COD.6` · ALERTA (externa en `resistencia`) | **No** (por `resistencia`) |
| `TC.intemperismo.034` | `UWF` o `SWD` con `rec_m=0` dispara `rec_m.COD.37/.38` en `intemperismo` | `UWF` | `BInt`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1` (aplica igual a `SWD`) | Acepta `UWF` | `rec_m.COD.5` · ADVERTENCIA (externa)<br>`rec_m.COD.37` · ALERTA | `rec_m.COD.6` · ADVERTENCIA (externa)<br>`rec_m.COD.38` · ALERTA | **No** |
| `TC.intemperismo.035` | `MWM`, `HWA`, `CWC` o `RS` con `rec_m=0` sin alerta en `intemperismo` | `MWM` | `BInt`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1` (aplica igual a `HWA`, `CWC` y `RS`) | Acepta `MWM` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.intemperismo.036` | `RQD%<20%` (`0.15/1.50`) con `UWF` (`ALERTA`) o `SWD` (`ADVERTENCIA`) | `UWF` | `BInt`; `res=R4, rqd_m=0.15, lrf_m=1.35, small_frag_m=0.00, frf=28, frac_nat=5, frac_buz=(2,2,1)` (`SWD` emite `rqd_m.COD.19/.20 · ADVERTENCIA` y permite guardar) | Acepta `UWF` | `rqd_m.COD.21` · ALERTA | `rqd_m.COD.22` · ALERTA | **No** |
| `TC.intemperismo.037` | `UWF` en cobertura `OVD` o `QT` dispara `lito1.COD.5/.6` en `lito1` | `UWF` | `BInt`; `OVD/OVD/OVD` (o `QT/QT/-`), `rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, tipo_est1=-1` | Acepta `UWF` | `lito1.COD.5` · ADVERTENCIA (externa en `lito1`) | `lito1.COD.6` · ADVERTENCIA (externa en `lito1`) | Sí |
| `TC.intemperismo.038` | `MWM`, `SWD`, `HWA`, `CWC` o `RS` en `OVD` o `QT` sin advertencia | `MWM` | `BInt`; `OVD/OVD/OVD` (o `QT/QT/-`), `rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=R2, tipo_est1=-1` (aplica igual a `SWD`, `HWA`, `CWC` y `RS` con `res=-1` o `R0/R1` compatible) | Acepta `MWM` | — | — | Sí |
| `TC.intemperismo.039` | Selector UI con 7 opciones y distinción visual entre vacío y `-1` (solo UI) | `(abrir lista / limpiar)` | Captura manual en grilla `LGG` | Lista muestra `{UWF, SWD, MWM, HWA, CWC, RS, -1}`; vacío no se muestra como `-` igual que `-1` ni pasa a `UWF`/`-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.intemperismo.040` | Importar Excel conserva códigos inválidos (`W1`, `3`, `DESCOMPUESTA`) sin sustituirlos (solo UI) | `W1` / `3` | Importación Excel en grilla `LGG` | Conserva literal visible con alerta (nunca convierte a `UWF`, `-1` ni otro código) | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.intemperismo.041` | Importar Excel normaliza `" mwm "` a `MWM` sin alerta (solo UI) | `" mwm "` | Importación Excel en grilla `LGG` | Muestra `MWM` válido sin alerta | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 19. `relleno1` — Tipo de Mineral de Relleno Primario

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.TipoRelleno1`
- **Tipo:** `VARCHAR(100)` · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Valores permitidos:** `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, cwf, -1}` (`Blandos`: `ca, sand, ch, cl, gy, RXF, GOU, PAT`; `Duros`: `FBX, SIO, QZ, SU, OX, ep`; `Sin relleno`: `cwf`; `-1`: sin información o no aplica; antes de validar, recortar espacios externos y normalizar a la grafía oficial del catálogo sin distinguir mayúsculas ni minúsculas, sin alerta). En pantalla distinguir celda vacía de `-1`.

### 19.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `relleno1.OBL.1` / `relleno1.OBL.2` | Relleno 1 vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `relleno1` |
| `relleno1.LIM.1` | UI Relleno 1: lista cerrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, cwf, -1}` y distingue vacío de `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin cambiarlo por otro código ni por `-1`. | UI | — | — |
| `relleno1.COD.1` / `relleno1.COD.2` | Relleno 1 fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, cwf, -1}`. | Front / Back | `ALERTA` | `relleno1` |
| `relleno1.COD.3` / `relleno1.COD.4` | Relleno 1 sin dato (-1) con estructura | **Dado:** `rec_m > 0`, `lito1 ∉ {OVD, QT}` y `tipo_est1 ≠ SE` válidos<br>**Cuando:** `relleno1 = -1`<br>**Entonces:** advierte en `relleno1`.<br>*Faltante o falla en `rec_m`, `lito1` o `tipo_est1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `relleno1` |
| `relleno1.COD.5` / `relleno1.CRU.1` | Relleno cwf con intemperismo CWC/RS | **Dado:** `intemperismo ∈ {CWC, RS}` válido<br>**Cuando:** `relleno1 = cwf`<br>**Entonces:** advierte en `relleno1`.<br>*Faltante, `-1` o falla en `intemperismo` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `relleno1` |
| `relleno1.COD.6` / `relleno1.CRU.2` | Relleno mineral con Est. 1 = SE | **Dado:** `tipo_est1 = SE` válido<br>**Cuando:** `relleno1 ∈ {ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}`<br>**Entonces:** advierte en `relleno1`.<br>*Faltante o falla en `tipo_est1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `relleno1` |
| `relleno1.COD.7` / `relleno1.CRU.3` | Relleno 1 en cwf/-1 con espesor > 0 | **Dado:** `espesor > 0` numérico válido<br>**Cuando:** `relleno1 ∈ {cwf, -1}`<br>**Entonces:** advierte en `relleno1`.<br>*Faltante, `-1` o negativo inválido en `espesor` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `relleno1` |

**Reglas externas relacionadas:** `rec_m.COD.35/.36` (`ADVERTENCIA` en `relleno1` si `rec_m=0` con relleno duro `{FBX, SIO, QZ, SU, OX, ep}`); en `§20`, `relleno2.COD.5/CRU.1`, `COD.6/CRU.2` y `COD.7/CRU.3` validan la consistencia con `relleno2`; en `§21`, `abertura.COD.8/CRU.3` advierte en `abertura` si un relleno mineral en roca recuperada distinta de `SE` tiene `abertura=0`; y en `§22`, `espesor.COD.8/CRU.3` advierte en `espesor` si tiene `espesor=0`.

### 19.2. Casos de prueba

**Contexto base `BR1`:** `Ferrobamba`, fila 1 (`de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0.00, small_frag_m=0.75, frf=0, frac_nat=3, frac_buz30=1, frac_buz60=1, frac_buz90=1`), `lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN, tipo_est2=-1`, `intemperismo=MWM`, `abertura=1.00, rugosidad=4, jrc10=10, relleno2=-1, espesor=0.50, agua_obs=CDC`. Cada caso modifica solo lo indicado.

| ID | Caso | `relleno1` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.relleno1.001` | Campo obligatorio vacío en fila 1 | `(vacío)` | `BR1` | Queda vacío | `relleno1.OBL.1` · VACIO | `relleno1.OBL.2` · VACIO | **No** |
| `TC.relleno1.002` | Solo espacios equivale a vacío | `"   "` | `BR1` (Excel) | Queda vacío tras recortar | `relleno1.OBL.1` · VACIO | `relleno1.OBL.2` · VACIO | **No** |
| `TC.relleno1.003` | Campo vacío con `rec_m=0` también bloquea | `(vacío)` | `BR1`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, abertura=0.00, espesor=0.00` | Queda vacío | `relleno1.OBL.1` · VACIO<br>`rec_m.COD.5` · ADVERTENCIA (externa) | `relleno1.OBL.2` · VACIO<br>`rec_m.COD.6` · ADVERTENCIA (externa) | **No** |
| `TC.relleno1.004` | Campo vacío con `tipo_est1=SE` también bloquea | `(vacío)` | `BR1`; `frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, tipo_est1=SE` | Queda vacío | `relleno1.OBL.1` · VACIO | `relleno1.OBL.2` · VACIO | **No** |
| `TC.relleno1.005` | Campo vacío en cobertura `OVD` o `QT` también bloquea | `(vacío)` | `BR1`; `OVD/OVD/OVD` (`Ferrobamba`) o `QT/QT/-` (tres proyectos), `rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, tipo_est1=-1, intemperismo=RS, abertura=-1, espesor=-1` | Queda vacío | `relleno1.OBL.1` · VACIO | `relleno1.OBL.2` · VACIO | **No** |
| `TC.relleno1.006` | Rellenos blandos oficiales válidos | `ca` | `BR1` (aplica igual a `sand, ch, cl, gy, RXF, GOU, PAT`) | Acepta | — | — | Sí |
| `TC.relleno1.007` | Rellenos duros oficiales válidos con recuperación positiva | `QZ` | `BR1` (aplica igual a `FBX, SIO, SU, OX, ep`) | Acepta | — | — | Sí |
| `TC.relleno1.008` | Sin relleno `cwf` válido con `espesor=0` | `cwf` | `BR1`; `abertura=0.00, espesor=0.00` (aplica igual con `abertura=0.10, espesor=0.00` e `intemperismo∈{UWF, SWD, MWM}`) | Acepta `cwf` | — | — | Sí |
| `TC.relleno1.009` | Normalización de grafía y espacios externos sin alerta | `" CA "` | `BR1` (Excel; aplica igual a `"gou" → GOU`, `"Sand "` → `sand`, `"Ep"` → `ep` y `"CWF"` → `cwf` con `espesor=0.00`) | Muestra `ca` | — | — | Sí |
| `TC.relleno1.010` | Código fuera de catálogo o abreviatura no oficial | `OXFE` | `BR1` (Excel; aplica igual a `MO` y `qtz`) | Conserva literal | `relleno1.COD.1` · ALERTA | `relleno1.COD.2` · ALERTA | **No** |
| `TC.relleno1.011` | Espacios internos (`"c a"`), guion (`-`) o negativo (`-2`) | `"c a"` | `BR1` (Excel; aplica igual a `"-"` y `"-2"`) | Conserva literal | `relleno1.COD.1` · ALERTA | `relleno1.COD.2` · ALERTA | **No** |
| `TC.relleno1.012` | Código inválido suspende cruces con `intemperismo=RS` y `espesor>0` | `OXFE` | `BR1` (Excel; `res=R0, rqd_m=0.00, lrf_m=1.50, small_frag_m=0.00, frf=31, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF, intemperismo=RS, espesor=0.50`) | Conserva `OXFE` literal | `relleno1.COD.1` · ALERTA | `relleno1.COD.2` · ALERTA | **No** |
| `TC.relleno1.013` | Marcador `-1` permitido sin advertencia cuando `tipo_est1=SE` | `-1` | `BR1`; `frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, tipo_est1=SE` | Acepta `-1` | — | — | Sí |
| `TC.relleno1.014` | Marcador `-1` permitido sin advertencia en `OVD` o `QT` | `-1` | `BR1`; `OVD/OVD/OVD` o `QT/QT/-`, `rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, tipo_est1=-1, intemperismo=RS, abertura=-1, espesor=-1` | Acepta `-1` | — | — | Sí |
| `TC.relleno1.015` | Marcador `-1` permitido sin advertencia de relleno cuando `rec_m=0` en roca | `-1` | `BR1`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, abertura=0.00, espesor=0.00` | Acepta `-1` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.relleno1.016` | `-1` en roca recuperada con `JN` y `espesor=0` dispara `COD.3/.4` | `-1` | `BR1`; `abertura=0.00, espesor=0.00` (`tipo_est1=JN`; aplica igual si `tipo_est1=-1` o `CON`) | Acepta `-1` | `relleno1.COD.3` · ADVERTENCIA | `relleno1.COD.4` · ADVERTENCIA | Sí |
| `TC.relleno1.017` | `-1` en límite mínimo `rec_m=0.01` en roca con `JN` (`COD.3/.4`) | `-1` | `BR1`; `rec_m=0.01, rqd_m=0.00, lrf_m=0.00, small_frag_m=0.01, frac_nat=1, frac_buz=(1,0,0), abertura=0.00, espesor=0.00` | Acepta `-1` | `relleno1.COD.3` · ADVERTENCIA | `relleno1.COD.4` · ADVERTENCIA | Sí |
| `TC.relleno1.018` | `-1` con `JN` y `espesor=0.50` acumula `COD.3/.4` y `COD.7/CRU.3` | `-1` | `BR1` (`abertura=1.00, espesor=0.50`) | Acepta `-1` | `relleno1.COD.3` · ADVERTENCIA<br>`relleno1.COD.7` · ADVERTENCIA | `relleno1.COD.4` · ADVERTENCIA<br>`relleno1.CRU.3` · ADVERTENCIA | Sí |
| `TC.relleno1.019` | `-1` con `rec_m` vacío o negativo deja `COD.3/.4` en `INDETERMINADO` | `-1` | `BR1`; `rec_m=(vacío)` (o `-0.50`), `abertura=0.00, espesor=0.00` | Acepta `-1` | — (en `relleno1`; `rec_m` falla aparte) | — (en `relleno1`; `rec_m` falla aparte) | **No** (por `rec_m`) |
| `TC.relleno1.020` | `-1` con `lito1` vacío o inválido deja `COD.3/.4` en `INDETERMINADO` | `-1` | `BR1`; `lito1=(vacío)` (o `GD`), `abertura=0.00, espesor=0.00` | Acepta `-1` | — (en `relleno1`; `lito1` falla aparte) | — (en `relleno1`; `lito1` falla aparte) | **No** (por `lito1`) |
| `TC.relleno1.021` | `-1` con `tipo_est1` vacío o inválido deja `COD.3/.4` en `INDETERMINADO` | `-1` | `BR1`; `tipo_est1=(vacío)` (o `FBX`), `abertura=0.00, espesor=0.00` | Acepta `-1` | — (en `relleno1`; `tipo_est1` falla aparte) | — (en `relleno1`; `tipo_est1` falla aparte) | **No** (por `tipo_est1`) |
| `TC.relleno1.022` | `cwf` con `intemperismo=RS` dispara `COD.5/CRU.1` | `cwf` | `BR1`; `res=R0, rqd_m=0.00, lrf_m=1.50, small_frag_m=0.00, frf=31, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF, intemperismo=RS, abertura=0.00, espesor=0.00` | Acepta `cwf` | `relleno1.COD.5` · ADVERTENCIA | `relleno1.CRU.1` · ADVERTENCIA | Sí |
| `TC.relleno1.023` | `cwf` con `intemperismo=CWC` dispara `COD.5/CRU.1` | `cwf` | `BR1`; `res=R0, rqd_m=0.00, lrf_m=1.50, small_frag_m=0.00, frf=31, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF, intemperismo=CWC, abertura=0.00, espesor=0.00` | Acepta `cwf` | `relleno1.COD.5` · ADVERTENCIA | `relleno1.CRU.1` · ADVERTENCIA | Sí |
| `TC.relleno1.024` | `cwf` con `intemperismo=HWA` permitido sin advertencia | `cwf` | `BR1`; `res=R1, intemperismo=HWA, abertura=0.00, espesor=0.00` | Acepta `cwf` | — | — | Sí |
| `TC.relleno1.025` | `cwf` con `intemperismo` vacío, `-1` o inválido (`INDETERMINADO`) | `cwf` | `BR1`; `intemperismo=(vacío)` (o `-1` o `W3`), `abertura=0.00, espesor=0.00` | Acepta `cwf` | — (en `relleno1`; `intemperismo` falla aparte si vacío/inválido) | — (en `relleno1`; `intemperismo` falla aparte si vacío/inválido) | Sí con `-1` / **No** si vacío o inválido |
| `TC.relleno1.026` | Relleno mineral (`RXF`, `ca`, `OX`) con `tipo_est1=SE` dispara `COD.6/CRU.2` | `RXF` | `BR1`; `frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, tipo_est1=SE` (aplica igual a los `14` minerales) | Acepta `RXF` | `relleno1.COD.6` · ADVERTENCIA | `relleno1.CRU.2` · ADVERTENCIA | Sí |
| `TC.relleno1.027` | `cwf` con `tipo_est1=SE` permitido sin advertencia | `cwf` | `BR1`; `frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, tipo_est1=SE` | Acepta `cwf` | — | — | Sí |
| `TC.relleno1.028` | Relleno mineral con `tipo_est1` vacío o inválido (`INDETERMINADO`) | `ca` | `BR1`; `tipo_est1=(vacío)` (o `FBX`) | Acepta `ca` | — (en `relleno1`; `tipo_est1` falla aparte) | — (en `relleno1`; `tipo_est1` falla aparte) | **No** (por `tipo_est1`) |
| `TC.relleno1.029` | `cwf` con `espesor=0.50` dispara `COD.7/CRU.3` | `cwf` | `BR1` (`espesor=0.50`) | Acepta `cwf` | `relleno1.COD.7` · ADVERTENCIA | `relleno1.CRU.3` · ADVERTENCIA | Sí |
| `TC.relleno1.030` | `cwf` con espesor mínimo positivo `0.01` dispara `COD.7/CRU.3` | `cwf` | `BR1`; `abertura=0.10, espesor=0.01` | Acepta `cwf` | `relleno1.COD.7` · ADVERTENCIA | `relleno1.CRU.3` · ADVERTENCIA | Sí |
| `TC.relleno1.031` | `cwf` con `espesor` vacío, `-1` o negativo inválido (`INDETERMINADO`) | `cwf` | `BR1`; `espesor=(vacío)` (o `-1` o `-0.50`) | Acepta `cwf` | — (en `relleno1`; `espesor` falla aparte si vacío/negativo) | — (en `relleno1`; `espesor` falla aparte si vacío/negativo) | Sí con `-1` / **No** si vacío o inválido |
| `TC.relleno1.032` | Caso compuesto (`cwf` con `RS` y `espesor=0.50`) acumula reglas | `cwf` | `BR1`; `res=R0, rqd_m=0.00, lrf_m=1.50, small_frag_m=0.00, frf=31, frac_nat=5, frac_buz=(2,2,1), tipo_est1=RF, intemperismo=RS, abertura=0.50, espesor=0.50` | Acepta `cwf` | `relleno1.COD.5` · ADVERTENCIA<br>`relleno1.COD.7` · ADVERTENCIA | `relleno1.CRU.1` · ADVERTENCIA<br>`relleno1.CRU.3` · ADVERTENCIA | Sí |
| `TC.relleno1.033` | Relleno duro (`QZ`, `FBX`, `SIO`, `SU`, `OX`, `ep`) con `rec_m=0` dispara `rec_m.COD.35/.36` | `QZ` | `BR1`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, abertura=0.00, espesor=0.00` | Acepta `QZ` | `rec_m.COD.5` · ADVERTENCIA (externa)<br>`rec_m.COD.35` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA (externa)<br>`rec_m.COD.36` · ADVERTENCIA | Sí |
| `TC.relleno1.034` | Relleno blando (`cl`, `GOU`, `RXF`) con `rec_m=0` sin alerta de relleno duro | `cl` | `BR1`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, abertura=0.00, espesor=0.00` | Acepta `cl` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.relleno1.035` | Selector UI con 16 opciones y distinción visual entre vacío y `-1` (solo UI) | `(abrir lista / limpiar)` | Captura manual en grilla `LGG` | Muestra `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, cwf, -1}` y distingue vacío de `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.relleno1.036` | Importar Excel conserva códigos inválidos y normaliza `" CA "` sin alerta (solo UI) | `OXFE` / `" CA "` | Importación Excel en grilla `LGG` | `OXFE` queda visible literal con alerta; `" CA "` se muestra como `ca` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 20. `relleno2` — Tipo de Mineral de Relleno Secundario

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.TipoRelleno2`
- **Tipo:** `VARCHAR(100)` · **Origen:** selector cerrado / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Valores permitidos en captura manual:** `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, -1}` (`-1`: sin segundo relleno; antes de validar, recortar espacios externos y normalizar a la grafía oficial del catálogo sin distinguir mayúsculas ni minúsculas, sin alerta). En pantalla distinguir celda vacía de `-1`.

### 20.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `relleno2.OBL.1` / `relleno2.OBL.2` | Relleno 2 vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `relleno2` |
| `relleno2.LIM.1` | UI Relleno 2: lista filtrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, -1}` y distingue vacío de `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin cambiarlo por otro código ni por `-1`. | UI | — | — |
| `relleno2.COD.1` / `relleno2.COD.2` | Relleno 2 fuera de catálogo | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, cwf, -1}`. | Front / Back | `ALERTA` | `relleno2` |
| `relleno2.COD.3` / `relleno2.COD.4` | Relleno 2 = cwf no permitido | **Cuando:** `relleno2 = cwf`<br>**Entonces:** emite alerta en `relleno2` (evalúa antes que cruces con `relleno1`). | Front / Back | `ALERTA` | `relleno2` |
| `relleno2.COD.5` / `relleno2.CRU.1` | Relleno 2 con Relleno 1 sin dato (-1) | **Dado:** `relleno1 = -1` válido<br>**Cuando:** `relleno2 ∈ {ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}`<br>**Entonces:** emite alerta en `relleno2`.<br>*Si `relleno1` falta o es inválido → `INDETERMINADO`.* | Front / Back | `ALERTA` | `relleno2` |
| `relleno2.COD.6` / `relleno2.CRU.2` | Relleno 2 con Relleno 1 = cwf | **Dado:** `relleno1 = cwf` válido<br>**Cuando:** `relleno2 ∈ {ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}`<br>**Entonces:** emite alerta en `relleno2`.<br>*Si `relleno1` falta o es inválido → `INDETERMINADO`.* | Front / Back | `ALERTA` | `relleno2` |
| `relleno2.COD.7` / `relleno2.CRU.3` | Relleno 2 duplicado con Relleno 1 | **Dado:** `relleno1` y `relleno2` ambos en `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}`<br>**Cuando:** coinciden tras normalizar grafía<br>**Entonces:** emite alerta en `relleno2` (`(-1, -1)` es válido). | Front / Back | `ALERTA` | `relleno2` |

**Reglas externas relacionadas:** `rec_m.COD.35/.36` (`ADVERTENCIA` en `relleno2` si `rec_m=0` con relleno duro `{FBX, SIO, QZ, SU, OX, ep}`); y en `§19`, `relleno1.COD.5/.6/.7` evalúan `cwf` con `intemperismo∈{CWC, RS}`, relleno mineral con `SE`, y `{cwf, -1}` con `espesor>0`.

### 20.2. Casos de prueba

**Contexto base `BR2`:** igual que `BR1`, pero con `relleno1=ca` (`Ferrobamba`, fila 1: `de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0.00, small_frag_m=0.75, frf=0, frac_nat=3, frac_buz30=1, frac_buz60=1, frac_buz90=1`, `lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN, tipo_est2=-1`, `intemperismo=MWM`, `abertura=1.00, rugosidad=4, jrc10=10, espesor=0.50, agua_obs=CDC`). Cada caso modifica solo lo indicado.

| ID | Caso | `relleno2` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.relleno2.001` | Campo obligatorio vacío con primario válido | `(vacío)` | `BR2` | Queda vacío | `relleno2.OBL.1` · VACIO | `relleno2.OBL.2` · VACIO | **No** |
| `TC.relleno2.002` | Solo espacios equivale a vacío | `"   "` | `BR2` (Excel) | Queda vacío tras recortar | `relleno2.OBL.1` · VACIO | `relleno2.OBL.2` · VACIO | **No** |
| `TC.relleno2.003` | Campo vacío con `relleno1=-1`, `cwf`, `rec_m=0` u `OVD` | `(vacío)` | `BR2`; `tipo_est1=SE, frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, relleno1=-1` (igual si `relleno1=cwf` o en `OVD`) | Queda vacío | `relleno2.OBL.1` · VACIO | `relleno2.OBL.2` · VACIO | **No** |
| `TC.relleno2.004` | Sin segundo relleno `-1` aceptado con primario válido | `-1` | `BR2` | Acepta `-1` | — | — | Sí |
| `TC.relleno2.005` | Ambos campos `-1` permitidos con `SE`, `OVD` o `rec_m=0` | `-1` | `BR2`; `tipo_est1=SE, frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, relleno1=-1` (igual en `OVD`) | Acepta `-1` | — | — | Sí |
| `TC.relleno2.006` | Rellenos secundarios minerales válidos distintos del primario | `OX` | `BR2` (`relleno1=ca`; aplica igual a los `13` restantes distintos de `ca`) | Acepta | — | — | Sí |
| `TC.relleno2.007` | Normalización de grafía y espacios externos sin alerta | `" cl "` | `BR2` (Excel; aplica igual a `"ox"` → `OX`, `"Gou "` → `GOU`, `"Ep"` → `ep`) | Muestra `cl` | — | — | Sí |
| `TC.relleno2.008` | Código fuera de catálogo, espacios internos o negativo (`-2`) | `OXFE` | `BR2` (Excel; aplica igual a `CU`, `sf`, `"o x"` y `-2`) | Conserva literal | `relleno2.COD.1` · ALERTA | `relleno2.COD.2` · ALERTA | **No** |
| `TC.relleno2.009` | `cwf` prohibido en relleno secundario con primario mineral | `cwf` | `BR2` (Excel; aplica igual a `"CWF"`) | Conserva literal | `relleno2.COD.3` · ALERTA | `relleno2.COD.4` · ALERTA | **No** |
| `TC.relleno2.010` | `cwf` en secundario con `relleno1=-1` o `cwf` prioriza `COD.3/.4` | `cwf` | `BR2` (Excel); `tipo_est1=SE, frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, relleno1=-1` (igual si `relleno1=cwf`) | Conserva literal | `relleno2.COD.3` · ALERTA | `relleno2.COD.4` · ALERTA | **No** |
| `TC.relleno2.011` | Secundario mineral con `relleno1=-1` dispara `COD.5/CRU.1` | `ch` | `BR2`; `tipo_est1=SE, frac_nat=0, frac_buz=(0,0,0), abertura=0.00, espesor=0.00, relleno1=-1` (igual en `OVD`) | Acepta | `relleno2.COD.5` · ALERTA | `relleno2.CRU.1` · ALERTA | **No** |
| `TC.relleno2.012` | Secundario mineral con `relleno1=cwf` dispara `COD.6/CRU.2` | `ch` | `BR2`; `abertura=0.00, espesor=0.00, relleno1=cwf` | Acepta | `relleno2.COD.6` · ALERTA | `relleno2.CRU.2` · ALERTA | **No** |
| `TC.relleno2.013` | `relleno1` vacío o inválido deja `COD.5/6/7` en `INDETERMINADO` | `ca` | `BR2`; `relleno1=(vacío)` (o `MO`) | Acepta `ca` | — (en `relleno2`; `relleno1` falla aparte) | — (en `relleno2`; `relleno1` falla aparte) | **No** (por `relleno1`) |
| `TC.relleno2.014` | Rellenos duplicados con igual grafía disparan `COD.7/CRU.3` | `ca` | `BR2` (`relleno1=ca`; igual `RXF/RXF`, `GOU/GOU`) | Acepta | `relleno2.COD.7` · ALERTA | `relleno2.CRU.3` · ALERTA | **No** |
| `TC.relleno2.015` | Rellenos duplicados tras normalizar mayúsculas y espacios externos | `" CA "` | `BR2` (Excel; `relleno1=ca`; aplica igual a `OX` con `"ox"`) | Muestra `ca` | `relleno2.COD.7` · ALERTA | `relleno2.CRU.3` · ALERTA | **No** |
| `TC.relleno2.016` | Secundario duro (`OX`, `FBX`, `QZ`) con `rec_m=0` dispara `rec_m.COD.35/.36` | `OX` | `BR2`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, abertura=0.00, espesor=0.00, relleno1=cl` | Acepta `OX` | `rec_m.COD.5` · ADVERTENCIA (externa)<br>`rec_m.COD.35` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA (externa)<br>`rec_m.COD.36` · ADVERTENCIA | Sí |
| `TC.relleno2.017` | Secundario blando (`ca`) o `-1` con `rec_m=0` sin alerta de relleno duro | `ca` | `BR2`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, abertura=0.00, espesor=0.00, relleno1=cl` | Acepta `ca` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.relleno2.018` | Par mineral válido en cobertura `OVD` (`RXF` + `OX`) sin falsos positivos | `OX` | `BR2`; `OVD/OVD/OVD`, `rqd_m=-1, small_frag_m=-1, frac_nat=-1, frac_buz=(-1,-1,-1), res=-1, tipo_est1=-1, intemperismo=RS, abertura=-1, espesor=-1, relleno1=RXF` | Acepta `OX` | — | — | Sí |
| `TC.relleno2.019` | Selector UI con `14` rellenos minerales más `-1` (sin `cwf`) (solo UI) | `(abrir lista / limpiar)` | Captura manual en grilla `LGG` | Lista ofrece `{ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep, -1}` (sin `cwf`) y distingue vacío de `-1` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.relleno2.020` | Importar Excel conserva `cwf` y fuera de lista y normaliza `" Cl "` (solo UI) | `cwf` / `OXFE` / `" Cl "` | Importación Excel en grilla `LGG` | `cwf` y `OXFE` quedan visibles literales con alerta; `" Cl "` se muestra como `cl` | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 21. `abertura` — Abertura de Junta / Discontinuidad (mm)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.Abertura`
- **Tipo:** `NUMERIC(10,2)` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Unidad y formato:** milímetros (`mm`); `0.00` válido; `-1` = sin información o no aplica.

### 21.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `abertura.OBL.1` / `abertura.OBL.2` | Abertura vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `abertura` |
| `abertura.COD.1` | UI Abertura: redondeo y tope 9999.99 | **Cuando:** confirma edición<br>**Entonces:** redondea a `2` decimales; admite hasta `4` enteros (`9999.99`) o `-1`. | UI | — | — |
| `abertura.COD.2` | UI Abertura: bloqueo de negativos | **Cuando:** ingresa negativo `≠ -1`<br>**Entonces:** rechaza sin pasar a `-1` ni a `0`. | UI | — | — |
| `abertura.COD.3` / `abertura.LIM.1` | Abertura negativa o no numérica | **Cuando:** no está vacío<br>**Entonces:** debe ser número `≥ 0` o `-1` exacto. | Front / Back | `ALERTA` | `abertura` |
| `abertura.COD.4` / `abertura.COD.5` | Abertura sin dato (-1) con estructura | **Dado:** `rec_m > 0`, `lito1 ∉ {OVD, QT}` y `tipo_est1 ≠ SE` válidos<br>**Cuando:** `abertura = -1`<br>**Entonces:** advierte en `abertura`.<br>*Faltante o falla en `rec_m`, `lito1` o `tipo_est1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |
| `abertura.COD.6` / `abertura.CRU.1` | Abertura mayor al avance | **Dado:** `0 < a - de ≤ 1.60` y `abertura ≥ 0` válidos<br>**Cuando:** `abertura > (a - de) × 1000`<br>**Entonces:** advierte en `abertura`.<br>*Faltante, `-1` o falla en `de`, `a` o `abertura` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |
| `abertura.COD.7` / `abertura.CRU.2` | Abertura 0 con espesor > 0 | **Dado:** `abertura` y `espesor > 0` válidos<br>**Cuando:** `abertura = 0`<br>**Entonces:** advierte en `abertura`.<br>*Faltante, `-1` o falla en `abertura` o `espesor` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |
| `abertura.COD.8` / `abertura.CRU.3` | Abertura 0 con relleno mineral | **Dado:** `rec_m > 0`, `tipo_est1 ≠ SE` y `relleno1` mineral válidos (`∈ {ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}`)<br>**Cuando:** `abertura = 0`<br>**Entonces:** advierte en `abertura`.<br>*Faltante, `-1` o falla en algún campo requerido → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` |

**Reglas externas relacionadas:** `rec_m.COD.23/.24` (`ADVERTENCIA` en `abertura` si `rec_m=0` con `abertura>0`); `tipo_est1.COD.11/CRU.5` (`ADVERTENCIA` en `abertura` si `tipo_est1=SE` con `abertura>0`); y en `§22`, `espesor.COD.6/CRU.1` (`ALERTA` en `espesor` si `espesor>abertura` fuera de estructuras exceptuadas) y `espesor.COD.9/CRU.4` (`ADVERTENCIA` si se mezcla `-1` con valor `≥0` entre `abertura` y `espesor`).

### 21.2. Casos de prueba

**Contexto base `BAb`:** `Ferrobamba`, fila 1 (`de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0.00, small_frag_m=0.75, frf=0, frac_nat=3, frac_buz30=1, frac_buz60=1, frac_buz90=1`), `lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN, tipo_est2=-1`, `intemperismo=MWM`, `rugosidad=4, jrc10=10, relleno1=ca, relleno2=-1, espesor=0.50, agua_obs=CDC`. Cada caso modifica solo lo indicado.

| ID | Caso | `abertura` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.abertura.001` | Campo obligatorio vacío en fila 1 | `(vacío)` | `BAb` | Queda vacío | `abertura.OBL.1` · VACIO | `abertura.OBL.2` · VACIO | **No** |
| `TC.abertura.002` | Solo espacios equivale a vacío | `"   "` | `BAb` (Excel) | Queda vacío tras recortar | `abertura.OBL.1` · VACIO | `abertura.OBL.2` · VACIO | **No** |
| `TC.abertura.003` | Campo vacío con `SE`, `OVD` o `rec_m=0` también bloquea | `(vacío)` | `BAb`; `frac_nat=0, frac_buz=(0,0,0), espesor=0.00, relleno1=-1, tipo_est1=SE` (igual en `OVD` o `rec_m=0`) | Queda vacío | `abertura.OBL.1` · VACIO | `abertura.OBL.2` · VACIO | **No** |
| `TC.abertura.004` | Valores numéricos válidos (`0.10`, `1.00`, `5.00`, `1400.00`) | `1.00` | `BAb` (aplica igual a `0.10` con `espesor=0.10`, `5.00`, y `1400.00` con `tipo_est1=F+10, rqd_m=0.35, lrf_m=1.15, small_frag_m=0.00, frf=24, espesor=1400.00`) | Acepta | — | — | Sí |
| `TC.abertura.005` | Límite máximo físico en corrida de `1.60 m` (`1600.00 mm`) | `1600.00` | `BAb`; `a=1.60, rec_m=1.60, rqd_m=0.40, lrf_m=1.20, small_frag_m=0.00, frf=25, tipo_est1=F+10, espesor=1600.00` | Acepta `1600.00` | — | — | Sí |
| `TC.abertura.006` | `0.00` válido cuando no hay relleno mineral (`SE` o `cwf`) | `0.00` | `BAb`; `frac_nat=0, frac_buz=(0,0,0), tipo_est1=SE, relleno1=-1, espesor=0.00` (aplica igual a `tipo_est1=JN, relleno1=cwf, espesor=0.00`) | Acepta `0.00` | — | — | Sí |
| `TC.abertura.007` | Abertura positiva `0.10` válida con `relleno1=cwf` y `espesor=0.00` | `0.10` | `BAb`; `relleno1=cwf, espesor=0.00` | Acepta `0.10` | — | — | Sí |
| `TC.abertura.008` | Negativo distinto de `-1` rechazado sin sustituir por `-1` ni `0` | `-0.01` | `BAb` (aplica igual a `-0.99`, `-1.01`, `-1.50` y `-2.00`) | Rechaza (`abertura.COD.2`; conserva previo) | `abertura.COD.3` · ALERTA | `abertura.LIM.1` · ALERTA | **No** |
| `TC.abertura.009` | Cadena no numérica o guion en Excel (`"0;5"`, `"abc"`, `"-"`) | `"abc"` | `BAb` (Excel; aplica igual a `"0;5"` y `"-"`) | Conserva literal | `abertura.COD.3` · ALERTA | `abertura.LIM.1` · ALERTA | **No** |
| `TC.abertura.010` | Marcador `-1` permitido sin advertencia en `SE`, `OVD/QT` o `rec_m=0` | `-1` | `BAb`; `frac_nat=0, frac_buz=(0,0,0), tipo_est1=SE, relleno1=-1, espesor=-1` (igual en `OVD/OVD/OVD` o `rec_m=0` con `espesor=-1`) | Acepta `-1` | — | — | Sí |
| `TC.abertura.011` | `-1` en roca recuperada con `JN` y `espesor=-1` dispara `COD.4/.5` | `-1` | `BAb`; `espesor=-1` (`tipo_est1=JN, relleno1=ca`) | Acepta `-1` | `abertura.COD.4` · ADVERTENCIA<br>`espesor.COD.4` · ADVERTENCIA (externa) | `abertura.COD.5` · ADVERTENCIA<br>`espesor.COD.5` · ADVERTENCIA (externa) | Sí |
| `TC.abertura.012` | `-1` con `rec_m`, `lito1` o `tipo_est1` vacío o inválido (`INDETERMINADO`) | `-1` | `BAb`; `rec_m=(vacío)`, `espesor=-1` (igual si `lito1=(vacío)` o `tipo_est1=(vacío)`) | Acepta `-1` | — (en `abertura`; `rec_m` falla aparte) | — (en `abertura`; `rec_m` falla aparte) | **No** (por `rec_m`) |
| `TC.abertura.013` | Abertura en límite exacto del avance (`1500.00 mm`) sin advertencia | `1500.00` | `BAb`; `tipo_est1=F+10, rqd_m=0.35, lrf_m=1.15, small_frag_m=0.00, frf=24, espesor=1500.00` | Acepta `1500.00` | — | — | Sí |
| `TC.abertura.014` | Abertura supera el avance por `0.01 mm` (`1500.01`) dispara `COD.6/CRU.1` | `1500.01` | `BAb`; `tipo_est1=F+10, rqd_m=0.35, lrf_m=1.15, small_frag_m=0.00, frf=24, espesor=1500.00` | Acepta `1500.01` | `abertura.COD.6` · ADVERTENCIA | `abertura.CRU.1` · ADVERTENCIA | Sí |
| `TC.abertura.015` | Abertura `10000.00 mm` vía Excel en corrida de `1.00 m` dispara `COD.6/CRU.1` | `10000.00` | `BAb` (Excel); `a=1.00, rec_m=1.00, rqd_m=0.30, lrf_m=0.70, small_frag_m=0.00, frf=15, tipo_est1=F+10, espesor=1000.00` | Acepta literal en Excel | `abertura.COD.6` · ADVERTENCIA | `abertura.CRU.1` · ADVERTENCIA | Sí |
| `TC.abertura.016` | Abertura `>1500` con `a-de>1.60` o `de/a` vacío deja `COD.6/CRU.1` en `INDETERMINADO` | `1800.00` | `BAb`; `a=1.70, rec_m=1.70, rqd_m=0.50, lrf_m=1.20, small_frag_m=0.00, frf=25, tipo_est1=F+10, espesor=1600.00` (igual si `de` vacío) | Acepta `1800.00` | — (en `abertura`; `a` falla aparte) | — (en `abertura`; `a` falla aparte) | **No** (por `a`) |
| `TC.abertura.017` | Espesor positivo `0.50` con abertura `0.00` en `RF` dispara `COD.7/CRU.2` y `COD.8/CRU.3` | `0.00` | `BAb`; `tipo_est1=RF, espesor=0.50, relleno1=ca` | Acepta `0.00` | `abertura.COD.7` · ADVERTENCIA<br>`abertura.COD.8` · ADVERTENCIA | `abertura.CRU.2` · ADVERTENCIA<br>`abertura.CRU.3` · ADVERTENCIA | Sí |
| `TC.abertura.018` | Espesor positivo `0.01` con abertura `0.00` y `relleno1=-1` dispara solo `COD.7/CRU.2` | `0.00` | `BAb`; `tipo_est1=RF, espesor=0.01, relleno1=-1` | Acepta `0.00` | `abertura.COD.7` · ADVERTENCIA<br>`relleno1.COD.3, COD.7` · ADVERTENCIA (externas) | `abertura.CRU.2` · ADVERTENCIA<br>`relleno1.COD.4, CRU.3` · ADVERTENCIA (externas) | Sí |
| `TC.abertura.019` | Espesor `0.50` con abertura `0.00` en `JN` acumula `COD.7`, `COD.8` y `espesor.COD.6` | `0.00` | `BAb` (`tipo_est1=JN, relleno1=ca, espesor=0.50`) | Acepta `0.00` | `abertura.COD.7` · ADVERTENCIA<br>`abertura.COD.8` · ADVERTENCIA<br>`espesor.COD.6` · ALERTA (externa) | `abertura.CRU.2` · ADVERTENCIA<br>`abertura.CRU.3` · ADVERTENCIA<br>`espesor.CRU.1` · ALERTA (externa) | **No** |
| `TC.abertura.020` | Relleno mineral (`ca`) con `abertura=0.00` y `espesor=0.00` en `JN` dispara `COD.8/CRU.3` | `0.00` | `BAb` (`relleno1=ca, espesor=0.00`; igual con `OX`, `GOU`, `RXF`) | Acepta `0.00` | `abertura.COD.8` · ADVERTENCIA<br>`espesor.COD.8` · ADVERTENCIA (externa) | `abertura.CRU.3` · ADVERTENCIA<br>`espesor.CRU.3` · ADVERTENCIA (externa) | Sí |
| `TC.abertura.021` | `tipo_est1=SE` con `relleno1=ca`, `abertura=0.00` y `espesor=0.00` exento de `COD.8/CRU.3` | `0.00` | `BAb`; `frac_nat=0, frac_buz=(0,0,0), tipo_est1=SE, relleno1=ca, espesor=0.00` | Acepta `0.00` | `relleno1.COD.6` · ADVERTENCIA (externa) | `relleno1.CRU.2` · ADVERTENCIA (externa) | Sí |
| `TC.abertura.022` | `rec_m=0` con relleno blando (`cl`), `abertura=0.00` y `espesor=0.00` exento de `COD.8/CRU.3` | `0.00` | `BAb`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, relleno1=cl, espesor=0.00` | Acepta `0.00` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.abertura.023` | `rec_m=0` con `abertura=0.50` dispara `rec_m.COD.23/.24` en `abertura` | `0.50` | `BAb`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, relleno1=cl, espesor=0.50` | Acepta `0.50` | `rec_m.COD.5` · ADVERTENCIA (externa)<br>`rec_m.COD.23` · ADVERTENCIA<br>`rec_m.COD.29` · ADVERTENCIA (externa en `espesor`) | `rec_m.COD.6` · ADVERTENCIA (externa)<br>`rec_m.COD.24` · ADVERTENCIA<br>`rec_m.COD.30` · ADVERTENCIA (externa en `espesor`) | Sí |
| `TC.abertura.024` | `tipo_est1=SE` con `abertura=0.50` y `espesor=0.00` dispara `tipo_est1.COD.11/CRU.5` | `0.50` | `BAb`; `frac_nat=0, frac_buz=(0,0,0), tipo_est1=SE, relleno1=cwf, espesor=0.00` | Acepta `0.50` | `tipo_est1.COD.11` · ADVERTENCIA | `tipo_est1.CRU.5` · ADVERTENCIA | Sí |
| `TC.abertura.025` | `-1` parcial (`abertura=-1`, `espesor=0.00`) con `SE` dispara `espesor.COD.9/CRU.4` en `abertura` | `-1` | `BAb`; `frac_nat=0, frac_buz=(0,0,0), tipo_est1=SE, relleno1=-1, espesor=0.00` | Acepta `-1` | `espesor.COD.9` · ADVERTENCIA | `espesor.CRU.4` · ADVERTENCIA | Sí |
| `TC.abertura.026` | Edición UI: redondeo `12.345 → 12.35`, máximo `9999.99`, rechazo `≥10000` y negativos (solo UI) | `12.345` / `10000.00` / `-0.50` | Edición aislada en grilla `LGG` | Redondea `12.345 → 12.35`; acepta `9999.99`; rechaza `10000.00` y `-0.50` sin clamping | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.abertura.027` | Importar Excel distingue vacío de `-1` y conserva texto inválido (`"abc"`) sin sustituirlo (solo UI) | `(vacío)` / `-1` / `"abc"` | Importación Excel en grilla `LGG` | Vacío queda vacío; `-1` queda `-1`; `"abc"` queda visible con alerta | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 22. `espesor` — Espesor de Mineral de Relleno (mm)

- **Columna BD:** `dbo.LogueoGeotecnicoGeneral.EspesorRelleno`
- **Tipo:** `NUMERIC(10,2)` · **Origen:** ingreso manual / Excel · **Obligatorio:** sí · **Admite `-1`:** sí
- **Unidad y formato:** milímetros (`mm`); `0.00` válido; `-1` = sin información o no aplica.

### 22.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `espesor.OBL.1` / `espesor.OBL.2` | Espesor vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `espesor` |
| `espesor.COD.1` | UI Espesor: redondeo y tope 9999.99 | **Cuando:** confirma edición<br>**Entonces:** redondea a `2` decimales; admite hasta `4` enteros (`9999.99`) o `-1`. | UI | — | — |
| `espesor.COD.2` | UI Espesor: bloqueo de negativos | **Cuando:** ingresa negativo `≠ -1`<br>**Entonces:** rechaza sin pasar a `-1` ni a `0`. | UI | — | — |
| `espesor.COD.3` / `espesor.LIM.1` | Espesor negativo o no numérico | **Cuando:** no está vacío<br>**Entonces:** debe ser número `≥ 0` o `-1` exacto. | Front / Back | `ALERTA` | `espesor` |
| `espesor.COD.4` / `espesor.COD.5` | Espesor sin dato (-1) con estructura | **Dado:** `rec_m > 0`, `lito1 ∉ {OVD, QT}` y `tipo_est1 ≠ SE` válidos<br>**Cuando:** `espesor = -1`<br>**Entonces:** advierte en `espesor`.<br>*Faltante o falla en `rec_m`, `lito1` o `tipo_est1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `espesor` |
| `espesor.COD.6` / `espesor.CRU.1` | Espesor mayor que abertura | **Dado:** `abertura ≥ 0`, `espesor ≥ 0` y `tipo_est1`, `tipo_est2` válidos con ninguno en `{RF, F-10, F+10, SZ, BED, VN}`<br>**Cuando:** `espesor > abertura`<br>**Entonces:** emite alerta en `espesor`.<br>*Faltante, `-1` o falla en algún campo requerido → `INDETERMINADO`.* | Front / Back | `ALERTA` | `espesor` |
| `espesor.COD.7` / `espesor.CRU.2` | Espesor mayor al avance | **Dado:** `0 < a - de ≤ 1.60` y `espesor ≥ 0` válidos<br>**Cuando:** `espesor > (a - de) × 1000`<br>**Entonces:** advierte en `espesor`.<br>*Faltante, `-1` o falla en `de`, `a` o `espesor` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `espesor` |
| `espesor.COD.8` / `espesor.CRU.3` | Espesor 0 con relleno mineral | **Dado:** `rec_m > 0`, `tipo_est1 ≠ SE` y `relleno1` mineral válidos (`∈ {ca, sand, ch, cl, gy, RXF, FBX, GOU, PAT, SIO, QZ, SU, OX, ep}`)<br>**Cuando:** `espesor = 0`<br>**Entonces:** advierte en `espesor`.<br>*Faltante, `-1` o falla en algún campo requerido → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `espesor` |
| `espesor.COD.9` / `espesor.CRU.4` | Marcador -1 parcial entre abertura y espesor | **Dado:** `abertura` y `espesor` válidos<br>**Cuando:** uno vale `-1` y el otro es `≥ 0`<br>**Entonces:** advierte en el campo con `-1`.<br>*Faltante o falla en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `abertura` / `espesor` |

**Reglas externas relacionadas:** `rec_m.COD.29/.30` (`ADVERTENCIA` en `espesor` si `rec_m=0` con `espesor>0`); `tipo_est1.COD.12/CRU.6` (`ADVERTENCIA` en `espesor` si `tipo_est1=SE` con `espesor>0`); `relleno1.COD.7/CRU.3` (`ADVERTENCIA` en `relleno1` si `espesor>0` con `relleno1∈{cwf, -1}`); y en `§21`, `abertura.COD.7/CRU.2` (`ADVERTENCIA` en `abertura` si `espesor>0` con `abertura=0`).

### 22.2. Casos de prueba

**Contexto base `BEs`:** igual que `BAb`, pero con `abertura=1.00` (`Ferrobamba`, fila 1: `de=0.00, a=1.50, rec_m=1.50, rqd_m=0.75, lrf_m=0.00, small_frag_m=0.75, frf=0, frac_nat=3, frac_buz30=1, frac_buz60=1, frac_buz90=1`, `lito1=MZB, lito2=MZB, lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN, tipo_est2=-1`, `intemperismo=MWM`, `abertura=1.00, rugosidad=4, jrc10=10, relleno1=ca, relleno2=-1, agua_obs=CDC`). Cada caso modifica solo lo indicado.

| ID | Caso | `espesor` | Contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|---|
| `TC.espesor.001` | Campo obligatorio vacío en fila 1 | `(vacío)` | `BEs` | Queda vacío | `espesor.OBL.1` · VACIO | `espesor.OBL.2` · VACIO | **No** |
| `TC.espesor.002` | Solo espacios equivale a vacío | `"   "` | `BEs` (Excel) | Queda vacío tras recortar | `espesor.OBL.1` · VACIO | `espesor.OBL.2` · VACIO | **No** |
| `TC.espesor.003` | Campo vacío con `SE`, `OVD` o `rec_m=0` también bloquea | `(vacío)` | `BEs`; `frac_nat=0, frac_buz=(0,0,0), abertura=0.00, relleno1=-1, tipo_est1=SE` (igual en `OVD` o `rec_m=0`) | Queda vacío | `espesor.OBL.1` · VACIO | `espesor.OBL.2` · VACIO | **No** |
| `TC.espesor.004` | Valores numéricos válidos (`0.50`, `1.00`, `1400.00`) | `0.50` | `BEs` (`abertura=1.00`; aplica igual a `1.00` y a `1400.00` con `tipo_est1=F+10, rqd_m=0.35, lrf_m=1.15, small_frag_m=0.00, frf=24, abertura=1400.00`) | Acepta | — | — | Sí |
| `TC.espesor.005` | Límite máximo físico en corrida de `1.60 m` (`1600.00 mm`) | `1600.00` | `BEs`; `a=1.60, rec_m=1.60, rqd_m=0.40, lrf_m=1.20, small_frag_m=0.00, frf=25, tipo_est1=F+10, abertura=1600.00` | Acepta `1600.00` | — | — | Sí |
| `TC.espesor.006` | `0.00` válido con `cwf` o con `SE` | `0.00` | `BEs`; `abertura=0.10, relleno1=cwf` (aplica igual a `tipo_est1=SE, frac_nat=0, frac_buz=(0,0,0), abertura=0.00, relleno1=-1`) | Acepta `0.00` | — | — | Sí |
| `TC.espesor.007` | Negativo distinto de `-1` rechazado sin sustituir por `-1` ni `0` | `-0.01` | `BEs` (aplica igual a `-0.99`, `-1.01`, `-1.50` y `-2.00`) | Rechaza (`espesor.COD.2`; conserva previo) | `espesor.COD.3` · ALERTA | `espesor.LIM.1` · ALERTA | **No** |
| `TC.espesor.008` | Cadena no numérica o guion en Excel (`"0;5"`, `"abc"`, `"-"`) | `"0;5"` | `BEs` (Excel; aplica igual a `"abc"` y `"-"`) | Conserva literal | `espesor.COD.3` · ALERTA | `espesor.LIM.1` · ALERTA | **No** |
| `TC.espesor.009` | Marcador `-1` permitido sin advertencia en `SE`, `OVD/QT` o `rec_m=0` | `-1` | `BEs`; `frac_nat=0, frac_buz=(0,0,0), tipo_est1=SE, abertura=-1, relleno1=-1` (igual en `OVD/OVD/OVD` o `rec_m=0` con `abertura=-1`) | Acepta `-1` | — | — | Sí |
| `TC.espesor.010` | `-1` en roca recuperada con `JN` y `abertura=-1` dispara `COD.4/.5` | `-1` | `BEs`; `abertura=-1` (`tipo_est1=JN, relleno1=ca`) | Acepta `-1` | `abertura.COD.4` · ADVERTENCIA (externa)<br>`espesor.COD.4` · ADVERTENCIA | `abertura.COD.5` · ADVERTENCIA (externa)<br>`espesor.COD.5` · ADVERTENCIA | Sí |
| `TC.espesor.011` | `-1` con `rec_m`, `lito1` o `tipo_est1` vacío o inválido (`INDETERMINADO`) | `-1` | `BEs`; `rec_m=(vacío)`, `abertura=-1` (igual si `lito1=(vacío)` o `tipo_est1=(vacío)`) | Acepta `-1` | — (en `espesor`; `rec_m` falla aparte) | — (en `espesor`; `rec_m` falla aparte) | **No** (por `rec_m`) |
| `TC.espesor.012` | `espesor > abertura` por `0.01 mm` en `JN` (`1.01 > 1.00`) dispara `COD.6/CRU.1` | `1.01` | `BEs` (`tipo_est1=JN, tipo_est2=-1, abertura=1.00`) | Acepta `1.01` | `espesor.COD.6` · ALERTA | `espesor.CRU.1` · ALERTA | **No** |
| `TC.espesor.013` | `espesor > abertura` en `CON`, `DQ` o `SE` también bloquea (`COD.6/CRU.1`) | `1.50` | `BEs`; `tipo_est1=CON, tipo_est2=-1, abertura=1.00` (aplica igual a `DQ`; en `SE` acumula `tipo_est1.COD.12`) | Acepta `1.50` | `espesor.COD.6` · ALERTA | `espesor.CRU.1` · ALERTA | **No** |
| `TC.espesor.014` | Excepción cuando `tipo_est1∈{RF, F-10, F+10, SZ, BED, VN}` | `2.00` | `BEs`; `tipo_est1=F-10, tipo_est2=-1, abertura=1.00` (aplica igual a `RF, SZ, BED, VN`, y a `F+10` con `rqd_m=0.35, lrf_m=1.15, small_frag_m=0.00, frf=24`) | Acepta `2.00` | — | — | Sí |
| `TC.espesor.015` | Excepción heredada cuando la estructura exceptuada está en `tipo_est2` | `2.00` | `BEs`; `tipo_est1=JN, tipo_est2=VN, abertura=1.00` (aplica igual a `RF, F-10, F+10, SZ, BED` en `tipo_est2`) | Acepta `2.00` | — | — | Sí |
| `TC.espesor.016` | `espesor > abertura` con `tipo_est1` o `tipo_est2` vacío o inválido (`INDETERMINADO`) | `2.00` | `BEs`; `tipo_est1=JN, tipo_est2=(vacío)` (o `tipo_est2=FBX`), `abertura=1.00` | Acepta `2.00` | — (en `espesor`; `tipo_est2` falla aparte) | — (en `espesor`; `tipo_est2` falla aparte) | **No** (por `tipo_est2`) |
| `TC.espesor.017` | `espesor > abertura` cuando alguno vale `-1` deja `COD.6/CRU.1` en `INDETERMINADO` | `2.00` | `BEs`; `abertura=-1, tipo_est1=JN` | Acepta `2.00` | `abertura.COD.4` · ADVERTENCIA (externa)<br>`espesor.COD.9` · ADVERTENCIA (en `abertura`) | `abertura.COD.5` · ADVERTENCIA (externa)<br>`espesor.CRU.4` · ADVERTENCIA (en `abertura`) | Sí |
| `TC.espesor.018` | Espesor en límite exacto del avance (`1500.00 mm`) con `F+10` sin advertencia | `1500.00` | `BEs`; `tipo_est1=F+10, rqd_m=0.35, lrf_m=1.15, small_frag_m=0.00, frf=24, abertura=10.00` | Acepta `1500.00` | — | — | Sí |
| `TC.espesor.019` | Espesor supera el avance por `0.01 mm` (`1500.01`) con `F+10` dispara `COD.7/CRU.2` | `1500.01` | `BEs`; `tipo_est1=F+10, rqd_m=0.35, lrf_m=1.15, small_frag_m=0.00, frf=24, abertura=10.00` | Acepta `1500.01` | `espesor.COD.7` · ADVERTENCIA | `espesor.CRU.2` · ADVERTENCIA | Sí |
| `TC.espesor.020` | Espesor `10000.00 mm` vía Excel con `RF` dispara `COD.7/CRU.2` | `10000.00` | `BEs` (Excel); `tipo_est1=RF, abertura=10.00` | Acepta literal en Excel | `espesor.COD.7` · ADVERTENCIA | `espesor.CRU.2` · ADVERTENCIA | Sí |
| `TC.espesor.021` | Caso compuesto: `JN` con `espesor=1600.00 > abertura` y `> avance` acumula `COD.6` y `COD.7` | `1600.00` | `BEs`; `abertura=10.00, tipo_est1=JN` | Acepta `1600.00` | `espesor.COD.6` · ALERTA<br>`espesor.COD.7` · ADVERTENCIA | `espesor.CRU.1` · ALERTA<br>`espesor.CRU.2` · ADVERTENCIA | **No** |
| `TC.espesor.022` | `espesor > 1500` con `a-de>1.60` o `de/a` vacío deja `COD.7/CRU.2` en `INDETERMINADO` | `1800.00` | `BEs`; `a=1.70, rec_m=1.70, rqd_m=0.50, lrf_m=1.20, small_frag_m=0.00, frf=25, tipo_est1=F+10, abertura=10.00` (igual si `de` vacío) | Acepta `1800.00` | — (en `espesor`; `a` falla aparte) | — (en `espesor`; `a` falla aparte) | **No** (por `a`) |
| `TC.espesor.023` | Relleno mineral (`ca`) con `abertura=1.00` y `espesor=0.00` dispara `COD.8/CRU.3` | `0.00` | `BEs` (`abertura=1.00, relleno1=ca`) | Acepta `0.00` | `espesor.COD.8` · ADVERTENCIA | `espesor.CRU.3` · ADVERTENCIA | Sí |
| `TC.espesor.024` | `espesor=0.00` con `rec_m=0` y `cl` (o con `SE` y `ca`) exento de `COD.8/CRU.3` | `0.00` | `BEs`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, abertura=0.00, relleno1=cl` (igual si `SE` con `ca`, aunque dispare `relleno1.COD.6`) | Acepta `0.00` | `rec_m.COD.5` · ADVERTENCIA (externa) | `rec_m.COD.6` · ADVERTENCIA (externa) | Sí |
| `TC.espesor.025` | `espesor=0.00` con `relleno1` vacío o inválido deja `COD.8/CRU.3` en `INDETERMINADO` | `0.00` | `BEs`; `relleno1=(vacío)` (o `MO`) | Acepta `0.00` | — (en `espesor`; `relleno1` falla aparte) | — (en `espesor`; `relleno1` falla aparte) | **No** (por `relleno1`) |
| `TC.espesor.026` | `-1` parcial (`abertura=0.00`, `espesor=-1`) con `SE` dispara solo `COD.9/CRU.4` | `-1` | `BEs`; `frac_nat=0, frac_buz=(0,0,0), tipo_est1=SE, abertura=0.00, relleno1=-1` | Acepta `-1` | `espesor.COD.9` · ADVERTENCIA (en `espesor`) | `espesor.CRU.4` · ADVERTENCIA (en `espesor`) | Sí |
| `TC.espesor.027` | `-1` parcial en roca con `JN` (`abertura=1.00`, `espesor=-1`) acumula `COD.4/.5` y `COD.9/CRU.4` | `-1` | `BEs` (`abertura=1.00, tipo_est1=JN, relleno1=ca`) | Acepta `-1` | `espesor.COD.4` · ADVERTENCIA<br>`espesor.COD.9` · ADVERTENCIA | `espesor.COD.5` · ADVERTENCIA<br>`espesor.CRU.4` · ADVERTENCIA | Sí |
| `TC.espesor.028` | `rec_m=0` con `espesor=0.50` dispara `rec_m.COD.29/.30` en `espesor` | `0.50` | `BEs`; `LMT/LMT/LMT_M, rec_m=0, rqd_m=0, lrf_m=0, small_frag_m=0, frac_nat=0, frac_buz=(0,0,0), res=-1, tipo_est1=-1, abertura=0.50, relleno1=cl` | Acepta `0.50` | `rec_m.COD.5` · ADVERTENCIA (externa)<br>`rec_m.COD.23` · ADVERTENCIA (externa en `abertura`)<br>`rec_m.COD.29` · ADVERTENCIA | `rec_m.COD.6` · ADVERTENCIA (externa)<br>`rec_m.COD.24` · ADVERTENCIA (externa en `abertura`)<br>`rec_m.COD.30` · ADVERTENCIA | Sí |
| `TC.espesor.029` | `tipo_est1=SE` con `abertura=0.50` y `espesor=0.50` dispara `tipo_est1.COD.12/CRU.6` | `0.50` | `BEs`; `frac_nat=0, frac_buz=(0,0,0), tipo_est1=SE, abertura=0.50, relleno1=-1` | Acepta `0.50` | `tipo_est1.COD.11` · ADVERTENCIA (externa)<br>`tipo_est1.COD.12` · ADVERTENCIA<br>`relleno1.COD.7` · ADVERTENCIA (externa) | `tipo_est1.CRU.5` · ADVERTENCIA (externa)<br>`tipo_est1.CRU.6` · ADVERTENCIA<br>`relleno1.CRU.3` · ADVERTENCIA (externa) | Sí |
| `TC.espesor.030` | Edición UI: redondeo `0.125 → 0.13`, máximo `9999.99`, rechazo `≥10000` y negativos (solo UI) | `0.125` / `10000.00` / `-0.50` | Edición aislada en grilla `LGG` | Redondea `0.125 → 0.13`; acepta `9999.99`; rechaza `10000.00` y `-0.50` sin clamping | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |
| `TC.espesor.031` | Importar Excel distingue vacío de `-1` y conserva texto inválido (`"0;5"`) sin sustituirlo (solo UI) | `(vacío)` / `-1` / `"0;5"` | Importación Excel en grilla `LGG` | Vacío queda vacío; `-1` queda `-1`; `"0;5"` queda visible con alerta | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 23. `rugosidad` — Rugosidad de discontinuidades (1 a 9)

**Columna BD:** `dbo.LogueoGeotecnicoGeneral.Rugosidad` · **Tipo SQL:** `VARCHAR(50)` · **Origen:** ingreso manual / Excel (`1..9` entero o `-1`, sin decimales; recortar espacios externos).

### 23.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `rugosidad.OBL.1` / `rugosidad.OBL.2` | Rugosidad vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `rugosidad` |
| `rugosidad.COD.1` | UI Rugosidad: enteros 1–9 y carga Excel | **Cuando:** edita en UI<br>**Entonces:** admite enteros `1..9` o `-1`, y rechaza `0`, decimales (sin redondear ni truncar), `> 9`, negativos `≠ -1` y texto.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin ajustarlo a `0`. | UI | `UI` | `rugosidad` |
| `rugosidad.COD.2` / `rugosidad.LIM.1` | Rugosidad fuera de dominio (1–9 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser entero en `{1, 2, 3, 4, 5, 6, 7, 8, 9}` o `-1` (acepta `4.0`; rechaza `0`, decimales no enteros, `> 9`, negativos `≠ -1` y texto). | Front / Back | `ALERTA` | `rugosidad` |
| `rugosidad.COD.3` / `rugosidad.COD.4` | Rugosidad sin dato (-1) con estructura | **Dado:** `rec_m > 0`, `lito1 ∉ {OVD, QT}` y `tipo_est1 ≠ SE` válidos<br>**Cuando:** `rugosidad = -1`<br>**Entonces:** advierte en `rugosidad`.<br>*Faltante o falla en `rec_m`, `lito1` o `tipo_est1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `rugosidad` |

**Reglas externas relacionadas:** `rec_m.COD.25 / rec_m.COD.26` (`ADVERTENCIA` en `rugosidad` si `rec_m = 0` con `rugosidad ∈ {1..9}`); `jrc10.COD.6 / CRU.1` (tabla `Rug./JRC`) y `jrc10.COD.7 / CRU.2` (`-1` parcial con `jrc10`) en §24.

### 23.2. Casos de prueba
Base común (`BRg`): proyecto `Ferrobamba`, fila 1 (`de=0.00`, `a=1.50`, `rec_m=1.50`, `rqd_m=0.75`, `lrf_m=0.00`, `small_frag_m=0.75`, `frf=0`, `frac_nat=3`, `frac_buz30=1`, `frac_buz60=1`, `frac_buz90=1`), `lito1=MZB`, `lito2=MZB`, `lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN`, `tipo_est2=-1`, `intemperismo=MWM`, `relleno1=ca`, `relleno2=-1`, `abertura=1.00`, `espesor=0.50`, `agua_obs=CDC`, `jrc10=13`.

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.rugosidad.001` | Celda vacía | `BRg`, `rugosidad=""` | — | `VACIO` en `rugosidad` (`rugosidad.OBL.1/.2`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `VACIO` (`rugosidad.OBL.1/.2`); `INDETERMINADO` | No |
| `TC.rugosidad.002` | Solo espacios en blanco | `BRg`, `rugosidad="   "` | Recorta a vacío | `VACIO` en `rugosidad` (`rugosidad.OBL.1/.2`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `VACIO` (`rugosidad.OBL.1/.2`); `INDETERMINADO` | No |
| `TC.rugosidad.003` | Vacío con `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `jrc10=-1`, `agua_obs=-1`, `rugosidad=""` | — | `VACIO` en `rugosidad` (`rugosidad.OBL.1/.2`); `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa); `INDETERMINADO` (`jrc10.COD.7/.CRU.2`) | `VACIO` (`rugosidad.OBL.1/.2`); `ADVERTENCIA` (`rec_m.COD.6`); `INDETERMINADO` | No |
| `TC.rugosidad.004` | Vacío con `OVD` o `QT` | `lito1=OVD`, `lito2=OVD`, `lito3=OVD`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `jrc10=-1`, `agua_obs=-1`, `rugosidad=""` | — | `VACIO` en `rugosidad` (`rugosidad.OBL.1/.2`); `INDETERMINADO` (`jrc10.COD.7/.CRU.2`) | `VACIO` (`rugosidad.OBL.1/.2`); `INDETERMINADO` | No |
| `TC.rugosidad.005` | Vacío con `tipo_est1=SE` | `BRg` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `jrc10=-1`, `rugosidad=""` | — | `VACIO` en `rugosidad` (`rugosidad.OBL.1/.2`); `INDETERMINADO` (`jrc10.COD.7/.CRU.2`) | `VACIO` (`rugosidad.OBL.1/.2`); `INDETERMINADO` | No |
| `TC.rugosidad.006` | Mínimo válido `1` | `BRg`, `rugosidad=1`, `jrc10=19` | Acepta `1` | — | — | Sí |
| `TC.rugosidad.007` | Intermedio válido con espacios externos | `BRg`, `rugosidad=" 4 "` | Recorta espacios externos (`"4"`) | — | — | Sí |
| `TC.rugosidad.008` | Máximo válido `9` | `BRg`, `rugosidad=9`, `jrc10=3` | Acepta `9` | — | — | Sí |
| `TC.rugosidad.009` | Representación entera `"4.0"` desde Excel | `BRg`, carga Excel `rugosidad="4.0"` | Conserva sin truncar | — | — | Sí |
| `TC.rugosidad.010` | Valor `0` fuera de rango | `BRg`, `rugosidad=0` | Manual rechaza `0` (`rugosidad.COD.1`); Excel conserva `0` | `ALERTA` en `rugosidad` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` | No |
| `TC.rugosidad.011` | Decimal no entero `4.5` | `BRg`, `rugosidad=4.5` | Manual rechaza decimal sin redondear ni truncar (`rugosidad.COD.1`); Excel conserva `4.5` | `ALERTA` en `rugosidad` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` | No |
| `TC.rugosidad.012` | Entero `> 9` (`10`) | `BRg`, `rugosidad=10` | Manual rechaza `>9` (`rugosidad.COD.1`); Excel conserva `10` | `ALERTA` en `rugosidad` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` | No |
| `TC.rugosidad.013` | Negativo inválido `-2` | `BRg`, `rugosidad=-2` | Manual rechaza negativo `≠ -1` sin convertir a `0` (`rugosidad.COD.1`); Excel conserva `-2` | `ALERTA` en `rugosidad` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` | No |
| `TC.rugosidad.014` | Texto fuera de catálogo en Excel | `BRg`, carga Excel `rugosidad="RUG"` | Carga Excel conserva `"RUG"` | `ALERTA` en `rugosidad` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` (`rugosidad.COD.2/.LIM.1`); `INDETERMINADO` | No |
| `TC.rugosidad.015` | `-1` con `rec_m > 0`, `MZB` y `tipo_est1=JN` | `BRg`, `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | `ADVERTENCIA` en `rugosidad` (`rugosidad.COD.3/.4`); `ADVERTENCIA` en `jrc10` (`jrc10.COD.4/.5`) | `ADVERTENCIA` (`rugosidad.COD.3/.4`, `jrc10.COD.4/.5`) | Sí |
| `TC.rugosidad.016` | `-1` con `rec_m > 0`, `MZB` y `tipo_est1=-1` | `BRg` con `tipo_est1=-1`, `frac_nat=0`, `frac_buz=(0,0,0)`, `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | `ADVERTENCIA` en `rugosidad` (`rugosidad.COD.3/.4`); `ADVERTENCIA` en `jrc10` (`jrc10.COD.4/.5`); `ADVERTENCIA` en `tipo_est1` (`tipo_est1.COD.3`, externa) | `ADVERTENCIA` (`rugosidad.COD.3/.4`, `jrc10.COD.4/.5`, `tipo_est1.COD.4`) | Sí |
| `TC.rugosidad.017` | `-1` permitido cuando `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1` | Acepta `-1` | `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `ADVERTENCIA` (`rec_m.COD.6`, externa) | Sí |
| `TC.rugosidad.018` | `-1` permitido cuando `lito1=OVD` (`rec_m > 0`) | `lito1=OVD`, `lito2=OVD`, `lito3=OVD`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1` | Acepta `-1` | — | — | Sí |
| `TC.rugosidad.019` | `-1` permitido cuando `lito1=QT` (`rec_m > 0`) | `lito1=QT`, `lito2=QT`, `lito3=QT`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1` | Acepta `-1` | — | — | Sí |
| `TC.rugosidad.020` | `-1` permitido cuando `tipo_est1=SE` (`rec_m > 0`) | `BRg` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | — | — | Sí |
| `TC.rugosidad.021` | `tipo_est1=SE` con valor positivo compatible | `BRg` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=1`, `jrc10=19` | Acepta `1` | — | — | Sí |
| `TC.rugosidad.022` | `-1` con `rec_m` vacío | `BRg`, `rec_m=""`, `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | `VACIO` en `rec_m`; `INDETERMINADO` (`rugosidad.COD.3/.4`, `jrc10.COD.4/.5`) | `VACIO` en `rec_m`; `INDETERMINADO` | No |
| `TC.rugosidad.023` | `-1` con `lito1` inválido | `BRg`, `lito1="XYZ"`, `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | `ALERTA` en `lito1`; `INDETERMINADO` (`rugosidad.COD.3/.4`, `jrc10.COD.4/.5`) | `ALERTA` en `lito1`; `INDETERMINADO` | No |
| `TC.rugosidad.024` | `-1` con `tipo_est1` inválido | `BRg`, `tipo_est1="INV"`, `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | `ALERTA` en `tipo_est1`; `INDETERMINADO` (`rugosidad.COD.3/.4`, `jrc10.COD.4/.5`) | `ALERTA` en `tipo_est1`; `INDETERMINADO` | No |
| `TC.rugosidad.025` | `rugosidad ∈ {1..9}` con `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=4`, `jrc10=13`, `agua_obs=-1` | Acepta `4` | `ADVERTENCIA` en `rugosidad` (`rec_m.COD.25`); `ADVERTENCIA` en `jrc10` (`rec_m.COD.27`); `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `ADVERTENCIA` (`rec_m.COD.26`, `rec_m.COD.28`, `rec_m.COD.6`) | Sí |
| `TC.rugosidad.026` | Importación Excel distingue vacío de `-1` y conserva inválidos sin reemplazar por `1` (solo UI) | Importación Excel en grilla `LGG`: `(vacío)` / `-1` / `"0"` / `"4.5"` / `"RUG"` | Vacío queda vacío; `-1` queda `-1`; `"0"`, `"4.5"` y `"RUG"` quedan visibles con alerta | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 24. `jrc10` — Coeficiente de rugosidad de Barton JRC10 (0 a 20)

**Columna BD:** `dbo.LogueoGeotecnicoGeneral.JRC10` · **Tipo SQL:** `NUMERIC(5,2)` · **Origen:** ingreso manual / Excel (`0.00..20.00` o `-1`).

**Tabla oficial `Rug./JRC` (`Validacion_logueo_con _formuls.xlsx`, `DATOS LG!F4:H13`):**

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

### 24.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `jrc10.OBL.1` / `jrc10.OBL.2` | JRC10 vacío | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `jrc10` |
| `jrc10.COD.1` | UI JRC10: redondeo y tope 99.99 | **Cuando:** confirma en UI<br>**Entonces:** redondea a `2` decimales; admite hasta `2` enteros (`0.00` a `99.99`) o `-1`. | UI | `UI` | `jrc10` |
| `jrc10.COD.2` | UI JRC10: bloqueo negativos y carga Excel | **Cuando:** ingresa negativo `≠ -1` en UI<br>**Entonces:** rechaza sin sustituir.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin pasar vacíos, `-1` ni texto a `0` o `10`. | UI | `UI` | `jrc10` |
| `jrc10.COD.3` / `jrc10.LIM.1` | JRC10 fuera de dominio (0–20 o -1) | **Cuando:** no está vacío<br>**Entonces:** debe ser número entre `0` y `20`, o `-1` exacto. | Front / Back | `ALERTA` | `jrc10` |
| `jrc10.COD.4` / `jrc10.COD.5` | JRC10 sin dato (-1) con estructura | **Dado:** `rec_m > 0`, `lito1 ∉ {OVD, QT}` y `tipo_est1 ≠ SE` válidos<br>**Cuando:** `jrc10 = -1`<br>**Entonces:** advierte en `jrc10`.<br>*Faltante o falla en `rec_m`, `lito1` o `tipo_est1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `jrc10` |
| `jrc10.COD.6` / `jrc10.CRU.1` | JRC10 no corresponde a Rugosidad | **Dado:** `rugosidad ∈ {1..9}` y `0 ≤ jrc10 ≤ 20` válidos<br>**Cuando:** `jrc10` no coincide con la tabla `Rug./JRC` para esa `rugosidad`<br>**Entonces:** advierte en `jrc10`.<br>*Faltante, `-1` o falla en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `jrc10` |
| `jrc10.COD.7` / `jrc10.CRU.2` | Marcador -1 parcial entre Rugosidad y JRC10 | **Dado:** `rugosidad` y `jrc10` válidos (`-1` o `≥ 0`)<br>**Cuando:** uno vale `-1` y el otro es `≥ 0` (`1..9` o `0..20`)<br>**Entonces:** advierte en el campo con `-1`.<br>*Faltante o falla en alguno → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `rugosidad` / `jrc10` (campo con `-1`) |

**Reglas externas relacionadas:** `rec_m.COD.27 / rec_m.COD.28` (`ADVERTENCIA` en `jrc10` si `rec_m = 0` con `0 ≤ jrc10 ≤ 20`); `rugosidad.COD.3 / .4` en §23.

### 24.2. Casos de prueba
Base común (`BJrc`): proyecto `Ferrobamba`, fila 1 (`de=0.00`, `a=1.50`, `rec_m=1.50`, `rqd_m=0.75`, `lrf_m=0.00`, `small_frag_m=0.75`, `frf=0`, `frac_nat=3`, `frac_buz30=1`, `frac_buz60=1`, `frac_buz90=1`), `lito1=MZB`, `lito2=MZB`, `lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN`, `tipo_est2=-1`, `intemperismo=MWM`, `relleno1=ca`, `relleno2=-1`, `abertura=1.00`, `espesor=0.50`, `agua_obs=CDC`, `rugosidad=4`.

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.jrc10.001` | Celda vacía | `BJrc`, `jrc10=""` | No convierte vacío a `0` ni a `10` | `VACIO` en `jrc10` (`jrc10.OBL.1/.2`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `VACIO` (`jrc10.OBL.1/.2`); `INDETERMINADO` | No |
| `TC.jrc10.002` | Solo espacios en blanco | `BJrc`, `jrc10="   "` | Recorta a vacío | `VACIO` en `jrc10` (`jrc10.OBL.1/.2`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `VACIO` (`jrc10.OBL.1/.2`); `INDETERMINADO` | No |
| `TC.jrc10.003` | Vacío con `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `agua_obs=-1`, `jrc10=""` | — | `VACIO` en `jrc10` (`jrc10.OBL.1/.2`); `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa); `INDETERMINADO` (`jrc10.COD.7/.CRU.2`) | `VACIO` (`jrc10.OBL.1/.2`); `ADVERTENCIA` (`rec_m.COD.6`); `INDETERMINADO` | No |
| `TC.jrc10.004` | Vacío con `OVD` o `QT` | `lito1=QT`, `lito2=QT`, `lito3=QT`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `agua_obs=-1`, `jrc10=""` | — | `VACIO` en `jrc10` (`jrc10.OBL.1/.2`); `INDETERMINADO` (`jrc10.COD.7/.CRU.2`) | `VACIO` (`jrc10.OBL.1/.2`); `INDETERMINADO` | No |
| `TC.jrc10.005` | Vacío con `tipo_est1=SE` | `BJrc` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=""` | — | `VACIO` en `jrc10` (`jrc10.OBL.1/.2`); `INDETERMINADO` (`jrc10.COD.7/.CRU.2`) | `VACIO` (`jrc10.OBL.1/.2`); `INDETERMINADO` | No |
| `TC.jrc10.006` | Par válido mínimo (`9 × 1`) | `BJrc` con `rugosidad=9`, `jrc10=1` | Acepta `1` | — | — | Sí |
| `TC.jrc10.007` | Par válido medio (`4 × 11`) | `BJrc`, `jrc10=11` | Acepta `11` | — | — | Sí |
| `TC.jrc10.008` | Par válido máximo (`1 × 19`) | `BJrc` con `rugosidad=1`, `jrc10=19` | Acepta `19` | — | — | Sí |
| `TC.jrc10.009` | Par válido con decimales `13.00` | `BJrc`, `jrc10=13.00` | Acepta `13.00` | — | — | Sí |
| `TC.jrc10.010` | Redondeo manual a 2 decimales | `BJrc`, ingreso manual `13.004` | Al confirmar redondea a `13.00` (`jrc10.COD.1`) | — | — | Sí |
| `TC.jrc10.011` | Mínimo de dominio `0` (discrepante con `9`) | `BJrc` con `rugosidad=9`, `jrc10=0` | Acepta `0` | `ADVERTENCIA` en `jrc10` (`jrc10.COD.6/.CRU.1`) | `ADVERTENCIA` (`jrc10.COD.6/.CRU.1`) | Sí |
| `TC.jrc10.012` | Máximo de dominio `20` (discrepante con `1`) | `BJrc` con `rugosidad=1`, `jrc10=20` | Acepta `20` | `ADVERTENCIA` en `jrc10` (`jrc10.COD.6/.CRU.1`) | `ADVERTENCIA` (`jrc10.COD.6/.CRU.1`) | Sí |
| `TC.jrc10.013` | Fuera de rango superior `20.01` | `BJrc` con `rugosidad=1`, `jrc10=20.01` | Admite hasta `2` enteros (`jrc10.COD.1`) sin recortar a `20` | `ALERTA` en `jrc10` (`jrc10.COD.3/.LIM.1`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` (`jrc10.COD.3/.LIM.1`); `INDETERMINADO` | No |
| `TC.jrc10.014` | Negativo inválido `-2` | `BJrc`, `jrc10=-2` | Manual rechaza negativo `≠ -1` (`jrc10.COD.2`); Excel conserva `-2` | `ALERTA` en `jrc10` (`jrc10.COD.3/.LIM.1`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` (`jrc10.COD.3/.LIM.1`); `INDETERMINADO` | No |
| `TC.jrc10.015` | Texto fuera de rango en Excel | `BJrc`, carga Excel `jrc10="ABC"` | Carga Excel conserva `"ABC"` sin convertir a `0` ni a `10` | `ALERTA` en `jrc10` (`jrc10.COD.3/.LIM.1`); `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` (`jrc10.COD.3/.LIM.1`); `INDETERMINADO` | No |
| `TC.jrc10.016` | Incompatibilidad clásica (`1 × 13`) | `BJrc` con `rugosidad=1`, `jrc10=13` | Acepta `13` | `ADVERTENCIA` en `jrc10` (`jrc10.COD.6/.CRU.1`) | `ADVERTENCIA` (`jrc10.COD.6/.CRU.1`) | Sí |
| `TC.jrc10.017` | Valor intermedio decimal (`4 × 12.50`) | `BJrc`, `jrc10=12.50` | Acepta `12.50` | `ADVERTENCIA` en `jrc10` (`jrc10.COD.6/.CRU.1`) | `ADVERTENCIA` (`jrc10.COD.6/.CRU.1`) | Sí |
| `TC.jrc10.018` | Límite estricto `1 × 17` (solo admite `19`) | `BJrc` con `rugosidad=1`, `jrc10=17` | Acepta `17` | `ADVERTENCIA` en `jrc10` (`jrc10.COD.6/.CRU.1`) | `ADVERTENCIA` (`jrc10.COD.6/.CRU.1`) | Sí |
| `TC.jrc10.019` | `-1` en ambos campos con `rec_m > 0`, `MZB` y `JN` | `BJrc` con `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | `ADVERTENCIA` en `jrc10` (`jrc10.COD.4/.5`); `ADVERTENCIA` en `rugosidad` (`rugosidad.COD.3/.4`) | `ADVERTENCIA` (`jrc10.COD.4/.5`, `rugosidad.COD.3/.4`) | Sí |
| `TC.jrc10.020` | `-1` permitido cuando `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1` | Acepta `-1` | `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `ADVERTENCIA` (`rec_m.COD.6`, externa) | Sí |
| `TC.jrc10.021` | `-1` permitido cuando `lito1=OVD` o `QT` (`rec_m > 0`) | `lito1=OVD`, `lito2=OVD`, `lito3=OVD`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1` | Acepta `-1` | — | — | Sí |
| `TC.jrc10.022` | `-1` permitido cuando `tipo_est1=SE` (`rec_m > 0`) | `BJrc` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | — | — | Sí |
| `TC.jrc10.023` | `-1` parcial en `jrc10` en roca normal | `BJrc`, `jrc10=-1` | Acepta `-1` | `ADVERTENCIA` en `jrc10` (`jrc10.COD.4/.5`, `jrc10.COD.7/.CRU.2`) | `ADVERTENCIA` (`jrc10.COD.4/.5`, `jrc10.COD.7/.CRU.2`) | Sí |
| `TC.jrc10.024` | `-1` parcial en `jrc10` aislado con `tipo_est1=SE` | `BJrc` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=4`, `jrc10=-1` | Acepta `-1` | `ADVERTENCIA` en `jrc10` (`jrc10.COD.7/.CRU.2`) | `ADVERTENCIA` (`jrc10.COD.7/.CRU.2`) | Sí |
| `TC.jrc10.025` | `-1` parcial en `rugosidad` aislado con `tipo_est1=SE` | `BJrc` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=13` | Acepta `-1` | `ADVERTENCIA` en `rugosidad` (`jrc10.COD.7/.CRU.2`) | `ADVERTENCIA` (`jrc10.COD.7/.CRU.2`) | Sí |
| `TC.jrc10.026` | Paridad `-1` con `rugosidad` vacío | `BJrc`, `rugosidad=""`, `jrc10=-1` | Acepta `-1` | `VACIO` en `rugosidad`; `ADVERTENCIA` en `jrc10` (`jrc10.COD.4/.5`); `INDETERMINADO` (`jrc10.COD.7/.CRU.2`) | `VACIO` en `rugosidad`; `ADVERTENCIA`; `INDETERMINADO` | No |
| `TC.jrc10.027` | Coherencia `×` y paridad `-1` con `rugosidad` inválido | `BJrc`, `rugosidad=10`, `jrc10=13` | — | `ALERTA` en `rugosidad`; `INDETERMINADO` (`jrc10.COD.6/.CRU.1`, `.7/.CRU.2`) | `ALERTA` en `rugosidad`; `INDETERMINADO` | No |
| `TC.jrc10.028` | `-1` con `lito1` vacío | `BJrc`, `lito1=""`, `rugosidad=-1`, `jrc10=-1` | Acepta `-1` | `VACIO` en `lito1`; `INDETERMINADO` (`jrc10.COD.4/.5`, `rugosidad.COD.3/.4`) | `VACIO` en `lito1`; `INDETERMINADO` | No |
| `TC.jrc10.029` | `jrc10 ≥ 0` con `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=4`, `jrc10=13`, `agua_obs=-1` | Acepta `13` | `ADVERTENCIA` en `jrc10` (`rec_m.COD.27`); `ADVERTENCIA` en `rugosidad` (`rec_m.COD.25`); `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `ADVERTENCIA` (`rec_m.COD.28`, `rec_m.COD.26`, `rec_m.COD.6`) | Sí |
| `TC.jrc10.030` | Importación Excel distingue vacío de `-1` y conserva texto inválido (`"12;5"`) sin sustituir por `0` ni `10` (solo UI) | Importación Excel en grilla `LGG`: `(vacío)` / `-1` / `"12;5"` | Vacío queda vacío; `-1` queda `-1`; `"12;5"` queda visible con alerta | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 25. `agua_obs` — Presencia de Agua Subterránea (ISRM)

**Columna BD:** `dbo.LogueoGeotecnicoGeneral.PresenciaAgua` · **Tipo SQL:** `VARCHAR(50)` · **Origen:** selector cerrado / Excel (`{CDC, DPH, WTM, DGE, FGF}` o `-1`; `CDC`: completamente seco; `DPH`: apenas húmedo; `WTM`: mojado / goteo; `DGE`: presión moderada; `FGF`: flujo continuo; `-1`: sin información; antes de validar, recortar espacios externos y pasar a mayúsculas).

### 25.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `agua_obs.OBL.1` / `agua_obs.OBL.2` | Agua vacía | **Entonces:** no debe estar vacío; acepta `-1`. | Front / Back | `VACIO` | `agua_obs` |
| `agua_obs.LIM.1` | UI Agua: lista cerrada y carga Excel | **Cuando:** edita en UI<br>**Entonces:** ofrece solo `{CDC, DPH, WTM, DGE, FGF, -1}` y distingue vacío de `-1`.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor tal cual, sin cambiar vacíos, `-1` ni inválidos por `CDC`. | UI | `UI` | `agua_obs` |
| `agua_obs.COD.1` / `agua_obs.COD.2` | Agua fuera de catálogo ISRM | **Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{CDC, DPH, WTM, DGE, FGF, -1}`. | Front / Back | `ALERTA` | `agua_obs` |
| `agua_obs.COD.3` / `agua_obs.COD.4` | Agua sin dato (-1) en roca | **Dado:** `rec_m > 0` y `lito1 ∉ {OVD, QT}` válidos (incluso con `tipo_est1 = SE`)<br>**Cuando:** `agua_obs = -1`<br>**Entonces:** advierte en `agua_obs`.<br>*Faltante o falla en `rec_m` o `lito1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `agua_obs` |

**Exclusión en LGG:** no se exige umbral fijo de profundidad (`92 m / 97 m`) contra `agua_obs` (ver §30.3 sobre eventual cruce con nivel freático por sondaje).

### 25.2. Casos de prueba
Base común (`BAg`): proyecto `Ferrobamba`, fila 1 (`de=0.00`, `a=1.50`, `rec_m=1.50`, `rqd_m=0.75`, `lrf_m=0.00`, `small_frag_m=0.75`, `frf=0`, `frac_nat=3`, `frac_buz30=1`, `frac_buz60=1`, `frac_buz90=1`), `lito1=MZB`, `lito2=MZB`, `lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN`, `tipo_est2=-1`, `intemperismo=MWM`, `relleno1=ca`, `relleno2=-1`, `abertura=1.00`, `espesor=0.50`, `rugosidad=4`, `jrc10=13`.

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.agua_obs.001` | Celda vacía | `BAg`, `agua_obs=""` | No sustituye por `CDC` | `VACIO` en `agua_obs` (`agua_obs.OBL.1/.2`) | `VACIO` (`agua_obs.OBL.1/.2`) | No |
| `TC.agua_obs.002` | Solo espacios en blanco | `BAg`, `agua_obs="   "` | Recorta a vacío | `VACIO` en `agua_obs` (`agua_obs.OBL.1/.2`) | `VACIO` (`agua_obs.OBL.1/.2`) | No |
| `TC.agua_obs.003` | Vacío con `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=""` | — | `VACIO` en `agua_obs` (`agua_obs.OBL.1/.2`); `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `VACIO` (`agua_obs.OBL.1/.2`); `ADVERTENCIA` (`rec_m.COD.6`) | No |
| `TC.agua_obs.004` | Vacío con `OVD` o `QT` | `lito1=OVD`, `lito2=OVD`, `lito3=OVD`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=""` | — | `VACIO` en `agua_obs` (`agua_obs.OBL.1/.2`) | `VACIO` (`agua_obs.OBL.1/.2`) | No |
| `TC.agua_obs.005` | Vacío con `tipo_est1=SE` | `BAg` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=""` | — | `VACIO` en `agua_obs` (`agua_obs.OBL.1/.2`) | `VACIO` (`agua_obs.OBL.1/.2`) | No |
| `TC.agua_obs.006` | Cinco códigos válidos del catálogo | `BAg`, `agua_obs=CDC` (aplica igual a `DPH`, `WTM`, `DGE` y `FGF`) | Acepta selección | — | — | Sí |
| `TC.agua_obs.007` | Minúsculas y espacios externos en Excel | `BAg`, carga Excel `agua_obs=" dph "` | Normaliza a `DPH` | — | — | Sí |
| `TC.agua_obs.008` | `FGF` somero y `CDC` profundo | `BAg`, `agua_obs=FGF` en fila 1 (`a=1.50`), o `agua_obs=CDC` en fila 80 continua (`de=118.50`, `a=120.00`) | Acepta | — | — | Sí |
| `TC.agua_obs.009` | Código de otro catálogo ingresado por error | `BAg`, carga Excel `agua_obs="MWM"` (o `"SECO"`) | Conserva valor original sin pasar a `CDC` (`agua_obs.LIM.1`) | `ALERTA` en `agua_obs` (`agua_obs.COD.1/.2`) | `ALERTA` (`agua_obs.COD.1/.2`) | No |
| `TC.agua_obs.010` | Texto libre, espacios internos o número | `BAg`, carga Excel `agua_obs="C DC"` (aplica igual a `"H2O"`, `"0"`, `"-2"`) | Conserva valor original sin pasar a `CDC` | `ALERTA` en `agua_obs` (`agua_obs.COD.1/.2`) | `ALERTA` (`agua_obs.COD.1/.2`) | No |
| `TC.agua_obs.011` | `-1` en roca recuperada con `tipo_est1=JN` | `BAg`, `agua_obs=-1` | Acepta `-1` | `ADVERTENCIA` en `agua_obs` (`agua_obs.COD.3/.4`) | `ADVERTENCIA` (`agua_obs.COD.3/.4`) | Sí |
| `TC.agua_obs.012` | `-1` en roca recuperada con `tipo_est1=SE` | `BAg` con `tipo_est1=SE`, `frac_nat=0`, `frac_buz=(0,0,0)`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1` | Acepta `-1` | `ADVERTENCIA` en `agua_obs` (`agua_obs.COD.3/.4`) | `ADVERTENCIA` (`agua_obs.COD.3/.4`) | Sí |
| `TC.agua_obs.013` | `-1` permitido cuando `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1` | Acepta `-1` | `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `ADVERTENCIA` (`rec_m.COD.6`, externa) | Sí |
| `TC.agua_obs.014` | `-1` permitido cuando `lito1=OVD` o `QT` (`rec_m > 0`) | `lito1=QT`, `lito2=QT`, `lito3=QT`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1` | Acepta `-1` | — | — | Sí |
| `TC.agua_obs.015` | Agua positiva cuando `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=FGF` | Acepta `FGF` | `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `ADVERTENCIA` (`rec_m.COD.6`, externa) | Sí |
| `TC.agua_obs.016` | Agua positiva cuando `lito1=OVD` o `QT` | `lito1=OVD`, `lito2=OVD`, `lito3=OVD`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=CDC` | Acepta `CDC` | — | — | Sí |
| `TC.agua_obs.017` | `-1` con `rec_m` vacío | `BAg`, `rec_m=""`, `agua_obs=-1` | Acepta `-1` | `VACIO` en `rec_m`; `INDETERMINADO` (`agua_obs.COD.3/.4`) | `VACIO` en `rec_m`; `INDETERMINADO` | No |
| `TC.agua_obs.018` | `-1` con `lito1` inválido | `BAg`, `lito1="XYZ"`, `agua_obs=-1` | Acepta `-1` | `ALERTA` en `lito1`; `INDETERMINADO` (`agua_obs.COD.3/.4`) | `ALERTA` en `lito1`; `INDETERMINADO` | No |
| `TC.agua_obs.019` | Código inválido suspende advertencia de `-1` | `BAg`, carga Excel `agua_obs="SECO"` | Conserva `"SECO"` | `ALERTA` en `agua_obs` (`agua_obs.COD.1/.2`) | `ALERTA` (`agua_obs.COD.1/.2`) | No |
| `TC.agua_obs.020` | Importación Excel distingue vacío de `-1` y conserva inválidos sin pasar a `CDC` (solo UI) | Importación Excel en grilla `LGG`: `(vacío)` / `-1` / `"MWM"` / `"SECO"` | Vacío queda vacío; `-1` queda `-1`; `"MWM"` y `"SECO"` quedan visibles con alerta | No evaluado (solo UI) | No evaluado (solo UI) | No evaluado (solo UI) |

---
## 26. `turno` — Turno de Operación (Opcional)

**Estado actual en BD y UI:** columna opcional retirada de `dbo.LogueoGeotecnicoGeneral`, `CorridaSchema` y de la grilla de corridas LGG (el turno del sondaje vive a nivel de cabecera en `dbo.Sondajes.TurnoID`, selector `D` / `N` en Collar). Las reglas de esta sección aplican al importar a grilla sin asignar turno por corrida (`UI`) y al auditar planillas Excel LGG que contengan columna `Turno` (`Back`).

### 26.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `turno.COD.1` | UI Turno: campo retirado de grilla LGG | **Entonces:** no muestra ni edita `turno` por fila; al importar Excel a corridas no asigna `D`. | UI | `UI` | `—` |
| `turno.OBL.1` | Turno opcional en Excel | **Dado:** Excel con columna `Turno`<br>**Entonces:** es opcional; permite celda vacía. | Back | `—` | `—` |
| `turno.LIM.1` | Turno fuera de catálogo | **Dado:** Excel con columna `Turno`<br>**Cuando:** no está vacío<br>**Entonces:** debe pertenecer a `{D, N, TD, TN}` tras recortar espacios y pasar a mayúsculas (`-1` y otro texto no valen). | Back | `ADVERTENCIA` | `turno` |

### 26.2. Casos de prueba
Base común (`BTur`): misma base válida de §25 (`BAg`), con `agua_obs=CDC`.

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.turno.001` | Grilla LGG e importación sin columna por fila | `BTur`, captura en UI o importación Excel hacia grilla LGG | No crea ni exige campo `turno` en la fila | — | — (si planilla no trae `Turno`) | Sí |
| `TC.turno.002` | Columna `Turno` vacía o con espacios en Excel | `BTur`, carga/auditoría Excel con columna `Turno=""` (o `"   "`) | No asigna `D` a la fila LGG | — | — (opcional; recorta espacios sin `VACIO`) | Sí |
| `TC.turno.003` | Valores `D` y `N` en planilla Excel | `BTur`, auditoría Excel con `Turno=" d "` (aplica igual a `"N"`) | — | — | — | Sí |
| `TC.turno.004` | Variantes `TD` y `TN` en planilla Excel | `BTur`, auditoría Excel con `Turno="TD"` (aplica igual a `"TN"`) | — | — | — | Sí |
| `TC.turno.005` | Marcador `-1` en columna `Turno` de Excel | `BTur`, auditoría Excel con `Turno=-1` | — | — | `ADVERTENCIA` (`turno.LIM.1`) | Sí (UI/Front no evalúan por fila) |
| `TC.turno.006` | Texto fuera de catálogo en Excel | `BTur`, auditoría Excel con `Turno="TARDE"` (aplica igual a `"X"`, `"1"`) | — | — | `ADVERTENCIA` (`turno.LIM.1`) | Sí (UI/Front no evalúan por fila) |
| `TC.turno.007` | Planilla Excel sin columna `Turno` | `BTur`, auditoría Excel sin columna `Turno` en cabecera | — | — | — (no aplica sin columna `Turno`) | Sí |

---
## 27. `comentarios` — Observaciones de Geotecnia / Perforación

**Columna BD:** `dbo.LogueoGeotecnicoGeneral.Comentarios` · **Tipo SQL:** `VARCHAR(MAX)` (`NULL` permitido) · **Origen:** texto libre manual / Excel (opcional).

### 27.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `comentarios.OBL.1` / `comentarios.OBL.2` | Comentarios opcional | **Entonces:** es opcional; permite celda vacía. | Front / Back | `—` | `—` |
| `comentarios.COD.1` | UI Comentarios: limpieza al confirmar | **Cuando:** confirma o importa comentario<br>**Entonces:** recorta espacios, pasa nulos (`None`, `null`, `NaN`) a `""`, reemplaza saltos de línea por espacio y no rellena con `-1`. | UI | `UI` | `comentarios` |
| `comentarios.COD.2` / `comentarios.COD.3` | Comentario con relleno -1 | **Cuando:** no está vacío y vale `-1`<br>**Entonces:** advierte en `comentarios`. | Front / Back | `ADVERTENCIA` | `comentarios` |

### 27.2. Casos de prueba
Base común (`BCom`): proyecto `Ferrobamba`, fila 1 (`de=0.00`, `a=1.50`, `rec_m=1.50`, `rqd_m=0.75`, `lrf_m=0.00`, `small_frag_m=0.75`, `frf=0`, `frac_nat=3`, `frac_buz30=1`, `frac_buz60=1`, `frac_buz90=1`), `lito1=MZB`, `lito2=MZB`, `lito3=MZB_EQ`, `resistencia=R3`, `tipo_est1=JN`, `tipo_est2=-1`, `intemperismo=MWM`, `relleno1=ca`, `relleno2=-1`, `abertura=1.00`, `espesor=0.50`, `rugosidad=4`, `jrc10=13`, `agua_obs=CDC`.

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.comentarios.001` | Celda vacía | `BCom`, `comentarios=""` | Conserva vacío sin pasar a `-1` | — | — | Sí |
| `TC.comentarios.002` | Solo espacios en blanco | `BCom`, `comentarios="   "` | Recorta a vacío (`comentarios.COD.1`) | — | — | Sí |
| `TC.comentarios.003` | Texto libre con números y puntuación | `BCom`, `comentarios="07 fracturas mecanicas; contacto neto"` | Acepta texto | — | — | Sí |
| `TC.comentarios.004` | Texto extenso de 325 caracteres | `BCom`, `comentarios` de `325` caracteres | Acepta sin truncar (`VARCHAR(MAX)`) | — | — | Sí |
| `TC.comentarios.005` | Salto de línea pegado desde Excel | `BCom`, `comentarios="Zona triturada\nen caja 4"` | Reemplaza salto de línea por espacio simple (`comentarios.COD.1`) | — | — | Sí |
| `TC.comentarios.006` | Literales nulos desde Excel (`"None"`, `"null"`, `"NaN"`) | `BCom`, carga Excel `comentarios="None"` | Convierte a vacío `""` (`comentarios.COD.1`) | — | — | Sí |
| `TC.comentarios.007` | Marcador `-1` ingresado o importado | `BCom`, `comentarios="-1"` | Conserva visible sin ocultar | `ADVERTENCIA` en `comentarios` (`comentarios.COD.2`) | `ADVERTENCIA` (`comentarios.COD.3`) | Sí |
| `TC.comentarios.008` | Vacío permitido en `OVD` o `QT` | `lito1=OVD`, `lito2=OVD`, `lito3=OVD`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1`, `comentarios=""` | Conserva vacío | — | — | Sí |
| `TC.comentarios.009` | Con o sin comentario cuando `rec_m=0` | `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `intemperismo=-1`, `relleno1=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1`, `comentarios="Sin recuperacion"` | Acepta texto | `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `ADVERTENCIA` (`rec_m.COD.6`, externa) | Sí |

---
## 28. `geologo` — Geotécnico / Logueador

**Columna BD:** `dbo.LogueoGeotecnicoGeneral.GeotecnicoID` (FK a `dbo.Geotecnicos.NombreCompleto`, `VARCHAR(150)`, `NULL` permitido; cabecera en `dbo.Sondajes.Geotecnico`, `VARCHAR(100)`) · **Origen:** herencia inicial desde Collar / ingreso manual / Excel (obligatorio, no admite `-1`).

### 28.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `geologo.OBL.1` / `geologo.OBL.2` | Geotécnico vacío o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `geologo` |
| `geologo.COD.1` | UI Geotécnico: limpieza, tope 25 y sin RD/RB | **Cuando:** confirma o importa geotécnico<br>**Entonces:** recorta espacios, pasa nulos (`None`, `null`, `NaN`, `N/A`) a `""`, pasa a mayúsculas, admite hasta `25` caracteres y no rellena vacíos con `"RD/RB"` ni `-1`. | UI | `UI` | `geologo` |
| `geologo.TRN.1` | UI Geotécnico: herencia Collar y carga Excel | **Cuando:** crea corrida sin geotécnico previo<br>**Entonces:** hereda el del Collar si es válido.<br>**Cuando:** importa Excel<br>**Entonces:** conserva el valor de cada fila sin unificarlo ni inventar `"RD/RB"`. | UI | `UI` | `geologo` |
| `geologo.LIM.1` / `geologo.LIM.2` | Geotécnico numérico o mayor a 25 car. | **Cuando:** no está vacío ni vale `-1` tras recortar espacios<br>**Entonces:** no debe ser solo números ni superar `25` caracteres. | Front / Back | `ALERTA` | `geologo` |

**Reglas externas relacionadas:** exclusión de relleno `"RD/RB"` y límite de `25` caracteres en cabecera Collar (`01_COLLAR_Y_SURVEY.md`) y extracción de geotécnico en cruce EOH (`R301`).

### 28.2. Casos de prueba
Base común (`BGeo`): misma base válida de §27 (`BCom`), con `campana=2026` y `comentarios=""`.

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.geologo.001` | Celda vacía sin geotécnico en Collar | `BGeo`, Collar sin `geologo`, `geologo=""` | Permanece vacío (sin inventar `"RD/RB"` ni `-1`) | `VACIO` en `geologo` (`geologo.OBL.1`) | `VACIO` (`geologo.OBL.2`) | **No** |
| `TC.geologo.002` | Solo espacios en blanco | `BGeo`, `geologo="   "` | Recorta a vacío (`geologo.COD.1`) | `VACIO` en `geologo` (`geologo.OBL.1`) | `VACIO` (`geologo.OBL.2`) | **No** |
| `TC.geologo.003` | Marcador `-1` ingresado o importado | `BGeo`, `geologo="-1"` | Conserva visible sin sustituir | `VACIO` en `geologo` (`geologo.OBL.1`) | `VACIO` (`geologo.OBL.2`) | **No** |
| `TC.geologo.004` | Literales nulos desde Excel (`"None"`, `"null"`, `"NaN"`, `"N/A"`) | `BGeo`, carga Excel `geologo="N/A"` sin Collar válido | Convierte a vacío `""` (`geologo.COD.1`) | `VACIO` en `geologo` (`geologo.OBL.1`) | `VACIO` (`geologo.OBL.2`) | **No** |
| `TC.geologo.005` | Iniciales en minúsculas con espacios externos | `BGeo`, `geologo="  ta  "` | Recorta y pasa a `"TA"` (`geologo.COD.1`) | — | — | Sí |
| `TC.geologo.006` | Iniciales múltiples con `/` o `-` | `BGeo`, `geologo="TA / RB"` (aplica igual a `"JCH/AS/RB"`, `"CP-WL"`) | Conserva válido tras limpiar bordes | — | — | Sí |
| `TC.geologo.007` | Herencia desde Collar al crear corrida | `BGeo`, Collar con `geologo="JCH"`, fila nueva sin edición manual | Prellena `"JCH"` (`geologo.TRN.1`) | — | — | Sí |
| `TC.geologo.008` | Múltiples geotécnicos en corridas de un mismo taladro | `BGeo`, Fila 1 `geologo="AS"` y Fila 2 `geologo="HMA"` en el mismo taladro (Excel) | Conserva el valor propio de cada corrida (`geologo.TRN.1`) | — | — | Sí |
| `TC.geologo.009` | Valor puramente numérico | `BGeo`, `geologo="1234"` (aplica igual a `"0"` o `"2026"`) | Conserva visible | `ALERTA` en `geologo` (`geologo.LIM.1`) | `ALERTA` (`geologo.LIM.2`) | **No** |
| `TC.geologo.010` | Límite exacto de `25` caracteres | `BGeo`, `geologo="JCH/HMA/CBAL/JAMH/CBAL/TA"` (`25` caracteres) | Acepta hasta `25` caracteres (`geologo.COD.1`) | — | — | Sí |
| `TC.geologo.011` | Exceso de longitud (`26` caracteres) | `BGeo`, `geologo="JCH/HMA/CBAL/JAMH/CBAL/TA1"` (`26` caracteres) | Rechaza en captura manual (`geologo.COD.1`); visible en carga directa | `ALERTA` en `geologo` (`geologo.LIM.1`) | `ALERTA` (`geologo.LIM.2`) | **No** |
| `TC.geologo.012` | Obligatorio en `OVD` o `QT` | `de=0.00`, `a=1.50`, `rec_m=1.50`, `lito1=OVD`, `lito2=OVD`, `lito3=OVD`, `rqd_m=-1`, `lrf_m=0.00`, `small_frag_m=-1`, `frf=0`, `frac_nat=-1`, `frac_buz=(-1,-1,-1)`, `resistencia=-1`, `tipo_est1=-1`, `tipo_est2=-1`, `intemperismo=-1`, `relleno1=-1`, `relleno2=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1`, `campana=2026`, `comentarios=""`, `geologo=""` | Permanece vacío | `VACIO` en `geologo` (`geologo.OBL.1`) | `VACIO` (`geologo.OBL.2`) | **No** |
| `TC.geologo.013` | Geotécnico válido cuando `rec_m=0` | `BGeo` con `rec_m=0.00`, `rqd_m=0.00`, `lrf_m=0.00`, `small_frag_m=0.00`, `frf=0`, `frac_nat=0`, `frac_buz=(0,0,0)`, `resistencia=-1`, `tipo_est1=-1`, `tipo_est2=-1`, `intemperismo=-1`, `relleno1=-1`, `relleno2=-1`, `abertura=-1`, `espesor=-1`, `rugosidad=-1`, `jrc10=-1`, `agua_obs=-1`, `geologo="TA"` | Acepta `"TA"` | `ADVERTENCIA` en `rec_m` (`rec_m.COD.5`, externa) | `ADVERTENCIA` (`rec_m.COD.6`, externa) | Sí |

---
## 29. `campana` — Campaña / Año de Perforación

**Columna BD:** `dbo.LogueoGeotecnicoGeneral.CampañaID` (FK a `dbo.Campañas.NombreCampaña`, `VARCHAR(100)`, `NOT NULL`; cabecera en `dbo.Sondajes.CampañaID`, `NOT NULL`) · **Origen:** cabecera del taladro / Collar / importación Excel (obligatorio, no admite `-1`).

### 29.1. Catálogo de reglas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `campana.OBL.1` / `campana.OBL.2` | Campaña vacía o sin dato (-1) | **Entonces:** no debe estar vacío ni valer `-1`. | Front / Back | `VACIO` | `campana` |
| `campana.COD.1` | UI Campaña: sin relleno fijo y formato YYYY | **Cuando:** falta valor o confirma en UI<br>**Entonces:** no asigna `"2026"`, `"Campaña 2020"`, `"SIN-CAMPANA"` ni `-1`; recorta espacios, pasa nulos (`None`, `null`, `NaN`, `N/A`) a `""`, admite `"YYYY"` o `"Campaña YYYY"` y en Excel conserva el valor original. | UI | `UI` | `campana` |
| `campana.LIM.1` / `campana.LIM.2` | Campaña fuera de rango (2000–2035) | **Cuando:** no está vacío ni vale `-1` tras recortar espacios<br>**Entonces:** debe ser año entero de `4` dígitos entre `2000` y `2035` (admite `"Campaña YYYY"`; negativos, cero, decimales y texto no valen). | Front / Back | `ALERTA` | `campana` |
| `campana.CRU.1` / `campana.CRU.2` | Múltiples campañas en el taladro | **Dado:** corridas válidas del mismo taladro<br>**Cuando:** registran más de una campaña distinta<br>**Entonces:** advierte en `campana`.<br>*Faltante, inválido o `-1` → `INDETERMINADO`.* | Front / Back | `ADVERTENCIA` | `campana` |

**Reglas externas relacionadas:** obligatoriedad y selector de campaña en cabecera Collar (`01_COLLAR_Y_SURVEY.md`) y extracción de campaña única por taladro en cruce EOH (`R301`).

### 29.2. Casos de prueba
Base común (`BCamp`): misma base válida de §27 (`BCom`), con `geologo="TA"` y `comentarios=""`.

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.campana.001` | Celda vacía sin valor heredado | `BCamp`, `campana=""` | Permanece vacío (sin rellenar `"2026"`, `"Campaña 2020"` ni `"SIN-CAMPANA"`) | `VACIO` en `campana` (`campana.OBL.1`) | `VACIO` (`campana.OBL.2`) | **No** |
| `TC.campana.002` | Solo espacios en blanco | `BCamp`, `campana="   "` | Recorta a vacío (`campana.COD.1`) | `VACIO` en `campana` (`campana.OBL.1`) | `VACIO` (`campana.OBL.2`) | **No** |
| `TC.campana.003` | Marcador `-1` ingresado o importado | `BCamp`, `campana=-1` (aplica igual a `"-1"`) | Conserva visible sin sustituir | `VACIO` en `campana` (`campana.OBL.1`) | `VACIO` (`campana.OBL.2`) | **No** |
| `TC.campana.004` | Literales nulos desde Excel (`"None"`, `"null"`, `"NaN"`, `"N/A"`) | `BCamp`, carga Excel `campana="None"` | Convierte a vacío `""` (`campana.COD.1`) | `VACIO` en `campana` (`campana.OBL.1`) | `VACIO` (`campana.OBL.2`) | **No** |
| `TC.campana.005` | Año entero de `4` dígitos válido (`2020`–`2026`) | `BCamp`, `campana=2026` (aplica igual a `2020`..`2025`) | Acepta | — | — | Sí |
| `TC.campana.006` | Etiqueta `"Campaña YYYY"` con espacios externos | `BCamp`, `campana=" Campaña 2025 "` | Recorta espacios y reconoce `2025` (`campana.COD.1`) | — | — | Sí |
| `TC.campana.007` | Valor negativo distinto de `-1` (`R136`) | `BCamp`, `campana=-2025` (aplica igual a `-2`) | Conserva visible sin sustituir | `ALERTA` en `campana` (`campana.LIM.1`) | `ALERTA` (`campana.LIM.2`) | **No** |
| `TC.campana.008` | Cero o año de dos dígitos | `BCamp`, `campana=0` (aplica igual a `26`) | Conserva visible | `ALERTA` en `campana` (`campana.LIM.1`) | `ALERTA` (`campana.LIM.2`) | **No** |
| `TC.campana.009` | Límites exactos aceptados (`2000` y `2035`) | `BCamp`, `campana=2000` (aplica igual a `2035`) | Acepta | — | — | Sí |
| `TC.campana.010` | Año fuera del rango (`1999` o `2036`) | `BCamp`, `campana=1999` (aplica igual a `2036`) | Conserva visible | `ALERTA` en `campana` (`campana.LIM.1`) | `ALERTA` (`campana.LIM.2`) | **No** |
| `TC.campana.011` | Número decimal no entero | `BCamp`, `campana=2026.5` | Conserva sin truncar (`campana.COD.1`) | `ALERTA` en `campana` (`campana.LIM.1`) | `ALERTA` (`campana.LIM.2`) | **No** |
| `TC.campana.012` | Texto fuera de formato | `BCamp`, `campana="SIN-CAMPANA"` (aplica igual a `"ABC"`) | Conserva visible | `ALERTA` en `campana` (`campana.LIM.1`) | `ALERTA` (`campana.LIM.2`) | **No** |
| `TC.campana.013` | Varias campañas en corridas de un mismo taladro | `BCamp`, Fila 1 `campana=2025` y Fila 2 `campana=2026` en el mismo taladro | Conserva valores sin homogeneizar silenciosamente | `ADVERTENCIA` en `campana` (`campana.CRU.1`) | `ADVERTENCIA` (`campana.CRU.2`) | Sí |
| `TC.campana.014` | Fila válida y fila vecina vacía o `-1` (`INDETERMINADO`) | `BCamp`, Fila 1 `campana=2026` y Fila 2 `campana=""` (o `-1`) en el mismo taladro | Conserva vacío / `-1` en Fila 2 | Fila 2: `VACIO` (`campana.OBL.1`); `campana.CRU.1` = `INDETERMINADO` | Fila 2: `VACIO` (`campana.OBL.2`); `INDETERMINADO` | **No** |

---
## 30. Otros cruces propuestos — pendientes de clasificar

**Estado de toda esta sección: PROPUESTA / NO APROBADA.** Se conservan aquí las propuestas pendientes de `PEND.HVY.*` y definiciones estructurales por resolver antes de aprobar nuevos cruces. Los cruces aprobados ya forman parte de todas las secciones activas `1` a `29` (`de` hasta `campana`). **Esta sección no forma parte del catálogo normativo activo de las secciones 1–29.**

### 30.1. Catálogo de reglas candidatas
| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `PEND.HVY.01` | Caída brusca de RQD en misma litología | **Dado:** corridas continuas válidas con `rqd_m ≥ 0`, `rec_m > 0`, `3` niveles `(lito1, lito2, lito3)` iguales, `lito1 ∉ {OVD, QT}` y sin falla (`RF`, `F-10`, `F+10`, `SZ`)<br>**Cuando:** cae bruscamente el `RQD` entre corridas adyacentes<br>**Entonces:** advierte en `rqd_m`. | Front / Back | `ADVERTENCIA` | `rqd_m` |
| `PEND.HVY.02` | Zona triturada continua sin falla | **Dado:** corridas continuas válidas con `rec_m > 0`, `lito1 ∉ {OVD, QT}`, sin `-1`/vacíos ni estructura en `{RF, F-10, F+10, SZ}`<br>**Cuando:** existe zona triturada continua entre corridas adyacentes<br>**Entonces:** advierte en `lrf_m`. | Front / Back | `ADVERTENCIA` | `lrf_m` |

**Exclusiones deliberadas:** no exigir `OVD` obligatorio al inicio del taladro ni en `de=0.00` ni con tope fijo de profundidad; tampoco imponer umbral fijo universal de profundidad (`92 m / 97 m`) sobre `agua_obs`; ni incluir reglas cuestionables o solo estadísticas del Excel (bolonería en `OVD`, `RS` somero con tope fijo de `15 m`, `BED` en endoskarn/brechas o con `CON`, `R6/R5` por litología, `R0` con `rqd_m>0` bajo ni saltos de resistencia entre corridas). Tampoco se infiere `frac_nat` a partir de `F-10/F+10`, JRC, rugosidad o resistencia, ni se impone que `frac_nat=0` o `-1` cuando `rec_m=0` (requiere decisión del supervisor). Las reglas de `rec_m=0` con conteos positivos **ya existen** en `rec_m.COD.13–20`.

### 30.2. Casos de prueba de propuestas

**Son simulaciones: ninguna regla `PEND.*` está activa.** Las columnas Front y Back muestran **qué emitirían si se aprobara la regla**, no hallazgos del sistema actual. «Guardaría si se aprueba» solo considera esa propuesta y los campos válidos del escenario; una ALERTA adicional ya aprobada puede impedir guardar igualmente.

| ID | Caso | Datos / contexto | UI | Incidencias Front | Incidencias Back | Guardar UI + Front |
|---|---|---|---|---|---|---|
| `TC.PEND.01` | Cambio `LMT/MBL/LMT_M` → `LMT/GSK/LMT_M` con baja RQD | Corrida `i-1`: `LMT/MBL/LMT_M` `RQD=80%`; corrida `i`: `LMT/GSK/LMT_M` `RQD=5%` | Sin cambio; no aplica aún | — (cambia `lito1, lito2 y lito3`) | — (cambia `lito1, lito2 y lito3`) | Sí |
| `TC.PEND.02` | Caída de RQD explicada por falla `RF` | Igual `lito1, lito2 y lito3` (`MZM/MZM/MZM_M`); `RQD` baja `80% → 5%`; `tipo_est1=RF` | Sin cambio; no aplica aún | — (justificada por `RF`) | — (justificada por `RF`) | Sí |
| `TC.PEND.03` | Bloque de 3+ corridas `OVD` o `QT` con `RQD=0` | `lito1=OVD` o `QT` en 4 corridas continuas; `RQD=0` | Sin cambio; no aplica aún | — (cobertura excluida de zona triturada) | — (cobertura excluida) | Sí |

### 30.3. Qué validar antes de aprobar estos cruces

| Tema | Decisión necesaria |
|---|---|
| `PEND.HVY.01` / `PEND.HVY.02` | Confirmar umbrales exactos de caída brusca de `RQD%` y tramos triturados continuos entre corridas adyacentes antes de incorporarlos al catálogo activo. |
| `OVD` en Chalcobamba / Charcas | **Aprobado:** se habilitan `OVD | OVD | OVD` y `OVD | OVD | -` en Chalcobamba / Charcas con `Factor K = -1` (mismo criterio que `QT`). |
| `rec_m=0` | Confirmar si `frac_nat` debe ser `0`, `-1` o ambos. **No cambiar hoy las reglas anteriores de recuperación cero.** |
| `nivel_freatico` × `agua_obs` | Confirmar si se agregará columna persistida de nivel freático por sondaje antes de habilitar un cruce hidrogeológico (en §25 se excluye el umbral fijo `92 m / 97 m`). |
| Edición por fila de `geologo` en UI | Confirmar si la grilla LGG UI habilitará edición e importación por corrida de `geologo` —como ya existe en BD (`GeotecnicoID`) y en Excel reales con múltiples geotécnicos por taladro— o si seguirá en solo lectura desde Collar. |
| `campana` vs `fecha` de logueo | Confirmar en LGG Excel 2026 y Collar si la discrepancia de `1` año entre `Fecha` y `Campaña` emitirá `ADVERTENCIA` y `>1` año `ALERTA`, y si `fecha` se persistirá por corrida en BD. |

**Procedencia:** inventario histórico, análisis empírico y cierre normativo completo de los campos `1` a `29` de LGG. Las propuestas `PEND.*` continúan pendientes hasta completar su revisión.
