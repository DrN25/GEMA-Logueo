# MÓDULO 2: LOGUEO GEOTÉCNICO GENERAL (LGG) — HOJAS POR COLUMNA

> **Documento:** `02_LOGUEO_GENERAL_LGG.md`
> **Versión:** 2.5 (enriquecido con mecanismos, condiciones de activación, estados del sistema y nuevas reglas)
> **Ámbito:** Tabla `dbo.LogueoGeotecnicoGeneral`, motor geomecánico (`lgg_rules.py`, `heavy_rules.py`), validador Excel (`validator.py`), componentes y grilla reactiva (`lggColumns.tsx`, `useLggState.ts`, `BaseEditableGrid.tsx`) y reglas QAQC (`qaQcRules.ts`, `mandatoryRules.ts`).
> **Base de este documento:** Catálogo reorganizado campo por campo para evaluación geotécnica. Cada fila declara explícitamente su mecanismo real, cuándo aplica y su estado en el sistema (incluyendo reglas dormidas o exclusivas de backend).

---

## 1. CÓMO USAR ESTE DOCUMENTO

- **Una hoja por columna:** Reúne de forma exhaustiva todo lo que ocurre con esa variable: obligatoriedad, tipos de datos, límites físicos, unicidad, cruces y transformaciones.
- **Columnas de evaluación:**
  - **Dónde opera:** Mecanismo o componente real (`Revisión Excel (Backend)`, `Motor QAQC (Frontend)`, `Base de Datos (SQL Server)`, `Grilla UI (Capa C / Implícita)`, `Auditoría Pesada (Backend)`).
  - **Cuándo aplica:** Condición de activación del error (ej. `Siempre`, `Solo si Formato 2026`, `Solo si perf > 0.1 y frac_nat == 0`, `Al insertar fila`).
  - **Estado en sistema:** Informa si la regla está `Activa`, `Solo Backend (falta en Frontend)`, `Dormida (solo Formato 2026)` o en `Auditoría pesada`.
  - **Decisión:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, especifica el motivo en **Comentario**.
- **Tabla "Considerar nuevas reglas":** Ubicada al pie de cada hoja. Permite registrar reglas tentativas, marcando en **Aprobación** la opción `[ ] Falta enunciar bien` para ideas que requieren afinamiento geomecánico antes de su aprobación o descarte.
- **Fichas del Apéndice A:** Detalle técnico completo (código literal, fórmulas geomecánicas y tests).

### Leyenda de Componentes y Mecanismos

| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |
| :--- | :--- | :--- |
| **Revisión Excel (Backend)** | `validator.py` / `lgg_rules.py` | Se ejecuta al importar o procesar archivos Excel. Emite reporte de auditoría (`CRITICA` / `ALERTA`). |
| **Motor QAQC (Frontend)** | `qaQcRules.ts` / `mandatoryRules.ts` | Se ejecuta en memoria en la interfaz web antes de guardar. `CRITICA` bloquea el guardado; `ADVERTENCIA` notifica pero permite guardar. |
| **Base de Datos (SQL Server)** | `models.py` / Tablas dbo | Restricciones de integridad física (tipos, longitudes, `NOT NULL`, llaves foráneas). Si se violan, SQL Server hace rollback. |
| **Grilla UI (Capa C / Implícita)** | `lggColumns.tsx` / `useLggState.ts` | Comportamientos reactivos de la interfaz: clamping de valores inválidos, autocalculado de columnas y selectores de catálogo. |
| **Auditoría Pesada (Backend)** | `heavy_rules.py` | Pipeline de análisis de contexto multi-corrida (zonas trituradas continuas, caídas abruptas de competencia). No se corre al guardar en UI. |

**Criterio de vacío en el frontend (`mandatoryRules.ts`):** En las corridas de logueo geotécnico general, `isBlank` evalúa que el valor numérico `0` **es válido** (no cuenta como vacío). El valor `-1` (número o string `"-1"`, placeholder de Sin Datos) **sí cuenta como vacío**. Si una fila tiene todos sus campos geomecánicos en `-1`, `isVacantRow` la clasifica como vacante y no emite errores.

### Rutas de los archivos citados

| Nombre corto | Ruta en el repositorio |
| :--- | :--- |
| `mandatoryRules.ts` | `frontend/src/utils/mandatoryRules.ts` |
| `qaQcRules.ts` | `frontend/src/utils/qaQcRules.ts` |
| `lggColumns.tsx` | `frontend/src/features/lgg/lggColumns.tsx` |
| `useLggState.ts` | `frontend/src/features/lgg/useLggState.ts` |
| `BaseEditableGrid.tsx` | `frontend/src/components/common/BaseEditableGrid.tsx` |
| `models.py` | `backend/app/models.py` |
| `lgg_rules.py` | `backend/app/core/engine/rules/lgg_rules.py` |
| `heavy_rules.py` | `backend/app/core/engine/rules/heavy_rules.py` |
| `validator.py` | `backend/app/validator.py` |
| `eoh_rules.py` | `backend/app/core/engine/rules/eoh_rules.py` |

---

## 2. AVANCE DE REVISIÓN

| Columna | Filas a decidir | Decididas | Pendientes | Por verificar | Estado |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `corrida` | 6 | 0 | 6 | 1 | Por verificar |
| `de` | 10 | 0 | 10 | 1 | Por verificar |
| `a` | 9 | 0 | 9 | 1 | Por verificar |
| `rec_m` | 9 | 0 | 9 | 1 | Por verificar |
| `rqd_m` | 9 | 0 | 9 | 1 | Por verificar |
| `lrf_m` | 7 | 0 | 7 | 1 | Por verificar |
| `small_frag_m` | 9 | 0 | 9 | 1 | Por verificar |
| `lito1` | 6 | 0 | 6 | 1 | Por verificar |
| `lito2` | 5 | 0 | 5 | 1 | Por verificar |
| `lito3` | 5 | 0 | 5 | 1 | Por verificar |
| `resistencia` | 7 | 0 | 7 | 1 | Por verificar |
| `intemperismo` | 6 | 0 | 6 | 1 | Por verificar |
| `orientacion` | 6 | 0 | 6 | 1 | Por verificar |
| `offset` | 6 | 0 | 6 | 1 | Por verificar |
| `tipo_est1` | 7 | 0 | 7 | 1 | Por verificar |
| `tipo_est2` | 6 | 0 | 6 | 1 | Por verificar |
| `frac_nat` | 10 | 0 | 10 | 1 | Por verificar |
| `frac_buz30` | 7 | 0 | 7 | 1 | Por verificar |
| `frac_buz60` | 7 | 0 | 7 | 1 | Por verificar |
| `frac_buz90` | 7 | 0 | 7 | 1 | Por verificar |
| `abertura` | 10 | 0 | 10 | 1 | Por verificar |
| `rugosidad` | 6 | 0 | 6 | 1 | Por verificar |
| `jrc10` | 6 | 0 | 6 | 1 | Por verificar |
| `relleno1` | 5 | 0 | 5 | 1 | Por verificar |
| `relleno2` | 5 | 0 | 5 | 1 | Por verificar |
| `espesor` | 9 | 0 | 9 | 1 | Por verificar |
| `agua_obs` | 5 | 0 | 5 | 1 | Por verificar |
| `turno` | 7 | 0 | 7 | 1 | Por verificar |
| `comentarios` | 4 | 0 | 4 | 1 | Por verificar |
| `perf` | 2 | 0 | 2 | 1 | Por verificar |
| `frf` | 5 | 0 | 5 | 1 | Por verificar |
| `rec_pct` | 1 | 0 | 1 | 1 | Por verificar |
| `rqd_pct` | 1 | 0 | 1 | 1 | Por verificar |
| `sum_frags` | 3 | 0 | 3 | 1 | Por verificar |
| `sum_frac_buz` | 1 | 0 | 1 | 1 | Por verificar |
| `rmr76_89` | 2 | 0 | 2 | 1 | Por verificar |
| **Total** | **216** | **0** | **216** | **36** | |

---

## 3. HOJAS DE COLUMNA

# LGG — Secciones actualizadas (códigos COD + casos de prueba)

> Este archivo contiene lo que cambia en `02_LOGUEO_GENERAL_LGG.md`:
> 1. Texto nuevo para la **Sección 1** (principios, códigos `COD`, formato de casos de prueba).
> 2. Hojas completas de `corrida`, `de`, `a`, `rec_m`, `rqd_m` (Secciones 3.1 y 3.2).
> 3. Al final: bloques vacíos de **Casos de prueba** para pegar en el resto de columnas.

---

## SECCIÓN 1 — TEXTO A AGREGAR

### Principios de emisión de errores

1. **Una causa raíz = un error.** Dos reglas con predicados equivalentes o contenidos se unifican en una (la otra se elimina o pasa a ser una banda de severidad).
2. **Test de arreglo.** Dos errores pueden coexistir solo si corregir uno no corrige necesariamente el otro. Una celda puede mostrar varios errores si son independientes.
3. **Evaluación por niveles.** `OBL/TIP` (0) → `LIM` (1) → `CRU` intra-fila (2) → `CRU` entre filas / `UNI` (3) → auditoría pesada (4). Una regla de nivel ≥ 2 se evalúa solo si los campos que usa pasaron los niveles 0 y 1.
4. **Supresión solo por implicación lógica.** Si es ambiguo cuál celda causa el error, se muestran ambos.
5. **Bandas en vez de reglas anidadas.** Un mismo predicado con umbrales distintos es una regla con severidad por banda.
6. **Excepciones al punto 3** se escriben en "Cuándo aplica".
7. **Mismo conjunto en Front y Back.** Para una misma entrada ambas capas deben emitir el mismo conjunto de errores; si difieren a propósito, se anota.

### Códigos provisionales `COD`

- Toda regla **nueva** (o una regla existente que debe replicarse en otra capa) recibe un código `<columna>.COD.<n>`, **uno por capa**.
- El número es correlativo por columna y **no se reutiliza nunca**. Si la regla se descarta, el código queda como "Retirado".
- Los códigos se citan en los comentarios de decisión con el formato `Capa (código)`, y en la tabla "Considerar nuevas reglas" van en la columna **Código(s)**.
- Cuando una regla se implementa, se enlaza con su código `Rxxx` real; el código `COD` sigue valiendo para los tests.
- Si la regla se aprueba y se estabiliza, se puede renombrar a una categoría definitiva (`CRU`, `LIM`, …) anotando el alias.

### Casos de prueba (formato)

Técnicas: partición de equivalencia y valores límite (la técnica no se escribe en la tabla; se deduce de los valores).

| Columna | Qué contiene |
| :--- | :--- |
| **ID** | `TC.<columna>.<nnn>` |
| **Valores** | Valor del campo de la hoja |
| **Precondiciones** | Valores de otros campos o contexto (primera corrida, `a` anterior, etc.). `—` si no hay |
| **Errores esperados** | Conjunto **exacto** de IDs que se muestran **en la celda de este campo**. `(ninguno)` = válido |

Convenciones:
- Se listan todos los IDs que disparan, sea en Front, Back, BD o Grilla UI.
- Un error de Grilla UI significa "la UI impide o rechaza la entrada". En ese caso las reglas de nivel ≥ 2 no se evalúan.
- Un error cuyo dueño es otra celda se prueba en la hoja de esa celda.
- `NUMERIC(10,2)`: el paso mínimo es 0.01, así que los valores límite son ±0.01.
- El valor `-1` se trata como vacío (`OBL`), no como negativo (`LIM`).

---

## 3.1 Intervalos y Corridas de Perforación

### `corrida` — Número de Corrida de Perforación

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumeroRegistro` · **Tipo:** Entero `INT` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Autonumérico reactivo / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `corrida.OBL.1` | Campo obligatorio `corrida:` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:51 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.OBL.2` | Campo obligatorio `corrida:` esta vacio | Regla de validación de corrida obligatoria en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.OBL.3` | - | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · rechaza inserción (rollback) | - | models.py:123 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.TIP.1` | - | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:123 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.UNI.1` | Número de corrida duplicado | Número de corrida duplicado en el mismo taladro | Revisión Excel (Backend) | Siempre | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:79-84 | LGG-DUP-001 | **Solo Backend (falta regla QAQC en Frontend)** | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Motor QAQC (Frontend - corrida.COD.1)" |
| `corrida.TRN.1` | - | Autonumeración secuencial incremental al añadir corrida | Grilla UI (Capa C / Implícita) | Al hacer clic en 'Agregar Corrida' / insertar fila | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:241-255 | LGG-TRN-003 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El frontend no tiene una regla QAQC explícita que alerte de corridas duplicadas antes de guardar (se detecta solo en backend `R100_DUP_CORRIDA`).
- No existe regla que rechace `corrida` ≤ 0 (LGG-DUP-001 solo considera enteros > 0).
- Comentario:

**Por verificar:**
- Si la BD tiene restricción UNIQUE sobre `(SondajeID, NumeroRegistro)` o permite duplicados físicos.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Existen saltos entre numero de corridas | Cuando `corrida[i] ≠ corrida[i-1] + 1` y la corrida **no es duplicada** (si es duplicada solo dispara `UNI`, una causa = un error) *(propuesto)* | ALERTA/CRITICA |  | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | `corrida.COD.2` (Front), `corrida.COD.3` (Back) |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| `corrida.COD.1` | Número de corrida duplicado (heredado) | Front | ALERTA | corrida.UNI.1 |
| `corrida.COD.2` | Existen saltos entre numero de corridas | Front | ALERTA/CRITICA | Nuevas reglas |
| `corrida.COD.3` | Existen saltos entre numero de corridas | Back | ALERTA/CRITICA | Nuevas reglas |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.corrida.001 | vacío | filas previas: 1, 2 | `corrida.OBL.1` | Campo obligatorio `corrida:` esta vacio | Front | CRITICA |  |
| TC.corrida.001 |  |  | `corrida.OBL.2` | Campo obligatorio `corrida:` esta vacio | Back | CRITICA |  |
| TC.corrida.001 |  |  | `corrida.OBL.3` | - | BD | - |  |
| TC.corrida.002 | -1 | filas previas: 1, 2 | `corrida.OBL.1` | Campo obligatorio `corrida:` esta vacio | Front | CRITICA |  |
| TC.corrida.002 |  |  | `corrida.OBL.2` | Campo obligatorio `corrida:` esta vacio | Back | CRITICA |  |
| TC.corrida.003 | 2.5 | filas previas: 1, 2 | `corrida.TIP.1` | - | BD | - |  |
| TC.corrida.004 | 3 | filas previas: 1, 2 | (ninguno) | - | - | - |  |
| TC.corrida.005 | 2 | filas previas: 1, 2 | `corrida.COD.1` | Número de corrida duplicado | Front | ALERTA |  |
| TC.corrida.005 |  |  | `corrida.UNI.1` | Número de corrida duplicado | Back | ALERTA |  |
| TC.corrida.006 | 1 | filas previas: 1, 2 | `corrida.COD.1` | Número de corrida duplicado | Front | ALERTA |  |
| TC.corrida.006 |  |  | `corrida.UNI.1` | Número de corrida duplicado | Back | ALERTA |  |
| TC.corrida.007 | 4 | filas previas: 1, 2 | `corrida.COD.2` | Existen saltos entre numero de corridas | Front | ALERTA/CRITICA |  |
| TC.corrida.007 |  |  | `corrida.COD.3` | Existen saltos entre numero de corridas | Back | ALERTA/CRITICA |  |
| TC.corrida.008 | 1 | primera fila | (ninguno) | - | - | - |  |
| TC.corrida.009 | 0 | filas previas: 1, 2 | (ninguno) | - | - | - | **Por definir:** hoy `(ninguno)`; ¿regla nueva para `corrida` ≤ 0? |

---

### `de` — Profundidad Inicial de Corrida / Desde (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.IntervaloDe` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Autocompletado reactivo / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 10 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `de.OBL.1` | Campo obligatorio `de:` esta vacio | Campo obligatorio para guardar corrida; 0m es cota válida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:52 | LGG-MAN-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero talves se puede crear una regla nueva, que involucre que la primera corrida debe de empezar en 0, para "Motor QAQC (Frontend - de.COD.1)" y "Revisión Excel (Backend - de.COD.2)" |
| `de.OBL.2` | Campo obligatorio `de:` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.OBL.3` | - | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · rechaza inserción (rollback) | - | models.py:124 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:124 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita - de.COD.3)" pero esta deberia limitarlo a 3 enteros y 2 decimales y deberia llamrse "Campo `de:` limitado a decimal: 2 enteros 2 decimales" |
| `de.LIM.1` | Campo `de:` no puede ser negativo | No negatividad en cotas de profundidad | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:228 | LGG-RNG-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a uno mas entendible, como No Negativo. Tambien deberia de estar en "Motor QAQC (Frontend - de.COD.4)"; para "Grilla UI" (de.COD.5) |
| `de.LIM.2` | - | Clamping reactivo en frontend UI a mínimo 0 | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:354-360 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | la ui deberia de impedir escribir numeros negativos, y ya. si pierdes el foco o demas, no debe completarse con 0, simplemente dejar como deberia, vacio o con lo escrito antes de perder el foco. |
| `de.CRU.1` | No existe continuidad secuencial en la corrida | Continuidad espacial secuencial: de[i] == a[i-1] | Revisión Excel (Backend) | Siempre que existan corridas consecutivas | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `a` <br> Error: `de` | lgg_rules.py:99-106 | LGG-ESP-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA, tambien debe estar en "Motor QAQC (Frontend - de.COD.6)". Ademas, no debe existir tolerancia, debe ser igualdad exacta. |
| `de.CRU.2` | Hay solapamiento en la corrida | Solapamiento espacial entre corridas: de[i] < a[i-1] | Revisión Excel (Backend) | Siempre que existan corridas consecutivas | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `a` <br> Error: `de` | lgg_rules.py:108-115 | LGG-ESP-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA, tambien debe estar en "Motor QAQC (Frontend - de.COD.7)", ademas seria considerar que el solapamiento es cuando 2 intervalos tienen valores en comun, asi que limitar a solo que sea menor al a anterior, no es suficiente, tambien debe verificar que el valor sea mayor al `de:` anterior |
| `de.CRU.3` | - | Consistencia local de tramo: de < a | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `a.CRU.1` | - | lgg_rules.py:120-128 | LGG-GEO-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Eliminarla porque a.CRU.1 ya cumple esta funcion, si la mantenemos, para lo que deberia de mostrarse solo 1 error, se mostrarian varios errores |
| `de.TRN.1` | - | Autocompletado reactivo con cota 'Hasta' de corrida previa | Grilla UI (Capa C / Implícita) | Al hacer clic en 'Agregar Corrida' / insertar fila | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:240-245 | LGG-TRN-003 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La discontinuidad (`R122`) y el solapamiento (`R122_OVERLAP`) son catalogadas con severidad `ADVERTENCIA` en frontend, permitiendo guardar el sondaje con discordancias topológicas.
- Comentario:

**Por verificar:**
- Tolerancia decimal aplicada en comparaciones de continuidad (backend tolera 0.005m; frontend tolera 0.01m). Decisión tomada: igualdad exacta, sin tolerancia.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Primera corrida no empieza en 0 | Solo en la primera corrida | ALERTA/CRITICA |  | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | `de.COD.1` (Front), `de.COD.2` (Back) |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Valor `de:` muy alto | 750 >= Valor > 500 | ADVERTENCIA |  | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | de.COD.8 (Front), de.COD.9 (Back) |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Valor `de:` demasiado alto | Valor > 750 | ALERTA/CRITICA |  | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | de.COD.10 (Front), de.COD.11 (Back) |



**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| `de.COD.1` | Primera corrida no empieza en 0 | Front | ALERTA/CRITICA | Nuevas reglas |
| `de.COD.2` | Primera corrida no empieza en 0 | Back | ALERTA/CRITICA | Nuevas reglas |
| `de.COD.3` | Campo `de:` limitado a decimal: 2 enteros 2 decimales (heredado) | UI | - | de.TIP.1 |
| `de.COD.4` | Campo `de:` no puede ser negativo (heredado) | Front | ALERTA/CRITICA | de.LIM.1 |
| `de.COD.5` | Campo `de:` no puede ser negativo (heredado) | UI | - | de.LIM.1 |
| `de.COD.6` | No existe continuidad secuencial en la corrida (heredado) | Front | ALERTA/CRITICA | de.CRU.1 |
| `de.COD.7` | Hay solapamiento en la corrida (heredado) | Front | ALERTA/CRITICA | de.CRU.2 |
| `de.COD.8` | Valor `de:` muy alto | Front | ADVERTENCIA | Nuevas reglas |
| `de.COD.9` | Valor `de:` muy alto | Back | ADVERTENCIA | Nuevas reglas |
| `de.COD.10` | Valor `de:` demasiado alto | Front | ALERTA/CRITICA | Nuevas reglas |
| `de.COD.11` | Valor `de:` demasiado alto | Back | ALERTA/CRITICA | Nuevas reglas |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.de.001 | vacío | no primera; `a` anterior = 1.5; `a` = 3.0 | `de.OBL.1` | Campo obligatorio `de:` esta vacio | Front | ALERTA/CRITICA |  |
| TC.de.001 |  |  | `de.OBL.2` | Campo obligatorio `de:` esta vacio | Back | ALERTA/CRITICA |  |
| TC.de.001 |  |  | `de.OBL.3` | - | BD | - |  |
| TC.de.002 | 1000.00 | — (la UI rechaza la entrada) | `de.COD.3` | Campo `de:` limitado a decimal: 2 enteros 2 decimales | UI | - |  |
| TC.de.002 |  |  | `de.COD.11` | Valor demasiado alto | Front | ALERTA/CRITICA |  |
| TC.de.002 |  |  | `de.COD.10` | Valor demasiado alto | Back | ALERTA/CRITICA |  |
| TC.de.003 | 100.123 | — (la UI rechaza la entrada) | `de.COD.3` | Campo `de:` limitado a decimal: 2 enteros 2 decimales | UI | - |  |
| TC.de.004 | -2 | — (la UI rechaza la entrada) | `de.LIM.1` | Campo `de:` no puede ser negativo | Back | ALERTA/CRITICA |  |
| TC.de.004 |  |  | `de.COD.5` | Campo `de:` no puede ser negativo | UI | - |  |
| TC.de.004 |  |  | `de.COD.4` | Campo `de:` no puede ser negativo | Front | ALERTA/CRITICA |  |
| TC.de.005 | -1 | — (la UI rechaza la entrada) | `de.LIM.1` | Campo `de:` no puede ser negativo | Back | ALERTA/CRITICA |  |
| TC.de.005 |  |  | `de.COD.5` | Campo `de:` no puede ser negativo | UI | - |  |
| TC.de.005 |  |  | `de.COD.4` | Campo `de:` no puede ser negativo | Front | ALERTA/CRITICA |  |
| TC.de.006 | -0.01 | — (la UI rechaza la entrada) | `de.LIM.1` | Campo `de:` no puede ser negativo | Back | ALERTA/CRITICA |  |
| TC.de.006 |  |  | `de.COD.5` | Campo `de:` no puede ser negativo | UI | - |  |
| TC.de.006 |  |  | `de.COD.4` | Campo `de:` no puede ser negativo | Front | ALERTA/CRITICA |  |
| TC.de.007 | 0.00 | primera; `a` = 1.0 | (ninguno) | - | - | - | |
| TC.de.007 | 0.01 | primera; `a` = 1.0 | `de.COD.1` | Primera corrida no empieza en 0 | Front | ALERTA/CRITICA |  |
| TC.de.005 |  |  | `de.COD.2` | Primera corrida no empieza en 0 | Back | ALERTA/CRITICA |  |
| TC.de.006 | 1.50 | no primera; `a` anterior = 1.5; `a` = 3.0 | (ninguno) | - | - | - |  |
| TC.de.007 | 1.51 | no primera; `a` anterior = 1.5; `a` = 3.0 | `de.CRU.1` | No existe continuidad secuencial en la corrida | Back | ALERTA/CRITICA |  |
| TC.de.007 |  |  | `de.COD.6` | No existe continuidad secuencial en la corrida | Front | ALERTA/CRITICA |  |
| TC.de.008 | 1.49 | no primera; `a` anterior = 1.5; `a` = 3.0 | `de.CRU.2` | Hay solapamiento en la corrida | Back | ALERTA/CRITICA |  |
| TC.de.008 |  |  | `de.COD.7` | Hay solapamiento en la corrida | Front | ALERTA/CRITICA |  |
| TC.de.008 |  |  | `de.CRU.1` | No existe continuidad secuencial en la corrida | Front | ALERTA/CRITICA |  |
| TC.de.008 |  |  | `de.COD.6` | No existe continuidad secuencial en la corrida | Front | ALERTA/CRITICA |  |
| TC.de.009 | 0.00 | no primera; 1de1 anterior`a` anterior = 1.5; `a` = 1.0 | `de.CRU.2` | Hay solapamiento en la corrida | Back | ALERTA/CRITICA |  |
| TC.de.009 |  |  | `de.COD.7` | Hay solapamiento en la corrida | Front | ALERTA/CRITICA |  |
| TC.de.012 | 499.99 | no primera | (ninguno) | - | - | - |  |
| TC.de.012 | 500.00 | no primera | (ninguno) | - | - | - |  |
| TC.de.012 | 500.01 | no primera | `de.COD.8` | Valor `de:` muy alto | Front | ADVERTENCIA |  |
| TC.de.012 |  |  | `de.COD.9` | Valor muy alto | Front | ADVERTENCIA |  |
| TC.de.012 | 500.02 | no primera | `de.COD.8` | Valor `de:` muy alto | Front | ADVERTENCIA |  |
| TC.de.012 |  |  | `de.COD.9` | Valor muy alto | Front | ADVERTENCIA |  |
| TC.de.012 | 749.99 | no primera | `de.COD.8` | Valor `de:` muy alto | Front | ADVERTENCIA |  |
| TC.de.012 |  |  | `de.COD.9` | Valor muy alto | Front | ADVERTENCIA |  |
| TC.de.012 | 750.00 | no primera | `de.COD.8` | Valor `de:` muy alto | Front | ADVERTENCIA |  |
| TC.de.012 |  |  | `de.COD.9` | Valor muy alto | Front | ADVERTENCIA |  |
| TC.de.012 | 750.01 | no primera | `de.COD.11` | Valor demasiado alto | Front | ALERTA/CRITICA |  |
| TC.de.012 |  |  | `de.COD.10` | Valor muy alto | Back | ADVERTENCIA |  |
| TC.de.012 | 750.02 | no primera | `de.COD.11` | Valor demasiado alto | Front | ALERTA/CRITICA |  |
| TC.de.012 |  |  | `de.COD.10` | Valor muy alto | Back | ADVERTENCIA |  |
| TC.de.012 | 999.99 | no primera | `de.COD.11` | Valor demasiado alto | Front | ALERTA/CRITICA |  |
| TC.de.012 |  |  | `de.COD.10` | Valor muy alto | Back | ADVERTENCIA |  |

---

### `a` — Profundidad Final de Corrida / Hasta (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.IntervaloA` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 9 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `a.OBL.1` | Campo obligatorio `a:` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:53 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.OBL.2` | Campo obligatorio `a:` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.OBL.3` | - | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · rechaza inserción (rollback) | - | models.py:125 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:125 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita - a.COD.1)" pero esta deberia limitarlo a 3 enteros y 2 decimales |
| `a.LIM.1` | Campo `a:` no puede ser negativo | No negatividad en cotas de profundidad | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:230 | LGG-RNG-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a uno mas entendible, como No Negativo. Tambien deberia de estar en "Motor QAQC (Frontend - a.COD.2)"; para "Grilla UI" ver `a.LIM.2` (a.COD.3) |
| `a.LIM.2` | - | Clamping reactivo en frontend UI a mínimo 0 | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:354-360 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | la ui deberia de impedir escribir numeros negativos, y ya. si pierdes el foco o demas, no debe completarse con 0, simplemente dejar como deberia, vacio o con lo escrito antes de perder el foco. Reemplazo: "Grilla UI (Capa C / Implícita - a.COD.3)". revisar a que se refiere este punto |
| `a.CRU.1` | Longitud de corrida perforada debe ser positiva | Longitud de corrida perforada estrictamente positiva (a > de) | Revisión Excel (Backend) | Siempre | `CRITICA` · Bloquea guardado / Rechaza inserción | Condicion: `de` <br> Error: `a` | lgg_rules.py:120-128 | LGG-GEO-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA, tambien debe estar en "Motor QAQC (Frontend - a.COD.4)" |
| `a.CRU.2` | Longitud de corrida perforada excede el limite critico de 1.6m | Límite operacional máximo de perforación por maniobra (perf <= 1.60m) | Revisión Excel (Backend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `de` <br> Error: `a` | lgg_rules.py:133-145 | LGG-GEO-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA, tambien debe estar en "Motor QAQC (Frontend - a.COD.5)" |
| `a.CRU.3` | - | Cruce de EOH acumulado contra Collar EOH (max(a) == prof_final_eoh ± 0.05m) | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en Collar `prof_final_eoh.CRU.1` | Condicion: `prof_final_eoh` <br> Error: `a` | eoh_rules.py:351 | COL-EOH-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA, tambien debe estar en "Motor QAQC (Frontend - a.COD.6)". PERO aun se debe confirmar la duda de que tolerancias existen o limites entre collar, survey y final de lgg |

**Brechas (solo hechos, sin decisión):**
- La regla operacional `R102` (perf > 1.6m) es `ADVERTENCIA` en Frontend pero `ALERTA` en Backend; permite guardar perforaciones atípicamente largas.
- Comentario:

**Por verificar:**
- Si la tolerancia bilateral de ±0.05m en `COL-EOH-001` aplica también a auditoría por corrida individual.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Longitud de corrida perforada es corta | Solo si `0 < perf < 0.5` (si `perf ≤ 0` solo dispara `a.CRU.1`) *(propuesto)*. **Bandas:** `perf < 0.1` → ALERTA/CRITICA; `0.1 ≤ perf < 0.5` → ADVERTENCIA | ADVERTENCIA / ALERTA/CRITICA (por banda) | Unifica las dos reglas anteriores (`<0.5 m` y `<0.1 m`) en un solo predicado para que `perf = 0.05` no dispare dos errores | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | `a.COD.7` (Front), `a.COD.8` (Back) |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Valor muy alto | 750 >= Valor > 500 | ADVERTENCIA |  | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | de.COD.9 (Front), de.COD.10 (Back) |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Valor demasiado alto | Valor > 750 | ALERTA/CRITICA |  | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | de.COD.11 (Front), de.COD.12 (Back) |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| `a.COD.1` | Campo `a:` limitado a decimal: 3 enteros 2 decimales (heredado) | UI | - | a.TIP.1 |
| `a.COD.2` | Campo `a:` no puede ser negativo (heredado) | Front | ALERTA/CRITICA | a.LIM.1 |
| `a.COD.3` | Campo `a:` no puede ser negativo (heredado) | UI | ALERTA/CRITICA | a.LIM.2 |
| `a.COD.4` | Longitud de corrida perforada debe ser positiva (heredado) | Front | ALERTA/CRITICA | a.CRU.1 |
| `a.COD.5` | Longitud de corrida perforada excede el limite critico de 1.6m (heredado) | Front | ALERTA/CRITICA | a.CRU.2 |
| `a.COD.6` | Cruce de EOH acumulado contra Collar EOH (heredado) | Front | ALERTA/CRITICA | a.CRU.3 |
| `a.COD.7` | Longitud de corrida perforada es corta | Front | ADVERTENCIA / ALERTA/CRITICA (por banda) | Nuevas reglas |
| `a.COD.8` | Longitud de corrida perforada es corta | Back | ADVERTENCIA / ALERTA/CRITICA (por banda) | Nuevas reglas |
| `de.COD.9` | Valor muy alto | Front | ADVERTENCIA | Nuevas reglas |
| `de.COD.10` | Valor muy alto | Back | ADVERTENCIA | Nuevas reglas |
| `de.COD.11` | Valor demasiado alto | Front | ALERTA/CRITICA | Nuevas reglas |
| `de.COD.12` | Valor demasiado alto | Back | ALERTA/CRITICA | Nuevas reglas |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.a.001 | vacío | `de` = 0.00 | `a.OBL.1` | Campo obligatorio `a:` esta vacio | Front | CRITICA |  |
| TC.a.001 |  |  | `a.OBL.2` | Campo obligatorio `a:` esta vacio | Back | CRITICA |  |
| TC.a.001 |  |  | `a.OBL.3` | - | BD | - |  |
| TC.a.002 | -1 | `de` = 0.00 | `a.OBL.1` | Campo obligatorio `a:` esta vacio | Front | CRITICA |  |
| TC.a.002 |  |  | `a.OBL.2` | Campo obligatorio `a:` esta vacio | Back | CRITICA |  |
| TC.a.003 | -0.01 | `de` = 0.00 | `a.COD.3` | Campo `a:` no puede ser negativo | UI | ALERTA/CRITICA |  |
| TC.a.003 |  |  | `a.COD.2` | Campo `a:` no puede ser negativo | Front | ALERTA/CRITICA |  |
| TC.a.003 |  |  | `a.LIM.1` | Campo `a:` no puede ser negativo | Back | ALERTA |  |
| TC.a.004 | 0.00 | `de` = 0.00 | `a.CRU.1` | Longitud de corrida perforada debe ser positiva | Back | ALERTA/CRITICA |  |
| TC.a.004 |  |  | `a.COD.4` | Longitud de corrida perforada debe ser positiva | Front | ALERTA/CRITICA |  |
| TC.a.005 | 1.00 | `de` = 1.50 | `a.CRU.1` | Longitud de corrida perforada debe ser positiva | Back | ALERTA/CRITICA |  |
| TC.a.005 |  |  | `a.COD.4` | Longitud de corrida perforada debe ser positiva | Front | ALERTA/CRITICA |  |
| TC.a.006 | 0.09 | `de` = 0.00 | `a.COD.7` | Longitud de corrida perforada es corta | Front | ALERTA/CRITICA | (banda ALERTA/CRITICA) |
| TC.a.006 |  |  | `a.COD.8` | Longitud de corrida perforada es corta | Back | ALERTA/CRITICA |  |
| TC.a.007 | 0.10 | `de` = 0.00 | `a.COD.7` | Longitud de corrida perforada es corta | Front | ADVERTENCIA | (banda ADVERTENCIA) |
| TC.a.007 |  |  | `a.COD.8` | Longitud de corrida perforada es corta | Back | ADVERTENCIA |  |
| TC.a.008 | 0.49 | `de` = 0.00 | `a.COD.7` | Longitud de corrida perforada es corta | Front | ADVERTENCIA | (banda ADVERTENCIA) |
| TC.a.008 |  |  | `a.COD.8` | Longitud de corrida perforada es corta | Back | ADVERTENCIA |  |
| TC.a.009 | 0.50 | `de` = 0.00 | (ninguno) | - | - | - |  |
| TC.a.010 | 1.60 | `de` = 0.00 | (ninguno) | - | - | - |  |
| TC.a.011 | 1.61 | `de` = 0.00 | `a.CRU.2` | Longitud de corrida perforada excede el limite critico de 1.6m | Back | ALERTA/CRITICA |  |
| TC.a.011 |  |  | `a.COD.5` | Longitud de corrida perforada excede el limite critico de 1.6m | Front | ALERTA/CRITICA |  |
| TC.a.012 | 1000.00 | — (la UI rechaza la entrada) | `a.COD.1` | Campo `a:` limitado a decimal: 3 enteros 2 decimales | UI | - |  |
| TC.a.013 | 100.123 | — (la UI rechaza la entrada) | `a.COD.1` | Campo `a:` limitado a decimal: 3 enteros 2 decimales | UI | - |  |
| TC.a.014 | 999.99 | — (solo formato en grilla) | (ninguno) | - | - | - |  |
| TC.a.015 | `a.CRU.3` (cruce con Collar EOH) | pendiente de resolver la duda de tolerancias | - | - | - | - | — |

---

## 3.2 Mediciones de Recuperación y Testigo

### `rec_m` — Longitud Recuperada de Testigo (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.LongitudRecuperada` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 9 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rec_m.OBL.1` | Campo obligatorio `rec_m` esta vacio | Campo obligatorio para guardar corrida; 0m es medición válida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:54 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rec_m.OBL.2` | Campo obligatorio `rec_m` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rec_m.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:126 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rec_m.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:126 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita - rec_m.COD.1)" pero esta deberia limitarlo a 1 entero y 2 decimales |
| `rec_m.LIM.1` | Campo `rec_m` no puede ser negativo | No negatividad en metraje de recuperación | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:232 | LGG-RNG-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita - rec_m.COD.2)" y "Motor QAQC (Frontend - rec_m.COD.3)" |
| `rec_m.LIM.2` | - | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:334-335, 362-368 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | No, no debe haber clamping silencioso, ademas -1 no deberia ser un campo valida aqui. Reemplazo: "Grilla UI (Capa C / Implícita - rec_m.COD.2)" |
| `rec_m.CRU.1` | Longitud recuperada no puede exceder el avance perforado | Longitud recuperada menor o igual al avance perforado (rec_m <= perf) | Revisión Excel (Backend) | Siempre que perf > 0 o rec_m >= 0 | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `perf` <br> Error: `rec_m` | lgg_rules.py:150-158 | LGG-REC-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Debe cambiarse a ALERTA/CRITICA, y tambien agreagrla a "Motor QAQC (Frontend - rec_m.COD.4)" |
| `rec_m.CRU.2` | - | Indicador visual reactivo alert_sum_control en rojo si rec_m > perf | Grilla UI (Capa C / Implícita) | Siempre | C Front · estilización reactiva en celda | Condicion: `perf` <br> Error: `rec_m` | lggColumns.tsx:205-212 | LGG-REC-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Esta es parte de qaqc, no es meramente grilla ui ya que el indicador visual es propio de "Motor QAQC (Frontend)", entonces no deberia de aparecer en este documento (queda cubierto por `rec_m.COD.4`) |
| `rec_m.TRN.1` | - | Representación de celda vacía como -1 en estado interno de UI | Grilla UI (Capa C / Implícita) | Siempre | C Front · render '-' en UI | - | BaseEditableGrid.tsx:348, 377 | LGG-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En la base de datos `LongitudRecuperada` es nullable, por lo que la obligatoriedad recae puramente en la capa de aplicación frontend y backend.
- Comentario:

