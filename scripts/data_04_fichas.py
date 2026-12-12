# -*- coding: utf-8 -*-
FICHAS = {}

FICHAS['RMR-MAN-001'] = """### RMR-MAN-001: Obligatoriedad de Parámetros Geomecánicos en Validación RMR (Celdas Vacías R101)

**Usado en filas de hoja:** `sondaje.OBL.1`, `corrida.OBL.1`, `logueador.OBL.1`, `de.OBL.1`, `a.OBL.1`, `long_corrida.OBL.1`, `lito1.OBL.1`, `rec_m.OBL.1`, `rec_pct.OBL.1`, `rqd_m.OBL.1`, `rqd_pct.OBL.1`, `lrf_m.OBL.1`, `frf.OBL.1`, `frac_nat.OBL.1`, `total_frac.OBL.1`, `ff_1m.OBL.1`, `espaciamiento_mm.OBL.1`, `resistencia.OBL.1`, `tipo_estructura.OBL.1`, `abertura_mm.OBL.1`, `rugosidad.OBL.1`, `relleno.OBL.1`, `clasificacion_relleno.OBL.1`, `intemperismo.OBL.1`, `jrc10.OBL.1`, `espesor_relleno.OBL.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Hoja Excel `Validación RMR`
- **Columna Principal:** `corrida`
- **Columnas Relacionadas:** 26 campos de la hoja de auditoría RMR
- **Tipo de Regla:** Obligatoriedad / Integridad de Plantilla

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R101` | [rmr_rules.py:62-68](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L62-L68) | Regla atómica en backend | `VACIO` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Toda fila de corrida en la hoja de auditoría geomecánica `Validación RMR` debe tener informados sus 26 atributos físicos esenciales.
- **Condición de Error:** `val_raw is None or str(val_raw).strip() == ""`.
- **Excepción Reglada:** Cuando `tipo_estructura == "SE"` (Sin Estructura), se eximen formalmente de obligatoriedad: `relleno`, `clasificacion_relleno`, `abertura_mm` y `espesor_relleno`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** `RMR_MandatoryFieldsRule` itera sobre `MANDATORY_FIELDS`. Si encuentra celda vacía y no aplica la excepción 'SE', genera anomalía de severidad `Severity.VACIO` con mensaje `El campo obligatorio '<label>' se encuentra vacío.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-MAN-002`: Detección de celdas con el centinela `-1` (`R102`).
"""

FICHAS['RMR-MAN-002'] = """### RMR-MAN-002: Detección de Centinela Sin Información (-1) en Validación RMR (R102)

**Usado en filas de hoja:** `logueador.OBL.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Hoja Excel `Validación RMR`
- **Columna Principal:** `corrida`
- **Columnas Relacionadas:** Campos en `MANDATORY_FIELDS`
- **Tipo de Regla:** Integridad / Presencia de Información Real

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R102` | [rmr_rules.py:69-75](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L69-L75) | Regla atómica en backend | `SIN_INFORMACION` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Audita el uso del marcador de Sin Datos (`-1`, `-1.0`, `"-1"`) en campos obligatorios de la hoja de validación RMR.
- **Condición de Error:** `str(val_raw).strip() in ["-1", "-1.0", "-1,0"]`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite anomalía de severidad `Severity.SIN_INFORMACION` con mensaje `El campo obligatorio '<label>' no contiene información (-1).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-MAN-001`: Detección de celdas en blanco (`R101`).
"""

FICHAS['RMR-CRU-001'] = """### RMR-CRU-001: Inconsistencia Global en Conteo Total de Corridas RMR vs LGG (R401 Global)

**Usado en filas de hoja:** `sondaje.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `sondaje`
- **Columnas Relacionadas:** Total de corridas en LGG
- **Tipo de Regla:** Cruce Intermódulo / Integridad de Población

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R401` (Global) | [rmr_rules.py:91-97](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L91-L97) | Conteo global de taladro | `ALERTA` · Reporte auditoría | Activa |

> [!NOTE] Decisiones acopladas
> Esta ficha comparte el código `R401` en backend con la ficha `RMR-CRU-002` (corrida individual no coincidente en [rmr_rules.py:121](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L121)). En el código actual, ambas se emiten con el identificador `R401`. Si se decide modificar el código o severidad en backend, afectará a ambas reglas salvo que se refactorice el motor. (mismo código en backend (R401), condición distinta)

**2. Definición Global y Condiciones**
- **Descripción:** El número total de corridas geomecánicas auditadas en la hoja Validación RMR debe ser idéntico al número total de corridas registradas en la hoja LGG para el mismo sondaje.
- **Condición de Error:** `len(rmr_runs) > 0 and len(rmr_runs) != len(lgg_runs)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Compara los totales por taladro. Si hay disparidad, emite `ALERTA` a nivel de celda padre del taladro indicando: `Inconsistencia total de corridas: El taladro '<taladro>' registra X corridas en Validación RMR vs Y corridas en LGG.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-002`: Coincidencia corrida por corrida a nivel de fila individual (`R401`).
"""

