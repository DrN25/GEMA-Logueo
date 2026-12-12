# -*- coding: utf-8 -*-
"""
write_fichas_04_part2.py
Define y anexa las Fichas 22 a 42 de Validación RMR a data_04_fichas.py.
"""
import sys

part2_code = '''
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
'''

with open("Logueo/GEMA-Logueo/scripts/data_04_fichas.py", "a", encoding="utf-8") as f:
    f.write(part2_code)

print("Appended 21 fichas (Part 2). Total fichas written.")

