# MÓDULO 6: CRUCE GENERAL Y EOH — HOJAS POR VARIABLE CRUZADA

> **Documento:** `06_CRUCE_GENERAL_Y_EOH.md`  
> **Versión:** 2.5 (reestructurado por hojas de variable cruzada, fichas atómicas, decisiones de negocio D0-D9 y consideración de nuevas reglas)  
> **Ámbito:** Integridad espacial y cierre de perforación (*End of Hole* — EOH), cruce cuádruple entre Collar, Survey, Logueo General (LGG) y Logueo Estructural (LG EST), reglas de ausencia, integridad jerárquica y consistencia multiproyecto.  
> **Fuente de verdad:** Código fuente del sistema (`eoh_rules.py`, `rules.py`, `collar_survey_reader.py`, `ddh_excel_exporter.py`, `qaQcRules.ts`, `mandatoryRules.ts`, `models.py`). No se emplearon documentos `.md` externos.  

---

## RESUMEN DE CAMBIOS RESPECTO A LA VERSIÓN 2.0

1. **Reorganización por Variable Cruzada:** Se sustituyó el listado plano de fichas por 8 hojas específicas organizadas por campo de cruce (`collar_eoh`, `survey_max_depth`, `lgg_max_a`, `est_max_depth`, `rmr_taladro`, `collar_taladro`, `survey_taladro`, `proyecto_campana`).
2. **Matriz de 10 Columnas por Fila:** Cada manifestación técnica cuenta con sus 10 columnas obligatorias, declarando explícitamente su mecanismo real, condición de disparo, severidad, ficha atómica asociada y casillas de decisión.
3. **Separación Atómica Estricta:** Se independizaron reglas que antes se documentaban agrupadas: `R301` (cruce cuádruple de cotas), `R302` (ausencia de Collar), `R303` (ausencia de Survey), `R304` (EOH no numérico), `R305` (Survey sin lecturas numéricas), `R306` (Collar duplicado discrepante), `R307` (taladro huérfano sin LGG), `R216` / `R216_A` (profundidad estructural excede LGG) y `R159` (consistencia de proyecto).
4. **Incorporación de Fichas Informativas D8 y D4:** Se agregaron las fichas `EOH-INF-001` (inventario informativo de taladros presentes solo en Collar/Survey sin LGG) y `EOH-INF-002` (normalización de campaña única desde corridas LGG para suprimir falsos rótulos).
5. **Tabla 'Considerar nuevas reglas':** Incorporada al pie de cada una de las 8 hojas de variable con 9 columnas y opción `[ ] Falta enunciar bien` para registrar sugerencias geológicas en proceso de formulación.
6. **Centralización de Decisiones:** Las tablas de manifestaciones del Apéndice A eliminaron la columna de decisión; la decisión se toma exclusivamente en las tablas de la Sección 3.

---

## 1. CÓMO USAR ESTE DOCUMENTO

- **Una hoja por variable cruzada:** Cada hoja reúne exhaustivamente todas las reglas que evalúan esa variable técnica (obligatoriedad, cotas límite, unicidad, integridad referencial y cruces con otros módulos).
- **Una fila = una regla en una capa:** Permite auditar y decidir independientemente sobre el backend (`Revisión Excel`) y el frontend (`Motor QAQC`).
- **Decisión en cada fila:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, detalle el motivo en **Comentario**.
- **Filas 'Decisión en ...':** Indican que la regla afecta a múltiples variables y su decisión se centraliza en la hoja principal para evitar decisiones contradictorias.
- **Fichas del Apéndice A:** Detalle técnico completo (condición exacta, mensajes literales, código fuente y tests de verificación).

### Leyenda de Componentes y Mecanismos

| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |
| :--- | :--- | :--- |
| **Revisión Excel (Backend)** | `CrossModule_EOHRule` (`eoh_rules.py`) | Se ejecuta al procesar lotes de importación o auditoría general. Emite reporte consolidado (`ALERTA` / `VACIO` / `INFO`). |
| **Motor QAQC (Frontend)** | `qaQcRules.ts` / `mandatoryRules.ts` | Se ejecuta reactivamente en memoria en el navegador. `CRITICA` y `VACIO` bloquean el guardado; `ADVERTENCIA` notifica pero permite guardar. |
| **Base de Datos (SQL Server)** | `models.py` / `dbo.Collar`, `dbo.Survey`, `dbo.LogueoGeneral` | Restricciones de integridad referencial, tipos de datos y `NOT NULL`. |
| **Exportador Reporte Excel** | `ddh_excel_exporter.py` | Genera la pestaña `Cruce Collar-Survey` si al menos un archivo fue provisto (`D7`). |
| **Auditoría Estructural (Backend)** | `LogueoEstructuralRule` (`est_rules.py`) | Audita que ninguna discontinuidad supere el avance máximo del sondaje en LGG. |

### Criterio de Vacío y Tolerancia Paramétrica

- **Tolerancia Paramétrica EOH:** Fijada en `0.05` metros (5 centímetros) tanto en backend (`TOLERANCIA_EOH_METROS = 0.05`) como en frontend (`qaQcRules.ts:160`). Toda discrepancia absoluta menor o igual a 5 cm es aceptada como concordante.
- **Criterio de Vacío:** En `collar_eoh`, el valor `0` y `-1` cuentan como **vacío** (`isBlankOrZero` en `mandatoryRules.ts:352`). En `survey_max_depth`, el valor `0.0` es una cota admisible de inicio de pozo, mientras que `-1` y celdas no numéricas cuentan como vacío (`isBlank`).

### Rutas de los Archivos Citados

| Nombre corto | Ruta en el repositorio |
| :--- | :--- |
| `eoh_rules.py` | [backend/app/core/engine/rules/eoh_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py) |
| `rules.py` | [backend/app/core/rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py) |
| `est_rules.py` | [backend/app/core/engine/rules/est_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py) |
| `collar_survey_reader.py` | [backend/app/core/adapters/excel/collar_survey_reader.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/collar_survey_reader.py) |
| `ddh_excel_exporter.py` | [backend/app/services/ddh_excel_exporter.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/services/ddh_excel_exporter.py) |
| `qaQcRules.ts` | [frontend/src/utils/qaQcRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts) |
| `mandatoryRules.ts` | [frontend/src/utils/mandatoryRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts) |
| `models.py` | [backend/app/models.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py) |

---

## 2. MATRIZ GENERAL DE VALIDACIÓN CRUZADA Y CAMPOS EVALUADOS

### Tabla de Presencia Requerida y Obligatoriedad por Variable Cruzada

