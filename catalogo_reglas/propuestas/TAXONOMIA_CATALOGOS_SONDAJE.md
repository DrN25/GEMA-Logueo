# Taxonomía Oficial de Catálogos de Sondaje (Módulo LGG y Geotecnia)
> **Documento de Referencia Geomecánica y Marco Clasificatorio Unificado**  
> **Versión:** 2.0 (Clasificación Estricta en 3 Categorías: **Malo**, **Normal**, **Bueno**)  
> **Ámbito:** Perforación Diamantina (DDH) — Módulo Logueo Geotécnico General (LGG), Estructural y RMR  
> **Propósito:** Definir de forma clara, directa y estandarizada la calidad geotécnica y atributos operativos de todos los catálogos del sistema (`lito`, `tipo_est`, `relleno`, `grado_intemp`, `resistencia`, `presencia_agua`, `rugosidad`), eliminando términos intermedios ambiguos para derivar reglas de validación QA/QC deterministas.

---

## 1. Marco Clasificatorio Unificado: Tres Niveles Estrictos

Para simplificar las reglas de validación y eliminar la subjetividad en las combinaciones de parámetros, todo elemento de los catálogos geotécnicos se clasifica obligatoriamente en uno de estos tres estados únicos:

| Calidad | Significado Geomecánico / Operativo | Comportamiento Típico en Sondaje | Criterio de Inclusión |
| :---: | :--- | :--- | :--- |
| **`Malo`** | **Débil, degradado o desfavorable.** Elementos que reducen drásticamente la competencia del macizo rocoso o introducen inestabilidad física / operativa. | Alta friabilidad, desintegración con agua, cavernas/karst, pérdida de núcleo, planos pulidos o flujo de agua activo. | **Todo elemento que sí o sí o muy seguramente sea de baja calidad mecánica o represente una debilidad crítica** (ej. calizas `LMT`, lutitas `SHL`, brechas de falla `TBX`, panizos `GOU`, arcillas `cl`, meteorización Grado IV-VI, resistencias `R0-R2`, fallas `F+10`/`SZ`, agua en flujo). |
| **`Normal`** | **Intermedio o estándar.** Elementos de competencia moderada que conforman el comportamiento geomecánico de fondo. | Comportamiento rocoso regular, cohesión intermedia, discontinuidades naturales típicas sin trituración destructiva. | Rocas volcánicas/sedimentarias estándar (`AN`, `SND`), juntas y estratos normales (`JN`, `BED`), meteorización moderada/leve (`MWM`, `SWD`), resistencia `R3`, humedad leve (`DPH`). |
| **`Bueno`** | **Fuerte, competente o favorable.** Elementos que aportan alta integridad estructural, cohesión y resistencia. | Testigo continuo, alta resistencia al corte, trabazón mecánica de juntas, ausencia de agua y soldadura silícea. | Intrusivos y skarns masivos sanos (`MZB`, `GD`, `ESK`, `QZT`), macizo sin fracturas (`SE`), rellenos de cuarzo/epidota (`QZ`, `ep`), roca fresca (`UWF`), resistencias altas (`R4-R6`), pozo seco (`CDC`). |

> *Nota de Nulidad:* El marcador `-1` se reserva exclusivamente para "Sin dato / No aplica / Tramo no observable". No es una categoría de calidad.

---

## 2. Catálogo Maestro de Litologías (`lito1`, `lito2`, `lito3`)

Fuentes: `frontend/src/utils/catalogData.ts` (`LITHOLOGY_CATALOG`, `LITO1_OPTIONS`, `LITO2_OPTIONS`, `LITO3_OPTIONS`, `PLT_LITHO_TABLE`), `catalogs.py` (`cat.FactorK_PLT`) y registros históricos de perforación.

### 2.1 Tabla Taxonómica de Códigos Litológicos

