<!-- GENERADO — no editar a mano -->

# ÍNDICE CRUZADO DE REGLAS POR CAPA DE EJECUCIÓN

> Este documento clasifica todas las reglas catalogadas según las capas del sistema donde se manifiestan.

---

## Capa A (Backend) (111 manifestaciones)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Columna Principal |
| :--- | :--- | :--- | :--- |
| [COL-DUP-001](01_COLLAR_Y_SURVEY.md) | Taladro Duplicado en Collar con Profundidades EOH Discrepantes | `01_COLLAR_Y_SURVEY.md` | ``name` (`dbo.Sondajes.CodigoSondaje`) y `prof_final_eoh` (`dbo.Collar.ProfundidadTotal`).` |
| [COL-EOH-001](01_COLLAR_Y_SURVEY.md) | Discrepancia de Profundidad Final (EOH) entre Collar y Avance LGG | `01_COLLAR_Y_SURVEY.md` | ``prof_final_eoh` (`dbo.Collar.ProfundidadTotal`).` |
| [COL-EOH-002](01_COLLAR_Y_SURVEY.md) | Profundidad Final EOH Vacía o No Numérica en Collar | `01_COLLAR_Y_SURVEY.md` | ``prof_final_eoh` (`dbo.Collar.ProfundidadTotal`).` |
| [COL-EXI-001](01_COLLAR_Y_SURVEY.md) | Existencia Obligatoria de Cabecera Collar para Taladro Registrado en LGG | `01_COLLAR_Y_SURVEY.md` | ``name` (`dbo.Sondajes.CodigoSondaje`).` |
| [COL-MAN-001](01_COLLAR_Y_SURVEY.md) | Obligatoriedad de Campos Oficiales en Cabecera Collar | `01_COLLAR_Y_SURVEY.md` | `Múltiples columnas de cabecera (`name`, `proyecto`, `geologo`, `diametro`, `inclinacion`, `campana`, `collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`).` |
| [COL-TRN-002](01_COLLAR_Y_SURVEY.md) | Asignación por Defecto de Año de Campaña ("2026") y Catálogo Cerrado | `01_COLLAR_Y_SURVEY.md` | ``campana` (`dbo.Sondajes.CampañaID`).` |
| [CRU-GEN-001](06_CRUCE_GENERAL_Y_EOH.md) | Nombre de Proyecto No Registrado o Discrepante entre Hojas del Mismo Sondaje | `06_CRUCE_GENERAL_Y_EOH.md` | ``proyecto (`dbo.Sondajes.Proyecto`)`` |
| [EOH-CRU-001](06_CRUCE_GENERAL_Y_EOH.md) | Cruce Cuádruple de Profundidad Final (EOH) entre LGG, Collar, Survey y Estructural | `06_CRUCE_GENERAL_Y_EOH.md` | ``prof_final_eoh (`dbo.Collar.ProfundidadTotal`)`` |
| [EOH-CRU-002](06_CRUCE_GENERAL_Y_EOH.md) | Ausencia de Registro de Collar para Taladro Registrado en LGG | `06_CRUCE_GENERAL_Y_EOH.md` | ``taladro (`dbo.Sondajes.Taladro`)`` |
| [EOH-CRU-003](06_CRUCE_GENERAL_Y_EOH.md) | Ausencia de Registros de Survey para Taladro Registrado en LGG | `06_CRUCE_GENERAL_Y_EOH.md` | ``taladro (`dbo.Survey.Taladro`)`` |
| [EOH-CRU-004](06_CRUCE_GENERAL_Y_EOH.md) | Profundidad Final (EOH) Vacía, Nula o No Numérica en Collar | `06_CRUCE_GENERAL_Y_EOH.md` | ``prof_final_eoh (`dbo.Collar.ProfundidadTotal`)`` |
| [EOH-CRU-005](06_CRUCE_GENERAL_Y_EOH.md) | Ausencia Total de Profundidades Válidas en Planilla de Survey | `06_CRUCE_GENERAL_Y_EOH.md` | ``depth (`dbo.Survey.ProfundidadMedida`)`` |
| [EOH-CRU-006](06_CRUCE_GENERAL_Y_EOH.md) | Taladro Duplicado en Collar con Profundidades EOH Discrepantes | `06_CRUCE_GENERAL_Y_EOH.md` | ``taladro (`dbo.Sondajes.Taladro`)`` |
| [EOH-CRU-007](06_CRUCE_GENERAL_Y_EOH.md) | Taladro Huérfano sin LGG (Presente en Estructural o RMR pero Ausente en LGG) | `06_CRUCE_GENERAL_Y_EOH.md` | ``taladro (`dbo.LogueoGeneral.Taladro`)`` |
| [EOH-CRU-008](06_CRUCE_GENERAL_Y_EOH.md) | Profundidad en Logueo Estructural Excede el Avance Final Registrado en LGG | `06_CRUCE_GENERAL_Y_EOH.md` | ``profundidad (`dbo.LogueoEstructural.Profundidad`)`` |
| [EOH-INF-001](06_CRUCE_GENERAL_Y_EOH.md) | Inventario Informativo de Taladros Presentes en Collar/Survey pero Ausentes en LGG (Decisión D8) | `06_CRUCE_GENERAL_Y_EOH.md` | ``taladro (`dbo.Sondajes.Taladro`)`` |
| [EOH-INF-002](06_CRUCE_GENERAL_Y_EOH.md) | Normalización e Inferencia de Campaña de Taladro desde Corridas LGG (Decisión D4) | `06_CRUCE_GENERAL_Y_EOH.md` | ``campana (`dbo.LogueoGeneral.Campana`)`` |
| [EST-ANG-001](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico Admisible de Ángulo Alfa [0° a 90° o -1] | `03_LOGUEO_ESTRUCTURAL.md` | ``alfa`` |
| [EST-ANG-002](03_LOGUEO_ESTRUCTURAL.md) | Validación de Ángulo Alfa Entero (R205) | `03_LOGUEO_ESTRUCTURAL.md` | ``alfa`` |
| [EST-ANG-003](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico Admisible de Ángulo Beta [0° a 360° o -1] | `03_LOGUEO_ESTRUCTURAL.md` | ``beta`` |
| [EST-ANG-004](03_LOGUEO_ESTRUCTURAL.md) | Validación de Ángulo Beta Entero (R207) | `03_LOGUEO_ESTRUCTURAL.md` | ``beta`` |
| [EST-ANG-005](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico de Ángulo Dip en Formato Tradicional [0° a 90°] (R208) | `03_LOGUEO_ESTRUCTURAL.md` | ``dip`` |
| [EST-ANG-006](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico de Ángulo Azimut en Formato Tradicional [0° a 360°] (R209) | `03_LOGUEO_ESTRUCTURAL.md` | ``azimuth`` |
| [EST-AVN-001](03_LOGUEO_ESTRUCTURAL.md) | Positividad de Avance de Corrida en Estructural (R218) | `03_LOGUEO_ESTRUCTURAL.md` | ``corrida_avance`` |
| [EST-AVN-002](03_LOGUEO_ESTRUCTURAL.md) | Límite Máximo Crítico de Avance de Corrida <= 1.6m (R219) | `03_LOGUEO_ESTRUCTURAL.md` | ``corrida_avance`` |
| [EST-AVN-003](03_LOGUEO_ESTRUCTURAL.md) | Discrepancia de Avance de Corrida: Estructural vs LGG (R220) | `03_LOGUEO_ESTRUCTURAL.md` | ``corrida_avance`` |
| [EST-CAT-001](03_LOGUEO_ESTRUCTURAL.md) | Catálogo Oficial de Tipos de Estructura Geológica | `03_LOGUEO_ESTRUCTURAL.md` | ``tipo_estructura`` |
| [EST-CAT-002](03_LOGUEO_ESTRUCTURAL.md) | Catálogo Oficial y Clamping de Forma de Junta (1 a 6 / 1 a 9) | `03_LOGUEO_ESTRUCTURAL.md` | ``forma`` |
| [EST-CAT-004](03_LOGUEO_ESTRUCTURAL.md) | Catálogo de Resistencia ISRM en Dureza de Pared de Estructura (R223) | `03_LOGUEO_ESTRUCTURAL.md` | ``dureza_pared`` |
| [EST-CAT-005](03_LOGUEO_ESTRUCTURAL.md) | Catálogo Oficial de Minerales de Relleno de Discontinuidad | `03_LOGUEO_ESTRUCTURAL.md` | ``relleno1`` |
| [EST-CNT-001](03_LOGUEO_ESTRUCTURAL.md) | Contención Espacial en Corrida LGG / Profundidad Huérfana | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-CRO-001](03_LOGUEO_ESTRUCTURAL.md) | Compatibilidad Litológica entre Discontinuidad y Corrida LGG (R215) | `03_LOGUEO_ESTRUCTURAL.md` | ``lito1`` |
| [EST-CRO-002](03_LOGUEO_ESTRUCTURAL.md) | Incompatibilidad Geológica: Dureza de Pared Supera Resistencia de Corrida LGG (R214 Cruce) | `03_LOGUEO_ESTRUCTURAL.md` | ``dureza_pared`` |
| [EST-DUP-001](03_LOGUEO_ESTRUCTURAL.md) | Detección de Discontinuidad Idéntica Duplicada en Sondaje (R200_DUP) | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-JRC-001](03_LOGUEO_ESTRUCTURAL.md) | Límite Superior de Coeficiente de Rugosidad JRC10 (<= 20) | `03_LOGUEO_ESTRUCTURAL.md` | ``jrc10`` |
| [EST-JRC-002](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Coeficiente de Rugosidad JRC10 (>= 0 o -1) (R211) | `03_LOGUEO_ESTRUCTURAL.md` | ``jrc10`` |
| [EST-MAN-002](03_LOGUEO_ESTRUCTURAL.md) | Detección de Campo Obligatorio Vacío en Backend (R200_EMPTY) | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-MAN-003](03_LOGUEO_ESTRUCTURAL.md) | Detección de Marcador Sin Datos (-1) en Backend (R200_NODATA) | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-ORI-001](03_LOGUEO_ESTRUCTURAL.md) | Incompatibilidad de Estructura Orientada en Corrida No Orientada Línea 'N' (R222) | `03_LOGUEO_ESTRUCTURAL.md` | ``beta`` |
| [EST-REL-001](03_LOGUEO_ESTRUCTURAL.md) | Espesor de Relleno Menor o Igual a Abertura con Excepciones (R211_ESP) | `03_LOGUEO_ESTRUCTURAL.md` | ``espesor`` |
| [EST-REL-002](03_LOGUEO_ESTRUCTURAL.md) | Alerta de Espesor Declarado con Tipo de Relleno Limpio o CWF (R212_RELL) | `03_LOGUEO_ESTRUCTURAL.md` | ``relleno1`` |
| [EST-REL-003](03_LOGUEO_ESTRUCTURAL.md) | Alerta de Tipo de Relleno Definido con Abertura Cero (R213_RELL) | `03_LOGUEO_ESTRUCTURAL.md` | ``relleno1`` |
| [EST-RNG-001](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Profundidad de Estructura en Backend (R212) | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-RNG-002](03_LOGUEO_ESTRUCTURAL.md) | Profundidad de Estructura Dentro del Intervalo de Corrida Declarado [de, a] | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-RNG-003](03_LOGUEO_ESTRUCTURAL.md) | Profundidad de Estructura no Puede Superar la Cota Máxima de Sondaje LGG (R216) | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-RNG-004](03_LOGUEO_ESTRUCTURAL.md) | Cota Final de Corrida Declarada 'a' no Puede Superar la Cota Máxima de LGG (R216_A) | `03_LOGUEO_ESTRUCTURAL.md` | ``a`` |
| [EST-RNG-005](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Abertura de Junta (R213) | `03_LOGUEO_ESTRUCTURAL.md` | ``abertura`` |
| [EST-RNG-006](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Espesor de Relleno (R214 Geometría) | `03_LOGUEO_ESTRUCTURAL.md` | ``espesor`` |
| [EST-RNG-007](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad del Año de Campaña (R215_CAMP) | `03_LOGUEO_ESTRUCTURAL.md` | ``campana`` |
| [EST-RUN-001](03_LOGUEO_ESTRUCTURAL.md) | Coincidencia Exacta de Límites de Corrida Asociada con LGG | `03_LOGUEO_ESTRUCTURAL.md` | ``de`` |
| [GEN-BD-002](02_LOGUEO_GENERAL_LGG.md) | Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoGeotecnicoGeneral`) | `02_LOGUEO_GENERAL_LGG.md` | `N/A` |
| [GEN-BD-003](03_LOGUEO_ESTRUCTURAL.md) | Tipos, tamaños y nulabilidad de las columnas en BD (`dbo.LogueoEstructural`) | `03_LOGUEO_ESTRUCTURAL.md` | `N/A` |
| [LGG-CAT-001](02_LOGUEO_GENERAL_LGG.md) | Validación de Códigos de Estructura Geológica contra Catálogo y Alias "J" (R111, R111_INV, R112_INV) | `02_LOGUEO_GENERAL_LGG.md` | ``tipo_est1`, `tipo_est2` (`TipoEstructura1ID`, `TipoEstructura2ID`).` |
| [LGG-CAT-002](02_LOGUEO_GENERAL_LGG.md) | Validación de Código de Rugosidad contra Catálogo Oficial ISRM 1-9 (R113_INV) | `02_LOGUEO_GENERAL_LGG.md` | ``rugosidad` (`dbo.LogueoGeotecnicoGeneral.Rugosidad`).` |
| [LGG-CAT-003](02_LOGUEO_GENERAL_LGG.md) | Validación de Línea de Orientación ('N', 'S', 'X') y Turno Operativo ('D', 'N') (R114_INV, R115_INV) | `02_LOGUEO_GENERAL_LGG.md` | ``orientacion`, `turno`.` |
| [LGG-CAT-004](02_LOGUEO_GENERAL_LGG.md) | Validación de Rango de JRC10 (0 a 20) | `02_LOGUEO_GENERAL_LGG.md` | ``jrc10` (`dbo.LogueoGeotecnicoGeneral.JRC10`).` |
| [LGG-CAT-006](02_LOGUEO_GENERAL_LGG.md) | Consistencia entre Índice Numérico R y Código de Resistencia ISRM (R153) | `02_LOGUEO_GENERAL_LGG.md` | ``r_indice` (`Columna Excel LGG 2026`).` |
| [LGG-DUP-001](02_LOGUEO_GENERAL_LGG.md) | Número de Corrida Duplicado en el Mismo Taladro | `02_LOGUEO_GENERAL_LGG.md` | ``corrida` (`dbo.LogueoGeotecnicoGeneral.NumeroRegistro`).` |
| [LGG-ESP-001](02_LOGUEO_GENERAL_LGG.md) | Ruptura de Continuidad Espacial de Corridas (Brecha / Gap: de[i] > a[i-1]) | `02_LOGUEO_GENERAL_LGG.md` | ``de` (`dbo.LogueoGeotecnicoGeneral.IntervaloDe`).` |
| [LGG-ESP-002](02_LOGUEO_GENERAL_LGG.md) | Solapamiento Espacial entre Corridas Consecutivas (Traslape / Overlap: de[i] < a[i-1]) | `02_LOGUEO_GENERAL_LGG.md` | ``de` (`dbo.LogueoGeotecnicoGeneral.IntervaloDe`).` |
| [LGG-FRC-001](02_LOGUEO_GENERAL_LGG.md) | Suma de Fracturas por Rango de Buzamiento Coincide con Total Natural (buz30 + buz60 + buz90 == frac_nat) | `02_LOGUEO_GENERAL_LGG.md` | ``frac_nat` (`dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales`).` |
| [LGG-FRC-002](02_LOGUEO_GENERAL_LGG.md) | Validación de Número Entero en Conteos de Fracturas Naturales y Bins | `02_LOGUEO_GENERAL_LGG.md` | ``frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`.` |
| [LGG-FRC-003](02_LOGUEO_GENERAL_LGG.md) | Validación de Columna Reportada sum_frac_nat vs Conteo General en Formato 2026 (R155) | `02_LOGUEO_GENERAL_LGG.md` | ``sum_frac_nat` (`Columna Excel LGG 2026`).` |
| [LGG-FRF-001](02_LOGUEO_GENERAL_LGG.md) | Consistencia de FRF con Fórmula Oficial Geomecánica (floor(round(lrf*100)/5) + 1) | `02_LOGUEO_GENERAL_LGG.md` | ``frf` (`dbo.LogueoGeotecnicoGeneral.FRF`).` |
| [LGG-FRF-002](02_LOGUEO_GENERAL_LGG.md) | Valor de FRF Debe Ser un Número Entero (R119) | `02_LOGUEO_GENERAL_LGG.md` | ``frf` (`dbo.LogueoGeotecnicoGeneral.FRF`).` |
| [LGG-FRF-003](02_LOGUEO_GENERAL_LGG.md) | Aislamiento de Causa Raíz en Insumos Incompletos o Negativos para FRF y Fracturas Naturales | `02_LOGUEO_GENERAL_LGG.md` | ``frf` y `frac_nat`.` |
| [LGG-GEO-001](02_LOGUEO_GENERAL_LGG.md) | Longitud de Corrida Perforada Estrictamente Positiva (a > de) | `02_LOGUEO_GENERAL_LGG.md` | ``a` (`dbo.LogueoGeotecnicoGeneral.IntervaloA`).` |
| [LGG-GEO-002](02_LOGUEO_GENERAL_LGG.md) | Límite Operacional Máximo de Perforación por Corrida (1.60 m) | `02_LOGUEO_GENERAL_LGG.md` | ``a` (`dbo.LogueoGeotecnicoGeneral.IntervaloA`).` |
| [LGG-GEO-003](02_LOGUEO_GENERAL_LGG.md) | Compatibilidad Geológica entre Resistencia ISRM y Grado de Meteorización | `02_LOGUEO_GENERAL_LGG.md` | ``intemperismo` (`dbo.LogueoGeotecnicoGeneral.GradoIntemperismo`).` |
| [LGG-GEO-004](02_LOGUEO_GENERAL_LGG.md) | Incompatibilidad Geomecánica en RQD (Roca Blanda R0-R1 o Meteorización Grado IV+ con RQD > 0) | `02_LOGUEO_GENERAL_LGG.md` | ``rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).` |
| [LGG-HVY-001](02_LOGUEO_GENERAL_LGG.md) | Detección Contextual de Zona Triturada Continua sin Estructura Mayor (R_HVY_CRUSHED_ZONE) | `02_LOGUEO_GENERAL_LGG.md` | ``lrf_m` y `rqd_m`.` |
| [LGG-HVY-002](02_LOGUEO_GENERAL_LGG.md) | Detección Contextual de Caída Abrupta de Competencia en Litología Homogénea (R_HVY_COMPETENCE_DROP) | `02_LOGUEO_GENERAL_LGG.md` | ``rqd_m`.` |
| [LGG-MAN-001](02_LOGUEO_GENERAL_LGG.md) | Obligatoriedad de Campos Geomecánicos en Corridas (19 Campos Oficiales) | `02_LOGUEO_GENERAL_LGG.md` | `19 campos: `de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `lito1`, `resistencia`, `tipo_est1`, `frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`, `abertura`, `rugosidad`, `jrc10`, `intemperismo`, `relleno1`, `espesor`, `agua_obs`.` |
| [LGG-REC-001](02_LOGUEO_GENERAL_LGG.md) | Longitud Recuperada Menor o Igual al Avance Perforado (rec_m <= perf) | `02_LOGUEO_GENERAL_LGG.md` | ``rec_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRecuperada`).` |
| [LGG-REC-002](02_LOGUEO_GENERAL_LGG.md) | Metraje RQD Menor o Igual a la Longitud Recuperada (rqd_m <= rec_m) | `02_LOGUEO_GENERAL_LGG.md` | ``rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).` |
| [LGG-REC-003](02_LOGUEO_GENERAL_LGG.md) | Longitud de Roca Fracturada Menor o Igual a la Recuperación (lrf_m <= rec_m) | `02_LOGUEO_GENERAL_LGG.md` | ``lrf_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada`).` |
| [LGG-REC-004](02_LOGUEO_GENERAL_LGG.md) | Suma Dimensional de Fragmentos Físicos Menor o Igual al Avance Perforado (rqd + lrf + small <= perf) | `02_LOGUEO_GENERAL_LGG.md` | ``rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).` |
| [LGG-REC-005](02_LOGUEO_GENERAL_LGG.md) | Suma Dimensional de Fragmentos Físicos Menor o Igual a la Recuperación (rqd + lrf + small <= rec_m + 0.02) | `02_LOGUEO_GENERAL_LGG.md` | ``rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).` |
| [LGG-REC-006](02_LOGUEO_GENERAL_LGG.md) | Validación de Suma Total de Testigos Reportada en Formato 2026 (sum_frags_total) | `02_LOGUEO_GENERAL_LGG.md` | ``sum_frags_total` (`Columna Excel LGG 2026`).` |
| [LGG-REL-001](02_LOGUEO_GENERAL_LGG.md) | Espesor de Relleno Menor o Igual a la Abertura de Junta (con Excepciones Estructurales) | `02_LOGUEO_GENERAL_LGG.md` | ``espesor` (`dbo.LogueoGeotecnicoGeneral.EspesorRelleno`).` |
| [LGG-REL-002](02_LOGUEO_GENERAL_LGG.md) | Inconsistencia de Espesor de Relleno Declarado con Abertura Cero (espesor > 0 && abertura <= 0) | `02_LOGUEO_GENERAL_LGG.md` | ``abertura` (`dbo.LogueoGeotecnicoGeneral.Abertura`).` |
| [LGG-REL-003](02_LOGUEO_GENERAL_LGG.md) | Alerta de Abertura Declarada sin Espesor de Relleno (abertura > 0 && espesor == 0) | `02_LOGUEO_GENERAL_LGG.md` | ``espesor` (`dbo.LogueoGeotecnicoGeneral.EspesorRelleno`).` |
| [LGG-RNG-001](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Cotas y Metrajes Dimensionales de Testigo (R124 a R129, R136) | `02_LOGUEO_GENERAL_LGG.md` | ``de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `small_frag_m`, `campana`.` |
| [LGG-RNG-002](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Conteos de Fracturas Naturales y Bins de Inclinación (R130 a R133) | `02_LOGUEO_GENERAL_LGG.md` | ``frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`.` |
| [LGG-RNG-003](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Magnitudes de Discontinuidad y Factor FRF (R118, R134, R135) | `02_LOGUEO_GENERAL_LGG.md` | ``abertura`, `espesor`, `frf`.` |
| [LGG-RNG-004](02_LOGUEO_GENERAL_LGG.md) | Rango Angular de Desplazamiento OFFSET (0° a 360°) (R154) | `02_LOGUEO_GENERAL_LGG.md` | ``offset`.` |
| [LGG-TRN-002](02_LOGUEO_GENERAL_LGG.md) | Autocalculado de Avance de Perforación en UI y Auditoría Backend (perf = a - de, R150) | `02_LOGUEO_GENERAL_LGG.md` | ``perf`.` |
| [RMR-CRU-001](04_VALIDACION_RMR.md) | Inconsistencia Global en Conteo Total de Corridas RMR vs LGG (R401 Global) | `04_VALIDACION_RMR.md` | ``sondaje`` |
| [RMR-CRU-002](04_VALIDACION_RMR.md) | Existencia y Coincidencia Biunívoca de Corrida RMR en LGG (R401 Individual) | `04_VALIDACION_RMR.md` | ``corrida`` |
| [RMR-CRU-003](04_VALIDACION_RMR.md) | Discrepancia en Intervalo Desde/Hasta (de/a) entre RMR y LGG (R402) | `04_VALIDACION_RMR.md` | ``de`` |
| [RMR-CRU-004](04_VALIDACION_RMR.md) | Longitud de Corrida en RMR vs Geometría (Hasta - Desde) (R403) | `04_VALIDACION_RMR.md` | ``long_corrida`` |
| [RMR-CRU-005](04_VALIDACION_RMR.md) | Discrepancia en Combinación Litológica RMR vs LGG (R406) | `04_VALIDACION_RMR.md` | ``lito1`` |
| [RMR-CRU-006](04_VALIDACION_RMR.md) | Discrepancia en Recuperación de Testigo (rec_m) RMR vs LGG (R404) | `04_VALIDACION_RMR.md` | ``rec_m`` |
| [RMR-CRU-007](04_VALIDACION_RMR.md) | Discrepancia en Metraje RQD (rqd_m) RMR vs LGG (R405) | `04_VALIDACION_RMR.md` | ``rqd_m`` |
| [RMR-CRU-008](04_VALIDACION_RMR.md) | Discrepancia en Longitud de Tramo Fracturado (LRF) RMR vs LGG (R412) | `04_VALIDACION_RMR.md` | ``lrf_m`` |
| [RMR-CRU-009](04_VALIDACION_RMR.md) | Discrepancia en Frecuencia de Zonas Trituradas (FRF) RMR vs LGG (R409) | `04_VALIDACION_RMR.md` | ``frf`` |
| [RMR-CRU-010](04_VALIDACION_RMR.md) | Discrepancia en Conteo de Fracturas Naturales RMR vs LGG (R408) | `04_VALIDACION_RMR.md` | ``frac_nat`` |
| [RMR-CRU-011](04_VALIDACION_RMR.md) | Discrepancia en Grado de Resistencia ISRM RMR vs LGG (R407) | `04_VALIDACION_RMR.md` | ``resistencia`` |
| [RMR-CRU-012](04_VALIDACION_RMR.md) | Discrepancia en Tipo de Estructura Geológica Principal RMR vs LGG (R419) | `04_VALIDACION_RMR.md` | ``tipo_estructura`` |
| [RMR-CRU-013](04_VALIDACION_RMR.md) | Discrepancia en Abertura de Discontinuidad RMR vs LGG (R413) | `04_VALIDACION_RMR.md` | ``abertura_mm`` |
| [RMR-CRU-014](04_VALIDACION_RMR.md) | Discrepancia en Rugosidad de Junta RMR vs LGG (R414) | `04_VALIDACION_RMR.md` | ``rugosidad`` |
| [RMR-CRU-015](04_VALIDACION_RMR.md) | Discrepancia en Tipo de Relleno Mineral RMR vs LGG (R417) | `04_VALIDACION_RMR.md` | ``relleno`` |
| [RMR-CRU-016](04_VALIDACION_RMR.md) | Discrepancia en Espesor de Relleno RMR vs LGG (R418) | `04_VALIDACION_RMR.md` | ``espesor_relleno`` |
| [RMR-CRU-017](04_VALIDACION_RMR.md) | Discrepancia en Grado de Intemperismo RMR vs LGG (R416) | `04_VALIDACION_RMR.md` | ``intemperismo`` |
| [RMR-CRU-018](04_VALIDACION_RMR.md) | Discrepancia en Coeficiente JRC10 RMR vs LGG (R415) | `04_VALIDACION_RMR.md` | ``jrc10`` |
| [RMR-LIM-001](04_VALIDACION_RMR.md) | Positividad de Longitud de Corrida en RMR (R425) | `04_VALIDACION_RMR.md` | ``long_corrida`` |
| [RMR-MAN-001](04_VALIDACION_RMR.md) | Obligatoriedad de Parámetros Geomecánicos en Validación RMR (Celdas Vacías R101) | `04_VALIDACION_RMR.md` | ``corrida`` |
| [RMR-MAN-002](04_VALIDACION_RMR.md) | Detección de Centinela Sin Información (-1) en Validación RMR (R102) | `04_VALIDACION_RMR.md` | ``corrida`` |
| [SUR-DEP-001](01_COLLAR_Y_SURVEY.md) | Lectura de Profundidad de Survey Excede Profundidad Final EOH | `01_COLLAR_Y_SURVEY.md` | ``depth` (`dbo.Survey.Profundidad`).` |
| [SUR-EXI-001](01_COLLAR_Y_SURVEY.md) | Existencia Obligatoria de Registros Survey para Taladro Registrado en LGG | `01_COLLAR_Y_SURVEY.md` | ``depth` / `dbo.Survey.SondajeID`.` |
| [SUR-MAN-001](01_COLLAR_Y_SURVEY.md) | Obligatoriedad de Parámetros de Trayectoria y Ausencia Total de Profundidades | `01_COLLAR_Y_SURVEY.md` | ``depth`, `dip`, `azimuth` en `dbo.Survey`.` |

---

## Capa B (Frontend QAQC) (34 manifestaciones)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Columna Principal |
| :--- | :--- | :--- | :--- |
| [COL-EOH-001](01_COLLAR_Y_SURVEY.md) | Discrepancia de Profundidad Final (EOH) entre Collar y Avance LGG | `01_COLLAR_Y_SURVEY.md` | ``prof_final_eoh` (`dbo.Collar.ProfundidadTotal`).` |
| [COL-MAN-001](01_COLLAR_Y_SURVEY.md) | Obligatoriedad de Campos Oficiales en Cabecera Collar | `01_COLLAR_Y_SURVEY.md` | `Múltiples columnas de cabecera (`name`, `proyecto`, `geologo`, `diametro`, `inclinacion`, `campana`, `collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`).` |
| [EOH-CRU-001](06_CRUCE_GENERAL_Y_EOH.md) | Cruce Cuádruple de Profundidad Final (EOH) entre LGG, Collar, Survey y Estructural | `06_CRUCE_GENERAL_Y_EOH.md` | ``prof_final_eoh (`dbo.Collar.ProfundidadTotal`)`` |
| [EST-ANG-001](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico Admisible de Ángulo Alfa [0° a 90° o -1] | `03_LOGUEO_ESTRUCTURAL.md` | ``alfa`` |
| [EST-ANG-003](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico Admisible de Ángulo Beta [0° a 360° o -1] | `03_LOGUEO_ESTRUCTURAL.md` | ``beta`` |
| [EST-CNT-001](03_LOGUEO_ESTRUCTURAL.md) | Contención Espacial en Corrida LGG / Profundidad Huérfana | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-JRC-001](03_LOGUEO_ESTRUCTURAL.md) | Límite Superior de Coeficiente de Rugosidad JRC10 (<= 20) | `03_LOGUEO_ESTRUCTURAL.md` | ``jrc10`` |
| [EST-JRC-003](03_LOGUEO_ESTRUCTURAL.md) | Consistencia Geológica entre Perfil de Forma y Coeficiente JRC10 | `03_LOGUEO_ESTRUCTURAL.md` | ``forma`` |
| [EST-MAN-001](03_LOGUEO_ESTRUCTURAL.md) | Obligatoriedad de Parámetros de Discontinuidad en Frontend (14 Campos) | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-NUM-001](03_LOGUEO_ESTRUCTURAL.md) | Validación de Profundidad como Número Real Válido en Frontend | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-REL-001](03_LOGUEO_ESTRUCTURAL.md) | Espesor de Relleno Menor o Igual a Abertura con Excepciones (R211_ESP) | `03_LOGUEO_ESTRUCTURAL.md` | ``espesor`` |
| [EST-REL-002](03_LOGUEO_ESTRUCTURAL.md) | Alerta de Espesor Declarado con Tipo de Relleno Limpio o CWF (R212_RELL) | `03_LOGUEO_ESTRUCTURAL.md` | ``relleno1`` |
| [EST-REL-003](03_LOGUEO_ESTRUCTURAL.md) | Alerta de Tipo de Relleno Definido con Abertura Cero (R213_RELL) | `03_LOGUEO_ESTRUCTURAL.md` | ``relleno1`` |
| [EST-REL-004](03_LOGUEO_ESTRUCTURAL.md) | Alerta de Tipo de Relleno Definido con Espesor Cero | `03_LOGUEO_ESTRUCTURAL.md` | ``relleno1`` |
| [EST-RNG-002](03_LOGUEO_ESTRUCTURAL.md) | Profundidad de Estructura Dentro del Intervalo de Corrida Declarado [de, a] | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-RUN-001](03_LOGUEO_ESTRUCTURAL.md) | Coincidencia Exacta de Límites de Corrida Asociada con LGG | `03_LOGUEO_ESTRUCTURAL.md` | ``de`` |
| [LGG-ESP-001](02_LOGUEO_GENERAL_LGG.md) | Ruptura de Continuidad Espacial de Corridas (Brecha / Gap: de[i] > a[i-1]) | `02_LOGUEO_GENERAL_LGG.md` | ``de` (`dbo.LogueoGeotecnicoGeneral.IntervaloDe`).` |
| [LGG-FRC-001](02_LOGUEO_GENERAL_LGG.md) | Suma de Fracturas por Rango de Buzamiento Coincide con Total Natural (buz30 + buz60 + buz90 == frac_nat) | `02_LOGUEO_GENERAL_LGG.md` | ``frac_nat` (`dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales`).` |
| [LGG-GEO-001](02_LOGUEO_GENERAL_LGG.md) | Longitud de Corrida Perforada Estrictamente Positiva (a > de) | `02_LOGUEO_GENERAL_LGG.md` | ``a` (`dbo.LogueoGeotecnicoGeneral.IntervaloA`).` |
| [LGG-GEO-002](02_LOGUEO_GENERAL_LGG.md) | Límite Operacional Máximo de Perforación por Corrida (1.60 m) | `02_LOGUEO_GENERAL_LGG.md` | ``a` (`dbo.LogueoGeotecnicoGeneral.IntervaloA`).` |
| [LGG-GEO-003](02_LOGUEO_GENERAL_LGG.md) | Compatibilidad Geológica entre Resistencia ISRM y Grado de Meteorización | `02_LOGUEO_GENERAL_LGG.md` | ``intemperismo` (`dbo.LogueoGeotecnicoGeneral.GradoIntemperismo`).` |
| [LGG-MAN-001](02_LOGUEO_GENERAL_LGG.md) | Obligatoriedad de Campos Geomecánicos en Corridas (19 Campos Oficiales) | `02_LOGUEO_GENERAL_LGG.md` | `19 campos: `de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `lito1`, `resistencia`, `tipo_est1`, `frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`, `abertura`, `rugosidad`, `jrc10`, `intemperismo`, `relleno1`, `espesor`, `agua_obs`.` |
| [LGG-REC-001](02_LOGUEO_GENERAL_LGG.md) | Longitud Recuperada Menor o Igual al Avance Perforado (rec_m <= perf) | `02_LOGUEO_GENERAL_LGG.md` | ``rec_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRecuperada`).` |
| [LGG-REC-002](02_LOGUEO_GENERAL_LGG.md) | Metraje RQD Menor o Igual a la Longitud Recuperada (rqd_m <= rec_m) | `02_LOGUEO_GENERAL_LGG.md` | ``rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).` |
| [LGG-REC-003](02_LOGUEO_GENERAL_LGG.md) | Longitud de Roca Fracturada Menor o Igual a la Recuperación (lrf_m <= rec_m) | `02_LOGUEO_GENERAL_LGG.md` | ``lrf_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRocaFracturada`).` |
| [LGG-REC-004](02_LOGUEO_GENERAL_LGG.md) | Suma Dimensional de Fragmentos Físicos Menor o Igual al Avance Perforado (rqd + lrf + small <= perf) | `02_LOGUEO_GENERAL_LGG.md` | ``rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).` |
| [LGG-REL-001](02_LOGUEO_GENERAL_LGG.md) | Espesor de Relleno Menor o Igual a la Abertura de Junta (con Excepciones Estructurales) | `02_LOGUEO_GENERAL_LGG.md` | ``espesor` (`dbo.LogueoGeotecnicoGeneral.EspesorRelleno`).` |
| [LGG-REL-002](02_LOGUEO_GENERAL_LGG.md) | Inconsistencia de Espesor de Relleno Declarado con Abertura Cero (espesor > 0 && abertura <= 0) | `02_LOGUEO_GENERAL_LGG.md` | ``abertura` (`dbo.LogueoGeotecnicoGeneral.Abertura`).` |
| [LGG-REL-003](02_LOGUEO_GENERAL_LGG.md) | Alerta de Abertura Declarada sin Espesor de Relleno (abertura > 0 && espesor == 0) | `02_LOGUEO_GENERAL_LGG.md` | ``espesor` (`dbo.LogueoGeotecnicoGeneral.EspesorRelleno`).` |
| [SUR-ANG-001](01_COLLAR_Y_SURVEY.md) | Rango Físico Admisible de Inclinación (Dip) entre 0° y 90° | `01_COLLAR_Y_SURVEY.md` | ``dip` (`dbo.Survey.Inclinacion`).` |
| [SUR-ANG-002](01_COLLAR_Y_SURVEY.md) | Rango Físico Admisible de Azimut entre 0° y 360° | `01_COLLAR_Y_SURVEY.md` | ``azimuth` (`dbo.Survey.Azimut`).` |
| [SUR-ANG-003](01_COLLAR_Y_SURVEY.md) | Alerta de Cambio Brusco de Inclinación (> 2.0°) entre Lecturas Consecutivas | `01_COLLAR_Y_SURVEY.md` | ``dip` (`dbo.Survey.Inclinacion`).` |
| [SUR-DEP-001](01_COLLAR_Y_SURVEY.md) | Lectura de Profundidad de Survey Excede Profundidad Final EOH | `01_COLLAR_Y_SURVEY.md` | ``depth` (`dbo.Survey.Profundidad`).` |
| [SUR-MAN-001](01_COLLAR_Y_SURVEY.md) | Obligatoriedad de Parámetros de Trayectoria y Ausencia Total de Profundidades | `01_COLLAR_Y_SURVEY.md` | ``depth`, `dip`, `azimuth` en `dbo.Survey`.` |

