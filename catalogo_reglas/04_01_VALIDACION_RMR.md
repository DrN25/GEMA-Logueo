# Validación RMR (Bieniawski 1976 / 1989) — Especificación funcional y casos de prueba

**Alcance:** módulo derivado `Validación RMR` en **UI / BD** (`RmrGrid.tsx`, `formulaEngine.ts`, `calculator.py`, `dbo.ValidacionRMR`) y hoja `Validación_RMR` / `RMR` en **Back** (`rmr_rules.py`, `rmr_reader.py`, `eoh_rules.py`), contrastado con las fórmulas oficiales de `LGG_2020-2025_V2.xlsx`, `Validacion_logueo_con _formuls.xlsx`, `FBB_GENERAL 2020-2026 LGG.xlsx`, `charcas_chalcobamba.xlsx` y `DATOS LG`.  
**Versión:** homologación con LGG v4 · 10/12/2026.

## 0. Convenciones generales

### 0.1. Evaluación de reglas y rol de las capas

Cada regla evaluable produce `VALIDO`, `ERROR` o `INDETERMINADO`:

- Solo `ERROR` emite una incidencia (`VACIO`, `ADVERTENCIA` o `ALERTA`). En **Validación RMR**, **Front (Motor QAQC) no aplica**: es una vista `100%` derivada y de solo lectura (`RmrGrid.tsx`, `alerts={[]}`), sin captura manual ni botón/flujo propio de guardado.
- **En UI:** los cálculos son automáticos sobre las corridas válidas de **LGG** (`formulaEngine.ts`). Si falta un campo base (`vacío / null`) o un parámetro métrico/agua obligatorio vale `-1` (`de, a, rec_m, rqd_m, lrf_m, frac_nat, agua_obs`), o hay inconsistencia física, la fila muestra `ERR` / `ERROR` y se excluye de KPIs y gráficos, sin generar alertas QAQC ni bloquear el guardado de LGG. En cambio, `-1` (`S/I`) en los parámetros geomecánicos de calificación (`resistencia, tipo_est1, abertura, rugosidad, relleno1, espesor, intemperismo`) aporta `0` al sub-rating correspondiente y no invalida el RMR.
- **En Back:** audita la hoja `Validación_RMR` / `RMR` del Excel importado y reporta todas las incidencias con su severidad (`ALERTA` = incidencia crítica), sin modificar ni guardar datos.
- En reglas compartidas **`UI / Back`**, la severidad indicada en el catálogo corresponde al reporte **Back** (la **UI** autocalcula o suspende con `ERR` sin emitir incidencias QAQC).

### 0.2. Naturaleza derivada, valores `-1` e incompletos

Al ser un módulo derivado de **LGG**, **se omiten aquí las reglas repetitivas de obligatoriedad y catálogos de los campos de entrada**, ya cubiertas en `02_01_LOGUEO_GENERAL_LGG.md`. El módulo se concentra en existencia/fidelidad frente a LGG, errores de fórmula Excel y cálculos RMR.

- **Diferencia clave con `-1` entre Excel (`Back`) y `UI / BD`:**
  - En los **Excel** (`Validación_RMR` / `RMR`), las fórmulas convierten `-1` de LGG en celda vacía `""` (para evitar falsos `VACIO` en `OVD/QT`, `rec_m = 0` o `abertura = -1`). Si `Abertura = -1` (`""`), anulan `Abertura`, `Persistencia` y `Condición de Juntas`, pero siguen sumando el total de los parámetros disponibles.
  - En **`UI / BD`** (`formulaEngine.ts` y `calculator.py`), cualquier celda **vacía** (`""`, `null`, `NaN`) o cualquier campo base geométrico/métrico/agua en `-1` (`de, a, rec_m, rqd_m, lrf_m, frac_nat, lito1, agua_obs`) suspende el cálculo completo de la fila (`ERR` en `UI`; fila omitida o eliminada de `dbo.ValidacionRMR`). En cambio, **`-1` (`S/I`)** en **`resistencia`, `tipo_est1`, `abertura`, `rugosidad`, `relleno1`, `espesor` o `intemperismo`** es válido y aporta **`0`** al sub-rating correspondiente (`relleno1 = -1` aporta `0` incluso si `espesor = 0`; y `abertura = -1` anula en `0` los `5` sub-ratings y el total de `Condición de Juntas`), igualando el criterio operativo del Excel cuando la fila tiene información geomecánica parcial. *(Nota: `small_frag_m`, `jrc10` y `lito3` no intervienen en las fórmulas de puntaje RMR).*

### 0.3. Capas y origen de los datos

| Capa | Función en `Validación RMR` |
|---|---|
| **UI** | Grilla `100%` solo lectura (`RmrGrid.tsx`), autocalculado reactivo por fórmula (`formulaEngine.ts`) y visualización de KPIs y gráficos QAQC (`RmrAnalysis.tsx`, `RmrCharts.tsx`). |
| **Front (Motor QAQC)** | **No aplica.** No existen reglas QAQC de guardado ni panel QAQC propio para RMR; los datos de entrada ya llegan validados desde **Front** en `02_01` (`LGG`). |
| **Back (Revisión Excel)** | Auditoría de la hoja `Validación_RMR` / `RMR` contra `LGG` y fórmulas oficiales (`rmr_rules.py`, `eoh_rules.py`). |
| **BD** | Almacenamiento derivado (`dbo.ValidacionRMR`): al guardar `LGG`, `migration_service.py` recalcula vía `calculator.py`, persiste las filas válidas (`sin error`) y omite o elimina las incompletas o inválidas. No se incluyen TC de BD. |

| Origen | Definición |
|---|---|
| **Autocompletado UI** | Columnas y cotas heredadas en solo lectura desde `LGG` o cabecera (`sondaje`, `geólogo`, `fecha`), manteniendo la correspondencia `1 a 1`. |
| **Autocalculado por fórmula** | Valores, sub-ratings y puntajes `RMR'76` / `RMR'89` calculados automáticamente desde sus dependencias (`formulaEngine.ts` / fórmulas Excel). |

**Columnas de los casos de prueba:** cada tabla evalúa **`UI`** (resultado calculado/mostrado en pantalla) e **`Incidencias Back`** (revisión Excel). No se incluyen `Incidencias Front` ni `Guardar UI + Front` porque `Front` no aplica en este módulo.

**Redondeo oficial:** Excel `ROUND(x, 0)` redondea mitades hacia arriba (`round_half_up` en `calculator.py`, `Math.round` para positivos en JS). En Back debe aplicarse redondeo *half-up* simétrico para igualar a Excel.

### 0.4. Formato de descripciones de reglas

Las descripciones del catálogo usan formato Gherkin simplificado en español:
- **`Dado:`** precondiciones o dependencias válidas necesarias (se omite si aplica siempre).
- **`Cuando:`** condición que dispara la regla (se omite en requisitos incondicionales).
- **`Entonces:`** fórmula, comportamiento o exigencia exacta.
- La línea final en cursiva indica cuándo la evaluación devuelve `INDETERMINADO`.

---
## 1. Existencia y Correspondencia de Taladros y Corridas (`LGG ↔ RMR`)

- **Ámbito:** integridad estructural entre las corridas de `LGG` y las filas de `Validación_RMR` / `RMR` (`Back`) o la grilla derivada (`UI`).
- **Clave de enlace en Back:** coincidencia prioritaria por `(corrida, de, a)`, luego por tramo `(de, a)` exacto a `2` decimales (cuando `corrida` falta o se reinicia/duplica en un bloque profundo del taladro), y solo por número de `corrida` como último respaldo. Así se evitan falsos cruces entre bloques distintos del mismo sondaje cuando `corrida` se repite.