| Código | Nombre Oficial / Traducción | Familia Genética | Calidad Geotécnica | Susceptibilidad a Disolución / Karst | Admite Estratos (`BED`) | Nivel de Certeza |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **`AN`** | Andesita | Ígnea volcánica | **`Normal`** | Nula | NO | `catálogo` |
| **`BX`** | Brecha indiferenciada | Brecha | **`Malo`** | Media | NO | `catálogo` |
| **`EGT`** | Exoskarn granate | Metasomática (Skarn) | **`Bueno`** | Nula | NO | `catálogo` |
| **`ENDO`** | Endoskarn | Metasomática (Skarn) | **`Bueno`** | Nula | NO | `catálogo` |
| **`EPG`** | Monzonita epidótica | Ígnea alterada / Endoskarn | **`Normal`** | Nula | NO | `catálogo` |
| **`ESK`** | Exoskarn | Metasomática (Skarn) | **`Bueno`** | Nula | NO | `catálogo` |
| **`GD`** | Granodiorita | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`GDH`** | Granodiorita hornbléndica | Ígnea plutónica | **`Bueno`** | Nula | NO | `inferido` |
| **`GSK`** | Garnet skarn (Skarn granatífero) | Metasomática (Skarn) | **`Bueno`** | Nula | NO | `catálogo` |
| **`HBX`** | Brecha hidrotermal | Brecha cementada | **`Normal`** | Media | NO | `catálogo` |
| **`HFL`** | Hornfels (Corneana) | Metamórfica de contacto | **`Bueno`** | Nula | NO | `catálogo` |
| **`LAM`** | Lamelar / Lamprófido | Ígnea hipabisal | **`Normal`** | Nula | NO | `catálogo` |
| **`LMT`** | Caliza (Limestone) | Sedimentaria carbonatada | **`Malo`** | **Muy Alta (Karst)** | **SÍ** | `catálogo` / `norma` |
| **`LMT_C`** | Caliza carbonosa | Sedimentaria carbonatada | **`Malo`** | **Alta (Karst/Lavado)** | **SÍ** | `catálogo` |
| **`LMT_M`** | Caliza micrítica | Sedimentaria carbonatada | **`Malo`** | **Muy Alta (Karst)** | **SÍ** | `catálogo` |
| **`LMT_MG`**| Caliza magnésica / dolomítica | Sedimentaria carbonatada | **`Malo`** | **Alta (Oquedades)** | **SÍ** | `catálogo` |
| **`LMT_S`** | Caliza sucia (indiferenciada) | Sedimentaria carbonatada | **`Malo`** | **Alta (Lodos/Karst)** | **SÍ** | `catálogo` |
| **`LMT_S1`**| Caliza sucia 1 | Sedimentaria carbonatada | **`Malo`** | **Alta** | **SÍ** | `catálogo` |
| **`LMT_S2`**| Caliza sucia 2 | Sedimentaria carbonatada | **`Malo`** | **Alta** | **SÍ** | `catálogo` |
| **`LMT_S3`**| Caliza sucia 3 | Sedimentaria carbonatada | **`Malo`** | **Alta** | **SÍ** | `catálogo` |
| **`LMT_S4`**| Caliza sucia 4 | Sedimentaria carbonatada | **`Malo`** | **Alta** | **SÍ** | `catálogo` |
| **`LMT_U`** | Caliza unitaria | Sedimentaria carbonatada | **`Malo`** | **Alta** | **SÍ** | `catálogo` |
| **`MARA`** | Caliza Mara (Fm. Mara) | Sedimentaria carbonatada | **`Malo`** | **Muy Alta (Karst)** | **SÍ** | `catálogo` |
| **`MARA_BX`**| Brecha Mara | Brecha carbonatada | **`Malo`** | **Muy Alta (Colapso)** | Posible | `catálogo` |
| **`MBC`** | Mármol con calcosita | Metamórfica carbonatada | **`Normal`** | Media | NO | `catálogo` |
| **`MBF`** | Monzonita biotítica félsica | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MBF1`** | Monzonita biotítica félsica 1 | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MBF2`** | Monzonita biotítica félsica 2 | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MBF_P`**| Monzonita biotítica porfírica | Ígnea porfírica | **`Normal`** | Nula | NO | `catálogo` |
| **`MBL`** | Mármol biotítico | Metamórfica carbonatada | **`Normal`** | Media | NO | `catálogo` |
| **`MBX`** | Brecha mármol | Brecha metamórfica | **`Malo`** | Media | NO | `catálogo` |
| **`MSK`** | Magnetite skarn | Metasomática (Skarn) | **`Bueno`** | Nula | NO | `catálogo` |
| **`MZB`** | Monzonita biotítica | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MZB_EQ`**| Monzonita equigranular | Ígnea plutónica | **`Normal`** | Nula | NO | `catálogo` |
| **`MZB_P`** | Monzonita biotítica porfírica | Ígnea porfírica | **`Normal`** | Nula | NO | `catálogo` |
| **`MZD`** | Monzonita diorítica | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MZH`** | Monzonita hornbléndica | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MZH_1`**| Monzonita hornbléndica 1 | Ígnea plutónica | **`Normal`** | Nula | NO | `catálogo` |
| **`MZH_2`**| Monzonita hornbléndica 2 | Ígnea plutónica | **`Normal`** | Nula | NO | `catálogo` |
| **`MZM`** | Monzonita máfica | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MZM_F`**| Monzonita máfica fina | Ígnea plutónica | **`Normal`** | Nula | NO | `catálogo` |
| **`MZM_M`**| Monzonita máfica masiva | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MZQ`** | Monzonita cuarzosa | Ígnea plutónica | **`Bueno`** | Nula | NO | `catálogo` |
| **`MZU`** | Monzonita indeterminada | Ígnea plutónica | **`Normal`** | Nula | NO | `catálogo` |
| **`NR`** | No Recuperado | No-roca / Pérdida | **`Malo`** | Total | NO | `catálogo` |
| **`OVD`** | Cobertura / Overburden | No-roca / Suelo | **`Malo`** | Muy Alta | NO | `catálogo` |
| **`QT`**  | Cuaternario (Suelo / Relleno) | No-roca / Suelo | **`Malo`** | Muy Alta | NO | `catálogo` |
| **`QZT`** | Cuarcita | Metamórfica silícea | **`Bueno`** | Nula | Posible | `catálogo` |
| **`SHL`** | Lutita / Shale | Sedimentaria pelítica | **`Malo`** | Media | **SÍ** | `catálogo` |
| **`SHL_MA`**| Lutita maciza | Sedimentaria pelítica | **`Malo`** | Media | **SÍ** | `catálogo` |
| **`SKARN`** | Skarn indiferenciado | Metasomática (Skarn) | **`Bueno`** | Nula | NO | `catálogo` |
| **`SND`** | Arenisca / Sandstone | Sedimentaria psamítica | **`Normal`** | Nula | **SÍ** | `catálogo` |
| **`TBX`** | Brecha tectónica | Brecha / Falla | **`Malo`** | Alta (Trituración) | NO | `catálogo` |

