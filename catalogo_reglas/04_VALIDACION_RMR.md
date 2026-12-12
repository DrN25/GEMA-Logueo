# MÓDULO 4: VALIDACIÓN RMR (BIENIAWSKI 1976 / 1989) — HOJAS POR COLUMNA

> **Documento:** `04_VALIDACION_RMR.md`  
> **Versión:** 2.5 (reestructurado por hojas de columna, fichas atómicas, estados de sistema y consideración de nuevas reglas)  
> **Ámbito:** Tabla `dbo.ValidacionRMR`, motor geomecánico (`rmr_rules.py`), motor de fórmulas cliente (`formulaEngine.ts`), componentes de grilla (`RmrGrid.tsx`, `useRmrState.ts`) y pruebas unitarias (`test_rule_engine.py`).  
> **Base de este documento:** Catálogo reorganizado campo por campo para la validación y cálculo de clasificaciones geomecánicas RMR (Bieniawski 1976 y 1989). Cada fila declara explícitamente su mecanismo real, cuándo aplica y su estado en el sistema (incluyendo reglas exclusivas de backend, autocálculos reactivos y restricciones físicas).

---

## 1. CÓMO USAR ESTE DOCUMENTO

- **Una hoja por columna:** Reúne de forma exhaustiva todo lo que ocurre con esa variable: obligatoriedad, tipos de datos, límites físicos, cruces con LGG, fórmulas matemáticas y ratings derivados.
- **Columnas de evaluación:**
  - **Dónde opera:** Mecanismo o componente real (`Revisión Excel (Backend)`, `Motor Reactivo (Frontend)`, `Base de Datos (SQL Server)`, `Auditoría Geomecánica (Backend)`).
  - **Cuándo aplica:** Condición de activación del error (ej. `Siempre (en toda corrida RMR)`, `Cuando tipo_estructura != 'SE'`, `Si total_frac > 0`, `En tramo < 92m`).
  - **Estado en sistema:** Informa si la regla está `Activa`, `Solo Backend (falta en Frontend)`, `Solo Frontend (falta en Backend)` o `Autocálculo Reactivo`.
  - **Decisión:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, especifica el motivo en **Comentario**.
- **Tabla "Considerar nuevas reglas":** Ubicada al pie de cada hoja. Permite registrar reglas tentativas, marcando en **Aprobación** la opción `[ ] Falta enunciar bien` para ideas que requieren afinamiento geomecánico antes de su aprobación o descarte.
- **Fichas del Apéndice A:** Detalle técnico completo (código literal, fórmulas matemáticas, dependencias de cascada y evidencia de tests).

### Leyenda de Componentes y Mecanismos

| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |
| :--- | :--- | :--- |
| **Revisión Excel (Backend)** | `validator.py` / `rmr_rules.py` | Se ejecuta al auditar o validar la hoja de cálculo RMR. Emite reporte de auditoría (`CRITICA` / `ALERTA` / `VACIO` / `SIN_INFORMACION`). |
| **Motor Reactivo (Frontend)** | `formulaEngine.ts` / `RmrGrid.tsx` | Se ejecuta en memoria en el cliente web. Calcula dinámicamente porcentajes, espaciamientos, ratings y totales RMR'76 y 89. |
| **Base de Datos (SQL Server)** | `models.py` / `dbo.ValidacionRMR` | Restricciones de integridad física (tipos, llaves foráneas `SondajeID`, `CampañaID` y nulabilidad). |
| **Auditoría Geomecánica (Backend)** | `rmr_rules.py` (`RMR_CrossCheckWithLGGRule`) | Cruce estricto 1 a 1 de cada corrida RMR contra el logueo general (LGG) correspondiente. |

### Criterio de Vacío y Datos Incompletos en RMR (`formulaEngine.ts:114-137`)

