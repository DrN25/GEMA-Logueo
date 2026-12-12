# -*- coding: utf-8 -*-
FICHAS = {}

FICHAS['EST-MAN-001'] = """### EST-MAN-001: Obligatoriedad de Parámetros de Discontinuidad en Frontend (14 Campos)

**Usado en filas de hoja:** `profundidad.OBL.1`, `tipo_estructura.OBL.1`, `alfa.OBL.1`, `beta.OBL.1`, `forma.OBL.1`, `rugosidad.OBL.1`, `jrc10.OBL.1`, `abertura.OBL.1`, `weathering.OBL.1`, `espesor.OBL.1`, `relleno1.OBL.1`, `dureza_pared.OBL.1`, `agua.OBL.1`, `geotecnico.OBL.1`, `lito1.OBL.1`, `corrida.OBL.2`, `de.OBL.2`, `a.OBL.2`, `lito2.OBL.1`, `lito3.OBL.1`, `relleno2.OBL.1`, `comentario.OBL.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Grilla `StructuralView`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `tipo_estructura`, `alfa`, `beta`, `forma`, `rugosidad`, `jrc10`, `abertura`, `weathering`, `espesor`, `relleno1`, `dureza_pared`, `agua`, `geotecnico`, `litologia`
- **Tipo de Regla:** Obligatoriedad / Integridad de Interfaz

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend QAQC)** | Motor de Validación | `REQUIRED_FIELDS_BY_SECTION.discontinuities` | [mandatoryRules.ts:95-115](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L95-L115) | Regla atómica completa en UI | `CRITICA` · Bloquea guardado | Activa |
| **B (Frontend QAQC)** | Validador de Bloqueo | `validateStructuralMandatory` | [mandatoryRules.ts:403-418](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L403-L418) | Ejecución de ciclo de obligatoriedad | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Toda discontinuidad geológica registrada debe contar con un conjunto mínimo de 14 atributos físicos descriptivos antes de permitir su persistencia.
- **Condición de Error:** Fila no vacante donde cualquiera de los campos obligatorios es `null`, cadena vacía `""`, o centinela `"-1"` / `-1`.
- **Criterio de Vacío:** El valor numérico `0` es válido (no es vacío; ej. abertura 0mm). El valor `-1` sí cuenta como vacío.
- **Dependencias:** Fila no vacante (`!isVacantRow`). Se ignoran para vacancia: `id`, `de`, `a`, `corrida`, `litologia`, `lito1`, `lito2`, `lito3`, `comentario`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa B (Frontend QAQC):** `validateStructuralMandatory` itera las discontinuidades. Si la fila contiene algún dato, evalúa los 14 campos. Si alguno está vacío o en `-1`, genera una anomalía de severidad `CRITICA` con el mensaje `LG EST (Fila X): El campo '<label>' es obligatorio.` impidiendo el guardado en base de datos.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-MAN-002`: Validación homóloga en backend para celdas vacías (`R200_EMPTY`).
- `EST-MAN-003`: Validación homóloga en backend para celdas con `-1` (`R200_NODATA`).
"""

FICHAS['EST-MAN-002'] = """### EST-MAN-002: Detección de Campo Obligatorio Vacío en Backend (R200_EMPTY)

**Usado en filas de hoja:** `corrida.OBL.1`, `profundidad.OBL.2`, `alfa.OBL.2`, `beta.OBL.2`, `dip.OBL.1`, `azimuth.OBL.1`, `forma.OBL.2`, `rugosidad.OBL.2`, `jrc10.OBL.2`, `abertura.OBL.2`, `weathering.OBL.2`, `espesor.OBL.2`, `relleno1.OBL.2`, `dureza_pared.OBL.2`, `agua.OBL.2`, `geotecnico.OBL.2`, `campana.OBL.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Campos en `mandatory_est` según formato
- **Tipo de Regla:** Obligatoriedad / Integridad de Importación

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R200_EMPTY` | [est_rules.py:55-61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L55-L61) | Regla atómica en backend | `VACIO` · Reporte Excel auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Detecta celdas vacías (`None` o cadena vacía) en las columnas obligatorias del logueo estructural durante la importación o auditoría de archivos Excel.
- **Condición de Error:** `val_raw is None or str(val_raw).strip() == ""`
- **Alcance por Formato:**
  - Formato 2026: `profundidad`, `alfa`, `beta`, `forma`, `rugosidad`, `jrc10`, `abertura`, `weathering`, `espesor`, `relleno1`, `dureza_pared`, `agua`, `geotecnico`, `campana`, `corrida`.
  - Formato Tradicional: añade `dip`, `azimuth` y excluye `corrida`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** `Estructural_MandatoryFieldsRule` genera una anomalía con severidad `Severity.VACIO` y mensaje `El campo obligatorio '<key>' se encuentra vacío.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-MAN-001`: Validación en frontend que bloquea el guardado interactivo.
- `EST-MAN-003`: Detección en backend para celdas con el centinela `-1` (`R200_NODATA`).
"""

FICHAS['EST-MAN-003'] = """### EST-MAN-003: Detección de Marcador Sin Datos (-1) en Backend (R200_NODATA)

**Usado en filas de hoja:** `profundidad.OBL.3`, `alfa.OBL.3`, `beta.OBL.3`, `forma.OBL.3`, `rugosidad.OBL.3`, `jrc10.OBL.3`, `abertura.OBL.3`, `weathering.OBL.3`, `espesor.OBL.3`, `relleno1.OBL.3`, `dureza_pared.OBL.3`, `agua.OBL.3`, `geotecnico.OBL.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Campos en `mandatory_est`
- **Tipo de Regla:** Integridad / Presencia de Información Real

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R200_NODATA` | [est_rules.py:62-68](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L62-L68) | Regla atómica en backend | `SIN_INFORMACION` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Audita el uso del marcador `-1` (o representaciones equivalentes `-1.0`, `"-1"`) en campos donde se requiere medición geológica explícita.
- **Condición de Error:** `str(val_raw).strip() in ["-1", "-1.0", "-1,0"]` en cualquier columna obligatoria.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite anomalía con severidad `Severity.SIN_INFORMACION` y mensaje `El campo obligatorio '<key>' no contiene información (-1).` Permite diferenciar celdas no llenadas por omisión (`VACIO`) de aquellas con registro explícito de Sin Datos.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-MAN-002`: Detección de celdas completamente en blanco (`R200_EMPTY`).
"""

