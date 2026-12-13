# MÓDULO 1: COLLAR & SURVEY — HOJAS POR COLUMNA

> **Documento:** `01_COLLAR_Y_SURVEY.md`
> **Versión:** 2.3 (reorganizado por columna)
> **Ámbito:** Cabecera de sondaje (`dbo.Sondajes`, `dbo.Collar`), mediciones de trayectoria (`dbo.Survey`), lector Excel (`collar_survey_reader.py`) y componente `CollarView.tsx`.
> **Base de este documento:** el catálogo v2.2 reordenado por columna. **No se reabrió el código** al armarlo: todo lo marcado "por confirmar" o "por verificar" y las fichas con estado ⚠ deben confirmarse en el código antes de dar una columna por terminada.

---

## 1. CÓMO USAR ESTE DOCUMENTO

- **Una hoja por columna.** Cada hoja reúne todo lo que le pasa a esa columna: obligatoriedad, tipo, límites, unicidad/existencia, cruces con otras columnas o módulos, y transformaciones o valores por defecto.
- **Una fila = una regla en una capa.** Si una regla existe en backend y en frontend, son dos filas, así puedes mantener una y modificar la otra.
- **Decisión en cada fila:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, escribe el motivo en **Comentario**.
- **Las filas "decisión en …"** son referencias: la regla afecta a varias columnas y se decide una sola vez, en la columna principal.
- **Las fichas del Apéndice A** son solo detalle de consulta (mensaje literal, condición exacta, tests). No llevan casillas.
- **Brechas:** hechos sobre lo que no existe hoy. No son reglas y no tienen decisión; puedes anotar un comentario.
- **Por verificar:** puntos que el catálogo no responde. Una columna no está "Terminada" mientras tenga puntos por verificar o categorías con ⚠.

### Leyenda de Componentes y Mecanismos

| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |
| :--- | :--- | :--- |
| **Revisión Excel (Backend)** | `collar_survey_reader.py` / `eoh_rules.py` | Se ejecuta al importar o auditar archivos Excel. Emite reporte (`ALERTA` / `CRITICA`). |
| **Motor QAQC (Frontend)** | `qaQcRules.ts` / `mandatoryRules.ts` | Se ejecuta en memoria en la interfaz web antes de guardar. `CRITICA` bloquea guardado; `ADVERTENCIA` notifica pero permite guardar. |
| **Base de Datos (SQL Server)** | `models.py` / `dbo.Sondajes`, `dbo.Collar`, `dbo.Survey` | Restricciones de integridad física (tipos, longitudes, `NOT NULL`, llaves foráneas). Si se violan, SQL Server hace rollback. |
| **Grilla UI (Capa C / Implícita)** | `CollarView.tsx` / `App.tsx` | Comportamientos reactivos de la interfaz: clamping de negativos a 0, conversiones automáticas y valores por defecto. |
| **Auditoría Pesada (Backend)** | `heavy_rules.py` | Pipeline de análisis de contexto multi-corrida. No se corre al guardar en UI. |

| Término | Significado |
| :--- | :--- |
| `CRITICA` | Bloquea el guardado en el frontend o rechaza la inserción en BD |
| `ADVERTENCIA` | Se muestra en pantalla pero permite guardar al usuario |
| `VACIO` | Campo obligatorio ausente; bloquea el guardado en UI |
| `ALERTA` | Backend: registra la anomalía en reporte de auditoría; no interrumpe el lote |
| ✔ / ⚠ | Comportamiento verificado en código / punto pendiente de verificación |

**Criterio de vacío en el frontend** (`mandatoryRules.ts`): `isBlankOrZero` (el 0 cuenta como vacío) aplica solo a `collar_este`, `collar_norte`, `collar_cota` y `prof_final_eoh`. El resto de columnas de Collar y todas las de Survey usan `isBlank`, donde el 0 es válido y solo `null`, `undefined`, `''`, `NaN` o `-1` cuentan como vacío.

### Rutas de los archivos citados

| Nombre corto | Ruta |
| :--- | :--- |
| `mandatoryRules.ts` | `frontend/src/utils/mandatoryRules.ts` |
| `qaQcRules.ts` | `frontend/src/utils/qaQcRules.ts` |
| `CollarView.tsx` | `frontend/src/features/collar/CollarView.tsx` |
| `App.tsx` | `frontend/src/App.tsx` |
| `excelMapper.ts` | `frontend/src/utils/excelMapper.ts` |
| `SaveConfirmModal.tsx` | `frontend/src/components/common/SaveConfirmModal.tsx` |
| `models.py` | `backend/app/models.py` |
| `eoh_rules.py` | `backend/app/core/engine/rules/eoh_rules.py` |
| `collar_survey_reader.py` | `backend/app/core/adapters/excel/collar_survey_reader.py` |

### Marcas migradas desde la versión 2.2

Tus marcas estaban sobre la fila combinada de obligatoriedad de cada columna. Las apliqué a **todas** las filas de obligatoriedad de esa columna; revísalas una por una.

- `name`: `name.OBL.1`, `name.OBL.2`, `name.OBL.3` → **Mantener**
- `proyecto`: `proyecto.OBL.1` → **Mantener**
- `geologo`: `geologo.OBL.1` → **Eliminar** (opcional en Collar)
- `diametro`: `diametro.OBL.1` → **Eliminar** (opcional en Collar)
- `inclinacion`: `inclinacion.OBL.1` → **Eliminar** (opcional en Collar)
- `campana`: `campana.OBL.1`, `campana.OBL.2` → **Modificar** (sin comentario: la marca anterior no lo tenía)

---

## 2. AVANCE DE REVISIÓN

| Columna | Filas a decidir | Decididas | Pendientes | Por verificar | Estado |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `name` (Collar) | 10 | 3 | 7 | 4 | Por verificar |
| `proyecto` (Collar) | 2 | 1 | 1 | 1 | Por verificar |
| `geologo` (Collar) | 2 | 1 | 1 | 1 | Por verificar |
| `diametro` (Collar) | 2 | 1 | 1 | 2 | Por verificar |
| `inclinacion` (Collar) | 4 | 1 | 3 | 1 | Por verificar |
| `campana` (Collar) | 6 | 2 | 4 | 2 | Por verificar |
| `collar_este` (Collar) | 5 | 0 | 5 | 3 | Por verificar |
| `collar_norte` (Collar) | 5 | 0 | 5 | 3 | Por verificar |
| `collar_cota` (Collar) | 5 | 0 | 5 | 3 | Por verificar |
| `prof_final_eoh` (Collar) | 8 | 0 | 8 | 2 | Por verificar |
| `fecha_registro` (Collar) | 2 | 0 | 2 | 0 | Por verificar |
| `turno` (Collar) | 2 | 0 | 2 | 1 | Por verificar |
| `comentarios` (Collar) | 1 | 0 | 1 | 1 | Por verificar |
| `collar_este_proyectado` (Collar) | 1 | 0 | 1 | 2 | Por verificar |
| `collar_norte_proyectado` (Collar) | 1 | 0 | 1 | 2 | Por verificar |
| `collar_cota_proyectado` (Collar) | 1 | 0 | 1 | 2 | Por verificar |
| `prof_final_eoh_proyectada` (Collar) | 1 | 0 | 1 | 2 | Por verificar |
| `comentarios_proyectado` (Collar) | 1 | 0 | 1 | 1 | Por verificar |
| `id` (Survey) | 1 | 0 | 1 | 0 | Por verificar |
| `depth` (Survey) | 8 | 0 | 8 | 1 | Por verificar |
| `dip` (Survey) | 7 | 0 | 7 | 1 | Por verificar |
| `azimuth` (Survey) | 6 | 0 | 6 | 1 | Por verificar |
| `fecha_registro` (Survey) | 2 | 0 | 2 | 0 | Por verificar |
| **Total** | **83** | **9** | **74** | **36** | |

---

## 3. HOJAS DE COLUMNA


### 3.1 Cabecera Collar
#### `name` — Taladro / DDH

- **Columna en BD:** `dbo.Sondajes.CodigoSondaje` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ✔
- **Avance:** 3 de 10 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `name.OBL.1` | Campo obligatorio para guardar | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:34 | COL-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `name.OBL.2` | El lector de Excel exige el nombre del taladro | Revisión Excel (Backend) | Siempre (en todo taladro/registro) | A Back · efecto por documentar | collar_survey_reader.py:89 | COL-NAM-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `name.OBL.3` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:33 | COL-MAN-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `name.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:33 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia de existir una condicion en "Grilla UI (Capa C / Implícita)", limitandose en esta a 25 caracteres, tanto al crear como renombrar |
| `name.UNI.1` | Al renombrar, consulta a la BD si el nombre ya existe (espera 200 ms) | Grilla UI (Capa C / Implícita) | Al renombrar taladro en pantalla (espera 200ms) | C Front · efecto por documentar | CollarView.tsx:98-136 | COL-NAM-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia de aplicarse al ommento de crear un taladro (esta regla me parece que ya esta en el sistema, nose porque no aparece) tanto en "Base de Datos (SQL Server)" y "Grilla UI (Capa C / Implícita)" |
| `name.UNI.2` | Taladro repetido en la hoja Collar con EOH distintos | Revisión Excel (Backend) | Siempre que existan filas duplicadas con distinto EOH en Collar | `ALERTA` · Registra anomalía en auditoría Excel | eoh_rules.py:190-207 | COL-DUP-001 | **Solo Backend (falta regla QAQC en Frontend)** | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `name.UNI.3` | La BD admite un solo Collar por sondaje (`unique=True` en `dbo.Collar.SondajeID`) | Base de Datos (SQL Server) | Siempre al insertar en BD (restricción UNIQUE en SondajeID) | `CRITICA` · Rechaza inserción / rollback en BD | models.py (línea por confirmar) | COL-DUP-001 (nota) | Activa en SQL Server | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia estar activa en "Revisión Excel (Backend)" y en este ultimo tambien deberia hacerse lo mismo, pero para survey, no deberia de haber mas de 1 conjunto de survey a un taladro |
| `name.EXI.1` | Taladro con logueo LGG pero sin Collar | Revisión Excel (Backend) | Solo si el taladro tiene logueo LGG registrado pero falta Collar | `ALERTA` · Registra anomalía en auditoría Excel | eoh_rules.py:174-189 | COL-EXI-001 | **Solo Backend (cruce inter-módulo en auditoría)** | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `name.EXI.2` | Taladro con logueo LGG pero sin Survey | Revisión Excel (Backend) | Solo si el taladro tiene logueo LGG registrado pero falta Survey | `ALERTA` · Registra anomalía en auditoría Excel | eoh_rules.py:239-254 | SUR-EXI-001 | **Solo Backend (cruce inter-módulo en auditoría)** | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `name.TRN.1` | Recorta espacios y pasa a MAYÚSCULAS al escribir el nombre | Grilla UI (Capa C / Implícita) | En tiempo real al escribir en input de taladro | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:98-136 (por confirmar) | COL-NAM-003 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El lector de Excel no valida ningún patrón de texto para el nombre del taladro (comprobado en `collar_survey_reader.py`).
- Comentario: 

**Por verificar:**
- Qué hace el lector de Excel cuando falta el nombre (efecto de `name.OBL.2`).
- Longitud máxima del input y del lector (la BD admite 50 caracteres).
- Si existe restricción UNIQUE en BD sobre `CodigoSondaje`; si el backend valida unicidad al importar; qué se muestra en pantalla cuando el nombre ya existe.
- `R307` (taladro con Collar/Survey pero sin LGG) vive en el módulo 06; confirmar si debe verse en esta hoja.

**Considerar nuevas reglas:**
| Capa | Error | Severidad | Comentario | Aprobacion | Comentario Aprobacion | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Base de Datos (SQL Server), Grilla UI (Capa C / Implícita) | No puede crearse un taladro con el mismo nombre de otro existente (esta condicion esta en el sistema me parece, pero nose porque no aparece aqui) | ALERTA/CRITICO | En la revision excel de lgg, estructural, validacion rmr, y plt, no deben existir 2 taladros con el mismo nombre | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Implementado<br>[ ] Documentado | |
| Revisión Excel (Backend) | El mismo nombre del taladro no debe de repetirse, debe ser unico.| ALERTA/CRITICO | En la revision excel de lgg, estructural, validacion rmr, y plt, no deben existir 2 taladros con el mismo nombre | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Implementado<br>[ ] Documentado | |
| Revisión Excel (Backend) | Un taladro con lgg no tiene asignados registros de estructural, validacion rmr | ALERTA/CRITICO |  | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien |  | [ ] Implementado<br>[ ] Documentado | |
| Revisión Excel (Backend) | Un taladro con lgg no tiene asignados registros de ensayos plt | ALERTA/CRITICO |  | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien | Falta verificar si es posible que existan taladros lgg sin ensayos plt | [ ] Implementado<br>[ ] Documentado | |

---
#### `proyecto` — Proyecto

- **Columna en BD:** `dbo.Sondajes.Proyecto` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ✔
- **Avance:** 1 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `proyecto.OBL.1` | Campo obligatorio para guardar | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:35 | COL-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `proyecto.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:37 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia de existir una condicion en "Grilla UI (Capa C / Implícita)", limitandose en esta a 25 caracteres, tanto al crear como renombrar |