### 1.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `rmr_taladro.CRU.1` | Taladro en RMR sin LGG | **Dado:** lote `Back` con hojas `LGG` y `RMR` cargadas<br>**Cuando:** un `sondaje` tiene filas en `RMR` pero no existe (o tiene avance `0`) en `LGG`<br>**Entonces:** emite alerta `R307` en `sondaje`.<br>*Sin hoja `LGG` o `RMR` en el lote → `INDETERMINADO`.* | Back | `ALERTA` | `sondaje` |
| `rmr_taladro.CRU.2` | Cantidad de corridas distinta a LGG | **Dado:** `sondaje` presente en `LGG` y `RMR`<br>**Cuando:** `total_corridas(RMR) ≠ total_corridas(LGG)`<br>**Entonces:** emite alerta `R401` sobre el taladro.<br>*Faltante de alguna de las dos hojas para ese taladro → `INDETERMINADO`.* | Back | `ALERTA` | `corrida` *(taladro)* |
| `rmr_corrida.OBL.1` | Clave de corrida RMR vacía o -1 | **Cuando:** falta `sondaje`, `corrida`, `de` o `a`, o alguno vale `-1`<br>**Entonces:** emite incidencia `VACIO` en el campo faltante (`0.00` en `de` es válido). | Back | `VACIO` | `sondaje` / `corrida` / `de` / `a` |
| `rmr_corrida.CRU.1` | Corrida RMR sin par en LGG | **Dado:** `sondaje` con corridas válidas en `LGG` y clave `(corrida, de, a)` válida en `RMR`<br>**Cuando:** la fila RMR no coincide con ninguna corrida de `LGG`<br>**Entonces:** emite alerta `R401` en `corrida`.<br>*Faltante de clave en RMR o `LGG` ausente → `INDETERMINADO`.* | Back | `ALERTA` | `corrida` |
| `rmr_corrida.CRU.2` | Tramo (de, a) distinto a LGG | **Dado:** fila RMR enlazada por `corrida` con una corrida `LGG`, y `(de, a)` numéricos válidos en ambas<br>**Cuando:** `|de_RMR - de_LGG| > 0.001` o `|a_RMR - a_LGG| > 0.001`<br>**Entonces:** emite alerta `R402` en `de`.<br>*Sin par en LGG o `de`/`a` vacío → `INDETERMINADO`.* | Back | `ALERTA` | `de` |
| `rmr_corrida.CRU.3` | Corrida duplicada en RMR | **Dado:** dos o más filas RMR del mismo `sondaje` con clave válida<br>**Cuando:** repiten `corrida` o el tramo `(de, a)` a `2` decimales<br>**Entonces:** emite alerta en `corrida` de las filas duplicadas *(propuesta de cierre sobre `rmr_rules.py`)* .<br>*Clave vacía o inválida → `INDETERMINADO`.* | Back | `ALERTA` | `corrida` |
| `rmr_fila.UI.1` | UI RMR: derivación 1 a 1 desde LGG | **Dado:** taladro activo en `LGG`<br>**Cuando:** se abre `Análisis RMR` o cambia una corrida en `LGG`<br>**Entonces:** la `UI` genera automáticamente en solo lectura una fila por cada corrida de `LGG` con idénticas cotas `(de, a)` y atributos heredados, sin permitir creación, edición ni duplicados manuales. | UI | — | — |
| `rmr_fila.UI.2` | UI RMR: suspensión ERR en fila incompleta o inválida | **Dado:** fila derivada en `UI`<br>**Cuando:** falta algún campo base (`≠ abertura = -1`), vale `-1` (`≠ abertura = -1`) o falla una restricción física (`long_corrida ∉ (0, 1.60]`, `rec_m > long_corrida`, `rqd_m > rec_m`)<br>**Entonces:** muestra `ERR` en `RMR'76` / `RMR'89`, `ERROR` en Calidad y `-` en porcentajes, `ff_1_m`, `spacing_mm` y sub-ratings, excluyendo la fila de KPIs y gráficos *(sin emitir alertas QAQC)*. | UI | — | — |

### 1.2. Casos de prueba

**Contexto base `BEx`:** taladro `DDGT-CBIS26-001` con `2` corridas válidas en `LGG`: `C1 = (#1, 0.00–1.50)` y `C2 = (#2, 1.50–3.00)`, y sus filas correspondientes en `Validación_RMR` con datos copiados idénticos y fórmulas cuadradas.

| ID | Caso | Escenario | UI | Incidencias Back |
|---|---|---|---|---|
| `TC.rmr_existencia.001` | Taladro y `2` corridas coinciden `1 a 1` con `LGG` | `C1` y `C2` en `LGG` y `RMR` | Renderiza `2` filas calculadas en solo lectura | — |
| `TC.rmr_existencia.002` | Taladro registrado en `RMR` no existe en `LGG` | Taladro `FEGT99-999` solo en `RMR` | No aplica (la `UI` solo deriva del taladro `LGG` activo) | `rmr_taladro.CRU.1` (`R307`) · ALERTA |
| `TC.rmr_existencia.003` | Conteo desigual (`2` corridas en `LGG` vs `1` en `RMR`) | Falta `C2` en hoja `RMR` | Genera `2` filas si ambas son completas en `LGG` | `rmr_taladro.CRU.2` (`R401`) · ALERTA |
| `TC.rmr_existencia.004` | Corrida `#3` en `RMR` sin par en `LGG` | Fila `#3 (3.00–4.50)` extra en `RMR` | No existe en `UI` sin su par en `LGG` | `rmr_taladro.CRU.2` · ALERTA<br>`rmr_corrida.CRU.1` (`R401`) · ALERTA |
| `TC.rmr_existencia.005` | Igual `corrida #2` pero cota `de` o `a` alterada (`1.55–3.00`) | `#2` en RMR tiene `[1.55, 3.00]` vs `[1.50, 3.00]` en LGG | No puede ocurrir (hereda `(de, a)` directo de `LGG`) | `rmr_corrida.CRU.2` (`R402`) · ALERTA |
| `TC.rmr_existencia.006` | Clave vacía o `-1` en fila `RMR` (`de = ""` o `corrida = -1`) | `corrida = -1` o `de = ""` | — *(solo UI si `de`/`a` falta en LGG → `ERR`)* | `rmr_corrida.OBL.1` · VACIO |
| `TC.rmr_existencia.007` | Fila duplicada `#2 (1.50–3.00)` en `RMR` | Dos filas `#2` en `RMR` | No permite duplicados por corrida desde `UI` | `rmr_corrida.CRU.3` · ALERTA |
| `TC.rmr_existencia.008` | Corrida `OVD` incompleta (`rqd_m = -1`) en LGG | `C1` es `OVD` con `-1` en LGG; en Excel se copia como `""` | Muestra `ERR` / `ERROR` y `-` en sub-ratings; excluye de KPIs/gráficos | Enlazada sin `CRU.1/.2` (`OBL.1` solo exige clave) |

---
## 2. Fidelidad de Campos Heredados y Errores de Fórmula Excel

- **Campos cubiertos:** errores de Excel en cualquier celda, y fidelidad `RMR = LGG` para numéricos (`rec_m`, `rqd_m`, `lrf_m`, `frf`, `frac_nat`, `abertura_mm`, `jrc10`, `espesor_relleno`) y categóricos (`lito1`, `lito2`, `lito3`, `resistencia`, `tipo_estructura`, `rugosidad`, `relleno`, `intemperismo`, `campana`).
- **Nota sobre `fecha` y `logueador`:** en `UI` y `BD` provienen de cabecera (`FechaValidacion` / `LogueadorID`); en los Excel históricos pueden venir vacíos o ausentes (`FBB_2026`, `rqd y rmr`), por lo que no se exigen como obligatorios en Back ni bloquean cálculos.

### 2.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `rmr_herencia.LIM.1` | Error de fórmula Excel en celda RMR | **Cuando:** una celda de la fila RMR contiene `#VALUE!`, `#REF!`, `#N/A`, `#DIV/0!`, `ERROR`, `Error`, `CHECK`, `Revisar` o booleano `FALSE` (de `CALIDAD DE ROCA` en `RMR = 0`)<br>**Entonces:** emite alerta en la columna afectada. | Back | `ALERTA` | *(columna con error)* |
| `rmr_herencia.CRU.1` | Campo numérico heredado difiere de LGG | **Dado:** fila RMR enlazada a `LGG`, y campo numérico `c ∈ {rec_m, rqd_m, lrf_m, frf, frac_nat, abertura_mm, jrc10, espesor_relleno}` válido en `LGG`<br>**Cuando:** en `LGG` vale `≥ 0` (o `-1` en `abertura_mm`) y el valor en RMR está vacío o difiere (`|RMR - LGG| > 0.001` en decimales; `RMR ≠ LGG` en enteros); o cuando en `LGG` vale `-1` (`≠ abertura_mm`) y en RMR aparece un número `≠ -1`<br>**Entonces:** emite alerta en esa columna *(en Excel, `-1` en `LGG` pasado a celda vacía `""` es válido sin error)*.<br>*Sin par en `LGG` o campo `LGG` vacío/no numérico → `INDETERMINADO`.* | Back | `ALERTA` | *(campo discordante)* |
| `rmr_herencia.CRU.2` | Campo categórico o año heredado difiere de LGG | **Dado:** fila RMR enlazada a `LGG` y campo `c ∈ {lito1, lito2, lito3, resistencia, tipo_estructura, rugosidad, relleno, intemperismo, campana}` válido en `LGG` (para `campana`, además la hoja `RMR` debe incluir columna `Campaña`)<br>**Cuando:** normalizando espacios externos y mayúsculas (y enteros para `campana`/`rugosidad`), `RMR ≠ LGG` (o queda vacío cuando `LGG ≠ -1`; o tiene código cuando `LGG = -1`)<br>**Entonces:** emite alerta en esa columna.<br>*Sin par en `LGG`, campo `LGG` vacío o columna `Campaña` ausente en la hoja `RMR` → `INDETERMINADO`.* | Back | `ALERTA` | *(campo discordante)* |

### 2.2. Casos de prueba