FICHAS['EST-NUM-001'] = """### EST-NUM-001: Validación de Profundidad como Número Real Válido en Frontend

**Usado en filas de hoja:** `profundidad.TIP.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Tipo de Dato / Integridad Numérica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_PROFUNDIDAD_NUMERICA` | [qaQcRules.ts:400-411](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L400-L411) | Regla atómica en frontend | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La cota de ubicación física de una discontinuidad a lo largo del sondaje debe ser un número real convertible.
- **Condición de Error:** Valor no en blanco donde `num(row?.profundidad) === null` (texto alfanumérico, NaN).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa B (Frontend QAQC):** Evalúa la celda de profundidad. Si contiene caracteres inválidos, emite error crítico con mensaje `La profundidad no es un número válido.` bloqueando la persistencia.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-001`: Validación de no negatividad de profundidad (`R212`).
"""

FICHAS['EST-RNG-001'] = """### EST-RNG-001: No Negatividad de Profundidad de Estructura en Backend (R212)

**Usado en filas de hoja:** `profundidad.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R212` | [est_rules.py:132-133](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L132-L133) | Regla atómica en backend | `ALERTA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** La cota de medición de una discontinuidad no puede ser un valor negativo a lo largo del sondaje.
- **Condición de Error:** `depth is not None and depth < -0.0001` (tolera flotantes negativos insignificantes).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** En `Estructural_GeometryAndAnglesRule`, emite anomalía de severidad `ALERTA` con mensaje `Profundidad (<depth>m) no puede ser negativa.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-003`: Límite superior de profundidad respecto al fondo del taladro (`R216`).
"""

FICHAS['EST-DUP-001'] = """### EST-DUP-001: Detección de Discontinuidad Idéntica Duplicada en Sondaje (R200_DUP)

**Usado en filas de hoja:** `profundidad.UNI.1`, `tipo_estructura.UNI.1`, `alfa.UNI.1`, `beta.UNI.1`, `taladro.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `tipo_estructura`, `alfa`, `beta`, `taladro`
- **Tipo de Regla:** Unicidad / Consistencia Interna

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R200_DUP` | [est_rules.py:116-128](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L116-L128) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Detecta si en un mismo taladro existe un registro duplicado con idéntica cota, tipo de estructura y ángulos espaciales Alfa y Beta.
- **Tupla de Unicidad:** `(round(depth, 3), tipo_est.upper().strip(), round(alfa, 1), round(beta, 1))`
- **Condición de Activación:** `depth > 0 and tipo_est not in (None, "", "-1") and alfa is not None and beta is not None`

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Mantiene un registro de tuplas observadas por taladro. Si encuentra colisión, emite `ADVERTENCIA` indicando la fila previa donde se registró originalmente.
- **Tests que la Cubren:** [backend/tests/test_duplicates_rules.py:103-134](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py#L103-L134) (valida detección de estructuras 100% idénticas y permite intersecciones con ángulos distintos).

**4. Reglas Relacionadas (No Equivalentes)**
- `LGG-DUP-001`: Duplicidad de corridas en LGG (`R100_DUP_CORRIDA`).
"""

FICHAS['EST-CNT-001'] = """### EST-CNT-001: Contención Espacial en Corrida LGG / Profundidad Huérfana

**Usado en filas de hoja:** `profundidad.CRU.1`, `taladro.CRU.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `de`, `a` de corridas LGG, `taladro`
- **Tipo de Regla:** Cruce Intermódulo / Integridad Topológica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R201` | [est_rules.py:239-240](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L239-L240) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_PROFUNDIDAD_HUERFANA` | [qaQcRules.ts:413-431](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L413-L431) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Toda estructura debe pertenecer físicamente a una corrida de perforación registrada en el logueo geotécnico general (LGG).
- **Condición de Error:** `matching_run is None` donde una corrida coincide si `(depth >= c.de and depth < c.a) or depth == c.a`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** En `Estructural_SpatialContainmentRule`, busca la corrida contenedora con `find_lgg_run_for_structure`. Si no existe, emite `R201`.
- **Capa B (Frontend QAQC):** `STRUCT_PROFUNDIDAD_HUERFANA` ejecuta un `.some()` sobre el arreglo de corridas en memoria. Si no encuentra tramo contenedor, emite `CRITICA` bloqueando el guardado.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-002`: Validación de profundidad respecto al tramo declarado en la propia fila (`R203`).
- `EST-RNG-003`: Estructura que supera la profundidad máxima del sondaje (`R216`).
"""

FICHAS['EST-RUN-001'] = """### EST-RUN-001: Coincidencia Exacta de Límites de Corrida Asociada con LGG

**Usado en filas de hoja:** `corrida.CRU.1`, `de.CRU.1`, `a.CRU.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `de`
- **Columnas Relacionadas:** `a`, `corrida`, `taladro`
- **Tipo de Regla:** Cruce Intermódulo / Coherencia de Intervalos

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R202` | [est_rules.py:244-247](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L244-L247) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_CORRIDA_NO_COINCIDE` | [qaQcRules.ts:433-450](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L433-L450) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Las cotas `de` y `a` asignadas a una estructura deben corresponder exactamente con los límites reales de una corrida existente en LGG.
- **Condición de Error:** No existe corrida `c` en LGG tal que `abs(c.de - est_de) < 0.001` y `abs(c.a - est_a) < 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** `has_exact_lgg_run` verifica existencia del tramo en el taladro con tolerancia de 0.001m.
- **Capa B (Frontend QAQC):** `STRUCT_CORRIDA_NO_COINCIDE` evalúa el tramo con tolerancia flotante. Si no hay correspondencia exacta, emite `CRITICA`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CNT-001`: Contención puntual de la profundidad (`R201`).
"""

FICHAS['EST-RNG-002'] = """### EST-RNG-002: Profundidad de Estructura Dentro del Intervalo de Corrida Declarado [de, a]

**Usado en filas de hoja:** `profundidad.CRU.2`, `de.CRU.2`, `a.CRU.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Consistencia Interna de Fila
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `de`, `a`
- **Tipo de Regla:** Consistencia Local / Rango Acotado

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R203` | [est_rules.py:248-249](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L248-L249) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_PROFUNDIDAD_FUERA_INTERVALO` | [qaQcRules.ts:452-466](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L452-L466) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La cota de la estructura debe ubicarse obligatoriamente dentro del tramo de corrida especificado en la propia fila (`de <= profundidad <= a`).
- **Condición de Error:** `depth < est_de or depth > est_a` (con cotas numéricas informadas).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Detecta desalineación interna en la fila con mensaje `La profundidad se encuentra fuera del tramo de corrida especificado.`
- **Capa B (Frontend QAQC):** Emite error crítico bloqueando el guardado si la profundidad no está contenida en el intervalo de la fila.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CNT-001`: Valida contención contra las corridas reales de LGG (`R201`).
"""

