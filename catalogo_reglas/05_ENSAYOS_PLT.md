# MÓDULO 5: ENSAYOS PLT REGULARES (POINT LOAD TEST DDH) — HOJAS POR COLUMNA

> **Documento:** `05_ENSAYOS_PLT.md`  
> **Versión:** 2.5 (reestructurado por hojas de columna, fichas atómicas, estados de sistema y consideración de nuevas reglas)  
> **Ámbito:** Ensayos de Carga Puntual Regulares (DDH, 34 columnas oficiales Col A..AH de `BD_PLT_Regulares_Compilado_2020-2025_1.xlsx`), tabla `plt.EnsayoPLT`, motor de auditoría geomecánica (`validator_plt_regulares.py`, `rules_plt_regulares.py`), catálogo canónico litológico SSOT (Ferrobamba / Chalcobamba), grilla interactiva cliente (`pltColumns.tsx`, `usePltState.ts`), reglas QAQC (`qaQcRules.ts`, `mandatoryRules.ts`) y pruebas unitarias (`test_multi_project_plt.py`).  
> **Base de este documento:** Catálogo oficial para Ensayos PLT Regulares organizado columna por columna (34 columnas oficiales de Excel Col A a Col AH + persistencia en base de datos). Cada fila declara explícitamente su mecanismo real, cuándo aplica y su estado en el sistema.

---

## 1. CÓMO USAR ESTE DOCUMENTO

- **Una hoja por columna:** Reúne de forma exhaustiva todo lo que ocurre con esa variable: obligatoriedad, formatos, límites dimensionales, cruces con LGG, fórmulas mecánicas y persistencia en base de datos.
- **Columnas de evaluación:**
  - **Dónde opera:** Mecanismo o componente real (`Revisión Excel (Backend)`, `Motor QAQC (Frontend)`, `Motor Reactivo (Frontend)`, `Base de Datos (SQL Server)`, `Auditoría Geomecánica (Backend)`).
  - **Cuándo aplica:** Condición de activación del error (ej. `Siempre (en todo ensayo)`, `Si cotas de corrida presentes`, `Si litología está en catálogo`, `En modo auditoría cruzada con LGG`).
  - **Estado en sistema:** Informa si la regla está `Activa`, `Solo Backend (falta en Frontend)`, `Solo Frontend (falta en Backend)` o `Autocálculo Reactivo`.
  - **Decisión:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, especifica el motivo en **Comentario**.
- **Tabla "Considerar nuevas reglas":** Ubicada al pie de cada hoja. Permite registrar reglas tentativas, marcando en **Aprobación** la opción `[ ] Falta enunciar bien` para ideas que requieren afinamiento geomecánico antes de su aprobación o descarte.
- **Fichas del Apéndice A:** Detalle técnico completo (código literal, fórmulas físicas, matrices litológicas SSOT y evidencia de tests).

### Leyenda de Componentes y Mecanismos

| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |
| :--- | :--- | :--- |
| **Revisión Excel (Backend)** | `PltRegularesValidator` (`validator_plt_regulares.py`) | Se ejecuta al importar o auditar planillas Excel de laboratorio. Emite reporte de anomalías (`ALERTA` / `ADVERTENCIA` / `VACIO`). |
| **Motor QAQC (Frontend)** | `qaQcRules.ts` / `mandatoryRules.ts` | Se ejecuta en memoria en la interfaz web antes de guardar. `CRITICA` y `VACIO` bloquean el guardado; `ADVERTENCIA` alerta sin bloquear. |
| **Motor Reactivo (Frontend)** | `usePltState.ts` / `pltColumns.tsx` | Comportamientos reactivos de grilla: co-sincronización de broca con diámetro, autocompletado desde LGG y cálculo dinámico de Is, F, Is(50), UCS e ISRM. |
| **Base de Datos (SQL Server)** | `models.py` / `plt.EnsayoPLT` | Restricciones de integridad física (tipos numéricos, `NOT NULL`, llaves foráneas a catálogos maestros). |
| **Auditoría Geomecánica (Backend)** | `PltRegularesValidator` (modo cruzado LGG) | Cruce de testigos contra logueo general para validar existencia de corrida, contención de tramo, litología y coherencia de dureza. |

### Criterio de Vacío y Manejo de Centinelas en PLT (`usePltState.ts:49-70`)

En la planilla de ensayos PLT, el valor `-1` (número o cadena `"-1"`) es utilizado como valor centinela de "Sin Dato / No Registrado" para inicialización de filas. El validador de campos obligatorios (`mandatoryRules.ts:420-435`) considera el `-1` como **vacío** en campos requeridos, bloqueando el guardado hasta que se ingrese un valor válido.

Para campos numéricos físicos (`d_mm`, `p_instr_kn`, `long_de_muestra_mm`), el valor `0` es **inválido** (una probeta con diámetro o carga cero viola las leyes físicas y levanta `ALERTA`), a diferencia de campos geológicos donde el cero puede ser una medida admisible.

### Rutas de los Archivos Citados

| Nombre corto | Ruta en el repositorio |
| :--- | :--- |
| `validator_plt_regulares.py` | [backend/app/core/validator_plt_regulares.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/validator_plt_regulares.py) |
| `rules_plt_regulares.py` | [backend/app/core/rules_plt_regulares.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules_plt_regulares.py) |
| `auditoria_plt.py` | [backend/app/routers/auditoria_plt.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/routers/auditoria_plt.py) |
| `pltColumns.tsx` | [frontend/src/features/plt/pltColumns.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/plt/pltColumns.tsx) |
| `usePltState.ts` | [frontend/src/features/plt/usePltState.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/plt/usePltState.ts) |
| `mandatoryRules.ts` | [frontend/src/utils/mandatoryRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts) |
| `qaQcRules.ts` | [frontend/src/utils/qaQcRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts) |
| `models.py` | [backend/app/models.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py) |
| `test_multi_project_plt.py` | [backend/test_multi_project_plt.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/test_multi_project_plt.py) |

---

## 2. AVANCE DE REVISIÓN

| Columna | Filas a decidir | Decididas | Pendientes | Por verificar | Estado |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `campana` | 3 | 0 | 3 | 1 | Por verificar |
| `fecha` | 4 | 0 | 4 | 1 | Por verificar |
| `taladro` | 2 | 0 | 2 | 1 | Por verificar |
| `nro_muestra` | 2 | 0 | 2 | 1 | Por verificar |
| `nro_caja` | 2 | 0 | 2 | 1 | Por verificar |
| `ejecutadoPor` | 1 | 0 | 1 | 1 | Por verificar |
| `corrida_desde` | 3 | 0 | 3 | 1 | Por verificar |
| `corrida_hasta` | 3 | 0 | 3 | 1 | Por verificar |
| `long_de_corrida_m` | 2 | 0 | 2 | 1 | Por verificar |
| `from_m` | 6 | 0 | 6 | 1 | Por verificar |
| `to_m` | 4 | 0 | 4 | 1 | Por verificar |
| `long_de_muestra_mm` | 5 | 0 | 5 | 1 | Por verificar |
| `verif_corrida` | 2 | 0 | 2 | 1 | Por verificar |
| `verif_de_longitud` | 2 | 0 | 2 | 1 | Por verificar |
| `este_m` | 3 | 0 | 3 | 1 | Por verificar |
| `norte_m` | 3 | 0 | 3 | 1 | Por verificar |
| `elevacion_msnm` | 3 | 0 | 3 | 1 | Por verificar |
| `tipo_de_ensayo` | 2 | 0 | 2 | 1 | Por verificar |
| `diametro_taladro_nominacion` | 3 | 0 | 3 | 1 | Por verificar |
| `d_mm` | 3 | 0 | 3 | 1 | Por verificar |
| `litologia_1` | 3 | 0 | 3 | 1 | Por verificar |
| `litologia_2` | 2 | 0 | 2 | 1 | Por verificar |
| `litologia_3` | 2 | 0 | 2 | 1 | Por verificar |
| `tipo_litologico` | 3 | 0 | 3 | 1 | Por verificar |
| `factor_k` | 3 | 0 | 3 | 1 | Por verificar |
| `p_instr_kn` | 3 | 0 | 3 | 1 | Por verificar |
| `tipo_rotura_code` | 2 | 0 | 2 | 1 | Por verificar |
| `direccion_rotura_code` | 2 | 0 | 2 | 1 | Por verificar |
| `is_mpa` | 3 | 0 | 3 | 1 | Por verificar |
| `fact_corr` | 2 | 0 | 2 | 1 | Por verificar |
| `is_50_mpa` | 3 | 0 | 3 | 1 | Por verificar |
| `ucs` | 3 | 0 | 3 | 1 | Por verificar |
| `isrm_indice_r` | 3 | 0 | 3 | 1 | Por verificar |
| `observaciones` | 1 | 0 | 1 | 1 | Por verificar |
| `ensayo_bd` | 2 | 0 | 2 | 1 | Por verificar |
| **Total** | **95** | **0** | **95** | **35** | |

---

## 3. HOJAS DE COLUMNA

### 5.1 Identificación y Metadatos de Campaña

#### `campana` — Año de Campaña Geotécnica

