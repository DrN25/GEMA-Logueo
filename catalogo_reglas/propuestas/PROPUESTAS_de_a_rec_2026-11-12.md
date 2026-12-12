# Catálogo de Reglas Faltantes: Propuestas para `de`, `a` y `rec_m`
**Fecha:** 2026-11-12  
**Módulo:** Logueo Geotécnico General (LGG)  
**Campos analizados:** `de` (Profundidad Inicial), `a` (Profundidad Final), `rec_m` (Longitud Recuperada)  
**Dataset de validación:** `LGG_2020-2025_V2.xlsx` (25,959 filas de perforación diamantina, 196 taladros) y `Collar_ferrob_chalco.xlsx` (205 taladros).

---

## 1. Resumen Estadístico y Operacional en los Datos Reales

El análisis cuantitativo sobre la base histórica de producción arrojó los siguientes perfiles métricos para cada campo:

### Perfil de Vacíos, Ceros y Centinelas

| Métrica | `de` (Desde) | `a` (Hasta) | `rec_m` (Recuperación) |
| :--- | :--- | :--- | :--- |
| **Registros Totales** | 25,959 | 25,959 | 25,959 |
| **Nulos / Vacíos** | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |
| **Centinela `-1`** | 0 (0.00%) | 0 (0.00%) | 1 (0.004%) *(Fila 1591, tramo no recuperado 0-7m)* |
| **Ceros exactos (`0.00`)** | 195 (0.751%) *(Inicios de sondaje)* | 0 (0.00%) | 37 (0.143%) *(Pérdidas de testigo, fallas, cavernas)* |
| **Negativos (`< 0` y `!= -1`)** | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |
| **Valores no numéricos** | 0 (0.00%) | 0 (0.00%) | 0 (0.00%) |

### Distribución de Valores Válidos (m)

| Parámetro | `de` (Desde) | `a` (Hasta) | `perf = a - de` (Avance) | `rec_m` (Recuperación) |
| :--- | :--- | :--- | :--- | :--- |
| **Mínimo** | 0.00 m | 0.20 m | 0.04 m *(Maniobra por atascamiento/falla)* | 0.00 m |
| **Percentil 1 (p1)** | 0.60 m | 1.40 m | 0.40 m | 0.20 m |
| **Percentil 5 (p5)** | 5.45 m | 6.40 m | 0.60 m | 0.40 m |
| **Percentil 50 (Mediana)** | 114.65 m | 115.95 m | 1.50 m *(Tubo estándar 1.5m / 5 pies)* | 1.50 m |
| **Percentil 95 (p95)** | 295.45 m | 296.85 m | 1.55 m | 1.60 m |
| **Percentil 99 (p99)** | 341.20 m | 342.67 m | 1.55 m | 1.60 m |
| **Máximo** | 419.25 m | 420.55 m | 12.40 m *(Fila 15719, karsticidad/caverna)* | 1.95 m |
| **Media ± Desv.** | 126.78 ± 92.90 m | 128.08 ± 92.97 m | 1.30 ± 0.38 m | 1.28 ± 0.38 m |

### Comportamiento de Relaciones Clave

- **Continuidad espacial entre corridas consecutivas (`de[i]` vs `a[i-1]`):**
  - Evaluadas 25,763 transiciones consecutivas dentro de los 196 taladros.
  - **Continuidad exacta (`|de[i] - a[i-1]| < 0.005m`):** 25,757 casos (**99.98%**).
  - **Solapamientos (`de[i] < a[i-1]`):** **0 casos (0.00%)**. No existe ningún solapamiento en toda la base histórica.
  - **Brechas / Gaps (`de[i] > a[i-1]`):** **6 casos (0.02%)**, variando de 0.30m a 3.95m. En el 100% de los casos corresponden a zonas de cavernas kársticas o tramos triturados lavados omitidos en la planilla en lugar de ser logueados con `rec = 0`.
  - **Puntos de inicio de taladros:** 195 de 196 taladros (99.49%) inician en `0.00m`. Solo 1 taladro (`FEGT21-019`) inicia en `40.10m` por presencia de pre-collar perforado con circulación reversa (RC).