FICHAS['EST-RNG-003'] = """### EST-RNG-003: Profundidad de Estructura no Puede Superar la Cota Máxima de Sondaje LGG (R216)

**Usado en filas de hoja:** `profundidad.CRU.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Cota máxima LGG
- **Tipo de Regla:** Límite Máximo / Consistencia con Taladro

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R216` | [est_rules.py:234-235](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L234-L235) | Regla atómica en backend | `ALERTA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Ninguna estructura geológica puede registrarse a una profundidad que sobrepase el fin del taladro registrado en LGG.
- **Condición de Error:** `lgg_max_for_t > 0 and depth > lgg_max_for_t`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Compara `depth` contra `ctx.max_lgg_by_taladro`. Si excede el fondo, emite `ALERTA`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:89](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L89) (`assert "R216" in codes`).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-004`: Validación análoga sobre la cota final de tramo 'a' (`R216_A`).
"""

FICHAS['EST-RNG-004'] = """### EST-RNG-004: Cota Final de Corrida Declarada 'a' no Puede Superar la Cota Máxima de LGG (R216_A)

**Usado en filas de hoja:** `a.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `a`
- **Columnas Relacionadas:** Cota máxima LGG
- **Tipo de Regla:** Límite Máximo / Consistencia con Taladro

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R216_A` | [est_rules.py:230-231](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L230-L231) | Regla atómica en backend | `ALERTA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** El límite final del tramo de corrida asociado a una estructura no puede exceder el fin del taladro registrado en LGG.
- **Condición de Error:** `est_end = est_a if est_a is not None else depth; est_end > lgg_max_for_t`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Evalúa la cota `a` declarada en estructural. Si supera `max_lgg_by_taladro`, emite `R216_A`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-003`: Validación sobre la cota puntual `profundidad` (`R216`).
"""

FICHAS['EST-ANG-001'] = """### EST-ANG-001: Rango Físico Admisible de Ángulo Alfa [0° a 90° o -1]

**Usado en filas de hoja:** `alfa.LIM.1`, `alfa.LIM.2`, `alfa.LIM.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `alfa`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Dominio Angular

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R204` | [est_rules.py:158-159](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L158-L159) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_ALFA_RANGO` | [qaQcRules.ts:468-480](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L468-L480) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:132-147](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L132-L147) | Clamping silencioso a [0, 90] o -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El ángulo Alfa mide la inclinación de la discontinuidad respecto al eje longitudinal del testigo y debe estar físicamente comprendido entre 0° y 90° (o centinela `-1` para estructuras no orientables).
- **Condición de Error:** `alfa < 0.0 or alfa > 90.0` (cuando `alfa != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `R204` de severidad `ALERTA` con mensaje `El ángulo Alfa es inválido. Debe estar entre 0° y 90° o ser -1.`
- **Capa B (Frontend QAQC):** Regla `STRUCT_ALFA_RANGO` bloquea guardado con `CRITICA`.
- **Capa C (Frontend UI):** Al escribir en la celda, si el valor es `< 0` se fuerza a `0`; si es `> 90` se fuerza a `90`; si es NaN se transforma en `-1`.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-002`: Verificación de que el ángulo Alfa sea número entero (`R205`).
- `EST-ANG-003`: Rango admisible para el ángulo Beta (`R206`).
"""

FICHAS['EST-ANG-002'] = """### EST-ANG-002: Validación de Ángulo Alfa Entero (R205)

**Usado en filas de hoja:** `alfa.TIP.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `alfa`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Tipo de Dato / Sugerencia de Precisión

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R205` | [est_rules.py:160-161](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L160-L161) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Verifica que la medición del ángulo Alfa esté registrada en grados enteros sin fracciones decimales, de acuerdo con la precisión de los goniómetros estándar de logueo.
- **Condición de Error:** `alfa is not None and not float(alfa).is_integer()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite advertencia con mensaje `El ángulo Alfa debería ser un número entero. Datos evaluados -> Alfa: <alfa>°.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-001`: Validación del rango físico [0°, 90°] (`R204`).
"""

FICHAS['EST-ANG-003'] = """### EST-ANG-003: Rango Físico Admisible de Ángulo Beta [0° a 360° o -1]

**Usado en filas de hoja:** `beta.LIM.1`, `beta.LIM.2`, `beta.LIM.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `beta`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Dominio Angular

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R206` | [est_rules.py:164-165](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L164-L165) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_BETA_RANGO` | [qaQcRules.ts:482-494](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L482-L494) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:148-163](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L148-L163) | Clamping silencioso a [0, 360] o -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El ángulo Beta mide la rotación circunferencial de la elipse de la discontinuidad respecto a la línea de orientación inferior del testigo, debiendo estar entre 0° y 360° (o centinela `-1` en testigos sin línea).
- **Condición de Error:** `beta < 0.0 or beta > 360.0` (cuando `beta != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `R206` con mensaje `El ángulo Beta es inválido. Debe estar entre 0° y 360° o ser -1.`
- **Capa B (Frontend QAQC):** Regla `STRUCT_BETA_RANGO` bloquea guardado con `CRITICA`.
- **Capa C (Frontend UI):** Clamping reactivo fuerza el valor a `[0, 360]` o `-1`.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-004`: Validación de ángulo Beta entero (`R207`).
- `EST-ORI-001`: Consistencia con la línea de orientación de la corrida (`R222`).
"""

FICHAS['EST-ANG-004'] = """### EST-ANG-004: Validación de Ángulo Beta Entero (R207)

**Usado en filas de hoja:** `beta.TIP.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `beta`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Tipo de Dato / Sugerencia de Precisión

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R207` | [est_rules.py:166-167](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L166-L167) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Verifica que la medición de ángulo Beta esté registrada en grados enteros sin fracciones decimales.
- **Condición de Error:** `beta is not None and not float(beta).is_integer()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` en reporte de auditoría.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-003`: Rango admisible para el ángulo Beta (`R206`).
"""

FICHAS['EST-ANG-005'] = """### EST-ANG-005: Rango Físico de Ángulo Dip en Formato Tradicional [0° a 90°] (R208)

**Usado en filas de hoja:** `dip.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` (Tradicional)
- **Columna Principal:** `dip`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Dominio Angular Tradicional

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R208` | [est_rules.py:148-150](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L148-L150) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Tradicional) |

**2. Definición Global y Condiciones**
- **Descripción:** En plantillas tradicionales donde se ingresa directamente el buzamiento real de la discontinuidad, éste debe estar entre 0° (horizontal) y 90° (vertical).
- **Condición de Error:** `not ctx.is_2026 and dip is not None and (dip < 0.0 or dip > 90.0)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` si el valor excede el cuadrante de buzamiento.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-006`: Rango admisible de Azimut (`R209`).
"""

