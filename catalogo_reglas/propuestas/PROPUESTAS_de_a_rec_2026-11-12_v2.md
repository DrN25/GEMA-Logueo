# Catálogo de Reglas Faltantes: Propuestas para `de`, `a` y `rec_m` (v2)
**Fecha:** 2026-11-12  
**Módulo:** Logueo Geotécnico General (LGG)  
**Campos analizados:** `de` (Profundidad Inicial), `a` (Profundidad Final), `rec_m` (Longitud Recuperada)  
**Dataset de validación:** `LGG_2020-2025_V2.xlsx` (25,959 filas de perforación diamantina en 196 taladros) y `Collar_ferrob_chalco.xlsx` (205 taladros).  
**Scripts de respaldo y CSVs:** Ubicados en `catalogo_reglas/propuestas/analisis/`.

---

## 1. Control de Duplicados

Se contrastaron todas las ideas candidatas contra las filas vigentes, las decisiones tomadas por el usuario, sus comentarios vinculantes, las brechas y las tablas de "Considerar nuevas reglas" de [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/catalogo_reglas/02_LOGUEO_GENERAL_LGG.md).

| Idea candidata | Clasificación | Fila del md relacionada | Justificación / Destino |
| :--- | :--- | :--- | :--- |
| **Primera corrida inicia en cota > 0.00m** | `DUPLICADA` | `de` (Nueva regla 1) | Ya fue evaluada y marcada `[x] Aprobado` por el usuario en la tabla "Considerar nuevas reglas" de `de`: *"Primera corrida no empieza en 0"*. |
| **Longitud recuperada es 0 (`rec_m == 0`)** | `DUPLICADA` | `rec_m` (Nueva regla 1) | Ya fue evaluada y marcada `[x] Aprobado` por el usuario en la tabla "Considerar nuevas reglas" de `rec_m`: *"Longitud recuperada es 0"*. |
| **Corrida con `rec_m == 0` registra `lrf_m > 0`** | `REDUNDANTE` | `lrf_m.CRU.1` (`R105`) | La regla existente `lrf_m.CRU.1` ya evalúa `lrf_m <= rec_m`. Si `rec_m == 0` y `lrf_m > 0`, la condición `lrf_m <= 0` se incumple y el motor emite error directamente sin requerir una regla nueva. |
| **Corrida con `rec_m == 0` registra fragmentos menores (`small_frag_m > 0`)** | `REDUNDANTE` | `small_frag_m.CRU.2` (`R106B`) | Ya cubierta por el balance `rqd_m + lrf_m + small_frag_m <= rec_m + 0.02`. |
| **Tolerancia de 0.02m en `rec_m <= perf`** | `DUPLICADA` | `rec_m.CRU.1` (`R101`) | No es una regla nueva; es la definición técnica del algoritmo de comparación y normalización de la regla existente `rec_m.CRU.1`. Se analiza en la Sección 4. |
| **Límite máximo de avance `perf > 3.20m` como CRÍTICA** | `CONTRADICE decisión` | `a.CRU.2` (`R102`) | Choca con la decisión del usuario en `a.CRU.2`, donde estableció que `perf <= 1.60m` debe ser `CRITICA`. No pasa a la sección de reglas; se traslada con evidencia empírica a la Sección 4 ("Observaciones sobre mis decisiones"). |
| **Restricción de cotas a 2 decimales en UI** | `DUPLICADA` | `de.TIP.1`, `a.TIP.1`, `rec_m.TIP.1` | El usuario ya decidió en esas filas: `[x] Modificar: Tambien debe de estar en 'Grilla UI (Capa C / Implícita)'`. En su modelo mental, la restricción mecánica en grilla es la manifestación de `TIP.1`. |
| **Cota 'Desde' `de >= Collar.ProfundidadFinal`** | `REDUNDANTE` | `a.CRU.1` y `a.CRU.3` | Al forzarse `a > de` (`a.CRU.1`) y `a <= Collar.EOH` (`a.CRU.3`), es matemáticamente imposible que `de >= Collar.EOH`. |
| **Cota 'Hasta' `a > Collar.ProfundidadFinal + 0.05m`** | `DUPLICADA` | `a.CRU.3` / `COL-EOH-001` | Ya existe en el catálogo centralizada bajo `COL-EOH-001` y referenciada en `a.CRU.3`. |
| **Recuperación mínima obligatoria `rec_m >= 0.10m`** | `DESCARTADA` | Ninguna | Descartada por provocar falsos bloqueos en tramos de fallas geológicas reales (48 filas en el Excel). |
| **Alerta por recuperación deficiente `rec_pct < 80%`** | `DESCARTADA` | Ninguna | Descartada por saturar con 906 alertas ruidosas en macizos fracturados o alterados (W3-W5). |
| **Avance de maniobra anormalmente corto (`perf < umbral`)** | **`NUEVA`** | Ninguna | No existe ninguna regla de avance mínimo o maniobra corta en el catálogo actual. Pasa a la Sección 3. |
| **Registro de discontinuidades sobre testigo no recuperado (`rec_m == 0`)** | **`NUEVA`** | Ninguna | No existe ninguna regla que cruce `rec_m == 0` contra propiedades de junta (`abertura`, `rugosidad`, `jrc10`, `espesor`, `relleno1`). Pasa a la Sección 3. |