---

### 2.2 Grupos Operativos de Litología

* **`LITO_CALIDAD_MALA` (20 códigos — Litologías Débiles / Kársticas / Trituradas / Suelos):**  
  `LMT`, `LMT_C`, `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_S1`, `LMT_S2`, `LMT_S3`, `LMT_S4`, `LMT_U`, `MARA`, `MARA_BX`, `SHL`, `SHL_MA`, `TBX`, `BX`, `MBX`, `OVD`, `QT`, `NR`.  
  *Regla QA/QC:* Son las únicas litologías que admiten caídas drásticas de recuperación (`rec_m == 0` o `lrf_m > 0`) sin exigir justificación de falla tectónica mayor. Incompatibles con resistencias `R4-R6`.

* **`LITO_CALIDAD_NORMAL` (14 códigos — Litologías Intermedias / Estándar):**  
  `AN`, `SND`, `HBX`, `MBC`, `MBL`, `EPG`, `LAM`, `MZU`, `MBF_P`, `MZB_P`, `MZB_EQ`, `MZM_F`, `MZH_1`, `MZH_2`.  
  *Regla QA/QC:* Comportamiento mecánico regular. Resistencia típica `R2-R4`.

* **`LITO_CALIDAD_BUENA` (20 códigos — Litologías Competentes / Duras):**  
  `GD`, `GDH`, `MZB`, `MZD`, `MZH`, `MZM`, `MZM_M`, `MZQ`, `MBF`, `MBF1`, `MBF2`, `HFL`, `ESK`, `GSK`, `MSK`, `PSK`, `EGT`, `ENDO`, `SKARN`, `QZT`.  
  *Regla QA/QC:* Macizos masivos y resistentes. Prohibido reportar `rec_m == 0` o `R0-R1` a menos que exista una estructura de falla mayor (`F+10`, `SZ`) explícitamente documentada.