- **Columna en BD:** `CampañaID` · **Tipo:** INT · **Nulable en BD:** NO · **Origen del valor:** Excel / Collar
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `campana.OBL.1` | Campo Campaña obligatorio en planilla PLT | Revisión Excel (Backend) | Siempre (en todo ensayo) | `VACIO` · Registra anomalía en auditoría | validator_plt_regulares.py:501-502 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `campana.RNG.1` | Año de campaña válido en rango geológico [2000, 2035] | Revisión Excel (Backend) | Siempre que Campaña esté presente | `ALERTA` · Registra anomalía en auditoría | validator_plt_regulares.py:503-504 | PLT-DAT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `campana.CON.1` | Concordancia temporal entre Campaña y Fecha de ensayo | Revisión Excel (Backend) | Si Campaña y Fecha parseable están presentes | `ADVERTENCIA` · Registra anomalía si desfase > 12 meses | validator_plt_regulares.py:514-524 | PLT-DAT-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En el frontend React la campaña se hereda del collar de solo lectura (`pltColumns.tsx:85`), mientras que en Excel se audita explícitamente en cada fila.
- Comentario: 

**Por verificar:**
- Confirmar si la tolerancia de 12 meses hacia el año siguiente debe mantenerse o ajustarse a 6 meses.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `fecha` — Fecha de Realización del Ensayo

- **Columna en BD:** `FechaEnsayo` · **Tipo:** DATE · **Nulable en BD:** SÍ · **Origen del valor:** Digitación manual
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `fecha.OBL.1` | Campo Fecha obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:507-508 / mandatoryRules.ts:117, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `fecha.FMT.1` | Formato de fecha válido y parseable (YYYY-MM-DD / DD/MM/YYYY) | Revisión Excel (Backend) | Si fecha no está vacía | `ALERTA` · Registra formato inválido | validator_plt_regulares.py:509-510 | PLT-DAT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `fecha.LIM.1` | Fecha de ensayo no puede ser posterior a la fecha actual | Revisión Excel (Backend) | Si fecha es parseable | `ALERTA` · Fecha futura prohibida | validator_plt_regulares.py:512-513 | PLT-DAT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `fecha.CON.1` | Concordancia con año de campaña (tolerancia 12 meses) | Revisión Excel (Backend) | Si año de fecha difiere de campaña | `ADVERTENCIA` · Desfase temporal | validator_plt_regulares.py:514-524 | PLT-DAT-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El frontend cuenta con selector nativo `<input type='date'>` (`pltColumns.tsx:113`), lo que restringe el formato pero no valida fecha futura en tiempo real antes de guardar.
- Comentario: 

**Por verificar:**
- Verificar si se debe bloquear en UI la selección de fechas futuras con `max={today}`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `taladro` — Código Identificador del Sondaje

- **Columna en BD:** `SondajeID` · **Tipo:** INT · **Nulable en BD:** SÍ · **Origen del valor:** Contexto / Excel
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `taladro.OBL.1` | Campo Taladro obligatorio | Revisión Excel (Backend) | Siempre | `VACIO` · Registra anomalía | validator_plt_regulares.py:491-492 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `taladro.CRU.1` | Taladro debe existir en la base de datos de logueo (LGG) | Auditoría Geomecánica (Backend) | En modo auditoría cruzada | `ALERTA` · Taladro no encontrado en LGG | validator_plt_regulares.py:758-761 | PLT-LGG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En la interfaz React el taladro es fijo según el sondaje seleccionado (`collar.name`), por lo que no es editable en la grilla.
- Comentario: 

**Por verificar:**
- Comprobar si en importación masiva de Excel se procesan archivos multi-taladro.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `nro_muestra` — Identificador Único de la Muestra PLT

- **Columna en BD:** `CodigoMuestra / NroMuestra` · **Tipo:** VARCHAR(20) · **Nulable en BD:** NO · **Origen del valor:** Digitación manual / Autogenerado
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `nro_muestra.OBL.1` | Campo Nro Muestra obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:493-494 / mandatoryRules.ts:118, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `nro_muestra.DUP.1` | Detección de muestra duplicada dentro del mismo taladro | Revisión Excel (Backend) | Dataset completo | `ALERTA` · Muestra duplicada | validator_plt_regulares.py:376-385 | PLT-DUP-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El frontend genera correlativos tipo `M01`, `M02` (`usePltState.ts:180`), pero no tiene regla QAQC reactiva para advertir duplicados si el usuario los edita manualmente.
- Comentario: 

**Por verificar:**
- Evaluar incorporación de validación de unicidad de muestra en cliente antes del envío.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `nro_caja` — Número o Rango de Caja Portatestigo

- **Columna en BD:** `NroCaja` · **Tipo:** VARCHAR(10) · **Nulable en BD:** SÍ · **Origen del valor:** Digitación manual
- **Cobertura:** Obligatoriedad (Opcional) · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 1 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `nro_caja.OBL.1` | Campo Nro Caja obligatorio | Revisión Excel / Frontend | Eliminada (el campo vacío no bloquea guardado en BD) | `—` · Sin bloqueo | `evaluators/plt.py` / `validator_plt_regulares.py:497` | PLT-MAN-001 | Eliminada | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Permite guardar ensayos en BD aun sin número de caja registrado. |
| `nro_caja.FMT.1` | Formato de caja válido: entero positivo o rango (ej. 34-35) | Revisión Excel / Frontend | Si caja no está vacía | `ALERTA` · Formato de caja inválido | validator_plt_regulares.py:497-498 | PLT-CAJ-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En UI la columna tiene tipo `number` (`pltColumns.tsx:169`), lo que dificulta la entrada de rangos como `34-35` en interfaz gráfica.
- Comentario: 

**Por verificar:**
- Confirmar si en frontend debe cambiarse de tipo `number` a `text` para permitir rangos válidos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `ejecutadoPor` — Geotécnico o Técnico Responsable del Ensayo

- **Columna en BD:** `EjecutadoPor` · **Tipo:** VARCHAR(15) · **Nulable en BD:** SÍ · **Origen del valor:** Digitación manual
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ejecutadoPor.OBL.1` | Campo Ejecutado por obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:677-679 / mandatoryRules.ts:147, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No existe catálogo cerrado de técnicos o validación contra tabla de geólogos en backend ni frontend.
- Comentario: 

**Por verificar:**
- Consultar si se debe vincular con la tabla `dbo.Geotecnicos`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 5.2 Corridas e Intervalos Métricos

#### `corrida_desde` — Profundidad Inicial de Corrida Perforada

- **Columna en BD:** `CorridaDesde_m` · **Tipo:** NUMERIC(8, 3) · **Nulable en BD:** SÍ · **Origen del valor:** Excel / Autocompletado LGG
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `corrida_desde.OBL.1` | Campo Corrida Desde obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:531-532 / mandatoryRules.ts:120, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida_desde.LIM.1` | Corrida Desde no puede ser negativa (`corrida_desde >= 0`) | Revisión Excel (Backend) | Si corrida_desde no está vacía | `ALERTA` · Valor negativo prohibido | validator_plt_regulares.py:533-535 | PLT-GEO-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida_desde.CRU.1` | Corrida Desde debe coincidir con inicio de corrida en LGG | Auditoría Geomecánica (Backend) | En modo auditoría cruzada con LGG | `ALERTA` · Corrida no existe en LGG | validator_plt_regulares.py:776-778 | PLT-LGG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El frontend autocompleta `corrida_desde` a partir del `from_m` si encuentra match en corridas cargadas (`usePltState.ts:94-96`).
- Comentario: 

**Por verificar:**
- Verificar comportamiento cuando la muestra cae exactamente en el límite entre dos corridas.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `corrida_hasta` — Profundidad Final de Corrida Perforada

- **Columna en BD:** `CorridaHasta_m` · **Tipo:** NUMERIC(8, 3) · **Nulable en BD:** SÍ · **Origen del valor:** Excel / Autocompletado LGG
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `corrida_hasta.OBL.1` | Campo Corrida Hasta obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:536-537 / mandatoryRules.ts:121, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida_hasta.LIM.1` | Corrida Hasta debe ser estrictamente mayor a Corrida Desde | Revisión Excel (Backend) | Si ambas cotas están presentes | `ALERTA` · Corrida Hasta <= Corrida Desde | validator_plt_regulares.py:538-540 | PLT-GEO-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `corrida_hasta.CRU.1` | Cota final de corrida debe coincidir con corrida de LGG | Auditoría Geomecánica (Backend) | Cruce con LGG activo | `ADVERTENCIA` · Discrepancia cota final vs LGG (>0.05m) | validator_plt_regulares.py:785-789 | PLT-LGG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Backend tolera 5 cm de discrepancia con LGG antes de emitir advertencia.
- Comentario: 

**Por verificar:**
- Confirmar si la tolerancia de 0.05m es la norma operativa oficial.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `long_de_corrida_m` — Longitud Calculada de Corrida Perforada