*Resultado del filtro:* Solo pasan a la sección de propuestas formales las dos reglas clasificadas como **`NUEVA`**.

---

## 2. Resumen de Datos para Sustento de Reglas Nuevas

Todos los análisis se ejecutaron con normalización estricta (`Decimal`, redondeo `ROUND_HALF_UP` a 2 decimales y comparación en centímetros enteros), reflejando exactamente el tipo de dato físico de SQL Server (`NUMERIC(10,2)`).

### 2.1 Análisis de Avance Corto (`perf = a - de < umbral`)

En perforación diamantina wireline, las maniobras extremadamente cortas ocurren principalmente por dos motivos:
1. **Fin de hoyo (última corrida del taladro):** Al alcanzar la profundidad final programada, la última maniobra se detiene en la cota exacta contractual, resultando frecuentemente en un tramo corto legítimo.
2. **Eventos geológicos o mecánicos severos:** Acuñamiento de testigo en el tubo interior (*"core blockage"*), cruce de una falla geológica mayor o contacto litológico brusco que obliga al perforista a extraer el tubo para no moler el núcleo.

Se evaluaron 4 umbrales en los 25,959 registros:

| Umbral ($m$) | Umbral ($cm$) | Total Filas | % del Total | Fin de Hoyo (Última Corrida) | Corridas Intermedias | Intermedias con Justificación Geológica | Intermedias Sin Justificación | % Intermedias Justificadas |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$< 0.10$** | $< 10$ | **7** | 0.027% | **0** | **7** | **7** | **0** | **100.0%** |
| **$< 0.20$** | $< 20$ | **110** | 0.424% | **2** | **108** | **51** | **57** | **47.2%** |
| **$< 0.30$** | $< 30$ | **360** | 1.387% | **4** | **356** | **192** | **164** | **53.9%** |
| **$< 0.50$** | $< 50$ | **1,213** | 4.673% | **16** | **1,197** | **660** | **537** | **55.1%** |

*Criterio de justificación geológica aplicado:* Comentarios con palabras clave (`falla`, `fault`, `contacto`, `rf`, `sz`, `fbx`, `f-10`, `karst`, `caverna`, `vacio`, `atasc`, `acuñ`, `bloque`, `fractur`), campo `tipo_est1` o `tipo_est2` en estructuras de debilidad (`F`, `F-10`, `RF`, `SZ`, `FBX`, `SL`), o `rec_m == 0`.