---

## 3. Catálogo de Tipos de Estructura Geológica (`tipo_est1`, `tipo_est2`)

Fuentes: `frontend/src/utils/catalogData.ts` (`STRUCTURE_CATALOG`, `ESTRUCTURA_OPTIONS`), `CatalogsModal.tsx`.

### 3.1 Tabla Taxonómica de Estructuras

| Código | Nombre Oficial | Calidad Geotécnica | Implicancia en el Testigo | Requiere Testigo Físico | Nivel de Certeza |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **`F+10`** | Falla mayor ($> 10	ext{ cm}$) | **`Malo`** | Gouge, harina de falla, trituración intensa, lavado de finos | NO (detectable por avance libre) | `catálogo` / `norma` |
| **`F-10`** | Falla menor ($< 10	ext{ cm}$) | **`Malo`** | Plano de cizalla con estrías, espesor milimétrico debilitado | **SÍ** | `catálogo` / `norma` |
| **`SZ`** | Zona de Cizalla (*Shear Zone*) | **`Malo`** | Deformación cataclástica pervasiva, foliación frágil-dúctil | NO (o en testigo deformado) | `catálogo` / `norma` |
| **`RF`** | Roca Fracturada / Triturada | **`Malo`** | Macizo desintegrado en fragmentos menudos incoherentes | NO | `catálogo` / `norma` |
| **`JN`** | Junta / Diaclasa | **`Normal`** | Discontinuidad natural planar sin desplazamiento apreciable | **SÍ** | `catálogo` / `norma` |
| **`BED`** | Estratos (*Bedding*) | **`Normal`** | Plano de estratificación sedimentario primario | **SÍ** (exclusivo sedimentarias) | `catálogo` / `norma` |
| **`VN`** | Vena / Vetilla | **`Normal`** | Discontinuidad mineralizada hidrotermal | **SÍ** | `catálogo` / `norma` |
| **`CON`** | Contacto litológico | **`Normal`** | Plano de contacto entre dos unidades | **SÍ** | `catálogo` / `norma` |
| **`Dq`** | Dique | **`Normal`** | Intrusión tabular menor | **SÍ** | `catálogo` |
| **`SE`** | Sin estructuras | **`Bueno`** | Macizo rocoso masivo, íntegro, sin planos de fractura | NO | `catálogo` |
| **`-1`** | Sin dato / No aplica | *Sin dato* | Celda vacía / Tramo no evaluado | NO | `catálogo` |

---

### 3.2 Grupos Operativos de Estructura

* **`EST_CALIDAD_MALA` (4 códigos — Estructuras Tectónicas / Trituración / Falla):**  
  `F+10`, `F-10`, `SZ`, `RF`.  
  *Regla QA/QC:* Incompatibles con macizos de excelente competencia (`rqd_m > 80%` o `resistencia in ('R5', 'R6')`). Únicas estructuras que justifican físicamente pérdidas parciales o totales de avance perforado.

* **`EST_CALIDAD_NORMAL` (5 códigos — Discontinuidades Estándar):**  
  `JN`, `BED`, `VN`, `CON`, `Dq`.  
  *Regla QA/QC:* Exigen obligatoriamente la presencia física del testigo extraído (`rec_m > 0`). `BED` solo es admitido en litologías sedimentarias (`LITO_SEDIMENTARIA`).

* **`EST_CALIDAD_BUENA` (1 código — Macizo Sano Continuo):**  
  `SE`.  
  *Regla QA/QC:* Exige ausencia total de fracturas naturales (`frac_nat == 0` y `FF/1m == 0`).

---

## 4. Catálogo de Tipos de Relleno (`relleno1`, `relleno2`)

Fuentes: `frontend/src/utils/catalogData.ts` (`RELLENO_CATALOG`, `RELLENO_OPTIONS`), Bieniawski (1989).

### 4.1 Tabla Taxonómica de Rellenos

