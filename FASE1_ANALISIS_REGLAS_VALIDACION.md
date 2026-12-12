# FASE 1 — ANÁLISIS DE REGLAS DE VALIDACIÓN (SISTEMA DE LOGUEO)

> **Documento de Auditoría Técnica y Propuesta Metodológica (Versión 1.1)**  
> **Proyecto:** GEMA — Sistema de Logueo Geotécnico (`GEMA-Logueo`)  
> **Ámbito de Verificación:** Backend (`FastAPI / SQLAlchemy / Openpyxl`), Frontend (`React / TypeScript / Motor QAQC`), Capa Implícita de UI (`Restricciones de Componentes y Entrada de Datos`)  
> **Fuente de Verdad:** Exclusivamente código fuente ejecutable inspeccionado archivo por archivo (sin citas a documentación desactualizada ni comentarios no contrastados).

---

## CAMBIOS DE LA REVISIÓN 1.1

Esta sección resume los ajustes realizados sobre el informe inicial en atención a las observaciones de la revisión 1.1:

1. **Transparencia sobre `Reglas.md`:** Se documenta que en la fase preliminar se inspeccionaron las líneas 1–50 de `Reglas.md` (notas de correlación geomecánica). Ningún hallazgo ni conteo depende de dicho archivo: todos fueron verificados directamente en el código fuente ejecutable (`rules.py`, `rmr_rules.py`, `lgg_rules.py`). Se corrigió la contradicción y se listó en la Sección 7 bajo "Leído parcial".
2. **Reproducibilidad y Conciliación de Conteos:**
   - Se entregó el script ejecutable [count_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/count_rules.py) y se guardó la salida cruda en [raw_counts.txt](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/raw_counts.txt).
   - **Clases de Engine:** Se reconcilió la aparente discrepancia (16 vs 17): `default_registry` registra exactamente 16 clases modulares de reglas (`BaseRule`). El número 17 corresponde al validador independiente de auditoría PLT (`PltRegularesValidator` en `validator_plt_regulares.py:271`), que no es una clase del registro modular sino un motor de auditoría dataframe independiente.
   - **Capa C:** Se reconcilió la suma de 18 vs 23: existen exactamente 23 mecanismos implícitos inventariados (3 transformaciones/clamps silenciosos, 7 auto-cálculos silenciosos, 6 restricciones HTML de input, y 7 restricciones rígidas por select/enum).
   - **100+ vs 150:** `MASTER_ERROR_RULES` contiene 107 definiciones generales y `CATEGORIES_REGISTRY_PLT_REGULARES` contiene 43 categorías PLT; 107 + 43 = 150 definiciones de reglas en backend. Se separaron estrictamente los totales por unidad (definiciones, clases, reglas declaradas, restricciones).