**Brechas (solo hechos, sin decisión):**
- El backend no lo exige: el lector de Excel no lo mapea y la BD lo admite nulo (`models.py:37`).
- No existe validación contra un catálogo de proyectos en frontend ni en backend.
- El input es texto plano, sin sanitización especial.
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `geologo` — Geólogo

- **Columna en BD:** `dbo.Sondajes.Geotecnico` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ✔
- **Avance:** 1 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `geologo.OBL.1` | Campo obligatorio para guardar | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:36 | COL-MAN-001 | Eliminada (opcional) | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Opcional en Collar (como `comentarios`): no genera error `VACIO` cuando queda vacío. |
| `geologo.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:38 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia de existir una condicion en "Grilla UI (Capa C / Implícita)", limitandose en esta a 25 caracteres, tanto al crear como renombrar taladro |

**Brechas (solo hechos, sin decisión):**
- El backend no lo exige: el lector de Excel no lo mapea y la BD lo admite nulo (`models.py:38`).
- No existe validación contra un catálogo de personas en frontend ni en backend.
- La auditoría de backend toma el geotécnico de las corridas LGG y no el campo de cabecera (`eoh_rules.py:161`).
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `diametro` — Diámetro **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Sondajes.DiametroPerfora` · **Tipo:** Texto `VARCHAR(10)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Catálogo
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 1 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `diametro.OBL.1` | Campo obligatorio para guardar | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:37 | COL-MAN-001 | Eliminada (opcional) | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Opcional en Collar (como `comentarios`): no genera error `VACIO` cuando queda vacío. |
| `diametro.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(10)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:35 | GEN-BD-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend no lo exige ni lo valida contra un catálogo de diámetros: el lector de Excel no lo lee y la BD lo admite nulo (`models.py:35`).
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- Si el input es libre o un selector con catálogo (la Fase 1.1 menciona la tabla `cat.DiametroPerfora`; confirmar si se usa).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `inclinacion` — Inclinación **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Sondajes.InclinacionTaladro` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ✔
- **Avance:** 1 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `inclinacion.OBL.1` | Campo obligatorio para guardar; 0° es válido | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:38 | COL-MAN-001 | Eliminada (opcional) | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Opcional en Collar (como `comentarios`): no genera error `VACIO` si queda vacía; si tiene valor, `inclinacion.DOM` valida rango `[-90, 90]`. |
| `inclinacion.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:36 | GEN-BD-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `inclinacion.TIP.2` | El input convierte el texto con `parseFloat` | Grilla UI (Capa C / Implícita) | Siempre al persistir en BD o tipear en input | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx (línea por confirmar) | COL-INC-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `inclinacion.TRN.1` | Valor inicial 90 al crear el taladro | Grilla UI (Capa C / Implícita) | Al crear nuevo sondaje en la UI | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx (línea por confirmar) | COL-INC-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No existe regla en backend ni en frontend que valide el rango angular de la inclinación de partida.
- El backend no la exige: el lector de Excel no la lee y la BD la admite nula (`models.py:36`).
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `campana` — Campaña

- **Columna en BD:** `dbo.Sondajes.CampañaID` · **Tipo:** Entero FK `INT` / texto · **Nulable en BD:** No · **Origen del valor:** Catálogo / valor por defecto 2026
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ✔
- **Avance:** 2 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `campana.OBL.1` | Campo obligatorio para guardar | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:39 | COL-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `campana.OBL.2` | NOT NULL y clave foránea en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:34 | COL-MAN-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `campana.TIP.1` | Tipo y tamaño en BD: entero FK `INT` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:34 | GEN-BD-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `campana.LIM.1` | El selector solo permite las campañas de una lista cerrada (`availableCampanas`) | Grilla UI (Capa C / Implícita) | Al desplegar selector de campaña en UI | C Front · restringe la selección | CollarView.tsx:371-384 | COL-TRN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | De momento funciona asi, pero deberia revisarse que no sea una lista hardcodeada |
| `campana.TRN.1` | Asigna "2026" si el taladro no tiene campaña | Grilla UI (Capa C / Implícita) | Si el taladro no tiene campaña asignada | Silencioso · Clamping / Asignación por defecto en UI | App.tsx:935, 1032, 1072; CollarView.tsx:55 | COL-TRN-002 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No es un comportamiento adecuado, pensar que hacer en este caso. Ademas si estamos en 2027 o 2028, esto tendria que cambiarse de cierta manera |
| `campana.TRN.2` | Backend infiere la campaña desde las corridas LGG para auditar | Revisión Excel (Backend) | Al auditar cruce en backend (infiere desde corridas LGG) | A Back · inferencia; mensaje extra si hay varias campañas | eoh_rules.py:19-46 | COL-TRN-002 | Activa en UI (comportamiento implícito) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend no la exige como regla: la única restricción es la BD (`CampañaID` NOT NULL, `models.py:34`).
- No existe inferencia por expresión regular sobre el nombre del taladro en el frontend (comprobado en `CollarView.tsx`).
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- Origen de `availableCampanas`: lista fija en código o catálogo de BD.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Campaña declarada del taladro es diferente a la de sus registros (diferencia <= 1 año) | En lgg, estructural, rmr, ensayos plt (pendiente confirmar) | ADVERTENCIA | Si tenemos un taladro, usualmente sus registros son en el mismo año | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien | Es posible que esto no sea un error, o que solo se aplique a algunos modulos y no a los 4 (ej. taladro creado dic 2026, ensayos plt 2027, puede ser) | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Campaña declarada del taladro es diferente a la de sus registros (diferencia > 1 año) | En lgg, estructural, rmr, ensayos plt (pendiente confirmar) | ALERTA/CRITICA | Si tenemos un taladro, usualmente sus registros son en el mismo año | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien | Es muy poco probable que no sea un error, o que solo se aplique a algunos modulos y no a los 4 (ej. taladro creado dic 2026, ensayos plt 2028, muy poco probable, pero talves puede ser) | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `collar_este` — Este Oficial **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Collar.CoordenadaEste` · **Tipo:** Decimal `NUMERIC(12,3)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_este.OBL.1` | Campo obligatorio; el valor 0 cuenta como vacío | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:40 | COL-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_este.OBL.2` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:60 | COL-MAN-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_este.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(12,3)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:60 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_este.TRN.1` | Cambia a 0 cualquier valor negativo al escribir | Grilla UI (Capa C / Implícita) | Al ingresar valores negativos en inputs de la UI | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:177-184 | COL-IMP-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_este.TRN.2` | Cambia a 0 una celda vacía o no numérica | Grilla UI (Capa C / Implícita) | Al quedar la celda vacía o con texto no numérico en UI | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:166-170 | COL-TRN-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El lector de Excel del backend no lee las coordenadas Este/Norte/Cota de la hoja Collar.
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- Si existe alguna regla de rango para coordenadas (no figura en el catálogo; confirmar con búsqueda).
- La importación Excel del frontend (`excelMapper.ts:475-479`) no pasaba por el clamp según la Fase 1.1; confirmar.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `collar_norte` — Norte Oficial **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Collar.CoordenadaNorte` · **Tipo:** Decimal `NUMERIC(12,3)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_norte.OBL.1` | Campo obligatorio; el valor 0 cuenta como vacío | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:41 | COL-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_norte.OBL.2` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:61 | COL-MAN-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_norte.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(12,3)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:61 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_norte.TRN.1` | Cambia a 0 cualquier valor negativo al escribir | Grilla UI (Capa C / Implícita) | Al ingresar valores negativos en inputs de la UI | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:177-184 | COL-IMP-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_norte.TRN.2` | Cambia a 0 una celda vacía o no numérica | Grilla UI (Capa C / Implícita) | Al quedar la celda vacía o con texto no numérico en UI | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:166-170 | COL-TRN-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El lector de Excel del backend no lee las coordenadas Este/Norte/Cota de la hoja Collar.
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- Si existe alguna regla de rango para coordenadas (no figura en el catálogo; confirmar con búsqueda).
- La importación Excel del frontend (`excelMapper.ts:475-479`) no pasaba por el clamp según la Fase 1.1; confirmar.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `collar_cota` — Cota Oficial **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Collar.Elevacion` · **Tipo:** Decimal `NUMERIC(10,3)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_cota.OBL.1` | Campo obligatorio; el valor 0 cuenta como vacío | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:42 | COL-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_cota.OBL.2` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:62 | COL-MAN-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_cota.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,3)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:62 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_cota.TRN.1` | Cambia a 0 cualquier valor negativo al escribir | Grilla UI (Capa C / Implícita) | Al ingresar valores negativos en inputs de la UI | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:177-184 | COL-IMP-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `collar_cota.TRN.2` | Cambia a 0 una celda vacía o no numérica | Grilla UI (Capa C / Implícita) | Al quedar la celda vacía o con texto no numérico en UI | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:166-170 | COL-TRN-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El lector de Excel del backend no lee las coordenadas Este/Norte/Cota de la hoja Collar.
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- Si existe alguna regla de rango para coordenadas (no figura en el catálogo; confirmar con búsqueda).
- La importación Excel del frontend (`excelMapper.ts:475-479`) no pasaba por el clamp según la Fase 1.1; confirmar.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `prof_final_eoh` — EOH Oficial

- **Columna en BD:** `dbo.Collar.ProfundidadTotal` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 8 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `prof_final_eoh.OBL.1` | Campo obligatorio; el valor 0 cuenta como vacío | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:43 | COL-MAN-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | 0 cuenta como 0, no vacio. deberia crearse otra regla del "Motor QAQC (Frontend)" y "Revisión Excel (Backend)" que suelte errores si hay un eoh negativo o 0  |
| `prof_final_eoh.OBL.2` | El backend detecta EOH vacío o no numérico en Collar | Revisión Excel (Backend) | Al validar archivo Excel en backend | A Back · `VACIO` (`R304`) · el cruce queda sin referencia | eoh_rules.py:209-224 | COL-EOH-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `prof_final_eoh.OBL.3` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:63 | COL-MAN-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `prof_final_eoh.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:63 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia de existir en "Grilla UI (Capa C / Implícita)" junto con una nueva regla que impida escribir valores negativos |
| `prof_final_eoh.CRU.1` | EOH de Collar difiere del avance final de LGG en más de 0.05 m | Revisión Excel (Backend) | Siempre que existan corridas LGG y se declare EOH en Collar | `ALERTA` · Registra anomalía en auditoría Excel | eoh_rules.py:61, 351 | COL-EOH-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | Hay que preguntar limites del collar y si este puede ser mayor o menor que survey o lgg |
| `prof_final_eoh.CRU.2` | Mismo cruce en pantalla (EOH vs avance final de LGG, tolerancia 0.05 m) | Motor QAQC (Frontend) | Siempre que existan corridas LGG y se declare EOH en Collar | `ADVERTENCIA` · Alerta visual, permite guardar | qaQcRules.ts:144-166 | COL-EOH-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | Hay que preguntar limites del collar y si este puede ser mayor o menor que survey o lgg |
| `prof_final_eoh.CRU.3` | Lecturas de Survey que superan este EOH | Motor QAQC (Frontend) | Siempre que se mida profundidad en Survey y exista EOH | — | qaQcRules.ts:128-142; eoh_rules.py:273-278, 328-364 | SUR-DEP-001 | Activa | decisión en `depth.CRU.1` y `depth.CRU.2` |  |
| `prof_final_eoh.UNI.1` | Taladro duplicado con EOH distintos | Revisión Excel (Backend) | Siempre | — | eoh_rules.py:190-207 | COL-DUP-001 | Activa | decisión en `name.UNI.2` |  |
| `prof_final_eoh.TRN.1` | Cambia a 0 cualquier valor negativo al escribir | Grilla UI (Capa C / Implícita) | Al ingresar valores negativos en inputs de la UI | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:177-184 | COL-IMP-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Se supone que si se aplica el cambio que propone el comentario de prof_final_eoh.TIP.1, entonces esta ya no seria necesaria |
| `prof_final_eoh.TRN.2` | Cambia a 0 una celda vacía o no numérica | Grilla UI (Capa C / Implícita) | Siempre | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:166-170 | COL-TRN-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Si importan vacio, debe estar vacio ese campo, ademas si es input, o salta error o no se permitira ingresar valores no numericos |

