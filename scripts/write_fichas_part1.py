# scripts/write_fichas_part1.py
# -*- coding: utf-8 -*-
"""
Appends atomic fichas 1 to 20 to data_03_fichas.py.
"""
import os

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "data_03_fichas.py"))

fichas = {}

fichas["EST-MAN-001"] = """### EST-MAN-001: Obligatoriedad de Parámetros de Discontinuidad en Frontend (14 Campos)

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

fichas["EST-MAN-002"] = """### EST-MAN-002: Detección de Campo Obligatorio Vacío en Backend (R200_EMPTY)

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

fichas["EST-MAN-003"] = """### EST-MAN-003: Detección de Marcador Sin Datos (-1) en Backend (R200_NODATA)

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

fichas["EST-NUM-001"] = """### EST-NUM-001: Validación de Profundidad como Número Real Válido en Frontend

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

fichas["EST-RNG-001"] = """### EST-RNG-001: No Negatividad de Profundidad de Estructura en Backend (R212)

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

fichas["EST-DUP-001"] = """### EST-DUP-001: Detección de Discontinuidad Idéntica Duplicada en Sondaje (R200_DUP)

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

fichas["EST-CNT-001"] = """### EST-CNT-001: Contención Espacial en Corrida LGG / Profundidad Huérfana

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

fichas["EST-RUN-001"] = """### EST-RUN-001: Coincidencia Exacta de Límites de Corrida Asociada con LGG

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

fichas["EST-RNG-002"] = """### EST-RNG-002: Profundidad de Estructura Dentro del Intervalo de Corrida Declarado [de, a]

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

fichas["EST-RNG-003"] = """### EST-RNG-003: Profundidad de Estructura no Puede Superar la Cota Máxima de Sondaje LGG (R216)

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

fichas["EST-RNG-004"] = """### EST-RNG-004: Cota Final de Corrida Declarada 'a' no Puede Superar la Cota Máxima de LGG (R216_A)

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

fichas["EST-ANG-001"] = """### EST-ANG-001: Rango Físico Admisible de Ángulo Alfa [0° a 90° o -1]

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

fichas["EST-ANG-002"] = """### EST-ANG-002: Validación de Ángulo Alfa Entero (R205)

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

fichas["EST-ANG-003"] = """### EST-ANG-003: Rango Físico Admisible de Ángulo Beta [0° a 360° o -1]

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

fichas["EST-ANG-004"] = """### EST-ANG-004: Validación de Ángulo Beta Entero (R207)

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

fichas["EST-ANG-005"] = """### EST-ANG-005: Rango Físico de Ángulo Dip en Formato Tradicional [0° a 90°] (R208)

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

fichas["EST-ANG-006"] = """### EST-ANG-006: Rango Físico de Ángulo Azimut en Formato Tradicional [0° a 360°] (R209)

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

fichas["EST-ORI-001"] = """### EST-ORI-001: Incompatibilidad de Estructura Orientada en Corrida No Orientada Línea 'N' (R222)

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

fichas["EST-JRC-001"] = """### EST-JRC-001: Límite Superior de Coeficiente de Rugosidad JRC10 (<= 20)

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

fichas["EST-JRC-002"] = """### EST-JRC-002: No Negatividad de Coeficiente de Rugosidad JRC10 (>= 0 o -1) (R211)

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

with open(OUT, "a", encoding="utf-8") as f:
    for fid, text in fichas.items():
        f.write(f"\nFICHAS['{fid}'] = \"\"\"{text}\"\"\"\n")

print(f"Appended {len(fichas)} fichas (Part 1).")