| Código | Mineral / Sustancia | Calidad Geotécnica | Clase RMR | Tipo de Relleno | Comportamiento con Agua de Perforación |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **`cl`** | Arcilla (*Clay*) | **`Malo`** | Clase 1 | Blando | **Altamente lavable / Expansivo** |
| **`sand`** | Arena | **`Malo`** | Clase 1 | Blando | **Incoherente / Lavable** |
| **`GOU`** | Panizo (*Gouge*) | **`Malo`** | Clase 1 | Blando | **Harina de falla lavable** |
| **`RXF`** | Roca triturada | **`Malo`** | Clase 1 | Blando | **Brecha fina incoherente** |
| **`ca`** | Calcita | **`Malo`** | Clase 1 | Blando (Mohs 3) | **Soluble / Lavado de finos** |
| **`gy`** | Yeso | **`Malo`** | Clase 1 | Blando (Mohs 2) | **Muy soluble / Débil** |
| **`ch`** | Clorita | **`Malo`** | Clase 1 | Blando | **Laminar lubricante / Nula fricción** |
| **`MO`** | Molibdenita | **`Malo`** | Clase 1 | Blando (Mohs 1) | **Laminar lubricante** |
| **`PAT`** | Pátinas | **`Malo`** | Clase 1 | Blando ($< 0.1\text{ mm}$) | Película superficial degradada |
| **`OXFE`**| Óxidos de hierro | **`Malo`** | Clase 1 | Blando | Terroso / Limonítico |
| **`OX`** | Óxidos de cobre | **`Normal`** | Clase 2 | Duro / Adherente | Cohesión media |
| **`SU`** | Sulfuros (pirita, calcopirita)| **`Normal`** | Clase 2 | Duro | Metálico duro |
| **`FBX`** | Brecha de falla sellada | **`Normal`** | Clase 2 | Duro | Cemento duro consolidado |
| **`QZ`** | Cuarzo | **`Bueno`** | Clase 2 | Duro (Mohs 7) | **Extremadamente resistente / Soldado** |
| **`SIO`** | Silicatos | **`Bueno`** | Clase 2 | Duro | Alta cohesión hidrotermal |
| **`ep`** | Epidota | **`Bueno`** | Clase 2 | Duro (Mohs 6-7) | Silicatado duro resistente |
| **`cwf`** | Limpia, sin relleno | **`Bueno`** | Clase 3 | Sin relleno (*Clean*) | Pared de roca fresca rugosa |
| **`-1`** | Sin dato / No aplica | *Sin dato* | N/A | Sin dato | No determinado / Celda vacía |

---

### 4.2 Grupos Operativos de Relleno

* **`RELLENO_CALIDAD_MALA` (10 códigos — Rellenos Blandos / Lavables / Lubricantes):**  
  `cl`, `sand`, `GOU`, `RXF`, `ca`, `gy`, `ch`, `MO`, `PAT`, `OXFE`.  
  *Regla QA/QC:* Minerales y sustancias que se lavan con el agua de inyección o que anulan la fricción de la junta. Son los únicos compatibles cuando se documenta pérdida de núcleo por lavado de matriz.

* **`RELLENO_CALIDAD_NORMAL` (3 códigos — Rellenos de Dureza Intermedia / Adherentes):**  
  `OX`, `SU`, `FBX`.

* **`RELLENO_CALIDAD_BUENA` (4 códigos — Rellenos Duros / Soldados / Pared Limpia):**  
  `QZ`, `SIO`, `ep`, `cwf`.  
  *Regla QA/QC:* Discontinuidades soldadas o limpias que impiden la desintegración del testigo. Incompatibles con zonas trituradas o con pérdida de testigo (`rec_m == 0`).

---

## 5. Catálogo de Grado de Meteorización e Intemperismo (`grado_intemp`)

Fuentes: `frontend/src/utils/catalogData.ts` (`INTEMPERISMO_OPTIONS`), ISRM (1978).

### 5.1 Tabla Taxonómica de Meteorización