**Brechas (solo hechos, sin decisión):**
- No existe en backend ni en frontend una regla que valide un valor máximo para el EOH.
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- La importación Excel del frontend (`excelMapper.ts:475-479`) no pasaba por el clamp según la Fase 1.1; confirmar.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Valor del eoh muy alto | 500 < eoh < 750 | ADVERTENCIA | Si el eoh es muy algo, entonces puede ser un error | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Valor del eoh muy alto | eoh > 750 | ALERTA/CRITICA | Si el eoh es demasiado algo, casi seguro es un error | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `fecha_registro` — Fecha Registro

- **Columna en BD:** `dbo.Sondajes.FechaRegistro` · **Tipo:** Fecha/Hora `DATETIME` · **Nulable en BD:** No · **Origen del valor:** Autogenerado por el sistema
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `fecha_registro.OBL.1` | NOT NULL en BD; la genera el sistema | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:43, 64 | GEN-BD-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `fecha_registro.TIP.1` | Tipo y tamaño en BD: fecha/hora `DATETIME` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:43, 64 | GEN-BD-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `turno` — Turno **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Sondajes.TurnoID` · **Tipo:** Entero FK `INT` / texto · **Nulable en BD:** Sí · **Origen del valor:** Selector de la interfaz (D / N)
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `turno.LIM.1` | El selector solo permite los turnos D y N | Grilla UI (Capa C / Implícita) | Siempre | C Front · restringe la selección | CollarView.tsx (línea por confirmar) | COL-TUR-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.TIP.1` | Tipo y tamaño en BD: entero FK `INT` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:42 | GEN-BD-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Por verificar:**
- Ubicación exacta del selector y de dónde sale su lista.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `comentarios` — Comentarios Oficial

- **Columna en BD:** `dbo.Collar.Comentarios` · **Tipo:** Texto `VARCHAR(500)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `comentarios.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(500)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:65 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia de existir en "Grilla UI (Capa C / Implícita)" |

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `collar_este_proyectado` — Este Proyectado **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Collar.CoordenadaEsteProyectado` · **Tipo:** Decimal `NUMERIC(12,3)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_este_proyectado.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(12,3)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:67 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- La Fase 1.1 listó 8 campos con clamp a 0 y vacío→0 (incluye los proyectados); el catálogo v2.2 lista solo 4. Confirmar si aplica a esta columna.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `collar_norte_proyectado` — Norte Proyectado **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Collar.CoordenadaNorteProyectado` · **Tipo:** Decimal `NUMERIC(12,3)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_norte_proyectado.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(12,3)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:68 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- La Fase 1.1 listó 8 campos con clamp a 0 y vacío→0 (incluye los proyectados); el catálogo v2.2 lista solo 4. Confirmar si aplica a esta columna.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `collar_cota_proyectado` — Cota Proyectada **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Collar.ElevacionProyectado` · **Tipo:** Decimal `NUMERIC(10,3)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `collar_cota_proyectado.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,3)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:69 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- La Fase 1.1 listó 8 campos con clamp a 0 y vacío→0 (incluye los proyectados); el catálogo v2.2 lista solo 4. Confirmar si aplica a esta columna.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `prof_final_eoh_proyectada` — EOH Proyectado

- **Columna en BD:** `dbo.Collar.ProfundidadTotalProyectada` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `prof_final_eoh_proyectada.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:70 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia de existir en "Grilla UI (Capa C / Implícita)" junto con una nueva regla que impida escribir valores negativos |

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).
- La Fase 1.1 listó 8 campos con clamp a 0 y vacío→0 (incluye los proyectados); el catálogo v2.2 lista solo 4. Confirmar si aplica a esta columna.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita) | Valor del eoh muy alto | 500 < eoh < 750 | ADVERTENCIA | Si el eoh es muy algo, entonces puede ser un error | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Valor del eoh muy alto | eoh > 750 | ALERTA/CRITICA | Si el eoh es demasiado algo, casi seguro es un error | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `comentarios_proyectado` — Comentarios Proy.

- **Columna en BD:** `dbo.Collar.ComentariosProyectado` · **Tipo:** Texto `VARCHAR(500)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `comentarios_proyectado.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(500)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:71 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | La regla esta bien, pero tambien deberia de existir en "Grilla UI (Capa C / Implícita)" |

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.2 Mediciones de trayectoria Survey **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**
#### `id` — ID