FICHAS['EST-ANG-006'] = """### EST-ANG-006: Rango Físico de Ángulo Azimut en Formato Tradicional [0° a 360°] (R209)

**Usado en filas de hoja:** `azimuth.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` (Tradicional)
- **Columna Principal:** `azimuth`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Dominio Angular Tradicional

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R209` | [est_rules.py:152-154](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L152-L154) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Tradicional) |

**2. Definición Global y Condiciones**
- **Descripción:** En plantillas tradicionales, la dirección de buzamiento o azimut de la discontinuidad debe encontrarse en el círculo acimutal completo (0° a 360°).
- **Condición de Error:** `not ctx.is_2026 and azimuth is not None and (azimuth < 0.0 or azimuth > 360.0)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `El ángulo Azimut es inválido. Debe estar entre 0° y 360°.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-005`: Rango admisible de Dip (`R208`).
"""

FICHAS['EST-ORI-001'] = """### EST-ORI-001: Incompatibilidad de Estructura Orientada en Corrida No Orientada Línea 'N' (R222)

**Usado en filas de hoja:** `beta.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con Corrida LGG
- **Columna Principal:** `beta`
- **Columnas Relacionadas:** `linea_orientacion` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Operacional

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R222` | [est_rules.py:330-331](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L330-L331) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | Dormida (solo Formato 2026) |

**2. Definición Global y Condiciones**
- **Descripción:** Si una corrida de perforación está catalogada con línea de orientación 'N' (no orientada / sin marca física de fondo), no es físicamente posible medir un ángulo Beta válido (`Beta >= 0`).
- **Condición de Error:** `ctx.is_2026 and lgg_ori == "N" and beta is not None and beta >= 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** En `Estructural_CrossCheckWithLGGRule`, detecta la incongruencia y emite `ADVERTENCIA` con mensaje `Registro de estructura orientada (Beta=<beta>°) en corrida con línea de orientación 'N' (no orientada).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `LGG-ORI-001`: Validación de la línea de orientación en LGG.
"""

FICHAS['EST-JRC-001'] = """### EST-JRC-001: Límite Superior de Coeficiente de Rugosidad JRC10 (<= 20)

**Usado en filas de hoja:** `jrc10.LIM.1`, `jrc10.LIM.2`, `jrc10.LIM.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `jrc10`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Geomecánico

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R210` | [est_rules.py:171-172](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L171-L172) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_JRC10_RANGO` | [qaQcRules.ts:496-508](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L496-L508) | MISMA CONDICIÓN (incluye límite inf) | `CRITICA` · Bloquea guardado | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:164-174](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L164-L174) | Clamping silencioso a [0, 20] | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La escala de rugosidad de Barton para perfiles de 10 cm (JRC10) tiene un valor máximo teórico de 20 (juntas extremadamente rugosas y onduladas). Valores mayores carecen de validez física.
- **Condición de Error:** `jrc10 > 20`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `R210` con severidad `ALERTA`.
- **Capa B (Frontend QAQC):** `STRUCT_JRC10_RANGO` valida que `jrc10 >= 0 && jrc10 <= 20` o `-1`. Si excede, bloquea el guardado con `CRITICA`.
- **Capa C (Frontend UI):** Si el usuario ingresa un número mayor a 20, se clampa silenciosamente a 20.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-002`: No negatividad del coeficiente JRC10 (`R211`).
- `EST-JRC-003`: Consistencia geológica entre JRC10 y la Forma de junta (`STRUCT_FORMA_JRC10`).
"""

FICHAS['EST-JRC-002'] = """### EST-JRC-002: No Negatividad de Coeficiente de Rugosidad JRC10 (>= 0 o -1) (R211)

**Usado en filas de hoja:** `jrc10.LIM.4`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `jrc10`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R211` | [est_rules.py:173-174](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L173-L174) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El coeficiente JRC10 no puede ser un número negativo (excepto el centinela `-1` que denota Sin Datos).
- **Condición de Error:** `jrc10 is not None and jrc10 < 0` (cuando `jrc10 != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `El valor de JRC10 no puede ser negativo. Datos evaluados -> JRC10: <jrc10>.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-001`: Límite superior máximo `<= 20` (`R210`).
"""

FICHAS['EST-JRC-003'] = """### EST-JRC-003: Consistencia Geológica entre Perfil de Forma y Coeficiente JRC10

**Usado en filas de hoja:** `forma.CRU.1`, `jrc10.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView`
- **Columna Principal:** `forma`
- **Columnas Relacionadas:** `jrc10`
- **Tipo de Regla:** Consistencia Geológica / Correlación Empírica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_FORMA_JRC10` | [qaQcRules.ts:575-590](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L575-L590) | Regla atómica en frontend | `ADVERTENCIA` · Permite guardar | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Valida la concordancia entre la macro-forma geométrica de la discontinuidad y el coeficiente de rugosidad de pequeña escala (JRC10) según la tabla empírica de correlación geotécnica.
- **Valores Permitidos (`FORMA_JRC_VALUES`):**
  - Forma 1: `[6]`
  - Forma 2: `[5, 6]`
  - Forma 3: `[4, 5]`
  - Forma 4: `[3, 4]`
  - Forma 5: `[2, 3]`
  - Forma 6: `[2, 7]`
  - Forma 7: `[1, 2]`
  - Forma 8: `[1]`
  - Forma 9: `[1]`
- **Condición de Error:** `forma` y `jrc10` informados donde `!FORMA_JRC_VALUES[String(forma)].includes(jrc10)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa B (Frontend QAQC):** Emite `ADVERTENCIA` indicando: `Inconsistencia Forma vs JRC10 (Forma <forma> con JRC10 <jrc10>). Valores permitidos: <lista>.` No bloquea el guardado.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CAT-002`: Validación del catálogo de Forma (`R210_FORMA`).
- `EST-JRC-001`: Límite numérico general de JRC10 (`R210`).
"""