*Detalle de las 7 filas bajo el umbral de 0.10 m (todas intermedias y 100% justificadas):*
1. Fila 737 (`FEGT20-004`, C731): `De=176.13`, `A=176.20`, `Perf=0.07m`. Comentario: *"Zona de falla 176.13-176.20m continua siguiente corrida."*
2. Fila 1572 (`FEGT20-007`, C1566): `De=262.50`, `A=262.55`, `Perf=0.05m`. Comentario: *"Contacto roca MBL y MZM, MZM roca fracturada con R0, MZM a manera de dike."*
3. Fila 3189 (`FEGT20-014`, C3183): `De=229.40`, `A=229.44`, `Perf=0.04m`. Comentario: *"RF: 229.4-229.44m"*
4. Fila 3227 (`FEGT20-015`, C3221): `De=12.41`, `A=12.50`, `Perf=0.09m`. Zona de contacto y fracturamiento superficial.
5. Fila 3234 (`FEGT20-015`, C3228): `De=15.50`, `A=15.56`, `Perf=0.06m`. Zona de contacto y fracturamiento superficial.
6. Fila 3433 (`FEGT20-015`, C3427): `De=275.09`, `A=275.15`, `Perf=0.06m`. Comentario: *"Roca masiva fracturada mecánicamente a través de los microdefectos y la roca intacta."* (Acuñamiento de testigo).
7. Fila 7998 (`FEGT21-020`, C7992): `De=127.95`, `A=128.02`, `Perf=0.07m`. Comentario: *"F-10: 127.95-128.02"*

*Conclusión técnica:* El umbral de **`0.10 m`** es geomecánicamente perfecto: no afecta a corridas finales de hoyo, cuenta con 100% de respaldo geológico en el histórico y atrapa posibles errores de digitación de cotas sin generar falsos positivos.

---

### 2.2 Desglose de Parámetros en Filas con Recuperación Nula (`rec_m == 0`)

En la base histórica existen exactamente **37 filas** con `rec_m == 0` (0.143% del total).  
Se analizó qué valores se ingresaron en las propiedades de discontinuidades:

| Campo Evaluado | Valores Registrados en el Excel | Conteo de Filas | Interpretación Geomecánica / Operacional |
| :--- | :--- | :---: | :--- |
| **`frac_nat`** | `0.0` (31 filas), `-1.0` (6 filas) | **0 filas con $> 0$** | Los geólogos nunca registraron fracturas $> 0$ sin testigo. El valor `0` fue usado como centinela numérico de "cero fracturas observadas". |
| **`frac_buz30/60/90`** | `0.0` o `-1.0` | **0 filas con $> 0$** | Sin conteos angulares cuando no hay testigo. |
| **`abertura`** | Valores positivos: `1.0` (8), `10.0` (5), `5.0` (3), `6.0` (2) | **18 filas con $> 0$** | Registraron aberturas de 1 a 10 mm en tramos vacíos. |
| **`rugosidad`** | Códigos ISRM: `8` (8), `9` (7), `4` (3), `7` (3), `1` (1), `5` (1) | **23 filas con $\ne -1$** | Asignaron rugosidad (predominantemente lisa / espejo de falla: 8 y 9). |
| **`jrc10`** | Valores Barton: `1` a `19` | **23 filas con $\ne -1$** | Asignaron coeficientes JRC bajos (1 a 3) típicos de fallas. |
| **`relleno1`** | Textos válidos: `'RXF'` (brecha), `'cl'` (arcilla), `'sand'`, `'GOU'`, `'ca'` | **22 filas pobladas** | Describieron el mineral que lavó el agua de perforación. |
| **`espesor`** | Valores positivos: `1.0` a `12,400.0 mm` | **18 filas con $> 0$** | En cavernas kársticas pusieron el espesor total del tramo vacío en mm. |
| **Cualquier parámetro poblado** | Al menos una propiedad registrada ($\ne -1$ y $> 0$ o texto) | **23 filas (62.2%)** | Práctica deliberada para penalizar RMR. |
| **Filas limpias** | Todas las propiedades en `-1` o `0` | **14 filas (37.8%)** | Logueo estricto donde vacío se dejó sin datos. |

*Causa identificada en comentarios:*  
La fila 22744 (`FEGT25-036`) lo declara explícitamente:  
> *"Sin recuperación; se detalla las peores condiciones (Roca Fracturada)"*

