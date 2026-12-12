# Análisis Profundo y Propuestas de Reglas: `lito1`, `lito2` y `lito3` (Módulo LGG)

> **Propósito:** Consolidar, explicar y justificar con evidencia empírica y técnica cada regla propuesta (base, secuencia, avanzada y de cruce) y cada regla descartada para `lito1`, `lito2` y `lito3`, antes de redactar las secciones definitivas en [02_01_LOGUEO_GENERAL_LGG.md](../02_01_LOGUEO_GENERAL_LGG.md).
> **Base SSOT:** Catálogos oficiales [00_CATALOGO_LITOLOGIAS_FERROBAMBA.md](../00_CATALOGO_LITOLOGIAS_FERROBAMBA.md) (**103** combinaciones) y [00_CATALOGO_LITOLOGIAS_CHALCOBAMBA.md](../00_CATALOGO_LITOLOGIAS_CHALCOBAMBA.md) (**99** combinaciones).

---

## 1. Alcance, Obligatoriedad de los 3 Campos y 3 Hallazgos Críticos Previos

### 1.1 Fuentes y datasets auditados

- **Ferrobamba (`LGG_2020-2025_V2.xlsx`, hoja `BD LGG`):** `25,959` corridas / `197` sondajes (2020–2025), más cruces con `BD LG EST. (2)` (`59,387` filas), `Validación_RMR` (`25,959` filas), `DATOS LG` (matriz oficial Resistencia × Intemperismo) y `BD_PLT_Regulares_Compilado_2020-2025.xlsx` (`8,886` ensayos). Coincidencia exacta contra catálogo Ferrobamba (103): **`99.60%`**.
- **Ferrobamba ampliado (`FBB_GENERAL 2020-2026 LGG.xlsx`, hoja `LGG`):** `27,066` corridas / `202` sondajes (incorporando 6 sondajes 2026 `DDGT-FBMI26-*` y `DDHY-FBMI26-*`, columnas extra `perf`, `Linea de orientación`, `OFFSET`, `Fecha`, `Turno`, `Proyecto`, `Observaciones` y corrección del taladro basura `'f'`), más `LG EST` (`61,655` filas) y `RMR` (`27,064` filas). Coincidencia exacta contra catálogo Ferrobamba (103): **`99.45%`** (`150` inválidas: `QT/QT/QT` 85, `QT/QT/-` 38, `NR/NR/NR` 7, vacíos 6, `SHL/HFL/LMT_S` 6, `MZU/EGT/MZU` 4, `GDH/GD/GDH` 2, `LMT/HFL/LMT_S` 1, `LMT/GSK/LMT-M` 1).
- **Chalcobamba + Charcas (`v5_chabb_GENERAL 2020-2026 LGG.xlsx`, hoja `LGG`):** `6,190` corridas / `31` sondajes (2025: `4,486`; 2026: `1,704`; columnas de `Proyecto`: `Chalcobamba` `3,440` en 18 sondajes y `Charcas` `2,750` en 13 sondajes), más `LG EST` (`11,838` filas), `RMR` (`6,190` filas) y `_II_RF15_10 CHBB_ENSAYOS_REGULARES_CHACO_v3 (1)_v2.xlsx` (`2,371` ensayos PLT). Coincidencia exacta contra catálogo Chalcobamba (99): **`90.92%`** (`562` fuera de tabla).
- **Collar y maestro de código:** `GT_SONDAJE_COLLAR.xlsx` (`233` sondajes únicos = `202` Ferrobamba + `31` Chalcobamba/Charcas), `Collar_ferrob_chalco.xlsx`, `backend/app/*` y `frontend/src/*` de `GEMA-Logueo`.

### 1.2 Por qué `lito1`, `lito2` y `lito3` DEBEN ser los tres obligatorios

En el código heredado (`mandatoryRules.ts`, `lgg_rules.py`, `02_LOGUEO_GENERAL_LGG.md`) solo `lito1` era obligatorio y `lito2`/`lito3` figuraban como opcionales. Con los catálogos oficiales SSOT, eso es incorrecto por tres razones concretas:

1. **Dependencia funcional directa de `Grupo Geológico` y `Factor K`:** Todas las combinaciones válidas de Ferrobamba (103) y Chalcobamba (99) definen valores explícitos para los **tres niveles**. Cuando no hay subtipo, la tabla exige **`-`** (que significa *sin subtipo*, **no** vacío ni `-1`).
2. **Impacto cuantitativo de `lito3`:**
   - El par `('SHL', 'HFL')` es el **único caso en ambos depósitos** donde `lito3` cambia simultáneamente el **Grupo Geológico** y el **Factor K**: `SHL | HFL | SHL_MA` es `SEDIMENTARIOS` (`K = 14.84`), mientras que `SHL | HFL | -` es `METAMORFICAS` (`K = 12.63`). Si se colapsa `-` a `-1` o se deja vacío, el sistema no puede distinguir ambos casos (`10` ensayos en PLT Chalco sufrieron un error de `-14.9%` en UCS por esta confusión).
   - Además, `lito3` cambia directamente el **`Factor K`** dentro de **7 pares** en Ferrobamba (`LMT|LMT`, `MBF1|MBF`, `MBF2|MBF`, `MZB|MZB`, `MZH|MZH`, `MZM|MZM`, `SHL|HFL`) y **5 pares** en Chalcobamba (`LMT|LMT`, `MZB|MZB`, `MZH|MZH`, `MZM|MZM`, `SHL|HFL`).
3. **Realidad de captura en campo:** En `32,149` corridas históricas auditadas (`25,959` Ferro V2 + `6,190` Chalco) hay **`0` corridas** con `lito2` o `lito3` vacíos de forma parcial (solo aparecen `6` filas completamente vacías en `FBB_2026`). En `LGG` los 3 campos deben ser siempre obligatorios (`VACIO` si falta o vale `-1`), incluso si `rec_m = 0` (todas las `37` corridas con `rec_m = 0` en Ferro V2 y las `10` en Chalco registran sus 3 litologías).

### 1.3 Tres hallazgos críticos que requieren decisión previa

1. **`Proyecto = 'Charcas'` usa el catálogo de Chalcobamba y rompe la autodetección por prefijo:**
   - En `v5_chabb_GENERAL 2020-2026 LGG.xlsx` y `PLT` Chalco aparecen exactamente dos valores de `Proyecto`: `Chalcobamba` (`18` sondajes: `CHGT`, `CHHI`, `DDGT-CBMI`) y **`Charcas`** (`13` sondajes / `2,750` corridas LGG / `1,086` PLT: `CREX`, `DDGT-CBIS`). `Charcas` coincide al **`88.9%`** con el catálogo de Chalcobamba (vs `25.9%` con Ferrobamba) y geográficamente está en el dominio Chalcobamba (`E < 788,000, N > 8,441,900`, separado >3 km de Ferrobamba).
   - El prefijo de 4 letras **`DDGT` se comparte entre ambos depósitos** (`DDGT-FBMI` en Ferrobamba vs `DDGT-CBMI` y `DDGT-CBIS` en Chalcobamba/Charcas), mientras `CHGT`, `CHHI` y `CREX` **no contienen `CB`** ni `"chalco"`. Cualquier fallback silencioso a Ferrobamba (como hace hoy `validator_plt_regulares.py`) genera **`74–77%` de falsos errores** en Chalcobamba/Charcas.
   - Adicionalmente, `Charcas` presenta `122` corridas de `LA | LA | LA` (`CREX25-033/037/043/044`, `DDGT-CBIS26-005`) y `93` de `MZH | EEP | MZH`. Debe confirmarse si `Charcas` se mapea directamente al depósito `CHALCOBAMBA` y si `LA`/`EEP` quedan rechazados por no figurar en la Hoja 1 oficial.

