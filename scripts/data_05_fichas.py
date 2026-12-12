# -*- coding: utf-8 -*-
"""
data_05_fichas.py
Diccionario de fichas atómicas para el Catálogo de Ensayos PLT (Módulo 05).
"""

FICHAS = {}

# ==============================================================================
# FICHAS PARTE 1: PLT-MAN-001 a PLT-DIM-004
# ==============================================================================

FICHAS["PLT-MAN-001"] = """### Ficha PLT-MAN-001: Obligatoriedad de Campos Técnicos en Ensayos PLT

**Regla atómica:** Exige que cada fila de ensayo cuente con los parámetros técnicos de entrada completos (`fecha`, `nro_muestra`, `nro_caja`, `corrida_desde`, `corrida_hasta`, `from_m`, `to_m`, `long_de_muestra_mm`, `este_m`, `norte_m`, `elevacion_msnm`, `tipo_de_ensayo`, `diametro_taladro_nominacion`, `litologia_1`, `d_mm`, `p_instr_kn`, `tipo_rotura_code`, `direccion_rotura_code`, `ejecutadoPor`), excluyendo de obligatoriedad manual las 10 variables calculadas automáticamente por fórmulas o cascadas litológicas.

**Usado en filas de hoja:** `campana.OBL.1`, `fecha.OBL.1`, `taladro.OBL.1`, `nro_muestra.OBL.1`, `nro_caja.OBL.1`, `ejecutadoPor.OBL.1`, `corrida_desde.OBL.1`, `corrida_hasta.OBL.1`, `from_m.OBL.1`, `to_m.OBL.1`, `long_de_muestra_mm.OBL.1`, `este_m.OBL.1`, `norte_m.OBL.1`, `elevacion_msnm.OBL.1`, `tipo_de_ensayo.OBL.1`, `diametro_taladro_nominacion.OBL.1`, `d_mm.OBL.1`, `litologia_1.OBL.1`, `p_instr_kn.OBL.1`, `tipo_rotura_code.OBL.1`, `direccion_rotura_code.OBL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:491-508, 659-679` (código `CAT_CAMPO_OBLIGATORIO_VACIO`) | `val is None or clean_str(val) == ""` para cada columna técnica manual obligatoria | `VACIO` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `mandatoryRules.ts:116-150, 420-435` | `isFieldEmpty(val)` evaluado en el array `pltEnsayos` del sondaje | `VACIO` | MISMA CONDICIÓN (bloquea guardado en modal) | Activa |

**Evidencia de tests:**
- `tests/test_formal_qa_matrix.mjs:300-340`: Valida que filas de PLT con celdas requeridas vacías levanten incidencia de obligatoriedad en cliente.

**Decisiones acopladas:**
- La modificación de la lista de campos obligatorios en `MANDATORY_FIELD_RULES.pltEnsayos` impacta directamente en el modal de confirmación de guardado (`SaveConfirmModal.tsx`).
"""

FICHAS["PLT-DAT-001"] = """### Ficha PLT-DAT-001: Validación de Formato y Parseo de Fecha de Ensayo

**Regla atómica:** Exige que la fecha registrada en el ensayo de laboratorio posea una estructura sintáctica de fecha parseable (formatos ISO `YYYY-MM-DD`, `DD/MM/YYYY` o fecha serial de Excel).

**Usado en filas de hoja:** `fecha.FMT.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:506, 509-511` (código `CAT_PLT_FECHA_INVALIDA`) | `fecha_dt is None` tras intentar parsear fecha mediante `parse_date(fecha_raw)` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `pltColumns.tsx:111-118` | Control nativo HTML5 `<input type="date">` restringe la entrada a fechas válidas | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend restringe sintaxis en el widget de entrada) | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Cobertura de fechas estándar `2026-01-15` y `2020-05-10`.

**Decisiones acopladas:**
- Afecta la ejecución subsiguiente de `PLT-DAT-002` (fecha futura) y `PLT-DAT-004` (concordancia con campaña).
"""

FICHAS["PLT-DAT-002"] = """### Ficha PLT-DAT-002: Restricción de Fecha Futura en Ensayo de Laboratorio

**Regla atómica:** Prohíbe que la fecha registrada de ensayo sea posterior a la fecha del sistema en el momento de la evaluación (`fecha_dt > today`).

**Usado en filas de hoja:** `fecha.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:512-514` (código `CAT_PLT_FECHA_FUTURA`) | `fecha_dt > datetime.now().date()` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Verificación de auditoría en pipeline de fechas.

**Decisiones acopladas:**
- Depende de la resolución exitosa de `PLT-DAT-001`.
"""

FICHAS["PLT-DAT-003"] = """### Ficha PLT-DAT-003: Validación de Rango Temporal de Año de Campaña [2000 - 2035]

**Regla atómica:** Exige que el año de campaña geotécnica se encuentre estrictamente dentro de la ventana operacional válida entre 2000 y 2035 (`2000 <= campana_int <= 2035`).

**Usado en filas de hoja:** `campana.RNG.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:503-505` (código `CAT_PLT_CAMPANA_INVALIDA`) | `campana_int is None or not (2000 <= campana_int <= 2035)` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `pltColumns.tsx:85-90` | Extrae año de campaña directamente del nombre de taladro de solo lectura | Informativo | MISMA INTENCIÓN (solo lectura derivada de collar) | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:119, 148`: Prueba campañas 2026 y 2020.

**Decisiones acopladas:**
- Afecta la evaluación de `PLT-DAT-004` (concordancia entre campaña y fecha).
"""

