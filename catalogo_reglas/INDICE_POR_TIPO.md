<!-- GENERADO — no editar a mano -->

# ÍNDICE DE REGLAS POR TIPO Y NATURALEZA FUNCIONAL

> Este documento agrupa las reglas de validación por su propósito operativo y geológico.

---

## Consistencia Física / Cruce Intrafilar (3 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-REL-001](03_LOGUEO_ESTRUCTURAL.md) | Espesor de Relleno Menor o Igual a Abertura con Excepciones (R211_ESP) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [EST-REL-003](03_LOGUEO_ESTRUCTURAL.md) | Alerta de Tipo de Relleno Definido con Abertura Cero (R213_RELL) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [EST-REL-004](03_LOGUEO_ESTRUCTURAL.md) | Alerta de Tipo de Relleno Definido con Espesor Cero | `03_LOGUEO_ESTRUCTURAL.md` | Capa B (Frontend QAQC) |

---

## Consistencia Geológica / Correlación Empírica (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-JRC-003](03_LOGUEO_ESTRUCTURAL.md) | Consistencia Geológica entre Perfil de Forma y Coeficiente JRC10 | `03_LOGUEO_ESTRUCTURAL.md` | Capa B (Frontend QAQC) |

---

## Consistencia Geológica / Cruce Intrafilar (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-REL-002](03_LOGUEO_ESTRUCTURAL.md) | Alerta de Espesor Declarado con Tipo de Relleno Limpio o CWF (R212_RELL) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC) |

---

## Consistencia Local / Ecuación Geométrica (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-004](04_VALIDACION_RMR.md) | Longitud de Corrida en RMR vs Geometría (Hasta - Desde) (R403) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Consistencia Local / Rango Acotado (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-RNG-002](03_LOGUEO_ESTRUCTURAL.md) | Profundidad de Estructura Dentro del Intervalo de Corrida Declarado [de, a] | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC) |

---

## Consistencia de Metadatos / Integridad de Campaña (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [CRU-GEN-001](06_CRUCE_GENERAL_Y_EOH.md) | Nombre de Proyecto No Registrado o Discrepante entre Hojas del Mismo Sondaje | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Coherencia Geométrica (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-003](04_VALIDACION_RMR.md) | Discrepancia en Intervalo Desde/Hasta (de/a) entre RMR y LGG (R402) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Coherencia de Intervalos (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-RUN-001](03_LOGUEO_ESTRUCTURAL.md) | Coincidencia Exacta de Límites de Corrida Asociada con LGG | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC) |

---

## Cruce Intermódulo / Consistencia (3 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [COL-EOH-001](01_COLLAR_Y_SURVEY.md) | Discrepancia de Profundidad Final (EOH) entre Collar y Avance LGG | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [COL-EOH-002](01_COLLAR_Y_SURVEY.md) | Profundidad Final EOH Vacía o No Numérica en Collar | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend) |
| [SUR-DEP-001](01_COLLAR_Y_SURVEY.md) | Lectura de Profundidad de Survey Excede Profundidad Final EOH | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend), Capa B (Frontend QAQC) |

---

