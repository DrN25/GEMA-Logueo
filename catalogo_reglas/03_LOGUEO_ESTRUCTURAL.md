# MÓDULO 3: LOGUEO ESTRUCTURAL (LG EST) — HOJAS POR COLUMNA

> **Documento:** `03_LOGUEO_ESTRUCTURAL.md`  
> **Versión:** 2.5 (reestructurado por hojas de columna, fichas atómicas, estados de sistema y consideración de nuevas reglas)  
> **Ámbito:** Tabla `dbo.LogueoEstructural`, motor geomecánico (`est_rules.py`), componentes y grilla reactiva (`structuralColumns.tsx`, `useStructuralState.ts`, `BaseEditableGrid.tsx`) y reglas QAQC (`qaQcRules.ts`, `mandatoryRules.ts`).  
> **Base de este documento:** Catálogo reorganizado campo por campo para evaluación estructural y geomecánica de discontinuidades. Cada fila declara explícitamente su mecanismo real, cuándo aplica y su estado en el sistema (incluyendo reglas dormidas, exclusivas de backend y comportamientos implícitos).

---

## 1. CÓMO USAR ESTE DOCUMENTO

- **Una hoja por columna:** Reúne de forma exhaustiva todo lo que ocurre con esa variable: obligatoriedad, tipos de datos, límites físicos, unicidad, cruces y transformaciones.
- **Columnas de evaluación:**
  - **Dónde opera:** Mecanismo o componente real (`Revisión Excel (Backend)`, `Motor QAQC (Frontend)`, `Base de Datos (SQL Server)`, `Grilla UI (Capa C / Implícita)`, `Auditoría Pesada (Backend)`).
  - **Cuándo aplica:** Condición de activación del error (ej. `Siempre`, `Solo si Formato 2026`, `Solo si Formato Tradicional`, `Al escribir profundidad`, `En corrida orientada`).
  - **Estado en sistema:** Informa si la regla está `Activa`, `Solo Backend (falta en Frontend)`, `Solo Frontend (falta en Backend)`, `Dormida (solo Formato 2026)` o `Dormida (solo Tradicional)`.
  - **Decisión:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, especifica el motivo en **Comentario**.
- **Tabla "Considerar nuevas reglas":** Ubicada al pie de cada hoja. Permite registrar reglas tentativas, marcando en **Aprobación** la opción `[ ] Falta enunciar bien` para ideas que requieren afinamiento geomecánico antes de su aprobación o descarte.
- **Fichas del Apéndice A:** Detalle técnico completo (código literal, fórmulas geométricas y tests).

### Leyenda de Componentes y Mecanismos

| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |
| :--- | :--- | :--- |
| **Revisión Excel (Backend)** | `validator.py` / `est_rules.py` | Se ejecuta al importar o procesar archivos Excel. Emite reporte de auditoría (`CRITICA` / `ALERTA` / `VACIO` / `SIN_INFORMACION`). |
| **Motor QAQC (Frontend)** | `qaQcRules.ts` / `mandatoryRules.ts` | Se ejecuta en memoria en la interfaz web antes de guardar. `CRITICA` bloquea el guardado; `ADVERTENCIA` notifica pero permite guardar. |
| **Base de Datos (SQL Server)** | `models.py` / `dbo.LogueoEstructural` | Restricciones de integridad física (tipos, longitudes, `NOT NULL`, llaves foráneas). Si se violan, SQL Server hace rollback. |
| **Grilla UI (Capa C / Implícita)** | `structuralColumns.tsx` / `useStructuralState.ts` | Comportamientos reactivos de la interfaz: clamping de ángulos/jrc, autocalculado de corridas asociadas y selectores de catálogo. |
| **Auditoría Pesada (Backend)** | `heavy_rules.py` | Pipeline de análisis de contexto geotécnico multi-corrida. |

### Criterio de Vacío en el Frontend (`mandatoryRules.ts`)

En las discontinuidades de logueo estructural, `isBlank` evalúa que el valor numérico `0` **es válido** (no cuenta como vacío; por ejemplo, una abertura de `0 mm` o ángulo de `0°` es una medida física admisible). El valor `-1` (número o string `"-1"`, centinela de Sin Datos) **sí cuenta como vacío**.

Para la detección de filas vacantes en la plantilla (`isVacantRow`), se ignoran las claves técnicas y derivadas: `['id', 'de', 'a', 'corrida', 'litologia', 'lito1', 'lito2', 'lito3', 'comentario']`. Si todos los demás campos están en blanco o `-1`, la fila se clasifica como vacante y no bloquea el guardado.

### Rutas de los Archivos Citados

| Nombre corto | Ruta en el repositorio |
| :--- | :--- |
| `mandatoryRules.ts` | [frontend/src/utils/mandatoryRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts) |
| `qaQcRules.ts` | [frontend/src/utils/qaQcRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts) |
| `structuralColumns.tsx` | [frontend/src/features/structural/structuralColumns.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/structuralColumns.tsx) |
| `useStructuralState.ts` | [frontend/src/features/structural/useStructuralState.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts) |
| `models.py` | [backend/app/models.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py) |
| `est_rules.py` | [backend/app/core/engine/rules/est_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py) |
| `common.py` | [backend/app/core/engine/rules/common.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/common.py) |
| `test_duplicates_rules.py` | [backend/tests/test_duplicates_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py) |
| `test_rule_engine.py` | [backend/tests/test_rule_engine.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py) |

---

## 2. AVANCE DE REVISIÓN

| Columna | Filas a decidir | Decididas | Pendientes | Por verificar | Estado |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `corrida` | 5 | 0 | 5 | 1 | Por verificar |
| `de` | 6 | 0 | 6 | 1 | Por verificar |
| `a` | 7 | 0 | 7 | 1 | Por verificar |
| `profundidad` | 11 | 0 | 11 | 1 | Por verificar |
| `alfa` | 9 | 0 | 9 | 1 | Por verificar |
| `beta` | 10 | 0 | 10 | 1 | Por verificar |
| `dip` | 4 | 0 | 4 | 1 | Por verificar |
| `azimuth` | 4 | 0 | 4 | 1 | Por verificar |
| `tipo_estructura` | 6 | 0 | 6 | 1 | Por verificar |
| `forma` | 8 | 0 | 8 | 1 | Por verificar |
| `rugosidad` | 5 | 0 | 5 | 1 | Por verificar |
| `jrc10` | 9 | 0 | 9 | 1 | Por verificar |
| `abertura` | 8 | 0 | 8 | 1 | Por verificar |
| `espesor` | 9 | 0 | 9 | 1 | Por verificar |
| `relleno1` | 8 | 0 | 8 | 1 | Por verificar |
| `relleno2` | 4 | 0 | 4 | 1 | Por verificar |
| `weathering` | 5 | 0 | 5 | 1 | Por verificar |
| `lito1` | 5 | 0 | 5 | 1 | Por verificar |
| `lito2` | 4 | 0 | 4 | 1 | Por verificar |
| `lito3` | 3 | 0 | 3 | 1 | Por verificar |
| `dureza_pared` | 7 | 0 | 7 | 1 | Por verificar |
| `agua` | 5 | 0 | 5 | 1 | Por verificar |
| `geotecnico` | 4 | 0 | 4 | 1 | Por verificar |
| `comentario` | 3 | 0 | 3 | 1 | Por verificar |
| `campana` | 4 | 0 | 4 | 1 | Por verificar |
| `corrida_avance` | 3 | 0 | 3 | 1 | Por verificar |
| `taladro` | 4 | 0 | 4 | 1 | Por verificar |
| **Total** | **160** | **0** | **160** | **27** | |

---

## 3. HOJAS DE COLUMNA

### 3.1 Intervalos y Contención en Corrida

#### `corrida` — Número de Corrida Asociada

