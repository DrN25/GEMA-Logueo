# -*- coding: utf-8 -*-
"""
update_lgg_from_rqd.py
Aplica las decisiones, comentarios y propuestas de nuevas reglas en 02_LOGUEO_GENERAL_LGG.md
desde rqd_m hasta rmr76_89, siguiendo estrictamente el estilo, lenguaje y modelo mental del usuario.
"""

import os
import sys

MD_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "catalogo_reglas", "02_LOGUEO_GENERAL_LGG.md"))

REPLACEMENT_TEXT = """#### `rqd_m` — Metraje RQD (Fragmentos >= 10 cm) (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 9 de 9 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rqd_m.OBL.1` | Campo obligatorio para guardar corrida; 0m es medición válida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:55 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:127 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rqd_m.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:127 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita)" con step 0.01 y 2 decimales |
| `rqd_m.LIM.1` | No negatividad en metraje RQD | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:234 | LGG-RNG-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" impidiendo escribir signo - |
| `rqd_m.LIM.2` | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | useLggState.ts:334-335, 362-368 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | No, no debe haber clamping silencioso, ademas -1 no deberia ser un campo valido aqui |
| `rqd_m.CRU.1` | Metraje RQD menor o igual a recuperación (rqd_m <= rec_m) | Revisión Excel (Backend) | Siempre que perf > 0 o rec_m >= 0 | `ADVERTENCIA` · Muestra alerta visual, permite guardar | lgg_rules.py:163-171 | LGG-REC-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA y agregarse a "Motor QAQC (Frontend)". RQD nunca puede superar a la longitud recuperada |
| `rqd_m.CRU.2` | Incompatibilidad geomecánica: RQD > 0 con roca blanda R0-R1 o frac_nat == 0 con perf > 0.1 | Revisión Excel (Backend) | Solo si perf > 0.1m y rqd_m > 0 con frac_nat == 0 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:176-184 | LGG-GEO-004 | **Solo Backend (ausente en Frontend QAQC)** | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Regla geomecanica valida. Debe mantenerse en backend y agregarse a "Motor QAQC (Frontend)" como ADVERTENCIA/ALERTA para alertar incoherencia entre RQD y resistencia/fracturas |
| `rqd_m.TRN.1` | Representación de celda vacía como -1 en estado interno de UI | Grilla UI (Capa C / Implícita) | Siempre | C Front · render '-' en UI | BaseEditableGrid.tsx:348, 377 | LGG-TRN-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Eliminar representacion de vacio como -1 |

**Brechas (solo hechos, sin decisión):**
- La regla `R141` (incompatibilidad geomecánica en RQD) está implementada en Backend pero **completamente ausente en Frontend QAQC** (`BRECHA-LGG-001`).
- Comentario: 

**Por verificar:**
- Si el nombre en BD (`SumaFragmentos10cm`) se mapea unívocamente a `rqd_m` en todos los endpoints.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | RQD mayor a 0 cuando recuperación es 0 (rec_m == 0 y rqd_m > 0) | Siempre que rec_m sea 0 | CRITICA | Imposible fisicamente tener testigos > 10cm si la recuperacion total del tramo fue 0 | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `lrf_m` — Longitud de Roca Fracturada LRF (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 7 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lrf_m.OBL.1` | Campo obligatorio para guardar corrida; 0m es medición válida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:56 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:128 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lrf_m.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:128 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita)" |
| `lrf_m.LIM.1` | No negatividad en metraje LRF | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:236 | LGG-RNG-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" |
| `lrf_m.LIM.2` | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | useLggState.ts:334-335, 362-368 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | No, no debe haber clamping silencioso, ademas -1 no deberia ser un campo valido aqui |
| `lrf_m.CRU.1` | Longitud de roca fracturada menor o igual a recuperación (lrf_m <= rec_m) | Revisión Excel (Backend) | Siempre que perf > 0 o rec_m >= 0 | `ADVERTENCIA` · Muestra alerta visual, permite guardar | lgg_rules.py:189-197 | LGG-REC-003 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA y agregarse a "Motor QAQC (Frontend)". LRF no puede superar la recuperacion |

**Brechas (solo hechos, sin decisión):**
- LRF participa en la fórmula oficial de FRF (`LGG-FRF-001`), pero si LRF es 0 y rec_m > 0, produce FRF = 1.
- Comentario: 

**Por verificar:**
- Comportamiento de FRF cuando `lrf_m` es 0 frente a cuando no se ingresa dato.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Suma de RQD y LRF excede la recuperación (rqd_m + lrf_m > rec_m) | Siempre que rqd_m y lrf_m esten presentes | ALERTA/CRITICA | La suma de trozos sanos y roca fracturada no puede superar el testigo total recuperado | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `small_frag_m` — Fragmentos Menores < 10 cm (m)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.LongitudFragmentos` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 9 de 9 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `small_frag_m.OBL.1` | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.OBL.2` | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | lgg_rules.py:202 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:127 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `small_frag_m.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:127 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita)" |
| `small_frag_m.LIM.1` | No negatividad en fragmentos menores | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:238 | LGG-RNG-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" |
| `small_frag_m.LIM.2` | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | Silencioso · Clamping / Autocalculado reactivo en UI | useLggState.ts:334-335, 362-368 | LGG-RNG-001 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Eliminar clamping silencioso |
| `small_frag_m.CRU.1` | Suma de fragmentos menor o igual al avance (rqd + lrf + small <= perf) | Revisión Excel (Backend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | lgg_rules.py:204-212 | LGG-REC-004 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA y agregarse a "Motor QAQC (Frontend)" |
| `small_frag_m.CRU.2` | Suma de fragmentos menor o igual a recuperación (rqd + lrf + small <= rec_m + 0.02) | Revisión Excel (Backend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | lgg_rules.py:217-224 | LGG-REC-005 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Debe cambiarse a ALERTA/CRITICA y agregarse a "Motor QAQC (Frontend)". Mantener la tolerancia de 0.02m por dispersion de medicion |
| `small_frag_m.CRU.3` | Indicador visual reactivo sum_control_check si balance de fragmentos excede | Grilla UI (Capa C / Implícita) | Siempre | C Front · resalta celda en rojo | lggColumns.tsx:296-309 | LGG-REC-005 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Pertenece a "Motor QAQC (Frontend)" para que genere tarjeta de error si no cuadra el balance |

**Brechas (solo hechos, sin decisión):**
- La tolerancia física de +0.02m (2 cm) solo aplica contra `rec_m` (`R106B`), pero no contra `perf` (`R106`), lo cual genera que sumas válidas contra recuperación puedan alertar contra avance.
- Comentario: 

**Por verificar:**
- Si `small_frag_m` se mapea a `LongitudFragmentos` o si la BD tiene una columna específica.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Grilla UI (Capa C / Implícita) | Autocálculo sugerido de fragmentos menores (small_frag_m = rec_m - rqd_m - lrf_m) | Al ingresar rec_m, rqd_m y lrf_m si small_frag_m esta vacio | INFO | Facilita el cuadre exacto de la corrida sin obligar a calcular manualmente la resta | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.3 Litología y Resistencia Geomecánica

#### `lito1` — Litología Primaria

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Litologia1ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 6 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito1.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:57 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:131 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.TIP.1` | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.Litologias` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:131 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.LIM.1` | Selector cerrado de catálogo oficial en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección a catálogo | lggColumns.tsx:327 | LGG-CAT-005 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito1.TRN.1` | Cascada jerárquica: al modificar lito1, limpia lito2 y lito3 si no son consistentes | Grilla UI (Capa C / Implícita) | Al modificar la litología superior en cascada | Silencioso · Clamping / Autocalculado reactivo en UI | useLggState.ts:298-308 | LGG-CAT-005 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend valida existencia en catálogo de `lito1`, pero no valida la consistencia de la cascada jerárquica con `lito2` y `lito3` (`BRECHA-LGG-003`).
- Comentario: 

**Por verificar:**
- Si el catálogo de litologías proviene de la BD o de una lista estática en `useLggState.ts`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Revisión Excel (Backend), Motor QAQC (Frontend) | Litología no pertenece al catálogo oficial de la mina activa (Ferrobamba / Chalcobamba) | Siempre | CRITICA | Previene codigos inventados que rompen el modelamiento geologico | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `lito2` — Litología Secundaria

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Litologia2ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 5 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito2.OBL.1` | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.OBL.2` | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:132 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.TIP.1` | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.Litologias` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:132 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito2.LIM.1` | Selector cerrado dependiente de lito1 en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · habilita solo opciones válidas | lggColumns.tsx:343 | LGG-CAT-005 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna SIN REGLAS explícitas en backend: no se evalúan incompatibilidades entre lito1 y lito2 al procesar Excels.
- Comentario: 

**Por verificar:**
- Si se admiten registros con lito2 idéntica a lito1.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Litología secundaria idéntica a la primaria (lito2 == lito1) | Si lito2 esta presente | ADVERTENCIA | No tiene sentido geologico repetir la misma litologia en ambos campos | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `lito3` — Litología Terciaria

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Litologia3ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 5 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `lito3.OBL.1` | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.OBL.2` | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:133 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.TIP.1` | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.Litologias` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:133 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `lito3.LIM.1` | Selector cerrado dependiente de lito2 en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · habilita solo opciones válidas | lggColumns.tsx:359 | LGG-CAT-005 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna SIN REGLAS explícitas en backend.
- Comentario: 

**Por verificar:**
- Si la BD permite almacenar lito3 sin tener lito2.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Litología terciaria sin litología secundaria previa (lito3 poblada y lito2 vacía) | Si lito3 tiene valor y lito2 esta vacia | ADVERTENCIA | Se debe respetar la jerarquia de llenado lito1 -> lito2 -> lito3 | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `resistencia` — Resistencia a la Compresión Simple ISRM (R0 a R6)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.ResistenciaEstimada` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 7 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `resistencia.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:58 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:134 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:134 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | En BD es VARCHAR(50), pero en Grilla UI (Capa C / Implícita) debe ser selector cerrado estricto ['R0','R1','R2','R3','R4','R5','R6'] |
| `resistencia.LIM.1` | Catálogo cerrado ISRM ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6'] | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · selector cerrado | lggColumns.tsx:382 | LGG-CAT-006 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `resistencia.CRU.1` | Compatibilidad geológica con intemperismo (R5-R6 incompatible con W4-W5) | Motor QAQC (Frontend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | qaQcRules.ts:292 | LGG-GEO-003 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Debe ser ALERTA/CRITICA y tambien estar en 'Revisión Excel (Backend)' |
| `resistencia.CRU.2` | Consistencia entre índice numérico R y código ISRM en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:488 | LGG-CAT-006 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | Verificar si se mantendra soporte para Formato 2026 |

**Brechas (solo hechos, sin decisión):**
- La regla `LGG_RESISTENCIA_INTEMPERISMO` es `ADVERTENCIA` en frontend; permite guardar rocas declaradas sumamente sanas (R6) con meteorización completa (W5).
- Comentario: 

**Por verificar:**
- Si la BD almacena el código ISRM ('R3') o el valor cuantitativo en MPa.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Resistencia R0 o R1 con RQD > 50% | Si resistencia es R0 o R1 y rqd_pct > 50 | ADVERTENCIA | Roca extremadamente blanda rara vez produce trozos sanos mayores a 10cm superiores al 50% | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `intemperismo` — Grado de Meteorización / Alteración ISRM (W1 a W5)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.GradoIntemperismo` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 6 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `intemperismo.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:68 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:143 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:143 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | En UI debe ser selector cerrado ['W1','W2','W3','W4','W5'] |
| `intemperismo.LIM.1` | Catálogo cerrado ISRM ['W1', 'W2', 'W3', 'W4', 'W5'] | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · selector cerrado | lggColumns.tsx:642 | LGG-GEO-003 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `intemperismo.CRU.1` | Compatibilidad geológica con resistencia | Motor QAQC (Frontend) | Evaluada y decidida en columna principal asociada | decisión en `resistencia.CRU.1` | qaQcRules.ts:292 | LGG-GEO-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Decision centralizada en resistencia.CRU.1 |

**Brechas (solo hechos, sin decisión):**
- No existe regla que fuerce RQD = 0 cuando el intemperismo es W5 (descompuesta a suelo).
- Comentario: 

**Por verificar:**
- Si la BD admite códigos alternativos como 'DESCOMPUESTA' o si fuerza 'W5'.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Intemperismo W5 con RQD > 0 | Si intemperismo es W5 y rqd_m > 0 | CRITICA | Roca completamente meteorizada a suelo (W5) no puede tener testigos sanos > 10 cm (RQD debe ser 0) | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.4 Discontinuidades, Orientación y Fracturamiento

#### `orientacion` — Calidad de Línea de Orientación de Testigo

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Orientacion` · **Tipo:** Texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 6 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `orientacion.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:59 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:102 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(20)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:102 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `orientacion.LIM.1` | Selector cerrado ['NO', 'BUENA', 'REGULAR', 'MALA'] en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección | lggColumns.tsx:478 | LGG-CAT-003 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Unificar catalogo entre UI y Backend. Actualmente UI usa ['NO','BUENA','REGULAR','MALA'] y Backend usa ['N','S','X'] |
| `orientacion.LIM.2` | Validación contra catálogo oficial en backend ('N', 'S', 'X') | Revisión Excel (Backend) | Al seleccionar opción o importar texto de celda | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:382 | LGG-CAT-003 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Unificar con frontend |

**Brechas (solo hechos, sin decisión):**
- Discrepancia de catálogo: Frontend maneja `['NO', 'BUENA', 'REGULAR', 'MALA']` mientras Backend evalúa `['N', 'S', 'X']` (`lgg_rules.py:382`).
- Comentario: 

**Por verificar:**
- Mapeo de traductor entre las siglas del frontend y las del backend.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Orientación nula o vacía con valor de Offset ingresado | Si orientacion esta vacia o es 'NO' y offset != 0 | ADVERTENCIA | Si no hay linea de orientacion confiable no se debe registrar angulo de offset | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `offset` — Desplazamiento Angular OFFSET (°)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Offset` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 6 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `offset.OBL.1` | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.OBL.2` | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:103 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:103 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `offset.LIM.1` | Rango angular 0° a 360° en backend | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:495 | LGG-RNG-004 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe estar en 'Motor QAQC (Frontend)' |
| `offset.LIM.2` | Clamping reactivo en frontend UI a [0, 360] | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura silenciosamente valores fuera de rango | useLggState.ts:339-353 | LGG-RNG-004 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | En vez de clamping silencioso, la UI debe restringir el input con min=0 y max=360 |

**Brechas (solo hechos, sin decisión):**
- El frontend no emite advertencia cuando el usuario ingresa un valor fuera de [0, 360], sino que lo satura silenciosamente a 0 o 360.
- Comentario: 

**Por verificar:**
- Si se admiten ángulos negativos para representar orientación antihoraria.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Offset fuera de rango [0, 360] sin clamping | Si offset < 0 o offset > 360 | ALERTA/CRITICA | Bloquear o alertar el valor fuera de rango en vez de mutarlo en silencio | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `tipo_est1` — Estructura Geológica Principal

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.TipoEstructura1ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 7 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_est1.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:60 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:135 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.TIP.1` | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.TiposEstructura` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:135 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.LIM.1` | Selector cerrado en UI con catálogo geológico | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe opciones | lggColumns.tsx:494 | LGG-CAT-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.LIM.2` | Validación contra catálogo en backend | Revisión Excel (Backend) | Al seleccionar opción o importar texto de celda | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:350 | LGG-CAT-001 | Activa en Excel / Inalcanzable en Web UI (grilla restringe con select) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est1.TRN.1` | Normalización automática de alias histórico 'J' a 'JN' | Revisión Excel (Backend) | Siempre | A Back · transformación silenciosa (`R111`) | lgg_rules.py:345 | LGG-CAT-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- La normalización de 'J' a 'JN' ocurre en el backend; el frontend no avisa al usuario de la conversión.
- Comentario: 

**Por verificar:**
- Lista exhaustiva de códigos oficiales en `dbo.TiposEstructura`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Tipo de estructura no existe en catálogo de la mina | Siempre | CRITICA | Previene el ingreso de abreviaturas estructurales no normalizadas | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `tipo_est2` — Estructura Geológica Secundaria

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.TipoEstructura2ID` · **Tipo:** Entero FK `INT` / texto `VARCHAR(20)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 6 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `tipo_est2.OBL.1` | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.OBL.2` | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:136 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.TIP.1` | Tipo y tamaño en BD: entero FK `INT` hacia `dbo.TiposEstructura` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:136 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.LIM.1` | Selector cerrado en UI con catálogo geológico | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe opciones | lggColumns.tsx:502 | LGG-CAT-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `tipo_est2.LIM.2` | Validación contra catálogo en backend | Revisión Excel (Backend) | Al seleccionar opción o importar texto de celda | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:360 | LGG-CAT-001 | Activa en Excel / Inalcanzable en Web UI (grilla restringe con select) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No se valida si `tipo_est2` es idéntica a `tipo_est1`.
- Comentario: 

**Por verificar:**
- Si la BD permite registrar `tipo_est2` sin haber seleccionado `tipo_est1`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Estructura secundaria idéntica a la principal (tipo_est2 == tipo_est1) | Si tipo_est2 esta poblada | ADVERTENCIA | No debe duplicarse la misma estructura geologica en la misma corrida | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `frac_nat` — Conteo Total de Fracturas Naturales

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 10 de 10 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_nat.OBL.1` | Campo obligatorio para guardar corrida; 0 es conteo válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:61 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:130 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:130 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.TIP.2` | Validación de número entero estricto en backend | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:277 | LGG-FRC-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_nat.LIM.1` | No negatividad en conteo de fracturas | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:254 | LGG-RNG-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" |
| `frac_nat.LIM.2` | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura menores a -1 | useLggState.ts:335-336, 362-368 | LGG-RNG-002 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Eliminar clamping silencioso a -1 |
| `frac_nat.CRU.1` | Suma de fracturas por buzamiento coincide con total natural (buz30 + buz60 + buz90 == frac_nat) | Revisión Excel (Backend) | Siempre | `ADVERTENCIA` · Muestra alerta visual, permite guardar | lgg_rules.py:284-293 | LGG-FRC-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA y agregarse a "Motor QAQC (Frontend)". La suma angular debe coincidir exactamente con el total de fracturas naturales |
| `frac_nat.CRU.2` | Indicador visual reactivo alert_fn en rojo si suma de bins no coincide | Grilla UI (Capa C / Implícita) | Siempre | C Front · resalta celda en rojo | lggColumns.tsx:554-569 | LGG-FRC-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Pertenece a "Motor QAQC (Frontend)" |
| `frac_nat.CRU.3` | Consistencia con columna reportada sum_frac_nat en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:502 | LGG-FRC-003 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | Formato 2026: verificar soporte |

**Brechas (solo hechos, sin decisión):**
- No existe límite superior máximo admisible de fracturas por metro en frontend ni backend (`BRECHA-LGG-002`).
- Comentario: 

**Por verificar:**
- Si `frac_nat = 0` con `rec_m > 0.5m` y `rqd_m = 0` se considera físicamente posible o incoherente.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Conteo de fracturas naturales > 0 con recuperación nula (rec_m == 0 y frac_nat > 0) | Si rec_m es 0 | CRITICA | No se pueden contar fracturas si no se recupero ningun testigo | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `frac_buz30` — Fracturas con Buzamiento < 30°

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumFracBuz30` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 7 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_buz30.OBL.1` | Campo obligatorio para guardar corrida; 0 es conteo válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:62 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:137 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:137 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.TIP.2` | Validación de número entero estricto en backend | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:277 | LGG-FRC-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz30.LIM.1` | No negatividad en conteo de bin 0°-30° | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:256 | LGG-RNG-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" |
| `frac_buz30.CRU.1` | Suma angular de fracturas coincide con total | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `frac_nat.CRU.1` | lgg_rules.py:284-293 | LGG-FRC-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Decision centralizada en frac_nat.CRU.1 (suma angular debe coincidir exactamente) |

**Brechas (solo hechos, sin decisión):**
- Si el usuario ingresa números decimales en Excel, el backend genera `R137` pero el frontend lo trunca silenciosamente con `parseInt`.
- Comentario: 

**Por verificar:**
- Comportamiento de la UI cuando se pegan celdas con decimales.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Grilla UI (Capa C / Implícita) | Validación estricta de enteros en UI impidiendo ingresar punto decimal | Al escribir en campos de fracturas | INFO | Evita que se ingresen decimales en conteos discretos de fracturas | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `frac_buz60` — Fracturas con Buzamiento 30° a 60°

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumFrac30a60` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 7 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_buz60.OBL.1` | Campo obligatorio para guardar corrida; 0 es conteo válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:63 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:138 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:138 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.TIP.2` | Validación de número entero estricto en backend | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:277 | LGG-FRC-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz60.LIM.1` | No negatividad en conteo de bin 30°-60° | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:258 | LGG-RNG-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" |
| `frac_buz60.CRU.1` | Suma angular de fracturas coincide con total | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `frac_nat.CRU.1` | lgg_rules.py:284-293 | LGG-FRC-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Decision centralizada en frac_nat.CRU.1 |

**Brechas (solo hechos, sin decisión):**
- Misma discrepancia de truncamiento con decimales que frac_buz30.
- Comentario: 

**Por verificar:**
- Consistencia de nombres de variables entre backend (`NumFrac30a60`) y frontend (`frac_buz60`).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `frac_buz90` — Fracturas con Buzamiento > 60°

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.NumFracBuz60` · **Tipo:** Entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 7 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frac_buz90.OBL.1` | Campo obligatorio para guardar corrida; 0 es conteo válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:64 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:139 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.TIP.1` | Tipo y tamaño en BD: entero `INT` | Base de Datos (SQL Server) | Siempre en importación de celdas numéricas | Estructural · Define tipo de dato y precisión en BD | models.py:139 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.TIP.2` | Validación de número entero estricto en backend | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:277 | LGG-FRC-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frac_buz90.LIM.1` | No negatividad en conteo de bin >60° | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:260 | LGG-RNG-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" |
| `frac_buz90.CRU.1` | Suma angular de fracturas coincide con total | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `frac_nat.CRU.1` | lgg_rules.py:284-293 | LGG-FRC-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Decision centralizada en frac_nat.CRU.1 |

**Brechas (solo hechos, sin decisión):**
- En BD se denomina `NumFracBuz60` mientras en Frontend se llama `frac_buz90` (rango 60° a 90°).
- Comentario: 

**Por verificar:**
- Claridad documental del nombre de la columna en BD.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.5 Juntas, Rugosidad y Relleno

#### `abertura` — Abertura de Junta / Discontinuidad (mm)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Abertura` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 10 de 10 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `abertura.OBL.1` | Campo obligatorio para guardar corrida; 0mm es valor válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:65 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:140 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `abertura.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:140 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita)" |
| `abertura.LIM.1` | No negatividad en abertura de junta | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:266 | LGG-RNG-003 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" |
| `abertura.LIM.2` | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura menores a -1 | useLggState.ts:336-337, 362-368 | LGG-RNG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Eliminar clamping silencioso a -1 |
| `abertura.CRU.1` | Espesor de relleno menor o igual a abertura (espesor <= abertura con excepciones) | Revisión Excel (Backend) | Siempre que se ingrese abertura o espesor | `ADVERTENCIA` · Muestra alerta visual, permite guardar | lgg_rules.py:467 | LGG-REL-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA y agregarse a "Motor QAQC (Frontend)". Salvo estructuras de falla (F, RF, SZ), el espesor no puede superar la abertura |
| `abertura.CRU.2` | Inconsistencia de espesor > 0 con abertura <= 0 | Revisión Excel (Backend) | Siempre que se ingrese abertura o espesor | `ADVERTENCIA` · Muestra alerta visual, permite guardar | lgg_rules.py:470 | LGG-REL-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Debe ser ALERTA/CRITICA y agregarse a "Motor QAQC (Frontend)" |
| `abertura.CRU.3` | Alerta de abertura > 0 sin espesor declarado | Revisión Excel (Backend) | Siempre que se ingrese abertura o espesor | `ADVERTENCIA` · Muestra alerta visual, permite guardar | lgg_rules.py:473 | LGG-REL-003 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Debe agregarse a "Motor QAQC (Frontend)" como ADVERTENCIA |
| `abertura.CRU.4` | Indicador visual reactivo alert_abert_rell si hay conflicto abertura vs espesor | Grilla UI (Capa C / Implícita) | Siempre | C Front · resalta celdas en ámbar/rojo | lggColumns.tsx:683-698 | LGG-REL-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Pertenece a "Motor QAQC (Frontend)" |

**Brechas (solo hechos, sin decisión):**
- Las reglas de consistencia de abertura (`R108`, `R109`, `R110`) son todas de severidad `ADVERTENCIA` en Frontend; permiten guardar datos discordantes.
- Comentario: 

**Por verificar:**
- Excepciones estructurales en `R108` (p. ej. en fallas o brechas donde espesor puede exceder abertura puntual).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Abertura mayor a 20 mm sin estructura de falla declarada | Si abertura > 20 y tipo_est1 not in ['F', 'RF', 'SZ'] | ADVERTENCIA | Aberturas centimétricas en juntas normales suelen ser errores de digitación de unidades (cm en vez de mm) | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rugosidad` — Grado de Rugosidad ISRM (1 a 9)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Rugosidad` · **Tipo:** Texto `VARCHAR(50)` / entero `INT` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 6 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rugosidad.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:66 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:141 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:141 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rugosidad.LIM.1` | Validación de rango entero ISRM [1, 9] en backend | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:372 | LGG-CAT-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe estar en 'Motor QAQC (Frontend)' |
| `rugosidad.LIM.2` | Clamping reactivo en frontend UI a [0, 9] | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura silenciosamente | useLggState.ts:322-331 | LGG-CAT-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Corregir limite inferior: debe ser [1, 9] tanto en UI como en Backend (el valor 0 no es valido en la escala ISRM) |

**Brechas (solo hechos, sin decisión):**
- Discrepancia en límite inferior: Backend exige `rugosidad >= 1` (`R113_INV`), pero el clamping de la UI permite `0` (`useLggState.ts:327`).
- Comentario: 

**Por verificar:**
- Si la UI debe corregir el mínimo a 1 en lugar de 0.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Grilla UI (Capa C / Implícita), Motor QAQC (Frontend) | Rugosidad fuera del rango ISRM [1, 9] | Siempre | CRITICA | La escala de rugosidad ISRM esta estrictamente definida de 1 a 9 | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `jrc10` — Coeficiente de Rugosidad JRC Barton (0 a 20)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.JRC10` · **Tipo:** Decimal `NUMERIC(5,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 6 de 6 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `jrc10.OBL.1` | Campo obligatorio para guardar corrida; 0 es valor válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:67 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:142 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(5,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:142 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `jrc10.LIM.1` | Rango continuo de Barton [0, 20] en backend | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:392-402 | LGG-CAT-004 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe estar en 'Motor QAQC (Frontend)' |
| `jrc10.LIM.2` | Clamping reactivo en frontend UI a [0, 20] | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura silenciosamente | useLggState.ts:312-321 | LGG-CAT-004 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | En vez de clamping silencioso, la UI debe validar el rango de 0 a 20 impidiendo valores mayores |

**Brechas (solo hechos, sin decisión):**
- Frontend no alerta si el usuario escribe >20, sino que lo satura a 20 silenciosamente.
- Comentario: 

**Por verificar:**
- Consistencia entre JRC10 continuo y el índice de rugosidad discreto ISRM (1-9).

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Coeficiente JRC10 mayor a 20 o menor a 0 | Siempre | CRITICA | La escala estandar de Barton define el JRC estrictamente entre 0 y 20 | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `relleno1` — Tipo de Mineral de Relleno Primario

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.TipoRelleno1` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 5 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `relleno1.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:69 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:144 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:144 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno1.LIM.1` | Selector cerrado de catálogo mineralógico en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección | lggColumns.tsx:658 | LGG-REL-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- El backend no valida que `relleno1` pertenezca a un catálogo cerrado formal.
- Comentario: 

**Por verificar:**
- Si 'LIMPIO' / 'SIN RELLENO' es una opción válida en `relleno1`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Espesor de relleno > 0 cuando relleno1 es 'LIMPIO' o 'S/R' | Si relleno1 es 'LIMPIO' o 'S/R' y espesor > 0 | CRITICA | Una junta limpia no puede contener espesor de relleno mineral | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `relleno2` — Tipo de Mineral de Relleno Secundario

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.TipoRelleno2` · **Tipo:** Texto `VARCHAR(100)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 5 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `relleno2.OBL.1` | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.OBL.2` | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:145 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(100)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:145 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `relleno2.LIM.1` | Selector cerrado de catálogo mineralógico en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección | lggColumns.tsx:668 | LGG-REL-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna SIN REGLAS explícitas en backend.
- Comentario: 

**Por verificar:**
- Si la BD admite almacenar relleno2 sin haber registrado relleno1.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Relleno secundario idéntico al primario (relleno2 == relleno1) | Si relleno2 esta poblado | ADVERTENCIA | No debe repetirse el mismo mineral de relleno en ambos campos | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `espesor` — Espesor de Mineral de Relleno (mm)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.EspesorRelleno` · **Tipo:** Decimal `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 9 de 9 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `espesor.OBL.1` | Campo obligatorio para guardar corrida; 0mm es valor válido | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:70 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:146 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `espesor.TIP.1` | Tipo y tamaño en BD: decimal `NUMERIC(10,2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:146 | GEN-BD-002 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Tambien debe de estar en "Grilla UI (Capa C / Implícita)" |
| `espesor.LIM.1` | No negatividad en espesor de relleno | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:269 | LGG-RNG-003 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Cambiar nombre a No Negativo. Tambien debe estar en "Motor QAQC (Frontend)" y "Grilla UI (Capa C / Implícita)" |
| `espesor.LIM.2` | Clamping en frontend UI a mínimo -1 (placeholder S/D) | Grilla UI (Capa C / Implícita) | Al escribir o perder foco en celda de la grilla | C Front · satura menores a -1 | useLggState.ts:336-337, 362-368 | LGG-RNG-003 | Activa | [ ] Mantener<br>[ ] Modificar<br>[x] Eliminar<br>[ ] En duda | Eliminar clamping silencioso a -1 |
| `espesor.CRU.1` | Espesor menor o igual a abertura | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `abertura.CRU.1` | lgg_rules.py:467 | LGG-REL-001 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Decision centralizada en abertura.CRU.1 |
| `espesor.CRU.2` | Inconsistencia espesor con abertura cero | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `abertura.CRU.2` | lgg_rules.py:470 | LGG-REL-002 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Decision centralizada en abertura.CRU.2 |
| `espesor.CRU.3` | Alerta de abertura sin espesor | Revisión Excel (Backend) | Evaluada y decidida en columna principal asociada | decisión en `abertura.CRU.3` | lgg_rules.py:473 | LGG-REL-003 | Referencia cruzada (decisión centralizada) | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Decision centralizada en abertura.CRU.3 |

**Brechas (solo hechos, sin decisión):**
- Espesor mayor que 0 con relleno 'LIMPIO' o sin relleno no es alertado por ninguna regla específica.
- Comentario: 

**Por verificar:**
- Si `espesor = 0` debe forzarse cuando `relleno1` es 'LIMPIO'.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.6 Metadatos y Control Operacional

#### `agua_obs` — Condición de Agua Subterránea Observada

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.PresenciaAgua` · **Tipo:** Texto `VARCHAR(50)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 5 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `agua_obs.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:71 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua_obs.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua_obs.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:147 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua_obs.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(50)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:147 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `agua_obs.LIM.1` | Selector cerrado ['SECO', 'HUMEDO', 'GOTEO', 'FLUJO'] en UI | Grilla UI (Capa C / Implícita) | Siempre (en todo valor numérico ingresado) | C Front · restringe selección | lggColumns.tsx:708 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No existe cruce con el nivel freático medido (`waterTableM`): se puede registrar 'SECO' a profundidades inferiores al nivel freático comprobado.
- Comentario: 

**Por verificar:**
- Si la BD admite sinónimos como 'MOJADO' o si fuerza los cuatro estados estándar.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Condición de agua 'SECO' a profundidad inferior al nivel freático medido | Si de > waterTableM y agua_obs == 'SECO' | ADVERTENCIA | Inconsistencia con cota piezometrica / nivel freatico comprobado | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `turno` — Turno de Operación / Perforación (D / N)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Turno` · **Tipo:** Texto `VARCHAR(2)` · **Nulable en BD:** Sí · **Origen del valor:** Selector cerrado / Valor por defecto 'D' / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 7 de 7 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `turno.OBL.1` | Campo obligatorio para guardar corrida | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | mandatoryRules.ts:72 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.OBL.2` | Regla de obligatoriedad en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | `CRITICA` · Bloquea guardado / Rechaza inserción | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:118 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.TIP.1` | Tipo y tamaño en BD: texto `VARCHAR(2)` | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:118 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.LIM.1` | Catálogo cerrado ['D', 'N'] en backend | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:387 | LGG-CAT-003 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.LIM.2` | Selector cerrado ['D', 'N'] en UI | Grilla UI (Capa C / Implícita) | Siempre | C Front · restringe selección | lggColumns.tsx:720 | LGG-CAT-003 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `turno.TRN.1` | Inicialización automática por defecto en 'D' (Día) | Grilla UI (Capa C / Implícita) | Siempre | C Front · valor por defecto al crear corrida | useLggState.ts:60 | LGG-CAT-003 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- No se valida alternancia lógica de turnos entre corridas correlativas.
- Comentario: 

**Por verificar:**
- Si la BD admite turnos mixtos o solo 'D' y 'N'.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Revisión Excel (Backend) | Salto de turno no correlativo entre corridas consecutivas | En corridas consecutivas si turno salta erratico | ADVERTENCIA | Audita consistencia de avance entre turno dia y noche | [ ] Aprobado<br>[ ] Desaprobado<br>[x] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `comentarios` — Observaciones de Geotecnia / Perforación

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.Comentarios` · **Tipo:** Texto `VARCHAR(MAX)` · **Nulable en BD:** Sí · **Origen del valor:** Ingresado a mano / Excel (Opcional)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 4 de 4 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `comentarios.OBL.1` | Campo opcional en frontend UI | Motor QAQC (Frontend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | mandatoryRules.ts:77 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `comentarios.OBL.2` | Campo opcional en backend | Revisión Excel (Backend) | Siempre (en toda corrida no vacante) | Opcional · No genera bloqueo ni error si está vacío | lgg_rules.py:75 | LGG-MAN-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `comentarios.OBL.3` | Nulable en BD | Base de Datos (SQL Server) | Siempre (en toda corrida no vacante) | A BD · admite NULL | models.py:149 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `comentarios.TIP.1` | Tipo y tamaño en BD: texto libre | Base de Datos (SQL Server) | Siempre | Estructural · Define tipo de dato y precisión en BD | models.py:149 | GEN-BD-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Columna SIN REGLAS explícitas ni longitud máxima en UI.
- Comentario: 

**Por verificar:**
- Si se admiten caracteres de control o saltos de línea al pegar desde Excel.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Grilla UI (Capa C / Implícita) | Longitud máxima de texto en comentarios (ej. 1000 caracteres) | Al escribir o pegar texto | INFO | Evita desbordamiento visual de la celda y previene cadenas excesivamente pesadas | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.7 Variables Calculadas y Controles Derivados

#### `perf` — Longitud de Maniobra / Avance Perforado (a - de)

- **Columna en BD:** Atributo derivado en UI / Auditoría Backend (`a - de`) · **Tipo:** Decimal autocalculado `(10,2)` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo / Excel
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 2 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `perf.CAL.1` | Autocalculado reactivo de avance en grilla UI: perf = a - de | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | lggColumns.tsx:184-194 | LGG-TRN-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `perf.CRU.1` | Discrepancia entre avance reportado y cálculo A - De en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:480 | LGG-TRN-002 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | Formato 2026: verificar si se mantendra soporte |

**Brechas (solo hechos, sin decisión):**
- En la grilla UI el avance no es editable directamente; se calcula siempre de la resta de cotas.
- Comentario: 

**Por verificar:**
- Si se persiste en BD en alguna columna desnormalizada o se calcula siempre al vuelo.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `frf` — Factor de Roca Fracturada (FRF)

- **Columna en BD:** `dbo.LogueoGeotecnicoGeneral.FRF` · **Tipo:** Decimal / Entero `NUMERIC(10,2)` · **Nulable en BD:** Sí · **Origen del valor:** Autocalculado reactivo en UI / Fórmula oficial en Backend
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 5 de 5 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `frf.CAL.1` | Autocalculado reactivo en UI mediante fórmula aproximada | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | lggColumns.tsx:254-259 | LGG-FRF-001 | Activa | [ ] Mantener<br>[x] Modificar<br>[ ] Eliminar<br>[ ] En duda | Unificar formula con backend: backend usa floor(round(lrf*100)/5)+1 mientras frontend usa round(frac_nat/rec_m) |
| `frf.CRU.1` | Consistencia de FRF con fórmula geomecánica oficial en backend | Revisión Excel (Backend) | Siempre | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:432-442 | LGG-FRF-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.TIP.1` | Validación de valor entero en FRF reportado | Revisión Excel (Backend) | Siempre en importación de celdas numéricas | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:423 | LGG-FRF-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.LIM.1` | No negatividad en FRF | Revisión Excel (Backend) | Siempre (en todo valor numérico ingresado) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:418 | LGG-RNG-003 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `frf.EXC.1` | Aislamiento de causa raíz: suprime error si insumos son incompletos o negativos | Revisión Excel (Backend) | Cuando rec_m o frac_nat faltan o son negativos | A Back · lógica de supresión (`R130`) | lgg_rules.py:410-415 | LGG-FRF-003 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Discrepancia de fórmula: Frontend calcula `round(frac_nat / rec_m)` mientras backend aplica `floor(round(lrf*100)/5) + 1` (`LGG-FRF-001`).
- Comentario: 

**Por verificar:**
- Definición oficial aprobada por Geotecnia para unificar el cálculo entre Front y Back.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rec_pct` — Porcentaje de Recuperación (rec_m / perf * 100)

- **Columna en BD:** Atributo derivado en UI · **Tipo:** Decimal autocalculado `(5,1)%` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo en UI
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 1 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rec_pct.CAL.1` | Autocalculado reactivo de porcentaje de recuperación | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | lggColumns.tsx:222-235 | LGG-REC-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Si perf = 0, el frontend maneja la división por cero retornando 0% silenciosamente.
- Comentario: 

**Por verificar:**
- Si la BD almacena `rec_pct` o lo calcula en vistas de reporte.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Porcentaje de recuperación mayor al 100% (rec_pct > 100) | Siempre que perf > 0 | ALERTA/CRITICA | Salvo casos excepcionales de esponjamiento comprobado, no puede recuperarse mas del 100% | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rqd_pct` — Porcentaje de RQD (rqd_m / perf * 100)

- **Columna en BD:** Atributo derivado en UI · **Tipo:** Decimal autocalculado `(5,1)%` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo en UI
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 1 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rqd_pct.CAL.1` | Autocalculado reactivo de porcentaje RQD | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | lggColumns.tsx:237-250 | LGG-REC-002 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Fórmula calculada sobre avance `perf`, coincidente con la definición estándar de Deere (1964).
- Comentario: 

**Por verificar:**
- Si en formaciones con sobre-perforación se admite `rqd_pct > 100%`.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Porcentaje de RQD mayor al porcentaje de recuperación (rqd_pct > rec_pct) | Siempre | CRITICA | El RQD es un subconjunto de la recuperacion, no puede superar el porcentaje recuperado | [x] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `sum_frags` — Control de Balance de Testigos (rqd + lrf + small)

- **Columna en BD:** Atributo derivado en UI / Auditoría Formato 2026 · **Tipo:** Decimal autocalculado `(10,2)` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo en UI / Excel Formato 2026
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 3 de 3 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sum_frags.CAL.1` | Autocalculado reactivo en grilla UI de balance de fragmentos | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | lggColumns.tsx:285-294 | LGG-REC-005 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `sum_frags.CRU.1` | Discrepancia en suma reportada de fragmentos en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:482 | LGG-REC-006 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | Formato 2026: verificar soporte |
| `sum_frags.CRU.2` | Suma de fragmentos reportada excede avance en Formato 2026 | Revisión Excel (Backend) | Solo si Excel incluye columnas de Formato 2026 | `ALERTA` · Registra anomalía en reporte Excel de auditoría | lgg_rules.py:485 | LGG-REC-006 | **Dormida / Inactiva en Formato Estándar (solo Formato 2026)** | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[x] En duda | Formato 2026: verificar soporte |

**Brechas (solo hechos, sin decisión):**
- El formato 2026 incluye una columna física en Excel para la suma declarada, la cual no existe en la grilla web.
- Comentario: 

**Por verificar:**
- Si la columna reportada debe incorporarse a la vista web para compatibilidad.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `sum_frac_buz` — Balance Angular de Fracturas (buz30 + buz60 + buz90)

- **Columna en BD:** Atributo derivado en UI · **Tipo:** Entero autocalculado `INT` · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado reactivo en UI
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 1 de 1 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sum_frac_buz.CAL.1` | Autocalculado reactivo de la suma de los tres bins angulares de fracturas | Grilla UI (Capa C / Implícita) | En tiempo real al cambiar valores de entrada | Silencioso · Clamping / Autocalculado reactivo en UI | lggColumns.tsx:540-552 | LGG-FRC-001 | Activa | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Permite contrastar visualmente la suma con `frac_nat` en tiempo real.
- Comentario: 

**Por verificar:**
- Si la UI debe autocompletar `frac_nat` con este valor o mantener ingreso manual.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

#### `rmr76_89` — Puntuaciones y Clasificación Geomecánica RMR 76 / 89

- **Columna en BD:** Atributo derivado en UI / Reglas Heurísticas Backend · **Tipo:** Score numérico `[0, 100]` y clase geomecánica I a V · **Nulable en BD:** N/A · **Origen del valor:** Autocalculado en UI (`useLggState.ts`) / Heurísticas de auditoría (`heavy_rules.py`)
- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔
- **Avance:** 2 de 2 decididas

| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `rmr.CAL.1` | Detección contextual de zona triturada continua sin estructura mayor | Auditoría Pesada (Backend) | Solo en pipeline de auditoría pesada por lotes (multi-corrida) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | heavy_rules.py:126-174 | LGG-HVY-001 | **Auditoría pesada (no corre al guardar ni al cargar Excel regular)** | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |
| `rmr.CAL.2` | Detección contextual de caída abrupta de competencia en litología homogénea | Auditoría Pesada (Backend) | Solo en pipeline de auditoría pesada por lotes (multi-corrida) | `ALERTA` · Registra anomalía en reporte Excel de auditoría | heavy_rules.py:177-224 | LGG-HVY-002 | **Auditoría pesada (no corre al guardar ni al cargar Excel regular)** | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |

**Brechas (solo hechos, sin decisión):**
- Las heurísticas contextuales pesadas (`R_HVY_CRUSHED_ZONE` y `R_HVY_COMPETENCE_DROP`) corren solo en auditoría masiva backend y no en tiempo real en la UI.
- Comentario: 

**Por verificar:**
- Si las advertencias heurísticas deben incorporarse como avisos no bloqueantes en la grilla.

**Considerar nuevas reglas:**
| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado | 
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
"""