- **Columna en BD:** `dbo.Survey.SurveyID` · **Tipo:** Entero PK `INT` · **Nulable en BD:** No · **Origen del valor:** Autoincremental de la BD
- **Cobertura:** Obligatoriedad ⚠ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id.TIP.1` | Clave primaria autoincremental | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py (línea por confirmar) | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `depth` — Depth (m) **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Survey.Profundidad` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 8 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `depth.OBL.1` | Campo obligatorio en cada fila; 0.0 m es válido | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:56 | SUR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `depth.OBL.2` | El backend detecta taladros cuyas filas de Survey no tienen ninguna profundidad numérica | Revisión Excel (Backend) | Al validar archivo Excel en backend | A Back · `VACIO` (`R305`) · solo si el 100% de las filas carece de depth | eoh_rules.py:256-271; collar_survey_reader.py:270 | SUR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `depth.OBL.3` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:81 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `depth.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:81 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `depth.TIP.2` | La celda convierte el texto con `Number(val)` | Grilla UI (Capa C / Implícita) | Siempre al persistir en BD o tipear en input | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx (línea por confirmar) | SUR-TIP-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `depth.CRU.1` | Una lectura de Survey supera el EOH oficial del Collar | Motor QAQC (Frontend) | Siempre que se mida profundidad en Survey y exista EOH | `CRITICA` · Bloquea guardado en UI | qaQcRules.ts:128-142 | SUR-DEP-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `depth.CRU.2` | Backend: el máximo de Survey difiere del máximo de LGG en más de 0.05 m | Revisión Excel (Backend) | Siempre que se mida profundidad en Survey y exista EOH | `ALERTA` · Registra anomalía en auditoría Excel | eoh_rules.py:273-278, 328-364 | SUR-DEP-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `depth.EXI.1` | Taladro con LGG pero sin Survey | Revisión Excel (Backend) | Siempre | — | eoh_rules.py:239-254 | SUR-EXI-001 | Activa | decisión en `name.EXI.2` |  |
| `depth.TRN.1` | Al agregar fila, completa la profundidad con el EOH (o 0 si no hay EOH; 0 en la primera fila) | Grilla UI (Capa C / Implícita) | Al hacer clic en 'Agregar Registro' en tabla Survey | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:215-235 | SUR-TRN-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- **Orden creciente de profundidades (BRECHA-SUR-001).** *Frontend:* en `qaQcRules.ts` no existe regla que compare `surveys[i].depth` con `surveys[i-1].depth`, y `CollarView.tsx:199-212` no reordena las filas en `onBlur`: se pueden ingresar profundidades en orden descendente o aleatorio sin advertencia. *Backend:* `collar_survey_reader.py:266-268` toma `max(valid_depths)` e ignora el orden de las filas. Búsqueda en `qaQcRules.ts` y `collar_survey_reader.py`: 0 líneas de validación de orden.
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `dip` — Dip (°) **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Survey.Inclinacion` · **Tipo:** Decimal `NUMERIC(6,2)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ⚠ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `dip.OBL.1` | Campo obligatorio en cada fila; 0° es válido | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:57 | SUR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.OBL.2` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:82 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(6,2)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:82 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.LIM.1` | Rango permitido de 0° a 90° | Motor QAQC (Frontend) | Siempre que se registre inclinación (dip) en Survey | `CRITICA` · Bloquea guardado en UI | qaQcRules.ts:168-178 | SUR-ANG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.LIM.2` | El input limita 0–90 con paso 0.1 | Grilla UI (Capa C / Implícita) | Siempre que se registre inclinación (dip) en Survey | C Front · restricción del navegador | CollarView.tsx:505 | SUR-ANG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.CRU.1` | Cambio de más de 2° respecto a la lectura anterior | Motor QAQC (Frontend) | Siempre entre lecturas consecutivas de Survey en el mismo taladro | `ADVERTENCIA` · Alerta visual, permite guardar | qaQcRules.ts:192-208 | SUR-ANG-003 | **Solo Frontend (falta regla en Backend)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `dip.TRN.1` | Al agregar fila, copia el dip de la fila anterior (0 si es la primera) | Grilla UI (Capa C / Implícita) | Al hacer clic en 'Agregar Registro' en tabla Survey | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:215-235 | SUR-TRN-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend no valida el rango del dip de Survey: `R208` aplica solo a discontinuidades del Logueo Estructural. Búsqueda en `backend/`: sin validaciones sobre `Survey.Inclinacion`.
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `azimuth` — Azimuth (°) **(FALTA VERIFICAR ESTE CAMPO A PROFUNDIDAD)**

- **Columna en BD:** `dbo.Survey.Azimut` · **Tipo:** Decimal `NUMERIC(6,2)` · **Nulable en BD:** No · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ⚠ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ✔
- **Avance:** 0 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `azimuth.OBL.1` | Campo obligatorio en cada fila; 0° es válido | Motor QAQC (Frontend) | Siempre (en todo taladro/registro) | `CRITICA` · Bloquea guardado en UI | mandatoryRules.ts:58 | SUR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `azimuth.OBL.2` | NOT NULL en BD | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:83 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `azimuth.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(6,2)` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:83 | GEN-BD-001 | Activa en SQL Server | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `azimuth.LIM.1` | Rango permitido de 0° a 360° | Motor QAQC (Frontend) | Siempre que se registre azimut en Survey | `CRITICA` · Bloquea guardado en UI | qaQcRules.ts:180-190 | SUR-ANG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `azimuth.LIM.2` | El input limita 0–360 con paso 0.1 | Grilla UI (Capa C / Implícita) | Siempre que se registre azimut en Survey | C Front · restricción del navegador | CollarView.tsx:520 | SUR-ANG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `azimuth.TRN.1` | Al agregar fila, copia el azimut de la fila anterior (0 si es la primera) | Grilla UI (Capa C / Implícita) | Al hacer clic en 'Agregar Registro' en tabla Survey | Silencioso · Clamping / Asignación por defecto en UI | CollarView.tsx:215-235 | SUR-TRN-001 | Activa en UI (comportamiento implícito) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend no valida el azimut de Survey: `R209` aplica solo al Logueo Estructural.
- Comentario: 

**Por verificar:**
- Tipo y longitud del input del frontend y de la importación Excel (`excelMapper.ts`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---
#### `fecha_registro` — Fecha Registro

- **Columna en BD:** `dbo.Survey.FechaRegistro` · **Tipo:** Fecha/Hora `DATETIME` · **Nulable en BD:** No · **Origen del valor:** Autogenerado por el sistema
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ⚠ · Unicidad / existencia ⚠ · Cruces ⚠ · Transformaciones y valores por defecto ⚠
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `fecha_registro_survey.OBL.1` | NOT NULL en BD; la genera el sistema | Base de Datos (SQL Server) | Siempre (en todo taladro/registro) | `CRITICA` · Rechaza inserción / rollback en BD | models.py:84 | GEN-BD-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `fecha_registro_survey.TIP.1` | Tipo y tamaño en BD: fecha/hora `DATETIME` | Base de Datos (SQL Server) | Siempre al persistir en BD o tipear en input | `CRITICA` · Rechaza inserción / rollback en BD | models.py:84 | GEN-BD-001 | Activa en SQL Server | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

## APÉNDICE A. FICHAS DE DETALLE (SIN DECISIÓN)

Cada ficha explica una regla con su condición exacta, mensaje literal, efecto y tests. La decisión se toma en las hojas de columna.

---

### COL-EOH-001: Discrepancia de Profundidad Final (EOH) entre Collar y Avance LGG

**Usado en filas de hoja:** `prof_final_eoh.CRU.1`, `prof_final_eoh.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `prof_final_eoh` (`dbo.Collar.ProfundidadTotal`).
- **Columnas Relacionadas:** `a` (Profundidad 'Hasta' de corridas en `dbo.LogueoGeotecnicoGeneral.Hasta`).
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Input de cabecera `header-prof_final_eoh` (distintivo ámbar).
  - *Backend:* Celda del taladro en reporte de auditoría y columna `Collar EOH` en matriz de cruce.

**2. Definición Global y Dependencias**
- **Descripción:** La profundidad final oficial reportada en el Collar (`EOH`) debe coincidir con el avance final acumulado de la última corrida registrada en el logueo geotécnico general (LGG), admitiendo una tolerancia física bilateral de ±0.05 metros ante variaciones decimales o redondeos de medición.
- **Dependencias:** Requiere que el taladro tenga un `prof_final_eoh` definido y que exista al menos una corrida registrada en LGG.
- **Estado Actual:** Activa en Backend y Frontend.
- **Decisiones Acopladas:** Modificar o eliminar la fila de Capa A (`R301`) en esta ficha altera directamente el comportamiento de `SUR-DEP-001` y del cruce general en el Módulo 06 (`EOH-CRU-001`), ya que la clase `CrossModule_EOHRule` emite una única anomalía consolidada por taladro en [eoh_rules.py:328-364](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L328-L364).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:61, 351](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L61) | `CrossModule_EOHRule.evaluate` | `ALERTA` | `abs(eoh_collar - max_lgg) > 0.05` | `"Las profundidades finales del taladro no coinciden entre módulos (LGG, Estructural, Collar, Survey). Datos evaluados -> LGG Max: {l_val}m, Collar EOH: {c_val}m."` | Registra anomalía en auditoría; resalta celda en reporte Excel; **no bloquea proceso**. | **MISMA CONDICIÓN** |
| **B (Frontend)** | [qaQcRules.ts:144-166](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L144-L166) | `RULES['COLLAR_EOH_DISCREPA_LGG'].evalua` | `ADVERTENCIA` | `Math.abs(maxLgg - eoh) > 0.05` | `"Discrepancia EOH: Collar ({eoh}m) difiere del avance final en LGG ({maxLgg}m) [Δ = {delta}m, tol 0.05m]."` | Muestra badge ámbar en cabecera; **permite guardar** ([SaveConfirmModal.tsx:248](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L248)). | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- `SUR-DEP-001`: Comparación de Survey con Collar EOH. Aunque comparte el código de backend `R301`, su condición es distinta (`depth > eoh` en Front; `abs(lgg_max - survey_max) > 0.05` en Back) y su severidad en frontend es bloqueante (`CRITICA`).
- `COL-DUP-001` (`R306`): Evalúa cuando hay dos EOH distintos en el mismo Collar.

**5. Tests que la Cubren**
- *Frontend:* [frontend/tests/qaQcCollarSurvey.test.ts:61-84](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L61-L84) (evalúa discrepancias mayores a 0.05m y tolerancia <= 0.05m).
- *Backend:* [backend/tests/test_cruce_collar_survey.py:152-214](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L152-L214) (evalúa taladros `T-COINCIDE` vs `T-DISCREP`).

**6. Control de Cambios**
- *v2.0:* Documentada como `COL-EOH-001` agrupando múltiples fuentes.
- *v2.1:* Reestructurada en ficha atómica exclusiva para Collar EOH vs avance LGG.
- *v2.2:* Se añade el campo "Decisiones Acopladas" documentando que backend `R301` emite una única anomalía consolidada por taladro.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### COL-EOH-002: Profundidad Final EOH Vacía o No Numérica en Collar

**Usado en filas de hoja:** `prof_final_eoh.OBL.2`

**1. Identificación y Columnas**
- **Columna Principal:** `prof_final_eoh` (`dbo.Collar.ProfundidadTotal`).
- **Columnas Relacionadas:** `name` (Taladro / `dbo.Sondajes.CodigoSondaje`).
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Reporte de auditoría de cruce general (`cruce_collar_survey`).

**2. Definición Global y Dependencias**
- **Descripción:** Detecta en backend cuando la celda correspondiente a la profundidad final (`EOH`) de un sondaje en la hoja Collar de Excel se encuentra vacía o contiene caracteres no numéricos.
- **Dependencias:** Requiere la carga de la hoja Collar.
- **Estado Actual:** Activa en Backend (`R304`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:209-224](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L209-L224) | `CrossModule_EOHRule.evaluate` (D1b) | `VACIO` | `eoh_collar.get(t) is None` | `"Profundidad final (EOH) vacía o no numérica en Collar para el taladro {t}."` | Registra anomalía tipo `VACIO` (`R304`); marca comparación con Collar como `SIN_REFERENCIA`. | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `COL-TRN-001`: En Frontend UI ([CollarView.tsx:166-170](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L166-L170)), la función `fromCollarInputValue` convierte silenciosamente cualquier entrada vacía o no numérica en `0` en vez de registrar `None`.
- `COL-MAN-001`: Valida obligatoriedad en frontend y bloquea guardado si el valor es 0 o vacío.
- `SUR-MAN-001` (`R305`): Regla hermana que detecta ausencia de profundidades numéricas en Survey.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:134-147](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L134-L147) (`test_collar_survey_reader_explicit_errors` prueba `DH-TEXT` con valor "NO_NUMERICO" validando que retorne `None`).
- *Frontend:* Ninguno (la regla de detección explícita de vacío/no numérico vive en backend).