FICHAS['EST-CAT-001'] = """### EST-CAT-001: Catálogo Oficial de Tipos de Estructura Geológica

**Usado en filas de hoja:** `tipo_estructura.DOM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` y Vista `StructuralView`
- **Columna Principal:** `tipo_estructura`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Dominio / Pertenencia a Catálogo

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `VALID_STRUCTURES` | [common.py:14](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/common.py#L14) | Catálogo canónico backend | `ALERTA` · Rechaza fuera de catálogo | Activa |
| **C (Frontend UI/Implícita)** | Selector de Grilla | `tipo_estructura` options | [structuralColumns.tsx:259](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/structuralColumns.tsx#L259) | Selector cerrado de opciones | Silencioso · Restricción de entrada | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La estructura debe corresponder a una de las categorías geológicas admitidas en la base de datos corporativa.
- **Valores Permitidos:** `{"JN", "F", "RF", "F-10", "SZ", "BED", "VN", "CON", "SE", "F+10", "-1"}`.
- **Condición de Error:** Valor no nulo ni vacío que no pertenezca a la lista canónica (mayúsculas normalizadas).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Utiliza `get_canonical_value` contra `VALID_STRUCTURES`.
- **Capa C (Frontend UI):** Despliega menú desplegable con opciones predeterminadas.
- **Tests que la Cubren:** [backend/tests/test_duplicates_rules.py:103-134](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py#L103-L134).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-001`: Estructuras que actúan como excepción a la relación espesor/abertura (`STRUCT_EXCEPTIONS`).
"""

FICHAS['EST-CAT-002'] = """### EST-CAT-002: Catálogo Oficial y Clamping de Forma de Junta (1 a 6 / 1 a 9)

**Usado en filas de hoja:** `forma.DOM.1`, `forma.DOM.2`, `forma.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` y Vista `StructuralView`
- **Columna Principal:** `forma`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Dominio / Pertenencia a Catálogo

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R210_FORMA` | [est_rules.py:177-180](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L177-L180) | Valida rango 1..6 o -1 | `ALERTA` · Reporte auditoría | Activa |
| **C (Frontend UI/Implícita)** | Selector de Grilla | `FORMA_LABELS` | [structuralColumns.tsx:52-63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/structuralColumns.tsx#L52-L63) | Opciones 1 a 9 | Silencioso · Restricción de entrada | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:187-195](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L187-L195) | Clamping a mínimo -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La forma morfológica de la junta debe corresponder a un código numérico estándar.
- **Discrepancia entre Capas:**
  - Backend (`VALID_FORMA` en `common.py:15`): Permite solo códigos `1` a `6` y `-1`.
  - Frontend (`FORMA_LABELS`): Permite códigos `1` a `9` y `-1`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Si `raw_forma` no está en `VALID_FORMA`, emite `R210_FORMA` de severidad `ALERTA` con mensaje `Forma de junta no válida. Permitidos: Plano (1) a Irregular (6).`
- **Capa C (Frontend UI):** Permite elegir del 1 al 9. Si el valor es `< -1`, lo ajusta a `-1`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-003`: Correlación entre la Forma y el valor JRC10 (`STRUCT_FORMA_JRC10`).
"""

FICHAS['EST-CAT-003'] = """### EST-CAT-003: Clamping y Validación de Rugosidad de Junta (0 a 9 o -1)

**Usado en filas de hoja:** `rugosidad.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView`
- **Columna Principal:** `rugosidad`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Clamping Reactivo

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:175-185](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L175-L185) | Clamping reactivo a [0, 9] o -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La rugosidad se codifica en una escala entera de 0 a 9 (o `-1` para sin dato).
- **Comportamiento Reactivo:** Si el valor ingresado es `< 0` y `!= -1`, se fuerza a `0`; si es `> 9`, se fuerza a `9`; si es NaN, se transforma en `-1`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa C (Frontend UI):** `useStructuralState.ts:175-185` ejecuta `parseInt(value, 10)` y aplica los límites superior e inferior de forma automática sin notificación visual al usuario.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-001`: Escala JRC10 de rugosidad cuantitativa (`R210`).
"""

FICHAS['EST-CAT-004'] = """### EST-CAT-004: Catálogo de Resistencia ISRM en Dureza de Pared de Estructura (R223)

**Usado en filas de hoja:** `dureza_pared.DOM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `dureza_pared`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Dominio / Clasificación Geomecánica Oficial

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R223` | [est_rules.py:336-337](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L336-L337) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La dureza de la pared de la junta debe expresarse obligatoriamente en la escala de resistencia a la compresión simple de la ISRM.
- **Valores Permitidos (`VALID_STRENGTHS`):** `{"R0", "R1", "R2", "R3", "R4", "R5", "R6", "-1"}`.
- **Condición de Error:** `raw_dureza is not None and not dureza_can`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Evalúa con `get_canonical_value`. Si el código no coincide con R0-R6, emite `ALERTA` con mensaje `Código de Resistencia ISRM no válido. Permitidos: R0, R1, R2, R3, R4, R5, R6, -1.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CRO-002`: Cruce de dureza de pared con resistencia matriz de corrida (`R214`).
"""

FICHAS['EST-CAT-005'] = """### EST-CAT-005: Catálogo Oficial de Minerales de Relleno de Discontinuidad

**Usado en filas de hoja:** `relleno1.DOM.1`, `relleno2.DOM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `relleno1`
- **Columnas Relacionadas:** `relleno2`
- **Tipo de Regla:** Dominio / Pertenencia a Catálogo Mineralógico

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `VALID_RELLENO` | [common.py:12](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/common.py#L12) | Catálogo canónico backend | `ALERTA` · Validación mineralógica | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Los rellenos deben seleccionarse de la lista oficial de abreviaturas mineralógicas reconocidas por el proyecto geológico.
- **Valores Permitidos:** `VALID_RELLENO` incluye minerales comunes (`ca`, `cl`, `gy`, `QZ`, `PY`, etc.) y brechas/fallas (`FBX`, `GOU`, `PAT`, etc.).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Sanitiza y normaliza a mayúsculas/minúsculas canónicas.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-002`: Coherencia entre espesor y relleno limpio/CWF (`R212_RELL`).
- `EST-REL-003`: Tipo de relleno con abertura cero (`R213_RELL`).
"""

FICHAS['EST-RNG-005'] = """### EST-RNG-005: No Negatividad de Abertura de Junta (R213)

**Usado en filas de hoja:** `abertura.LIM.1`, `abertura.LIM.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` y Vista `StructuralView`
- **Columna Principal:** `abertura`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R213` | [est_rules.py:135-136](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L135-L136) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:187-195](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L187-L195) | Clamping a mínimo -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La abertura entre paredes de una discontinuidad no puede ser negativa. El valor `0.0 mm` es físicamente válido para juntas selladas o cerradas.
- **Condición de Error:** `abertura is not None and abertura < -0.0001` (cuando `abertura != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `La abertura (<abertura>mm) no puede ser negativa.`
- **Capa C (Frontend UI):** Si el valor ingresado es `< -1`, lo clampa automáticamente a `-1`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-006`: No negatividad del espesor de relleno (`R214`).
- `EST-REL-001`: Relación entre espesor y abertura (`R211_ESP`).
"""

