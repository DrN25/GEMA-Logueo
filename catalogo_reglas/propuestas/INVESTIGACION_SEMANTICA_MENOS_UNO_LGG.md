# Investigación y Diagnóstico: Semántica de `-1` ("No Existe / No Aplica") vs `Vacío` ("Pendiente / Omitido") en LGG

**Fecha:** 2026-11-13  
**Módulo:** Logueo Geotécnico General (LGG)  
**Dataset analizado:** `LGG_2020-2025_V2.xlsx` (Hoja `BD LGG`, 25,959 filas de producción diamantina, 196 taladros) y hoja maestra `DATOS LG`.  
**Código inspeccionado:** `useLggState.ts`, `BaseEditableGrid.tsx`, `mandatoryRules.ts`, `lgg_rules.py`, `models.py`, `migration_service.py`.

---

## 1. El Problema Central: Confusión entre "Vacío" y "No Existe"

En el software actual existe una distorsión arquitectónica heredada donde el valor centinela `-1` se utiliza indistintamente para dos conceptos geomecánicos completamente opuestos:

1. **`VACÍO` (`null`, `undefined`, `""`):** Estado de omisión o falta de ingreso. El geólogo **aún no ha digitado el dato** o la celda quedó pendiente. Si el campo es obligatorio, debe resaltar en rojo y bloquear el guardado.
2. **`-1` ("NO EXISTE" / "NO APLICA"):** Decisión técnica deliberada del geólogo tras evaluar el testigo. El rasgo **no existe físicamente en el terreno** (por ejemplo: no hay una segunda estructura geológica en la corrida, o el tramo es suelo/cobertura `OVD` donde no aplican los parámetros de resistencia de roca).

### Distorsiones detectadas en el código actual

- **Autocompletado forzado en Frontend (`useLggState.ts:238-261`):** Al hacer clic en *"Agregar Corrida"*, el estado reactivo inicializa **TODAS** las columnas en `-1` (`rec_m: -1`, `rqd_m: -1`, `lito1: '-1'`, `resistencia: '-1'`, `offset: -1`, etc.).
- **Clamping destructivo en Grilla UI (`BaseEditableGrid.tsx:379-382`):** Si un usuario borra el contenido de una celda para dejarla en blanco, el grid reactivo ejecuta silenciosamente `parsed = isNaN(p) ? -1 : p;`, reinyectando un `-1`.
- **Renderizado ambiguo (`BaseEditableGrid.tsx:348`):** La grilla dibuja un guion `"-"` tanto para una celda vacía como para una que tiene `-1`, ocultando al usuario lo que realmente tiene en memoria.
- **Validación indiferenciada en QAQC (`mandatoryRules.ts:313`):** La función `isBlank(val)` evalúa `trimmed === '' || trimmed === '-1'`. Trata al centinela geológico de ausencia como si fuera una celda olvidada.
- **Rechazo ciego en Backend (`lgg_rules.py:66-70`):** La regla `R100_NODATA` emite anomalía ante cualquier `-1`, incluso cuando `-1` es la única respuesta geológicamente válida (ej. ausencia de estructura secundaria).

---

## 2. Censo Completo de `-1` en los Datos Reales (`BD LGG` — 25,959 Filas)

Para sustentar qué campos deben admitir `-1` y cuáles deben prohibirlo terminantemente, se analizó el 100% de las 25,959 filas de la base histórica de producción:

| Columna en Excel | Campo en BD / Sistema | Nº Filas con `-1` | % Filas `-1` | Celdas Vacías (`NULL`/`""`) | Nº Ceros (`0` / `0.0`) | Valores Válidos / Texto | Semántica Real en el Terreno |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`Tipo de estruct. 2`** | `tipo_est2` | **21,463** | **82.7%** | 0 (0.0%) | 0 (0.0%) | 4,496 (17.3%) | **NO EXISTE** estructura secundaria en el testigo. |
| **`Tipo de Relleno 2`** | `relleno2` | **11,651** | **44.9%** | 0 (0.0%) | 0 (0.0%) | 14,308 (55.1%) | **NO EXISTE** segundo mineral de relleno en las juntas. |
| **`Tipo de Relleno 1`** | `relleno1` | **820** | **3.2%** | 0 (0.0%) | 0 (0.0%) | 25,139 (96.8%) | Juntas sin relleno ("limpias") o tramos de suelo OVD. |
| **`Rugosidad (ISRM)`** | `rugosidad` | **656** | **2.5%** | 0 (0.0%) | 0 (0.0%) | 25,303 (97.5%) | **NO APLICA**: tramos de suelo OVD o sin testigo. |
| **`JRC10`** | `jrc10` | **656** | **2.5%** | 0 (0.0%) | 0 (0.0%) | 25,303 (97.5%) | **NO APLICA**: tramos de suelo OVD o sin testigo. |
| **`Espesor Relleno (mm)`**| `espesor` | **555** | **2.1%** | 0 (0.0%) | 4,410 (17.0%)| 20,994 (80.9%) | **NO APLICA**: `0` = junta sin relleno; `-1` = suelo OVD. |
| **`Abertura (mm.)`** | `abertura` | **540** | **2.1%** | 0 (0.0%) | 4,382 (16.9%)| 21,037 (81.0%) | **NO APLICA**: `0` = junta cerrada; `-1` = suelo OVD. |
| **`Tipo de estruct.`** | `tipo_est1` | **513** | **2.0%** | 0 (0.0%) | 0 (0.0%) | 25,446 (98.0%) | **NO APLICA**: suelo OVD donde no hay estructuras. |
| **`Grado Intemp. (ISRM)`**| `intemperismo` | **429** | **1.7%** | 0 (0.0%) | 0 (0.0%) | 25,530 (98.3%) | **NO APLICA**: suelo OVD (no es roca meteorizada). |
| **`Resist. Estimada`** | `resistencia` | **417** | **1.6%** | 2 (0.0%) | 0 (0.0%) | 25,540 (98.4%) | **NO APLICA**: suelo OVD (la escala R0-R6 es de roca). |
| **`N° Frac. Naturales`** | `frac_nat` | **401** | **1.5%** | 1 (0.0%) | 7,262 (28.0%)| 18,295 (70.5%) | `0` = roca intacta masiva; `-1` = suelo OVD. |
| **`N° Frac. (Buz<30°)`** | `frac_buz30` | **379** | **1.5%** | 0 (0.0%) | 15,708 (60.5%)| 9,872 (38.0%) | `0` = cero fracturas en ese rango; `-1` = suelo OVD. |
| **`N° Frac. (Buz>60°)`** | `frac_buz90` | **374** | **1.4%** | 0 (0.0%) | 21,492 (82.8%)| 4,093 (15.8%) | `0` = cero fracturas en ese rango; `-1` = suelo OVD. |
| **`N° Frac. (30°-60°)`** | `frac_buz60` | **373** | **1.4%** | 0 (0.0%) | 11,649 (44.9%)| 13,937 (53.7%) | `0` = cero fracturas en ese rango; `-1` = suelo OVD. |
| **`Longitud LRF (m)`** | `lrf_m` | **244** | **0.9%** | 0 (0.0%) | 19,202 (74.0%)| 6,513 (25.1%) | `0.0` = sin roca triturada; `-1` = suelo OVD. |
| **`FRF`** | `frf` | **206** | **0.8%** | 0 (0.0%) | 18,894 (72.8%)| 6,859 (26.4%) | Factor derivado: `-1` cuando LRF es `-1`. |
| **`∑ Frag's>10 cm (m)`** | `rqd_m` | **189** | **0.7%** | 0 (0.0%) | 1,744 (6.7%) | 24,026 (92.6%) | `0.0` = tramo muy fracturado; `-1` = suelo OVD. |
| **`Presen. Agua (ISRM)`**| `agua_obs` | **89** | **0.3%** | 0 (0.0%) | 0 (0.0%) | 25,870 (99.7%) | No evaluado o tramo superficial seco. |
| **`Longitud Recuperada`**| `rec_m` | **1** | **0.004%** | 0 (0.0%) | 37 (0.1%) | 25,921 (99.9%) | **Anomalía única** (Fila 1591). Si no hay testigo es `0.00`. |
| **`de:` (Desde)** | `de` | **0** | **0.0%** | 0 (0.0%) | 195 (0.8%) | 25,764 (99.2%) | **PROHIBIDO `-1`**: Cota métrica siempre existe. |
| **`a:` (Hasta)** | `a` | **0** | **0.0%** | 0 (0.0%) | 0 (0.0%) | 25,959 (100%) | **PROHIBIDO `-1`**: Cota métrica siempre existe. |
| **`ID` (Corrida)** | `corrida` | **0** | **0.0%** | 0 (0.0%) | 0 (0.0%) | 25,959 (100%) | **PROHIBIDO `-1`**: Número secuencial siempre existe. |
| **`Taladro`** | `taladro` | **0** | **0.0%** | 0 (0.0%) | 0 (0.0%) | 25,959 (100%) | **PROHIBIDO `-1`**: Identificador de pozo. |
| **`Lito 1_2023`** | `lito1` | **0** | **0.0%** | 0 (0.0%) | 0 (0.0%) | 25,959 (100%) | **PROHIBIDO `-1`**: Litología primaria obligatoria. |
| **`Lito 2_2023`** | `lito2` | **0** | **0.0%** | 0 (0.0%) | 0 (0.0%) | 25,959 (100%) | En histórico se repitió `Lito1` si no había segunda. |
| **`Lito 3_2023`** | `lito3` | **0** | **0.0%** | 0 (0.0%) | 0 (0.0%) | 25,959 (100%) | En histórico se repitió `Lito1` si no había tercera. |
| **`Geotécnico`** | `geologo` | **0** | **0.0%** | 1,849 (7.1%) | 0 (0.0%) | 24,110 (92.9%) | Si no está, queda **vacío**, nunca `-1`. |
| **`Comentarios`** | `comentarios` | **0** | **0.0%** | 15,157 (58.4%)| 149 (0.6%) | 10,653 (41.0%) | Si no hay observaciones queda **vacío**, nunca `-1`. |
| **`Campaña`** | `campana` | **0** | **0.0%** | 0 (0.0%) | 0 (0.0%) | 25,959 (100%) | **PROHIBIDO `-1`**: Año de campaña. |