3. **Reestructuración de la Sección 7 (Lista de Archivos):** Se reorganizó en tres grupos rigurosos: a) Leído completo (17 archivos leídos de inicio a fin), b) Leído parcial (con rangos de líneas exactos), y c) Solo buscado por grep/regex (con comandos y patrones documentados).
4. **Evidencia de Ausencia y Corrección sobre Tests de Survey:** Mediante búsqueda regex global en todo el repositorio (salida en [search_evidence.txt](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/search_evidence.txt)), se confirmó que en backend no existe validación de rango de Dip ni Azimut para Collar & Survey en `collar_survey_reader.py` (aunque sí existe en `est_rules.py:149-154` para estructuras). Se corrigió la afirmación de que Survey carecía de tests: la suite [qaQcCollarSurvey.test.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L1-L132) cubre las 5 reglas de Survey/Collar y [test_formal_qa_matrix.mjs](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L268-L318) cubre los valores límite de Survey.
5. **Eliminación de Suposiciones en Sección 6.7:** Se removió la hipótesis no escrita sobre cota piezométrica. Se corrigieron y diferenciaron los títulos de `R420` (cruce RMR vs LGG, `rules.py:541`) y `R310` (catálogo teórico de presencia de agua, `rules.py:656` / `rmr_rules.py:337`). Se verificó la regla `R141` con sus líneas reales (`lgg_rules.py:475-496` y `validator.py:115-125`).
6. **Demostración Experimental de Redondeo (JS vs Python):** Se ejecutó el script [rounding_comparison.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/rounding_comparison.py) (salida en [rounding_comparison.txt](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/rounding_comparison.txt)). Se demostró que en números positivos `ROUND_HALF_UP` (Python) y `Math.round()` (JS) producen resultados idénticos (0.5→1, 1.5→2, 2.5→3); la discrepancia solo ocurre en mitades negativas (-0.5→0 en JS vs -1 en Python). Dado que los ratings RMR individuales son estrictamente no negativos (>= 0), la diferencia de redondeo en enteros no afecta los puntajes positivos.
7. **Severidad y Bloqueo de Guardado Documentados:** Se citó el código exacto de [SaveConfirmModal.tsx:51-71, 287-293](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L51-L71), demostrando que solo `VACIO` y `CRITICA` bloquean el guardado; las `ADVERTENCIA` son informativas. Se corrigió la leyenda. En backend, las anomalías de `Severity.ALERTA` se acumulan en listas de reporte y celdas sin abortar transacciones HTTP.
8. **Rediseño de la Ficha Estándar:** Se incorporó la **Tabla de Equivalencias de IDs** (`ID Propuesto ↔ Código Backend ↔ ID Frontend`) y la **Tabla de Manifestaciones por Capa**, dejando los campos globales una sola vez por ficha.
9. **Fichas de Ejemplo Rehechas:** Se actualizaron las 3 fichas con el formato de tabla de manifestaciones. La Ficha 3 se dividió en Ficha 3A (clamping de negatividad) y Ficha 3B (conversión de vacíos a 0), verificando que la ingesta de Excel ([excelMapper.ts:475-479](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/excelMapper.ts#L475-L479)) hace bypass de este clamp de interfaz. Se citaron las reglas de negatividad reales de `rules.py` (`R134`, `R135`, `R136`, `R304`).

---

## ÍNDICE GENERAL

1. [Método de Inspección y Comandos de Medición](#1-método-de-inspección-y-comandos-de-medición)
2. [Leyenda y Glosario Técnico](#2-leyenda-y-glosario-técnico)
3. [Propuesta de Ficha de Regla Estándar](#3-propuesta-de-ficha-de-regla-estándar)
4. [Organización del Catálogo Completo (Fase 2)](#4-organización-del-catálogo-completo-fase-2)
5. [Validación del Estándar: Tres Fichas Reales Verificadas](#5-validación-del-estándar-tres-fichas-reales-verificadas)
   - [Ficha 1 (Multicapa A y B): LGG-FRO-001 (Longitud Recuperada no puede exceder Avance Perforado)](#ficha-1-multicapa-a-y-b-lgg-fro-001-longitud-recuperada-no-puede-exceder-avance-perforado)
   - [Ficha 2 (Multicapa B y C): SUR-ANG-001 (Rango Admisible de Inclinación Dip en Survey 0° a 90°)](#ficha-2-multicapa-b-y-c-sur-ang-001-rango-admisible-de-inclinación-dip-en-survey-0-a-90)
   - [Ficha 3A (Capa C): COL-IMP-001A (Clamping Silencioso de Valores Negativos a Cero en Collar)](#ficha-3a-capa-c-col-imp-001a-clamping-silencioso-de-valores-negativos-a-cero-en-collar)
   - [Ficha 3B (Capa C): COL-IMP-001B (Conversión Silenciosa de Entradas Vacías o NaN a Cero en Collar)](#ficha-3b-capa-c-col-imp-001b-conversión-silenciosa-de-entradas-vacías-o-nan-a-cero-en-collar)
6. [Informe de Hallazgos Técnicos](#6-informe-de-hallazgos-técnicos)
   - [6.1 Módulos Confirmados en el Código Real](#61-módulos-confirmados-en-el-código-real)
   - [6.2 Conteo Exhaustivo Conciliado por Unidad](#62-conteo-exhaustivo-conciliado-por-unidad)
   - [6.3 Tipos de Reglas y Patrones Recurrentes](#63-tipos-de-reglas-y-patrones-recurrentes)
   - [6.4 Reglas Implícitas de Frontend Detectadas (Capa C)](#64-reglas-implícitas-de-frontend-detectadas-capa-c)
   - [6.5 Limpiezas y Transformaciones Silenciosas de Datos](#65-limpiezas-y-transformaciones-silenciosas-de-datos)
   - [6.6 Duplicados y Discrepancias entre Backend y Frontend](#66-duplicados-y-discrepancias-entre-backend-y-frontend)
   - [6.7 Zonas de Incertidumbre Técnica](#67-zonas-de-incertidumbre-técnica)
7. [Lista de Evidencia y Verificación de Archivos](#7-lista-de-evidencia-y-verificación-de-archivos)

---

## 1. MÉTODO DE INSPECCIÓN Y COMANDOS DE MEDICIÓN

El análisis se ejecutó mediante lectura estática y ejecución de scripts de prueba sobre el código fuente en las tres capas arquitectónicas del sistema.

### Scripts y Comandos que Produjeron los Datos
Todos los números de este informe están respaldados por scripts reproducibles entregados en el repositorio:

1. **Script de Conteo Automatizado:**
   - **Ruta:** [scratch/count_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/count_rules.py)
   - **Comando de ejecución:**  
     `python scratch/count_rules.py`
   - **Salida cruda:** [scratch/raw_counts.txt](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/raw_counts.txt)
   - **Alcance:** Inspecciona `MASTER_ERROR_RULES` (rules.py), `CATEGORIES_REGISTRY_PLT_REGULARES` (rules_plt_regulares.py), `default_registry` (engine/rules), `RULES` (qaQcRules.ts), `MANDATORY_FIELD_RULES` (mandatoryRules.ts) y reglas implícitas de componentes UI.

2. **Script de Comparativa Numérica de Redondeo (Python vs Node.js):**
   - **Ruta:** [scratch/rounding_comparison.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/rounding_comparison.py)
   - **Comando de ejecución:**  
     `python scratch/rounding_comparison.py`
   - **Salida cruda:** [scratch/rounding_comparison.txt](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/rounding_comparison.txt)
   - **Alcance:** Evalúa 17 valores de frontera (positivos, negativos, medios enteros `.5` y punto flotante) con `Decimal(ROUND_HALF_UP)` de Python y `Math.round()` / `.toFixed()` de JavaScript.

3. **Script de Búsqueda Exhaustiva de Ausencias:**
   - **Ruta:** [scratch/run_search_evidence.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/run_search_evidence.py)
   - **Comando de ejecución:**  
     `python scratch/run_search_evidence.py`
   - **Salida cruda:** [scratch/search_evidence.txt](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/search_evidence.txt)
   - **Alcance:** Búsqueda en todo el árbol de backend para `dip` y `azimuth`, rastreo de identificadores `SURVEY_` y `COLLAR_` en suites de pruebas, y comprobación de lógica de bloqueo.

---

## 2. LEYENDA Y GLOSARIO TÉCNICO

| Término / Código | Significado en el Sistema | Efecto Operativo Real |
| :--- | :--- | :--- |
| **Capa A** | Backend (Revisión de Excels / Auditoría) | Inspección de planillas Excel procesadas en servidor por lotes. |
| **Capa B** | Frontend QAQC (Motor Reactivo) | Evaluación de reglas en caliente sobre el estado del taladro en cliente. |
| **Capa C** | Frontend Implícita (UI / Inputs / Mappers) | Restricciones nativas HTML (`min`, `max`, `step`), parsing (`parseFloat`), clamps en `onChange` y enums en selects. |
| **CRITICA** | Severidad Crítica (Frontend) | **Bloquea el guardado.** En [SaveConfirmModal.tsx:70](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L70), inhabilita el botón "Sí, Guardar Cambios". |
| **ADVERTENCIA** | Severidad Informativa (Frontend) | **No bloquea el guardado.** Se muestra con distintivo ámbar; el usuario puede guardar tras visualizarlas ([SaveConfirmModal.tsx:248-255](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L248-L255)). |
| **VACIO** | Campo Obligatorio Ausente (Frontend) | **Bloquea el guardado.** Evaluado por [mandatoryRules.ts:343](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L343); genera bloqueo en el modal de confirmación. |
| **ALERTA** | Severidad Alerta (Backend) | **No aborta la petición.** Acumula anomalía en reporte Excel (columna de control y hoja de auditoría); la carga de datos continúa. |
| **EOH** | *End of Hole* | Profundidad final de perforación oficial del taladro o sondaje. |
| **LGG** | Logueo Geotécnico General | Módulo de registro por corridas geomecánicas perforadas. |
| **LG EST** | Logueo Estructural | Módulo de registro de discontinuidades geológicas individuales. |
| **PLT** | *Point Load Test* | Módulo de ensayos de carga puntual (diametral, axial, bloques). |
| **RMR** | *Rock Mass Rating* | Clasificación geomecánica de Bieniawski ('76 y '89). Nombre real en código: `Validación RMR`. |
| **SSOT** | *Single Source of Truth* | Estructura designada como fuente única de verdad en la arquitectura de cada capa. |
| **[MEDIDO]** | Dato Medido | Obtenido mediante script o comando verificado con salida en archivo de evidencia. |
| **[ESTIMADO]** | Dato Estimado | Proyección derivada sujeta a variaciones operativas. |
| **[OBJETIVO]** | Valor Objetivo | Meta de diseño técnico para la unificación en Fase 2. |
| **[NO MEDIDO]** | Dato No Medido | Todo dato no respaldado directamente por comando ejecutable. |

---

## 3. PROPUESTA DE FICHA DE REGLA ESTÁNDAR

Para evitar la duplicación de reglas que conviven en múltiples capas, la ficha estándar adopta el principio: **Una regla conceptual = Una ficha con N manifestaciones**.

### Estructura Propuesta de la Ficha

```markdown
#### [ID_PROPUESTO] — Nombre Descriptivo de la Regla

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** [Collar & Survey | LGG | Estructural | Validación RMR | PLT]
- **Campo(s) o Columna(s):** [Campo principal y campos contrastados]
- **Tipo de Regla:** [Obligatoriedad | Rango Numérico | Consistencia Física | Compatibilidad Geológica | Unicidad | Cruce Intermódulo]

*Tabla de Equivalencia de Identificadores entre Capas:*
| Sistema / Capa | Identificador Interno | Ubicación en Código |
| :--- | :--- | :--- |
| **Backend (Capa A)** | Código en catálogo maestro | `backend/app/core/rules.py` o `rules_plt_regulares.py` |
| **Backend Engine (Capa A)** | Nombre de clase `BaseRule` | `backend/app/core/engine/rules/<modulo>.py` |
| **Frontend QAQC (Capa B)** | ID en registry `RULES` | `frontend/src/utils/qaQcRules.ts` |
| **Frontend UI (Capa C)** | Atributo / Función / Input ID | `frontend/src/features/<modulo>/...` |

**2. Definición Global**
- **Descripción:** [Explicación técnica clara del propósito de la regla]
- **Dependencias:** [Otros campos, tablas, catálogos o estados requeridos para su evaluación]
- **Estado Actual:** [Activa | Desactivada | Huérfana]
- **Tests que la Cubren:** [Archivo y línea del test automatizado o "Ninguno verificado"]

**3. Tabla de Manifestaciones por Capa**
| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje al Usuario | Efecto Real |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | `archivo.py:L` | `FuncionOClase` | `ALERTA` / `VACIO` | Código de condición (1-2 líneas) | Mensaje literal en backend | Resalta celda en Excel; registra anomalía |
| **B (Frontend)** | `archivo.ts:L` | `evalua(ctx, row)` | `CRITICA` / `ADVERTENCIA` | Expresión lógica (1-2 líneas) | Mensaje literal en frontend | Bloquea guardado o muestra advertencia visual |
| **C (Implícita)** | `archivo.tsx:L` | Propiedad / Handler | N/A | Atributo HTML o clamp JS | N/A (silencioso) | Clampea valor, restringe tipeo o auto-calcula |

**4. Discrepancias Detectadas entre Capas**
- *Severidad/Efecto:* [Diferencia de impacto entre backend y frontend]
- *Umbrales/Tolerancias:* [Diferencias numéricas de redondeo o condición]

**5. Decisión del Usuario**
```
[ ] Mantener tal cual
[ ] Modificar (indicar cambios): __________________________________________________
[ ] Unificar severidad a: [ ] CRITICA  [ ] ADVERTENCIA  [ ] ALERTA
[ ] Eliminar regla
```
```

---

## 4. ORGANIZACIÓN DEL CATÁLOGO COMPLETO (FASE 2)

El documento completo de la Fase 2 se organizará jerárquicamente por dato geológico, mapeando las capas donde realmente se manifiesta cada regla:

```
Documento Catálogo (Fase 2)
│
├── 1. MÓDULO COLLAR & SURVEY
│   ├── Campo: prof_final_eoh (EOH Oficial)
│   │   ├── Ficha COL-001 (Consistencia EOH vs LGG) [Capas A y B]
│   │   ├── Ficha COL-IMP-001A (Clamping de Negativos a Cero) [Capa C]
│   │   └── Ficha COL-IMP-001B (Conversión de Vacíos a Cero) [Capa C]
│   └── Campo: dip / azimuth (Trayectorias de Survey)
│       ├── Ficha SUR-ANG-001 (Rango Dip 0°-90°) [Capas B y C]
│       ├── Ficha SUR-ANG-002 (Rango Azimut 0°-360°) [Capas B y C]
│       ├── Ficha SUR-ANG-003 (Cambio Brusco Dip > 2°) [Capa B]
│       └── Ficha SUR-DEP-001 (Profundidad Survey <= EOH) [Capas A y B]
│
├── 2. MÓDULO LOGUEO GENERAL (LGG)
│   ├── Campo: de / a (Avance Perforado)
│   │   ├── Ficha LGG-ESP-001 (Continuidad Espacial de[i] == a[i-1]) [Capas A y B]
│   │   ├── Ficha LGG-GEO-001 (Profundidad a > de) [Capas A y B]
│   │   └── Ficha LGG-GEO-002 (Avance Máximo 1.6m) [Capas A y B]
│   ├── Campo: rec_m (Longitud Recuperada)
│   │   └── Ficha LGG-FRO-001 (Recuperación <= Avance) [Capas A, B y C]
│   ├── Campo: rqd_m / lrf_m / small_frag_m (Testigos y Fragmentos)
│   │   ├── Ficha LGG-FRO-002 (RQD <= Recuperación) [Capas A y B]
│   │   ├── Ficha LGG-FRO-003 (LRF <= Recuperación) [Capas A y B]
│   │   └── Ficha LGG-FRO-004 (Suma de Fragmentos <= Avance) [Capas A y B]
│   └── Campo: resistencia / intemperismo (Compatibilidad Geológica)
│       ├── Ficha LGG-GEO-003 (Resistencia vs Intemperismo) [Capas A y B]
│       └── Ficha LGG-GEO-004 (Incompatibilidad RQD en Roca Blanda R141) [Capa A]
│
├── 3. MÓDULO LOGUEO ESTRUCTURAL (LG EST)
│   ├── Campo: profundidad (Contención en Corrida LGG) [Capas A y B]
│   ├── Campo: alfa / beta (Rangos Angulares 0°-90° / 0°-360°) [Capas B y C]
│   ├── Campo: dip / azimuth (Rangos Tradicionales en Discontinuidades) [Capa A]
│   └── Campo: abertura / espesor (Espesor <= Abertura) [Capas A y B]
│
├── 4. MÓDULO VALIDACIÓN RMR
│   ├── Campo: cruce biunívoco corrida / de / a con LGG [Capa A]
│   ├── Campo: presencia_agua vs agua_obs de LGG (R420 / R310) [Capa A]
│   └── Campo: formulas de sub-ratings RMR'76 y RMR'89 [Capas A y B (en caliente)]
│
└── 5. MÓDULO ENSAYOS PLT
    ├── Campo: from_m / to_m (Contención en Corrida LGG) [Capas A y B]
    ├── Campo: longitud / diametro (Criterio L >= 0.5D y L < D) [Capas A y B]
    ├── Campo: p_instr_kn / d_mm (Rangos Físicos > 0) [Capas A y B]
    └── Campo: factor_k / litologia (Consistencia de K Canónico) [Capas A, B y C]
```

---

## 5. VALIDACIÓN DEL ESTÁNDAR: TRES FICHAS REALES VERIFICADAS

### Ficha 1 (Multicapa A y B): LGG-FRO-001 (Longitud Recuperada no puede exceder Avance Perforado)

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Geotécnico General (LGG) / Hoja Excel `LGG` / Tabla `dbo.LogueoGeotecnicoGeneral`
- **Campo(s) o Columna(s):** `rec_m` (Longitud recuperada en metros) contrastado con `perf` (Avance = `a - de`)
- **Tipo de Regla:** Consistencia Física / Límite Operacional de Testigo

*Tabla de Equivalencia de Identificadores entre Capas:*
| Sistema / Capa | Identificador Interno | Ubicación en Código |
| :--- | :--- | :--- |
| **Backend (Capa A)** | `R104` | [backend/app/core/rules.py:46](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L46-L50) |
| **Backend Engine (Capa A)** | `LGG_PhysicalAndGeometricRule` | [backend/app/core/engine/rules/lgg_rules.py:202](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L202-L208) |
| **Frontend QAQC (Capa B)** | `LGG_REC_EXCEDE_PERF` | [frontend/src/utils/qaQcRules.ts:257](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L257-L269) |
| **Frontend UI (Capa C)** | Auto-cálculo de `perf` | [frontend/src/features/lgg/LggSpreadsheet.tsx:112](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/LggSpreadsheet.tsx#L112) |

**2. Definición Global**
- **Descripción:** La longitud de testigo de roca extraída de la línea de perforación (`rec_m`) no puede superar la longitud del tramo perforado (`perf = a - de`), con tolerancia paramétrica ante pequeñas holguras de medición.
- **Dependencias:** Requiere que los campos `de`, `a` y `rec_m` contengan valores numéricos válidos.
- **Estado Actual:** Activa tanto en Backend como en Frontend.
- **Tests que la Cubren:**
  - *Backend:* [backend/tests/test_rule_engine.py:53](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L53) (`assert "R104" in codes`).
  - *Frontend:* [tests/test_formal_qa_matrix.mjs:89](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L89) (modificación de `rec_m` y comprobación de estado sucio/dirty).

**3. Tabla de Manifestaciones por Capa**
| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje al Usuario | Efecto Real |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:204](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L204) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `if rec_m > (perf + TOLERANCIA):` (tol 0.001) | `"Longitud recuperada ({rec_m}m) es mayor que la longitud perforada ({perf}m)."` | Registra anomalía en auditoría; resalta celda en Excel; no interrumpe guardado |
| **B (Frontend)** | [qaQcRules.ts:267](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L267) | `RULES['LGG_REC_EXCEDE_PERF'].evalua` | `CRITICA` | `rec > perf` | `"Longitud recuperada ({rec}m) es mayor que el avance perforado ({perf}m)."` | Muestra contorno rojo en celda y **bloquea el guardado** en `SaveConfirmModal.tsx:70` |
| **C (Implícita)** | [LggSpreadsheet.tsx:112](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/LggSpreadsheet.tsx#L112) | `onCellChange` | N/A | `perf = round(a - de, 2)` | N/A (silencioso) | Computa automáticamente `perf` a 2 decimales para alimentar la regla |

**4. Discrepancias Detectadas entre Capas**
- *Severidad Asimétrica:* En Backend está configurada como `ALERTA` (auditoría informativa que permite procesar el archivo), mientras que en Frontend es `CRITICA` (bloqueo absoluto que imposibilita guardar el taladro en BD).
- *Tolerancia de Cálculo:* El backend evalúa contra tolerancia de precisión flotante en `lgg_rules.py:204`; el frontend redondea `perf` a 2 decimales (`parseFloat((a - de).toFixed(2))`) antes de comparar.

**5. Decisión del Usuario**
```
[ ] Mantener tal cual
[ ] Modificar (indicar cambios): __________________________________________________
[ ] Unificar severidad a: [ ] CRITICA  [ ] ADVERTENCIA  [ ] ALERTA
[ ] Eliminar regla
```

---

### Ficha 2 (Multicapa B y C): SUR-ANG-001 (Rango Admisible de Inclinación Dip en Survey 0° a 90°)

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Survey (Collar & Survey) / Grilla de Trayectorias / Tabla `dbo.Survey`
- **Campo(s) o Columna(s):** `dip` (Inclinación angular respecto a la horizontal)
- **Tipo de Regla:** Rango Numérico Angular / Validez Física

*Tabla de Equivalencia de Identificadores entre Capas:*
| Sistema / Capa | Identificador Interno | Ubicación en Código |
| :--- | :--- | :--- |
| **Backend (Capa A)** | *No existe en Collar & Survey* *(ver notas de búsqueda)* | En `collar_survey_reader.py` se parsea a float sin validar rango |
| **Backend Estructural** | `R208` *(solo para discontinuidades)* | [backend/app/core/engine/rules/est_rules.py:149](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L149-L150) |
| **Frontend QAQC (Capa B)** | `SURVEY_DIP_RANGO` | [frontend/src/utils/qaQcRules.ts:168](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L168-L178) |
| **Frontend UI (Capa C)** | Atributos HTML `min`, `max`, `step` | [frontend/src/features/collar/CollarView.tsx:145](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L145-L155) |

**2. Definición Global**
- **Descripción:** La inclinación o buzamiento del sondaje (`dip`) debe situarse estrictamente en el intervalo físico de 0° a 90°.
- **Dependencias:** Requiere lectura de `dip` presente y convertible a número real.
- **Estado Actual:** Activa en Frontend (Capas B y C). Ausente en lector backend de Collar & Survey.
- **Tests que la Cubren:**
  - *Frontend:* [frontend/tests/qaQcCollarSurvey.test.ts:87-95](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L87-L95) (`SURVEY_DIP_RANGO: Detecta Dip fuera del rango 0° - 90°`).
  - *Frontend (Frontera cero):* [tests/test_formal_qa_matrix.mjs:270](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L270) (valida que `dip=0` no sea tratado como vacío erróneo).

**3. Tabla de Manifestaciones por Capa**
| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje al Usuario | Efecto Real |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Survey)** | [collar_survey_reader.py:165](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/collar_survey_reader.py#L165) | `read_collar_and_survey` | N/A | *No valida rango* (solo ejecuta `safe_float(row.get("dip"))`) | Ninguno | Si el Excel trae Dip=150°, ingresa sin alerta de rango |
| **A (Backend Estruc.)**| [est_rules.py:149](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L149) | `Estructural_GeometryAndAnglesRule` | `ALERTA` | `if dip < 0.0 or dip > 90.0:` | `"El ángulo Dip es inválido... Debe estar entre 0° y 90°."` | Registra anomalía `R208` en estructuras |
| **B (Frontend)** | [qaQcRules.ts:176](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L176) | `RULES['SURVEY_DIP_RANGO'].evalua` | `CRITICA` | `d < 0 || d > 90` | `"El Dip / Inclinación ({d}°) debe estar entre 0° y 90°."` | **Bloquea el guardado** en `SaveConfirmModal.tsx:70` |
| **C (Implícita)** | [CollarView.tsx:145](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L145) | Input numérico en grilla Survey | N/A | `type="number" min="0" max="90" step="0.1"` | Validación estándar HTML5 | Restringe el incremento por flechas del navegador |

**4. Discrepancias Detectadas entre Capas**
- *Ausencia en Backend Survey:* La búsqueda regex exhaustiva en `backend/app/` ([search_evidence.txt](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/search_evidence.txt)) demostró 0 validaciones de rango para `dip` en `collar_survey_reader.py`. Por tanto, un archivo Excel con un Dip erróneo (ej. 120°) es aceptado por el backend sin emitir anomalía, mientras que si se ingresa en el frontend es bloqueado de inmediato con severidad `CRITICA`.

**5. Decisión del Usuario**
```
[ ] Mantener tal cual
[ ] Modificar (indicar cambios): __________________________________________________
[ ] Unificar severidad a: [ ] CRITICA  [ ] ADVERTENCIA  [ ] ALERTA
[ ] Eliminar regla
```

---

### Ficha 3A (Capa C): COL-IMP-001A (Clamping Silencioso de Valores Negativos a Cero en Collar)

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Collar (Collar & Survey) / Formulario de Cabecera / Tabla `dbo.Collar`
- **Campo(s) o Columna(s):** `collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`, `collar_este_proyectado`, `collar_norte_proyectado`, `collar_cota_proyectado`, `prof_final_eoh_proyectada`
- **Tipo de Regla:** Restricción Implícita de UI / Clamping Silencioso de Negatividad

*Tabla de Equivalencia de Identificadores entre Capas:*
| Sistema / Capa | Identificador Interno | Ubicación en Código |
| :--- | :--- | :--- |
| **Backend (Capa A)** | `R134` / `R135` / `R136` *(otras negatividades)* | [backend/app/core/rules.py:232-248](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L232-L248) |
| **Frontend QAQC (Capa B)** | *No existe regla declarada de negatividad en Collar* | N/A (el frontend asume que el clamp ya filtró el valor) |
| **Frontend UI (Capa C)** | `handleCollarChangeWithClamping` | [frontend/src/features/collar/CollarView.tsx:180-182](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L180-L182) |
| **Frontend Excel Import** | Ingesta genérica (Bypass de Clamp) | [frontend/src/utils/excelMapper.ts:475-479](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/excelMapper.ts#L475-L479) |

**2. Definición Global**
- **Descripción:** Cuando el usuario tipea o edita manualmente en la interfaz del formulario de Collar un valor menor a cero en coordenadas o profundidad final, la función intercepta el cambio y transforma el número inmediatamente a `0`.
- **Dependencias:** Exclusivo del evento `onChange` de los campos numéricos del formulario interactivo de Collar.
- **Estado Actual:** Activa en UI manual.
- **Tests que la Cubren:** Ninguno verificado.

**3. Tabla de Manifestaciones por Capa**
| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje al Usuario | Efecto Real |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [rules.py:232-248](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L232-L248) | `MASTER_ERROR_RULES` | `ALERTA` | `val < 0` (en abertura `R134`, espesor `R135`, campaña `R136`) | `"El valor ... no puede ser negativo."` | El backend tiene reglas explícitas de negatividad para otros campos, pero no para coordenadas UTM |
| **B (Frontend)** | N/A | N/A | N/A | *No declarada en qaQcRules.ts* | N/A | No hay alerta de motor QAQC para negatividad en Collar |
| **C (Implícita UI)** | [CollarView.tsx:180](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L180-L182) | `handleCollarChangeWithClamping` | N/A | `val = isNaN(num) ? 0 : Math.max(0, num);` | Ninguno (silencioso) | **Mutila el valor negativo y lo convierte en 0** en el estado React |
| **C (Importador)** | [excelMapper.ts:478](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/excelMapper.ts#L478) | `processExcelDataGeneric` | N/A | `rawRecord[field.key] = row[idx];` | Ninguno | **Bypass de Clamp:** Si el usuario importa un Excel con cota o coordenada negativa, pasa directamente al estado sin ser clampeado a 0 |

**4. Discrepancias Detectadas entre Capas**
- *Inconsistencia de Camino de Ingreso:* La afirmación previa de que "el usuario nunca podrá guardar un valor negativo" era inexacta. Si el usuario ingresa datos por el formulario web, el clamping a 0 opera; pero si los importa mediante archivo Excel a través de `excelMapper.ts:478`, los datos brutos no pasan por `handleCollarChangeWithClamping`, permitiendo que ingresen valores negativos al taladro.

**5. Decisión del Usuario**
```
[ ] Mantener tal cual
[ ] Modificar (indicar cambios): __________________________________________________
[ ] Unificar severidad a: [ ] CRITICA  [ ] ADVERTENCIA  [ ] ALERTA
[ ] Eliminar regla
```

---

### Ficha 3B (Capa C): COL-IMP-001B (Conversión Silenciosa de Entradas Vacías o NaN a Cero en Collar)

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Collar (Collar & Survey) / Formulario de Cabecera / Tabla `dbo.Collar`
- **Campo(s) o Columna(s):** `collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`
- **Tipo de Regla:** Restricción Implícita de UI / Conversión de Ausencia a Cero

*Tabla de Equivalencia de Identificadores entre Capas:*
| Sistema / Capa | Identificador Interno | Ubicación en Código |
| :--- | :--- | :--- |
| **Backend (Capa A)** | `R304` *(EOH vacía)* | [backend/app/core/rules.py:396](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L396-L400) |
| **Frontend Obligatorio (Capa B)**| `mandatoryRules.ts` (Collar zero-check) | [frontend/src/utils/mandatoryRules.ts:351](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L351-L356) |
| **Frontend UI (Capa C)** | `fromCollarInputValue` | [frontend/src/features/collar/CollarView.tsx:166-170](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L166-L170) |

**2. Definición Global**
- **Descripción:** Cuando un campo numérico del formulario de Collar queda en blanco o contiene un valor no parseable (`NaN`), el manejador de interfaz lo sustituye silenciosamente por `0` en lugar del centinela de ausencia `-1` que emplean los demás módulos.
- **Dependencias:** Inputs del formulario de Collar.
- **Estado Actual:** Activa en UI manual.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:270](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L270) (comprueba que en collar el valor `0` debe considerarse equivalente a vacío estricto para bloquear guardado).

**3. Tabla de Manifestaciones por Capa**
| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje al Usuario | Efecto Real |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [rules.py:396](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L396) | `MASTER_ERROR_RULES` | `VACIO` | `eoh is None or eoh <= 0` | `"Profundidad final (EOH) vacía o no numérica en Collar."` | Emite anomalía de severidad `VACIO` |
| **B (Frontend)** | [mandatoryRules.ts:351](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L351) | `validateLogueoMandatory` | `VACIO` | `zeroEmptyCollarKeys.includes(k) ? isBlankOrZero(val) : isBlank(val)` | `"Collar: El campo '{label}' es obligatorio."` | Detecta que el `0` autogenerado por la UI cuenta como vacío y **bloquea el guardado** |
| **C (Implícita UI)** | [CollarView.tsx:166](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L166) | `fromCollarInputValue` | N/A | `const num = parseFloat(val); return isNaN(num) ? 0 : num;` | Ninguno (silencioso) | Transforma celda vacía en el valor `0` |

**4. Discrepancias Detectadas entre Capas**
- *Conflicto Semántico Cero vs Ausencia:* Mientras que en LGG, Estructural y PLT una celda vacía se transforma en `-1` (para distinguir claramente "sin dato" de un valor medido igual a cero), en Collar se transforma en `0`. Para mitigar este efecto colateral, la Capa B tuvo que incorporar la excepción `isBlankOrZero` ([mandatoryRules.ts:351](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L351)), impidiendo que una coordenada o EOH con valor `0` sea guardada en la base de datos.

**5. Decisión del Usuario**
```
[ ] Mantener tal cual
[ ] Modificar (indicar cambios): __________________________________________________
[ ] Unificar severidad a: [ ] CRITICA  [ ] ADVERTENCIA  [ ] ALERTA
[ ] Eliminar regla
```

---

## 6. INFORME DE HALLAZGOS TÉCNICOS

### 6.1 Módulos Confirmados en el Código Real
La inspección estática del código confirmó los siguientes 6 dominios funcionales:
1. **LGG (Logueo Geotécnico General):** Módulo de corridas perforadas (`dbo.LogueoGeotecnicoGeneral`, `lgg_rules.py`, `LggSpreadsheet.tsx`).
2. **Estructural (Logueo Estructural):** Módulo de discontinuidades (`dbo.LogueoEstructural`, `est_rules.py`, `StructuralView.tsx`).
3. **Validación RMR (Nombre Real Confirmado):** Se confirma en el código con el nombre oficial **`Validación RMR`** (tabla `dbo.ValidacionRMR`, grupo `"Validación RMR"` en `rules.py:659`, adaptador `rmr_reader.py` y reglas `rmr_rules.py`).
4. **PLT (Point Load Test / Ensayos de Carga Puntual):** Esquema dedicado `plt.EnsayoPLT`, validador dataframe `validator_plt_regulares.py` y vista `PltView.tsx`.
5. **Collar:** Entidad `dbo.Collar`, lector `collar_survey_reader.py` y vista `CollarView.tsx`.
6. **Survey:** Entidad `dbo.Survey`, lector `collar_survey_reader.py` y grilla de trayectorias en `CollarView.tsx`.

---

### 6.2 Conteo Exhaustivo Conciliado por Unidad

Para evitar sumar magnitudes incompatibles (definiciones, clases, campos y restricciones), los conteos se desglosan por unidad de medida comprobada:

```
========================================================================================
MATRIZ DE CONCILIACIÓN DE CONTEOS [MEDIDO vía scratch/count_rules.py]
========================================================================================

UNIDAD 1: DEFINICIONES DE REGLAS EN CATÁLOGOS BACKEND
- Catálogo General (MASTER_ERROR_RULES en rules.py:27-142):           107 definiciones
    * Bloque R100 (LGG y Físicas):             54 reglas
    * Bloque R200 (Estructural):                20 reglas
    * Bloque R300 (Cruce General y EOH):        8 reglas
    * Bloque R400 (Validación RMR vs LGG):      25 reglas
- Catálogo PLT (CATEGORIES_REGISTRY_PLT_REGULARES en rules_plt.py):    43 categorías
TOTAL DEFINICIONES BACKEND:                                           150 definiciones

UNIDAD 2: CLASES Y MOTORES DE VALIDACIÓN EN BACKEND
- Clases registradas en default_registry (engine/rules/):              16 clases
    * LGG (lgg_rules.py):                       5 clases
    * Estructural (est_rules.py):               4 clases
    * Validación RMR (rmr_rules.py):            3 clases
    * Cruce EOH (eoh_rules.py):                 1 clase
    * Heavy Rules (heavy_rules.py):             3 clases
- Motores independientes de auditoría (validator_plt_regulares.py):     1 clase
TOTAL COMPONENTES/CLASES EJECUTABLES EN BACKEND:                       17 componentes

UNIDAD 3: REGLAS DECLARADAS EN FRONTEND
- Reglas QAQC en caliente (RULES en qaQcRules.ts:125-801):             42 reglas
    * Collar & Survey:                          5 reglas (3 Críticas, 2 Advertencias)
    * LGG:                                     12 reglas (8 Críticas, 4 Advertencias)
    * Estructural:                             12 reglas (8 Críticas, 4 Advertencias)
    * PLT:                                     13 reglas (5 Críticas, 8 Advertencias)
    * Total Severidades:                       19 Críticas (bloquean) + 23 Advertencias
- Campos con regla de obligatoriedad (MANDATORY_FIELD_RULES):          66 campos
    * Collar:                                  10 campos obligatorios
    * Survey:                                   3 campos obligatorios
    * Corridas LGG:                            19 campos obligatorios
    * Estructural:                             15 campos obligatorios
    * Ensayos PLT:                             19 campos obligatorios
TOTAL REGLAS Y CHECKS DECLARADOS EN FRONTEND:                          42 QAQC + 66 Obligatorios

UNIDAD 4: MECANISMOS IMPLÍCITOS EN FRONTEND (CAPA C)
- Clamping y transformaciones silenciosas:                              3 mecanismos
- Auto-cálculos geomecánicos en cliente:                                7 mecanismos
- Restricciones HTML nativas (min/max/step):                            6 mecanismos
- Restricciones por catálogos/selects estáticos:                        7 mecanismos
TOTAL MECANISMOS IMPLÍCITOS INVENTARIADOS:                             23 mecanismos
========================================================================================
```

---

### 6.3 Tipos de Reglas y Patrones Recurrentes

1. **Límites Físicos y Geométricos Absolutos:** Avance máximo de corrida 1.6m (`R102`, `LGG_PERF_MAXIMO_1_6`), recuperación no mayor a avance (`R104`), RQD no mayor a recuperación (`R105`), LRF no mayor a recuperación (`R106`).
2. **Continuidad Topológica Espacial:** Comprobación estricta de que `de[i] == a[i-1]` (tolerancia 0.001m en frontend `LGG_CONTINUIDAD_ESPACIAL`, backend `R101`).
3. **Contención Geométrica Padre-Hijo:** Las estructuras de discontinuidad y los ensayos de PLT deben situarse dentro de una corrida registrada en LGG (`STRUCT_PROFUNDIDAD_HUERFANA`, `PLT_INTERVALO_HUERFANO`, `CAT_PLT_MUESTRA_FUERA_DE_CORRIDA`).
4. **Compatibilidad Geomecánica entre Ensayos y Campo:**
   - Incompatibilidad entre Resistencia ISRM y Grado de Meteorización (`WEATHERING_COMPATIBILITY` en `lgg_rules.py:350` y `qaQcRules.ts:74`).
   - Incompatibilidad geomecánica en RQD (`R141` en `lgg_rules.py:475-496` y `validator.py:115-125`): alerta si se registra RQD > 0 en roca muy débil (`R0`, `R1`) o intensamente meteorizada (`HWA`, `CWC`, `RS`).
5. **Cálculo Matemático Polinómico y Logarítmico Continuo:** Fórmulas de valoración RMR para RQD continuo y Espaciamiento continuo en `calculator.py:17-35`.
6. **Cruce Cuádruple de EOH (Cierre de Sondaje):** Verificación con tolerancia de 0.05m entre Collar, avance final en LGG, mayor profundidad estructural y máxima profundidad de Survey (`CrossModule_EOHRule` en `eoh_rules.py:49` y `qaQcRules.ts:144`).
7. **Partición de Fracturas Naturales:** La suma de fracturas en buzamientos `<30°`, `30°-60°` y `>60°` debe coincidir con el total reportado en `frac_nat` (`R130` en `lgg_rules.py:270` y `LGG_BUZAMIENTOS_NO_COINCIDEN` en `qaQcRules.ts:316`).

---

### 6.4 Reglas Implícitas de Frontend Detectadas (Capa C)

1. **Clamping dinámico en tiempo de tipeo (`onInput`):**  
   *Archivo:* [BaseEditableGrid.tsx:390-401](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/BaseEditableGrid.tsx#L390-L401)  
   *Comportamiento:* Si la columna define `min` o `max`, cualquier valor tipeado fuera de rango es reescrito en el DOM inmediatamente al límite (`e.currentTarget.value = String(col.min)`), impidiendo que el motor QAQC registre el error original.
2. **Restricciones HTML de Ángulos Estructurales:**  
   *Archivo:* [StructuralView.tsx:160-175](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/StructuralView.tsx#L160-L175)  
   *Comportamiento:* `alfa` define `min="0" max="90" step="0.1"`; `beta` define `min="0" max="360" step="0.1"`.
3. **Clamping Silencioso de Negatividad en Collar:**  
   *Archivo:* [CollarView.tsx:180-182](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L180-L182)  
   *Comportamiento:* `if (value < 0) { value = 0; }`. Se aplica en el formulario web manual.

---

### 6.5 Limpiezas y Transformaciones Silenciosas de Datos

1. **Conversión de Celdas Vacías al Centinela `-1`:**  
   *Ubicación:* [BaseEditableGrid.tsx:378-383](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/BaseEditableGrid.tsx#L378-L383)  
   *Lógica:* En grillas numéricas, cadenas vacías `""` o guiones `"-"` se convierten silenciosamente en `-1`.
2. **Conversión de Vacíos a `0` en Collar:**  
   *Ubicación:* [CollarView.tsx:166-170](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L166-L170)  
   *Lógica:* `fromCollarInputValue` convierte campos vacíos o `NaN` en `0`.
3. **Renombrado Automático de Sondajes y Campañas en Ingesta Excel:**  
   *Ubicación:* [excelMapper.ts:462-470](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/excelMapper.ts#L462-L470)  
   *Lógica:* Si el taladro está vacío o es `'None'`, se renombra automáticamente a `'FEGT-SIN-NOMBRE'`. Si la campaña está vacía, a `'SIN-CAMPANA'`.
4. **Auto-cálculo de Fragmentos Menores a 10cm (`small_frag_m`):**  
   *Ubicación:* [LggSpreadsheet.tsx:145](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/LggSpreadsheet.tsx#L145)  
   *Lógica:* `small_frag_m = Math.max(0, perf - rqd - lrf)`.

---

### 6.6 Duplicados y Discrepancias entre Backend y Frontend

1. **Severidades Asimétricas y Lógica de Bloqueo:**  
   - En Frontend, [SaveConfirmModal.tsx:51-71, 287-293](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L51-L71) establece que únicamente `VACIO` y `CRITICA` inhabilitan el botón de guardado. Las `ADVERTENCIA` son tolerables y permiten guardar.
   - En Backend, las reglas homólogas (`R102`, `R104`, `R105`) están tipificadas con `Severity.ALERTA`, lo que significa que el backend no rechaza el guardado ni interrumpe la carga HTTP, sino que resalta las celdas en el reporte de auditoría.
2. **Diferencias en Redondeo Numérico (Comprobación Experimental):**  
   - El script ejecutado [scratch/rounding_comparison.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/rounding_comparison.py) arrojó que en números positivos `ROUND_HALF_UP` de Python ([calculator.py:5-14](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/calculator.py#L5-L14)) y `Math.round()` de JavaScript coinciden en el 100% de los casos evaluados (0.5→1, 1.5→2, 2.5→3).
   - La discrepancia solo se produce en números negativos con mitad exacta (-0.5→0 en JS vs -1 en Python; -1.5→-1 en JS vs -2 en Python), debido a que JavaScript redondea hacia +infinito (`floor(x + 0.5)`).
   - Dado que los ratings de Bieniawski (RMR) son parámetros estrictamente positivos (UCS [0-15], RQD [3-20], Espaciamiento [5-20], Condición [0-30], Agua [0-15]; suma básica [8-100]), no existen ratings negativos en el sistema. Por lo tanto, no se generan desajustes de puntaje por redondeo en enteros positivos.
3. **Bypass del Clamping de Collar en Importación Excel:**  
   - En [CollarView.tsx:180](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L180), la interfaz web aplica clamping de negativos a 0.
   - Sin embargo, en [excelMapper.ts:475-479](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/excelMapper.ts#L475-L479), la función `processExcelDataGeneric` toma los valores crudos de las celdas sin invocar la función de clamping de Collar, permitiendo que un archivo Excel con coordenadas negativas sea importado al taladro.
4. **Desacople de Catálogos SQL vs Código:**  
   Existen tablas de catálogo en base de datos (`cat.DiametroPerfora`, `cat.FactorK_PLT`, `cat.DireccionRuptura`), pero las validaciones de frontend y backend operan sobre diccionarios hardcodeados en memoria.

---

### 6.7 Zonas de Incertidumbre Técnica

Áreas donde el código fuente evidencia divergencias técnicas que requieren definición funcional:

1. **Regla R141 (Incompatibilidad Geomecánica en RQD):**  
   - En backend, [lgg_rules.py:475-496](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L475-L496) y [validator.py:115-125](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L115-L125) emiten `ADVERTENCIA` si se registra `rqd_m > 0` en roca de muy baja resistencia (`R0`, `R1`) o alto grado de intemperismo (`HWA`, `CWC`, `RS`).
   - En frontend, en [qaQcRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts) no existe ninguna regla homóloga para R141, permitiendo al usuario ingresar y guardar estos datos sin ninguna alerta previa en la interfaz.
2. **Diferenciación de Reglas de Agua en RMR (R420 vs R310):**  
   - `R420` ([rules.py:541](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L541)): "Presencia de Agua en RMR difiere de las observaciones de LGG." Es una regla de cruce intermódulo.
   - `R310` ([rules.py:656](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L656) y [rmr_rules.py:337](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L337)): "Presencia de Agua en RMR no coincide con tabla teórica." Valida que el valor pertenezca al catálogo admitido `{'CDC', 'DPH', 'WTM', 'DGE', 'FGF'}`.
3. **Auto-detección Heurística de Proyecto Minero en PLT:**  
   En [validator_plt_regulares.py:110-117](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/validator_plt_regulares.py#L110-L117), la función `detect_project_for_drillhole` asigna el proyecto `'chalco'` si el nombre contiene `-CB`, `_CB` o `CHALCO`, y por defecto asigna `'ferrobamba'` a todos los demás casos. Si un taladro de Chalcobamba no contiene esas subcadenas, el backend le aplicará el Factor K de Ferrobamba.

---

## 7. LISTA DE EVIDENCIA Y VERIFICACIÓN DE ARCHIVOS

### a) Archivos Leídos Completos (Línea 1 a Fin de Archivo)

1. [backend/app/core/rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L1-L673) — Líneas 1 a 673 (Catálogo maestro SSOT de 107 reglas).
2. [backend/app/core/rules_plt_regulares.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules_plt_regulares.py#L1-L676) — Líneas 1 a 676 (Catálogo canónico de 43 categorías PLT y factores K).
3. [backend/app/core/validator_plt_regulares.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/validator_plt_regulares.py#L1-L919) — Líneas 1 a 919 (Motor de auditoría dataframe PLT y cruce con LGG).
4. [backend/app/core/engine/rules/common.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/common.py#L1-L95) — Líneas 1 a 95 (Constantes, catálogos geomecánicos y funciones de sanitización).
5. [backend/app/core/engine/rules/lgg_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L1-L497) — Líneas 1 a 497 (5 clases de validación de corridas LGG).
6. [backend/app/core/engine/rules/est_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L1-L346) — Líneas 1 a 346 (4 clases de validación de discontinuidades).
7. [backend/app/core/engine/rules/rmr_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L1-L426) — Líneas 1 a 426 (3 clases de validación y cruce de RMR con LGG).
8. [backend/app/core/engine/rules/eoh_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L1-L390) — Líneas 1 a 390 (Regla `CrossModule_EOHRule`, cruce cuádruple EOH).
9. [backend/app/core/engine/rules/heavy_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/heavy_rules.py#L1-L217) — Líneas 1 a 217 (3 clases de validación pesada y anomalías geomecánicas).
10. [backend/app/core/engine/rules/__init__.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/__init__.py#L1-L69) — Líneas 1 a 69 (Auto-registro de las 16 clases modulares en `default_registry`).
11. [backend/app/core/engine/registry.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/registry.py#L1-L49) — Líneas 1 a 49 (Implementación de `RuleRegistry`).
12. [backend/app/core/adapters/excel/collar_survey_reader.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/collar_survey_reader.py#L1-L282) — Líneas 1 a 282 (Lector de planillas Collar & Survey).
13. [frontend/src/utils/qaQcRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L1-L894) — Líneas 1 a 894 (SSOT de reglas QAQC activas en cliente, 42 reglas).
14. [frontend/src/utils/qaqcValidator.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaqcValidator.ts#L1-L629) — Líneas 1 a 629 (Validador legado de frontend, verificado desacople).
15. [frontend/src/utils/mandatoryRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L1-L481) — Líneas 1 a 481 (Matriz booleana de campos obligatorios, 66 campos).
16. [frontend/tests/qaQcCollarSurvey.test.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L1-L132) — Líneas 1 a 132 (Suite de pruebas automatizadas de Collar & Survey).
17. [tests/test_formal_qa_matrix.mjs](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L1-L323) — Líneas 1 a 323 (Suite formal de QA: equivalencia, transiciones y tablas de decisión).

### b) Archivos Leídos Parcialmente (con Rangos Específicos)

1. `Reglas.md` — Líneas 1 a 50 (Leído en paso 1 del turno inicial; notas de correlación geomecánica descartadas como fuente; verificado en código).
2. [frontend/src/components/common/SaveConfirmModal.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L40-L110) — Líneas 40 a 110 y 240 a 305 (Evaluación de `blockingIssues`, conteo `totalBlockingCount` y botón `disabled`).
3. [frontend/src/utils/excelMapper.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/excelMapper.ts#L320-L365) — Líneas 320 a 365 y 430 a 495 (Mapeo de campos esperados y función `processExcelDataGeneric` que omite clamping).
4. [backend/app/validator.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L75-L140) — Líneas 75 a 140 (Función `validate_row_qaqc` y regla `R141`).
5. [backend/app/calculator.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/calculator.py#L1-L35) — Líneas 1 a 35 (Función `round_half_up` con `Decimal` y fórmulas RMR).
6. [frontend/src/features/collar/CollarView.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L140-L195) — Líneas 140 a 195 (Manejadores `fromCollarInputValue`, `handleCollarChangeWithClamping` e inputs de Survey).
7. [backend/app/core/adapters/excel/est_reader.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/est_reader.py#L85-L135) — Líneas 85 a 135 (Sanitización y lectura de `dip` y `azimuth` en estructuras).
8. [backend/app/core/adapters/excel/patterns.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/patterns.py#L60-L75) — Líneas 60 a 75 y 145 a 155 (Mapeos difusos de columnas de dip/azimuth).

### c) Archivos Inspeccionados Mediante Búsqueda Grep / Regex (con Patrones Documentados)

1. `backend/app/**/*.py`: Patrón regex `\b(dip|azimuth)\b` (42 coincidencias; confirmó que en backend la validación de rango 0-90° existe para discontinuidades estructurales en `est_rules.py:149`, pero no para lecturas de Survey en `collar_survey_reader.py`).
2. `tests/`, `frontend/tests/`, `backend/tests/`: Patrón regex `\b(SURVEY_|COLLAR_)\w*` (23 coincidencias; confirmó tests automatizados en `qaQcCollarSurvey.test.ts` y pruebas de frontera en `test_formal_qa_matrix.mjs`).
3. `frontend/src/**/*.{ts,tsx}`: Patrón regex `\b(validateLogueoQAQC|validateLogueoMandatory|totalBlockingCount|hasBlockingErrors)\b` (identificó la arquitectura de bloqueo de guardado en `SaveConfirmModal.tsx`).
4. `frontend/src/**/*.{ts,tsx}`: Patrones regex `(min=|max=|step=|Math\.max\(0|Math\.round)` (inventarió los 23 mecanismos de la Capa C).

---

> **Fin del Entregable de la Fase 1.1**  
> *Esperando confirmación del usuario para proceder con la catalogación completa en la Fase 2.*