**Contexto base `BHe`:** igual que `BEx`, fila `C1 = (0.00–1.50)` en `LGG` con `rec_m=1.50, rqd_m=0.80, lrf_m=0.20, frf=5, frac_nat=3, lito1=MZB, lito2=MZB, lito3=MZB_EQ, resistencia=R4, tipo_est1=JN, abertura=1.00, rugosidad=6, jrc10=7, intemperismo=SWD, relleno1=ca, espesor=0.50, campana=2025`.

| ID | Caso | Dato en hoja RMR | Contexto | Incidencias Back |
|---|---|---|---|---|
| `TC.rmr_herencia.001` | Copia exacta de todos los campos desde `LGG` | Todos idénticos a `BHe` | `BHe` | — |
| `TC.rmr_herencia.002` | `-1` de `LGG` representado como vacío `""` en Excel | `LGG!frac_nat = -1` y `RMR!frac_nat = ""` (igual en `OVD`) | `BHe` en `OVD` | — *(solo dispara si otro cálculo produce `#VALUE!`)* |
| `TC.rmr_herencia.003` | Caso real de bug Excel `#VALUE!` cuando solo uno entre `FRF`/`FracNat` es `-1` | `LGG!frf = -1, LGG!frac_nat = 3` → `total_frac = "#VALUE!"` | `BHe` con `frf = -1` | `rmr_herencia.LIM.1` · ALERTA (en `total_frac` y columnas propagadas) |
| `TC.rmr_herencia.004` | Cadena `"CHECK"` o `"ERROR"` dejada por fórmula Excel | `rec_m = "CHECK"` o `long_corrida = "ERROR"` | `BHe` | `rmr_herencia.LIM.1` · ALERTA |
| `TC.rmr_herencia.005` | Discrepancia numérica respecto a `LGG` (`rqd_m` o `abertura_mm`) | `LGG!rqd_m = 0.80` vs `RMR!rqd_m = 0.70` | `BHe` | `rmr_herencia.CRU.1` (`R405`) · ALERTA (en `rqd_m`) |
| `TC.rmr_herencia.006` | Discrepancia en litología o relleno (`LMT/MBL` o `cwf` vs `ca`) | `RMR!lito1 = LMT` vs `LGG!lito1 = MZB` | `BHe` | `rmr_herencia.CRU.2` (`R406`) · ALERTA (en `lito1`) |
| `TC.rmr_herencia.007` | Variación de espacios/mayúsculas en código (`" Ca "` vs `"ca"`) | `RMR!relleno = " CA "` vs `LGG!relleno1 = "ca"` | `BHe` | — *(normalización equivalente)* |
| `TC.rmr_herencia.008` | Hoja `RMR` sin columna `Campaña` en el Excel deja `campana` en `INDETERMINADO` | Hoja `RMR` sin cabecera `Campaña` | `BHe` (`LGG!campana=2025`) | — *(sin falso error por columna ausente)* |
| `TC.rmr_herencia.009` | Reinicio de `Corrida = 1` en bloque profundo enlaza por tramo `(de, a)` exacto | `RMR` tiene `C1 (0–1.5)` y `C1 (150–151.5)` igual que `LGG` | `BHe` | Enlaza cada fila RMR con su par `(de, a)` en LGG *(reporta duplicado solo en `rmr_corrida.CRU.3`)* |

---
## 3. Métricas Derivadas de Corrida (`long_corrida`, `rec_pct`, `rqd_pct`)

### 3.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `long_corrida.LIM.1` | Longitud de corrida fuera de (0, 1.60] | **Dado:** `long_corrida` numérico (o `a - de` en `UI`)<br>**Cuando:** `long_corrida ≤ 0` o `long_corrida > 1.60`<br>**Entonces:** en `Back` emite alerta `R425`; en `UI` marca la fila en `ERR / ERROR` (`rmr_fila.UI.2`).<br>*`de` o `a` vacío/inválido → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `long_corrida` |
| `long_corrida.CAL.1` | Cálculo de Long. Corrida (a - de) | **Dado:** `0 ≤ de < a` válidos<br>**Entonces:** `long_corrida = round_half_up(a - de, 2)`. En `Back`, si `|long_corrida - (a - de)| > 0.01`, emite alerta `R403`.<br>*Faltante o inválido en `de`, `a` o `long_corrida` → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `long_corrida` |
| `rec_pct.LIM.1` | Recuperación supera longitud de corrida | **Dado:** `rec_m ≥ 0` y `long_corrida > 0` válidos<br>**Cuando:** `rec_m > long_corrida` (o `rec_pct > 100`)<br>**Entonces:** en `Back` emite alerta (igual que `"ERROR"` en Excel); en `UI` suspende cálculo (`ERR / ERROR`, `"Inconsistencia física"`).<br>*Faltante o inválido en alguno → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `rec_pct` |
| `rec_pct.CAL.1` | Cálculo de Rec (%) | **Dado:** `rec_m ≥ 0` y `0 < long_corrida` con `rec_m ≤ long_corrida`<br>**Entonces:** `rec_pct = round_half_up((rec_m / long_corrida) * 100, 0)`. En `Back`, si `|rec_pct - esperado| > 1`, emite alerta `R423`.<br>*Faltante, `-1` o inválido en alguno → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `rec_pct` |
| `rqd_pct.LIM.1` | RQD supera recuperación o corrida | **Dado:** `rqd_m ≥ 0`, `rec_m ≥ 0` y `long_corrida > 0` válidos<br>**Cuando:** `rqd_m > rec_m` o `rqd_m > long_corrida` (o `rqd_pct > 100`)<br>**Entonces:** en `Back` emite alerta; en `UI` suspende cálculo (`ERR / ERROR`, `"Inconsistencia física"`).<br>*`rqd_m` vacío/`-1` o falla en dependencias → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `rqd_pct` |
| `rqd_pct.CAL.1` | Cálculo de RQD (%) | **Dado:** `0 ≤ rqd_m ≤ rec_m` y `long_corrida > 0`<br>**Entonces:** `rqd_pct = round_half_up((rqd_m / long_corrida) * 100, 0)`. En `Back`, si `|rqd_pct - esperado| > 1`, emite alerta `R422`.<br>*`rqd_m` vacío/`-1` (ej. `OVD`) o falla en dependencias → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `rqd_pct` |

### 3.2. Casos de prueba

**Contexto base `BMe`:** corrida `C1`: `de = 2.00`, `a = 3.30` (`long_corrida = 1.30`), `rec_m = 1.30`, `rec_pct = 100`, `rqd_m = 0.30`, `rqd_pct = 23`.

| ID | Caso | Valores | UI | Incidencias Back |
|---|---|---|---|---|
| `TC.rmr_metricas.001` | Cálculo exacto estándar (`0.30 / 1.30 = 23.08% → 23%`) | `BMe` | `perf=1.30, rec_pct=100%, rqd_pct=23%` | — |
| `TC.rmr_metricas.002` | Mitad `.5` exacta en porcentaje (`0.60 / 1.60 = 37.5% → 38`) | `de=0.00, a=1.60, rec_m=1.60, rqd_m=0.60` (`37.5%`) | `rqd_pct = 38%` *(half-up)* | `38` pasa; `36` falla `rqd_pct.CAL.1` |
| `TC.rmr_metricas.003` | Caso real de `Long. Corrida` adulterada (`39.1–40.3 = 1.20` puesta como `1.60`) | `de=39.10, a=40.30, long_corrida=1.60, rec_m=1.00, rec_pct=63` | Usa `perf=1.20, rec_pct=83%` | `long_corrida.CAL.1` · ALERTA<br>`rec_pct.CAL.1` · ALERTA |
| `TC.rmr_metricas.004` | Corrida `> 1.60 m` (`1.61 m`) | `de=0.00, a=1.61, long_corrida=1.61` | `ERR / ERROR` (`-` en derivados) | `long_corrida.LIM.1` · ALERTA |
| `TC.rmr_metricas.005` | `rec_m = 0` válido en corrida `1.50 m` | `de=0.00, a=1.50, rec_m=0, rec_pct=0, rqd_m=0, rqd_pct=0` | `rec_pct=0%, rqd_pct=0%` *(si el resto está completo)* | — |
| `TC.rmr_metricas.006` | Recuperación mayor a longitud (`rec_m = 1.40 > 1.30`) | `rec_m=1.40, long_corrida=1.30, rec_pct=108` | `ERR / ERROR` (`Inconsistencia física`) | `rec_pct.LIM.1` · ALERTA |
| `TC.rmr_metricas.007` | RQD mayor a Recuperación (`rqd_m = 1.10 > rec_m = 1.00`) | `rec_m=1.00, rqd_m=1.10` (`long=1.30`) | `ERR / ERROR` (`Inconsistencia física`) | `rqd_pct.LIM.1` · ALERTA |
| `TC.rmr_metricas.008` | `rqd_m = -1` en cobertura `OVD` (en Excel `rqd_m = ""`, `rqd_pct = ""`) | `rqd_m = ""` / `-1` | `ERR / ERROR` (por campo incompleto) | `rqd_pct.CAL.1` = `INDETERMINADO` |