| Variable / Campo Cruzado | Regla Backend (código:línea) | Restricción BD | Frontend QAQC | Severidad | ¿0 y -1 cuentan como vacío? | Decisión |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_eoh` (Profundidad EOH Collar) | `eoh_rules.py:211-224` (`R304`) | `NOT NULL` (`dbo.Collar.ProfundidadTotal`) | `mandatoryRules.ts:352` | `VACIO` / `CRITICA` | 0 SÍ (`isBlankOrZero`), -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |
| `survey_max_depth` (Máxima profundidad Survey) | `eoh_rules.py:258-271` (`R305`) | `NOT NULL` (`dbo.Survey.ProfundidadMedida`) | `mandatoryRules.ts:55-61` | `VACIO` / `CRITICA` | 0 NO (cota válida), -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |
| `lgg_max_a` (Avance acumulado LGG) | `eoh_rules.py:108-132` (`R307`) | `NOT NULL` (`dbo.LogueoGeneral.A`) | `mandatoryRules.ts:40-45` | `ALERTA` / `CRITICA` | 0 SÍ (avance > 0 requerido), -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |
| `est_max_depth` (Profundidad Estructural) | `est_rules.py:230-235` (`R216`) | `NOT NULL` (`dbo.LogueoEstructural.Profundidad`) | `qaQcRules.ts:413-431` | `ALERTA` / `CRITICA` | 0 NO, -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |
| `rmr_taladro` (Taladro en RMR) | `eoh_rules.py:119-132` (`R307`) | Contexto de validación | N/A (batch backend) | `ALERTA` | N/A (texto) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |
| `collar_taladro` (Taladro en Collar) | `eoh_rules.py:176-189` (`R302`) | `NOT NULL` (`dbo.Sondajes.Taladro`) | `mandatoryRules.ts:34` | `ALERTA` / `CRITICA` | N/A (texto) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |
| `survey_taladro` (Taladro en Survey) | `eoh_rules.py:241-254` (`R303`) | `NOT NULL` (`dbo.Survey.Taladro`) | `mandatoryRules.ts:55` | `ALERTA` / `CRITICA` | N/A (texto) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |
| `proyecto_campana` (Proyecto / Campaña) | `rules.py:632-636` (`R159`) | `NULL` (`dbo.Sondajes.Proyecto`) | `mandatoryRules.ts:35` | `ALERTA` / `CRITICA` | 0 SÍ (en campaña), -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |

### Avance de Revisión por Variable Cruzada

| Variable Cruzada | Filas Totales | Decididas | Pendientes | Por Verificar | Estado |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `collar_eoh` (Profundidad Final Oficial EOH en Collar) | 6 | 0 | 6 | 2 | Pendiente |
| `survey_max_depth` (Profundidad Máxima Registrada en Survey) | 4 | 0 | 4 | 1 | Pendiente |
| `lgg_max_a` (Avance Final Acumulado en Logueo General (LGG)) | 4 | 0 | 4 | 1 | Pendiente |
| `est_max_depth` (Profundidad Máxima Registrada en Logueo Estructural) | 4 | 0 | 4 | 1 | Pendiente |
| `rmr_taladro` (Registro e Integridad de Taladro en Validación RMR) | 2 | 0 | 2 | 1 | Pendiente |
| `collar_taladro` (Identificador y Existencia de Taladro en Hoja Collar) | 3 | 0 | 3 | 1 | Pendiente |
| `survey_taladro` (Identificador y Existencia de Taladro en Hoja Survey) | 3 | 0 | 3 | 1 | Pendiente |
| `proyecto_campana` (Nombre de Proyecto y Campaña Multimódulo) | 2 | 0 | 2 | 1 | Pendiente |

---

## 3. HOJAS POR VARIABLE CRUZADA

### 6.1 Variables de Profundidad Final (EOH)

#### `collar_eoh` — Profundidad Final Oficial EOH en Collar

- **Columna en BD:** `dbo.Collar.ProfundidadTotal` · **Tipo:** `NUMERIC(8,2)` · **Nulable en BD:** NO · **Origen del valor:** Digitado en cabecera Collar / Importado Excel
- **Avance:** 0 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_eoh.CRU.1` | Cruce cuádruple de profundidad final EOH vs avance máximo LGG (tolerancia 0.05m) | Revisión Excel (Backend) | Siempre que Collar y LGG estén cargados en el lote | `ALERTA` · Registra anomalía R301 y genera diagnóstico cruce_collar_survey | eoh_rules.py:350-363 | EOH-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_eoh.CRU.2` | Discrepancia EOH entre Collar y avance final acumulado en LGG (> 0.05m) | Motor QAQC (Frontend) | Al evaluar sondaje en UI si existen corridas registradas en LGG | `ADVERTENCIA` · Distintivo ámbar en cabecera; permite guardar | qaQcRules.ts:159-165 | EOH-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_eoh.OBL.1` | Profundidad final EOH vacía, nula o no numérica en archivo Collar | Revisión Excel (Backend) | Siempre que el archivo Collar sea suministrado en la auditoría | `VACIO` · Registra anomalía R304; asigna estado SIN_REFERENCIA | eoh_rules.py:211-224 | EOH-CRU-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_eoh.OBL.2` | Campo EOH obligatorio para guardar en cabecera Collar (isBlankOrZero) | Motor QAQC (Frontend) | Siempre al guardar o actualizar cabecera del sondaje en UI | `VACIO` · Resalta en rojo; bloquea guardado en modal | mandatoryRules.ts:352 | COL-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_eoh.DUP.1` | Taladro duplicado en Collar con cotas EOH discrepantes | Revisión Excel (Backend) | Si un mismo taladro aparece >1 vez en Collar con cotas EOH distintas | `ALERTA` · Registra anomalía R306; asigna estado SIN_REFERENCIA | eoh_rules.py:194-207 | EOH-CRU-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_eoh.CRU.3` | Lectura de Survey excede la profundidad final EOH oficial (depth > eoh) | Motor QAQC (Frontend) | Siempre que existan lecturas de Survey y EOH oficial en Collar | `CRITICA` · Resalta fila en rojo; bloquea guardado en UI | qaQcRules.ts:138-140 | SUR-DEP-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En backend, la tolerancia física es de 0.05 m (`TOLERANCIA_EOH_METROS = 0.05`), simétrica a frontend, pero su severidad es asimétrica: `ALERTA` no bloqueante en auditoría batch vs `ADVERTENCIA` en QAQC reactivo de UI.
- Si no se suministra el archivo de Collar, el motor opera en modo desacoplado (`D0`), marcando el estado como `NO_CARGADO` sin alertar error.
- En caso de duplicados en Collar con cotas distintas, el backend aplica `D2` y suspende la evaluación del taladro asignando `SIN_REFERENCIA`.
- Comentario: 

**Por verificar:**
- Confirmar si las discrepancias EOH en auditoría masiva deben escalar a `CRITICA` cuando el desvío supere 1.0 metro.
- Verificar si se debe exigir obligatoriamente el archivo Collar en toda auditoría de cierre de sondajes.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 6.2 Variables de Profundidad Final (EOH)

#### `survey_max_depth` — Profundidad Máxima Registrada en Survey

- **Columna en BD:** `dbo.Survey.ProfundidadMedida` · **Tipo:** `NUMERIC(7,2)` · **Nulable en BD:** NO · **Origen del valor:** Planilla de trayectorias (Devico / Reflex) / Grilla Survey
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `survey_max_depth.CRU.1` | Lectura de Survey excede la profundidad final EOH oficial (depth > eoh) | Motor QAQC (Frontend) | En toda lectura de Survey con cota EOH oficial disponible | `CRITICA` · Resalta celda en rojo; bloquea guardado en UI | qaQcRules.ts:138-140 | SUR-DEP-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `survey_max_depth.CRU.2` | Cruce cuádruple de profundidad final Survey vs LGG y Collar (tolerancia 0.05m) | Revisión Excel (Backend) | Siempre que archivo Survey esté provisto en el lote | `ALERTA` · Registra anomalía R301 si abs(delta) > 0.05m | eoh_rules.py:350-363 | EOH-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `survey_max_depth.OBL.1` | Todas las profundidades (Depth) están vacías o no son numéricas en Survey | Revisión Excel (Backend) | Siempre que el archivo Survey sea provisto en la auditoría | `VACIO` · Registra anomalía R305; asigna estado SIN_REFERENCIA | eoh_rules.py:258-271 | EOH-CRU-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `survey_max_depth.OBL.2` | Lecturas de profundidad Depth obligatorias fila a fila en grilla Survey | Motor QAQC (Frontend) | En cada fila ingresada en la grilla interactiva de Survey | `CRITICA` · Bloquea guardado en modal UI | mandatoryRules.ts:55-61 | SUR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- `R305` en backend solo se dispara si el 100% de las lecturas del taladro carecen de profundidad numérica; filas intermedias en blanco son filtradas silenciosamente.
- En frontend, cualquier celda vacía o en -1 en `depth` bloquea inmediatamente el guardado por obligatoriedad fila a fila (`SUR-MAN-001`).
- Comentario: 

**Por verificar:**
- Verificar si el lector Excel de Survey debe levantar alerta explícita ante filas intermedias con `Depth` en blanco en lugar de omitirlas.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 6.3 Variables Maestras de Sondaje

#### `lgg_max_a` — Avance Final Acumulado en Logueo General (LGG)

- **Columna en BD:** `dbo.LogueoGeneral.A` · **Tipo:** `NUMERIC(7,2)` · **Nulable en BD:** NO · **Origen del valor:** Fin de tramo ('a') de la última corrida diamantina
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lgg_max_a.CRU.1` | Avance final LGG como eje maestro de cruce EOH con Collar, Survey y Estructural | Revisión Excel (Backend) | En todo taladro registrado en Logueo General (LGG) | `ALERTA` · Define cota de contraste y estado global de concordancia | eoh_rules.py:104-106, 350-363 | EOH-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lgg_max_a.CRU.2` | Discrepancia EOH entre avance acumulado en LGG y Collar (> 0.05m) | Motor QAQC (Frontend) | Al contrastar la cabecera del sondaje con corridas LGG | `ADVERTENCIA` · Permite guardar en interfaz web | qaQcRules.ts:159-165 | EOH-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lgg_max_a.CRU.3` | Taladro huérfano sin LGG: registra datos en módulos secundarios pero no en LGG | Revisión Excel (Backend) | Al existir taladro en Estructural o RMR sin corrida en LGG | `ALERTA` · Registra anomalía R307; clasifica como SIN_REFERENCIA | eoh_rules.py:119-132 | EOH-CRU-007 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lgg_max_a.CRU.4` | Profundidad en Logueo Estructural excede el límite final registrado en LGG | Revisión Excel (Backend) | Si discontinuidad o corrida estructural supera el max_lgg del sondaje | `ALERTA` · Registra anomalía R216 / R216_A en reporte | est_rules.py:230-235 | EOH-CRU-008 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La Decisión D3 establece al LGG como la lista maestra estricta del proyecto; taladros sin corridas en LGG quedan automáticamente sin validación de cierre EOH.
- Si un taladro registra corrida en LGG pero con avance acumulado <= 0.0 m, es catalogado de inmediato como huérfano R307.
- Comentario: 

**Por verificar:**
- Determinar el tratamiento de sondajes en proceso de perforación donde los ensayos geomecánicos se reciben antes de completar el logueo de testigos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 6.4 Variables de Estructura Geológica

#### `est_max_depth` — Profundidad Máxima Registrada en Logueo Estructural

- **Columna en BD:** `dbo.LogueoEstructural.Profundidad` · **Tipo:** `NUMERIC(7,2)` · **Nulable en BD:** NO · **Origen del valor:** Profundidad física de la junta más profunda del sondaje
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `est_max_depth.CRU.1` | Profundidad individual de discontinuidad excede el límite final de LGG (depth > max_lgg) | Revisión Excel (Backend) | En toda estructura con profundidad métrica reportada | `ALERTA` · Registra anomalía R216 en reporte de auditoría | est_rules.py:234-235 | EOH-CRU-008 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `est_max_depth.CRU.2` | Profundidad final de corrida ('a:') excede el límite final registrado en LGG | Revisión Excel (Backend) | En toda estructura que declara corrida asociada 'a' | `ALERTA` · Registra anomalía R216_A en reporte de auditoría | est_rules.py:230-231 | EOH-CRU-008 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `est_max_depth.CRU.3` | Cruce cuádruple de profundidad final Estructural vs LGG (tolerancia 0.05m) | Revisión Excel (Backend) | En todo taladro con datos estructurales y corridas LGG | `ALERTA` · Discrepancia si abs(delta) > 0.05m | eoh_rules.py:280-288 | EOH-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `est_max_depth.CRU.4` | Profundidad huérfana de junta no corresponde a ningún tramo de corrida en LGG | Motor QAQC (Frontend) | En toda estructura ingresada en la grilla de Logueo Estructural | `CRITICA` · Bloquea el guardado en modal UI | qaQcRules.ts:413-431 | EST-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Asimetría de severidad notable: `R216` en backend es `ALERTA` (no interrumpe la auditoría), mientras que `STRUCT_PROFUNDIDAD_HUERFANA` en frontend es `CRITICA` y bloquea el guardado del logueo.
- El backend cuenta con dos variantes atómicas para exceso de profundidad: `R216` (para celda `profundidad`) y `R216_A` (para celda `a`).
- Comentario: 

**Por verificar:**
- Evaluar si `R216` en backend debe ascender a `CRITICA` cuando la estructura sobrepase en más de 0.5m el avance físico de perforación.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 6.5 Variables de Validación Geomecánica RMR

#### `rmr_taladro` — Registro e Integridad de Taladro en Validación RMR

- **Columna en BD:** `Contexto de Validación (rmr_by_taladro)` · **Tipo:** `VARCHAR(50)` · **Nulable en BD:** NO · **Origen del valor:** Planilla de cálculo de parámetros RMR (Bieniawski 1989)
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rmr_taladro.CRU.1` | Taladro registrado en Validación RMR pero ausente en Logueo General (t_aux not in max_lgg) | Revisión Excel (Backend) | Si un taladro registra tramos RMR y no existe en LGG (o max_lgg <= 0) | `ALERTA` · Registra anomalía R307; asigna estado SIN_REFERENCIA | eoh_rules.py:119-132 | EOH-CRU-007 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr_taladro.CRU.2` | Corridas de RMR huérfanas sin coincidencia en tramos de corrida de LGG | Revisión Excel (Backend) | En cada intervalo de corrida RMR evaluado | `ALERTA` · Registra anomalía R401 en auditoría geomecánica | rules.py:427-431 | RMR-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La validación RMR se realiza en la arquitectura actual exclusivamente en backend mediante importación batch; no existe grilla reactiva frontend para RMR.
- Si un taladro tiene corrida RMR huérfana, emite tanto `R401` a nivel corrida como `R307` a nivel taladro si el sondaje no existe del todo en LGG.
- Comentario: 

**Por verificar:**
- Confirmar si las planillas de Validación RMR serán integradas al módulo web interactivo en la Fase 3.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 6.6 Integridad de Sondaje y Trayectoria

#### `collar_taladro` — Identificador y Existencia de Taladro en Hoja Collar

- **Columna en BD:** `dbo.Sondajes.Taladro` · **Tipo:** `VARCHAR(50)` · **Nulable en BD:** NO · **Origen del valor:** Identificador oficial del sondaje (HOLE_ID)
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_taladro.CRU.1` | Ausencia de fila en Collar para taladro registrado en LGG (has_collar_file and t not in eoh_collar) | Revisión Excel (Backend) | Si el archivo Collar fue suministrado y el taladro de LGG no existe en él | `ALERTA` · Registra anomalía R302; asigna estado SIN_REFERENCIA | eoh_rules.py:176-189 | EOH-CRU-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_taladro.CRU.2` | Taladro duplicado en Collar con cotas EOH discrepantes | Revisión Excel (Backend) | Si un código de taladro aparece repetido con profundidades distintas | `ALERTA` · Registra anomalía R306; suspende evaluación | eoh_rules.py:194-207 | EOH-CRU-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_taladro.INF.1` | Inventario informativo de taladros presentes solo en Collar pero ausentes en LGG (Decisión D8) | Revisión Excel (Backend) | Taladros en Collar que no registran avance de perforación en LGG | `INFO` · Expone estado SOLO EN COLLAR/SURVEY en diagnóstico | eoh_rules.py:365-388 | EOH-INF-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La Decisión D8 permite inventariar los taladros planificados o perforados que no han sido logueados en LGG sin levantar falsos positivos de error.
- Normalización de taladros: se aplica `.strip()` riguroso en backend para evitar que espacios invisibles rompan el emparejamiento con LGG.
- Comentario: 