- **Columna en BD:** `LongCorrida_m` · **Tipo:** NUMERIC(8, 3) · **Nulable en BD:** SÍ · **Origen del valor:** Fórmula (Corrida Hasta - Corrida Desde)
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `long_de_corrida_m.CAL.1` | Consistencia matemática: `Long. Corrida == Corrida Hasta - Corrida Desde` | Revisión Excel (Backend) | Si cotas de corrida están presentes | `ALERTA` · Discrepancia de longitud (>0.02m) | validator_plt_regulares.py:566-573 | PLT-GEO-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `long_de_corrida_m.TRN.1` | Autocálculo reactivo en interfaz cliente de solo lectura | Motor Reactivo (Frontend) | Al modificar c_desde o c_hasta | Informativo · Actualiza celda automáticamente | usePltState.ts:115 | PLT-GEO-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia de 2 cm en backend para mitigar errores de redondeo de punto flotante de Excel.
- Comentario: 

**Por verificar:**
- Validar si la celda debe ser siempre de solo lectura en el Excel exportado.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `from_m` — Profundidad Inicial de la Muestra PLT

- **Columna en BD:** `From_m` · **Tipo:** NUMERIC(8, 3) · **Nulable en BD:** SÍ · **Origen del valor:** Digitación manual
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `from_m.OBL.1` | Campo From obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:541-542 / mandatoryRules.ts:122, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `from_m.LIM.1` | Profundidad From no puede ser negativa (`From >= 0`) | Revisión Excel / Frontend QAQC | Siempre | `ALERTA` · From negativo inválido | validator_plt_regulares.py:543-545 / qaQcRules.ts:594-607 | PLT-GEO-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `from_m.DUP.1` | Mismo tramo físico ensayado más de una vez en el taladro | Revisión Excel (Backend) | Dataset completo | `ALERTA` · Tramo duplicado | validator_plt_regulares.py:388-397 | PLT-DUP-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `from_m.TOP.1` | Detección de tramos de muestras solapados o cruzados | Revisión Excel (Backend) | Dataset completo (tolerancia 5mm) | `ALERTA` · Tramos cruzados | validator_plt_regulares.py:404-416 | PLT-TOP-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `from_m.CNT.1` | Contención geométrica de muestra dentro de la corrida PLT | Revisión Excel (Backend) | Si cotas de muestra y corrida presentes | `ALERTA` · Muestra excede corrida PLT | validator_plt_regulares.py:552-557 | PLT-CNT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `from_m.CRU.1` | Contención geométrica de muestra dentro de corrida LGG | Auditoría Geomecánica / QAQC | Cruce con LGG activo | `ALERTA` / `CRITICA` · Muestra fuera de corrida LGG | validator_plt_regulares.py:767-775 / qaQcRules.ts:668-686 | PLT-LGG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tanto el backend como el QAQC del frontend auditan la contención en corrida, asegurando que ninguna muestra quede en el aire.
- Comentario: 

**Por verificar:**
- Confirmar si la tolerancia de 5mm en cruce de tramos es adecuada para irregularidades de corte de testigo.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `to_m` — Profundidad Final de la Muestra PLT

- **Columna en BD:** `To_m` · **Tipo:** NUMERIC(8, 3) · **Nulable en BD:** SÍ · **Origen del valor:** Digitación manual
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `to_m.OBL.1` | Campo To obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:546-547 / mandatoryRules.ts:123, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `to_m.LIM.1` | Profundidad To debe ser estrictamente mayor a From | Revisión Excel / Frontend QAQC | Siempre | `ALERTA` / `CRITICA` · To <= From | validator_plt_regulares.py:548-550 / qaQcRules.ts:594-607 | PLT-GEO-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `to_m.CNT.1` | Cota To contenida dentro del límite superior de la corrida PLT | Revisión Excel (Backend) | Si cotas presentes | `ALERTA` · Muestra excede corrida PLT | validator_plt_regulares.py:552-557 | PLT-CNT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `to_m.CRU.1` | Cota To contenida dentro de corrida en LGG | Auditoría Geomecánica (Backend) | Cruce con LGG activo | `ALERTA` · Muestra fuera de corrida LGG | validator_plt_regulares.py:767-775 | PLT-LGG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Regla estricta: `To > From` tanto en backend como frontend.
- Comentario: 

**Por verificar:**
- Verificar si se permite que `To - From` sea menor a 5 cm en casos de testigos rotos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `long_de_muestra_mm` — Longitud Físico-Métrica de Muestra en Milímetros

- **Columna en BD:** `LongMuestra_mm` · **Tipo:** NUMERIC(8, 2) · **Nulable en BD:** SÍ · **Origen del valor:** Fórmula `(To - From) * 1000` / Medida
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `long_de_muestra_mm.OBL.1` | Campo Longitud de Muestra obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:594-596 / mandatoryRules.ts:125, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `long_de_muestra_mm.LIM.1` | Longitud de muestra estrictamente positiva (`L > 0`) | Revisión Excel (Backend) | Siempre | `ALERTA` · Longitud <= 0 prohibida | validator_plt_regulares.py:597-599 | PLT-DIM-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `long_de_muestra_mm.TRN.1` | Autocálculo reactivo en UI a partir de cotas `(To - From) * 1000` | Motor Reactivo (Frontend) | Al escribir From o To | Informativo · Autocalcula mm | usePltState.ts:114 | PLT-DIM-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `long_de_muestra_mm.ESB.1` | Criterio de esbeltez estándar ISRM: `L >= 0.5 * D` | Revisión Excel (Backend) | Si L y D presentes | `ALERTA` · Testigo no cumple esbeltez | validator_plt_regulares.py:618-621 | PLT-DIM-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `long_de_muestra_mm.MIN.1` | Restricción crítica en frontend: Testigo menor a un diámetro (`L < D`) | Motor QAQC (Frontend) | Si L y D presentes | `ADVERTENCIA` · Testigo menor a un diámetro | qaQcRules.ts:730-743 | PLT-DIM-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Discrepancia de criterio: Backend exige `L >= 0.5 * D` (norma ISRM estándar diametral), mientras que el QAQC frontend advierte si `L < D` (norma estricta de laboratorio).
- Comentario: 

**Por verificar:**
- Definir si se unifica el criterio en `L >= 0.5 * D` o se mantiene la advertencia estricta en `L < D`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `verif_corrida` — Verificación de Contención en Corrida

- **Columna en BD:** `MuestraValidaAncho` · **Tipo:** BIT / VARCHAR(10) · **Nulable en BD:** SÍ · **Origen del valor:** Fórmula lógica OK / ERROR
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `verif_corrida.CAL.1` | Concordancia entre texto reportado y contención física real | Revisión Excel (Backend) | Si cotas presentes | `ALERTA` · Texto incongruente con geometría | validator_plt_regulares.py:558-565 | PLT-VER-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `verif_corrida.TRN.1` | Autocálculo reactivo de estado OK / Error en grilla UI | Motor Reactivo (Frontend) | Reactivo en celda | Informativo · Muestra ícono Check/X | usePltState.ts:118 / pltColumns.tsx:206-220 | PLT-VER-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En Excel es columna de texto (`OK` / `ERROR`), mientras que en UI es un tooltip con ícono dinámico verde/rojo.
- Comentario: 

**Por verificar:**
- Confirmar persistencia en BD como booleano.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `verif_de_longitud` — Verificación de Longitud y Esbeltez del Testigo

- **Columna en BD:** `MuestraValidaLong` · **Tipo:** BIT / VARCHAR(10) · **Nulable en BD:** SÍ · **Origen del valor:** Fórmula lógica OK / CORTO
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `verif_de_longitud.CAL.1` | Concordancia con criterio de esbeltez ISRM (`L >= 0.5 * D`) | Revisión Excel (Backend) | Si L y D presentes | `ALERTA` · Estado incongruente con fórmula ISRM | validator_plt_regulares.py:618-627 | PLT-DIM-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `verif_de_longitud.TRN.1` | Autocálculo reactivo en UI (`L > D` -> OK, else Error) | Motor Reactivo (Frontend) | Reactivo en celda | Informativo · Ícono Check/X en grilla | usePltState.ts:143 / pltColumns.tsx:419-433 | PLT-DIM-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Discrepancia entre fórmula backend (`0.5*D`) y UI frontend (`1.0*D`). Documentada en ficha.
- Comentario: 

**Por verificar:**
- Decidir si la verificación UI debe sincronizarse con `0.5*D` de la norma ISRM.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 5.3 Coordenadas Espaciales del Ensayo

#### `este_m` — Coordenada UTM Este del Ensayo

- **Columna en BD:** `CoordenadaEste` · **Tipo:** NUMERIC(10, 4) · **Nulable en BD:** SÍ · **Origen del valor:** Excel / Collar
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `este_m.OBL.1` | Coordenada Este obligatoria | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:575-577 / mandatoryRules.ts:126, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `este_m.RNG.1` | Coordenada Este estrictamente positiva (`Este > 0`) | Revisión Excel (Backend) | Si este está presente | `ALERTA` · Este <= 0 prohibido | validator_plt_regulares.py:578-580 | PLT-COO-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `este_m.PROX.1` | Proximidad espacial respecto al collar del taladro (<= 500m) | Motor QAQC (Frontend) | Si collar_este disponible | `ADVERTENCIA` · Ensayo alejado > 500m del collar | qaQcRules.ts:757-770 | PLT-COO-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Frontend inicializa con el collar este (`usePltState.ts:186`).
- Comentario: 