---

## 3. Clasificación de Campos: ¿Cuáles SÍ deben admitir `-1` y cuáles NO?

A partir de los datos reales y la lógica geológica del yacimiento, los campos de LGG se dividen estrictamente en **4 Grupos**:

```
                                CAMPOS DE LOGUEO LGG
                                         │
        ┌───────────────────┬────────────┴────────────┬───────────────────┐
        ▼                   ▼                         ▼                   ▼
    GRUPO 1              GRUPO 2                   GRUPO 3             GRUPO 4
 PROHIBIDO -1        CENTINELA "NO EXISTE"    NO APLICA POR TRAMO    CONTEO NUMÉRICO
 (Cotas, Metadatos,  (Rasgos secundarios      (Suelo OVD, tramo      (Diferencia real
  Recuperación,       opcionales:              no recuperado:         entre 0 y -1:
  Lito primaria)      tipo_est2, relleno2)     ISRM, JRC, juntas)     frac_nat, RQD, LRF)
```

---

### GRUPO 1: Campos donde `-1` está TERMINANTEMENTE PROHIBIDO

En estos campos, el valor `-1` no tiene ningún significado geológico ni físico. Si el dato no está, es un **campo vacío pendiente de ingreso** (`VACIO`).

1. **Cotas métricas de intervalo:** `de`, `a`.
   - *Razón física:* La profundidad en metros siempre existe en el pozo. No existe una cota `-1.00m`.
