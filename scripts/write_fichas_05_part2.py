# -*- coding: utf-8 -*-
"""
write_fichas_05_part2.py
Anexa las Fichas 23 a 44 (PLT-LIT-001 a GEN-BD-005) a data_05_fichas.py.
"""

part2_code = '''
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
'''

with open("Logueo/GEMA-Logueo/scripts/data_05_fichas.py", "a", encoding="utf-8") as f:
    f.write(part2_code)

print("Part 2: 22 fichas appended to data_05_fichas.py.")

