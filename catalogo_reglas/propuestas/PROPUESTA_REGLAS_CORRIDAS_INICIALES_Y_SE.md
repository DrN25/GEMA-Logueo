# Propuesta Técnica de Reglas QA/QC: Corridas Iniciales (Cobertura OVD/QT) y Estructura Masiva 'SE' (LGG)

> **Documento de Análisis Empírico y Propuesta Normativa**  
> **Módulo:** Logueo Geotécnico General (LGG)  
> **Fuente de Datos:** `LGG_2020-2025_V2.xlsx` (Hoja `BD LGG`: 25,959 corridas, 196 taladros diamantinos DDH)  
> **Fecha:** 2026-11-17  
> **Estado:** Propuesta técnica exhaustiva para revisión y decisión del usuario  

---

## 1. Contexto y Objetivos del Análisis

El presente informe aborda los dos requerimientos de control de calidad geotécnico planteados para el logueo general:

1. **Patrón de Corridas Iniciales (Promedio Corridas 1 a 5) y las Litologías `OVD` / `QT`:**  
   Comprender por qué en la cabecera de los taladros predominan los valores `-1`, vacíos o `SE`, evaluar la indicación de supervisión de que las primeras filas corresponden a `OVD` o `QT`, esclarecer la duplicidad del código `QT` (Cuaternario vs Cuarcita) en el proyecto, y formular reglas QA/QC que distingan el régimen de cobertura del régimen de roca competente.
2. **Semántica y Reglas de Consistencia para `tipo_est == 'SE'` (Sin Estructuras):**  
   Resolver la disyuntiva geomecánica sobre si las fracturas naturales y buzamientos deben registrarse como `0` o `-1`, contrastar con la práctica real en el histórico de 25,959 corridas y definir las restricciones físicas para discontinuidades, tramos fracturados (`lrf_m`) y RQD en macizos masivos.

---

## 2. Hallazgos Empíricos en el Excel Institucional (25,959 Corridas)

### 2.1 Los Dos Regímenes de Inicio en los 196 Taladros Diamantinos

Al auditar la primera corrida de cada uno de los 196 taladros del proyecto, se descubrió una división geológica fundamental:

| Régimen de Inicio | N° Taladros | % del Total | Litologías Típicas en Corrida #1 | Características Geomecánicas Iniciales |
| :--- | :---: | :---: | :--- | :--- |
| **Régimen A: Inicio en Cobertura / Suelo** | **78** | **39.8%** | `OVD` (67 taladros, 34.2%)<br>`QT` (11 taladros, 5.6%) | Relleno de plataforma, suelo residual, aluvio o zapata de entubado (casing). Testigo suelto o nulo. Predominio de `-1` o `0`. |
| **Régimen B: Inicio Directo en Roca Firme** | **118** | **60.2%** | `LMT` (84 taladros, 42.9%)<br>`MZM` (10 taladros, 5.1%)<br>`MZQ` (7), `MZB` (4), `MZH` (4), otros | Taladros perforados directamente desde bancos de tajo abierto (open pit) o afloramientos rocosos descapotados. Roca sana desde 0.0 m. |

#### Comportamiento en las Primeras 5 Corridas según el Régimen de Inicio:
* **En el Régimen A (Inician en `OVD` / `QT`):**  
  El 67.2% de las corridas tiene `rqd_m <= 0` y el 52.3% tiene `frac_nat <= 0`. Las estructuras registradas son casi exclusivamente `-1` (49.2%) o `RF` - Roca Fracturada/Triturada (30.5%). La resistencia es `-1` (43.3%) o `R0-R1`.
* **En el Régimen B (Inician Directo en Roca `LMT`/`MZM`):**  
  El **77.8% de las corridas tiene `RQD > 0`** desde la primera corrida. Las estructuras son diaclasas reales `JN` (47.1%) o `RF` (39.7%), y solo un 6.4% registra `-1`. La resistencia es competente: `R3` (41.2%), `R4` (32.2%), `R2` (11.5%).

> [!IMPORTANT]
> **Conclusión Clave:** No todos los taladros empiezan con `-1` ni con suelo. Un 60.2% de los taladros penetra roca competente desde el metro 0. Por ende, **una regla no puede asumir a ciegas que toda corrida #1 a #5 debe ser `-1` o cobertura**. La regla debe condicionarse a la litología observada (`OVD` / `QT` frente a roca competente).