**Por verificar:**
- Confirmar si los taladros SOLO EN COLLAR/SURVEY deben ser resaltados en el resumen ejecutivo del reporte Excel.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 6.7 Integridad de Sondaje y Trayectoria

#### `survey_taladro` — Identificador y Existencia de Taladro en Hoja Survey

- **Columna en BD:** `dbo.Survey.Taladro` · **Tipo:** `VARCHAR(50)` · **Nulable en BD:** NO · **Origen del valor:** Identificador del sondaje en planilla de survey (HOLE_ID)
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `survey_taladro.CRU.1` | Ausencia de lecturas de Survey para taladro registrado en LGG (has_survey_file and t not in max_survey) | Revisión Excel (Backend) | Si el archivo Survey fue suministrado y el taladro de LGG no tiene lecturas | `ALERTA` · Registra anomalía R303; asigna estado SIN_REFERENCIA | eoh_rules.py:241-254 | EOH-CRU-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `survey_taladro.CRU.2` | Ausencia total de profundidades válidas para el taladro en Survey | Revisión Excel (Backend) | Si el taladro tiene filas en Survey pero todas con Depth no numérico | `VACIO` · Registra anomalía R305; asigna estado SIN_REFERENCIA | eoh_rules.py:258-271 | EOH-CRU-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `survey_taladro.INF.1` | Inventario informativo de taladros presentes solo en Survey pero ausentes en LGG (Decisión D8) | Revisión Excel (Backend) | Taladros con mediciones en Survey que no registran avance en LGG | `INFO` · Expone estado SOLO EN COLLAR/SURVEY en diagnóstico | eoh_rules.py:365-388 | EOH-INF-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Si no se sube el archivo de Survey, el backend marca `NO_CARGADO` y suprime `R303` para evitar falsos positivos cuando el usuario solo audita Collar y LGG (`D0`).
- Survey ausente no bloquea el guardado en UI a menos que el usuario intente ingresar a la pestaña de Survey e inserte filas vacías.
- Comentario: 

