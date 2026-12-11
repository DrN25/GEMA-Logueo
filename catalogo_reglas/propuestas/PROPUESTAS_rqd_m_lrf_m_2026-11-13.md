# Propuestas de Reglas Faltantes: `rqd_m` y `lrf_m` (Módulo LGG)

**Fecha de emisión:** 2026-11-13  
**Campos evaluados:**  
- `rqd_m` — Metraje RQD (Fragmentos $\ge 10\text{ cm}$) (m) (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`)  
- `lrf_m` — Longitud de Roca Fracturada / Triturada (m) (`dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada`)  
**Campos de cruce vinculados:** `rec_m`, `perf`, `lito1`, `resistencia`, `grado_intemp`, `frac_nat`, `small_frag_m`, `frf`  
**Base de datos de calibración:** `LGG_2020-2025_V2.xlsx` (Hoja `BD LGG`, 25,959 filas de logueo real)  
**Scripts de análisis:** `Logueo/GEMA-Logueo/catalogo_reglas/propuestas/analisis/`  
**Archivos CSV de respaldo:**  
- `filas_rqd_en_ovd.csv` (16 filas)  
- `filas_rqd_en_cwc_rs.csv` (24 filas)  
- `filas_lrf_igual_rec_rqd_pos.csv` (11 filas)  
- `filas_roca_masiva_rqd0.csv` (8 filas)  
- `filas_rqd_mas_lrf_excede_rec.csv` (847 filas)  

---

## 1. Paso 0 Obligatorio: Control de Duplicados y Estado Actual

Para no contradecir ni reproducir decisiones vinculantes ya tomadas en `02_LOGUEO_GENERAL_LGG.md`, se extrajo y contrastó el inventario completo de reglas vigentes para `rqd_m`, `lrf_m` y sus variables acopladas (`small_frag_m`, `sum_frags`, `rqd_pct`, `frf`).

### 1.1 Inventario de Reglas Existentes en el Catálogo

| Campo | ID Regla | Capa | Qué hace | Decisión en Catálogo | Comentario del Catálogo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `rqd_m` | `rqd_m.OBL.1` | Motor QAQC | Campo obligatorio para guardar corrida; 0m es válido | [x] Mantener | Obligatorio |
| `rqd_m` | `rqd_m.OBL.2` | Revisión Excel | Obligatoriedad en backend | [x] Mantener | Obligatorio |
| `rqd_m` | `rqd_m.OBL.3` | SQL Server | Nulable en BD | [x] Mantener | Admite NULL |
| `rqd_m` | `rqd_m.TIP.1` | SQL Server | Tipo `NUMERIC(10,2)` | [x] Modificar | Debe estar también en Grilla UI |
| `rqd_m` | `rqd_m.LIM.1` | Revisión Excel | No negatividad (`rqd_m >= 0`) | [ ] Mantener | Alerta si `< 0` |
| `rqd_m` | `rqd_m.LIM.2` | Grilla UI | Clamping reactivo a mínimo -1 | [ ] Mantener | Representa S/D o vacío interno |
| `rqd_m` | `rqd_m.CRU.1` | Revisión Excel | `rqd_m <= rec_m` | [ ] Mantener | Alerta visual en backend |
| `rqd_m` | `rqd_m.CRU.2` | Revisión Excel | Incompatibilidad: RQD > 0 con R0-R1 o fn=0 con perf>0.1 | [ ] Mantener | Regla R141 (Ausente en Front QAQC) |
| `rqd_m` | `rqd_m.TRN.1` | Grilla UI | Vacío se mapea internamente a -1 | [ ] Mantener | Render '-' en celda |
| `lrf_m` | `lrf_m.OBL.1` | Motor QAQC | Obligatorio para guardar corrida; 0m es válido | [ ] Mantener | Obligatorio |
| `lrf_m` | `lrf_m.OBL.2` | Revisión Excel | Obligatoriedad en backend | [ ] Mantener | Obligatorio |
| `lrf_m` | `lrf_m.OBL.3` | SQL Server | Nulable en BD | [ ] Mantener | Admite NULL |
| `lrf_m` | `lrf_m.TIP.1` | SQL Server | Tipo `NUMERIC(10,2)` | [ ] Mantener | En BD |
| `lrf_m` | `lrf_m.LIM.1` | Revisión Excel | No negatividad (`lrf_m >= 0`) | [ ] Mantener | Alerta si `< 0` |
| `lrf_m` | `lrf_m.LIM.2` | Grilla UI | Clamping reactivo a mínimo -1 | [ ] Mantener | S/D |
| `lrf_m` | `lrf_m.CRU.1` | Revisión Excel | `lrf_m <= rec_m` | [ ] Mantener | Alerta si LRF excede recuperación |
| `small_frag_m` | `small_frag_m.CRU.1` | Revisión Excel | `rqd + lrf + small <= perf` | [ ] Mantener | Suma no excede avance |
| `small_frag_m` | `small_frag_m.CRU.2` | Revisión Excel | `rqd + lrf + small <= rec_m + 0.02` | [ ] Mantener | Tolerancia física de 2 cm |
| `small_frag_m` | `small_frag_m.CRU.3` | Grilla UI | Indicador rojo reactivo si suma excede | [ ] Mantener | `sum_control_check` |
| `frf` | `frf.CRU.1` | Revisión Excel | $FRF = \text{floor}(\text{round}(LRF \times 100)/5) + 1$ | [ ] Mantener | Fórmula oficial backend |
| `frf` | `frf.CAL.1` | Grilla UI | $FRF \approx \text{round}(frac\_nat / rec\_m)$ | [ ] Modificar | Discrepancia con backend |

---

### 1.2 Tabla de Control de Duplicados de Ideas Candidatas

| Idea Candidata | Clasificación | Fila del Catálogo Relacionada | Justificación Técnica / Decisión Vinculante |
| :--- | :--- | :--- | :--- |
| **`rqd_m <= rec_m`** (Metraje RQD no excede recuperación) | **`DUPLICADA`** | `rqd_m.CRU.1` | Ya existe explícitamente en el catálogo con código `LGG-REC-002`. No se propone nuevamente. |
| **`lrf_m <= rec_m`** (Longitud de roca fracturada no excede recuperación) | **`DUPLICADA`** | `lrf_m.CRU.1` | Ya existe explícitamente con código `LGG-REC-003`. Se analiza su comportamiento en la Sección 4. |
| **`rqd_m` incompatible con roca blanda R0-R1** | **`DUPLICADA`** | `rqd_m.CRU.2` | Cubierta por la regla `R141` (`LGG-GEO-004`). Solo falta implementarla en Frontend (brecha ya registrada). |
| **`lrf_m <= perf`** (LRF menor o igual a avance) | **`REDUNDANTE`** | `lrf_m.CRU.1` y `rec_m.CRU.1` | Dado que `lrf_m <= rec_m` y `rec_m <= perf`, la condición contra `perf` queda lógicamente absorbida. |
| **Balance total de testigos:** $\text{rqd} + \text{lrf} + \text{small} \le \text{rec} + 0.02$ | **`DUPLICADA`** | `small_frag_m.CRU.2` | Ya existe en la sección de fragmentos menores (`LGG-REC-005`). |
| **`frac_nat == 0` implica `lrf_m == 0`** | **`DESCARTADA (ERRÓNEA)`** | N/A | Falsa premisa técnica. En rocas intensamente trituradas / cizalladas, las microfracturas no se cuentan en `frac_nat`; se mide `lrf_m` y se estiman por FRF. Forzarla generaría 2,170 falsos positivos. |
| **Prohibición de RQD en Cobertura / Aluvión (`lito1 == 'OVD'` y `rqd_m > 0`)** | **`NUEVA`** | Brecha en `rqd_m` / `lito1` | No existe en el catálogo. ASTM D6032 y Deere (1964) prohíben RQD en suelo/cobertura. 16 filas históricas violan este criterio. |
| **Incompatibilidad de RQD en Meteorización Completa W5 o Suelo Residual W6 (`grado_intemp in ['CWC', 'RS']` y `rqd_m > 0`)** | **`NUEVA`** | Brecha explícita en `rqd_m` | Citada como brecha en el catálogo: *"No existe regla que fuerce RQD = 0 cuando el intemperismo es W5"*. 24 filas violan esto en el Excel. |
| **Inconsistencia física de RQD positivo cuando el 100% de la recuperación es roca triturada (`lrf_m == rec_m` y `rec_m >= 0.20m` y `rqd_m > 0`)** | **`NUEVA`** | Brecha en `rqd_m.CRU` y `lrf_m.CRU` | Si el 100% del testigo es triturado/molido, no pueden existir físicamente trozos sanos $\ge 10\text{ cm}$. 11 filas en el Excel presentan este error. |
| **Anomalía de roca masiva sin fracturas ni trituración con RQD nulo (`frac_nat == 0`, `rec_m >= 0.50m`, `rqd_m == 0`, `lrf_m == 0`)** | **`NUEVA`** | "Por verificar" en `rqd_m` | El catálogo pregunta: *"Si frac_nat=0 con rec_m>0.5m y rqd_m=0 se considera físicamente posible o incoherente"*. Corresponde a omisión de logueo. |

---

## 2. Resumen de Perfil de Datos Reales (`LGG_2020-2025_V2.xlsx`)

Se analizó la hoja `BD LGG` con **25,959 filas**. Todas las operaciones numéricas se ejecutaron convirtiendo a `Decimal`, redondeando a 2 decimales con `ROUND_HALF_UP` y comparando en centímetros enteros.

### 2.1 Perfil Estadístico de `rqd_m` (Metraje RQD $\ge 10\text{ cm}$)

| Métrica | Valor Absoluto | Porcentaje (%) | Comentario Técnico |
| :--- | :--- | :--- | :--- |
| **Total de filas evaluadas** | 25,959 | 100.00% | Universo completo de corridas 2020–2025 |
| **Valores vacíos (`None` o `""`)** | 0 | 0.00% | Ninguna fila vacía en la base histórica |
| **Valores igual a cero (`0.00 m`)** | 1,744 | 6.72% | Roca intensamente fracturada o sin trozos $\ge 10\text{ cm}$ |
| **Centinelas de No Aplica (`-1.00`)** | 189 | 0.73% | Utilizado en tramos de sobrecapa inicial (`OVD`) o tramos sin recuperación |
| **Valores positivos (`> 0.00 m`)** | 24,026 | 92.55% | Corridas con presencia efectiva de testigos sanos $\ge 10\text{ cm}$ |
| **Negativos inválidos (`< -1.00` o entre `-1` y `0`)**| 0 | 0.00% | No existen valores negativos corruptos en la data |

**Distribución sobre valores positivos ($n = 24,026$):**
- **Mínimo:** $0.01\text{ m}$ (Anomalía: trozos $< 10\text{ cm}$ sumados por error)
- **Percentil 1 (p1):** $0.10\text{ m}$ (Coincide exactamente con el límite normativo de 1 fragmento de $10\text{ cm}$)
- **Percentil 5 (p5):** $0.20\text{ m}$
- **Percentil 50 (Mediana):** $1.45\text{ m}$
- **Percentil 95 (p95):** $1.55\text{ m}$
- **Percentil 99 (p99):** $1.62\text{ m}$
- **Máximo:** $1.95\text{ m}$ (En corridas largas de $2.00\text{ m}$ a $3.00\text{ m}$ de avance)

---

### 2.2 Perfil Estadístico de `lrf_m` (Longitud de Roca Fracturada / Triturada)

| Métrica | Valor Absoluto | Porcentaje (%) | Comentario Técnico |
| :--- | :--- | :--- | :--- |
| **Total de filas evaluadas** | 25,959 | 100.00% | Universo completo de corridas 2020–2025 |
| **Valores vacíos (`None` o `""`)** | 0 | 0.00% | Ninguna fila vacía |
| **Valores igual a cero (`0.00 m`)** | 19,202 | 73.97% | Macizos competentes sin tramos de roca triturada |
| **Centinelas de No Aplica (`-1.00`)** | 244 | 0.94% | Tramos iniciales de sobrecapa o sin recuperación |
| **Valores positivos (`> 0.00 m`)** | 6,513 | 25.09% | Corridas que intersectan zonas de cizalla, fallas o trituración |
| **Negativos inválidos (`< -1.00` o entre `-1` y `0`)**| 0 | 0.00% | No se detectaron negativos anómalos |

**Distribución sobre valores positivos ($n = 6,513$):**
- **Mínimo:** $0.01\text{ m}$
- **Percentil 1 (p1):** $0.05\text{ m}$ (Sensibilidad de registro del logueador: $5\text{ cm}$)
- **Percentil 5 (p5):** $0.05\text{ m}$
- **Percentil 50 (Mediana):** $0.27\text{ m}$
- **Percentil 95 (p95):** $1.30\text{ m}$
- **Percentil 99 (p99):** $2.00\text{ m}$
- **Máximo:** $12.40\text{ m}$ (Fila 15719: tramo de caverna kárstica vacía de $58.25\text{ m}$ a $70.65\text{ m}$)

---

## 3. Propuestas de Reglas NUEVAS

A continuación se presentan únicamente las reglas que pasaron el filtro de duplicados y contradicciones, demostrando fundamento geomecánico y respaldo empírico en los datos.

### 3.1 Tabla de Reglas Propuestas (Formato Catálogo de 9 Columnas)

| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Revisión Excel (Backend) · Motor QAQC (Frontend) | **`rqd_m.CRU.3`**: Incompatibilidad geológica de RQD en Cobertura / Suelo Aluvial (`lito1 == 'OVD'` y `rqd_m > 0`) | Siempre que `lito1 == 'OVD'` | `CRITICA` | Norma ASTM D6032 y Deere (1964): el RQD aplica exclusivamente a testigos de roca sana (*sound rock*). En cobertura no consolidada (OVD), RQD debe ser 0 o -1. 16 filas históricas violan esta regla por arrastre de código litológico o medición de gravas aluviales. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Revisión Excel (Backend) · Motor QAQC (Frontend) | **`rqd_m.CRU.4`**: Incompatibilidad por meteorización completa o suelo residual ISRM W5-W6 (`grado_intemp in ['CWC', 'RS']` y `rqd_m > 0`) | Siempre que `grado_intemp` sea CWC o RS | `CRITICA` en RS · `ADVERTENCIA` en CWC | Norma ISRM (1978) y ASTM D6032 (Secc. 6.2): la roca descompuesta a condición de suelo (CWC/W5) o suelo residual (RS/W6) no califica como roca sana. En el Excel histórico, 1 fila con RS y 23 filas con CWC declaran RQD $> 0$ (algunas con 1.50m de RQD completo, lo cual es físicamente imposible en suelo). | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend) · Revisión Excel (Backend) | **`rqd_m.CRU.5` / `lrf_m.CRU.2`**: Inconsistencia física de RQD cuando el 100% de la recuperación es roca triturada (`lrf_m == rec_m` y `rec_m >= 0.20m` y `rqd_m > 0`) | Siempre que `lrf_m == rec_m` y `rec_m >= 0.20m` | `CRITICA` | Si el 100% de la corrida recuperada es clasificada como roca triturada/cizallada (LRF), es una contradicción física registrar piezas sanas $\ge 10\text{ cm}$. La cota máxima de LRF en presencia de RQD es $\text{rec\_m} - \text{rqd\_m}$. Detectadas 11 filas con este error en el Excel. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Revisión Excel (Backend) · Motor QAQC (Frontend) | **`rqd_m.CRU.6`**: Incompatibilidad de testigo masivo sin fracturas naturales ni trituración con RQD nulo (`lito1 != 'OVD'` y `frac_nat == 0` y `rec_m >= 0.50m` y `rqd_m == 0` y `lrf_m == 0`) | Solo si `rec_m >= 0.50m` en roca sana | `ADVERTENCIA` | Deere (1964) y ASTM D6032: si un testigo recuperado $\ge 0.50\text{ m}$ no tiene fracturas naturales y no está triturado, el núcleo es continuo o sus roturas son mecánicas inducidas (las cuales deben ensamblarse). Un RQD de 0 metros evidencia una omisión total de medición por parte del logueador. Detectadas 8 filas en el Excel histórico (ej. Fila 25916: MZD R4 con 1.6m de recuperación y 0 fracturas con RQD=0). | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### 3.2 Fichas Técnicas Detalladas de las Reglas Propuestas

#### Ficha 1: `rqd_m.CRU.3` — Incompatibilidad de RQD en Cobertura Aluvial / Suelo OVD
- **Identificador unificado:** `LGG-RQD-OVD-001`
- **Condición lógica exacta (normalizada):**
  $$\text{lito1} == \text{'OVD'} \quad \land \quad \text{ROUND}(\text{rqd\_m}, 2) > 0.00$$
- **Severidad:** `CRITICA` (Bloquea guardado en Frontend QAQC; genera fila de error en reporte de Revisión Excel).
- **Mensaje al usuario:**
  > *"Error en corrida [De]-[A]: La litología está clasificada como Cobertura/Suelo Aluvial ('OVD'), en la cual no aplica cálculo de RQD por norma ASTM D6032. Corrija el RQD a 0 (o -1), o reclasifique la litología a roca si se recuperó basamento competente."*
- **Fundamento geomecánico:** Deere (1964); ASTM D6032-17 *"Standard Test Method for Determining Rock Quality Designation (RQD) of Core"*, Secciones 1.2 y 6.2: El RQD mide la calidad del macizo rocoso (*rock mass*). Los depósitos de cobertura no consolidada, aluvión o gravas superficiales carecen de matriz rocosa continua; medir trozos individuales como RQD falsea el índice geomecánico de la roca en los modelos de mina.
- **Evidencia empírica en Excel:** **16 filas violan esta regla** (detalladas en `filas_rqd_en_ovd.csv`).
  - *Fila 1366* (Taladro `FEGT20-007`, Corrida 1360, 2.90m a 3.90m): `Rec=0.50m`, `RQD=0.30m`, `Lito=OVD`. Comentario: *"Sin línea de orientación"*.
  - *Fila 20262* (Taladro `FEGT24-005`, Corrida 20256, 3.30m a 4.90m): `Rec=1.60m`, `RQD=1.42m`, `Lito=OVD`. Comentario: *"RF: 3.30 - 3.44 m, 4.20 - 4.24 m"*. (Evidencia clara de roca sana perforada donde se arrastró el código OVD).
- **Asignación en las 4 capas:**
  - **Backend (Revisión Excel):** Valida la condición y emite fila de auditoría.
  - **Frontend (Motor QAQC):** Resalta la celda `rqd_m` y `lito1` en rojo; genera tarjeta de bloqueo.
  - **Grilla UI:** Si el usuario selecciona `lito1 = 'OVD'`, clampa automáticamente `rqd_m` a `0.00` (o `-1`), permitiendo edición manual solo si se cambia la litología.
  - **BD (SQL Server):** Sin cambio de esquema (definida a nivel de aplicación).

---

#### Ficha 2: `rqd_m.CRU.4` — Incompatibilidad por Meteorización Completa / Suelo Residual ISRM W5-W6
- **Identificador unificado:** `LGG-RQD-W5-001`
- **Condición lógica exacta:**
  $$\text{grado\_intemp} \in \{\text{'CWC'}, \text{'RS'}\} \quad \land \quad \text{ROUND}(\text{rqd\_m}, 2) > 0.00$$
- **Severidad:**
  - Si $\text{grado\_intemp} == \text{'RS'}$ (Residual Soil / W6): `CRITICA`.
  - Si $\text{grado\_intemp} == \text{'CWC'}$ (Completely Weathered Core / W5): `ADVERTENCIA`.
- **Mensaje al usuario:**
  > *"Advertencia en corrida [De]-[A]: El grado de intemperismo está registrado como Completamente Meteorizado / Suelo Residual ([grado_intemp]). Según ISRM (1978) y ASTM D6032, la roca descompuesta a condición de suelo debe registrar RQD = 0. Verifique si el intemperismo real es moderado (MWM/HWA) o si los trozos medidos corresponden a roca competente."*
- **Fundamento geomecánico:** ISRM (1978) *"Suggested Methods for the Quantitative Description of Discontinuities in Rock Masses"*; ASTM D6032 Secc. 6.2: *"Core that is completely weathered to the condition of a soil (ISRM Grade V / Grade VI) is by definition not sound rock and should not be counted toward RQD"*.
- **Evidencia empírica en Excel:** **24 filas violan esta regla** (1 fila con `RS` y 23 filas con `CWC`, exportadas en `filas_rqd_en_cwc_rs.csv`).
  - *Fila 878* (Taladro `FEGT20-005`, Corrida 872, 8.80m a 9.60m): `Rec=0.50m`, `RQD=0.30m`, `Grado Intemp = RS` (Residual Soil).
  - *Filas 4798–4800* (Taladro `FEGT21-006`, Corridas 4792–4794, 304.75m a 309.20m): Corridas de $1.50\text{ m}$ con recuperación de $1.50\text{ m}$ y $RQD = 1.50\text{ m}$ (100% RQD) catalogadas con intemperismo `CWC` a más de 300 metros de profundidad. (Evidencia de un error tipográfico en el grado de meteorización o contradicción geomecánica).
- **Asignación en las 4 capas:**
  - **Backend:** Emite advertencia en reporte Excel.
  - **Frontend:** Tarjeta de advertencia amarilla que requiere confirmación del geólogo.

---

#### Ficha 3: `rqd_m.CRU.5` / `lrf_m.CRU.2` — Inconsistencia de RQD con 100% de Roca Triturada
- **Identificador unificado:** `LGG-LRF-REC-RQD-001`
- **Condición lógica exacta:**
  $$\text{ROUND}(\text{lrf\_m}, 2) == \text{ROUND}(\text{rec\_m}, 2) \quad \land \quad \text{rec\_m} \ge 0.20 \quad \land \quad \text{ROUND}(\text{rqd\_m}, 2) > 0.00$$
- **Severidad:** `CRITICA`.
- **Mensaje al usuario:**
  > *"Error en corrida [De]-[A]: Conflicto geométrico en balance de testigos. Se declaró que el 100% del testigo recuperado es roca triturada/cizallada (LRF = [lrf_m] m de Rec = [rec_m] m), pero simultáneamente se reporta RQD = [rqd_m] m. Si existen trozos sanos $\ge 10\text{ cm}$, LRF no puede ser igual a la recuperación total."*
- **Fundamento geomecánico:** La Longitud de Roca Fracturada (`LRF`) cuantifica tramos de testigos reducidos a grava, suelo de falla (*gouge*) o fragmentos $< 5$ a $10\text{ cm}$. Por definición geométrica elemental, si $\text{LRF} = \text{rec\_m}$, no queda longitud física disponible en la bandeja para alojar piezas de roca sólida $\ge 10\text{ cm}$.
- **Evidencia empírica en Excel:** **11 filas presentan esta contradicción** (exportadas en `filas_lrf_igual_rec_rqd_pos.csv`).
  - *Fila 2543* (`FEGT20-012`, Corrida 2537, 2.50m a 3.20m): `Rec=0.50m`, `LRF=0.50m`, `RQD=0.20m`. Comentario: *"Zona fracturada todo el tramo perforado"*.
  - *Fila 23452* (`FEGT25-056`, Corrida 23446, 268.70m a 269.20m): `Rec=0.25m`, `LRF=0.25m`, `RQD=0.25m`.
- **Asignación en las 4 capas:**
  - **Backend:** Error bloqueante en auditoría.
  - **Frontend:** Resalta ambas celdas (`lrf_m` y `rqd_m`) en rojo y bloquea guardado.

---

#### Ficha 4: `rqd_m.CRU.6` — Testigo Masivo sin Fracturas con RQD Nulo
- **Identificador unificado:** `LGG-RQD-MAS-001`
- **Condición lógica exacta:**
  $$\text{lito1} \neq \text{'OVD'} \quad \land \quad \text{frac\_nat} == 0 \quad \land \quad \text{rec\_m} \ge 0.50 \quad \land \quad \text{rqd\_m} == 0.00 \quad \land \quad \text{lrf\_m} == 0.00$$
- **Severidad:** `ADVERTENCIA`.
- **Mensaje al usuario:**
  > *"Advertencia en corrida [De]-[A]: Se recuperaron [rec_m] m de roca competente sin fracturas naturales (frac_nat = 0) y sin roca triturada (LRF = 0), pero el RQD registrado es 0.00 m. Verifique si se omitió la medición de fragmentos $\ge 10\text{ cm}$ o si las fracturas existentes no fueron registradas."*
- **Fundamento geomecánico:** Deere (1964); Bieniawski (1989): Si un testigo de roca competente no tiene discontinuidades naturales en medio metro o más de perforación continua, el macizo es masivo ($RQD \approx 100\%$). Registrar $RQD = 0$ con 0 fracturas y 0 trituración representa una omisión evidente de logueo.
- **Evidencia empírica en Excel:** **8 filas violan esta condición** (exportadas en `filas_roca_masiva_rqd0.csv`).
  - *Fila 25916* (`FEGT25-059`, Corrida 25910, 9.70m a 11.30m): `Rec=1.60m`, `RQD=0.00m`, `LRF=0.00m`, `FN=0`, `Lito=MZD` (Monzodiorita), `Resistencia=R4` (Roca muy resistente, 100–250 MPa). El geólogo olvidó ingresar el RQD de un testigo macizo de 1.6 metros.
  - *Fila 7927* (`FEGT21-020`, Corrida 7921, 61.40m a 62.85m): `Rec=1.45m`, `RQD=0.00m`, `LRF=0.00m`, `FN=0`, `Lito=TBX` (Brecha tobácea), `Resistencia=R2`.
- **Asignación en las 4 capas:**
  - **Backend:** Emite advertencia en reporte Excel.
  - **Frontend:** Tarjeta de advertencia amarilla que solicita confirmar si el testigo fue realmente medido.

---

## 4. Observaciones Técnicas sobre Decisiones del Catálogo Actual

Esta sección no contiene reglas nuevas; recoge **fricciones empíricas críticas** detectadas en los datos reales frente a las reglas vigentes en `02_LOGUEO_GENERAL_LGG.md`.

### 4.1 Fricción en `lrf_m.CRU.1` (`lrf_m <= rec_m`) y el Logueo de Zonas de Falla / Cavidades Kársticas
- **Situación actual:** La regla `lrf_m.CRU.1` (`LGG-REC-003`) establece que la longitud de roca fracturada debe ser menor o igual a la recuperación (`lrf_m <= rec_m`).
- **Hallazgo empírico:**
  - En la base histórica existen **394 filas donde `lrf_m > rec_m`**, y **836 filas donde `rqd_m + lrf_m > rec_m + 0.02`**.
  - Al auditar los comentarios de estas filas, se descubrió una **práctica operacional sistemática de los geólogos de campo**:
    Cuando la perforación atraviesa una zona de cizalla intensa, falla tectónica o cavidad kárstica con lavado de finos por inyección de agua, la recuperación física en bandeja es mínima o nula (`rec_m = 0.00` a `0.30 m`), pero los geólogos anotan en `LRF` la **potencia geológica total de la estructura según el avance de las barras de perforación** (ej. Fila 24247: `De=69.45`, `A=70.75`, `Perf=1.30m`, `Rec=0.20m`, `LRF=1.30m`; Comentario: *"F+10: 69.45-70.75m; Pérdida de muestra de 1.10m; Finos lavados"*).
  - En casos extremos de cavidades kársticas, se registran valores como `LRF = 12.40 m` con `Rec = 0.00 m` (Fila 15719: *"Karsticidad: 58.25-70.65 m (total 13.40 m de tramo vacío)"*).
- **Impacto para el sistema:**
  Si `lrf_m.CRU.1` o una regla de balance $\text{rqd} + \text{lrf} \le \text{rec}$ se implementan como bloqueo estricto (`CRITICA`) sin tolerancias ni excepciones:
  1. Se bloqueará el guardado en campo de corridas legítimas donde se intersectan fallas y cavernas.
  2. Los geólogos no podrán reflejar la potencia de la estructura geológica en `LRF`.
- **Recomendación:**
  Mantener `lrf_m.CRU.1` como `ADVERTENCIA` (no bloqueante) en Backend y Motor QAQC, permitiendo que `lrf_m > rec_m` sea válido **únicamente si viene acompañado de un comentario obligatorio** que documente la pérdida de muestra por falla o karstificación.

---

### 4.2 Discrepancia Crítica en la Fórmula Oficial del Factor de Roca Fracturada (`frf`)
- **Situación actual:**
  - En `02_LOGUEO_GENERAL_LGG.md` (Brecha `frf.CAL.1` vs `frf.CRU.1`), se evidencia que el Frontend calcula:
    $$\text{FRF}_{\text{Front}} = \text{round}\left(\frac{\text{frac\_nat}}{\text{rec\_m}}\right)$$
  - Mientras que el Backend y la base de datos histórica aplican la fórmula geomecánica oficial:
    $$\text{FRF}_{\text{Back}} = \text{floor}\left(\frac{\text{round}(\text{lrf\_m} \times 100)}{5}\right) + 1$$
    *(Representa 1 fractura por cada 5 cm de roca triturada más 1 fractura de borde).*
- **Impacto:**
  El geólogo ve en la grilla web un valor reactivo calculado sobre `frac_nat`, pero al exportar o revisar con el backend, se audita y valida sobre `lrf_m`. Si `lrf_m = 0` y `rec_m > 0`, la fórmula oficial asigna $FRF = 1$, mientras que el front muestra 0 si `frac_nat = 0`.
- **Acción requerida:** Estandarizar inmediatamente la fórmula reactiva en `lggColumns.tsx` para que use `lrf_m` según la definición del backend.

---

### 4.3 Semántica del Centinela `-1` en `rqd_m` y `lrf_m`
- **Situación actual:** En el catálogo, `rqd_m.LIM.1` y `lrf_m.LIM.1` alertan si el valor es menor a 0 (`< 0`), mientras que la grilla UI (`rqd_m.LIM.2` y `rqd_m.TRN.1`) inicializa las celdas vacías como `-1`.
- **Hallazgo empírico:**
  En `LGG_2020-2025_V2.xlsx` existen **189 filas con `rqd_m = -1`** y **244 filas con `lrf_m = -1`**. Todas corresponden a tramos de sobrecapa inicial (`OVD`) o tramos sin recuperación física donde el parámetro geomecánico **no aplica o no existe**.
- **Impacto:** Si `rqd_m.LIM.1` y `lrf_m.LIM.1` consideran `< 0` como error numérico indiferenciado, generan cientos de alertas falsas en reportes de auditoría.
- **Recomendación:** Ajustar la condición en backend para que excluya explícitamente el valor centinela `-1.00`:
  $$\text{Condición de error: } \text{val} < 0 \quad \land \quad \text{val} \neq -1.00$$

---

## 5. Preguntas Estratégicas para el Usuario

1. **Tratamiento de `lrf_m > rec_m` en fallas y cavidades:**
   ¿Deseas que el sistema permita registrar $\text{lrf\_m} > \text{rec\_m}$ como advertencia (`ADVERTENCIA`) exigiendo un comentario explicativo (ej. "falla lavada", "vacío kárstico"), o prefieres que `LRF` represente estrictamente el testigo recuperado en bandeja y se cree un campo aparte para la "Potencia de Falla / Tramo Vacío"?
2. **Aprobación de `rqd_m.CRU.3` (RQD en OVD):**
   ¿Apruebas que en cobertura aluvial (`lito1 == 'OVD'`) el RQD quede estrictamente bloqueado en 0 (o -1), forzando a que si el geólogo perforó roca sana deba corregir la litología a su código rocoso real?
3. **Unificación de la fórmula de FRF:**
   ¿Confirmas que la fórmula oficial a fijar en Frontend y Backend es la basada en LRF: $\text{FRF} = \text{floor}(\text{LRF} \times 20) + 1$?