| Código | Grado ISRM | Descripción Oficial ISRM | Calidad Geotécnica | Sub-Rating RMR76 | Sub-Rating RMR89 | Estado del Testigo |
| :--- | :---: | :--- | :---: | :---: | :---: | :--- |
| **`RS`** | Grado VI | Suelo Residual (*Residual Soil*) | **`Malo`** | 0 | 0 | Masa terrosa continua; roca original destruida |
| **`CWC`** | Grado V | Completamente Meteorizada (*Completely Weathered*) | **`Malo`** | 1 | 0 | Friable a mano; pierde integridad cilíndrica |
| **`HWA`** | Grado IV | Altamente Meteorizada (*Highly Weathered*) | **`Malo`** | 2 | 1 | Más del 50% descompuesto a suelo friable |
| **`MWM`** | Grado III | Moderadamente Meteorizada (*Moderately Weathered*) | **`Normal`** | 4 | 3 | Menos del 50% descompuesto; núcleo rocoso firme |
| **`SWD`** | Grado II | Ligeramente Meteorizada (*Slightly Weathered*) | **`Normal`** | 7 | 5 | Matriz rocosa intacta; solo manchas en fracturas |
| **`UWF`** | Grado I | Roca Fresca (*Unweathered / Fresh*) | **`Bueno`** | 10 | 6 | Macizo completamente sano, competente y sonoro |
| **`-1`** | N/A | Sin dato / No observable | *Sin dato* | N/A | N/A | Tramo vacío / No determinado |

---

### 5.2 Grupos Operativos de Meteorización

* **`INTEMP_CALIDAD_MALA` (3 códigos — Grado IV a VI / Descompuesto a Suelo):**  
  `RS`, `CWC`, `HWA`.  
  *Regla QA/QC:* Incompatible con RQD alto (`rqd_m > 0.5 * rec_m`) o resistencias altas (`R4-R6`). Justifica geomecánicamente recuperación baja o nula.

* **`INTEMP_CALIDAD_NORMAL` (2 códigos — Grado II y III / Moderado a Leve):**  
  `MWM`, `SWD`.

* **`INTEMP_CALIDAD_BUENA` (1 código — Grado I / Roca Sana):**  
  `UWF`.  
  *Regla QA/QC:* Exige matriz rocosa competente. Incompatible con `rec_m == 0` salvo que exista una falla mayor (`F+10`) documentada.

---

## 6. Catálogo de Resistencia Estimada de la Matriz (`resistencia`)

Fuentes: `frontend/src/utils/catalogData.ts` (`STRENGTH_CATALOG`, `RESISTENCIA_OPTIONS`), ISRM (1978).

### 6.1 Tabla Taxonómica de Resistencia ISRM

| Código | Grado ISRM | Rango UCS Estimado | Ensayo Cualitativo de Picota / Navaja (ISRM) | Calidad Geotécnica | Sub-Rating RMR76 | Sub-Rating RMR89 |
| :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| **`R0`** | Grado 0 | $< 1.0\text{ MPa}$ | Se indenta profundamente con la uña del pulgar | **`Malo`** | 0 | 0 |
| **`R1`** | Grado 1 | $1.0 - 5.0\text{ MPa}$ | Se pela con navaja; se desmenuza con golpes leves | **`Malo`** | 1 | 1 |
| **`R2`** | Grado 2 | $5.0 - 25.0\text{ MPa}$ | Se raspa con navaja; se quiebra con golpe firme | **`Malo`** | 2 | 2 |
| **`R3`** | Grado 3 | $25.0 - 50.0\text{ MPa}$| No se raspa; se quiebra con un golpe fuerte de picota | **`Normal`** | 4 | 4 |
| **`R4`** | Grado 4 | $50.0 - 100.0\text{ MPa}$| Requiere más de un golpe fuerte de picota para romperse | **`Bueno`** | 7 | 7 |
| **`R5`** | Grado 5 | $100.0 - 250.0\text{ MPa}$| Requiere muchos golpes repetidos de picota para astillarse | **`Bueno`** | 12 | 12 |
| **`R6`** | Grado 6 | $> 250.0\text{ MPa}$ | Solo se astilla con golpes continuos; sonido metálico | **`Bueno`** | 15 | 15 |
| **`R7`** | Grado 7 | Ultra resistente | Definición teórica de catálogo backend | **`Bueno`** | 15 | 15 |
| **`-1`** | N/A | No determinado | Tramo sin núcleo para ensayar / Sin dato | *Sin dato* | N/A | N/A |

---

### 6.2 Grupos Operativos de Resistencia

