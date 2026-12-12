# -*- coding: utf-8 -*-
"""
data_06_fichas.py
Catálogo de 11 Fichas Atómicas para el Módulo 06: Cruce General y EOH.
Cada ficha contiene su intención, condición atómica, manifestaciones por capa,
evidencia de tests, decisiones acopladas y control de cambios.
"""

FICHAS = [
    # =========================================================================
    # EOH-CRU-001
    # =========================================================================
    {
        "id": "EOH-CRU-001",
        "title": "Cruce Cuádruple de Profundidad Final (EOH) entre LGG, Collar, Survey y Estructural",
        "usado_en": "`collar_eoh.CRU.1`, `collar_eoh.CRU.2`, `survey_max_depth.CRU.2`, `lgg_max_a.CRU.1`, `lgg_max_a.CRU.2`, `est_max_depth.CRU.3`",
        "col_principal": "prof_final_eoh (`dbo.Collar.ProfundidadTotal`)",
        "cols_relacionadas": "a (`dbo.LogueoGeneral.A`), depth (`dbo.Survey.ProfundidadMedida`), profundidad (`dbo.LogueoEstructural.Profundidad`)",
        "tipo_regla": "Cruce Intermódulo / Consistencia de Cierre de Sondaje",
        "celdas_error": "Frontend: Badge ámbar en cabecera Collar (`header-prof_final_eoh`). Backend: Reporte de auditoría y estructura diagnóstica `cruce_collar_survey`.",
        "descripcion": (
            "La cota métrica de fondo de pozo oficial del sondaje (End of Hole — EOH) debe ser consistente en todas las fuentes de datos. "
            "El sistema contrasta el avance máximo de las corridas diamantinas de LGG (max a) frente al EOH oficial de Collar, "
            "la máxima profundidad registrada en trayectorias de Survey (max depth) y la discontinuidad más profunda en Logueo Estructural (max profundidad). "
            "Se aplica una tolerancia física centralizada de +/- 0.05 metros (TOLERANCIA_EOH_METROS = 0.05). "
            "Si la discrepancia absoluta supera 0.05m en cualquier par activo, se califica el estado global como DISCREPANCIA y se emite la anomalía R301."
        ),
        "dependencias": (
            "Requiere que el taladro posea corridas en LGG (lista maestra D3). "
            "Si Collar o Survey no fueron provistos en la sesión, opera en modo desacoplado (Decisión D0: marca NO_CARGADO sin generar falsos positivos)."
        ),
        "estado_actual": "Activa en Backend y Frontend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:350-363",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L350-L363",
                "CrossModule_EOHRule.evaluate",
                "ALERTA",
                "estado_global == 'DISCREPANCIA' (abs(delta) > 0.05m en cualquier par activo con LGG)",
                "\"Las profundidades finales del taladro no coinciden entre módulos (LGG, Estructural, Collar, Survey). Datos evaluados -> {datos_str}.{campania_msg_extra}\"",
                "Registra anomalía R301 en auditoría; genera resumen diagnóstico estructurado en metadata cruce_collar_survey.",
                "MISMA CONDICIÓN"
            ),
            (
                "B (Frontend QAQC)",
                "qaQcRules.ts:159-165",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts#L159-L165",
                "COLLAR_EOH_DISCREPA_LGG.evalua",
                "ADVERTENCIA",
                "Math.abs(maxLgg - eoh) > 0.05",
                "\"Discrepancia EOH: Collar ({eoh}m) difiere del avance final en LGG ({maxLgg}m) [Δ = {delta}m, tol 0.05m].\"",
                "Muestra badge ámbar en cabecera; permite guardar al usuario (SaveConfirmModal.tsx:248).",
                "MISMA CONDICIÓN (enfoque reactivo Collar vs LGG)"
            ),
        ],
        "relacionadas": [
            "`SUR-DEP-001` (Survey depth excede EOH oficial).",
            "`EST-CRU-001` (Profundidad estructural fuera de tramo LGG)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_cruce_collar_survey.py:152-240",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L152-L240",
                "test_cruce_collar_survey_all_states: Valida los cuatro estados de cruce: T-COINCIDE (delta <= 0.05m), T-DISCREP (delta = 5.0m, emite R301), T-SINREF (sin archivos) y T-NOCARGA (modo desacoplado D0)."
            ),
            (
                "Frontend",
                "frontend/tests/qaQcCollarSurvey.test.ts:61-84",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcCollarSurvey.test.ts#L61-L84",
                "Prueba la regla reactiva COLLAR_EOH_DISCREPA_LGG detectando discrepancias mayores a 0.05m y tolerando diferencias dentro del margen."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como EOH-CRU-001.",
            "v2.3: Reorganizada en formato atómico con matriz de 10 columnas por hoja de variable.",
            "v2.5: Verificada en el código fuente con suite de pruebas completa en test_cruce_collar_survey.py."
        ],
        "decisiones_acopladas": (
            "Tolerancia paramétrica compartida de 0.05 metros (5 cm). "
            "Cualquier modificación al umbral en backend (`TOLERANCIA_EOH_METROS`) requiere sincronización estricta con el frontend (`qaQcRules.ts:160`)."
        )
    },

    # =========================================================================
    # EOH-CRU-002
    # =========================================================================
    {
        "id": "EOH-CRU-002",
        "title": "Ausencia de Registro de Collar para Taladro Registrado en LGG",
        "usado_en": "`collar_taladro.CRU.1`",
        "col_principal": "taladro (`dbo.Sondajes.Taladro`)",
        "cols_relacionadas": "taladro (`dbo.LogueoGeneral.Taladro`)",
        "tipo_regla": "Cruce Intermódulo / Integridad Referencial de Cabecera",
        "celdas_error": "Backend: Reporte consolidado de auditoría.",
        "descripcion": (
            "Cuando se suministra un archivo con datos de Collar en la auditoría, todo taladro que registre avance de perforación "
            "en el Logueo General (LGG) debe contar con su correspondiente fila de coordenadas y parámetros en la planilla de Collar. "
            "Si el taladro existe en LGG pero no está en Collar, se emite la anomalía R302."
        ),
        "dependencias": (
            "Requiere archivo Collar cargado (has_collar_file == True). "
            "Si no se suministró archivo Collar, aplica Decisión D0/D1a y se clasifica como NO_CARGADO sin emitir error."
        ),
        "estado_actual": "Activa en Backend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:176-189",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L176-L189",
                "CrossModule_EOHRule.evaluate (D1a)",
                "ALERTA",
                "has_collar_file and t not in eoh_collar",
                "\"No existe Collar para el taladro {t}.\"",
                "Registra anomalía R302 en auditoría; asigna estado SIN_REFERENCIA en comparaciones de cruce.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`EOH-CRU-003` (Ausencia de Survey para taladro LGG).",
            "`COL-MAN-001` (Obligatoriedad de campos en Collar)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_cruce_collar_survey.py:206-212",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L206-L212",
                "Verifica que un taladro presente en LGG pero ausente en Collar cargado emite exactamente la anomalía R302 con severidad ALERTA."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como EOH-CRU-002.",
            "v2.3: Reorganizada en hoja de columna collar_taladro.",
            "v2.5: Verificada en el código con evidencia de tests."
        ],
        "decisiones_acopladas": (
            "Decisión D1a: Solo se dispara si el archivo de Collar fue cargado. "
            "Si el usuario omite el archivo en el Wizard, no se genera falsa alarma."
        )
    },

    # =========================================================================
    # EOH-CRU-003
    # =========================================================================
    {
        "id": "EOH-CRU-003",
        "title": "Ausencia de Registros de Survey para Taladro Registrado en LGG",
        "usado_en": "`survey_taladro.CRU.1`",
        "col_principal": "taladro (`dbo.Survey.Taladro`)",
        "cols_relacionadas": "taladro (`dbo.LogueoGeneral.Taladro`)",
        "tipo_regla": "Cruce Intermódulo / Integridad de Trayectoria Espacial",
        "celdas_error": "Backend: Reporte consolidado de auditoría.",
        "descripcion": (
            "Cuando se incluye la planilla de Survey en la auditoría, todo sondaje que registre avance de perforación "
            "en LGG debe contar con su correspondiente serie de lecturas de inclinación y azimut en Survey. "
            "Si el taladro del LGG no posee ninguna lectura en Survey, se emite la anomalía R303."
        ),
        "dependencias": (
            "Requiere archivo Survey cargado (has_survey_file == True). "
            "Si no se proveyó archivo Survey, aplica Decisión D0 y se clasifica como NO_CARGADO sin emitir error."
        ),
        "estado_actual": "Activa en Backend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:241-254",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L241-L254",
                "CrossModule_EOHRule.evaluate (D1a)",
                "ALERTA",
                "has_survey_file and t not in max_survey",
                "\"No existe Survey para el taladro {t}.\"",
                "Registra anomalía R303 en auditoría; asigna estado SIN_REFERENCIA en comparaciones de cruce.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`EOH-CRU-002` (Ausencia de Collar para taladro LGG).",
            "`EOH-CRU-005` (Survey sin profundidades válidas)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_cruce_collar_survey.py:206-214",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L206-L214",
                "Verifica que un taladro presente en LGG pero ausente en Survey cargado emite exactamente la anomalía R303."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como EOH-CRU-003.",
            "v2.3: Reorganizada en hoja de columna survey_taladro.",
            "v2.5: Verificada en el código con evidencia de tests."
        ],
        "decisiones_acopladas": (
            "Decisión D1a: Desacoplamiento condicional ante archivo de Survey ausente en la sesión."
        )
    },

    # =========================================================================
    # EOH-CRU-004
    # =========================================================================
    {
        "id": "EOH-CRU-004",
        "title": "Profundidad Final (EOH) Vacía, Nula o No Numérica en Collar",
        "usado_en": "`collar_eoh.OBL.1`",
        "col_principal": "prof_final_eoh (`dbo.Collar.ProfundidadTotal`)",
        "cols_relacionadas": "taladro (`dbo.Sondajes.Taladro`)",
        "tipo_regla": "Obligatoriedad / Integridad de Cierre de Sondaje",
        "celdas_error": "Backend: Reporte de auditoría de cruce. Frontend: Celda `prof_final_eoh` en cabecera Collar.",
        "descripcion": (
            "La celda de profundidad final oficial (EOH) en la planilla de Collar no puede ser nula, vacía ni contener caracteres "
            "no numéricos. Si un taladro existe en Collar pero su cota EOH no puede ser determinada numéricamente, el backend emite "
            "la anomalía R304 con severidad VACIO y clasifica el cruce como SIN_REFERENCIA (Decisión D1b)."
        ),
        "dependencias": "Fila de taladro presente en el archivo o tabla de Collar.",
        "estado_actual": "Activa en Backend y Frontend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:211-224",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L211-L224",
                "CrossModule_EOHRule.evaluate (D1b)",
                "VACIO",
                "eoh_collar.get(t) is None (celda vacía o no numérica en Collar)",
                "\"Profundidad final (EOH) vacía o no numérica en Collar para el taladro {t}.\"",
                "Registra anomalía R304 de tipo VACIO; asigna estado SIN_REFERENCIA; no genera falso R301.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`COL-MAN-001` (Obligatoriedad de cabecera en Frontend: `mandatoryRules.ts:352`).",
            "`EOH-CRU-001` (Cruce cuádruple EOH)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_cruce_collar_survey.py:134-148",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L134-L148",
                "Caso E de lector: taladro 'DH-TEXT' con valor no numérico almacena None explícito y dispara R304 en CrossModule_EOHRule."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como EOH-CRU-004.",
            "v2.3: Reorganizada en hoja collar_eoh.",
            "v2.5: Verificada en el código con evidencia de tests."
        ],
        "decisiones_acopladas": (
            "Decisión D1b: Previene falsos cálculos de delta asumiendo 0.0 m. "
            "Se almacena None explícito para no distorsionar las métricas geotécnicas."
        )
    },

    # =========================================================================
    # EOH-CRU-005
    # =========================================================================
    {
        "id": "EOH-CRU-005",
        "title": "Ausencia Total de Profundidades Válidas en Planilla de Survey",
        "usado_en": "`survey_max_depth.OBL.1`, `survey_taladro.CRU.2`",
        "col_principal": "depth (`dbo.Survey.ProfundidadMedida`)",
        "cols_relacionadas": "taladro (`dbo.Survey.Taladro`)",
        "tipo_regla": "Integridad de Serie Temporal / Obligatoriedad de Datos",
        "celdas_error": "Backend: Reporte consolidado de auditoría.",
        "descripcion": (
            "Se emite cuando un sondaje registra filas en la planilla de Survey pero todas las celdas de profundidad (Depth) "
            "se encuentran en blanco o contienen valores no numéricos, impidiendo determinar la trayectoria o el fondo del pozo (Decisión D1b)."
        ),
        "dependencias": "Filas registradas para el taladro en la planilla de Survey.",
        "estado_actual": "Activa en Backend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:258-271",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L258-L271",
                "CrossModule_EOHRule.evaluate (D1b)",
                "VACIO",
                "max_survey.get(t) is None (filas en Survey pero ninguna con cota numérica válida)",
                "\"Todas las profundidades (Depth) están vacías o no son numéricas en Survey para el taladro {t}.\"",
                "Registra anomalía R305 de severidad VACIO; asigna estado SIN_REFERENCIA en cruce.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`EOH-CRU-003` (Taladro sin ninguna fila en Survey).",
            "`SUR-MAN-001` (Obligatoriedad reactiva en Frontend fila a fila)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_cruce_collar_survey.py:126-133",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L126-L133",
                "Caso D de lector: valida la detección de planillas con profundidades faltantes o no reconocibles."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como EOH-CRU-005.",
            "v2.3: Reorganizada en hojas survey_max_depth y survey_taladro.",
            "v2.5: Verificada en el código con evidencia de tests."
        ],
        "decisiones_acopladas": (
            "Diferenciación conceptual: R303 aplica ante ausencia total del taladro en Survey; "
            "R305 aplica cuando el taladro está presente pero sus mediciones no son numéricas."
        )
    },

    # =========================================================================
    # EOH-CRU-006
    # =========================================================================
    {
        "id": "EOH-CRU-006",
        "title": "Taladro Duplicado en Collar con Profundidades EOH Discrepantes",
        "usado_en": "`collar_eoh.DUP.1`, `collar_taladro.CRU.2`",
        "col_principal": "taladro (`dbo.Sondajes.Taladro`)",
        "cols_relacionadas": "prof_final_eoh (`dbo.Collar.ProfundidadTotal`)",
        "tipo_regla": "Unicidad de Cabecera / Ambigüedad de Cierre",
        "celdas_error": "Backend: Reporte consolidado de auditoría.",
        "descripcion": (
            "Cuando un mismo código de taladro aparece repetido en dos o más filas de la hoja de Collar reportando profundidades "
            "finales (EOH) distintas, el sistema no selecciona arbitrariamente ninguna de ellas. Marca el estado como SIN_REFERENCIA "
            "y emite la anomalía R306 indicando los valores en conflicto (Decisión D2)."
        ),
        "dependencias": "Registros duplicados con cotas divergentes en lectura de Collar.",
        "estado_actual": "Activa en Backend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:194-207",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L194-L207",
                "CrossModule_EOHRule.evaluate (D2)",
                "ALERTA",
                "t in collar_dups_discrepant (múltiples filas del taladro con cotas distintas)",
                "\"Taladro duplicado en Collar con profundidades EOH discrepantes ({vals_str}) para el taladro {t}.\"",
                "Registra anomalía R306; asigna estado SIN_REFERENCIA; suspende evaluación de delta EOH.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`COL-DUP-001` (Unicidad estricta de taladro en base de datos)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_cruce_collar_survey.py:134-148",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L134-L148",
                "Caso E de lector: inyecta 'DH-DISC' con cotas 100.0m y 120.0m, comprobando que se registra en duplicates_discrepant y emite R306."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como EOH-CRU-006.",
            "v2.3: Reorganizada en hoja collar_eoh.",
            "v2.5: Verificada en el código con evidencia de tests."
        ],
        "decisiones_acopladas": (
            "Decisión D2: Protección ante ambigüedad. No adivina cuál de los dos valores es el correcto "
            "para evitar cálculos erróneos en el modelamiento geológico."
        )
    },

    # =========================================================================
    # EOH-CRU-007
    # =========================================================================
    {
        "id": "EOH-CRU-007",
        "title": "Taladro Huérfano sin LGG (Presente en Estructural o RMR pero Ausente en LGG)",
        "usado_en": "`lgg_max_a.CRU.3`, `rmr_taladro.CRU.1`",
        "col_principal": "taladro (`dbo.LogueoGeneral.Taladro`)",
        "cols_relacionadas": "taladro en Estructural o Validación RMR",
        "tipo_regla": "Cruce Intermódulo / Integridad Jerárquica del Proyecto",
        "celdas_error": "Backend: Reporte consolidado de auditoría.",
        "descripcion": (
            "El Logueo General (LGG) constituye la lista maestra de sondajes del sistema (Decisión D3). "
            "Si un taladro registra datos en módulos secundarios (Logueo Estructural o Validación RMR) pero no existe en LGG "
            "(o registra un avance total acumulado <= 0.0 m), se emite la anomalía R307 clasificándolo como taladro huérfano."
        ),
        "dependencias": "Diccionarios de datos por taladro generados en el contexto de validación.",
        "estado_actual": "Activa en Backend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:119-132",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L119-L132",
                "CrossModule_EOHRule.evaluate (D3)",
                "ALERTA",
                "t_aux not in max_lgg or max_lgg.get(t_aux, 0.0) <= 0.0",
                "\"Taladro sin LGG: el taladro '{t_aux}' registra datos en {modulos_str} pero no existe en Logueo General (LGG).\"",
                "Registra anomalía R307; asigna estado SIN_REFERENCIA en diagnóstico; no emite falso R301.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`EST-CRU-001` (Profundidad estructural sin corrida LGG).",
            "`RMR-CRU-001` (Corrida RMR sin corrida LGG)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_cruce_collar_survey.py:108-150",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L108-L150",
                "Valida la detección de taladros auxiliares en Estructural/RMR que no existen en el diccionario de corridas LGG."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como EOH-CRU-007.",
            "v2.3: Reorganizada en hojas lgg_max_a y rmr_taladro.",
            "v2.5: Verificada en el código con evidencia de tests."
        ],
        "decisiones_acopladas": (
            "Decisión D3: Jerarquía geológica. Garantiza que no puedan persistirse datos de fracturas o ensayos mecánicos "
            "sin la columna estratigráfica y de recuperación física que proporciona el LGG."
        )
    },

    # =========================================================================
    # EOH-CRU-008
    # =========================================================================
    {
        "id": "EOH-CRU-008",
        "title": "Profundidad en Logueo Estructural Excede el Avance Final Registrado en LGG",
        "usado_en": "`lgg_max_a.CRU.4`, `est_max_depth.CRU.1`, `est_max_depth.CRU.2`",
        "col_principal": "profundidad (`dbo.LogueoEstructural.Profundidad`)",
        "cols_relacionadas": "a (`dbo.LogueoGeneral.A`)",
        "tipo_regla": "Cruce Intermódulo / Límite Físico de Perforación",
        "celdas_error": "Backend: Reporte de auditoría estructural y cruce general. Frontend: Celda `profundidad` en grilla Estructural.",
        "descripcion": (
            "Ninguna discontinuidad geológica individual ni tramo de corrida estructural puede registrarse a una profundidad "
            "métrica que sobrepase el fondo físico final perforado y logueado en las corridas de LGG (max a). "
            "En backend se emite R216 (para celda profundidad) o R216_A (para cota 'a'). "
            "En frontend se evalúa de forma reactiva y bloquea el guardado si se excede el límite con tolerancia de 0.05m."
        ),
        "dependencias": "Profundidades estructurales y corridas registradas en LGG.",
        "estado_actual": "Activa en Backend y Frontend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "est_rules.py:230-235",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py#L230-L235",
                "LogueoEstructuralRule.evaluate",
                "ALERTA",
                "depth > lgg_max_for_t or est_end > lgg_max_for_t",
                "\"La profundidad en logueo estructural excede el límite final registrado en LGG. Datos evaluados -> Profundidad Estructural: {depth}m, Profundidad Máxima LGG: {lgg_max_for_t}m.\"",
                "Registra anomalías R216 y R216_A en el reporte de auditoría.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`EOH-CRU-001` (Cruce cuádruple EOH).",
            "`EST-CRU-001` (Profundidad huérfana de junta en Frontend)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_fase2_cruce_excel.py:48-70",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_fase2_cruce_excel.py#L48-L70",
                "Verifica la consistencia entre hojas de cruce de taladros únicos LGG y Estructural."
            ),
            (
                "Frontend",
                "frontend/tests/qaQcStructural.test.ts:413-431",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/tests/qaQcStructural.test.ts#L413-L431",
                "Prueba la detección de profundidades huérfanas o que exceden el tramo de corridas."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como EOH-CRU-008.",
            "v2.3: Reorganizada en hojas est_max_depth y lgg_max_a.",
            "v2.5: Verificada en el código con evidencia de tests."
        ],
        "decisiones_acopladas": (
            "Asimetría de severidad documentada: ALERTA en backend vs CRITICA bloqueante en frontend."
        )
    },

    # =========================================================================
    # CRU-GEN-001
    # =========================================================================
    {
        "id": "CRU-GEN-001",
        "title": "Nombre de Proyecto No Registrado o Discrepante entre Hojas del Mismo Sondaje",
        "usado_en": "`proyecto_campana.CRU.1`",
        "col_principal": "proyecto (`dbo.Sondajes.Proyecto`)",
        "cols_relacionadas": "proyecto en Collar, LGG y PLT",
        "tipo_regla": "Consistencia de Metadatos / Integridad de Campaña",
        "celdas_error": "Backend: Reporte consolidado de auditoría.",
        "descripcion": (
            "El nombre o código de proyecto minero consignado en la cabecera del sondaje (ej. FERROBAMBA, CHALCOBAMBA, SULPHIDE) "
            "debe corresponder a una unidad minera autorizada y debe ser uniforme en todas las planillas del taladro. "
            "Se emite la anomalía R159 ante inconsistencias."
        ),
        "dependencias": "Campo proyecto declarado en las hojas de datos.",
        "estado_actual": "Activa en catálogo de reglas de backend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "rules.py:632-636",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py#L632-L636",
                "Catálogo Maestro de Reglas",
                "ALERTA",
                "Proyecto no existe en catálogo de minas o difiere entre hojas",
                "\"Proyecto no registrado o discrepante entre hojas del mismo sondaje.\"",
                "Registra anomalía R159 en reporte consolidado de auditoría.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`COL-MAN-001` (Obligatoriedad de proyecto en Collar)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_fase2_cruce_excel.py:20-47",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_fase2_cruce_excel.py#L20-L47",
                "Valida la exportación de reporte y manejo de metadatos generales."
            )
        ],
        "control_cambios": [
            "v2.0: Documentada como CRU-GEN-001.",
            "v2.3: Reorganizada en hoja proyecto_campana.",
            "v2.5: Verificada en el código con evidencia de tests."
        ],
        "decisiones_acopladas": (
            "Control multiproyecto: previene la mezcla de parámetros geomecánicos entre tajos distintos."
        )
    },

    # =========================================================================
    # EOH-INF-001
    # =========================================================================
    {
        "id": "EOH-INF-001",
        "title": "Inventario Informativo de Taladros Presentes en Collar/Survey pero Ausentes en LGG (Decisión D8)",
        "usado_en": "`collar_taladro.INF.1`, `survey_taladro.INF.1`",
        "col_principal": "taladro (`dbo.Sondajes.Taladro`)",
        "cols_relacionadas": "taladro (`dbo.LogueoGeneral.Taladro`)",
        "tipo_regla": "Inventario Informativo / Integridad de Lote",
        "celdas_error": "Backend: Estructura de metadatos `cruce_collar_survey`.",
        "descripcion": (
            "La Decisión D8 establece que los taladros presentes en la planilla de Collar o en la de Survey que no registren "
            "avance de perforación en LGG deben ser incorporados a la estructura diagnóstica con estado 'SOLO EN COLLAR/SURVEY'. "
            "Esto permite al usuario tener visibilidad total de los sondajes del proyecto sin generar falsas alarmas de error."
        ),
        "dependencias": "Archivos Collar o Survey provistos en el lote de auditoría.",
        "estado_actual": "Activa en Backend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:365-388",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L365-L388",
                "CrossModule_EOHRule.evaluate (D8)",
                "INFO",
                "t_cs in (taladros_en_collar | taladros_en_survey) - taladros_en_lgg",
                "\"SOLO EN COLLAR/SURVEY: Taladro presente en archivos de cabecera/trayectoria pero sin corridas diamantinas en LGG.\"",
                "Expone el taladro en el inventario de cruce con estado SOLO EN COLLAR/SURVEY sin emitir anomalía bloqueante.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`EOH-CRU-002` (Ausencia de Collar para taladro LGG).",
            "`EOH-CRU-007` (Taladro sin LGG con datos en Estructural/RMR)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_fase2_cruce_excel.py:72-105",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_fase2_cruce_excel.py#L72-L105",
                "test_d7_columnas_ambos_cargados: Valida la incorporación y ordenamiento de taladros externos en la planilla de cruce."
            )
        ],
        "control_cambios": [
            "v2.3: Creada para formalizar la Decisión D8 implementada en eoh_rules.py.",
            "v2.5: Verificada en código fuente con tests unitarios."
        ],
        "decisiones_acopladas": (
            "Decisión D8: Inventario no punitivo. No penaliza taladros planificados o no logueados aún."
        )
    },

    # =========================================================================
    # EOH-INF-002
    # =========================================================================
    {
        "id": "EOH-INF-002",
        "title": "Normalización e Inferencia de Campaña de Taladro desde Corridas LGG (Decisión D4)",
        "usado_en": "`proyecto_campana.INF.1`",
        "col_principal": "campana (`dbo.LogueoGeneral.Campana`)",
        "cols_relacionadas": "taladro (`dbo.LogueoGeneral.Taladro`)",
        "tipo_regla": "Transformación / Normalización de Metadatos",
        "celdas_error": "Backend: Campo `campania` y mensaje de anomalías en reporte de auditoría.",
        "descripcion": (
            "La Decisión D4 establece que la campaña de un taladro para clasificar anomalías de EOH debe inferirse a partir "
            "de sus corridas en LGG mediante la función `_extraer_campana_taladro`. "
            "Si el taladro posee una sola campaña numérica válida, se asigna ese año (ej. '2026'). "
            "Si posee varias campañas distintas, se asigna None y se detalla en el mensaje: ' (Campañas registradas en LGG: 2021, 2022)'. "
            "NUNCA retorna cadenas ambiguas como 'N/A', 'NA', '0' o 'Varias', garantizando que los filtros temporales del dashboard funcionen de manera óptima."
        ),
        "dependencias": "Corridas del taladro registradas en LGG.",
        "estado_actual": "Activa en Backend.",
        "manifestaciones": [
            (
                "A (Backend)",
                "eoh_rules.py:157-160",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py#L157-L160",
                "CrossModule_EOHRule.evaluate (D4)",
                "INFO",
                "campania_res, campania_msg_extra = _extraer_campana_taladro(runs)",
                "\"Inferencia de campaña: {campania_res}{campania_msg_extra}\"",
                "Asigna el año numérico limpio a la anomalía Anomaly.campania para filtrado por año.",
                "MISMA CONDICIÓN"
            ),
        ],
        "relacionadas": [
            "`COL-TRN-002` (Inferencia de campaña en Collar)."
        ],
        "tests": [
            (
                "Backend",
                "backend/tests/test_cruce_collar_survey.py:241-299",
                "file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_cruce_collar_survey.py#L241-L299",
                "test_campaign_resolution_and_year_filter: Prueba taladros DH-UNICA (2026), DH-VARIAS (2024 y 2025, None) y DH-NOCAMP (None), verificando compatibilidad con is_year_match."
            )
        ],
        "control_cambios": [
            "v2.3: Creada para formalizar la Decisión D4 implementada en eoh_rules.py.",
            "v2.5: Verificada en código fuente con tests unitarios."
        ],
        "decisiones_acopladas": (
            "Decisión D4: Limpieza de metadatos. Supresión de falsos positivos en los filtros por año del sistema."
        )
    },
]