En la validación RMR, el motor reactivo de fórmulas evalúa los campos requeridos antes de computar los ratings. Si algún campo numérico crítico (`de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `frac_nat`, `abertura`, `rugosidad`, `espesor`) o textual (`lito1`, `resistencia`, `tipo_est1`, `intemperismo`, `relleno1`, `agua_obs`) es nulo, NaN o centinela `"-1"`, el motor suspende la evaluación retornando `{ error: "Datos incompletos" }` sin arrojar excepción.

**Excepción canónica:** Para el campo `abertura`, el valor `-1` no invalida la corrida completa sino que se interpreta como anulación de juntas (`juntas = 0`), permitiendo el cálculo de los parámetros restantes.

### Rutas de los Archivos Citados

| Nombre corto | Ruta en el repositorio |
| :--- | :--- |
| `formulaEngine.ts` | [frontend/src/utils/formulaEngine.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/formulaEngine.ts) |
| `RmrGrid.tsx` | [frontend/src/features/rmr/components/RmrGrid.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/rmr/components/RmrGrid.tsx) |
| `useRmrState.ts` | [frontend/src/features/rmr/useRmrState.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/rmr/useRmrState.ts) |
| `models.py` | [backend/app/models.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py) |
| `rmr_rules.py` | [backend/app/core/engine/rules/rmr_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py) |
| `rmr_reader.py` | [backend/app/core/adapters/excel/rmr_reader.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/rmr_reader.py) |
| `test_rule_engine.py` | [backend/tests/test_rule_engine.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py) |

---

## 2. AVANCE DE REVISIÓN

| Columna | Filas a decidir | Decididas | Pendientes | Por verificar | Estado |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `sondaje` | 4 | 0 | 4 | 1 | Por verificar |
| `corrida` | 4 | 0 | 4 | 1 | Por verificar |
| `logueador` | 3 | 0 | 3 | 1 | Por verificar |
| `de` | 4 | 0 | 4 | 1 | Por verificar |
| `a` | 5 | 0 | 5 | 1 | Por verificar |
| `long_corrida` | 4 | 0 | 4 | 1 | Por verificar |
| `rec_m` | 4 | 0 | 4 | 1 | Por verificar |
| `rec_pct` | 3 | 0 | 3 | 1 | Por verificar |
| `rqd_m` | 4 | 0 | 4 | 1 | Por verificar |
| `rqd_pct` | 3 | 0 | 3 | 1 | Por verificar |
| `lrf_m` | 3 | 0 | 3 | 1 | Por verificar |
| `frf` | 4 | 0 | 4 | 1 | Por verificar |
| `frac_nat` | 4 | 0 | 4 | 1 | Por verificar |
| `total_frac` | 4 | 0 | 4 | 1 | Por verificar |
| `ff_1m` | 4 | 0 | 4 | 1 | Por verificar |
| `espaciamiento_mm` | 4 | 0 | 4 | 1 | Por verificar |
| `lito1` | 3 | 0 | 3 | 1 | Por verificar |
| `lito2` | 3 | 0 | 3 | 1 | Por verificar |
| `lito3` | 3 | 0 | 3 | 1 | Por verificar |
| `resistencia` | 4 | 0 | 4 | 1 | Por verificar |
| `tipo_estructura` | 4 | 0 | 4 | 1 | Por verificar |
| `abertura_mm` | 4 | 0 | 4 | 1 | Por verificar |
| `rugosidad` | 4 | 0 | 4 | 1 | Por verificar |
| `relleno` | 4 | 0 | 4 | 1 | Por verificar |
| `clasificacion_relleno` | 3 | 0 | 3 | 1 | Por verificar |
| `espesor_relleno` | 3 | 0 | 3 | 1 | Por verificar |
| `intemperismo` | 4 | 0 | 4 | 1 | Por verificar |
| `jrc10` | 3 | 0 | 3 | 1 | Por verificar |
| `presencia_agua` | 4 | 0 | 4 | 1 | Por verificar |
| `r76_resistencia` | 3 | 0 | 3 | 1 | Por verificar |
| `r76_rqd` | 3 | 0 | 3 | 1 | Por verificar |
| `r76_espaciamiento` | 3 | 0 | 3 | 1 | Por verificar |
| `r76_juntas` | 4 | 0 | 4 | 1 | Por verificar |
| `r76_agua` | 3 | 0 | 3 | 1 | Por verificar |
| `rmr76` | 4 | 0 | 4 | 1 | Por verificar |
| `r89_resistencia` | 3 | 0 | 3 | 1 | Por verificar |
| `r89_rqd` | 3 | 0 | 3 | 1 | Por verificar |
| `r89_espaciamiento` | 3 | 0 | 3 | 1 | Por verificar |
| `r89_juntas` | 4 | 0 | 4 | 1 | Por verificar |
| `r89_agua` | 3 | 0 | 3 | 1 | Por verificar |
| `rmr89` | 4 | 0 | 4 | 1 | Por verificar |
| **Total** | **147** | **0** | **147** | **41** | |

---

## 3. HOJAS DE COLUMNA

### 4.1 Identificación y Geometría de Corrida

#### `sondaje` — Identificador de Sondaje / Taladro

- **Columna en BD:** `dbo.ValidacionRMR.SondajeID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** No (`NOT NULL`) · **Origen del valor:** Cabecera / Contexto de Taladro
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sondaje.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:35, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `sondaje.OBL.2` | NOT NULL en base de datos | Base de Datos (SQL Server) | Siempre | A BD · rechaza inserción (rollback) | models.py:188 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `sondaje.TIP.1` | Tipo y tamaño en BD: entero FK `SondajeID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Sondajes | models.py:188 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `sondaje.CRU.1` | Conteo total de corridas en RMR coincide con LGG para el taladro | Revisión Excel (Backend) | Siempre que existan corridas en RMR y LGG | `ALERTA` · Registra discrepancia global de corridas | rmr_rules.py:91-97 | RMR-CRU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La validación RMR opera como pipeline de auditoría backend sobre archivos Excel importados; no existe un validador en cliente interactivo que impida digitar taladros no coincidentes.
- Comentario: 

**Por verificar:**
- Mapeo de nombres de taladro alfanuméricos contra `SondajeID` en la tabla `dbo.ValidacionRMR`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `corrida` — Número Correlativo de Corrida

- **Columna en BD:** `dbo.ValidacionRMR.NumeroCorrida` · **Tipo:** Entero `INT` · **Nulable en BD:** No (`NOT NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `corrida.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:35, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.OBL.2` | NOT NULL en base de datos | Base de Datos (SQL Server) | Siempre | A BD · rechaza inserción (rollback) | models.py:191 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Número entero de corrida | models.py:191 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida.CRU.1` | Existencia de corrida homóloga en LGG | Revisión Excel (Backend) | Siempre (evalúa match biunívoco con LGG) | `ALERTA` · Registra corrida inexistente en LGG | rmr_rules.py:120-123 | RMR-CRU-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Si una corrida existe en RMR pero fue eliminada o renumerada en LGG, el backend emite `R401` de forma individual e interrumpe el cotejo de parámetros de dicha fila.
- Comentario: 

**Por verificar:**
- Manejo de corridas con sub-tramos o remaniobramientos en RMR vs corridas continuas en LGG.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `logueador` — Geotécnico / Logueador Responsable

- **Columna en BD:** `dbo.ValidacionRMR.LogueadorID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Cabecera
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `logueador.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:35, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `logueador.OBL.2` | Detección de centinela (-1) en backend | Revisión Excel (Backend) | Siempre (si logueador == -1) | `SIN_INFORMACION` · Registra anomalía | rmr_rules.py:69-75 | RMR-MAN-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `logueador.TIP.1` | Tipo y tamaño en BD: entero FK `LogueadorID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Geotecnicos | models.py:190 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En la base de datos `LogueadorID` es nulable, pero la regla de validación de auditoría `RMR_MandatoryFieldsRule` exige que esté informado obligatoriamente.
- Comentario: 

**Por verificar:**
- Si el logueador de RMR puede ser un profesional distinto al geotécnico que realizó el logueo primario en LGG.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `de` — Profundidad Inicial del Intervalo (m)

- **Columna en BD:** `dbo.ValidacionRMR.IntervaloDe` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** No (`NOT NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `de.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0m es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:36, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.OBL.2` | NOT NULL en base de datos | Base de Datos (SQL Server) | Siempre | A BD · rechaza inserción (rollback) | models.py:195 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión métrica en BD | models.py:195 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `de.CRU.1` | Coincidencia exacta de cota Desde con corrida homóloga de LGG | Revisión Excel (Backend) | Siempre que existan cotas de/a | `ALERTA` · Registra discrepancia de intervalo | rmr_rules.py:128-131 | RMR-CRU-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia de comparación: el backend compara `de` con tolerancia de 0.001 m (`abs(de - l_de) > 0.001`).
- Comentario: 

**Por verificar:**
- Comportamiento si se importan cotas con redondeo a un solo decimal en Excel.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `a` — Profundidad Final del Intervalo (m)

- **Columna en BD:** `dbo.ValidacionRMR.IntervaloA` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** No (`NOT NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `a.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:36, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.OBL.2` | NOT NULL en base de datos | Base de Datos (SQL Server) | Siempre | A BD · rechaza inserción (rollback) | models.py:196 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión métrica en BD | models.py:196 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.CRU.1` | Coincidencia exacta de cota Hasta con corrida homóloga de LGG | Revisión Excel (Backend) | Siempre que existan cotas de/a | decisión en `de.CRU.1` | rmr_rules.py:128-131 | RMR-CRU-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `a.CRU.2` | Cota Hasta determina el régimen teórico de agua (CDC <92m, DPH <97m, WTM >=97m) | Revisión Excel (Backend) | Evaluada en presencia de agua | decisión en `presencia_agua.CRU.1` | rmr_rules.py:331-338 | RMR-AGU-002 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La cota `a` se utiliza directamente en el cálculo geohidrológico de agua teórica en `rmr_rules.py:332` con umbrales fijos de 92m y 97m.
- Comentario: 

**Por verificar:**
- Si los umbrales de nivel freático (92m y 97m) son específicos de un proyecto o configurables por taladro.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `long_corrida` — Longitud de Avance de la Corrida (m)

- **Columna en BD:** `dbo.ValidacionRMR.LongitudCorrida` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Calculado `Hasta - Desde`
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `long_corrida.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:37, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `long_corrida.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato en BD | models.py:197 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `long_corrida.LIM.1` | Positividad obligatoria de longitud de corrida (> 0 m) | Revisión Excel (Backend) | Siempre que longitud esté informada | `ALERTA` · Registra longitud no positiva | rmr_rules.py:137-138 | RMR-LIM-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `long_corrida.CRU.1` | Coincidencia geométrica con `Hasta - Desde` dentro de tolerancia de 0.1m | Revisión Excel (Backend) | Siempre que existan cotas de/a y long_corrida | `ALERTA` · Registra inconsistencia geométrica | rmr_rules.py:139-141 | RMR-CRU-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia amplia de 0.1m al comparar `long_corrida` contra `a - de` (`R403`), admitiendo pequeñas discrepancias de digitación.
- Comentario: 

**Por verificar:**
- Si la longitud de corrida debe ser calculada rígidamente como `a - de` sin permitir discrepancias manuales.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 4.2 Métricas de Recuperación y Fracturación

#### `rec_m` — Longitud de Testigo Recuperada (m)

- **Columna en BD:** `dbo.ValidacionRMR.Recuperacion` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rec_m.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0m es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:37, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rec_m.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión métrica en BD | models.py:198 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rec_m.CRU.1` | Coincidencia biunívoca con recuperación registrada en LGG | Revisión Excel (Backend) | Siempre que existan valores de recuperación | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:153-154 | RMR-CRU-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rec_m.CAL.1` | Consistencia matemática con porcentaje `rec_pct = (rec_m / long_corrida) * 100` | Revisión Excel (Backend) | Evaluada en porcentaje de recuperación | decisión en `rec_pct.CAL.1` | rmr_rules.py:272-276 | RMR-CAL-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia de 0.001m entre RMR y LGG (`abs(rec_m - l_rec) > 0.001`).
- Comentario: 

**Por verificar:**
- Casos donde la recuperación fue modificada en gabinete en RMR sin sincronizar de vuelta a LGG.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rec_pct` — Porcentaje de Recuperación de Testigo (%)

- **Columna en BD:** `dbo.ValidacionRMR.RecuperacionPorc` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Calculado
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rec_pct.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0% es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:38, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rec_pct.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión porcentual en BD | models.py:199 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rec_pct.CAL.1` | Consistencia con fórmula matemática `round((rec_m / long_corrida) * 100)` | Revisión Excel (Backend) | Siempre que rec_m y long_corrida > 0 | `ALERTA` · Registra discrepancia de fórmula (> 1%) | rmr_rules.py:272-276 | RMR-CAL-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend tolera una diferencia de hasta 1.0% entre el porcentaje digitado y el calculado (`abs(rec_pct - exp_rec_pct) > 1.0`).
- Comentario: 

**Por verificar:**
- Redondeo: la fórmula de backend aplica `round()` a enteros, permitiendo diferencias con redondeos a dos decimales.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rqd_m` — Longitud de Fragmentos >10 cm / RQD (m)

- **Columna en BD:** `dbo.ValidacionRMR.RQD` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rqd_m.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0m es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:38, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Metraje de RQD en BD | models.py:200 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.CRU.1` | Coincidencia biunívoca con RQD (m) registrado en LGG | Revisión Excel (Backend) | Siempre que existan valores de RQD | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:159-160 | RMR-CRU-007 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.CAL.1` | Consistencia matemática con porcentaje `rqd_pct = (rqd_m / long_corrida) * 100` | Revisión Excel (Backend) | Evaluada en porcentaje RQD | decisión en `rqd_pct.CAL.1` | rmr_rules.py:279-283 | RMR-CAL-002 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Discrepancias detectadas con tolerancia estricta de 0.001 m.
- Comentario: 

**Por verificar:**
- Consistencia entre `rqd_m` y `rec_m` (`rqd_m <= rec_m`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rqd_pct` — Porcentaje RQD (%)

- **Columna en BD:** `dbo.ValidacionRMR.RQDPorc` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Calculado
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rqd_pct.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0% es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:38, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_pct.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Porcentaje RQD en BD | models.py:201 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_pct.CAL.1` | Consistencia con fórmula matemática `round((rqd_m / long_corrida) * 100)` | Revisión Excel (Backend) | Siempre que rqd_m y long_corrida > 0 | `ALERTA` · Registra discrepancia de fórmula (> 1%) | rmr_rules.py:279-283 | RMR-CAL-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia de discrepancia de 1.0% en fórmula de RQD%.
- Comentario: 

**Por verificar:**
- Mapeo directo del valor de `rqd_pct` al sub-rating de RQD en Bieniawski (3 a 20 puntos).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `lrf_m` — Longitud de Tramo Fracturado (LRF en m)

- **Columna en BD:** `dbo.ValidacionRMR.LongitudTramoFracturado` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lrf_m.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0m es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:39, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Metraje de tramo fracturado | models.py:202 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.CRU.1` | Coincidencia biunívoca con LRF registrado en LGG | Revisión Excel (Backend) | Siempre que existan valores de LRF | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:165-166 | RMR-CRU-008 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia de 0.001 m al contrastar contra LGG.
- Comentario: 

**Por verificar:**
- Si la presencia de LRF > 0 debe correlacionarse obligatoriamente con FRF > 0.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `frf` — Frecuencia de Fragmentación (FRF / Zonas Trituradas)

- **Columna en BD:** `dbo.ValidacionRMR.FRF` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frf.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0 es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:39, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena conteo/frecuencia FRF | models.py:203 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.CRU.1` | Coincidencia biunívoca con FRF registrado en LGG | Revisión Excel (Backend) | Siempre que existan valores de FRF | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:171-172 | RMR-CRU-009 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.CAL.1` | Componente del balance de fracturas totales: `total_frac = frf + frac_nat` | Revisión Excel (Backend) | Evaluada en total de fracturas | decisión en `total_frac.CAL.1` | rmr_rules.py:291-296 | RMR-CAL-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En LGG el FRF se calcula a partir de LRF y diámetro del taladro; en RMR se audita que el valor coincida exactamente.
- Comentario: 

**Por verificar:**
- Si el FRF en RMR admite valores flotantes o solo enteros.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `frac_nat` — Conteo de Fracturas Naturales

- **Columna en BD:** `dbo.ValidacionRMR.FracturasNaturales` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_nat.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0 es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:40, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Conteo entero de fracturas | models.py:204 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.CRU.1` | Coincidencia exacta con conteo de fracturas naturales en LGG | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:177-178 | RMR-CRU-010 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.CAL.1` | Componente del balance de fracturas totales: `total_frac = frf + frac_nat` | Revisión Excel (Backend) | Evaluada en total de fracturas | decisión en `total_frac.CAL.1` | rmr_rules.py:291-296 | RMR-CAL-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Comparación exacta de enteros: si `frac_nat` difiere por 1 unidad entre RMR y LGG, se emite `R408`.
- Comentario: 

**Por verificar:**
- Casos donde fracturas de perforación fueron reclasificadas a naturales durante la auditoría RMR.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `total_frac` — Total de Fracturas de la Corrida (`FRF + FracNat`)

- **Columna en BD:** `dbo.ValidacionRMR.TotalFracturas` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Calculado `frf + frac_nat`
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `total_frac.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0 es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:40, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `total_frac.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Conteo total en BD | models.py:205 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `total_frac.LIM.1` | No negatividad de total de fracturas (>= 0) | Revisión Excel (Backend) | Siempre (si total_frac < 0) | `ALERTA` · Registra conteo negativo | rmr_rules.py:286-290 | RMR-LIM-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `total_frac.CAL.1` | Consistencia con ecuación de balance `total_frac == frf + frac_nat` | Revisión Excel (Backend) | Siempre que frf y frac_nat >= 0 | `ALERTA` · Registra descuadre en suma de fracturas | rmr_rules.py:291-296 | RMR-CAL-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Mecanismo de supresión de cascada: si `frf` o `frac_nat` son negativos o están incompletos, el backend suprime la alerta de negatividad de `total_frac` (`rmr_rules.py:288`).
- Comentario: 

**Por verificar:**
- Tratamiento de redondeo en caso de que `frf` contenga decimales.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `ff_1m` — Frecuencia de Fracturas por Metro (FF/1m)

- **Columna en BD:** `dbo.ValidacionRMR.FF_1m` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Calculado `total_frac / long_corrida`
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ff_1m.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0 es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:41, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `ff_1m.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Frecuencia lineal en BD | models.py:206 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `ff_1m.LIM.1` | No negatividad de frecuencia lineal (>= 0) | Revisión Excel (Backend) | Siempre (si ff_1m < 0) | `ALERTA` · Registra frecuencia negativa | rmr_rules.py:299-303 | RMR-LIM-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `ff_1m.CAL.1` | Consistencia con fórmula `round(total_frac / long_corrida)` dentro de tol 1.0 | Revisión Excel (Backend) | Siempre que total_frac > 0 y long_corrida > 0 | `ALERTA` · Registra discrepancia de fórmula | rmr_rules.py:306-308 | RMR-CAL-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia de discrepancia de 1.0 fractura/metro en backend.
- Comentario: 

**Por verificar:**
- Si en tramos sin fracturas (`total_frac == 0`), `ff_1m` debe ser exactamente 0.0.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `espaciamiento_mm` — Espaciamiento Medio de Discontinuidades (mm)

- **Columna en BD:** `dbo.ValidacionRMR.Espaciamiento` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Calculado
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `espaciamiento_mm.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:41, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espaciamiento_mm.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Espaciamiento físico en mm | models.py:207 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espaciamiento_mm.LIM.1` | No negatividad de espaciamiento (>= 0 mm) | Revisión Excel (Backend) | Siempre (si espaciamiento < 0) | `ALERTA` · Registra espaciamiento negativo | rmr_rules.py:311-315 | RMR-LIM-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espaciamiento_mm.CAL.1` | Consistencia con fórmula de espaciamiento teórico dentro de tol 2.0 mm | Revisión Excel (Backend) | Siempre que total_frac >= 0 y long_corrida > 0 | `ALERTA` · Registra discrepancia de fórmula | rmr_rules.py:316-320 | RMR-CAL-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Fórmula de espaciamiento teórico: si `round(total_frac) == 0`, espaciamiento = `round(long_corrida * 1000)`; si no, `round(long_corrida * 1000 / total_frac)`. Tolerancia: 2.0 mm.
- Comentario: 

**Por verificar:**
- Límite máximo de espaciamiento en corridas homogéneas sin fracturas (tope teórico de 2000 mm o 3000 mm).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 4.3 Propiedades Físicas de la Roca y Discontinuidades

#### `lito1` — Litología Principal en RMR

- **Columna en BD:** `dbo.ValidacionRMR.Litologia1ID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito1.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:37, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.TIP.1` | Tipo y tamaño en BD: entero FK `Litologia1ID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Litologias | models.py:192 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.CRU.1` | Combinación litológica (lito1, lito2, lito3) coincide exactamente con LGG | Revisión Excel (Backend) | Siempre que existan litologías declaradas | `ALERTA` · Registra discrepancia litológica | rmr_rules.py:146-148 | RMR-CRU-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend valida la tripleta `(r_l1, r_l2, r_l3) == (l_l1, l_l2, l_l3)` de forma estricta.
- Comentario: 

**Por verificar:**
- Si se admite orden alterno en litologías secundarias (ej. Lito1/Lito3 vs Lito1/Lito2).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `lito2` — Litología Secundaria en RMR

- **Columna en BD:** `dbo.ValidacionRMR.Litologia2ID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito2.OBL.1` | Campo opcional en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre | Informativo · Opcional | rmr_rules.py:144 | RMR-CRU-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.TIP.1` | Tipo y tamaño en BD: entero FK `Litologia2ID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Litologias | models.py:193 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.CRU.1` | Cruce litológico conjunto evaluado en lito1 | Revisión Excel (Backend) | Evaluada en combinación litológica | decisión en `lito1.CRU.1` | rmr_rules.py:146-148 | RMR-CRU-005 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Mapeo de centinela `-1` o cadena vacía si no existe segunda litología.
- Comentario: 

**Por verificar:**
- Normalización de códigos nulos entre RMR y LGG.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `lito3` — Litología Terciaria en RMR

- **Columna en BD:** `dbo.ValidacionRMR.Litologia3ID` · **Tipo:** Entero FK `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito3.OBL.1` | Campo opcional en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre | Informativo · Opcional | rmr_rules.py:144 | RMR-CRU-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.TIP.1` | Tipo y tamaño en BD: entero FK `Litologia3ID` | Base de Datos (SQL Server) | Siempre | Estructural · Llave foránea hacia Litologias | models.py:194 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.CRU.1` | Cruce litológico conjunto evaluado en lito1 | Revisión Excel (Backend) | Evaluada en combinación litológica | decisión en `lito1.CRU.1` | rmr_rules.py:146-148 | RMR-CRU-005 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna de uso excepcional.
- Comentario: 

**Por verificar:**
- Frecuencia de uso real de la tercera litología en proyectos corporativos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `resistencia` — Grado de Resistencia de la Roca Matriz (ISRM R0-R6)

- **Columna en BD:** `dbo.ValidacionRMR.Resistencia` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `resistencia.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:41, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Código de resistencia ISRM | models.py:208 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.CRU.1` | Coincidencia exacta con grado de resistencia registrado en LGG | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:183-184 | RMR-CRU-011 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.CAL.1` | Determina sub-rating de resistencia en RMR'76 (0 a 15 pts) y RMR'89 (0 a 15 pts) | Revisión Excel (Backend) | Evaluada en sub-ratings Bieniawski | decisión en `r76_resistencia.CAL.1` | formulaEngine.ts:1-5 | RMR-TRN-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Comparación de texto insensible a mayúsculas/minúsculas pero sensible a espacios en blanco (`res != l_res`).
- Comentario: 

**Por verificar:**
- Mapeo de resistencias intermedias (ej. 'R2-R3') si existieran en plantillas heredadas.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `tipo_estructura` — Tipo de Estructura Geológica Principal

- **Columna en BD:** `dbo.ValidacionRMR.TipoEstructura` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_estructura.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:42, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_estructura.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Almacena tipo estructural | models.py:209 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_estructura.CRU.1` | Coincidencia con tipo de estructura principal registrado en LGG (`tipo_est1`) | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:189-190 | RMR-CRU-012 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_estructura.EXC.1` | Condición 'SE' (Sin Estructura) exime de obligatoriedad a relleno, abertura y espesor | Revisión Excel (Backend) | Solo si tipo_estructura == 'SE' | Exención de regla · Permite vacíos en relleno/abertura | rmr_rules.py:56-60 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Cuando `tipo_estructura == 'SE'`, el motor backend exime automáticamente de validación de obligatoriedad a los campos de relleno, abertura y espesor.
- Comentario: 

**Por verificar:**
- Si la estructura 'SE' debe forzar automáticamente abertura=0 y espesor=0 en la base de datos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `abertura_mm` — Abertura de la Discontinuidad (mm)

- **Columna en BD:** `dbo.ValidacionRMR.Abertura` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `abertura_mm.OBL.1` | Campo obligatorio en RMR (eximido si tipo_estructura == 'SE') | Revisión Excel (Backend) | Siempre (salvo que tipo_estructura == 'SE') | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:42, 59-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura_mm.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión milimétrica en BD | models.py:210 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura_mm.CRU.1` | Coincidencia con abertura registrada en LGG dentro de tolerancia 0.001mm | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:195-196 | RMR-CRU-013 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura_mm.CAL.1` | Determina sub-rating de abertura en condición de juntas RMR'76 y RMR'89 | Revisión Excel (Backend) | Evaluada en sub-ratings Bieniawski | decisión en `r76_juntas.CAL.1` | formulaEngine.ts:57-73 | RMR-TRN-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia estricta de 0.001 mm en cotejo biunívoco con LGG.
- Comentario: 

**Por verificar:**
- Rangos de abertura en escala Bieniawski (<0.1 mm, 0.1-1 mm, 1-5 mm, >5 mm).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rugosidad` — Rugosidad de la Junta

- **Columna en BD:** `dbo.ValidacionRMR.Rugosidad` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rugosidad.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:43, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Código de rugosidad en BD | models.py:211 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.CRU.1` | Coincidencia exacta con rugosidad registrada en LGG | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:201-202 | RMR-CRU-014 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.CAL.1` | Determina sub-rating de rugosidad en RMR'76 (0-6 pts) y RMR'89 (0-6 pts) | Revisión Excel (Backend) | Evaluada en sub-ratings Bieniawski | decisión en `r76_juntas.CAL.1` | formulaEngine.ts:14-21 | RMR-TRN-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En LGG la rugosidad puede registrarse como código numérico (1-9) o descriptor; el cotejo exige igualdad exacta de string.
- Comentario: 

**Por verificar:**
- Estandarización de representaciones de rugosidad entre texto y número.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `relleno` — Tipo Mineralógico de Relleno en RMR

- **Columna en BD:** `dbo.ValidacionRMR.Relleno` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `relleno.OBL.1` | Campo obligatorio en RMR (eximido si tipo_estructura == 'SE') | Revisión Excel (Backend) | Siempre (salvo que tipo_estructura == 'SE') | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:43, 59-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Mineral de relleno en BD | models.py:212 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno.CRU.1` | Coincidencia insensible a mayúsculas con relleno1 de LGG | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:207-208 | RMR-CRU-015 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno.CAL.1` | Determina la clasificación canónica de relleno (Sin Relleno, Blando, Duro) | Revisión Excel (Backend) | Evaluada en clasificación de relleno | decisión en `clasificacion_relleno.CAL.1` | rmr_rules.py:323-328 | RMR-CAL-006 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Cotejo en minúsculas: `rel.lower() == l_rel.lower()`. Normaliza diferencias de mayúsculas.
- Comentario: 

**Por verificar:**
- Mapeo de códigos no mineralógicos como 'CWF' o 'LIM' en el cruce.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `clasificacion_relleno` — Clasificación Geomecánica de Relleno (Blando / Duro / Sin Relleno)

- **Columna en BD:** `dbo.ValidacionRMR.ClasificacionRelleno` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Calculado
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `clasificacion_relleno.OBL.1` | Campo obligatorio en RMR (eximido si tipo_estructura == 'SE') | Revisión Excel (Backend) | Siempre (salvo que tipo_estructura == 'SE') | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:43, 59-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `clasificacion_relleno.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Clase geomecánica de relleno | models.py:213 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `clasificacion_relleno.CAL.1` | Consistencia con tabla canónica de dureza mineral (CANONICAL_FILLING_CLASS) | Revisión Excel (Backend) | Siempre que relleno esté informado | `ALERTA` · Registra clase de relleno incorrecta | rmr_rules.py:326-328 | RMR-CAL-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Clasificación robusta: minerales duros (`FBX`, `QZ`, `SIO`, `SU`, `OX`, `ep`) se clasifican como Clase 2 (Duro); otros minerales no limpios como Clase 1 (Blando); vacío o cwf como Clase 3 (Sin relleno).
- Comentario: 

**Por verificar:**
- Incorporación de umbral de espesor (<5 mm vs >5 mm) en la denominación textual de la clase.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `espesor_relleno` — Espesor del Relleno en RMR (mm)

- **Columna en BD:** `dbo.ValidacionRMR.EspesorRelleno` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `espesor_relleno.OBL.1` | Campo obligatorio en RMR (eximido si tipo_estructura == 'SE') | Revisión Excel (Backend) | Siempre (salvo que tipo_estructura == 'SE') | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:44, 59-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor_relleno.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Espesor en mm | models.py:216 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor_relleno.CRU.1` | Coincidencia exacta con espesor registrado en LGG dentro de 0.001mm | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:213-214 | RMR-CRU-016 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia de 0.001 mm en cotejo con LGG.
- Comentario: 

**Por verificar:**
- Diferenciación entre relleno de 0 mm (sellado) y sin dato (-1).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `intemperismo` — Grado de Alteración / Meteorización de Paredes (W1-W5)

- **Columna en BD:** `dbo.ValidacionRMR.Intemperismo` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `intemperismo.OBL.1` | Campo obligatorio en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:44, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Código de alteración en BD | models.py:214 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.CRU.1` | Coincidencia insensible a mayúsculas con intemperismo de LGG | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:219-220 | RMR-CRU-017 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.CAL.1` | Determina sub-rating de intemperismo en condición de juntas (0 a 6 pts) | Revisión Excel (Backend) | Evaluada en sub-ratings Bieniawski | decisión en `r76_juntas.CAL.1` | formulaEngine.ts:6-13 | RMR-TRN-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Cotejo en mayúsculas `weather.upper() == l_weather.upper()`.
- Comentario: 

**Por verificar:**
- Mapeo de códigos de alteración alfanuméricos contra grados cuantitativos Bieniawski.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `jrc10` — Coeficiente de Rugosidad Barton (JRC10)

- **Columna en BD:** `dbo.ValidacionRMR.JRC10` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `jrc10.OBL.1` | Campo obligatorio en hoja de auditoría RMR; 0 es válido | Revisión Excel (Backend) | Siempre (en toda corrida RMR) | `VACIO` · Registra anomalía en auditoría | rmr_rules.py:44, 62-68 | RMR-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Precisión física de JRC | models.py:215 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.CRU.1` | Coincidencia exacta con JRC10 registrado en LGG | Revisión Excel (Backend) | Siempre que existan valores informados | `ALERTA` · Registra discrepancia con LGG | rmr_rules.py:225-226 | RMR-CRU-018 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Nota técnica en `formulaEngine.ts:117`: El parámetro JRC10 no se utiliza directamente en el cálculo matemático del RMR de Bieniawski (se preserva como auditoría de coincidencia con LGG).
- Comentario: 

**Por verificar:**
- Si JRC10 debe mantenerse en la hoja de auditoría RMR o eliminarse por no ser componente del índice Bieniawski.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 4.4 Condición Hidrogeológica

#### `presencia_agua` — Condición Hidrogeológica de la Corrida

- **Columna en BD:** `dbo.ValidacionRMR.PresenciaAgua` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Ingresado en Excel / Mapeado de LGG
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `presencia_agua.OBL.1` | Campo opcional en hoja de auditoría RMR | Revisión Excel (Backend) | Siempre | Informativo · Opcional | rmr_rules.py:262 | RMR-AGU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `presencia_agua.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Código de agua en BD | models.py:217 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `presencia_agua.DOM.1` | Validación de código de agua según norma ISRM (CDC, DPH, WTM, DGE, FGF) | Revisión Excel (Backend) | Siempre que presencia_agua no esté vacía | `ALERTA` · Registra código de agua inválido | rmr_rules.py:333-335 | RMR-AGU-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `presencia_agua.CRU.1` | Consistencia de presencia de agua con modelo hidrogeológico según profundidad | Revisión Excel (Backend) | Siempre que cota 'a' y presencia_agua estén informadas | `ALERTA` · Discrepancia con modelo hidrogeológico | rmr_rules.py:336-338 | RMR-AGU-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Modelo hidrogeológico en backend: si cota `a < 92.0m`, espera 'CDC' (Completamente Seco); si `a < 97.0m`, espera 'DPH' (Húmedo); si `a >= 97.0m`, espera 'WTM' (Nivel Freático / Flujo).
- Comentario: 

**Por verificar:**
- Calibración de la cota de nivel freático por taladro o por campaña.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 4.5 Sub-Ratings y Clasificación Bieniawski RMR'76

#### `r76_resistencia` — Sub-Rating RMR'76: Resistencia Matriz (0 a 15 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR76_Resistencia` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r76_resistencia.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación parcial en BD | models.py:218 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_resistencia.CAL.1` | Puntuación según resistencia ISRM (R0:0, R1:1, R2:2, R3:4, R4:7, R5:12, R6:15) | Grilla UI (Capa C / Implícita) | Al calcular RMR en fila | Estructural · Sub-rating calculado | formulaEngine.ts:1-5 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_resistencia.CRU.1` | Componente de la suma global RMR'76 | Revisión Excel (Backend) | Evaluada en suma de RMR'76 | decisión en `rmr76.CAL.1` | rmr_rules.py:394, 399 | RMR-CAL-012 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Puntuaciones normalizadas en `STRENGTH_RATINGS`.
- Comentario: 

**Por verificar:**
- Correspondencia con valores de ensayo de carga puntual PLT cuando estén disponibles.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `r76_rqd` — Sub-Rating RMR'76: Calidad RQD (3 a 20 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR76_RQD` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r76_rqd.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación parcial en BD | models.py:219 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_rqd.CAL.1` | Puntuación según porcentaje RQD (<25%:3, 25-50%:8, 50-75%:13, 75-90%:17, >90%:20) | Grilla UI (Capa C / Implícita) | Al calcular RMR en fila | Estructural · Sub-rating calculado | formulaEngine.ts:33-38 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_rqd.CRU.1` | Componente de la suma global RMR'76 | Revisión Excel (Backend) | Evaluada en suma de RMR'76 | decisión en `rmr76.CAL.1` | rmr_rules.py:395, 399 | RMR-CAL-012 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Escala idéntica entre RMR'76 y RMR'89.
- Comentario: 

**Por verificar:**
- Valores en fronteras de intervalos (ej. exactamente 25%, 50%, 75%, 90%).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `r76_espaciamiento` — Sub-Rating RMR'76: Espaciamiento de Discontinuidades (5 a 30 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR76_Espaciamiento` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r76_espaciamiento.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación parcial en BD | models.py:220 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_espaciamiento.CAL.1` | Puntuación según espaciamiento en mm (<60:5, 60-200:10, 200-600:15, 600-2000:25, >2000:30) | Grilla UI (Capa C / Implícita) | Al calcular RMR en fila | Estructural · Sub-rating calculado | formulaEngine.ts:40-44 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_espaciamiento.CRU.1` | Componente de la suma global RMR'76 | Revisión Excel (Backend) | Evaluada en suma de RMR'76 | decisión en `rmr76.CAL.1` | rmr_rules.py:396, 399 | RMR-CAL-012 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En RMR'76 el puntaje máximo por espaciamiento es 30 puntos; en RMR'89 el máximo es 20 puntos.
- Comentario: 

**Por verificar:**
- Consistencia entre el espaciamiento calculado y el sub-rating asignado.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `r76_juntas` — Sub-Rating RMR'76: Condición de Juntas (0 a 25 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR76_CondicionJuntas` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel (Suma de Persistencia + Abertura + Rugosidad + Relleno + Alteración)
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r76_juntas.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación de juntas en BD | models.py:226 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_juntas.LIM.1` | Rango admisible de Condición de Juntas en RMR'76 [0, 25] | Revisión Excel (Backend) | Siempre que r76_juntas esté informado | `ALERTA` · Registra puntaje fuera de rango | rmr_rules.py:352-354 | RMR-CAL-007 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_juntas.CAL.1` | Descuadre en Condición de Juntas: valor en Excel vs suma de 5 sub-parámetros | Revisión Excel (Backend) | Siempre que existan sub-parámetros informados | `ALERTA` · Registra descuadre en suma de juntas | rmr_rules.py:356-364 | RMR-CAL-008 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_juntas.CRU.1` | Componente de la suma global RMR'76 | Revisión Excel (Backend) | Evaluada en suma de RMR'76 | decisión en `rmr76.CAL.1` | rmr_rules.py:397, 399 | RMR-CAL-012 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Si la celda de juntas está vacía pero sus 5 sub-parámetros están informados, el backend emite `R_RMR76_JUNTAS_MISMATCH` reportando omisión de cálculo (`rmr_rules.py:363`).
- Comentario: 

**Por verificar:**
- Ponderación máxima de condición de juntas en RMR'76 (25 pts) vs RMR'89 (30 pts).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `r76_agua` — Sub-Rating RMR'76: Presencia de Agua Subterránea (0 a 10 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR76_PresenciaAgua` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r76_agua.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación de agua en BD | models.py:227 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_agua.CAL.1` | Puntuación según condición de agua (CDC:10, DPH:7, WTM:4, DGE:2, FGF:0) | Grilla UI (Capa C / Implícita) | Al calcular RMR en fila | Estructural · Sub-rating calculado | formulaEngine.ts:95-104 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r76_agua.CRU.1` | Componente de la suma global RMR'76 | Revisión Excel (Backend) | Evaluada en suma de RMR'76 | decisión en `rmr76.CAL.1` | rmr_rules.py:398, 399 | RMR-CAL-012 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En RMR'76 el máximo puntaje de agua es 10 pts; en RMR'89 el máximo es 15 pts.
- Comentario: 

**Por verificar:**
- Mapeo de observaciones de agua del perforista a sub-ratings geomecánicos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rmr76` — Puntuación Global Bieniawski RMR'76 (0 a 100)

- **Columna en BD:** `dbo.ValidacionRMR.RMR76_Total` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado en UI / Auditado en Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rmr76.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación total RMR'76 en BD | models.py:228 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr76.LIM.1` | Rango admisible de puntuación global RMR'76 [0, 100] | Revisión Excel (Backend) | Siempre que rmr76 esté informado en Excel | `ALERTA` · Registra puntaje fuera de rango | rmr_rules.py:402-404 | RMR-CAL-011 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr76.CAL.1` | Descuadre en RMR'76: valor en Excel vs suma de 5 sub-ratings registrados | Revisión Excel (Backend) | Siempre que rmr76 esté informado en Excel | `ALERTA` · Registra descuadre aritmético (> 0.5) | rmr_rules.py:405-407 | RMR-CAL-012 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr76.TRN.1` | Cálculo reactivo y clasificación cualitativa de clase de roca en frontend | Grilla UI (Capa C / Implícita) | Al ingresar o recalcular parámetros en fila | Estructural · Cálculo automático reactivo | formulaEngine.ts:106-112, 172 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Clasificación cualitativa: Muy Buena (81-100), Buena (61-80), Regular (41-60), Mala (21-40), Muy Mala (<21).
- Comentario: 

**Por verificar:**
- Ajuste por orientación de discontinuidades respecto al eje de excavación (no aplicable a sondajes verticales pero relevante en túneles).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 4.6 Sub-Ratings y Clasificación Bieniawski RMR'89

#### `r89_resistencia` — Sub-Rating RMR'89: Resistencia Matriz (0 a 15 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR89_Resistencia` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r89_resistencia.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación parcial en BD | models.py:230 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_resistencia.CAL.1` | Puntuación idéntica a RMR'76 según escala ISRM | Grilla UI (Capa C / Implícita) | Al calcular RMR en fila | Estructural · Sub-rating calculado | formulaEngine.ts:1-5 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_resistencia.CRU.1` | Componente de la suma global RMR'89 | Revisión Excel (Backend) | Evaluada en suma de RMR'89 | decisión en `rmr89.CAL.1` | rmr_rules.py:411, 416 | RMR-CAL-014 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Misma ponderación que en 1976.
- Comentario: 

**Por verificar:**
- Puntaje asignado a roca R0 (0 puntos).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `r89_rqd` — Sub-Rating RMR'89: Calidad RQD (3 a 20 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR89_RQD` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r89_rqd.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación parcial en BD | models.py:231 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_rqd.CAL.1` | Puntuación idéntica a RMR'76 según porcentaje RQD | Grilla UI (Capa C / Implícita) | Al calcular RMR en fila | Estructural · Sub-rating calculado | formulaEngine.ts:33-38 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_rqd.CRU.1` | Componente de la suma global RMR'89 | Revisión Excel (Backend) | Evaluada en suma de RMR'89 | decisión en `rmr89.CAL.1` | rmr_rules.py:412, 416 | RMR-CAL-014 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Misma escala de 3 a 20 puntos.
- Comentario: 

**Por verificar:**
- Comportamiento con RQD = 0 (3 puntos mínimos en Bieniawski).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `r89_espaciamiento` — Sub-Rating RMR'89: Espaciamiento de Discontinuidades (5 a 20 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR89_Espaciamiento` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r89_espaciamiento.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación parcial en BD | models.py:232 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_espaciamiento.CAL.1` | Puntuación según espaciamiento en mm (<60:5, 60-200:8, 200-600:10, 600-2000:15, >2000:20) | Grilla UI (Capa C / Implícita) | Al calcular RMR en fila | Estructural · Sub-rating calculado | formulaEngine.ts:46-55 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_espaciamiento.CRU.1` | Componente de la suma global RMR'89 | Revisión Excel (Backend) | Evaluada en suma de RMR'89 | decisión en `rmr89.CAL.1` | rmr_rules.py:413, 416 | RMR-CAL-014 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En RMR'89 el tope es 20 puntos (en RMR'76 era 30 puntos). La redistribución asignó 5 puntos adicionales a condición de juntas y 5 a agua.
- Comentario: 

**Por verificar:**
- Diferencias en clasificación final atribuibles al cambio de ponderación de espaciamiento.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `r89_juntas` — Sub-Rating RMR'89: Condición de Juntas (0 a 30 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR89_CondicionJuntas` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel (Suma de Persistencia + Abertura + Rugosidad + Relleno + Alteración)
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r89_juntas.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación de juntas en BD | models.py:238 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_juntas.LIM.1` | Rango admisible de Condición de Juntas en RMR'89 [0, 30] | Revisión Excel (Backend) | Siempre que r89_juntas esté informado | `ALERTA` · Registra puntaje fuera de rango | rmr_rules.py:378-380 | RMR-CAL-009 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_juntas.CAL.1` | Descuadre en Condición de Juntas: valor en Excel vs suma de 5 sub-parámetros | Revisión Excel (Backend) | Siempre que existan sub-parámetros informados | `ALERTA` · Registra descuadre en suma de juntas | rmr_rules.py:382-390 | RMR-CAL-010 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_juntas.CRU.1` | Componente de la suma global RMR'89 | Revisión Excel (Backend) | Evaluada en suma de RMR'89 | decisión en `rmr89.CAL.1` | rmr_rules.py:414, 416 | RMR-CAL-014 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En RMR'89 la condición de juntas suma hasta 30 puntos; incluye escalas más detalladas de abertura y relleno.
- Comentario: 

**Por verificar:**
- Asignación de persistencia de junta en testigos de sondaje (donde la longitud visible está acotada al diámetro del testigo).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `r89_agua` — Sub-Rating RMR'89: Presencia de Agua Subterránea (0 a 15 pts)

- **Columna en BD:** `dbo.ValidacionRMR.RMR89_PresenciaAgua` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `r89_agua.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación de agua en BD | models.py:239 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_agua.CAL.1` | Puntuación según condición de agua (CDC:15, DPH:10, WTM:7, DGE:4, FGF:0) | Grilla UI (Capa C / Implícita) | Al calcular RMR en fila | Estructural · Sub-rating calculado | formulaEngine.ts:95-104 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `r89_agua.CRU.1` | Componente de la suma global RMR'89 | Revisión Excel (Backend) | Evaluada en suma de RMR'89 | decisión en `rmr89.CAL.1` | rmr_rules.py:415, 416 | RMR-CAL-014 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En RMR'89 el máximo puntaje de agua es 15 puntos (roca completamente seca = 15).
- Comentario: 

**Por verificar:**
- Consistencia entre el régimen hidrogeológico observado y el sub-rating de 15 puntos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rmr89` — Puntuación Global Bieniawski RMR'89 (0 a 100)

- **Columna en BD:** `dbo.ValidacionRMR.RMR89_Total` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí (`NULL`) · **Origen del valor:** Calculado en UI / Auditado en Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rmr89.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre | Estructural · Puntuación total RMR'89 en BD | models.py:240 | GEN-BD-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr89.LIM.1` | Rango admisible de puntuación global RMR'89 [0, 100] | Revisión Excel (Backend) | Siempre que rmr89 esté informado en Excel | `ALERTA` · Registra puntaje fuera de rango | rmr_rules.py:419-421 | RMR-CAL-013 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr89.CAL.1` | Descuadre en RMR'89: valor en Excel vs suma de 5 sub-ratings registrados | Revisión Excel (Backend) | Siempre que rmr89 esté informado en Excel | `ALERTA` · Registra descuadre aritmético (> 0.5) | rmr_rules.py:422-424 | RMR-CAL-014 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr89.TRN.1` | Cálculo reactivo y clasificación cualitativa de clase de roca en frontend | Grilla UI (Capa C / Implícita) | Al ingresar o recalcular parámetros en fila | Estructural · Cálculo automático reactivo | formulaEngine.ts:106-112, 185 | RMR-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Clasificación cualitativa estándar: Clase I Muy Buena (81-100), Clase II Buena (61-80), Clase III Regular (41-60), Clase IV Mala (21-40), Clase V Muy Mala (<21).
- Comentario: 

**Por verificar:**
- Diferencias sistemáticas entre RMR'76 y RMR'89 en el macizo rocoso del yacimiento.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

## APÉNDICE A: FICHAS TÉCNICAS ATÓMICAS (DETALLE DE IMPLEMENTACIÓN)

> Este apéndice documenta el 100% de las reglas atómicas aplicables a la Validación RMR, detallando su manifestación exacta en cada capa del sistema, tests unitarios asociados y decisiones técnicas acopladas.

---

### Ficha GEN-BD-004: Restricciones de integridad física en Base de Datos para dbo.ValidacionRMR

**Regla atómica:** Restricciones de integridad de base de datos en `dbo.ValidacionRMR`: Clave primaria subrogada autoincremental `ValidacionRMRID`, claves foráneas obligatorias (`SondajeID`, `CampañaID`), campos no nulables (`NumeroCorrida`, `IntervaloDe`, `IntervaloA`, `FechaRegistro`), y 35 columnas nulables para mediciones y ratings calculados.

**Usado en filas de hoja:** `rmr_bd.GEN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Base de Datos SQL | `backend/app/models.py:184-245` (modelo `ValidacionRMR`) | `ValidacionRMRID` PK autoincrement; `SondajeID` NOT NULL FK; `CampañaID` NOT NULL FK; `NumeroCorrida`, `IntervaloDe`, `IntervaloA`, `FechaRegistro` NOT NULL; 35 columnas NULLABLE | `BLOQUEO` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/`: Pruebas de migración de modelos SQLAlchemy.

**Decisiones acopladas:**
- Toda alteración en el tipo de dato físico de `dbo.ValidacionRMR` impacta en los modelos ORM y en la persistencia de corridas validadas.

---

### Ficha RMR-AGU-001: Validación de código de Presencia de Agua según catálogo ISRM

**Regla atómica:** Valida que el código de agua registrado pertenezca exclusivamente al conjunto normativo ISRM: `{"CDC", "DPH", "WTM", "DGE", "FGF"}`.

**Usado en filas de hoja:** `presencia_agua.VAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:333-335` (código `R114`) | `pres_agua not in ("CDC", "DPH", "WTM", "DGE", "FGF")` (omite `-1` y vacíos) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `RmrGrid.tsx` / `formulaEngine.ts:98-102` | Catálogo de selección cerrado en interfaz | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: Prueba que códigos ISRM son procesados según norma.

**Decisiones acopladas:**
- Vinculado a `RMR-AGU-002` (`R310`).

---

### Ficha RMR-AGU-002: Consistencia de Presencia de Agua contra nivel freático teórico de campaña

**Regla atómica:** Verifica que el código de agua registrado sea concordante con la cota de profundidad de corrida `a` respecto al nivel freático canónico (97.0 m): `< 92 m -> CDC` (Completamente Seco), `92 a 97 m -> DPH` (Húmedo), `>= 97 m -> WTM` (Goteando / Flujo de agua).

**Usado en filas de hoja:** `presencia_agua.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:336-339` (código `R310`) | `pres_agua != expected_water` (donde `expected_water = "CDC"` si `a < 92.0` else `"DPH"` si `a < 97.0` else `"WTM"`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:95-104` | `calculateWaterRating(depthM, 97.0)` asigna automáticamente el código teórico y puntajes 76/89 | Informativo | MISMA INTENCIÓN, MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: Fila 2 con `a=50.0m` y `presencia_agua="WTM"` emite anomalía `R310` porque debía ser `"CDC"`.

**Decisiones acopladas:**
- Determina los sub-ratings `r76_agua` y `r89_agua`.

---

### Ficha RMR-CAL-001: Validación de porcentaje de recuperación (Rec %) contra fórmula de corrida

**Regla atómica:** Verifica que el porcentaje de recuperación registrado `rec_pct` coincida con la fórmula matemática `round((rec_m / long_corrida) * 100)` con una tolerancia máxima de 1.0 punto porcentual.

**Usado en filas de hoja:** `rec_pct.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:272-277` (código `R423`) | `abs(rec_pct - round((rec_m / long_corrida) * 100)) > 1.0` (cuando `rec_m`, `long_corrida > 0` y `rec_pct` están presentes) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:141` / `RmrGrid.tsx:48` | `rec_pct = Math.round((rec_m / perf) * 100)` autocálculo reactivo en grilla | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend calcula automáticamente y formatea con %, backend audita concordancia con tolerancia 1%) | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: `test_rmr_formulas_and_filling_normalization` valida corrida conforme con `rec_m=1.5`, `long_corrida=1.5`, `rec_pct=100` sin emitir anomalía.

**Decisiones acopladas:**
- Vinculado a `RMR-CRU-007` (cruce de `rec_m` con LGG). Si se flexibiliza la tolerancia de cálculo, debe mantenerse la coherencia con el motor de fórmulas del frontend (`formulaEngine.ts`).

---

### Ficha RMR-CAL-002: Validación de porcentaje de RQD contra fórmula de corrida

**Regla atómica:** Verifica que el porcentaje de RQD registrado `rqd_pct` coincida con la fórmula matemática `round((rqd_m / long_corrida) * 100)` con una tolerancia máxima de 1.0 punto porcentual.

**Usado en filas de hoja:** `rqd_pct.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:279-284` (código `R422`) | `abs(rqd_pct - round((rqd_m / long_corrida) * 100)) > 1.0` (cuando `rqd_m`, `long_corrida > 0` y `rqd_pct` están presentes) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:142` / `RmrGrid.tsx:50` | `rqd_pct = Math.round((rqd_m / perf) * 100)` autocálculo reactivo en grilla | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend autocalcula, backend audita con tolerancia 1%) | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: `test_rmr_formulas_and_filling_normalization` prueba corrida con `rqd_m=1.2`, `long_corrida=1.5`, `rqd_pct=80` (80.0%) sin emitir R422.

**Decisiones acopladas:**
- Vinculado a `RMR-CRU-008` (cruce de `rqd_m` con LGG). Si se modifica el criterio de redondeo en backend, debe replicarse en `formulaEngine.ts`.

---

### Ficha RMR-CAL-003: Consistencia matemática de Total Fracturas (FRF + FracNat)

**Regla atómica:** Exige que el total de fracturas registrado coincida exactamente con la suma directa de Fracturas por Metro Lineal (`FRF`) y Fracturas Naturales (`frac_nat`), con tolerancia de 0.01.

**Usado en filas de hoja:** `total_frac.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:291-296` (código `R410`) | `abs(total_frac - round(frf + fn)) > 0.01` (para `frf >= 0` y `fn >= 0`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:147` / `RmrGrid.tsx:56` | `const total_frac = frf + frac_nat;` autocálculo en cliente | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA (frontend calcula automáticamente la suma, backend audita coherencia) | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: `test_rmr_formulas_and_filling_normalization` evalúa `frf=4`, `frac_nat=6`, `total_frac=10` (`4 + 6 = 10`), confirmando que no se emite `R410`.

**Decisiones acopladas:**
- Afecta directamente el cálculo derivado de Frecuencia de Fracturas por metro (`RMR-CAL-004`) y Espaciamiento (`RMR-CAL-005`).

---

### Ficha RMR-CAL-004: Consistencia matemática de FF/1m contra ratio corrida

**Regla atómica:** Verifica que la frecuencia de fracturas por metro registrada `ff_1m` coincida con `round(total_frac / long_corrida)` con una tolerancia de 1.0 unidad.

**Usado en filas de hoja:** `ff_1m.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:304-309` (código `R424`) | `abs(ff_1m - round(total_frac / long_corrida)) > 1.0` (cuando `total_frac > 0` y `long_corrida > 0`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:149` | `const ff_1m = perf > 0 ? Math.round(total_frac / perf) : 0;` | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: Evalúa `total_frac=10`, `long_corrida=1.5` -> `round(10/1.5) = 7`, `ff_1m=7` -> no emite `R424`.

**Decisiones acopladas:**
- Depende de la correcta determinación de `RMR-CAL-003` (`total_frac`) y `RMR-CRU-005` (`long_corrida`).

---

### Ficha RMR-CAL-005: Consistencia matemática de Espaciamiento contra fórmula teórica

**Regla atómica:** Verifica que el espaciamiento registrado en milímetros coincida con `round(long_corrida * 1000 / total_frac)` (o `round(long_corrida * 1000)` si `total_frac == 0`), con una tolerancia máxima de 2.0 mm.

**Usado en filas de hoja:** `espaciamiento_mm.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:316-321` (código `R411`) | `abs(espaciamiento - exp_esp) > 2.0` donde `exp_esp = round(long_corrida * 1000)` si `round(total_frac)==0` else `round(long_corrida * 1000 / total_frac)` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:150-151` | `const espaciamiento = (total_frac === 0) ? Math.round(perf * 1000) : Math.round((perf * 1000) / total_frac);` | Informativo | MISMA INTENCIÓN, CONDICIÓN DISTINTA | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: `long_corrida=1.5`, `total_frac=10` -> `round(1500/10) = 150 mm`, `espaciamiento_mm=150` -> no emite `R411`.

**Decisiones acopladas:**
- Afecta la asignación de puntajes RMR'76 (`r76_espaciamiento`) y RMR'89 (`r89_espaciamiento`).

---

### Ficha RMR-CAL-006: Asignación canónica de Clasificación de Relleno según código litológico/mineral

**Regla atómica:** Exige que la clasificación de relleno (`clasificacion_relleno` = 1 Blando, 2 Duro, 3 Sin Relleno) corresponda exactamente a la clase canónica del código registrado en `relleno` según el diccionario maestro ISRM.

**Usado en filas de hoja:** `clasificacion_relleno.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:323-329` (código `R421`) | `clasif_relleno != exp_class` donde `exp_class = CANONICAL_FILLING_CLASS.get(_norm_code(relleno))` (Duros: FBX, SIO, QZ, SU, OX, EP -> 2; Sin relleno: CWF -> 3; Blandos: CA, SAND, CH, CL, etc. -> 1) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:22-28` / `RmrGrid.tsx:20-24` | `getClasificacionRelleno` asigna 3 si `cwf`, 2 si duro (`FBX, QZ, SIO, SU, OX, ep`), 1 si blando | Informativo | MISMA INTENCIÓN, MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:92-124`: Verifica que fila con `relleno="ox"` y `clasif_relleno=1` emite anomalía `R421` (esperado clase 2).

**Decisiones acopladas:**
- Afecta el puntaje de sub-rating de relleno en Condición de Juntas (`r76_relleno` y `r89_relleno`).

---

### Ficha RMR-CAL-007: Rango permitido de puntaje Condición de Juntas en RMR'76 [0 a 30]

**Regla atómica:** Exige que el puntaje consolidado de Condición de Juntas registrado para RMR'76 se ubique estrictamente en el intervalo cerrado de 0 a 30 puntos.

**Usado en filas de hoja:** `r76_juntas.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:352-354` (código `R_RMR76_JUNTAS_RANGE`) | `r76_juntas_val < 0 or r76_juntas_val > 30` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:286-315`: Prueba que valores mayores a 30 emiten anomalía de rango.

**Decisiones acopladas:**
- Vinculado a `RMR-CAL-008` (`R_RMR76_JUNTAS_MISMATCH`).

---

### Ficha RMR-CAL-008: Descuadre en Condición de Juntas RMR'76 contra suma de 5 parámetros

**Regla atómica:** Exige que el puntaje de Condición de Juntas en RMR'76 coincida con la suma de sus 5 sub-parámetros (`Persistencia + Abertura + Rugosidad + Relleno + Intemperismo`) con una tolerancia de 0.5 puntos, o emite alarma si la celda está vacía pero los sub-parámetros suman más de cero.

**Usado en filas de hoja:** `r76_juntas.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:356-365` (código `R_RMR76_JUNTAS_MISMATCH`) | `abs(r76_juntas_val - exp_juntas_76) > 0.5` o (`r76_juntas_val is None` y `exp_juntas_76 > 0`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:153-159` | Autocálculo de la suma en el cliente | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:233-315`: Fila 4 con sub-parámetros sumando 18 pero `r76_juntas=15` emite `R_RMR76_JUNTAS_MISMATCH`.

**Decisiones acopladas:**
- Afecta directamente el cálculo del RMR'76 Total (`RMR-CAL-012`).

---

### Ficha RMR-CAL-009: Rango permitido de puntaje Condición de Juntas en RMR'89 [0 a 30]

**Regla atómica:** Exige que el puntaje consolidado de Condición de Juntas registrado para RMR'89 se ubique estrictamente en el intervalo cerrado de 0 a 30 puntos.

**Usado en filas de hoja:** `r89_juntas.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:378-380` (código `R_RMR89_JUNTAS_RANGE`) | `r89_juntas_val < 0 or r89_juntas_val > 30` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:311-315`: Fila 6 prueba `r89_juntas=35` emitiendo `R_RMR89_JUNTAS_RANGE`.

**Decisiones acopladas:**
- Vinculado a `RMR-CAL-010` (`R_RMR89_JUNTAS_MISMATCH`).

---

### Ficha RMR-CAL-010: Descuadre en Condición de Juntas RMR'89 contra suma de 5 parámetros

**Regla atómica:** Exige que el puntaje de Condición de Juntas en RMR'89 coincida con la suma de sus 5 sub-parámetros (`Persistencia + Abertura + Rugosidad + Relleno + Intemperismo`) con una tolerancia de 0.5 puntos, o emite alarma si la celda está vacía pero los parámetros suman más de cero.

**Usado en filas de hoja:** `r89_juntas.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:382-391` (código `R_RMR89_JUNTAS_MISMATCH`) | `abs(r89_juntas_val - exp_juntas_89) > 0.5` o (`r89_juntas_val is None` y `exp_juntas_89 > 0`) | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:160-166` | Autocálculo de la suma de parámetros en el cliente | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:251-256, 296-299`: Fila 3 con parámetros sumando 20 pero reportando 22 emite `R_RMR89_JUNTAS_MISMATCH`. Fila 5 con celda vacía y suma > 0 emite también `R_RMR89_JUNTAS_MISMATCH`.

**Decisiones acopladas:**
- Afecta el cálculo del RMR'89 Total (`RMR-CAL-014`).

---

### Ficha RMR-CAL-011: Rango permitido de puntaje Total RMR'76 [0 a 100]

**Regla atómica:** Exige que el puntaje consolidado de RMR'76 se encuentre en el rango geomecánico válido de 0 a 100 puntos.

**Usado en filas de hoja:** `rmr76.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:402-404` (código `R_RMR76_RANGE`) | `rmr76_excel < 0 or rmr76_excel > 100` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Cobertura de suites RMR.

**Decisiones acopladas:**
- Vinculado a `RMR-CAL-012` (`R_RMR76_MISMATCH`).

---

### Ficha RMR-CAL-012: Descuadre de puntaje Total RMR'76 contra suma de sus 5 sub-ratings

**Regla atómica:** Exige que el puntaje final de RMR'76 coincida con la suma directa de sus 5 sub-ratings registrados (`Resistencia + RQD + Espaciamiento + Condición de Juntas + Presencia de Agua`), con tolerancia de 0.5 puntos.

**Usado en filas de hoja:** `rmr76.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:405-408` (código `R_RMR76_MISMATCH`) | `abs(rmr76_excel - expected_rmr76) > 0.5` donde `expected_rmr76 = res + rqd + esp + juntas + agua` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:170-175` | Autocálculo de la suma de los 5 factores de Bieniawski 1976 | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:107, 122`: Fila 2 con `rmr76=60` y sub-ratings que suman 40 emite anomalía `R_RMR76_MISMATCH`.

**Decisiones acopladas:**
- Determina la clasificación geomecánica cualitativa de roca (Clase I a V).

---

### Ficha RMR-CAL-013: Rango permitido de puntaje Total RMR'89 [0 a 100]

**Regla atómica:** Exige que el puntaje consolidado de RMR'89 se encuentre en el rango geomecánico válido de 0 a 100 puntos.

**Usado en filas de hoja:** `rmr89.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:419-421` (código `R_RMR89_RANGE`) | `rmr89_excel < 0 or rmr89_excel > 100` | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Cobertura de suites RMR.

**Decisiones acopladas:**
- Vinculado a `RMR-CAL-014` (`R_RMR89_MISMATCH`).

---

### Ficha RMR-CAL-014: Descuadre de puntaje Total RMR'89 contra suma de sus 5 sub-ratings

**Regla atómica:** Exige que el puntaje final de RMR'89 coincida con la suma directa de sus 5 sub-ratings registrados (`Resistencia + RQD + Espaciamiento + Condición de Juntas + Presencia de Agua`), con tolerancia de 0.5 puntos.

**Usado en filas de hoja:** `rmr89.CAL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:422-425` (código `R_RMR89_MISMATCH`) | `abs(rmr89_excel - expected_rmr89) > 0.5` donde `expected_rmr89 = res + rqd + esp + juntas + agua` | `ALERTA` | MISMA CONDICIÓN | Activa |
| Frontend React UI | `formulaEngine.ts:176-181` | Autocálculo de la suma de los 5 factores de Bieniawski 1989 | Informativo | MISMA INTENCIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py:244-248`: Caso conforme verifica `rmr89=60.0` coincidente con suma de factores.

**Decisiones acopladas:**
- Determina la clasificación cualitativa de roca RMR'89 en informes geomecánicos.

---

### RMR-CRU-001: Inconsistencia Global en Conteo Total de Corridas RMR vs LGG (R401 Global)

**Usado en filas de hoja:** `sondaje.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `sondaje`
- **Columnas Relacionadas:** Total de corridas en LGG
- **Tipo de Regla:** Cruce Intermódulo / Integridad de Población

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R401` (Global) | [rmr_rules.py:91-97](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L91-L97) | Conteo global de taladro | `ALERTA` · Reporte auditoría | Activa |

> [!NOTE] Decisiones acopladas
> Esta ficha comparte el código `R401` en backend con la ficha `RMR-CRU-002` (corrida individual no coincidente en [rmr_rules.py:121](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L121)). En el código actual, ambas se emiten con el identificador `R401`. Si se decide modificar el código o severidad en backend, afectará a ambas reglas salvo que se refactorice el motor. (mismo código en backend (R401), condición distinta)

**2. Definición Global y Condiciones**
- **Descripción:** El número total de corridas geomecánicas auditadas en la hoja Validación RMR debe ser idéntico al número total de corridas registradas en la hoja LGG para el mismo sondaje.
- **Condición de Error:** `len(rmr_runs) > 0 and len(rmr_runs) != len(lgg_runs)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Compara los totales por taladro. Si hay disparidad, emite `ALERTA` a nivel de celda padre del taladro indicando: `Inconsistencia total de corridas: El taladro '<taladro>' registra X corridas en Validación RMR vs Y corridas en LGG.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-002`: Coincidencia corrida por corrida a nivel de fila individual (`R401`).

---

### RMR-CRU-002: Existencia y Coincidencia Biunívoca de Corrida RMR en LGG (R401 Individual)

**Usado en filas de hoja:** `corrida.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `corrida`
- **Columnas Relacionadas:** `de`, `a`
- **Tipo de Regla:** Cruce Intermódulo / Integridad Referencial

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R401` (Fila) | [rmr_rules.py:120-123](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L120-L123) | Existencia biunívoca de fila | `ALERTA` · Reporte auditoría | Activa |

> [!NOTE] Decisiones acopladas
> Esta ficha comparte el código `R401` en backend con la ficha `RMR-CRU-001` (conteo global de corridas en [rmr_rules.py:93](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L93)). En el código actual, ambas se emiten con el identificador `R401`. Si se decide modificar el código o severidad en backend, afectará a ambas reglas salvo que se refactorice el motor. (mismo código en backend (R401), condición distinta)

**2. Definición Global y Condiciones**
- **Descripción:** Cada corrida evaluada en RMR debe tener una corrida hermana existente en LGG con el mismo número de corrida o tramo coincidente.
- **Condición de Error:** `ctx.find_matching_lgg_run(taladro, corrida_num=corrida_num, de=de, a=a) is None`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Si no encuentra la corrida correspondiente en LGG, emite `ALERTA` e interrumpe (`continue`) el cotejo de parámetros individuales para evitar emisión espuria de errores en cascada.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-001`: Conteo total de corridas en el taladro (`R401` Global).

---

### RMR-CRU-003: Discrepancia en Intervalo Desde/Hasta (de/a) entre RMR y LGG (R402)

**Usado en filas de hoja:** `de.CRU.1`, `a.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `de`
- **Columnas Relacionadas:** `a`
- **Tipo de Regla:** Cruce Intermódulo / Coherencia Geométrica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R402` | [rmr_rules.py:128-131](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L128-L131) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Las cotas métricas de inicio (`de`) y fin (`a`) de la corrida en RMR deben coincidir de forma exacta con las cotas registradas en LGG.
- **Condición de Error:** `abs(de - l_de) > 0.001 or abs(a - l_a) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` indicando: `Intervalo Desde/Hasta (<de>m - <a>m) en RMR no coincide exactamente con el intervalo de LGG (<l_de>m - <l_a>m).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-004`: Validación geométrica de la longitud de corrida (`R403`).

---

### RMR-CRU-004: Longitud de Corrida en RMR vs Geometría (Hasta - Desde) (R403)

**Usado en filas de hoja:** `long_corrida.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Consistencia Geométrica Interna
- **Columna Principal:** `long_corrida`
- **Columnas Relacionadas:** `de`, `a`
- **Tipo de Regla:** Consistencia Local / Ecuación Geométrica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R403` | [rmr_rules.py:139-141](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L139-L141) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La longitud de corrida reportada en RMR debe ser numéricamente consistente con la resta de cotas `Hasta - Desde` dentro de una tolerancia de 0.1 m.
- **Condición de Error:** `abs(long_corrida - round(a - de, 2)) > 0.1`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `La Longitud de Corrida (<long_corrida>m) no coincide con (Hasta - Desde = <expected>m) dentro de la tolerancia de 0.1m.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-LIM-001`: Positividad de la longitud de corrida (`R425`).

---

### RMR-CRU-005: Discrepancia en Combinación Litológica RMR vs LGG (R406)

**Usado en filas de hoja:** `lito1.CRU.1`, `lito2.CRU.1`, `lito3.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `lito1`
- **Columnas Relacionadas:** `lito2`, `lito3`
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Geológica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R406` | [rmr_rules.py:146-148](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L146-L148) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La combinación de unidades litológicas (`lito1`, `lito2`, `lito3`) declarada en la corrida de RMR debe ser idéntica a la registrada en la corrida hermana de LGG.
- **Condición de Error:** `(r_l1 != l_l1) or (r_l2 != l_l2) or (r_l3 != l_l3)`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Evalúa las tres litologías en simultáneo. Si alguna discrepa, emite `ALERTA` reportando: `Combinación litológica en RMR (<r_l1>, <r_l2>, <r_l3>) no coincide con LGG (<l_l1>, <l_l2>, <l_l3>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `LGG-CAT-001`: Validación de catálogos litológicos en LGG.

---

### RMR-CRU-006: Discrepancia en Recuperación de Testigo (rec_m) RMR vs LGG (R404)

**Usado en filas de hoja:** `rec_m.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `rec_m`
- **Columnas Relacionadas:** `rec_m` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R404` | [rmr_rules.py:153-154](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L153-L154) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El metraje de testigo recuperado (`rec_m`) reportado en la hoja de validación RMR debe ser idéntico al registrado en LGG.
- **Condición de Error:** `rec_m is not None and abs(rec_m - l_rec) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` si la diferencia absoluta excede 1 mm (`0.001 m`).
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-001`: Consistencia interna del porcentaje de recuperación (`R423`).

---

### RMR-CRU-007: Discrepancia en Metraje RQD (rqd_m) RMR vs LGG (R405)

**Usado en filas de hoja:** `rqd_m.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `rqd_m`
- **Columnas Relacionadas:** `rqd_m` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R405` | [rmr_rules.py:159-160](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L159-L160) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El metraje de fragmentos mayores a 10 cm (`rqd_m`) reportado en RMR debe ser idéntico al de LGG.
- **Condición de Error:** `rqd_m is not None and abs(rqd_m - l_rqd) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` si difiere por más de 1 mm respecto a LGG.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-002`: Consistencia interna del porcentaje RQD% (`R422`).

---

### RMR-CRU-008: Discrepancia en Longitud de Tramo Fracturado (LRF) RMR vs LGG (R412)

**Usado en filas de hoja:** `lrf_m.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `lrf_m`
- **Columnas Relacionadas:** `lrf_m` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R412` | [rmr_rules.py:165-166](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L165-L166) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La longitud de roca fracturada (`lrf_m`) registrada en RMR debe coincidir con el valor de LGG.
- **Condición de Error:** `lrf_m is not None and abs(lrf_m - l_lrf) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Longitud de Tramo Fracturado (<lrf_m>m) no coincide con LGG (<l_lrf>m).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-009`: Discrepancia en FRF (`R409`).

---

### RMR-CRU-009: Discrepancia en Frecuencia de Zonas Trituradas (FRF) RMR vs LGG (R409)

**Usado en filas de hoja:** `frf.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `frf`
- **Columnas Relacionadas:** `frf` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia de Métricas

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R409` | [rmr_rules.py:171-172](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L171-L172) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La frecuencia de zonas trituradas (`frf`) debe coincidir exactamente entre RMR y LGG.
- **Condición de Error:** `frf is not None and l_frf is not None and frf != l_frf`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `FRF en RMR (<frf>) no coincide con FRF de LGG (<l_frf>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-003`: Ecuación de balance `total_frac = frf + frac_nat` (`R410`).

---

### RMR-CRU-010: Discrepancia en Conteo de Fracturas Naturales RMR vs LGG (R408)

**Usado en filas de hoja:** `frac_nat.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `frac_nat`
- **Columnas Relacionadas:** `frac_nat` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia de Conteo

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R408` | [rmr_rules.py:177-178](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L177-L178) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El conteo de fracturas naturales (`frac_nat`) de la corrida debe ser exactamente igual en RMR y en LGG.
- **Condición de Error:** `fn is not None and l_fn is not None and fn != l_fn`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Fracturas Naturales en RMR (<fn>) no coincide con LGG (<l_fn>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-003`: Balance de fracturas totales (`R410`).

---

### RMR-CRU-011: Discrepancia en Grado de Resistencia ISRM RMR vs LGG (R407)

**Usado en filas de hoja:** `resistencia.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `resistencia`
- **Columnas Relacionadas:** `resistencia` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cualitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R407` | [rmr_rules.py:183-184](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L183-L184) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El código de resistencia ISRM asignado a la corrida en RMR debe ser idéntico al registrado en LGG.
- **Condición de Error:** `res.strip().upper() != l_res.strip().upper()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Resistencia en RMR (<res>) no coincide con LGG (<l_res>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-TRN-001`: Asignación del sub-rating de resistencia en Bieniawski.

---

### RMR-CRU-012: Discrepancia en Tipo de Estructura Geológica Principal RMR vs LGG (R419)

**Usado en filas de hoja:** `tipo_estructura.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `tipo_estructura`
- **Columnas Relacionadas:** `tipo_est1` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Tipológica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R419` | [rmr_rules.py:189-190](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L189-L190) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El tipo de estructura principal registrado en RMR debe coincidir con `tipo_est1` de la corrida en LGG.
- **Condición de Error:** `tipo_est.strip().upper() != l_tipo_est.strip().upper()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` si difieren los códigos estructurales (ej. JN vs F).
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-MAN-001`: Exención de campos obligatorios cuando `tipo_estructura == 'SE'`.

---

### RMR-CRU-013: Discrepancia en Abertura de Discontinuidad RMR vs LGG (R413)

**Usado en filas de hoja:** `abertura_mm.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `abertura_mm`
- **Columnas Relacionadas:** `abertura` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R413` | [rmr_rules.py:195-196](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L195-L196) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La abertura de discontinuidad registrada en RMR debe ser numéricamente idéntica a la abertura de la corrida en LGG.
- **Condición de Error:** `ab is not None and abs(ab - l_ab) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Abertura en RMR (<ab>mm) no coincide con LGG (<l_ab>mm).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-TRN-001`: Sub-rating de abertura en condición de juntas.

---

### RMR-CRU-014: Discrepancia en Rugosidad de Junta RMR vs LGG (R414)

**Usado en filas de hoja:** `rugosidad.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `rugosidad`
- **Columnas Relacionadas:** `rugosidad` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cualitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R414` | [rmr_rules.py:201-202](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L201-L202) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La clasificación de rugosidad debe coincidir exactamente entre RMR y LGG.
- **Condición de Error:** `rug.strip() != l_rug.strip()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Rugosidad en RMR (<rug>) no coincide con LGG (<l_rug>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-TRN-001`: Sub-rating de rugosidad en condición de juntas.

---

### RMR-CRU-015: Discrepancia en Tipo de Relleno Mineral RMR vs LGG (R417)

**Usado en filas de hoja:** `relleno.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `relleno`
- **Columnas Relacionadas:** `relleno1` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Mineralógica

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R417` | [rmr_rules.py:207-208](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L207-L208) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El tipo mineralógico de relleno asignado en RMR debe coincidir con `relleno1` de LGG.
- **Condición de Error:** `rel.strip().lower() != l_rel.strip().lower()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Compara los textos en minúsculas. Si discrepan, emite `ALERTA`.
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CAL-006`: Clasificación canónica de dureza del relleno (`R421`).

---

### RMR-CRU-016: Discrepancia en Espesor de Relleno RMR vs LGG (R418)

**Usado en filas de hoja:** `espesor_relleno.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `espesor_relleno`
- **Columnas Relacionadas:** `espesor` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R418` | [rmr_rules.py:213-214](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L213-L214) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El espesor de relleno en milímetros reportado en RMR debe ser idéntico al de LGG.
- **Condición de Error:** `esp is not None and abs(esp - l_esp) > 0.001`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Espesor de relleno en RMR (<esp>mm) no coincide con LGG (<l_esp>mm).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-013`: Discrepancia en abertura de junta (`R413`).

---

### RMR-CRU-017: Discrepancia en Grado de Intemperismo RMR vs LGG (R416)

**Usado en filas de hoja:** `intemperismo.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `intemperismo`
- **Columnas Relacionadas:** `intemperismo` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cualitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R416` | [rmr_rules.py:219-220](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L219-L220) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El grado de alteración/meteorización de la roca debe coincidir exactamente entre RMR y LGG.
- **Condición de Error:** `weather.strip().upper() != l_weather.strip().upper()`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `Intemperismo en RMR (<weather>) no coincide con LGG (<l_weather>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-TRN-001`: Sub-rating de alteración en condición de juntas.

---

### RMR-CRU-018: Discrepancia en Coeficiente JRC10 RMR vs LGG (R415)

**Usado en filas de hoja:** `jrc10.CRU.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Cruce con LGG
- **Columna Principal:** `jrc10`
- **Columnas Relacionadas:** `jrc10` en LGG
- **Tipo de Regla:** Cruce Intermódulo / Consistencia Cuantitativa

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R415` | [rmr_rules.py:225-226](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L225-L226) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** El valor de rugosidad cuantitativa JRC10 debe coincidir entre RMR y LGG.
- **Condición de Error:** `jrc is not None and l_jrc is not None and jrc != l_jrc`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `JRC10 en RMR (<jrc>) no coincide con LGG (<l_jrc>).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `EST-JRC-001`: Validación de rango de JRC10 en logueo estructural.

---

### RMR-LIM-001: Positividad de Longitud de Corrida en RMR (R425)

**Usado en filas de hoja:** `long_corrida.LIM.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Hoja Excel `Validación RMR`
- **Columna Principal:** `long_corrida`
- **Columnas Relacionadas:** Ninguna
- **Tipo de Regla:** Rango Físico / Límite Inferior

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R425` | [rmr_rules.py:137-138](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L137-L138) | Regla atómica en backend | `ALERTA` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** La longitud de avance perforado reportada en RMR debe ser estrictamente positiva (`> 0 m`).
- **Condición de Error:** `long_corrida is not None and long_corrida <= 0`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite `ALERTA` con mensaje `La Longitud de Corrida (<long_corrida>m) debe ser mayor a 0.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-CRU-004`: Consistencia geométrica con `Hasta - Desde` (`R403`).

---

### Ficha RMR-LIM-002: Límite no negativo para Total de Fracturas

**Regla atómica:** Exige que el total de fracturas registrado en RMR no sea un valor negativo (`total_frac >= 0`), suprimiendo la alarma en cascada si sus componentes de origen (`FRF` o `FracNat`) ya son negativos o nulos.

**Usado en filas de hoja:** `total_frac.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:286-290` (código `R130`) | `total_frac < 0` y no (`frf < 0` o `fn < 0` o faltantes) | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Búsqueda de `R130`: probado indirectamente en suite de reglas numéricas.

**Decisiones acopladas:**
- Comparte código genérico `R130` con `RMR-LIM-003` (`ff_1m < 0`) y `RMR-LIM-004` (`espaciamiento < 0`) (*mismo código backend, condición distinta*). Modificar el mensaje o severidad de `R130` afecta a las tres reglas.

---

### Ficha RMR-LIM-003: Límite no negativo para Frecuencia de Fracturas por metro (FF/1m)

**Regla atómica:** Exige que la frecuencia de fracturas por metro lineal (`ff_1m`) no sea un valor negativo (`ff_1m >= 0`), suprimiendo la alarma en cascada si `total_frac` o `long_corrida` son negativos o nulos.

**Usado en filas de hoja:** `ff_1m.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:299-303` (código `R130`) | `ff_1m < 0` y no (`total_frac < 0` o faltantes) | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Código genérico de límites numéricos.

**Decisiones acopladas:**
- Comparte código `R130` con `RMR-LIM-002` y `RMR-LIM-004` (*mismo código backend, condición distinta*).

---

### Ficha RMR-LIM-004: Límite no negativo para Espaciamiento en milímetros

**Regla atómica:** Exige que el espaciamiento de discontinuidades registrado en milímetros no sea negativo (`espaciamiento_mm >= 0`), suprimiendo cascada si `total_frac` o `long_corrida` son anómalos o faltantes.

**Usado en filas de hoja:** `espaciamiento_mm.LIM.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `rmr_rules.py:311-315` (código `R130`) | `espaciamiento < 0` y no (`total_frac < 0` o faltantes) | `ALERTA` | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `backend/tests/test_rule_engine.py`: Código genérico `R130`.

**Decisiones acopladas:**
- Comparte código `R130` con `RMR-LIM-002` y `RMR-LIM-003` (*mismo código backend, condición distinta*).

---

### RMR-MAN-001: Obligatoriedad de Parámetros Geomecánicos en Validación RMR (Celdas Vacías R101)

**Usado en filas de hoja:** `sondaje.OBL.1`, `corrida.OBL.1`, `logueador.OBL.1`, `de.OBL.1`, `a.OBL.1`, `long_corrida.OBL.1`, `lito1.OBL.1`, `rec_m.OBL.1`, `rec_pct.OBL.1`, `rqd_m.OBL.1`, `rqd_pct.OBL.1`, `lrf_m.OBL.1`, `frf.OBL.1`, `frac_nat.OBL.1`, `total_frac.OBL.1`, `ff_1m.OBL.1`, `espaciamiento_mm.OBL.1`, `resistencia.OBL.1`, `tipo_estructura.OBL.1`, `abertura_mm.OBL.1`, `rugosidad.OBL.1`, `relleno.OBL.1`, `clasificacion_relleno.OBL.1`, `intemperismo.OBL.1`, `jrc10.OBL.1`, `espesor_relleno.OBL.1`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Hoja Excel `Validación RMR`
- **Columna Principal:** `corrida`
- **Columnas Relacionadas:** 26 campos de la hoja de auditoría RMR
- **Tipo de Regla:** Obligatoriedad / Integridad de Plantilla

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R101` | [rmr_rules.py:62-68](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L62-L68) | Regla atómica en backend | `VACIO` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Toda fila de corrida en la hoja de auditoría geomecánica `Validación RMR` debe tener informados sus 26 atributos físicos esenciales.
- **Condición de Error:** `val_raw is None or str(val_raw).strip() == ""`.
- **Excepción Reglada:** Cuando `tipo_estructura == "SE"` (Sin Estructura), se eximen formalmente de obligatoriedad: `relleno`, `clasificacion_relleno`, `abertura_mm` y `espesor_relleno`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** `RMR_MandatoryFieldsRule` itera sobre `MANDATORY_FIELDS`. Si encuentra celda vacía y no aplica la excepción 'SE', genera anomalía de severidad `Severity.VACIO` con mensaje `El campo obligatorio '<label>' se encuentra vacío.`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-MAN-002`: Detección de celdas con el centinela `-1` (`R102`).

---

### RMR-MAN-002: Detección de Centinela Sin Información (-1) en Validación RMR (R102)

**Usado en filas de hoja:** `logueador.OBL.2`

**1. Identificación y Equivalencias**
- **Módulo / Hoja:** Validación RMR / Hoja Excel `Validación RMR`
- **Columna Principal:** `corrida`
- **Columnas Relacionadas:** Campos en `MANDATORY_FIELDS`
- **Tipo de Regla:** Integridad / Presencia de Información Real

*Tabla de Manifestaciones por Capa:*
| Capa | Sistema / Componente | Identificador Interno | Ubicación en Código | Relación con la Regla | Severidad · Efecto | Estado en Sistema |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A (Backend)** | Motor Geomecánico | `R102` | [rmr_rules.py:69-75](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py#L69-L75) | Regla atómica en backend | `SIN_INFORMACION` · Reporte auditoría | Activa |

**2. Definición Global y Condiciones**
- **Descripción:** Audita el uso del marcador de Sin Datos (`-1`, `-1.0`, `"-1"`) en campos obligatorios de la hoja de validación RMR.
- **Condición de Error:** `str(val_raw).strip() in ["-1", "-1.0", "-1,0"]`.

**3. Comportamiento por Capa y Hechos Verificados**
- **Capa A (Backend):** Emite anomalía de severidad `Severity.SIN_INFORMACION` con mensaje `El campo obligatorio '<label>' no contiene información (-1).`
- **Tests que la Cubren:** [backend/tests/test_rule_engine.py:92-124](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py#L92-L124).

**4. Reglas Relacionadas (No Equivalentes)**
- `RMR-MAN-001`: Detección de celdas en blanco (`R101`).

---

### Ficha RMR-TRN-001: Motor de cálculo reactivo y transformación en tiempo real de RMR

**Regla atómica:** Mecanismo cliente que intercepta los datos de entrada de la corrida, normaliza nulos y vacíos (donde `-1` se interpreta como no registrado / anula juntas), autocalcula en tiempo real los 10 sub-ratings y los totales RMR'76 y RMR'89, o suspende el cálculo retornando `{ error: "Datos incompletos" }` si falta algún campo crítico.

**Usado en filas de hoja:** `rmr_total.TRN.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Frontend React UI | `formulaEngine.ts:114-190` / `RmrGrid.tsx:35-150` | Si cualquier campo numérico está vacío/NaN/-1 (excepto `abertura=-1` que anula juntas sin invalidar) o string está vacío/`-1`, retorna error sin arrojar excepción | Informativo | MISMA CONDICIÓN | Activa |

**Evidencia de tests:**
- `frontend/src/utils/formulaEngine.ts`: Probado en suite de pruebas de interfaz de usuario de RMR.

**Decisiones acopladas:**
- Afecta la presentación en tiempo real de toda la grilla de validación RMR. Si se cambia la regla de datos incompletos en backend, el frontend debe alinearse.

---

## APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO

### B.1 Códigos del Motor de Validación RMR Backend (`rmr_rules.py`)

| Código Backend | Clase Evaluadora | Condición Auditada | Severidad | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- | :--- |
| `R101` | `RMR_MandatoryFieldsRule` | Campo obligatorio de corrida RMR vacío | `Severity.VACIO` | `RMR-MAN-001` |
| `R102` | `RMR_MandatoryFieldsRule` | Campo obligatorio con centinela `-1` en corrida RMR | `Severity.SIN_INFORMACION` | `RMR-MAN-002` |
| `R401` (Global) | `RMR_CrossCheckWithLGGRule` | Conteo total de corridas en RMR difiere de LGG | `Severity.CRITICA` | `RMR-CRU-001` |
| `R401` (Individual) | `RMR_CrossCheckWithLGGRule` | Corrida RMR huérfana (sin número coincidente en LGG) | `Severity.CRITICA` | `RMR-CRU-002` |
| `R402` | `RMR_CrossCheckWithLGGRule` | Intervalo [de, a] en RMR difiere del intervalo en LGG | `Severity.CRITICA` | `RMR-CRU-003` |
| `R425` | `RMR_CrossCheckWithLGGRule` | Longitud de corrida en RMR <= 0 | `Severity.ALERTA` | `RMR-LIM-001` |
| `R403` | `RMR_CrossCheckWithLGGRule` | Longitud corrida no coincide con tramo (a - de) (>0.1m) | `Severity.ALERTA` | `RMR-CRU-004` |
| `R406` | `RMR_CrossCheckWithLGGRule` | Triplete litológico (L1, L2, L3) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-006` |
| `R404` | `RMR_CrossCheckWithLGGRule` | Profundidad 'de' difiere de LGG | `Severity.CRITICA` | `RMR-CRU-003` |
| `R405` | `RMR_CrossCheckWithLGGRule` | Profundidad 'a' difiere de LGG | `Severity.CRITICA` | `RMR-CRU-003` |
| `R412` | `RMR_CrossCheckWithLGGRule` | Recuperación (m) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-007` |
| `R409` | `RMR_CrossCheckWithLGGRule` | RQD (m) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-008` |
| `R408` | `RMR_CrossCheckWithLGGRule` | Tramo fracturado / LRF (m) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-009` |
| `R407` | `RMR_CrossCheckWithLGGRule` | Fracturas por metro lineal (FRF) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-010` |
| `R419` | `RMR_CrossCheckWithLGGRule` | Fracturas naturales difiere de LGG | `Severity.ALERTA` | `RMR-CRU-011` |
| `R413` | `RMR_CrossCheckWithLGGRule` | Resistencia ISRM difiere de LGG | `Severity.ALERTA` | `RMR-CRU-012` |
| `R414` | `RMR_CrossCheckWithLGGRule` | Tipo de estructura difiere de LGG | `Severity.ALERTA` | `RMR-CRU-013` |
| `R417` | `RMR_CrossCheckWithLGGRule` | Abertura (mm) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-014` |
| `R418` | `RMR_CrossCheckWithLGGRule` | Rugosidad ISRM difiere de LGG | `Severity.ALERTA` | `RMR-CRU-015` |
| `R416` | `RMR_CrossCheckWithLGGRule` | Código de relleno difiere de LGG | `Severity.ALERTA` | `RMR-CRU-016` |
| `R415` | `RMR_CrossCheckWithLGGRule` | Intemperismo ISRM difiere de LGG | `Severity.ALERTA` | `RMR-CRU-017` |
| `R420` | `RMR_CrossCheckWithLGGRule` | Espesor de relleno (mm) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-018` |
| `R423` | `RMR_FormulasAndRatingsRule` | Rec (%) no coincide con fórmula Rec(m)/Long.Corrida | `Severity.ALERTA` | `RMR-CAL-001` |
| `R422` | `RMR_FormulasAndRatingsRule` | RQD (%) no coincide con fórmula RQD(m)/Long.Corrida | `Severity.ALERTA` | `RMR-CAL-002` |
| `R130` (TotalFrac) | `RMR_FormulasAndRatingsRule` | Total de Fracturas es negativo (`< 0`) | `Severity.ALERTA` | `RMR-LIM-002` |
| `R410` | `RMR_FormulasAndRatingsRule` | Total de Fracturas no coincide con FRF + FracNat | `Severity.ALERTA` | `RMR-CAL-003` |
| `R130` (FF_1m) | `RMR_FormulasAndRatingsRule` | FF/1m es negativo (`< 0`) | `Severity.ALERTA` | `RMR-LIM-003` |
| `R424` | `RMR_FormulasAndRatingsRule` | FF/1m no coincide con TotalFracturas / Long.Corrida | `Severity.ALERTA` | `RMR-CAL-004` |
| `R130` (Espaciamiento) | `RMR_FormulasAndRatingsRule` | Espaciamiento (mm) es negativo (`< 0`) | `Severity.ALERTA` | `RMR-LIM-004` |
| `R411` | `RMR_FormulasAndRatingsRule` | Espaciamiento no coincide con fórmula teórica | `Severity.ALERTA` | `RMR-CAL-005` |
| `R421` | `RMR_FormulasAndRatingsRule` | Clasificación de Relleno no coincide con código | `Severity.ALERTA` | `RMR-CAL-006` |
| `R114` | `RMR_FormulasAndRatingsRule` | Código de Presencia de Agua inválido según ISRM | `Severity.ALERTA` | `RMR-AGU-001` |
| `R310` | `RMR_FormulasAndRatingsRule` | Presencia de Agua no coincide con nivel freático teórico | `Severity.ALERTA` | `RMR-AGU-002` |
| `R_RMR76_JUNTAS_RANGE` | `RMR_FormulasAndRatingsRule` | Puntaje Condición Juntas RMR'76 fuera de [0, 30] | `Severity.ALERTA` | `RMR-CAL-007` |
| `R_RMR76_JUNTAS_MISMATCH` | `RMR_FormulasAndRatingsRule` | Descuadre Condición Juntas RMR'76 vs suma 5 parámetros | `Severity.ALERTA` | `RMR-CAL-008` |
| `R_RMR89_JUNTAS_RANGE` | `RMR_FormulasAndRatingsRule` | Puntaje Condición Juntas RMR'89 fuera de [0, 30] | `Severity.ALERTA` | `RMR-CAL-009` |
| `R_RMR89_JUNTAS_MISMATCH` | `RMR_FormulasAndRatingsRule` | Descuadre Condición Juntas RMR'89 vs suma 5 parámetros | `Severity.ALERTA` | `RMR-CAL-010` |
| `R_RMR76_RANGE` | `RMR_FormulasAndRatingsRule` | Puntaje Total RMR'76 fuera de rango [0, 100] | `Severity.ALERTA` | `RMR-CAL-011` |
| `R_RMR76_MISMATCH` | `RMR_FormulasAndRatingsRule` | Descuadre Total RMR'76 vs suma de 5 sub-ratings | `Severity.ALERTA` | `RMR-CAL-012` |
| `R_RMR89_RANGE` | `RMR_FormulasAndRatingsRule` | Puntaje Total RMR'89 fuera de rango [0, 100] | `Severity.ALERTA` | `RMR-CAL-013` |
| `R_RMR89_MISMATCH` | `RMR_FormulasAndRatingsRule` | Descuadre Total RMR'89 vs suma de 5 sub-ratings | `Severity.ALERTA` | `RMR-CAL-014` |

### B.2 Motor Reactivo Cliente y Normalización UI (`formulaEngine.ts` y `RmrGrid.tsx`)

| Mecanismo Reactivo | Archivo y Línea | Efecto y Transformación | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- |
| Autocálculo reactivo y manejo de incompletitud | `formulaEngine.ts:114-190` / `RmrGrid.tsx:35-150` | Normaliza nulos, detecta incompletos y computa ratings 76/89 | `RMR-TRN-001` |

### B.3 Esquema Físico de Base de Datos (`dbo.ValidacionRMR`)

| Entidad en BD | Archivo y Línea | Restricciones de Integridad | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- |
| `dbo.ValidacionRMR` | `models.py:184-245` | Clave primaria autoincremental, FKs obligatorias (`SondajeID`, `CampañaID`), NOT NULLs e índices | `GEN-BD-004` |

### B.4 Resumen Cuantitativo de Cobertura

- **Códigos de motor backend en `rmr_rules.py`:** 39 manifestaciones evaluadas / 39 cubiertas con ficha (100% cobertura).
- **Mecanismos reactivos en `formulaEngine.ts`:** 1 motor de cálculo consolidado documentado en `RMR-TRN-001`.
- **Restricciones de base de datos:** Tabla completa `dbo.ValidacionRMR` documentada en `GEN-BD-004`.
- **Total de fichas atómicas creadas en Apéndice A:** 42 fichas (cero huérfanas de capa, cero duplicaciones indebidas).