**Por verificar:**
- Confirmar si para taladros de más de 100 metros se debe requerir Survey como regla bloqueante en la importación.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 6.8 Metadatos y Consistencia Multiproyecto

#### `proyecto_campana` — Nombre de Proyecto y Campaña Multimódulo

- **Columna en BD:** `dbo.Sondajes.Proyecto / dbo.Sondajes.Campaña` · **Tipo:** `VARCHAR(50) / VARCHAR(50)` · **Nulable en BD:** SÍ · **Origen del valor:** Cabecera de sondaje / Inferencia desde corridas diamantinas
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `proyecto_campana.CRU.1` | Proyecto no registrado o discrepante entre hojas del mismo sondaje | Revisión Excel (Backend) | En lotes multimódulo o planillas cruzadas con datos de cabecera | `ALERTA` · Registra anomalía R159 en reporte consolidado | rules.py:632-636 | CRU-GEN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `proyecto_campana.INF.1` | Normalización e inferencia de campaña única desde corridas LGG (Decisión D4) | Revisión Excel (Backend) | Al clasificar incidencias de EOH por año o campaña | `INFO` · Resuelve año numérico o None; nunca emite 'N/A' ni 'Varias' | eoh_rules.py:157-160 | EOH-INF-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- `R159` está declarada en el catálogo maestro de backend (`rules.py:632-636`), pero actualmente no cuenta con motor de verificación cruzada en tiempo real en frontend ni con catálogo foráneo `cat.Proyectos` en SQL Server.
- La función `_extraer_campana_taladro` (`eoh_rules.py:19-46`) suprime activamente rótulos ambiguos como 'N/A', 'NA', '0' o 'Varias', garantizando que los filtros por año del dashboard no se distorsionen.
- Comentario: 

**Por verificar:**
- Verificar si se debe implementar un selector forzado de proyecto en el frontend que restrinja los valores a los tajos oficiales (Ferrobamba, Chalcobamba, Sulphide).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

## APÉNDICE A: CATÁLOGO DE FICHAS ATÓMICAS

> Este apéndice contiene la especificación atómica detallada de las 11 fichas técnicas de Cruce General y EOH.
> Las decisiones de aceptación, modificación o descarte se toman exclusivamente en las tablas de la Sección 3.

---

### EOH-CRU-001: Cruce Cuádruple de Profundidad Final (EOH) entre LGG, Collar, Survey y Estructural

**Usado en filas de hoja:** `collar_eoh.CRU.1`, `collar_eoh.CRU.2`, `survey_max_depth.CRU.2`, `lgg_max_a.CRU.1`, `lgg_max_a.CRU.2`, `est_max_depth.CRU.3`

**1. Identificación y Columnas**
- **Columna Principal:** `prof_final_eoh (`dbo.Collar.ProfundidadTotal`)`
- **Columnas Relacionadas:** `a (`dbo.LogueoGeneral.A`), depth (`dbo.Survey.ProfundidadMedida`), profundidad (`dbo.LogueoEstructural.Profundidad`)`
- **Tipo de Regla:** Cruce Intermódulo / Consistencia de Cierre de Sondaje
- **Celda(s) donde se Muestra el Error:** Frontend: Badge ámbar en cabecera Collar (`header-prof_final_eoh`). Backend: Reporte de auditoría y estructura diagnóstica `cruce_collar_survey`.