FICHAS["PLT-DAT-004"] = """### Ficha PLT-DAT-004: Concordancia entre Año de Campaña y Fecha de Ensayo

**Regla atómica:** Exige que el año de la fecha de ensayo coincida con el año de campaña, admitiendo una tolerancia de hasta 12 meses hacia el año subsiguiente (`fecha.year == campana or (fecha.year == campana + 1 and fecha.month <= 12)`).

**Usado en filas de hoja:** `campana.CON.1`, `fecha.CON.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:514-524` (código `CAT_PLT_FECHA_DISCORDANTE_CAMPANA`) | No (`fecha_dt.year == campana_int` o (`fecha_dt.year == campana_int + 1` y `fecha_dt.month <= 12`)) | `ADVERTENCIA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Verifica que ensayos procesados al año siguiente de perforación no emitan falsa alarma.

**Decisiones acopladas:**
- Si se modifica la ventana de tolerancia de 12 meses, se altera la auditoría histórica de muestras ensayadas fuera de temporada.
"""

FICHAS["PLT-CAJ-001"] = """### Ficha PLT-CAJ-001: Validación de Formato y Valor Positivo de Nro de Caja

**Regla atómica:** Exige que el identificador de caja portatestigo sea un número entero positivo mayor a cero o un rango textual ascendente válido (ej. `34-35`, `34 - 35`, `34/35`).

**Usado en filas de hoja:** `nro_caja.FMT.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:61-83, 498-500` (código `CAT_PLT_CAJA_INVALIDA`) | `not is_valid_caja(caja_raw)` (rechaza nulos, negativos, ceros o rangos descendentes) | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:118, 147`: Prueba cajas válidas `Nro Caja = 1`.

**Decisiones acopladas:**
- Vinculado a la consistencia de almacenamiento en `plt.EnsayoPLT.NroCaja`.
"""

FICHAS["PLT-DUP-001"] = """### Ficha PLT-DUP-001: Detección de Muestra Duplicada en el Sondaje

**Regla atómica:** Impide que dos o más filas de ensayo dentro del mismo sondaje posean el mismo código de muestra (`Taladro + Nro Muestra`).

**Usado en filas de hoja:** `nro_muestra.DUP.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:376-386` (código `CAT_PLT_MUESTRA_DUPLICADA`) | `sample_key in seen_samples` donde `sample_key = (t_clean, m_clean)` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Cobertura de unicidad de muestras `M1` y `M2`.

**Decisiones acopladas:**
- Evita la colisión de claves unívocas en base de datos (`plt.EnsayoPLT.CodigoMuestra`).
"""

FICHAS["PLT-DUP-002"] = """### Ficha PLT-DUP-002: Detección de Mismo Intervalo Físico Ensayado Múltiples Veces

**Regla atómica:** Detecta si exactamente el mismo tramo físico `[From - To]` de un taladro ha sido ensayado y reportado más de una vez en el conjunto de datos.

**Usado en filas de hoja:** `from_m.DUP.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:388-398` (código `CAT_PLT_TRAMO_DUPLICADO`) | `int_key in seen_intervals` donde `int_key = (t_clean, round(from, 3), round(to, 3))` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Validación de aislamiento de intervalos físicos.

**Decisiones acopladas:**
- Vinculado a `PLT-TOP-001` (solapamiento topológico de tramos).
"""

FICHAS["PLT-TOP-001"] = """### Ficha PLT-TOP-001: Detección de Intervalos Físicos de Testigo Solapados o Cruzados

**Regla atómica:** Detecta inconsistencias topológicas donde el límite inicial de una muestra es menor al límite final de la muestra precedente (`curr_from < prev_to - 0.005`) dentro del mismo taladro, admitiendo una tolerancia de 5 milímetros.

**Usado en filas de hoja:** `from_m.TOP.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:404-416` (código `CAT_PLT_TRAMOS_CRUZADOS`) | `curr["from"] < (prev["to"] - 0.005)` y no idénticos | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Auditoría de ordenamiento secuencial por profundidad.

**Decisiones acopladas:**
- Asegura la coherencia métrica tridimensional para modelos de distribución de resistencia de roca.
"""

FICHAS["PLT-GEO-001"] = """### Ficha PLT-GEO-001: Coherencia Geométrica de Muestra (From < To y Límites Positivos)

**Regla atómica:** Exige que la profundidad inicial `From` sea no negativa (`From >= 0`) y que la profundidad final `To` sea estrictamente mayor a `From` (`To > From`).

**Usado en filas de hoja:** `from_m.LIM.1`, `to_m.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:543-550` (código `CAT_PLT_TRAMO_MUESTRA_INCONGRUENTE`) | `from_f < 0` o `to_f <= from_f` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:594-607` (`PLT_FROM_MAYOR_TO`) | `from >= to || from < 0` | `CRITICA` | MISMA CONDICIÓN (bloquea guardado en UI) | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:123-124`: Ensayo conforme con `From=1.0, To=1.15`.

**Decisiones acopladas:**
- Afecta directamente el cálculo derivado de `PLT-DIM-002` (`long_de_muestra_mm`).
"""

FICHAS["PLT-GEO-002"] = """### Ficha PLT-GEO-002: Coherencia de Corrida PLT (Corrida Desde < Corrida Hasta)

**Regla atómica:** Exige que la cota inicial de corrida sea no negativa (`Corrida Desde >= 0`) y que la cota final sea estrictamente mayor a la inicial (`Corrida Hasta > Corrida Desde`).

**Usado en filas de hoja:** `corrida_desde.LIM.1`, `corrida_hasta.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:533-540` (código `CAT_PLT_CORRIDA_INCONGRUENTE`) | `c_desde_f < 0` o `c_hasta_f <= c_desde_f` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:121-122`: Corrida conforme `Corrida Desde = 0.0, Corrida Hasta = 3.0`.

**Decisiones acopladas:**
- Vinculado al cálculo de `PLT-GEO-003` (`long_de_corrida_m`).
"""

