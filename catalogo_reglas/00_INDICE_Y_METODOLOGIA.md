# CATÁLOGO OFICIAL DE REGLAS DE VALIDACIÓN — GEMA-LOGUEO

> **Documento Maestro: Metodología, Leyenda e Índices Cruzados (Fase 2)**  
> **Proyecto:** GEMA — Sistema de Logueo Geotécnico (`GEMA-Logueo`)  
> **Ubicación:** `c:\Users\DrN\UNSA\TRABAJO\GEMA\Logueo\GEMA-Logueo\catalogo_reglas\`  
> **Propósito:** Registro exhaustivo, ordenado y desduplicado de todas las reglas de validación (Backend, Frontend QA/QC y Capa Implícita de UI) para la toma de decisiones técnicas del usuario.

> [!IMPORTANT]
> **FUENTE DE VERDAD OFICIAL DEL CATÁLOGO:**
> Los archivos Markdown (`.md`) dentro del directorio `catalogo_reglas/` constituyen la única fuente de verdad oficial del catálogo de reglas. Queda terminantemente prohibido utilizar scripts generadores de contenido (como los prototipos archivados en `scratch/build_catalog_01*.py`) para regenerar estos documentos, ya que sobrescribirían las ediciones manuales, notas y decisiones del usuario. A partir de la Fase 2.2, toda modificación, adición o corrección se realiza **editando directamente los archivos Markdown**.

---

## 1. ESTRUCTURA Y NAVEGACIÓN DEL CATÁLOGO

El catálogo completo ha sido organizado de manera modular en 7 documentos para facilitar su lectura, auditoría y revisión independiente por módulo:

| Archivo | Módulo / Dominio | Contenido Principal |
| :--- | :--- | :--- |
| [00_INDICE_Y_METODOLOGIA.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/00_INDICE_Y_METODOLOGIA.md) | **Metodología e Índices** | Estructura, leyenda de severidades, glosario, conciliación numérica y matrices cruzadas globales. |
| [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) | **Collar & Survey** | Fichas `COL-*` y `SUR-*`: coordenadas, EOH oficial, rangos angulares de trayectoria, lecturas y clamps. |
| [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) | **Logueo Geotécnico (LGG)** | Fichas `LGG-*`: continuidad espacial, límites de avance, recuperación, RQD, LRF, buzamientos y compatibilidad geomecánica. |
| [03_LOGUEO_ESTRUCTURAL.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/03_LOGUEO_ESTRUCTURAL.md) | **Logueo Estructural (LG EST)** | Fichas `EST-*`: contención en corrida, ángulos alfa/beta/dip/azimut, rugosidad JRC10, rellenos y forma. |
| [04_VALIDACION_RMR.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/04_VALIDACION_RMR.md) | **Validación RMR** | Fichas `RMR-*`: cruce biunívoco con LGG, sub-ratings de Bieniawski ('76 y '89), presencia de agua (`R420`/`R310`) y fórmulas. |
| [05_ENSAYOS_PLT.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/05_ENSAYOS_PLT.md) | **Ensayos PLT Regulares (DDH)** | Fichas `PLT-*`: 34 columnas oficiales (Col A..AH), geometría del testigo, criterios ISRM, Factor K canónico SSOT, fórmulas mecánicas y cruce con LGG. |
| [06_CRUCE_GENERAL_Y_EOH.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/06_CRUCE_GENERAL_Y_EOH.md) | **Cruce General y EOH** | Fichas `CRU-*` y `EOH-*`: cruce cuádruple de profundidad final entre Collar, LGG, Estructuras y Survey, y reglas de ausencia global. |

---

## 2. METODOLOGÍA DE DESDUPLICACIÓN Y ESTÁNDAR DE FICHA

### Principio Fundamental: Una Regla = Una Ficha con N Manifestaciones
En los sistemas de logueo minero, una misma regla conceptual (por ejemplo: *"la recuperación de testigo no puede superar la perforación"*) suele existir simultáneamente en el backend (auditoría de libros Excel) y en el frontend (motor reactivo en cliente). En lugar de duplicar fichas, cada regla conceptual posee **una única ficha técnica** que consolida todas sus manifestaciones en una tabla comparativa.

### Estructura de Cada Ficha de Regla

1. **Identificación y Equivalencias:**
   - **ID Propuesto:** Formato estable y legible `MODULO-CATEGORIA-NUMERO` (ej. `LGG-FRO-001`, `SUR-ANG-001`, `COL-IMP-001A`).
   - **Módulo / Hoja:** Módulo funcional y tabla/hoja correspondiente.
   - **Campo(s) o Columna(s):** Campos analizados y contrastados.
   - **Tipo de Regla:** Categoría algorítmica (Obligatoriedad, Rango, Consistencia Física, Compatibilidad Geológica, Unicidad, Cruce).
   - **Tabla de Equivalencias:** Mapeo de códigos entre Backend (`R104`), Frontend QAQC (`LGG_REC_EXCEDE_PERF`) y UI.
2. **Definición Global:**
   - **Descripción:** Propósito geomecánico o informático en lenguaje claro.
   - **Dependencias:** Campos y estados requeridos.
   - **Estado Actual:** Activa, desactivada o condicional.
   - **Tests que la Cubren:** Ruta y línea de las pruebas automatizadas que verifican su comportamiento.
3. **Tabla de Manifestaciones por Capa:**
   - Muestra para cada capa (**A: Backend**, **B: Frontend QAQC**, **C: Frontend Implícita**):
     - Archivo : Línea exacta.
     - Función, componente o método evaluador.
     - Severidad formal.
     - Umbral / Condición lógica exacta (1-3 líneas de código).
     - Mensaje literal que ve el usuario.
     - Efecto real (bloquea guardado, alerta visual, resalta celda en Excel, o transforma silenciosamente).
4. **Discrepancias Detectadas:**
   - Señala si hay asimetría de severidad (ej. alerta en backend vs bloqueo en frontend), diferencias de redondeo o bypasses en rutas de ingreso (ej. importación Excel vs tipeo manual).
5. **Decisión del Usuario (Casillas Vacías):**
   - Espacio exclusivo para la toma de decisiones técnicas del usuario:
     ```
     [ ] Conservar tal cual
     [ ] Modificar (indicar cambios): __________________________________________________
     [ ] Unificar severidad a: [ ] CRITICA  [ ] ADVERTENCIA  [ ] ALERTA
     [ ] Eliminar regla
     ```

---

## 3. LEYENDA Y GLOSARIO TÉCNICO

| Término / Código | Definición y Comportamiento en el Código | Efecto Operativo Real |
| :--- | :--- | :--- |
| **Capa A** | Backend (FastAPI / Openpyxl / SQLAlchemy) | Motor de auditoría y revisión de archivos Excel procesados por lotes en servidor. |
| **Capa B** | Frontend QA/QC (React / TypeScript / `qaQcRules.ts`) | Motor reactivo en caliente que evalúa reglas geomecánicas en cliente. |
| **Capa C** | Frontend Implícita (UI / Inputs / `excelMapper.ts`) | Restricciones nativas HTML (`min`, `max`, `step`), parsing (`parseFloat`), clamps en `onChange` y enums en selects. |
| **CRITICA** | Severidad Crítica en Frontend | **Bloquea el guardado.** En [SaveConfirmModal.tsx:70](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L70), inhabilita el botón de confirmación. |
| **ADVERTENCIA** | Severidad Informativa en Frontend | **No bloquea el guardado.** Emite distintivo ámbar; se presenta en el modal pero permite guardar ([SaveConfirmModal.tsx:248-255](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L248-L255)). |
| **VACIO** | Severidad de Campo Obligatorio Ausente | **Bloquea el guardado.** Evaluado por [mandatoryRules.ts:343](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L343); genera bloqueo en confirmación. |
| **ALERTA** | Severidad de Auditoría en Backend | **No cancela la petición.** Acumula anomalía en reporte Excel (columna de control y hoja de auditoría); el archivo se procesa. |
| **EOH** | *End of Hole* | Profundidad final de perforación oficial del taladro. |
| **LGG** | Logueo Geotécnico General | Módulo de corridas de perforación diamantina. |
| **LG EST** | Logueo Estructural | Módulo de discontinuidades geológicas individuales. |
| **PLT** | *Point Load Test* | Módulo de ensayos de resistencia por carga puntual. |
| **RMR** | *Rock Mass Rating* | Clasificación geomecánica de Bieniawski (nombre en código: `Validación RMR`). |
| **SSOT** | *Single Source of Truth* | Archivo o registro designado como fuente única de verdad en la arquitectura de cada capa. |

---

## 4. CONCILIACIÓN NUMÉRICA DE REGLAS (NO SUMAR UNIDADES DISTINTAS)

A partir de la ejecución verificada del script [count_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/count_rules.py) (salida cruda en [raw_counts.txt](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/raw_counts.txt)), las reglas se desglosan por su unidad de medida técnica:

```
========================================================================================
RESUMEN GENERAL DE UNIDADES DE VALIDACIÓN (SISTEMA DE LOGUEO)
========================================================================================