- **Columna en BD:** `dbo.LogueoEstructural.IntervaloDe / LGG` · **Tipo:** Entero (derivado de LGG) · **Nulable en BD:** N/A (campo virtual en UI / FK conceptual) · **Origen del valor:** Autocompletado reactivo desde LGG / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `corrida.OBL.1` | Campo obligatorio en backend para formato 2026 | Revisión Excel (Backend) | Solo si Formato 2026 (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:33, 55-61 | EST-MAN-002 | Dormida (solo Formato 2026) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.OBL.2` | Campo no exigido directamente en UI (se deriva del match) | Motor QAQC (Frontend) | Siempre | Informativo · Derivado reactivo de corrida | mandatoryRules.ts:94 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.TIP.1` | Tipo y visualización en UI: entero derivado de LGG | Grilla UI (Capa C / Implícita) | Siempre | Estructural · Visualización de corrida asociada | structuralColumns.tsx:699 | EST-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.CRU.1` | Coincidencia de corrida asociada con corridas registradas en LGG | Motor QAQC (Frontend) | Siempre | `CRITICA` · Bloquea guardado si corrida no existe | qaQcRules.ts:433-450 | EST-RUN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.TRN.1` | Autocompletado de corrida desde LGG al ingresar profundidad | Grilla UI (Capa C / Implícita) | Al escribir o cambiar cota de profundidad | Silencioso · Autocompletado reactivo en UI | useStructuralState.ts:107, 120 | EST-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En la interfaz web la corrida se deriva reactivamente a partir de la profundidad, pero si el usuario altera las cotas manualmente en Excel el backend 2026 exige la columna 'corrida' de forma estricta (`R200_EMPTY`).
- Comentario: 

**Por verificar:**
- Comportamiento de importación Excel cuando la columna 'corrida' no está presente en plantillas anteriores a 2026.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `de` — Cota Inicial de Corrida Asociada (m)

- **Columna en BD:** `dbo.LogueoEstructural.IntervaloDe` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** No (`NOT NULL`) · **Origen del valor:** Autocompletado reactivo desde LGG / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `de.OBL.1` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre | A BD · rechaza inserción (rollback) | models.py:158 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión física en BD | models.py:158 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.OBL.2` | Campo derivado en frontend (no evaluado directamente en mandatory) | Motor QAQC (Frontend) | Siempre | Informativo · Excluido de chequeo directo en UI | mandatoryRules.ts:92 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.CRU.1` | Coincidencia exacta de tramo corrida (de/a) con LGG | Revisión Excel (Backend) | Siempre que existan cotas declaradas | `ALERTA` · Registra anomalía en auditoría | est_rules.py:244-247 | EST-RUN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.CRU.2` | Consistencia local de tramo: profundidad >= de | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `profundidad.CRU.2` | est_rules.py:248-249 | EST-RNG-002 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.TRN.1` | Autocompletado reactivo de cota 'de' desde corrida LGG | Grilla UI (Capa C / Implícita) | Al ingresar cota de profundidad en celda | Silencioso · Autocompletado reactivo en UI | useStructuralState.ts:105, 118 | EST-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En base de datos `IntervaloDe` es NOT NULL obligatorio, pero en la grilla web no es editable por el usuario sino asignado automáticamente por el match de profundidad.
- Comentario: 

**Por verificar:**
- Tolerancia numérica al comparar `de` con corrida de LGG (backend tolera 0.001m; frontend compara exacto con tolerancia flotante).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `a` — Cota Final de Corrida Asociada (m)

- **Columna en BD:** `dbo.LogueoEstructural.IntervaloA` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** No (`NOT NULL`) · **Origen del valor:** Autocompletado reactivo desde LGG / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `a.OBL.1` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre | A BD · rechaza inserción (rollback) | models.py:159 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión física en BD | models.py:159 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.OBL.2` | Campo derivado en frontend (no evaluado directamente en mandatory) | Motor QAQC (Frontend) | Siempre | Informativo · Excluido de chequeo directo en UI | mandatoryRules.ts:93 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.CRU.1` | Cota final 'a' excede el límite máximo registrado en LGG | Revisión Excel (Backend) | Siempre que exista cota 'a' declarada | `ALERTA` · Registra anomalía en auditoría | est_rules.py:230-231 | EST-RNG-004 | **Solo Backend (falta regla QAQC en Frontend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.CRU.2` | Coincidencia exacta de tramo corrida (de/a) con LGG | Revisión Excel (Backend) | Siempre que existan cotas declaradas | decisión en `de.CRU.1` | est_rules.py:244-247 | EST-RUN-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.CRU.3` | Consistencia local de tramo: profundidad <= a | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `profundidad.CRU.2` | est_rules.py:248-249 | EST-RNG-002 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.TRN.1` | Autocompletado reactivo de cota 'a' desde corrida LGG | Grilla UI (Capa C / Implícita) | Al ingresar cota de profundidad en celda | Silencioso · Autocompletado reactivo en UI | useStructuralState.ts:106, 119 | EST-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La regla backend `R216_A` detecta si la cota 'a' declarada en estructural supera el final de LGG, pero no existe una regla QAQC equivalente en frontend.
- Comentario: 

**Por verificar:**
- Comportamiento si el sondaje termina con una estructura exactamente en el fondo (`profundidad == a`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `profundidad` — Profundidad Puntual de la Discontinuidad (m)

- **Columna en BD:** `dbo.LogueoEstructural.Profundidad` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) en BD · **Origen del valor:** Ingresado a mano en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 11 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `profundidad.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:95, 403-418 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.OBL.2` | Validación de profundidad obligatoria en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:31, 37, 55-61 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.OBL.3` | Detección de centinela sin datos (-1) en backend | Revisión Excel (Backend) | Siempre (si profundidad == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato en BD | models.py:160 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.TIP.2` | Validación de profundidad como número real válido | Motor QAQC (Frontend) | Siempre (si valor no está en blanco) | `CRITICA` · Bloquea guardado si es NaN | qaQcRules.ts:400-411 | EST-NUM-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.LIM.1` | No negatividad en cotas de profundidad de estructura | Revisión Excel (Backend) | Siempre (si profundidad < -0.0001) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:132-133 | EST-RNG-001 | **Solo Backend (falta regla QAQC en Frontend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.UNI.1` | Detección de discontinuidad duplicada en el taladro | Revisión Excel (Backend) | Siempre (misma prof, tipo, alfa, beta) | `ADVERTENCIA` · Registra anomalía en reporte | est_rules.py:116-128 | EST-DUP-001 | **Solo Backend (falta regla QAQC en Frontend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.CRU.1` | Contención espacial en corrida LGG (profundidad huérfana) | Motor QAQC (Frontend) | Siempre que existan corridas en LGG | `CRITICA` · Bloquea guardado si no cae en corrida | qaQcRules.ts:413-431 | EST-CNT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.CRU.2` | Profundidad dentro del intervalo de corrida [de, a] | Motor QAQC (Frontend) | Siempre que existan cotas de/a declaradas | `CRITICA` · Bloquea guardado si prof < de o prof > a | qaQcRules.ts:452-466 | EST-RNG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.CRU.3` | Profundidad excede la cota final máxima registrada en LGG | Revisión Excel (Backend) | Siempre (si profundidad > max LGG) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:234-235 | EST-RNG-003 | **Solo Backend (falta regla QAQC en Frontend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `profundidad.TRN.1` | Disparador reactivo de búsqueda y match de corrida en LGG | Grilla UI (Capa C / Implícita) | Al ingresar o editar cota en celda | Silencioso · Autocompletado reactivo en UI | useStructuralState.ts:98-128 | EST-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En SQL Server `Profundidad` es nulable (`NULL`), pero tanto el frontend como el backend la exigen obligatoriamente para considerar válida la estructura.
- La detección de duplicados idénticos (`R200_DUP`) opera únicamente en backend; un usuario puede duplicar estructuras en la grilla sin recibir advertencia previa al guardado.
- Comentario: 

**Por verificar:**
- Tolerancia en redondeo de cota al evaluar unicidad (backend redondea a 3 decimales; tipo de estructura se compara en mayúsculas).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.2 Orientación y Geometría 3D de Estructuras

#### `alfa` — Ángulo Alfa (° respecto al eje del testigo)

- **Columna en BD:** `dbo.LogueoEstructural.Alpha` · **Tipo:** Decimal `NUMERIC(6,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado a mano en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 9 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `alfa.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:101 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `alfa.OBL.2` | Validación de alfa obligatorio en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:31, 37 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `alfa.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si alfa == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `alfa.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(6,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión angular en BD | models.py:165 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `alfa.LIM.1` | Rango físico admisible [0° a 90° o -1] en backend | Revisión Excel (Backend) | Siempre (si alfa < 0 o alfa > 90) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:158-159 | EST-ANG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `alfa.LIM.2` | Rango físico admisible [0° a 90° o -1] en frontend | Motor QAQC (Frontend) | Siempre (si valor no es nulo) | `CRITICA` · Bloquea guardado si fuera de rango | qaQcRules.ts:468-480 | EST-ANG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `alfa.LIM.3` | Clamping reactivo en UI a rango [0, 90] o -1 | Grilla UI (Capa C / Implícita) | Al escribir o cambiar valor en celda | Silencioso · Clamping / Autocorrección reactiva en UI | useStructuralState.ts:132-147 | EST-ANG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `alfa.TIP.2` | Advertencia si ángulo Alfa no es número entero | Revisión Excel (Backend) | Siempre que alfa no sea entero | `ADVERTENCIA` · Registra sugerencia de formato | est_rules.py:160-161 | EST-ANG-002 | **Solo Backend (falta regla QAQC en Frontend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `alfa.UNI.1` | Tupla de unicidad para detección de duplicados (alfa redondeado a 1 decimal) | Revisión Excel (Backend) | Evaluada en duplicidad de estructuras | decisión en `profundidad.UNI.1` | est_rules.py:120 | EST-DUP-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La grilla reactiva de la interfaz hace clamping silencioso a `[0, 90]`: si el usuario escribe `95`, se transforma inmediatamente a `90` sin emitir mensaje de error explícito.
- Backend alerta si alfa tiene decimales (`R205`), mientras frontend permite ingresar números con decimales sin advertencia.
- Comentario: 

**Por verificar:**
- Si la instrumentación de logueo estructural admite decimales en la medición de alfa o si la práctica corporativa exige estrictamente enteros.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `beta` — Ángulo Beta (° rotación respecto a línea de orientación)

- **Columna en BD:** `dbo.LogueoEstructural.Beta` · **Tipo:** Decimal `NUMERIC(6,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado a mano en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 10 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `beta.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:102 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.OBL.2` | Validación de beta obligatorio en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:31, 37 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si beta == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(6,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión angular en BD | models.py:166 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.LIM.1` | Rango físico admisible [0° a 360° o -1] en backend | Revisión Excel (Backend) | Siempre (si beta < 0 o beta > 360) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:164-165 | EST-ANG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.LIM.2` | Rango físico admisible [0° a 360° o -1] en frontend | Motor QAQC (Frontend) | Siempre (si valor no es nulo) | `CRITICA` · Bloquea guardado si fuera de rango | qaQcRules.ts:482-494 | EST-ANG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.LIM.3` | Clamping reactivo en UI a rango [0, 360] o -1 | Grilla UI (Capa C / Implícita) | Al escribir o cambiar valor en celda | Silencioso · Clamping / Autocorrección reactiva en UI | useStructuralState.ts:148-163 | EST-ANG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.TIP.2` | Advertencia si ángulo Beta no es número entero | Revisión Excel (Backend) | Siempre que beta no sea entero | `ADVERTENCIA` · Registra sugerencia de formato | est_rules.py:166-167 | EST-ANG-004 | **Solo Backend (falta regla QAQC en Frontend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.CRU.1` | Incompatibilidad de estructura orientada (Beta >= 0) en corrida con línea 'N' | Revisión Excel (Backend) | Solo si Formato 2026 y corrida tiene línea 'N' | `ADVERTENCIA` · Alerta de inconsistencia con corrida | est_rules.py:330-331 | EST-ORI-001 | Dormida (solo Formato 2026) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `beta.UNI.1` | Tupla de unicidad para detección de duplicados (beta redondeado a 1 decimal) | Revisión Excel (Backend) | Evaluada en duplicidad de estructuras | decisión en `profundidad.UNI.1` | est_rules.py:120 | EST-DUP-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La validación `R222` (Beta en corrida no orientada) opera en formato 2026 en backend, pero el frontend no comprueba la orientación de la corrida antes de permitir ingresar Beta.
- Comentario: 

**Por verificar:**
- Si en corridas no orientadas ('N'), el ángulo Beta debe dejarse forzosamente en `-1` o `null`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `dip` — Buzamiento / Inclinación de la Estructura (0° a 90°)

- **Columna en BD:** `dbo.LogueoEstructural.Dip` · **Tipo:** Decimal `NUMERIC(6,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Excel formato tradicional / Histórico
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `dip.OBL.1` | Campo obligatorio en backend para formato tradicional | Revisión Excel (Backend) | Solo si Formato Tradicional (no-2026) | `VACIO` · Registra anomalía en auditoría | est_rules.py:39 | EST-MAN-002 | Dormida (solo Tradicional) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.OBL.2` | Nulable en BD y no presentado en grilla moderna | Base de Datos (SQL Server) | Siempre | Estructural · Persistencia histórica en BD | models.py:167 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(6,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión angular en BD | models.py:167 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.LIM.1` | Rango físico admisible [0° a 90°] en backend tradicional | Revisión Excel (Backend) | Solo si Formato Tradicional y dip no es nulo | `ALERTA` · Registra anomalía en auditoría | est_rules.py:148-150 | EST-ANG-005 | Dormida (solo Tradicional) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El formato moderno de la interfaz web utiliza exclusivamente ángulos de testigo Alfa y Beta, dejando la columna Dip sin interfaz de ingreso directo.
- Comentario: 

**Por verificar:**
- Si la base de datos calcula automáticamente Dip y Azimuth a partir de Alfa/Beta cruzados con la trayectoria del sondaje (Survey).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `azimuth` — Dirección de Buzamiento / Azimut de la Estructura (0° a 360°)

- **Columna en BD:** `dbo.LogueoEstructural.Azimuth` · **Tipo:** Decimal `NUMERIC(6,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Excel formato tradicional / Histórico
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `azimuth.OBL.1` | Campo obligatorio en backend para formato tradicional | Revisión Excel (Backend) | Solo si Formato Tradicional (no-2026) | `VACIO` · Registra anomalía en auditoría | est_rules.py:39 | EST-MAN-002 | Dormida (solo Tradicional) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `azimuth.OBL.2` | Nulable en BD y no presentado en grilla moderna | Base de Datos (SQL Server) | Siempre | Estructural · Persistencia histórica en BD | models.py:168 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `azimuth.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(6,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión angular en BD | models.py:168 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `azimuth.LIM.1` | Rango físico admisible [0° a 360°] en backend tradicional | Revisión Excel (Backend) | Solo si Formato Tradicional y azimuth no es nulo | `ALERTA` · Registra anomalía en auditoría | est_rules.py:152-154 | EST-ANG-006 | Dormida (solo Tradicional) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Al igual que con Dip, el azimut físico de la estructura solo se valida en backend bajo plantillas Excel heredadas.
- Comentario: 

**Por verificar:**
- Procedimiento de cálculo de rumbos reales de estructuras en la plataforma.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.3 Características Físicas de la Junta

#### `tipo_estructura` — Clasificación Geológica de la Estructura

- **Columna en BD:** `dbo.LogueoEstructural.TipoEstructuraID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) en BD · **Origen del valor:** Selector de catálogo en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_estructura.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:100 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_estructura.OBL.2` | Nulable en esquema físico de BD | Base de Datos (SQL Server) | Siempre | Estructural · Permite nulo a nivel de tabla | models.py:164 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_estructura.TIP.1` | Tipo y tamaño en BD: entero FK `TipoEstructuraID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia TiposEstructura | models.py:164 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_estructura.DOM.1` | Catálogo oficial de estructuras válidas (JN, F, RF, F-10, SZ, BED, VN, CON, SE, F+10) | Revisión Excel (Backend) | Siempre que se declare estructura | `ALERTA` · Rechaza códigos fuera de catálogo | common.py:14 | EST-CAT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_estructura.UNI.1` | Parte de la tupla de unicidad para detección de duplicados | Revisión Excel (Backend) | Evaluada en duplicidad de estructuras | decisión en `profundidad.UNI.1` | est_rules.py:120 | EST-DUP-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_estructura.CRU.1` | Habilita excepción en relación espesor vs abertura (F, RF, VN, SZ, F+10, BED) | Revisión Excel (Backend) | Evaluada en espesor de relleno | decisión en `espesor.CRU.1` | est_rules.py:184 | EST-REL-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend define la lista canónica de estructuras en `common.py:14`, mientras que el frontend la consume del catálogo precargado en la grilla.
- Comentario: 

**Por verificar:**
- Si las estructuras 'CON' (Contacto) y 'SE' (Sedimentaria) permiten espesor de relleno mayor a la abertura.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `forma` — Perfil Morfológico de la Junta

- **Columna en BD:** `dbo.LogueoEstructural.Forma` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Selector numérico 1-9 en grilla / 1-6 en backend
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 8 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `forma.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:103 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `forma.OBL.2` | Validación de forma obligatoria en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:31, 37 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `forma.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si forma == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `forma.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena código/nombre de forma | models.py:169 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `forma.DOM.1` | Catálogo oficial en backend: Plano (1) a Irregular (6) | Revisión Excel (Backend) | Siempre (si forma no está en 1..6 ni -1) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:177-180 | EST-CAT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `forma.DOM.2` | Selector ampliado en frontend: 1 a 9 según FORMA_LABELS | Grilla UI (Capa C / Implícita) | Al desplegar opciones en celda | Estructural · Opciones de clasificación geológica | structuralColumns.tsx:52-63, 348 | EST-CAT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `forma.LIM.1` | Clamping reactivo en UI a mínimo -1 | Grilla UI (Capa C / Implícita) | Al escribir o cambiar valor en celda | Silencioso · Autocorrección reactiva en UI | useStructuralState.ts:187-195 | EST-CAT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `forma.CRU.1` | Consistencia geológica entre perfil de Forma y coeficiente JRC10 | Motor QAQC (Frontend) | Siempre que forma y jrc10 no sean nulos | `ADVERTENCIA` · Notifica valores JRC fuera de rango típico | qaQcRules.ts:575-590 | EST-JRC-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- **Discrepancia crítica de catálogos:** El backend valida que la forma esté estrictamente entre 1 y 6 (`R210_FORMA`), mientras que el frontend ofrece 9 opciones morfológicas (`FORMA_LABELS`: 1 a 9). Si un geólogo elige formas 7, 8 o 9 en la web, el backend las marcará como inválidas.
- Comentario: 

**Por verificar:**
- Alineación formal entre la tabla `VALID_FORMA` del backend y el diccionario `FORMA_LABELS` del frontend.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rugosidad` — Rugosidad Superficial de la Junta

- **Columna en BD:** `dbo.LogueoEstructural.Rugosidad` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Selector numérico 0-9 en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rugosidad.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:104 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.OBL.2` | Validación de rugosidad obligatoria en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:31, 37 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si rugosidad == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena grado de rugosidad | models.py:170 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.LIM.1` | Clamping reactivo en UI a rango [0, 9] o -1 | Grilla UI (Capa C / Implícita) | Al escribir o cambiar valor en celda | Silencioso · Clamping / Autocorrección reactiva en UI | useStructuralState.ts:175-185 | EST-CAT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La grilla UI fuerza valores enteros entre 0 y 9; si el usuario ingresa un valor superior, se ajusta silenciosamente a 9.
- Comentario: 

**Por verificar:**
- Si la escala de rugosidad debe mapearse a descriptores textuales (Pulida, Lisa, Rugosa) al guardar en BD.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `jrc10` — Coeficiente de Rugosidad Barton (JRC10: 0 a 20)

- **Columna en BD:** `dbo.LogueoEstructural.JRC10` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado a mano en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 9 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `jrc10.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:105 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.OBL.2` | Validación de JRC10 obligatorio en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:31, 37 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si jrc10 == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión física de JRC | models.py:171 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.LIM.1` | Límite superior máximo admitido (<= 20) en backend | Revisión Excel (Backend) | Siempre (si jrc10 > 20) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:171-172 | EST-JRC-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.LIM.2` | Rango admisible [0, 20] o -1 en frontend | Motor QAQC (Frontend) | Siempre (si valor no es nulo) | `CRITICA` · Bloquea guardado si fuera de rango | qaQcRules.ts:496-508 | EST-JRC-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.LIM.3` | Clamping reactivo en UI a rango entero [0, 20] o -1 | Grilla UI (Capa C / Implícita) | Al escribir o cambiar valor en celda | Silencioso · Clamping / Autocorrección reactiva en UI | useStructuralState.ts:164-174 | EST-JRC-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.LIM.4` | No negatividad de JRC10 (>= 0 o -1) en backend | Revisión Excel (Backend) | Siempre (si jrc10 < 0) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:173-174 | EST-JRC-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.CRU.1` | Consistencia morfológica con Forma de junta | Motor QAQC (Frontend) | Evaluada en consistencia geológica | decisión en `forma.CRU.1` | qaQcRules.ts:581-588 | EST-JRC-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En backend el chequeo de límite superior (`R210`) y límite inferior (`R211`) son dos alertas separadas; en frontend están fusionadas en una sola regla crítica (`STRUCT_JRC10_RANGO`).
- Comentario: 

**Por verificar:**
- Si se permiten mediciones con decimales de JRC10 (ej. 8.5) o si el clamping forzado a entero en `useStructuralState.ts:165` trunca datos legítimos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `abertura` — Abertura de Junta (mm)

- **Columna en BD:** `dbo.LogueoEstructural.Abertura` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado a mano en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 8 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `abertura.OBL.1` | Campo obligatorio para guardar discontinuidad; 0mm es válido | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:106 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.OBL.2` | Validación de abertura obligatoria en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:31, 37 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si abertura == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión milimétrica en BD | models.py:172 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.LIM.1` | No negatividad en backend (abertura >= 0 o -1) | Revisión Excel (Backend) | Siempre (si abertura < -0.0001) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:135-136 | EST-RNG-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.LIM.2` | Clamping reactivo en UI a mínimo -1 | Grilla UI (Capa C / Implícita) | Al escribir o cambiar valor en celda | Silencioso · Clamping / Autocorrección reactiva en UI | useStructuralState.ts:187-195 | EST-RNG-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.CRU.1` | Abertura debe ser mayor o igual al espesor de relleno | Revisión Excel (Backend) | Evaluada y decidida en columna espesor | decisión en `espesor.CRU.1` | est_rules.py:183-185 | EST-REL-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.CRU.2` | Alerta si existe tipo de relleno definido pero abertura es 0mm | Revisión Excel (Backend) | Evaluada en tipo de relleno | decisión en `relleno1.CRU.2` | est_rules.py:189-190 | EST-REL-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El valor `0` es plenamente válido en abertura (junta cerrada / contacto sano), por lo que `isBlank` no debe bloquear el valor numérico cero.
- Comentario: 

**Por verificar:**
- Umbral para considerar junta sellada vs abierta en las fórmulas geomecánicas de RMR.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.4 Relleno y Alteración

#### `espesor` — Espesor del Material de Relleno (mm)

- **Columna en BD:** `dbo.LogueoEstructural.EspesorRelleno` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado a mano en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 9 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `espesor.OBL.1` | Campo obligatorio para guardar discontinuidad; 0mm es válido | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:108 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.OBL.2` | Validación de espesor obligatorio en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:32, 38 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si espesor == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión milimétrica en BD | models.py:174 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.LIM.1` | No negatividad en backend (espesor >= 0 o -1) | Revisión Excel (Backend) | Siempre (si espesor < -0.0001) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:138-139 | EST-RNG-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.LIM.2` | Clamping reactivo en UI a mínimo -1 | Grilla UI (Capa C / Implícita) | Al escribir o cambiar valor en celda | Silencioso · Clamping / Autocorrección reactiva en UI | useStructuralState.ts:187-195 | EST-RNG-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.CRU.1` | Espesor de relleno menor o igual a abertura excepto en fallas/vetas | Motor QAQC (Frontend) | Siempre que espesor > abertura | `CRITICA` · Bloquea guardado (permite en F, RF, VN, SZ, F+10, BED) | qaQcRules.ts:510-525 | EST-REL-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.CRU.2` | Alerta de espesor declarado con tipo de relleno limpio o CWF | Motor QAQC (Frontend) | Siempre que espesor > 0 y relleno sea limpio/CWF | `ADVERTENCIA` · Notifica incoherencia geológica | qaQcRules.ts:527-541 | EST-REL-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.CRU.3` | Alerta de tipo de relleno declarado con espesor cero | Motor QAQC (Frontend) | Evaluada en tipo de relleno | decisión en `relleno1.CRU.3` | qaQcRules.ts:559-573 | EST-REL-004 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El código `R214` se encuentra duplicado en el backend: se utiliza en `est_rules.py:139` para validar espesor no negativo, y en `est_rules.py:344` para evaluar que la dureza de pared no supere la resistencia de la corrida.
- Comentario: 

**Por verificar:**
- Separación formal del código `R214` en dos identificadores únicos en backend.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `relleno1` — Tipo Mineralógico de Relleno Principal

- **Columna en BD:** `dbo.LogueoEstructural.TipoRelleno1` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Selector de catálogo en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 8 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `relleno1.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:109 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.OBL.2` | Validación de relleno1 obligatorio en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:32, 38 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si relleno1 == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena código de relleno | models.py:175 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.DOM.1` | Catálogo oficial de minerales de relleno | Revisión Excel (Backend) | Siempre que se declare relleno | `ALERTA` · Valida pertenencia a VALID_RELLENO | common.py:12 | EST-CAT-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.CRU.1` | Espesor declarado pero tipo sin definir o CWF | Revisión Excel (Backend) | Evaluada en espesor de relleno | decisión en `espesor.CRU.2` | est_rules.py:187-188 | EST-REL-002 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.CRU.2` | Alerta si tipo de relleno definido pero abertura es 0mm | Motor QAQC (Frontend) | Siempre que relleno no sea limpio y abertura == 0 | `ADVERTENCIA` · Notifica advertencia geológica | qaQcRules.ts:543-557 | EST-REL-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.CRU.3` | Alerta si tipo de relleno definido pero espesor es 0mm | Motor QAQC (Frontend) | Siempre que relleno no sea limpio y espesor == 0 | `ADVERTENCIA` · Notifica advertencia geológica | qaQcRules.ts:559-573 | EST-REL-004 | **Solo Frontend (falta regla en Backend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La regla `STRUCT_RELLENO_SIN_ESPESOR` (relleno declarado con espesor 0) existe en frontend con severidad `ADVERTENCIA`, pero no está implementada en backend `est_rules.py`.
- Comentario: 

**Por verificar:**
- Tratamiento de juntas con tinción o pátina superficial sin espesor medible (ej. óxidos en película delgada).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `relleno2` — Tipo Mineralógico de Relleno Secundario

- **Columna en BD:** `dbo.LogueoEstructural.TipoRelleno2` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Selector de catálogo en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `relleno2.OBL.1` | Campo opcional en interfaz web | Motor QAQC (Frontend) | Siempre | Informativo · Opcional para guardado | mandatoryRules.ts:110 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.OBL.2` | Nulable en base de datos | Base de Datos (SQL Server) | Siempre | Estructural · Admite nulo en BD | models.py:176 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena segundo mineral de relleno | models.py:176 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.DOM.1` | Catálogo oficial de minerales de relleno | Revisión Excel (Backend) | Siempre que se ingrese valor | `ALERTA` · Valida pertenencia a VALID_RELLENO | common.py:12 | EST-CAT-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No se exige coherencia entre relleno1 y relleno2 (un usuario podría ingresar el mismo mineral en ambos campos).
- Comentario: 

**Por verificar:**
- Si debe prohibirse que `relleno2 == relleno1` cuando ambos están informados.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `weathering` — Grado de Intemperismo / Alteración de Paredes

- **Columna en BD:** `dbo.LogueoEstructural.GradoIntemperismo` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Selector de catálogo en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `weathering.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:107 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `weathering.OBL.2` | Validación de intemperismo obligatorio en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:32, 38 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `weathering.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si weathering == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `weathering.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena grado de meteorización | models.py:173 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `weathering.DOM.1` | Catálogo oficial W1 a W5 (UWF a CWF) | Grilla UI (Capa C / Implícita) | Al desplegar opciones en celda | Estructural · Opciones de clasificación geológica | structuralColumns.tsx:463 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No existe un cruce explícito que verifique consistencia entre el intemperismo de la discontinuidad y el intemperismo de la corrida general registrada en LGG.
- Comentario: 

**Por verificar:**
- Si una estructura puede tener intemperismo menor que el de su corrida contenedora.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.5 Parámetros Geomecánicos y Litológicos

#### `lito1` — Litología Principal de la Discontinuidad

- **Columna en BD:** `dbo.LogueoEstructural.Litologia1ID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Autocompletado reactivo desde LGG / Selector en grilla
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito1.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:96 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.OBL.2` | Nulable en base de datos | Base de Datos (SQL Server) | Siempre | Estructural · Admite nulo en tabla BD | models.py:161 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.TIP.1` | Tipo y tamaño en BD: entero FK `Litologia1ID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Litologias | models.py:161 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.CRU.1` | Litología de junta coincide con litologías de la corrida LGG | Revisión Excel (Backend) | Siempre que existan litologías declaradas | `ADVERTENCIA` · Notifica discrepancia con corrida | est_rules.py:312-325 | EST-CRO-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.TRN.1` | Autocompletado reactivo de litología al escribir profundidad | Grilla UI (Capa C / Implícita) | Al ingresar cota de profundidad en celda | Silencioso · Autocompletado reactivo en UI | useStructuralState.ts:108-109 | EST-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En frontend la litología se autocompleta con `lito1` de LGG, pero si el usuario la cambia manualmente no hay una regla QAQC reactiva que alerte si no coincide con la corrida.
- Comentario: 

**Por verificar:**
- Reglas para estructuras de contacto litológico (ej. diques o vetas que marcan el límite entre dos unidades).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `lito2` — Litología Secundaria de la Discontinuidad

- **Columna en BD:** `dbo.LogueoEstructural.Litologia2ID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Autocompletado reactivo desde LGG / Selector en grilla
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito2.OBL.1` | Campo opcional en interfaz web | Motor QAQC (Frontend) | Siempre | Informativo · Opcional para guardado | mandatoryRules.ts:98 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.OBL.2` | Nulable en base de datos | Base de Datos (SQL Server) | Siempre | Estructural · Admite nulo en tabla BD | models.py:162 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.TIP.1` | Tipo y tamaño en BD: entero FK `Litologia2ID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Litologias | models.py:162 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.CRU.1` | Evaluada en cruce multilitológico tradicional | Revisión Excel (Backend) | Solo si Formato Tradicional | decisión en `lito1.CRU.1` | est_rules.py:322 | EST-CRO-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En frontend se inicializa automáticamente con `-1`.
- Comentario: 

**Por verificar:**
- Casos de uso para `lito2` en contactos geológicos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `lito3` — Litología Terciaria de la Discontinuidad

- **Columna en BD:** `dbo.LogueoEstructural.Litologia3ID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Autocompletado reactivo desde LGG / Selector en grilla
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito3.OBL.1` | Campo opcional en interfaz web | Motor QAQC (Frontend) | Siempre | Informativo · Opcional para guardado | mandatoryRules.ts:99 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.OBL.2` | Nulable en base de datos | Base de Datos (SQL Server) | Siempre | Estructural · Admite nulo en tabla BD | models.py:163 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.TIP.1` | Tipo y tamaño en BD: entero FK `Litologia3ID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Litologias | models.py:163 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna de uso excepcional, rara vez utilizada en logueos estándar.
- Comentario: 

**Por verificar:**
- Relevancia de mantener tres niveles de litología en estructuras.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `dureza_pared` — Dureza de Pared de la Estructura (ISRM R0-R6)

- **Columna en BD:** `dbo.LogueoEstructural.DurezaParedEstructura` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Autonormalizado desde LGG / Selector en grilla
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `dureza_pared.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:111 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dureza_pared.OBL.2` | Validación de dureza obligatoria en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:32, 38 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dureza_pared.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si dureza == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dureza_pared.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena grado de dureza ISRM | models.py:177 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dureza_pared.DOM.1` | Catálogo oficial de códigos ISRM válidos (R0 a R6) | Revisión Excel (Backend) | Siempre (si código no es válido) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:336-337 | EST-CAT-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dureza_pared.CRU.1` | Incompatibilidad geológica: dureza de pared supera resistencia de corrida LGG | Revisión Excel (Backend) | Siempre que dureza > resistencia matriz | `ADVERTENCIA` · Registra incompatibilidad geológica | est_rules.py:342-344 | EST-CRO-002 | **Solo Backend (falta regla QAQC en Frontend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dureza_pared.TRN.1` | Autonormalización reactiva desde resistencia LGG al hacer match | Grilla UI (Capa C / Implícita) | Al ingresar o editar cota de profundidad | Silencioso · Autocompletado reactivo en UI | useStructuralState.ts:112 | EST-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La regla `R214` (dureza de pared > resistencia de corrida) opera solo en backend. Un usuario puede asignar R5 en estructura dentro de una roca R2 en la web sin bloqueo previo.
- Código backend `R214` compartido con validación de espesor negativo (`GeometryAndAnglesRule:139`).
- Comentario: 

**Por verificar:**
- Casos geológicos donde las paredes de una veta silicificada tienen mayor dureza que la roca huésped (ej. veta de cuarzo R5 en lutita R2).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.6 Metadatos y Control Operacional

#### `agua` — Presencia de Agua en la Estructura

- **Columna en BD:** `dbo.LogueoEstructural.PresenciaAgua` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Selector de catálogo en grilla / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `agua.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío o -1 | mandatoryRules.ts:112 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua.OBL.2` | Validación de agua obligatoria en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:32, 38 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si agua == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena estado de presencia de agua | models.py:178 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua.DOM.1` | Catálogo oficial en UI (Seco, Húmedo, Goteo, Flujo) | Grilla UI (Capa C / Implícita) | Al desplegar opciones en celda | Estructural · Opciones de clasificación hidrogeológica | structuralColumns.tsx:616 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No se verifica consistencia entre el estado de agua en la estructura y el campo `agua_obs` de la corrida en LGG.
- Comentario: 

**Por verificar:**
- Si la estructura puede reportar flujo continuo cuando la corrida general está registrada como seca.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `geotecnico` — Geotécnico Responsable del Registro

- **Columna en BD:** `dbo.LogueoEstructural.GeotecnicoID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Heredado de cabecera / Selector en grilla
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `geotecnico.OBL.1` | Campo obligatorio para guardar discontinuidad | Motor QAQC (Frontend) | Siempre (en toda fila no vacante) | `CRITICA` · Bloquea guardado si está vacío | mandatoryRules.ts:113 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `geotecnico.OBL.2` | Validación de geotécnico obligatorio en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:32, 38 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `geotecnico.OBL.3` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si geotecnico == -1) | `SIN_INFORMACION` · Registra anomalía | est_rules.py:62-68 | EST-MAN-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `geotecnico.TIP.1` | Tipo y tamaño en BD: entero FK `GeotecnicoID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Geotecnicos | models.py:179 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En UI el geotécnico es un campo de texto / selector que se propaga automáticamente, pero en backend se exige en toda fila.
- Comentario: 

**Por verificar:**
- Mapeo del nombre del geotécnico al ID correspondiente al sincronizar con SQL Server.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `comentario` — Observaciones y Comentarios de la Estructura

- **Columna en BD:** `dbo.LogueoEstructural.IntervaloComentario` · **Tipo:** Texto `VARCHAR(MAX)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Texto libre ingresado a mano
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `comentario.OBL.1` | Campo opcional en interfaz web | Motor QAQC (Frontend) | Siempre | Informativo · Opcional para guardado | mandatoryRules.ts:114 | EST-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `comentario.OBL.2` | Nulable en base de datos | Base de Datos (SQL Server) | Siempre | Estructural · Admite nulo en tabla BD | models.py:180 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `comentario.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena texto libre descriptivo | models.py:180 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No se sanitizan caracteres especiales ni comillas que pudieran interferir con exportaciones CSV o scripts SQL.
- Comentario: 

**Por verificar:**
- Límite máximo de caracteres en base de datos para `IntervaloComentario`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `campana` — Campaña de Perforación Asociada

- **Columna en BD:** `dbo.LogueoEstructural.CampañaID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** No (`NOT NULL`) · **Origen del valor:** Metadato de contexto / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `campana.OBL.1` | NOT NULL en base de datos | Base de Datos (SQL Server) | Siempre | A BD · rechaza inserción (rollback) | models.py:181 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `campana.OBL.2` | Campo obligatorio en backend | Revisión Excel (Backend) | Siempre (en toda fila con datos) | `VACIO` · Registra anomalía en auditoría | est_rules.py:32, 38 | EST-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `campana.TIP.1` | Tipo y tamaño en BD: entero FK `CampañaID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Campañas | models.py:181 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `campana.LIM.1` | No negatividad del año de campaña en backend | Revisión Excel (Backend) | Siempre (si campana < 0) | `ALERTA` · Registra anomalía en auditoría | est_rules.py:141-143 | EST-RNG-007 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En la interfaz web la campaña no se ingresa fila por fila, sino que se hereda de la cabecera general del taladro.
- Comentario: 

**Por verificar:**
- Asignación de `CampañaID` al insertar estructuras desde la UI.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `corrida_avance` — Longitud de Avance de Corrida en Estructural (m)

- **Columna en BD:** `N/A (Metadato de control en Excel 2026)` · **Tipo:** Decimal (Formato 2026) · **Nulable en BD:** N/A · **Origen del valor:** Columna auxiliar en plantillas Excel 2026
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `corrida_avance.LIM.1` | Longitud de corrida perforada debe ser positiva (> 0m) | Revisión Excel (Backend) | Solo si Formato 2026 y columna informada | `ALERTA` · Registra anomalía en auditoría | est_rules.py:293-294 | EST-AVN-001 | Dormida (solo Formato 2026) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida_avance.LIM.2` | Longitud de corrida perforada excede límite crítico de 1.6m | Revisión Excel (Backend) | Solo si Formato 2026 y columna informada | `ALERTA` · Registra anomalía en auditoría | est_rules.py:295-296 | EST-AVN-002 | Dormida (solo Formato 2026) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida_avance.CRU.1` | Discrepancia en longitud de avance: Estructural vs LGG | Revisión Excel (Backend) | Solo si Formato 2026 y columna informada | `ALERTA` · Registra discrepancia con LGG | est_rules.py:297-300 | EST-AVN-003 | Dormida (solo Formato 2026) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Reglas específicas de plantillas Excel 2026 para auditar que el avance declarado en estructural coincida con el avance de LGG (`R220`). No existen en UI.
- Comentario: 

**Por verificar:**
- Si la columna `corrida_avance` se mantiene en el diseño final del Excel 2026.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `taladro` — Identificador de Sondaje / Taladro

- **Columna en BD:** `dbo.LogueoEstructural.SondajeID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** No (`NOT NULL`) · **Origen del valor:** Contexto general de sesión / Cabecera
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `taladro.OBL.1` | NOT NULL en base de datos | Base de Datos (SQL Server) | Siempre | A BD · rechaza inserción (rollback) | models.py:157 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `taladro.TIP.1` | Tipo y tamaño en BD: entero FK `SondajeID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Sondajes | models.py:157 | GEN-BD-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `taladro.CRU.1` | Clave de partición para control de duplicados de estructuras | Revisión Excel (Backend) | Evaluada en duplicidad de estructuras | decisión en `profundidad.UNI.1` | est_rules.py:113 | EST-DUP-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `taladro.CRU.2` | Clave de vinculación para contención espacial en corridas de LGG | Revisión Excel (Backend) | Evaluada en contención espacial | decisión en `profundidad.CRU.1` | est_rules.py:204 | EST-CNT-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En la grilla UI el taladro se muestra como columna fija informativa.
- Comentario: 

**Por verificar:**
- Mapeo del nombre del taladro al `SondajeID` al persistir registros.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

## APÉNDICE A: FICHAS TÉCNICAS ATÓMICAS (DETALLE DE IMPLEMENTACIÓN)

> Este apéndice documenta el 100% de las reglas atómicas aplicables al logueo estructural, detallando su manifestación exacta en cada capa del sistema, tests asociados y decisiones técnicas acopladas.

---

### EST-ANG-001: Rango Físico Admisible de Ángulo Alfa [0° a 90° o -1]

**Usado en filas de hoja:** `alfa.LIM.1`, `alfa.LIM.2`, `alfa.LIM.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `alfa`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Dominio Angular

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R204` | [est_rules.py:158-159](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L158-L159) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_ALFA_RANGO` | [qaQcRules.ts:468-480](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L468-L480) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:132-147](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L132-L147) | Clamping silencioso a [0, 90] o -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El ángulo Alfa mide la inclinación de la discontinuidad respecto al eje longitudinal del testigo y debe estar físicamente comprendido entre 0° y 90° (o centinela `-1` para estructuras no orientables).
- **Condición de Error:** `alfa < 0.0 or alfa > 90.0` (cuando `alfa != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `R204` de severidad `ALERTA` con mensaje `El ángulo Alfa es inválido. Debe estar entre 0° y 90° o ser -1.`
- **Capa B (Frontend QAQC):** Regla `STRUCT_ALFA_RANGO` bloquea guardado con `CRITICA`.
- **Capa C (Frontend UI):** Al escribir en la celda, si el valor es `< 0` se fuerza a `0`; si es `> 90` se fuerza a `90`; si es NaN se transforma en `-1`.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-002`: Verificación de que el ángulo Alfa sea número entero (`R205`).
- `EST-ANG-003`: Rango admisible para el ángulo Beta (`R206`).

---

### EST-ANG-002: Validación de Ángulo Alfa Entero (R205)

**Usado en filas de hoja:** `alfa.TIP.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `alfa`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Tipo de Dato / Sugerencia de Precisión

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R205` | [est_rules.py:160-161](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L160-L161) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Verifica que la medición del ángulo Alfa esté registrada en grados enteros sin fracciones decimales, de acuerdo con la precisión de los goniómetros estándar de logueo.
- **Condición de Error:** `alfa is not None and not float(alfa).is_integer()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite advertencia con mensaje `El ángulo Alfa debería ser un número entero. Datos evaluados -> Alfa: <alfa>°.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-001`: Validación del rango físico [0°, 90°] (`R204`).

---

### EST-ANG-003: Rango Físico Admisible de Ángulo Beta [0° a 360° o -1]

**Usado en filas de hoja:** `beta.LIM.1`, `beta.LIM.2`, `beta.LIM.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `beta`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Dominio Angular

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R206` | [est_rules.py:164-165](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L164-L165) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_BETA_RANGO` | [qaQcRules.ts:482-494](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L482-L494) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:148-163](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L148-L163) | Clamping silencioso a [0, 360] o -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El ángulo Beta mide la rotación circunferencial de la elipse de la discontinuidad respecto a la línea de orientación inferior del testigo, debiendo estar entre 0° y 360° (o centinela `-1` en testigos sin línea).
- **Condición de Error:** `beta < 0.0 or beta > 360.0` (cuando `beta != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `R206` con mensaje `El ángulo Beta es inválido. Debe estar entre 0° y 360° o ser -1.`
- **Capa B (Frontend QAQC):** Regla `STRUCT_BETA_RANGO` bloquea guardado con `CRITICA`.
- **Capa C (Frontend UI):** Clamping reactivo fuerza el valor a `[0, 360]` o `-1`.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-004`: Validación de ángulo Beta entero (`R207`).
- `EST-ORI-001`: Consistencia con la línea de orientación de la corrida (`R222`).

---

### EST-ANG-004: Validación de Ángulo Beta Entero (R207)

**Usado en filas de hoja:** `beta.TIP.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `beta`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Tipo de Dato / Sugerencia de Precisión

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R207` | [est_rules.py:166-167](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L166-L167) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Verifica que la medición de ángulo Beta esté registrada en grados enteros sin fracciones decimales.
- **Condición de Error:** `beta is not None and not float(beta).is_integer()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` en reporte de auditoría.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-003`: Rango admisible para el ángulo Beta (`R206`).

---

### EST-ANG-005: Rango Físico de Ángulo Dip en Formato Tradicional [0° a 90°] (R208)

**Usado en filas de hoja:** `dip.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` (Tradicional)
- **Columna Principal:** `dip`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Dominio Angular Tradicional

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R208` | [est_rules.py:148-150](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L148-L150) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Tradicional) |

**2. Definición Global y Condiciones**
- **Descripción:** En plantillas tradicionales donde se ingresa directamente el buzamiento real de la discontinuidad, éste debe estar entre 0° (horizontal) y 90° (vertical).
- **Condición de Error:** `not ctx.is_2026 and dip is not None and (dip < 0.0 or dip > 90.0)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` si el valor excede el cuadrante de buzamiento.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-006`: Rango admisible de Azimut (`R209`).

---

### EST-ANG-006: Rango Físico de Ángulo Azimut en Formato Tradicional [0° a 360°] (R209)

**Usado en filas de hoja:** `azimuth.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` (Tradicional)
- **Columna Principal:** `azimuth`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Dominio Angular Tradicional

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R209` | [est_rules.py:152-154](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L152-L154) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Tradicional) |

**2. Definición Global y Condiciones**
- **Descripción:** En plantillas tradicionales, la dirección de buzamiento o azimut de la discontinuidad debe encontrarse en el círculo acimutal completo (0° a 360°).
- **Condición de Error:** `not ctx.is_2026 and azimuth is not None and (azimuth < 0.0 or azimuth > 360.0)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `El ángulo Azimut es inválido. Debe estar entre 0° y 360°.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-ANG-005`: Rango admisible de Dip (`R208`).

---

### EST-AVN-001: Positividad de Avance de Corrida en Estructural (R218)

**Usado en filas de hoja:** `corrida_avance.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` (2026)
- **Columna Principal:** `corrida_avance`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R218` | [est_rules.py:293-294](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L293-L294) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Formato 2026) |

**2. Definición Global y Condiciones**
- **Descripción:** En plantillas 2026 que incluyen la columna auxiliar de avance perforado, la longitud debe ser estrictamente positiva.
- **Condición de Error:** `ctx.is_2026 and av_val <= 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Longitud de corrida perforada debe ser positiva. Datos evaluados -> Avance: <av_val>m.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-AVN-002`: Límite máximo crítico de 1.6m (`R219`).

---

### EST-AVN-002: Límite Máximo Crítico de Avance de Corrida <= 1.6m (R219)

**Usado en filas de hoja:** `corrida_avance.LIM.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` (2026)
- **Columna Principal:** `corrida_avance`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Crítico Operacional

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R219` | [est_rules.py:295-296](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L295-L296) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Formato 2026) |

**2. Definición Global y Condiciones**
- **Descripción:** El avance perforado de una maniobra estándar de perforación no puede exceder la longitud útil del tubo sacatestigos (1.60 m para barriles convencionales de 5 pies).
- **Condición de Error:** `ctx.is_2026 and round(av_val, 2) > 1.6`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Longitud de corrida perforada excede el límite crítico de 1.6m.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `LGG-LIM-004`: Límite análogo de perforación en LGG (`R124`).

---

### EST-AVN-003: Discrepancia de Avance de Corrida: Estructural vs LGG (R220)

**Usado en filas de hoja:** `corrida_avance.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG (2026)
- **Columna Principal:** `corrida_avance`
- **Columnas Relacionadas:** `perf` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia de Métricas

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R220` | [est_rules.py:297-300](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L297-L300) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Dormida (solo Formato 2026) |

**2. Definición Global y Condiciones**
- **Descripción:** Verifica que la longitud de corrida reportada en estructural coincida con la longitud calculada de avance (`a - de`) en LGG dentro de una tolerancia de 2 cm.
- **Condición de Error:** `abs(av_val - lgg_perf) > 0.02`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` reportando el avance en Estructural versus el avance registrado en LGG.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RUN-001`: Coincidencia de los límites exactos de cota `de` y `a` (`R202`).

---

### EST-CAT-001: Catálogo Oficial de Tipos de Estructura Geológica

**Usado en filas de hoja:** `tipo_estructura.DOM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` y Vista `StructuralView`
- **Columna Principal:** `tipo_estructura`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Dominio / Pertenencia a Catálogo

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `VALID_STRUCTURES` | [common.py:14](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/common.py#L14) | Catálogo canónico backend | `ALERTA` · Rechaza fuera de catálogo | Activa |
| **C (Frontend UI/Implícita)** | Selector de Grilla | `tipo_estructura` options | [structuralColumns.tsx:259](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/structuralColumns.tsx#L259) | Selector cerrado de opciones | Silencioso · Restricción de entrada | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La estructura debe corresponder a una de las categorías geológicas admitidas en la base de datos corporativa.
- **Valores Permitidos:** `{"JN", "F", "RF", "F-10", "SZ", "BED", "VN", "CON", "SE", "F+10", "-1"}`.
- **Condición de Error:** Valor no nulo ni vacío que no pertenezca a la lista canónica (mayúsculas normalizadas).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Utiliza `get_canonical_value` contra `VALID_STRUCTURES`.
- **Capa C (Frontend UI):** Despliega menú desplegable con opciones predeterminadas.
- **Tests que la Cubren:** [backend/tests/test_duplicates_rules.py:103-134](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py#L103-L134).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-001`: Estructuras que actúan como excepción a la relación espesor/abertura (`STRUCT_EXCEPTIONS`).

---

### EST-CAT-002: Catálogo Oficial y Clamping de Forma de Junta (1 a 6 / 1 a 9)

**Usado en filas de hoja:** `forma.DOM.1`, `forma.DOM.2`, `forma.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` y Vista `StructuralView`
- **Columna Principal:** `forma`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Dominio / Pertenencia a Catálogo

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R210_FORMA` | [est_rules.py:177-180](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L177-L180) | Valida rango 1..6 o -1 | `ALERTA` · Reporte auditoría | Activa |
| **C (Frontend UI/Implícita)** | Selector de Grilla | `FORMA_LABELS` | [structuralColumns.tsx:52-63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/structuralColumns.tsx#L52-L63) | Opciones 1 a 9 | Silencioso · Restricción de entrada | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:187-195](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L187-L195) | Clamping a mínimo -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La forma morfológica de la junta debe corresponder a un código numérico estándar.
- **Discrepancia entre Capas:**
  - Backend (`VALID_FORMA` en `common.py:15`): Permite solo códigos `1` a `6` y `-1`.
  - Frontend (`FORMA_LABELS`): Permite códigos `1` a `9` y `-1`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Si `raw_forma` no está en `VALID_FORMA`, emite `R210_FORMA` de severidad `ALERTA` con mensaje `Forma de junta no válida. Permitidos: Plano (1) a Irregular (6).`
- **Capa C (Frontend UI):** Permite elegir del 1 al 9. Si el valor es `< -1`, lo ajusta a `-1`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-003`: Correlación entre la Forma y el valor JRC10 (`STRUCT_FORMA_JRC10`).

---

### EST-CAT-003: Clamping y Validación de Rugosidad de Junta (0 a 9 o -1)

**Usado en filas de hoja:** `rugosidad.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView`
- **Columna Principal:** `rugosidad`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Clamping Reactivo

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:175-185](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L175-L185) | Clamping reactivo a [0, 9] o -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La rugosidad se codifica en una escala entera de 0 a 9 (o `-1` para sin dato).
- **Comportamiento Reactivo:** Si el valor ingresado es `< 0` y `!= -1`, se fuerza a `0`; si es `> 9`, se fuerza a `9`; si es NaN, se transforma en `-1`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa C (Frontend UI):** `useStructuralState.ts:175-185` ejecuta `parseInt(value, 10)` y aplica los límites superior e inferior de forma automática sin notificación visual al usuario.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-001`: Escala JRC10 de rugosidad cuantitativa (`R210`).

---

### EST-CAT-004: Catálogo de Resistencia ISRM en Dureza de Pared de Estructura (R223)

**Usado en filas de hoja:** `dureza_pared.DOM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `dureza_pared`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Dominio / Clasificación Geomecánica Oficial

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R223` | [est_rules.py:336-337](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L336-L337) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La dureza de la pared de la junta debe expresarse obligatoriamente en la escala de resistencia a la compresión simple de la ISRM.
- **Valores Permitidos (`VALID_STRENGTHS`):** `{"R0", "R1", "R2", "R3", "R4", "R5", "R6", "-1"}`.
- **Condición de Error:** `raw_dureza is not None and not dureza_can`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Evalúa con `get_canonical_value`. Si el código no coincide con R0-R6, emite `ALERTA` con mensaje `Código de Resistencia ISRM no válido. Permitidos: R0, R1, R2, R3, R4, R5, R6, -1.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CRO-002`: Cruce de dureza de pared con resistencia matriz de corrida (`R214`).

---

### EST-CAT-005: Catálogo Oficial de Minerales de Relleno de Discontinuidad

**Usado en filas de hoja:** `relleno1.DOM.1`, `relleno2.DOM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `relleno1`
- **Columnas Relacionadas:** `relleno2`
- **Tipo de Regla:** Dominio / Pertenencia a Catálogo Mineralógico

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `VALID_RELLENO` | [common.py:12](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/common.py#L12) | Catálogo canónico backend | `ALERTA` · Validación mineralógica | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Los rellenos deben seleccionarse de la lista oficial de abreviaturas mineralógicas reconocidas por el proyecto geológico.
- **Valores Permitidos:** `VALID_RELLENO` incluye minerales comunes (`ca`, `cl`, `gy`, `QZ`, `PY`, etc.) y brechas/fallas (`FBX`, `GOU`, `PAT`, etc.).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Sanitiza y normaliza a mayúsculas/minúsculas canónicas.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-002`: Coherencia entre espesor y relleno limpio/CWF (`R212_RELL`).
- `EST-REL-003`: Tipo de relleno con abertura cero (`R213_RELL`).

---

### EST-CNT-001: Contención Espacial en Corrida LGG / Profundidad Huérfana

**Usado en filas de hoja:** `profundidad.CRU.1`, `taladro.CRU.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `de`, `a` de corridas LGG, `taladro`
- **Tipo de Regla:** Cruce Intermódulo / Integridad Topológica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R201` | [est_rules.py:239-240](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L239-L240) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_PROFUNDIDAD_HUERFANA` | [qaQcRules.ts:413-431](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L413-L431) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Toda estructura debe pertenecer físicamente a una corrida de perforación registrada en el logueo geotécnico general (LGG).
- **Condición de Error:** `matching_run is None` donde una corrida coincide si `(depth >= c.de and depth < c.a) or depth == c.a`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** En `Estructural_SpatialContainmentRule`, busca la corrida contenedora con `find_lgg_run_for_structure`. Si no existe, emite `R201`.
- **Capa B (Frontend QAQC):** `STRUCT_PROFUNDIDAD_HUERFANA` ejecuta un `.some()` sobre el arreglo de corridas en memoria. Si no encuentra tramo contenedor, emite `CRITICA` bloqueando el guardado.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-002`: Validación de profundidad respecto al tramo declarado en la propia fila (`R203`).
- `EST-RNG-003`: Estructura que supera la profundidad máxima del sondaje (`R216`).

---

### EST-CRO-001: Compatibilidad Litológica entre Discontinuidad y Corrida LGG (R215)

**Usado en filas de hoja:** `lito1.CRU.1`, `lito2.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `lito1`
- **Columnas Relacionadas:** `lito1`, `lito2`, `lito3` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Geológica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R215` | [est_rules.py:312-325](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L312-L325) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La litología asignada a una junta debe ser compatible con la unidad litológica mapeada en la corrida contenedora de LGG.
- **Condición de Error:**
  - Formato 2026: `est_l1 not in litos_lgg` (donde `litos_lgg` es el conjunto de `lito1`, `lito2`, `lito3` de la corrida en LGG).
  - Formato Tradicional: `est_l1 != lgg_l1` o desalineación entre litologías secundarias.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` con mensaje `Litología de junta '<lito>' no coincide con las litologías registradas en LGG para la corrida (<litos_lgg>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-007`: Validación de no negatividad de campaña (`R215_CAMP`).

---

### EST-CRO-002: Incompatibilidad Geológica: Dureza de Pared Supera Resistencia de Corrida LGG (R214 Cruce)

**Usado en filas de hoja:** `dureza_pared.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `dureza_pared`
- **Columnas Relacionadas:** `resistencia` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Geomecánica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R214` (L344) | [est_rules.py:342-344](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L342-L344) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

> [!NOTE] Decisiones acopladas
> Esta ficha comparte el código `R214` en backend con la ficha `EST-RNG-006` (espesor de relleno no negativo en [est_rules.py:139](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L139)). En el código actual, ambas se emiten con el mismo identificador. Si se decide modificar el código o severidad en backend, afectará a ambas reglas salvo que se refactorice el motor. (mismo código en backend (R214), condición distinta)

**2. Definición Global y Condiciones**
- **Descripción:** Por principio geomecánico general, la alteración en las paredes de una discontinuidad suele debilitar la roca; por tanto, una pared de junta con resistencia ISRM superior a la resistencia estimada de la roca matriz de la corrida indica una posible inconsistencia.
- **Condición de Error:** `r_levels[dureza_pared] > r_levels[res_matriz]` (escala de 0 para R0 a 6 para R6).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` con mensaje `Incompatibilidad geológica (Dureza de pared de junta supera la resistencia maxima estimada de la corrida).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-006`: Validación de no negatividad de espesor de relleno que comparte el código `R214`.

---

### EST-DUP-001: Detección de Discontinuidad Idéntica Duplicada en Sondaje (R200_DUP)

**Usado en filas de hoja:** `profundidad.UNI.1`, `tipo_estructura.UNI.1`, `alfa.UNI.1`, `beta.UNI.1`, `taladro.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `tipo_estructura`, `alfa`, `beta`, `taladro`
- **Tipo de Regla:** Unicidad / Consistencia Interna

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R200_DUP` | [est_rules.py:116-128](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L116-L128) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Detecta si en un mismo taladro existe un registro duplicado con idéntica cota, tipo de estructura y ángulos espaciales Alfa y Beta.
- **Tupla de Unicidad:** `(round(depth, 3), tipo_est.upper().strip(), round(alfa, 1), round(beta, 1))`
- **Condición de Activación:** `depth > 0 and tipo_est not in (None, "", "-1") and alfa is not None and beta is not None`

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Mantiene un registro de tuplas observadas por taladro. Si encuentra colisión, emite `ADVERTENCIA` indicando la fila previa donde se registró originalmente.
- **Tests que la Cubren:** [backend/tests/test_duplicates_rules.py:103-134](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py#L103-L134) (valida detección de estructuras 100% idénticas y permite intersecciones con ángulos distintos).

**4. Reglas Relacionadas (No Equivalentes)**
- `LGG-DUP-001`: Duplicidad de corridas en LGG (`R100_DUP_CORRIDA`).

---

### EST-JRC-001: Límite Superior de Coeficiente de Rugosidad JRC10 (<= 20)

**Usado en filas de hoja:** `jrc10.LIM.1`, `jrc10.LIM.2`, `jrc10.LIM.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `jrc10`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Geomecánico

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R210` | [est_rules.py:171-172](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L171-L172) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_JRC10_RANGO` | [qaQcRules.ts:496-508](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L496-L508) | MISMA CONDICIÓN (incluye límite inf) | `CRITICA` · Bloquea guardado | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:164-174](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L164-L174) | Clamping silencioso a [0, 20] | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La escala de rugosidad de Barton para perfiles de 10 cm (JRC10) tiene un valor máximo teórico de 20 (juntas extremadamente rugosas y onduladas). Valores mayores carecen de validez física.
- **Condición de Error:** `jrc10 > 20`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `R210` con severidad `ALERTA`.
- **Capa B (Frontend QAQC):** `STRUCT_JRC10_RANGO` valida que `jrc10 >= 0 && jrc10 <= 20` o `-1`. Si excede, bloquea el guardado con `CRITICA`.
- **Capa C (Frontend UI):** Si el usuario ingresa un número mayor a 20, se clampa silenciosamente a 20.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-002`: No negatividad del coeficiente JRC10 (`R211`).
- `EST-JRC-003`: Consistencia geológica entre JRC10 y la Forma de junta (`STRUCT_FORMA_JRC10`).

---

### EST-JRC-002: No Negatividad de Coeficiente de Rugosidad JRC10 (>= 0 o -1) (R211)

**Usado en filas de hoja:** `jrc10.LIM.4`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `jrc10`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R211` | [est_rules.py:173-174](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L173-L174) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El coeficiente JRC10 no puede ser un número negativo (excepto el centinela `-1` que denota Sin Datos).
- **Condición de Error:** `jrc10 is not None and jrc10 < 0` (cuando `jrc10 != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `El valor de JRC10 no puede ser negativo. Datos evaluados -> JRC10: <jrc10>.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-001`: Límite superior máximo `<= 20` (`R210`).

---

### EST-JRC-003: Consistencia Geológica entre Perfil de Forma y Coeficiente JRC10

**Usado en filas de hoja:** `forma.CRU.1`, `jrc10.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView`
- **Columna Principal:** `forma`
- **Columnas Relacionadas:** `jrc10`
- **Tipo de Regla:** Consistencia Geológica / Correlación Empírica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_FORMA_JRC10` | [qaQcRules.ts:575-590](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L575-L590) | Regla atómica en frontend | `ADVERTENCIA` · Permite guardar | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Valida la concordancia entre la macro-forma geométrica de la discontinuidad y el coeficiente de rugosidad de pequeña escala (JRC10) según la tabla empírica de correlación geotécnica.
- **Valores Permitidos (`FORMA_JRC_VALUES`):**
  - Forma 1: `[6]`
  - Forma 2: `[5, 6]`
  - Forma 3: `[4, 5]`
  - Forma 4: `[3, 4]`
  - Forma 5: `[2, 3]`
  - Forma 6: `[2, 7]`
  - Forma 7: `[1, 2]`
  - Forma 8: `[1]`
  - Forma 9: `[1]`
- **Condición de Error:** `forma` y `jrc10` informados donde `!FORMA_JRC_VALUES[String(forma)].includes(jrc10)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa B (Frontend QAQC):** Emite `ADVERTENCIA` indicando: `Inconsistencia Forma vs JRC10 (Forma <forma> con JRC10 <jrc10>). Valores permitidos: <lista>.` No bloquea el guardado.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CAT-002`: Validación del catálogo de Forma (`R210_FORMA`).
- `EST-JRC-001`: Límite numérico general de JRC10 (`R210`).

---

### EST-MAN-001: Obligatoriedad de Parámetros de Discontinuidad en Frontend (14 Campos)

**Usado en filas de hoja:** `profundidad.OBL.1`, `tipo_estructura.OBL.1`, `alfa.OBL.1`, `beta.OBL.1`, `forma.OBL.1`, `rugosidad.OBL.1`, `jrc10.OBL.1`, `abertura.OBL.1`, `weathering.OBL.1`, `espesor.OBL.1`, `relleno1.OBL.1`, `dureza_pared.OBL.1`, `agua.OBL.1`, `geotecnico.OBL.1`, `lito1.OBL.1`, `corrida.OBL.2`, `de.OBL.2`, `a.OBL.2`, `lito2.OBL.1`, `lito3.OBL.1`, `relleno2.OBL.1`, `comentario.OBL.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Grilla `StructuralView`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `tipo_estructura`, `alfa`, `beta`, `forma`, `rugosidad`, `jrc10`, `abertura`, `weathering`, `espesor`, `relleno1`, `dureza_pared`, `agua`, `geotecnico`, `litologia`
- **Tipo de Regla:** Obligatoriedad / Integridad de Interfaz

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend QAQC)** | Motor de Validación | `REQUIRED_FIELDS_BY_SECTION.discontinuities` | [mandatoryRules.ts:95-115](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L95-L115) | Regla atómica completa en UI | `CRITICA` · Bloquea guardado | Activa |
| **B (Frontend QAQC)** | Validador de Bloqueo | `validateStructuralMandatory` | [mandatoryRules.ts:403-418](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L403-L418) | Ejecución de ciclo de obligatoriedad | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Toda discontinuidad geológica registrada debe contar con un conjunto mínimo de 14 atributos físicos descriptivos antes de permitir su persistencia.
- **Condición de Error:** Fila no vacante donde cualquiera de los campos obligatorios es `null`, cadena vacía `""`, o centinela `"-1"` / `-1`.
- **Criterio de Vacío:** El valor numérico `0` es válido (no es vacío; ej. abertura 0mm). El valor `-1` sí cuenta como vacío.
- **Dependencias:** Fila no vacante (`!isVacantRow`). Se ignoran para vacancia: `id`, `de`, `a`, `corrida`, `litologia`, `lito1`, `lito2`, `lito3`, `comentario`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa B (Frontend QAQC):** `validateStructuralMandatory` itera las discontinuidades. Si la fila contiene algún dato, evalúa los 14 campos. Si alguno está vacío o en `-1`, genera una anomalía de severidad `CRITICA` con el mensaje `LG EST (Fila X): El campo '<label>' es obligatorio.` impidiendo el guardado en base de datos.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-MAN-002`: Validación homóloga en backend para celdas vacías (`R200_EMPTY`).
- `EST-MAN-003`: Validación homóloga en backend para celdas con `-1` (`R200_NODATA`).

---

### EST-MAN-002: Detección de Campo Obligatorio Vacío en Backend (R200_EMPTY)

**Usado en filas de hoja:** `corrida.OBL.1`, `profundidad.OBL.2`, `alfa.OBL.2`, `beta.OBL.2`, `dip.OBL.1`, `azimuth.OBL.1`, `forma.OBL.2`, `rugosidad.OBL.2`, `jrc10.OBL.2`, `abertura.OBL.2`, `weathering.OBL.2`, `espesor.OBL.2`, `relleno1.OBL.2`, `dureza_pared.OBL.2`, `agua.OBL.2`, `geotecnico.OBL.2`, `campana.OBL.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Campos en `mandatory_est` según formato
- **Tipo de Regla:** Obligatoriedad / Integridad de Importación

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R200_EMPTY` | [est_rules.py:55-61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L55-L61) | Regla atómica en backend | `VACIO` · Reporte Excel auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Detecta celdas vacías (`None` o cadena vacía) en las columnas obligatorias del logueo estructural durante la importación o auditoría de archivos Excel.
- **Condición de Error:** `val_raw is None or str(val_raw).strip() == ""`
- **Alcance por Formato:**
  - Formato 2026: `profundidad`, `alfa`, `beta`, `forma`, `rugosidad`, `jrc10`, `abertura`, `weathering`, `espesor`, `relleno1`, `dureza_pared`, `agua`, `geotecnico`, `campana`, `corrida`.
  - Formato Tradicional: añade `dip`, `azimuth` y excluye `corrida`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** `Estructural_MandatoryFieldsRule` genera una anomalía con severidad `Severity.VACIO` y mensaje `El campo obligatorio '<key>' se encuentra vacío.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-MAN-001`: Validación en frontend que bloquea el guardado interactivo.
- `EST-MAN-003`: Detección en backend para celdas con el centinela `-1` (`R200_NODATA`).

---

### EST-MAN-003: Detección de Marcador Sin Datos (-1) en Backend (R200_NODATA)

**Usado en filas de hoja:** `profundidad.OBL.3`, `alfa.OBL.3`, `beta.OBL.3`, `forma.OBL.3`, `rugosidad.OBL.3`, `jrc10.OBL.3`, `abertura.OBL.3`, `weathering.OBL.3`, `espesor.OBL.3`, `relleno1.OBL.3`, `dureza_pared.OBL.3`, `agua.OBL.3`, `geotecnico.OBL.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Campos en `mandatory_est`
- **Tipo de Regla:** Integridad / Presencia de Información Real

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R200_NODATA` | [est_rules.py:62-68](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L62-L68) | Regla atómica en backend | `SIN_INFORMACION` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Audita el uso del marcador `-1` (o representaciones equivalentes `-1.0`, `"-1"`) en campos donde se requiere medición geológica explícita.
- **Condición de Error:** `str(val_raw).strip() in ["-1", "-1.0", "-1,0"]` en cualquier columna obligatoria.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite anomalía con severidad `Severity.SIN_INFORMACION` y mensaje `El campo obligatorio '<key>' no contiene información (-1).` Permite diferenciar celdas no llenadas por omisión (`VACIO`) de aquellas con registro explícito de Sin Datos.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-MAN-002`: Detección de celdas completamente en blanco (`R200_EMPTY`).

---

### EST-NUM-001: Validación de Profundidad como Número Real Válido en Frontend

**Usado en filas de hoja:** `profundidad.TIP.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Tipo de Dato / Integridad Numérica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_PROFUNDIDAD_NUMERICA` | [qaQcRules.ts:400-411](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L400-L411) | Regla atómica en frontend | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La cota de ubicación física de una discontinuidad a lo largo del sondaje debe ser un número real convertible.
- **Condición de Error:** Valor no en blanco donde `num(row?.profundidad) === null` (texto alfanumérico, NaN).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa B (Frontend QAQC):** Evalúa la celda de profundidad. Si contiene caracteres inválidos, emite error crítico con mensaje `La profundidad no es un número válido.` bloqueando la persistencia.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-001`: Validación de no negatividad de profundidad (`R212`).

---

### EST-ORI-001: Incompatibilidad de Estructura Orientada en Corrida No Orientada Línea 'N' (R222)

**Usado en filas de hoja:** `beta.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con Corrida LGG
- **Columna Principal:** `beta`
- **Columnas Relacionadas:** `linea_orientacion` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Operacional

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R222` | [est_rules.py:330-331](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L330-L331) | Regla atómica en backend | `ADVERTENCIA` · Reporte auditoría | Dormida (solo Formato 2026) |

**2. Definición Global y Condiciones**
- **Descripción:** Si una corrida de perforación está catalogada con línea de orientación 'N' (no orientada / sin marca física de fondo), no es físicamente posible medir un ángulo Beta válido (`Beta >= 0`).
- **Condición de Error:** `ctx.is_2026 and lgg_ori == "N" and beta is not None and beta >= 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** En `Estructural_CrossCheckWithLGGRule`, detecta la incongruencia y emite `ADVERTENCIA` con mensaje `Registro de estructura orientada (Beta=<beta>°) en corrida con línea de orientación 'N' (no orientada).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `LGG-ORI-001`: Validación de la línea de orientación en LGG.

---

### EST-REL-001: Espesor de Relleno Menor o Igual a Abertura con Excepciones (R211_ESP)

**Usado en filas de hoja:** `espesor.CRU.1`, `abertura.CRU.1`, `tipo_estructura.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `espesor`
- **Columnas Relacionadas:** `abertura`, `tipo_estructura`
- **Tipo de Regla:** Consistencia Física / Cruce Intrafilar

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R211_ESP` | [est_rules.py:183-185](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L183-L185) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_ESPESOR_SUPERA_ABERTURA` | [qaQcRules.ts:510-525](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L510-L525) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** En juntas típicas (diaclasas), el espesor del relleno no puede ser mayor que la separación entre las paredes de la roca (`espesor <= abertura`). Se exceptúan estructuras tectónicas mayores o brechadas: Fallas (`F`), Zonas de Cizalla (`SZ`), Vetas (`VN`), Estratificación (`BED`), `RF` y `F+10`.
- **Condición de Error:** `espesor > abertura` y `tipo_estructura not in {'F', 'RF', 'VN', 'SZ', 'F+10', 'BED'}`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje detallando espesor, abertura y tipo de estructura.
- **Capa B (Frontend QAQC):** `STRUCT_ESPESOR_SUPERA_ABERTURA` evalúa las mismas excepciones (`STRUCT_EXCEPTIONS`) y bloquea guardado con `CRITICA`.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-002`: Espesor con tipo de relleno limpio (`R212_RELL`).
- `EST-REL-003`: Tipo de relleno con abertura cero (`R213_RELL`).

---

### EST-REL-002: Alerta de Espesor Declarado con Tipo de Relleno Limpio o CWF (R212_RELL)

**Usado en filas de hoja:** `espesor.CRU.2`, `relleno1.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `relleno1`
- **Columnas Relacionadas:** `espesor`
- **Tipo de Regla:** Consistencia Geológica / Cruce Intrafilar

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R212_RELL` | [est_rules.py:187-188](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L187-L188) | MISMA CONDICIÓN | `ADVERTENCIA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_ESPESOR_RELLENO_LIMPIO` | [qaQcRules.ts:527-541](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L527-L541) | MISMA CONDICIÓN | `ADVERTENCIA` · Notifica en interfaz | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Si se reporta un espesor de relleno medible (`espesor > 0`), no tiene sentido geológico clasificar el tipo de relleno como limpio (`LIM`), sin relleno o completamente meteorizado sin matriz (`CWF`).
- **Condición de Error:** `espesor > 0 and (not relleno1 or relleno1 in ['-1', 'cwf', 'lim', 'limpio'])`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` indicando la incoherencia física.
- **Capa B (Frontend QAQC):** `STRUCT_ESPESOR_RELLENO_LIMPIO` alerta al geólogo en la grilla sin bloquear el guardado.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-004`: Tipo de relleno reportado pero espesor en cero (`STRUCT_RELLENO_SIN_ESPESOR`).

---

### EST-REL-003: Alerta de Tipo de Relleno Definido con Abertura Cero (R213_RELL)

**Usado en filas de hoja:** `relleno1.CRU.2`, `abertura.CRU.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView` y Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `relleno1`
- **Columnas Relacionadas:** `abertura`
- **Tipo de Regla:** Consistencia Física / Cruce Intrafilar

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R213_RELL` | [est_rules.py:189-190](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L189-L190) | MISMA CONDICIÓN | `ADVERTENCIA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_RELLENO_SIN_ABERTURA` | [qaQcRules.ts:543-557](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L543-L557) | MISMA CONDICIÓN | `ADVERTENCIA` · Notifica en interfaz | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Si la junta está físicamente cerrada (abertura de 0 mm), resulta contradictorio declarar un material mineral de relleno sustancial.
- **Condición de Error:** `relleno1 and relleno1 not in ['-1', 'cwf', 'lim'] and abertura <= 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ADVERTENCIA` en reporte de auditoría.
- **Capa B (Frontend QAQC):** `STRUCT_RELLENO_SIN_ABERTURA` muestra alerta informativa sin impedir la persistencia.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-004`: Tipo de relleno con espesor cero (`STRUCT_RELLENO_SIN_ESPESOR`).

---

### EST-REL-004: Alerta de Tipo de Relleno Definido con Espesor Cero

**Usado en filas de hoja:** `relleno1.CRU.3`, `espesor.CRU.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Vista `StructuralView`
- **Columna Principal:** `relleno1`
- **Columnas Relacionadas:** `espesor`
- **Tipo de Regla:** Consistencia Física / Cruce Intrafilar

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_RELLENO_SIN_ESPESOR` | [qaQcRules.ts:559-573](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L559-L573) | Regla atómica en frontend | `ADVERTENCIA` · Notifica en interfaz | **Solo Frontend (falta regla en Backend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Si se describe un tipo de relleno mineral en la discontinuidad, se espera que posea un espesor medible (`espesor > 0 mm`), salvo pátinas o tinciones milimétricas.
- **Condición de Error:** `relleno1 and relleno1 not in ['-1', 'cwf', 'lim'] and espesor === 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa B (Frontend QAQC):** Emite `ADVERTENCIA` con mensaje `Se definió tipo de relleno pero el espesor es 0 mm.`
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-REL-003`: Tipo de relleno con abertura cero (`STRUCT_RELLENO_SIN_ABERTURA`).

---

### EST-RNG-001: No Negatividad de Profundidad de Estructura en Backend (R212)

**Usado en filas de hoja:** `profundidad.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R212` | [est_rules.py:132-133](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L132-L133) | Regla atómica en backend | `ALERTA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** La cota de medición de una discontinuidad no puede ser un valor negativo a lo largo del sondaje.
- **Condición de Error:** `depth is not None and depth < -0.0001` (tolera flotantes negativos insignificantes).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** En `Estructural_GeometryAndAnglesRule`, emite anomalía de severidad `ALERTA` con mensaje `Profundidad (<depth>m) no puede ser negativa.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-003`: Límite superior de profundidad respecto al fondo del taladro (`R216`).

---

### EST-RNG-002: Profundidad de Estructura Dentro del Intervalo de Corrida Declarado [de, a]

**Usado en filas de hoja:** `profundidad.CRU.2`, `de.CRU.2`, `a.CRU.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Consistencia Interna de Fila
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `de`, `a`
- **Tipo de Regla:** Consistencia Local / Rango Acotado

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R203` | [est_rules.py:248-249](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L248-L249) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_PROFUNDIDAD_FUERA_INTERVALO` | [qaQcRules.ts:452-466](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L452-L466) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La cota de la estructura debe ubicarse obligatoriamente dentro del tramo de corrida especificado en la propia fila (`de <= profundidad <= a`).
- **Condición de Error:** `depth < est_de or depth > est_a` (con cotas numéricas informadas).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Detecta desalineación interna en la fila con mensaje `La profundidad se encuentra fuera del tramo de corrida especificado.`
- **Capa B (Frontend QAQC):** Emite error crítico bloqueando el guardado si la profundidad no está contenida en el intervalo de la fila.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CNT-001`: Valida contención contra las corridas reales de LGG (`R201`).

---

### EST-RNG-003: Profundidad de Estructura no Puede Superar la Cota Máxima de Sondaje LGG (R216)

**Usado en filas de hoja:** `profundidad.CRU.3`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Cota máxima LGG
- **Tipo de Regla:** Límite Máximo / Consistencia con Taladro

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R216` | [est_rules.py:234-235](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L234-L235) | Regla atómica en backend | `ALERTA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** Ninguna estructura geológica puede registrarse a una profundidad que sobrepase el fin del taladro registrado en LGG.
- **Condición de Error:** `lgg_max_for_t > 0 and depth > lgg_max_for_t`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Compara `depth` contra `ctx.max_lgg_by_taladro`. Si excede el fondo, emite `ALERTA`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:89](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L89) (`assert "R216" in codes`).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-004`: Validación análoga sobre la cota final de tramo 'a' (`R216_A`).

---

### EST-RNG-004: Cota Final de Corrida Declarada 'a' no Puede Superar la Cota Máxima de LGG (R216_A)

**Usado en filas de hoja:** `a.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `a`
- **Columnas Relacionadas:** Cota máxima LGG
- **Tipo de Regla:** Límite Máximo / Consistencia con Taladro

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R216_A` | [est_rules.py:230-231](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L230-L231) | Regla atómica en backend | `ALERTA` · Reporte auditoría | **Solo Backend (falta regla QAQC en Frontend)** |

**2. Definición Global y Condiciones**
- **Descripción:** El límite final del tramo de corrida asociado a una estructura no puede exceder el fin del taladro registrado en LGG.
- **Condición de Error:** `est_end = est_a if est_a is not None else depth; est_end > lgg_max_for_t`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Evalúa la cota `a` declarada en estructural. Si supera `max_lgg_by_taladro`, emite `R216_A`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-003`: Validación sobre la cota puntual `profundidad` (`R216`).

---

### EST-RNG-005: No Negatividad de Abertura de Junta (R213)

**Usado en filas de hoja:** `abertura.LIM.1`, `abertura.LIM.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` y Vista `StructuralView`
- **Columna Principal:** `abertura`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R213` | [est_rules.py:135-136](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L135-L136) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:187-195](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L187-L195) | Clamping a mínimo -1 | Silencioso · Autocorrección | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La abertura entre paredes de una discontinuidad no puede ser negativa. El valor `0.0 mm` es físicamente válido para juntas selladas o cerradas.
- **Condición de Error:** `abertura is not None and abertura < -0.0001` (cuando `abertura != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `La abertura (<abertura>mm) no puede ser negativa.`
- **Capa C (Frontend UI):** Si el valor ingresado es `< -1`, lo clampa automáticamente a `-1`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-RNG-006`: No negatividad del espesor de relleno (`R214`).
- `EST-REL-001`: Relación entre espesor y abertura (`R211_ESP`).

---

### EST-RNG-006: No Negatividad de Espesor de Relleno (R214 Geometría)

**Usado en filas de hoja:** `espesor.LIM.1`, `espesor.LIM.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL` y Vista `StructuralView`
- **Columna Principal:** `espesor`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R214` (L138) | [est_rules.py:138-139](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L138-L139) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |
| **C (Frontend UI/Implícita)** | Hook de Estado | Clamping en `handleCellChange` | [useStructuralState.ts:187-195](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L187-L195) | Clamping a mínimo -1 | Silencioso · Autocorrección | Activa |

> [!NOTE] Decisiones acopladas
> Esta ficha comparte el código `R214` en backend con la ficha `EST-CRO-002` (incompatibilidad de dureza de pared vs resistencia LGG en [est_rules.py:344](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L344)). En el código actual, ambas se emiten con el mismo identificador. Si se decide modificar el código o severidad en backend, afectará a ambas reglas salvo que se refactorice el motor. (mismo código en backend (R214), condición distinta)

**2. Definición Global y Condiciones**
- **Descripción:** La potencia o espesor del relleno mineralógico dentro de la junta debe ser mayor o igual a cero milímetros.
- **Condición de Error:** `espesor is not None and espesor < -0.0001` (cuando `espesor != -1`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `El espesor de relleno (<espesor>mm) no puede ser negativo.`
- **Capa C (Frontend UI):** Si el valor es menor a `-1`, se clampa a `-1`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CRO-002`: Validación de dureza de pared vs resistencia de corrida que comparte el código `R214`.

---

### EST-RNG-007: No Negatividad del Año de Campaña (R215_CAMP)

**Usado en filas de hoja:** `campana.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Hoja Excel `ESTRUCTURAL`
- **Columna Principal:** `campana`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Integridad de Metadatos

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R215_CAMP` | [est_rules.py:141-143](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L141-L143) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El año de campaña de perforación asociado a la estructura debe ser un número entero positivo (ej. 2022, 2023).
- **Condición de Error:** `camp_num is not None and camp_num < -0.0001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `El año de campaña (<camp_num>) no puede ser negativo.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `COL-MAN-001`: Obligatoriedad del año de campaña en cabecera Collar.

---

### EST-RUN-001: Coincidencia Exacta de Límites de Corrida Asociada con LGG

**Usado en filas de hoja:** `corrida.CRU.1`, `de.CRU.1`, `a.CRU.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Cruce con LGG
- **Columna Principal:** `de`
- **Columnas Relacionadas:** `a`, `corrida`, `taladro`
- **Tipo de Regla:** Cruce Intermódulo / Coherencia de Intervalos

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R202` | [est_rules.py:244-247](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L244-L247) | MISMA CONDICIÓN | `ALERTA` · Reporte auditoría | Activa |
| **B (Frontend QAQC)** | Motor QAQC | `STRUCT_CORRIDA_NO_COINCIDE` | [qaQcRules.ts:433-450](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L433-L450) | MISMA CONDICIÓN | `CRITICA` · Bloquea guardado | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Las cotas `de` y `a` asignadas a una estructura deben corresponder exactamente con los límites reales de una corrida existente en LGG.
- **Condición de Error:** No existe corrida `c` en LGG tal que `abs(c.de - est_de) < 0.001` y `abs(c.a - est_a) < 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** `has_exact_lgg_run` verifica existencia del tramo en el taladro con tolerancia de 0.001m.
- **Capa B (Frontend QAQC):** `STRUCT_CORRIDA_NO_COINCIDE` evalúa el tramo con tolerancia flotante. Si no hay correspondencia exacta, emite `CRITICA`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:73-90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L73-L90).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-CNT-001`: Contención puntual de la profundidad (`R201`).

---

### EST-TRN-001: Autocompletado Reactivo de Corrida, Cotas y Litología al Ingresar Profundidad

**Usado en filas de hoja:** `profundidad.TRN.1`, `corrida.TRN.1`, `de.TRN.1`, `a.TRN.1`, `lito1.TRN.1`, `dureza_pared.TRN.1`, `corrida.TIP.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Grilla `StructuralView`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** `corrida`, `de`, `a`, `lito1`, `dureza_pared`
- **Tipo de Regla:** Transformación / Mecanismo Implícito UI

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI/Implícita)** | Hook de Estado | `handleCellChange: profundidad` | [useStructuralState.ts:98-128](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L98-L128) | Autocompletado reactivo de fila | Silencioso · Autocompletado reactivo en UI | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Al ingresar o modificar la cota de profundidad de una estructura en la grilla web, el sistema busca automáticamente la corrida de LGG que contiene dicha profundidad (`depth >= c.de && depth < c.a || depth === c.a`). Si la encuentra, autocompleta de inmediato:
  - `de` y `a` de la corrida
  - `corrida` (número correlativo)
  - `litologia` y `lito1` (tomados de la corrida)
  - `dureza_pared` (normalizada a partir de la resistencia de la corrida)
- Si no hay match, asigna valores predeterminados seguros (`de: 0.0`, `a: 0.0`, `corrida: 0`, `litologia: ''`, `dureza_pared: '-1'`).

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa C (Frontend UI):** Se ejecuta reactivamente en cada cambio de celda en la grilla de discontinuidades, ahorrando tiempo de digitación al logueador.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-TRN-002`: Inicialización de nueva fila y clonación de estructuras.

---

### EST-TRN-002: Inicialización Reactiva de Nueva Fila y Clonación

**Usado en filas de hoja:** `profundidad.TRN.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Logueo Estructural (LG EST) / Grilla `StructuralView`
- **Columna Principal:** `profundidad`
- **Columnas Relacionadas:** Todos los parámetros de discontinuidad
- **Tipo de Regla:** Transformación / Ciclo de Vida de Grilla UI

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI/Implícita)** | Hook de Estado | `addDiscontinuidadRow` / `insertDiscontinuidadRow` | [useStructuralState.ts:205-247](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts#L205-L247) | Inicialización con placeholders -1 | Silencioso · Gestión de estado UI | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Al agregar una nueva fila en la grilla de estructuras, el sistema inicializa todos los campos cualitativos y cuantitativos con el centinela `"-1"` o `-1` (Sin Datos), toma la profundidad de la última fila ingresada y busca reactivamente la corrida asociada.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa C (Frontend UI):** Configura `newRow` asegurando que la fila no quede en blanco sino explícitamente marcada como vacante hasta que el usuario digite los atributos geológicos.
- **Tests que la Cubren:** [tests/test_formal_qa_matrix.mjs:63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L63).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-TRN-001`: Autocompletado de corrida al escribir profundidad.

---

### GEN-BD-003: Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoEstructural`)

**Usado en filas de hoja:** `de.OBL.1`, `de.TIP.1`, `a.OBL.1`, `a.TIP.1`, `profundidad.TIP.1`, `alfa.TIP.1`, `beta.TIP.1`, `dip.OBL.2`, `dip.TIP.1`, `azimuth.OBL.2`, `azimuth.TIP.1`, `tipo_estructura.OBL.2`, `tipo_estructura.TIP.1`, `forma.TIP.1`, `rugosidad.TIP.1`, `jrc10.TIP.1`, `abertura.TIP.1`, `weathering.TIP.1`, `espesor.TIP.1`, `relleno1.TIP.1`, `relleno2.OBL.2`, `relleno2.TIP.1`, `lito1.OBL.2`, `lito1.TIP.1`, `lito2.OBL.2`, `lito2.TIP.1`, `lito3.OBL.2`, `lito3.TIP.1`, `dureza_pared.TIP.1`, `agua.TIP.1`, `geotecnico.TIP.1`, `comentario.OBL.2`, `comentario.TIP.1`, `campana.OBL.1`, `campana.TIP.1`, `taladro.OBL.1`, `taladro.TIP.1`

**Estado:** derivada del diccionario de columnas y esquema físico en [models.py:153-183](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L153-L183).

| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Base de Datos (SQL Server) | `dbo.LogueoEstructural` | [models.py:153-183](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L153-L183) | Esquema físico y restricciones relacionales | Bloqueante · Rollback SQL | Activa |

*Tabla de Definición de Columnas Físicas en BD:*
| Columna en Logueo | Columna en BD | Tipo y Tamaño SQL | Nulable | Línea en models.py |
| :--- | :--- | :--- | :--- | :--- |
| `taladro` | `SondajeID` | Entero FK `INT` | No | 157 |
| `de` | `IntervaloDe` | Decimal `NUMERIC(10,2)` | No | 158 |
| `a` | `IntervaloA` | Decimal `NUMERIC(10,2)` | No | 159 |
| `profundidad` | `Profundidad` | Decimal `NUMERIC(10,2)` | Sí | 160 |
| `lito1` | `Litologia1ID` | Entero FK `INT` | Sí | 161 |
| `lito2` | `Litologia2ID` | Entero FK `INT` | Sí | 162 |
| `lito3` | `Litologia3ID` | Entero FK `INT` | Sí | 163 |
| `tipo_estructura` | `TipoEstructuraID` | Entero FK `INT` | Sí | 164 |
| `alfa` | `Alpha` | Decimal `NUMERIC(6,2)` | Sí | 165 |
| `beta` | `Beta` | Decimal `NUMERIC(6,2)` | Sí | 166 |
| `dip` | `Dip` | Decimal `NUMERIC(6,2)` | Sí | 167 |
| `azimuth` | `Azimuth` | Decimal `NUMERIC(6,2)` | Sí | 168 |
| `forma` | `Forma` | Texto `VARCHAR(50)` | Sí | 169 |
| `rugosidad` | `Rugosidad` | Texto `VARCHAR(50)` | Sí | 170 |
| `jrc10` | `JRC10` | Decimal `NUMERIC(5,2)` | Sí | 171 |
| `abertura` | `Abertura` | Decimal `NUMERIC(10,2)` | Sí | 172 |
| `weathering` | `GradoIntemperismo` | Texto `VARCHAR(50)` | Sí | 173 |
| `espesor` | `EspesorRelleno` | Decimal `NUMERIC(10,2)` | Sí | 174 |
| `relleno1` | `TipoRelleno1` | Texto `VARCHAR(100)` | Sí | 175 |
| `relleno2` | `TipoRelleno2` | Texto `VARCHAR(100)` | Sí | 176 |
| `dureza_pared` | `DurezaParedEstructura` | Texto `VARCHAR(100)` | Sí | 177 |
| `agua` | `PresenciaAgua` | Texto `VARCHAR(50)` | Sí | 178 |
| `geotecnico` | `GeotecnicoID` | Entero FK `INT` | Sí | 179 |
| `comentario` | `IntervaloComentario` | Texto `VARCHAR(MAX)` | Sí | 180 |
| `campana` | `CampañaID` | Entero FK `INT` | No | 181 |
| `fecha_registro` | `FechaRegistro` | `DATETIME` | No | 182 |

**Hechos Verificados:**
- En la base de datos SQL Server, solo `SondajeID`, `IntervaloDe`, `IntervaloA`, `CampañaID` y `FechaRegistro` son `NOT NULL`.
- Los campos geológicos esenciales (`Profundidad`, `Alpha`, `Beta`, etc.) son nulables a nivel físico de base de datos; su obligatoriedad es controlada por el motor de reglas QAQC del frontend y las validaciones de backend antes de emitir los comandos SQL de inserción.

---

## APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO

### B.1 Códigos del Motor Geomecánico Backend (`est_rules.py`)

| Código Backend | Clase Evaluadora | Condición Geomecánica | Severidad | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- | :--- |
| `R200_EMPTY` | `Estructural_MandatoryFieldsRule` | Campo obligatorio de estructura vacío en Excel | `Severity.VACIO` | `EST-MAN-002` |
| `R200_NODATA` | `Estructural_MandatoryFieldsRule` | Campo obligatorio con centinela `-1` en Excel | `Severity.SIN_INFORMACION` | `EST-MAN-003` |
| `R200_DUP` | `Estructural_GeometryAndAnglesRule` | Discontinuidad idéntica duplicada en el taladro | `Severity.ADVERTENCIA` | `EST-DUP-001` |
| `R212` | `Estructural_GeometryAndAnglesRule` | Profundidad de estructura negativa (`depth < 0`) | `Severity.ALERTA` | `EST-RNG-001` |
| `R213` | `Estructural_GeometryAndAnglesRule` | Abertura de junta negativa (`abertura < 0`) | `Severity.ALERTA` | `EST-RNG-005` |
| `R214` (Geometría) | `Estructural_GeometryAndAnglesRule` | Espesor de relleno negativo (`espesor < 0`) | `Severity.ALERTA` | `EST-RNG-006` |
| `R215_CAMP` | `Estructural_GeometryAndAnglesRule` | Año de campaña negativo (`campana < 0`) | `Severity.ALERTA` | `EST-RNG-007` |
| `R208` | `Estructural_GeometryAndAnglesRule` | Ángulo Dip fuera de rango [0°, 90°] (Tradicional) | `Severity.ALERTA` | `EST-ANG-005` |
| `R209` | `Estructural_GeometryAndAnglesRule` | Ángulo Azimut fuera de rango [0°, 360°] (Tradicional) | `Severity.ALERTA` | `EST-ANG-006` |
| `R204` | `Estructural_GeometryAndAnglesRule` | Ángulo Alfa fuera de rango [0°, 90°] | `Severity.ALERTA` | `EST-ANG-001` |
| `R205` | `Estructural_GeometryAndAnglesRule` | Ángulo Alfa no es número entero | `Severity.ADVERTENCIA` | `EST-ANG-002` |
| `R206` | `Estructural_GeometryAndAnglesRule` | Ángulo Beta fuera de rango [0°, 360°] | `Severity.ALERTA` | `EST-ANG-003` |
| `R207` | `Estructural_GeometryAndAnglesRule` | Ángulo Beta no es número entero | `Severity.ADVERTENCIA` | `EST-ANG-004` |
| `R210` | `Estructural_GeometryAndAnglesRule` | Coeficiente JRC10 > 20 | `Severity.ALERTA` | `EST-JRC-001` |
| `R211` | `Estructural_GeometryAndAnglesRule` | Coeficiente JRC10 < 0 | `Severity.ALERTA` | `EST-JRC-002` |
| `R210_FORMA` | `Estructural_GeometryAndAnglesRule` | Forma de junta fuera de catálogo [1..6] | `Severity.ALERTA` | `EST-CAT-002` |
| `R211_ESP` | `Estructural_GeometryAndAnglesRule` | Espesor > Abertura (excepto F, RF, VN, SZ, F+10, BED) | `Severity.ALERTA` | `EST-REL-001` |
| `R212_RELL` | `Estructural_GeometryAndAnglesRule` | Espesor declarado pero tipo sin definir o CWF | `Severity.ADVERTENCIA` | `EST-REL-002` |
| `R213_RELL` | `Estructural_GeometryAndAnglesRule` | Tipo de relleno definido con abertura 0mm | `Severity.ADVERTENCIA` | `EST-REL-003` |
| `R216_A` | `Estructural_SpatialContainmentRule` | Cota final 'a' excede profundidad máxima LGG | `Severity.ALERTA` | `EST-RNG-004` |
| `R216` | `Estructural_SpatialContainmentRule` | Profundidad de junta excede máxima de LGG | `Severity.ALERTA` | `EST-RNG-003` |
| `R201` | `Estructural_SpatialContainmentRule` | Profundidad huérfana (sin corrida en LGG) | `Severity.ALERTA` | `EST-CNT-001` |
| `R202` | `Estructural_SpatialContainmentRule` | Corrida asociada (de/a) no coincide con LGG | `Severity.ALERTA` | `EST-RUN-001` |
| `R203` | `Estructural_SpatialContainmentRule` | Profundidad fuera del tramo de corrida [de, a] | `Severity.ALERTA` | `EST-RNG-002` |
| `R218` | `Estructural_CrossCheckWithLGGRule` | Longitud de corrida perforada debe ser > 0 | `Severity.ALERTA` | `EST-AVN-001` |
| `R219` | `Estructural_CrossCheckWithLGGRule` | Longitud de corrida perforada excede 1.6m | `Severity.ALERTA` | `EST-AVN-002` |
| `R220` | `Estructural_CrossCheckWithLGGRule` | Discrepancia en longitud de avance vs LGG | `Severity.ALERTA` | `EST-AVN-003` |
| `R215` | `Estructural_CrossCheckWithLGGRule` | Litología de junta no coincide con corrida LGG | `Severity.ADVERTENCIA` | `EST-CRO-001` |
| `R222` | `Estructural_CrossCheckWithLGGRule` | Estructura orientada en corrida con línea 'N' | `Severity.ADVERTENCIA` | `EST-ORI-001` |
| `R223` | `Estructural_CrossCheckWithLGGRule` | Código de resistencia ISRM inválido | `Severity.ALERTA` | `EST-CAT-004` |
| `R214` (Cruce) | `Estructural_CrossCheckWithLGGRule` | Dureza pared supera resistencia corrida LGG | `Severity.ADVERTENCIA` | `EST-CRO-002` |

### B.2 Reglas QAQC y Obligatoriedad del Frontend (`qaQcRules.ts` y `mandatoryRules.ts`)

| Regla Frontend | Archivo y Línea | Parámetro Evaluado | Severidad | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- | :--- |
| `REQUIRED_FIELDS_BY_SECTION` | `mandatoryRules.ts:95-115` | 14 campos obligatorios de discontinuidad | `CRITICA` | `EST-MAN-001` |
| `STRUCT_PROFUNDIDAD_NUMERICA` | `qaQcRules.ts:400-411` | Profundidad numérica convertible | `CRITICA` | `EST-NUM-001` |
| `STRUCT_PROFUNDIDAD_HUERFANA` | `qaQcRules.ts:413-431` | Profundidad contenida en corrida LGG | `CRITICA` | `EST-CNT-001` |
| `STRUCT_CORRIDA_NO_COINCIDE` | `qaQcRules.ts:433-450` | Límites [de, a] coinciden con corrida LGG | `CRITICA` | `EST-RUN-001` |
| `STRUCT_PROFUNDIDAD_FUERA_INTERVALO` | `qaQcRules.ts:452-466` | Profundidad dentro de corrida [de, a] | `CRITICA` | `EST-RNG-002` |
| `STRUCT_ALFA_RANGO` | `qaQcRules.ts:468-480` | Ángulo Alfa entre 0° y 90° o -1 | `CRITICA` | `EST-ANG-001` |
| `STRUCT_BETA_RANGO` | `qaQcRules.ts:482-494` | Ángulo Beta entre 0° y 360° o -1 | `CRITICA` | `EST-ANG-003` |
| `STRUCT_JRC10_RANGO` | `qaQcRules.ts:496-508` | JRC10 entre 0 y 20 o -1 | `CRITICA` | `EST-JRC-001` |
| `STRUCT_ESPESOR_SUPERA_ABERTURA` | `qaQcRules.ts:510-525` | Espesor <= abertura con excepciones | `CRITICA` | `EST-REL-001` |
| `STRUCT_ESPESOR_RELLENO_LIMPIO` | `qaQcRules.ts:527-541` | Espesor > 0 con relleno limpio/CWF | `ADVERTENCIA` | `EST-REL-002` |
| `STRUCT_RELLENO_SIN_ABERTURA` | `qaQcRules.ts:543-557` | Relleno definido con abertura 0mm | `ADVERTENCIA` | `EST-REL-003` |
| `STRUCT_RELLENO_SIN_ESPESOR` | `qaQcRules.ts:559-573` | Relleno definido con espesor 0mm | `ADVERTENCIA` | `EST-REL-004` |
| `STRUCT_FORMA_JRC10` | `qaQcRules.ts:575-590` | Consistencia Forma vs JRC10 | `ADVERTENCIA` | `EST-JRC-003` |

### B.3 Mecanismos Reactivos y Comportamientos UI (Capa C / `useStructuralState.ts`)

| Mecanismo Reactivo | Archivo y Línea | Efecto en la Interfaz | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- |
| Autocompletado de corrida | `useStructuralState.ts:98-128` | Match de profundidad -> autocompleta de, a, corrida, litología y dureza | `EST-TRN-001` |
| Clamping de ángulo Alfa | `useStructuralState.ts:132-147` | Limita silenciosamente entrada a [0, 90] o -1 | `EST-ANG-001` |
| Clamping de ángulo Beta | `useStructuralState.ts:148-163` | Limita silenciosamente entrada a [0, 360] o -1 | `EST-ANG-003` |
| Clamping de JRC10 | `useStructuralState.ts:164-174` | Limita silenciosamente entrada a entero [0, 20] o -1 | `EST-JRC-001` |
| Clamping de Rugosidad | `useStructuralState.ts:175-185` | Limita silenciosamente entrada a entero [0, 9] o -1 | `EST-CAT-003` |
| Clamping numéricos generales | `useStructuralState.ts:187-195` | Limita abertura, espesor y forma a mínimo -1 | `EST-RNG-005` / `EST-RNG-006` / `EST-CAT-002` |
| Inicialización de nueva fila | `useStructuralState.ts:205-247` | Crea fila con placeholders -1 y cota de última corrida | `EST-TRN-002` |

### B.4 Esquema Físico de Base de Datos (`dbo.LogueoEstructural`)

| Entidad en BD | Archivo y Línea | Restricciones de Integridad | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- |
| `dbo.LogueoEstructural` | `models.py:153-183` | Tipos físicos, llaves foráneas (Sondaje, Litologías, TipoEstructura, Campaña) y nulabilidad | `GEN-BD-003` |

### B.5 Resumen Cuantitativo de Cobertura

- **Códigos de motor backend en `est_rules.py`:** 31 reglas evaluadas / 31 cubiertas con ficha (100% cobertura).
- **Reglas QAQC de frontend en `qaQcRules.ts` y `mandatoryRules.ts`:** 13 reglas / 13 cubiertas con ficha (100% cobertura).
- **Mecanismos reactivos en `useStructuralState.ts`:** 7 comportamientos documentados con ficha.
- **Restricciones de base de datos:** Tabla completa `dbo.LogueoEstructural` documentada en `GEN-BD-003`.
- **Total de fichas atómicas creadas en Apéndice A:** 41 fichas (cero huérfanas de capa, cero duplicaciones indebidas).