FICHAS['EST-RNG-006'] = """### EST-RNG-006: No Negatividad de Espesor de Relleno (R214 Geometría)

**Usado en filas de hoja:** `espesor.LIM.1`, `espesor.LIM.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` y Vista `StructuralView`
- **Columna Principal:** `espesor`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R214` (L138) | [est_rules.py:138-139](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L138-L139) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:187-195](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L187-L195) | Clamping a mínimo -1 | Silencioso · Autocorrección | Activa |

> [!NOTE] Decisiones acopladas
> Esta ficha comparte el código `R214` en backend con la ficha `EST-CRO-002` (incompatibilidad de dureza de pared vs resistencia LGG en [est_rules.py:344](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L344)). En el código actual, ambas se emiten con el mismo identificador. Si se decide modificar el código o severidad en backend, afectará a ambas reglas salvo que se refactorice el motor. (mismo código en backend (R214), condición distinta)

**2. Definición Global y Condiciones**
- **Descripción:** La potencia o espesor del relleno mineralógico dentro de la junta debe ser mayor o igual a cero milímetros.
- **Condición de Error:** `espesor is not None and espesor < -0.0001` (cuando `espesor != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `El espesor de relleno (<espesor>mm) no puede ser negativo.`
- **Capa C (Frontend UI):** Si el valor es menor a `-1`, se clampa a `-1`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CRO-002`: Validación de dureza de pared vs resistencia de corrida que comparte el código `R214`.
"""

FICHAS['EST-REL-001'] = """### EST-REL-001: Espesor de Relleno Menor o Igual a Abertura con Excepciones (R211_ESP)

**Usado en filas de hoja:** `espesor.CRU.1`, `abertura.CRU.1`, `tipo_estructura.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `espesor`
- **Columnas Relacionadas:** `abertura`, `tipo_estructura`
- **Tipo de Regla:** Consistencia Física / Cruce Intrafilar

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R211_ESP` | [est_rules.py:183-185](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L183-L185) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_ESPESOR_SUPERA_ABERTURA` | [qaQcRules.ts:510-525](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L510-L525) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** En juntas típicas (diaclasas), el espesor del relleno no puede ser mayor que la separación entre las paredes de la roca (`espesor <= abertura`). Se exceptúan estructuras tectónicas mayores o brechadas: Fallas (`F`), Zonas de Cizalla (`SZ`), Vetas (`VN`), Estratificación (`BED`), `RF` y `F+10`.
- **Condición de Error:** `espesor > abertura` y `tipo_estructura not in {'F', 'RF', 'VN', 'SZ', 'F+10', 'BED'}`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje detallando espesor, abertura y tipo de estructura.
- **Capa B (Frontend QAQC):** `STRUCT_ESPESOR_SUPERA_ABERTURA` evalúa las mismas excepciones (`STRUCT_EXCEPTIONS`) y bloquea guardado con `CRITICA`.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-002`: Espesor con tipo de relleno limpio (`R212_RELL`).
- `EST-REL-003`: Tipo de relleno con abertura cero (`R213_RELL`).
"""

FICHAS['EST-REL-002'] = """### EST-REL-002: Alerta de Espesor Declarado con Tipo de Relleno Limpio o CWF (R212_RELL)

**Usado en filas de hoja:** `espesor.CRU.2`, `relleno1.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `relleno1`
- **Columnas Relacionadas:** `espesor`
- **Tipo de Regla:** Consistencia Geológica / Cruce Intrafilar

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R212_RELL` | [est_rules.py:187-188](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L187-L188) | MISMA CONDICIÓN | `ADVERTENCIA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_ESPESOR_RELLENO_LIMPIO` | [qaQcRules.ts:527-541](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L527-L541) | MISMA CONDICIÓN | `ADVERTENCIA` · Notifica en interfaz | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Si se reporta un espesor de relleno medible (`espesor > 0`), no tiene sentido geológico clasificar el tipo de relleno como limpio (`LIM`), sin relleno o completamente meteorizado sin matriz (`CWF`).
- **Condición de Error:** `espesor > 0 and (not relleno1 or relleno1 in ['-1', 'cwf', 'lim', 'limpio'])`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` indicando la incoherencia física.
- **Capa B (Frontend QAQC):** `STRUCT_ESPESOR_RELLENO_LIMPIO` alerta al geólogo en la grilla sin bloquear el guardado.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-004`: Tipo de relleno reportado pero espesor en cero (`STRUCT_RELLENO_SIN_ESPESOR`).
"""

FICHAS['EST-REL-003'] = """### EST-REL-003: Alerta de Tipo de Relleno Definido con Abertura Cero (R213_RELL)

**Usado en filas de hoja:** `relleno1.CRU.2`, `abertura.CRU.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `relleno1`
- **Columnas Relacionadas:** `abertura`
- **Tipo de Regla:** Consistencia Física / Cruce Intrafilar

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R213_RELL` | [est_rules.py:189-190](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L189-L190) | MISMA CONDICIÓN | `ADVERTENCIA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_RELLENO_SIN_ABERTURA` | [qaQcRules.ts:543-557](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L543-L557) | MISMA CONDICIÓN | `ADVERTENCIA` · Notifica en interfaz | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Si la junta está físicamente cerrada (abertura de 0 mm), resulta contradictorio declarar un material mineral de relleno sustancial.
- **Condición de Error:** `relleno1 and relleno1 not in ['-1', 'cwf', 'lim'] and abertura <= 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` en reporte de auditoría.
- **Capa B (Frontend QAQC):** `STRUCT_RELLENO_SIN_ABERTURA` muestra alerta informativa sin impedir la persistencia.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-004`: Tipo de relleno con espesor cero (`STRUCT_RELLENO_SIN_ESPESOR`).
"""

FICHAS['EST-REL-004'] = """### EST-REL-004: Alerta de Tipo de Relleno Definido con Espesor Cero

**Usado en filas de hoja:** `relleno1.CRU.3`, `espesor.CRU.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView`
- **Columna Principal:** `relleno1`
- **Columnas Relacionadas:** `espesor`
- **Tipo de Regla:** Consistencia Física / Cruce Intrafilar

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_RELLENO_SIN_ESPESOR` | [qaQcRules.ts:559-573](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L559-L573) | Regla atómica en frontend | `ADVERTENCIA` · Notifica en interfaz | **Solo Frontend (falta regla en Backend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Si se describe un tipo de relleno mineral en la discontinuidad, se espera que posea un espesor medible (`espesor > 0 mm`), salvo pátinas o tinciones milimétricas.
- **Condición de Error:** `relleno1 and relleno1 not in ['-1', 'cwf', 'lim'] and espesor === 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa B (Frontend QAQC):** Emite `ADVERTENCIA` con mensaje `Se definió tipo de relleno pero el espesor es 0 mm.`
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-003`: Tipo de relleno con abertura cero (`STRUCT_RELLENO_SIN_ABERTURA`).
"""