**Por verificar:**
- Si la tolerancia física de +0.02m aplicada en fragmentos (`R106B`) aplica o debe aplicar a `rec_m <= perf` por expansión de testigo.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Longitud recuperada es 0 |  | ADVERTENCIA | Es muy poco probable que pase | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | `rec_m.COD.5` (Front), `rec_m.COD.6` (Back) |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Longitud recuperada es 0 pero nro fracturas naturales, abertura, rugosidad, espesor, no son 0 o -1 |  | ALERTA/CRITICA | Algunos campos, pueden estar limitados en caso el tramo recuperado sea 0, pero puede que no solamente los que se enuncian aqui( ej. jrc?, nro fracturas naturales, abertura, rugosidad, espesor, deben ser 0? o -1? o ambos? Resistencia estimada debe ser R0 o R1? Tipo de estructura debe ser RF, SE o -1? rqd, lrf, frf deben ser 0? solo debe aceptar litologias debiles? solo debe aceptar tipo de relleno -1 o solo debiles?, ...) | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | `rec_m.COD.7` (Front), `rec_m.COD.8` (Back) — *códigos reservados; la regla se subdividirá tras el reanálisis (cada sub-regla tomará los siguientes COD)* |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| `rec_m.COD.1` | Campo `rec_m` limitado a decimal: 1 entero 2 decimales (heredado) | UI | - | rec_m.TIP.1 |
| `rec_m.COD.2` | Campo `rec_m` no puede ser negativo (heredado) | Front | ALERTA | rec_m.LIM.1 |
| `rec_m.COD.3` | Campo `rec_m` no puede ser negativo (heredado) | UI | ALERTA | rec_m.LIM.1 |
| `rec_m.COD.4` | Longitud recuperada no puede exceder el avance perforado (heredado) | Front | ALERTA/CRITICA | rec_m.CRU.1 |
| `rec_m.COD.5` | Longitud recuperada es 0 | Front | ADVERTENCIA | Nuevas reglas |
| `rec_m.COD.6` | Longitud recuperada es 0 | Back | ADVERTENCIA | Nuevas reglas |
| `rec_m.COD.7` | Longitud recuperada es 0 pero nro fracturas naturales, abertura, rugosidad, espesor, no son 0 o -1 | Front | ALERTA/CRITICA | Nuevas reglas |
| `rec_m.COD.8` | Longitud recuperada es 0 pero nro fracturas naturales, abertura, rugosidad, espesor, no son 0 o -1 | Back | ALERTA/CRITICA | Nuevas reglas |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.rec_m.001 | vacío | `perf` = 1.50 | `rec_m.OBL.1` | Campo obligatorio `rec_m` esta vacio | Front | CRITICA |  |
| TC.rec_m.001 |  |  | `rec_m.OBL.2` | Campo obligatorio `rec_m` esta vacio | Back | CRITICA |  |
| TC.rec_m.002 | -1 | `perf` = 1.50 | `rec_m.OBL.1` | Campo obligatorio `rec_m` esta vacio | Front | CRITICA |  |
| TC.rec_m.002 |  |  | `rec_m.OBL.2` | Campo obligatorio `rec_m` esta vacio | Back | CRITICA |  |
| TC.rec_m.003 | -0.01 | `perf` = 1.50 | `rec_m.COD.3` | Campo `rec_m` no puede ser negativo | UI | ALERTA |  |
| TC.rec_m.003 |  |  | `rec_m.COD.2` | Campo `rec_m` no puede ser negativo | Front | ALERTA |  |
| TC.rec_m.003 |  |  | `rec_m.LIM.1` | Campo `rec_m` no puede ser negativo | Back | ALERTA |  |
| TC.rec_m.004 | 0.00 | `perf` = 1.50 | `rec_m.COD.5` | Longitud recuperada es 0 | Front | ADVERTENCIA | Las reglas de `rec_m` = 0 vs otros campos quedan por definir (`COD.7`/`COD.8`) |
| TC.rec_m.004 | | | `rec_m.COD.6` | Longitud recuperada es 0 | Back | ADVERTENCIA | |
| TC.rec_m.005 | 0.01 | `perf` = 1.50 | (ninguno) | - | - | - |  |
| TC.rec_m.006 | 1.50 | `perf` = 1.50 | (ninguno) | - | - | - |  |
| TC.rec_m.007 | 1.51 | `perf` = 1.50 | `rec_m.CRU.1` | Longitud recuperada no puede exceder el avance perforado | Back | ALERTA/CRITICA |  |
| TC.rec_m.007 |  |  | `rec_m.COD.4` | Longitud recuperada no puede exceder el avance perforado | Front | ALERTA/CRITICA |  |
| TC.rec_m.008 | 10.00 | — (la UI rechaza la entrada) | `rec_m.COD.1` | Campo `rec_m` limitado a decimal: 1 entero 2 decimales | UI | - |  |
| TC.rec_m.009 | 1.234 | — (la UI rechaza la entrada) | `rec_m.COD.1` | Campo `rec_m` limitado a decimal: 1 entero 2 decimales | UI | - |  |
| TC.rec_m.010 | 9.99 | — (solo formato en grilla) | (ninguno) | - | - | - |  |

---

### `rqd_m` — Metraje RQD (Fragmentos >= 10 cm) (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 9 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rqd_m.OBL.1` | Campo obligatorio `rqd_m` esta vacio | Campo obligatorio para guardar corrida; 0m es medición válida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:55 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.OBL.2` | Campo obligatorio `rqd_m` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:127 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:127 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita - rqd_m.COD.1)" pero esta deberia limitarlo a 1 entero y 2 decimales |
| `rqd_m.LIM.1` | Campo `rqd_m` no puede ser negativo | No negatividad en metraje RQD | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:234 | LGG-RNG-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No deben de existir negativos, con la unica excepcion de -1. Tambien deberia de crearse una regla para "Grilla UI (Capa C / Implícita - rqd_m.COD.2)" |
| `rqd_m.LIM.2` | - | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:334-335, 362-368 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Reemplazo: "Grilla UI (Capa C / Implícita - rqd_m.COD.2)" |
| `rqd_m.CRU.1` | Metraje RQD no puede exceder la longitud recuperada | Metraje RQD menor o igual a recuperación (rqd_m <= rec_m) | Revisión Excel (Backend) | Siempre que perf > 0 o rec_m >= 0 | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `rec_m` <br> Error: `rqd_m` | lgg_rules.py:163-171 | LGG-REC-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien deberia estar en "Motor QAQC (Frontend - rqd_m.COD.3)", y deberia cambiar a ALERTA/CRITICA en backend y motor qaqc |
| `rqd_m.CRU.2` | Inconsistencia geomecanica en RQD | Incompatibilidad geomecánica: RQD > 0 con roca blanda R0-R1 o frac_nat == 0 con perf > 0.1 | Revisión Excel (Backend) | Solo si perf > 0.1m y rqd_m > 0 con frac_nat == 0 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `resistencia`, `intemperismo` <br> Error: `rqd_m` | lgg_rules.py:176-184 | LGG-GEO-004 | **Solo Backend (ausente en Frontend QAQC)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.TRN.1` | - | Representación de celda vacía como -1 en estado interno de UI | Grilla UI (Capa C / Implícita) | Siempre | C Front · render '-' en UI | - | BaseEditableGrid.tsx:348, 377 | LGG-TRN-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | El valor -1 si puede ser aceptado en este campo, PERO no debe autocompletarse ni hacerse clamping silencioso a -1 o - |

**Brechas (solo hechos, sin decisión):**
- La regla `R141` (incompatibilidad geomecánica en RQD) está implementada en Backend pero **completamente ausente en Frontend QAQC** (`BRECHA-LGG-001`).
- Comentario:

**Por verificar:**
- Si el nombre en BD (`SumaFragmentos10cm`) se mapea unívocamente a `rqd_m` en todos los endpoints.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| `rqd_m.COD.1` | Campo `rqd_m` limitado a decimal: 1 entero 2 decimales (heredado) | UI | - | rqd_m.TIP.1 |
| `rqd_m.COD.2` | Campo `rqd_m` no puede ser negativo (heredado) | Front | ALERTA | rqd_m.LIM.1 |
| `rqd_m.COD.3` | Metraje RQD no puede exceder la longitud recuperada (heredado) | Front | ALERTA/CRITICA | rqd_m.CRU.1 |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.rqd_m.001 | vacío | `rec_m` = 1.00 | `rqd_m.OBL.1` | Campo obligatorio `rqd_m` esta vacio | Front | CRITICA |  |
| TC.rqd_m.001 |  |  | `rqd_m.OBL.2` | Campo obligatorio `rqd_m` esta vacio | Back | CRITICA |  |
| TC.rqd_m.002 | -1 | `rec_m` = 1.00 | `rqd_m.OBL.1` | Campo obligatorio `rqd_m` esta vacio | Front | CRITICA |  |
| TC.rqd_m.002 |  |  | `rqd_m.OBL.2` | Campo obligatorio `rqd_m` esta vacio | Back | CRITICA |  |
| TC.rqd_m.003 | -0.01 | `rec_m` = 1.00 | `rqd_m.COD.2` | Campo `rqd_m` no puede ser negativo | Front | ALERTA |  |
| TC.rqd_m.003 |  |  | `rqd_m.LIM.1` | Campo `rqd_m` no puede ser negativo | Back | ALERTA |  |
| TC.rqd_m.004 | 0.00 | `rec_m` = 1.00 | (ninguno) | - | - | - |  |
| TC.rqd_m.005 | 1.00 | `rec_m` = 1.00 | (ninguno) | - | - | - |  |
| TC.rqd_m.006 | 1.01 | `rec_m` = 1.00 | `rqd_m.COD.3` | Metraje RQD no puede exceder la longitud recuperada | Front | ALERTA/CRITICA |  |
| TC.rqd_m.006 |  |  | `rqd_m.CRU.1` | Metraje RQD no puede exceder la longitud recuperada | Back | ALERTA/CRITICA |  |
| TC.rqd_m.007 | 0.50 | `rec_m` = 0.00 | `rqd_m.COD.3` | Metraje RQD no puede exceder la longitud recuperada | Front | ALERTA/CRITICA |  |
| TC.rqd_m.007 |  |  | `rqd_m.CRU.1` | Metraje RQD no puede exceder la longitud recuperada | Back | ALERTA/CRITICA |  |
| TC.rqd_m.008 | 10.00 | — (la UI rechaza la entrada) | `rqd_m.COD.1` | Campo `rqd_m` limitado a decimal: 1 entero 2 decimales | UI | - |  |
| TC.rqd_m.009 | 1.234 | — (la UI rechaza la entrada) | `rqd_m.COD.1` | Campo `rqd_m` limitado a decimal: 1 entero 2 decimales | UI | - |  |
| TC.rqd_m.010 | 9.99 | — (solo formato en grilla) | (ninguno) | - | - | - |  |
| TC.rqd_m.011 | `rqd_m.CRU.2` (R141) | pendiente de decisión | - | - | - | - | — |

---

## BLOQUES VACÍOS DE CASOS DE PRUEBA (pegar al final de cada hoja, antes del `---`)

Para cada columna siguiente, pegar este bloque con su nombre. Ejemplo para `lrf_m`:

**Casos de prueba**

| ID | Valores | Precondiciones | Errores esperados |
| :--- | :--- | :--- | :--- |
| TC.lrf_m.001 | | | |

Columnas pendientes (reemplazar `lrf_m` por el nombre): `lrf_m`, `small_frag_m`, `lito1`, `lito2`, `lito3`, `resistencia`, `intemperismo`, `orientacion`, `offset`, `tipo_est1`, `tipo_est2`, `frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`, `abertura`, `rugosidad`, `jrc10`, `relleno1`, `relleno2`, `espesor`, `agua_obs`, `turno`, `comentarios`, `perf`, `frf`, `rec_pct`, `rqd_pct`, `sum_frags`, `sum_frac_buz`, `rmr76_89`.

Y en cada tabla "Considerar nuevas reglas" de esas hojas, agregar la columna final `Código(s)`:

| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | | |

---

#### `lrf_m` — Longitud de Roca Fracturada LRF (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lrf_m.OBL.1` | Campo obligatorio `lrf_m` esta vacio | Campo obligatorio para guardar corrida; 0m es medición válida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:56 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.OBL.2` | Campo obligatorio `lrf_m` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:128 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:128 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.LIM.1` | Campo `lrf_m` no puede ser negativo | No negatividad en metraje LRF | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:236 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.LIM.2` | - | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:334-335, 362-368 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.CRU.1` | Longitud de roca fracturada no puede exceder la recuperacion | Longitud de roca fracturada menor o igual a recuperación (lrf_m <= rec_m) | Revisión Excel (Backend) | Siempre que perf > 0 o rec_m >= 0 | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `rec_m` <br> Error: `lrf_m` | lgg_rules.py:189-197 | LGG-REC-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- LRF participa en la fórmula oficial de FRF (`LGG-FRF-001`), pero si LRF es 0 y rec_m > 0, produce FRF = 1.
- Comentario: 

**Por verificar:**
- Comportamiento de FRF cuando `lrf_m` es 0 frente a cuando no se ingresa dato.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.lrf_m.001 | | | | | | | |



---

#### `small_frag_m` — Fragmentos Menores < 10 cm (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.LongitudFragmentos` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 9 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `small_frag_m.OBL.1` | Campo obligatorio `small_frag_m` esta vacio | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.OBL.2` | Campo obligatorio `small_frag_m` esta vacio | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | lgg_rules.py:202 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:127 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:127 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.LIM.1` | Campo `small_frag_m` no puede ser negativo | No negatividad en fragmentos menores | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:238 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.LIM.2` | - | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:334-335, 362-368 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.CRU.1` | Suma de fragmentos excede el avance de perforacion | Suma de fragmentos menor o igual al avance (rqd + lrf + small <= perf) | Revisión Excel (Backend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `rqd_m`, `lrf_m`, `perf` <br> Error: `small_frag_m` | lgg_rules.py:204-212 | LGG-REC-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.CRU.2` | Suma de fragmentos excede la recuperacion | Suma de fragmentos menor o igual a recuperación (rqd + lrf + small <= rec_m + 0.02) | Revisión Excel (Backend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `rqd_m`, `lrf_m`, `rec_m` <br> Error: `small_frag_m` | lgg_rules.py:217-224 | LGG-REC-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.CRU.3` | - | Indicador visual reactivo sum_control_check si balance de fragmentos excede | Grilla UI (Capa C / Implícita) | Siempre | C Front · resalta celda en rojo | Condicion: `rqd_m`, `lrf_m`, `rec_m` <br> Error: `small_frag_m` | lggColumns.tsx:296-309 | LGG-REC-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La tolerancia física de +0.02m (2 cm) solo aplica contra `rec_m` (`R106B`), pero no contra `perf` (`R106`), lo cual genera que sumas válidas contra recuperación puedan alertar contra avance.
- Comentario: 

**Por verificar:**
- Si `small_frag_m` se mapea a `LongitudFragmentos` o si la BD tiene una columna específica.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.small_frag_m.001 | | | | | | | |



---

### 3.3 Litología y Resistencia Geomecánica

#### `lito1` — Litología Primaria

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Litologia1ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito1.OBL.1` | Campo obligatorio `lito1` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:57 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.OBL.2` | Campo obligatorio `lito1` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:131 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.TIP.1` | - | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.Litologias` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:131 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.LIM.1` | Codigo de litologia principal no reconocido | Selector cerrado de catálogo oficial en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección a catálogo | - | lggColumns.tsx:327 | LGG-CAT-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.TRN.1` | - | Cascada jerárquica: al modificar lito1, limpia lito2 y lito3 si no son consistentes | Grilla UI (Capa C / Implícita) | Al modificar la litología superior en cascada | Silencioso · Clamping / Autocalculado reactivo en UI | - | useLggState.ts:298-308 | LGG-CAT-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend valida existencia en catálogo de `lito1`, pero no valida la consistencia de la cascada jerárquica con `lito2` y `lito3` (`BRECHA-LGG-003`).
- Comentario: 

**Por verificar:**
- Si el catálogo de litologías proviene de la BD o de una lista estática en `useLggState.ts`.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.lito1.001 | | | | | | | |



---

#### `lito2` — Litología Secundaria

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Litologia2ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito2.OBL.1` | Campo obligatorio `lito2` esta vacio | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.OBL.2` | Campo obligatorio `lito2` esta vacio | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:132 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.TIP.1` | - | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.Litologias` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:132 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.LIM.1` | Codigo de litologia secundaria no reconocido | Selector cerrado dependiente de lito1 en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · habilita solo opciones válidas | - | lggColumns.tsx:343 | LGG-CAT-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna SIN REGLAS explícitas en backend: no se evalúan incompatibilidades entre lito1 y lito2 al procesar Excels.
- Comentario: 

**Por verificar:**
- Si se admiten registros con lito2 idéntica a lito1.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.lito2.001 | | | | | | | |



---

#### `lito3` — Litología Terciaria

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Litologia3ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito3.OBL.1` | Campo obligatorio `lito3` esta vacio | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.OBL.2` | Campo obligatorio `lito3` esta vacio | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:133 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.TIP.1` | - | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.Litologias` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:133 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.LIM.1` | Codigo de litologia terciaria no reconocido | Selector cerrado dependiente de lito2 en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · habilita solo opciones válidas | - | lggColumns.tsx:359 | LGG-CAT-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna SIN REGLAS explícitas en backend.
- Comentario: 

**Por verificar:**
- Si la BD permite almacenar lito3 sin tener lito2.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.lito3.001 | | | | | | | |



---

#### `resistencia` — Resistencia a la Compresión Simple ISRM (R0 a R6)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.ResistenciaEstimada` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `resistencia.OBL.1` | Campo obligatorio `resistencia` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:58 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.OBL.2` | Campo obligatorio `resistencia` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:134 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.TIP.1` | - | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:134 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.LIM.1` | - | Catálogo cerrado ISRM ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6'] | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · selector cerrado | - | lggColumns.tsx:382 | LGG-CAT-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.CRU.1` | Inconsistencia entre resistencia y grado de meteorizacion | Compatibilidad geológica con intemperismo (R5-R6 incompatible con W4-W5) | Motor QAQC (Frontend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `intemperismo` <br> Error: `resistencia` | qaQcRules.ts:292 | LGG-GEO-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.CRU.2` | Discrepancia entre indice numerico R y codigo de resistencia | Consistencia entre índice numérico R y código ISRM en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `r_indice` <br> Error: `resistencia` | lgg_rules.py:488 | LGG-CAT-006 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La regla `LGG_RESISTENCIA_INTEMPERISMO` es `ADVERTENCIA` en frontend; permite guardar rocas declaradas sumamente sanas (R6) con meteorización completa (W5).
- Comentario: 