**Por verificar:**
- Comprobar si en taladros desviados profundos el Este puede alejarse más de 500m.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `norte_m` — Coordenada UTM Norte del Ensayo

- **Columna en BD:** `CoordenadaNorte` · **Tipo:** NUMERIC(11, 4) · **Nulable en BD:** SÍ · **Origen del valor:** Excel / Collar
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `norte_m.OBL.1` | Coordenada Norte obligatoria | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:581-583 / mandatoryRules.ts:127, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `norte_m.RNG.1` | Coordenada Norte estrictamente positiva (`Norte > 0`) | Revisión Excel (Backend) | Si norte está presente | `ALERTA` · Norte <= 0 prohibido | validator_plt_regulares.py:584-586 | PLT-COO-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `norte_m.PROX.1` | Proximidad espacial respecto al collar del taladro (<= 500m) | Motor QAQC (Frontend) | Si collar_norte disponible | `ADVERTENCIA` · Ensayo alejado > 500m del collar | qaQcRules.ts:772-785 | PLT-COO-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Mismo comportamiento de proximidad que en coordenada Este.
- Comentario: 

**Por verificar:**
- Verificar umbral de 500m en taladros sub-horizontales.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `elevacion_msnm` — Elevación Topográfica Z (msnm)

- **Columna en BD:** `Elevacion` · **Tipo:** NUMERIC(8, 2) · **Nulable en BD:** SÍ · **Origen del valor:** Excel / Collar
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `elevacion_msnm.OBL.1` | Elevación Z obligatoria | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:587-589 / mandatoryRules.ts:128, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `elevacion_msnm.RNG.1` | Elevación Z estrictamente positiva (`Elevacion > 0`) | Revisión Excel (Backend) | Si elevación presente | `ALERTA` · Cota Z <= 0 prohibida | validator_plt_regulares.py:590-592 | PLT-COO-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `elevacion_msnm.PROX.1` | Diferencia de cota con respecto al collar (<= 2500m) | Motor QAQC (Frontend) | Si collar_cota disponible | `ADVERTENCIA` · Desfase altimétrico > 2500m | qaQcRules.ts:787-800 | PLT-COO-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El collar_cota se inicializa por defecto en UI (`usePltState.ts:188`).
- Comentario: 

**Por verificar:**
- Comprobar rango altimétrico de la operación (ej. 3500 - 4600 msnm).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 5.4 Especificaciones Físicas y Broca

#### `tipo_de_ensayo` — Modalidad de Ensayo de Carga Puntual

- **Columna en BD:** `TipoEnsayoPLT_ID` · **Tipo:** INT FK · **Nulable en BD:** SÍ · **Origen del valor:** Selector de catálogo
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_de_ensayo.OBL.1` | Tipo de Ensayo obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:600-602 / mandatoryRules.ts:129, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_de_ensayo.CAT.1` | Pertenencia a catálogo oficial: D (Diametral), A (Axial), B (Bloques) | Revisión Excel / Frontend UI | Siempre | `ALERTA` · Tipo no admitido | validator_plt_regulares.py:603-605 / pltColumns.tsx:265-272 | PLT-CAT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En frontend se ofrece opción 'I' (irregular), pero en backend se audita D, A, B.
- Comentario: 

**Por verificar:**
- Confirmar si los ensayos irregulares ('I') aplican a esta planilla o se canalizan por otro flujo.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `diametro_taladro_nominacion` — Nominación de Diámetro de Perforación

- **Columna en BD:** `DiametroID` · **Tipo:** INT FK · **Nulable en BD:** SÍ · **Origen del valor:** Selector de catálogo
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `diametro_taladro_nominacion.OBL.1` | Diámetro de taladro obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:606-608 / mandatoryRules.ts:130, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `diametro_taladro_nominacion.CAT.1` | Pertenencia al catálogo oficial (HQ, HQ3, NQ, PQ, BQ) | Revisión Excel / Frontend UI | Siempre | `ALERTA` · Nominación no admitida | validator_plt_regulares.py:609-611 / pltColumns.tsx:274-281 | PLT-CAT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `diametro_taladro_nominacion.TRN.1` | Sincronización automática bidireccional con `d_mm` | Motor Reactivo (Frontend) | Al seleccionar broca | Informativo · Autocompleta diámetro nominal en mm | usePltState.ts:74-81 | PLT-CAT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- HQ asigna 61.1 mm, NQ 47.6 mm, PQ 85.0 mm, BQ 36.5 mm automáticamente.
- Comentario: 

**Por verificar:**
- Validar si brocas métricas especiales requieren agregarse al catálogo.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `d_mm` — Diámetro Físico del Testigo en Milímetros

- **Columna en BD:** `Espesor_D_cm` · **Tipo:** NUMERIC(5, 2) · **Nulable en BD:** SÍ · **Origen del valor:** Digitación manual / Nominal
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `d_mm.OBL.1` | Diámetro D (mm) obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:612-614 / mandatoryRules.ts:135, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `d_mm.LIM.1` | Diámetro D estrictamente positivo (`D > 0`) | Revisión Excel / Frontend UI | Siempre | `ALERTA` · D <= 0 prohibido | validator_plt_regulares.py:615-617 / pltColumns.tsx:405-411 | PLT-DIM-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `d_mm.TRN.1` | Co-sincronización con código de nominación de broca | Motor Reactivo (Frontend) | Al editar D (mm) | Informativo · Sugiere nominación más cercana | usePltState.ts:77-81 | PLT-DIM-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En base de datos la columna física se almacena en centímetros (`Espesor_D_cm`).
- Comentario: 

**Por verificar:**
- Verificar la conversión de unidades (mm / 10) al persistir en base de datos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 5.5 Litología y Factor K

#### `litologia_1` — Litología Primaria (Lito 1)

- **Columna en BD:** `LitologiaID_1` · **Tipo:** INT FK · **Nulable en BD:** SÍ · **Origen del valor:** Selector / LGG
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `litologia_1.OBL.1` | Litología 1 obligatoria | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:633-635 / mandatoryRules.ts:131, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `litologia_1.CAT.1` | Pertenencia al catálogo litológico canónico SSOT (Ferrobamba / Chalcobamba) | Revisión Excel (Backend) | Siempre | `ALERTA` · Litología 1 no pertenece a catálogo | rules_plt_regulares.py:178-251, 257-404 | PLT-LIT-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `litologia_1.CRU.1` | Concordancia con litología de corrida en LGG | Auditoría Geomecánica / QAQC | Cruce con LGG activo | `ADVERTENCIA` · Discrepancia Lito 1 vs LGG | validator_plt_regulares.py:799-804 / qaQcRules.ts:688-706 | PLT-LGG-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Al escribir el tramo From/To en UI, la litología 1 se sugiere automáticamente desde LGG (`usePltState.ts:100`).
- Comentario: 

**Por verificar:**
- Confirmar precedencia entre Ferrobamba y Chalcobamba al auditar taladros con nomenclaturas mixtas.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `litologia_2` — Litología Secundaria (Lito 2)

- **Columna en BD:** `LitologiaID_2` · **Tipo:** INT FK · **Nulable en BD:** SÍ · **Origen del valor:** Selector / LGG
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `litologia_2.CAS.1` | Validación en cascada geomecánica (Lito 1-2-3) | Revisión Excel (Backend) | Si Lito 2 presente | `ALERTA` · Combinación litológica no reconocida | rules_plt_regulares.py:417-554 | PLT-LIT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `litologia_2.CRU.1` | Concordancia con Lito 2 en corrida de LGG | Auditoría Geomecánica (Backend) | Cruce con LGG activo | `ADVERTENCIA` · Roca L2 distinta a logueo | validator_plt_regulares.py:806-809 | PLT-LGG-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Lito 2 no es obligatoria (`mandatoryRules.ts:132`), pero si se omite resuelve con `-` en la cascada.
- Comentario: 

**Por verificar:**
- Verificar si la ausencia de Lito 2 debe autocompletar con el código de Lito 1 en intrusivos homogéneos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `litologia_3` — Litología Detallada (Lito 3)

- **Columna en BD:** `LitologiaID_3` · **Tipo:** INT FK · **Nulable en BD:** SÍ · **Origen del valor:** Selector / LGG
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `litologia_3.CAS.1` | Validación en cascada geomecánica (Lito 1-2-3) | Revisión Excel (Backend) | Si Lito 3 presente | `ALERTA` · Combinación litológica no reconocida | rules_plt_regulares.py:417-554 | PLT-LIT-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `litologia_3.CRU.1` | Concordancia con Lito 3 en corrida de LGG | Auditoría Geomecánica (Backend) | Cruce con LGG activo | `ADVERTENCIA` · Detalle L3 distinto a logueo | validator_plt_regulares.py:810-815 | PLT-LGG-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La discordancia en L3 se ignora si alguna capa reporta `-`, `NR` o `VARIOS`.
- Comentario: 

**Por verificar:**
- Confirmar si las opciones con barra oblicua (`DIO/1`, `MBX/VARIOS`) deben normalizarse siempre a guion bajo.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `tipo_litologico` — Grupo Geológico Mayor del Testigo