---
## 4. Fracturación, Frecuencia y Espaciamiento (`total_frac`, `ff_1m`, `espaciamiento_mm`)

- **Dependencia previa `FRF`:** en LGG se calcula `FRF = floor(round_half_up(lrf_m * 100, 0) / 5) + 1` si `lrf_m > 0`, sino `0` (`02_01 §5`). En RMR se hereda directo desde `LGG` (Back valida igualdad con `rmr_herencia.CRU.1`).

### 4.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `total_frac.LIM.1` | Total de fracturas negativo | **Dado:** `total_frac` numérico y `frf ≥ 0`, `frac_nat ≥ 0` válidos<br>**Cuando:** `total_frac < 0`<br>**Entonces:** emite alerta `R130` en `total_frac`.<br>*Dependencia raíz negativa, vacía o `-1` → `INDETERMINADO`.* | Back | `ALERTA` | `total_frac` |
| `total_frac.CAL.1` | Cálculo de Total de Fracturas | **Dado:** `frf ≥ 0` y `frac_nat ≥ 0` válidos<br>**Entonces:** `total_frac = round_half_up(frf + frac_nat, 0)`. En `Back`, si `|total_frac - esperado| > 0.01`, emite alerta `R410`.<br>*Alguno vacío o `-1` → `INDETERMINADO` (en Excel, sumar `"" + n` dispara `#VALUE!` en `rmr_herencia.LIM.1`).* | UI / Back | `ALERTA` *(Back)* | `total_frac` |
| `ff_1m.LIM.1` | FF/1m negativo | **Dado:** `ff_1m` numérico, `long_corrida > 0` y `total_frac ≥ 0` válidos<br>**Cuando:** `ff_1m < 0`<br>**Entonces:** emite alerta `R130` en `ff_1m`.<br>*Dependencia negativa, vacía o `-1` → `INDETERMINADO`.* | Back | `ALERTA` | `ff_1m` |
| `ff_1m.CAL.1` | Cálculo de FF/1m | **Dado:** `total_frac ≥ 0` y `long_corrida > 0` válidos<br>**Entonces:** `ff_1m = round_half_up(total_frac / long_corrida, 0)` (cuando `total_frac = 0`, resulta `0`). En `Back`, si `|ff_1m - esperado| > 1`, emite alerta `R424`.<br>*Faltante o inválido en alguno → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `ff_1m` |
| `espaciamiento_mm.LIM.1` | Espaciamiento negativo | **Dado:** `espaciamiento_mm` numérico, `long_corrida > 0` y `total_frac ≥ 0` válidos<br>**Cuando:** `espaciamiento_mm < 0`<br>**Entonces:** emite alerta `R130` en `espaciamiento_mm`.<br>*Dependencia negativa, vacía o `-1` → `INDETERMINADO`.* | Back | `ALERTA` | `espaciamiento_mm` |
| `espaciamiento_mm.CAL.1` | Cálculo de Espaciamiento (mm) | **Dado:** `total_frac ≥ 0` y `long_corrida > 0` válidos<br>**Entonces:** si `total_frac > 0`, `espaciamiento_mm = round_half_up((long_corrida / total_frac) * 1000, 0)`; si `total_frac = 0`, `espaciamiento_mm = round_half_up(long_corrida * 1000, 0)`. En `Back`, si `|espaciamiento_mm - esperado| > 2`, emite alerta `R411`.<br>*Faltante o inválido en alguno → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `espaciamiento_mm` |

### 4.2. Casos de prueba

**Contexto base `BFr`:** corrida `de = 2.00, a = 3.30` (`long_corrida = 1.30`), `lrf_m = 1.00`, `frf = 21`, `frac_nat = 2`.

| ID | Caso | Valores | UI | Incidencias Back |
|---|---|---|---|---|
| `TC.rmr_fracturacion.001` | Estándar con fracturas (`21 + 2 = 23`; `FF = 18`; `S = 57 mm`) | `BFr`, `total_frac=23, ff_1m=18, espaciamiento_mm=57` | `total_frac=23, ff_1_m=18, spacing_mm=57` | — |
| `TC.rmr_fracturacion.002` | Roca masiva sin fracturas (`total_frac = 0` → `FF = 0`, `S = long * 1000`) | `de=0, a=1.50, lrf=0, frf=0, frac_nat=0, total_frac=0, ff_1m=0, esp=1500` | `total_frac=0, ff_1_m=0, spacing_mm=1500` | — |
| `TC.rmr_fracturacion.003` | Caso real `FEGT20-002`: `FRF = 13, FracNat = 0` pero `Total Frac` alterado a `0` | `long=0.60, lrf=0.60, frf=13, fn=0, tf=0, ff=0, esp=600` | Calcula `tf=13, ff=22, esp=46` | `total_frac.CAL.1` (`R410`) · ALERTA<br>`ff_1m.CAL.1` (`R424`) · ALERTA<br>`espaciamiento_mm.CAL.1` (`R411`) · ALERTA |
| `TC.rmr_fracturacion.004` | Margen tolerado de `2 mm` vs exceso de `3 mm` en Espaciamiento | `BFr` (`esperado = 57 mm`): prueba `59 mm` vs `60 mm` | `57 mm` | `59 mm`: — ; `60 mm`: `espaciamiento_mm.CAL.1` · ALERTA |
| `TC.rmr_fracturacion.005` | Valor negativo en `total_frac`, `ff_1m` o `espaciamiento_mm` | `espaciamiento_mm = -10` (con `frf=21, fn=2`) | No ocurre | `espaciamiento_mm.LIM.1` (`R130`) · ALERTA |
| `TC.rmr_fracturacion.006` | `total_frac` negativo por dependencia negativa suprime cascada `R130` | `frf = -1, total_frac = -1` | `ERR` | `—` en `total_frac.LIM.1` *(suprime cascada)* |
| `TC.rmr_fracturacion.007` | `FF/1m` con `total_frac = 0` pero `ff_1m = 5` | `tf=0, ff_1m=5, esp=1500` | `ff_1_m=0` | `ff_1m.CAL.1` (`R424`) · ALERTA *(requiere corregir filtro `> 0` en `rmr_rules.py:304`)* |

---
## 5. Clasificación de Relleno y Agua Teórica (`clasificacion_relleno`, `presencia_agua`)

**Tabla oficial `Clasificación de Relleno` (`DATOS LG` `$BA$13:$BB$27` y `rmr_rules.py`):**

| Clase | Descripción | Códigos (insensible a mayúsculas) | Equivalencias descriptivas admitidas en Back |
|---|---|---|---|
| **`1`** | Relleno blando | `ca`, `sand`, `ch`, `cl`, `gy`, `RXF`, `GOU`, `PAT` | `Calcita`, `Arena`, `Clorita`, `Arcilla`, `Yeso`, `Roca triturada`, `Panizo`, `Patinas` |
| **`2`** | Relleno duro | `FBX`, `SIO`, `QZ`, `SU`, `OX`, `ep` | `Brecha de falla`, `Silicatos`, `Cuarzo`, `Sulfuros`, `Oxido de cobre`, `Epídota` |
| **`3`** | Sin relleno | `cwf` | `Limpia, sin relleno`, `Sin relleno` |

**Criterio teórico `Presencia de Agua` (política SSOT del sistema y `calculator.py:108-119`):** usa la cota final `a` respecto al Nivel Freático configurado en el sistema `NF` (`umbral_seco = NF - 5`), sin depender de pestañas externas del Excel:
- `a < NF - 5` → `CDC` (Completamente seco)
- `NF - 5 ≤ a < NF` → `DPH` (Húmedo)
- `a ≥ NF` → `WTM` (Mojado)
*(Parámetro por defecto del sistema en `UI / BD` y `Back`: **`NF = 97.0 m` → `92.0 / 97.0 m`**).*

### 5.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `clasificacion_relleno.CAL.1` | Cálculo de Clasificación de Relleno | **Dado:** `relleno` en catálogo oficial (`≠ -1`, normalizado sin distinguir mayúsculas/minúsculas)<br>**Entonces:** asigna `{1, 2, 3}` según tabla oficial. En `Back`, si `clasificacion_relleno ≠ clase_esperada`, emite alerta `R421`. *(Corregir `RmrGrid.tsx:20-24`, hoy sensible a mayúsculas).*<br>*`relleno` vacío, `-1` o fuera de catálogo → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `clasificacion_relleno` |
| `presencia_agua.COD.1` | Presencia de Agua fuera de catálogo | **Cuando:** `presencia_agua` no está vacío ni vale `-1`<br>**Entonces:** debe pertenecer a `{CDC, DPH, WTM, DGE, FGF}` (`R114`). | Back | `ALERTA` | `presencia_agua` |
| `presencia_agua.CAL.1` | Cálculo de Presencia de Agua por NF | **Dado:** `a ≥ 0` y umbral `NF` configurado en la política del sistema (por defecto `NF = 97.0 m`, `seco = NF - 5 = 92.0 m`)<br>**Entonces:** asigna `CDC` si `a < NF - 5`, `DPH` si `NF - 5 ≤ a < NF`, y `WTM` si `a ≥ NF`. En `Back`, si `presencia_agua` (`∉ {-1, ""}`) difiere del código teórico, emite alerta `R310`.<br>*`a` vacío/inválido → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `presencia_agua` |