**6. Control de Cambios**
- *v2.0:* Fusionada dentro de `COL-IMP-001B`.
- *v2.1:* Separada como `COL-EOH-002`.
- *v2.2:* Se eliminó la fila duplicada de `CollarView.tsx:166-170` de la tabla de manifestaciones (trasladada a "Relacionadas" para evitar duplicación con `COL-TRN-001`).

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### COL-EXI-001: Existencia Obligatoria de Cabecera Collar para Taladro Registrado en LGG

**Usado en filas de hoja:** `name.EXI.1`

**1. Identificación y Columnas**
- **Columna Principal:** `name` (`dbo.Sondajes.CodigoSondaje`).
- **Columnas Relacionadas:** Registros de corridas en `dbo.LogueoGeotecnicoGeneral`.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `Collar EOH` en matriz de cruce general.
  - *Frontend:* N/A (el formulario opera sobre el taladro actualmente seleccionado).

**2. Definición Global y Dependencias**
- **Descripción:** Todo sondaje que registre información de corridas y logueo geotécnico en LGG debe contar obligatoriamente con un registro de cabecera en Collar para definir su ubicación espacial y cota oficial de cierre.
- **Dependencias:** Requiere que exista al menos una corrida registrada en LGG para el taladro evaluado.
- **Estado Actual:** Activa en Backend (`R302`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:174-189](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L174-L189) | `CrossModule_EOHRule.evaluate` (D1a) | `ALERTA` | `has_collar_file and t not in eoh_collar` | `"No existe Collar para el taladro {t}."` | Registra anomalía `R302` en auditoría; clasifica el estado de comparación con Collar como `SIN_REFERENCIA`. | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `SUR-EXI-001` (`R303`): Valida la existencia de registros de Survey para taladros con LGG.
- `R307`: Valida el caso inverso (taladro registrado en Collar/Survey pero ausente en LGG).

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:210-211](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L210-L211) (prueba taladro `T-SINREF` y verifica emisión exacta de `R302`).
- *Frontend:* No aplica (la interfaz web carga un taladro individual ya inicializado).

**6. Control de Cambios**
- *v2.0:* Omitida en el catálogo inicial de Collar.
- *v2.1:* Incorporada como ficha atómica `COL-EXI-001` derivada de `eoh_rules.py:174`.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### COL-DUP-001: Taladro Duplicado en Collar con Profundidades EOH Discrepantes

**Usado en filas de hoja:** `name.UNI.2`, `name.UNI.3`, `prof_final_eoh.UNI.1` (referencia)

**1. Identificación y Columnas**
- **Columna Principal:** `name` (`dbo.Sondajes.CodigoSondaje`) y `prof_final_eoh` (`dbo.Collar.ProfundidadTotal`).
- **Columnas Relacionadas:** Filas duplicadas con el mismo identificador de taladro.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Fila del taladro duplicado en reporte de lectura Excel y auditoría.
  - *Frontend:* N/A (la base de datos impone restricción de unicidad `unique=True` en `dbo.Collar.SondajeID`).

**2. Definición Global y Dependencias**
- **Descripción:** Si una hoja de Collar contiene múltiples registros para el mismo nombre de taladro, sus profundidades finales (`EOH`) deben ser idénticas. Si se detectan valores numéricos distintos, el sistema no puede inferir cuál es el oficial y emite una alerta sin seleccionar ninguno.
- **Dependencias:** Lectura de archivo Excel de Collar con múltiples filas.
- **Estado Actual:** Activa en Backend (`R306`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:190-207](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L190-L207) | `CrossModule_EOHRule.evaluate` (D2) | `ALERTA` | `len(distinct_numeric) > 1` en entradas de Collar | `"Taladro duplicado en Collar con profundidades EOH discrepantes ({vals_str}) para el taladro {t}."` | Registra anomalía `R306`; invalida el EOH de referencia asignando `None` y clasifica el cruce como `SIN_REFERENCIA`. | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `COL-EOH-001`: Valida discrepancia entre Collar y LGG, mientras que `COL-DUP-001` valida discrepancia interna dentro de la misma hoja Collar.
- `R100_DUP_CORRIDA`: Duplicidad de corridas dentro del módulo LGG.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:140-147](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L140-L147) (`test_collar_survey_reader_explicit_errors` evalúa `DH-DISC` con EOH 100.0 y 120.0, verificando detección en `duplicates_discrepant`).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida en el catálogo inicial de Collar.
- *v2.1:* Incorporada como ficha atómica `COL-DUP-001` respaldada por `collar_survey_reader.py:142` y `eoh_rules.py:190`.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### COL-MAN-001: Obligatoriedad de Campos Oficiales en Cabecera Collar

**Usado en filas de hoja:** `name.OBL.1`, `name.OBL.3`, `proyecto.OBL.1`, `geologo.OBL.1`, `diametro.OBL.1`, `inclinacion.OBL.1`, `campana.OBL.1`, `campana.OBL.2`, `collar_este.OBL.1`, `collar_este.OBL.2`, `collar_norte.OBL.1`, `collar_norte.OBL.2`, `collar_cota.OBL.1`, `collar_cota.OBL.2`, `prof_final_eoh.OBL.1`, `prof_final_eoh.OBL.3`

**1. Identificación y Columnas**
- **Columna Principal:** Múltiples columnas de cabecera (`name`, `proyecto`, `geologo`, `diametro`, `inclinacion`, `campana`, `collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`).
- **Columnas Relacionadas:** Formulario de cabecera `CollarView.tsx`.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Contorno rojo en inputs vacíos y modal de bloqueo al presionar "Guardar".