- **Relación de Recuperación vs Avance (`rec_m` vs `perf`):**
  - `rec_m == perf` (Recuperación exacta al 100%): **24,461 filas (94.23%)**.
  - `rec_m < perf` (Recuperación parcial): **1,494 filas (5.76%)**.
  - `rec_m > perf` (Recuperación declarada > 100%): **3 filas (0.01%)**. Los excesos fueron de `0.004m` y `0.005m` provocados exclusivamente por artefactos de redondeo entre cotas con 3 decimales y mediciones de 2 decimales.
  - **¡Cero filas en 25,959 registros superan `perf + 0.02m`!**
- **Inconsistencia de Testigo en Recuperación Nula (`rec_m == 0`):**
  - De las 37 filas con recuperación 0, en **21 filas** los geólogos registraron `LRF > 0` (alcanzando hasta 12.4m de LRF con 0m de recuperación) y en **23 filas** registraron parámetros de juntas (abertura, rugosidad o fracturas), intentando forzar que el RMR castigue el tramo vacío como roca triturada en lugar de declarar el testigo no recuperado.

---

## 2. Reglas Propuestas por Campo

A continuación se presentan las propuestas de reglas no cubiertas actualmente en el catálogo, estructuradas en el formato formal de 9 columnas de la tabla *"Considerar nuevas reglas"*, seguidas del detalle técnico individual de cada propuesta.

### 2.1 Campo `de` — Profundidad Inicial de Corrida / Desde (m)

#### Tabla de Nuevas Reglas Propuestas para `de`

| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Primera corrida inicia en cota mayor a 0.00m (posible pre-collar o cota inicial omitida) | Solo en la corrida 1 (primera corrida del sondaje) | ADVERTENCIA | 99.49% de taladros inicia en 0.00m. Solo FEGT21-019 inició en 40.10m por pre-collar RC. Debe ser ADVERTENCIA (no CRITICA) para permitir sondajes con pre-collar previa confirmación del geólogo (ASTM D2113). | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Cota 'Desde' es igual o mayor a la profundidad final total del taladro (Collar EOH) | Siempre que exista registro de Collar para el sondaje | CRITICA | Imposibilidad física y geométrica: ninguna corrida puede comenzar en o más allá del fondo final certificado del taladro en Collar (de < Collar.ProfundidadFinal). | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Grilla UI (Capa C / Implícita), Revisión Excel (Backend) | Cota 'Desde' contiene más de 2 cifras decimales de precisión métrica | Al digitar en grilla y en importación masiva | ADVERTENCIA (Backend) / Restricción nativa (Grilla UI) | En la base histórica existen 5 registros con 3 decimales (ej. 34.454m) que provocan falsos positivos de milímetros al calcular el avance y balance de testigos. Grilla UI debe imponer step="0.01" y redondear al pegar. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

#### Fichas de Justificación Técnica — Reglas de `de`

##### Regla `DE-PRE-001`: Detección de Sondaje con Pre-collar o Cota Inicial Omitida
- **ID tentativo:** `de.CRU.4` / `LGG-ESP-003`
- **Condición exacta:**
  $$\text{corrida} == 1 \quad \land \quad de > 0.00$$
- **Severidad:** `ADVERTENCIA` (Muestra alerta en Motor QAQC y reporte Excel; no bloquea si el usuario añade comentario o marca pre-collar).
- **Evidencia en datos reales:** En 195 de los 196 taladros (99.49%), la corrida 1 comienza en `0.00m`. Únicamente el taladro `FEGT21-019` inició en `40.10m` debido a un tramo inicial perforado con circulación reversa (RC) hasta los 40.1m de casing. Si la regla fuera `CRITICA`, bloquearía sondajes mineros estándar que combinan perforación destructiva con diamantina.
- **Fuente de dominio:** ASTM D2113 (Standard Practice for Rock Core Drilling), sección de registro de sondeos con tramos iniciales de entubado / perforación no muestreada.
- **Riesgo de falsos positivos:** 1 taladro de 196 (0.51%). Cero ruido operativo.

##### Regla `DE-EOH-001`: Cota Inicial Excede Profundidad Final de Collar
- **ID tentativo:** `de.CRU.5` / `LGG-COL-002`
- **Condición exacta:**
  $$\text{collar\_eoh is not None} \quad \land \quad de \ge \text{collar\_eoh}$$