**Por verificar:**
- Si la BD almacena el código ISRM ('R3') o el valor cuantitativo en MPa.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.resistencia.001 | | | | | | | |



---

#### `intemperismo` — Grado de Meteorización / Alteración ISRM (W1 a W5)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.GradoIntemperismo` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `intemperismo.OBL.1` | Campo obligatorio `intemperismo` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:68 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.OBL.2` | Campo obligatorio `intemperismo` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:143 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.TIP.1` | - | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:143 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.LIM.1` | - | Catálogo cerrado ISRM ['W1', 'W2', 'W3', 'W4', 'W5'] | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · selector cerrado | - | lggColumns.tsx:642 | LGG-GEO-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.CRU.1` | Inconsistencia entre resistencia y grado de meteorizacion | Compatibilidad geológica con resistencia | Motor QAQC (Frontend) | Evaluada y decidida en columna principal asociada | decisión en `resistencia.CRU.1` | Condicion: `resistencia` <br> Error: `intemperismo` | qaQcRules.ts:292 | LGG-GEO-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No existe regla que fuerce RQD = 0 cuando el intemperismo es W5 (descompuesta a suelo).
- Comentario: 

**Por verificar:**
- Si la BD admite códigos alternativos como 'DESCOMPUESTA' o si fuerza 'W5'.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.intemperismo.001 | | | | | | | |



---

### 3.4 Discontinuidades, Orientación y Fracturamiento

#### `orientacion` — Calidad de Línea de Orientación de Testigo

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Orientacion` · **Tipo:** Texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `orientacion.OBL.1` | Campo obligatorio `orientacion` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:59 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.OBL.2` | Campo obligatorio `orientacion` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:102 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.TIP.1` | - | Tipo y tamaño en BD: texto `VARCHAR(20)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:102 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.LIM.1` | - | Selector cerrado ['NO', 'BUENA', 'REGULAR', 'MALA'] en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección | - | lggColumns.tsx:478 | LGG-CAT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.LIM.2` | Codigo de linea de orientacion invalido | Validación contra catálogo oficial en backend ('N', 'S', 'X') | Revisión Excel (Backend) | Al seleccionar opción o importar texto de celda | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:382 | LGG-CAT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Discrepancia de catálogo: Frontend maneja `['NO', 'BUENA', 'REGULAR', 'MALA']` mientras Backend evalúa `['N', 'S', 'X']` (`lgg_rules.py:382`).
- Comentario: 

**Por verificar:**
- Mapeo de traductor entre las siglas del frontend y las del backend.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.orientacion.001 | | | | | | | |



---

#### `offset` — Desplazamiento Angular OFFSET (°)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Offset` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `offset.OBL.1` | Campo obligatorio `offset` esta vacio | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.OBL.2` | Campo obligatorio `offset` esta vacio | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:103 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:103 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.LIM.1` | Offset angular fuera del rango 0° a 360° | Rango angular 0° a 360° en backend | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:495 | LGG-RNG-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.LIM.2` | - | Clamping reactivo en frontend UI a [0, 360] | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura silenciosamente valores fuera de rango | - | useLggState.ts:339-353 | LGG-RNG-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El frontend no emite advertencia cuando el usuario ingresa un valor fuera de [0, 360], sino que lo satura silenciosamente a 0 o 360.
- Comentario: 

**Por verificar:**
- Si se admiten ángulos negativos para representar orientación antihoraria.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.offset.001 | | | | | | | |



---

#### `tipo_est1` — Estructura Geológica Principal

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.TipoEstructura1ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_est1.OBL.1` | Campo obligatorio `tipo_est1` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:60 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.OBL.2` | Campo obligatorio `tipo_est1` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:135 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.TIP.1` | - | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.TiposEstructura` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:135 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.LIM.1` | - | Selector cerrado en UI con catálogo geológico | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe opciones | - | lggColumns.tsx:494 | LGG-CAT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.LIM.2` | Codigo de tipo de estructura no reconocido | Validación contra catálogo en backend | Revisión Excel (Backend) | Al seleccionar opción o importar texto de celda | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:350 | LGG-CAT-001 | Activa en Excel / Inalcanzable en Web UI (grilla restringe con select) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.TRN.1` | - | Normalización automática de alias histórico 'J' a 'JN' | Revisión Excel (Backend) | Siempre | A Back · transformación silenciosa (`R111`) | - | lgg_rules.py:345 | LGG-CAT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La normalización de 'J' a 'JN' ocurre en el backend; el frontend no avisa al usuario de la conversión.
- Comentario: 

**Por verificar:**
- Lista exhaustiva de códigos oficiales en `dbo.TiposEstructura`.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.tipo_est1.001 | | | | | | | |



---

#### `tipo_est2` — Estructura Geológica Secundaria

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.TipoEstructura2ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_est2.OBL.1` | Campo obligatorio `tipo_est2` esta vacio | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.OBL.2` | Campo obligatorio `tipo_est2` esta vacio | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:136 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.TIP.1` | - | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.TiposEstructura` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:136 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.LIM.1` | - | Selector cerrado en UI con catálogo geológico | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe opciones | - | lggColumns.tsx:502 | LGG-CAT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.LIM.2` | Codigo de tipo de estructura no reconocido | Validación contra catálogo en backend | Revisión Excel (Backend) | Al seleccionar opción o importar texto de celda | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:360 | LGG-CAT-001 | Activa en Excel / Inalcanzable en Web UI (grilla restringe con select) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No se valida si `tipo_est2` es idéntica a `tipo_est1`.
- Comentario: 

**Por verificar:**
- Si la BD permite registrar `tipo_est2` sin haber seleccionado `tipo_est1`.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.tipo_est2.001 | | | | | | | |



---

#### `frac_nat` — Conteo Total de Fracturas Naturales

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 10 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_nat.OBL.1` | Campo obligatorio `frac_nat` esta vacio | Campo obligatorio para guardar corrida; 0 es conteo válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:61 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.OBL.2` | Campo obligatorio `frac_nat` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:130 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.TIP.1` | - | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:130 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.TIP.2` | Conteo de fracturas naturales debe ser un numero entero | Validación de número entero estricto en backend | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:277 | LGG-FRC-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.LIM.1` | Conteo de fracturas naturales no puede ser negativo | No negatividad en conteo de fracturas | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:254 | LGG-RNG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.LIM.2` | - | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura menores a -1 | - | useLggState.ts:335-336, 362-368 | LGG-RNG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.CRU.1` | Suma de fracturas por rango no coincide con el total natural | Suma de fracturas por buzamiento coincide con total natural (buz30 + buz60 + buz90 == frac_nat) | Revisión Excel (Backend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `frac_buz30`, `frac_buz60`, `frac_buz90` <br> Error: `frac_nat` | lgg_rules.py:284-293 | LGG-FRC-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.CRU.2` | - | Indicador visual reactivo alert_fn en rojo si suma de bins no coincide | Grilla UI (Capa C / Implícita) | Siempre | C Front · resalta celda en rojo | Condicion: `frac_buz30`, `frac_buz60`, `frac_buz90` <br> Error: `frac_nat` | lggColumns.tsx:554-569 | LGG-FRC-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.CRU.3` | Discrepancia en suma reportada de fracturas naturales | Consistencia con columna reportada sum_frac_nat en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `sum_frac_nat` <br> Error: `frac_nat` | lgg_rules.py:502 | LGG-FRC-003 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No existe límite superior máximo admisible de fracturas por metro en frontend ni backend (`BRECHA-LGG-002`).
- Comentario: 

**Por verificar:**
- Si `frac_nat = 0` con `rec_m > 0.5m` y `rqd_m = 0` se considera físicamente posible o incoherente.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.frac_nat.001 | | | | | | | |



---

#### `frac_buz30` — Fracturas con Buzamiento < 30°

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumFracBuz30` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_buz30.OBL.1` | Campo obligatorio `frac_buz30` esta vacio | Campo obligatorio para guardar corrida; 0 es conteo válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:62 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.OBL.2` | Campo obligatorio `frac_buz30` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:137 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.TIP.1` | - | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:137 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.TIP.2` | Conteo de fracturas en rango 0-30° debe ser entero | Validación de número entero estricto en backend | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:277 | LGG-FRC-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.LIM.1` | Conteo de fracturas en rango 0-30° no puede ser negativo | No negatividad en conteo de bin 0°-30° | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:256 | LGG-RNG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.CRU.1` | Suma de fracturas por rango no coincide con el total natural | Suma angular de fracturas coincide con total | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `frac_nat.CRU.1` | Condicion: `frac_nat` <br> Error: `frac_buz30` | lgg_rules.py:284-293 | LGG-FRC-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Si el usuario ingresa números decimales en Excel, el backend genera `R137` pero el frontend lo trunca silenciosamente con `parseInt`.
- Comentario: 

**Por verificar:**
- Comportamiento de la UI cuando se pegan celdas con decimales.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.frac_buz30.001 | | | | | | | |



---

#### `frac_buz60` — Fracturas con Buzamiento 30° a 60°

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumFrac30a60` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_buz60.OBL.1` | Campo obligatorio `frac_buz60` esta vacio | Campo obligatorio para guardar corrida; 0 es conteo válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:63 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.OBL.2` | Campo obligatorio `frac_buz60` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:138 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.TIP.1` | - | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:138 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.TIP.2` | Conteo de fracturas en rango 30-60° debe ser entero | Validación de número entero estricto en backend | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:277 | LGG-FRC-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.LIM.1` | Conteo de fracturas en rango 30-60° no puede ser negativo | No negatividad en conteo de bin 30°-60° | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:258 | LGG-RNG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.CRU.1` | Suma de fracturas por rango no coincide con el total natural | Suma angular de fracturas coincide con total | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `frac_nat.CRU.1` | Condicion: `frac_nat` <br> Error: `frac_buz60` | lgg_rules.py:284-293 | LGG-FRC-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Misma discrepancia de truncamiento con decimales que frac_buz30.
- Comentario: 

**Por verificar:**
- Consistencia de nombres de variables entre backend (`NumFrac30a60`) y frontend (`frac_buz60`).

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.frac_buz60.001 | | | | | | | |



---

#### `frac_buz90` — Fracturas con Buzamiento > 60°

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumFracBuz60` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_buz90.OBL.1` | Campo obligatorio `frac_buz90` esta vacio | Campo obligatorio para guardar corrida; 0 es conteo válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:64 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.OBL.2` | Campo obligatorio `frac_buz90` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:139 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.TIP.1` | - | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | - | models.py:139 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.TIP.2` | Conteo de fracturas en rango 60-90° debe ser entero | Validación de número entero estricto en backend | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:277 | LGG-FRC-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.LIM.1` | Conteo de fracturas en rango 60-90° no puede ser negativo | No negatividad en conteo de bin >60° | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:260 | LGG-RNG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.CRU.1` | Suma de fracturas por rango no coincide con el total natural | Suma angular de fracturas coincide con total | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `frac_nat.CRU.1` | Condicion: `frac_nat` <br> Error: `frac_buz90` | lgg_rules.py:284-293 | LGG-FRC-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En BD se denomina `NumFracBuz60` mientras en Frontend se llama `frac_buz90` (rango 60° a 90°).
- Comentario: 

**Por verificar:**
- Claridad documental del nombre de la columna en BD.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.frac_buz90.001 | | | | | | | |



---

### 3.5 Juntas, Rugosidad y Relleno

#### `abertura` — Abertura de Junta / Discontinuidad (mm)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Abertura` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 10 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `abertura.OBL.1` | Campo obligatorio `abertura` esta vacio | Campo obligatorio para guardar corrida; 0mm es valor válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:65 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.OBL.2` | Campo obligatorio `abertura` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:140 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:140 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.LIM.1` | Abertura de junta no puede ser negativa | No negatividad en abertura de junta | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:266 | LGG-RNG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.LIM.2` | - | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura menores a -1 | - | useLggState.ts:336-337, 362-368 | LGG-RNG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.CRU.1` | Espesor de relleno no puede ser mayor a la abertura | Espesor de relleno menor o igual a abertura (espesor <= abertura con excepciones) | Revisión Excel (Backend) | Siempre que se ingrese abertura o espesor | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `espesor`, `tipo_est1` <br> Error: `abertura` | lgg_rules.py:467 | LGG-REL-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.CRU.2` | Inconsistencia de espesor con abertura cero | Inconsistencia de espesor > 0 con abertura <= 0 | Revisión Excel (Backend) | Siempre que se ingrese abertura o espesor | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `espesor` <br> Error: `abertura` | lgg_rules.py:470 | LGG-REL-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.CRU.3` | Abertura declarada sin espesor de relleno | Alerta de abertura > 0 sin espesor declarado | Revisión Excel (Backend) | Siempre que se ingrese abertura o espesor | `ADVERTENCIA` · Muestra alerta visual, permite guardar | Condicion: `espesor`, `relleno1` <br> Error: `abertura` | lgg_rules.py:473 | LGG-REL-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.CRU.4` | - | Indicador visual reactivo alert_abert_rell si hay conflicto abertura vs espesor | Grilla UI (Capa C / Implícita) | Siempre | C Front · resalta celdas en ámbar/rojo | Condicion: `espesor` <br> Error: `abertura` | lggColumns.tsx:683-698 | LGG-REL-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Las reglas de consistencia de abertura (`R108`, `R109`, `R110`) son todas de severidad `ADVERTENCIA` en Frontend; permiten guardar datos discordantes.
- Comentario: 

**Por verificar:**
- Excepciones estructurales en `R108` (p. ej. en fallas o brechas donde espesor puede exceder abertura puntual).

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.abertura.001 | | | | | | | |



---

#### `rugosidad` — Grado de Rugosidad ISRM (1 a 9)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Rugosidad` · **Tipo:** Texto `VARCHAR(50)` / entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rugosidad.OBL.1` | Campo obligatorio `rugosidad` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:66 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.OBL.2` | Campo obligatorio `rugosidad` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:141 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.TIP.1` | - | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:141 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.LIM.1` | Codigo de rugosidad fuera de catalogo ISRM 1-9 | Validación de rango entero ISRM [1, 9] en backend | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:372 | LGG-CAT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.LIM.2` | - | Clamping reactivo en frontend UI a [0, 9] | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura silenciosamente | - | useLggState.ts:322-331 | LGG-CAT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Discrepancia en límite inferior: Backend exige `rugosidad >= 1` (`R113_INV`), pero el clamping de la UI permite `0` (`useLggState.ts:327`).
- Comentario: 

**Por verificar:**
- Si la UI debe corregir el mínimo a 1 en lugar de 0.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.rugosidad.001 | | | | | | | |



---

#### `jrc10` — Coeficiente de Rugosidad JRC Barton (0 a 20)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.JRC10` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `jrc10.OBL.1` | Campo obligatorio `jrc10` esta vacio | Campo obligatorio para guardar corrida; 0 es valor válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:67 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.OBL.2` | Campo obligatorio `jrc10` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:142 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:142 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.LIM.1` | Valor JRC10 fuera del rango valido 0 a 20 | Rango continuo de Barton [0, 20] en backend | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:392-402 | LGG-CAT-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.LIM.2` | - | Clamping reactivo en frontend UI a [0, 20] | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura silenciosamente | - | useLggState.ts:312-321 | LGG-CAT-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Frontend no alerta si el usuario escribe >20, sino que lo satura a 20 silenciosamente.
- Comentario: 

**Por verificar:**
- Consistencia entre JRC10 continuo y el índice de rugosidad discreto ISRM (1-9).

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.jrc10.001 | | | | | | | |



---

#### `relleno1` — Tipo de Mineral de Relleno Primario

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.TipoRelleno1` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `relleno1.OBL.1` | Campo obligatorio `relleno1` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:69 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.OBL.2` | Campo obligatorio `relleno1` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:144 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.TIP.1` | - | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:144 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.LIM.1` | - | Selector cerrado de catálogo mineralógico en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección | - | lggColumns.tsx:658 | LGG-REL-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend no valida que `relleno1` pertenezca a un catálogo cerrado formal.
- Comentario: 

**Por verificar:**
- Si 'LIMPIO' / 'SIN RELLENO' es una opción válida en `relleno1`.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.relleno1.001 | | | | | | | |



---

#### `relleno2` — Tipo de Mineral de Relleno Secundario

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.TipoRelleno2` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `relleno2.OBL.1` | Campo obligatorio `relleno2` esta vacio | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.OBL.2` | Campo obligatorio `relleno2` esta vacio | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:145 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.TIP.1` | - | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:145 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.LIM.1` | - | Selector cerrado de catálogo mineralógico en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección | - | lggColumns.tsx:668 | LGG-REL-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna SIN REGLAS explícitas en backend.
- Comentario: 

**Por verificar:**
- Si la BD admite almacenar relleno2 sin haber registrado relleno1.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.relleno2.001 | | | | | | | |



---

#### `espesor` — Espesor de Mineral de Relleno (mm)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.EspesorRelleno` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 9 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `espesor.OBL.1` | Campo obligatorio `espesor` esta vacio | Campo obligatorio para guardar corrida; 0mm es valor válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:70 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.OBL.2` | Campo obligatorio `espesor` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:146 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.TIP.1` | - | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:146 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.LIM.1` | Espesor de relleno no puede ser negativo | No negatividad en espesor de relleno | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:269 | LGG-RNG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.LIM.2` | - | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura menores a -1 | - | useLggState.ts:336-337, 362-368 | LGG-RNG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.CRU.1` | Espesor de relleno no puede ser mayor a la abertura | Espesor menor o igual a abertura | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `abertura.CRU.1` | Condicion: `abertura`, `tipo_est1` <br> Error: `espesor` | lgg_rules.py:467 | LGG-REL-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.CRU.2` | Inconsistencia de espesor con abertura cero | Inconsistencia espesor con abertura cero | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `abertura.CRU.2` | Condicion: `abertura` <br> Error: `espesor` | lgg_rules.py:470 | LGG-REL-002 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.CRU.3` | Abertura declarada sin espesor de relleno | Alerta de abertura sin espesor | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `abertura.CRU.3` | Condicion: `abertura`, `relleno1` <br> Error: `espesor` | lgg_rules.py:473 | LGG-REL-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Espesor mayor que 0 con relleno 'LIMPIO' o sin relleno no es alertado por ninguna regla específica.
- Comentario: 

**Por verificar:**
- Si `espesor = 0` debe forzarse cuando `relleno1` es 'LIMPIO'.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.espesor.001 | | | | | | | |



---

#### `agua_obs` — Condición de Agua Subterránea Observada

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.PresenciaAgua` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `agua_obs.OBL.1` | Campo obligatorio `agua_obs` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:71 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua_obs.OBL.2` | Campo obligatorio `agua_obs` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua_obs.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:147 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua_obs.TIP.1` | - | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:147 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua_obs.LIM.1` | - | Selector cerrado ['SECO', 'HUMEDO', 'GOTEO', 'FLUJO'] en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección | - | lggColumns.tsx:708 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No existe cruce con el nivel freático medido (`waterTableM`): se puede registrar 'SECO' a profundidades inferiores al nivel freático comprobado.
- Comentario: 

**Por verificar:**
- Si la BD admite sinónimos como 'MOJADO' o si fuerza los cuatro estados estándar.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.agua_obs.001 | | | | | | | |



---

### 3.6 Metadatos y Control Operacional

#### `turno` — Turno de Operación / Perforación (D / N)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Turno` · **Tipo:** Texto `VARCHAR(2)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Valor por defecto 'D' / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `turno.OBL.1` | Campo obligatorio `turno` esta vacio | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | mandatoryRules.ts:72 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.OBL.2` | Campo obligatorio `turno` esta vacio | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:118 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.TIP.1` | - | Tipo y tamaño en BD: texto `VARCHAR(2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:118 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.LIM.1` | Codigo de turno operativo invalido | Catálogo cerrado ['D', 'N'] en backend | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:387 | LGG-CAT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.LIM.2` | - | Selector cerrado ['D', 'N'] en UI | Grilla UI (Capa C / Implícita) | Siempre | C Front · restringe selección | - | lggColumns.tsx:720 | LGG-CAT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.TRN.1` | - | Inicialización automática por defecto en 'D' (Día) | Grilla UI (Capa C / Implícita) | Siempre | C Front · valor por defecto al crear corrida | - | useLggState.ts:60 | LGG-CAT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No se valida alternancia lógica de turnos entre corridas correlativas.
- Comentario: 

**Por verificar:**
- Si la BD admite turnos mixtos o solo 'D' y 'N'.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.turno.001 | | | | | | | |



---

#### `comentarios` — Observaciones de Geotecnia / Perforación

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Comentarios` · **Tipo:** Texto `VARCHAR(MAX)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 4 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `comentarios.OBL.1` | Campo obligatorio `comentarios` esta vacio | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `comentarios.OBL.2` | Campo obligatorio `comentarios` esta vacio | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | - | lgg_rules.py:75 | LGG-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `comentarios.OBL.3` | - | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | - | models.py:149 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `comentarios.TIP.1` | - | Tipo y tamaño en BD: texto libre | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | - | models.py:149 | GEN-BD-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna SIN REGLAS explícitas ni longitud máxima en UI.
- Comentario: 

**Por verificar:**
- Si se admiten caracteres de control o saltos de línea al pegar desde Excel.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.comentarios.001 | | | | | | | |



---

### 3.7 Variables Calculadas y Controles Derivados

#### `perf` — Longitud de Maniobra / Avance Perforado (a - de)

- **Columna en BD:** Atributo derivado en UI / Auditoría Backend (`a - de`) · **Tipo:** Decimal autocalculado `(10,2)` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 2 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `perf.CAL.1` | - | Autocalculado reactivo de avance en grilla UI: perf = a - de | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | - | lggColumns.tsx:184-194 | LGG-TRN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `perf.CRU.1` | Avance reportado no coincide con calculo A - De | Discrepancia entre avance reportado y cálculo A - De en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `de`, `a` <br> Error: `perf` | lgg_rules.py:480 | LGG-TRN-002 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En la grilla UI el avance no es editable directamente; se calcula siempre de la resta de cotas.
- Comentario: 

**Por verificar:**
- Si se persiste en BD en alguna columna desnormalizada o se calcula siempre al vuelo.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.perf.001 | | | | | | | |



---

#### `frf` — Factor de Roca Fracturada (FRF)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.FRF` · **Tipo:** Decimal / Entero `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Autocalculado reactivo en UI / Fórmula oficial en Backend
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 5 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frf.CAL.1` | - | Autocalculado reactivo en UI mediante fórmula aproximada | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | - | lggColumns.tsx:254-259 | LGG-FRF-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.CRU.1` | FRF reportado no coincide con formula geomecanica oficial | Consistencia de FRF con fórmula geomecánica oficial en backend | Revisión Excel (Backend) | Siempre | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `lrf_m` <br> Error: `frf` | lgg_rules.py:432-442 | LGG-FRF-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.TIP.1` | Factor FRF debe ser un numero entero | Validación de valor entero en FRF reportado | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:423 | LGG-FRF-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.LIM.1` | Factor FRF no puede ser negativo | No negatividad en FRF | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | - | lgg_rules.py:418 | LGG-RNG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.EXC.1` | - | Aislamiento de causa raíz: suprime error si insumos son incompletos o negativos | Revisión Excel (Backend) | Cuando rec_m o frac_nat faltan o son negativos | A Back · lógica de supresión (`R130`) | - | lgg_rules.py:410-415 | LGG-FRF-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Discrepancia de fórmula: Frontend calcula `round(frac_nat / rec_m)` mientras backend aplica `floor(round(lrf*100)/5) + 1` (`LGG-FRF-001`).
- Comentario: 

**Por verificar:**
- Definición oficial aprobada por Geotecnia para unificar el cálculo entre Front y Back.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.frf.001 | | | | | | | |



---

#### `rec_pct` — Porcentaje de Recuperación (rec_m / perf * 100)

- **Columna en BD:** Atributo derivado en UI · **Tipo:** Decimal autocalculado `(5,1)%` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo en UI
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 1 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rec_pct.CAL.1` | - | Autocalculado reactivo de porcentaje de recuperación | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | - | lggColumns.tsx:222-235 | LGG-REC-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Si perf = 0, el frontend maneja la división por cero retornando 0% silenciosamente.
- Comentario: 

**Por verificar:**
- Si la BD almacena `rec_pct` o lo calcula en vistas de reporte.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.rec_pct.001 | | | | | | | |



---

#### `rqd_pct` — Porcentaje de RQD (rqd_m / perf * 100)

- **Columna en BD:** Atributo derivado en UI · **Tipo:** Decimal autocalculado `(5,1)%` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo en UI
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 1 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rqd_pct.CAL.1` | - | Autocalculado reactivo de porcentaje RQD | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | - | lggColumns.tsx:237-250 | LGG-REC-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Fórmula calculada sobre avance `perf`, coincidente con la definición estándar de Deere (1964).
- Comentario: 

**Por verificar:**
- Si en formaciones con sobre-perforación se admite `rqd_pct > 100%`.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.rqd_pct.001 | | | | | | | |



---

#### `sum_frags` — Control de Balance de Testigos (rqd + lrf + small)

- **Columna en BD:** Atributo derivado en UI / Auditoría Formato 2026 · **Tipo:** Decimal autocalculado `(10,2)` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo en UI / Excel Formato 2026
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 3 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sum_frags.CAL.1` | - | Autocalculado reactivo en grilla UI de balance de fragmentos | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | - | lggColumns.tsx:285-294 | LGG-REC-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `sum_frags.CRU.1` | Discrepancia en suma reportada de fragmentos | Discrepancia en suma reportada de fragmentos en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `rqd_m`, `lrf_m`, `small_frag_m` <br> Error: `sum_frags` | lgg_rules.py:482 | LGG-REC-006 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `sum_frags.CRU.2` | Suma reportada de fragmentos excede avance perforado | Suma de fragmentos reportada excede avance en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `perf` <br> Error: `sum_frags` | lgg_rules.py:485 | LGG-REC-006 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El formato 2026 incluye una columna física en Excel para la suma declarada, la cual no existe en la grilla web.
- Comentario: 

**Por verificar:**
- Si la columna reportada debe incorporarse a la vista web para compatibilidad.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.sum_frags.001 | | | | | | | |



---

#### `sum_frac_buz` — Balance Angular de Fracturas (buz30 + buz60 + buz90)

- **Columna en BD:** Atributo derivado en UI · **Tipo:** Entero autocalculado `INT` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo en UI
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 1 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sum_frac_buz.CAL.1` | - | Autocalculado reactivo de la suma de los tres bins angulares de fracturas | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | - | lggColumns.tsx:540-552 | LGG-FRC-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Permite contrastar visualmente la suma con `frac_nat` en tiempo real.
- Comentario: 

**Por verificar:**
- Si la UI debe autocompletar `frac_nat` con este valor o mantener ingreso manual.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.sum_frac_buz.001 | | | | | | | |



---

#### `rmr76_89` — Puntuaciones y Clasificación Geomecánica RMR 76 / 89

- **Columna en BD:** Atributo derivado en UI / Reglas Heurísticas Backend · **Tipo:** Score numérico `[0, 100]` y clase geomecánica I a V · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado en UI (`useLggState.ts`) / Heurísticas de auditoría (`heavy_rules.py`)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 2 decididas

| ID | Nombre | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Relacion | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rmr.CAL.1` | Zona triturada continua sin estructura mayor correspondiente | Detección contextual de zona triturada continua sin estructura mayor | Auditoría Pesada (Backend) | Solo en pipeline de auditoría pesada por lotes (multi-corrida) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `Logueo Estructural` <br> Error: `lrf_m` | heavy_rules.py:126-174 | LGG-HVY-001 | **Auditoría pesada (no corre al guardar ni al cargar Excel regular)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr.CAL.2` | Caida abrupta de competencia en litologia homogenea | Detección contextual de caída abrupta de competencia en litología homogénea | Auditoría Pesada (Backend) | Solo en pipeline de auditoría pesada por lotes (multi-corrida) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | Condicion: `lito1`, `perf` <br> Error: `rqd_m` | heavy_rules.py:177-224 | LGG-HVY-002 | **Auditoría pesada (no corre al guardar ni al cargar Excel regular)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Las heurísticas contextuales pesadas (`R_HVY_CRUSHED_ZONE` y `R_HVY_COMPETENCE_DROP`) corren solo en auditoría masiva backend y no en tiempo real en la UI.
- Comentario: 

**Por verificar:**
- Si las advertencias heurísticas deben incorporarse como avisos no bloqueantes en la grilla.

**Considerar nuevas reglas:**
| Dónde operaría | Nombre | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | Código(s) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
|  |  |  |  |  | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado |  | - |

**Registro COD**

| Código | Nombre | Capa | Severidad | Origen |
| :--- | :--- | :--- | :--- | :--- |
| - | - | - | - | - |

**Casos de prueba**

| ID | Valores | Precondiciones | Código error | Nombre error | Capa | Severidad | Nota |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC.rmr76_89.001 | | | | | | | |



---

## APÉNDICE A. FICHAS DE DETALLE (SIN DECISIÓN)

Cada ficha explica una regla con su condición exacta, mensaje literal, efecto y tests. La decisión se toma en las hojas de columna.

---

### LGG-ESP-001: Ruptura de Continuidad Espacial de Corridas (Brecha / Gap: de[i] > a[i-1])

**Usado en filas de hoja:** `de.CRU.1`

**Usado en filas de hoja:** `de.CRU.1`

**Usado en filas de hoja:** `de.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `de` (`dbo.LogueoGeotecnicoGeneral.IntervaloDe`).
- **Columnas Relacionadas:** `a` de la corrida inmediatamente anterior (`dbo.LogueoGeotecnicoGeneral.IntervaloA`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `de` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-de` en la fila afectada.

**2. Definición Global y Dependencias**
- **Descripción:** La cota inicial `de:` de una corrida no puede ser mayor que la cota final `a:` de la corrida anterior, asegurando que no existan tramos vacíos o brechas no documentadas en el sondaje.
- **Dependencias:** Requiere la existencia de una corrida previa con cota final `a` válida.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:295](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L295) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `(de - prev_a) > 0.001` | `"Ruptura de continuidad espacial detectada. Datos evaluados -> Profundidad de inicio 'De': {de}m, Profundidad final anterior 'A': {prev_a}m (Brecha calculada: {diff}m)."` | Registra anomalía `R122` en auditoría | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:224](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L224) | `RULES['LGG_CONTINUIDAD_ESPACIAL'].evalua` | `CRITICA` | `Math.abs(de - prevA) > 0.001` (para el caso de brecha `de > prevA`) | `"Ruptura de continuidad espacial: 'de:' ({de}m) debe ser igual al 'a:' del tramo anterior ({prevA}m)."` | Resalta celda en rojo; **bloquea el guardado** ([SaveConfirmModal.tsx:70](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L70)) | **MISMA INTENCIÓN, CONDICIÓN DISTINTA** (Front usa valor absoluto agrupando brecha y solapamiento; Back separa `R122` de `R122_OVERLAP`) |