- **Columna en BD:** `TipoLitologico` · **Tipo:** VARCHAR(20) · **Nulable en BD:** SÍ · **Origen del valor:** Derivado / Cascada litológica
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_litologico.CAT.1` | Pertenencia a uno de los 5 grupos oficiales (INTRUSIVOS, SEDIMENTARIOS, METAMORFICAS, BRECHAS, ENDOSKARN) | Revisión Excel (Backend) | Siempre | `ALERTA` · Grupo geológico no reconocido | validator_plt_regulares.py:636-645 | PLT-LIT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_litologico.CON.1` | Concordancia entre grupo digitado y grupo oficial de la cascada litológica | Revisión Excel (Backend) | Si tipo está presente | `ADVERTENCIA` · Grupo no corresponde a la roca | validator_plt_regulares.py:649-656 | PLT-LIT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_litologico.TRN.1` | Asignación automática reactiva en UI mediante cascada geomecánica | Motor Reactivo (Frontend) | Al modificar L1, L2 o L3 | Informativo · Autocompleta grupo geológico | usePltState.ts:109, 133 | PLT-LIT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Compatibilidad especial: Se admite que Skarns sean clasificados indistintamente como Metamórficas o Intrusivos sin levantar alarma (`validator_plt_regulares.py:636-641`).
- Comentario: 

**Por verificar:**
- Alinear nombres singulares/plurales en la interfaz.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `factor_k` — Factor K de Conversión Geomecánica

- **Columna en BD:** `FactorK_ID / FactorK` · **Tipo:** NUMERIC(5, 2) · **Nulable en BD:** NO en catálogo · **Origen del valor:** Tabla SSOT / Cascada
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `factor_k.RNG.1` | Factor K dentro de rango físico razonable [5.0, 30.0] | Revisión Excel (Backend) | Si factor K presente | `ALERTA` · Factor K fuera de rango geomecánico | validator_plt_regulares.py:726-727 | PLT-CAL-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `factor_k.CAS.1` | Concordancia con el Factor K canónico asignado por la cascada litológica SSOT | Revisión Excel (Backend) | Si litología está en catálogo (tol. 0.05) | `ALERTA` · Factor K digitado difiere del valor canónico | validator_plt_regulares.py:728-732 | PLT-CAL-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `factor_k.TRN.1` | Autocompletado reactivo de Factor K canónico en tiempo real | Motor Reactivo (Frontend) | Al resolver cascada de Lito 1-2-3 | Informativo · Autocompleta K canónico | usePltState.ts:110, 134 | PLT-CAL-006 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En Chalcobamba `MZH/MZH/MZH` resuelve K=11.62, mientras que en Ferrobamba resuelve K=9.31 (`test_multi_project_plt.py:72-74`).
- Comentario: 

**Por verificar:**
- Confirmar que la detección de proyecto se realice siempre con éxito antes de auditar K.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 5.6 Parámetros del Ensayo y Ruptura

#### `p_instr_kn` — Carga de Ruptura Aplicada por el Manómetro (P en kN)

- **Columna en BD:** `FuerzaP_kN` · **Tipo:** NUMERIC(8, 4) · **Nulable en BD:** SÍ · **Origen del valor:** Medición manual
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `p_instr_kn.OBL.1` | Carga P (kN) obligatoria | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:659-660 / mandatoryRules.ts:136, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `p_instr_kn.LIM.1` | Fuerza P estrictamente positiva (`P > 0`) y dentro de rango operativo (`P <= 100 kN`) | Revisión Excel / Frontend QAQC | Siempre | `ALERTA` / `CRITICA` · Fuerza P inválida | validator_plt_regulares.py:661-663 / qaQcRules.ts:745-755 | PLT-CAR-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `p_instr_kn.REP.1` | Detección de carga P repetida continuamente en el taladro (posible copia) | Revisión Excel (Backend) | Dataset completo | `ADVERTENCIA` · Carga repetida continuamente | validator_plt_regulares.py:152-154 | PLT-CAR-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Frontend valida `0 < P <= 100 kN`; backend valida `P > 0`.
- Comentario: 

**Por verificar:**
- Confirmar si 100 kN es la capacidad nominal máxima de las prensas de campo de la mina.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `tipo_rotura_code` — Modo de Fracturamiento del Testigo

- **Columna en BD:** `TipoFracturaPLT_ID` · **Tipo:** INT FK · **Nulable en BD:** SÍ · **Origen del valor:** Selector de catálogo
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_rotura_code.OBL.1` | Tipo de Rotura obligatorio | Revisión Excel / Frontend | Siempre | `VACIO` · Bloquea guardado en UI | validator_plt_regulares.py:664-666 / mandatoryRules.ts:137, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_rotura_code.CAT.1` | Pertenencia a modos canónicos: M (Matriz), E (Estructura), C (Combinada) | Revisión Excel / Frontend QAQC | Siempre | `ALERTA` / `CRITICA` · Modo de rotura no admitido | validator_plt_regulares.py:667-669 / qaQcRules.ts:637-649 | PLT-CAT-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En base de datos existe relación foránea con `cat.TipoFracturaPLT` (`models.py:311`).
- Comentario: 

**Por verificar:**
- Comprobar si se admiten modos mixtos con guion o barra (`M-E`, `M/E`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `direccion_rotura_code` — Dirección Preferencial de Ruptura Geológica

- **Columna en BD:** `DireccionID` · **Tipo:** INT FK · **Nulable en BD:** SÍ · **Origen del valor:** Selector de catálogo
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `direccion_rotura_code.OBL.1` | Dirección de rotura obligatoria si el modo no es 'M' (Matriz) | Revisión Excel / Frontend | Si tipo_rotura != 'M' | `VACIO` · Dirección obligatoria | validator_plt_regulares.py:670-673 / mandatoryRules.ts:138, 420-435 | PLT-MAN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `direccion_rotura_code.CAT.1` | Pertenencia al catálogo oficial (Pa: Paralela, Pe: Perpendicular, NA: No Aplica) | Revisión Excel (Backend) | Siempre | `ALERTA` · Dirección no admitida | validator_plt_regulares.py:674-676 | PLT-CAT-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Si la rotura es por matriz ('M'), la dirección no es exigida obligatoriamente.
- Comentario: 

**Por verificar:**
- Confirmar si para rotura 'M' debe autocompletarse con 'NA'.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 5.7 Índices Mecánicos Calculados

#### `is_mpa` — Índice de Carga Puntual No Corregido (Is en MPa)

- **Columna en BD:** `Is_MPa` · **Tipo:** NUMERIC(8, 4) · **Nulable en BD:** SÍ · **Origen del valor:** Fórmula `(P * 1000) / D^2`
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `is_mpa.CAL.1` | Consistencia matemática de fórmula: `Is == (P * 1000) / D^2` | Revisión Excel (Backend) | Si P y D están presentes | `ALERTA` · Is difiere de fórmula | validator_plt_regulares.py:688-697 | PLT-CAL-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `is_mpa.TRN.1` | Autocálculo reactivo en tiempo real con redondeo a 2 decimales | Motor Reactivo (Frontend) | Al ingresar P o D | Informativo · Autocompleta Is | usePltState.ts:147, 154 | PLT-CAL-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `is_mpa.ERR.1` | Detección de celdas corruptas con errores de Excel (#VALUE!, #REF!, #DIV/0!) | Revisión Excel (Backend) | Al parsear archivo Excel | `ALERTA` · Error de celda en Excel | validator_plt_regulares.py:56 | PLT-CAL-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tolerancia de 0.05 MPa en backend para evitar falsas alarmas por redondeos intermedios.
- Comentario: 

**Por verificar:**
- Validar si la celda debe ser siempre bloqueada contra edición en Excel.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `fact_corr` — Factor de Corrección por Tamaño de Testigo (F)

- **Columna en BD:** `FactorCorr / FactorF` · **Tipo:** NUMERIC(7, 4) · **Nulable en BD:** SÍ · **Origen del valor:** Fórmula `(D / 50)^0.45`
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `fact_corr.CAL.1` | Consistencia matemática de fórmula: `Fact. Corr == (D / 50)^0.45` | Revisión Excel (Backend) | Si D > 0 | `ALERTA` · Factor F difiere de fórmula | validator_plt_regulares.py:698-707 | PLT-CAL-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `fact_corr.TRN.1` | Autocálculo reactivo en tiempo real con redondeo a 3 decimales | Motor Reactivo (Frontend) | Al ingresar D (mm) | Informativo · Autocompleta Fact. Corr | usePltState.ts:148, 155 | PLT-CAL-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Para HQ (61.1 mm) el factor F teórico es aproximadamente 1.094.
- Comentario: 

**Por verificar:**
- Comprobar consistencia de 3 decimales en exportación Excel.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `is_50_mpa` — Índice Normalizado a Diámetro de 50 mm (Is(50) en MPa)

- **Columna en BD:** `Is50_MPa` · **Tipo:** NUMERIC(8, 4) · **Nulable en BD:** SÍ · **Origen del valor:** Fórmula `Is * Fact. Corr`
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `is_50_mpa.CAL.1` | Consistencia matemática de fórmula: `Is(50) == Is * Fact.Corr` | Revisión Excel (Backend) | Si Is y F están presentes | `ALERTA` · Is(50) difiere de fórmula | validator_plt_regulares.py:708-719 | PLT-CAL-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `is_50_mpa.RNG.1` | Rango de alerta para valores anómalos de Is(50) (`0 < Is(50) <= 25 MPa`) | Motor QAQC (Frontend) | Si Is(50) presente | `ADVERTENCIA` · Is(50) fuera de rango operacional | qaQcRules.ts:609-621 | PLT-CAL-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `is_50_mpa.TRN.1` | Autocálculo reactivo con precisión flotante continua | Motor Reactivo (Frontend) | Reactivo en celda | Informativo · Autocompleta Is(50) | usePltState.ts:149, 158 | PLT-CAL-004 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- En versiones anteriores redondeos tempranos causaban discrepancias de 0.01 MPa; corregido mediante cálculo en doble precisión en UI.
- Comentario: 

**Por verificar:**
- Confirmar que no existan más diferencias entre frontend y backend.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `ucs` — Resistencia a la Compresión Uniaxial Calculada (UCS en MPa)

- **Columna en BD:** `UCS_MPa` · **Tipo:** NUMERIC(9, 3) · **Nulable en BD:** SÍ · **Origen del valor:** Fórmula `Is(50) * Factor K`
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ucs.CAL.1` | Consistencia matemática de fórmula: `UCS == Is(50) * Factor K` | Revisión Excel (Backend) | Si Is(50) y K presentes | `ALERTA` · UCS difiere de fórmula | validator_plt_regulares.py:734-743 | PLT-CAL-007 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `ucs.RNG.1` | Rango admisible geomecánico de UCS (`0 < UCS <= 400 MPa`) | Motor QAQC (Frontend) | Si UCS presente | `CRITICA` · UCS fuera de límites físicos | qaQcRules.ts:623-635 | PLT-CAL-007 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `ucs.TRN.1` | Autocálculo reactivo en tiempo real con 2 decimales | Motor Reactivo (Frontend) | Reactivo en celda | Informativo · Autocompleta UCS | usePltState.ts:151, 161 | PLT-CAL-007 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El frontend bloquea con severidad `CRITICA` si UCS excede 400 MPa, ya que ninguna roca supera ese umbral físico.
- Comentario: 