FICHAS["PLT-GEO-003"] = """### Ficha PLT-GEO-003: Discrepancia en Longitud de Corrida (Hasta − Desde)

**Regla atómica:** Verifica que la longitud de corrida registrada coincida con la diferencia aritmética `Corrida Hasta − Corrida Desde` con una tolerancia máxima de 2 centímetros (`abs(long_c - expected_long_c) > 0.02`).

**Usado en filas de hoja:** `long_de_corrida_m.CAL.1`, `long_de_corrida_m.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:566-573` (código `CAT_PLT_LONGITUD_CORRIDA_INCONGRUENTE`) | `abs(long_c_f - (c_hasta_f - c_desde_f)) > 0.02` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:115` / `pltColumns.tsx:224-232` | `row.long_de_corrida_m = parseFloat((c_hasta - c_desde).toFixed(2))` de solo lectura | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend calcula automáticamente, backend audita con tolerancia 2cm) | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Pipeline de validación de corridas.

**Decisiones acopladas:**
- Sincronizado con la lógica de corridas de `02_LOGUEO_GENERAL_LGG.md`.
"""

FICHAS["PLT-CNT-001"] = """### Ficha PLT-CNT-001: Contención Geométrica de Muestra Dentro de Corrida PLT

**Regla atómica:** Exige que el intervalo de la muestra ensayada `[From, To]` esté físicamente contenido dentro de los límites de la corrida perforada reportada en la planilla (`from >= c_desde - 0.01` y `to <= c_hasta + 0.01`).

**Usado en filas de hoja:** `from_m.CNT.1`, `to_m.CNT.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:552-557` (código `CAT_PLT_MUESTRA_FUERA_CORRIDA`) | `not ((from_f >= c_desde_f - 0.01) and (to_f <= c_hasta_f + 0.01))` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:121-124`: Muestra `[1.0, 1.15]` contenida en corrida `[0.0, 3.0]`.

**Decisiones acopladas:**
- Afecta la consistencia de `PLT-VER-001` (`verif_corrida`).
"""

FICHAS["PLT-VER-001"] = """### Ficha PLT-VER-001: Inconsistencia entre Texto Verif. Corrida y Estado Físico Real

**Regla atómica:** Exige concordancia estricta entre el texto reportado en `Verif. corrida` (`OK` / `ERROR`) y la contención geométrica física real de la muestra dentro de la corrida reportada.

**Usado en filas de hoja:** `verif_corrida.CAL.1`, `verif_corrida.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:558-565` (código `CAT_PLT_VERIF_CORRIDA_INCONGRUENTE`) | `verif_c_str not in ("OK", "SI", "ERROR", ...)` o discrepante de contención | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `usePltState.ts:118` / `pltColumns.tsx:206-220` | `row.verif_corrida = isContained ? "OK" : "Error"` con tooltip reactivo e ícono Check/X | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Pipeline de coherencia lógica.

**Decisiones acopladas:**
- Determina el valor almacenado en `plt.EnsayoPLT.MuestraValidaAncho`.
"""

FICHAS["PLT-COO-001"] = """### Ficha PLT-COO-001: Rango Numérico Válido de Coordenadas UTM y Elevación

**Regla atómica:** Exige que las coordenadas espaciales `Este`, `Norte` y `Elevación` sean valores numéricos estrictamente positivos (`Este > 0`, `Norte > 0`, `Elevacion > 0`).

**Usado en filas de hoja:** `este_m.RNG.1`, `norte_m.RNG.1`, `elevacion_msnm.RNG.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:575-592` (códigos `CAT_PLT_COORD_ESTE_RANGO`, `CAT_PLT_COORD_NORTE_RANGO`, `CAT_PLT_ELEVACION_RANGO`) | `este_f <= 0` o `norte_f <= 0` o `cota_f <= 0` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Cobertura de coordenadas geográficas.

**Decisiones acopladas:**
- Afecta la consistencia espacial en el SIG y la persistencia en `plt.EnsayoPLT`.
"""

FICHAS["PLT-COO-002"] = """### Ficha PLT-COO-002: Proximidad Espacial de Coordenadas PLT Respecto al Collar

**Regla atómica:** Advierte si las coordenadas declaradas para el ensayo se distancian más de 500 metros en el plano horizontal (`abs(este - collar_este) > 500` o `abs(norte - collar_norte) > 500`) o más de 2500 metros en cota vertical respecto al collar del taladro.

**Usado en filas de hoja:** `este_m.PROX.1`, `norte_m.PROX.1`, `elevacion_msnm.PROX.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Motor QAQC (Frontend) | `qaQcRules.ts:757-800` (`PLT_ESTE_LEJOS_COLLAR`, `PLT_NORTE_LEJOS_COLLAR`, `PLT_ELEVACION_LEJOS_COLLAR`) | Distancia planar horizontal > 500 m o vertical > 2500 m | `ADVERTENCIA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `frontend/src/utils/qaQcRules.ts`: Pruebas de proximidad geométrica respecto al collar.

**Decisiones acopladas:**
- Depende de la correcta definición previa del collar en `01_COLLAR_Y_SURVEY.md`.
"""

FICHAS["PLT-CAT-001"] = """### Ficha PLT-CAT-001: Catálogo Oficial de Tipos de Ensayo (D, A, B)

**Regla atómica:** Exige que la modalidad de ensayo pertenezca al catálogo normativo oficial: `D` (Diametral), `A` (Axial), `B` (Bloques) o sus nombres canónicos completos.

**Usado en filas de hoja:** `tipo_de_ensayo.CAT.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:603-605` (código `CAT_PLT_TIPO_ENSAYO_INVALIDO`) | `tipo_ensayo_str not in VALID_ENSAYO_TYPES` (`{"D", "A", "B", "DIAMETRAL", ...}`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `pltColumns.tsx:265-272` | Selector desplegable con opciones fijas `['D', 'A', 'B', 'I']` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:125, 154`: Prueba ensayo tipo `D` (Diametral).

**Decisiones acopladas:**
- Afecta la determinación de fórmulas de área equivalente y esbeltez ISRM.
"""