## Cruce Intermódulo / Consistencia Cualitativa (3 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-011](04_VALIDACION_RMR.md) | Discrepancia en Grado de Resistencia ISRM RMR vs LGG (R407) | `04_VALIDACION_RMR.md` | Capa A (Backend) |
| [RMR-CRU-014](04_VALIDACION_RMR.md) | Discrepancia en Rugosidad de Junta RMR vs LGG (R414) | `04_VALIDACION_RMR.md` | Capa A (Backend) |
| [RMR-CRU-017](04_VALIDACION_RMR.md) | Discrepancia en Grado de Intemperismo RMR vs LGG (R416) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Consistencia Cuantitativa (6 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-006](04_VALIDACION_RMR.md) | Discrepancia en Recuperación de Testigo (rec_m) RMR vs LGG (R404) | `04_VALIDACION_RMR.md` | Capa A (Backend) |
| [RMR-CRU-007](04_VALIDACION_RMR.md) | Discrepancia en Metraje RQD (rqd_m) RMR vs LGG (R405) | `04_VALIDACION_RMR.md` | Capa A (Backend) |
| [RMR-CRU-008](04_VALIDACION_RMR.md) | Discrepancia en Longitud de Tramo Fracturado (LRF) RMR vs LGG (R412) | `04_VALIDACION_RMR.md` | Capa A (Backend) |
| [RMR-CRU-013](04_VALIDACION_RMR.md) | Discrepancia en Abertura de Discontinuidad RMR vs LGG (R413) | `04_VALIDACION_RMR.md` | Capa A (Backend) |
| [RMR-CRU-016](04_VALIDACION_RMR.md) | Discrepancia en Espesor de Relleno RMR vs LGG (R418) | `04_VALIDACION_RMR.md` | Capa A (Backend) |
| [RMR-CRU-018](04_VALIDACION_RMR.md) | Discrepancia en Coeficiente JRC10 RMR vs LGG (R415) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Consistencia Geológica (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-CRO-001](03_LOGUEO_ESTRUCTURAL.md) | Compatibilidad Litológica entre Discontinuidad y Corrida LGG (R215) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [RMR-CRU-005](04_VALIDACION_RMR.md) | Discrepancia en Combinación Litológica RMR vs LGG (R406) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Consistencia Geomecánica (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-CRO-002](03_LOGUEO_ESTRUCTURAL.md) | Incompatibilidad Geológica: Dureza de Pared Supera Resistencia de Corrida LGG (R214 Cruce) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Consistencia Mineralógica (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-015](04_VALIDACION_RMR.md) | Discrepancia en Tipo de Relleno Mineral RMR vs LGG (R417) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Consistencia Operacional (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-ORI-001](03_LOGUEO_ESTRUCTURAL.md) | Incompatibilidad de Estructura Orientada en Corrida No Orientada Línea 'N' (R222) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Consistencia Tipológica (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-012](04_VALIDACION_RMR.md) | Discrepancia en Tipo de Estructura Geológica Principal RMR vs LGG (R419) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Consistencia de Cierre de Sondaje (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-CRU-001](06_CRUCE_GENERAL_Y_EOH.md) | Cruce Cuádruple de Profundidad Final (EOH) entre LGG, Collar, Survey y Estructural | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend), Capa B (Frontend QAQC) |

---

## Cruce Intermódulo / Consistencia de Conteo (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-010](04_VALIDACION_RMR.md) | Discrepancia en Conteo de Fracturas Naturales RMR vs LGG (R408) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Consistencia de Métricas (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-AVN-003](03_LOGUEO_ESTRUCTURAL.md) | Discrepancia de Avance de Corrida: Estructural vs LGG (R220) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [RMR-CRU-009](04_VALIDACION_RMR.md) | Discrepancia en Frecuencia de Zonas Trituradas (FRF) RMR vs LGG (R409) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Integridad Jerárquica del Proyecto (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-CRU-007](06_CRUCE_GENERAL_Y_EOH.md) | Taladro Huérfano sin LGG (Presente en Estructural o RMR pero Ausente en LGG) | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Integridad Referencial (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-002](04_VALIDACION_RMR.md) | Existencia y Coincidencia Biunívoca de Corrida RMR en LGG (R401 Individual) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Integridad Referencial de Cabecera (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-CRU-002](06_CRUCE_GENERAL_Y_EOH.md) | Ausencia de Registro de Collar para Taladro Registrado en LGG | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Integridad Topológica (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-CNT-001](03_LOGUEO_ESTRUCTURAL.md) | Contención Espacial en Corrida LGG / Profundidad Huérfana | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC) |

---