### 5.2. Casos de prueba

**Contexto base `BDeR`:** `de=2.00, a=3.30`, `NF = 97.0 m` (`umbral_seco = 92.0 m`).

| ID | Caso | Entrada | UI | Incidencias Back |
|---|---|---|---|---|
| `TC.rmr_derivados.001` | Relleno blando (`"CA"`, `"Cl"`, `"GOU"`) | `relleno = "CA"` (igual `sand`, `RXF`) | `clasif_relleno = 1` | — (`1`); `2`/`3` → `clasificacion_relleno.CAL.1` · ALERTA |
| `TC.rmr_derivados.002` | Relleno duro en minúsculas (`"qz"`, `"Sio"`, `"EP"`) | `relleno = "qz"` | `2` en `formulaEngine` *(corregir `RmrGrid` que hoy muestra `1`)* | — (`2`); `1`/`3` → `clasificacion_relleno.CAL.1` · ALERTA |
| `TC.rmr_derivados.003` | Caso real `FEGT25-022`: `cwf` clasificado como `1` | `relleno = cwf, clasif = 1` | `clasif_relleno = 3` | `clasificacion_relleno.CAL.1` (`R421`) · ALERTA |
| `TC.rmr_derivados.004` | Relleno desconocido (`"XYZ"`) no debe asumir clase `1` silenciosamente | `relleno = "XYZ", clasif = 1` | Hoy muestra `1` por fallback en `UI / BD` (corregir) | `INDETERMINADO` |
| `TC.rmr_derivados.005` | Fronteras Agua `NF = 97 m` (`91.99` → `CDC`, `92.00` → `DPH`, `96.99` → `DPH`, `97.00` → `WTM`) | `a = 91.99` vs `92.00` vs `97.00` | `CDC` / `DPH` / `WTM` | Coincide → — ; distinto (`CDC` en `92.00`) → `presencia_agua.CAL.1` · ALERTA |
| `TC.rmr_derivados.006` | Agua teórica con `NF` explícitamente configurado (`80 m` → `75 / 80 m`) | `a = 76.00`, `presencia_agua = DPH`, `NF=80` configurado | Con `waterTableM=80`: `DPH` | — *(sin depender de hoja externa `DATOS LG`)* |
| `TC.rmr_derivados.007` | Código fuera de catálogo (`"SECO"`, `"H2O"`) | `presencia_agua = "SECO"` | Ignorado (calcula con `a`) | `presencia_agua.COD.1` (`R114`) · ALERTA |

---
## 6. Sub-ratings Base RMR'76 y RMR'89 (`Resistencia`, `RQD` y `Espaciamiento`)

**Tablas y ecuaciones oficiales (`DATOS LG`, Excel `Validación_RMR`/`RMR`, `calculator.py` y `formulaEngine.ts`):**

- **1. Resistencia (`r76_resistencia = r89_resistencia`, `$AK$4:$AL$10`):** `R0 → 0`, `R1 → 1`, `R2 → 2`, `R3 → 4`, `R4 → 7`, `R5 → 12`, `R6 → 15`.
- **2. RQD (`r76_rqd = r89_rqd`):** para `0 ≤ RQD% ≤ 100`:  
  $$\text{Score}_{\text{RQD}} = \operatorname{round\_half\_up}\big(-0.000006 \cdot \text{RQD\%}^3 + 0.0015 \cdot \text{RQD\%}^2 + 0.0806 \cdot \text{RQD\%} + 3.0282,\ 0\big)$$
  *(Ejemplos exactos: `0% → 3`, `23% → 6`, `50% → 10`, `75% → 15`, `90% → 18`, `100% → 20`)*.
- **3. Espaciamiento `RMR'76` (`r76_espaciamiento`, $S = \text{espaciamiento\_mm}$):**
  - $S \le 50 \rightarrow 5$
  - $50 < S < 3000 \rightarrow \operatorname{round\_half\_up}(6.038 \cdot \ln(S) - 19.63,\ 0)$ *(nota matemática de la curva Excel: para $S \in [51, 54]\text{ mm}$ da `4`)*
  - $S \ge 3000 \rightarrow 30$
- **4. Espaciamiento `RMR'89` (`r89_espaciamiento`, $S = \text{espaciamiento\_mm}$):**
  - $0 \le S < 850 \rightarrow \operatorname{round\_half\_up}(-0.000005 \cdot S^2 + 0.0136 \cdot S + 5.2849,\ 0)$
  - $850 \le S \le 2000 \rightarrow \operatorname{round\_half\_up}(0.0056 \cdot S + 8.8775,\ 0)$
  - $S > 2000$: en **Excel (`Back`)** devuelve `"Error"` (`rmr_herencia.LIM.1`); en **`UI / BD`** capa en `20` pts *(en corridas válidas $\le 1.60\text{ m}$, $S$ máximo posible es `1600 mm`)*.

### 6.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `r_resistencia.CAL.1` | Sub-rating de Resistencia (76/89) | **Dado:** `resistencia ∈ {R0..R6}` válido<br>**Entonces:** `r76_resistencia = r89_resistencia` según tabla `R0..R6`. En `Back`, si difiere (o es distinto cuando `resistencia` está informada), emite alerta.<br>*`resistencia` vacía, `-1` o inválida → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_resistencia` / `r89_resistencia` |
| `r_rqd.CAL.1` | Sub-rating de RQD (76/89) | **Dado:** `0 ≤ rqd_pct ≤ 100` válido<br>**Entonces:** `r76_rqd = r89_rqd` por polinómica cúbica redondeada a entero. En `Back`, si `rqd_pct < 0` o `> 100` o el puntaje registrado difiere del calculado, emite alerta.<br>*`rqd_pct` vacío o inválido → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_rqd` / `r89_rqd` |
| `r76_espaciamiento.CAL.1` | Sub-rating Espaciamiento RMR'76 | **Dado:** `espaciamiento_mm ≥ 0` válido<br>**Entonces:** aplica fórmula logarítmica con topes `5` (`≤ 50 mm`) y `30` (`≥ 3000 mm`). En `Back`, si difiere, emite alerta.<br>*`espaciamiento_mm` vacío o `< 0` → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_espaciamiento` |
| `r89_espaciamiento.CAL.1` | Sub-rating Espaciamiento RMR'89 | **Dado:** `0 ≤ espaciamiento_mm ≤ 2000` válido<br>**Entonces:** aplica curva cuadrática (`< 850 mm`) o lineal (`850–2000 mm`); si `> 2000 mm`, en `UI` capa en `20` y en `Back` / Excel reporta error (`> 2000 mm`). En `Back`, si difiere del calculado, emite alerta.<br>*`espaciamiento_mm` vacío o `< 0` → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r89_espaciamiento` |

### 6.2. Casos de prueba

**Contexto base `BBa`:** corrida `BMe` (`de=2.00, a=3.30, rqd_pct=23, espaciamiento_mm=57, resistencia=R4`).

| ID | Caso | Parámetro probado | UI | Incidencias Back |
|---|---|---|---|---|
| `TC.rmr_base.001` | Resistencia extrema `R0 (0)` y `R6 (15)` y base `R4 (7)` | `R0` / `R4` / `R6` | `0` / `7` / `15` (igual en `'76` y `'89`) | Coincide → — ; alterado (ej. `R4 → 12`) → `r_resistencia.CAL.1` · ALERTA |
| `TC.rmr_base.002` | RQD extremos `0% (3)` y `100% (20)` y base `23% (6)` | `rqd_pct = 0` / `23` / `100` | `3` / `6` / `20` | Coincide → — ; discrepante → `r_rqd.CAL.1` · ALERTA |
| `TC.rmr_base.003` | `RQD% > 100` o `< 0` en Excel (`"Error"`) | `rqd_pct = 105` | `ERR / ERROR` (`Inconsistencia física`) | `r_rqd.CAL.1` / `rmr_herencia.LIM.1` · ALERTA |
| `TC.rmr_base.004` | Espaciamiento `RMR'76` fronteras (`50 → 5`, `57 → 5`, `1500 → 25`, `3000 → 30`) | `S = 50` / `57` / `1500` / `3000` | `5` / `5` / `25` / `30` | Coincide → — ; discrepante → `r76_espaciamiento.CAL.1` · ALERTA |
| `TC.rmr_base.005` | Espaciamiento `RMR'89` cambio de tramo `849 mm (13)` vs `850 mm (14)` y `2000 mm (20)` | `S = 849` / `850` / `2000` | `13` / `14` / `20` | Coincide → — ; discrepante → `r89_espaciamiento.CAL.1` · ALERTA |
| `TC.rmr_base.006` | `S = 2001 mm` contrasta cap en `UI` (`20`) vs `"Error"` en Excel | `S = 2001` *(si `long ≤ 1.60`, no ocurre en `UI`)* | `20` (`RMR'89`), `26` (`RMR'76`) | `rmr_herencia.LIM.1` (`"Error"`) / `r89_espaciamiento.CAL.1` · ALERTA |