**Por verificar:**
- Confirmar si en backend debe agregarse un límite superior semejante.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `isrm_indice_r` — Clasificación Cualitativa de Resistencia ISRM (R0 a R6)

- **Columna en BD:** `ResistenciaISRM_ID` · **Tipo:** INT FK · **Nulable en BD:** SÍ · **Origen del valor:** Escala ISRM según UCS
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `isrm_indice_r.CAL.1` | Concordancia entre grado ISRM reportado y rango oficial de UCS | Revisión Excel (Backend) | Si UCS está disponible | `ALERTA` · Grado ISRM no coincide con UCS | validator_plt_regulares.py:744-754 | PLT-CAL-008 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `isrm_indice_r.CRU.1` | Discrepancia geomecánica contra dureza visual estimada en campo en LGG | Auditoría Geomecánica / QAQC | Cruce con LGG activo (discrepancia > 1 grado) | `ADVERTENCIA` · Dureza PLT vs campo difiere | validator_plt_regulares.py:816-824 / qaQcRules.ts:708-728 | PLT-LGG-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `isrm_indice_r.TRN.1` | Clasificación automática reactiva en UI (Suelo, R0, R1, R2, R3, R4, R5, R6) | Motor Reactivo (Frontend) | Reactivo al cambiar UCS | Informativo · Asigna grado ISRM | usePltState.ts:34-43, 162 | PLT-CAL-008 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Tanto backend como frontend toleran 1 grado de diferencia geológica entre campo (ISRM manual) y ensayo de laboratorio (UCS medido).
- Comentario: 

**Por verificar:**
- Verificar si discrepancias de 2 o más grados deben escalar a alerta crítica.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 5.8 Observaciones y Metadatos de BD

#### `observaciones` — Observaciones Geotécnicas Adicionales

- **Columna en BD:** `Observaciones` · **Tipo:** VARCHAR(300) · **Nulable en BD:** SÍ · **Origen del valor:** Digitación libre
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `observaciones.OPC.1` | Campo observaciones opcional | Revisión Excel / Frontend | Opcional | Informativo · Texto libre hasta 300 caracteres | pltColumns.tsx:562-566 / mandatoryRules.ts:148 | GEN-BD-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No se aplican reglas de validación semántica sobre el texto libre.
- Comentario: 

**Por verificar:**
- Comprobar longitud máxima de 300 caracteres en la columna física de base de datos.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `ensayo_bd` — Restricciones de Integridad Física en Base de Datos para EnsayoPLT