2. **`OVD` en LGG de Chalcobamba (tensión real entre tabla PLT y captura en sondaje):**
   - El catálogo [00_CATALOGO_LITOLOGIAS_CHALCOBAMBA.md](../00_CATALOGO_LITOLOGIAS_CHALCOBAMBA.md) (99 filas) excluyó `OVD`, `QT` y `NR` porque no tienen `Factor K` en la Hoja 1 (que es tabla para ensayos PLT).
   - Sin embargo, en `v5_chabb_GENERAL 2020-2026 LGG.xlsx` existen **`180` corridas reales de `OVD`** (`169` `OVD|OVD|OVD` y `11` `OVD|OVD|-`) distribuidas en **`20` de los `31` sondajes (`64.5%`)**, todas iniciando en `de = 0.00` hasta `71.90 m` de sobrecarga real (0 ensayos PLT).
   - **Problema operativo:** Si LGG bloquea `OVD` en Chalcobamba, el geólogo no podrá guardar los `20` sondajes que empiezan en cobertura/relleno, y tampoco funcionarán las reglas propuestas en `§12` (`PEND.LIT.01` asume que `OVD` existe en LGG).
   - **Solución recomendada:** Mantener la distinción en el catálogo maestro con banderas `aplica_lgg` y `aplica_plt` (`factor_k` puede ser `NULL` cuando `aplica_plt = false`), decidiendo explícitamente si en **LGG de Chalcobamba** se admite `OVD | OVD | OVD` (y/o `OVD | OVD | -`) con `Factor K = N/A` (`NULL` en PLT). *(Para `QT` —`9` filas en Chalco, `123` en FBB_2026— y `NR` —`7` en Ferro— la decisión ya fue mantenerlos rechazados por catálogo).*

3. **Desactualización y bugs de `rec_m.COD.31/.32` ya escrita en `02_01_LOGUEO_GENERAL_LGG.md:216`:**
   - La regla actual `rec_m.COD.31/.32` (*Litología resistente sin recuperación*) contiene códigos **fuera de catálogo** (`GD`, `GDH`, `MBF_1`, `MBF_2`, `ENDO`, `SKARN`), menciona `QT` aunque `QT` ya no es válido en catálogo, **omite todos los intrusivos de Chalcobamba** (`DI`, `DIO_*`, `MZB_1/2`, `MZM_1/2`, `MZH_J/K`, `MZQ_1A..3B`, `EPG`), y evalúa prioridad `lito3 → lito2 → lito1` lo que falla cuando `lito3 = LMT_M` y `lito2 = GSK` (toma `LMT_M` —caliza blanda— e ignora que `GSK` es skarn competente). Debe refactorizarse para leer la competencia directamente de la terna validada en el catálogo SSOT.

---

## 2. Bloque 1 — Reglas Base de `lito1`, `lito2` y `lito3` (Núcleo del Catálogo)

Todas las reglas de este bloque pertenecen directamente a `lito1`, `lito2` y `lito3` en [02_01_LOGUEO_GENERAL_LGG.md](../02_01_LOGUEO_GENERAL_LGG.md), con paridad estricta **Front / Back** (salvo reglas de edición exclusivas de **UI**).

### `R-LIT-01`: Obligatoriedad estricta de los tres niveles y prohibición de `-1`
- **Qué valida:** `lito1`, `lito2` y `lito3` no pueden estar vacíos (`""` / `null`) ni valer `-1` (*SIN INFORMACIÓN*), incluso cuando `rec_m = 0`.
- **Por qué existe:** Sin los 3 valores no existe combinación oficial ni pueden derivarse `Grupo Geológico` ni `Factor K`. Además, diferencia tres estados que hoy el código mezcla (`useLggState.ts:307-308`, `lggColumns.tsx:407`):
  - `""` → celda vacía (**ERROR · `VACIO`**).
  - `"-1"` → marcador *SIN INFORMACIÓN*, no admitido en litología (**ERROR · `VACIO`** — mismo tratamiento que `de`, `a`, `rec_m` en §1–§3 de `02_01`).
  - `"-"` → código válido explícito en `lito3` que significa *sin subtipo litológico* (`SHL|HFL|-`, `SND|QZT|-`, `OVD|OVD|-`, Endoskarns en Ferrobamba); **prohibido** transformarlo en `"-1"`. En `lito1` y `lito2`, `"-"` nunca existe en catálogo (`ALERTA`, nunca `VACIO`).
- **Capa / Severidad / Error en:** Front / Back · `VACIO` · `lito1`, `lito2` o `lito3` según corresponda.

### `R-LIT-02`: Formato canónico exacto (MAYÚSCULAS, sin variantes ni espacios)
- **Qué valida:** Cuando el valor ingresado en `lito1`, `lito2` o `lito3` no está vacío ni es `"-1"` ni `"-"`, debe venir en **MAYÚSCULAS exactas**, sin espacios al inicio/fin, saltos de línea, espacios duros (NBSP) ni caracteres sustitutos (`LMT_Mg`, `LMT-M`, `LTMM`, `MZHK`, `"MZB "`).
- **Por qué existe:** En `FBB_2026` aparece `LMT|GSK|LMT-M` (con guion en vez de `_`), en `FBB_2026 LG EST` aparecen `106` filas con `LMT_Mg`, y en `09_09 BD CHALCO` aparecen `MZHK` y `LMT-M`. Además, la función `clean()` actual de `catalogData.ts:189` borra `_`, `-`, `/` y espacios, enmascarando errores reales de digitación (`MBF_1` vs `MBF1`). Back debe revisar el texto original sin normalización silenciosa (§0.3).
- **Capa / Severidad / Error en:** Front / Back · `ALERTA` · campo correspondiente (`lito1`, `lito2` o `lito3`). *(Orden de evaluación recomendado: si falla formato exacto al comparar literal vs catálogo, emite `ALERTA` explícita de formato/código; nunca reescribe silenciosamente).*

### `R-LIT-03`: Dependencia del `proyecto` / depósito del sondaje (sin fallback silencioso)
- **Qué valida:** Para consultar los catálogos válidos y la cascada `L1 → L2 → L3`, el sondaje debe tener un `proyecto` reconocido y mapeado a un depósito con catálogo SSOT (`Ferrobamba → FERROBAMBA`; `Chalcobamba`, `Charcas → CHALCOBAMBA`).
- **Por qué existe:** Hoy `CollarView.tsx` ofrece `"Proyecto A"/"Proyecto B"`, `migration_service.py` usa fallback `"Proyecto A"`, y `validator_plt_regulares.py` cae silenciosamente en Ferrobamba. Validar un sondaje de Chalcobamba/Charcas contra Ferrobamba produce ~`74–77%` de falsos errores, y a la inversa `40.7%`.
- **Comportamiento exacto (según §0.1):** Si `proyecto` del sondaje está vacío, es `"Proyecto A"/"Proyecto B"` o no corresponde a un depósito oficial, **toda regla de pertenencia a catálogo y cascada de `lito1`, `lito2` y `lito3` devuelve `INDETERMINADO`** (sin inventar Ferrobamba). Solo siguen evaluándose `R-LIT-01` (obligatoriedad) y el chequeo léxico básico. La incidencia sobre `proyecto` faltante/inválido corresponde a Collar/Cabecera (`01` / `06`).

### `R-LIT-04`: Pertenencia individual a la lista cerrada del nivel y diagnóstico de depósito cruzado / fuga de columna
- **Qué valida:** Con `proyecto` determinado y campo no vacío/`-1`, verifica de forma **independiente en cada celda**:
  - `lito1 ∈ L1(depósito)` (`15` códigos en Ferrobamba; `11` en Chalcobamba).
  - `lito2 ∈ L2(depósito)` (`23` códigos en Ferrobamba; `19` en Chalcobamba).
  - `lito3 ∈ L3(depósito)` (`25` códigos en Ferrobamba; `36` en Chalcobamba, incluyendo `"-"`).
- **Por qué existe:** Separar la pertenencia individual de cada columna (como hace `GEMA-Mapeo`) evita culpar a `lito3` cuando el error está en `lito1`, y detecta de inmediato:
  - Códigos fuera de ambos catálogos (`QT`, `NR` en `L1/L2`, `LA`, `EEP`, `MZU`, `GDH`, `Varios`, `LMT_S1..S4`).
  - **Contaminación entre depósitos** (ej. `MZB_1`, `MZQ_1A`, `DI`, `DIO_1`, `HBX_CM` en Ferrobamba —como las `107` filas `MZQ_3A` en `DDGT-FBMI26-001 LG EST`— o `MZB_EQ`, `MBF1`, `HBX|BX|HBX` en Chalcobamba), permitiendo emitir un mensaje diagnóstico claro: *"Código pertenece a Chalcobamba/Ferrobamba; verifique código o proyecto del taladro"*.
  - **Columnas intercambiadas o typos de sufijo:** ej. `LMT_M | GSK | LMT_M` (`4` casos reales en Chalco donde pusieron `Lito 3` en `Lito 1`) o `MZB | EPG | MZB_3 / MZB_4` (`2` casos reales en Chalco).
- **Capa / Severidad / Error en:** Front / Back · `ALERTA` · celda evaluada (`lito1`, `lito2` o `lito3`).
- *(Nota sobre fugas hacia otras columnas — observado `7` veces en Chalco: `TE1='F'`, `Agua='MWM'`, `Relleno1='JN'`/`'MO'` — corresponden a los catálogos cerrados de cada una de esas columnas en `02_01` cuando se especifiquen).*