FICHAS["PLT-CAT-002"] = """### Ficha PLT-CAT-002: Catálogo Oficial de Diámetros de Perforación (HQ, HQ3, NQ, PQ, BQ)

**Regla atómica:** Exige que la nominación de diámetro pertenezca a la serie geomecánica oficial (`HQ`, `HQ3`, `HQ-3`, `NQ`, `NQ3`, `PQ`, `PQ3`, `BQ`, `BQ3`) y autocompleta su diámetro nominal en milímetros.

**Usado en filas de hoja:** `diametro_taladro_nominacion.CAT.1`, `diametro_taladro_nominacion.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:609-611` (código `CAT_PLT_NOMINACION_INVALIDA`) | `nom_str not in VALID_NOMINATIONS` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `pltColumns.tsx:274-281` / `usePltState.ts:74-81` | Selector desplegable `['BQ', 'NQ', 'HQ', 'PQ']` con mapeo nominal bidireccional a `d_mm` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:126, 155`: Validación de broca `HQ`.

**Decisiones acopladas:**
- Asigna el diámetro de cálculo `d_mm` (`PLT-DIM-001`).
"""

FICHAS["PLT-DIM-001"] = """### Ficha PLT-DIM-001: Diámetro de Testigo D Estrictamente Positivo

**Regla atómica:** Exige que el diámetro físico `D (mm)` del testigo sea un valor numérico estrictamente mayor a cero (`D > 0`).

**Usado en filas de hoja:** `d_mm.LIM.1`, `d_mm.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:615-617` (código `CAT_PLT_DIAMETRO_RANGO`) | `d_f is None or d_f <= 0` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `pltColumns.tsx:405-411` / `usePltState.ts:77-81` | Control reactivo que sincroniza `d_mm` con la broca y restringe mínimos | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:127, 156`: Verifica `D = 61.1 mm` (broca HQ).

**Decisiones acopladas:**
- Variable crítica en el denominador del cálculo de `Is` (`PLT-CAL-002`), en `Fact. Corr` (`PLT-CAL-003`) y en la esbeltez (`PLT-DIM-003`).
"""

FICHAS["PLT-DIM-002"] = """### Ficha PLT-DIM-002: Longitud de Muestra L Estrictamente Positiva

**Regla atómica:** Exige que la longitud física de la probeta ensayada sea estrictamente positiva (`L > 0`), autocalculándose en el cliente a partir de `(To - From) * 1000`.

**Usado en filas de hoja:** `long_de_muestra_mm.LIM.1`, `long_de_muestra_mm.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:597-599` (código `CAT_PLT_LONGITUD_MUESTRA_RANGO`) | `long_m_f is None or long_m_f <= 0` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:114` / `pltColumns.tsx:252-263` | `row.long_de_muestra_mm = parseFloat(((to - from) * 1000).toFixed(1))` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:128, 157`: Muestra con `L = 75.0 mm`.

**Decisiones acopladas:**
- Influye en el chequeo de esbeltez de `PLT-DIM-003`.
"""

FICHAS["PLT-DIM-003"] = """### Ficha PLT-DIM-003: Criterio de Esbeltez Estándar ISRM (L >= 0.5 * D en Ensayo Diametral)

**Regla atómica:** Exige que para ensayos diametrales la longitud de la probeta cumpla el estándar normativo de esbeltez ISRM `L >= 0.5 * D` para evitar efectos de borde y concentraciones anómalas de esfuerzos en las puntas cónicas.

**Usado en filas de hoja:** `long_de_muestra_mm.ESB.1`, `verif_de_longitud.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:618-627` (código `CAT_PLT_VERIF_LONGITUD_INCONGRUENTE`) | `not (long_m_f >= 0.5 * d_f)` o estado reportado discordante de fórmula ISRM | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:127-128`: Probeta con `D=61.1` y `L=75.0` (`75.0 >= 30.55`) cumple esbeltez.

**Decisiones acopladas:**
- Vinculado a `PLT-DIM-004` (restricción estricta `L < D` en frontend).
"""

FICHAS["PLT-DIM-004"] = """### Ficha PLT-DIM-004: Restricción Crítica de Testigo Menor a un Diámetro (L < D)

**Regla atómica:** Advierte en la interfaz de usuario cuando una probeta posee una longitud inferior a un diámetro completo (`L < D`), marcando verificación como errónea en la grilla interactiva.

**Usado en filas de hoja:** `long_de_muestra_mm.MIN.1`, `verif_de_longitud.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Motor QAQC (Frontend) | `qaQcRules.ts:730-743` (`PLT_LONGITUD_MENOR_D`) | `longMm < dMm && longMm > 0 && dMm > 0` | `ADVERTENCIA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:143` | `row.verif_de_longitud = (long_muestra > d && d > 0) ? "OK" : "Error"` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `frontend/src/utils/qaQcRules.ts`: Pruebas de validación de dimensiones de probetas en UI.

**Decisiones acopladas:**
- Discrepancia consciente respecto al umbral permisivo de backend (`0.5 * D`). Si el usuario aprueba unificar, se debe alinear a `0.5 * D`.
"""

# ==============================================================================
# FICHAS PARTE 2: PLT-LIT-001 a GEN-BD-005
# ==============================================================================

FICHAS["PLT-LIT-001"] = """### Ficha PLT-LIT-001: Pertenencia de Litología 1 a Catálogo Litológico Canónico SSOT

**Regla atómica:** Exige que el código de Litología 1 pertenezca estrictamente al catálogo oficial SSOT de la operación minera (Ferrobamba o Chalcobamba), evitando códigos no autorizados o abreviaturas libres.

**Usado en filas de hoja:** `litologia_1.CAT.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:633-635` / `rules_plt_regulares.py:178-251, 257-404` (código `CAT_PLT_LITO1_INVALIDA`) | `lito1_str` no encontrado en catálogos SSOT oficiales de Ferrobamba o Chalcobamba | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `pltColumns.tsx:283-316` | Selector desplegable poblado con `LITO1_OPTIONS` del catálogo maestro | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:24-28, 50-106`: Valida que más de 110 litologías canónicas de ambos proyectos se encuentren cargadas y resuelvan correctamente.

**Decisiones acopladas:**
- Base fundamental para la resolución de la cascada litológica (`PLT-LIT-002`) y Factor K (`PLT-CAL-006`).
"""