**2. Definición Global y Dependencias**
- **Descripción:** Los campos fundamentales de identificación, proyecto, responsable técnico, geometría inicial de perforación, campaña y coordenadas oficiales deben ser completados obligatoriamente antes de autorizar la sincronización y persistencia del sondaje.
- **Dependencias:** Formulario interactivo de Collar o mapeo de importación.
- **Estado Actual:** Activa en Frontend y Base de Datos.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend)** | [mandatoryRules.ts:33-54, 351](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L33-L54) | `getMissingMandatoryFields` | `CRITICA` | `isFieldEmpty(val)`: `isBlankOrZero(val)` en Este, Norte, Cota, EOH; `isBlank(val)` en los demás | `"El campo '{label}' es obligatorio en la cabecera de Collar."` | Marca el input con borde rojo; **bloquea el guardado** ([SaveConfirmModal.tsx:244](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L244)). | **MISMA CONDICIÓN** |
| **A (Backend BD)** | [models.py:33, 34, 60-63](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py#L33) | Esquema DDL SQLAlchemy | N/A (Restricción DDL) | `nullable=False` en BD (`CodigoSondaje`, `CampañaID`, `Este`, `Norte`, `Cota`, `EOH`) | Mensaje nativo SQL Server / SQLAlchemy IntegrityError | Impide la inserción en base de datos; genera Rollback de transacción. | **MISMA INTENCIÓN, CONDICIÓN DISTINTA** (BD sólo restringe 6 columnas, permite 0) |

**4. Relacionadas (no equivalentes)**
- `SUR-MAN-001`: Obligatoriedad de campos en Survey.
- `COL-TRN-001`: Conversión que reemplaza inputs vacíos por `0`, disparando en cascada esta regla en los 4 campos de `zeroEmptyCollarKeys`.

**5. Tests que la Cubren**
- *Frontend:* [tests/test_integration_sync_lifecycle.mjs:189-192](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_integration_sync_lifecycle.mjs#L189-L192) (`validateLogueoMandatory(invalidTaladro)` comprueba que la ausencia de campos obligatorios en cabecera genera issues y bloquea la sincronización).
- *Backend:* Verificado por restricciones DDL en base de datos.

**6. Control de Cambios**
- *v2.0:* Documentada como `COL-MAN-001`.
- *v2.1:* Reestructurada con tabla comparativa de obligatoriedad.
- *v2.2:* Decisión centralizada en Sección 2; evidencia de tests actualizada con ruta y línea exacta ([tests/test_integration_sync_lifecycle.mjs:189](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_integration_sync_lifecycle.mjs#L189)).

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### COL-IMP-001: Clamping Silencioso de Coordenadas UTM y EOH Negativas a Cero en UI

**Usado en filas de hoja:** `collar_este.TRN.1`, `collar_norte.TRN.1`, `collar_cota.TRN.1`, `prof_final_eoh.TRN.1`

**1. Identificación y Columnas**
- **Columna Principal:** `collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`.
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Inputs de coordenadas y EOH en formulario interactivo `CollarView.tsx`. No se emite mensaje de error.

**2. Definición Global y Dependencias**
- **Descripción:** Al momento de ingresar datos en los campos numéricos de coordenadas oficiales o profundidad final, la interfaz intercepta valores negativos en el evento `onChange` y los reemplaza inmediatamente por `0`, impidiendo que el usuario pueda escribir un signo menos.
- **Dependencias:** Manejador de eventos en tiempo de escritura.
- **Estado Actual:** Activa en interfaz de usuario.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI)** | [CollarView.tsx:177-184](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L177-L184) | `handleCollarChangeWithClamping` | N/A (Mecanismo UI) | `if (value < 0) value = 0;` | Ninguno | Sobrescribe silenciosamente valores negativos por `0` en tiempo real. | **MISMA CONDICIÓN** (Exclusiva de Capa C) |

**4. Relacionadas (no equivalentes)**
- `COL-TRN-001`: Conversión de strings vacíos a `0`.
- `R124` / `R125` en LGG: Validaciones explícitas de backend que reportan anomalías si los valores son negativos, en lugar de mutar silenciosamente los datos.

**5. Tests que la Cubren**
- *Frontend:* Ninguno. Búsqueda en `frontend/tests/` arrojó 0 coincidencias para `handleCollarChangeWithClamping`.

**6. Control de Cambios**
- *v2.0:* Documentada como `COL-IMP-001A`.
- *v2.1:* Reclasificada como ficha atómica `COL-IMP-001`.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### COL-TRN-001: Conversión Silenciosa de Entradas Vacías o NaN a Cero en Collar

**Usado en filas de hoja:** `collar_este.TRN.2`, `collar_norte.TRN.2`, `collar_cota.TRN.2`, `prof_final_eoh.TRN.2`

**1. Identificación y Columnas**
- **Columna Principal:** `collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`.
- **Columnas Relacionadas:** Formulario de cabecera.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Inputs de coordenadas y EOH. No se muestra mensaje.

**2. Definición Global y Dependencias**
- **Descripción:** Cuando el usuario borra el contenido de una celda numérica de Collar o ingresa caracteres que no pueden convertirse mediante `parseFloat`, la función de transformación convierte la entrada en el valor numérico `0` en lugar de preservar `null` o `undefined`.
- **Dependencias:** Entrada interactiva de texto en inputs numéricos.
- **Estado Actual:** Activa en componente.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI)** | [CollarView.tsx:166-170](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L166-L170) | `fromCollarInputValue` | N/A (Mecanismo UI) | `if (!valStr \|\| valStr.trim() === '') return 0; const parsed = parseFloat(valStr); return isNaN(parsed) ? 0 : parsed;` | Ninguno | Asigna numéricamente `0`. Al ser campos de `zeroEmptyCollarKeys`, activa en cascada `COL-MAN-001` (`isBlankOrZero`), bloqueando el guardado. | **MISMA CONDICIÓN** (Exclusiva de Capa C) |

**4. Relacionadas (no equivalentes)**
- `COL-EOH-002` (`R304`): Backend preserva `None` explícito ante celdas vacías en Excel en vez de asignar `0.0`.
- `COL-MAN-001`: Regla que bloquea el guardado porque `0` es interpretado como campo no rellenado en coordenadas y EOH.

**5. Tests que la Cubren**
- *Frontend:* Ninguno. Búsqueda en `frontend/tests/` arrojó 0 coincidencias para `fromCollarInputValue`.

**6. Control de Cambios**
- *v2.0:* Formaba parte de la ficha combinada `COL-IMP-001B`.
- *v2.1:* Desagregada como ficha atómica de transformación `COL-TRN-001`.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### COL-TRN-002: Asignación por Defecto de Año de Campaña ("2026") y Catálogo Cerrado

**Usado en filas de hoja:** `campana.LIM.1`, `campana.TRN.1`, `campana.TRN.2`

**1. Identificación y Columnas**
- **Columna Principal:** `campana` (`dbo.Sondajes.CampañaID`).
- **Columnas Relacionadas:** `name` (Taladro), Corridas LGG.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Dropdown de Campaña en cabecera de sondaje.

**2. Definición Global y Dependencias**
- **Descripción:** Cuando se inicializa un taladro nuevo o se abre uno existente sin campaña asignada, el sistema asigna de forma predeterminada el año `"2026"`. El selector se restringe a un catálogo de opciones fijas. En backend, la campaña de auditoría se extrae directamente de las corridas de LGG.
- **Dependencias:** Inicialización de estado del taladro en `App.tsx` y corridas cargadas en backend.
- **Estado Actual:** Activa en Frontend y Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI)** | [App.tsx:935, 1032, 1072](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/App.tsx#L935); [CollarView.tsx:55](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L55) | Estado inicial de taladro | N/A (Mecanismo UI) | `campana: activeTaladro?.campana \|\| "2026"` | Ninguno | Asigna `"2026"` de forma predeterminada sin consulta al usuario; restringe a lista `availableCampanas`. | **MISMA INTENCIÓN, CONDICIÓN DISTINTA** |
| **A (Backend)** | [eoh_rules.py:19-46](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L19-L46) | `_extraer_campana_taladro` | N/A (Inferencia) | `yr = str(int(float(s)))` desde campo `campana` de corridas LGG | Mensaje extra si hay varias campañas en el taladro | Resuelve el año numérico único de la campaña para clasificar las anomalías en auditoría. | **MISMA INTENCIÓN, CONDICIÓN DISTINTA** |

**4. Relacionadas (no equivalentes)**
- Ninguna.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:244-299](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L244-L299) (`test_campaign_resolution_and_year_filter` prueba la extracción de campaña única, campañas múltiples y ausencia de campaña).
- *Frontend:* Ninguno.

**6. Control de Cambios**
- *v2.0:* Se denominó `COL-INF-001` y afirmaba erróneamente que existía una inferencia regex sobre el nombre del taladro en `CollarView.tsx:85`.
- *v2.1:* Reclasificada como `COL-TRN-002` corrigiendo la descripción a la realidad del código.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### SUR-DEP-001: Lectura de Profundidad de Survey Excede Profundidad Final EOH

**Usado en filas de hoja:** `prof_final_eoh.CRU.3` (referencia), `depth.CRU.1`, `depth.CRU.2`

**1. Identificación y Columnas**
- **Columna Principal:** `depth` (`dbo.Survey.Profundidad`).
- **Columnas Relacionadas:** `prof_final_eoh` (`dbo.Collar.ProfundidadTotal`).
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Celda `depth` de la fila de Survey correspondiente (`survey-depth-{index}`).
  - *Backend:* Reporte de discrepancia de cruce general.

**2. Definición Global y Dependencias**
- **Descripción:** En Frontend, ninguna medición de trayectoria (Survey) puede registrar una profundidad superior a la profundidad total oficial reportada en el Collar (`EOH`). En Backend, evalúa si la profundidad máxima registrada en Survey difiere del avance final acumulado en LGG (`abs(lgg_max - survey_max) > 0.05m`).
- **Dependencias:** Requiere que exista un valor definido de `prof_final_eoh` en Collar y al menos una lectura de Survey.
- **Estado Actual:** Activa en Frontend y Backend.
- **Decisiones Acopladas:** Modificar o eliminar la manifestación de Capa A (`R301`) en esta ficha altera directamente el comportamiento de `COL-EOH-001` y del cruce general en el Módulo 06 (`EOH-CRU-001`), ya que `CrossModule_EOHRule` emite una única anomalía consolidada por taladro en [eoh_rules.py:328-364](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L328-L364).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend)** | [qaQcRules.ts:128-142](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L128-L142) | `RULES['SURVEY_DEPTH_EXCEDE_EOH'].evalua` | `CRITICA` | `depth > eoh` | `"Lectura de Survey ({depth}m) excede la profundidad final EOH oficial ({eoh}m)."` | Resalta la celda en rojo; **bloquea el guardado** ([SaveConfirmModal.tsx:244](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L244)). | **MISMA INTENCIÓN GENERAL, CONDICIÓN DISTINTA** (Front evalúa fila a fila `depth > eoh` y bloquea) |
| **A (Backend)** | [eoh_rules.py:273-278, 328-364](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L273-L278) | `CrossModule_EOHRule.evaluate` | `ALERTA` | `abs(lgg_max - survey_max) > 0.05` | `"Las profundidades finales del taladro no coinciden entre módulos (LGG, Estructural, Collar, Survey). Datos evaluados -> Survey Max: {s_val}m."` | Registra anomalía unificada `R301` en auditoría; **no bloquea proceso**. | **MISMA INTENCIÓN GENERAL, CONDICIÓN DISTINTA** *(mismo código backend R301, evalúa max(survey) vs max(lgg) en cruce de 4 módulos)* |

**4. Relacionadas (no equivalentes)**
- `COL-EOH-001`: Valida Collar EOH vs avance LGG (comparte la regla unificada `R301` en backend).

**5. Tests que la Cubren**
- *Frontend:* [frontend/tests/qaQcCollarSurvey.test.ts:27-59](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L27-L59) (prueba `SURVEY_DEPTH_EXCEDE_EOH` detectando exceso, tolerando valores dentro de EOH y evaluando fallback `collar_eoh`).
- *Backend:* [backend/tests/test_cruce_collar_survey.py:152-214](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L152-L214).

**6. Control de Cambios**
- *v2.0:* Documentada como `SUR-DEP-001`.
- *v2.1:* Reestructurada aclarando el código backend `R301`.
- *v2.2:* Se corrigió la condición de backend indicando que evalúa `abs(lgg_max - survey_max) > 0.05m` y emite anomalía consolidada única por taladro; se incorporó el campo "Decisiones Acopladas".

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### SUR-ANG-001: Rango Físico Admisible de Inclinación (Dip) entre 0° y 90°

**Usado en filas de hoja:** `dip.LIM.1`, `dip.LIM.2`

**1. Identificación y Columnas**
- **Columna Principal:** `dip` (`dbo.Survey.Inclinacion`).
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Celda `dip` en fila de Survey (`survey-dip-{index}`).

**2. Definición Global y Dependencias**
- **Descripción:** El ángulo de inclinación (`Dip`) de cada lectura de trayectoria debe situarse dentro del rango angular admisible de 0° (horizontal) a 90° (vertical descendente).
- **Dependencias:** Lectura de fila de Survey.
- **Estado Actual:** Activa en Frontend. **Ausente en Backend**.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend)** | [qaQcRules.ts:168-178](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L168-L178) | `RULES['SURVEY_DIP_RANGO'].evalua` | `CRITICA` | `dip < 0 \|\| dip > 90` | `"El Dip / Inclinación ({dip}°) debe estar entre 0° y 90°."` | Resalta celda en rojo; **bloquea el guardado** ([SaveConfirmModal.tsx:244](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L244)). | **MISMA CONDICIÓN** |
| **C (Frontend HTML)** | [CollarView.tsx:505](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L505) | Atributos de input HTML | N/A (Restricción UI) | `min="0" max="90" step="0.1"` | Restricción nativa de navegador | Limita los controles de incremento en la interfaz de usuario. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- Backend `R208` (`rules.py:330-334`, `est_rules.py`): *"El ángulo Dip es inválido. Debe estar entre 0° y 90°."* Aplica **exclusivamente al módulo de Logueo Estructural** (discontinuidades geológicas). En Backend no existe ninguna regla que valide el Dip de la hoja Survey.

**5. Tests que la Cubren**
- *Frontend:* [frontend/tests/qaQcCollarSurvey.test.ts:87-95](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L87-L95) (prueba `SURVEY_DIP_RANGO` con dip = 95° validando emisión de alerta crítica).
- *Backend:* Ninguno. Búsqueda en `backend/` confirmó ausencia total de validaciones sobre `Survey.Inclinacion`.

**6. Control de Cambios**
- *v2.0:* Documentada como `SUR-ANG-001`.
- *v2.1:* Reestructurada en formato atómico; se descarta formalmente la falsa equivalencia con `R208`.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### SUR-ANG-002: Rango Físico Admisible de Azimut entre 0° y 360°

**Usado en filas de hoja:** `azimuth.LIM.1`, `azimuth.LIM.2`

**1. Identificación y Columnas**
- **Columna Principal:** `azimuth` (`dbo.Survey.Azimut`).
- **Columnas Relacionadas:** Ninguna.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Celda `azimuth` en fila de Survey (`survey-azimuth-{index}`).