## Cruce Intermódulo / Integridad de Población (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-CRU-001](04_VALIDACION_RMR.md) | Inconsistencia Global en Conteo Total de Corridas RMR vs LGG (R401 Global) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Integridad de Trayectoria Espacial (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-CRU-003](06_CRUCE_GENERAL_Y_EOH.md) | Ausencia de Registros de Survey para Taladro Registrado en LGG | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Cruce Intermódulo / Límite Físico de Perforación (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-CRU-008](06_CRUCE_GENERAL_Y_EOH.md) | Profundidad en Logueo Estructural Excede el Avance Final Registrado en LGG | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Dominio / Clasificación Geomecánica Oficial (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-CAT-004](03_LOGUEO_ESTRUCTURAL.md) | Catálogo de Resistencia ISRM en Dureza de Pared de Estructura (R223) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Dominio / Pertenencia a Catálogo (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-CAT-001](03_LOGUEO_ESTRUCTURAL.md) | Catálogo Oficial de Tipos de Estructura Geológica | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [EST-CAT-002](03_LOGUEO_ESTRUCTURAL.md) | Catálogo Oficial y Clamping de Forma de Junta (1 a 6 / 1 a 9) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |

---

## Dominio / Pertenencia a Catálogo Mineralógico (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-CAT-005](03_LOGUEO_ESTRUCTURAL.md) | Catálogo Oficial de Minerales de Relleno de Discontinuidad | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Existencia / Integridad Referencial (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [COL-EXI-001](01_COLLAR_Y_SURVEY.md) | Existencia Obligatoria de Cabecera Collar para Taladro Registrado en LGG | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend) |
| [SUR-EXI-001](01_COLLAR_Y_SURVEY.md) | Existencia Obligatoria de Registros Survey para Taladro Registrado en LGG | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend) |

---

## Integridad / Presencia de Información Real (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-MAN-003](03_LOGUEO_ESTRUCTURAL.md) | Detección de Marcador Sin Datos (-1) en Backend (R200_NODATA) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [RMR-MAN-002](04_VALIDACION_RMR.md) | Detección de Centinela Sin Información (-1) en Validación RMR (R102) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Integridad de Serie Temporal / Obligatoriedad de Datos (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-CRU-005](06_CRUCE_GENERAL_Y_EOH.md) | Ausencia Total de Profundidades Válidas en Planilla de Survey | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Inventario Informativo / Integridad de Lote (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-INF-001](06_CRUCE_GENERAL_Y_EOH.md) | Inventario Informativo de Taladros Presentes en Collar/Survey pero Ausentes en LGG (Decisión D8) | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Límite Máximo / Consistencia con Taladro (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-RNG-003](03_LOGUEO_ESTRUCTURAL.md) | Profundidad de Estructura no Puede Superar la Cota Máxima de Sondaje LGG (R216) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [EST-RNG-004](03_LOGUEO_ESTRUCTURAL.md) | Cota Final de Corrida Declarada 'a' no Puede Superar la Cota Máxima de LGG (R216_A) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Obligatoriedad / Integridad (3 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [COL-MAN-001](01_COLLAR_Y_SURVEY.md) | Obligatoriedad de Campos Oficiales en Cabecera Collar | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-MAN-001](02_LOGUEO_GENERAL_LGG.md) | Obligatoriedad de Campos Geomecánicos en Corridas (19 Campos Oficiales) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [SUR-MAN-001](01_COLLAR_Y_SURVEY.md) | Obligatoriedad de Parámetros de Trayectoria y Ausencia Total de Profundidades | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend), Capa B (Frontend QAQC) |

---

## Obligatoriedad / Integridad de Cierre de Sondaje (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-CRU-004](06_CRUCE_GENERAL_Y_EOH.md) | Profundidad Final (EOH) Vacía, Nula o No Numérica en Collar | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Obligatoriedad / Integridad de Importación (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-MAN-002](03_LOGUEO_ESTRUCTURAL.md) | Detección de Campo Obligatorio Vacío en Backend (R200_EMPTY) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Obligatoriedad / Integridad de Interfaz (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-MAN-001](03_LOGUEO_ESTRUCTURAL.md) | Obligatoriedad de Parámetros de Discontinuidad en Frontend (14 Campos) | `03_LOGUEO_ESTRUCTURAL.md` | Capa B (Frontend QAQC) |