---

### 2.2 El Fenómeno de `QT` y `OVD`: Despejando la Confusión de Catálogo

El supervisor sugirió que *"para estos casos de primeras filas, deben tener litos OVD o QT"*. La investigación detallada en los datos y en el código del frontend arrojó un hallazgo de enorme relevancia:

#### 1. En el Dataset Excel (`LGG_2020-2025_V2.xlsx`):
* El código **`OVD`** aparece en 358 corridas (la gran mayoría en tramos 0 a 10 m).  
  Comentarios textuales asociados: *"Material de relleno"*, *"Suelo residual (SL)"*, *"suelo arcilloso"*, *"Material de relleno con clastos angulosos"*.
* El código **`QT`** aparece en 85 corridas en 14 taladros distintos.
  - En 10 de los 14 taladros inicia en la profundidad `0.0 m`.
  - El 100% de los comentarios de `QT` son: *"Material de relleno"*, *"Suelo residual (SL)"*, *"suelo, areno-arcilla en matriz con OxFe"*, *"Contacto desmonte/Relleno con LMT a los 0.80 m"*.
  - En el 100% de las filas con `QT`, el RQD es estrictamente `0` o `-1`, y la resistencia nunca supera `R1` (únicamente `R0`, `R1` o `-1`).
* **Dictamen Geológico:** En la nomenclatura estándar de la minería andina peruana (Las Bambas / Chalcobamba / Ferrobamba), **`QT` significa CUATERNARIO** (Depósito Cuaternario superficial, aluvial/coluvial, suelo de recubrimiento). Geólogos y supervisores usan indistintamente `OVD` (*Overburden*) y `QT` (*Cuaternario*) para la misma unidad geotécnica de suelo/cobertura.

#### 2. Detección de Errores en el Catálogo del Frontend (`catalogData.ts`):
Al revisar el archivo `frontend/src/utils/catalogData.ts`, se encontraron dos etiquetas erróneas en `LITHOLOGY_CATALOG`:
* `OVD: { name: "Óxidos y venas", ... }` $\rightarrow$ **ERROR:** Se inventó una descripción mnemotécnica ("Óxidos y Venas") cuando internacionalmente y en mina `OVD` es **Overburden / Cobertura**.
* `QT: { name: "Cuarcita", ... }` $\rightarrow$ **ERROR:** Se mapeó `QT` como Cuarcita (la cuarcita sedimentaria/metamórfica en el proyecto se codifica como `QZT`). En el histórico del logueo, `QT` jamás fue cuarcita; fue siempre Cuaternario/Suelo.

---

### 2.3 El Vicio de Logueo: Falsa Roca con Clastos de Relleno y Parámetros en `-1`

Se auditaron todas las filas del dataset donde la litología fue declarada como una roca competente (`MZM`, `MBF1`, `MZQ`, `LMT`) pero los geólogos colocaron `-1` simultáneamente en estructura y resistencia (84 corridas):

* **66 corridas ocurrieron a profundidades superficiales (< 10 m).**
* Al inspeccionar los comentarios de estas 66 filas, se encontró la explicación:
  - `FEGT20-005` (0.3 - 7.2 m): Lito = `MZM`, pero comentario = *"Material de relleno, con clastos de MZM"*.
  - `FEGT20-009` (3.4 - 5.9 m): Lito = `MBF1`, pero comentario = *"Boloneria de MZM. Material de relleno"*.
  - `FEGT21-041` (10.3 - 19.2 m): Lito = `MZQ`, pero comentario = *"Suelo"*.
* **Interpretación:** El logueador observó fragmentos o bolones de monzonita o caliza dentro del relleno de la plataforma y tipificó erróneamente la roca intrusiva como litología principal, pero luego no pudo loguear estructuras ni resistencia porque físicamente era un suelo suelto. La supervisión exige que estos casos sean tipificados como `OVD` o `QT` con litología secundaria o comentario de clastos.

---

### 2.4 Comportamiento Empírico de `tipo_est == 'SE'` (4,019 Corridas)

En todo el dataset existen **4,019 corridas catalogadas como `tipo_est1 == 'SE'`** (15.48% del sistema). La distribución real de sus campos asociados es contundente:

| Parámetro Geomecánico | Valor Registrado en Excel | Conteo de Corridas | Porcentaje | Comportamiento Geomecánico |
| :--- | :---: | :---: | :---: | :--- |
| **Fracturas Naturales (`frac_nat`)** | **`0` (cero estricto)** | **3,948** | **98.23%** | Norma de campo: observación activa de cero fracturas. |
| | `> 0` (1 a 5 fracturas) | 23 | 0.57% | Contradicción flagrante (error de digitación o fractura mecánica sumada). |
| | `-1` / Vacío | 48 | 1.19% | Registro incompleto. |
| **Buzamientos (`buz_30`, `60`, `90`)** | **`0` en los 3 rangos** | **3,989+** | **> 99.2%** | Coherente: sin fracturas no existen ángulos de discontinuidad. |
| **Roca Fracturada (`lrf_m`)** | **`0.0 m`** | **3,948** | **98.23%** | Un macizo sin estructuras no puede contener tramos triturados. |
| | `> 0.0 m` | 71 | 1.77% | Inconsistencia: debió clasificarse como `RF` (Roca Fracturada). |
| **Abertura de Discontinuidad** | **`0.0 mm`** | **3,914** | **97.39%** | Sin plano de rotura, la abertura es estrictamente nula. |
| **Espesor de Relleno** | **`0.0 mm`** | **3,910** | **97.29%** | Sin diaclasa no existe depósito de mineral de relleno. |
| **Tipo de Relleno (`relleno1`)** | **`cwf`** (*Clean without fill*) | **3,592** | **89.38%** | Código canónico para indicar ausencia de relleno. |
| | `-1` | 229 | 5.70% | Centinela de "No aplica". |

---

## 3. Resolución Geomecánica Definitiva: ¿`0` o `-1` en `tipo_est == 'SE'`?

### Dictamen Técnico-Normativo: DEBE SER `0` (Cero Estricto)

1. **Fundamento Semántico y de Observación:**
   - **`-1` = "No Medido / No Observable / Sin Dato":** Se reserva para pérdidas de núcleo (`rec_m == 0`), tramos inaccesibles o entubados donde físicamente no se puede ver el testigo.
   - **`0` = "Medición Realizada con Resultado Cero":** El testigo está en la caja, el geólogo lo mide e inspecciona, y constata que **no hay ninguna fractura natural**. Asignar `-1` falsearía la realidad técnica sugiriendo que "no se sabe si está fracturado".
2. **Impacto Matemático en el Cálculo de RMR (Bieniawski 1976 / 1989):**
   - Si `frac_nat = -1`, la frecuencia de fracturas $FF/1\text{m}$ se vuelve indeterminada (`NaN`), impidiendo el cálculo del sub-puntaje de espaciamiento $R_2$.
   - Si `frac_nat = 0`, el sistema calcula $FF/1\text{m} = 0$, lo que asigna un espaciamiento $> 2.0\text{ m}$, otorgando el **puntaje geomecánico máximo de 20 puntos** que corresponde por definición a una roca masiva sana.
3. **Respaldo Empírico:**
   - El 98.23% de las corridas del proyecto ya utiliza `0`. Forzar `-1` rompería la compatibilidad histórica de la base de datos.

---

## 4. Paquete Normativo: Nuevas Reglas QA/QC Propuestas

---

### REGLA 1: `LGG-SE-001` — Prohibición de Fracturas y Buzamientos en Macizo Masivo 'SE'

* **Código Propuesto:** `LGG-SE-001` (o `tipo_est.CRU.SE1`)
* **Nombre:** Prohibición de Fracturas Naturales y Bins de Buzamiento Positivos en 'SE'
* **Dónde opera:** Frontend QAQC (al tipear en la grilla) y Backend (Revisión de Excel)
* **Cuándo aplica:** Siempre que `tipo_est1 == 'SE'`
* **Severidad:** 🔴 **CRÍTICA (Bloquea guardado en BD / Rechaza fila en Excel)**
* **Condición de Error:**
  $$\text{tipo\_est1} == \text{'SE'} \land (\text{frac\_nat} > 0 \lor \text{buz\_30} > 0 \lor \text{buz\_60} > 0 \lor \text{buz\_90} > 0)$$