- **Columna en BD:** `plt.EnsayoPLT (Tabla completa)` · **Tipo:** TABLE · **Nulable en BD:** Múltiples · **Origen del valor:** SQL Server (Esquema plt)
- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔
- **Avance:** 0 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ensayo_bd.GEN.1` | Restricciones de integridad física, claves primarias y foráneas en `plt.EnsayoPLT` | Base de Datos (SQL Server) | Al persistir registro | `BLOQUEO` · Violación de integridad física o clave foránea | models.py:300-346 | GEN-BD-005 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `ensayo_bd.TRN.1` | Motor reactivo cliente de cálculo, normalización y autocompletado inteligente | Motor Reactivo (Frontend) | En tiempo real en la grilla | Informativo · Autocalcula 10 parámetros | usePltState.ts:45-173 | PLT-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La tabla de base de datos reside en el esquema dedicado `plt.EnsayoPLT` con claves foráneas hacia catálogos maestros (`cat.TipoEnsayoPLT`, `cat.TipoFracturaPLT`, `cat.FactorK_PLT`).
- Comentario: 

**Por verificar:**
- Verificar si la migración de base de datos contempla campos de auditoría de usuario y fecha de modificación.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

## APÉNDICE A: FICHAS TÉCNICAS ATÓMICAS (DETALLE DE IMPLEMENTACIÓN)

> Este apéndice documenta el 100% de las reglas atómicas aplicables a los Ensayos PLT, detallando su manifestación exacta en cada capa del sistema, tests asociados y decisiones técnicas acopladas.

---

### Ficha GEN-BD-005: Restricciones de Integridad Física en Base de Datos para plt.EnsayoPLT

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

---

### Ficha PLT-CAJ-001: Validación de Formato y Valor Positivo de Nro de Caja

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

---

### Ficha PLT-CAL-001: Detección de Errores de Celda de Excel (#VALUE!, #REF!, #DIV/0!)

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

---

### Ficha PLT-CAL-002: Consistencia Matemática de Índice de Carga Puntual Is (P*1000 / D^2)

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

---

### Ficha PLT-CAL-003: Consistencia Matemática de Factor de Corrección F (D / 50)^0.45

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

---

### Ficha PLT-CAL-004: Consistencia Matemática de Is(50) y Detección de Valores Anómalos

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

---

### Ficha PLT-CAL-005: Rango Físico Admisible de Factor K [5.0 a 30.0]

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

---

### Ficha PLT-CAL-006: Asignación de Factor K Canónico por Cascada Litológica SSOT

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

---

### Ficha PLT-CAL-007: Consistencia Matemática de Resistencia a Compresión Simple UCS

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

---

### Ficha PLT-CAL-008: Concordancia entre Grado de Resistencia ISRM y UCS Calculado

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

---

### Ficha PLT-CAR-001: Fuerza de Carga P Estrictamente Positiva y en Rango Operacional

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

---

### Ficha PLT-CAR-002: Detección de Carga P Repetida Continuamente (Copia de Laboratorio)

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

---

### Ficha PLT-CAT-001: Catálogo Oficial de Tipos de Ensayo (D, A, B)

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

---

### Ficha PLT-CAT-002: Catálogo Oficial de Diámetros de Perforación (HQ, HQ3, NQ, PQ, BQ)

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

---

### Ficha PLT-CAT-003: Catálogo Oficial de Modos de Rotura (M, E, C)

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

---

### Ficha PLT-CAT-004: Catálogo Oficial de Dirección de Rotura (Pa, Pe, NA)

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

---

### Ficha PLT-CNT-001: Contención Geométrica de Muestra Dentro de Corrida PLT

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

---

### Ficha PLT-COO-001: Rango Numérico Válido de Coordenadas UTM y Elevación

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

---

### Ficha PLT-COO-002: Proximidad Espacial de Coordenadas PLT Respecto al Collar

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

---

### Ficha PLT-DAT-001: Validación de Formato y Parseo de Fecha de Ensayo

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

---

### Ficha PLT-DAT-002: Restricción de Fecha Futura en Ensayo de Laboratorio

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

---

### Ficha PLT-DAT-003: Validación de Rango Temporal de Año de Campaña [2000 - 2035]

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

---

### Ficha PLT-DAT-004: Concordancia entre Año de Campaña y Fecha de Ensayo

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

---

### Ficha PLT-DIM-001: Diámetro de Testigo D Estrictamente Positivo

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

---

### Ficha PLT-DIM-002: Longitud de Muestra L Estrictamente Positiva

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

---

### Ficha PLT-DIM-003: Criterio de Esbeltez Estándar ISRM (L >= 0.5 * D en Ensayo Diametral)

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

---

### Ficha PLT-DIM-004: Restricción Crítica de Testigo Menor a un Diámetro (L < D)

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

---

### Ficha PLT-DUP-001: Detección de Muestra Duplicada en el Sondaje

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

---

### Ficha PLT-DUP-002: Detección de Mismo Intervalo Físico Ensayado Múltiples Veces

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

---

### Ficha PLT-GEO-001: Coherencia Geométrica de Muestra (From < To y Límites Positivos)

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

---

### Ficha PLT-GEO-002: Coherencia de Corrida PLT (Corrida Desde < Corrida Hasta)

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

---

### Ficha PLT-GEO-003: Discrepancia en Longitud de Corrida (Hasta − Desde)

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

---

### Ficha PLT-LGG-001: Verificación de Existencia de Corrida PLT en Logueo General LGG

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

---

### Ficha PLT-LGG-002: Contención Geométrica de Muestra PLT en Corridas de LGG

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

---

### Ficha PLT-LGG-003: Discrepancia en Cotas Métricas de Corrida PLT vs LGG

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

---

### Ficha PLT-LGG-004: Discrepancia en Combinación Litológica Muestra PLT vs LGG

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

---

### Ficha PLT-LGG-005: Discrepancia Geomecánica entre Dureza ISRM Estimada y UCS de Laboratorio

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

---

### Ficha PLT-LIT-001: Pertenencia de Litología 1 a Catálogo Litológico Canónico SSOT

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

---

### Ficha PLT-LIT-002: Combinación Litológica Válida en Cascada Geomecánica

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

---

### Ficha PLT-LIT-003: Compatibilidad y Pertenencia a Grupos Geológicos Oficiales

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

---

### Ficha PLT-MAN-001: Obligatoriedad de Campos Técnicos en Ensayos PLT

**Regla atómica:** Exige que cada fila de ensayo cuente con los parámetros técnicos de entrada completos (`fecha`, `nro_muestra`, `corrida_desde`, `corrida_hasta`, `from_m`, `to_m`, `long_de_muestra_mm`, `este_m`, `norte_m`, `elevacion_msnm`, `tipo_de_ensayo`, `diametro_taladro_nominacion`, `litologia_1`, `d_mm`, `p_instr_kn`, `tipo_rotura_code`, `direccion_rotura_code`, `ejecutadoPor`), excluyendo de obligatoriedad manual `nro_caja` (opcional) y las variables calculadas automáticamente por fórmulas o cascadas litológicas.

**Usado en filas de hoja:** `campana.OBL.1`, `fecha.OBL.1`, `taladro.OBL.1`, `nro_muestra.OBL.1`, `ejecutadoPor.OBL.1`, `corrida_desde.OBL.1`, `corrida_hasta.OBL.1`, `from_m.OBL.1`, `to_m.OBL.1`, `long_de_muestra_mm.OBL.1`, `este_m.OBL.1`, `norte_m.OBL.1`, `elevacion_msnm.OBL.1`, `tipo_de_ensayo.OBL.1`, `diametro_taladro_nominacion.OBL.1`, `d_mm.OBL.1`, `litologia_1.OBL.1`, `p_instr_kn.OBL.1`, `tipo_rotura_code.OBL.1`, `direccion_rotura_code.OBL.1`

#### Tabla de manifestaciones
| Capa | Implementación | Condición exacta | Severidad | Relación con la regla | Estado |
|---|---|---|---|---|---|
| Revisión Excel (Backend) | `validator_plt_regulares.py:491-508, 659-679` (código `CAT_CAMPO_OBLIGATORIO_VACIO`) | `val is None or clean_str(val) == ""` para cada columna técnica manual obligatoria | `VACIO` | MISMA CONDICIÓN | Activa |
| Motor QAQC (Frontend) | `mandatoryRules.ts:116-150, 420-435` | `isFieldEmpty(val)` evaluado en el array `pltEnsayos` del sondaje | `VACIO` | MISMA CONDICIÓN (bloquea guardado en modal) | Activa |

**Evidencia de tests:**
- `tests/test_formal_qa_matrix.mjs:300-340`: Valida que filas de PLT con celdas requeridas vacías levanten incidencia de obligatoriedad en cliente.

**Decisiones acopladas:**
- La modificación de la lista de campos obligatorios en `MANDATORY_FIELD_RULES.pltEnsayos` impacta directamente en el modal de confirmación de guardado (`SaveConfirmModal.tsx`).

---

### Ficha PLT-TOP-001: Detección de Intervalos Físicos de Testigo Solapados o Cruzados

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

---

### Ficha PLT-TRN-001: Motor de Cálculo Reactivo y Autocompletado Inteligente en Grilla UI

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

---

### Ficha PLT-VER-001: Inconsistencia entre Texto Verif. Corrida y Estado Físico Real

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

---

## APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO

### B.1 Categorías Canónicas de Error Backend (`rules_plt_regulares.py` y `validator_plt_regulares.py`)

| Código Canónico | Nombre / Condición Geomecánica | Severidad | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- |
| `CAT_CAMPO_OBLIGATORIO_VACIO` | Campo obligatorio se encuentra vacío | `Severity.VACIO` | `PLT-MAN-001` |
| `CAT_PLT_CAMPANA_INVALIDA` | Año de campaña no válido (fuera de [2000, 2035]) | `Severity.ALERTA` | `PLT-DAT-003` |
| `CAT_PLT_FECHA_DISCORDANTE_CAMPANA` | Año de fecha de ensayo difiere de campaña (>12 meses) | `Severity.ADVERTENCIA` | `PLT-DAT-004` |
| `CAT_PLT_FECHA_INVALIDA` | Fecha de ensayo con formato no válido o no parseable | `Severity.ALERTA` | `PLT-DAT-001` |
| `CAT_PLT_FECHA_FUTURA` | Fecha de ensayo posterior a la fecha actual del sistema | `Severity.ALERTA` | `PLT-DAT-002` |
| `CAT_PLT_CAJA_INVALIDA` | Nro de caja no válido o menor a 1 | `Severity.ALERTA` | `PLT-CAJ-001` |
| `CAT_PLT_CORRIDA_INCONGRUENTE` | Corrida Desde >= Corrida Hasta, o cotas negativas | `Severity.ALERTA` | `PLT-GEO-002` |
| `CAT_PLT_LONGITUD_CORRIDA_INCONGRUENTE` | Longitud corrida no coincide con resta (Hasta - Desde) | `Severity.ALERTA` | `PLT-GEO-003` |
| `CAT_PLT_TRAMO_MUESTRA_INCONGRUENTE` | From >= To, o cota From negativa | `Severity.ALERTA` | `PLT-GEO-001` |
| `CAT_PLT_MUESTRA_FUERA_CORRIDA` | Muestra [From, To] excede los límites de la corrida PLT | `Severity.ALERTA` | `PLT-CNT-001` |
| `CAT_PLT_VERIF_CORRIDA_INCONGRUENTE` | Estado de Verif. Corrida no coincide con geometría real | `Severity.ALERTA` | `PLT-VER-001` |
| `CAT_PLT_COORD_ESTE_RANGO` | Coordenada Este fuera de rango o <= 0 | `Severity.ALERTA` | `PLT-COO-001` |
| `CAT_PLT_COORD_NORTE_RANGO` | Coordenada Norte fuera de rango o <= 0 | `Severity.ALERTA` | `PLT-COO-001` |
| `CAT_PLT_ELEVACION_RANGO` | Elevación topográfica Z (msnm) <= 0 | `Severity.ALERTA` | `PLT-COO-001` |
| `CAT_PLT_TIPO_ENSAYO_INVALIDO` | Tipo de ensayo no admitido (debe ser D, A o B) | `Severity.ALERTA` | `PLT-CAT-001` |
| `CAT_PLT_NOMINACION_INVALIDA` | Broca no pertenece al catálogo (HQ, HQ3, NQ, PQ, BQ) | `Severity.ALERTA` | `PLT-CAT-002` |
| `CAT_PLT_DIAMETRO_RANGO` | Diámetro D (mm) menor o igual a cero | `Severity.ALERTA` | `PLT-DIM-001` |
| `CAT_PLT_LONGITUD_MUESTRA_RANGO` | Longitud de muestra L (mm) menor o igual a cero | `Severity.ALERTA` | `PLT-DIM-002` |
| `CAT_PLT_VERIF_LONGITUD_INCONGRUENTE` | Verificación de longitud no coincide con criterio ISRM | `Severity.ALERTA` | `PLT-DIM-003` |
| `CAT_PLT_LITO1_INVALIDA` | Litología 1 no existe en catálogo oficial SSOT | `Severity.ALERTA` | `PLT-LIT-001` |
| `CAT_PLT_LITOLOGIA_COMBINACION_INVALIDA` | Combinación litológica no existe en cascada geomecánica | `Severity.ALERTA` | `PLT-LIT-002` |
| `CAT_PLT_TIPO_LITOLOGICO_INVALIDO` | Tipo litológico no pertenece a los 5 grupos admitidos | `Severity.ALERTA` | `PLT-LIT-003` |
| `CAT_PLT_TIPO_LITOLOGICO_INCONGRUENTE` | Tipo litológico no coincide con grupo oficial para roca | `Severity.ADVERTENCIA` | `PLT-LIT-003` |
| `CAT_PLT_FUERZA_P_RANGO` | Fuerza P (kN) menor o igual a cero | `Severity.ALERTA` | `PLT-CAR-001` |
| `CAT_PLT_TIPO_ROTURA_INVALIDO` | Tipo de rotura no admitido (debe ser M, E o C) | `Severity.ALERTA` | `PLT-CAT-003` |
| `CAT_PLT_DIRECCION_ROTURA_INVALIDA` | Dirección de rotura no admitida (debe ser Pa, Pe o NA) | `Severity.ALERTA` | `PLT-CAT-004` |
| `CAT_PLT_IS_INCONGRUENTE` | Índice Is (MPa) no coincide con fórmula P*1000 / D^2 | `Severity.ALERTA` | `PLT-CAL-002` |
| `CAT_PLT_FACTOR_F_INCONGRUENTE` | Factor corrección F no coincide con fórmula (D/50)^0.45 | `Severity.ALERTA` | `PLT-CAL-003` |
| `CAT_PLT_IS50_INCONGRUENTE` | Índice normalizado Is(50) no coincide con Is * F | `Severity.ALERTA` | `PLT-CAL-004` |
| `CAT_PLT_FACTOR_K_INCONGRUENTE` | Factor K no coincide con cascada litológica SSOT | `Severity.ALERTA` | `PLT-CAL-006` |
| `CAT_PLT_FACTOR_K_RANGO` | Factor K fuera de rango razonable [5.0, 30.0] | `Severity.ALERTA` | `PLT-CAL-005` |
| `CAT_PLT_UCS_INCONGRUENTE` | Resistencia UCS no coincide con fórmula Is(50) * K | `Severity.ALERTA` | `PLT-CAL-007` |
| `CAT_PLT_RESISTENCIA_ISRM_INCONGRUENTE` | Clasificación ISRM no corresponde al rango de UCS | `Severity.ALERTA` | `PLT-CAL-008` |
| `CAT_PLT_FORMULA_ERROR` | Celda contiene error de fórmula (#VALUE!, #REF!, ...) | `Severity.ALERTA` | `PLT-CAL-001` |
| `CAT_PLT_MUESTRA_DUPLICADA` | Muestra duplicada en el taladro | `Severity.ALERTA` | `PLT-DUP-001` |
| `CAT_PLT_TRAMO_DUPLICADO` | Mismo tramo ensayado más de una vez en el taladro | `Severity.ALERTA` | `PLT-DUP-002` |
| `CAT_PLT_TRAMOS_CRUZADOS` | Tramos de muestras que se solapan o cruzan (<5mm) | `Severity.ALERTA` | `PLT-TOP-001` |
| `CAT_PLT_CARGA_REPETIDA` | Carga P repetida continuamente en el taladro | `Severity.ADVERTENCIA` | `PLT-CAR-002` |
| `CAT_PLT_CORRIDA_NO_EXISTE_LGG` | Corrida o taladro no existe en el logueo oficial (LGG) | `Severity.ALERTA` | `PLT-LGG-001` |
| `CAT_PLT_MUESTRA_FUERA_DE_CORRIDA` | Muestra se sale físicamente de la corrida de logueo | `Severity.ALERTA` | `PLT-LGG-002` |
| `CAT_PLT_CORRIDA_DIFIERE_LGG` | Límite final de corrida difiere de LGG (>0.05m) | `Severity.ADVERTENCIA` | `PLT-LGG-003` |
| `CAT_PLT_COMBINACION_LITO_DISCORDANTE_LGG` | Combinación litológica no coincide con logueo LGG | `Severity.ADVERTENCIA` | `PLT-LGG-004` |
| `CAT_PLT_DUREZA_DIFIERE_LGG` | Dureza ISRM de laboratorio difiere de campo en LGG | `Severity.ADVERTENCIA` | `PLT-LGG-005` |

### B.2 Reglas QAQC y Obligatoriedad del Frontend (`qaQcRules.ts` y `mandatoryRules.ts`)

| Regla Frontend | Archivo y Línea | Parámetro Evaluado | Severidad | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- | :--- |
| `MANDATORY_FIELD_RULES.pltEnsayos` | `mandatoryRules.ts:116-150, 420-435` | 19 campos técnicos obligatorios | `VACIO` | `PLT-MAN-001` |
| `PLT_FROM_MAYOR_TO` | `qaQcRules.ts:594-607` | Profundidad From >= To o From < 0 | `CRITICA` | `PLT-GEO-001` |
| `PLT_IS50_ANOMALO` | `qaQcRules.ts:609-621` | Índice Is(50) fuera de rango (0, 25] MPa | `ADVERTENCIA` | `PLT-CAL-004` |
| `PLT_UCS_FUERA_RANGO` | `qaQcRules.ts:623-635` | Resistencia UCS fuera de rango (0, 400] MPa | `CRITICA` | `PLT-CAL-007` |
| `PLT_TIPO_ROTURA_INVALIDO` | `qaQcRules.ts:637-649` | Modo rotura fuera de catálogo ['M', 'E', 'C'] | `CRITICA` | `PLT-CAT-003` |
| `PLT_INTERVALO_HUERFANO` | `qaQcRules.ts:651-666` | Muestra sin corrida coincidente en LGG | `CRITICA` | `PLT-LGG-001` |
| `PLT_INTERVALO_FUERA_CORRIDA` | `qaQcRules.ts:668-686` | Muestra excede cotas de corrida en LGG | `CRITICA` | `PLT-LGG-002` |
| `PLT_LITOLOGIA_DISCREPA` | `qaQcRules.ts:688-706` | Litología 1 en PLT difiere de Litología 1 en LGG | `ADVERTENCIA` | `PLT-LGG-004` |
| `PLT_DISCREPANCIA_GEOMECANICA` | `qaQcRules.ts:708-728` | Discrepancia > 1 grado entre dureza PLT y campo | `ADVERTENCIA` | `PLT-LGG-005` |
| `PLT_LONGITUD_MENOR_D` | `qaQcRules.ts:730-743` | Longitud de probeta menor a un diámetro (L < D) | `ADVERTENCIA` | `PLT-DIM-004` |
| `PLT_P_INSTR_INVALIDO` | `qaQcRules.ts:745-755` | Fuerza de carga P fuera de rango (0, 100] kN | `CRITICA` | `PLT-CAR-001` |
| `PLT_ESTE_LEJOS_COLLAR` | `qaQcRules.ts:757-770` | Distancia horizontal Este > 500 m respecto a collar | `ADVERTENCIA` | `PLT-COO-002` |
| `PLT_NORTE_LEJOS_COLLAR` | `qaQcRules.ts:772-785` | Distancia horizontal Norte > 500 m respecto a collar | `ADVERTENCIA` | `PLT-COO-002` |
| `PLT_ELEVACION_LEJOS_COLLAR` | `qaQcRules.ts:787-800` | Desfase vertical de cota Z > 2500 m respecto a collar | `ADVERTENCIA` | `PLT-COO-002` |

### B.3 Mecanismos Reactivos y Comportamientos UI (`usePltState.ts` y `pltColumns.tsx`)

| Mecanismo Reactivo | Archivo y Línea | Efecto y Transformación | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- |
| Sincronización Broca <-> Diámetro | `usePltState.ts:74-81` | Asigna diámetro nominal al seleccionar broca y viceversa | `PLT-CAT-002` / `PLT-DIM-001` |
| Autocompletado inteligente desde LGG | `usePltState.ts:91-112` | Sugiere corrida y litologías al tipear intervalo From/To | `PLT-TRN-001` |
| Resolución reactiva de cascada SSOT | `usePltState.ts:121-135` | Resuelve grupo litológico y Factor K canónico en tiempo real | `PLT-CAL-006` |
| Autocálculo de fórmulas PLT en doble precisión | `usePltState.ts:137-169` | Computa Is, F, Is(50), UCS y grado ISRM sin saltos por redondeo | `PLT-TRN-001` |

### B.4 Esquema Físico de Base de Datos (`plt.EnsayoPLT`)

| Entidad en BD | Archivo y Línea | Restricciones de Integridad | Ficha Atómica Asignada |
| :--- | :--- | :--- | :--- |
| `plt.EnsayoPLT` | `models.py:300-346` | Clave primaria autoincremental, FKs obligatorias (`CampañaID`), NOT NULLs e índices | `GEN-BD-005` |

### B.5 Resumen Cuantitativo de Cobertura

- **Categorías canónicas de error backend en `rules_plt_regulares.py`:** 43 categorías / 43 cubiertas con ficha (100% cobertura).
- **Reglas QAQC y obligatoriedad en `qaQcRules.ts` y `mandatoryRules.ts`:** 14 reglas evaluadas / 14 cubiertas con ficha (100% cobertura).
- **Mecanismos reactivos en `usePltState.ts`:** 4 comportamientos interactivos documentados con ficha.
- **Restricciones de base de datos:** Tabla completa `plt.EnsayoPLT` documentada en `GEN-BD-005`.
- **Total de fichas atómicas creadas en Apéndice A:** 44 fichas (cero huérfanas de capa, cero duplicaciones indebidas).