1. DEFINICIONES DE REGLAS EN CATÁLOGOS BACKEND (CAPA A):
   - Catálogo General (MASTER_ERROR_RULES en rules.py):               107 definiciones
       * Bloque R100 (LGG y Físicas):            54 reglas
       * Bloque R200 (Estructural):               20 reglas
       * Bloque R300 (Cruce General y EOH):       8 reglas
       * Bloque R400 (Validación RMR vs LGG):     25 reglas
   - Catálogo Canónico PLT (CATEGORIES_REGISTRY_PLT_REGULARES):        43 categorías
   TOTAL DEFINICIONES EN DICCIONARIOS BACKEND:                        150 definiciones

2. CLASES Y MOTORES DE VALIDACIÓN EN BACKEND (CAPA A):
   - Clases registradas en default_registry (engine/rules/):           16 clases
       * LGG (lgg_rules.py):                      5 clases
       * Estructural (est_rules.py):              4 clases
       * Validación RMR (rmr_rules.py):           3 clases
       * Cruce EOH (eoh_rules.py):                1 clase
       * Heavy Rules (heavy_rules.py):            3 clases
   - Motores independientes de auditoría dataframe:                    1 motor (PltRegularesValidator)
   TOTAL COMPONENTES/CLASES EJECUTABLES EN BACKEND:                    17 componentes