**4. Relacionadas (no equivalentes)**
- `LGG-ESP-002`: Solapamiento espacial (`R122_OVERLAP`).
- `LGG-GEO-001`: Avance positivo (`a > de`).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:54](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L54) y [backend/tests/test_duplicates_rules.py:85-98](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py#L85-L98) (`test_lgg_spatial_continuity_gap_vs_overlap`).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-ESP-001` agrupando brechas y solapamientos.
- *v2.3:* Desagregada de `LGG-ESP-002` (solapamiento).

---

---

---

---

### LGG-ESP-002: Solapamiento Espacial entre Corridas Consecutivas (Traslape / Overlap: de[i] < a[i-1])

**Usado en filas de hoja:** `de.CRU.2`

**Usado en filas de hoja:** `de.CRU.2`

**Usado en filas de hoja:** `de.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `de` (`dbo.LogueoGeotecnicoGeneral.IntervaloDe`).
- **Columnas Relacionadas:** `a` de la corrida previa (`dbo.LogueoGeotecnicoGeneral.IntervaloA`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `de` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-de` en la fila afectada.

**2. Definición Global y Dependencias**
- **Descripción:** La cota inicial `de:` de una corrida no puede ser menor a la cota final `a:` de la corrida anterior, evitando la doble medición o traslape de un mismo tramo de testigo en el sondaje.
- **Dependencias:** Corrida previa con cota `a` válida.
- **Estado Actual:** Activa en Backend (`R122_OVERLAP`) y cubierta en Frontend por `LGG_CONTINUIDAD_ESPACIAL`.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:293](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L293) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `(de - prev_a) < -0.001` | `"Intervalo solapado o traslape espacial detectado. Datos evaluados -> Profundidad de inicio 'De': {de}m, Profundidad final anterior 'A': {prev_a}m (Solapamiento de {overlap}m medido dos veces)."` | Registra anomalía `R122_OVERLAP` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-ESP-001`: Ruptura de continuidad por brecha (`R122`).
- `LGG_CONTINUIDAD_ESPACIAL`: Regla frontend en [qaQcRules.ts:224](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L224) que abarca tanto traslapes como brechas bajo una sola condición simétrica (`Math.abs(de - prevA) > 0.001`).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_duplicates_rules.py:75-84](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py#L75-L84) (evalúa específicamente que `de < prev_a` active `R122_OVERLAP` y no `R122`).
- *Frontend:* N/A (cubierta indirectamente por tests de continuidad).

**6. Control de Cambios**
- *v2.0:* Omitida como ficha atómica independiente.
- *v2.3:* Creada ficha atómica `LGG-ESP-002` respaldada por `lgg_rules.py:293`.

---

---

---

---

### LGG-DUP-001: Número de Corrida Duplicado en el Mismo Taladro

**Usado en filas de hoja:** `corrida.UNI.1`

**Usado en filas de hoja:** `corrida.UNI.1`

**Usado en filas de hoja:** `corrida.UNI.1`

**1. Identificación y Columnas**
- **Columna Principal:** `corrida` (`dbo.LogueoGeotecnicoGeneral.NumeroRegistro`).
- **Columnas Relacionadas:** `taladro` (`SondajeID`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `corrida` en auditoría.
  - *Frontend:* N/A (en frontend la grilla indexa por `originalIndex + 1`).

**2. Definición Global y Dependencias**
- **Descripción:** Cada corrida dentro de un mismo sondaje debe tener un identificador correlativo numérico único. Se alerta cuando un número de corrida se repite en el mismo taladro.
- **Dependencias:** Registros de corrida con número entero > 0.
- **Estado Actual:** Activa en Backend (`R100_DUP_CORRIDA`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:217](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L217) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `c_num in seen_corridas_by_taladro` | `"Número de corrida duplicado: La corrida #{c_num} se encuentra registrada más de una vez en el taladro '{taladro}' (registrada previamente en la fila {prev_row})."` | Registra anomalía `R100_DUP_CORRIDA` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-TRN-003`: Generador correlativo reactivo de corridas en UI (`useLggState.ts:231`).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_duplicates_rules.py:20-55](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py#L20-L55) (`test_lgg_corrida_duplicada_detection`).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-DUP-001`.

---

---

---

---

### LGG-GEO-001: Longitud de Corrida Perforada Estrictamente Positiva (a > de)

**Usado en filas de hoja:** `de.CRU.3`, `a.CRU.1`

**Usado en filas de hoja:** `de.CRU.3`, `a.CRU.1`

**Usado en filas de hoja:** `de.CRU.3`, `a.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `a` (`dbo.LogueoGeotecnicoGeneral.IntervaloA`).
- **Columnas Relacionadas:** `de` (`dbo.LogueoGeotecnicoGeneral.IntervaloDe`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `a` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-a`.

**2. Definición Global y Dependencias**
- **Descripción:** La cota final `a:` de cada corrida debe ser estrictamente mayor a su cota inicial `de:`, garantizando un avance perforado positivo (`perf = a - de > 0`).
- **Dependencias:** Valores numéricos en `de` y `a`.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:302](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L302) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `round(a - de, 2) <= 0` | `"Longitud de corrida perforada debe ser positiva. Datos evaluados -> De: {de}m, A: {a}m, Avance calculado: {perf}m."` | Registra anomalía `R101` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:80](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L80) | `validate_row_qaqc` | `CRITICA` | `perf <= 0` | `"Profundidad final ({a}m) debe ser mayor a la inicial ({de}m)."` | Alerta crítica de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:240](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L240) | `RULES['LGG_A_MAYOR_DE'].evalua` | `CRITICA` | `a <= de` | `"Profundidad 'a' ({a}m) debe ser mayor que 'de' ({de}m)."` | Contorno rojo; **bloquea el guardado** ([SaveConfirmModal.tsx:70](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L70)) | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-GEO-002`: Límite máximo de perforación (1.6m).
- `LGG-TRN-002`: Autocalculado de avance `perf`.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:53](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L53).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-GEO-001`.
- *v2.3:* Añadida manifestación de `validator.py:80`.

---

---

---

---

### LGG-GEO-002: Límite Operacional Máximo de Perforación por Corrida (1.60 m)

**Usado en filas de hoja:** `a.CRU.2`

**Usado en filas de hoja:** `a.CRU.2`

**Usado en filas de hoja:** `a.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `a` (`dbo.LogueoGeotecnicoGeneral.IntervaloA`).
- **Columnas Relacionadas:** `de`, `perf` (`a - de`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `a` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-a`.

**2. Definición Global y Dependencias**
- **Descripción:** La longitud de perforación de una corrida no puede exceder el límite operativo crítico de 1.60 metros, correspondiente al largo estándar del tubo interior portatestigo (core barrel).
- **Dependencias:** Cotas `de` y `a`.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:305](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L305) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `not skip_max_advance and perf > 1.6` | `"Longitud de corrida perforada ({perf}m) excede el límite crítico de 1.6m."` | Registra anomalía `R102` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:82](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L82) | `validate_row_qaqc` | `CRITICA` | `perf > 1.6` | `"La longitud de corrida ({perf}m) excede el límite máximo de perforación de 1.6m."` | Alerta crítica de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:253](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L253) | `RULES['LGG_PERF_MAXIMO_1_6'].evalua` | `CRITICA` | `perf > 1.6` | `"Longitud de corrida ({perf}m) excede el límite crítico de 1.6m."` | Contorno rojo; **bloquea el guardado** | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-GEO-001`: Avance positivo.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:51](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L51).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-GEO-002`.
- *v2.3:* Verificada con líneas exactas en `lgg_rules.py:305` y `validator.py:82`.

---

---

---

---

### LGG-REC-001: Longitud Recuperada Menor o Igual al Avance Perforado (rec_m <= perf)

**Usado en filas de hoja:** `rec_m.CRU.1`, `rec_m.CRU.2`, `rec_pct.CAL.1`

**Usado en filas de hoja:** `rec_m.CRU.1`, `rec_m.CRU.2`, `rec_pct.CAL.1`

**Usado en filas de hoja:** `rec_m.CRU.1`, `rec_m.CRU.2`, `rec_pct.CAL.1`

**1. Identificación y Columnas**
- **Columna Principal:** `rec_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRecuperada`).
- **Columnas Relacionadas:** `perf` (`a - de`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `rec_m` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-rec_m` y columna visual `alert_sum_control`.

**2. Definición Global y Dependencias**
- **Descripción:** La longitud de testigo recuperada (`rec_m`) no puede superar físicamente el avance perforado de la corrida (`perf`), asegurando el principio de conservación de masa de roca.
- **Dependencias:** Medición de `rec_m` y avance `perf`.
- **Estado Actual:** Activa en Backend, Frontend QAQC y UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:308](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L308) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `round(rec_m, 4) > round(perf, 4)` | `"La longitud recuperada es mayor que el avance perforado. Datos evaluados -> Recuperada: {rec_m}m, Avance de corrida: {perf}m (De: {de}m, A: {a}m)."` | Registra anomalía `R103` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:85](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L85) | `validate_row_qaqc` | `CRITICA` | `rec_m > perf` | `"Longitud recuperada ({rec_m}m) es físicamente mayor que la perforada ({perf}m)."` | Alerta crítica de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:267](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L267) | `RULES['LGG_REC_EXCEDE_PERF'].evalua` | `CRITICA` | `rec > perf` | `"Longitud recuperada ({rec}m) es mayor que el avance perforado ({perf}m)."` | Contorno rojo; **bloquea el guardado** | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [lggColumns.tsx:201-216](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/lggColumns.tsx#L201-L216) | `renderCell` (`alert_sum_control`) | N/A (Indicador visual) | `rec > perf` | `"La longitud recuperada supera el avance"` (tooltip) | Muestra icono de cruz roja en columna `Perf./LR` | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-REC-002`: RQD excede recuperación.
- `LGG-REC-004`: Suma de fragmentos supera avance.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:52](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L52).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L90).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-FRO-001`.
- *v2.3:* Renombrada a `LGG-REC-001`; eliminadas citas a `LggSpreadsheet.tsx` e incorporada la manifestación real de `alert_sum_control` en `lggColumns.tsx:201`.

---

---

---

---

### LGG-REC-002: Metraje RQD Menor o Igual a la Longitud Recuperada (rqd_m <= rec_m)

**Usado en filas de hoja:** `rqd_m.CRU.1`, `rqd_pct.CAL.1`

**Usado en filas de hoja:** `rqd_m.CRU.1`, `rqd_pct.CAL.1`

**Usado en filas de hoja:** `rqd_m.CRU.1`, `rqd_pct.CAL.1`

**1. Identificación y Columnas**
- **Columna Principal:** `rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).
- **Columnas Relacionadas:** `rec_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRecuperada`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `rqd_m` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-rqd_m`.

**2. Definición Global y Dependencias**
- **Descripción:** Los fragmentos de roca sana mayores o iguales a 10 cm que conforman el RQD constituyen un subconjunto dimensional de la roca recuperada, por lo que `rqd_m` no puede exceder `rec_m`.
- **Dependencias:** Medición de `rqd_m` y `rec_m`.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:309](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L309) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `round(rqd_m, 4) > round(rec_m, 4)` | `"Metraje RQD es mayor que la longitud recuperada. Datos evaluados -> RQD: {rqd_m}m, Recuperada: {rec_m}m, Avance de corrida: {perf}m (De: {de}m, A: {a}m)."` | Registra anomalía `R104` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:88](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L88) | `validate_row_qaqc` | `CRITICA` | `rqd_m > rec_m` | `"El metraje de RQD ({rqd_m}m) no puede ser mayor que la longitud recuperada ({rec_m}m)."` | Alerta crítica de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:281](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L281) | `RULES['LGG_RQD_EXCEDE_REC'].evalua` | `CRITICA` | `rqd > rec` | `"RQD ({rqd}m) es mayor que la longitud recuperada ({rec}m)."` | Contorno rojo; **bloquea el guardado** | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-REC-001`: Recuperación excede avance.
- `LGG-REC-003`: LRF excede recuperación.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:43](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L43).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-FRO-002`.
- *v2.3:* Renombrada a `LGG-REC-002`.

---

---

---

---

### LGG-REC-003: Longitud de Roca Fracturada Menor o Igual a la Recuperación (lrf_m <= rec_m)

**Usado en filas de hoja:** `lrf_m.CRU.1`

**Usado en filas de hoja:** `lrf_m.CRU.1`

**Usado en filas de hoja:** `lrf_m.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `lrf_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada`).
- **Columnas Relacionadas:** `rec_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRecuperada`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `lrf_m` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-lrf_m`.

**2. Definición Global y Dependencias**
- **Descripción:** La longitud acumulada de tramos intensamente fracturados (`lrf_m`) no puede superar físicamente la longitud total de testigo recuperado (`rec_m`).
- **Dependencias:** Medición de `lrf_m` y `rec_m`.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:311](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L311) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `round(lrf_m, 4) > round(rec_m, 4)` | `"La longitud de roca fracturada LRF es mayor que la longitud recuperada. Datos evaluados -> LRF: {lrf_m}m, Recuperada: {rec_m}m, Avance de corrida: {perf}m (De: {de}m, A: {a}m)."` | Registra anomalía `R105` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:91](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L91) | `validate_row_qaqc` | `CRITICA` | `lrf_m > rec_m` | `"La longitud de roca fracturada LRF ({lrf_m}m) no puede ser mayor que la longitud recuperada ({rec_m}m)."` | Alerta crítica de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:295](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L295) | `RULES['LGG_LRF_EXCEDE_REC'].evalua` | `CRITICA` | `lrf > rec` | `"Longitud de roca fracturada LRF ({lrf}m) es mayor que la longitud recuperada ({rec}m)."` | Contorno rojo; **bloquea el guardado** | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-REC-002`: RQD excede recuperación.
- `LGG-FRF-001`: Inferencia de FRF a partir de LRF.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:43](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L43).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-FRO-003`.
- *v2.3:* Renombrada a `LGG-REC-003`.

---

---

---

---

### LGG-REC-004: Suma Dimensional de Fragmentos Físicos Menor o Igual al Avance Perforado (rqd + lrf + small <= perf)

**Usado en filas de hoja:** `small_frag_m.CRU.1`

**Usado en filas de hoja:** `small_frag_m.CRU.1`

**Usado en filas de hoja:** `small_frag_m.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).
- **Columnas Relacionadas:** `lrf_m`, `small_frag_m`, `perf` (`a - de`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `rqd_m` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-rqd_m`.

**2. Definición Global y Dependencias**
- **Descripción:** La suma total de los tres tipos de fragmentos medidos en el testigo (`RQD` + `LRF` + `Fragmentos < 10 cm`) no puede superar físicamente el avance perforado de la corrida (`perf = a - de`).
- **Dependencias:** Medición de `rqd_m`, `lrf_m`, `small_frag_m` y avance `perf`.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:318](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L318) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `round(sum_frags, 4) > round(perf, 4)` | `"La suma de fragmentos físicos supera el avance perforado. Datos evaluados -> Suma de fragmentos: {sum_frags}m (RQD: {rqd_m}m + LRF: {lrf_m}m + <10cm: {small_frag_m}m), Avance de corrida: {perf}m (De: {de}m, A: {a}m), Longitud Recuperada: {rec_m}m."` | Registra anomalía `R106` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:95](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L95) | `validate_row_qaqc` | `CRITICA` | `sum_frags > perf` | `"La suma de fragmentos físicos ({sum_frags}m) supera el avance total de la corrida ({perf}m)."` | Alerta crítica de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:312](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L312) | `RULES['LGG_SUMA_FRAGMENTOS_EXCEDE_PERF'].evalua` | `CRITICA` | `sum > perf` | `"La suma de fragmentos ({sum}m) supera el avance perforado ({perf}m)."` | Contorno rojo; **bloquea el guardado** | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-REC-005`: Suma de fragmentos excede longitud recuperada (`R106B`).
- `LGG-REC-006`: Discrepancia en suma reportada en formato 2026 (`R151`, `R152`).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:43](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L43).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-FRO-004` mezclando contraste con avance y con recuperación.
- *v2.3:* Desagregada de `LGG-REC-005` (`R106B`).

---

---

---

---

### LGG-REC-005: Suma Dimensional de Fragmentos Físicos Menor o Igual a la Recuperación (rqd + lrf + small <= rec_m + 0.02)

**Usado en filas de hoja:** `small_frag_m.CRU.2`, `small_frag_m.CRU.3`, `sum_frags.CAL.1`

**Usado en filas de hoja:** `small_frag_m.CRU.2`, `small_frag_m.CRU.3`, `sum_frags.CAL.1`

**Usado en filas de hoja:** `small_frag_m.CRU.2`, `small_frag_m.CRU.3`, `sum_frags.CAL.1`

**1. Identificación y Columnas**
- **Columna Principal:** `rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).
- **Columnas Relacionadas:** `lrf_m`, `small_frag_m`, `rec_m`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `rqd_m` en fila de auditoría.
  - *Frontend:* Columna visual `sum_control_check` (`LR/RQD + LRF`).

**2. Definición Global y Dependencias**
- **Descripción:** La suma total de fragmentos físicos (`RQD` + `LRF` + `<10cm`) no puede exceder la longitud recuperada (`rec_m`), admitiendo una tolerancia de 0.02 metros por dilatación o reacomodo mecánico de piezas.
- **Dependencias:** Medición de fragmentos y `rec_m`.
- **Estado Actual:** Activa en Backend (`R106B`) y UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:316](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L316) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `round(sum_frags, 2) > round(rec_m, 2) + 0.02` | `"La suma de fragmentos físicos supera la longitud recuperada. Datos evaluados -> Suma: {sum_frags}m (RQD: {rqd_m}m + LRF: {lrf_m}m + <10cm: {small_frag_m}m), Longitud Recuperada: {rec_m}m, Avance de corrida: {perf}m (De: {de}m, A: {a}m)."` | Registra anomalía `R106B` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |
| **C (Frontend UI)** | [lggColumns.tsx:296-309](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/lggColumns.tsx#L296-L309) | `renderCell` (`sum_control_check`) | N/A (Indicador visual) | `sum > perf \|\| row.rqd_m > rec` | `"La sumatoria física no coincide con la recuperación o avance"` (tooltip) |

**4. Relacionadas (no equivalentes)**
- `LGG-REC-004`: Suma de fragmentos supera avance (`R106`).

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en `test_rule_engine.py:43`.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Fusionada dentro de `LGG-FRO-004`.
- *v2.3:* Creada como ficha atómica `LGG-REC-005` para el código específico `R106B`.

---

---

---

---

### LGG-REC-006: Validación de Suma Total de Testigos Reportada en Formato 2026 (sum_frags_total)

**Usado en filas de hoja:** `sum_frags.CRU.1`, `sum_frags.CRU.2`

**Usado en filas de hoja:** `sum_frags.CRU.1`, `sum_frags.CRU.2`

**Usado en filas de hoja:** `sum_frags.CRU.1`, `sum_frags.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `sum_frags_total` (`Columna Excel LGG 2026`).
- **Columnas Relacionadas:** `rqd_m`, `lrf_m`, `small_frag_m`, `perf`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `sum_frags_total` en auditoría.
  - *Frontend:* N/A (columna virtual autocalculada en grilla).

**2. Definición Global y Dependencias**
- **Descripción:** En plantillas Excel de formato 2026 que incorporan la columna explícita `sum_frags_total`, se valida que dicha columna coincida con la sumatoria aritmética de sus componentes (`RQD + LRF + Small Frags`) y que no exceda el avance perforado de la corrida.
- **Dependencias:** Formato 2026 activado (`ctx.is_2026 = True`).
- **Estado Actual:** Activa en Backend (`R151`, `R152`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:335](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L335) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `abs(sum_frags_col - calc_sum) > 0.01` | `"La suma de fragmentos ({sum_frags_col}m) no coincide con RQD+LRF+Frag<10cm ({calc_sum}m)."` | Registra anomalía `R151` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |
| **A (Backend)** | [lgg_rules.py:339](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L339) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `round(sum_frags_col, 4) > round(calc_perf, 4)` | `"La suma de fragmentos ({sum_frags_col}m) excede el avance perforado ({calc_perf}m)."` | Registra anomalía `R152` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**Decisiones acopladas:**
- Los códigos `R151` y `R152` validan dos facetas de la misma columna física reportada en Excel 2026 (`sum_frags_total`): coincidencia con la suma de insumos y no exceder el avance.

**4. Relacionadas (no equivalentes)**
- `LGG-REC-004`: Validación directa entre insumos calculados y avance (`R106`).

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de formato 2026.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-REC-006`.

---

---

---

---

### LGG-FRC-001: Suma de Fracturas por Rango de Buzamiento Coincide con Total Natural (buz30 + buz60 + buz90 == frac_nat)

**Usado en filas de hoja:** `frac_nat.CRU.1`, `frac_nat.CRU.2`, `frac_buz30.CRU.1`, `frac_buz60.CRU.1`, `frac_buz90.CRU.1`, `sum_frac_buz.CAL.1`

**Usado en filas de hoja:** `frac_nat.CRU.1`, `frac_nat.CRU.2`, `frac_buz30.CRU.1`, `frac_buz60.CRU.1`, `frac_buz90.CRU.1`, `sum_frac_buz.CAL.1`

**Usado en filas de hoja:** `frac_nat.CRU.1`, `frac_nat.CRU.2`, `frac_buz30.CRU.1`, `frac_buz60.CRU.1`, `frac_buz90.CRU.1`, `sum_frac_buz.CAL.1`

**1. Identificación y Columnas**
- **Columna Principal:** `frac_nat` (`dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales`).
- **Columnas Relacionadas:** `frac_buz30`, `frac_buz60`, `frac_buz90` (`NumFracBuz30`, `NumFrac30a60`, `NumFracBuz60`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `frac_nat` en auditoría.
  - *Frontend:* Celda `lgg-cell-frac_nat` y columna visual `alert_fn`.

**2. Definición Global y Dependencias**
- **Descripción:** La suma aritmética de las fracturas naturales clasificadas en los tres rangos angulares de buzamiento (`Buz < 30°`, `30°-60°`, `Buz > 60°`) debe coincidir exactamente con el total de fracturas naturales registradas en la corrida (`frac_nat`).
- **Dependencias:** Medición de `frac_nat`, `frac_buz30`, `frac_buz60` y `frac_buz90`.
- **Estado Actual:** Activa en Backend, Frontend QAQC y UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:404](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L404) | `LGG_FracturesAndFRFRule.evaluate` | `ADVERTENCIA` | `sum_bins != fn` | `"La sumatoria de fracturas por buzamiento no coincide con el conteo general. Datos evaluados -> Conteo General (Frac_Nat): {fn}, Suma por buzamiento: {sum_bins} (Buz <30°: {b30} + 30°-60°: {b60} + >60°: {b90})."` | Registra anomalía `R107` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:99](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L99) | `validate_row_qaqc` | `ADVERTENCIA` | `sum_bins != frac_nat` | `"La suma de fracturas naturales clasificadas por buzamiento ({sum_bins}) no coincide con el conteo general ({frac_nat})."` | Alerta de advertencia en ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:328](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L328) | `RULES['LGG_BUZAMIENTOS_NO_COINCIDEN'].evalua` | `ADVERTENCIA` | `sumBins !== fn` | `"La suma de fracturas por buzamiento ({sumBins}) no coincide con el conteo general ({fn})."` | Distintivo ámbar; **permite guardar** | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [lggColumns.tsx:554-569](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/lggColumns.tsx#L554-L569) | `renderCell` (`alert_fn`) | N/A (Indicador visual) | `sum !== (row.frac_nat \|\| 0)` | `"La sumatoria no coincide con Frac Nat"` (tooltip) |

**4. Relacionadas (no equivalentes)**
- `LGG-FRC-002`: Enteros en fracturas (`R137`).
- `LGG-FRC-003`: Validación de sum_frac_nat en formato 2026 (`R155`).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:70](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L70).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-FRC-001`.
- *v2.3:* Añadida manifestación visual de `alert_fn` en `lggColumns.tsx:554` y línea exacta de `validator.py:99`.

---

---

---

---

### LGG-FRC-002: Validación de Número Entero en Conteos de Fracturas Naturales y Bins

**Usado en filas de hoja:** `frac_nat.TIP.2`, `frac_buz30.TIP.2`, `frac_buz60.TIP.2`, `frac_buz90.TIP.2`

**Usado en filas de hoja:** `frac_nat.TIP.2`, `frac_buz30.TIP.2`, `frac_buz60.TIP.2`, `frac_buz90.TIP.2`

**Usado en filas de hoja:** `frac_nat.TIP.2`, `frac_buz30.TIP.2`, `frac_buz60.TIP.2`, `frac_buz90.TIP.2`

**1. Identificación y Columnas**
- **Columna Principal:** `frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`.
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columnas de fracturas en auditoría.
  - *Frontend:* N/A (UI parsea como entero).

**2. Definición Global y Dependencias**
- **Descripción:** Toda medición de fracturamiento corresponde a entidades físicas discretas contables, por lo que los valores no pueden contener fracciones decimales.
- **Dependencias:** Valores ingresados en `frac_nat`, `frac_buz30`, `frac_buz60` o `frac_buz90`.
- **Estado Actual:** Activa en Backend (`R137`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:281](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L281) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `val_raw is not None and val_raw != -1 and not f_val.is_integer()` | `"El campo '{key}' ({val_raw}) debe ser un número entero."` | Registra anomalía `R137` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-RNG-002`: No negatividad en fracturas.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de tipado y parsing.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Mencionada genéricamente sin ficha independiente.
- *v2.3:* Creada ficha atómica `LGG-FRC-002`.

---

---

---

---

### LGG-FRC-003: Validación de Columna Reportada sum_frac_nat vs Conteo General en Formato 2026 (R155)

**Usado en filas de hoja:** `frac_nat.CRU.3`

**Usado en filas de hoja:** `frac_nat.CRU.3`

**Usado en filas de hoja:** `frac_nat.CRU.3`

**1. Identificación y Columnas**
- **Columna Principal:** `sum_frac_nat` (`Columna Excel LGG 2026`).
- **Columnas Relacionadas:** `frac_nat`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `sum_frac_nat` en auditoría.
  - *Frontend:* N/A (autocalculado en frontend).