* **Comportamiento en UI / Autocompletado Inteligente:**
  Al seleccionar `tipo_est1 = 'SE'` en la grilla web, el frontend autocompleta inmediatamente:
  $$\text{frac\_nat} = 0, \quad \text{buz\_30} = 0, \quad \text{buz\_60} = 0, \quad \text{buz\_90} = 0, \quad \text{abertura} = 0.0, \quad \text{espesor} = 0.0, \quad \text{relleno1} = \text{'cwf'}$$
  Si el usuario intenta modificar manualmente las fracturas a un valor $> 0$ manteniendo `SE`, se dispara el bloqueo crítico.
* **Mensaje de Error:**
  > `"Contradicción estructural: La corrida está catalogada como 'Sin estructuras' (SE), por lo que no puede registrar fracturas naturales (frac_nat={fn}) ni buzamientos angulares. Cambie la estructura a 'JN' (Juntas) o corrija el conteo de fracturas a 0."`

---

### REGLA 2: `LGG-SE-002` — Incompatibilidad de Tramo Triturado (`lrf_m`) con Macizo 'SE'

* **Código Propuesto:** `LGG-SE-002` (o `lrf_m.CRU.SE1`)
* **Nombre:** Prohibición de Longitud de Roca Fracturada (`lrf_m`) en Corrida Masiva 'SE'
* **Dónde opera:** Frontend QAQC y Backend
* **Cuándo aplica:** Siempre que `tipo_est1 == 'SE'`
* **Severidad:** 🔴 **CRÍTICA (Bloquea guardado)**
* **Condición de Error:**
  $$\text{tipo\_est1} == \text{'SE'} \land \text{lrf\_m} > 0.001$$
* **Justificación Geomecánica:**
  Un tramo triturado o intensamente fragmentado (`lrf_m > 0`) destruye la condición de roca intacta masiva. Si existe trituración, el código estructural obligatorio es `RF` (Roca Fracturada) o `SZ` (Zona de Cizalla).
* **Mensaje de Error:**
  > `"Inconsistencia geomecánica: Se declaró longitud de roca fracturada LRF ({lrf}m) en una corrida clasificada como 'Sin estructuras' (SE). Si el testigo está fragmentado, clasifique la estructura como 'RF' o ajuste LRF a 0.0m."`

---

### REGLA 3: `LGG-SE-003` — Prohibición de Abertura y Espesor Positivos en 'SE'

* **Código Propuesto:** `LGG-SE-003` (o `abertura.CRU.SE1`)
* **Nombre:** Incompatibilidad de Abertura y Espesor de Relleno en Macizo 'SE'
* **Dónde opera:** Frontend QAQC y Backend
* **Cuándo aplica:** Siempre que `tipo_est1 == 'SE'`
* **Severidad:** 🔴 **CRÍTICA (Bloquea guardado)**
* **Condición de Error:**
  $$\text{tipo\_est1} == \text{'SE'} \land (\text{abertura} > 0 \lor \text{espesor} > 0)$$
* **Justificación Geomecánica:**
  No puede medirse separación entre paredes de discontinuidad ni espesor de mineral de relleno si no existen fracturas en el núcleo.
* **Mensaje de Error:**
  > `"Inconsistencia física: No puede registrarse abertura ({abertura}mm) ni espesor de relleno ({espesor}mm) en una corrida sin estructuras (SE). Ambos valores deben ser 0."`

---

### REGLA 4: `LGG-INI-001` — Restricciones Geomecánicas en Cobertura y Suelo (`OVD` y `QT`)

* **Código Propuesto:** `LGG-INI-001` (o `lito1.CRU.COBERTURA1`)
* **Nombre:** Restricción Física de Parámetros de Roca Competente en Cobertura / Suelo (`OVD` o `QT`)
* **Dónde opera:** Frontend QAQC y Backend
* **Cuándo aplica:** Siempre que `lito1 in ('OVD', 'QT')`
* **Severidad:**
  - `rqd_m > 0` $\implies$ 🔴 **CRÍTICA (Bloquea guardado)**
  - `frac_nat > 0` $\implies$ 🔴 **CRÍTICA (Bloquea guardado)**
  - `resistencia in ('R3', 'R4', 'R5', 'R6')` $\implies$ 🔴 **CRÍTICA (Bloquea guardado)**
  - `tipo_est1 not in ('-1', 'RF', 'SE', 'CON', None, '')` $\implies$ 🟡 **ADVERTENCIA**