def main():
    if not os.path.exists(MD_FILE):
        print(f"Error: no existe {MD_FILE}")
        sys.exit(1)

    with open(MD_FILE, "r", encoding="utf-8") as f:
        content = f.read()

    # Buscar el inicio de rqd_m
    anchor_start = "#### `rqd_m` — Metraje RQD (Fragmentos >= 10 cm) (m)"
    # Buscar el final de la sección 3 (antes de Apéndice A)
    anchor_end = "## APÉNDICE A. FICHAS DE DETALLE (SIN DECISIÓN)"

    if anchor_start not in content or anchor_end not in content:
        print("Error: anclas de corte no encontradas")
        sys.exit(1)

    idx_start = content.index(anchor_start)
    idx_end = content.index(anchor_end)

    # Conservar todo antes de rqd_m
    part_before = content[:idx_start]
    # Conservar todo desde Apéndice A en adelante
    part_after = content[idx_end:]

    # Asegurar delimitador previo
    new_content = part_before + REPLACEMENT_TEXT + "\n---\n\n" + part_after

    with open(MD_FILE, "w", encoding="utf-8") as f:
        f.write(new_content)

    print(f"Éxito: {MD_FILE} actualizado desde rqd_m hasta el final de Sección 3.")


if __name__ == "__main__":
    main()