**2. Definición Global y Dependencias**
- **Descripción:** La cota métrica de fondo de pozo oficial del sondaje (End of Hole — EOH) debe ser consistente en todas las fuentes de datos. El sistema contrasta el avance máximo de las corridas diamantinas de LGG (max a) frente al EOH oficial de Collar, la máxima profundidad registrada en trayectorias de Survey (max depth) y la discontinuidad más profunda en Logueo Estructural (max profundidad). Se aplica una tolerancia física centralizada de +/- 0.05 metros (TOLERANCIA_EOH_METROS = 0.05). Si la discrepancia absoluta supera 0.05m en cualquier par activo, se califica el estado global como DISCREPANCIA y se emite la anomalía R301.
- **Dependencias:** Requiere que el taladro posea corridas en LGG (lista maestra D3). Si Collar o Survey no fueron provistos en la sesión, opera en modo desacoplado (Decisión D0: marca NO_CARGADO sin generar falsos positivos).
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:350-363](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L350-L363) | `CrossModule_EOHRule.evaluate` | `ALERTA` | `estado_global == 'DISCREPANCIA' (abs(delta) > 0.05m en cualquier par activo con LGG)` | "Las profundidades finales del taladro no coinciden entre módulos (LGG, Estructural, Collar, Survey). Datos evaluados -> {datos_str}.{campania_msg_extra}" | Registra anomalía R301 en auditoría; genera resumen diagnóstico estructurado en metadata cruce_collar_survey. | **MISMA CONDICIÓN** |
| **B (Frontend QAQC)** | [qaQcRules.ts:159-165](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L159-L165) | `COLLAR_EOH_DISCREPA_LGG.evalua` | `ADVERTENCIA` | `Math.abs(maxLgg - eoh) > 0.05` | "Discrepancia EOH: Collar ({eoh}m) difiere del avance final en LGG ({maxLgg}m) [Δ = {delta}m, tol 0.05m]." | Muestra badge ámbar en cabecera; permite guardar al usuario (SaveConfirmModal.tsx:248). | **MISMA CONDICIÓN (enfoque reactivo Collar vs LGG)** |

**4. Relacionadas (no equivalentes)**
- `SUR-DEP-001` (Survey depth excede EOH oficial).
- `EST-CRU-001` (Profundidad estructural fuera de tramo LGG).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:152-240](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L152-L240) — test_cruce_collar_survey_all_states: Valida los cuatro estados de cruce: T-COINCIDE (delta <= 0.05m), T-DISCREP (delta = 5.0m, emite R301), T-SINREF (sin archivos) y T-NOCARGA (modo desacoplado D0).
- *Frontend:* [frontend/tests/qaQcCollarSurvey.test.ts:61-84](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L61-L84) — Prueba la regla reactiva COLLAR_EOH_DISCREPA_LGG detectando discrepancias mayores a 0.05m y tolerando diferencias dentro del margen.

**6. Control de Cambios**
- v2.0: Documentada como EOH-CRU-001.
- v2.3: Reorganizada en formato atómico con matriz de 10 columnas por hoja de variable.
- v2.5: Verificada en el código fuente con suite de pruebas completa en test_cruce_collar_survey.py.

**7. Decisiones Acopladas:** Tolerancia paramétrica compartida de 0.05 metros (5 cm). Cualquier modificación al umbral en backend (`TOLERANCIA_EOH_METROS`) requiere sincronización estricta con el frontend (`qaQcRules.ts:160`).

---

### EOH-CRU-002: Ausencia de Registro de Collar para Taladro Registrado en LGG

**Usado en filas de hoja:** `collar_taladro.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `taladro (`dbo.Sondajes.Taladro`)`
- **Columnas Relacionadas:** `taladro (`dbo.LogueoGeneral.Taladro`)`
- **Tipo de Regla:** Cruce Intermódulo / Integridad Referencial de Cabecera
- **Celda(s) donde se Muestra el Error:** Backend: Reporte consolidado de auditoría.

**2. Definición Global y Dependencias**
- **Descripción:** Cuando se suministra un archivo con datos de Collar en la auditoría, todo taladro que registre avance de perforación en el Logueo General (LGG) debe contar con su correspondiente fila de coordenadas y parámetros en la planilla de Collar. Si el taladro existe en LGG pero no está en Collar, se emite la anomalía R302.
- **Dependencias:** Requiere archivo Collar cargado (has_collar_file == True). Si no se suministró archivo Collar, aplica Decisión D0/D1a y se clasifica como NO_CARGADO sin emitir error.
- **Estado Actual:** Activa en Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:176-189](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L176-L189) | `CrossModule_EOHRule.evaluate (D1a)` | `ALERTA` | `has_collar_file and t not in eoh_collar` | "No existe Collar para el taladro {t}." | Registra anomalía R302 en auditoría; asigna estado SIN_REFERENCIA en comparaciones de cruce. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `EOH-CRU-003` (Ausencia de Survey para taladro LGG).
- `COL-MAN-001` (Obligatoriedad de campos en Collar).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:206-212](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L206-L212) — Verifica que un taladro presente en LGG pero ausente en Collar cargado emite exactamente la anomalía R302 con severidad ALERTA.

**6. Control de Cambios**
- v2.0: Documentada como EOH-CRU-002.
- v2.3: Reorganizada en hoja de columna collar_taladro.
- v2.5: Verificada en el código con evidencia de tests.

**7. Decisiones Acopladas:** Decisión D1a: Solo se dispara si el archivo de Collar fue cargado. Si el usuario omite el archivo en el Wizard, no se genera falsa alarma.

---

### EOH-CRU-003: Ausencia de Registros de Survey para Taladro Registrado en LGG

**Usado en filas de hoja:** `survey_taladro.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `taladro (`dbo.Survey.Taladro`)`
- **Columnas Relacionadas:** `taladro (`dbo.LogueoGeneral.Taladro`)`
- **Tipo de Regla:** Cruce Intermódulo / Integridad de Trayectoria Espacial
- **Celda(s) donde se Muestra el Error:** Backend: Reporte consolidado de auditoría.

**2. Definición Global y Dependencias**
- **Descripción:** Cuando se incluye la planilla de Survey en la auditoría, todo sondaje que registre avance de perforación en LGG debe contar con su correspondiente serie de lecturas de inclinación y azimut en Survey. Si el taladro del LGG no posee ninguna lectura en Survey, se emite la anomalía R303.
- **Dependencias:** Requiere archivo Survey cargado (has_survey_file == True). Si no se proveyó archivo Survey, aplica Decisión D0 y se clasifica como NO_CARGADO sin emitir error.
- **Estado Actual:** Activa en Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:241-254](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L241-L254) | `CrossModule_EOHRule.evaluate (D1a)` | `ALERTA` | `has_survey_file and t not in max_survey` | "No existe Survey para el taladro {t}." | Registra anomalía R303 en auditoría; asigna estado SIN_REFERENCIA en comparaciones de cruce. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `EOH-CRU-002` (Ausencia de Collar para taladro LGG).
- `EOH-CRU-005` (Survey sin profundidades válidas).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:206-214](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L206-L214) — Verifica que un taladro presente en LGG pero ausente en Survey cargado emite exactamente la anomalía R303.

**6. Control de Cambios**
- v2.0: Documentada como EOH-CRU-003.
- v2.3: Reorganizada en hoja de columna survey_taladro.
- v2.5: Verificada en el código con evidencia de tests.

**7. Decisiones Acopladas:** Decisión D1a: Desacoplamiento condicional ante archivo de Survey ausente en la sesión.

---

### EOH-CRU-004: Profundidad Final (EOH) Vacía, Nula o No Numérica en Collar

**Usado en filas de hoja:** `collar_eoh.OBL.1`

**1. Identificación y Columnas**
- **Columna Principal:** `prof_final_eoh (`dbo.Collar.ProfundidadTotal`)`
- **Columnas Relacionadas:** `taladro (`dbo.Sondajes.Taladro`)`
- **Tipo de Regla:** Obligatoriedad / Integridad de Cierre de Sondaje
- **Celda(s) donde se Muestra el Error:** Backend: Reporte de auditoría de cruce. Frontend: Celda `prof_final_eoh` en cabecera Collar.