2. **Identificación y orden secuencial:** `corrida`, `taladro`, `campana`.
   - *Razón física:* Toda maniobra tiene un número correlativo (1, 2, 3...) y pertenece a un sondaje.
3. **Longitud Recuperada:** `rec_m`.
   - *Razón física:* La recuperación es una magnitud física medible. Si la broca no trajo testigo (pérdida total, caverna o lavado), la medición es **`0.00 m`**, jamás `-1`. En los 25,959 registros solo hubo una fila anómala con `-1` (fila 1591).
4. **Litología Primaria:** `lito1`.
   - *Razón física:* Todo tramo tiene una unidad geológica predominante. Si es suelo aluvial se clasifica como `OVD`; si es material no recuperado se clasifica como `NR`. Nunca puede quedar sin clasificar ni ponerse `-1`.
5. **Metadatos y texto libre:** `geologo`, `fecha`, `turno`, `comentarios`.
   - *Razón física:* Si no hay comentarios u observaciones, la celda queda en cadena vacía `""` o `NULL`. Poner `-1` en comentarios es una aberración de interfaz.

---

### GRUPO 2: Campos Secundarios donde `-1` significa "NO EXISTE / AUSENTE"

En estos campos, `-1` es un **valor deliberado y legítimo**. Representa que el geólogo examinó el testigo y determinó que **el rasgo no se encuentra presente**.

1. **Segunda Estructura Geológica:** `tipo_est2`.
   - *Evidencia empírica:* **21,463 filas (82.7%)** tienen `-1`.
   - *Significado:* Solo el 17.3% de las corridas presenta dos familias estructurales cruzadas simultáneas (ej. Diaclasa principal + Cizalla secundaria). En el 82.7% restante, la segunda estructura **NO EXISTE**.
2. **Segundo Mineral de Relleno:** `relleno2`.
   - *Evidencia empírica:* **11,651 filas (44.9%)** tienen `-1`.
   - *Significado:* En casi la mitad de las juntas hay un único mineral de relleno (solo calcita o solo óxidos). El segundo relleno **NO EXISTE**.
3. **Desplazamiento Angular:** `offset`.
   - *Significado:* Si el testigo no está orientado (línea de orientación perdida o ausente), el ángulo offset **NO EXISTE** (`-1`).
4. **Litologías Secundaria y Terciaria:** `lito2`, `lito3`.
   - *Significado:* Si la roca es 100% homogénea (ej. caliza pura `LMT`), no existen mezclas litológicas secundarias ni terciarias.

> [!IMPORTANT]
> **Diferencia crucial en UI para el Grupo 2:**
> - Si la celda está **VACÍA (`""`)**: Significa *"El geólogo aún no revisó este campo o se olvidó de evaluarlo"*.
> - Si la celda tiene **`-1`**: Significa *"El geólogo evaluó el testigo y confirmó que NO HAY segundo rasgo"*. En la interfaz debe verse como el pill o texto **`N/A`** o **`Sin Rasgo`**, no como un guion ambiguo ni como un error.

---

### GRUPO 3: Parámetros Geomecánicos donde `-1` significa "NO APLICA POR TRAMO"

Corresponde a los parámetros de caracterización del macizo rocoso (ISRM / Barton) que **físicamente dejan de aplicar** cuando el tramo no es roca consolidada.

- **Campos:** `resistencia`, `intemperismo`, `tipo_est1`, `abertura`, `rugosidad`, `jrc10`, `relleno1`, `espesor`, `agua_obs`.
- **Evidencia empírica contundente en el Excel:**
  - Cuando el tramo es **Suelo / Cobertura (`Lito1 == 'OVD'`)** (343 filas):
    - `Resistencia ISRM`: **72.9% tiene `-1`** (en suelo no existe la escala R0-R6 de roca dura).
    - `Tipo de Estructura 1`: **80.5% tiene `-1`** (en suelo aluvial no hay planos de junta).
    - `Abertura`, `Rugosidad`, `JRC10`, `Relleno 1`, `Espesor`: **79.9% tiene `-1`**.
    - `Intemperismo`: **77.8% tiene `-1`**.
  - Cuando el tramo es **Roca Competente (`Lito1 != 'OVD'`)** (25,616 filas):
    - Estos parámetros tienen `-1` en menos del **1.5%** de los casos, limitados estrictamente a tramos con pérdida total de muestra (`rec_m == 0`) o tramos completamente molidos donde no fue físicamente posible medir rugosidad o abertura.