* **Condición de Error:**
  $$\text{lito1} \in (\text{'OVD'}, \text{'QT'}) \land (\text{rqd\_m} > 0 \lor \text{frac\_nat} > 0 \lor \text{resistencia} \in \{\text{'R3'}, \text{'R4'}, \text{'R5'}, \text{'R6'}\})$$
* **Justificación Geomecánica:**
  La cobertura superficial, el suelo aluvial/coluvial y el material de relleno de plataforma no constituyen roca competente continua. No pueden aportar cilindros de testigo $\ge 10\text{ cm}$ para RQD, no presentan planos de rotura diaclasados de macizo rocoso y su resistencia no puede superar la resistencia de suelo/roca extremadamente blanda (`R0`, `R1` o `-1`).
* **Mensaje de Error:**
  > `"Incompatibilidad física en cobertura/suelo ({lito}): El tramo corresponde a suelo superficial o material de relleno. No puede registrar RQD positivo ({rqd}m), fracturas naturales ({fn}) ni resistencia competente ({res}). En este intervalo RQD debe ser 0 y la resistencia R0, R1 o -1."`

---

### REGLA 5: `LGG-INI-002` — Alerta de Omisión de Logueo Estructural en Roca Firme (Post-Casing)

* **Código Propuesto:** `LGG-INI-002` (o `corrida.AUD.POST_CASING`)
* **Nombre:** Exigencia de Logueo Geomecánico Completo al Ingresar a Roca Competente
* **Dónde opera:** Backend (Reporte Excel de Auditoría) y Frontend (Notificación informativa/ámbar)
* **Cuándo aplica:**
  Se evalúa cuando se cumplan simultáneamente las tres condiciones:
  1. Tramo profundo o consolidado: `corrida_num >= 6 or Desde >= 15.0`
  2. Fuera de cobertura: `lito1 not in ('OVD', 'QT', 'NR')`
  3. Hay recuperación física de testigo: `rec_m >= 0.5`
* **Severidad:** 🟡 **ADVERTENCIA (Permite guardar con observación en reporte)**
* **Condición de Alerta (Logueo Incompleto o Perezoso):**
  $$\text{tipo\_est1} \in (\text{'-1'}, \text{''}, \text{None}) \lor \text{resistencia} \in (\text{'-1'}, \text{''}, \text{None}) \lor \text{frac\_nat} \in (\text{'-1'}, \text{''}, \text{None})$$
* **Justificación Operativa:**
  Controla el vicio operativo donde logueadores continúan arrastrando los valores `-1` o vacíos propios del casing superficial cuando el sondaje ya penetró decenas de metros en roca competente (`LMT`, `MZB`, `GD`, `ESK`).
* **Mensaje al Usuario:**
  > `"Alerta de Logueo Incompleto: El sondaje se encuentra en roca consolidada ({lito}, prof. {de}m-{a}m, corrida #{num}) pero mantiene campos estructurales sin evaluar (tipo_est='{est}', resistencia='{res}', frac_nat='{fn}'). Caracterice el macizo rocoso o justifique la omisión."`

---

### REGLA 6: `LGG-INI-003` — Detección de Falsa Litología de Roca en Tramos de Relleno/Suelo

* **Código Propuesto:** `LGG-INI-003` (o `lito1.AUD.SUELO_CON_CLASTOS`)
* **Nombre:** Consistencia entre Comentario de Relleno/Suelo y Litología Declarada
* **Dónde opera:** Backend (Auditoría Excel) y Frontend (Alerta ámbar al escribir)
* **Cuándo aplica:** Siempre que el texto en `comentario` contenga palabras clave: `"relleno"`, `"suelo"`, `"desmonte"`, `"residual"`, `"zapata"`.
* **Severidad:** 🟡 **ADVERTENCIA (No bloqueante, sugiere corrección de código)**
* **Condición de Alerta:**
  $$\text{regex\_match}(\text{comentario}, \text{'(relleno|suelo|desmonte|zapata)'}) \land \text{lito1} \notin (\text{'OVD'}, \text{'QT'}, \text{'NR'}) \land (\text{tipo\_est1} == \text{'-1'} \lor \text{resistencia} == \text{'-1'})$$