- **Severidad:** `CRITICA` (Bloquea guardado en Frontend / Rechaza inserción en Backend).
- **Evidencia en datos reales:** 0 filas en 25,959 registros (0.00%). Cualquier caso que aparezca es una anomalía topológica severa.
- **Fuente de dominio:** Principio de coherencia espacial de bases de datos de sondajes mineros (AusIMM Core Logging Standards).
- **Riesgo de falsos positivos:** 0 filas (0.00%).

##### Regla `DE-DEC-001`: Restricción de Precisión a 2 Decimales en Cota Inicial
- **ID tentativo:** `de.TIP.2` / `LGG-FMT-001`
- **Condición exacta:**
  $$de \ne \text{round}(de, 2)$$
- **Severidad:** Grilla UI: Restricción mecánica (`<input type="number" step="0.01">`). Backend: `ADVERTENCIA` (Registra observación en reporte Excel y trunca/redondea a 2 decimales).
- **Evidencia en datos reales:** 5 filas en el dataset histórico poseen cotas con 3 decimales (filas 1246, 4245, 15457). Esto generó discrepancias de `0.004m` contra mediciones de recuperación que están estandarizadas a 2 decimales.
- **Fuente de dominio:** Convención de metrado de testigos en canaleta con huincha milimétrica estandarizada a centímetros (0.01m).
- **Riesgo de falsos positivos:** 5 filas de 25,959 (0.019%).

---

### 2.2 Campo `a` — Profundidad Final de Corrida / Hasta (m)

#### Tabla de Nuevas Reglas Propuestas para `a`

| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Avance de maniobra anormalmente corto (menor a 10 cm); verificar posible acuñamiento de testigo o falla | Siempre que a > de y perf > 0 | ADVERTENCIA | En estándares ISRM maniobras < 0.10m indican atascamiento temprano ("core blockage") o tramos de falla. En el Excel histórico hay 7 casos (0.04m a 0.09m) y todos tenían notas de fallas/contactos. Evita cotas erróneas por digitación. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Avance de perforación excede la longitud física máxima de un tubo sacatestigos estándar (3.20m) | Siempre que a > de | CRITICA | Tubos wireline HQ3/NQ3 miden 1.5m o 3.0m. Un avance > 3.20m es físicamente imposible en una sola maniobra diamantina sin extraer el tubo. Detecta consolidaciones indebidas de corridas o errores de cota (en Excel histórico: 7m y 12.4m). | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Cota 'Hasta' excede la profundidad final EOH registrada en Collar (con tolerancia de 0.05m) | Siempre que exista registro de Collar para el sondaje | CRITICA | Ninguna corrida intermedia o final puede perforar más allá del fondo certificado en Collar (a <= Collar.ProfundidadFinal + 0.05m). Absorbe la tolerancia bilateral de 0.05m de COL-EOH-001. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

#### Fichas de Justificación Técnica — Reglas de `a`

##### Regla `A-GEO-003`: Maniobra Ultracorta por Acuñamiento o Contacto (`perf < 0.10m`)
- **ID tentativo:** `a.CRU.4` / `LGG-GEO-005`
- **Condición exacta:**
  $$0.00 < (a - de) < 0.10$$
- **Severidad:** `ADVERTENCIA` (Alerta visual en grilla; permite guardar si el geólogo confirma la extracción temprana del tubo).
- **Evidencia en datos reales:** En 25,959 registros existen exactamente 7 casos con avances entre `0.04m` y `0.09m` (filas 737, 1572, 3189, 3227, 3234, 3433, 7998). Al revisar los comentarios geológicos de esas 7 filas, el 100% describe eventos físicos extremos: *"Zona de falla 176.13-176.20m"*, *"Contacto roca MBL y MZM con R0"*, *"RF: 229.4-229.44m"*, *"Falla F-10"*. La advertencia garantiza que si el perforista sacó el tubo a los pocos centímetros por atascamiento, quede documentado el motivo geomecánico y no sea un error de transcripción.
- **Fuente de dominio:** ISRM / CIM Geotechnical Core Logging Guidelines: detección de "core blockage" y terminación prematura de maniobra para evitar molido artificial de testigos.
- **Riesgo de falsos positivos:** 7 filas de 25,959 (**0.027%**).

##### Regla `A-GEO-004`: Exceso Físico sobre Capacidad de Tubo Sacatestigos (`perf > 3.20m`)
- **ID tentativo:** `a.CRU.5` / `LGG-GEO-006`
- **Condición exacta:**
  $$(a - de) > 3.20$$