FICHAS['RMR-CRU-002'] = """### RMR-CRU-002: Existencia y Coincidencia Biunívoca de Corrida RMR en LGG (R401 Individual)

**Usado en filas de hoja:** `corrida.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `corrida`
- **Columnas Relacionadas:** `de`, `a`
- **Tipo de Regla:** Cruce Intermódulo / Integridad Referencial

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R401` (Fila) | [rmr_rules.py:120-123](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L120-L123) | Existencia biunívoca de fila | `ALERTA` · Reporte auditoría | Activa |

> [!NOTE] Decisiones acopladas
> Esta ficha comparte el código `R401` en backend con la ficha `RMR-CRU-001` (conteo global de corridas en [rmr_rules.py:93](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L93)). En el código actual, ambas se emiten con el identificador `R401`. Si se decide modificar el código o severidad en backend, afectará a ambas reglas salvo que se refactorice el motor. (mismo código en backend (R401), condición distinta)

**2. Definición Global y Condiciones**
- **Descripción:** Cada corrida evaluada en RMR debe tener una corrida hermana existente en LGG con el mismo número de corrida o tramo coincidente.
- **Condición de Error:** `ctx.find_matching_lgg_run(taladro, corrida_num=corrida_num, de=de, a=a) is None`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Si no encuentra la corrida correspondiente en LGG, emite `ALERTA` e interrumpe (`continue`) el cotejo de parámetros individuales para evitar emisión espuria de errores en cascada.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-001`: Conteo total de corridas en el taladro (`R401` Global).
"""

FICHAS['RMR-CRU-003'] = """### RMR-CRU-003: Discrepancia en Intervalo Desde/Hasta (de/a) entre RMR y LGG (R402)

**Usado en filas de hoja:** `de.CRU.1`, `a.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `de`
- **Columnas Relacionadas:** `a`
- **Tipo de Regla:** Cruce Intermódulo / Coherencia Geométrica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R402` | [rmr_rules.py:128-131](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L128-L131) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Las cotas métricas de inicio (`de`) y fin (`a`) de la corrida en RMR deben coincidir de forma exacta con las cotas registradas en LGG.
- **Condición de Error:** `abs(de - l_de) > 0.001 or abs(a - l_a) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` indicando: `Intervalo Desde/Hasta (<de>m - <a>m) en RMR no coincide exactamente con el intervalo de LGG (<l_de>m - <l_a>m).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-004`: Validación geométrica de la longitud de corrida (`R403`).
"""

FICHAS['RMR-LIM-001'] = """### RMR-LIM-001: Positividad de Longitud de Corrida en RMR (R425)

**Usado en filas de hoja:** `long_corrida.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Hoja Excel `Validación RMR`
- **Columna Principal:** `long_corrida`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R425` | [rmr_rules.py:137-138](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L137-L138) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La longitud de avance perforado reportada en RMR debe ser estrictamente positiva (`> 0 m`).
- **Condición de Error:** `long_corrida is not None and long_corrida <= 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `La Longitud de Corrida (<long_corrida>m) debe ser mayor a 0.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-004`: Consistencia geométrica con `Hasta - Desde` (`R403`).
"""

FICHAS['RMR-CRU-004'] = """### RMR-CRU-004: Longitud de Corrida en RMR vs Geometría (Hasta - Desde) (R403)

**Usado en filas de hoja:** `long_corrida.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Consistencia Geométrica Interna
- **Columna Principal:** `long_corrida`
- **Columnas Relacionadas:** `de`, `a`
- **Tipo de Regla:** Consistencia Local / Ecuación Geométrica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R403` | [rmr_rules.py:139-141](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L139-L141) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La longitud de corrida reportada en RMR debe ser numéricamente consistente con la resta de cotas `Hasta - Desde` dentro de una tolerancia de 0.1 m.
- **Condición de Error:** `abs(long_corrida - round(a - de, 2)) > 0.1`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `La Longitud de Corrida (<long_corrida>m) no coincide con (Hasta - Desde = <expected>m) dentro de la tolerancia de 0.1m.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-LIM-001`: Positividad de la longitud de corrida (`R425`).
"""

FICHAS['RMR-CRU-005'] = """### RMR-CRU-005: Discrepancia en Combinación Litológica RMR vs LGG (R406)

**Usado en filas de hoja:** `lito1.CRU.1`, `lito2.CRU.1`, `lito3.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `lito1`
- **Columnas Relacionadas:** `lito2`, `lito3`
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Geológica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R406` | [rmr_rules.py:146-148](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L146-L148) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La combinación de unidades litológicas (`lito1`, `lito2`, `lito3`) declarada en la corrida de RMR debe ser idéntica a la registrada en la corrida hermana de LGG.
- **Condición de Error:** `(r_l1 != l_l1) or (r_l2 != l_l2) or (r_l3 != l_l3)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Evalúa las tres litologías en simultáneo. Si alguna discrepa, emite `ALERTA` reportando: `Combinación litológica en RMR (<r_l1>, <r_l2>, <r_l3>) no coincide con LGG (<l_l1>, <l_l2>, <l_l3>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `LGG-CAT-001`: Validación de catálogos litológicos en LGG.
"""