FICHAS['EST-CRO-001'] = """### EST-CRO-001: Compatibilidad Litológica entre Discontinuidad y Corrida LGG (R215)

**Usado en filas de hoja:** `lito1.CRU.1`, `lito2.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `lito1`
- **Columnas Relacionadas:** `lito1`, `lito2`, `lito3` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Geológica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R215` | [est_rules.py:312-325](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L312-L325) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La litología asignada a una junta debe ser compatible con la unidad litológica mapeada en la corrida contenedora de LGG.
- **Condición de Error:**
  - Formato 2026: `est_l1 not in litos_lgg` (donde `litos_lgg` es el conjunto de `lito1`, `lito2`, `lito3` de la corrida en LGG).
  - Formato Tradicional: `est_l1 != lgg_l1` o desalineación entre litologías secundarias.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` con mensaje `Litología de junta '<lito>' no coincide con las litologías registradas en LGG para la corrida (<litos_lgg>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-007`: Validación de no negatividad de campaña (`R215_CAMP`).
"""

FICHAS['EST-CRO-002'] = """### EST-CRO-002: Incompatibilidad Geológica: Dureza de Pared Supera Resistencia de Corrida LGG (R214 Cruce)

**Usado en filas de hoja:** `dureza_pared.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `dureza_pared`
- **Columnas Relacionadas:** `resistencia` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Geomecánica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R214` (L344) | [est_rules.py:342-344](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L342-L344) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

> [!NOTE] Decisiones acopladas
> Esta ficha comparte el código `R214` en backend con la ficha `EST-RNG-006` (espesor de relleno no negativo en [est_rules.py:139](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L139)). En el código actual, ambas se emiten con el mismo identificador. Si se decide modificar el código o severidad en backend, afectará a ambas reglas salvo que se refactorice el motor. (mismo código en backend (R214), condición distinta)

**2. Definición Global y Condiciones**
- **Descripción:** Por principio geomecánico general, la alteración en las paredes de una discontinuidad suele debilitar la roca; por tanto, una pared de junta con resistencia ISRM superior a la resistencia estimada de la roca matriz de la corrida indica una posible inconsistencia.
- **Condición de Error:** `r_levels[dureza_pared] > r_levels[res_matriz]` (escala de 0 para R0 a 6 para R6).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` con mensaje `Incompatibilidad geológica (Dureza de pared de junta supera la resistencia maxima estimada de la corrida).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-006`: Validación de no negatividad de espesor de relleno que comparte el código `R214`.
"""

FICHAS['EST-AVN-001'] = """### EST-AVN-001: Positividad de Avance de Corrida en Estructural (R218)

**Usado en filas de hoja:** `corrida_avance.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` (2026)
- **Columna Principal:** `corrida_avance`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R218` | [est_rules.py:293-294](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L293-L294) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Formato 2026) |

**2. Definición Global y Condiciones**
- **Descripción:** En plantillas 2026 que incluyen la columna auxiliar de avance perforado, la longitud debe ser estrictamente positiva.
- **Condición de Error:** `ctx.is_2026 and av_val <= 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Longitud de corrida perforada debe ser positiva. Datos evaluados -> Avance: <av_val>m.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-AVN-002`: Límite máximo crítico de 1.6m (`R219`).
"""

FICHAS['EST-AVN-002'] = """### EST-AVN-002: Límite Máximo Crítico de Avance de Corrida <= 1.6m (R219)

**Usado en filas de hoja:** `corrida_avance.LIM.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` (2026)
- **Columna Principal:** `corrida_avance`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Crítico Operacional

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R219` | [est_rules.py:295-296](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L295-L296) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Formato 2026) |

**2. Definición Global y Condiciones**
- **Descripción:** El avance perforado de una maniobra estándar de perforación no puede exceder la longitud útil del tubo sacatestigos (1.60 m para barriles convencionales de 5 pies).
- **Condición de Error:** `ctx.is_2026 and round(av_val, 2) > 1.6`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Longitud de corrida perforada excede el límite crítico de 1.6m.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `LGG-LIM-004`: Límite análogo de perforación en LGG (`R124`).
"""

FICHAS['EST-AVN-003'] = """### EST-AVN-003: Discrepancia de Avance de Corrida: Estructural vs LGG (R220)

**Usado en filas de hoja:** `corrida_avance.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG (2026)
- **Columna Principal:** `corrida_avance`
- **Columnas Relacionadas:** `perf` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia de Métricas

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R220` | [est_rules.py:297-300](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L297-L300) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Formato 2026) |

**2. Definición Global y Condiciones**
- **Descripción:** Verifica que la longitud de corrida reportada en estructural coincida con la longitud calculada de avance (`a - de`) en LGG dentro de una tolerancia de 2 cm.
- **Condición de Error:** `abs(av_val - lgg_perf) > 0.02`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` reportando el avance en Estructural versus el avance registrado en LGG.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RUN-001`: Coincidencia de los límites exactos de cota `de` y `a` (`R202`).
"""

FICHAS['EST-RNG-007'] = """### EST-RNG-007: No Negatividad del Año de Campaña (R215_CAMP)

**Usado en filas de hoja:** `campana.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `campana`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Integridad de Metadatos

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R215_CAMP` | [est_rules.py:141-143](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L141-L143) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El año de campaña de perforación asociado a la estructura debe ser un número entero positivo (ej. 2022, 2023).
- **Condición de Error:** `camp_num is not None and camp_num < -0.0001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `El año de campaña (<camp_num>) no puede ser negativo.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `COL-MAN-001`: Obligatoriedad del año de campaña en cabecera Collar.
"""

FICHAS['EST-TRN-001'] = """### EST-TRN-001: Autocompletado Reactivo de Corrida, Cotas y Litología al Ingresar Profundidad

**Usado en filas de hoja:** `profundidad.TRN.1`, `corrida.TRN.1`, `de.TRN.1`, `a.TRN.1`, `lito1.TRN.1`, `dureza_pared.TRN.1`, `corrida.TIP.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Grilla `StructuralView`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `corrida`, `de`, `a`, `lito1`, `dureza_pared`
- **Tipo de Regla:** Transformación / Mecanismo Implícito UI

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI/Implícita)** | Hook de Estado | `handleCellChange: profundidad` | [useStructuralState.ts:98-128](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L98-L128) | Autocompletado reactivo de fila | Silencioso · Autocompletado reactivo en UI | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Al ingresar o modificar la cota de profundidad de una estructura en la grilla web, el sistema busca automáticamente la corrida de LGG que contiene dicha profundidad (`depth >= c.de && depth < c.a || depth === c.a`). Si la encuentra, autocompleta de inmediato:
  - `de` y `a` de la corrida
  - `corrida` (número correlativo)
  - `litologia` y `lito1` (tomados de la corrida)
  - `dureza_pared` (normalizada a partir de la resistencia de la corrida)
- Si no hay match, asigna valores predeterminados seguros (`de: 0.0`, `a: 0.0`, `corrida: 0`, `litologia: ''`, `dureza_pared: '-1'`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa C (Frontend UI):** Se ejecuta reactivamente en cada cambio de celda en la grilla de discontinuidades, ahorrando tiempo de digitación al logueador.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-TRN-002`: Inicialización de nueva fila y clonación de estructuras.
"""