**2. Definición Global y Dependencias**
- **Descripción:** En plantillas Excel de formato 2026 que incorporan la columna explícita `sum_frac_nat`, se valida que el valor reportado coincida exactamente con el conteo general de fracturas naturales `frac_nat`.
- **Dependencias:** Formato 2026 activado (`ctx.is_2026 = True`).
- **Estado Actual:** Activa en Backend (`R155`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:362](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L362) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `sum_fn_val is not None and frac_nat is not None and sum_fn_val != frac_nat` | `"La suma de fracturas naturales ({sum_fn_val}) no coincide con el número de fracturas naturales registrado ({frac_nat})."` | Registra anomalía `R155` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-FRC-001`: Suma de bins de buzamiento vs fracturas naturales (`R107`).

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de formato 2026.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-FRC-003`.

---

---

---

---

### LGG-FRF-001: Consistencia de FRF con Fórmula Oficial Geomecánica (floor(round(lrf*100)/5) + 1)

**Usado en filas de hoja:** `frf.CAL.1`, `frf.CRU.1`

**Usado en filas de hoja:** `frf.CAL.1`, `frf.CRU.1`

**Usado en filas de hoja:** `frf.CAL.1`, `frf.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `frf` (`dbo.LogueoGeotecnicoGeneral.FRF`).
- **Columnas Relacionadas:** `lrf_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `frf` en fila de auditoría.
  - *Frontend:* Celda `frf` en grilla (tooltip de fórmula).

**2. Definición Global y Dependencias**
- **Descripción:** El Factor de Roca Fracturada (FRF) se calcula mediante la fórmula institucional estándar: si `lrf_m > 0`, `FRF = PISO( REDONDEAR(lrf_m * 100) / 5 ) + 1`; si `lrf_m == 0`, `FRF = 0`. El valor provisto en hojas Excel no puede diferir de este resultado matemático.
- **Dependencias:** Medición de `lrf_m`.
- **Estado Actual:** Activa en Backend (`R120`) y UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:428](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L428) | `LGG_FracturesAndFRFRule.evaluate` | `ALERTA` | `frf_val != calc_frf` donde `calc_frf = math.floor(round(lrf_m * 100) / 5) + 1 if lrf_m > 0 else 0` | `"El valor de FRF ({frf_val}) no coincide con el calculado por la fórmula: FRF = PISO( REDOND(LRF * 100) / 5 ) + 1 (si LRF > 0, sino 0). Calculado: {calc_frf} basado en LRF ({lrf_m}m)."` | Registra anomalía `R120` en auditoría | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [lggColumns.tsx:254-259](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/lggColumns.tsx#L254-L259) | `renderCell` (`frf`) | N/A (Autocalculado UI) | `lrf > 0 ? Math.floor(Math.round(lrf * 100) / 5) + 1 : 0` | Muestra valor y fórmula en tooltip reactivo | Infiere y muestra automáticamente el FRF | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-FRF-002`: Entero en FRF (`R119`).
- `LGG-FRF-003`: Causa raíz en insumos incompletos (`R130`).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:69](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L69) (`test_lgg_frf_formula`).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Mencionada en `LGG-IMP-003`.
- *v2.3:* Reestructurada como ficha atómica `LGG-FRF-001` con manifestación backend `R120` y frontend UI.

---

---

---

---

### LGG-FRF-002: Valor de FRF Debe Ser un Número Entero (R119)

**Usado en filas de hoja:** `frf.TIP.1`

**Usado en filas de hoja:** `frf.TIP.1`

**Usado en filas de hoja:** `frf.TIP.1`

**1. Identificación y Columnas**
- **Columna Principal:** `frf` (`dbo.LogueoGeotecnicoGeneral.FRF`).
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `frf` en auditoría.
  - *Frontend:* N/A (UI autocalcula entero).

**2. Definición Global y Dependencias**
- **Descripción:** Por definición física y geomecánica, el Factor de Roca Fracturada es un número de conteo adimensional entero, por lo que no puede contener decimales.
- **Dependencias:** Valor numérico en `frf`.
- **Estado Actual:** Activa en Backend (`R119`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:422](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L422) | `LGG_FracturesAndFRFRule.evaluate` | `ALERTA` | `not f_frf.is_integer()` | `"El valor de FRF debe ser un número entero. Datos evaluados -> FRF: {frf_raw}."` | Registra anomalía `R119` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-FRF-001`: Fórmula de FRF.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de importación Excel.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-FRF-002`.

---

---

---

---

### LGG-FRF-003: Aislamiento de Causa Raíz en Insumos Incompletos o Negativos para FRF y Fracturas Naturales

**Usado en filas de hoja:** `frf.EXC.1`

**Usado en filas de hoja:** `frf.EXC.1`

**Usado en filas de hoja:** `frf.EXC.1`

**1. Identificación y Columnas**
- **Columna Principal:** `frf` y `frac_nat`.
- **Columnas Relacionadas:** `lrf_m`, bins de buzamiento (`frac_buz30`, `frac_buz60`, `frac_buz90`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `frf` o `frac_nat` en auditoría.
  - *Frontend:* N/A.

**2. Definición Global y Dependencias**
- **Descripción:** Cuando el valor de FRF o de Fracturas Naturales resulta negativo debido a que sus insumos base (`lrf_m` o bines de buzamiento) se encuentran vacíos o con placeholder `-1`, el motor aísla la causa raíz emitiendo la anomalía `R130`, evitando generar falsos positivos de "magnitud física negativa" (`R118` o `R131`-`R133`).
- **Dependencias:** Valores de `frf`, `frac_nat`, `lrf_m`, `frac_buz30`, `frac_buz60`, `frac_buz90`.
- **Estado Actual:** Activa en Backend (`R130` en `lgg_rules.py` y `heavy_rules.py`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:250](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L250) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `frac_nat < -0.0001 and is_missing_or_no_info(bines)` | `"Campo calculado 'frac_nat' ({frac_nat}) resulta negativo debido a que los insumos de fracturas por buzamiento están vacíos o sin información (-1)."` | Registra anomalía `R130` de causa raíz | **MISMA CONDICIÓN** |
| **A (Backend Engine)** | [lgg_rules.py:413](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L413) | `LGG_FracturesAndFRFRule.evaluate` | `ALERTA` | `frf_val < 0 and is_missing_or_no_info(raw_lrf)` | `"El valor de FRF ({frf_val}) es negativo porque el insumo de metraje LRF está vacío o sin información (-1)."` | Registra anomalía `R130` de causa raíz | **MISMA CONDICIÓN** |
| **A (Backend Heavy)** | [heavy_rules.py:41](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/heavy_rules.py#L41) | `DependentFieldsIncompleteRule.evaluate` | `ALERTA` | `(frf is not None and frf < 0) or (fn is not None and fn < 0)` | `"Campo erróneo debido a dependencias vacías o mal calculadas en LGG/RMR. Requiere verificación de LRF y fracturamiento."` | Registra anomalía `R130` (`R_DEP_INCOMPLETE`) | **MISMA CONDICIÓN** |

**Decisiones acopladas:**
- El código `R130` es compartido entre `lgg_rules.py:250`, `lgg_rules.py:413` y `heavy_rules.py:41` para unificar el tratamiento de causas raíz en campos dependientes.

**4. Relacionadas (no equivalentes)**
- `LGG-RNG-002`: No negatividad en fracturas (`R131`-`R133`).
- `LGG-RNG-003`: No negatividad en FRF (`R118`).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_incomplete_dependencies.py:25-95](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_incomplete_dependencies.py#L25-L95) (`test_frac_nat_negative_due_to_negative_inputs_isolated_r130` y `test_frf_negative_due_to_lrf_missing_isolated_r130`).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-FRF-003`.

---

---

---

---

### LGG-REL-001: Espesor de Relleno Menor o Igual a la Abertura de Junta (con Excepciones Estructurales)

**Usado en filas de hoja:** `abertura.CRU.1`, `relleno1.LIM.1`, `relleno2.LIM.1`, `espesor.CRU.1`

**Usado en filas de hoja:** `abertura.CRU.1`, `relleno1.LIM.1`, `relleno2.LIM.1`, `espesor.CRU.1`

**Usado en filas de hoja:** `abertura.CRU.1`, `relleno1.LIM.1`, `relleno2.LIM.1`, `espesor.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `espesor` (`dbo.LogueoGeotecnicoGeneral.EspesorRelleno`).
- **Columnas Relacionadas:** `abertura` (`dbo.LogueoGeotecnicoGeneral.Abertura`), `tipo_est1`, `tipo_est2`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `espesor` en fila de auditoría.
  - *Frontend:* Celda `lgg-cell-espesor`.

**2. Definición Global y Dependencias**
- **Descripción:** El espesor de relleno de una discontinuidad no puede superar físicamente su abertura de junta, a menos que se trate de estructuras geológicas con deformación o relleno propio amplio: Fallas (`F`), Fallas Mayores (`F+10`), Roca Fracturada (`RF`), Venas (`VN`), Zonas de Cizalla (`SZ`) o Estratos (`BED`).
- **Dependencias:** Medición de `espesor`, `abertura` y códigos en `tipo_est1` / `tipo_est2`.
- **Estado Actual:** Activa en Backend y Frontend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:467](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L467) | `LGG_GeomechanicalCompatibilityRule.evaluate` | `ALERTA` | `espesor > abertura and (tipo_est1 not in exceptions and tipo_est2 not in exceptions)` | `"El espesor de relleno no puede ser mayor que la abertura de junta. Datos evaluados -> Espesor: {espesor}mm (Tipo Relleno: '{relleno1}'), Abertura de Junta: {abertura}mm, Estructuras: '{tipo_est1}' / '{tipo_est2}'."` | Registra anomalía `R108` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:103](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L103) | `validate_row_qaqc` | `CRITICA` | `thickness > aperture and (tipo_est1 not in exceptions and tipo_est2 not in exceptions)` | `"El espesor de relleno ({thickness}mm) no puede ser mayor que la abertura de junta ({aperture}mm) excepto en estructuras F, RF, VN, SZ, F+10 o BED."` | Alerta crítica de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:346](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L346) | `RULES['LGG_ESPESOR_SUPERA_ABERTURA'].evalua` | `CRITICA` | `espesor > abertura and !STRUCT_EXCEPTIONS.includes(tipo)` | `"El espesor de relleno ({espesor}mm) no puede ser mayor que la abertura ({abertura}mm), excepto para estructuras F, RF, VN, SZ, F+10, BED."` | Contorno rojo; **bloquea el guardado** | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-REL-002`: Espesor > 0 con abertura 0.
- `LGG-REL-003`: Abertura > 0 sin espesor.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:133](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L133).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-REL-001`, citando erróneamente `lgg_rules.py:160` (`LGG_CatalogsAndFormatsRule`).
- *v2.3:* Corregida cita a [lgg_rules.py:467](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L467) (`LGG_GeomechanicalCompatibilityRule`).

---

---

---

---

### LGG-REL-002: Inconsistencia de Espesor de Relleno Declarado con Abertura Cero (espesor > 0 && abertura <= 0)

**Usado en filas de hoja:** `abertura.CRU.2`, `abertura.CRU.4`, `espesor.CRU.2`

**Usado en filas de hoja:** `abertura.CRU.2`, `abertura.CRU.4`, `espesor.CRU.2`

**Usado en filas de hoja:** `abertura.CRU.2`, `abertura.CRU.4`, `espesor.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `abertura` (`dbo.LogueoGeotecnicoGeneral.Abertura`).
- **Columnas Relacionadas:** `espesor` (`dbo.LogueoGeotecnicoGeneral.EspesorRelleno`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `abertura` en auditoría.
  - *Frontend:* Celda `lgg-cell-abertura` y columna visual `alert_abert_rell`.

**2. Definición Global y Dependencias**
- **Descripción:** Si se registra un espesor de relleno positivo en una corrida, la abertura de la junta no puede figurar como 0 mm (físicamente el relleno requiere un espacio de separación entre paredes de discontinuidad).
- **Dependencias:** Medición de `espesor` y `abertura`.
- **Estado Actual:** Activa en Backend (`R109`), Frontend QAQC y UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:470](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L470) | `LGG_GeomechanicalCompatibilityRule.evaluate` | `ADVERTENCIA` | `espesor > 0 and abertura <= 0` | `"Se declaró espesor de relleno de junta pero la abertura es 0mm. Datos evaluados -> Espesor: {espesor}mm (Tipo Relleno: '{relleno1}'), Abertura de Junta: {abertura}mm."` | Registra anomalía `R109` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:106](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L106) | `validate_row_qaqc` | `ADVERTENCIA` | `thickness > 0 and aperture <= 0` | `"Se ha registrado un espesor de relleno de {thickness}mm, pero la abertura de junta es 0mm."` | Alerta informativa de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:360](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L360) | `RULES['LGG_ESPESOR_SIN_ABERTURA'].evalua` | `ADVERTENCIA` | `espesor > 0 and (abertura === null \|\| abertura <= 0)` | `"Se declaró espesor de relleno de {espesor}mm, pero la abertura es 0mm."` |
| **C (Frontend UI)** | [lggColumns.tsx:683-698](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/lggColumns.tsx#L683-L698) | `renderCell` (`alert_abert_rell`) | N/A (Indicador visual) | `(espesor > 0 && abertura <= 0) \|\| (espesor === 0 && abertura > 0)` | `"Inconsistencia de Abertura vs Espesor"` (tooltip) |

**4. Relacionadas (no equivalentes)**
- `LGG-REL-001`: Espesor mayor a abertura.
- `LGG-REL-003`: Abertura sin espesor.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de compatibilidad de juntas.
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-REL-002`, afirmando falsamente que backend no poseía regla.
- *v2.3:* Corregida la omisión incorporando la implementación real de [lgg_rules.py:470](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L470) (`R109`) y `validator.py:106`.

---

---

---

---

### LGG-REL-003: Alerta de Abertura Declarada sin Espesor de Relleno (abertura > 0 && espesor == 0)

**Usado en filas de hoja:** `abertura.CRU.3`, `espesor.CRU.3`

**Usado en filas de hoja:** `abertura.CRU.3`, `espesor.CRU.3`

**Usado en filas de hoja:** `abertura.CRU.3`, `espesor.CRU.3`

**1. Identificación y Columnas**
- **Columna Principal:** `espesor` (`dbo.LogueoGeotecnicoGeneral.EspesorRelleno`).
- **Columnas Relacionadas:** `abertura` (`dbo.LogueoGeotecnicoGeneral.Abertura`), `relleno1`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `espesor` en auditoría.
  - *Frontend:* Celda `lgg-cell-espesor` y columna visual `alert_abert_rell`.

**2. Definición Global y Dependencias**
- **Descripción:** Si la junta posee una abertura mayor a 0 mm pero se declara un espesor de 0 mm (y se seleccionó un tipo de relleno en `relleno1`), se emite una advertencia para que el usuario verifique si se trata de una junta abierta limpia o si se omitió reportar el espesor del mineral de relleno.
- **Dependencias:** Medición de `abertura`, `espesor` y selección en `relleno1`.
- **Estado Actual:** Activa en Backend (`R110`), Frontend QAQC y UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:472](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L472) | `LGG_GeomechanicalCompatibilityRule.evaluate` | `ADVERTENCIA` | `espesor == 0 and abertura > 0 and relleno1 not in [None, "-1"]` | `"La abertura de junta es mayor a 0mm pero no se ha registrado espesor de relleno. Datos evaluados -> Abertura de Junta: {abertura}mm, Espesor: {espesor}mm (Tipo Relleno: '{relleno1}')."` | Registra anomalía `R110` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend Ingest)** | [validator.py:108](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L108) | `validate_row_qaqc` | `ADVERTENCIA` | `thickness == 0 and aperture > 0` | `"La abertura de junta es {aperture}mm, pero no se ha registrado espesor de relleno."` | Alerta informativa de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:375](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L375) | `RULES['LGG_ABERTURA_SIN_ESPESOR'].evalua` | `ADVERTENCIA` | `abertura > 0 and (espesor === null \|\| espesor === 0)` | `"La abertura es de {abertura}mm, pero no se ha registrado espesor de relleno."` |

**4. Relacionadas (no equivalentes)**
- `LGG-REL-002`: Espesor sin abertura.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de compatibilidad de discontinuidades.
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-REL-003`, indicando erróneamente que backend no auditaba este caso.
- *v2.3:* Corregida incorporando [lgg_rules.py:472](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L472) (`R110`) y `validator.py:108`.

---

---

---

---

### LGG-GEO-003: Compatibilidad Geológica entre Resistencia ISRM y Grado de Meteorización

**Usado en filas de hoja:** `resistencia.CRU.1`, `intemperismo.LIM.1`, `intemperismo.CRU.1`

**Usado en filas de hoja:** `resistencia.CRU.1`, `intemperismo.LIM.1`, `intemperismo.CRU.1`

**Usado en filas de hoja:** `resistencia.CRU.1`, `intemperismo.LIM.1`, `intemperismo.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `intemperismo` (`dbo.LogueoGeotecnicoGeneral.GradoIntemperismo`).
- **Columnas Relacionadas:** `resistencia` (`dbo.LogueoGeotecnicoGeneral.ResistenciaEstimada`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `intemperismo` en auditoría.
  - *Frontend:* Celda `lgg-cell-intemperismo`.

**2. Definición Global y Dependencias**
- **Descripción:** La resistencia mecánica estimada de la matriz rocosa (ISRM R0-R6) debe ser geológicamente compatible con su grado de intemperismo (UWF a RS) según la matriz oficial `WEATHERING_COMPATIBILITY`. Por ejemplo, rocas de alta competencia (R5, R6) no pueden registrar meteorización completa o suelo residual (CWC, RS).
- **Dependencias:** Selección de `resistencia` e `intemperismo`.
- **Estado Actual:** Activa en Backend (`validator.py:111`) y Frontend QAQC.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Ingest)** | [validator.py:111-113](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L111-L113) | `validate_row_qaqc` | `ADVERTENCIA` | `valid_weatherings and weathering not in valid_weatherings` | `"Incompatibilidad geológica: Roca con resistencia {resistencia} no puede registrar intemperismo {weathering}. Permitidos: {', '.join(valid_weatherings)}."` | Alerta informativa de ingesta | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:392](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L392) | `RULES['LGG_RESISTENCIA_INTEMPERISMO'].evalua` | `ADVERTENCIA` | `!validWeatherings.includes(weathering)` | `"Incompatibilidad geológica (Resistencia {resistencia} con Intemperismo {weathering}). Permitidos: {validWeatherings.join(', ')}."` | Distintivo ámbar; **permite guardar** | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-GEO-004`: Incompatibilidad de RQD con roca blanda o meteorizada (`R141`).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:198-220](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L198-L220).
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-GEO-003`.
- *v2.3:* Verificada con líneas exactas en `validator.py:111` y `qaQcRules.ts:392`.

---

---

---

---

### LGG-GEO-004: Incompatibilidad Geomecánica en RQD (Roca Blanda R0-R1 o Meteorización Grado IV+ con RQD > 0)

**Usado en filas de hoja:** `rqd_m.CRU.2`

**Usado en filas de hoja:** `rqd_m.CRU.2`

**Usado en filas de hoja:** `rqd_m.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).
- **Columnas Relacionadas:** `resistencia`, `intemperismo`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `rqd_m` en auditoría.
  - *Frontend:* N/A (no evaluada en cliente).

**2. Definición Global y Dependencias**
- **Descripción:** En mecánica de rocas, si un intervalo corresponde a roca extremadamente blanda (`R0`, `R1`) o intensamente meteorizada/suelo residual (`HWA`, `CWC`, `RS`), los fragmentos no deben aportar al cómputo de RQD por falta de competencia estructural, debiendo reportarse RQD = 0.
- **Dependencias:** Medición de `rqd_m > 0.001m` y códigos en `resistencia` o `intemperismo`.
- **Estado Actual:** Activa en Backend (`R141`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend Engine)** | [lgg_rules.py:488](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L488) | `LGG_GeomechanicalCompatibilityRule.evaluate` | `ADVERTENCIA` | `rqd_m > 0.001 and (is_weak or is_weathered)` | `"Incompatibilidad geomecánica en RQD: Tramos con baja resistencia ('{res_can}') y/o meteorización intensa ('{wth_can}') no deben aportar al cómputo de RQD..."` | Registra anomalía `R141` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |
| **A (Backend Ingest)** | [validator.py:115-126](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/validator.py#L115-L126) | `validate_row_qaqc` | `ADVERTENCIA` | `rqd_m > 0.001 and (is_w or is_m)` | `"Incompatibilidad geomecánica en RQD: Tramos con baja resistencia ('{res_str}') y/o meteorización intensa ('{wth_str}') no deben aportar al cómputo de RQD..."` | Alerta informativa de ingesta | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-GEO-003`: Compatibilidad Resistencia vs Intemperismo.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:198-220](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L198-L220) (`test_rqd_weak_weathered_compatibility_r141`).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-GEO-004`.
- *v2.3:* Verificada con suite unitaria dedicada en `test_rule_engine.py:198`.

---

---

---

---

### LGG-HVY-001: Detección Contextual de Zona Triturada Continua sin Estructura Mayor (R_HVY_CRUSHED_ZONE)

**Usado en filas de hoja:** `rmr.CAL.1`

**Usado en filas de hoja:** `rmr.CAL.1`

**Usado en filas de hoja:** `rmr.CAL.1`

**1. Identificación y Columnas**
- **Columna Principal:** `lrf_m` y `rqd_m`.
- **Columnas Relacionadas:** Registros de estructuras en Logueo Estructural.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Fila inicial de la corrida triturada (`corrida`, columna `lrf_m`).
  - *Frontend:* N/A.

**2. Definición Global y Dependencias**
- **Descripción:** Regla pesada multi-corrida que evalúa ventanas de perforación continua: si a lo largo de 3 o más corridas consecutivas el testigo se encuentra altamente triturado (`LRF >= 0.8m` o `RQD == 0%`) y no se registró ninguna estructura geológica mayor (`F`, `RF`, `SZ`, `FBX`, `BED`) en el módulo Estructural en ese intervalo de profundidad, emite una advertencia de contacto geomecánico anómalo.
- **Dependencias:** Corridas consecutivas en LGG y estructuras en Estructural.
- **Estado Actual:** Activa en Backend (`R_HVY_CRUSHED_ZONE`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [heavy_rules.py:101-163](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/heavy_rules.py#L101-L163) | `ContinuousCrushedZoneAnomalyRule.evaluate` | `ADVERTENCIA` | `len(consecutive_crushed) >= 3 and not structures_in_interval` | `"Alerta Geomecánica Contextual: Macizo altamente triturado durante {N} corridas consecutivas ({start_de}m a {end_a}m, {total_len}m de avance) sin registro de estructura mayor (F, RF, SZ) en Logueo Estructural."` | Registra anomalía pesada en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-REC-003`: LRF excede recuperación.
- `LGG-HVY-002`: Caída abrupta de competencia.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:163-180](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L163-L180) (`test_heavy_continuous_crushed_zone_rule`).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-HVY-001`.
- *v2.3:* Verificada con líneas exactas en `heavy_rules.py:101-163`.

---

---

---

---

### LGG-HVY-002: Detección Contextual de Caída Abrupta de Competencia en Litología Homogénea (R_HVY_COMPETENCE_DROP)

**Usado en filas de hoja:** `rmr.CAL.2`

**Usado en filas de hoja:** `rmr.CAL.2`

**Usado en filas de hoja:** `rmr.CAL.2`

**1. Identificación y Columnas**
- **Columna Principal:** `rqd_m`.
- **Columnas Relacionadas:** `lito1`, `perf`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Fila de la corrida con caída de RQD (`corrida`, columna `rqd_m`).
  - *Frontend:* N/A.

**2. Definición Global y Dependencias**
- **Descripción:** Regla pesada multi-corrida que evalúa la competencia de roca en una misma litología dominante (`lito1` idéntico): si el RQD cae bruscamente de `>= 65%` a `<= 10%` en la corrida inmediatamente siguiente, emite una advertencia de auditoría para verificar la presencia de zonas de cizalla local o alteración hidrotermal no mapeada.
- **Dependencias:** Corridas adyacentes con `lito1` idéntico y `perf > 0`.
- **Estado Actual:** Activa en Backend (`R_HVY_COMPETENCE_DROP`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [heavy_rules.py:172-216](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/heavy_rules.py#L172-L216) | `AbruptCompetenceDropRule.evaluate` | `ADVERTENCIA` | `p_lito == c_lito and p_rqd_pct >= 65 and c_rqd_pct <= 10` | `"Caída abrupta de competencia geomecánica en litología homogénea '{c_lito}': RQD cae de {p_rqd}% a {c_rqd}% en corrida #{corrida} ({de}m - {a}m). Revisar posibles zonas de cizalla o alteración."` | Registra anomalía pesada en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-HVY-001`: Zona triturada continua.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:182-196](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L182-L196) (`test_heavy_abrupt_competence_drop_rule`).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-HVY-002`.
- *v2.3:* Verificada con líneas exactas en `heavy_rules.py:172-216`.

---

---

---

---

### LGG-RNG-001: No Negatividad en Cotas y Metrajes Dimensionales de Testigo (R124 a R129, R136)

**Usado en filas de hoja:** `de.LIM.1`, `de.LIM.2`, `a.LIM.1`, `a.LIM.2`, `rec_m.LIM.1`, `rec_m.LIM.2`, `rqd_m.LIM.1`, `rqd_m.LIM.2`, `lrf_m.LIM.1`, `lrf_m.LIM.2`, `small_frag_m.LIM.1`, `small_frag_m.LIM.2`

**Usado en filas de hoja:** `de.LIM.1`, `de.LIM.2`, `a.LIM.1`, `a.LIM.2`, `rec_m.LIM.1`, `rec_m.LIM.2`, `rqd_m.LIM.1`, `rqd_m.LIM.2`, `lrf_m.LIM.1`, `lrf_m.LIM.2`, `small_frag_m.LIM.1`, `small_frag_m.LIM.2`

**Usado en filas de hoja:** `de.LIM.1`, `de.LIM.2`, `a.LIM.1`, `a.LIM.2`, `rec_m.LIM.1`, `rec_m.LIM.2`, `rqd_m.LIM.1`, `rqd_m.LIM.2`, `lrf_m.LIM.1`, `lrf_m.LIM.2`, `small_frag_m.LIM.1`, `small_frag_m.LIM.2`

**1. Identificación y Columnas**
- **Columna Principal:** `de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `small_frag_m`, `campana`.
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna respectiva en auditoría.
  - *Frontend:* N/A (UI aplica clamping automático).

**2. Definición Global y Dependencias**
- **Descripción:** Las cotas de profundidad y mediciones longitudinales de testigos físicos corresponden a dimensiones espaciales euclidianas que no pueden ser negativas bajo ninguna circunstancia.
- **Dependencias:** Valores numéricos en los metrajes respectivos.
- **Estado Actual:** Activa en Backend (`R124`-`R129`, `R136`) y Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:226-242, 273](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L226-L242) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `val < -0.0001` (para `de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `small_frag_m`, `campana`) | `"El valor de '{col}' ({val}m) no puede ser negativo."` | Emite anomalías `R124`, `R125`, `R126`, `R127`, `R128`, `R129`, `R136` | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [useLggState.ts:354-368](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L354-L368) | `handleCellChange` | N/A (Clamping UI) | `parsed < 0 ? 0 : parsed` (para `de`, `a`); `parsed < -1 ? -1 : parsed` (para metrajes) | Ninguno (silencioso) | Convierte automáticamente negativos espurios en 0 o `-1` (vacío) | **MISMA INTENCIÓN, CONDICIÓN DISTINTA** (UI absorbe negativos sanitizando en entrada) |

**Decisiones acopladas:**
- Los códigos `R124` a `R129` y `R136` comparten la misma intención lógica de preservación de dominio físico no negativo en variables longitudinales de perforación.

**4. Relacionadas (no equivalentes)**
- `LGG-RNG-002`: No negatividad en fracturas.
- `LGG-RNG-003`: No negatividad en discontinuidades.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_rule_engine.py:43](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L43).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-RNG-001`.

---

---

---

---

### LGG-RNG-002: No Negatividad en Conteos de Fracturas Naturales y Bins de Inclinación (R130 a R133)

**Usado en filas de hoja:** `frac_nat.LIM.1`, `frac_nat.LIM.2`, `frac_buz30.LIM.1`, `frac_buz60.LIM.1`, `frac_buz90.LIM.1`

**Usado en filas de hoja:** `frac_nat.LIM.1`, `frac_nat.LIM.2`, `frac_buz30.LIM.1`, `frac_buz60.LIM.1`, `frac_buz90.LIM.1`

**Usado en filas de hoja:** `frac_nat.LIM.1`, `frac_nat.LIM.2`, `frac_buz30.LIM.1`, `frac_buz60.LIM.1`, `frac_buz90.LIM.1`

**1. Identificación y Columnas**
- **Columna Principal:** `frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`.
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columnas de fracturas en auditoría.
  - *Frontend:* N/A (UI aplica clamping a `-1`).

**2. Definición Global y Dependencias**
- **Descripción:** La cantidad de discontinuidades naturales registradas en un testigo no puede ser un número negativo.
- **Dependencias:** Conteos de fracturas.
- **Estado Actual:** Activa en Backend (`R130`-`R133`) y Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:253-263](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L253-L263) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `val < -0.0001` (para `frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`) | `"El número de fracturas ({val}) no puede ser negativo."` | Emite anomalías `R130`, `R131`, `R132`, `R133` | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [useLggState.ts:335-336, 362-368](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L335-L368) | `handleCellChange` | N/A (Clamping UI) | `parsed < -1 ? -1 : parsed` | Ninguno (silencioso) | Convierte automáticamente valores menores a -1 en `-1` | **MISMA INTENCIÓN, CONDICIÓN DISTINTA** (UI absorbe valores negativos en entrada) |