FICHAS['RMR-CRU-006'] = """### RMR-CRU-006: Discrepancia en Recuperación de Testigo (rec_m) RMR vs LGG (R404)

**Usado en filas de hoja:** `rec_m.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `rec_m`
- **Columnas Relacionadas:** `rec_m` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R404` | [rmr_rules.py:153-154](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L153-L154) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El metraje de testigo recuperado (`rec_m`) reportado en la hoja de validación RMR debe ser idéntico al registrado en LGG.
- **Condición de Error:** `rec_m is not None and abs(rec_m - l_rec) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` si la diferencia absoluta excede 1 mm (`0.001 m`).
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-001`: Consistencia interna del porcentaje de recuperación (`R423`).
"""

FICHAS['RMR-CRU-007'] = """### RMR-CRU-007: Discrepancia en Metraje RQD (rqd_m) RMR vs LGG (R405)

**Usado en filas de hoja:** `rqd_m.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `rqd_m`
- **Columnas Relacionadas:** `rqd_m` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R405` | [rmr_rules.py:159-160](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L159-L160) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El metraje de fragmentos mayores a 10 cm (`rqd_m`) reportado en RMR debe ser idéntico al de LGG.
- **Condición de Error:** `rqd_m is not None and abs(rqd_m - l_rqd) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` si difiere por más de 1 mm respecto a LGG.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-002`: Consistencia interna del porcentaje RQD% (`R422`).
"""

FICHAS['RMR-CRU-008'] = """### RMR-CRU-008: Discrepancia en Longitud de Tramo Fracturado (LRF) RMR vs LGG (R412)

**Usado en filas de hoja:** `lrf_m.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `lrf_m`
- **Columnas Relacionadas:** `lrf_m` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R412` | [rmr_rules.py:165-166](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L165-L166) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La longitud de roca fracturada (`lrf_m`) registrada en RMR debe coincidir con el valor de LGG.
- **Condición de Error:** `lrf_m is not None and abs(lrf_m - l_lrf) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Longitud de Tramo Fracturado (<lrf_m>m) no coincide con LGG (<l_lrf>m).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-009`: Discrepancia en FRF (`R409`).
"""

FICHAS['RMR-CRU-009'] = """### RMR-CRU-009: Discrepancia en Frecuencia de Zonas Trituradas (FRF) RMR vs LGG (R409)

**Usado en filas de hoja:** `frf.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `frf`
- **Columnas Relacionadas:** `frf` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia de Métricas

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R409` | [rmr_rules.py:171-172](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L171-L172) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La frecuencia de zonas trituradas (`frf`) debe coincidir exactamente entre RMR y LGG.
- **Condición de Error:** `frf is not None and l_frf is not None and frf != l_frf`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `FRF en RMR (<frf>) no coincide con FRF de LGG (<l_frf>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-003`: Ecuación de balance `total_frac = frf + frac_nat` (`R410`).
"""

FICHAS['RMR-CRU-010'] = """### RMR-CRU-010: Discrepancia en Conteo de Fracturas Naturales RMR vs LGG (R408)

**Usado en filas de hoja:** `frac_nat.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `frac_nat`
- **Columnas Relacionadas:** `frac_nat` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia de Conteo

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R408` | [rmr_rules.py:177-178](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L177-L178) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El conteo de fracturas naturales (`frac_nat`) de la corrida debe ser exactamente igual en RMR y en LGG.
- **Condición de Error:** `fn is not None and l_fn is not None and fn != l_fn`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Fracturas Naturales en RMR (<fn>) no coincide con LGG (<l_fn>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-003`: Balance de fracturas totales (`R410`).
"""

FICHAS['RMR-CRU-011'] = """### RMR-CRU-011: Discrepancia en Grado de Resistencia ISRM RMR vs LGG (R407)

**Usado en filas de hoja:** `resistencia.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `resistencia`
- **Columnas Relacionadas:** `resistencia` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cualitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R407` | [rmr_rules.py:183-184](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L183-L184) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El código de resistencia ISRM asignado a la corrida en RMR debe ser idéntico al registrado en LGG.
- **Condición de Error:** `res.strip().upper() != l_res.strip().upper()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Resistencia en RMR (<res>) no coincide con LGG (<l_res>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-TRN-001`: Asignación del sub-rating de resistencia en Bieniawski.
"""

FICHAS['RMR-CRU-012'] = """### RMR-CRU-012: Discrepancia en Tipo de Estructura Geológica Principal RMR vs LGG (R419)

**Usado en filas de hoja:** `tipo_estructura.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `tipo_estructura`
- **Columnas Relacionadas:** `tipo_est1` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Tipológica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R419` | [rmr_rules.py:189-190](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L189-L190) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El tipo de estructura principal registrado en RMR debe coincidir con `tipo_est1` de la corrida en LGG.
- **Condición de Error:** `tipo_est.strip().upper() != l_tipo_est.strip().upper()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` si difieren los códigos estructurales (ej. JN vs F).
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-MAN-001`: Exención de campos obligatorios cuando `tipo_estructura == 'SE'`.
"""

