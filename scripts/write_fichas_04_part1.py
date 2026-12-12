# scripts/write_fichas_04_part1.py
# -*- coding: utf-8 -*-
"""
Writes out atomic fichas 1 to 21 for Module 04 into data_04_fichas.py
"""
import os

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "data_04_fichas.py"))

# Initialize file
with open(OUT, "w", encoding="utf-8") as f:
    f.write("# -*- coding: utf-8 -*-\n")
    f.write("FICHAS = {}\n")

fichas = {}

fichas["RMR-MAN-001"] = """### RMR-MAN-001: Obligatoriedad de Parámetros Geomecánicos en Validación RMR (Celdas Vacías R101)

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

fichas["RMR-MAN-002"] = """### RMR-MAN-002: Detección de Centinela Sin Información (-1) en Validación RMR (R102)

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

fichas["RMR-CRU-001"] = """### RMR-CRU-001: Inconsistencia Global en Conteo Total de Corridas RMR vs LGG (R401 Global)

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

fichas["RMR-CRU-002"] = """### RMR-CRU-002: Existencia y Coincidencia Biunívoca de Corrida RMR en LGG (R401 Individual)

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

fichas["RMR-CRU-003"] = """### RMR-CRU-003: Discrepancia en Intervalo Desde/Hasta (de/a) entre RMR y LGG (R402)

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

fichas["RMR-LIM-001"] = """### RMR-LIM-001: Positividad de Longitud de Corrida en RMR (R425)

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

fichas["RMR-CRU-004"] = """### RMR-CRU-004: Longitud de Corrida en RMR vs Geometría (Hasta - Desde) (R403)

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

fichas["RMR-CRU-005"] = """### RMR-CRU-005: Discrepancia en Combinación Litológica RMR vs LGG (R406)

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

fichas["RMR-CRU-006"] = """### RMR-CRU-006: Discrepancia en Recuperación de Testigo (rec_m) RMR vs LGG (R404)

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

fichas["RMR-CRU-007"] = """### RMR-CRU-007: Discrepancia en Metraje RQD (rqd_m) RMR vs LGG (R405)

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

fichas["RMR-CRU-008"] = """### RMR-CRU-008: Discrepancia en Longitud de Tramo Fracturado (LRF) RMR vs LGG (R412)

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

fichas["RMR-CRU-009"] = """### RMR-CRU-009: Discrepancia en Frecuencia de Zonas Trituradas (FRF) RMR vs LGG (R409)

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

fichas["RMR-CRU-010"] = """### RMR-CRU-010: Discrepancia en Conteo de Fracturas Naturales RMR vs LGG (R408)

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

fichas["RMR-CRU-011"] = """### RMR-CRU-011: Discrepancia en Grado de Resistencia ISRM RMR vs LGG (R407)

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

fichas["RMR-CRU-012"] = """### RMR-CRU-012: Discrepancia en Tipo de Estructura Geológica Principal RMR vs LGG (R419)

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

fichas["RMR-CRU-013"] = """### RMR-CRU-013: Discrepancia en Abertura de Discontinuidad RMR vs LGG (R413)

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

fichas["RMR-CRU-014"] = """### RMR-CRU-014: Discrepancia en Rugosidad de Junta RMR vs LGG (R414)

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

fichas["RMR-CRU-015"] = """### RMR-CRU-015: Discrepancia en Tipo de Relleno Mineral RMR vs LGG (R417)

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

fichas["RMR-CRU-016"] = """### RMR-CRU-016: Discrepancia en Espesor de Relleno RMR vs LGG (R418)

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

fichas["RMR-CRU-017"] = """### RMR-CRU-017: Discrepancia en Grado de Intemperismo RMR vs LGG (R416)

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

fichas["RMR-CRU-018"] = """### RMR-CRU-018: Discrepancia en Coeficiente JRC10 RMR vs LGG (R415)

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

with open(OUT, "a", encoding="utf-8") as f:
    for fid, text in fichas.items():
        f.write(f"\nFICHAS['{fid}'] = \"\"\"{text}\"\"\"\n")

print(f"Appended {len(fichas)} fichas (Part 1).")

