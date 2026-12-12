# -*- coding: utf-8 -*-
"""
data_06_sheets.py
Estructura de 8 hojas de variable cruzada para el Módulo 06: Cruce General y EOH.
Cada hoja contiene:
  - Metadatos de la variable física o columna en base de datos.
  - Filas de evaluación con el formato de 10 columnas:
    (ID, Qué hace, Dónde opera, Cuándo aplica, Severidad · Efecto, Dónde en código, Ficha, Estado en sistema)
  - Brechas detectadas (solo hechos verificados).
  - Puntos por verificar.
"""

SHEETS = [
    # =========================================================================
    # 6.1 COLLAR EOH: PROFUNDIDAD FINAL OFICIAL DEL SONDAJE
    # =========================================================================
    {
        "group": "6.1 Variables de Profundidad Final (EOH)",
        "key": "collar_eoh",
        "title": "Profundidad Final Oficial EOH en Collar",
        "bd_col": "dbo.Collar.ProfundidadTotal",
        "bd_tipo": "NUMERIC(8,2)",
        "bd_null": "NO",
        "origen": "Digitado en cabecera Collar / Importado Excel",
        "rows": [
            (
                "collar_eoh.CRU.1",
                "Cruce cuádruple de profundidad final EOH vs avance máximo LGG (tolerancia 0.05m)",
                "Revisión Excel (Backend)",
                "Siempre que Collar y LGG estén cargados en el lote",
                "`ALERTA` · Registra anomalía R301 y genera diagnóstico cruce_collar_survey",
                "eoh_rules.py:350-363",
                "EOH-CRU-001",
                "Activa"
            ),
            (
                "collar_eoh.CRU.2",
                "Discrepancia EOH entre Collar y avance final acumulado en LGG (> 0.05m)",
                "Motor QAQC (Frontend)",
                "Al evaluar sondaje en UI si existen corridas registradas en LGG",
                "`ADVERTENCIA` · Distintivo ámbar en cabecera; permite guardar",
                "qaQcRules.ts:159-165",
                "EOH-CRU-001",
                "Activa"
            ),
            (
                "collar_eoh.OBL.1",
                "Profundidad final EOH vacía, nula o no numérica en archivo Collar",
                "Revisión Excel (Backend)",
                "Siempre que el archivo Collar sea suministrado en la auditoría",
                "`VACIO` · Registra anomalía R304; asigna estado SIN_REFERENCIA",
                "eoh_rules.py:211-224",
                "EOH-CRU-004",
                "Activa"
            ),
            (
                "collar_eoh.OBL.2",
                "Campo EOH obligatorio para guardar en cabecera Collar (isBlankOrZero)",
                "Motor QAQC (Frontend)",
                "Siempre al guardar o actualizar cabecera del sondaje en UI",
                "`VACIO` · Resalta en rojo; bloquea guardado en modal",
                "mandatoryRules.ts:352",
                "COL-MAN-001",
                "Activa"
            ),
            (
                "collar_eoh.DUP.1",
                "Taladro duplicado en Collar con cotas EOH discrepantes",
                "Revisión Excel (Backend)",
                "Si un mismo taladro aparece >1 vez en Collar con cotas EOH distintas",
                "`ALERTA` · Registra anomalía R306; asigna estado SIN_REFERENCIA",
                "eoh_rules.py:194-207",
                "EOH-CRU-006",
                "Activa"
            ),
            (
                "collar_eoh.CRU.3",
                "Lectura de Survey excede la profundidad final EOH oficial (depth > eoh)",
                "Motor QAQC (Frontend)",
                "Siempre que existan lecturas de Survey y EOH oficial en Collar",
                "`CRITICA` · Resalta fila en rojo; bloquea guardado en UI",
                "qaQcRules.ts:138-140",
                "SUR-DEP-001",
                "Activa"
            ),
        ],
        "brechas": [
            "En backend, la tolerancia física es de 0.05 m (`TOLERANCIA_EOH_METROS = 0.05`), simétrica a frontend, pero su severidad es asimétrica: `ALERTA` no bloqueante en auditoría batch vs `ADVERTENCIA` en QAQC reactivo de UI.",
            "Si no se suministra el archivo de Collar, el motor opera en modo desacoplado (`D0`), marcando el estado como `NO_CARGADO` sin alertar error.",
            "En caso de duplicados en Collar con cotas distintas, el backend aplica `D2` y suspende la evaluación del taladro asignando `SIN_REFERENCIA`."
        ],
        "verificar": [
            "Confirmar si las discrepancias EOH en auditoría masiva deben escalar a `CRITICA` cuando el desvío supere 1.0 metro.",
            "Verificar si se debe exigir obligatoriamente el archivo Collar en toda auditoría de cierre de sondajes."
        ]
    },

    # =========================================================================
    # 6.2 SURVEY MAX DEPTH: PROFUNDIDAD MÁXIMA DE TRAYECTORIA
    # =========================================================================
    {
        "group": "6.2 Variables de Profundidad Final (EOH)",
        "key": "survey_max_depth",
        "title": "Profundidad Máxima Registrada en Survey",
        "bd_col": "dbo.Survey.ProfundidadMedida",
        "bd_tipo": "NUMERIC(7,2)",
        "bd_null": "NO",
        "origen": "Planilla de trayectorias (Devico / Reflex) / Grilla Survey",
        "rows": [
            (
                "survey_max_depth.CRU.1",
                "Lectura de Survey excede la profundidad final EOH oficial (depth > eoh)",
                "Motor QAQC (Frontend)",
                "En toda lectura de Survey con cota EOH oficial disponible",
                "`CRITICA` · Resalta celda en rojo; bloquea guardado en UI",
                "qaQcRules.ts:138-140",
                "SUR-DEP-001",
                "Activa"
            ),
            (
                "survey_max_depth.CRU.2",
                "Cruce cuádruple de profundidad final Survey vs LGG y Collar (tolerancia 0.05m)",
                "Revisión Excel (Backend)",
                "Siempre que archivo Survey esté provisto en el lote",
                "`ALERTA` · Registra anomalía R301 si abs(delta) > 0.05m",
                "eoh_rules.py:350-363",
                "EOH-CRU-001",
                "Activa"
            ),
            (
                "survey_max_depth.OBL.1",
                "Todas las profundidades (Depth) están vacías o no son numéricas en Survey",
                "Revisión Excel (Backend)",
                "Siempre que el archivo Survey sea provisto en la auditoría",
                "`VACIO` · Registra anomalía R305; asigna estado SIN_REFERENCIA",
                "eoh_rules.py:258-271",
                "EOH-CRU-005",
                "Activa"
            ),
            (
                "survey_max_depth.OBL.2",
                "Lecturas de profundidad Depth obligatorias fila a fila en grilla Survey",
                "Motor QAQC (Frontend)",
                "En cada fila ingresada en la grilla interactiva de Survey",
                "`CRITICA` · Bloquea guardado en modal UI",
                "mandatoryRules.ts:55-61",
                "SUR-MAN-001",
                "Activa"
            ),
        ],
        "brechas": [
            "`R305` en backend solo se dispara si el 100% de las lecturas del taladro carecen de profundidad numérica; filas intermedias en blanco son filtradas silenciosamente.",
            "En frontend, cualquier celda vacía o en -1 en `depth` bloquea inmediatamente el guardado por obligatoriedad fila a fila (`SUR-MAN-001`)."
        ],
        "verificar": [
            "Verificar si el lector Excel de Survey debe levantar alerta explícita ante filas intermedias con `Depth` en blanco en lugar de omitirlas."
        ]
    },

    # =========================================================================
    # 6.3 LGG MAX A: AVANCE FINAL ACUMULADO EN LOGUEO GENERAL
    # =========================================================================
    {
        "group": "6.3 Variables Maestras de Sondaje",
        "key": "lgg_max_a",
        "title": "Avance Final Acumulado en Logueo General (LGG)",
        "bd_col": "dbo.LogueoGeneral.A",
        "bd_tipo": "NUMERIC(7,2)",
        "bd_null": "NO",
        "origen": "Fin de tramo ('a') de la última corrida diamantina",
        "rows": [
            (
                "lgg_max_a.CRU.1",
                "Avance final LGG como eje maestro de cruce EOH con Collar, Survey y Estructural",
                "Revisión Excel (Backend)",
                "En todo taladro registrado en Logueo General (LGG)",
                "`ALERTA` · Define cota de contraste y estado global de concordancia",
                "eoh_rules.py:104-106, 350-363",
                "EOH-CRU-001",
                "Activa"
            ),
            (
                "lgg_max_a.CRU.2",
                "Discrepancia EOH entre avance acumulado en LGG y Collar (> 0.05m)",
                "Motor QAQC (Frontend)",
                "Al contrastar la cabecera del sondaje con corridas LGG",
                "`ADVERTENCIA` · Permite guardar en interfaz web",
                "qaQcRules.ts:159-165",
                "EOH-CRU-001",
                "Activa"
            ),
            (
                "lgg_max_a.CRU.3",
                "Taladro huérfano sin LGG: registra datos en módulos secundarios pero no en LGG",
                "Revisión Excel (Backend)",
                "Al existir taladro en Estructural o RMR sin corrida en LGG",
                "`ALERTA` · Registra anomalía R307; clasifica como SIN_REFERENCIA",
                "eoh_rules.py:119-132",
                "EOH-CRU-007",
                "Activa"
            ),
            (
                "lgg_max_a.CRU.4",
                "Profundidad en Logueo Estructural excede el límite final registrado en LGG",
                "Revisión Excel (Backend)",
                "Si discontinuidad o corrida estructural supera el max_lgg del sondaje",
                "`ALERTA` · Registra anomalía R216 / R216_A en reporte",
                "est_rules.py:230-235",
                "EOH-CRU-008",
                "Activa"
            ),
        ],
        "brechas": [
            "La Decisión D3 establece al LGG como la lista maestra estricta del proyecto; taladros sin corridas en LGG quedan automáticamente sin validación de cierre EOH.",
            "Si un taladro registra corrida en LGG pero con avance acumulado <= 0.0 m, es catalogado de inmediato como huérfano R307."
        ],
        "verificar": [
            "Determinar el tratamiento de sondajes en proceso de perforación donde los ensayos geomecánicos se reciben antes de completar el logueo de testigos."
        ]
    },

    # =========================================================================
    # 6.4 EST MAX DEPTH: PROFUNDIDAD MÁXIMA EN LOGUEO ESTRUCTURAL
    # =========================================================================
    {
        "group": "6.4 Variables de Estructura Geológica",
        "key": "est_max_depth",
        "title": "Profundidad Máxima Registrada en Logueo Estructural",
        "bd_col": "dbo.LogueoEstructural.Profundidad",
        "bd_tipo": "NUMERIC(7,2)",
        "bd_null": "NO",
        "origen": "Profundidad física de la junta más profunda del sondaje",
        "rows": [
            (
                "est_max_depth.CRU.1",
                "Profundidad individual de discontinuidad excede el límite final de LGG (depth > max_lgg)",
                "Revisión Excel (Backend)",
                "En toda estructura con profundidad métrica reportada",
                "`ALERTA` · Registra anomalía R216 en reporte de auditoría",
                "est_rules.py:234-235",
                "EOH-CRU-008",
                "Activa"
            ),
            (
                "est_max_depth.CRU.2",
                "Profundidad final de corrida ('a:') excede el límite final registrado en LGG",
                "Revisión Excel (Backend)",
                "En toda estructura que declara corrida asociada 'a'",
                "`ALERTA` · Registra anomalía R216_A en reporte de auditoría",
                "est_rules.py:230-231",
                "EOH-CRU-008",
                "Activa"
            ),
            (
                "est_max_depth.CRU.3",
                "Cruce cuádruple de profundidad final Estructural vs LGG (tolerancia 0.05m)",
                "Revisión Excel (Backend)",
                "En todo taladro con datos estructurales y corridas LGG",
                "`ALERTA` · Discrepancia si abs(delta) > 0.05m",
                "eoh_rules.py:280-288",
                "EOH-CRU-001",
                "Activa"
            ),
            (
                "est_max_depth.CRU.4",
                "Profundidad huérfana de junta no corresponde a ningún tramo de corrida en LGG",
                "Motor QAQC (Frontend)",
                "En toda estructura ingresada en la grilla de Logueo Estructural",
                "`CRITICA` · Bloquea el guardado en modal UI",
                "qaQcRules.ts:413-431",
                "EST-CRU-001",
                "Activa"
            ),
        ],
        "brechas": [
            "Asimetría de severidad notable: `R216` en backend es `ALERTA` (no interrumpe la auditoría), mientras que `STRUCT_PROFUNDIDAD_HUERFANA` en frontend es `CRITICA` y bloquea el guardado del logueo.",
            "El backend cuenta con dos variantes atómicas para exceso de profundidad: `R216` (para celda `profundidad`) y `R216_A` (para celda `a`)."
        ],
        "verificar": [
            "Evaluar si `R216` en backend debe ascender a `CRITICA` cuando la estructura sobrepase en más de 0.5m el avance físico de perforación."
        ]
    },

    # =========================================================================
    # 6.5 RMR TALADRO: INTEGRIDAD DE TALADROS EN VALIDACIÓN RMR
    # =========================================================================
    {
        "group": "6.5 Variables de Validación Geomecánica RMR",
        "key": "rmr_taladro",
        "title": "Registro e Integridad de Taladro en Validación RMR",
        "bd_col": "Contexto de Validación (rmr_by_taladro)",
        "bd_tipo": "VARCHAR(50)",
        "bd_null": "NO",
        "origen": "Planilla de cálculo de parámetros RMR (Bieniawski 1989)",
        "rows": [
            (
                "rmr_taladro.CRU.1",
                "Taladro registrado en Validación RMR pero ausente en Logueo General (t_aux not in max_lgg)",
                "Revisión Excel (Backend)",
                "Si un taladro registra tramos RMR y no existe en LGG (o max_lgg <= 0)",
                "`ALERTA` · Registra anomalía R307; asigna estado SIN_REFERENCIA",
                "eoh_rules.py:119-132",
                "EOH-CRU-007",
                "Activa"
            ),
            (
                "rmr_taladro.CRU.2",
                "Corridas de RMR huérfanas sin coincidencia en tramos de corrida de LGG",
                "Revisión Excel (Backend)",
                "En cada intervalo de corrida RMR evaluado",
                "`ALERTA` · Registra anomalía R401 en auditoría geomecánica",
                "rules.py:427-431",
                "RMR-CRU-001",
                "Activa"
            ),
        ],
        "brechas": [
            "La validación RMR se realiza en la arquitectura actual exclusivamente en backend mediante importación batch; no existe grilla reactiva frontend para RMR.",
            "Si un taladro tiene corrida RMR huérfana, emite tanto `R401` a nivel corrida como `R307` a nivel taladro si el sondaje no existe del todo en LGG."
        ],
        "verificar": [
            "Confirmar si las planillas de Validación RMR serán integradas al módulo web interactivo en la Fase 3."
        ]
    },

    # =========================================================================
    # 6.6 COLLAR TALADRO: IDENTIFICADOR Y UNICIDAD EN CABECERA COLLAR
    # =========================================================================
    {
        "group": "6.6 Integridad de Sondaje y Trayectoria",
        "key": "collar_taladro",
        "title": "Identificador y Existencia de Taladro en Hoja Collar",
        "bd_col": "dbo.Sondajes.Taladro",
        "bd_tipo": "VARCHAR(50)",
        "bd_null": "NO",
        "origen": "Identificador oficial del sondaje (HOLE_ID)",
        "rows": [
            (
                "collar_taladro.CRU.1",
                "Ausencia de fila en Collar para taladro registrado en LGG (has_collar_file and t not in eoh_collar)",
                "Revisión Excel (Backend)",
                "Si el archivo Collar fue suministrado y el taladro de LGG no existe en él",
                "`ALERTA` · Registra anomalía R302; asigna estado SIN_REFERENCIA",
                "eoh_rules.py:176-189",
                "EOH-CRU-002",
                "Activa"
            ),
            (
                "collar_taladro.CRU.2",
                "Taladro duplicado en Collar con cotas EOH discrepantes",
                "Revisión Excel (Backend)",
                "Si un código de taladro aparece repetido con profundidades distintas",
                "`ALERTA` · Registra anomalía R306; suspende evaluación",
                "eoh_rules.py:194-207",
                "EOH-CRU-006",
                "Activa"
            ),
            (
                "collar_taladro.INF.1",
                "Inventario informativo de taladros presentes solo en Collar pero ausentes en LGG (Decisión D8)",
                "Revisión Excel (Backend)",
                "Taladros en Collar que no registran avance de perforación en LGG",
                "`INFO` · Expone estado SOLO EN COLLAR/SURVEY en diagnóstico",
                "eoh_rules.py:365-388",
                "EOH-INF-001",
                "Activa"
            ),
        ],
        "brechas": [
            "La Decisión D8 permite inventariar los taladros planificados o perforados que no han sido logueados en LGG sin levantar falsos positivos de error.",
            "Normalización de taladros: se aplica `.strip()` riguroso en backend para evitar que espacios invisibles rompan el emparejamiento con LGG."
        ],
        "verificar": [
            "Confirmar si los taladros SOLO EN COLLAR/SURVEY deben ser resaltados en el resumen ejecutivo del reporte Excel."
        ]
    },

    # =========================================================================
    # 6.7 SURVEY TALADRO: IDENTIFICADOR Y EXISTENCIA EN TRAYECTORIA
    # =========================================================================
    {
        "group": "6.7 Integridad de Sondaje y Trayectoria",
        "key": "survey_taladro",
        "title": "Identificador y Existencia de Taladro en Hoja Survey",
        "bd_col": "dbo.Survey.Taladro",
        "bd_tipo": "VARCHAR(50)",
        "bd_null": "NO",
        "origen": "Identificador del sondaje en planilla de survey (HOLE_ID)",
        "rows": [
            (
                "survey_taladro.CRU.1",
                "Ausencia de lecturas de Survey para taladro registrado en LGG (has_survey_file and t not in max_survey)",
                "Revisión Excel (Backend)",
                "Si el archivo Survey fue suministrado y el taladro de LGG no tiene lecturas",
                "`ALERTA` · Registra anomalía R303; asigna estado SIN_REFERENCIA",
                "eoh_rules.py:241-254",
                "EOH-CRU-003",
                "Activa"
            ),
            (
                "survey_taladro.CRU.2",
                "Ausencia total de profundidades válidas para el taladro en Survey",
                "Revisión Excel (Backend)",
                "Si el taladro tiene filas en Survey pero todas con Depth no numérico",
                "`VACIO` · Registra anomalía R305; asigna estado SIN_REFERENCIA",
                "eoh_rules.py:258-271",
                "EOH-CRU-005",
                "Activa"
            ),
            (
                "survey_taladro.INF.1",
                "Inventario informativo de taladros presentes solo en Survey pero ausentes en LGG (Decisión D8)",
                "Revisión Excel (Backend)",
                "Taladros con mediciones en Survey que no registran avance en LGG",
                "`INFO` · Expone estado SOLO EN COLLAR/SURVEY en diagnóstico",
                "eoh_rules.py:365-388",
                "EOH-INF-001",
                "Activa"
            ),
        ],
        "brechas": [
            "Si no se sube el archivo de Survey, el backend marca `NO_CARGADO` y suprime `R303` para evitar falsos positivos cuando el usuario solo audita Collar y LGG (`D0`).",
            "Survey ausente no bloquea el guardado en UI a menos que el usuario intente ingresar a la pestaña de Survey e inserte filas vacías."
        ],
        "verificar": [
            "Confirmar si para taladros de más de 100 metros se debe requerir Survey como regla bloqueante en la importación."
        ]
    },

    # =========================================================================
    # 6.8 PROYECTO Y CAMPAÑA: METADATOS Y CONSISTENCIA MULTIPROYECTO
    # =========================================================================
    {
        "group": "6.8 Metadatos y Consistencia Multiproyecto",
        "key": "proyecto_campana",
        "title": "Nombre de Proyecto y Campaña Multimódulo",
        "bd_col": "dbo.Sondajes.Proyecto / dbo.Sondajes.Campaña",
        "bd_tipo": "VARCHAR(50) / VARCHAR(50)",
        "bd_null": "SÍ",
        "origen": "Cabecera de sondaje / Inferencia desde corridas diamantinas",
        "rows": [
            (
                "proyecto_campana.CRU.1",
                "Proyecto no registrado o discrepante entre hojas del mismo sondaje",
                "Revisión Excel (Backend)",
                "En lotes multimódulo o planillas cruzadas con datos de cabecera",
                "`ALERTA` · Registra anomalía R159 en reporte consolidado",
                "rules.py:632-636",
                "CRU-GEN-001",
                "Activa"
            ),
            (
                "proyecto_campana.INF.1",
                "Normalización e inferencia de campaña única desde corridas LGG (Decisión D4)",
                "Revisión Excel (Backend)",
                "Al clasificar incidencias de EOH por año o campaña",
                "`INFO` · Resuelve año numérico o None; nunca emite 'N/A' ni 'Varias'",
                "eoh_rules.py:157-160",
                "EOH-INF-002",
                "Activa"
            ),
        ],
        "brechas": [
            "`R159` está declarada en el catálogo maestro de backend (`rules.py:632-636`), pero actualmente no cuenta con motor de verificación cruzada en tiempo real en frontend ni con catálogo foráneo `cat.Proyectos` en SQL Server.",
            "La función `_extraer_campana_taladro` (`eoh_rules.py:19-46`) suprime activamente rótulos ambiguos como 'N/A', 'NA', '0' o 'Varias', garantizando que los filtros por año del dashboard no se distorsionen."
        ],
        "verificar": [
            "Verificar si se debe implementar un selector forzado de proyecto en el frontend que restrinja los valores a los tajos oficiales (Ferrobamba, Chalcobamba, Sulphide)."
        ]
    },
]