* **`RESISTENCIA_CALIDAD_MALA` (3 códigos — Roca Blanda a Suelo / R0-R2):**  
  `R0`, `R1`, `R2`.  
  *Regla QA/QC:* Prohibido registrar RQD elevado (`rqd_m > 0`) en tramos clasificados como `R0` o `R1` (regla `LGG-GEO-004`).

* **`RESISTENCIA_CALIDAD_NORMAL` (1 código — Resistencia Intermedia / R3):**  
  `R3`.

* **`RESISTENCIA_CALIDAD_BUENA` (4 códigos — Roca Competente / R4-R7):**  
  `R4`, `R5`, `R6`, `R7`.  
  *Regla QA/QC:* Incompatible con meteorización intensa (`HWA`, `CWC`, `RS`) y con pérdida de núcleo (`rec_m == 0`).

---

## 7. Catálogo de Presencia de Agua Subterránea (`presencia_agua`)

Fuentes: `frontend/src/utils/catalogData.ts` (`GROUNDWATER_CATALOG`, `AGUA_OPTIONS`), Bieniawski (1989).

### 7.1 Tabla Taxonómica de Presencia de Agua

| Código | Descripción Oficial | Condición Hidrogeológica en Sondaje | Calidad Geotécnica | Sub-Rating RMR76 | Sub-Rating RMR89 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **`FGF`** | Flujo continuo (*Flowing*) | Afluencia masiva continua de agua; alta presión de fondo | **`Malo`** | 0 | 0 |
| **`DGE`** | Presión moderada (*Dripping*) | Salida activa de agua con presión y caudal apreciable | **`Malo`** | 4 | 4 |
| **`WTM`** | Mojado / Goteo (*Wet / Trickling*) | Goteo continuo de agua o lodo líquido | **`Malo`** | 7 | 7 |
| **`DPH`** | Apenas húmedo (*Damp*) | Humedad intersticial leve sin goteo visible | **`Normal`** | 7 | 10 |
| **`CDC`** | Completamente seco (*Completely Dry*) | Pozo seco sin presencia de agua libre en tubería | **`Bueno`** | 10 | 15 |
| **`-1`** | Sin dato / No registrado | No se registró la condición hídrica | *Sin dato* | N/A | N/A |

---

### 7.2 Grupos Operativos de Agua

* **`AGUA_CALIDAD_MALA` (3 códigos — Agua Activa / Caudal / Presión):**  
  `FGF`, `DGE`, `WTM`.  
  *Impacto Geotécnico:* Desestabilización de paredes del taladro, arrastre de partículas y reducción de esfuerzo efectivo.

* **`AGUA_CALIDAD_NORMAL` (1 código — Humedad Leve):**  
  `DPH`.

* **`AGUA_CALIDAD_BUENA` (1 código — Pozo Seco):**  
  `CDC`.  
  *Impacto Geotécnico:* Condición óptima de estabilidad y avance de perforación.

---

## 8. Catálogo de Rugosidad de Juntas (ISRM 1-9 & Barton JRC10)

Fuentes: `CatalogsModal.tsx`, Barton & Choubey (1977), ISRM (1978).

### 8.1 Tabla Taxonómica de Rugosidad

| Código ISRM | Perfil Barton JRC | Rango JRC10 | Calidad Geotécnica | Resistencia al Corte de Junta | Comportamiento Mecánico |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **`1`** | Plano pulido (*Polished*) | $0 - 2$ | **`Malo`** | Muy Baja / Resbaladiza | Espejo de falla; fricción casi nula |
| **`2`** | Plano liso (*Slickensided*) | $2 - 4$ | **`Malo`** | Baja | Estrías de cizalla sin aspereza |
| **`3`** | Plano suave (*Smooth planar*) | $4 - 6$ | **`Malo`** | Baja a Moderada | Superficie lisa sin trabazón |
| **`4`** | Plano rugoso (*Rough planar*) | $6 - 8$ | **`Normal`** | Media | Asperezas milimétricas planas |
| **`5`** | Ondulado suave (*Smooth undulating*) | $8 - 10$ | **`Normal`** | Media a Buena | Ondulaciones que traban desplazamiento |
| **`6`** | Ondulado rugoso (*Rough undulating*) | $10 - 12$ | **`Normal`** | Buena | Relieve rugoso ondulado firme |
| **`7`** | Escalonado suave (*Smooth stepped*) | $12 - 14$ | **`Bueno`** | Muy Buena | Salientes escalonadas de alta fricción |
| **`8`** | Escalonado rugoso (*Rough stepped*) | $14 - 16$ | **`Bueno`** | Excelente | Alta aspereza y trabazón geométrica |
| **`9`** | Muy rugoso / Aserrado | $16 - 20$ | **`Bueno`** | Sobresaliente | Dientes de sierra trabados |
| **`-1`** | Sin dato / No observable | -1 | *Sin dato* | N/A | Tramo sin caras observables |