3. REGLAS DECLARADAS EN FRONTEND (CAPA B):
   - Reglas del motor QA/QC (RULES en qaQcRules.ts):                   42 reglas
       * Collar & Survey:                         5 reglas (3 Críticas, 2 Advertencias)
       * LGG:                                    12 reglas (8 Críticas, 4 Advertencias)
       * Estructural:                            12 reglas (8 Críticas, 4 Advertencias)
       * PLT:                                    13 reglas (5 Críticas, 8 Advertencias)
       * Distribución de Severidades:            19 Críticas (bloquean) + 23 Advertencias
   - Campos con regla de obligatoriedad (mandatoryRules.ts):          66 campos
       * Collar:                                 10 campos obligatorios
       * Survey:                                  3 campos obligatorios
       * Corridas LGG:                           19 campos obligatorios
       * Estructural:                            15 campos obligatorios
       * Ensayos PLT:                            19 campos obligatorios
   TOTAL CHECKS Y REGLAS DECLARADOS EN FRONTEND:                      42 QAQC + 66 Obligatorios

4. RESTRICCIONES IMPLÍCITAS EN FRONTEND (CAPA C):
   - Clamping y transformaciones silenciosas:                          3 mecanismos
   - Auto-cálculos geomecánicos automáticos:                           7 mecanismos
   - Restricciones HTML nativas (min/max/step):                        6 mecanismos
   - Restricciones por catálogos/selects estáticos:                    7 mecanismos
   TOTAL MECANISMOS IMPLÍCITOS EN UI:                                 23 mecanismos