FICHAS["PLT-LIT-002"] = """### Ficha PLT-LIT-002: Combinación Litológica Válida en Cascada Geomecánica

**Regla atómica:** Exige que la terna litológica `(Lito 1, Lito 2, Lito 3)` forme una combinación petrográfica y geomecánica admisible según la matriz de cascada litológica SSOT.

**Usado en filas de hoja:** `litologia_2.CAS.1`, `litologia_3.CAS.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rules_plt_regulares.py:417-554` (código `CAT_PLT_LITOLOGIA_COMBINACION_INVALIDA`) | `resolve_expected_k_and_type(l1, l2, l3)` retorna `(None, None)` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:121-135` | `resolveLithologyCascade` resuelve la terna y ajusta valores dependientes | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:50-106`: Valida combinaciones como `MZH/MZH/MZH_1`, `DI/DI/DIO_1` y `LMT/GSK/LMT_M`.

**Decisiones acopladas:**
- Determina automáticamente el grupo geológico (`PLT-LIT-003`) y el Factor K canónico (`PLT-CAL-006`).
"""

FICHAS["PLT-LIT-003"] = """### Ficha PLT-LIT-003: Compatibilidad y Pertenencia a Grupos Geológicos Oficiales

**Regla atómica:** Exige que el grupo geológico pertenezca a los 5 grupos admitidos (`INTRUSIVOS`, `SEDIMENTARIOS`, `METAMORFICAS`, `BRECHAS`, `ENDOSKARN`) y sea geológicamente compatible con la roca ensayada, admitiendo flexibilidad para Skarns.

**Usado en filas de hoja:** `tipo_litologico.CAT.1`, `tipo_litologico.CON.1`, `tipo_litologico.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:636-656` (códigos `CAT_PLT_TIPO_LITOLOGICO_INVALIDO`, `CAT_PLT_TIPO_LITOLOGICO_INCONGRUENTE`) | Grupo no pertenece al mapa canónico o `not are_geologic_groups_compatible(norm_tipo_lito, exp_grupo)` | `ALERTA` / `ADVERTENCIA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:109, 133` / `pltColumns.tsx:392-402` | Autocompletado reactivo de solo lectura derivado de la cascada litológica | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:50-106`: Verifica compatibilidad de Skarns con rocas metamórficas e intrusivas.

**Decisiones acopladas:**
- Afecta los agrupamientos de resistencia en reportes consolidados y análisis geomecánicos.
"""

FICHAS["PLT-CAR-001"] = """### Ficha PLT-CAR-001: Fuerza de Carga P Estrictamente Positiva y en Rango Operacional

**Regla atómica:** Exige que la fuerza de ruptura aplicada por el manómetro `P instr (kN)` sea estrictamente positiva (`P > 0`) y no supere la capacidad operativa máxima de los equipos (`P <= 100 kN`).

**Usado en filas de hoja:** `p_instr_kn.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:661-663` (código `CAT_PLT_FUERZA_P_RANGO`) | `p_f is None or p_f <= 0` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:745-755` (`PLT_P_INSTR_INVALIDO`) | `val <= 0 || val > 100` | `CRITICA` | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend restringe techo de 100 kN) | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:133, 162`: Prueba cargas conformes de `P = 20.0 kN`.

**Decisiones acopladas:**
- Variable directa en el numerador del cálculo de `Is` (`PLT-CAL-002`).
"""

FICHAS["PLT-CAR-002"] = """### Ficha PLT-CAR-002: Detección de Carga P Repetida Continuamente (Copia de Laboratorio)

**Regla atómica:** Detecta lecturas repetitivas idénticas de fuerza de carga `P` de manera continuada en el taladro para alertar sobre posibles errores de copiado o fallas en el manómetro.

**Usado en filas de hoja:** `p_instr_kn.REP.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:152-154` (código `CAT_PLT_CARGA_REPETIDA`) | Secuencias anómalas continuas de carga P idéntica en filas adyacentes | `ADVERTENCIA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py`: Auditoría de dispersión de mediciones de fuerza.

**Decisiones acopladas:**
- Salvaguarda de aseguramiento de calidad QA/QC contra datos fabricados o viciados.
"""

FICHAS["PLT-CAT-003"] = """### Ficha PLT-CAT-003: Catálogo Oficial de Modos de Rotura (M, E, C)

**Regla atómica:** Exige que el modo de rotura registrado pertenezca al catálogo normativo de fracturamiento: `M` (Matriz de roca intacta), `E` (A través de estructura preexistente) o `C` (Combinada / Mixta).

**Usado en filas de hoja:** `tipo_rotura_code.CAT.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:667-669` (código `CAT_PLT_TIPO_ROTURA_INVALIDO`) | `rotura_str not in VALID_FRACTURE_TYPES` (`{"M", "E", "C", "M-E", ...}`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:637-649` (`PLT_TIPO_ROTURA_INVALIDO`) | `!['M', 'E', 'C', '-1'].includes(val)` | `CRITICA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:134, 163`: Prueba fractura tipo `M`.

**Decisiones acopladas:**
- Si el modo es `E`, la resistencia obtenida no representa la matriz sino la debilidad estructural. Condiciona la exigencia de `PLT-CAT-004`.
"""