Los geólogos asignaron parámetros de junta de la peor calidad geomecánica (rugosidad plana/pulida 8-9, JRC 1-3, relleno arcilloso) para forzar que el RMR castigue el tramo vacío.  
*Impacto en severidad:* Si esta regla se configurara como `CRITICA`, bloquearía 23 corridas históricas y chocaría con una práctica geológica de campo arraigada. Por tanto, debe ser `ADVERTENCIA`.

---

## 3. Reglas NUEVAS Propuestas

Estructuradas en el formato formal de 9 columnas de la tabla *"Considerar nuevas reglas"* del catálogo:

### Tabla de Nuevas Reglas Propuestas

| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Avance de maniobra anormalmente corto (menor a 0.10m); verificar posible acuñamiento de testigo o error de cota | Siempre que perf > 0, excepto en la última corrida del taladro (fin de hoyo) | ADVERTENCIA | En el Excel histórico hay 7 casos (0.04m a 0.09m) y el 100% corresponde a fallas mayores F-10 o contactos bruscos donde se extrajo el tubo temprano. Como ADVERTENCIA no bloquea, pero resalta la fila y exige confirmar que no sea un error de digitación. Se silencia automáticamente si a coincide con Collar EOH. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |
| Motor QAQC (Frontend), Revisión Excel (Backend) | Corrida sin recuperación (rec_m == 0) registra caracterización de discontinuidades (abertura, rugosidad, JRC, relleno o espesor) | Siempre que rec_m == 0 | ADVERTENCIA | 23 filas históricas asignaron peores condiciones de junta (Rug=8-9, JRC=1-3, relleno arcilla) en vacíos kársticos/fallas para penalizar RMR (ej. fila 22744). Geomecánicamente no hay testigos físicos que medir; debe ser ADVERTENCIA para alertar la inconsistencia sin bloquear la práctica de campo si está documentada en comentarios. | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [x] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |

---

### Fichas Técnicas de Justificación

#### Regla NUEVA 1: `A-GEO-003` — Detección de Maniobra Ultracorta (`perf < 0.10 m`)
- **ID tentativo en catálogo:** `a.CRU.4` / `LGG-GEO-005`
- **Condición exacta de activación:**
  $$0.00 < \text{round}(a - de, 2) < 0.10 \quad \land \quad \neg (\text{es\_ultima\_corrida})$$
  *(Donde `es_ultima_corrida` se cumple si $a \ge \text{Collar.ProfundidadFinal} - 0.05$ o es la corrida con cota máxima registrada).*
- **Severidad propuesta:** `ADVERTENCIA` (Muestra tarjeta amarilla en Motor QAQC y marca fila en reporte Excel; permite guardar si el geólogo documenta el motivo en Comentarios o asigna una estructura geológica).
- **Evidencia empírica en el Excel:**
  - Dispararía en **7 filas** de 25,959 (**0.027% del total**).
  - En las 7 filas históricas (`0.04m`, `0.05m`, `0.06m`, `0.07m`, `0.09m`), el 100% describe eventos geológicos extremos en sus comentarios (*"Zona de falla 176.13-176.20m"*, *"Contacto roca MBL y MZM con R0"*, *"F-10: 127.95-128.02"*).
  - Cero falsos positivos no justificados en 5 años de datos.
- **Archivo de respaldo:** `catalogo_reglas/propuestas/analisis/filas_avance_menor_10cm.csv` (7 filas exportadas).
- **Fuente:** Criterio técnico general de perforación diamantina wireline (detección de "core blockage" y término anticipado de maniobra para evitar molido artificial de testigos).

---