### `R-LIT-05`: Compatibilidad de cascada en `lito2` — Par válido `(lito1, lito2)`
- **Qué valida:** El par `(lito1, lito2)` debe existir dentro del árbol de combinaciones válidas del depósito correspondiente.
- **Dependencias y `INDETERMINADO` (§0.1):** Requiere `proyecto` válido, `lito1` válido (cumple `R-LIT-01/02/04`) y `lito2` válido individualmente (cumple `R-LIT-01/02/04`). Si cualquiera de esas dependencias está vacía, vale `-1` o es inválida, **retorna `INDETERMINADO`** para no duplicar errores en cadena (salvo que `lito2` sea por sí mismo un código inexistente, caso ya capturado por `R-LIT-04`).
- **Casos reales que captura:** `LMT | HFL` (`7` en Ferro V2, `1` en FBB_2026), `LMT | SHL` (`6` en Ferro PLT), `LMT | TBX` (`4` en Ferro PLT), `SHL | PSK` (`3` en Chalco LGG) y `SHL | GSK` (`2` en Chalco LGG).
- **Capa / Severidad / Error en:** Front / Back · `ALERTA` · `lito2`.

### `R-LIT-06`: Compatibilidad de cascada en `lito3` — Terna válida `(lito1, lito2, lito3)`
- **Qué valida:** La tripleta completa `(lito1, lito2, lito3)` debe existir exactamente en el catálogo maestro del depósito (103 filas Ferrobamba / 99 filas Chalcobamba). Incluye validar que `"-"` solo se use cuando el catálogo lo exige (`SHL|HFL|-`, `SND|QZT|-`, `OVD|OVD|-`, Endoskarn Ferro), y que `NR` en `lito3` solo se use en los intrusivos/caliza de Ferrobamba donde aplica.
- **Dependencias y `INDETERMINADO` (§0.1):** Requiere `proyecto` válido, par `(lito1, lito2)` válido (`R-LIT-05 = VALIDO`) y `lito3` válido individualmente (`R-LIT-04 = VALIDO`). Si el par `(lito1, lito2)` falló (ej. `LMT | HFL`), `R-LIT-06` retorna **`INDETERMINADO`** (el geólogo debe corregir primero `lito1`/`lito2`; no existe ningún `lito3` válido bajo `LMT|HFL`).
- **Casos reales que captura:** `MZH | EPG | MZQ_1A` (`5` en Chalco LGG: par `MZH|EPG` es válido, pero `MZQ_1A` pertenece a otro intrusivo), `SHL | HFL | LMT_S` (`6` en FBB_2026), `MZB | MZB | MZB` (`16` en Chalco LGG: falta subtipo `_1` o `_2`), `LMT | PSK | LMT_M` (`24` en Chalco LGG: fuera de los 3 subtipos oficiales de `PSK`), `MZM | MZM | MBF1` (`54` en Ferro PLT).
- **Capa / Severidad / Error en:** Front / Back · `ALERTA` · `lito3`.

#### Tabla de comportamiento ante casos borde de propagación (`§0.1`)

| Entrada `(lito1, lito2, lito3)` | `lito1` (`OBL/CAT`) | `lito2` (`OBL/CAT` · `CAS`) | `lito3` (`OBL/CAT` · `CAS`) | Incidencias emitidas |
|---|---|---|---|---|
| `('QT', 'QT', 'QT')` | `ALERTA` (`R-LIT-04`) | `ALERTA` (`R-LIT-04`) · `INDET.` | `ALERTA` (`R-LIT-04`) · `INDET.` | 3 `ALERTA` de código inválido (cada celda con su código basura, sin spam de cascada) |
| `('QT', 'MBL', 'LMT_M')` | `ALERTA` (`R-LIT-04`) | `VALIDO` · `INDET.` | `VALIDO` · `INDET.` | Solo 1 `ALERTA` en `lito1` (`lito2` y `lito3` no se culpan) |
| `('LMT', 'HFL', 'LMT_S')` | `VALIDO` | `VALIDO` · `ALERTA` (`R-LIT-05`) | `VALIDO` · `INDET.` | 1 `ALERTA` en `lito2` (`lito3` queda `INDETERMINADO`) |
| `('LMT', '', 'LMT_M')` | `VALIDO` | `VACIO` (`R-LIT-01`) · `INDET.` | `VALIDO` · `INDET.` | 1 `VACIO` en `lito2` |
| `('MZH', 'EPG', 'MZQ_1A')` | `VALIDO` | `VALIDO` · `VALIDO` | `VALIDO` · `ALERTA` (`R-LIT-06`) | 1 `ALERTA` en `lito3` |
| `('SHL', 'HFL', '-')` *(Ferro)* | `VALIDO` | `VALIDO` · `VALIDO` | `VALIDO` · `VALIDO` | `—` (`METAMORFICAS`, `K = 12.63`) |
| `('MZM', 'MZM', 'MZM_M')` *(sin `proyecto`)* | `INDETERMINADO` | `INDETERMINADO` | `INDETERMINADO` | `—` en L1/L2/L3 (incidencia va en `proyecto`) |

### `R-LIT-07`: Reglas de interfaz y captura segura (UI — Capa C)
- **Cascada descendente estricta:** `lito1` filtra por `proyecto`; `lito2` filtra por `(proyecto, lito1)` (deshabilitado si `lito1` está vacío o inválido); `lito3` filtra por `(proyecto, lito1, lito2)`.
- **Limpieza de hijos sin corrupción ascendente:** Al cambiar `lito1`, limpiar `lito2` y `lito3` si dejan de formar par/terna válida (nunca sobrescribir `lito1` desde `lito2`/`lito3` como hace hoy `resolveLithologyCascade`). Al cambiar `lito2`, limpiar `lito3` si deja de ser válida. Prohibido insertar defaults silenciosos (`'LMT'` o `'MZB'`) al abrir celdas vacías.
- **Autocompletado de opción única:** Cuando la selección padre deja **una única opción válida** en el nivel siguiente, autocompletarla en UI (ej. Ferrobamba: `SND → QZT → -`, `MZD → MZD → MZD`, `MZQ → MZQ → MZQ`, `AN → AN → LAM`, `HBX → HBX → HBX`, `MBX → MBX → MBX`; Chalcobamba: `SND → QZT → -`, `TBX → TBX → TBX`, `MBX → MBX → MBX`). *Nota:* requiere que la opción única sea determinista (p. ej. `MZB | EPG` en Chalco tiene 2 opciones `MZB_1`/`MZB_2`, no se autocompleta; `SND` solo tiene `QZT → -`, sí se autocompleta).
- **Preservación en importación Excel y valores legacy:** Prohibido mutar silenciosamente códigos desconocidos a `'LMT'` o `'-1'` durante la importación (`ExcelImportModal.tsx:413-426`). Si un Excel trae un valor fuera de catálogo o en minúsculas (`LMT_Mg`, `QT`), se conserva literal en memoria/grilla para que Front/Back reporten el error real al usuario.
- **Pegado / Clonado y cambio de `proyecto`:** Si se habilita pegado tabular (`\t`), validar tras poblar las 3 columnas sin borrar en cascada intermedia; si se pega una cadena compuesta en una sola celda (ej. `"MZB | MZB | MZB_EQ"`), rechazar en UI. Si se edita `proyecto` en Collar con corridas guardadas, pedir confirmación y re-evaluar todas las corridas sin borrar datos silenciosamente.
- **Corrección DOM UI:** Alinear `id` de `<select>` con el formato de reglas QA/QC (`lgg-cell-${colKey}-${rowIdx}`) para que el scroll/focus automático y navegación por teclado funcionen.

### `R-LIT-08`: Derivación automática de `Grupo Geológico` (`Tipo Litológico`) y `Factor K` (BD y Sistema)
- **Qué define:** Todo cálculo o reporte que necesite `Grupo Geológico` (`INTRUSIVOS`, `SEDIMENTARIOS`, `METAMORFICAS`, `BRECHAS`, `ENDOSKARN`) o `Factor K` debe derivarlo **exclusivamente por búsqueda exacta de `(deposito, lito1, lito2, lito3)`** en la tabla SSOT (`cat.CatalogoLitologico` o evolución de `cat.FactorK_PLT` con columna `Proyecto/Deposito`, `AplicaLGG`, `AplicaPLT`, `FactorK` nullable).
- **Por qué existe:** Elimina las **6 fuentes divergentes** actuales del código, el fallback silencioso `K = 10.0` (`taladros.py:477`, `catalogData.ts:268`) y los lookups parciales por `(L1, L2)`. En `dbo.LogueoGeotecnicoGeneral` **no** se capturan manualmente `TipoLitologico` ni `FactorK`, y queda prohibido guardar `NULL` en silencio si un código no existe en `dbo.Litologias` (`migration_service.py:90-94`).