**2. Definición Global y Dependencias**
- **Descripción:** El ángulo de azimut magnético o geográfico de cada lectura de trayectoria debe situarse dentro del círculo de 360 grados sexagesimales (0° a 360°).
- **Dependencias:** Lectura de fila de Survey.
- **Estado Actual:** Activa en Frontend. **Ausente en Backend**.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend)** | [qaQcRules.ts:180-190](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L180-L190) | `RULES['SURVEY_AZIMUTH_RANGO'].evalua` | `CRITICA` | `azimuth < 0 \|\| azimuth > 360` | `"El Azimut ({azimuth}°) debe estar entre 0° y 360°."` | Resalta celda en rojo; **bloquea el guardado** ([SaveConfirmModal.tsx:244](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L244)). | **MISMA CONDICIÓN** |
| **C (Frontend HTML)** | [CollarView.tsx:520](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L520) | Atributos de input HTML | N/A (Restricción UI) | `min="0" max="360" step="0.1"` | Restricción nativa de navegador | Limita controles de entrada en browser. | **MISMA CONDICIÓN** |

**4. Relacionadas (no equivalentes)**
- Backend `R209` (`rules.py:336-340`, `est_rules.py`): *"El ángulo Azimut es inválido. Debe estar entre 0° y 360°."* Aplica **exclusivamente al módulo de Logueo Estructural**. En Backend no existe ninguna regla que valide el Azimut de Survey.

**5. Tests que la Cubren**
- *Frontend:* [frontend/tests/qaQcCollarSurvey.test.ts:98-106](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L98-L106) (prueba `SURVEY_AZIMUTH_RANGO` con azimut = 375° validando emisión de alerta crítica).
- *Backend:* Ninguno.

**6. Control de Cambios**
- *v2.0:* Documentada como `SUR-ANG-002`.
- *v2.1:* Reestructurada en formato atómico; se descarta formalmente la equivalencia con `R209`.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### SUR-ANG-003: Alerta de Cambio Brusco de Inclinación (> 2.0°) entre Lecturas Consecutivas

**Usado en filas de hoja:** `dip.CRU.1`

**1. Identificación y Columnas**
- **Columna Principal:** `dip` (`dbo.Survey.Inclinacion`).
- **Columnas Relacionadas:** `dip` de la lectura inmediatamente anterior (`surveys[idx - 1]`), `depth`.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Celda `dip` en fila de Survey actual (`survey-dip-{index}`).

**2. Definición Global y Dependencias**
- **Descripción:** Detecta variaciones angulares severas en la inclinación del pozo (`|currDip - prevDip| > 2.0°`) entre dos lecturas de trayectoria consecutivas.
- **Dependencias:** Requiere al menos dos filas de Survey registradas con profundidades e inclinaciones válidas.
- **Estado Actual:** Activa en Frontend. **Ausente en Backend**.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend)** | [qaQcRules.ts:192-208](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L192-L208) | `RULES['SURVEY_DIP_CAMBIO_BRUSCO'].evalua` | `ADVERTENCIA` | `idx > 0 && Math.abs(currDip - prevDip) > 2.0` | `"Cambio brusco de Dip (>2°) detectado entre profundidad {prevDepth}m ({prevDip}°) y {currDepth}m ({currDip}°)."` | Muestra badge ámbar en celda; **permite guardar** ([SaveConfirmModal.tsx:248](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L248)). | **MISMA CONDICIÓN** (Exclusiva de Capa B) |

**4. Relacionadas (no equivalentes)**
- Ninguna regla similar en backend.

**5. Tests que la Cubren**
- *Frontend:* [frontend/tests/qaQcCollarSurvey.test.ts:109-120](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L109-L120) (prueba cambio de dip de 45° a 48° entre profundidades 10m y 15m).
- *Backend:* Ninguno.

**6. Control de Cambios**
- *v2.0:* Documentada como `SUR-ANG-003`.
- *v2.1:* Reestructurada en formato atómico.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### SUR-MAN-001: Obligatoriedad de Parámetros de Trayectoria y Ausencia Total de Profundidades

**Usado en filas de hoja:** `depth.OBL.1`, `depth.OBL.2`, `dip.OBL.1`, `azimuth.OBL.1`

**1. Identificación y Columnas**
- **Columna Principal:** `depth`, `dip`, `azimuth` en `dbo.Survey`.
- **Columnas Relacionadas:** Múltiples filas de trayectoria.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Resaltado rojo en celdas vacías de la fila de Survey.
  - *Backend:* Reporte de cruce general / auditoría.