**Decisiones acopladas:**
- `R130` se emite aquí cuando el número de fracturas naturales es negativo ingresado a mano; si resulta negativo por dependencias vacías se coordina con `LGG-FRF-003`.

**4. Relacionadas (no equivalentes)**
- `LGG-FRC-001`: Suma de buzamientos vs conteo general.
- `LGG-FRF-003`: Causa raíz en insumos incompletos.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_incomplete_dependencies.py:35](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_incomplete_dependencies.py#L35).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Documentada parcialmente en `LGG-FRC-002`.
- *v2.3:* Reestructurada como ficha atómica `LGG-RNG-002` con líneas exactas de código.

---

---

---

---

### LGG-RNG-003: No Negatividad en Magnitudes de Discontinuidad y Factor FRF (R118, R134, R135)

**Usado en filas de hoja:** `abertura.LIM.1`, `abertura.LIM.2`, `espesor.LIM.1`, `espesor.LIM.2`, `frf.LIM.1`

**Usado en filas de hoja:** `abertura.LIM.1`, `abertura.LIM.2`, `espesor.LIM.1`, `espesor.LIM.2`, `frf.LIM.1`

**Usado en filas de hoja:** `abertura.LIM.1`, `abertura.LIM.2`, `espesor.LIM.1`, `espesor.LIM.2`, `frf.LIM.1`

**1. Identificación y Columnas**
- **Columna Principal:** `abertura`, `espesor`, `frf`.
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columnas respectivas en auditoría.
  - *Frontend:* N/A.

**2. Definición Global y Dependencias**
- **Descripción:** Las dimensiones milimétricas de abertura de junta y espesor de mineral de relleno, así como el índice FRF, deben ser valores mayores o iguales a cero.
- **Dependencias:** Mediciones en `abertura`, `espesor` y `frf`.
- **Estado Actual:** Activa en Backend (`R118`, `R134`, `R135`) y Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:266, 269, 418](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L266) | `LGG_PhysicalAndGeometricRule` / `LGG_FracturesAndFRFRule` | `ALERTA` | `val < -0.0001` (para `abertura`, `espesor`, `frf`) | `"La abertura ({abertura}mm) / El espesor ({espesor}mm) / El valor de FRF no puede ser negativo."` | Emite anomalías `R134`, `R135`, `R118` | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [useLggState.ts:336-337, 362-368](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L336-L368) | `handleCellChange` | N/A (Clamping UI) | `parsed < -1 ? -1 : parsed` | Ninguno (silencioso) | Convierte automáticamente negativos en `-1` (vacío) | **MISMA INTENCIÓN, CONDICIÓN DISTINTA** (UI absorbe en entrada) |

**4. Relacionadas (no equivalentes)**
- `LGG-REL-001`: Espesor mayor que abertura.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_incomplete_dependencies.py:75](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_incomplete_dependencies.py#L75).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Documentada parcialmente en `LGG-REL-004`.
- *v2.3:* Reestructurada como ficha atómica `LGG-RNG-003`.

---

---

---

---

### LGG-RNG-004: Rango Angular de Desplazamiento OFFSET (0° a 360°) (R154)

**Usado en filas de hoja:** `offset.LIM.1`, `offset.LIM.2`

**Usado en filas de hoja:** `offset.LIM.1`, `offset.LIM.2`

**Usado en filas de hoja:** `offset.LIM.1`, `offset.LIM.2`

**1. Identificación y Columnas**
- **Columna Principal:** `offset`.
- **Columnas Relacionadas:** `orientacion`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `offset` en auditoría.
  - *Frontend:* Celda `lgg-cell-offset`.

**2. Definición Global y Dependencias**
- **Descripción:** El desplazamiento angular de la línea de orientación (OFFSET) debe situarse estrictamente en el círculo azimutal completo entre 0.0° y 360.0°.
- **Dependencias:** Valor numérico en `offset`.
- **Estado Actual:** Activa en Backend (`R154`) y Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:355](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L355) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `off_val < 0.0 or off_val > 360.0` | `"El valor de Offset ({off_val}°) debe estar entre 0° y 360°."` | Registra anomalía `R154` en auditoría | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [useLggState.ts:344-348](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L344-L348) | `handleCellChange` | N/A (Clamping UI) | `parsed < 0 ? 0 : parsed > 360 ? 360 : parsed` | Ninguno (silencioso) | Clampea automáticamente el input a los extremos 0 y 360 | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-CAT-003`: Validación de línea de orientación.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de formato 2026.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-RNG-004`.

---

---

---

---

### LGG-CAT-001: Validación de Códigos de Estructura Geológica contra Catálogo y Alias "J" (R111, R111_INV, R112_INV)

**Usado en filas de hoja:** `tipo_est1.LIM.1`, `tipo_est1.LIM.2`, `tipo_est1.TRN.1`, `tipo_est2.LIM.1`, `tipo_est2.LIM.2`

**Usado en filas de hoja:** `tipo_est1.LIM.1`, `tipo_est1.LIM.2`, `tipo_est1.TRN.1`, `tipo_est2.LIM.1`, `tipo_est2.LIM.2`

**Usado en filas de hoja:** `tipo_est1.LIM.1`, `tipo_est1.LIM.2`, `tipo_est1.TRN.1`, `tipo_est2.LIM.1`, `tipo_est2.LIM.2`

**1. Identificación y Columnas**
- **Columna Principal:** `tipo_est1`, `tipo_est2` (`TipoEstructura1ID`, `TipoEstructura2ID`).
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `tipo_est1` o `tipo_est2` en auditoría.
  - *Frontend:* N/A (selector UI restringe opciones).

**2. Definición Global y Dependencias**
- **Descripción:** Los códigos de estructura geológica ingresados deben pertenecer al catálogo oficial `VALID_STRUCTURES` ('JN', 'F', 'RF', 'VN', 'SZ', 'BED', 'CON', 'SE', 'F+10', 'F-10', 'FBX'). Si el geólogo ingresó el alias abreviado "J", el backend lo normaliza y emite una advertencia `R111` indicando que se reconoce como 'JN' (Junta); si el código no pertenece al catálogo, se emite `R111_INV` o `R112_INV`.
- **Dependencias:** Valores de texto en `tipo_est1` y `tipo_est2`.
- **Estado Actual:** Activa en Backend y Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:102](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L102) | `LGG_CatalogsAndFormatsRule.evaluate` | `ADVERTENCIA` | `tipo_est1_raw.upper() == "J"` | `"Código de estructura 'J' reconocido como 'JN' (Junta)."` | Registra advertencia `R111` y normaliza valor | **MISMA CONDICIÓN** |
| **A (Backend)** | [lgg_rules.py:109](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L109) | `LGG_CatalogsAndFormatsRule.evaluate` | `ALERTA` | `tipo_est1_raw and not tipo_est1_can and tipo_est1_raw.upper() != "J"` | `"Código de estructura 1 no válido. Permitidos: {', '.join(VALID_STRUCTURES)}"` | Registra anomalía `R111_INV` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend)** | [lgg_rules.py:119](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L119) | `LGG_CatalogsAndFormatsRule.evaluate` | `ALERTA` | `tipo_est2_raw and not tipo_est2_can` | `"Código de estructura 2 no válido. Permitidos: {', '.join(VALID_STRUCTURES)}"` | Registra anomalía `R112_INV` en auditoría | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [lggColumns.tsx:494, 502](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/lggColumns.tsx#L494) | `options` en GridColumn | N/A (Control UI) | Menú select cerrado: `['JN', 'F-10', 'SZ', 'BED', 'VN', 'CON', 'SE', 'F+10', '-1']` | Lista fija de opciones en interfaz | Impide físicamente ingresar códigos ajenos al catálogo | **MISMA CONDICIÓN** |

**Decisiones acopladas:**
- `R111` (alias J), `R111_INV` (inválido est1) y `R112_INV` (inválido est2) cubren conjuntamente la integridad de tipos de estructura. En `MASTER_ERROR_RULES` el código `R111` se llama genéricamente "Código de Resistencia ISRM no válido", produciéndose un desacoplamiento semántico frente a lo que el motor ejecuta en runtime.

**4. Relacionadas (no equivalentes)**
- `LGG-REL-001`: Excepciones estructurales en espesor vs abertura.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en normalización de catálogos.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Agrupada en la ficha genérica `LGG-CAT-001 a LGG-CAT-008`.
- *v2.3:* Desagregada como ficha atómica `LGG-CAT-001`.

---

---

---

---

### LGG-CAT-002: Validación de Código de Rugosidad contra Catálogo Oficial ISRM 1-9 (R113_INV)

**Usado en filas de hoja:** `rugosidad.LIM.1`, `rugosidad.LIM.2`

**Usado en filas de hoja:** `rugosidad.LIM.1`, `rugosidad.LIM.2`

**Usado en filas de hoja:** `rugosidad.LIM.1`, `rugosidad.LIM.2`

**1. Identificación y Columnas**
- **Columna Principal:** `rugosidad` (`dbo.LogueoGeotecnicoGeneral.Rugosidad`).
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `rugosidad` en auditoría.
  - *Frontend:* N/A (UI clampea de 0 a 9).

**2. Definición Global y Dependencias**
- **Descripción:** El código de rugosidad de discontinuidades debe pertenecer al catálogo estándar ISRM graduado del 1 (muy rugosa / escalonada) al 9 (completamente pulida / espejo de falla).
- **Dependencias:** Valor ingresado en `rugosidad`.
- **Estado Actual:** Activa en Backend (`R113_INV`) y Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:130](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L130) | `LGG_CatalogsAndFormatsRule.evaluate` | `ALERTA` | `raw_rugosidad is not None and not rugosidad_can` | `"Código de Rugosidad no válido. Permitidos: {', '.join(VALID_RUGOSITY)}"` | Registra anomalía `R113_INV` en auditoría | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [useLggState.ts:322-331](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L322-L331) | `handleCellChange` | N/A (Clamping UI) | `parseInt(value, 10)` con clamping `parsed < 0 ? 0 : parsed > 9 ? 9 : parsed` | Ninguno (silencioso) | Restringe el número ingresado estrictamente al rango [0, 9] | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-CAT-004`: Rango de JRC10.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de catálogos geomecánicos.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Agrupada en ficha genérica.
- *v2.3:* Desagregada como ficha atómica `LGG-CAT-002`.

---

---

---

---

### LGG-CAT-003: Validación de Línea de Orientación ('N', 'S', 'X') y Turno Operativo ('D', 'N') (R114_INV, R115_INV)

**Usado en filas de hoja:** `orientacion.LIM.1`, `orientacion.LIM.2`, `turno.LIM.1`, `turno.LIM.2`, `turno.TRN.1`

**Usado en filas de hoja:** `orientacion.LIM.1`, `orientacion.LIM.2`, `turno.LIM.1`, `turno.LIM.2`, `turno.TRN.1`

**Usado en filas de hoja:** `orientacion.LIM.1`, `orientacion.LIM.2`, `turno.LIM.1`, `turno.LIM.2`, `turno.TRN.1`

**1. Identificación y Columnas**
- **Columna Principal:** `orientacion`, `turno`.
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columnas `linea_orientacion` o `turno` en auditoría.
  - *Frontend:* Selectores interactivos en UI.

**2. Definición Global y Dependencias**
- **Descripción:** En formato 2026, la línea de orientación debe ser estrictamente 'N' (Norte), 'S' (Sur) o 'X' (Sin orientación / testigo no orientado); y el turno operativo debe ser 'D' (Día) o 'N' (Noche).
- **Dependencias:** Formato 2026 activado (`ctx.is_2026 = True`).
- **Estado Actual:** Activa en Backend (`R114_INV`, `R115_INV`) y Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:143](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L143) | `LGG_CatalogsAndFormatsRule.evaluate` | `ALERTA` | `ori_str not in VALID_ORIENTACION` ('N', 'S', 'X') | `"Línea de orientación no válida ('{raw_ori}'). Permitidos: {', '.join(sorted(VALID_ORIENTACION))}."` | Registra anomalía `R114_INV` en auditoría | **MISMA CONDICIÓN** |
| **A (Backend)** | [lgg_rules.py:155](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L155) | `LGG_CatalogsAndFormatsRule.evaluate` | `ADVERTENCIA` | `turno_str not in VALID_TURNOS` ('D', 'N') | `"Turno no válido ('{raw_turno}'). Permitidos: {', '.join(sorted(VALID_TURNOS))}."` | Registra anomalía `R115_INV` en auditoría | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [lggColumns.tsx:478](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/lggColumns.tsx#L478) | `options` en GridColumn | N/A (Control UI) | Selector cerrado: `['N', 'S', 'X']` | Lista fija de opciones en UI | Impide seleccionar valores ajenos | **MISMA CONDICIÓN** |

**Decisiones acopladas:**
- `R114_INV` y `R115_INV` son controles de formato operativo incorporados específicamente para la compatibilidad con plantillas 2026.

**4. Relacionadas (no equivalentes)**
- `LGG-RNG-004`: Rango de Offset.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de formato 2026.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-CAT-003`.

---

---

---

---

### LGG-CAT-004: Validación de Rango de JRC10 (0 a 20)

**Usado en filas de hoja:** `jrc10.LIM.1`, `jrc10.LIM.2`

**Usado en filas de hoja:** `jrc10.LIM.1`, `jrc10.LIM.2`

**Usado en filas de hoja:** `jrc10.LIM.1`, `jrc10.LIM.2`

**1. Identificación y Columnas**
- **Columna Principal:** `jrc10` (`dbo.LogueoGeotecnicoGeneral.JRC10`).
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `jrc10` en auditoría.
  - *Frontend:* N/A (UI clampea de 0 a 20).