---

## 3. Bloque 2 — Reglas de Secuencia Intra-Taladro (Solo `lito1` + `de/a`)

A diferencia de los cruces con columnas pendientes (`resistencia`, `tipo_est1`, `intemperismo`), estas reglas solo dependen de **`de`, `a` y `lito1`** (campos ya especificados en `02_01`) y tienen precisión empírica perfecta del **100%** en ambos depósitos:

### `R-SEQ-01`: Cobertura (`OVD` / `QT`) prohibida debajo de roca firme
- **Regla:** Si dentro del mismo taladro (ordenado por `de` ascendente) ya apareció al menos una corrida de roca firme (cualquier `lito1 ∉ {'OVD', 'QT', 'NR', '-1', ''}`), una corrida posterior **no debe** registrarse como `OVD` (ni `QT` si existiera).
- **Por qué existe:** Estratigráficamente la sobrecarga/relleno superficial (`OVD`) y el cuaternario (`QT`) están encima del basamento rocoso; nunca "reaparecen" debajo de granodioritas, calizas o skarns sanos (un relleno en profundidad se loguea como brecha, cavidad o panizo, no `OVD`).
- **Evidencia empírica:** En `33,256` corridas (`233` sondajes de Ferrobamba y Chalcobamba):
  - `OVD` debajo de roca: **`0 / 364` (`0.00%`)** en `FBB_2026` y **`0 / 180` (`0.00%`)** en `CHABB_2026` (**`0 / 544`** total).
  - `QT` debajo de roca: **`0 / 123` (`0.00%`)** en `FBB_2026` y **`0 / 9` (`0.00%`)** en `CHABB_2026`.
  - **Invariante `100.00%`** en toda la base histórica (a diferencia de poner un tope fijo en metros, que falla entre depósitos porque FBB llega a `20.95 m` y CHABB llega a `71.90 m`).
- **Capa / Severidad propuesta:** Front / Back · **`ADVERTENCIA`** (o `ALERTA` si Geología confirma 0 excepciones por cavernas rellenas superficiales; `ADVERTENCIA` recomendada por seguridad operativa) · `lito1`.

### `R-SEQ-02`: Bloque de `OVD` debe iniciar en el collar (`de = 0.00 m`)
- **Regla:** La primera corrida de cualquier bloque con `lito1 = OVD` debe comenzar en `de = 0.00 m` (dicho de otro modo, un sondaje no puede empezar en roca o `QT` y luego presentar `OVD` más abajo).
- **Por qué existe:** `OVD` representa material de plataforma / sobrecarga desde superficie. (Nota importante: si en algún sondaje futuro el tramo superior corresponde a `QT` o falta el primer intervalo por casing previo, se distingue de `R-SEQ-01`; en datos reales, `QT` **sí** ha aparecido debajo de `OVD` en `3` de `15` sondajes con `QT` en Ferro: `FEGT20-002` a `9.4 m`, `FEGT20-013` a `11.9 m`, `FEGT21-032` a `1.9 m`, mientras `OVD` nunca va después de nada).
- **Evidencia empírica:** En **`90 / 90` sondajes con `OVD`** (`70` en `FBB_2026` + `20` en `CHABB_2026`), el **`100.00%`** inicia en `de = 0.00 m`.
- **Capa / Severidad propuesta:** Front / Back · **`ADVERTENCIA`** (puede subsumirse dentro de `R-SEQ-01` verificando que el bloque `OVD` siempre comience en `de = 0.00` y sea continuo hasta el primer contacto de roca) · `lito1`.

---

## 4. Bloque 3 — Corrección a Reglas Existentes / Avanzadas de `GEMA-Logueo`

### `R-EX-01`: Refactorización de `rec_m.COD.31/.32` (*Litología resistente sin recuperación*, `02_01:216`)
- **Problema actual:**
  1. Usa una lista estática mezclada con códigos inexistentes (`GD`, `GDH`, `MBF_1`, `MBF_2`, `ENDO`, `SKARN`), menciona `QT` aunque `QT` ya se rechaza, y **deja fuera todo Chalcobamba** (`DI`, `DIO_*`, `MZB_1/2`, `MZM_1/2`, `MZH_J/K`, `MZQ_1A..3B`, `EPG`).
  2. La prioridad `lito3 → lito2 → lito1` falla sistemáticamente en Exoskarns y Endoskarns: en `LMT | GSK | LMT_M`, toma `LMT_M` (caliza) en lugar de `GSK` (skarn granatífero competente), y en `MZB | EPG | MZB_EQ` o `MZH | EPG | MZH_1` no evalúa el metamorfismo/endoskarn completo.
- **Corrección propuesta:** Determinar si la combinación `(deposito, lito1, lito2, lito3)` corresponde a roca resistente mediante un atributo booleano del catálogo oficial SSOT (ej. `EsCompetenteSinRec = true` para `INTRUSIVOS`, `ENDOSKARN` y exoskarns competentes `GSK/PSK/MSK/ESK/HFL/QZT` de **ambos depósitos**), y emitir la advertencia sobre la terna / columna determinante (`lito2` en skarn/exoskarn/endoskarn, `lito3`/`lito1` en intrusivos). Si `(lito1, lito2, lito3)` no forma combinación válida o falta `proyecto` → `INDETERMINADO`.

### `R-HVY-01`: Corrección de `R_HVY_COMPETENCE_DROP` (`LGG-HVY-002` — Caída abrupta de competencia en litología homogénea)
- **Problemas encontrados en `heavy_rules.py:166-217`:**
  1. Compara **únicamente `lito1`**: dispara falsas alertas cuando cambia la roca en `lito2` o `lito3` (ej. pasar de mármol `LMT|MBL|LMT_M` a skarn `LMT|GSK|LMT_M`, o de intrusivo sano `MZH|MZH|MZH` a endoskarn `MZH|EPG|MZH` → `8` falsos positivos en `BD LGG`).
  2. **Ignora si la caída ya está justificada estructuralmente** (`tipo_est1 ∈ {'RF', 'F-10', 'F+10', 'SZ'}`): de `420` caídas en misma terna en `BD LGG`, **`349` (`83.1%`) ya reportan fracturamiento o falla en la propia corrida**; solo **`71`** son caídas inexplicadas que ameritan revisión.
  3. **Bug numérico con `rqd_m = -1` / `None`:** `prev.get("rqd_m") or 0.0` convierte `None` en `0.0` y no protege `rqd_m = -1` (producing `RQD% < 0 ≤ 10`), ni excluye `OVD`, ni verifica continuidad (`curr.de == prev.a`), ni coincide con el docstring (dice ventana móvil de 3 corridas y caída `>50%`, pero codifica 2 corridas `≥65% → ≤10%`).
- **Corrección propuesta:** Comparar **terna completa `(lito1, lito2, lito3)`** (y continuidad `curr.de == prev.a`), exigir `rqd_m ≥ 0` y `rec_m > 0` en ambas corridas, excluir `lito1 = OVD`, y excluir cuando `tipo_est1` o `tipo_est2 ∈ {'RF', 'F-10', 'F+10', 'SZ'}` (o diferenciar severidad/mensaje si ya reportó falla). Resultado en `BD LGG`: baja el ruido de `431` alertas a **`71`** hallazgos limpios.

### `R-HVY-02`: Corrección de `R_HVY_CRUSHED_ZONE` (`LGG-HVY-001` — Zona triturada continua sin estructura mayor)
- **Problemas encontrados en `heavy_rules.py:95-163`:**
  1. **No excluye `OVD`:** En `BD LGG` genera **`19` bloques de falsas alarmas** dentro de tramos de `OVD` (donde `RQD = 0` y `LRF` alto es propio de sobrecarga/relleno, no una zona de falla tectónica). Además en `CHABB_2026`, `98.8%` de `OVD` tiene `RQD = 0` y `lrf_m > 0`.
  2. **No protege `lrf_m = -1` o `rqd_m = -1`:** Trata `None` como `0.0` en `rqd` (`is_crushed` se activa cuando `rqd == None`!).