---
## 7. Sub-ratings de Condición de Juntas (`Abertura`, `Rugosidad`, `Relleno`, `Intemperismo`, `Persistencia`, `Condición de Juntas`)

**Tablas oficiales de puntuación (`DATOS LG`, Excel `Validación_RMR`/`RMR`, `calculator.py`, `formulaEngine.ts`):**

- **1. Abertura (`r76_abertura`, `r89_abertura`):**

| `abertura_mm` | `RMR'76` | `RMR'89` |
|---|---:|---:|
| `= 0` | `5` | `6` |
| `0 < ab < 0.1` | `4` | `5` |
| `0.1 ≤ ab ≤ 1.0` | `3` | `3` |
| `1.0 < ab ≤ 5.0` | `1` | `1` |
| `> 5.0` | `0` | `0` |
| `-1` *(en LGG)* | Anula juntas (`0` UI / BD · `""` Excel) | Anula juntas (`0` UI / BD · `""` Excel) |

- **2. Rugosidad (`r76_rugosidad`, `r89_rugosidad`, `$AV$13:$AX$21`):**

| Perfil `rugosidad` | `1` | `2` | `3` | `4` | `5` | `6` | `7` | `8` | `9` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `RMR'76` | `5` | `4` | `3` | `4` | `3` | `1` | `3` | `1` | `0` |
| `RMR'89` | `6` | `5` | `3` | `5` | `3` | `1` | `3` | `1` | `0` |

- **3. Relleno (`r76_relleno`, `r89_relleno`):**
  - `relleno1 = -1` (`S/I`) → **`0`** (`'76` y `'89`), **incluso si `espesor_relleno = 0`** *(sin información de relleno no fabrica puntaje)*.
  - `clasificacion_relleno = 3` (`cwf`) **o** (`clasificacion_relleno ∈ {1, 2}` con `espesor_relleno = 0`) → **`5`** (`'76`) / **`6`** (`'89`).
  - `clasificacion_relleno ∈ {1, 2}` con `espesor_relleno = -1` (`S/I`) → **`0`** (`'76` y `'89`).
  - `clasificacion_relleno = 2` (Duro) y `0 < espesor_relleno ≤ 5` → **`4 / 4`**; `espesor_relleno > 5` → **`2 / 2`**.
  - `clasificacion_relleno = 1` (Blando) y `0 < espesor_relleno ≤ 5` → **`2 / 2`**; `espesor_relleno > 5` → **`0 / 0`**.
- **4. Intemperismo (`r76_intemperismo`, `r89_intemperismo`, `$BI$13:$BK$18`):**

| `intemperismo` | `UWF` | `SWD` | `MWM` | `HWA` | `CWC` | `RS` |
|---|---:|---:|---:|---:|---:|---:|
| `RMR'76` | `5` | `4` | `3` | `1` | `0` | `0` |
| `RMR'89` | `6` | `5` | `3` | `1` | `0` | `0` |

- **5. Persistencia (`r76_persistencia`, `r89_persistencia`):**  
  $$\text{Persistencia} = \operatorname{round\_half\_up}\!\left(\frac{r_{\text{abertura}} + r_{\text{rugosidad}} + r_{\text{relleno}} + r_{\text{intemperismo}}}{4},\ 0\right)$$
- **6. Condición de Juntas (`r76_juntas`, `r89_juntas`):**  
  $$r_{\text{juntas}} = r_{\text{abertura}} + r_{\text{rugosidad}} + r_{\text{relleno}} + r_{\text{intemperismo}} + r_{\text{persistencia}} \quad (\text{rango válido } [0, 30])$$

### 7.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `r_juntas.LIM.1` | Anulación de juntas con abertura = -1 | **Cuando:** `abertura_mm = -1` (vacía `""` en Excel por `-1` en LGG)<br>**Entonces:** la `UI` (y `BD`) fija en `0` los `5` sub-ratings (`abertura, rugosidad, relleno, intemperismo, persistencia`) y `Condición de Juntas` sin invalidar la corrida aunque `rugosidad`, `espesor`, `relleno1` o `intemperismo` también valgan `-1`; en `Back` / Excel quedan vacíos `r_abertura`, `r_persistencia` y `r_juntas` (sin puntuar). | UI / Back | `—` | `r76_juntas` / `r89_juntas` |
| `r_abertura.CAL.1` | Sub-rating de Abertura (76/89) | **Dado:** `abertura_mm ≥ 0` válido<br>**Entonces:** calcula `r76_abertura` y `r89_abertura` por tramos (`0`, `<0.1`, `0.1–1`, `1–5`, `>5`). En `Back`, si difiere, emite alerta.<br>*`abertura_mm` vacío, `-1` o `< 0` → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_abertura` / `r89_abertura` |
| `r_rugosidad.CAL.1` | Sub-rating de Rugosidad (76/89) | **Dado:** `rugosidad ∈ {1..9}` o `-1` (y `abertura_mm ≠ -1` en `UI`)<br>**Entonces:** asigna puntaje `'76` y `'89` según tabla oficial (`-1` aporta `0`). En `Back`, si difiere, emite alerta.<br>*`rugosidad` vacío o inválido → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_rugosidad` / `r89_rugosidad` |
| `r_relleno.CAL.1` | Sub-rating de Relleno (76/89) | **Dado:** `clasificacion_relleno ∈ {1, 2, 3}` y `espesor_relleno` válidos, o `-1` en alguno (`abertura_mm ≠ -1` en `UI`)<br>**Entonces:** si `relleno1 = -1` (aun con `espesor = 0`) o `espesor = -1` con relleno mineral, aporta `0`; en otro caso aplica tabla oficial. En `Back`, si difiere, emite alerta.<br>*Alguno vacío o código inválido → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_relleno` / `r89_relleno` |
| `r_intemperismo.CAL.1` | Sub-rating de Intemperismo (76/89) | **Dado:** `intemperismo ∈ {UWF..RS}` o `-1` (y `abertura_mm ≠ -1` en `UI`)<br>**Entonces:** asigna puntaje `'76` y `'89` según tabla oficial (`-1` aporta `0`). En `Back`, si difiere, emite alerta.<br>*`intemperismo` vacío o inválido → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_intemperismo` / `r89_intemperismo` |
| `r_persistencia.CAL.1` | Cálculo de Persistencia (76/89) | **Dado:** los `4` sub-ratings (`abertura`, `rugosidad`, `relleno`, `intemperismo`) calculados en la versión correspondiente<br>**Entonces:** `persistencia = round_half_up((r_ab + r_rug + r_rel + r_int) / 4, 0)`. En `Back`, si difiere (o falta cuando `r_abertura` existe), emite alerta.<br>*Falta `r_abertura` o alguno de los `4` sub-ratings → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_persistencia` / `r89_persistencia` |
| `r_juntas.LIM.2` | Condición de Juntas fuera de [0, 30] | **Dado:** `r76_juntas` o `r89_juntas` numérico<br>**Cuando:** `< 0` o `> 30`<br>**Entonces:** emite alerta `R_RMR76_JUNTAS_RANGE` / `R_RMR89_JUNTAS_RANGE`. | Back | `ALERTA` | `r76_juntas` / `r89_juntas` |
| `r_juntas.CAL.1` | Suma Condición de Juntas (76/89) | **Dado:** al menos un sub-rating de juntas informado (con vacíos tratados como `0`)<br>**Entonces:** `r_juntas = r_abertura + r_rugosidad + r_relleno + r_intemperismo + r_persistencia`. En `Back`, si está vacío con suma `> 0` o `|r_juntas - suma| > 0.5`, emite alerta `R_RMR76_JUNTAS_MISMATCH` / `R_RMR89_JUNTAS_MISMATCH`.<br>*Ningún sub-rating informado → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_juntas` / `r89_juntas` |

### 7.2. Casos de prueba

**Contexto base `BJu`:** fila `R5` de `Excel_RMR`: `abertura=2.0, rugosidad=4, relleno=ca (clase 1), espesor_relleno=2.0, intemperismo=SWD`. Sub-ratings `'76`: `1+4+2+4 = 11`, `P = 3`, `J76 = 14`; `'89`: `1+5+2+5 = 13`, `P = 3`, `J89 = 16`.