* **Justificación Operativa:**
  Resuelve directamente los 84 casos históricos detectados donde el logueador anotó *"Material de relleno con clastos de MZM"* pero asignó `lito1 = 'MZM'` y dejó todo en `-1`. La litología principal de un suelo o relleno debe ser `OVD` o `QT`, indicando los clastos de roca en la litología secundaria (`lito2`) o en los comentarios.
* **Mensaje al Usuario:**
  > `"Inconsistencia litológica: El comentario indica material de suelo o relleno ('{com}'), pero se registró litología de roca competente ({lito}) con parámetros en -1. Si el tramo es relleno con clastos, clasifique la litología principal como OVD o QT y registre la roca en LITO 2."`

---

## 5. Cuadro Sinóptico de Nuevas Reglas QA/QC

| ID Propuesto | Campo(s) Principal(es) | Condición Lógica Exacta | Severidad | Propósito Geomecánico / QAQC |
| :--- | :--- | :--- | :---: | :--- |
| **`LGG-SE-001`** | `tipo_est1`, `frac_nat`, `buz_30`, `buz_60`, `buz_90` | `tipo_est1 == 'SE' and (frac_nat > 0 or buz30 > 0 or buz60 > 0 or buz90 > 0)` | 🔴 **CRÍTICA** | Elimina contradicción: Macizo sin estructuras no admite conteo de fracturas. Autocompleta `frac_nat = 0`. |
| **`LGG-SE-002`** | `tipo_est1`, `lrf_m` | `tipo_est1 == 'SE' and lrf_m > 0` | 🔴 **CRÍTICA** | Coherencia física: Si hay roca triturada (`lrf_m > 0`), debe catalogarse como `RF`, nunca como `SE`. |
| **`LGG-SE-003`** | `tipo_est1`, `abertura`, `espesor` | `tipo_est1 == 'SE' and (abertura > 0 or espesor > 0)` | 🔴 **CRÍTICA** | Integridad geométrica: Abertura y espesor de junta deben ser estrictamente `0.0` si no existen fracturas. |
| **`LGG-INI-001`** | `lito1` (`OVD`/`QT`), `rqd_m`, `frac_nat`, `resistencia` | `lito1 in ('OVD','QT') and (rqd_m > 0 or frac_nat > 0 or resistencia in ['R3'..'R6'])` | 🔴 **CRÍTICA** | Blindaje de cobertura: Prohíbe RQD, fracturas o resistencia competente en suelo aluvial o relleno. |
| **`LGG-INI-002`** | `corrida`, `de`, `lito1`, `tipo_est1`, `resistencia` | `(corrida >= 6 or de >= 15.0) and lito1 not in ('OVD','QT','NR') and (est == '-1' or res == '-1')` | 🟡 **ADVERTENCIA** | Auditoría post-casing: Alerta abandono injustificado de parámetros geomecánicos en roca firme profunda. |
| **`LGG-INI-003`** | `comentario`, `lito1`, `tipo_est1`, `resistencia` | `comentario has 'relleno/suelo' and lito1 not in ('OVD','QT') and (est == '-1' or res == '-1')` | 🟡 **ADVERTENCIA** | Detección de falsa roca: Exige catalogar como `OVD`/`QT` si el tramo es suelo/relleno con clastos. |

---

## 6. Recomendación de Ajuste Inmediato en `catalogData.ts`

Se recomienda aplicar las siguientes correcciones en el catálogo del frontend para alinear el sistema con el uso geológico real de la mina:

```typescript
// En frontend/src/utils/catalogData.ts (LITHOLOGY_CATALOG):

// Corrección 1: OVD no es "Óxidos y venas", es Overburden / Cobertura
OVD: { name: "Cobertura / Overburden", bg: "#B45A00", text: "#FFFFFF" },

// Corrección 2: QT en el proyecto es Cuaternario superficial (suelo / relleno)
QT: { name: "Cuaternario / Suelo", bg: "#D2B48C", text: "#000000" },

// Nota: Para Cuarcita consolidada, mantener o utilizar QZT:
QZT: { name: "Cuarcita", bg: "#F5F5F5", text: "#000000" },
```