**2. Definición Global y Dependencias**
- **Descripción:** El coeficiente de rugosidad de junta a escala de 10 cm (JRC10 de Barton) está acotado físicamente en la teoría geomecánica entre 0 (superficie plana y perfectamente lisa) y 20 (superficie rugosa e intensamente escalonada).
- **Dependencias:** Valor ingresado en `jrc10`.
- **Estado Actual:** Activa en Backend (`R116`, `R117` en master) y Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [rules.py:90](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L90) | `MASTER_ERROR_RULES` | `ALERTA` | `jrc10 > 20 or jrc10 < 0` | `"El valor de JRC10 es inválido. No se permiten valores mayores a 20 ni negativos."` | Emite anomalías `R116` o `R117` | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [useLggState.ts:312-321](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L312-L321) | `handleCellChange` | N/A (Clamping UI) | `parseInt(value, 10)` con clamping `parsed < 0 ? 0 : parsed > 20 ? 20 : parsed` | Ninguno (silencioso) | Clampea automáticamente el input al intervalo [0, 20] | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-CAT-002`: Rugosidad ISRM.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en validaciones de límites de parámetros RMR.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida como ficha independiente.
- *v2.3:* Creada ficha atómica `LGG-CAT-004`.

---

---

---

---

### LGG-CAT-005: Cascada Jerárquica de Litologías en Capa C (resolveLithologyCascade)

**Usado en filas de hoja:** `lito1.LIM.1`, `lito1.TRN.1`, `lito2.LIM.1`, `lito3.LIM.1`

**Usado en filas de hoja:** `lito1.LIM.1`, `lito1.TRN.1`, `lito2.LIM.1`, `lito3.LIM.1`

**Usado en filas de hoja:** `lito1.LIM.1`, `lito1.TRN.1`, `lito2.LIM.1`, `lito3.LIM.1`

**1. Identificación y Columnas**
- **Columna Principal:** `lito1`, `lito2`, `lito3` (`dbo.LogueoGeotecnicoGeneral.Litologia1ID`, `2ID`, `3ID`).
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Selectores interactivos en grilla. No emite error visual; reescribe opciones dinámicamente.

**2. Definición Global y Dependencias**
- **Descripción:** En la interfaz interactiva, la selección de la litología principal (`lito1`) desencadena la resolución en cascada de los catálogos secundarios: filtra los modificadores composicionales admisibles en `lito2` y las alteraciones subordinadas en `lito3`, restableciendo automáticamente a `'-1'` ('-') cualquier combinación que quede fuera de las reglas geológicas de la cascada.
- **Dependencias:** Edición de celdas `lito1`, `lito2` o `lito3`.
- **Estado Actual:** Activa en Capa C (`resolveLithologyCascade`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI)** | [useLggState.ts:298-308](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L298-L308) | `handleCellChange` | N/A (Mecanismo UI) | `resolveLithologyCascade(lito1, lito2, lito3, field, value)` | Ninguno | Filtra y sobreescribe automáticamente las opciones válidas en `lito2` y `lito3` | **MISMA CONDICIÓN** (Exclusiva de Capa C) |

**4. Relacionadas (no equivalentes)**
- `LGG-MAN-001`: Obligatoriedad de `lito1`.

**5. Tests que la Cubren**
- *Frontend:* Búsqueda en `frontend/src/utils/catalogData.ts` (suite interna de cascada).

**6. Control de Cambios**
- *v2.0:* No documentada de forma aislada.
- *v2.3:* Creada ficha atómica `LGG-CAT-005`.

---

---

---

---

### LGG-CAT-006: Consistencia entre Índice Numérico R y Código de Resistencia ISRM (R153)

**Usado en filas de hoja:** `resistencia.LIM.1`, `resistencia.CRU.2`

**Usado en filas de hoja:** `resistencia.LIM.1`, `resistencia.CRU.2`

**Usado en filas de hoja:** `resistencia.LIM.1`, `resistencia.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `r_indice` (`Columna Excel LGG 2026`).
- **Columnas Relacionadas:** `resistencia` (`ResistenciaEstimada`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `r_indice` en auditoría.
  - *Frontend:* N/A (frontend muestra directamente el código ISRM).

**2. Definición Global y Dependencias**
- **Descripción:** En plantillas Excel de formato 2026 que reportan simultáneamente el dígito entero `r_indice` (0 a 6) y el código alfanumérico ISRM en `resistencia` ('R0' a 'R6'), se valida que el dígito coincida con el subíndice del código (ej. si `resistencia = 'R3'`, `r_indice` debe ser obligatoriamente 3).
- **Dependencias:** Formato 2026 activado (`ctx.is_2026 = True`).
- **Estado Actual:** Activa en Backend (`R153`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:349](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L349) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `r_val != int(res_upper[1])` | `"El índice R ({r_val}) no coincide con el código ISRM registrado en Resistencia ({raw_res})."` | Registra anomalía `R153` en auditoría | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `LGG-GEO-003`: Compatibilidad Resistencia vs Intemperismo.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de formato 2026.
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-CAT-006`.

---

---

---

---

### LGG-MAN-001: Obligatoriedad de Campos Geomecánicos en Corridas (19 Campos Oficiales)

**Usado en filas de hoja:** `corrida.OBL.1`, `corrida.OBL.2`, `de.OBL.1`, `de.OBL.2`, `a.OBL.1`, `a.OBL.2`, `rec_m.OBL.1`, `rec_m.OBL.2`, `rqd_m.OBL.1`, `rqd_m.OBL.2`, `lrf_m.OBL.1`, `lrf_m.OBL.2`, `small_frag_m.OBL.1`, `small_frag_m.OBL.2`, `lito1.OBL.1`, `lito1.OBL.2`, `lito2.OBL.1`, `lito2.OBL.2`, `lito3.OBL.1`, `lito3.OBL.2`, `resistencia.OBL.1`, `resistencia.OBL.2`, `intemperismo.OBL.1`, `intemperismo.OBL.2`, `orientacion.OBL.1`, `orientacion.OBL.2`, `offset.OBL.1`, `offset.OBL.2`, `tipo_est1.OBL.1`, `tipo_est1.OBL.2`, `tipo_est2.OBL.1`, `tipo_est2.OBL.2`, `frac_nat.OBL.1`, `frac_nat.OBL.2`, `frac_buz30.OBL.1`, `frac_buz30.OBL.2`, `frac_buz60.OBL.1`, `frac_buz60.OBL.2`, `frac_buz90.OBL.1`, `frac_buz90.OBL.2`, `abertura.OBL.1`, `abertura.OBL.2`, `rugosidad.OBL.1`, `rugosidad.OBL.2`, `jrc10.OBL.1`, `jrc10.OBL.2`, `relleno1.OBL.1`, `relleno1.OBL.2`, `relleno2.OBL.1`, `relleno2.OBL.2`, `espesor.OBL.1`, `espesor.OBL.2`, `agua_obs.OBL.1`, `agua_obs.OBL.2`, `agua_obs.LIM.1`, `turno.OBL.1`, `turno.OBL.2`, `comentarios.OBL.1`, `comentarios.OBL.2`

**Usado en filas de hoja:** `corrida.OBL.1`, `corrida.OBL.2`, `de.OBL.1`, `de.OBL.2`, `a.OBL.1`, `a.OBL.2`, `rec_m.OBL.1`, `rec_m.OBL.2`, `rqd_m.OBL.1`, `rqd_m.OBL.2`, `lrf_m.OBL.1`, `lrf_m.OBL.2`, `small_frag_m.OBL.1`, `small_frag_m.OBL.2`, `lito1.OBL.1`, `lito1.OBL.2`, `lito2.OBL.1`, `lito2.OBL.2`, `lito3.OBL.1`, `lito3.OBL.2`, `resistencia.OBL.1`, `resistencia.OBL.2`, `intemperismo.OBL.1`, `intemperismo.OBL.2`, `orientacion.OBL.1`, `orientacion.OBL.2`, `offset.OBL.1`, `offset.OBL.2`, `tipo_est1.OBL.1`, `tipo_est1.OBL.2`, `tipo_est2.OBL.1`, `tipo_est2.OBL.2`, `frac_nat.OBL.1`, `frac_nat.OBL.2`, `frac_buz30.OBL.1`, `frac_buz30.OBL.2`, `frac_buz60.OBL.1`, `frac_buz60.OBL.2`, `frac_buz90.OBL.1`, `frac_buz90.OBL.2`, `abertura.OBL.1`, `abertura.OBL.2`, `rugosidad.OBL.1`, `rugosidad.OBL.2`, `jrc10.OBL.1`, `jrc10.OBL.2`, `relleno1.OBL.1`, `relleno1.OBL.2`, `relleno2.OBL.1`, `relleno2.OBL.2`, `espesor.OBL.1`, `espesor.OBL.2`, `agua_obs.OBL.1`, `agua_obs.OBL.2`, `agua_obs.LIM.1`, `turno.OBL.1`, `turno.OBL.2`, `comentarios.OBL.1`, `comentarios.OBL.2`

**Usado en filas de hoja:** `corrida.OBL.1`, `corrida.OBL.2`, `de.OBL.1`, `de.OBL.2`, `a.OBL.1`, `a.OBL.2`, `rec_m.OBL.1`, `rec_m.OBL.2`, `rqd_m.OBL.1`, `rqd_m.OBL.2`, `lrf_m.OBL.1`, `lrf_m.OBL.2`, `small_frag_m.OBL.1`, `small_frag_m.OBL.2`, `lito1.OBL.1`, `lito1.OBL.2`, `lito2.OBL.1`, `lito2.OBL.2`, `lito3.OBL.1`, `lito3.OBL.2`, `resistencia.OBL.1`, `resistencia.OBL.2`, `intemperismo.OBL.1`, `intemperismo.OBL.2`, `orientacion.OBL.1`, `orientacion.OBL.2`, `offset.OBL.1`, `offset.OBL.2`, `tipo_est1.OBL.1`, `tipo_est1.OBL.2`, `tipo_est2.OBL.1`, `tipo_est2.OBL.2`, `frac_nat.OBL.1`, `frac_nat.OBL.2`, `frac_buz30.OBL.1`, `frac_buz30.OBL.2`, `frac_buz60.OBL.1`, `frac_buz60.OBL.2`, `frac_buz90.OBL.1`, `frac_buz90.OBL.2`, `abertura.OBL.1`, `abertura.OBL.2`, `rugosidad.OBL.1`, `rugosidad.OBL.2`, `jrc10.OBL.1`, `jrc10.OBL.2`, `relleno1.OBL.1`, `relleno1.OBL.2`, `relleno2.OBL.1`, `relleno2.OBL.2`, `espesor.OBL.1`, `espesor.OBL.2`, `agua_obs.OBL.1`, `agua_obs.OBL.2`, `agua_obs.LIM.1`, `turno.OBL.1`, `turno.OBL.2`, `comentarios.OBL.1`, `comentarios.OBL.2`

**1. Identificación y Columnas**
- **Columna Principal:** 19 campos: `de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `lito1`, `resistencia`, `tipo_est1`, `frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`, `abertura`, `rugosidad`, `jrc10`, `intemperismo`, `relleno1`, `espesor`, `agua_obs`.
- **Columnas Relacionadas:** 9 campos opcionales (`small_frag_m`, `lito2`, `lito3`, `orientacion`, `offset`, `tipo_est2`, `relleno2`, `turno`, `comentarios`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna del campo faltante en fila de auditoría.
  - *Frontend:* Celda interactiva vacía en rojo y modal de confirmación de guardado.

**2. Definición Global y Dependencias**
- **Descripción:** Toda corrida de logueo geotécnico que no constituya una fila vacante (`isVacantRow = false`) debe tener completos los 19 parámetros obligatorios requeridos para alimentar las clasificaciones RMR'76, RMR'89 y el control geotécnico de testigos.
- **Dependencias:** Estado de corrida no vacante.
- **Estado Actual:** Activa en Backend (`R100_EMPTY`, `R100_NODATA`) y Frontend QAQC.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend)** | [mandatoryRules.ts:60-89, 384-401](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L60-L89) | `validateLogueoMandatory` | `CRITICA` | `!isVacantRow(row, 'corridas') and isBlank(val)` (donde `0` no es vacío, `-1` sí es vacío) | `"LGG (Fila {idx}): El campo '{label}' es obligatorio."` | Resalta celda en rojo; **bloquea el guardado** ([SaveConfirmModal.tsx:70](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L70)) | **MISMA CONDICIÓN** |
| **A (Backend)** | [lgg_rules.py:60](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L60) | `LGG_MandatoryFieldsRule.evaluate` | `VACIO` | `val_raw is None or str(val_raw).strip() == ""` | `"El campo obligatorio '{key}' se encuentra vacío."` | Registra anomalía `R100_EMPTY` tipo `VACIO` | **MISMA CONDICIÓN** |
| **A (Backend)** | [lgg_rules.py:67](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L67) | `LGG_MandatoryFieldsRule.evaluate` | `SIN_INFORMACION` | `str(val_raw).strip() in ["-1", "-1.0", "-1,0"]` | `"El campo obligatorio '{key}' no contiene información (-1)."` | Registra anomalía `R100_NODATA` tipo `SIN_INFORMACION` | **MISMA CONDICIÓN** |

**Decisiones acopladas:**
- En backend, la falta de datos se divide entre celda en blanco (`R100_EMPTY`, severidad `VACIO`) y celda con placeholder numérico explícito (`R100_NODATA`, severidad `SIN_INFORMACION`), mientras que el frontend las unifica bajo `isBlank(val)` emitiendo `CRITICA` bloqueante.

**4. Relacionadas (no equivalentes)**
- `COL-MAN-001`: Obligatoriedad en Collar.
- `SUR-MAN-001`: Obligatoriedad en Survey.

**5. Tests que la Cubren**
- *Frontend:* [scratch/test_lgg_mandatory.mjs](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/test_lgg_mandatory.mjs) (prueba formal en Node que comprueba los 19 campos y el tratamiento de 0 y -1).
- *Backend:* [backend/tests/test_rule_engine.py:30-40](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L30-L40).

**6. Control de Cambios**
- *v2.0:* Documentada como `LGG-MAN-001`.
- *v2.3:* Decisiones centralizadas en la Sección 2; ratificado mediante prueba Node que `0` no es vacío y `-1` sí es vacío; desglosado en `R100_EMPTY` y `R100_NODATA`.

---

---

---

---

### LGG-TRN-001: Representación y Manejo de Celdas Numéricas Vacías como "-1" / "S/D" en Grilla UI

**Usado en filas de hoja:** `rec_m.TRN.1`, `rqd_m.TRN.1`

**Usado en filas de hoja:** `rec_m.TRN.1`, `rqd_m.TRN.1`

**Usado en filas de hoja:** `rec_m.TRN.1`, `rqd_m.TRN.1`

**1. Identificación y Columnas**
- **Columna Principal:** Todas las columnas editables de LGG.
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Grilla interactiva. No emite error visual; formatea el valor para despliegue.

**2. Definición Global y Dependencias**
- **Descripción:** En la arquitectura de la grilla web, el valor `-1` se utiliza como centinela unificado de "Sin Datos" (S/D) tanto para campos numéricos vacíos como para opciones no seleccionadas en selects. Cuando una celda numérica queda en blanco (`""` o `"-"`), el grid la transforma inmediatamente en `-1`. En modo visualización (no editando), cualquier celda con valor `-1` se despliega elegantemente con un guión `'-'`, protegiendo la coherencia tipada de los modelos numéricos de TypeScript y SQLite.
- **Dependencias:** Edición de celdas en `BaseEditableGrid.tsx` y estado en `useLggState.ts`.
- **Estado Actual:** Activa en Capa C.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI)** | [BaseEditableGrid.tsx:348](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/BaseEditableGrid.tsx#L348) | `GridRowInner` (Renderizado) | N/A (Mecanismo UI) | `String(val) === '-1' ? '-' : String(val)` | Ninguno | Muestra un guión en pantalla en lugar de `-1` cuando la fila no está seleccionada | **MISMA CONDICIÓN** (Exclusiva de Capa C) |
| **C (Frontend UI)** | [BaseEditableGrid.tsx:377-385](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/BaseEditableGrid.tsx#L377-L385) | `onChange` (Parsing numérico) | N/A (Mecanismo UI) | `strVal === '' \|\| strVal === '-' ? -1 : parseFloat(strVal)` | Ninguno |
| **C (Frontend UI)** | [useLggState.ts:233-264](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L233-L264) | `addCorridaRow` (Inicialización) | N/A (Mecanismo UI) | Nueva corrida asigna `-1` a todos los campos geomecánicos | Ninguno | Inicializa filas nuevas con placeholder de vacío `-1` | **MISMA CONDICIÓN** (Exclusiva de Capa C) |

**4. Relacionadas (no equivalentes)**
- `LGG-MAN-001`: `isBlank` interpreta `-1` como vacío.

**5. Tests que la Cubren**
- *Frontend:* [scratch/test_lgg_mandatory.mjs](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/scratch/test_lgg_mandatory.mjs).

**6. Control de Cambios**
- *v2.0:* Omitida como ficha independiente.
- *v2.3:* Creada ficha atómica `LGG-TRN-001`.

---

---

---

---

### LGG-TRN-002: Autocalculado de Avance de Perforación en UI y Auditoría Backend (perf = a - de, R150)

**Usado en filas de hoja:** `perf.CAL.1`, `perf.CRU.1`

**Usado en filas de hoja:** `perf.CAL.1`, `perf.CRU.1`

**Usado en filas de hoja:** `perf.CAL.1`, `perf.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `perf`.
- **Columnas Relacionadas:** `de`, `a`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `perf` en auditoría.
  - *Frontend:* Columna `Perf. (m)` en grilla.

**2. Definición Global y Dependencias**
- **Descripción:** El avance perforado de cada corrida se calcula de manera determinista y reactiva como la diferencia entre la profundidad final e inicial (`perf = a - de`). En la grilla web la celda es de sólo lectura computada en render; en auditoría backend de plantillas 2026 con columna física `perf`, se evalúa que el valor reportado no difiera de `a - de` en más de 0.01 metros.
- **Dependencias:** Cotas numéricas en `de` y `a`.
- **Estado Actual:** Activa en Backend (`R150`) y UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [lgg_rules.py:328](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/lgg_rules.py#L328) | `LGG_PhysicalAndGeometricRule.evaluate` | `ALERTA` | `abs(perf_val - calc_perf) > 0.01` | `"El valor de Perf. ({perf_val}m) no coincide con el avance calculado A - De ({calc_perf}m)."` | Registra anomalía `R150` en auditoría | **MISMA CONDICIÓN** |
| **C (Frontend UI)** | [lggColumns.tsx:184-194](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/lggColumns.tsx#L184-L194) | `renderCell` (`perf`) | N/A (Autocalculado UI) | `(row.a - row.de).toFixed(2)` | Muestra tooltip con la fórmula de cálculo reactivo | Computa y formatea el avance perforado | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `LGG-GEO-001`: Avance estrictamente positivo.

**5. Tests que la Cubren**
- *Backend:* Búsqueda en `backend/tests/` arrojó cobertura en suites de formato 2026.
- *Frontend:* [tests/test_formal_qa_matrix.mjs:61](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L61).

**6. Control de Cambios**
- *v2.0:* Documentada parcialmente en `LGG-IMP-001`.
- *v2.3:* Desagregada como ficha atómica `LGG-TRN-002` conectando la fórmula UI con la regla backend `R150`.

---

---

---

---

### LGG-TRN-003: Inserción y Clonación Reactiva de Corridas (addCorridaRow / insertCorridaRow)

**Usado en filas de hoja:** `corrida.TRN.1`, `de.TRN.1`

**Usado en filas de hoja:** `corrida.TRN.1`, `de.TRN.1`

**Usado en filas de hoja:** `corrida.TRN.1`, `de.TRN.1`

**1. Identificación y Columnas**
- **Columna Principal:** `corrida`, `de`, `a`.
- **Columnas Relacionadas:** Fila previa de corrida.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Botones de acción "Agregar Corrida" y "Clonar esta corrida abajo". No emite error.

**2. Definición Global y Dependencias**
- **Descripción:**
  - Al presionar "Agregar Corrida", la interfaz calcula `newDe` igual a la cota `a` de la última corrida (o 0.0 si es la primera), `newA = newDe + 1.5`, asigna `maxCorrida + 1` y predetermina todos los campos geomecánicos en `-1`.
  - Al presionar el botón "Clonar", duplica las propiedades litológicas y geomecánicas de la corrida seleccionada, ajustando automáticamente `de = original.a`, `a = original.a + 1.5` y `corrida = maxCorrida + 1`, insertándola en la posición inmediatamente inferior sin mutar los números de corrida existentes para garantizar la estabilidad de los UPSERT en backend.
- **Dependencias:** Estado de `corridas` en React.
- **Estado Actual:** Activa en UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI)** | [useLggState.ts:227-266](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L227-L266) | `addCorridaRow` | N/A (Mecanismo UI) | `newDe = lastRow ? lastRow.a : 0; newA = newDe + 1.5` | Ninguno | Agrega una fila continua al final de la tabla | **MISMA CONDICIÓN** (Exclusiva de Capa C) |
| **C (Frontend UI)** | [useLggState.ts:275-291](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/lgg/useLggState.ts#L275-L291) | `insertCorridaRow` | N/A (Mecanismo UI) | `de: original.a, a: original.a + 1.5, corrida: maxCorrida + 1` | Ninguno | Clona la corrida e inserta el tramo contiguo | **MISMA CONDICIÓN** (Exclusiva de Capa C) |

**4. Relacionadas (no equivalentes)**
- `LGG-ESP-001`: Continuidad espacial.
- `LGG-DUP-001`: Unicidad de número de corrida.

**5. Tests que la Cubren**
- *Frontend:* [tests/test_taladro_registry.mjs:15-40](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_taladro_registry.mjs#L15-L40).

**6. Control de Cambios**
- *v2.0:* Omitida del catálogo de LGG.
- *v2.3:* Creada ficha atómica `LGG-TRN-003`.

---

---

### GEN-BD-002: Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoGeotecnicoGeneral`)

**Usado en filas de hoja:** `corrida.OBL.3`, `corrida.TIP.1`, `de.OBL.3`, `de.TIP.1`, `a.OBL.3`, `a.TIP.1`, `rec_m.OBL.3`, `rec_m.TIP.1`, `rqd_m.OBL.3`, `rqd_m.TIP.1`, `lrf_m.OBL.3`, `lrf_m.TIP.1`, `small_frag_m.OBL.3`, `small_frag_m.TIP.1`, `lito1.OBL.3`, `lito1.TIP.1`, `lito2.OBL.3`, `lito2.TIP.1`, `lito3.OBL.3`, `lito3.TIP.1`, `resistencia.OBL.3`, `resistencia.TIP.1`, `intemperismo.OBL.3`, `intemperismo.TIP.1`, `orientacion.OBL.3`, `orientacion.TIP.1`, `offset.OBL.3`, `offset.TIP.1`, `tipo_est1.OBL.3`, `tipo_est1.TIP.1`, `tipo_est2.OBL.3`, `tipo_est2.TIP.1`, `frac_nat.OBL.3`, `frac_nat.TIP.1`, `frac_buz30.OBL.3`, `frac_buz30.TIP.1`, `frac_buz60.OBL.3`, `frac_buz60.TIP.1`, `frac_buz90.OBL.3`, `frac_buz90.TIP.1`, `abertura.OBL.3`, `abertura.TIP.1`, `rugosidad.OBL.3`, `rugosidad.TIP.1`, `jrc10.OBL.3`, `jrc10.TIP.1`, `relleno1.OBL.3`, `relleno1.TIP.1`, `relleno2.OBL.3`, `relleno2.TIP.1`, `espesor.OBL.3`, `espesor.TIP.1`, `agua_obs.OBL.3`, `agua_obs.TIP.1`, `turno.OBL.3`, `turno.TIP.1`, `comentarios.OBL.3`, `comentarios.TIP.1`

**Estado:** derivada del diccionario de columnas y esquema físico en [models.py:118-151](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L118-L151).

| Columna de Logueo | Columna en BD | Tipo y tamaño | Nulable | Línea en models.py |
| :--- | :--- | :--- | :--- | :--- |
| `corrida` | `dbo.LogueoGeotecnicoGeneral.NumeroRegistro` | Entero `INT` | No | 123 |
| `de` | `dbo.LogueoGeotecnicoGeneral.IntervaloDe` | Decimal `NUMERIC(10,2)` | No | 124 |
| `a` | `dbo.LogueoGeotecnicoGeneral.IntervaloA` | Decimal `NUMERIC(10,2)` | No | 125 |
| `rec_m` | `dbo.LogueoGeotecnicoGeneral.LongitudRecuperada` | Decimal `NUMERIC(10,2)` | Sí | 126 |
| `rqd_m` | `dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm` | Decimal `NUMERIC(10,2)` | Sí | 127 |
| `lrf_m` | `dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada` | Decimal `NUMERIC(10,2)` | Sí | 128 |
| `small_frag_m` | `dbo.LogueoGeotecnicoGeneral.LongitudFragmentos` | Decimal `NUMERIC(10,2)` | Sí | 127 |
| `lito1` | `dbo.LogueoGeotecnicoGeneral.Litologia1ID` | Entero FK `INT` | Sí | 131 |
| `lito2` | `dbo.LogueoGeotecnicoGeneral.Litologia2ID` | Entero FK `INT` | Sí | 132 |
| `lito3` | `dbo.LogueoGeotecnicoGeneral.Litologia3ID` | Entero FK `INT` | Sí | 133 |
| `resistencia` | `dbo.LogueoGeotecnicoGeneral.ResistenciaEstimada` | Texto `VARCHAR(50)` | Sí | 134 |
| `orientacion` | `dbo.LogueoGeotecnicoGeneral.Orientacion` | Texto `VARCHAR(20)` | Sí | 102 |
| `offset` | `dbo.LogueoGeotecnicoGeneral.Offset` | Decimal `NUMERIC(5,2)` | Sí | 103 |
| `tipo_est1` | `dbo.LogueoGeotecnicoGeneral.TipoEstructura1ID` | Entero FK `INT` | Sí | 135 |
| `tipo_est2` | `dbo.LogueoGeotecnicoGeneral.TipoEstructura2ID` | Entero FK `INT` | Sí | 136 |
| `frac_nat` | `dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales` | Entero `INT` | Sí | 130 |
| `frac_buz30` | `dbo.LogueoGeotecnicoGeneral.NumFracBuz30` | Entero `INT` | Sí | 137 |
| `frac_buz60` | `dbo.LogueoGeotecnicoGeneral.NumFrac30a60` | Entero `INT` | Sí | 138 |
| `frac_buz90` | `dbo.LogueoGeotecnicoGeneral.NumFracBuz60` | Entero `INT` | Sí | 139 |
| `abertura` | `dbo.LogueoGeotecnicoGeneral.Abertura` | Decimal `NUMERIC(10,2)` | Sí | 140 |
| `rugosidad` | `dbo.LogueoGeotecnicoGeneral.Rugosidad` | Texto `VARCHAR(50)` | Sí | 141 |
| `jrc10` | `dbo.LogueoGeotecnicoGeneral.JRC10` | Decimal `NUMERIC(5,2)` | Sí | 142 |
| `intemperismo` | `dbo.LogueoGeotecnicoGeneral.GradoIntemperismo` | Texto `VARCHAR(50)` | Sí | 143 |
| `relleno1` | `dbo.LogueoGeotecnicoGeneral.TipoRelleno1` | Texto `VARCHAR(100)` | Sí | 144 |
| `relleno2` | `dbo.LogueoGeotecnicoGeneral.TipoRelleno2` | Texto `VARCHAR(100)` | Sí | 145 |
| `espesor` | `dbo.LogueoGeotecnicoGeneral.EspesorRelleno` | Decimal `NUMERIC(10,2)` | Sí | 146 |
| `agua_obs` | `dbo.LogueoGeotecnicoGeneral.PresenciaAgua` | Texto `VARCHAR(50)` | Sí | 147 |
| `turno` | `dbo.LogueoGeotecnicoGeneral.Turno` | Texto `VARCHAR(2)` | Sí | 118 |
| `comentarios` | `dbo.LogueoGeotecnicoGeneral.Comentarios` | Texto `VARCHAR(MAX)` | Sí | 149 |

- *v2.4:* ficha de apoyo; los datos de cada columna se deciden en su hoja.

---

## APÉNDICE B. MATRIZ DE COBERTURA Y TRAZABILIDAD

Esta matriz demuestra que el 100% de los códigos de backend, reglas de QAQC del frontend y comportamientos implícitos de Capa C del módulo LGG están mapeados a fichas y hojas de columna.


(LGG)

A continuación se detalla la matriz de correspondencia entre cada elemento de validación del sistema relacionado con LGG y su ficha atómica asignada en este catálogo.

### 7.1 Reglas de Backend (MASTER_ERROR_RULES / Códigos de Engine)

| Código Backend | Descripción en Código | Ficha Asignada | Estado de Cobertura | Motivo si está Sin Ficha |
| :--- | :--- | :--- | :--- | :--- |
| `R100_DUP_CORRIDA` | Número de corrida duplicado en el mismo taladro | `LGG-DUP-001` | **CUBIERTO** | N/A |
| `R100_EMPTY` | Campo obligatorio se encuentra vacío | `LGG-MAN-001` | **CUBIERTO** | N/A |
| `R100_NODATA` | Campo obligatorio no contiene información (-1) | `LGG-MAN-001` | **CUBIERTO** | N/A |
| `R101` | Longitud de corrida perforada debe ser positiva | `LGG-GEO-001` | **CUBIERTO** | N/A |
| `R102` | Longitud de corrida perforada excede límite crítico 1.6m | `LGG-GEO-002` | **CUBIERTO** | N/A |
| `R103` | Longitud recuperada mayor que avance perforado | `LGG-REC-001` | **CUBIERTO** | N/A |
| `R104` | Metraje RQD mayor que longitud recuperada | `LGG-REC-002` | **CUBIERTO** | N/A |
| `R105` | Longitud de roca fracturada mayor que recuperación | `LGG-REC-003` | **CUBIERTO** | N/A |
| `R106` | Suma de fragmentos físicos supera avance perforado | `LGG-REC-004` | **CUBIERTO** | N/A |
| `R106B` | Suma de fragmentos físicos supera recuperación + 0.02m | `LGG-REC-005` | **CUBIERTO** | N/A |
| `R107` | Sumatoria de buzamientos no coincide con conteo general | `LGG-FRC-001` | **CUBIERTO** | N/A |
| `R108` | Espesor de relleno mayor que abertura de junta | `LGG-REL-001` | **CUBIERTO** | N/A |
| `R109` | Espesor declarado pero abertura es 0mm | `LGG-REL-002` | **CUBIERTO** | N/A |
| `R110` | Abertura mayor a 0mm sin espesor registrado | `LGG-REL-003` | **CUBIERTO** | N/A |
| `R111` | Código estructura "J" reconocido como "JN" | `LGG-CAT-001` | **CUBIERTO** | N/A |
| `R111_INV` | Código de estructura 1 no válido | `LGG-CAT-001` | **CUBIERTO** | N/A |
| `R112_INV` | Código de estructura 2 no válido | `LGG-CAT-001` | **CUBIERTO** | N/A |
| `R113_INV` | Código de rugosidad no válido | `LGG-CAT-002` | **CUBIERTO** | N/A |
| `R114_INV` | Línea de orientación no válida | `LGG-CAT-003` | **CUBIERTO** | N/A |
| `R115_INV` | Turno operativo no válido | `LGG-CAT-003` | **CUBIERTO** | N/A |
| `R116` / `R117` | Rango de JRC10 (> 20 o < 0) | `LGG-CAT-004` | **CUBIERTO** | N/A |
| `R118` | Valor de FRF no puede ser negativo | `LGG-RNG-003` | **CUBIERTO** | N/A |
| `R119` | Valor de FRF debe ser un número entero | `LGG-FRF-002` | **CUBIERTO** | N/A |
| `R120` | Valor de FRF no coincide con fórmula calculada | `LGG-FRF-001` | **CUBIERTO** | N/A |
| `R122` | Ruptura de continuidad espacial detectada (Brecha) | `LGG-ESP-001` | **CUBIERTO** | N/A |
| `R122_OVERLAP` | Intervalo solapado o traslape espacial detectado | `LGG-ESP-002` | **CUBIERTO** | N/A |
| `R124` | Valor de 'de:' no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R125` | Valor de 'a:' no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R126` | Longitud recuperada no puede ser negativa | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R127` | Metraje RQD no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R128` | Longitud de roca fracturada no puede ser negativa | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R129` | Metraje de fragmentos <10cm no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R130` | Insumos negativos o dependencias mal calculadas | `LGG-FRF-003` / `LGG-RNG-002` | **CUBIERTO** | N/A (código compartido) |
| `R131` | Fracturas en Buz<30° no puede ser negativo | `LGG-RNG-002` | **CUBIERTO** | N/A |
| `R132` | Fracturas en 30°-60° no puede ser negativo | `LGG-RNG-002` | **CUBIERTO** | N/A |
| `R133` | Fracturas en Buz>60° no puede ser negativo | `LGG-RNG-002` | **CUBIERTO** | N/A |
| `R134` | Abertura de junta no puede ser negativa | `LGG-RNG-003` | **CUBIERTO** | N/A |
| `R135` | Espesor de relleno no puede ser negativo | `LGG-RNG-003` | **CUBIERTO** | N/A |
| `R136` | Año de campaña no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R137` | Fracturas deben ser números enteros | `LGG-FRC-002` | **CUBIERTO** | N/A |
| `R141` | Incompatibilidad geomecánica en RQD | `LGG-GEO-004` | **CUBIERTO** | N/A |
| `R150` | Discrepancia avance reportado vs A - De | `LGG-TRN-002` | **CUBIERTO** | N/A |
| `R151` | Discrepancia en suma reportada de fragmentos | `LGG-REC-006` | **CUBIERTO** | N/A |
| `R152` | Suma de fragmentos reportada excede avance | `LGG-REC-006` | **CUBIERTO** | N/A |
| `R153` | Discrepancia entre índice R y código ISRM | `LGG-CAT-006` | **CUBIERTO** | N/A |
| `R154` | Desplazamiento OFFSET fuera de rango [0, 360] | `LGG-RNG-004` | **CUBIERTO** | N/A |
| `R155` | Discrepancia en sum_frac_nat vs frac_nat | `LGG-FRC-003` | **CUBIERTO** | N/A |
| `R_HVY_CRUSHED_ZONE` | Zona triturada continua sin estructura mayor | `LGG-HVY-001` | **CUBIERTO** | N/A |
| `R_HVY_COMPETENCE_DROP` | Caída abrupta de competencia en litología homogénea | `LGG-HVY-002` | **CUBIERTO** | N/A |

### 7.2 Reglas de Frontend QAQC (`qaQcRules.ts`)

| Regla Frontend QAQC | Ficha Asignada | Estado de Cobertura |
| :--- | :--- | :--- |
| `LGG_CONTINUIDAD_ESPACIAL` | `LGG-ESP-001` (y relacionada en `LGG-ESP-002`) | **CUBIERTO** |
| `LGG_A_MAYOR_DE` | `LGG-GEO-001` | **CUBIERTO** |
| `LGG_PERF_MAXIMO_1_6` | `LGG-GEO-002` | **CUBIERTO** |
| `LGG_REC_EXCEDE_PERF` | `LGG-REC-001` | **CUBIERTO** |
| `LGG_RQD_EXCEDE_REC` | `LGG-REC-002` | **CUBIERTO** |
| `LGG_LRF_EXCEDE_REC` | `LGG-REC-003` | **CUBIERTO** |
| `LGG_SUMA_FRAGMENTOS_EXCEDE_PERF` | `LGG-REC-004` | **CUBIERTO** |
| `LGG_BUZAMIENTOS_NO_COINCIDEN` | `LGG-FRC-001` | **CUBIERTO** |
| `LGG_ESPESOR_SUPERA_ABERTURA` | `LGG-REL-001` | **CUBIERTO** |
| `LGG_ESPESOR_SIN_ABERTURA` | `LGG-REL-002` | **CUBIERTO** |
| `LGG_ABERTURA_SIN_ESPESOR` | `LGG-REL-003` | **CUBIERTO** |
| `LGG_RESISTENCIA_INTEMPERISMO` | `LGG-GEO-003` | **CUBIERTO** |

### 7.3 Mecanismos de Capa C (Frontend UI / Implícitos)

| Mecanismo Capa C | Archivo : Línea | Ficha Asignada | Estado de Cobertura |
| :--- | :--- | :--- | :--- |
| Render de celdas `-1` como `'-'` | `BaseEditableGrid.tsx:348` | `LGG-TRN-001` | **CUBIERTO** |
| Transformación de celda vacía `""` a `-1` | `BaseEditableGrid.tsx:377-385` | `LGG-TRN-001` | **CUBIERTO** |
| Inicialización de corrida con `-1` | `useLggState.ts:233-264` | `LGG-TRN-001` | **CUBIERTO** |
| Clamping de cotas `de`, `a` a mínimo 0 | `useLggState.ts:354-360` | `LGG-RNG-001` | **CUBIERTO** |
| Clamping de metrajes a mínimo -1 | `useLggState.ts:362-368` | `LGG-RNG-001` | **CUBIERTO** |
| Clamping de rugosidad a [0, 9] | `useLggState.ts:322-331` | `LGG-CAT-002` | **CUBIERTO** |
| Clamping de JRC10 a [0, 20] | `useLggState.ts:312-321` | `LGG-CAT-004` | **CUBIERTO** |
| Clamping de OFFSET a [0, 360] | `useLggState.ts:339-353` | `LGG-RNG-004` | **CUBIERTO** |
| Cascada jerárquica de litologías | `useLggState.ts:298-308` | `LGG-CAT-005` | **CUBIERTO** |
| Autocalculado de avance `perf` | `lggColumns.tsx:184-194` | `LGG-TRN-002` | **CUBIERTO** |
| Indicador visual `alert_sum_control` | `lggColumns.tsx:196-220` | `LGG-REC-001` | **CUBIERTO** |
| Indicador visual `sum_control_check` | `lggColumns.tsx:296-309` | `LGG-REC-005` | **CUBIERTO** |
| Indicador visual `alert_fn` | `lggColumns.tsx:554-569` | `LGG-FRC-001` | **CUBIERTO** |
| Indicador visual `alert_abert_rell` | `lggColumns.tsx:683-698` | `LGG-REL-002` / `LGG-REL-003` | **CUBIERTO** |
| Autocalculado de FRF reactivo | `lggColumns.tsx:254-259` | `LGG-FRF-001` | **CUBIERTO** |
| Selectores cerrados de estructuras | `lggColumns.tsx:494, 502` | `LGG-CAT-001` | **CUBIERTO** |
| Selectores cerrados de orientación | `lggColumns.tsx:478` | `LGG-CAT-003` | **CUBIERTO** |
| Inserción y clonación de corridas | `useLggState.ts:227-291` | `LGG-TRN-003` | **CUBIERTO** |

---

### GEN-BD-002: Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoGeotecnicoGeneral`)

**Usado en filas de hoja:** `corrida.OBL.3`, `corrida.TIP.1`, `de.OBL.3`, `de.TIP.1`, `a.OBL.3`, `a.TIP.1`, `rec_m.OBL.3`, `rec_m.TIP.1`, `rqd_m.OBL.3`, `rqd_m.TIP.1`, `lrf_m.OBL.3`, `lrf_m.TIP.1`, `small_frag_m.OBL.3`, `small_frag_m.TIP.1`, `lito1.OBL.3`, `lito1.TIP.1`, `lito2.OBL.3`, `lito2.TIP.1`, `lito3.OBL.3`, `lito3.TIP.1`, `resistencia.OBL.3`, `resistencia.TIP.1`, `intemperismo.OBL.3`, `intemperismo.TIP.1`, `orientacion.OBL.3`, `orientacion.TIP.1`, `offset.OBL.3`, `offset.TIP.1`, `tipo_est1.OBL.3`, `tipo_est1.TIP.1`, `tipo_est2.OBL.3`, `tipo_est2.TIP.1`, `frac_nat.OBL.3`, `frac_nat.TIP.1`, `frac_buz30.OBL.3`, `frac_buz30.TIP.1`, `frac_buz60.OBL.3`, `frac_buz60.TIP.1`, `frac_buz90.OBL.3`, `frac_buz90.TIP.1`, `abertura.OBL.3`, `abertura.TIP.1`, `rugosidad.OBL.3`, `rugosidad.TIP.1`, `jrc10.OBL.3`, `jrc10.TIP.1`, `relleno1.OBL.3`, `relleno1.TIP.1`, `relleno2.OBL.3`, `relleno2.TIP.1`, `espesor.OBL.3`, `espesor.TIP.1`, `agua_obs.OBL.3`, `agua_obs.TIP.1`, `turno.OBL.3`, `turno.TIP.1`, `comentarios.OBL.3`, `comentarios.TIP.1`

**Estado:** derivada del diccionario de columnas y esquema físico en [models.py:118-151](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L118-L151).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend BD)** | [models.py:118-151](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L118-L151) | Restricciones de esquema físico | CRITICA | Tipos, longitudes y NOT NULL de SQL Server | Rechazo / rollback de transacción ante datos inválidos | Invalida y rechaza inserción en BD | **MISMA CONDICIÓN** |