FICHAS['RMR-CRU-013'] = """### RMR-CRU-013: Discrepancia en Abertura de Discontinuidad RMR vs LGG (R413)

**Usado en filas de hoja:** `abertura_mm.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `abertura_mm`
- **Columnas Relacionadas:** `abertura` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R413` | [rmr_rules.py:195-196](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L195-L196) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La abertura de discontinuidad registrada en RMR debe ser numéricamente idéntica a la abertura de la corrida en LGG.
- **Condición de Error:** `ab is not None and abs(ab - l_ab) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Abertura en RMR (<ab>mm) no coincide con LGG (<l_ab>mm).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-TRN-001`: Sub-rating de abertura en condición de juntas.
"""

FICHAS['RMR-CRU-014'] = """### RMR-CRU-014: Discrepancia en Rugosidad de Junta RMR vs LGG (R414)

**Usado en filas de hoja:** `rugosidad.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `rugosidad`
- **Columnas Relacionadas:** `rugosidad` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cualitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R414` | [rmr_rules.py:201-202](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L201-L202) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La clasificación de rugosidad debe coincidir exactamente entre RMR y LGG.
- **Condición de Error:** `rug.strip() != l_rug.strip()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Rugosidad en RMR (<rug>) no coincide con LGG (<l_rug>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-TRN-001`: Sub-rating de rugosidad en condición de juntas.
"""

FICHAS['RMR-CRU-015'] = """### RMR-CRU-015: Discrepancia en Tipo de Relleno Mineral RMR vs LGG (R417)

**Usado en filas de hoja:** `relleno.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `relleno`
- **Columnas Relacionadas:** `relleno1` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Mineralógica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R417` | [rmr_rules.py:207-208](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L207-L208) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El tipo mineralógico de relleno asignado en RMR debe coincidir con `relleno1` de LGG.
- **Condición de Error:** `rel.strip().lower() != l_rel.strip().lower()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Compara los textos en minúsculas. Si discrepan, emite `ALERTA`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-006`: Clasificación canónica de dureza del relleno (`R421`).
"""

FICHAS['RMR-CRU-016'] = """### RMR-CRU-016: Discrepancia en Espesor de Relleno RMR vs LGG (R418)

**Usado en filas de hoja:** `espesor_relleno.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `espesor_relleno`
- **Columnas Relacionadas:** `espesor` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R418` | [rmr_rules.py:213-214](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L213-L214) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El espesor de relleno en milímetros reportado en RMR debe ser idéntico al de LGG.
- **Condición de Error:** `esp is not None and abs(esp - l_esp) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Espesor de relleno en RMR (<esp>mm) no coincide con LGG (<l_esp>mm).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-013`: Discrepancia en abertura de junta (`R413`).
"""

FICHAS['RMR-CRU-017'] = """### RMR-CRU-017: Discrepancia en Grado de Intemperismo RMR vs LGG (R416)

**Usado en filas de hoja:** `intemperismo.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `intemperismo`
- **Columnas Relacionadas:** `intemperismo` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cualitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R416` | [rmr_rules.py:219-220](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L219-L220) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El grado de alteración/meteorización de la roca debe coincidir exactamente entre RMR y LGG.
- **Condición de Error:** `weather.strip().upper() != l_weather.strip().upper()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Intemperismo en RMR (<weather>) no coincide con LGG (<l_weather>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-TRN-001`: Sub-rating de alteración en condición de juntas.
"""

FICHAS['RMR-CRU-018'] = """### RMR-CRU-018: Discrepancia en Coeficiente JRC10 RMR vs LGG (R415)

**Usado en filas de hoja:** `jrc10.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `jrc10`
- **Columnas Relacionadas:** `jrc10` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R415` | [rmr_rules.py:225-226](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L225-L226) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El valor de rugosidad cuantitativa JRC10 debe coincidir entre RMR y LGG.
- **Condición de Error:** `jrc is not None and l_jrc is not None and jrc != l_jrc`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `JRC10 en RMR (<jrc>) no coincide con LGG (<l_jrc>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-001`: Validación de rango de JRC10 en logueo estructural.
"""

# ==============================================================================
# FICHAS PARTE 2: RMR-CAL-001 a RMR-CAL-014, RMR-LIM-002 a 004, RMR-AGU-001 a 002, RMR-TRN-001, GEN-BD-004
# ==============================================================================

FICHAS["RMR-CAL-001"] = """### Ficha RMR-CAL-001: Validación de porcentaje de recuperación (Rec %) contra fórmula de corrida

**Regla atómica:** Verifica que el porcentaje de recuperación registrado `rec_pct` coincida con la fórmula matemática `round((rec_m / long_corrida) * 100)` con una tolerancia máxima de 1.0 punto porcentual.

**Usado en filas de hoja:** `rec_pct.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:272-277` (código `R423`) | `abs(rec_pct - round((rec_m / long_corrida) * 100)) > 1.0` (cuando `rec_m`, `long_corrida > 0` y `rec_pct` están presentes) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:141` / `RmrGrid.tsx:48` | `rec_pct = Math.round((rec_m / perf) * 100)` autocálculo reactivo en grilla | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend calcula automáticamente y formatea con %, backend audita concordancia con tolerancia 1%) | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: `test_rmr_formulas_and_filling_normalization` valida corrida conforme con `rec_m=1.5`, `long_corrida=1.5`, `rec_pct=100` sin emitir anomalía.

**Decisiones acopladas:**
- Vinculado a `RMR-CRU-007` (cruce de `rec_m` con LGG). Si se flexibiliza la tolerancia de cálculo, debe mantenerse la coherencia con el motor de fórmulas del frontend (`formulaEngine.ts`).
"""