- **Corrección propuesta:** Excluir corridas con `lito1 = OVD` (y `rec_m = 0`), y exigir `lrf_m ≥ 0` y `rqd_m ≥ 0` determinados antes de evaluar `is_crushed`.

---

## 5. Bloque 4 — Nuevas Reglas de Cruce Litología × Otras Columnas de LGG (para `§12 PEND.*`)

Estas reglas cruzan `(lito1, lito2, lito3, Grupo Geológico)` con columnas de LGG cuya especificación formal se cerrará después (`resistencia`, `tipo_est1/2`, `intemperismo`, `rugosidad`, `abertura`, `relleno1/2`, `agua`, `linea_orientacion`). Todas están **cuantificadas sobre las `33,256` filas reales** de `FBB_2026` (`27,066`) y `CHABB_2026` (`6,190`).

### `R-CRU-01`: Estratificación (`BED`) incompatible con `INTRUSIVOS`, `ENDOSKARN` y `OVD`/`QT`
- **Qué valida:** Si `tipo_est1 = BED` o `tipo_est2 = BED`:
  - **`ALERTA` (o `ADVERTENCIA` alta):** si `lito1 ∈ {'OVD', 'QT'}` o `Grupo = INTRUSIVOS` sin que exista contacto `CON` en el otro campo de estructura.
  - **`ADVERTENCIA`:** si `Grupo ∈ {'ENDOSKARN', 'BRECHAS'}` o `Grupo = INTRUSIVOS` con `CON` presente (posible plano heredado o contacto mal etiquetado).
  - **`VALIDO`:** si `Grupo ∈ {'SEDIMENTARIOS', 'METAMORFICAS'}` *(ver descarte D3: mármoles `MBL/MBC` y skarns preservan estratificación relicta!)*.
- **Evidencia empírica:** En `33,256` filas de ambos depósitos, `BED` aparece `733` veces en `FBB_2026` (`SEDIMENTARIOS`: `459` [`62.6%`], `METAMORFICAS`: `251` [`34.2%`], `BRECHAS`: `18` [`2.5%`], `ENDOSKARN`: `3` [`0.4%`], `INTRUSIVOS`: `2` [`0.3%`], `OVD/QT`: `0` [`0.0%`]) y `1` vez en `CHABB_2026` (`LMT|MBC`). Es decir: `BED` en `INTRUSIVOS` = **`2 / 12,336` (`0.016%`)**, y si se excluyen corridas con `CON` baja a **`1 / 12,336` (`0.008%`)**; en `ENDOSKARN` = **`3 / 2,115` (`0.14%`)**; en `OVD/QT` = **`0 / 676` (`0.00%`)**.

### `R-CRU-02`: Matriz refinada de `OVD` vs parámetros de macizo rocoso (actualiza `PEND.LIT.01`)
La propuesta actual `PEND.LIT.01` (`02_01:903`) mezclaba reglas de distinta confiabilidad e incluía `QT`. Con los datos reales de **`544` corridas de `OVD`** (`364` FBB_2026 + `180` CHABB_2026), conviene dividirla por nivel de certeza:

| Subregla (`lito1 = OVD`) | Condición en otra columna | Evidencia FBB (`364`) | Evidencia CHABB (`180`) | Total (`544`) | Severidad propuesta |
|---|---|---:|---:|---:|---|
| **A. Orientación imposible** | `orientacion ∈ {'S', 'PU', 'PT'}` | *(N/A en V2; revisar 2026)* | **`0 / 180` (`0.00%`)** | **`0.00%`** | **`ALERTA`** *(no se orienta suelo suelto)* |
| **B. Estructuras tectónicas/hidrotermales** | `tipo_est1/2 ∈ {'VN', 'BED', 'CON', 'SZ', 'F-10'}` | `0 / 364` (`0.00%`) | `0 / 180` (`0.00%`) | **`0 / 544` (`0.00%`)** | **`ALERTA`** |
| **C. Resistencia muy alta / alta** | `resistencia ∈ {'R5', 'R6'}` (o `R4`) | `R5-R6`: `0` · `R4`: `4` (`1.10%`, roca mal logueada) | `R4-R6`: `0` (`0.00%`) | `R5-R6`: **`0.00%`** · `R4`: **`0.74%`** | **`ALERTA`** (`R4–R6`; las `4` de FBB eran roca fresca `UWF` + `100% RQD` mal etiquetada como `OVD`) |
| **D. Roca fresca en sobrecarga** | `intemperismo = 'UWF'` | `1 / 364` (`0.27%`) | `0 / 180` (`0.00%`) | **`1 / 544` (`0.18%`)** | **`ALERTA`** *(justo esa `1` fila de FBB era basamento mal logueado)* |
| **E. RQD masivo en cobertura** | `rqd_m / perf > 0.50` *(con `rqd_m ≥ 0`)* | `6 / 364` (`1.65%`) | `0 / 180` (`0.00%`) | **`6 / 544` (`1.10%`)** | **`ALERTA`** |
| **F. Rellenos duros o junta limpia** | `relleno1/2 ∈ {'QZ', 'SU', 'EP', 'GOU', 'FBX', 'PAT', 'CWF'}` | `0 / 364` (`0.00%`) | `0 / 180` (`0.00%`) | **`0 / 544` (`0.00%`)** | **`ALERTA`** / `ADVERTENCIA` *(en `OVD`, el relleno es `RXF` `63.6–99.2%` o `CL` `16.7%`)* |
| **G. Señales moderadas / bolonería** | `rqd_m > 0` (≤50%), `frac_nat > 0`, `resistencia = R3`, `intemperismo ∈ {SWD, MWM}`, `agua = WTM` (`0/544`), `tipo_est1 ∈ {JN, SE, F+10}` | `rqd>0`: `16` · `fn>0`: `20` · `R3`: `18` · `SWD`: `24` · `JN`: `11` | `rqd>0`: `2` · resto **`0`** | `1–5%` en FBB | **`ADVERTENCIA`** *(muchos casos en FBB son bolones grandes o corrida de contacto sobre roca)* |

### `R-CRU-03`: Resistencia extrema `R6` (> 250 MPa) fuera de `INTRUSIVOS`
- **Qué valida:**
  - Si `resistencia = 'R6'` en `OVD`, `QT`, `BRECHAS` o `SHL` → **`ALERTA`**.
  - Si `resistencia = 'R6'` en `SEDIMENTARIOS` (`LMT`), `METAMORFICAS` o `ENDOSKARN` → **`ADVERTENCIA`** (verificar si corresponde `R4`/`R5` o ensayo PLT).
- **Evidencia empírica:** De **`94` filas con `R6`** en `FBB_2026`, **`93 / 94` (`98.9%`)** son **`INTRUSIVOS`** (`MZQ`: 55, `MBF`: 34, `MZB/MZD/MZH/MZM`: 1 c/u). Hay **`0`** en `OVD`, `QT`, `BRECHAS`, `METAMORFICAS`, `ENDOSKARN` y `SHL/HFL`, y apenas **`1` caso** en `SEDIMENTARIOS` (`FEGT21-025 51.4–52.85 LMT|LMT|LMT_C`, improbable >250 MPa en caliza). En `CHABB_2026` hay `0` casos de `R6`. *(Complementariamente, para `TBX`, `R5–R6` es `1/867 = 0.12%` en FBB y `0/97` en CHABB → **`ADVERTENCIA`** en `TBX` con `R5–R6`, nunca con `R4` donde es `6.2%–6.9%`)*.

### `R-CRU-04`: `Intemperismo = RS` (Suelo Residual) en roca firme somera (`a ≤ 15 m`) — *Detector de `OVD` mal codificado*
- **Qué valida:** Si `lito1 ≠ OVD` (codificado como roca intrusiva, sedimentaria o metamórfica), `intemperismo = 'RS'` y `a ≤ 15.0 m` (y sin falla `F+10`/`SZ`) → **`ADVERTENCIA`** ("Posible sobrecarga/relleno `OVD` clasificado por el tipo de clasto/bolonería").
- **Evidencia empírica:**
  - En **`CHABB_2026`**: **`7 / 7` (`100.0%`)** de las filas clasificadas como roca con `intemperismo = RS` (`0–11.8 m`) dicen textualmente en `Comentarios`: *"RELLENO-BOLONES"*, *"Se perfora en material de relleno"* o *"Boloneria"* — **todas eran `OVD` mal logueadas por sus clastos**.
  - En **`FBB_2026`**: `23` de las `34` filas de roca con `RS` son someras (`a ≤ 15 m`, p. ej. `FEGT20-005`: *"Material de relleno, con clastos de MZM y MBL"*), mientras las `10` profundas (`a > 30 m`) corresponden a gouge de falla o karst (`F+10`, *"karsticidad"*). Por eso limitar a `a ≤ 15 m` da alta precisión.