---

### 8.2 Grupos Operativos de Rugosidad

* **`RUGOSIDAD_CALIDAD_MALA` (3 códigos — Planos Lisos / Pulidos / JRC 0-6):**  
  `1`, `2`, `3`.

* **`RUGOSIDAD_CALIDAD_NORMAL` (3 códigos — Ondulados / Rugosos Medios / JRC 6-12):**  
  `4`, `5`, `6`.

* **`RUGOSIDAD_CALIDAD_BUENA` (3 códigos — Escalonados / Dentados / JRC 12-20):**  
  `7`, `8`, `9`.

---

## 9. Matriz de Cruces Geomecánicos y Reglas Derivadas de Calidad

Al unificar todos los catálogos bajo las tres categorías (**`Malo`**, **`Normal`**, **`Bueno`**), las reglas de validación complejas se transforman en verificaciones directas de compatibilidad matricial:

### 9.1 Matriz de Compatibilidad entre Parámetros de la Misma Corrida

| Parámetro A | Calidad A | Parámetro B | Calidad B | Veredicto QA/QC | Regla Derivada / Acción del Sistema |
| :--- | :---: | :--- | :---: | :---: | :--- |
| **Litología** | **`Malo`** (ej. `LMT`, `SHL`, `TBX`) | **Resistencia** | **`Bueno`** (ej. `R4-R6`) | 🟡 **Advertencia** | Inconsistencia geológica: Litología sedimentaria débil o brecha no debe registrar resistencias muy altas sin justificación de silicificación pervasiva. |
| **Litología** | **`Bueno`** (ej. `MZB`, `GD`, `ESK`) | **Recuperación** | **`rec_m == 0`** | 🔴 **Bloqueante** / 🟡 **Alerta** | Roca ígnea o skarn competente no admite pérdida total (`rec=0`) a menos que `tipo_est` sea **`Malo`** (`F+10`, `SZ`) con comentario obligatorio de maniobra. |
| **Estructura** | **`Malo`** (ej. `F+10`, `SZ`, `RF`) | **Métricas RQD** | **`rqd_m > 0.8 * perf`** | 🔴 **Bloqueante** | Contradicción física insalvable: No puede existir RQD $> 80\%$ en una zona de falla mayor o tramo de roca triturada. |
| **Estructura** | **`Bueno`** (`SE` — Sin estructuras) | **Fracturas** | **`frac_nat > 0`** | 🔴 **Bloqueante** | Contradicción geométrica: Si la corrida está catalogada como "Sin estructuras", el conteo de fracturas naturales debe ser estrictamente cero. |
| **Meteorización**| **`Malo`** (ej. `RS`, `CWC`, `HWA`) | **Resistencia** | **`Bueno`** (ej. `R4-R6`) | 🔴 **Bloqueante** | Contradicción geomecánica (regla `LGG-GEO-003`): Una roca altamente meteorizada o suelo residual no puede registrar resistencia `R4` o superior. |
| **Relleno** | **`Bueno`** (ej. `QZ`, `ep`, `cwf`) | **Recuperación** | **`rec_m == 0`** | 🔴 **Bloqueante** | Falsedad de medición: Rellenos duros de cuarzo/epidota sueldan la roca impidiendo que el testigo se desintegre por inyección de agua. |
| **Presencia Agua**| **`Malo`** (ej. `FGF`, `DGE`) | **Pérdida Núcleo** | **`rec_m < perf`** | ℹ️ **Consistente** | Correlación física natural: El flujo o presión de agua subterránea explica y valida caídas de recuperación por lavado de finos en el taladro. |
