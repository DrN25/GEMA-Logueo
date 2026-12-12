# scripts/write_fichas_part2.py
# -*- coding: utf-8 -*-
"""
Appends atomic fichas 21 to 41 to data_03_fichas.py.
"""
import os

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "data_03_fichas.py"))

fichas = {}

fichas["EST-JRC-003"] = """### EST-JRC-003: Consistencia Geológica entre Perfil de Forma y Coeficiente JRC10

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

fichas["EST-CAT-001"] = """### EST-CAT-001: Catálogo Oficial de Tipos de Estructura Geológica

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

fichas["EST-CAT-002"] = """### EST-CAT-002: Catálogo Oficial y Clamping de Forma de Junta (1 a 6 / 1 a 9)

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

fichas["EST-CAT-003"] = """### EST-CAT-003: Clamping y Validación de Rugosidad de Junta (0 a 9 o -1)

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

fichas["EST-CAT-004"] = """### EST-CAT-004: Catálogo de Resistencia ISRM en Dureza de Pared de Estructura (R223)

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

fichas["EST-CAT-005"] = """### EST-CAT-005: Catálogo Oficial de Minerales de Relleno de Discontinuidad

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

fichas["EST-RNG-005"] = """### EST-RNG-005: No Negatividad de Abertura de Junta (R213)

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

fichas["EST-RNG-006"] = """### EST-RNG-006: No Negatividad de Espesor de Relleno (R214 Geometría)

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

fichas["EST-REL-001"] = """### EST-REL-001: Espesor de Relleno Menor o Igual a Abertura con Excepciones (R211_ESP)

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

fichas["EST-REL-002"] = """### EST-REL-002: Alerta de Espesor Declarado con Tipo de Relleno Limpio o CWF (R212_RELL)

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

fichas["EST-REL-003"] = """### EST-REL-003: Alerta de Tipo de Relleno Definido con Abertura Cero (R213_RELL)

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

fichas["EST-REL-004"] = """### EST-REL-004: Alerta de Tipo de Relleno Definido con Espesor Cero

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

fichas["EST-CRO-001"] = """### EST-CRO-001: Compatibilidad Litológica entre Discontinuidad y Corrida LGG (R215)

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

fichas["EST-CRO-002"] = """### EST-CRO-002: Incompatibilidad Geológica: Dureza de Pared Supera Resistencia de Corrida LGG (R214 Cruce)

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

fichas["EST-AVN-001"] = """### EST-AVN-001: Positividad de Avance de Corrida en Estructural (R218)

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

fichas["EST-AVN-002"] = """### EST-AVN-002: Límite Máximo Crítico de Avance de Corrida <= 1.6m (R219)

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

fichas["EST-AVN-003"] = """### EST-AVN-003: Discrepancia de Avance de Corrida: Estructural vs LGG (R220)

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

fichas["EST-RNG-007"] = """### EST-RNG-007: No Negatividad del Año de Campaña (R215_CAMP)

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

fichas["EST-TRN-001"] = """### EST-TRN-001: Autocompletado Reactivo de Corrida, Cotas y Litología al Ingresar Profundidad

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

fichas["EST-TRN-002"] = """### EST-TRN-002: Inicialización Reactiva de Nueva Fila y Clonación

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

fichas["GEN-BD-003"] = """### GEN-BD-003: Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoEstructural`)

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

with open(OUT, "a", encoding="utf-8") as f:
    for fid, text in fichas.items():
        f.write(f"\nFICHAS['{fid}'] = \"\"\"{text}\"\"\"\n")

print(f"Appended {len(fichas)} fichas (Part 2).")