FICHAS["RMR-CAL-002"] = """### Ficha RMR-CAL-002: Validación de porcentaje de RQD contra fórmula de corrida

**Regla atómica:** Verifica que el porcentaje de RQD registrado `rqd_pct` coincida con la fórmula matemática `round((rqd_m / long_corrida) * 100)` con una tolerancia máxima de 1.0 punto porcentual.

**Usado en filas de hoja:** `rqd_pct.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:279-284` (código `R422`) | `abs(rqd_pct - round((rqd_m / long_corrida) * 100)) > 1.0` (cuando `rqd_m`, `long_corrida > 0` y `rqd_pct` están presentes) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:142` / `RmrGrid.tsx:50` | `rqd_pct = Math.round((rqd_m / perf) * 100)` autocálculo reactivo en grilla | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend autocalcula, backend audita con tolerancia 1%) | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: `test_rmr_formulas_and_filling_normalization` prueba corrida con `rqd_m=1.2`, `long_corrida=1.5`, `rqd_pct=80` (80.0%) sin emitir R422.

**Decisiones acopladas:**
- Vinculado a `RMR-CRU-008` (cruce de `rqd_m` con LGG). Si se modifica el criterio de redondeo en backend, debe replicarse en `formulaEngine.ts`.
"""

FICHAS["RMR-LIM-002"] = """### Ficha RMR-LIM-002: Límite no negativo para Total de Fracturas

**Regla atómica:** Exige que el total de fracturas registrado en RMR no sea un valor negativo (`total_frac >= 0`), suprimiendo la alarma en cascada si sus componentes de origen (`FRF` o `FracNat`) ya son negativos o nulos.

**Usado en filas de hoja:** `total_frac.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:286-290` (código `R130`) | `total_frac < 0` y no (`frf < 0` o `fn < 0` o faltantes) | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Búsqueda de `R130`: probado indirectamente en suite de reglas numéricas.

**Decisiones acopladas:**
- Comparte código genérico `R130` con `RMR-LIM-003` (`ff_1m < 0`) y `RMR-LIM-004` (`espaciamiento < 0`) (*mismo código backend, condición distinta*). Modificar el mensaje o severidad de `R130` afecta a las tres reglas.
"""

FICHAS["RMR-CAL-003"] = """### Ficha RMR-CAL-003: Consistencia matemática de Total Fracturas (FRF + FracNat)

**Regla atómica:** Exige que el total de fracturas registrado coincida exactamente con la suma directa de Fracturas por Metro Lineal (`FRF`) y Fracturas Naturales (`frac_nat`), con tolerancia de 0.01.

**Usado en filas de hoja:** `total_frac.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:291-296` (código `R410`) | `abs(total_frac - round(frf + fn)) > 0.01` (para `frf >= 0` y `fn >= 0`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:147` / `RmrGrid.tsx:56` | `const total_frac = frf + frac_nat;` autocálculo en cliente | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend calcula automáticamente la suma, backend audita coherencia) | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: `test_rmr_formulas_and_filling_normalization` evalúa `frf=4`, `frac_nat=6`, `total_frac=10` (`4 + 6 = 10`), confirmando que no se emite `R410`.

**Decisiones acopladas:**
- Afecta directamente el cálculo derivado de Frecuencia de Fracturas por metro (`RMR-CAL-004`) y Espaciamiento (`RMR-CAL-005`).
"""

FICHAS["RMR-LIM-003"] = """### Ficha RMR-LIM-003: Límite no negativo para Frecuencia de Fracturas por metro (FF/1m)

**Regla atómica:** Exige que la frecuencia de fracturas por metro lineal (`ff_1m`) no sea un valor negativo (`ff_1m >= 0`), suprimiendo la alarma en cascada si `total_frac` o `long_corrida` son negativos o nulos.

**Usado en filas de hoja:** `ff_1m.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:299-303` (código `R130`) | `ff_1m < 0` y no (`total_frac < 0` o faltantes) | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Código genérico de límites numéricos.

**Decisiones acopladas:**
- Comparte código `R130` con `RMR-LIM-002` y `RMR-LIM-004` (*mismo código backend, condición distinta*).
"""

FICHAS["RMR-CAL-004"] = """### Ficha RMR-CAL-004: Consistencia matemática de FF/1m contra ratio corrida

**Regla atómica:** Verifica que la frecuencia de fracturas por metro registrada `ff_1m` coincida con `round(total_frac / long_corrida)` con una tolerancia de 1.0 unidad.

**Usado en filas de hoja:** `ff_1m.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:304-309` (código `R424`) | `abs(ff_1m - round(total_frac / long_corrida)) > 1.0` (cuando `total_frac > 0` y `long_corrida > 0`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:149` | `const ff_1m = perf > 0 ? Math.round(total_frac / perf) : 0;` | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: Evalúa `total_frac=10`, `long_corrida=1.5` -> `round(10/1.5) = 7`, `ff_1m=7` -> no emite `R424`.

**Decisiones acopladas:**
- Depende de la correcta determinación de `RMR-CAL-003` (`total_frac`) y `RMR-CRU-005` (`long_corrida`).
"""