| ID | Caso | Datos de junta | UI | Incidencias Back |
|---|---|---|---|---|
| `TC.rmr_juntas.001` | Caso base exacto (`BJu`) | `BJu` completo | `P=3/3`, `J=14/16` | — |
| `TC.rmr_juntas.002` | Fronteras de Abertura (`0`, `0.05`, `0.1`, `1.0`, `5.0`, `5.01`) | `abertura_mm = 0` / `0.05` / `0.1` / `1.0` / `5.01` | `5/6` · `4/5` · `3/3` · `3/3` · `0/0` | Coincide → — ; distinto → `r_abertura.CAL.1` · ALERTA |
| `TC.rmr_juntas.003` | Rugosidad no lineal (`1→5/6`, `2→4/5`, `3→3/3`, `7→3/3`, `9→0/0`) | `rugosidad = 7` | `3` (`'76`) y `3` (`'89`) | Coincide → — ; `r_rugosidad = 1` → `r_rugosidad.CAL.1` · ALERTA |
| `TC.rmr_juntas.004` | Relleno duro `QZ` en `≤ 5 mm (4)` vs `> 5 mm (2)` | `relleno = QZ, espesor = 5.0` vs `5.01` | `4/4` vs `2/2` | Coincide → — ; discrepante → `r_relleno.CAL.1` · ALERTA |
| `TC.rmr_juntas.005` | Caso real `FEGT24-013`: `ca` con `0.1 mm` puntuado `0` en lugar de `2` | `relleno = ca, clasif = 1, esp = 0.1, fl76 = 0` | `2` (`'76`) y `2` (`'89`) | `r_relleno.CAL.1` · ALERTA |
| `TC.rmr_juntas.006` | Fórmula `espesor = 0` con `ca` o `cwf` con `espesor > 0` | `relleno = ca, esp = 0` (igual `cwf, esp = 1`) | `5` (`'76`) / `6` (`'89`) | — *(regla literal actual de Excel, `calculator.py` y `formulaEngine.ts`)* |
| `TC.rmr_juntas.007` | Intemperismo (`UWF→5/6`, `MWM→3/3`, `HWA→1/1`, `RS→0/0`) | `intemperismo = UWF` / `RS` | `5/6` · `0/0` | Coincide → — ; `UWF` puntuado `9` en `'76` → `r_intemperismo.CAL.1` · ALERTA |
| `TC.rmr_juntas.008` | Persistencia redondea `.5` hacia arriba (`(4+3+2+1)/4 = 2.5 → 3`) | `sub = 4, 3, 2, 1` (`suma = 10`) | `P = 3` | `P = 3` → — ; `P = 2` → `r_persistencia.CAL.1` · ALERTA |
| `TC.rmr_juntas.009` | Anulación por `abertura = -1` en roca (`BJu` con `abertura = -1`, incluso con `espesor/relleno1/rugosidad = -1`) | `LGG!abertura = -1` (y opcionalmente `-1` en `espesor/relleno1/rugosidad`) | `ab..juntas = 0`, calcula `RMR76=28, RMR89=34` | `r_ab/per/juntas = ""` → — |
| `TC.rmr_juntas.010` | Tramo `SE` con `abertura = 0, espesor = 0, relleno = cwf, rug = 1, intemp = UWF` | `tipo_est = SE` con datos completos | `J76 = 25, J89 = 30` (sin anular) | — |
| `TC.rmr_juntas.011` | Descuadre en `Condición de Juntas` o celda vacía cuando suma `> 0` | `J89 = 22` (suma `16`) o `J89 = ""` con sub-ratings `16` | Siempre `16` | `r_juntas.CAL.1` (`R_RMR89_JUNTAS_MISMATCH`) · ALERTA |
| `TC.rmr_juntas.012` | `Condición de Juntas` fuera de rango (`32` o `-2`) | `r76_juntas = 32` | Siempre `≤ 30` | `r_juntas.LIM.2` (`R_RMR76_JUNTAS_RANGE`) · ALERTA |
| `TC.rmr_juntas.013` | `-1` (`S/I`) parcial en `relleno1` (`esp=0`), `espesor` (`rel=cl`) o `rugosidad/resistencia` | `BJu` con `relleno1=-1, esp=0` vs `rel=cl, esp=-1` vs `res=-1` | Aporta `0` en ese sub-rating sin producir `ERR`; celda vacía `""` sí da `ERR` | — |

---
## 8. Sub-rating de Agua, Totales RMR, Calidad de Roca y Litología Final

**Tabla oficial `Agua` (`DATOS LG` `$BN$13:$BP$17`):**

| `presencia_agua` | `CDC` (Seco) | `DPH` (Húmedo) | `WTM` (Mojado) | `DGE` (Goteo) | `FGF` (Flujo) |
|---|---:|---:|---:|---:|---:|
| `RMR'76` | `10` | `7` | **`7`** | `4` | `0` |
| `RMR'89` | `15` | `10` | `7` | `4` | `0` |

**Tabla oficial `CALIDAD DE ROCA`:** `81–100` → `Muy Buena` · `61–80` → `Buena` · `41–60` → `Regular` · `21–40` → `Mala` · `0–20` → `Muy Mala`.

### 8.1. Catálogo de reglas

| Código(s) | Regla | Descripción | Capa | Severidad | Error en |
|---|---|---|---|---|---|
| `r_agua.CAL.1` | Sub-rating de Agua (76/89) | **Dado:** `presencia_agua ∈ {CDC, DPH, WTM, DGE, FGF}` y en `Back` `r_resistencia` informado<br>**Entonces:** asigna puntaje `'76` (`10, 7, 7, 4, 0`) y `'89` (`15, 10, 7, 4, 0`) según el código `presencia_agua` de la fila *(sin puntuar agua en suelos `OVD` sin resistencia en Excel)*. En `Back`, si difiere, emite alerta.<br>*`presencia_agua` vacío/`-1`/inválido o `r_resistencia` vacío en Excel → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_agua` / `r89_agua` |
| `rmr_total.LIM.1` | Puntaje total RMR fuera de [0, 100] | **Dado:** `rmr76` o `rmr89` numérico<br>**Cuando:** `< 0` o `> 100`<br>**Entonces:** emite alerta `R_RMR76_RANGE` / `R_RMR89_RANGE`. | Back | `ALERTA` | `rmr76` / `rmr89` |
| `rmr_total.CAL.1` | Suma total RMR'76 y RMR'89 | **Dado:** al menos un componente principal informado (vacíos tratados como `0` en Excel)<br>**Entonces:** `rmr = r_resistencia + r_rqd + r_espaciamiento + r_juntas + r_agua` (en `'76` y `'89`). En `Back`, si difiere de `rmr` registrado (`> 0.5`) o está vacío teniendo componentes, emite alerta `R_RMR76_MISMATCH` / `R_RMR89_MISMATCH`.<br>*Ningún componente informado → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `rmr76` / `rmr89` |
| `calidad_roca.CAL.1` | Clasificación Calidad de Roca | **Dado:** `0 ≤ rmr ≤ 100` válido (evaluado independientemente en `'76` y `'89`)<br>**Entonces:** clasifica `≥81 Muy Buena`, `61–80 Buena`, `41–60 Regular`, `21–40 Mala`, `0–20 Muy Mala`. En `Back`, si difiere o aparece `FALSE` (`rmr = 0` en fórmula Excel vieja), emite alerta.<br>*`rmr` vacío o fuera de `[0, 100]` → `INDETERMINADO`.* | UI / Back | `ALERTA` *(Back)* | `r76_calidad_roca` / `r89_calidad_roca` |
| `litologia_final.CAL.1` | Litología resumen de fila RMR (Back / BD) | **Dado:** `lito1` válido (y `lito3` en formato `V2`)<br>**Entonces:** en `Back` Excel `2026` / `Validacion_logueo_con _formuls` (y en `BD` `dbo.ValidacionRMR.LitologiaFinal`) toma `lito1`; en Excel `LGG_2020-2025_V2.xlsx` toma `lito3` *(en `UI` se muestran `lito1`, `lito2` y `lito3` heredadas por separado)*. | Back | `—` | `Litologia` |

### 8.2. Casos de prueba

**Contexto base `BTo`:** corrida `R5` de `Excel_RMR`: `res=7, rqd=6, sp76=5, sp89=6, J76=14, J89=16, agua=CDC (w76=10, w89=15)` → `RMR'76 = 42 (Regular)`, `RMR'89 = 50 (Regular)`.

| ID | Caso | Datos | UI | Incidencias Back |
|---|---|---|---|---|
| `TC.rmr_total.001` | Suma y calidad base (`42` y `50` → `Regular`) | `BTo` | `rmr76=42 (Regular), rmr89=50 (Regular)` | — |
| `TC.rmr_total.002` | Agua `WTM` puntúa `7` en `RMR'76` (no `4`) | `presencia_agua = WTM, w76 = 7, w89 = 7` | `w76 = 7, w89 = 7` | — ; si `w76 = 4` → `r_agua.CAL.1` · ALERTA |
| `TC.rmr_total.003` | Cobertura `OVD` sin resistencia no debe puntuar agua en Excel | `lito1 = OVD, res = "", presencia_agua = CDC, w76 = "", w89 = ""` | `ERR / ERROR` (por falta de `res`) | — *(si `w76=10` con `res=""`, contradice Excel)* |
| `TC.rmr_total.004` | Fronteras de Calidad (`0`, `20`, `21`, `40`, `41`, `60`, `61`, `80`, `81`, `100`) | `rmr = 20 / 21 / 60 / 61 / 80 / 81` | `Muy Mala / Mala / Regular / Buena / Buena / Muy Buena` | Coincide → — ; `FALSE` en `rmr = 0` → `rmr_herencia.LIM.1` / `calidad_roca.CAL.1` · ALERTA |
| `TC.rmr_total.005` | Descuadre matemático en `RMR'76` o `RMR'89` (`45` reportado vs `42` suma) | `BTo` con `rmr76 = 45` | `42` | `rmr_total.CAL.1` (`R_RMR76_MISMATCH`) · ALERTA |
| `TC.rmr_total.006` | `RMR > 100` (`105`) o `< 0` (`-3`) | `rmr89 = 105` | Imposible (`máx = 15+20+20+30+15 = 100`) | `rmr_total.LIM.1` (`R_RMR89_RANGE`) · ALERTA |