========================================================================================
```

---

## 5. ÍNDICE CRUZADO POR CAPA (A, B, C)

La siguiente matriz indica en qué capas se manifiesta cada grupo de reglas del sistema:

| ID Propuesto | Nombre de la Regla | Capa A (Back) | Capa B (Front QAQC) | Capa C (UI Implícita) | Archivo del Catálogo |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **COL-EOH-001** | Consistencia EOH Collar vs avance LGG | Sí (`R301`) | Sí (`COLLAR_EOH_DISCREPA_LGG`) | No | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **COL-MAN-001** | Campos obligatorios en Collar | Sí (`R100_EMPTY`) | Sí (`mandatoryRules.ts`) | No | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **COL-IMP-001A** | Clamping de coordenadas negativas a 0 | No | No | Sí (`CollarView.tsx`) | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **COL-IMP-001B** | Conversión de vacíos a 0 en Collar | Sí (`R304`) | Sí (`isBlankOrZero`) | Sí (`fromCollarInputValue`) | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **SUR-DEP-001** | Lectura de Survey excede EOH oficial | Sí (`R301`) | Sí (`SURVEY_DEPTH_EXCEDE_EOH`) | No | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **SUR-ANG-001** | Rango de Inclinación Dip (0° a 90°) | No *(solo en est)* | Sí (`SURVEY_DIP_RANGO`) | Sí (`step/min/max`) | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **SUR-ANG-002** | Rango de Azimut (0° a 360°) | No *(solo en est)* | Sí (`SURVEY_AZIMUTH_RANGO`) | Sí (`step/min/max`) | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **SUR-ANG-003** | Cambio brusco de Dip > 2° entre lecturas | No | Sí (`SURVEY_DIP_CAMBIO_BRUSCO`)| No | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **SUR-MAN-001** | Campos obligatorios en Survey | Sí (`R305`) | Sí (`mandatoryRules.ts`) | No | [01_COLLAR_Y_SURVEY.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/01_COLLAR_Y_SURVEY.md) |
| **LGG-ESP-001** | Continuidad espacial de[i] == a[i-1] | Sí (`R101`) | Sí (`LGG_CONTINUIDAD_ESPACIAL`)| No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-GEO-001** | Profundidad 'a' mayor que 'de' | Sí (`R103`) | Sí (`LGG_A_MAYOR_DE`) | No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-GEO-002** | Avance perforado máximo 1.60m | Sí (`R102`) | Sí (`LGG_PERF_MAXIMO_1_6`) | No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-FRO-001** | Recuperación rec_m <= avance perf | Sí (`R104`) | Sí (`LGG_REC_EXCEDE_PERF`) | Sí (cálculo `perf`) | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-FRO-002** | RQD rqd_m <= recuperación rec_m | Sí (`R105`) | Sí (`LGG_RQD_EXCEDE_REC`) | No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-FRO-003** | LRF lrf_m <= recuperación rec_m | Sí (`R106`) | Sí (`LGG_LRF_EXCEDE_REC`) | No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-FRO-004** | Suma de fragmentos <= avance | Sí (`R107`) | Sí (`LGG_SUMA_FRAGMENTOS_EXCEDE_PERF`) | Sí (`small_frag_m`) | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-FRC-001** | Suma buzamientos coincide con frac_nat | Sí (`R130`) | Sí (`LGG_BUZAMIENTOS_NO_COINCIDEN`)| No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-REL-001** | Espesor <= abertura (excepto fallas) | Sí (`R120`) | Sí (`LGG_ESPESOR_SUPERA_ABERTURA`)| No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-REL-002** | Espesor con abertura cero | No | Sí (`LGG_ESPESOR_SIN_ABERTURA`)| No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-REL-003** | Abertura sin espesor de relleno | No | Sí (`LGG_ABERTURA_SIN_ESPESOR`)| No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-GEO-003** | Resistencia vs Intemperismo | Sí (`R140`) | Sí (`LGG_RESISTENCIA_INTEMPERISMO`)| Sí (selects enum) | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-GEO-004** | RQD en roca blanda R0-R1 (R141) | Sí (`R141`) | No | No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-HVY-001** | Zona triturada continua | Sí (`R_HVY_CRUSHED_ZONE`)| No | No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **LGG-HVY-002** | Caída abrupta de competencia | Sí (`R_HVY_COMPETENCE_DROP`)| No | No | [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md) |
| **EST-CNT-001** | Profundidad contenida en corrida LGG | Sí (`R201`) | Sí (`STRUCT_PROFUNDIDAD_HUERFANA`)| No | [03_LOGUEO_ESTRUCTURAL.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/03_LOGUEO_ESTRUCTURAL.md) |
| **EST-ANG-001** | Rango de ángulo Alfa (0° a 90° o -1) | Sí (`R204`, `R205`)| Sí (`STRUCT_ALFA_RANGO`) | Sí (`min/max/step`)| [03_LOGUEO_ESTRUCTURAL.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/03_LOGUEO_ESTRUCTURAL.md) |
| **EST-ANG-002** | Rango de ángulo Beta (0° a 360° o -1) | Sí (`R206`, `R207`)| Sí (`STRUCT_BETA_RANGO`) | Sí (`min/max/step`)| [03_LOGUEO_ESTRUCTURAL.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/03_LOGUEO_ESTRUCTURAL.md) |
| **EST-JRC-001** | Rango de JRC10 (0 a 20) | Sí (`R210`, `R211`)| Sí (`STRUCT_JRC10_RANGO`) | Sí (`min/max`) | [03_LOGUEO_ESTRUCTURAL.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/03_LOGUEO_ESTRUCTURAL.md) |
| **EST-JRC-002** | Inconsistencia Forma vs JRC10 | Sí (`R213`) | Sí (`STRUCT_FORMA_JRC10`) | No | [03_LOGUEO_ESTRUCTURAL.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/03_LOGUEO_ESTRUCTURAL.md) |
| **EST-REL-001** | Espesor <= abertura en discontinuidad | Sí (`R212`) | Sí (`STRUCT_ESPESOR_SUPERA_ABERTURA`)| No | [03_LOGUEO_ESTRUCTURAL.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/03_LOGUEO_ESTRUCTURAL.md) |
| **RMR-CRU-001** | Cruce corrida y profundidades con LGG | Sí (`R401`-`R403`)| No *(calculado)* | Sí (`formulaEngine`)| [04_VALIDACION_RMR.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/04_VALIDACION_RMR.md) |
| **RMR-AGU-001** | Presencia de agua RMR difiere de LGG | Sí (`R420`) | No | No | [04_VALIDACION_RMR.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/04_VALIDACION_RMR.md) |
| **RMR-AGU-002** | Presencia de agua en RMR vs catálogo | Sí (`R310`) | No | No | [04_VALIDACION_RMR.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/04_VALIDACION_RMR.md) |
| **RMR-CAL-001** | Consistencia matemática RMR'76 y '89 | Sí (`R422`-`R426`)| Sí *(computado)* | Sí (`calculator.py`)| [04_VALIDACION_RMR.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/04_VALIDACION_RMR.md) |
| **PLT-TOP-001** | Tramos repetidos / solapados en PLT | Sí (`CAT_PLT_TRAMOS_CRUZADOS`)| No | No | [05_ENSAYOS_PLT.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/05_ENSAYOS_PLT.md) |
| **PLT-GEO-001** | Profundidad From >= To en muestra | Sí (`CAT_PLT_TRAMO_MUESTRA`)| Sí (`PLT_FROM_MAYOR_TO`) | No | [05_ENSAYOS_PLT.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/05_ENSAYOS_PLT.md) |
| **PLT-CNT-001** | Muestra contenida en corrida PLT/LGG | Sí (`CAT_PLT_MUESTRA_FUERA_CORRIDA`)| Sí (`PLT_INTERVALO_HUERFANO`)| No | [05_ENSAYOS_PLT.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/05_ENSAYOS_PLT.md) |
| **PLT-DIM-001** | Criterio de esbeltez L >= 0.5D y L < D | Sí (`CAT_PLT_VERIF_LONGITUD`)| Sí (`PLT_LONGITUD_MENOR_D`)| No | [05_ENSAYOS_PLT.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/05_ENSAYOS_PLT.md) |
| **PLT-K-001** | Factor K coherente con litología SSOT | Sí (`CAT_PLT_FACTOR_K_INCONGRUENTE`)| No | Sí (auto-adaptación)| [05_ENSAYOS_PLT.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/05_ENSAYOS_PLT.md) |
| **PLT-CAL-001** | Fórmulas físicas Is, FactCorr, Is50, UCS | Sí (`CAT_PLT_IS_INCONGRUENTE`)| Sí (`PLT_IS50_ANOMALO`, `PLT_UCS_FUERA_RANGO`)| Sí (auto-cálculo) | [05_ENSAYOS_PLT.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/05_ENSAYOS_PLT.md) |
| **PLT-LGG-001** | Litología y Dureza PLT vs LGG | Sí (`CAT_PLT_COMBINACION_LITO`)| Sí (`PLT_LITOLOGIA_DISCREPA`, `PLT_DISCREPANCIA_GEOMECANICA`)| No | [05_ENSAYOS_PLT.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/05_ENSAYOS_PLT.md) |
| **EOH-CRU-001** | Cruce cuádruple de profundidad EOH | Sí (`CrossModule_EOHRule`)| Sí (`COLLAR_EOH_DISCREPA_LGG`, `SURVEY_DEPTH_EXCEDE_EOH`)| No | [06_CRUCE_GENERAL_Y_EOH.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/06_CRUCE_GENERAL_Y_EOH.md) |

---

## 6. ÍNDICE CRUZADO POR TIPO DE REGLA

| Categoría Algorítmica | Descripción | Reglas Representativas |
| :--- | :--- | :--- |
| **1. Obligatoriedad (Mandatory)** | Celdas o propiedades que no pueden quedar vacías ni con centinela nulo. | `COL-MAN-001`, `SUR-MAN-001`, `LGG-MAN-001`, `EST-MAN-001`, `PLT-MAN-001`, `R100_EMPTY`, `CAT_CAMPO_OBLIGATORIO_VACIO`. |
| **2. Rango Numérico y Físico** | Valores numéricos que deben estar dentro de límites operacionales o físicos. | `LGG-GEO-002` (avance <= 1.6m), `SUR-ANG-001` (dip 0°-90°), `SUR-ANG-002` (azimut 0°-360°), `EST-ANG-001` (alfa), `EST-ANG-002` (beta), `EST-JRC-001` (jrc10 0-20), `PLT-CAL-006` (ucs 0-500). |
| **3. Consistencia Geométrica y Balance** | Ecuaciones de balance dimensional de testigos y fragmentos. | `LGG-GEO-001` (a > de), `LGG-FRO-001` (rec <= perf), `LGG-FRO-002` (rqd <= rec), `LGG-FRO-003` (lrf <= rec), `LGG-FRO-004` (suma <= perf), `LGG-FRC-001` (suma buzamientos). |
| **4. Contención Espacial y Topología** | Continuidad y relaciones jerárquicas entre tramos padre (corridas) e hijos. | `LGG-ESP-001` (de[i] == a[i-1]), `EST-CNT-001` (profundidad en corrida), `PLT-CNT-001` (muestra en corrida), `PLT-TOP-001` (solapamiento de tramos). |
| **5. Compatibilidad Geológica y Geomecánica** | Reglas basadas en conocimiento experto geológico de rocas y meteorización. | `LGG-GEO-003` (ISRM vs Meteorización), `LGG-GEO-004` (RQD nulo en roca blanda R141), `EST-JRC-002` (Forma vs JRC10), `PLT-K-001` (Factor K vs Litología), `PLT-LGG-001` (ISRM vs UCS). |
| **6. Enums y Validación de Catálogos** | Pertenencia a conjuntos cerrados de códigos autorizados por el proyecto. | Litologías (`SSOT`), Resistencia ISRM (`R0-R6`), Estructuras (`TS`), Rellenos (`ES`), Agua (`CS`), Tipos Ensayo (`D,A,B`), Rotura (`M,E,C`), Dirección (`Pa,Pe,NA`). |
| **7. Cruces Intermódulos y EOH** | Consistencia entre planillas independientes del mismo taladro. | `COL-EOH-001`, `SUR-DEP-001`, `EOH-CRU-001`, `RMR-CRU-001` (cruce corrida RMR-LGG), `RMR-AGU-001` (agua RMR-LGG), `PLT-LGG-001` (litología PLT-LGG). |
| **8. Transformaciones Silenciosas (Capa C)** | Modificaciones en tiempo de entrada sin alerta visual ni registro en motor. | `COL-IMP-001A` (negativo a 0), `COL-IMP-001B` (vacío a 0), auto-cálculos de `perf`, `small_frag_m`, `calcFrf`, `Is`, `FactCorr`, `Is50`, `UCS`. |