FICHAS["RMR-LIM-004"] = """### Ficha RMR-LIM-004: Límite no negativo para Espaciamiento en milímetros

**Regla atómica:** Exige que el espaciamiento de discontinuidades registrado en milímetros no sea negativo (`espaciamiento_mm >= 0`), suprimiendo cascada si `total_frac` o `long_corrida` son anómalos o faltantes.

**Usado en filas de hoja:** `espaciamiento_mm.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:311-315` (código `R130`) | `espaciamiento < 0` y no (`total_frac < 0` o faltantes) | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Código genérico `R130`.

**Decisiones acopladas:**
- Comparte código `R130` con `RMR-LIM-002` y `RMR-LIM-003` (*mismo código backend, condición distinta*).
"""

FICHAS["RMR-CAL-005"] = """### Ficha RMR-CAL-005: Consistencia matemática de Espaciamiento contra fórmula teórica

**Regla atómica:** Verifica que el espaciamiento registrado en milímetros coincida con `round(long_corrida * 1000 / total_frac)` (o `round(long_corrida * 1000)` si `total_frac == 0`), con una tolerancia máxima de 2.0 mm.

**Usado en filas de hoja:** `espaciamiento_mm.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:316-321` (código `R411`) | `abs(espaciamiento - exp_esp) > 2.0` donde `exp_esp = round(long_corrida * 1000)` si `round(total_frac)==0` else `round(long_corrida * 1000 / total_frac)` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:150-151` | `const espaciamiento = (total_frac === 0) ? Math.round(perf * 1000) : Math.round((perf * 1000) / total_frac);` | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: `long_corrida=1.5`, `total_frac=10` -> `round(1500/10) = 150 mm`, `espaciamiento_mm=150` -> no emite `R411`.

**Decisiones acopladas:**
- Afecta la asignación de puntajes RMR'76 (`r76_espaciamiento`) y RMR'89 (`r89_espaciamiento`).
"""

FICHAS["RMR-CAL-006"] = """### Ficha RMR-CAL-006: Asignación canónica de Clasificación de Relleno según código litológico/mineral

**Regla atómica:** Exige que la clasificación de relleno (`clasificacion_relleno` = 1 Blando, 2 Duro, 3 Sin Relleno) corresponda exactamente a la clase canónica del código registrado en `relleno` según el diccionario maestro ISRM.

**Usado en filas de hoja:** `clasificacion_relleno.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:323-329` (código `R421`) | `clasif_relleno != exp_class` donde `exp_class = CANONICAL_FILLING_CLASS.get(_norm_code(relleno))` (Duros: FBX, SIO, QZ, SU, OX, EP -> 2; Sin relleno: CWF -> 3; Blandos: CA, SAND, CH, CL, etc. -> 1) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:22-28` / `RmrGrid.tsx:20-24` | `getClasificacionRelleno` asigna 3 si `cwf`, 2 si duro (`FBX, QZ, SIO, SU, OX, ep`), 1 si blando | Informativo | MISMA INTENCIÓN, MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: Verifica que fila con `relleno="ox"` y `clasif_relleno=1` emite anomalía `R421` (esperado clase 2).

**Decisiones acopladas:**
- Afecta el puntaje de sub-rating de relleno en Condición de Juntas (`r76_relleno` y `r89_relleno`).
"""

FICHAS["RMR-AGU-001"] = """### Ficha RMR-AGU-001: Validación de código de Presencia de Agua según catálogo ISRM

**Regla atómica:** Valida que el código de agua registrado pertenezca exclusivamente al conjunto normativo ISRM: `{"CDC", "DPH", "WTM", "DGE", "FGF"}`.

**Usado en filas de hoja:** `presencia_agua.VAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:333-335` (código `R114`) | `pres_agua not in ("CDC", "DPH", "WTM", "DGE", "FGF")` (omite `-1` y vacíos) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `RmrGrid.tsx` / `formulaEngine.ts:98-102` | Catálogo de selección cerrado en interfaz | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: Prueba que códigos ISRM son procesados según norma.

**Decisiones acopladas:**
- Vinculado a `RMR-AGU-002` (`R310`).
"""

FICHAS["RMR-AGU-002"] = """### Ficha RMR-AGU-002: Consistencia de Presencia de Agua contra nivel freático teórico de campaña

**Regla atómica:** Verifica que el código de agua registrado sea concordante con la cota de profundidad de corrida `a` respecto al nivel freático canónico (97.0 m): `< 92 m -> CDC` (Completamente Seco), `92 a 97 m -> DPH` (Húmedo), `>= 97 m -> WTM` (Goteando / Flujo de agua).

**Usado en filas de hoja:** `presencia_agua.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:336-339` (código `R310`) | `pres_agua != expected_water` (donde `expected_water = "CDC"` si `a < 92.0` else `"DPH"` si `a < 97.0` else `"WTM"`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:95-104` | `calculateWaterRating(depthM, 97.0)` asigna automáticamente el código teórico y puntajes 76/89 | Informativo | MISMA INTENCIÓN, MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: Fila 2 con `a=50.0m` y `presencia_agua="WTM"` emite anomalía `R310` porque debía ser `"CDC"`.

**Decisiones acopladas:**
- Determina los sub-ratings `r76_agua` y `r89_agua`.
"""