**2. Definición Global y Dependencias**
- **Descripción:** En Frontend, cada fila registrada en la tabla de Survey debe contar obligatoriamente con sus tres parámetros de trayectoria (`depth`, `dip` y `azimuth`). En Backend, detecta cuando un taladro presente en la hoja Survey carece absolutamente de profundidades numéricas válidas en todas sus filas.
- **Dependencias:** Registros de trayectoria en tabla o archivo Excel de Survey.
- **Estado Actual:** Activa en Frontend y Backend.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **B (Frontend)** | [mandatoryRules.ts:55-61, 370](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts#L55-L61) | `getMissingMandatoryFields` | `CRITICA` | `isBlank(val)` en `depth`, `dip` o `azimuth` (0 no es vacío) | `"El campo '{label}' es obligatorio en la fila {idx} de Survey."` | Resalta celda en rojo; **bloquea el guardado** ([SaveConfirmModal.tsx:244](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/components/common/SaveConfirmModal.tsx#L244)). | **MISMA CONDICIÓN** |
| **A (Backend)** | [eoh_rules.py:256-271](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L256-L271); [collar_survey_reader.py:270](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/collar_survey_reader.py#L270) | `CrossModule_EOHRule.evaluate` (D1b) | `VACIO` | Todas las filas del taladro tienen `depth` vacío o no numérico (`max_survey.get(t) is None`) | `"Todas las profundidades (Depth) están vacías o no son numéricas en Survey para el taladro {t}."` | Registra anomalía `R305` tipo `VACIO`; clasifica cruce como `SIN_REFERENCIA`. | **MISMA INTENCIÓN, CONDICIÓN DISTINTA** (Back sólo dispara si 100% de filas carecen de profundidad numérica) |

**4. Relacionadas (no equivalentes)**
- `COL-MAN-001`: Obligatoriedad en cabecera Collar.
- `COL-EOH-002` (`R304`): EOH vacío en Collar.

**5. Tests que la Cubren**
- *Frontend:* [tests/test_formal_qa_matrix.mjs:270-320](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L270-L320) (prueba formal que verifica que `depth=0, dip=0, azimuth=0` NO emite error, mientras que `depth=-1` SÍ emite error de campo obligatorio en Survey).
- *Backend:* [backend/tests/test_cruce_collar_survey.py:126-133](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L126-L133) (`test_collar_survey_reader_explicit_errors`).

**6. Control de Cambios**
- *v2.0:* Documentada como `SUR-MAN-001`.
- *v2.1:* Reestructurada incorporando `R305`.
- *v2.2:* Decisión centralizada en Sección 2; aclarado que `0` no cuenta como vacío; tests actualizados con ruta exacta a [tests/test_formal_qa_matrix.mjs:270](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/tests/test_formal_qa_matrix.mjs#L270).

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### SUR-EXI-001: Existencia Obligatoria de Registros Survey para Taladro Registrado en LGG

**Usado en filas de hoja:** `name.EXI.2`, `depth.EXI.1` (referencia)

**1. Identificación y Columnas**
- **Columna Principal:** `depth` / `dbo.Survey.SondajeID`.
- **Columnas Relacionadas:** Registros de corridas en LGG.
- **Celda(s) donde se Muestra el Error:**
  - *Backend:* Columna `Survey Depth` en matriz de cruce general.
  - *Frontend:* N/A.

**2. Definición Global y Dependencias**
- **Descripción:** Todo taladro que cuente con logueo geotécnico en LGG debe poseer mediciones de trayectoria registradas en la hoja o tabla de Survey para permitir la reconstrucción tridimensional del pozo.
- **Dependencias:** Requiere que exista al menos una corrida registrada en LGG.
- **Estado Actual:** Activa en Backend (`R303`).

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | [eoh_rules.py:239-254](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L239-L254) | `CrossModule_EOHRule.evaluate` (D1a) | `ALERTA` | `has_survey_file and t not in max_survey` | `"No existe Survey para el taladro {t}."` | Registra anomalía `R303` en auditoría; clasifica el cruce con Survey como `SIN_REFERENCIA`. | **MISMA CONDICIÓN** (Exclusiva de Backend) |

**4. Relacionadas (no equivalentes)**
- `COL-EXI-001` (`R302`): Falta de cabecera Collar.
- `R307`: Taladro sin logueo en LGG.

**5. Tests que la Cubren**
- *Backend:* [backend/tests/test_cruce_collar_survey.py:212-213](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L212-L213) (evalúa taladro `T-SINREF` verificando la emisión de `R303`).
- *Frontend:* N/A.

**6. Control de Cambios**
- *v2.0:* Omitida en el catálogo inicial de Collar & Survey.
- *v2.1:* Incorporada como ficha atómica `SUR-EXI-001` respaldada por `eoh_rules.py:239`.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### SUR-TRN-001: Lógica de Autocompletado de Profundidad al Insertar Fila de Survey

**Usado en filas de hoja:** `depth.TRN.1`, `dip.TRN.1`, `azimuth.TRN.1`

**1. Identificación y Columnas**
- **Columna Principal:** `depth` (`dbo.Survey.Profundidad`).
- **Columnas Relacionadas:** `prof_final_eoh`, `dip`, `azimuth` de la fila previa.
- **Celda(s) donde se Muestra el Error:**
  - *Frontend:* Nueva fila agregada en tabla Survey. No se emite error.

**2. Definición Global y Dependencias**
- **Descripción:** Al presionar el botón "Agregar Fila" en la tabla de Survey, la interfaz calcula automáticamente los valores iniciales: si la tabla está vacía, inserta `depth: 0, dip: 0, azimuth: 0`; si ya tiene filas, asigna como profundidad el valor de `prof_final_eoh` (o 0 si EOH está vacío) y clona el `dip` y `azimuth` de la fila anterior.
- **Dependencias:** Estado de `safeCollar.prof_final_eoh` y filas previas de `safeSurveys`.
- **Estado Actual:** Activa en componente UI.

**3. Tabla de Manifestaciones por Capa**

| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C (Frontend UI)** | [CollarView.tsx:215-235](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/collar/CollarView.tsx#L215-L235) | `addSurveyRow` | N/A (Mecanismo UI) | `surveys.length === 0 ? depth: 0 : depth: (!isCollarEmptyValue(eoh)) ? eoh : 0` | Ninguno | Inserta automáticamente una fila con valores predeterminados. | **MISMA CONDICIÓN** (Exclusiva de Capa C) |

**4. Relacionadas (no equivalentes)**
- `SUR-DEP-001`: Si el usuario agrega dos filas consecutivas, la segunda tomará `depth = eoh`, lo cual coincide con el límite máximo permitido.

**5. Tests que la Cubren**
- *Frontend:* Ninguno. Búsqueda en `frontend/tests/` arrojó 0 coincidencias para `addSurveyRow`.

**6. Control de Cambios**
- *v2.0:* No catalogada de forma aislada.
- *v2.1:* Desagregada como ficha de transformación atómica `SUR-TRN-001`.

---
- *v2.3:* Sin casillas de decisión; la decisión se toma en las hojas de columna (ver "Usado en filas de hoja").

---

### COL-NAM-001: Exigencia del nombre de taladro en el lector Excel de Collar

**Usado en filas de hoja:** `name.OBL.2`

**Estado:** ⚠ PENDIENTE DE VERIFICACIÓN EN CÓDIGO (creada en v2.3 a partir de lo que dice el catálogo v2.2; no se reabrió el código).

- **Columna principal:** `name`
- **Descripción (según el catálogo):** El lector de Excel de Collar trata el nombre del taladro como dato requerido.
- **Manifestaciones conocidas:** A Back — `collar_survey_reader.py:89`.
- **Por verificar:**
  - Qué hace exactamente cuando falta el nombre (omite la fila, registra error, detiene la lectura).
  - Severidad y mensaje literal.
  - Tests que la cubren (con comando de búsqueda).

---

### COL-NAM-002: Consulta de unicidad del nombre al renombrar el taladro

**Usado en filas de hoja:** `name.UNI.1`

**Estado:** ⚠ PENDIENTE DE VERIFICACIÓN EN CÓDIGO (creada en v2.3 a partir de lo que dice el catálogo v2.2; no se reabrió el código).

- **Columna principal:** `name`
- **Descripción (según el catálogo):** Al renombrar, el formulario consulta a la BD si el nombre ya existe, con una espera de 200 ms al escribir (modal de renombrado).
- **Manifestaciones conocidas:** C Front — `CollarView.tsx:98-136`.
- **Por verificar:**
  - Qué se muestra o se bloquea cuando el nombre ya existe.
  - Endpoint o función que consulta la BD.
  - Si el backend repite la validación al importar.
  - Tests que la cubren.

---

### COL-NAM-003: Recorte de espacios y conversión a mayúsculas del nombre

**Usado en filas de hoja:** `name.TRN.1`

**Estado:** ⚠ PENDIENTE DE VERIFICACIÓN EN CÓDIGO (creada en v2.3 a partir de lo que dice el catálogo v2.2; no se reabrió el código).

- **Columna principal:** `name`
- **Descripción (según el catálogo):** El nombre se normaliza con `trim().toUpperCase()` al ingresarlo.
- **Manifestaciones conocidas:** C Front — `CollarView.tsx:98-136` (línea exacta por confirmar).
- **Por verificar:**
  - Línea exacta y en qué eventos se aplica (escribir, guardar, importar).
  - Si la importación Excel aplica la misma normalización.
  - Tests que la cubren.

---

### COL-INC-001: Valor inicial 90° de la inclinación de cabecera

**Usado en filas de hoja:** `inclinacion.TRN.1`

**Estado:** ⚠ PENDIENTE DE VERIFICACIÓN EN CÓDIGO (creada en v2.3 a partir de lo que dice el catálogo v2.2; no se reabrió el código).

- **Columna principal:** `inclinacion`
- **Descripción (según el catálogo):** El input numérico arranca con el valor 90.
- **Manifestaciones conocidas:** C Front — `CollarView.tsx` (línea por confirmar).
- **Por verificar:**
  - Línea exacta y en qué casos se aplica (taladro nuevo, taladro sin valor).
  - Tests que la cubren.

---

### COL-INC-002: Conversión con `parseFloat` de la inclinación de cabecera

**Usado en filas de hoja:** `inclinacion.TIP.2`

**Estado:** ⚠ PENDIENTE DE VERIFICACIÓN EN CÓDIGO (creada en v2.3 a partir de lo que dice el catálogo v2.2; no se reabrió el código).

- **Columna principal:** `inclinacion`
- **Descripción (según el catálogo):** El valor escrito se convierte con `parseFloat`.
- **Manifestaciones conocidas:** C Front — `CollarView.tsx` (línea por confirmar).
- **Por verificar:**
  - Línea exacta y qué ocurre con texto no numérico (¿pasa por `fromCollarInputValue`?).
  - Tests que la cubren.

---

### COL-TUR-001: Selector de turno limitado a D y N

**Usado en filas de hoja:** `turno.LIM.1`

**Estado:** ⚠ PENDIENTE DE VERIFICACIÓN EN CÓDIGO (creada en v2.3 a partir de lo que dice el catálogo v2.2; no se reabrió el código).

- **Columna principal:** `turno`
- **Descripción (según el catálogo):** El turno se elige en un selector con las opciones D y N.
- **Manifestaciones conocidas:** C Front — `CollarView.tsx` (línea por confirmar).
- **Por verificar:**
  - Línea exacta y origen de la lista.
  - Si el backend valida el valor de turno.
  - Tests que la cubren.

---

### SUR-TIP-001: Conversión con `Number(val)` de la profundidad de Survey

**Usado en filas de hoja:** `depth.TIP.2`

**Estado:** ⚠ PENDIENTE DE VERIFICACIÓN EN CÓDIGO (creada en v2.3 a partir de lo que dice el catálogo v2.2; no se reabrió el código).

- **Columna principal:** `depth`
- **Descripción (según el catálogo):** La celda editable de profundidad convierte el texto con `Number(val)`.
- **Manifestaciones conocidas:** C Front — `CollarView.tsx` (línea por confirmar).
- **Por verificar:**
  - Línea exacta y qué ocurre con texto no numérico o vacío.
  - Tests que la cubren.

---

### GEN-BD-001: Tipos, tamaños y nulabilidad de las columnas en BD (`models.py`)

**Usado en filas de hoja:** `name.TIP.1`, `proyecto.TIP.1`, `geologo.TIP.1`, `diametro.TIP.1`, `inclinacion.TIP.1`, `campana.TIP.1`, `collar_este.TIP.1`, `collar_norte.TIP.1`, `collar_cota.TIP.1`, `prof_final_eoh.TIP.1`, `fecha_registro.OBL.1`, `fecha_registro.TIP.1`, `turno.TIP.1`, `comentarios.TIP.1`, `collar_este_proyectado.TIP.1`, `collar_norte_proyectado.TIP.1`, `collar_cota_proyectado.TIP.1`, `prof_final_eoh_proyectada.TIP.1`, `comentarios_proyectado.TIP.1`, `id.TIP.1`, `depth.OBL.3`, `depth.TIP.1`, `dip.OBL.2`, `dip.TIP.1`, `azimuth.OBL.2`, `azimuth.TIP.1`, `fecha_registro_survey.OBL.1`, `fecha_registro_survey.TIP.1`

**Estado:** derivada del diccionario de columnas del catálogo v2.2 (modelo `backend/app/models.py`); las líneas que figuran son las del catálogo.

| Columna | Columna en BD | Tipo y tamaño | Nulable | Línea |
| :--- | :--- | :--- | :--- | :--- |
| Collar.`name` | `dbo.Sondajes.CodigoSondaje` | Texto `VARCHAR(50)` | No | 33 |
| Collar.`proyecto` | `dbo.Sondajes.Proyecto` | Texto `VARCHAR(100)` | Sí | 37 |
| Collar.`geologo` | `dbo.Sondajes.Geotecnico` | Texto `VARCHAR(100)` | Sí | 38 |
| Collar.`diametro` | `dbo.Sondajes.DiametroPerfora` | Texto `VARCHAR(10)` | Sí | 35 |
| Collar.`inclinacion` | `dbo.Sondajes.InclinacionTaladro` | Decimal `NUMERIC(5,2)` | Sí | 36 |
| Collar.`campana` | `dbo.Sondajes.CampañaID` | Entero FK `INT` / texto | No | 34 |
| Collar.`collar_este` | `dbo.Collar.CoordenadaEste` | Decimal `NUMERIC(12,3)` | No | 60 |
| Collar.`collar_norte` | `dbo.Collar.CoordenadaNorte` | Decimal `NUMERIC(12,3)` | No | 61 |
| Collar.`collar_cota` | `dbo.Collar.Elevacion` | Decimal `NUMERIC(10,3)` | No | 62 |
| Collar.`prof_final_eoh` | `dbo.Collar.ProfundidadTotal` | Decimal `NUMERIC(10,2)` | No | 63 |
| Collar.`fecha_registro` | `dbo.Sondajes.FechaRegistro` | Fecha/Hora `DATETIME` | No | 43, 64 |
| Collar.`turno` | `dbo.Sondajes.TurnoID` | Entero FK `INT` / texto | Sí | 42 |
| Collar.`comentarios` | `dbo.Collar.Comentarios` | Texto `VARCHAR(500)` | Sí | 65 |
| Collar.`collar_este_proyectado` | `dbo.Collar.CoordenadaEsteProyectado` | Decimal `NUMERIC(12,3)` | Sí | 67 |
| Collar.`collar_norte_proyectado` | `dbo.Collar.CoordenadaNorteProyectado` | Decimal `NUMERIC(12,3)` | Sí | 68 |
| Collar.`collar_cota_proyectado` | `dbo.Collar.ElevacionProyectado` | Decimal `NUMERIC(10,3)` | Sí | 69 |
| Collar.`prof_final_eoh_proyectada` | `dbo.Collar.ProfundidadTotalProyectada` | Decimal `NUMERIC(10,2)` | Sí | 70 |
| Collar.`comentarios_proyectado` | `dbo.Collar.ComentariosProyectado` | Texto `VARCHAR(500)` | Sí | 71 |
| Survey.`id` | `dbo.Survey.SurveyID` | Entero PK `INT` | No |  (línea por confirmar) |
| Survey.`depth` | `dbo.Survey.Profundidad` | Decimal `NUMERIC(10,2)` | No | 81 |
| Survey.`dip` | `dbo.Survey.Inclinacion` | Decimal `NUMERIC(6,2)` | No | 82 |
| Survey.`azimuth` | `dbo.Survey.Azimut` | Decimal `NUMERIC(6,2)` | No | 83 |
| Survey.`fecha_registro` | `dbo.Survey.FechaRegistro` | Fecha/Hora `DATETIME` | No | 84 |

- *v2.3:* ficha de apoyo; los datos de cada columna se deciden en su hoja.