---

## Capa C (Frontend UI/Implícita) (33 manifestaciones)

| ID Ficha | Título / Nombre de Regla | Archivo Catálogo | Columna Principal |
| :--- | :--- | :--- | :--- |
| [COL-IMP-001](01_COLLAR_Y_SURVEY.md) | Clamping Silencioso de Coordenadas UTM y EOH Negativas a Cero en UI | `01_COLLAR_Y_SURVEY.md` | ``collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`.` |
| [COL-TRN-001](01_COLLAR_Y_SURVEY.md) | Conversión Silenciosa de Entradas Vacías o NaN a Cero en Collar | `01_COLLAR_Y_SURVEY.md` | ``collar_este`, `collar_norte`, `collar_cota`, `prof_final_eoh`.` |
| [COL-TRN-002](01_COLLAR_Y_SURVEY.md) | Asignación por Defecto de Año de Campaña ("2026") y Catálogo Cerrado | `01_COLLAR_Y_SURVEY.md` | ``campana` (`dbo.Sondajes.CampañaID`).` |
| [EST-ANG-001](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico Admisible de Ángulo Alfa [0° a 90° o -1] | `03_LOGUEO_ESTRUCTURAL.md` | ``alfa`` |
| [EST-ANG-003](03_LOGUEO_ESTRUCTURAL.md) | Rango Físico Admisible de Ángulo Beta [0° a 360° o -1] | `03_LOGUEO_ESTRUCTURAL.md` | ``beta`` |
| [EST-CAT-001](03_LOGUEO_ESTRUCTURAL.md) | Catálogo Oficial de Tipos de Estructura Geológica | `03_LOGUEO_ESTRUCTURAL.md` | ``tipo_estructura`` |
| [EST-CAT-002](03_LOGUEO_ESTRUCTURAL.md) | Catálogo Oficial y Clamping de Forma de Junta (1 a 6 / 1 a 9) | `03_LOGUEO_ESTRUCTURAL.md` | ``forma`` |
| [EST-CAT-003](03_LOGUEO_ESTRUCTURAL.md) | Clamping y Validación de Rugosidad de Junta (0 a 9 o -1) | `03_LOGUEO_ESTRUCTURAL.md` | ``rugosidad`` |
| [EST-JRC-001](03_LOGUEO_ESTRUCTURAL.md) | Límite Superior de Coeficiente de Rugosidad JRC10 (<= 20) | `03_LOGUEO_ESTRUCTURAL.md` | ``jrc10`` |
| [EST-RNG-005](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Abertura de Junta (R213) | `03_LOGUEO_ESTRUCTURAL.md` | ``abertura`` |
| [EST-RNG-006](03_LOGUEO_ESTRUCTURAL.md) | No Negatividad de Espesor de Relleno (R214 Geometría) | `03_LOGUEO_ESTRUCTURAL.md` | ``espesor`` |
| [EST-TRN-001](03_LOGUEO_ESTRUCTURAL.md) | Autocompletado Reactivo de Corrida, Cotas y Litología al Ingresar Profundidad | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [EST-TRN-002](03_LOGUEO_ESTRUCTURAL.md) | Inicialización Reactiva de Nueva Fila y Clonación | `03_LOGUEO_ESTRUCTURAL.md` | ``profundidad`` |
| [LGG-CAT-001](02_LOGUEO_GENERAL_LGG.md) | Validación de Códigos de Estructura Geológica contra Catálogo y Alias "J" (R111, R111_INV, R112_INV) | `02_LOGUEO_GENERAL_LGG.md` | ``tipo_est1`, `tipo_est2` (`TipoEstructura1ID`, `TipoEstructura2ID`).` |
| [LGG-CAT-002](02_LOGUEO_GENERAL_LGG.md) | Validación de Código de Rugosidad contra Catálogo Oficial ISRM 1-9 (R113_INV) | `02_LOGUEO_GENERAL_LGG.md` | ``rugosidad` (`dbo.LogueoGeotecnicoGeneral.Rugosidad`).` |
| [LGG-CAT-003](02_LOGUEO_GENERAL_LGG.md) | Validación de Línea de Orientación ('N', 'S', 'X') y Turno Operativo ('D', 'N') (R114_INV, R115_INV) | `02_LOGUEO_GENERAL_LGG.md` | ``orientacion`, `turno`.` |
| [LGG-CAT-004](02_LOGUEO_GENERAL_LGG.md) | Validación de Rango de JRC10 (0 a 20) | `02_LOGUEO_GENERAL_LGG.md` | ``jrc10` (`dbo.LogueoGeotecnicoGeneral.JRC10`).` |
| [LGG-CAT-005](02_LOGUEO_GENERAL_LGG.md) | Cascada Jerárquica de Litologías en Capa C (resolveLithologyCascade) | `02_LOGUEO_GENERAL_LGG.md` | ``lito1`, `lito2`, `lito3` (`dbo.LogueoGeotecnicoGeneral.Litologia1ID`, `2ID`, `3ID`).` |
| [LGG-FRC-001](02_LOGUEO_GENERAL_LGG.md) | Suma de Fracturas por Rango de Buzamiento Coincide con Total Natural (buz30 + buz60 + buz90 == frac_nat) | `02_LOGUEO_GENERAL_LGG.md` | ``frac_nat` (`dbo.LogueoGeotecnicoGeneral.NumFracturasNaturales`).` |
| [LGG-FRF-001](02_LOGUEO_GENERAL_LGG.md) | Consistencia de FRF con Fórmula Oficial Geomecánica (floor(round(lrf*100)/5) + 1) | `02_LOGUEO_GENERAL_LGG.md` | ``frf` (`dbo.LogueoGeotecnicoGeneral.FRF`).` |
| [LGG-REC-001](02_LOGUEO_GENERAL_LGG.md) | Longitud Recuperada Menor o Igual al Avance Perforado (rec_m <= perf) | `02_LOGUEO_GENERAL_LGG.md` | ``rec_m` (`dbo.LogueoGeotecnicoGeneral.LongitudRecuperada`).` |
| [LGG-REC-005](02_LOGUEO_GENERAL_LGG.md) | Suma Dimensional de Fragmentos Físicos Menor o Igual a la Recuperación (rqd + lrf + small <= rec_m + 0.02) | `02_LOGUEO_GENERAL_LGG.md` | ``rqd_m` (`dbo.LogueoGeotecnicoGeneral.SumaFragmentos10cm`).` |
| [LGG-REL-002](02_LOGUEO_GENERAL_LGG.md) | Inconsistencia de Espesor de Relleno Declarado con Abertura Cero (espesor > 0 && abertura <= 0) | `02_LOGUEO_GENERAL_LGG.md` | ``abertura` (`dbo.LogueoGeotecnicoGeneral.Abertura`).` |
| [LGG-RNG-001](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Cotas y Metrajes Dimensionales de Testigo (R124 a R129, R136) | `02_LOGUEO_GENERAL_LGG.md` | ``de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `small_frag_m`, `campana`.` |
| [LGG-RNG-002](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Conteos de Fracturas Naturales y Bins de Inclinación (R130 a R133) | `02_LOGUEO_GENERAL_LGG.md` | ``frac_nat`, `frac_buz30`, `frac_buz60`, `frac_buz90`.` |
| [LGG-RNG-003](02_LOGUEO_GENERAL_LGG.md) | No Negatividad en Magnitudes de Discontinuidad y Factor FRF (R118, R134, R135) | `02_LOGUEO_GENERAL_LGG.md` | ``abertura`, `espesor`, `frf`.` |
| [LGG-RNG-004](02_LOGUEO_GENERAL_LGG.md) | Rango Angular de Desplazamiento OFFSET (0° a 360°) (R154) | `02_LOGUEO_GENERAL_LGG.md` | ``offset`.` |
| [LGG-TRN-001](02_LOGUEO_GENERAL_LGG.md) | Representación y Manejo de Celdas Numéricas Vacías como "-1" / "S/D" en Grilla UI | `02_LOGUEO_GENERAL_LGG.md` | `Todas las columnas editables de LGG.` |
| [LGG-TRN-002](02_LOGUEO_GENERAL_LGG.md) | Autocalculado de Avance de Perforación en UI y Auditoría Backend (perf = a - de, R150) | `02_LOGUEO_GENERAL_LGG.md` | ``perf`.` |
| [LGG-TRN-003](02_LOGUEO_GENERAL_LGG.md) | Inserción y Clonación Reactiva de Corridas (addCorridaRow / insertCorridaRow) | `02_LOGUEO_GENERAL_LGG.md` | ``corrida`, `de`, `a`.` |
| [SUR-ANG-001](01_COLLAR_Y_SURVEY.md) | Rango Físico Admisible de Inclinación (Dip) entre 0° y 90° | `01_COLLAR_Y_SURVEY.md` | ``dip` (`dbo.Survey.Inclinacion`).` |
| [SUR-ANG-002](01_COLLAR_Y_SURVEY.md) | Rango Físico Admisible de Azimut entre 0° y 360° | `01_COLLAR_Y_SURVEY.md` | ``azimuth` (`dbo.Survey.Azimut`).` |
| [SUR-TRN-001](01_COLLAR_Y_SURVEY.md) | Lógica de Autocompletado de Profundidad al Insertar Fila de Survey | `01_COLLAR_Y_SURVEY.md` | ``depth` (`dbo.Survey.Profundidad`).` |

---