FICHAS["RMR-CAL-007"] = """### Ficha RMR-CAL-007: Rango permitido de puntaje Condición de Juntas en RMR'76 [0 a 30]

**Regla atómica:** Exige que el puntaje consolidado de Condición de Juntas registrado para RMR'76 se ubique estrictamente en el intervalo cerrado de 0 a 30 puntos.

**Usado en filas de hoja:** `r76_juntas.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:352-354` (código `R_RMR76_JUNTAS_RANGE`) | `r76_juntas_val < 0 or r76_juntas_val > 30` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:286-315`: Prueba que valores mayores a 30 emiten anomalía de rango.

**Decisiones acopladas:**
- Vinculado a `RMR-CAL-008` (`R_RMR76_JUNTAS_MISMATCH`).
"""

FICHAS["RMR-CAL-008"] = """### Ficha RMR-CAL-008: Descuadre en Condición de Juntas RMR'76 contra suma de 5 parámetros

**Regla atómica:** Exige que el puntaje de Condición de Juntas en RMR'76 coincida con la suma de sus 5 sub-parámetros (`Persistencia + Abertura + Rugosidad + Relleno + Intemperismo`) con una tolerancia de 0.5 puntos, o emite alarma si la celda está vacía pero los sub-parámetros suman más de cero.

**Usado en filas de hoja:** `r76_juntas.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:356-365` (código `R_RMR76_JUNTAS_MISMATCH`) | `abs(r76_juntas_val - exp_juntas_76) > 0.5` o (`r76_juntas_val is None` y `exp_juntas_76 > 0`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:153-159` | Autocálculo de la suma en el cliente | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:233-315`: Fila 4 con sub-parámetros sumando 18 pero `r76_juntas=15` emite `R_RMR76_JUNTAS_MISMATCH`.

**Decisiones acopladas:**
- Afecta directamente el cálculo del RMR'76 Total (`RMR-CAL-012`).
"""

FICHAS["RMR-CAL-009"] = """### Ficha RMR-CAL-009: Rango permitido de puntaje Condición de Juntas en RMR'89 [0 a 30]

**Regla atómica:** Exige que el puntaje consolidado de Condición de Juntas registrado para RMR'89 se ubique estrictamente en el intervalo cerrado de 0 a 30 puntos.

**Usado en filas de hoja:** `r89_juntas.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:378-380` (código `R_RMR89_JUNTAS_RANGE`) | `r89_juntas_val < 0 or r89_juntas_val > 30` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:311-315`: Fila 6 prueba `r89_juntas=35` emitiendo `R_RMR89_JUNTAS_RANGE`.

**Decisiones acopladas:**
- Vinculado a `RMR-CAL-010` (`R_RMR89_JUNTAS_MISMATCH`).
"""

FICHAS["RMR-CAL-010"] = """### Ficha RMR-CAL-010: Descuadre en Condición de Juntas RMR'89 contra suma de 5 parámetros

**Regla atómica:** Exige que el puntaje de Condición de Juntas en RMR'89 coincida con la suma de sus 5 sub-parámetros (`Persistencia + Abertura + Rugosidad + Relleno + Intemperismo`) con una tolerancia de 0.5 puntos, o emite alarma si la celda está vacía pero los parámetros suman más de cero.

**Usado en filas de hoja:** `r89_juntas.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:382-391` (código `R_RMR89_JUNTAS_MISMATCH`) | `abs(r89_juntas_val - exp_juntas_89) > 0.5` o (`r89_juntas_val is None` y `exp_juntas_89 > 0`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:160-166` | Autocálculo de la suma de parámetros en el cliente | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:251-256, 296-299`: Fila 3 con parámetros sumando 20 pero reportando 22 emite `R_RMR89_JUNTAS_MISMATCH`. Fila 5 con celda vacía y suma > 0 emite también `R_RMR89_JUNTAS_MISMATCH`.

**Decisiones acopladas:**
- Afecta el cálculo del RMR'89 Total (`RMR-CAL-014`).
"""

FICHAS["RMR-CAL-011"] = """### Ficha RMR-CAL-011: Rango permitido de puntaje Total RMR'76 [0 a 100]

**Regla atómica:** Exige que el puntaje consolidado de RMR'76 se encuentre en el rango geomecánico válido de 0 a 100 puntos.

**Usado en filas de hoja:** `rmr76.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:402-404` (código `R_RMR76_RANGE`) | `rmr76_excel < 0 or rmr76_excel > 100` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Cobertura de suites RMR.

**Decisiones acopladas:**
- Vinculado a `RMR-CAL-012` (`R_RMR76_MISMATCH`).
"""