| Columna de Logueo | Columna en BD | Tipo y tamaño | Nulable | Línea en models.py |
| :--- | :--- | :--- | :--- | :--- |
| `corrida` | `dbo.LogueoGeotecnicoGeneral.NumeroRegistro` | Entero `INT` | No | 123 |
| `de` | `dbo.LogueoGeotecnicoGeneral.IntervaloDe` | Decimal `NUMERIC(10,2)` | No | 124 |
| `a` | `dbo.LogueoGeotecnicoGeneral.IntervaloA` | Decimal `NUMERIC(10,2)` | No | 125 |
| `rec_m` | `dbo.LogueoGeotecnicoGeneral.LongitudRecuperada` | Decimal `NUMERIC(10,2)` | Sí | 126 |
| `rqd_m` | `dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm` | Decimal `NUMERIC(10,2)` | Sí | 127 |
| `lrf_m` | `dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada` | Decimal `NUMERIC(10,2)` | Sí | 128 |
| `small_frag_m` | `dbo.LogueoGeotecnicoGeneral.LongitudFragmentos` | Decimal `NUMERIC(10,2)` | Sí | 127 |
| `lito1` | `dbo.LogueoGeotecnicoGeneral.Litologia1ID` | Entero FK `INT` | Sí | 131 |
| `lito2` | `dbo.LogueoGeotecnicoGeneral.Litologia2ID` | Entero FK `INT` | Sí | 132 |
| `lito3` | `dbo.LogueoGeotecnicoGeneral.Litologia3ID` | Entero FK `INT` | Sí | 133 |
| `resistencia` | `dbo.LogueoGeotecnicoGeneral.ResistenciaEstimada` | Texto `VARCHAR(50)` | Sí | 134 |
| `orientacion` | `dbo.LogueoGeotecnicoGeneral.Orientacion` | Texto `VARCHAR(20)` | Sí | 102 |
| `offset` | `dbo.LogueoGeotecnicoGeneral.Offset` | Decimal `NUMERIC(5,2)` | Sí | 103 |
| `tipo_est1` | `dbo.LogueoGeotecnicoGeneral.TipoEstructura1ID` | Entero FK `INT` | Sí | 135 |
| `tipo_est2` | `dbo.LogueoGeotecnicoGeneral.TipoEstructura2ID` | Entero FK `INT` | Sí | 136 |
| `frac_nat` | `dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales` | Entero `INT` | Sí | 130 |
| `frac_buz30` | `dbo.LogueoGeotecnicoGeneral.NumFracBuz30` | Entero `INT` | Sí | 137 |
| `frac_buz60` | `dbo.LogueoGeotecnicoGeneral.NumFrac30a60` | Entero `INT` | Sí | 138 |
| `frac_buz90` | `dbo.LogueoGeotecnicoGeneral.NumFracBuz60` | Entero `INT` | Sí | 139 |
| `abertura` | `dbo.LogueoGeotecnicoGeneral.Abertura` | Decimal `NUMERIC(10,2)` | Sí | 140 |
| `rugosidad` | `dbo.LogueoGeotecnicoGeneral.Rugosidad` | Texto `VARCHAR(50)` | Sí | 141 |
| `jrc10` | `dbo.LogueoGeotecnicoGeneral.JRC10` | Decimal `NUMERIC(5,2)` | Sí | 142 |
| `intemperismo` | `dbo.LogueoGeotecnicoGeneral.GradoIntemperismo` | Texto `VARCHAR(50)` | Sí | 143 |
| `relleno1` | `dbo.LogueoGeotecnicoGeneral.TipoRelleno1` | Texto `VARCHAR(100)` | Sí | 144 |
| `relleno2` | `dbo.LogueoGeotecnicoGeneral.TipoRelleno2` | Texto `VARCHAR(100)` | Sí | 145 |
| `espesor` | `dbo.LogueoGeotecnicoGeneral.EspesorRelleno` | Decimal `NUMERIC(10,2)` | Sí | 146 |
| `agua_obs` | `dbo.LogueoGeotecnicoGeneral.PresenciaAgua` | Texto `VARCHAR(50)` | Sí | 147 |
| `turno` | `dbo.LogueoGeotecnicoGeneral.Turno` | Texto `VARCHAR(2)` | Sí | 118 |
| `comentarios` | `dbo.LogueoGeotecnicoGeneral.Comentarios` | Texto `VARCHAR(MAX)` | Sí | 149 |

- *v2.4:* ficha de apoyo; los datos de cada columna se deciden en su hoja.

---

## APÉNDICE B. MATRIZ DE COBERTURA Y TRAZABILIDAD

Esta matriz demuestra que el 100% de los códigos de backend, reglas de QAQC del frontend y comportamientos implícitos de Capa C del módulo LGG están mapeados a fichas y hojas de columna.

---

### GEN-BD-002: Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoGeotecnicoGeneral`)

**Usado en filas de hoja:** `corrida.OBL.3`, `corrida.TIP.1`, `de.OBL.3`, `de.TIP.1`, `a.OBL.3`, `a.TIP.1`, `rec_m.OBL.3`, `rec_m.TIP.1`, `rqd_m.OBL.3`, `rqd_m.TIP.1`, `lrf_m.OBL.3`, `lrf_m.TIP.1`, `small_frag_m.OBL.3`, `small_frag_m.TIP.1`, `lito1.OBL.3`, `lito1.TIP.1`, `lito2.OBL.3`, `lito2.TIP.1`, `lito3.OBL.3`, `lito3.TIP.1`, `resistencia.OBL.3`, `resistencia.TIP.1`, `intemperismo.OBL.3`, `intemperismo.TIP.1`, `orientacion.OBL.3`, `orientacion.TIP.1`, `offset.OBL.3`, `offset.TIP.1`, `tipo_est1.OBL.3`, `tipo_est1.TIP.1`, `tipo_est2.OBL.3`, `tipo_est2.TIP.1`, `frac_nat.OBL.3`, `frac_nat.TIP.1`, `frac_buz30.OBL.3`, `frac_buz30.TIP.1`, `frac_buz60.OBL.3`, `frac_buz60.TIP.1`, `frac_buz90.OBL.3`, `frac_buz90.TIP.1`, `abertura.OBL.3`, `abertura.TIP.1`, `rugosidad.OBL.3`, `rugosidad.TIP.1`, `jrc10.OBL.3`, `jrc10.TIP.1`, `relleno1.OBL.3`, `relleno1.TIP.1`, `relleno2.OBL.3`, `relleno2.TIP.1`, `espesor.OBL.3`, `espesor.TIP.1`, `agua_obs.OBL.3`, `agua_obs.TIP.1`, `turno.OBL.3`, `turno.TIP.1`, `comentarios.OBL.3`, `comentarios.TIP.1`

**Estado:** derivada del diccionario de columnas y esquema físico en [models.py:118-151](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L118-L151).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend BD)** | [models.py:118-151](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L118-L151) | Restricciones de esquema físico | `CRITICA` | Tipos, longitudes y NOT NULL de SQL Server | Rechazo / rollback de transacción ante datos inválidos | Invalida y rechaza inserción en BD | **MISMA CONDICIÓN** |

| Columna de Logueo | Columna en BD | Tipo y tamaño | Nulable | Línea en models.py |
| :--- | :--- | :--- | :--- | :--- |
| `corrida` | `dbo.LogueoGeotecnicoGeneral.NumeroRegistro` | Entero `INT` | No | 123 |
| `de` | `dbo.LogueoGeotecnicoGeneral.IntervaloDe` | Decimal `NUMERIC(10,2)` | No | 124 |
| `a` | `dbo.LogueoGeotecnicoGeneral.IntervaloA` | Decimal `NUMERIC(10,2)` | No | 125 |
| `rec_m` | `dbo.LogueoGeotecnicoGeneral.LongitudRecuperada` | Decimal `NUMERIC(10,2)` | Sí | 126 |
| `rqd_m` | `dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm` | Decimal `NUMERIC(10,2)` | Sí | 127 |
| `lrf_m` | `dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada` | Decimal `NUMERIC(10,2)` | Sí | 128 |
| `small_frag_m` | `dbo.LogueoGeotecnicoGeneral.LongitudFragmentos` | Decimal `NUMERIC(10,2)` | Sí | 127 |
| `lito1` | `dbo.LogueoGeotecnicoGeneral.Litologia1ID` | Entero FK `INT` | Sí | 131 |
| `lito2` | `dbo.LogueoGeotecnicoGeneral.Litologia2ID` | Entero FK `INT` | Sí | 132 |
| `lito3` | `dbo.LogueoGeotecnicoGeneral.Litologia3ID` | Entero FK `INT` | Sí | 133 |
| `resistencia` | `dbo.LogueoGeotecnicoGeneral.ResistenciaEstimada` | Texto `VARCHAR(50)` | Sí | 134 |
| `orientacion` | `dbo.LogueoGeotecnicoGeneral.Orientacion` | Texto `VARCHAR(20)` | Sí | 102 |
| `offset` | `dbo.LogueoGeotecnicoGeneral.Offset` | Decimal `NUMERIC(5,2)` | Sí | 103 |
| `tipo_est1` | `dbo.LogueoGeotecnicoGeneral.TipoEstructura1ID` | Entero FK `INT` | Sí | 135 |
| `tipo_est2` | `dbo.LogueoGeotecnicoGeneral.TipoEstructura2ID` | Entero FK `INT` | Sí | 136 |
| `frac_nat` | `dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales` | Entero `INT` | Sí | 130 |
| `frac_buz30` | `dbo.LogueoGeotecnicoGeneral.NumFracBuz30` | Entero `INT` | Sí | 137 |
| `frac_buz60` | `dbo.LogueoGeotecnicoGeneral.NumFrac30a60` | Entero `INT` | Sí | 138 |
| `frac_buz90` | `dbo.LogueoGeotecnicoGeneral.NumFracBuz60` | Entero `INT` | Sí | 139 |
| `abertura` | `dbo.LogueoGeotecnicoGeneral.Abertura` | Decimal `NUMERIC(10,2)` | Sí | 140 |
| `rugosidad` | `dbo.LogueoGeotecnicoGeneral.Rugosidad` | Texto `VARCHAR(50)` | Sí | 141 |
| `jrc10` | `dbo.LogueoGeotecnicoGeneral.JRC10` | Decimal `NUMERIC(5,2)` | Sí | 142 |
| `intemperismo` | `dbo.LogueoGeotecnicoGeneral.GradoIntemperismo` | Texto `VARCHAR(50)` | Sí | 143 |
| `relleno1` | `dbo.LogueoGeotecnicoGeneral.TipoRelleno1` | Texto `VARCHAR(100)` | Sí | 144 |
| `relleno2` | `dbo.LogueoGeotecnicoGeneral.TipoRelleno2` | Texto `VARCHAR(100)` | Sí | 145 |
| `espesor` | `dbo.LogueoGeotecnicoGeneral.EspesorRelleno` | Decimal `NUMERIC(10,2)` | Sí | 146 |
| `agua_obs` | `dbo.LogueoGeotecnicoGeneral.PresenciaAgua` | Texto `VARCHAR(50)` | Sí | 147 |
| `turno` | `dbo.LogueoGeotecnicoGeneral.Turno` | Texto `VARCHAR(2)` | Sí | 118 |
| `comentarios` | `dbo.LogueoGeotecnicoGeneral.Comentarios` | Texto `VARCHAR(MAX)` | Sí | 149 |

- *v2.5:* Ficha de apoyo físico; los datos de cada columna se deciden en su hoja.

---

## APÉNDICE B. MATRIZ DE COBERTURA Y TRAZABILIDAD

Esta matriz demuestra que el 100% de los códigos de backend, reglas de QAQC del frontend y comportamientos implícitos de Capa C del módulo LGG están mapeados a fichas y hojas de columna.


(LGG)

A continuación se detalla la matriz de correspondencia entre cada elemento de validación del sistema relacionado con LGG y su ficha atómica asignada en este catálogo.

### 7.1 Reglas de Backend (MASTER_ERROR_RULES / Códigos de Engine)

| Código Backend | Descripción en Código | Ficha Asignada | Estado de Cobertura | Motivo si está Sin Ficha |
| :--- | :--- | :--- | :--- | :--- |
| `R100_DUP_CORRIDA` | Número de corrida duplicado en el mismo taladro | `LGG-DUP-001` | **CUBIERTO** | N/A |
| `R100_EMPTY` | Campo obligatorio se encuentra vacío | `LGG-MAN-001` | **CUBIERTO** | N/A |
| `R100_NODATA` | Campo obligatorio no contiene información (-1) | `LGG-MAN-001` | **CUBIERTO** | N/A |
| `R101` | Longitud de corrida perforada debe ser positiva | `LGG-GEO-001` | **CUBIERTO** | N/A |
| `R102` | Longitud de corrida perforada excede límite crítico 1.6m | `LGG-GEO-002` | **CUBIERTO** | N/A |
| `R103` | Longitud recuperada mayor que avance perforado | `LGG-REC-001` | **CUBIERTO** | N/A |
| `R104` | Metraje RQD mayor que longitud recuperada | `LGG-REC-002` | **CUBIERTO** | N/A |
| `R105` | Longitud de roca fracturada mayor que recuperación | `LGG-REC-003` | **CUBIERTO** | N/A |
| `R106` | Suma de fragmentos físicos supera avance perforado | `LGG-REC-004` | **CUBIERTO** | N/A |
| `R106B` | Suma de fragmentos físicos supera recuperación + 0.02m | `LGG-REC-005` | **CUBIERTO** | N/A |
| `R107` | Sumatoria de buzamientos no coincide con conteo general | `LGG-FRC-001` | **CUBIERTO** | N/A |
| `R108` | Espesor de relleno mayor que abertura de junta | `LGG-REL-001` | **CUBIERTO** | N/A |
| `R109` | Espesor declarado pero abertura es 0mm | `LGG-REL-002` | **CUBIERTO** | N/A |
| `R110` | Abertura mayor a 0mm sin espesor registrado | `LGG-REL-003` | **CUBIERTO** | N/A |
| `R111` | Código estructura "J" reconocido como "JN" | `LGG-CAT-001` | **CUBIERTO** | N/A |
| `R111_INV` | Código de estructura 1 no válido | `LGG-CAT-001` | **CUBIERTO** | N/A |
| `R112_INV` | Código de estructura 2 no válido | `LGG-CAT-001` | **CUBIERTO** | N/A |
| `R113_INV` | Código de rugosidad no válido | `LGG-CAT-002` | **CUBIERTO** | N/A |
| `R114_INV` | Línea de orientación no válida | `LGG-CAT-003` | **CUBIERTO** | N/A |
| `R115_INV` | Turno operativo no válido | `LGG-CAT-003` | **CUBIERTO** | N/A |
| `R116` / `R117` | Rango de JRC10 (> 20 o < 0) | `LGG-CAT-004` | **CUBIERTO** | N/A |
| `R118` | Valor de FRF no puede ser negativo | `LGG-RNG-003` | **CUBIERTO** | N/A |
| `R119` | Valor de FRF debe ser un número entero | `LGG-FRF-002` | **CUBIERTO** | N/A |
| `R120` | Valor de FRF no coincide con fórmula calculada | `LGG-FRF-001` | **CUBIERTO** | N/A |
| `R122` | Ruptura de continuidad espacial detectada (Brecha) | `LGG-ESP-001` | **CUBIERTO** | N/A |
| `R122_OVERLAP` | Intervalo solapado o traslape espacial detectado | `LGG-ESP-002` | **CUBIERTO** | N/A |
| `R124` | Valor de 'de:' no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R125` | Valor de 'a:' no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R126` | Longitud recuperada no puede ser negativa | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R127` | Metraje RQD no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R128` | Longitud de roca fracturada no puede ser negativa | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R129` | Metraje de fragmentos <10cm no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R130` | Insumos negativos o dependencias mal calculadas | `LGG-FRF-003` / `LGG-RNG-002` | **CUBIERTO** | N/A (código compartido) |
| `R131` | Fracturas en Buz<30° no puede ser negativo | `LGG-RNG-002` | **CUBIERTO** | N/A |
| `R132` | Fracturas en 30°-60° no puede ser negativo | `LGG-RNG-002` | **CUBIERTO** | N/A |
| `R133` | Fracturas en Buz>60° no puede ser negativo | `LGG-RNG-002` | **CUBIERTO** | N/A |
| `R134` | Abertura de junta no puede ser negativa | `LGG-RNG-003` | **CUBIERTO** | N/A |
| `R135` | Espesor de relleno no puede ser negativo | `LGG-RNG-003` | **CUBIERTO** | N/A |
| `R136` | Año de campaña no puede ser negativo | `LGG-RNG-001` | **CUBIERTO** | N/A |
| `R137` | Fracturas deben ser números enteros | `LGG-FRC-002` | **CUBIERTO** | N/A |
| `R141` | Incompatibilidad geomecánica en RQD | `LGG-GEO-004` | **CUBIERTO** | N/A |
| `R150` | Discrepancia avance reportado vs A - De | `LGG-TRN-002` | **CUBIERTO** | N/A |
| `R151` | Discrepancia en suma reportada de fragmentos | `LGG-REC-006` | **CUBIERTO** | N/A |
| `R152` | Suma de fragmentos reportada excede avance | `LGG-REC-006` | **CUBIERTO** | N/A |
| `R153` | Discrepancia entre índice R y código ISRM | `LGG-CAT-006` | **CUBIERTO** | N/A |
| `R154` | Desplazamiento OFFSET fuera de rango [0, 360] | `LGG-RNG-004` | **CUBIERTO** | N/A |
| `R155` | Discrepancia en sum_frac_nat vs frac_nat | `LGG-FRC-003` | **CUBIERTO** | N/A |
| `R_HVY_CRUSHED_ZONE` | Zona triturada continua sin estructura mayor | `LGG-HVY-001` | **CUBIERTO** | N/A |
| `R_HVY_COMPETENCE_DROP` | Caída abrupta de competencia en litología homogénea | `LGG-HVY-002` | **CUBIERTO** | N/A |

### 7.2 Reglas de Frontend QAQC (`qaQcRules.ts`)

| Regla Frontend QAQC | Ficha Asignada | Estado de Cobertura |
| :--- | :--- | :--- |
| `LGG_CONTINUIDAD_ESPACIAL` | `LGG-ESP-001` (y relacionada en `LGG-ESP-002`) | **CUBIERTO** |
| `LGG_A_MAYOR_DE` | `LGG-GEO-001` | **CUBIERTO** |
| `LGG_PERF_MAXIMO_1_6` | `LGG-GEO-002` | **CUBIERTO** |
| `LGG_REC_EXCEDE_PERF` | `LGG-REC-001` | **CUBIERTO** |
| `LGG_RQD_EXCEDE_REC` | `LGG-REC-002` | **CUBIERTO** |
| `LGG_LRF_EXCEDE_REC` | `LGG-REC-003` | **CUBIERTO** |
| `LGG_SUMA_FRAGMENTOS_EXCEDE_PERF` | `LGG-REC-004` | **CUBIERTO** |
| `LGG_BUZAMIENTOS_NO_COINCIDEN` | `LGG-FRC-001` | **CUBIERTO** |
| `LGG_ESPESOR_SUPERA_ABERTURA` | `LGG-REL-001` | **CUBIERTO** |
| `LGG_ESPESOR_SIN_ABERTURA` | `LGG-REL-002` | **CUBIERTO** |
| `LGG_ABERTURA_SIN_ESPESOR` | `LGG-REL-003` | **CUBIERTO** |
| `LGG_RESISTENCIA_INTEMPERISMO` | `LGG-GEO-003` | **CUBIERTO** |

### 7.3 Mecanismos de Capa C (Frontend UI / Implícitos)

| Mecanismo Capa C | Archivo : Línea | Ficha Asignada | Estado de Cobertura |
| :--- | :--- | :--- | :--- |
| Render de celdas `-1` como `'-'` | `BaseEditableGrid.tsx:348` | `LGG-TRN-001` | **CUBIERTO** |
| Transformación de celda vacía `""` a `-1` | `BaseEditableGrid.tsx:377-385` | `LGG-TRN-001` | **CUBIERTO** |
| Inicialización de corrida con `-1` | `useLggState.ts:233-264` | `LGG-TRN-001` | **CUBIERTO** |
| Clamping de cotas `de`, `a` a mínimo 0 | `useLggState.ts:354-360` | `LGG-RNG-001` | **CUBIERTO** |
| Clamping de metrajes a mínimo -1 | `useLggState.ts:362-368` | `LGG-RNG-001` | **CUBIERTO** |
| Clamping de rugosidad a [0, 9] | `useLggState.ts:322-331` | `LGG-CAT-002` | **CUBIERTO** |
| Clamping de JRC10 a [0, 20] | `useLggState.ts:312-321` | `LGG-CAT-004` | **CUBIERTO** |
| Clamping de OFFSET a [0, 360] | `useLggState.ts:339-353` | `LGG-RNG-004` | **CUBIERTO** |
| Cascada jerárquica de litologías | `useLggState.ts:298-308` | `LGG-CAT-005` | **CUBIERTO** |
| Autocalculado de avance `perf` | `lggColumns.tsx:184-194` | `LGG-TRN-002` | **CUBIERTO** |
| Indicador visual `alert_sum_control` | `lggColumns.tsx:196-220` | `LGG-REC-001` | **CUBIERTO** |
| Indicador visual `sum_control_check` | `lggColumns.tsx:296-309` | `LGG-REC-005` | **CUBIERTO** |
| Indicador visual `alert_fn` | `lggColumns.tsx:554-569` | `LGG-FRC-001` | **CUBIERTO** |
| Indicador visual `alert_abert_rell` | `lggColumns.tsx:683-698` | `LGG-REL-002` / `LGG-REL-003` | **CUBIERTO** |
| Autocalculado de FRF reactivo | `lggColumns.tsx:254-259` | `LGG-FRF-001` | **CUBIERTO** |
| Selectores cerrados de estructuras | `lggColumns.tsx:494, 502` | `LGG-CAT-001` | **CUBIERTO** |
| Selectores cerrados de orientación | `lggColumns.tsx:478` | `LGG-CAT-003` | **CUBIERTO** |
| Inserción y clonación de corridas | `useLggState.ts:227-291` | `LGG-TRN-003` | **CUBIERTO** |

---

### GEN-BD-002: Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoGeotecnicoGeneral`)

**Usado en filas de hoja:** `corrida.OBL.3`, `corrida.TIP.1`, `de.OBL.3`, `de.TIP.1`, `a.OBL.3`, `a.TIP.1`, `rec_m.OBL.3`, `rec_m.TIP.1`, `rqd_m.OBL.3`, `rqd_m.TIP.1`, `lrf_m.OBL.3`, `lrf_m.TIP.1`, `small_frag_m.OBL.3`, `small_frag_m.TIP.1`, `lito1.OBL.3`, `lito1.TIP.1`, `lito2.OBL.3`, `lito2.TIP.1`, `lito3.OBL.3`, `lito3.TIP.1`, `resistencia.OBL.3`, `resistencia.TIP.1`, `intemperismo.OBL.3`, `intemperismo.TIP.1`, `orientacion.OBL.3`, `orientacion.TIP.1`, `offset.OBL.3`, `offset.TIP.1`, `tipo_est1.OBL.3`, `tipo_est1.TIP.1`, `tipo_est2.OBL.3`, `tipo_est2.TIP.1`, `frac_nat.OBL.3`, `frac_nat.TIP.1`, `frac_buz30.OBL.3`, `frac_buz30.TIP.1`, `frac_buz60.OBL.3`, `frac_buz60.TIP.1`, `frac_buz90.OBL.3`, `frac_buz90.TIP.1`, `abertura.OBL.3`, `abertura.TIP.1`, `rugosidad.OBL.3`, `rugosidad.TIP.1`, `jrc10.OBL.3`, `jrc10.TIP.1`, `relleno1.OBL.3`, `relleno1.TIP.1`, `relleno2.OBL.3`, `relleno2.TIP.1`, `espesor.OBL.3`, `espesor.TIP.1`, `agua_obs.OBL.3`, `agua_obs.TIP.1`, `turno.OBL.3`, `turno.TIP.1`, `comentarios.OBL.3`, `comentarios.TIP.1`

**Estado:** derivada del diccionario de columnas y esquema físico en [models.py:118-151](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L118-L151).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend BD)** | [models.py:118-151](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L118-L151) | Restricciones de esquema físico | CRITICA | Tipos, longitudes y NOT NULL de SQL Server | Rechazo / rollback de transacción ante datos inválidos | Invalida y rechaza inserción en BD | **MISMA CONDICIÓN** |


| Columna de Logueo | Columna en BD | Tipo y tamaño | Nulable | Línea en models.py |
| :--- | :--- | :--- | :--- | :--- |
| `corrida` | `dbo.LogueoGeotecnicoGeneral.NumeroRegistro` | Entero `INT` | No | 123 |
| `de` | `dbo.LogueoGeotecnicoGeneral.IntervaloDe` | Decimal `NUMERIC(10,2)` | No | 124 |
| `a` | `dbo.LogueoGeotecnicoGeneral.IntervaloA` | Decimal `NUMERIC(10,2)` | No | 125 |
| `rec_m` | `dbo.LogueoGeotecnicoGeneral.LongitudRecuperada` | Decimal `NUMERIC(10,2)` | Sí | 126 |
| `rqd_m` | `dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm` | Decimal `NUMERIC(10,2)` | Sí | 127 |
| `lrf_m` | `dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada` | Decimal `NUMERIC(10,2)` | Sí | 128 |
| `small_frag_m` | `dbo.LogueoGeotecnicoGeneral.LongitudFragmentos` | Decimal `NUMERIC(10,2)` | Sí | 127 |
| `lito1` | `dbo.LogueoGeotecnicoGeneral.Litologia1ID` | Entero FK `INT` | Sí | 131 |
| `lito2` | `dbo.LogueoGeotecnicoGeneral.Litologia2ID` | Entero FK `INT` | Sí | 132 |
| `lito3` | `dbo.LogueoGeotecnicoGeneral.Litologia3ID` | Entero FK `INT` | Sí | 133 |
| `resistencia` | `dbo.LogueoGeotecnicoGeneral.ResistenciaEstimada` | Texto `VARCHAR(50)` | Sí | 134 |
| `orientacion` | `dbo.LogueoGeotecnicoGeneral.Orientacion` | Texto `VARCHAR(20)` | Sí | 102 |
| `offset` | `dbo.LogueoGeotecnicoGeneral.Offset` | Decimal `NUMERIC(5,2)` | Sí | 103 |
| `tipo_est1` | `dbo.LogueoGeotecnicoGeneral.TipoEstructura1ID` | Entero FK `INT` | Sí | 135 |
| `tipo_est2` | `dbo.LogueoGeotecnicoGeneral.TipoEstructura2ID` | Entero FK `INT` | Sí | 136 |
| `frac_nat` | `dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales` | Entero `INT` | Sí | 130 |
| `frac_buz30` | `dbo.LogueoGeotecnicoGeneral.NumFracBuz30` | Entero `INT` | Sí | 137 |
| `frac_buz60` | `dbo.LogueoGeotecnicoGeneral.NumFrac30a60` | Entero `INT` | Sí | 138 |
| `frac_buz90` | `dbo.LogueoGeotecnicoGeneral.NumFracBuz60` | Entero `INT` | Sí | 139 |
| `abertura` | `dbo.LogueoGeotecnicoGeneral.Abertura` | Decimal `NUMERIC(10,2)` | Sí | 140 |
| `rugosidad` | `dbo.LogueoGeotecnicoGeneral.Rugosidad` | Texto `VARCHAR(50)` | Sí | 141 |
| `jrc10` | `dbo.LogueoGeotecnicoGeneral.JRC10` | Decimal `NUMERIC(5,2)` | Sí | 142 |
| `intemperismo` | `dbo.LogueoGeotecnicoGeneral.GradoIntemperismo` | Texto `VARCHAR(50)` | Sí | 143 |
| `relleno1` | `dbo.LogueoGeotecnicoGeneral.TipoRelleno1` | Texto `VARCHAR(100)` | Sí | 144 |
| `relleno2` | `dbo.LogueoGeotecnicoGeneral.TipoRelleno2` | Texto `VARCHAR(100)` | Sí | 145 |
| `espesor` | `dbo.LogueoGeotecnicoGeneral.EspesorRelleno` | Decimal `NUMERIC(10,2)` | Sí | 146 |
| `agua_obs` | `dbo.LogueoGeotecnicoGeneral.PresenciaAgua` | Texto `VARCHAR(50)` | Sí | 147 |
| `turno` | `dbo.LogueoGeotecnicoGeneral.Turno` | Texto `VARCHAR(2)` | Sí | 118 |
| `comentarios` | `dbo.LogueoGeotecnicoGeneral.Comentarios` | Texto `VARCHAR(MAX)` | Sí | 149 |

- *v2.4:* ficha de apoyo; los datos de cada columna se deciden en su hoja.

---

## APÉNDICE B. MATRIZ DE COBERTURA Y TRAZABILIDAD

Esta matriz demuestra que el 100% de los códigos de backend, reglas de QAQC del frontend y comportamientos implícitos de Capa C del módulo LGG están mapeados a fichas y hojas de columna.