**2. Definición Global y Dependencias**
- **Descripción:** La celda de profundidad final oficial (EOH) en la planilla de Collar no puede ser nula, vacía ni contener caracteres no numéricos. Si un taladro existe en Collar pero su cota EOH no puede ser determinada numéricamente, el backend emite la anomalía R304 con severidad VACIO y clasifica el cruce como SIN_REFERENCIA (Decisión D1b).
- **Dependencias:** Fila de taladro presente en el archivo o tabla de Collar.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:211-224](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L211-L224) | `CrossModule_EOHRule.evaluate (D1b)` | `VACIO` | `eoh_collar.get(t) is None (celda vacía o no numérica en Collar)` | "Profundidad final (EOH) vacía o no numérica en Collar para el taladro {t}." | Registra anomalía R304 de tipo VACIO; asigna estado SIN_REFERENCIA; no genera falso R301. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `COL-MAN-001` (Obligatoriedad de cabecera en Frontend: `mandatoryRules.ts:352`).
- `EOH-CRU-001` (Cruce cuádruple EOH).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:134-148](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L134-L148) — Caso E de lector: taladro 'DH-TEXT' con valor no numérico almacena None explícito y dispara R304 en CrossModule_EOHRule.

**6. Control de Cambios**
- v2.0: Documentada como EOH-CRU-004.
- v2.3: Reorganizada en hoja collar_eoh.
- v2.5: Verificada en el código con evidencia de tests.

**7. Decisiones Acopladas:** Decisión D1b: Previene falsos cálculos de delta asumiendo 0.0 m. Se almacena None explícito para no distorsionar las métricas geotécnicas.

---

### EOH-CRU-005: Ausencia Total de Profundidades Válidas en Planilla de Survey

**Usado en filas de hoja:** `survey_max_depth.OBL.1`, `survey_taladro.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `depth (`dbo.Survey.ProfundidadMedida`)`
- **Columnas Relacionadas:** `taladro (`dbo.Survey.Taladro`)`
- **Tipo de Regla:** Integridad de Serie Temporal / Obligatoriedad de Datos
- **Celda(s) donde se Muestra el Error:** Backend: Reporte consolidado de auditoría.

**2. Definición Global y Dependencias**
- **Descripción:** Se emite cuando un sondaje registra filas en la planilla de Survey pero todas las celdas de profundidad (Depth) se encuentran en blanco o contienen valores no numéricos, impidiendo determinar la trayectoria o el fondo del pozo (Decisión D1b).
- **Dependencias:** Filas registradas para el taladro en la planilla de Survey.
- **Estado Actual:** Activa en Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:258-271](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L258-L271) | `CrossModule_EOHRule.evaluate (D1b)` | `VACIO` | `max_survey.get(t) is None (filas en Survey pero ninguna con cota numérica válida)` | "Todas las profundidades (Depth) están vacías o no son numéricas en Survey para el taladro {t}." | Registra anomalía R305 de severidad VACIO; asigna estado SIN_REFERENCIA en cruce. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `EOH-CRU-003` (Taladro sin ninguna fila en Survey).
- `SUR-MAN-001` (Obligatoriedad reactiva en Frontend fila a fila).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:126-133](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L126-L133) — Caso D de lector: valida la detección de planillas con profundidades faltantes o no reconocibles.

**6. Control de Cambios**
- v2.0: Documentada como EOH-CRU-005.
- v2.3: Reorganizada en hojas survey_max_depth y survey_taladro.
- v2.5: Verificada en el código con evidencia de tests.

**7. Decisiones Acopladas:** Diferenciación conceptual: R303 aplica ante ausencia total del taladro en Survey; R305 aplica cuando el taladro está presente pero sus mediciones no son numéricas.

---

### EOH-CRU-006: Taladro Duplicado en Collar con Profundidades EOH Discrepantes

**Usado en filas de hoja:** `collar_eoh.DUP.1`, `collar_taladro.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `taladro (`dbo.Sondajes.Taladro`)`
- **Columnas Relacionadas:** `prof_final_eoh (`dbo.Collar.ProfundidadTotal`)`
- **Tipo de Regla:** Unicidad de Cabecera / Ambigüedad de Cierre
- **Celda(s) donde se Muestra el Error:** Backend: Reporte consolidado de auditoría.

**2. Definición Global y Dependencias**
- **Descripción:** Cuando un mismo código de taladro aparece repetido en dos o más filas de la hoja de Collar reportando profundidades finales (EOH) distintas, el sistema no selecciona arbitrariamente ninguna de ellas. Marca el estado como SIN_REFERENCIA y emite la anomalía R306 indicando los valores en conflicto (Decisión D2).
- **Dependencias:** Registros duplicados con cotas divergentes en lectura de Collar.
- **Estado Actual:** Activa en Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:194-207](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L194-L207) | `CrossModule_EOHRule.evaluate (D2)` | `ALERTA` | `t in collar_dups_discrepant (múltiples filas del taladro con cotas distintas)` | "Taladro duplicado en Collar con profundidades EOH discrepantes ({vals_str}) para el taladro {t}." | Registra anomalía R306; asigna estado SIN_REFERENCIA; suspende evaluación de delta EOH. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `COL-DUP-001` (Unicidad estricta de taladro en base de datos).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:134-148](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L134-L148) — Caso E de lector: inyecta 'DH-DISC' con cotas 100.0m y 120.0m, comprobando que se registra en duplicates_discrepant y emite R306.

**6. Control de Cambios**
- v2.0: Documentada como EOH-CRU-006.
- v2.3: Reorganizada en hoja collar_eoh.
- v2.5: Verificada en el código con evidencia de tests.

**7. Decisiones Acopladas:** Decisión D2: Protección ante ambigüedad. No adivina cuál de los dos valores es el correcto para evitar cálculos erróneos en el modelamiento geológico.

---

### EOH-CRU-007: Taladro Huérfano sin LGG (Presente en Estructural o RMR pero Ausente en LGG)

**Usado en filas de hoja:** `lgg_max_a.CRU.3`, `rmr_taladro.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `taladro (`dbo.LogueoGeneral.Taladro`)`
- **Columnas Relacionadas:** `taladro en Estructural o Validación RMR`
- **Tipo de Regla:** Cruce Intermódulo / Integridad Jerárquica del Proyecto
- **Celda(s) donde se Muestra el Error:** Backend: Reporte consolidado de auditoría.

**2. Definición Global y Dependencias**
- **Descripción:** El Logueo General (LGG) constituye la lista maestra de sondajes del sistema (Decisión D3). Si un taladro registra datos en módulos secundarios (Logueo Estructural o Validación RMR) pero no existe en LGG (o registra un avance total acumulado <= 0.0 m), se emite la anomalía R307 clasificándolo como taladro huérfano.
- **Dependencias:** Diccionarios de datos por taladro generados en el contexto de validación.
- **Estado Actual:** Activa en Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:119-132](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L119-L132) | `CrossModule_EOHRule.evaluate (D3)` | `ALERTA` | `t_aux not in max_lgg or max_lgg.get(t_aux, 0.0) <= 0.0` | "Taladro sin LGG: el taladro '{t_aux}' registra datos en {modulos_str} pero no existe en Logueo General (LGG)." | Registra anomalía R307; asigna estado SIN_REFERENCIA en diagnóstico; no emite falso R301. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `EST-CRU-001` (Profundidad estructural sin corrida LGG).
- `RMR-CRU-001` (Corrida RMR sin corrida LGG).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:108-150](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L108-L150) — Valida la detección de taladros auxiliares en Estructural/RMR que no existen en el diccionario de corridas LGG.

**6. Control de Cambios**
- v2.0: Documentada como EOH-CRU-007.
- v2.3: Reorganizada en hojas lgg_max_a y rmr_taladro.
- v2.5: Verificada en el código con evidencia de tests.

**7. Decisiones Acopladas:** Decisión D3: Jerarquía geológica. Garantiza que no puedan persistirse datos de fracturas o ensayos mecánicos sin la columna estratigráfica y de recuperación física que proporciona el LGG.

---

### EOH-CRU-008: Profundidad en Logueo Estructural Excede el Avance Final Registrado en LGG

**Usado en filas de hoja:** `lgg_max_a.CRU.4`, `est_max_depth.CRU.1`, `est_max_depth.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `profundidad (`dbo.LogueoEstructural.Profundidad`)`
- **Columnas Relacionadas:** `a (`dbo.LogueoGeneral.A`)`
- **Tipo de Regla:** Cruce Intermódulo / Límite Físico de Perforación
- **Celda(s) donde se Muestra el Error:** Backend: Reporte de auditoría estructural y cruce general. Frontend: Celda `profundidad` en grilla Estructural.