#### Regla NUEVA 2: `REC-GEO-004` — Discontinuidades Registradas en Tramos Sin Recuperación (`rec_m == 0`)
- **ID tentativo en catálogo:** `rec_m.CRU.3` / `LGG-GEO-007`
- **Condición exacta de activación:**
  $$\text{round}(rec\_m, 2) == 0.00 \quad \land \quad \Big( abertura > 0 \;\lor\; rugosidad > 0 \;\lor\; jrc10 > 0 \;\lor\; espesor > 0 \;\lor\; (\text{relleno1} \notin [\text{None}, '', '-1', 'S/D']) \Big)$$
  *(Nota técnica: `frac_nat == 0` o `-1` se consideran válidos y NO disparan el error; solo valores estrictamente positivos o descripciones de relleno activan la regla).*
- **Severidad propuesta:** `ADVERTENCIA` (En lugar de `CRITICA`, para no colisionar con la práctica histórica de los geólogos de asignar las "peores condiciones asumidas" en zonas kársticas y fallas lavadas).
- **Evidencia empírica en el Excel:**
  - Dispararía en **23 filas** de 25,959 (**0.088% del total**).
  - 14 filas con `rec_m == 0` ya cumplen la regla (tienen todas sus discontinuidades en `-1` o `0`).
  - Las 23 filas afectadas corresponden a cavidades kársticas o fallas lavadas donde el geólogo anotó manualmente rugosidad 8-9 y espesores de arcilla para influir en el cálculo RMR.
- **Archivo de respaldo:** `catalogo_reglas/propuestas/analisis/filas_rec0_discontinuidades_detalle.csv` (37 filas exportadas).
- **Fuente:** Criterio técnico general geomecánico (la caracterización de superficies de discontinuidad requiere planos físicos observables en el testigo).

---

## 4. Observaciones sobre Decisiones Previas del Catálogo