---

### GRUPO 4: Variables de Conteo Numérico: La Diferencia Vital entre `0` y `-1`

En las variables cuantitativas de fracturas y fragmentos, **confundir `0` con `-1` destruye la calidad de los modelos geomecánicos**:

| Campo | Valor `0` | Valor `-1` | Celda Vacía (`NULL` / `""`) |
| :--- | :--- | :--- | :--- |
| **`frac_nat`** | **Roca intacta / masiva:** Se recuperó testigo y tiene exactamente **cero fracturas naturales** (28.0% del yacimiento, 7,262 filas). | **No aplica conteo:** Tramo de suelo `OVD` o tramo no recuperado. No hay testigo sobre el cual contar. | **Pendiente:** El geólogo tiene el testigo en la mesa pero no ha contado las fracturas. |
| **`frac_buz30/60/90`**| **Cero fracturas en ese rango angular:** Se contaron las fracturas y ninguna tiene ese buzamiento (ej. 60.5% de filas tienen 0 en buz<30°). | **No aplica:** Tramo sin fracturas naturales o sin roca. | **Pendiente de clasificar.** |
| **`rqd_m`** | **Roca intensamente fracturada:** Se recuperó testigo pero ningún trozo supera los 10 cm ($RQD = 0\%$, 1,744 filas). | **No aplica:** Tramo de suelo `OVD` o tramo destructivo. | **Pendiente de medir.** |
| **`lrf_m`** | **Roca sin tramos triturados:** No hay zonas de falla ni molido ($LRF = 0.00m$, 74.0% de las filas). | **No aplica:** Tramo de suelo `OVD`. | **Pendiente de medir.** |

---

## 4. Propuesta de Arquitectura y Refactorización por Capas