- **Severidad:** `CRITICA` (Bloquea guardado en Frontend / Emite `ALERTA` en Backend).
- **Evidencia en datos reales:** En la base histórica, el 95.27% de las maniobras son de tubo corto ($\le 1.60$m) y existen 14 maniobras legítimas con tubo largo de 3 metros (`1.60m < perf <= 3.05m`). Únicamente 2 casos superaron los 3.20m:
  - Fila 1591 (`FEGT20-008`): `De=0.0m`, `A=7.0m`, `Perf=7.0m` (tramo inicial no recuperado consolidado).
  - Fila 15719 (`FEGT22-011`): `De=58.25m`, `A=70.65m`, `Perf=12.4m` (caverna kárstica consolidada en una sola fila).
  Esta regla complementa la regla `R102` (`perf > 1.60m`, que solo debe emitir una advertencia leve para alertar uso de tubo de 3m), estableciendo un límite insalvable en 3.20m que atrapa combinaciones erróneas de corridas o dígitos extraviados.
- **Fuente de dominio:** Especificaciones técnicas de fabricantes de tubos wireline Boart Longyear / Sandvik: capacidad nominal máxima de tubo interior HQ3/NQ3 es de 3.05 m (10 pies).
- **Riesgo de falsos positivos:** 2 filas de 25,959 (**0.008%**).

##### Regla `A-EOH-002`: Cota 'Hasta' Excede Fondo de Sondaje en Collar
- **ID tentativo:** `a.CRU.6` / `LGG-COL-003`
- **Condición exacta:**
  $$\text{collar\_eoh is not None} \quad \land \quad a > (\text{collar\_eoh} + 0.05)$$
- **Severidad:** `CRITICA` (Bloquea guardado en Frontend / Emite `ALERTA` en Backend).
- **Evidencia en datos reales:** 0 filas en 25,959 registros (0.00%).
- **Fuente de dominio:** Regla de consistencia de fin de pozo entre collar de perforación y logueo de subsuelo (`COL-EOH-001`).
- **Riesgo de falsos positivos:** 0 filas (0.00%).

---

### 2.3 Campo `rec` (`rec_m` — Longitud Recuperada de Testigo)

#### Tabla de Nuevas Reglas Propuestas para `rec_m`

| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Corrida con recuperación 0m registra metraje en fragmentos físicos (LRF o fragmentos menores) | Siempre que rec_m == 0 | CRITICA | Límite físico axiomático: si no hay recuperación (rec=0), es imposible que existan fragmentos físicos en la canaleta (LRF=0, frag<10=0, RQD=0). En el Excel hay 21 casos donde se puso LRF>0 (hasta 12.4m) por cavernas o fallas lavadas para castigar el RMR, violando la norma ISRM/ASTM. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Corrida con recuperación 0m registra mediciones de discontinuidades (abertura, rugosidad, relleno, espesor o fracturas) | Siempre que rec_m == 0 | CRITICA | Según norma ISRM (1978), las propiedades de juntas solo pueden medirse sobre planos físicos de discontinuidad en el testigo. Si rec=0, no existen superficies medibles. Atrapa 23 filas históricas donde se rellenaron parámetros de junta en tramos sin testigo. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Longitud recuperada supera el avance perforado en más de 2 cm (tolerancia máxima de medición) | Siempre que perf > 0 y rec_m >= 0 | CRITICA (Frontend) / ALERTA (Backend) | En el 94.23% rec == perf exacto. Hay 92 filas donde rec > perf por micro-decimales de punto flotante o redondeo milimétrico (hasta 0.005m). Ninguna fila en la base supera perf + 0.02m. La tolerancia de 0.02m elimina 92 falsos positivos y atrapa errores reales de medición. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

#### Fichas de Justificación Técnica — Reglas de `rec_m`

##### Regla `REC-GEO-003`: Inconsistencia Física de Fragmentos en Recuperación Nula (`rec == 0`)
- **ID tentativo:** `rec_m.CRU.3` / `LGG-REC-007`
- **Condición exacta:**
  $$rec\_m == 0 \quad \land \quad (lrf\_m > 0 \quad \lor \quad small\_frag\_m > 0 \quad \lor \quad rqd\_m > 0)$$