FICHAS["PLT-CAT-004"] = """### Ficha PLT-CAT-004: Catálogo Oficial de Dirección de Rotura (Pa, Pe, NA)

**Regla atómica:** Exige que la dirección de rotura pertenezca al catálogo normativo: `Pa` (Paralela a estructuras), `Pe` (Perpendicular a estructuras) o `NA` (No Aplica).

**Usado en filas de hoja:** `direccion_rotura_code.CAT.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:674-676` (código `CAT_PLT_DIRECCION_ROTURA_INVALIDA`) | `dir_str not in VALID_ROTURA_DIRECTIONS` (`{"PA", "PE", "NA", ...}`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `pltColumns.tsx:453-460` | Selector desplegable con opciones fijas `['Pa', 'Pe', 'NA']` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:135, 164`: Prueba dirección `NA`.

**Decisiones acopladas:**
- Afecta la caracterización de anisotropía mecánica del macizo rocoso.
"""

FICHAS["PLT-CAL-001"] = """### Ficha PLT-CAL-001: Detección de Errores de Celda de Excel (#VALUE!, #REF!, #DIV/0!)

**Regla atómica:** Detecta y reporta celdas corruptas en la planilla de importación que contienen cadenas de error nativas de Excel (`#VALUE!`, `#REF!`, `#DIV/0!`, `#N/A`, `#NAME?`).

**Usado en filas de hoja:** `is_mpa.ERR.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:56, 138-140` (código `CAT_PLT_FORMULA_ERROR`) | Cadena de celda coincide con patrones de error de fórmula de Excel | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/app/core/validator_plt_regulares.py`: Función `clean_str` depura y aísla celdas con errores matemáticos.

**Decisiones acopladas:**
- Previene excepciones no controladas en el motor numérico al auditar archivos dañados.
"""

FICHAS["PLT-CAL-002"] = """### Ficha PLT-CAL-002: Consistencia Matemática de Índice de Carga Puntual Is (P*1000 / D^2)

**Regla atómica:** Exige que el índice de carga puntual registrado `Is (MPa)` coincida con la fórmula física `(P * 1000) / D^2` con una tolerancia máxima admisible de 0.05 MPa.

**Usado en filas de hoja:** `is_mpa.CAL.1`, `is_mpa.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:688-697` (código `CAT_PLT_IS_INCONGRUENTE`) | `abs(is_f - ((p_f * 1000.0) / (d_f ** 2))) > 0.05` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:147, 154` / `pltColumns.tsx:468-480` | `row.is_mpa = parseFloat(((p * 1000) / (d * d)).toFixed(2))` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:137, 166`: Probeta con P=20.0, D=61.1 calcula `Is = 5.36 MPa`.

**Decisiones acopladas:**
- Base para el cálculo subsiguiente de `Is(50)` (`PLT-CAL-004`).
"""

FICHAS["PLT-CAL-003"] = """### Ficha PLT-CAL-003: Consistencia Matemática de Factor de Corrección F (D / 50)^0.45

**Regla atómica:** Exige que el factor de corrección dimensional por diámetro estándar `Fact. Corr (F)` coincida con la fórmula normalizada `(D / 50)^0.45` con una tolerancia de 0.02.

**Usado en filas de hoja:** `fact_corr.CAL.1`, `fact_corr.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:698-707` (código `CAT_PLT_FACTOR_F_INCONGRUENTE`) | `abs(fact_f - ((d_f / 50.0) ** 0.45)) > 0.02` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:148, 155` / `pltColumns.tsx:482-496` | `row.fact_corr = parseFloat((Math.pow(d / 50.0, 0.45)).toFixed(3))` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:138, 167`: Testigo HQ (61.1 mm) calcula `Fact. Corr = 1.09` (1.094).

**Decisiones acopladas:**
- Factor multiplicador directo en el cálculo de `Is(50)` (`PLT-CAL-004`).
"""

FICHAS["PLT-CAL-004"] = """### Ficha PLT-CAL-004: Consistencia Matemática de Is(50) y Detección de Valores Anómalos

**Regla atómica:** Exige que el índice normalizado a 50 mm `Is(50)` coincida con el producto `Is * Fact.Corr` con tolerancia de 0.05 MPa, alertando en UI si se registran valores anómalos fuera del rango operacional de 0 a 25 MPa.

**Usado en filas de hoja:** `is_50_mpa.CAL.1`, `is_50_mpa.RNG.1`, `is_50_mpa.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:708-719` (código `CAT_PLT_IS50_INCONGRUENTE`) | `abs(is50_f - (eff_is * eff_f)) > 0.05` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:609-621` (`PLT_IS50_ANOMALO`) | `val <= 0 || val > 25` | `ADVERTENCIA` | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend audita límites operacionales) | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:149, 158` / `pltColumns.tsx:498-511` | Autocálculo reactivo con precisión continua `is_raw * fact_corr_raw` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:139, 168`: Ensayo conforme calcula `Is(50) = 5.86 MPa`.

**Decisiones acopladas:**
- Multiplicando directo junto al Factor K para el cálculo final de `UCS` (`PLT-CAL-007`).
"""

FICHAS["PLT-CAL-005"] = """### Ficha PLT-CAL-005: Rango Físico Admisible de Factor K [5.0 a 30.0]

**Regla atómica:** Exige que el coeficiente geomecánico `Factor K` se encuentre dentro del rango empírico aceptado internacionalmente para rocas duras y blandas entre 5.0 y 30.0 (`5.0 <= k <= 30.0`).

**Usado en filas de hoja:** `factor_k.RNG.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:726-727` (código `CAT_PLT_FACTOR_K_RANGO`) | `k_f is None or not (5.0 <= k_f <= 30.0)` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:50-106`: Cobertura de factores K canónicos (7.60 a 16.83).

**Decisiones acopladas:**
- Evita factores desproporcionados que distorsionen el UCS hacia valores imposibles.
"""