---
## 9. Gráficos de Consistencia QA/QC en UI (solo visual)

En la pestaña `Análisis RMR` ([useRmrState.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/rmr/useRmrState.ts#L4-L106) y [RmrCharts.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/rmr/components/RmrCharts.tsx#L28-L108)), solo participan las corridas válidas sin `error` de `calculateRowRmr`:

| Código | Gráfico / Regla | Comportamiento exacto | Capa | Severidad |
|---|---|---|---|---|
| `rmr_grafico.UI.1` | Envolvente RQD% vs Espaciamiento (Bieniawski Chart D) | Interpola logarítmicamente en base `10` sobre `espaciamiento_mm` entre `BIENIAWSKI_CTRL_MIN` (`90–2000 mm`) y `BIENIAWSKI_CTRL_MAX` (`14–2000 mm`) y clasifica visualmente cada punto como `dentro`, `sobre` (también si `spacing_mm < 14`) o `bajo` la banda. | UI | — |
| `rmr_grafico.UI.2` | Curva teórica RQD% vs FF/1m (Priest & Hudson) | Evalúa $RQD_{\text{teórico}} = \min(100,\ 100 \cdot e^{-0.1 \cdot FF} \cdot (0.1 \cdot FF + 1))$ con $FF = \text{total\_frac} / \text{perf}$, junto a bandas empíricas `LAMBDA_CTRL_MIN` y `LAMBDA_CTRL_MAX` (`0` a `40 frac/m`). | UI | — |

---
## 10. Brechas y correcciones pendientes detectadas (contraste Excel vs Código)

| Código | Elemento afectado | Discrepancia detectada en el sistema actual | Impacto / Acción recomendada |
|---|---|---|---|
| `PEND.RMR.01` | Bug `#VALUE!` en Excel (`Total Fracturas`) | En `FBB_GENERAL 2020-2026 LGG.xlsx` (`252` filas con `#VALUE!`), cuando uno de `FRF` o `FracNat` vale `-1` (`""`) y el otro es numérico, la fórmula `P+Q` falla con `#VALUE!`. | En Excel usar `IF(AND(M="",N=""),"", SUM(M,N))` o detectar `#VALUE!` con `rmr_herencia.LIM.1`. |
| `PEND.RMR.02` | Umbral NF fijo en `rmr_rules.py:332` | `rmr_reader.py:170-198` lee `dry_threshold` y `nf_threshold` de `DATOS LG` (y `validator.py:360-361` los pasa en `ctx.metadata`), pero `rmr_rules.py` los ignora y hardcodea `92/97 m`. En `LGG_2020-2025_V2.xlsx` eso generó `4,676` discrepancias en `w76` (incluidos sondajes con NF somero). | Usar `ctx.metadata` (`dry_threshold`, `nf_threshold`) y permitir definir `nivel_freatico` por sondaje en `UI` (`App.tsx:1981`) y `BD` (`migration_service.py`). |
| `PEND.RMR.03` | Sub-ratings sin auditar en `rmr_rules.py` | Hoy `rmr_rules.py` valida sumas de `Condición de Juntas` y totales `RMR`, pero no verifica los sub-ratings individuales (`r_resistencia..r_persistencia`, `r_agua`) ni `CALIDAD DE ROCA` ni errores `#VALUE!` / `ERROR` / `CHECK`. | Implementar las reglas de `§2`, `§6`, `§7` y `§8` en `rmr_rules.py`. |
| `PEND.RMR.04` | Falsos `VACIO` (`R101`) en `RMR_MandatoryFieldsRule` | `rmr_rules.py:34-75` exige `26` campos obligatorios aunque vengan heredados como `""` desde `-1` de LGG en `OVD/QT` o `rec_m = 0`. | Sustituir la obligatoriedad masiva de `rmr_rules.py` por `rmr_corrida.OBL.1` (clave) + `rmr_herencia.CRU.1/.2` (fidelidad LGG). |
| `PEND.RMR.05` | Redondeo bancario en `rmr_rules.py` | `rmr_rules.py:273-317` usa `round()` de Python (*half-to-even*), distinto a Excel y `calculator.py` (`round_half_up`). | Reemplazar `round()` en `rmr_rules.py` por `round_half_up`. |
| `PEND.RMR.06` | `RmrGrid.tsx:20-24` sensible a mayúsculas en Relleno | `getClasificacionRelleno` solo lista `["FBX","QZ","SIO","SU","OX","ep"]`: códigos válidos en minúsculas (`"qz"`, `"sio"`) se muestran en `UI` como `1` (Blando) mientras `formulaEngine` los puntúa como `2` (Duro). | Reutilizar `FILLING_CLASSES` normalizado de `formulaEngine.ts` y quitar fallback silencioso a `1` en códigos inválidos (`UI` y `BD`). |
| `PEND.RMR.07` | Errores de tabla en `FormulasModal.tsx` | En `FormulasModal.tsx:449-453` muestra `RMR'76` de Intemperismo como `9,7,5,3,1` (lo real en Excel/código es `5,4,3,1,0`) y en `L482` muestra `Mojada RMR'76 = 4` (lo real es `7`, siendo `4` para `DGE`). | Corregir ambos cuadros informativos en `FormulasModal.tsx`. |
| `PEND.RMR.08` | `ff_1m` omitido cuando `total_frac = 0` | `rmr_rules.py:304` filtra `total_frac > 0`, dejando sin auditar `ff_1m ≠ 0` en corridas masivas (`total_frac = 0`). | Cambiar condición a `total_frac >= 0` (`§4`). |
| `PEND.RMR.09` | Tolerancia de `0.1 m` en `long_corrida` y `0.05 m` en cruce | `rmr_rules.py:139` tolera `0.1 m` entre `long_corrida` y `a - de`, y `context.py:110` busca por intervalo con `0.05 m`, cuando `de` y `a` vienen copiados exactos de LGG a `2` dec. | Alinear tolerancia geométrica a `≤ 0.01 m` (`§3`) y clave exacta (`§1`). |
| `PEND.RMR.10` | `Espaciamiento > 2000 mm` en `RMR'89` y `RMR = 0` en Excel | Excel devuelve `"Error"` para `S > 2000` (`UI / BD` capa en `20`) y `FALSE` en Calidad cuando `RMR = 0` (`UI / BD` devuelve `"Muy Mala"`). | Definir si `S > 2000` en corridas válidas se capa a `20` también en Excel y corregir `IF(RMR>=0,"Muy Mala")` en plantilla Excel. |
| `PEND.RMR.11` | Código legado `R420` vs `R310` | `rules.py:541-542` define el código legado `R420` (*"Presencia de Agua en RMR difiere de las observaciones de LGG"*), que ya no emite `rmr_rules.py` (usa `R310` contra la tabla teórica `NF`). | Mantener `presencia_agua.CAL.1` (`R310`) alineada con Excel / `UI` o depurar `R420` del archivo legado para evitar ambigüedad. |

---
**Procedencia:** contraste directo entre el código fuente (`rmr_rules.py`, `rmr_reader.py`, `eoh_rules.py`, `calculator.py`, `migration_service.py`, `formulaEngine.ts`, `RmrGrid.tsx`, `useRmrState.ts`, `FormulasModal.tsx`) y las hojas `Validación_RMR` / `RMR` + `DATOS LG` de los libros históricos reales del proyecto (`Excel_RMR.xlsx`, `LGG_2020-2025_V2.xlsx`, `Validacion_logueo_con _formuls.xlsx`, `FBB_GENERAL 2020-2026 LGG.xlsx`, `charcas_chalcobamba.xlsx`, `v3_chabb_GENERAL 2020-2026 LGG.xlsx`, `rqd y rmr.xlsx`).