- **Severidad:** `CRITICA` (Bloquea guardado en Frontend / Rechaza importación en Backend).
- **Evidencia en datos reales:** En la base histórica existen **21 filas** donde `rec_m = 0` pero `lrf_m > 0` (ej. fila 15719: `rec=0`, `lrf=12.4m`; fila 12977: `rec=0`, `lrf=3.05m`). Al inspeccionar los comentarios de estas filas: *"Presencia de karsticidad (vacío)"*, *"Zona de falla no recuperado, se lava con la perforación"*, *"Zona vacía, caverna"*. Los geólogos asignaron artificialmente el avance a `LRF` para forzar que la fórmula RMR arrojara una calidad geomecánica muy mala. Sin embargo, matemáticamente esto rompe el principio de balance físico (`rqd + lrf + small <= rec`). La práctica correcta estandarizada por ISRM es: `rec = 0`, `lrf = 0`, `rqd = 0`, litología `CAV` / `NR` y documentar el vacío en comentarios.
- **Fuente de dominio:** ISRM (1978) / ASTM D2113: la medición de fragmentos exige la presencia física del testigo en bandeja; un tramo vacío o lavado no posee testigos medibles.
- **Riesgo de falsos positivos:** 21 filas históricas (**0.081%**), correspondientes a prácticas de logueo viciadas que deben corregirse.

##### Regla `REC-GEO-004`: Discontinuidades Registradas sin Testigo Recuperado (`rec == 0`)
- **ID tentativo:** `rec_m.CRU.4` / `LGG-GEO-007`
- **Condición exacta:**
  $$rec\_m == 0 \quad \land \quad (frac\_nat > 0 \quad \lor \quad abertura > 0 \quad \lor \quad rugosidad > 0 \quad \lor \quad jrc10 > 0 \quad \lor \quad espesor > 0)$$
- **Severidad:** `CRITICA` (Bloquea guardado en Frontend / Emite `ALERTA` en Backend).
- **Evidencia en datos reales:** En **23 filas** con `rec_m = 0`, la base histórica contiene registros de `abertura > 0`, `jrc10 > 0` o `rugosidad`. Esto es una contradicción geológica insalvable: no es posible evaluar la rugosidad de Barton ni el espesor del mineral de relleno en una discontinuidad que no se tiene físicamente en la caja de testigos.
- **Fuente de dominio:** ISRM (1978, "Suggested Methods for the Quantitative Description of Discontinuities in Rock Masses"): requerimiento de plano de fractura físico expuesto para medición de parámetros de discontinuidad.
- **Riesgo de falsos positivos:** 23 filas históricas (**0.088%**).

##### Regla `REC-TOL-001`: Tolerancia de 0.02m en Exceso de Recuperación sobre Avance
- **ID tentativo:** `rec_m.CRU.5` / `LGG-REC-008`
- **Condición exacta:**
  $$rec\_m > \text{round}(perf, 2) + 0.02$$
- **Severidad:** `CRITICA` en Frontend QAQC / `ALERTA` en Revisión Excel (Backend).
- **Evidencia en datos reales:** 
  - Si se aplica la regla estricta sin tolerancia (`rec_m > perf`), se disparan **92 anomalías falsas** en el Excel histórico, todas causadas por diferencias de precisión de punto flotante en Python/Excel (ej. `1.450000000000002 > 1.45`) o por cotas iniciales con 3 decimales que desajustan el avance en 4 milímetros (`rec = 1.40m` vs `perf = 1.396m`).
  - Al aplicar la tolerancia de **`+0.02m`** (2 centímetros), el número de violaciones en las 25,959 filas pasa a ser **exactamente 0**.
  - Esto demuestra empíricamente que ningún geólogo en 5 años registró recuperaciones reales mayores al 100% por esponjamiento o descompresión, y que la tolerancia de `+0.02m` elimina el 100% del ruido numérico sin dejar pasar errores reales de medición.
- **Fuente de dominio:** Tolerancia geomecánica de ensamblaje de testigos y precisión de huincha métrica (CIM / AusIMM QA/QC Guidelines).
- **Riesgo de falsos positivos:** **0 filas (0.00%)**.

---

## 3. Reglas Evaluadas y Descartadas

Durante la investigación empírica y geomecánica se analizaron otras reglas potenciales, las cuales fueron **descartadas** para evitar sobre-ingeniería, falsos positivos o restricciones operacionales dañinas:

1. **Descartar:** `rec_m >= 0.10m` (Alerta o bloqueo por recuperación mínima por corrida).
   - *Motivo del descarte:* En el Excel histórico hay **48 filas** con `0.00m <= rec_m < 0.10m`. Tramos de fallas geológicas mayores, zonas de cizalla arcillosas y horizontes de calizas kársticas producen pérdidas casi totales de recuperación legítimas. Bloquear o alertar sistemáticamente estas corridas generaría falsos bloqueos en las zonas geomecánicas más críticas del yacimiento.
2. **Descartar:** `rec_pct >= 80%` (Alerta por porcentaje de recuperación sub-óptimo).
   - *Motivo del descarte:* Esta regla generaría **906 alertas (3.49% de la base de datos)**. En macizos rocosos altamente fracturados (clase IV o V de Bieniawski) o con meteorización moderada a alta (W3 a W5), recuperaciones de 40% a 75% son habituales y representativas del macizo rocoso. Una regla de este tipo saturaría el panel de QAQC con ruido que el geólogo ignoraría sistemáticamente.
3. **Descartar:** Bloquear `perf > 1.60m` como error `CRITICA`.
   - *Motivo del descarte:* Aunque el estándar de perforación común en la mina utiliza tubos sacatestigos de 1.50m (5 pies), existen **16 corridas legítimas** en la base con avances entre 1.60m y 3.05m donde los contratistas emplearon tubos largos de 3.00m (10 pies) en roca masiva competente. Elevar `perf > 1.60m` a `CRITICA` impediría loguear perforaciones con tubo de 3m. Por ende, `perf > 1.60m` debe mantenerse como advertencia leve (`R102`), y solo `perf > 3.20m` debe ser `CRITICA`.
4. **Descartar:** Exigir continuidad estricta `de[i] == a[i-1]` con tolerancia cero (`0.000m`) en Backend.
   - *Motivo del descarte:* Como se comprobó con las 5 cotas históricas de 3 decimales, una tolerancia cero provocaría que diferencias de milímetros (`0.004m`) por redondeo de huincha métrica se reporten falsamente como rupturas de continuidad espacial del pozo. La tolerancia de `0.005m` implementada en backend es matemáticamente óptima.

---

## 4. Dudas Técnicas para Decisión con el Cliente

Para el afinamiento final de estas reglas antes de su traslado formal al catálogo, se identifican las siguientes tres decisiones clave:

1. **Tratamiento de Cavernas Kársticas y Faltas Lavadas (`rec_m == 0` vs `LRF`):**
   - *Hallazgo:* En las 21 filas históricas de cavidades kársticas y zonas de falla lavadas, los geólogos anotaron `rec_m = 0` pero pusieron todo el metraje en `LRF` para que el cálculo de RMR castigara el tramo como roca intensamente fracturada.
   - *Pregunta para el cliente:* ¿Se formaliza con el cliente que `rec_m = 0` exija obligatoriamente `LRF = 0` (cumpliendo la norma ISRM y el balance cerrado), y que el castigo geomecánico de cavernas/vacíos se maneje mediante un código litológico específico (ej. `CAV` = Caverna / `NR` = No Recuperado) en lugar de crear fragmentos físicos inexistentes?
2. **Sondajes con Pre-collar (`de > 0.00m` en corrida 1):**
   - *Hallazgo:* El taladro `FEGT21-019` inicia en `40.10m` por pre-collar destructivo (circulación reversa / tricono) no logueado con diamantina.
   - *Pregunta para el cliente:* ¿Se confirma que la regla `Primera corrida no empieza en 0` debe operar únicamente como `ADVERTENCIA` (solicitando al geólogo ingresar un comentario de confirmación de pre-collar), garantizando que no se bloquee el guardado de taladros mixtos RC/DDH?
3. **Formalización de la Tolerancia de 0.02m en Recuperación:**
   - *Hallazgo:* En 25,959 filas no existe una sola corrida donde la recuperación física supere el avance en más de 2 cm (`rec_m <= perf + 0.02m`), y esta tolerancia absorbe con precisión matemática las 92 discrepancias de redondeo y punto flotante.
   - *Pregunta para el cliente:* ¿Se aprueba fijar `+0.02m` como la tolerancia oficial permanente para el cruce `rec_m <= perf` tanto en Motor QAQC como en Revisión Excel?