FICHAS["RMR-CAL-012"] = """### Ficha RMR-CAL-012: Descuadre de puntaje Total RMR'76 contra suma de sus 5 sub-ratings

**Regla atómica:** Exige que el puntaje final de RMR'76 coincida con la suma directa de sus 5 sub-ratings registrados (`Resistencia + RQD + Espaciamiento + Condición de Juntas + Presencia de Agua`), con tolerancia de 0.5 puntos.

**Usado en filas de hoja:** `rmr76.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:405-408` (código `R_RMR76_MISMATCH`) | `abs(rmr76_excel - expected_rmr76) > 0.5` donde `expected_rmr76 = res + rqd + esp + juntas + agua` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:170-175` | Autocálculo de la suma de los 5 factores de Bieniawski 1976 | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:107, 122`: Fila 2 con `rmr76=60` y sub-ratings que suman 40 emite anomalía `R_RMR76_MISMATCH`.

**Decisiones acopladas:**
- Determina la clasificación geomecánica cualitativa de roca (Clase I a V).
"""

FICHAS["RMR-CAL-013"] = """### Ficha RMR-CAL-013: Rango permitido de puntaje Total RMR'89 [0 a 100]

**Regla atómica:** Exige que el puntaje consolidado de RMR'89 se encuentre en el rango geomecánico válido de 0 a 100 puntos.

**Usado en filas de hoja:** `rmr89.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:419-421` (código `R_RMR89_RANGE`) | `rmr89_excel < 0 or rmr89_excel > 100` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Cobertura de suites RMR.

**Decisiones acopladas:**
- Vinculado a `RMR-CAL-014` (`R_RMR89_MISMATCH`).
"""

FICHAS["RMR-CAL-014"] = """### Ficha RMR-CAL-014: Descuadre de puntaje Total RMR'89 contra suma de sus 5 sub-ratings

**Regla atómica:** Exige que el puntaje final de RMR'89 coincida con la suma directa de sus 5 sub-ratings registrados (`Resistencia + RQD + Espaciamiento + Condición de Juntas + Presencia de Agua`), con tolerancia de 0.5 puntos.

**Usado en filas de hoja:** `rmr89.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:422-425` (código `R_RMR89_MISMATCH`) | `abs(rmr89_excel - expected_rmr89) > 0.5` donde `expected_rmr89 = res + rqd + esp + juntas + agua` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:176-181` | Autocálculo de la suma de los 5 factores de Bieniawski 1989 | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:244-248`: Caso conforme verifica `rmr89=60.0` coincidente con suma de factores.

**Decisiones acopladas:**
- Determina la clasificación cualitativa de roca RMR'89 en informes geomecánicos.
"""

FICHAS["RMR-TRN-001"] = """### Ficha RMR-TRN-001: Motor de cálculo reactivo y transformación en tiempo real de RMR

**Regla atómica:** Mecanismo cliente que intercepta los datos de entrada de la corrida, normaliza nulos y vacíos (donde `-1` se interpreta como no registrado / anula juntas), autocalcula en tiempo real los 10 sub-ratings y los totales RMR'76 y RMR'89, o suspende el cálculo retornando `{ error: "Datos incompletos" }` si falta algún campo crítico.

**Usado en filas de hoja:** `rmr_total.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Frontend React UI | `formulaEngine.ts:114-190` / `RmrGrid.tsx:35-150` | Si cualquier campo numérico está vacío/NaN/-1 (excepto `abertura=-1` que anula juntas sin invalidar) o string está vacío/`-1`, retorna error sin arrojar excepción | Informativo | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `frontend/src/utils/formulaEngine.ts`: Probado en suite de pruebas de interfaz de usuario de RMR.

**Decisiones acopladas:**
- Afecta la presentación en tiempo real de toda la grilla de validación RMR. Si se cambia la regla de datos incompletos en backend, el frontend debe alinearse.
"""

FICHAS["GEN-BD-004"] = """### Ficha GEN-BD-004: Restricciones de integridad física en Base de Datos para dbo.ValidacionRMR

**Regla atómica:** Restricciones de integridad de base de datos en `dbo.ValidacionRMR`: Clave primaria subrogada autoincremental `ValidacionRMRID`, claves foráneas obligatorias (`SondajeID`, `CampañaID`), campos no nulables (`NumeroCorrida`, `IntervaloDe`, `IntervaloA`, `FechaRegistro`), y 35 columnas nulables para mediciones y ratings calculados.

**Usado en filas de hoja:** `rmr_bd.GEN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Base de Datos SQL | `backend/app/models.py:184-245` (modelo `ValidacionRMR`) | `ValidacionRMRID` PK autoincrement; `SondajeID` NOT NULL FK; `CampañaID` NOT NULL FK; `NumeroCorrida`, `IntervaloDe`, `IntervaloA`, `FechaRegistro` NOT NULL; 35 columnas NULLABLE | `BLOQUEO` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/`: Pruebas de migración de modelos SQLAlchemy.

**Decisiones acopladas:**
- Toda alteración en el tipo de dato físico de `dbo.ValidacionRMR` impacta en los modelos ORM y en la persistencia de corridas validadas.
"""