Esta sección expone fricciones detectadas entre las decisiones tomadas en [02_LOGUEO_GENERAL_LGG.md](file:///c:/Users/DrN/UNSA/TRABAJO\GEMA\Logueo\GEMA-Logueo\catalogo_reglas\02_LOGUEO_GENERAL_LGG.md) y la evidencia real del Excel, para tu evaluación directa:

### 4.1 Límite Máximo de Avance (`perf <= 1.60m` como `CRITICA` en `a.CRU.2`)

- **Decisión actual en catálogo:**  
  En `a.CRU.2` (`R102`), el usuario decidió:  
  `[x] Modificar: No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA, tambien debe estar en 'Motor QAQC (Frontend)'`.
- **Evidencia en los datos reales:**  
  Al evaluar la condición normalizada en centímetros enteros (`perf_cm > 160`), encontramos **16 filas** en la base histórica que serían **bloqueadas de inmediato**:
  - En **14 corridas**, los contratistas utilizaron tubos interiores largos de 3.00 m (10 pies wireline) en tramos de macizo rocoso muy competente con excelente perforabilidad (ej. `FEGT20-002` con `perf = 3.20m` y `rec = 1.60m`; `FEGT21-043` con `perf = 3.05m`; `FEGT20-008` con `perf = 1.90m`; `FEGT20-014` con `perf = 1.95m`; `FEHI24-007` con `perf = 1.70m`).
  - En **2 corridas**, corresponden a consolidaciones manuales anómalas (`FEGT20-008` con `perf = 7.00m` y `FEGT22-011` con `perf = 12.40m`).
- **Problema operativo:**  
  Si `perf <= 1.60m` se implementa como `CRITICA` en el Motor QAQC del Frontend, el sistema **impedirá físicamente guardar cualquier corrida perforada con tubo sacatestigos de 3 metros**.
- **Archivo de respaldo:** `catalogo_reglas/propuestas/analisis/filas_afectadas_perf_gt_160cm.csv` (16 filas exportadas).
- **Pregunta para el usuario:**  
  *¿Deseas mantener `perf <= 1.60m` como `ADVERTENCIA` (alertando que se superó el tubo estándar de 1.5m), y reservar la severidad `CRITICA` únicamente para maniobras que superen físicamente la capacidad de un tubo largo (`perf > 3.20m`)?*

---

### 4.2 Evidencia sobre Tolerancias en Recuperación (`rec_m <= perf` en `rec_m.CRU.1`)

- **Decisión actual en catálogo:**  
  En `rec_m.CRU.1`, el usuario anotó:  
  `se puede aplicar una tolerancia de 0.02 pero de preferencia no deberia de ser asi, por eso se debe de probar con el excel y de alli decidir. Fuera del backend, no se debe aplicar tolerancia en este campo`.
- **Resultado del análisis trifásico:**
  1. **Comparación cruda (floats nativos de Excel):** **7,743 filas** disparan `rec > perf` (29.8% de la base), debido estrictamente a imprecisiones de punto flotante de la norma IEEE 754 (ej. $1.50 - (115.95 - 114.45) = 2.22 \times 10^{-16} > 0$).
  2. **Comparación normalizada en centímetros enteros:**  
     $$\text{round}(rec\_m, 2) > \text{round}(a - de, 2)$$  
     **0 filas** disparan la regla. El 100% de las 7,743 inconsistencias crudas desaparece al normalizar con `ROUND_HALF_UP` en enteros.
  3. **Comparación normalizada + 0.02m:** **0 filas**.
  - *Sobrevivientes en comparación normalizada:* **0 filas**. (CSV exportado: `filas_rec_mayor_perf_normalizado.csv`).
- **Conclusión técnica:**  
  Una vez que el Backend y el Frontend normalizan las variables a `Decimal(10,2)` con `ROUND_HALF_UP`, **no se requiere ninguna tolerancia de +0.02m**. La comparación estricta en centímetros enteros (`rec_cm <= perf_cm`) produce **cero falsos positivos** en toda la base histórica.

---

### 4.3 Continuidad Espacial Estricta (`de[i] == a[i-1]` en `de.CRU.1`)

- **Decisión actual en catálogo:**  
  En `de.CRU.1`, el usuario decidió:  
  `[x] Modificar: No debe ser ADVERTENCIA, debe ser ALERTA/CRITICA, tambien debe estar en 'Motor QAQC (Frontend)'. Ademas, no debe existir tolerancia, debe ser igualdad exacta`.
- **Evidencia en los datos reales:**
  - Evaluadas 25,763 transiciones consecutivas: 25,757 cumplen igualdad exacta en centímetros (**99.98%**).
  - No existe ningún solapamiento (`de[i] < a[i-1]`).
  - Existen **6 brechas / gaps reales** donde $de[i] > a[i-1]$ (de 0.30m a 3.95m, ej. fila 1388 con gap de 3.95m y fila 1409 con gap de 1.90m).
- **Problema operativo:**  
  En todas estas brechas, los geólogos omitieron registrar el tramo en la planilla porque correspondía a una caverna kárstica vacía o a un tramo lavado. Si la regla es `CRITICA` sin opción de excepción, el geólogo no podrá guardar la corrida siguiente a una caverna sin "inventar" cotas continuas.
- **Pregunta para el usuario:**  
  *Cuando se detecte una cavidad kárstica en terreno que cause un salto de metraje, ¿el protocolo exigirá crear una fila formal con `rec = 0` y litología `CAV` para mantener la continuidad métrica, o se habilitará un mecanismo de bypass justificado para la regla de continuidad?*

---

## 5. Dudas para el Usuario

1. **Severidad en maniobras de tubo largo (`perf > 1.60m`):**  
   ¿Se aprueba modular la decisión de `a.CRU.2` para que `1.60m < perf <= 3.20m` sea `ADVERTENCIA` (admitiendo tubos largos de 3.0m) y solo `perf > 3.20m` sea `CRITICA`?
2. **Registro de discontinuidades en tramos sin recuperación (`rec_m == 0`):**  
   ¿Se aprueba que la regla `REC-GEO-004` opere como `ADVERTENCIA` para alertar la inconsistencia sin bloquear a los geólogos que anotan peores condiciones asumidas para penalizar RMR en fallas y cavidades?
3. **Protocolo ante cavernas kársticas con salto de cota:**  
   ¿Se define que todo tramo vacío de perforación deba registrarse como una corrida con `rec = 0` para preservar la continuidad estricta $de[i] == a[i-1]$ que decidiste como `CRITICA`?