**2. Definición Global y Dependencias**
- **Descripción:** Ninguna discontinuidad geológica individual ni tramo de corrida estructural puede registrarse a una profundidad métrica que sobrepase el fondo físico final perforado y logueado en las corridas de LGG (max a). En backend se emite R216 (para celda profundidad) o R216_A (para cota 'a'). En frontend se evalúa de forma reactiva y bloquea el guardado si se excede el límite con tolerancia de 0.05m.
- **Dependencias:** Profundidades estructurales y corridas registradas en LGG.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [est_rules.py:230-235](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L230-L235) | `LogueoEstructuralRule.evaluate` | `ALERTA` | `depth > lgg_max_for_t or est_end > lgg_max_for_t` | "La profundidad en logueo estructural excede el límite final registrado en LGG. Datos evaluados -> Profundidad Estructural: {depth}m, Profundidad Máxima LGG: {lgg_max_for_t}m." | Registra anomalías R216 y R216_A en el reporte de auditoría. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `EOH-CRU-001` (Cruce cuádruple EOH).
- `EST-CRU-001` (Profundidad huérfana de junta en Frontend).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_fase2_cruce_excel.py:48-70](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_fase2_cruce_excel.py#L48-L70) — Verifica la consistencia entre hojas de cruce de taladros únicos LGG y Estructural.
- *Frontend:* [frontend/tests/qaQcStructural.test.ts:413-431](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcStructural.test.ts#L413-L431) — Prueba la detección de profundidades huérfanas o que exceden el tramo de corridas.

**6. Control de Cambios**
- v2.0: Documentada como EOH-CRU-008.
- v2.3: Reorganizada en hojas est_max_depth y lgg_max_a.
- v2.5: Verificada en el código con evidencia de tests.

**7. Decisiones Acopladas:** Asimetría de severidad documentada: ALERTA en backend vs CRITICA bloqueante en frontend.

---

### CRU-GEN-001: Nombre de Proyecto No Registrado o Discrepante entre Hojas del Mismo Sondaje

**Usado en filas de hoja:** `proyecto_campana.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `proyecto (`dbo.Sondajes.Proyecto`)`
- **Columnas Relacionadas:** `proyecto en Collar, LGG y PLT`
- **Tipo de Regla:** Consistencia de Metadatos / Integridad de Campaña
- **Celda(s) donde se Muestra el Error:** Backend: Reporte consolidado de auditoría.

**2. Definición Global y Dependencias**
- **Descripción:** El nombre o código de proyecto minero consignado en la cabecera del sondaje (ej. FERROBAMBA, CHALCOBAMBA, SULPHIDE) debe corresponder a una unidad minera autorizada y debe ser uniforme en todas las planillas del taladro. Se emite la anomalía R159 ante inconsistencias.
- **Dependencias:** Campo proyecto declarado en las hojas de datos.
- **Estado Actual:** Activa en catálogo de reglas de backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [rules.py:632-636](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L632-L636) | `Catálogo Maestro de Reglas` | `ALERTA` | `Proyecto no existe en catálogo de minas o difiere entre hojas` | "Proyecto no registrado o discrepante entre hojas del mismo sondaje." | Registra anomalía R159 en reporte consolidado de auditoría. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `COL-MAN-001` (Obligatoriedad de proyecto en Collar).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_fase2_cruce_excel.py:20-47](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_fase2_cruce_excel.py#L20-L47) — Valida la exportación de reporte y manejo de metadatos generales.

**6. Control de Cambios**
- v2.0: Documentada como CRU-GEN-001.
- v2.3: Reorganizada en hoja proyecto_campana.
- v2.5: Verificada en el código con evidencia de tests.

**7. Decisiones Acopladas:** Control multiproyecto: previene la mezcla de parámetros geomecánicos entre tajos distintos.

---

### EOH-INF-001: Inventario Informativo de Taladros Presentes en Collar/Survey pero Ausentes en LGG (Decisión D8)

**Usado en filas de hoja:** `collar_taladro.INF.1`, `survey_taladro.INF.1`

**1. Identificación y Columnas**
- **Columna Principal:** `taladro (`dbo.Sondajes.Taladro`)`
- **Columnas Relacionadas:** `taladro (`dbo.LogueoGeneral.Taladro`)`
- **Tipo de Regla:** Inventario Informativo / Integridad de Lote
- **Celda(s) donde se Muestra el Error:** Backend: Estructura de metadatos `cruce_collar_survey`.

**2. Definición Global y Dependencias**
- **Descripción:** La Decisión D8 establece que los taladros presentes en la planilla de Collar o en la de Survey que no registren avance de perforación en LGG deben ser incorporados a la estructura diagnóstica con estado 'SOLO EN COLLAR/SURVEY'. Esto permite al usuario tener visibilidad total de los sondajes del proyecto sin generar falsas alarmas de error.
- **Dependencias:** Archivos Collar o Survey provistos en el lote de auditoría.
- **Estado Actual:** Activa en Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:365-388](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L365-L388) | `CrossModule_EOHRule.evaluate (D8)` | `INFO` | `t_cs in (taladros_en_collar | taladros_en_survey) - taladros_en_lgg` | "SOLO EN COLLAR/SURVEY: Taladro presente en archivos de cabecera/trayectoria pero sin corridas diamantinas en LGG." | Expone el taladro en el inventario de cruce con estado SOLO EN COLLAR/SURVEY sin emitir anomalía bloqueante. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `EOH-CRU-002` (Ausencia de Collar para taladro LGG).
- `EOH-CRU-007` (Taladro sin LGG con datos en Estructural/RMR).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_fase2_cruce_excel.py:72-105](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_fase2_cruce_excel.py#L72-L105) — test_d7_columnas_ambos_cargados: Valida la incorporación y ordenamiento de taladros externos en la planilla de cruce.

**6. Control de Cambios**
- v2.3: Creada para formalizar la Decisión D8 implementada en eoh_rules.py.
- v2.5: Verificada en código fuente con tests unitarios.

**7. Decisiones Acopladas:** Decisión D8: Inventario no punitivo. No penaliza taladros planificados o no logueados aún.

---

### EOH-INF-002: Normalización e Inferencia de Campaña de Taladro desde Corridas LGG (Decisión D4)

**Usado en filas de hoja:** `proyecto_campana.INF.1`

**1. Identificación y Columnas**
- **Columna Principal:** `campana (`dbo.LogueoGeneral.Campana`)`
- **Columnas Relacionadas:** `taladro (`dbo.LogueoGeneral.Taladro`)`
- **Tipo de Regla:** Transformación / Normalización de Metadatos
- **Celda(s) donde se Muestra el Error:** Backend: Campo `campania` y mensaje de anomalías en reporte de auditoría.

**2. Definición Global y Dependencias**
- **Descripción:** La Decisión D4 establece que la campaña de un taladro para clasificar anomalías de EOH debe inferirse a partir de sus corridas en LGG mediante la función `_extraer_campana_taladro`. Si el taladro posee una sola campaña numérica válida, se asigna ese año (ej. '2026'). Si posee varias campañas distintas, se asigna None y se detalla en el mensaje: ' (Campañas registradas en LGG: 2021, 2022)'. NUNCA retorna cadenas ambiguas como 'N/A', 'NA', '0' o 'Varias', garantizando que los filtros temporales del dashboard funcionen de manera óptima.
- **Dependencias:** Corridas del taladro registradas en LGG.
- **Estado Actual:** Activa en Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:157-160](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L157-L160) | `CrossModule_EOHRule.evaluate (D4)` | `INFO` | `campania_res, campania_msg_extra = _extraer_campana_taladro(runs)` | "Inferencia de campaña: {campania_res}{campania_msg_extra}" | Asigna el año numérico limpio a la anomalía Anomaly.campania para filtrado por año. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `COL-TRN-002` (Inferencia de campaña en Collar).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:241-299](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L241-L299) — test_campaign_resolution_and_year_filter: Prueba taladros DH-UNICA (2026), DH-VARIAS (2024 y 2025, None) y DH-NOCAMP (None), verificando compatibilidad con is_year_match.

**6. Control de Cambios**
- v2.3: Creada para formalizar la Decisión D4 implementada en eoh_rules.py.
- v2.5: Verificada en código fuente con tests unitarios.

**7. Decisiones Acopladas:** Decisión D4: Limpieza de metadatos. Supresión de falsos positivos en los filtros por año del sistema.

---

## APÉNDICE B: BRECHAS DETECTADAS (HECHOS VERIFICADOS)

1. **Asimetría de Severidad en Cruce EOH (`R301` vs `COLLAR_EOH_DISCREPA_LGG`):** En backend, una discrepancia mayor a 0.05m emite `ALERTA` (`eoh_rules.py:357`), lo cual permite completar la auditoría y generar reportes. En frontend, emite `ADVERTENCIA` (`qaQcRules.ts:145`) permitiendo guardar, pero si la lectura de Survey excede EOH oficial (`SURVEY_DEPTH_EXCEDE_EOH`), el frontend escala a `CRITICA` (`qaQcRules.ts:130`) y bloquea el guardado en modal.
2. **Omisión de Lecturas Intermedias Nulas en Survey (`R305`):** La regla `R305` solo se dispara si el 100% de las filas de Survey para un taladro carecen de profundidad numérica (`eoh_rules.py:255-256`). Filas individuales con `Depth` nulo intercaladas entre lecturas válidas son omitidas silenciosamente por el lector Excel sin alertar al usuario.
3. **Asimetría en Exceso de Profundidad Estructural (`R216` vs `STRUCT_PROFUNDIDAD_HUERFANA`):** En backend, si una estructura supera la profundidad máxima perforada en LGG, `R216` emite `ALERTA` no bloqueante (`est_rules.py:235`). En la interfaz web, cualquier estructura sin tramo de corrida válido en LGG dispara `STRUCT_PROFUNDIDAD_HUERFANA` con severidad `CRITICA` (`qaQcRules.ts:414`), impidiendo la persistencia en base de datos.
4. **Inexistencia de Validación de Proyectos en Tiempo Real (`R159`):** La regla `R159` está catalogada en backend (`rules.py:633`), pero no existe un motor de contrastación cruzada en el frontend ni una tabla foránea `cat.Proyectos` en SQL Server que verifique si el proyecto digitado pertenece al catálogo autorizado de operaciones.
5. **Operación Desacoplada sin Alerta de Archivo Faltante (`D0`):** Si el usuario no suministra los archivos de Collar o Survey, el sistema asigna el estado `NO_CARGADO` y suprime cualquier anomalía por taladro faltante, lo que podría permitir el cierre prematuro de sondajes sin verificar su trayectoria espacial.

---

## COBERTURA DEL MÓDULO Y VALIDACIÓN DE INTEGRIDAD

### Códigos Backend Mapeados

| Código Backend | Nombre de la Regla | Ficha Atómica Asociada | Cobertura en Catálogo |
| :--- | :--- | :--- | :--- |
| `R301` | Consistencia de Profundidad Final (EOH) | `EOH-CRU-001` | Completa (100%) |
| `R302` | No existe Collar para taladro en LGG | `EOH-CRU-002` | Completa (100%) |
| `R303` | No existe Survey para taladro en LGG | `EOH-CRU-003` | Completa (100%) |
| `R304` | Profundidad final EOH vacía en Collar | `EOH-CRU-004` | Completa (100%) |
| `R305` | Survey sin profundidades numéricas | `EOH-CRU-005` | Completa (100%) |
| `R306` | Collar duplicado con EOH discrepante | `EOH-CRU-006` | Completa (100%) |
| `R307` | Taladro huérfano sin LGG | `EOH-CRU-007` | Completa (100%) |
| `R216` | Profundidad estructural excede LGG | `EOH-CRU-008` | Completa (100%) |
| `R216_A` | Cota 'a' estructural excede LGG | `EOH-CRU-008` | Completa (100%) |
| `R159` | Proyecto no registrado o discrepante | `CRU-GEN-001` | Completa (100%) |

### Decisiones Arquitectónicas Implementadas

| Decisión | Descripción Técnica | Ubicación en Código |
| :--- | :--- | :--- |
| `D0` | Modo desacoplado ante ausencia de archivos Collar o Survey | `eoh_rules.py:170-172, 235-237` |
| `D1a` | Alerta explícita por taladro ausente en archivo provisto (`R302`, `R303`) | `eoh_rules.py:174-189, 239-254` |
| `D1b` | Registro de anomalía `VACIO` ante celda no numérica (`R304`, `R305`) | `eoh_rules.py:209-224, 256-271` |
| `D2` | Suspensión de evaluación ante duplicados discrepantes en Collar (`R306`) | `eoh_rules.py:191-207` |
| `D3` | LGG como lista maestra jerárquica del proyecto; alerta huérfanos (`R307`) | `eoh_rules.py:104-133` |
| `D4` | Normalización e inferencia de campaña única desde corridas LGG | `eoh_rules.py:19-46, 157-160` |
| `D7` | Creación condicional de hoja Excel `Cruce Collar-Survey` en reporte | `ddh_excel_exporter.py:29-80` |
| `D8` | Inventario informativo de taladros presentes solo en Collar/Survey | `eoh_rules.py:365-388` |
| `D9` | Estructuración de metadata diagnóstica `cruce_collar_survey` | `eoh_rules.py:75-102, 389` |