### `R-CRU-05`: Contradicciones físicas extremas (`R5–R6` en roca triturada, `R0` con `rqd_m > 0`, `rec_m = 0` vs `rqd/R3–R6/orient`, `orient = 'S'` con `rqd = 0`)
Conjunto de 4 chequeos puntuales de altísima precisión (prácticamente `0%` falsos positivos):
1. **Roca triturada (`rqd_m = 0` y `lrf_m > 0`) con `resistencia ∈ {R5, R6}`:** **`3 / 4,828` (`0.06%`)** en FBB y **`0 / 506` (`0.00%`)** en CHABB (`R4` baja a `0.23%–0.34%` → `ADVERTENCIA`, mientras `R5–R6` es **`ALERTA`**).
2. **`resistencia = 'R0'` (< 1 MPa, se indenta con la uña) con `rqd_m > 0`:** **`6 / 217` (`2.76%`)** en FBB y **`1 / 115` (`0.87%`)** en CHABB → **`ADVERTENCIA`** *(diferente de `R1`, que sí ocurre en testigo intacto blando — ver descarte D8)*.
3. **`rec_m = 0` con `rqd_m > 0`, `R3–R6` u `orientacion` positiva:** **`1` bug en FBB** (`FEGT22-007` `rec=0, R3`) y **`1` bug en CHABB** (`CHGT25-002` `rec=0, rqd=0.86, R4, orient=PT`) → **`ALERTA`** (ya cubierto parcialmente en `rec_m.COD.21/.22` para `R3–R6`, falta añadir `orientacion` en su sección).
4. **`Linea de orientación = 'S'` (línea continua en testigo) con `rqd_m = 0`:** **`1 / 1,810` (`0.06%`)** en CHABB (`DDGT-CBIS26-005` `rqd=0, lrf=1.50, orient='S'`) → **`ALERTA`** *(a diferencia de `'PU'`, que es proyectada y ocurre en `1.50%`)*.

### `R-CRU-06`: Consistencia `Resistencia (ISRM)` × `Intemperismo` (respaldada por hoja `DATOS LG`)
- **Qué valida:** La tabla oficial de referencia en `LGG_2020-2025_V2.xlsx` (hoja `DATOS LG`, filas 3–10) establece la relación permitida Resistencia ↔ Intemperismo:
  - `R0` (`RS, CWC`) · `R1` (`HWA, CWC`) · `R2` (`SWD, MWM, HWA`) · `R3/R4` (`MWM, SWD, UWF`) · `R5` (`UWF, SWD`) · `R6` (`UWF`).
- **Extremos con ~`0%` falsos positivos en las `33,256` filas:**
  - `R0 + UWF` (roca fresca de < 1 MPa): **`0 / 33,256` (`0.00%`)** → **`ALERTA`**.
  - `RS + R2..R6`: **`0 / 236` (`0.00%`)** → **`ALERTA`**.
  - `RS + RQD% > 50%`: **`0 / 236` (`0.00%`)** → **`ALERTA`**.
  - `CWC + R4..R6` (completamente meteorizada pero roca dura/muy dura): **`4 / 194` (`2.06%`: `4/179` FBB, `0/15` CHABB)** → **`ADVERTENCIA` / `ALERTA`**.

### `R-CRU-07`: Centinela `-1` o vacío en roca recuperada (`rec_m > 0`, `lito1 ≠ OVD`) — Afina `PEND.EST.08`
- **Qué valida:** En roca firme con testigo recuperado (`rec_m > 0` y `lito1 ∉ {'OVD'}`):
  - `rqd_m = -1`: **`ALERTA`** (`28 / 26,552 = 0.11%` en `FBB_2026`, `0 / 5,991` en `CHABB_2026`).
  - `resistencia = -1` o vacío: **`ALERTA` / `VACIO`** (`80 / 26,552 = 0.30%` en `FBB_2026` —en su mayoría errores donde olvidaron cambiar roca por `OVD`—, mientras en `CHABB_2026` existen **`2,724` filas (`44.0%`) de `2025` con `Resist. Máx. Estimada (ISRM)` en blanco** en `11` sondajes!). *(Nota: esto hace aún más evidente por qué distinguir `OVD` vs roca es clave: en `OVD`, `resistencia = -1` ocurre `73–80%` de las veces y es normal; en roca recuperada es `0.30%`)*.
  - `tipo_est1 = -1`: **`ADVERTENCIA`** (`145 / 26,552 = 0.55%` en `FBB_2026`; `31 / 5,991 = 0.52%` en `CHABB_2026`; si la roca es masiva sin discontinuidades, corresponde `SE`, no `-1`).

### `R-CRU-08` y `R-CRU-09`: Reglas heurísticas adicionales (`ADVERTENCIA` suave / calidad)
- **`R-CRU-08` (Contradicción en `Comentarios` vs `lito1`):** Si `Comentarios` describe explícitamente material de cobertura sin contacto (`\b(ovd|desmonte|botadero|material de relleno|suelo residual|top\s*soil)\b` y `tipo_est1/2 ≠ 'CON'`) mientras `lito1 ≠ OVD` → **`ADVERTENCIA`** (`71` casos en FBB y `13` en CHABB, p. ej. `CHHI25-001 2.1–5.25 MZB|EPG|MZB_2` *"Se perfora en material de relleno"*). *(Nota: ~`10%` son contactos legítimos, de ahí filtrar `≠ CON` y dejar `ADVERTENCIA`)*.
- **`R-CRU-09` (Caída ≥ 3 grados ISRM en misma `Lito 2`):** Si dos corridas continuas mantienen la misma `lito2` y `resistencia` cae ≥ 3 grados ISRM (ej. `R5 → R2`, `R4 → R1`) sin brecha/falla (`F-10/F+10/SZ/RF`) → **`ADVERTENCIA`** (`89` transiciones en `FBB_2026` = `0.33%`, `7` en `CHABB_2026` = `0.11%`). Útil para detectar tramos alterados o errores de tecla en resistencia/litología.
- *(Nota adicional de validación general en columnas vecinas: en `CHABB_2026` existen `7` fugas exactas de dominio entre columnas — `TE1='F'` (`1` fila), `Agua='MWM'` (`2` filas), `Relleno1='JN'` (`3` filas), `Relleno1='MO'` (`1` fila) — que caerán automáticamente al implementar las reglas `LIM` de catálogo cerrado de cada columna).*

---

## 6. Bloque 5 — Reglas Intermódulo Diferidas a `01 / 03 / 04 / 05 / 06`

Estas validaciones **involucran litología pero no pertenecen a `02_01_LOGUEO_GENERAL_LGG.md`** para mantener fronteras limpias entre módulos:

| Módulo destino | Regla pendiente / brecha detectada | Evidencia cuantitativa |
|---|---|---|
| [01_COLLAR_Y_SURVEY.md](../01_COLLAR_Y_SURVEY.md) | Reemplazar selector `Proyecto A / Proyecto B` en `CollarView.tsx` por catálogo oficial (`Ferrobamba`, `Chalcobamba`, `Charcas` mapeado a depósito). Confirmación + revalidación QAQC si cambia `proyecto` con corridas existentes. Hacer `Proyecto` obligatorio en BD. | `Collar_ferrob_chalco.xlsx` y `GT_SONDAJE_COLLAR.xlsx` no tienen columna `Proyecto`; copia `2026/` tiene los `205` sondajes duplicados (`410` filas). |
| [03_LOGUEO_ESTRUCTURAL.md](../03_LOGUEO_ESTRUCTURAL.md) | `R215` en modo `2026` hoy solo mira `est_l1 ∈ {lgg.l1, l2, l3}` e ignora `lito2`/`lito3`, dejando invisibles **`1,130` de `1,173` (`96.3%`)** discrepancias en Chalco (`557x LMT|LMT vs LMT|GSK`) y **`1,105`** en `FBB_2026`. Unificar UI vs Excel (`App.tsx:1134` copia `lito3` en `lito1`) y mantener **`ADVERTENCIA`** en la terna completa. | `88.0%` de las discrepancias en Ferro V2 (`1,177/1,338`) corresponden a contactos litológicos adyacentes (`CON`), por eso **no debe subir a `ALERTA`**. |
| [04_VALIDACION_RMR.md](../04_VALIDACION_RMR.md) | Mantener `ALERTA` (`R406`) en terna `(l1, l2, l3)` vs LGG; limpiar espacios/mayúsculas (`'0'` por fórmula vacía en `FBB_2026`: `6` casos), manejar fórmulas sin caché en `Chalco RMR` (`6,190` filas leen `None` en `openpyxl data_only=True`), y no truncar `LitologiaFinal` a `lito1` (`migration_service.py:389`). | Coincidencia real: **`99.83%`** (`43` desfaces literales en V2) y **`99.98%`** en `FBB_2026`. |
| [05_ENSAYOS_PLT.md](../05_ENSAYOS_PLT.md) | Unificar `PLT_LITOLOGIA_DISCREPA` en Front y Back sobre la **terna completa `(l1, l2, l3)` sin omitir `'-'` en `lito3`**; activar `CAT_PLT_LITO1_INVALIDA` y `CAT_PLT_LITOLOGIA_COMBINACION_INVALIDA` hoy muertas; eliminar fallbacks heurísticos (`rules_plt_regulares.py:468-553`) y `factor_k = 10.0` (`taladros.py:477`); mapear columnas litológicas en `excelMapper.ts`; corregir `detect_project_for_drillhole` (`CHGT/CHHI/CREX` y `Charcas`). | Si solo se compara `lito1`, se ocultan **`552` discrepancias reales en Ferro** (`3.0×` más errores: `65x MZB_P vs MZB_EQ`, `50x LMT|MBL vs LMT|LMT`, `10x SHL|HFL|SHL_MA` con `-14.9%` UCS en Chalco) y **`56` en Chalco** (`29×` más errores). |
| [06_CRUCE_GENERAL_Y_EOH.md](../06_CRUCE_GENERAL_Y_EOH.md) | Implementar efectivamente **`R159`** (consistencia de `Proyecto` intra-taladro y entre hojas Collar / LGG / EST / RMR / PLT). | Hoy declarada solo en `MASTER_ERROR_RULES` sin código ejecutable; detectaría fila `384` vacía de `FEGT20-002` en `FBB_2026`. |

---

## 7. Bloque 6 — Reglas y Supuestos DESCARTADOS (con Evidencia Exacta)

Cada una de las siguientes ideas parecía razonable en teoría geomecánica o estaba sugerida en borradores previos (`TAXONOMIA_CATALOGOS_SONDAJE.md`, reglas antiguas), pero **las `33,256` filas reales demuestran que deben descartarse**:

| # | Hipótesis / Regla descartada | Razón empírica y técnica del descarte |
|---|---|---|
| **D1** | **`LMT` (calizas) incompatible con resistencias `R4–R6` (`TAXONOMIA:91`)** | **FALSIFICADA:** En `FBB_2026` / `BD LGG`, el **`64.3%`** (`4,130` de `6,426` filas `SEDIMENTARIOS`, dominadas por `LMT`) tiene resistencia **`R4` (`3,755`), `R5` (`374`) o `R6` (`1`)**. Las calizas micríticas/carbonosas/magnésicas sanas en Ferrobamba alcanzan UCS de `50–150 MPa` (`R4–R5`). Prohibir `R4–R5` en `LMT` generaría más de `4,100` falsos errores. |
| **D2** | **`BED` (Estratificación) exclusivo de `SEDIMENTARIOS` (prohibir en `METAMORFICAS` y `BRECHAS`)** | **FALSIFICADA:** El **`34.2%`** (`251 / 733`) de todos los `BED` de Ferrobamba (y el `1` de Chalcobamba) ocurre en **`METAMORFICAS`** —principalmente mármol `LMT|MBL` (`185`) y mármol con calcosilicatos `LMT|MBC` (`62`)— donde la estratificación sedimentaria relicta se preserva físicamente; otros `18` (`2.5%`) ocurren en `BRECHAS` (`TBX`) sobre lutita/caliza bandeada. Por ello `R-CRU-01` **solo** prohíbe/advierte `BED` en `INTRUSIVOS`, `ENDOSKARN` y `OVD/QT`. |
| **D3** | **`SE` (*Sin Estructuras*) prohibido en `TBX` (Brecha Tectónica)** | **FALSIFICADA:** En `BD LGG` / `FBB_2026`, el **`22.6%`** (`196 / 867`) de las corridas `TBX` tienen `TE1 = SE`, y en `CHABB_2026` el **`30.9%`** (`30 / 97`), con mediana `RQD% = 100%` y `frac_nat = 0` (`195/196` en FBB). Brechas tectónicas silicificadas o re-cementadas son geomecánicamente compactas y sin discontinuidades naturales abiertas. |
| **D4** | **Obligar a `TBX` / `HBX` / `MBX` a tener `RQD` bajo, resistencia `≤ R3` o prohibir orientación** | **FALSIFICADA:** El **`65%`** de `TBX` (`560/865`) y **`98%`** de `HBX` (`44/45`) en Ferro V2 superan `75% RQD`. `TBX` registra `R4` en `6.9%` (`60/867` FBB) y `6.2%` (`6/97` CHABB), y en `CHABB_2026` el **`16.5%`** (`16/97`) tiene línea de orientación válida (`S`/`PU`/`PT`). Solo debe advertirse `R5–R6` en `TBX` (`0.12%` FBB, `0%` CHABB). |
| **D5** | **`CON` (*Contacto*) obliga a que la corrida anterior `i-1` o siguiente `i+1` cambie de `(lito1, lito2, lito3)`** | **FALSIFICADA:** El **`31.2%`** (`279 / 895`) en `FBB_2026` y **`21.0%`** (`30 / 143`) en `CHABB_2026` de las corridas con `CON` tienen exactamente la **misma terna** antes y después. El `67.7%` (FBB) y `46.7%` (CHABB) de esos casos documentan explícitamente en `Comentarios` un **contacto interno dentro de la misma corrida** (diques o bandas de skarn `<1.5 m`). Emitiría ~`30%` de falsos positivos. |
| **D6** | **Tope fijo de profundidad para `OVD` (ej. prohibir `OVD` con `de > 30 m`)** | **FALSIFICADA:** Aunque en `FBB_2026` el máximo es `20.95 m`, en `CHABB_2026` hay **`43` corridas continuas válidas de `OVD > 30 m`** llegando hasta **`71.90 m`** en `CHGT25-004` (desmonte/sobrecarga real continua desde `0.00 m`). Un tope fijo en metros falla entre depósitos; la regla correcta es el orden estratigráfico (`R-SEQ-01` / `R-SEQ-02`, exacto al `100%`). |
| **D7** | **`rec_m = 0` debe codificarse como `Lito = NR` (o solo ocurre en `OVD`/`NR`)** | **FALSIFICADA:** Las `37` corridas con `rec_m = 0` en Ferro V2 y `10` en Chalco ocurren en roca interpretada por geología contigua (`METAMORFICAS` 12, `OVD` 7, `SEDIMENTARIOS` 6, `INTRUSIVOS` 5, `QT` 3, `BRECHAS` 3, `NR` 1). Incluso de las `7` corridas `NR/NR/NR` en Ferro, **`6` tienen `rec_m > 0`** (mediana `61.5%`). Ya existe `rec_m.COD.31/.32` para advertir roca competente sin recuperación. |
| **D8** | **Exclusiones mineralógicas de `Relleno 1/2` por grupo litológico (ej. prohibir `ca` en intrusivos o `QZ`/`SU` en calizas)** | **FALSIFICADA:** En un sistema pórfido-skarn hidrotermal todos los rellenos atraviesan todas las rocas: en `INTRUSIVOS`, la calcita `CA` representa el **`37.3%`** (FBB) y **`34.4%`** (CHABB) de juntas rellenas; en `SEDIMENTARIOS`, `OX` representa **`10.9%`**, y `CH`, `QZ`, `SU`, `EP`, `CL`, `GOU` aparecen en los 5 grupos rocosos. Solo `OVD` muestra restricción real (`R-CRU-02F`). |
| **D9** | **Prohibir `R1` cuando `RQD% ≥ 50%` (`LGG-GEO-004` en `TAXONOMIA:242`)** | **FALSIFICADA para `R1`:** El **`10.2%`** (`85 / 831` en FBB) y `3.8%` (`7 / 183` en CHABB) de `R0–R1` alcanzan `RQD% ≥ 50%` debido a rocas alteradas/argilizadas blandas (`1–5 MPa`, `R1`) cuyo testigo sale en tramos enteros (`MBL` 20, `TBX` 18, `LMT` 16, `GSK` 11). Debe acotarse únicamente a **`R0` (< 1 MPa) con `rqd_m > 0`** (`R-CRU-05`, solo `0.87–2.76%`). |
| **D10** | **Restringir `Presencia de Agua` por grupo de roca (ej. `WTM` solo en calizas/brechas)** | **FALSIFICADA:** En FBB, `WTM` oscila parejo entre **`38.4%` y `49.8%`** en todos los grupos (`BRECHAS` `49.8%`, `INTRUSIVOS` `44.7%`, `SEDIMENTARIOS` `44.2%`, `ENDOSKARN` `39.1%`, `METAMORFICAS` `38.4%`). Solo `OVD` nunca presenta `WTM` (`0 / 544`, `R-CRU-02G`). |
| **D11** | **Prohibir corridas delgadas (`< 0.20 m`) o alternancias de 1 corrida (`A → B → A`)** | **FALSIFICADA:** Corridas `< 0.20 m` ocurren proporcionalmente en todas las rocas (`169` en FBB = `0.62%`, `13` en CHABB = `0.21%`) por topes de maniobra y cambios de contacto; y las espigas `A → B → A` (`0.41%` FBB, `0.67%` CHABB) corresponden mayormente a diques delgados (`MZQ`), bandas de skarn (`EPG`/`GSK`) y fallas (`TBX`) reales. |
| **D12** | **Exigir que `rqd_m`, `lrf_m` o `frac_nat` en `OVD` sean siempre `-1` (o siempre `0`)** | **FALSIFICADA por cambio de campaña:** Ferro usa `-1` en `31–34%` de `OVD` y `0` en ~`65%`; en cambio Chalco usa **`0` en `98.9%` de `OVD`** y `-1` en **`0.0%`**, con `lrf_m > 0` en el **`100%`** de `OVD`. Las reglas de `OVD` deben aceptar tanto `-1` como `0` para `rqd_m`, sancionando únicamente valores positivos altos de roca (`R-CRU-02`). |
| **D13** | **Prohibir `Linea de orientación = PU` (proyectada) cuando `rqd_m = 0`** | **FALSIFICADA parcialmente:** Mientras `'S'` (línea continua) con `rqd_m = 0` ocurre solo **`1 / 1,810` (`0.06%`)**, `'PU'` proyectada con `rqd_m = 0` ocurre **`9 / 600` (`1.50%`)** en tramos cortos fracturados proyectables desde el tramo vecino. Acotar la alerta solo a `'S'` con `rqd_m = 0` (y cualquier orientación positiva en `OVD` o `rec_m = 0`). |
| **D14** | **Inferir el depósito por prefijo de 4 letras del taladro (`FEGT/CHGT/DDGT`) o hacer fallback a `Ferrobamba`** | **FALSIFICADA:** `DDGT` existe en ambos depósitos (`DDGT-FBMI` vs `DDGT-CBMI`/`DDGT-CBIS`), `CHGT`/`CHHI` no matchean `CB`, y `CREX` (`Charcas`) no tiene referencia al nombre `Chalcobamba`. Fuente única: campo `Proyecto` (sin fallback silencioso; ver `R-LIT-03`). |
| **D15** | **Normalización silenciosa en UI/Import (`clean()`), comodines `"Varios"` o cascada ascendente (`lito3 → lito1`)** | **DESCARTADA:** Oculta errores de digitación, mezcla `MBF1` con `MBF_1`, reescribe silenciosamente datos de Chalcobamba a `'LMT'`/`'-1'` y colapsa `"-"` (válido) en `"-1"` (sin información). En su lugar se aplican `R-LIT-02`, `R-LIT-04` y `R-LIT-07`. |
| **D16** | **Capturar o almacenar manualmente `Tipo Litológico` / `Factor K` en `LGG` (o subir `EST ↔ LGG` a `ALERTA`)** | **DESCARTADA:** `Tipo Litológico` y `Factor K` en LGG son campos **derivados solo lectura** del catálogo SSOT (`R-LIT-08`). Subir `EST ↔ LGG` a `ALERTA` bloquearía por el `88%` de contactos litológicos legítimos en fronteras de corrida. |