FICHAS["PLT-CAL-006"] = """### Ficha PLT-CAL-006: Asignación de Factor K Canónico por Cascada Litológica SSOT

**Regla atómica:** Exige que el Factor K digitado coincida con el valor canónico oficial asignado por la cascada litológica SSOT del proyecto (Ferrobamba o Chalcobamba) con una tolerancia de 0.05 (`abs(k - exp_k) <= 0.05`).

**Usado en filas de hoja:** `factor_k.CAS.1`, `factor_k.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:728-732` (código `CAT_PLT_FACTOR_K_INCONGRUENTE`) | `exp_k is not None and abs(k_f - exp_k) > 0.05` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:109-110, 134` / `pltColumns.tsx:513-525` | `row.factor_k = resCascade.k` asignación automática SSOT en celda | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:108-185`: Prueba que en Chalcobamba `MZH/MZH/MZH` con K=11.62 es conforme, mientras que en Ferrobamba levanta `CAT_PLT_FACTOR_K_INCONGRUENTE` porque espera 9.31.

**Decisiones acopladas:**
- Factor multiplicador crítico del cálculo de `UCS` (`PLT-CAL-007`).
"""

FICHAS["PLT-CAL-007"] = """### Ficha PLT-CAL-007: Consistencia Matemática de Resistencia a Compresión Simple UCS

**Regla atómica:** Exige que la resistencia estimada a compresión simple `UCS (MPa)` coincida con la fórmula `Is(50) * Factor K` con tolerancia de 0.1 MPa, y no exceda el límite físico máximo de 400 MPa.

**Usado en filas de hoja:** `ucs.CAL.1`, `ucs.RNG.1`, `ucs.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:734-743` (código `CAT_PLT_UCS_INCONGRUENTE`) | `abs(ucs_f - (eff_is50 * effective_k)) > 0.1` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:623-635` (`PLT_UCS_FUERA_RANGO`) | `ucs <= 0 || ucs > 400` | `CRITICA` | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend audita techo geomecánico de 400 MPa) | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:151, 161` / `pltColumns.tsx:528-540` | Autocálculo reactivo con 2 decimales `row.ucs = parseFloat(ucs_raw.toFixed(2))` | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:140-141`: Prueba `UCS = 68.09 MPa` (`5.86 * 11.62`).

**Decisiones acopladas:**
- Parámetro principal que determina la clasificación geomecánica ISRM (`PLT-CAL-008`).
"""

FICHAS["PLT-CAL-008"] = """### Ficha PLT-CAL-008: Concordancia entre Grado de Resistencia ISRM y UCS Calculado

**Regla atómica:** Exige que el índice cualitativo de resistencia `ISRM Indice R` corresponda exactamente al intervalo oficial de la escala ISRM según el valor de UCS (`Suelo: <=0.25`, `R0: 0.25-1`, `R1: 1-5`, `R2: 5-25`, `R3: 25-50`, `R4: 50-100`, `R5: 100-250`, `R6: >250 MPa`).

**Usado en filas de hoja:** `isrm_indice_r.CAL.1`, `isrm_indice_r.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:744-754` (código `CAT_PLT_RESISTENCIA_ISRM_INCONGRUENTE`) | `isrm_str != expected_isrm` según función `get_isrm_grade(eff_ucs)` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor Reactivo (Frontend) | `usePltState.ts:34-43, 162` / `pltColumns.tsx:543-560` | `resolveIsrmIndex(row.ucs)` clasifica automáticamente en celda | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/test_multi_project_plt.py:142, 171`: UCS de 68.09 MPa y 54.56 MPa clasifican como `R4`.

**Decisiones acopladas:**
- Se compara directamente contra la dureza estimada en campo en `PLT-LGG-005`.
"""

FICHAS["PLT-LGG-001"] = """### Ficha PLT-LGG-001: Verificación de Existencia de Corrida PLT en Logueo General LGG

**Regla atómica:** Verifica en auditoría cruzada que la corrida perforada reportada en PLT o la profundidad de la muestra exista en el logueo general oficial (LGG).

**Usado en filas de hoja:** `taladro.CRU.1`, `corrida_desde.CRU.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Auditoría Geomecánica (Backend) | `validator_plt_regulares.py:758-762, 776-778` (código `CAT_PLT_CORRIDA_NO_EXISTE_LGG`) | Taladro no encontrado en LGG o tramo no presente en corridas registradas | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:651-666` (`PLT_INTERVALO_HUERFANO`) | `!corridas.some(c => c.de <= from && to <= c.a)` | `CRITICA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/app/core/validator_plt_regulares.py:873-904`: Indexación de corridas LGG para auditoría cruzada.

**Decisiones acopladas:**
- Asegura la consistencia entre el registro geológico de testigos y los ensayos mecánicos de laboratorio.
"""

FICHAS["PLT-LGG-002"] = """### Ficha PLT-LGG-002: Contención Geométrica de Muestra PLT en Corridas de LGG

**Regla atómica:** Exige que el tramo físico de la probeta `[From, To]` no se salga de los límites de la corrida geológica correspondiente en el logueo general (LGG).

**Usado en filas de hoja:** `from_m.CRU.1`, `to_m.CRU.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Auditoría Geomecánica (Backend) | `validator_plt_regulares.py:767-775` (código `CAT_PLT_MUESTRA_FUERA_DE_CORRIDA`) | Muestra solapa parcialmente una corrida de LGG pero excede sus cotas | `ALERTA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:668-686` (`PLT_INTERVALO_FUERA_CORRIDA`) | Muestra excede cotas de corrida asociada en LGG | `CRITICA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/app/core/validator_plt_regulares.py`: Cobertura de contención geométrica intermodular.

**Decisiones acopladas:**
- Sincronizado con la regla de contención de discontinuidades de `03_LOGUEO_ESTRUCTURAL.md`.
"""

