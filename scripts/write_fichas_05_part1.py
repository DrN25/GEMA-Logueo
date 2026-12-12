# -*- coding: utf-8 -*-
"""
write_fichas_05_part1.py
Crea data_05_fichas.py con las primeras 22 fichas (PLT-MAN-001 a PLT-DIM-004).
"""

fichas_code = '''# -*- coding: utf-8 -*-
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
'''

with open("Logueo/GEMA-Logueo/scripts/data_05_fichas.py", "w", encoding="utf-8") as f:
    f.write(fichas_code)

print("Part 1: 22 fichas written to data_05_fichas.py.")