---

## 8. Bloque 7 — Mapa Compacto de Bugs en el Código Actual (`GEMA-Logueo`)

Resumen de las brechas técnicas detectadas al auditar `GEMA-Logueo` para referencia cuando se pase a implementación:

- **6 catálogos divergentes:** `00_CATALOGO_*.md` (103/99) vs `catalogData.ts` (`LITHOLOGY_CATALOG` 43 códigos con `OVD="Óxidos y venas"`, `QT="Cuarcita"`, `PLT_LITHO_TABLE` 31 filas, `'MBX / varios'`) vs `CatalogsModal.tsx` (copia estática) vs `rules_plt_regulares.py` (69/110 filas con grupos invertidos y `Varios`/`NR` comodín) vs `RqdPorLitologiaTab.tsx` (6.ª clasificación que además descarta toda corrida con `lito3 = NULL` porque devuelve `"S/D"`) vs `GET /api/catalogs` (no consumido).
- **Bugs de cascada y `-` vs `-1` (`useLggState.ts:298-308`, `catalogData.ts:181-277`):** `clean("-")` retorna `""` por lo que `checkIsValid` falla siempre en `lito3 = "-"`; `useLggState` convierte `"-"` → `"-1"`; editar `lito2/3` reescribe `lito1`; `mandatoryRules.ts:309` deja pasar `"-"` en `lito1`; IDs DOM (`lgg-cell-0-lito1`) invertidos respecto al motor QA/QC (`lgg-cell-lito1-0`).
- **Corrupción en importación y persistencia (`ExcelImportModal.tsx`, `App.tsx`, `migration_service.py`, `taladros.py`):** LGG Excel muta silenciosamente Chalcobamba/`MBF1`/`SHL`/`SND` a `'LMT'`/`'-1'`; PLT Excel descarta la litología del Excel; EST Excel copia `lito3` en `lito1`; `resolve_lito()` devuelve `None` (guarda `NULL` en BD y recarga `"-1"` o `"LMT"`); `taladros.py:477` retorna `factor_k = 10.0` fijo; `cat.FactorK_PLT` y `dbo.Litologias` carecen de columna `Proyecto/Deposito`.

---

## 9. Checklist de Decisiones para Cerrar antes de Editar `02_01_LOGUEO_GENERAL_LGG.md`

Marca o confirma estas **6 decisiones** para redactar directamente `lito1`, `lito2`, `lito3` (y actualizar `rec_m.COD.31/.32` y `§12`) en [02_01_LOGUEO_GENERAL_LGG.md](../02_01_LOGUEO_GENERAL_LGG.md):

1. **`OVD` en LGG para Chalcobamba:** ¿Habilitamos `OVD | OVD | OVD` (y/o `OVD | OVD | -`) como válido **solo en LGG** (`aplica_lgg = sí`, `aplica_plt = no`, `Factor K = N/A`) para cubrir las `180` corridas en `20/31` sondajes de Chalcobamba/Charcas, o lo mantenemos rechazado también en LGG?
2. **`Charcas` (y `LA` / `EEP`):** ¿Confirmas que `Proyecto = Charcas` usa el depósito `Chalcobamba` (y que `LA`/`EEP` siguen siendo rechazados por no figurar en la Hoja 1)?
3. **`R-LIT-01..06` (Base de `lito1/2/3`):** ¿Confirmas los 3 campos obligatorios sin `-1`, formato estricto MAYÚSCULAS (`ALERTA`), cascada `L1 → L2 → L3` con `INDETERMINADO` cuando falla dependencia, y separación `""` vs `"-1"` vs `"-"`?
4. **Autocompletado de opción única en UI (`R-LIT-07`):** ¿De acuerdo con autocompletar `lito2`/`lito3` cuando existe exactamente 1 opción hija válida (ej. `SND → QZT → -`, `MZD → MZD → MZD`)?
5. **Secuencia intra-taladro (`R-SEQ-01` / `R-SEQ-02` — `OVD` debajo de roca o `de > 0`):** ¿Las incluimos activas dentro de `lito1` (`ADVERTENCIA`), junto con la actualización de `rec_m.COD.31/.32` (`R-EX-01`) y las correcciones a `R_HVY_COMPETENCE_DROP` / `R_HVY_CRUSHED_ZONE` (`R-HVY-01/02`), o alguna pasa a `§12`?
6. **Nuevas reglas cruzadas (`R-CRU-01..09`):** ¿Las dejamos todas documentadas en `§12 PEND.*` (ya depuradas de los descartes `D1–D16`) para aprobarlas cuando revisemos `resistencia`, `tipo_est1/2`, `intemperismo` y `linea_orientacion`?