FICHAS["PLT-LGG-003"] = """### Ficha PLT-LGG-003: Discrepancia en Cotas Métricas de Corrida PLT vs LGG

**Regla atómica:** Advierte si la cota final de corrida reportada en PLT no termina exactamente igual que la corrida correspondiente de LGG (`abs(c_hasta - lgg_h) > 0.05 m`).

**Usado en filas de hoja:** `corrida_hasta.CRU.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Auditoría Geomecánica (Backend) | `validator_plt_regulares.py:785-789` (código `CAT_PLT_CORRIDA_DIFIERE_LGG`) | `c_hasta_f is not None and abs(c_hasta_f - lgg_h) > 0.05` | `ADVERTENCIA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/app/core/validator_plt_regulares.py`: Detección de discrepancias de corrida en modo cruzado.

**Decisiones acopladas:**
- Afecta la coherencia de metrajes entre planillas de perforación y planillas de ensayo.
"""

FICHAS["PLT-LGG-004"] = """### Ficha PLT-LGG-004: Discrepancia en Combinación Litológica Muestra PLT vs LGG

**Regla atómica:** Advierte si la combinación litológica registrada para la probeta en PLT (`Lito 1`, `Lito 2` o `Lito 3`) difiere de la litología descrita por el geólogo en la corrida de LGG para ese mismo tramo.

**Usado en filas de hoja:** `litologia_1.CRU.1`, `litologia_2.CRU.1`, `litologia_3.CRU.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Auditoría Geomecánica (Backend) | `validator_plt_regulares.py:799-815` (código `CAT_PLT_COMBINACION_LITO_DISCORDANTE_LGG`) | `p_l1 != g_l1` o `p_l2 != g_l2` o `p_l3 != g_l3` (cascada con prioridades 1, 2 y 3) | `ADVERTENCIA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:688-706` (`PLT_LITOLOGIA_DISCREPA`) | `pltLito1 !== lggLito1` | `ADVERTENCIA` | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend audita Lito 1) | Activa |

**Evidencia de tests:**
- `backend/app/core/validator_plt_regulares.py`: Cascada de comparación litológica priorizada.

**Decisiones acopladas:**
- Si se corrige la litología en LGG, debe reevaluarse la litología del ensayo PLT para actualizar el Factor K canónico.
"""

FICHAS["PLT-LGG-005"] = """### Ficha PLT-LGG-005: Discrepancia Geomecánica entre Dureza ISRM Estimada y UCS de Laboratorio

**Regla atómica:** Advierte cuando la dureza de campo (ISRM R0-R6) estimada visualmente en LGG difiere en más de un grado geológico respecto a la dureza medida en el ensayo PLT (`abs(pltNum - lggNum) > 1`).

**Usado en filas de hoja:** `isrm_indice_r.CRU.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Auditoría Geomecánica (Backend) | `validator_plt_regulares.py:816-824` (código `CAT_PLT_DUREZA_DIFIERE_LGG`) | `lgg_isrm != plt_isrm` (para grados R0 a R6) | `ADVERTENCIA` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `qaQcRules.ts:708-728` (`PLT_DISCREPANCIA_GEOMECANICA`) | `Math.abs(pltNum - lggNum) > 1` (tolera 1 grado de diferencia) | `ADVERTENCIA` | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend tolera diferencia de 1 grado) | Activa |

**Evidencia de tests:**
- `frontend/src/utils/qaQcRules.ts`: Pruebas de tolerancia geológica de dureza entre campo y laboratorio.

**Decisiones acopladas:**
- Permite calibrar la precisión del logueador visual frente a ensayos destructivos de laboratorio.
"""

FICHAS["PLT-TRN-001"] = """### Ficha PLT-TRN-001: Motor de Cálculo Reactivo y Autocompletado Inteligente en Grilla UI

**Regla atómica:** Mecanismo cliente en `usePltState.ts` que co-sincroniza diámetro y broca, autocompleta corridas y litología desde LGG al ingresar profundidades, resuelve en tiempo real la cascada litológica SSOT para Factor K y grupo geológico, y calcula en tiempo real los 6 parámetros derivados (`Is`, `Fact. Corr`, `Is(50)`, `UCS`, `ISRM`, `Longitud`).

**Usado en filas de hoja:** `ensayo_bd.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Motor Reactivo (Frontend) | `usePltState.ts:45-173` | Disparado reactivamente en `handleCellChange` ante cualquier edición en la grilla | Informativo | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `frontend/src/features/plt/usePltState.ts`: Suite de pruebas funcionales de grilla PLT.

**Decisiones acopladas:**
- Afecta la sincronización inmediata de datos entre el formulario web y el estado de Redux/React.
"""

FICHAS["GEN-BD-005"] = """### Ficha GEN-BD-005: Restricciones de Integridad Física en Base de Datos para plt.EnsayoPLT

**Regla atómica:** Restricciones de integridad referencial y tipos de datos físicos en la tabla de ensayos de rotura `plt.EnsayoPLT`: Clave primaria subrogada autoincremental `EnsayoPLT_ID`, claves foráneas hacia `dbo.Campañas`, `dbo.Sondajes`, `dbo.Litologias` y catálogos de rotura (`cat.TipoEnsayoPLT`, `cat.TipoFracturaPLT`, `cat.FactorK_PLT`).

**Usado en filas de hoja:** `observaciones.OPC.1`, `ensayo_bd.GEN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Base de Datos SQL | `backend/app/models.py:300-346` (modelo `EnsayoPLT`) | PK `EnsayoPLT_ID`, FKs NOT NULL (`CampañaID`), NOT NULLs (`CodigoMuestra`, `FechaRegistro`, `OrigenPLT`), 30+ columnas NULLABLE | `BLOQUEO` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/app/models.py:300-346`: Esquema SQLAlchemy con mapeo relacional ORM.

**Decisiones acopladas:**
- Cualquier alteración en tipos o nombres de columna impacta en las migraciones de base de datos y la persistencia de ensayos.
"""