---

## Obligatoriedad / Integridad de Plantilla (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [RMR-MAN-001](04_VALIDACION_RMR.md) | Obligatoriedad de Parámetros Geomecánicos en Validación RMR (Celdas Vacías R101) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Otro / No Especificado (40 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [COL-INC-001](01_COLLAR_Y_SURVEY.md) | Valor inicial 90° de la inclinación de cabecera | `01_COLLAR_Y_SURVEY.md` | No catalogada |
| [COL-INC-002](01_COLLAR_Y_SURVEY.md) | Conversión con `parseFloat` de la inclinación de cabecera | `01_COLLAR_Y_SURVEY.md` | No catalogada |
| [COL-NAM-001](01_COLLAR_Y_SURVEY.md) | Exigencia del nombre de taladro en el lector Excel de Collar | `01_COLLAR_Y_SURVEY.md` | No catalogada |
| [COL-NAM-002](01_COLLAR_Y_SURVEY.md) | Consulta de unicidad del nombre al renombrar el taladro | `01_COLLAR_Y_SURVEY.md` | No catalogada |
| [COL-NAM-003](01_COLLAR_Y_SURVEY.md) | Recorte de espacios y conversión a mayúsculas del nombre | `01_COLLAR_Y_SURVEY.md` | No catalogada |
| [COL-TUR-001](01_COLLAR_Y_SURVEY.md) | Selector de turno limitado a D y N | `01_COLLAR_Y_SURVEY.md` | No catalogada |
| [GEN-BD-001](01_COLLAR_Y_SURVEY.md) | Tipos, tamaños y nulabilidad de las columnas en BD (`models.py`) | `01_COLLAR_Y_SURVEY.md` | No catalogada |
| [GEN-BD-002](02_LOGUEO_GENERAL_LGG.md) | Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoGeotecnicoGeneral`) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [GEN-BD-003](03_LOGUEO_ESTRUCTURAL.md) | Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoEstructural`) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [LGG-CAT-001](02_LOGUEO_GENERAL_LGG.md) | Validación de Códigos de Estructura Geológica contra Catálogo y Alias "J" (R111, R111_INV, R112_INV) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-CAT-002](02_LOGUEO_GENERAL_LGG.md) | Validación de Código de Rugosidad contra Catálogo Oficial ISRM 1-9 (R113_INV) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-CAT-003](02_LOGUEO_GENERAL_LGG.md) | Validación de Línea de Orientación ('N', 'S', 'X') y Turno Operativo ('D', 'N') (R114_INV, R115_INV) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-CAT-005](02_LOGUEO_GENERAL_LGG.md) | Cascada Jerárquica de Litologías en Capa C (resolveLithologyCascade) | `02_LOGUEO_GENERAL_LGG.md` | Capa C (Frontend UI/Implícita) |
| [LGG-CAT-006](02_LOGUEO_GENERAL_LGG.md) | Consistencia entre Índice Numérico R y Código de Resistencia ISRM (R153) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-ESP-001](02_LOGUEO_GENERAL_LGG.md) | Ruptura de Continuidad Espacial de Corridas (Brecha / Gap: de[i] > a[i-1]) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-ESP-002](02_LOGUEO_GENERAL_LGG.md) | Solapamiento Espacial entre Corridas Consecutivas (Traslape / Overlap: de[i] < a[i-1]) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-FRC-002](02_LOGUEO_GENERAL_LGG.md) | Validación de Número Entero en Conteos de Fracturas Naturales y Bins | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-FRC-003](02_LOGUEO_GENERAL_LGG.md) | Validación de Columna Reportada sum_frac_nat vs Conteo General en Formato 2026 (R155) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-FRF-001](02_LOGUEO_GENERAL_LGG.md) | Consistencia de FRF con Fórmula Oficial Geomecánica (floor(round(lrf*100)/5) + 1) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-FRF-002](02_LOGUEO_GENERAL_LGG.md) | Valor de FRF Debe Ser un Número Entero (R119) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-FRF-003](02_LOGUEO_GENERAL_LGG.md) | Aislamiento de Causa Raíz en Insumos Incompletos o Negativos para FRF y Fracturas Naturales | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-GEO-001](02_LOGUEO_GENERAL_LGG.md) | Longitud de Corrida Perforada Estrictamente Positiva (a > de) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-GEO-002](02_LOGUEO_GENERAL_LGG.md) | Límite Operacional Máximo de Perforación por Corrida (1.60 m) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-GEO-003](02_LOGUEO_GENERAL_LGG.md) | Compatibilidad Geológica entre Resistencia ISRM y Grado de Meteorización | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-GEO-004](02_LOGUEO_GENERAL_LGG.md) | Incompatibilidad Geomecánica en RQD (Roca Blanda R0-R1 o Meteorización Grado IV+ con RQD > 0) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-HVY-001](02_LOGUEO_GENERAL_LGG.md) | Detección Contextual de Zona Triturada Continua sin Estructura Mayor (R_HVY_CRUSHED_ZONE) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-HVY-002](02_LOGUEO_GENERAL_LGG.md) | Detección Contextual de Caída Abrupta de Competencia en Litología Homogénea (R_HVY_COMPETENCE_DROP) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-REC-001](02_LOGUEO_GENERAL_LGG.md) | Longitud Recuperada Menor o Igual al Avance Perforado (rec_m <= perf) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC), Capa C (Frontend UI/Implícita) |
| [LGG-REC-002](02_LOGUEO_GENERAL_LGG.md) | Metraje RQD Menor o Igual a la Longitud Recuperada (rqd_m <= rec_m) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-REC-003](02_LOGUEO_GENERAL_LGG.md) | Longitud de Roca Fracturada Menor o Igual a la Recuperación (lrf_m <= rec_m) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-REC-004](02_LOGUEO_GENERAL_LGG.md) | Suma Dimensional de Fragmentos Físicos Menor o Igual al Avance Perforado (rqd + lrf + small <= perf) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-REC-005](02_LOGUEO_GENERAL_LGG.md) | Suma Dimensional de Fragmentos Físicos Menor o Igual a la Recuperación (rqd + lrf + small <= rec_m + 0.02) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-REC-006](02_LOGUEO_GENERAL_LGG.md) | Validación de Suma Total de Testigos Reportada en Formato 2026 (sum_frags_total) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |
| [LGG-REL-001](02_LOGUEO_GENERAL_LGG.md) | Espesor de Relleno Menor o Igual a la Abertura de Junta (con Excepciones Estructurales) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-REL-002](02_LOGUEO_GENERAL_LGG.md) | Inconsistencia de Espesor de Relleno Declarado con Abertura Cero (espesor > 0 && abertura <= 0) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC), Capa C (Frontend UI/Implícita) |
| [LGG-REL-003](02_LOGUEO_GENERAL_LGG.md) | Alerta de Abertura Declarada sin Espesor de Relleno (abertura > 0 && espesor == 0) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC) |
| [LGG-RNG-001](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Cotas y Metrajes Dimensionales de Testigo (R124 a R129, R136) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-RNG-002](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Conteos de Fracturas Naturales y Bins de Inclinación (R130 a R133) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-RNG-003](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Magnitudes de Discontinuidad y Factor FRF (R118, R134, R135) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [SUR-TIP-001](01_COLLAR_Y_SURVEY.md) | Conversión con `Number(val)` de la profundidad de Survey | `01_COLLAR_Y_SURVEY.md` | No catalogada |

---

## Rango Físico / Clamping Reactivo (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-CAT-003](03_LOGUEO_ESTRUCTURAL.md) | Clamping y Validación de Rugosidad de Junta (0 a 9 o -1) | `03_LOGUEO_ESTRUCTURAL.md` | Capa C (Frontend UI/Implícita) |

---

## Rango Físico / Dominio (6 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [LGG-CAT-004](02_LOGUEO_GENERAL_LGG.md) | Validación de Rango de JRC10 (0 a 20) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-FRC-001](02_LOGUEO_GENERAL_LGG.md) | Suma de Fracturas por Rango de Buzamiento Coincide con Total Natural (buz30 + buz60 + buz90 == frac_nat) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa B (Frontend QAQC), Capa C (Frontend UI/Implícita) |
| [LGG-RNG-004](02_LOGUEO_GENERAL_LGG.md) | Rango Angular de Desplazamiento OFFSET (0° a 360°) (R154) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [SUR-ANG-001](01_COLLAR_Y_SURVEY.md) | Rango Físico Admisible de Inclinación (Dip) entre 0° y 90° | `01_COLLAR_Y_SURVEY.md` | Capa B (Frontend QAQC), Capa C (Frontend UI/Implícita) |
| [SUR-ANG-002](01_COLLAR_Y_SURVEY.md) | Rango Físico Admisible de Azimut entre 0° y 360° | `01_COLLAR_Y_SURVEY.md` | Capa B (Frontend QAQC), Capa C (Frontend UI/Implícita) |
| [SUR-ANG-003](01_COLLAR_Y_SURVEY.md) | Alerta de Cambio Brusco de Inclinación (> 2.0°) entre Lecturas Consecutivas | `01_COLLAR_Y_SURVEY.md` | Capa B (Frontend QAQC) |

---

## Rango Físico / Dominio Angular (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-ANG-001](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico Admisible de Ángulo Alfa [0° a 90° o -1] | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC), Capa C (Frontend UI/Implícita) |
| [EST-ANG-003](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico Admisible de Ángulo Beta [0° a 360° o -1] | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC), Capa C (Frontend UI/Implícita) |

---

## Rango Físico / Dominio Angular Tradicional (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-ANG-005](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico de Ángulo Dip en Formato Tradicional [0° a 90°] (R208) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [EST-ANG-006](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico de Ángulo Azimut en Formato Tradicional [0° a 360°] (R209) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Rango Físico / Integridad de Metadatos (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-RNG-007](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad del Año de Campaña (R215_CAMP) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Rango Físico / Límite Crítico Operacional (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-AVN-002](03_LOGUEO_ESTRUCTURAL.md) | Límite Máximo Crítico de Avance de Corrida <= 1.6m (R219) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Rango Físico / Límite Geomecánico (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-JRC-001](03_LOGUEO_ESTRUCTURAL.md) | Límite Superior de Coeficiente de Rugosidad JRC10 (<= 20) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa B (Frontend QAQC), Capa C (Frontend UI/Implícita) |

---

## Rango Físico / Límite Inferior (6 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-AVN-001](03_LOGUEO_ESTRUCTURAL.md) | Positividad de Avance de Corrida en Estructural (R218) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [EST-JRC-002](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Coeficiente de Rugosidad JRC10 (>= 0 o -1) (R211) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [EST-RNG-001](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Profundidad de Estructura en Backend (R212) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [EST-RNG-005](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Abertura de Junta (R213) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [EST-RNG-006](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Espesor de Relleno (R214 Geometría) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [RMR-LIM-001](04_VALIDACION_RMR.md) | Positividad de Longitud de Corrida en RMR (R425) | `04_VALIDACION_RMR.md` | Capa A (Backend) |

---

## Tipo de Dato / Integridad Numérica (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-NUM-001](03_LOGUEO_ESTRUCTURAL.md) | Validación de Profundidad como Número Real Válido en Frontend | `03_LOGUEO_ESTRUCTURAL.md` | Capa B (Frontend QAQC) |

---

## Tipo de Dato / Sugerencia de Precisión (2 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-ANG-002](03_LOGUEO_ESTRUCTURAL.md) | Validación de Ángulo Alfa Entero (R205) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [EST-ANG-004](03_LOGUEO_ESTRUCTURAL.md) | Validación de Ángulo Beta Entero (R207) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |

---

## Transformación / Ciclo de Vida de Grilla UI (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EST-TRN-002](03_LOGUEO_ESTRUCTURAL.md) | Inicialización Reactiva de Nueva Fila y Clonación | `03_LOGUEO_ESTRUCTURAL.md` | Capa C (Frontend UI/Implícita) |

---

## Transformación / Mecanismo Implícito UI (8 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [COL-IMP-001](01_COLLAR_Y_SURVEY.md) | Clamping Silencioso de Coordenadas UTM y EOH Negativas a Cero en UI | `01_COLLAR_Y_SURVEY.md` | Capa C (Frontend UI/Implícita) |
| [COL-TRN-001](01_COLLAR_Y_SURVEY.md) | Conversión Silenciosa de Entradas Vacías o NaN a Cero en Collar | `01_COLLAR_Y_SURVEY.md` | Capa C (Frontend UI/Implícita) |
| [COL-TRN-002](01_COLLAR_Y_SURVEY.md) | Asignación por Defecto de Año de Campaña ("2026") y Catálogo Cerrado | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [EST-TRN-001](03_LOGUEO_ESTRUCTURAL.md) | Autocompletado Reactivo de Corrida, Cotas y Litología al Ingresar Profundidad | `03_LOGUEO_ESTRUCTURAL.md` | Capa C (Frontend UI/Implícita) |
| [LGG-TRN-001](02_LOGUEO_GENERAL_LGG.md) | Representación y Manejo de Celdas Numéricas Vacías como "-1" / "S/D" en Grilla UI | `02_LOGUEO_GENERAL_LGG.md` | Capa C (Frontend UI/Implícita) |
| [LGG-TRN-002](02_LOGUEO_GENERAL_LGG.md) | Autocalculado de Avance de Perforación en UI y Auditoría Backend (perf = a - de, R150) | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend), Capa C (Frontend UI/Implícita) |
| [LGG-TRN-003](02_LOGUEO_GENERAL_LGG.md) | Inserción y Clonación Reactiva de Corridas (addCorridaRow / insertCorridaRow) | `02_LOGUEO_GENERAL_LGG.md` | Capa C (Frontend UI/Implícita) |
| [SUR-TRN-001](01_COLLAR_Y_SURVEY.md) | Lógica de Autocompletado de Profundidad al Insertar Fila de Survey | `01_COLLAR_Y_SURVEY.md` | Capa C (Frontend UI/Implícita) |