Para alinear el sistema con esta realidad geológica y erradicar la autogeneración ciega de `-1`, se define el comportamiento específico en cada una de las 4 capas:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        GRILLA UI (CAPA C)                              │
│  - Inicializar filas con NULL / "" (NUNCA con -1).                     │
│  - Al borrar celda: queda NULL / "". Eliminar clamping a -1.           │
│  - En dropdowns de Grupo 2 y 3: opción explícita "-1: No Existe / N/A" │
│  - Renderizado: NULL se ve vacío; -1 se muestra como pill "N/A".       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     MOTOR QAQC (FRONTEND)                              │
│  - Separar validación: isBlank (vacío) vs isNotExists (-1).            │
│  - Si campo de Grupo 1 tiene "" o -1: CRITICA (bloquea guardado).      │
│  - Si campo de Grupo 2 tiene -1: VÁLIDO (no emite tarjeta de error).   │
│  - Si campo de Grupo 3 tiene -1: VÁLIDO si Lito='OVD' o rec=0;         │
│    ADVERTENCIA si Lito es roca competente.                             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   REVISIÓN EXCEL (BACKEND)                             │
│  - Distinguir R100_EMPTY (celda vacía) de R100_NODATA (celda en -1).   │
│  - Eximir R100_NODATA en campos secundarios (tipo_est2, relleno2).     │
│  - Eximir R100_NODATA en campos ISRM cuando lito1 sea OVD o CAV.       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   BASE DE DATOS (SQL SERVER)                           │
│  - Columnas son NULLABLE (models.py).                                  │
│  - NULL físico en BD almacena tanto vacíos históricos como -1          │
│    sanitizados (migration_service.py).                                 │
│  - Si se requiere auditar qué fue "No Existe" explícito, se usa        │
│    código de catálogo específico en llaves foráneas.                   │
└────────────────────────────────────────────────────────────────────────┘
```

### 4.1 Grilla UI (Capa C / Implícita)
1. **Modificar `useLggState.ts:238-261`:**
   - Al ejecutar `agregarCorrida`, **eliminar la asignación de `-1`**:
     ```typescript
     // ANTES (ERRÓNEO):
     rec_m: -1, rqd_m: -1, lrf_m: -1, lito1: '-1', tipo_est2: '-1'
     
     // AHORA (CORRECTO):
     rec_m: null, rqd_m: null, lrf_m: null, lito1: '', tipo_est2: '-1' // tipo_est2 sí nace en -1 porque por defecto NO HAY estructura secundaria
     ```
2. **Modificar `BaseEditableGrid.tsx:379-382`:**
   - Eliminar `parsed = isNaN(p) ? -1 : p;`. Si el usuario borra la celda, el valor debe ser `null` o `""`.
3. **Renderizado claro (`BaseEditableGrid.tsx:348`):**
   - Si el valor es `null` o `""`: Mostrar la celda vacía (fondo neutro con borde sutil indicando que falta llenar).
   - Si el valor es `-1` (en columnas permitidas): Mostrar un pill gris claro con texto **`N/A`** o **`Sin Rasgo`**.

### 4.2 Motor QAQC (Frontend)
1. **Modificar `mandatoryRules.ts`:**
   - Reemplazar la función unificada `isBlank` por dos chequeos diferenciados:
     - `isFieldUnfilled(val)`: evalúa si es `null`, `undefined` o `""` (campo no tocado).
     - `isFieldNoData(val)`: evalúa si es `-1`.
2. **Reglas de bloqueo:**
   - **Campos del Grupo 1:** Si `isFieldUnfilled` o `isFieldNoData`, emite `CRITICA` ("Campo obligatorio pendiente de ingreso").
   - **Campos del Grupo 2:** Si `isFieldNoData (-1)`, es **completamente válido y esperado**; no genera error ni advertencia. Si está vacío (`isFieldUnfilled`), emite advertencia o auto-asigna `-1`.
   - **Campos del Grupo 3:** Si `isFieldNoData (-1)` y `lito1 === 'OVD'`, es **completamente válido**; no genera error. Si `lito1 !== 'OVD'` y `rec_m > 0`, emite `ADVERTENCIA` ("Parámetro geomecánico marcado como No Aplica en roca competente").

### 4.3 Revisión Excel (Backend)
1. **Ajustar `lgg_rules.py` en `R_LGG_MANDATORY`:**
   - Remover `tipo_est2`, `relleno2`, `lito2`, `lito3` de la lista de `mandatory_lgg` que chequea `-1`.
   - Condicionar la evaluación de `R100_NODATA` en parámetros ISRM: si `run.get('lito1') == 'OVD'` o `run.get('rec_m') == 0`, no emitir anomalía por `-1`.

---

## 5. Matriz de Decisión Campo por Campo

Resumen ejecutivo para implementar en el sistema:

| Campo LGG | ¿Admite `-1`? | ¿Qué significa `-1` en este campo? | ¿Qué significa Vacío (`""`/`null`)? | Acción en Grilla UI | Acción en Motor QAQC |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`corrida`** | **NO** | No permitido | Pendiente de autonumerar | Read-only autoincremental | `CRITICA` si vacío |
| **`de`** | **NO** | No permitido | Cota no digitada | Restringir número $\ge 0$ | `CRITICA` si vacío o negativo |
| **`a`** | **NO** | No permitido | Cota no digitada | Restringir número $> de$ | `CRITICA` si vacío o $\le de$ |
| **`rec_m`** | **NO** | No permitido (si no hay testigo es `0.00`) | Medición no digitada | Input decimal $\ge 0$ | `CRITICA` si vacío o negativo |
| **`rqd_m`** | **Condicional** | Solo en `OVD` o tramo destructivo | Medición no digitada | Input decimal $\ge 0$ o selector N/A en OVD | `CRITICA` si vacío en roca |
| **`lrf_m`** | **Condicional** | Solo en `OVD` (en roca sin triturar es `0.00`) | Medición no digitada | Input decimal $\ge 0$ o selector N/A en OVD | `CRITICA` si vacío en roca |
| **`small_frag_m`**| **Condicional** | Solo en `OVD` | Medición no digitada | Input decimal $\ge 0$ | Opcional / balance |
| **`lito1`** | **NO** | No permitido (incluso suelo es `OVD`) | Litología no seleccionada | Dropdown catálogo obligatorio | `CRITICA` si vacío |
| **`lito2`** | **SÍ** | No existe litología secundaria | No seleccionada | Dropdown con opción `-1: Ninguna` | Válido si `-1` |
| **`lito3`** | **SÍ** | No existe litología terciaria | No seleccionada | Dropdown con opción `-1: Ninguna` | Válido si `-1` |
| **`resistencia`** | **Condicional** | No aplica por suelo `OVD` o pérdida | Pendiente de clasificar | Dropdown R0-R6 + `-1: N/A (Suelo)` | `CRITICA` si vacío en roca |
| **`intemperismo`**| **Condicional** | No aplica por suelo `OVD` | Pendiente de clasificar | Dropdown W1-W5 + `-1: N/A (Suelo)` | `CRITICA` si vacío en roca |
| **`tipo_est1`** | **Condicional** | No aplica por suelo `OVD` | Estructura no clasificada | Dropdown catálogo + `-1: N/A` | `CRITICA` si vacío en roca |
| **`tipo_est2`** | **SÍ** | **No existe segunda estructura** (82.7%) | No evaluada | Default en `-1: Sin 2da Estructura` | Válido si `-1` |
| **`offset`** | **SÍ** | No orientada / línea perdida | Ángulo no ingresado | Input numérico 0-360 + Checkbox "Sin Línea" | Válido si `-1` |
| **`frac_nat`** | **Condicional** | No aplica por suelo `OVD` (en masiva es `0`) | Conteo no digitado | Input entero $\ge 0$ | `CRITICA` si vacío en roca |
| **`frac_buz30/60/90`**| **Condicional**| No aplica por suelo `OVD` | Conteo no digitado | Input entero $\ge 0$ | Válido si $\ge 0$ |
| **`abertura`** | **Condicional** | No aplica por suelo `OVD` (cerrada es `0`) | No digitada | Input decimal $\ge 0$ | Válido si $\ge 0$ o `-1` en OVD |
| **`rugosidad`** | **Condicional** | No aplica por suelo `OVD` | No evaluada | Dropdown 1-9 + `-1: N/A` | `CRITICA` si vacío en roca |
| **`jrc10`** | **Condicional** | No aplica por suelo `OVD` | No evaluada | Dropdown / slider 0-20 + `-1: N/A` | `CRITICA` si vacío en roca |
| **`relleno1`** | **Condicional** | Sin relleno mineral ("limpia") o suelo | No clasificada | Dropdown minerales + `-1: Limpia / N/A` | `CRITICA` si vacío en roca |
| **`relleno2`** | **SÍ** | **No existe segundo relleno** (44.9%) | No evaluada | Default en `-1: Ninguno` | Válido si `-1` |
| **`espesor`** | **Condicional** | No aplica por suelo `OVD` | No digitada | Input decimal $\ge 0$ | Válido si $\ge 0$ o `-1` en OVD |
| **`agua_obs`** | **Condicional** | No evaluada | No seleccionada | Dropdown catálogo + `-1: S/D` | Advertencia si vacío |
| **`turno`** | **NO** | No permitido (`D` o `N`) | Turno no seleccionado | Dropdown `['D', 'N']` | `CRITICA` si vacío |
| **`geologo`** | **NO** | No permitido | Geólogo no seleccionado | Selector obligatorio | `CRITICA` si vacío |
| **`comentarios`**| **NO** | No permitido (si no hay notas es `""`) | Sin observaciones | Textarea editable libre | Siempre permitido vacío |