FICHAS['EST-TRN-002'] = """### EST-TRN-002: Inicialización Reactiva de Nueva Fila y Clonación

**Usado en filas de hoja:** `profundidad.TRN.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Grilla `StructuralView`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Todos los parámetros de discontinuidad
- **Tipo de Regla:** Transformación / Ciclo de Vida de Grilla UI

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI/Implícita)** | Hook de Estado | `addDiscontinuidadRow` / `insertDiscontinuidadRow` | [useStructuralState.ts:205-247](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L205-L247) | Inicialización con placeholders -1 | Silencioso · Gestión de estado UI | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Al agregar una nueva fila en la grilla de estructuras, el sistema inicializa todos los campos cualitativos y cuantitativos con el centinela `"-1"` o `-1` (Sin Datos), toma la profundidad de la última fila ingresada y busca reactivamente la corrida asociada.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa C (Frontend UI):** Configura `newRow` asegurando que la fila no quede en blanco sino explícitamente marcada como vacante hasta que el usuario digite los atributos geológicos.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-TRN-001`: Autocompletado de corrida al escribir profundidad.
"""

FICHAS['GEN-BD-003'] = """### GEN-BD-003: Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoEstructural`)

**Usado en filas de hoja:** `de.OBL.1`, `de.TIP.1`, `a.OBL.1`, `a.TIP.1`, `profundidad.TIP.1`, `alfa.TIP.1`, `beta.TIP.1`, `dip.OBL.2`, `dip.TIP.1`, `azimuth.OBL.2`, `azimuth.TIP.1`, `tipo_estructura.OBL.2`, `tipo_estructura.TIP.1`, `forma.TIP.1`, `rugosidad.TIP.1`, `jrc10.TIP.1`, `abertura.TIP.1`, `weathering.TIP.1`, `espesor.TIP.1`, `relleno1.TIP.1`, `relleno2.OBL.2`, `relleno2.TIP.1`, `lito1.OBL.2`, `lito1.TIP.1`, `lito2.OBL.2`, `lito2.TIP.1`, `lito3.OBL.2`, `lito3.TIP.1`, `dureza_pared.TIP.1`, `agua.TIP.1`, `geotecnico.TIP.1`, `comentario.OBL.2`, `comentario.TIP.1`, `campana.OBL.1`, `campana.TIP.1`, `taladro.OBL.1`, `taladro.TIP.1`

**Estado:** derivada del diccionario de columnas y esquema físico en [models.py:153-183](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L153-L183).

| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Base de Datos (SQL Server) | `dbo.LogueoEstructural` | [models.py:153-183](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L153-L183) | Esquema físico y restricciones relacionales | Bloqueante · Rollback SQL | Activa |

*Tabla de Definición de Columnas Físicas en BD:*
| Columna en Logueo | Columna en BD | Tipo y Tamaño SQL | Nulable | Línea en models.py |
| :--- | :--- | :--- | :--- | :--- |
| `taladro` | `SondajeID` | Entero FK `INT` | No | 157 |
| `de` | `IntervaloDe` | Decimal `NUMERIC(10,2)` | No | 158 |
| `a` | `IntervaloA` | Decimal `NUMERIC(10,2)` | No | 159 |
| `profundidad` | `Profundidad` | Decimal `NUMERIC(10,2)` | Sí | 160 |
| `lito1` | `Litologia1ID` | Entero FK `INT` | Sí | 161 |
| `lito2` | `Litologia2ID` | Entero FK `INT` | Sí | 162 |
| `lito3` | `Litologia3ID` | Entero FK `INT` | Sí | 163 |
| `tipo_estructura` | `TipoEstructuraID` | Entero FK `INT` | Sí | 164 |
| `alfa` | `Alpha` | Decimal `NUMERIC(6,2)` | Sí | 165 |
| `beta` | `Beta` | Decimal `NUMERIC(6,2)` | Sí | 166 |
| `dip` | `Dip` | Decimal `NUMERIC(6,2)` | Sí | 167 |
| `azimuth` | `Azimuth` | Decimal `NUMERIC(6,2)` | Sí | 168 |
| `forma` | `Forma` | Texto `VARCHAR(50)` | Sí | 169 |
| `rugosidad` | `Rugosidad` | Texto `VARCHAR(50)` | Sí | 170 |
| `jrc10` | `JRC10` | Decimal `NUMERIC(5,2)` | Sí | 171 |
| `abertura` | `Abertura` | Decimal `NUMERIC(10,2)` | Sí | 172 |
| `weathering` | `GradoIntemperismo` | Texto `VARCHAR(50)` | Sí | 173 |
| `espesor` | `EspesorRelleno` | Decimal `NUMERIC(10,2)` | Sí | 174 |
| `relleno1` | `TipoRelleno1` | Texto `VARCHAR(100)` | Sí | 175 |
| `relleno2` | `TipoRelleno2` | Texto `VARCHAR(100)` | Sí | 176 |
| `dureza_pared` | `DurezaParedEstructura` | Texto `VARCHAR(100)` | Sí | 177 |
| `agua` | `PresenciaAgua` | Texto `VARCHAR(50)` | Sí | 178 |
| `geotecnico` | `GeotecnicoID` | Entero FK `INT` | Sí | 179 |
| `comentario` | `IntervaloComentario` | Texto `VARCHAR(MAX)` | Sí | 180 |
| `campana` | `CampañaID` | Entero FK `INT` | No | 181 |
| `fecha_registro` | `FechaRegistro` | `DATETIME` | No | 182 |

**Hechos Verificados:**
- En la base de datos SQL Server, solo `SondajeID`, `IntervaloDe`, `IntervaloA`, `CampañaID` y `FechaRegistro` son `NOT NULL`.
- Los campos geológicos esenciales (`Profundidad`, `Alpha`, `Beta`, etc.) son nulables a nivel físico de base de datos; su obligatoriedad es controlada por el motor de reglas QAQC del frontend y las validaciones de backend antes de emitir los comandos SQL de inserción.
"""