---

## Transformación / Normalización de Metadatos (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-INF-002](06_CRUCE_GENERAL_Y_EOH.md) | Normalización e Inferencia de Campaña de Taladro desde Corridas LGG (Decisión D4) | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

## Unicidad / Consistencia Interna (3 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [COL-DUP-001](01_COLLAR_Y_SURVEY.md) | Taladro Duplicado en Collar con Profundidades EOH Discrepantes | `01_COLLAR_Y_SURVEY.md` | Capa A (Backend) |
| [EST-DUP-001](03_LOGUEO_ESTRUCTURAL.md) | Detección de Discontinuidad Idéntica Duplicada en Sondaje (R200_DUP) | `03_LOGUEO_ESTRUCTURAL.md` | Capa A (Backend) |
| [LGG-DUP-001](02_LOGUEO_GENERAL_LGG.md) | Número de Corrida Duplicado en el Mismo Taladro | `02_LOGUEO_GENERAL_LGG.md` | Capa A (Backend) |

---

## Unicidad de Cabecera / Ambigüedad de Cierre (1 reglas)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Capas Involucradas |
| :--- | :--- | :--- | :--- |
| [EOH-CRU-006](06_CRUCE_GENERAL_Y_EOH.md) | Taladro Duplicado en Collar con Profundidades EOH Discrepantes | `06_CRUCE_GENERAL_Y_EOH.md` | Capa A (Backend) |

---

