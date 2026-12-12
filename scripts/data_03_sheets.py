# scripts/data_03_sheets.py
# -*- coding: utf-8 -*-
"""
Definitions for the 27 column sheets of Module 03 (Logueo Estructural).
"""

SHEETS = [
    # -------------------------------------------------------------------------
    # 3.1 Intervalos y Contención en Corrida
    # -------------------------------------------------------------------------
    {
        "group": "3.1 Intervalos y Contención en Corrida",
        "key": "corrida",
        "title": "Número de Corrida Asociada",
        "bd_col": "dbo.LogueoEstructural.IntervaloDe / LGG",
        "bd_tipo": "Entero (derivado de LGG)",
        "bd_null": "N/A (campo virtual en UI / FK conceptual)",
        "origen": "Autocompletado reactivo desde LGG / Excel",
        "rows": [
            ("corrida.OBL.1", "Campo obligatorio en backend para formato 2026", "Revisión Excel (Backend)", "Solo si Formato 2026 (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:33, 55-61", "EST-MAN-002", "Dormida (solo Formato 2026)"),
            ("corrida.OBL.2", "Campo no exigido directamente en UI (se deriva del match)", "Motor QAQC (Frontend)", "Siempre", "Informativo · Derivado reactivo de corrida", "mandatoryRules.ts:94", "EST-MAN-001", "Activa"),
            ("corrida.TIP.1", "Tipo y visualización en UI: entero derivado de LGG", "Grilla UI (Capa C / Implícita)", "Siempre", "Estructural · Visualización de corrida asociada", "structuralColumns.tsx:699", "EST-TRN-001", "Activa"),
            ("corrida.CRU.1", "Coincidencia de corrida asociada con corridas registradas en LGG", "Motor QAQC (Frontend)", "Siempre", "`CRITICA` · Bloquea guardado si corrida no existe", "qaQcRules.ts:433-450", "EST-RUN-001", "Activa"),
            ("corrida.TRN.1", "Autocompletado de corrida desde LGG al ingresar profundidad", "Grilla UI (Capa C / Implícita)", "Al escribir o cambiar cota de profundidad", "Silencioso · Autocompletado reactivo en UI", "useStructuralState.ts:107, 120", "EST-TRN-001", "Activa"),
        ],
        "brechas": [
            "En la interfaz web la corrida se deriva reactivamente a partir de la profundidad, pero si el usuario altera las cotas manualmente en Excel el backend 2026 exige la columna 'corrida' de forma estricta (`R200_EMPTY`).",
        ],
        "verificar": [
            "Comportamiento de importación Excel cuando la columna 'corrida' no está presente en plantillas anteriores a 2026.",
        ]
    },
    {
        "group": "3.1 Intervalos y Contención en Corrida",
        "key": "de",
        "title": "Cota Inicial de Corrida Asociada (m)",
        "bd_col": "dbo.LogueoEstructural.IntervaloDe",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "No (`NOT NULL`)",
        "origen": "Autocompletado reactivo desde LGG / Excel",
        "rows": [
            ("de.OBL.1", "NOT NULL en BD", "Base de Datos (SQL Server)", "Siempre", "A BD · rechaza inserción (rollback)", "models.py:158", "GEN-BD-003", "Activa"),
            ("de.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión física en BD", "models.py:158", "GEN-BD-003", "Activa"),
            ("de.OBL.2", "Campo derivado en frontend (no evaluado directamente en mandatory)", "Motor QAQC (Frontend)", "Siempre", "Informativo · Excluido de chequeo directo en UI", "mandatoryRules.ts:92", "EST-MAN-001", "Activa"),
            ("de.CRU.1", "Coincidencia exacta de tramo corrida (de/a) con LGG", "Revisión Excel (Backend)", "Siempre que existan cotas declaradas", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:244-247", "EST-RUN-001", "Activa"),
            ("de.CRU.2", "Consistencia local de tramo: profundidad >= de", "Revisión Excel (Backend)", "Evaluada y decidida en columna principal asociada", "decisión en `profundidad.CRU.2`", "est_rules.py:248-249", "EST-RNG-002", "Referencia cruzada (decisión centralizada)"),
            ("de.TRN.1", "Autocompletado reactivo de cota 'de' desde corrida LGG", "Grilla UI (Capa C / Implícita)", "Al ingresar cota de profundidad en celda", "Silencioso · Autocompletado reactivo en UI", "useStructuralState.ts:105, 118", "EST-TRN-001", "Activa"),
        ],
        "brechas": [
            "En base de datos `IntervaloDe` es NOT NULL obligatorio, pero en la grilla web no es editable por el usuario sino asignado automáticamente por el match de profundidad.",
        ],
        "verificar": [
            "Tolerancia numérica al comparar `de` con corrida de LGG (backend tolera 0.001m; frontend compara exacto con tolerancia flotante).",
        ]
    },
    {
        "group": "3.1 Intervalos y Contención en Corrida",
        "key": "a",
        "title": "Cota Final de Corrida Asociada (m)",
        "bd_col": "dbo.LogueoEstructural.IntervaloA",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "No (`NOT NULL`)",
        "origen": "Autocompletado reactivo desde LGG / Excel",
        "rows": [
            ("a.OBL.1", "NOT NULL en BD", "Base de Datos (SQL Server)", "Siempre", "A BD · rechaza inserción (rollback)", "models.py:159", "GEN-BD-003", "Activa"),
            ("a.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión física en BD", "models.py:159", "GEN-BD-003", "Activa"),
            ("a.OBL.2", "Campo derivado en frontend (no evaluado directamente en mandatory)", "Motor QAQC (Frontend)", "Siempre", "Informativo · Excluido de chequeo directo en UI", "mandatoryRules.ts:93", "EST-MAN-001", "Activa"),
            ("a.CRU.1", "Cota final 'a' excede el límite máximo registrado en LGG", "Revisión Excel (Backend)", "Siempre que exista cota 'a' declarada", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:230-231", "EST-RNG-004", "**Solo Backend (falta regla QAQC en Frontend)**"),
            ("a.CRU.2", "Coincidencia exacta de tramo corrida (de/a) con LGG", "Revisión Excel (Backend)", "Siempre que existan cotas declaradas", "decisión en `de.CRU.1`", "est_rules.py:244-247", "EST-RUN-001", "Referencia cruzada (decisión centralizada)"),
            ("a.CRU.3", "Consistencia local de tramo: profundidad <= a", "Revisión Excel (Backend)", "Evaluada y decidida en columna principal asociada", "decisión en `profundidad.CRU.2`", "est_rules.py:248-249", "EST-RNG-002", "Referencia cruzada (decisión centralizada)"),
            ("a.TRN.1", "Autocompletado reactivo de cota 'a' desde corrida LGG", "Grilla UI (Capa C / Implícita)", "Al ingresar cota de profundidad en celda", "Silencioso · Autocompletado reactivo en UI", "useStructuralState.ts:106, 119", "EST-TRN-001", "Activa"),
        ],
        "brechas": [
            "La regla backend `R216_A` detecta si la cota 'a' declarada en estructural supera el final de LGG, pero no existe una regla QAQC equivalente en frontend.",
        ],
        "verificar": [
            "Comportamiento si el sondaje termina con una estructura exactamente en el fondo (`profundidad == a`).",
        ]
    },
    {
        "group": "3.1 Intervalos y Contención en Corrida",
        "key": "profundidad",
        "title": "Profundidad Puntual de la Discontinuidad (m)",
        "bd_col": "dbo.LogueoEstructural.Profundidad",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`) en BD",
        "origen": "Ingresado a mano en grilla / Excel",
        "rows": [
            ("profundidad.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado / Rechaza inserción", "mandatoryRules.ts:95, 403-418", "EST-MAN-001", "Activa"),
            ("profundidad.OBL.2", "Validación de profundidad obligatoria en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:31, 37, 55-61", "EST-MAN-002", "Activa"),
            ("profundidad.OBL.3", "Detección de centinela sin datos (-1) en backend", "Revisión Excel (Backend)", "Siempre (si profundidad == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("profundidad.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Define tipo de dato en BD", "models.py:160", "GEN-BD-003", "Activa"),
            ("profundidad.TIP.2", "Validación de profundidad como número real válido", "Motor QAQC (Frontend)", "Siempre (si valor no está en blanco)", "`CRITICA` · Bloquea guardado si es NaN", "qaQcRules.ts:400-411", "EST-NUM-001", "Activa"),
            ("profundidad.LIM.1", "No negatividad en cotas de profundidad de estructura", "Revisión Excel (Backend)", "Siempre (si profundidad < -0.0001)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:132-133", "EST-RNG-001", "**Solo Backend (falta regla QAQC en Frontend)**"),
            ("profundidad.UNI.1", "Detección de discontinuidad duplicada en el taladro", "Revisión Excel (Backend)", "Siempre (misma prof, tipo, alfa, beta)", "`ADVERTENCIA` · Registra anomalía en reporte", "est_rules.py:116-128", "EST-DUP-001", "**Solo Backend (falta regla QAQC en Frontend)**"),
            ("profundidad.CRU.1", "Contención espacial en corrida LGG (profundidad huérfana)", "Motor QAQC (Frontend)", "Siempre que existan corridas en LGG", "`CRITICA` · Bloquea guardado si no cae en corrida", "qaQcRules.ts:413-431", "EST-CNT-001", "Activa"),
            ("profundidad.CRU.2", "Profundidad dentro del intervalo de corrida [de, a]", "Motor QAQC (Frontend)", "Siempre que existan cotas de/a declaradas", "`CRITICA` · Bloquea guardado si prof < de o prof > a", "qaQcRules.ts:452-466", "EST-RNG-002", "Activa"),
            ("profundidad.CRU.3", "Profundidad excede la cota final máxima registrada en LGG", "Revisión Excel (Backend)", "Siempre (si profundidad > max LGG)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:234-235", "EST-RNG-003", "**Solo Backend (falta regla QAQC en Frontend)**"),
            ("profundidad.TRN.1", "Disparador reactivo de búsqueda y match de corrida en LGG", "Grilla UI (Capa C / Implícita)", "Al ingresar o editar cota en celda", "Silencioso · Autocompletado reactivo en UI", "useStructuralState.ts:98-128", "EST-TRN-001", "Activa"),
        ],
        "brechas": [
            "En SQL Server `Profundidad` es nulable (`NULL`), pero tanto el frontend como el backend la exigen obligatoriamente para considerar válida la estructura.",
            "La detección de duplicados idénticos (`R200_DUP`) opera únicamente en backend; un usuario puede duplicar estructuras en la grilla sin recibir advertencia previa al guardado.",
        ],
        "verificar": [
            "Tolerancia en redondeo de cota al evaluar unicidad (backend redondea a 3 decimales; tipo de estructura se compara en mayúsculas).",
        ]
    },

    # -------------------------------------------------------------------------
    # 3.2 Orientación y Geometría 3D de Estructuras
    # -------------------------------------------------------------------------
    {
        "group": "3.2 Orientación y Geometría 3D de Estructuras",
        "key": "alfa",
        "title": "Ángulo Alfa (° respecto al eje del testigo)",
        "bd_col": "dbo.LogueoEstructural.Alpha",
        "bd_tipo": "Decimal `NUMERIC(6,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado a mano en grilla / Excel",
        "rows": [
            ("alfa.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:101", "EST-MAN-001", "Activa"),
            ("alfa.OBL.2", "Validación de alfa obligatorio en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:31, 37", "EST-MAN-002", "Activa"),
            ("alfa.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si alfa == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("alfa.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(6,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión angular en BD", "models.py:165", "GEN-BD-003", "Activa"),
            ("alfa.LIM.1", "Rango físico admisible [0° a 90° o -1] en backend", "Revisión Excel (Backend)", "Siempre (si alfa < 0 o alfa > 90)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:158-159", "EST-ANG-001", "Activa"),
            ("alfa.LIM.2", "Rango físico admisible [0° a 90° o -1] en frontend", "Motor QAQC (Frontend)", "Siempre (si valor no es nulo)", "`CRITICA` · Bloquea guardado si fuera de rango", "qaQcRules.ts:468-480", "EST-ANG-001", "Activa"),
            ("alfa.LIM.3", "Clamping reactivo en UI a rango [0, 90] o -1", "Grilla UI (Capa C / Implícita)", "Al escribir o cambiar valor en celda", "Silencioso · Clamping / Autocorrección reactiva en UI", "useStructuralState.ts:132-147", "EST-ANG-001", "Activa"),
            ("alfa.TIP.2", "Advertencia si ángulo Alfa no es número entero", "Revisión Excel (Backend)", "Siempre que alfa no sea entero", "`ADVERTENCIA` · Registra sugerencia de formato", "est_rules.py:160-161", "EST-ANG-002", "**Solo Backend (falta regla QAQC en Frontend)**"),
            ("alfa.UNI.1", "Tupla de unicidad para detección de duplicados (alfa redondeado a 1 decimal)", "Revisión Excel (Backend)", "Evaluada en duplicidad de estructuras", "decisión en `profundidad.UNI.1`", "est_rules.py:120", "EST-DUP-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "La grilla reactiva de la interfaz hace clamping silencioso a `[0, 90]`: si el usuario escribe `95`, se transforma inmediatamente a `90` sin emitir mensaje de error explícito.",
            "Backend alerta si alfa tiene decimales (`R205`), mientras frontend permite ingresar números con decimales sin advertencia.",
        ],
        "verificar": [
            "Si la instrumentación de logueo estructural admite decimales en la medición de alfa o si la práctica corporativa exige estrictamente enteros.",
        ]
    },
    {
        "group": "3.2 Orientación y Geometría 3D de Estructuras",
        "key": "beta",
        "title": "Ángulo Beta (° rotación respecto a línea de orientación)",
        "bd_col": "dbo.LogueoEstructural.Beta",
        "bd_tipo": "Decimal `NUMERIC(6,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado a mano en grilla / Excel",
        "rows": [
            ("beta.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:102", "EST-MAN-001", "Activa"),
            ("beta.OBL.2", "Validación de beta obligatorio en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:31, 37", "EST-MAN-002", "Activa"),
            ("beta.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si beta == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("beta.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(6,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión angular en BD", "models.py:166", "GEN-BD-003", "Activa"),
            ("beta.LIM.1", "Rango físico admisible [0° a 360° o -1] en backend", "Revisión Excel (Backend)", "Siempre (si beta < 0 o beta > 360)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:164-165", "EST-ANG-003", "Activa"),
            ("beta.LIM.2", "Rango físico admisible [0° a 360° o -1] en frontend", "Motor QAQC (Frontend)", "Siempre (si valor no es nulo)", "`CRITICA` · Bloquea guardado si fuera de rango", "qaQcRules.ts:482-494", "EST-ANG-003", "Activa"),
            ("beta.LIM.3", "Clamping reactivo en UI a rango [0, 360] o -1", "Grilla UI (Capa C / Implícita)", "Al escribir o cambiar valor en celda", "Silencioso · Clamping / Autocorrección reactiva en UI", "useStructuralState.ts:148-163", "EST-ANG-003", "Activa"),
            ("beta.TIP.2", "Advertencia si ángulo Beta no es número entero", "Revisión Excel (Backend)", "Siempre que beta no sea entero", "`ADVERTENCIA` · Registra sugerencia de formato", "est_rules.py:166-167", "EST-ANG-004", "**Solo Backend (falta regla QAQC en Frontend)**"),
            ("beta.CRU.1", "Incompatibilidad de estructura orientada (Beta >= 0) en corrida con línea 'N'", "Revisión Excel (Backend)", "Solo si Formato 2026 y corrida tiene línea 'N'", "`ADVERTENCIA` · Alerta de inconsistencia con corrida", "est_rules.py:330-331", "EST-ORI-001", "Dormida (solo Formato 2026)"),
            ("beta.UNI.1", "Tupla de unicidad para detección de duplicados (beta redondeado a 1 decimal)", "Revisión Excel (Backend)", "Evaluada en duplicidad de estructuras", "decisión en `profundidad.UNI.1`", "est_rules.py:120", "EST-DUP-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "La validación `R222` (Beta en corrida no orientada) opera en formato 2026 en backend, pero el frontend no comprueba la orientación de la corrida antes de permitir ingresar Beta.",
        ],
        "verificar": [
            "Si en corridas no orientadas ('N'), el ángulo Beta debe dejarse forzosamente en `-1` o `null`.",
        ]
    },
    {
        "group": "3.2 Orientación y Geometría 3D de Estructuras",
        "key": "dip",
        "title": "Buzamiento / Inclinación de la Estructura (0° a 90°)",
        "bd_col": "dbo.LogueoEstructural.Dip",
        "bd_tipo": "Decimal `NUMERIC(6,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Excel formato tradicional / Histórico",
        "rows": [
            ("dip.OBL.1", "Campo obligatorio en backend para formato tradicional", "Revisión Excel (Backend)", "Solo si Formato Tradicional (no-2026)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:39", "EST-MAN-002", "Dormida (solo Tradicional)"),
            ("dip.OBL.2", "Nulable en BD y no presentado en grilla moderna", "Base de Datos (SQL Server)", "Siempre", "Estructural · Persistencia histórica en BD", "models.py:167", "GEN-BD-003", "Activa"),
            ("dip.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(6,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión angular en BD", "models.py:167", "GEN-BD-003", "Activa"),
            ("dip.LIM.1", "Rango físico admisible [0° a 90°] en backend tradicional", "Revisión Excel (Backend)", "Solo si Formato Tradicional y dip no es nulo", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:148-150", "EST-ANG-005", "Dormida (solo Tradicional)"),
        ],
        "brechas": [
            "El formato moderno de la interfaz web utiliza exclusivamente ángulos de testigo Alfa y Beta, dejando la columna Dip sin interfaz de ingreso directo.",
        ],
        "verificar": [
            "Si la base de datos calcula automáticamente Dip y Azimuth a partir de Alfa/Beta cruzados con la trayectoria del sondaje (Survey).",
        ]
    },
    {
        "group": "3.2 Orientación y Geometría 3D de Estructuras",
        "key": "azimuth",
        "title": "Dirección de Buzamiento / Azimut de la Estructura (0° a 360°)",
        "bd_col": "dbo.LogueoEstructural.Azimuth",
        "bd_tipo": "Decimal `NUMERIC(6,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Excel formato tradicional / Histórico",
        "rows": [
            ("azimuth.OBL.1", "Campo obligatorio en backend para formato tradicional", "Revisión Excel (Backend)", "Solo si Formato Tradicional (no-2026)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:39", "EST-MAN-002", "Dormida (solo Tradicional)"),
            ("azimuth.OBL.2", "Nulable en BD y no presentado en grilla moderna", "Base de Datos (SQL Server)", "Siempre", "Estructural · Persistencia histórica en BD", "models.py:168", "GEN-BD-003", "Activa"),
            ("azimuth.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(6,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión angular en BD", "models.py:168", "GEN-BD-003", "Activa"),
            ("azimuth.LIM.1", "Rango físico admisible [0° a 360°] en backend tradicional", "Revisión Excel (Backend)", "Solo si Formato Tradicional y azimuth no es nulo", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:152-154", "EST-ANG-006", "Dormida (solo Tradicional)"),
        ],
        "brechas": [
            "Al igual que con Dip, el azimut físico de la estructura solo se valida en backend bajo plantillas Excel heredadas.",
        ],
        "verificar": [
            "Procedimiento de cálculo de rumbos reales de estructuras en la plataforma.",
        ]
    },

    # -------------------------------------------------------------------------
    # 3.3 Características Físicas de la Junta
    # -------------------------------------------------------------------------
    {
        "group": "3.3 Características Físicas de la Junta",
        "key": "tipo_estructura",
        "title": "Clasificación Geológica de la Estructura",
        "bd_col": "dbo.LogueoEstructural.TipoEstructuraID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`) en BD",
        "origen": "Selector de catálogo en grilla / Excel",
        "rows": [
            ("tipo_estructura.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:100", "EST-MAN-001", "Activa"),
            ("tipo_estructura.OBL.2", "Nulable en esquema físico de BD", "Base de Datos (SQL Server)", "Siempre", "Estructural · Permite nulo a nivel de tabla", "models.py:164", "GEN-BD-003", "Activa"),
            ("tipo_estructura.TIP.1", "Tipo y tamaño en BD: entero FK `TipoEstructuraID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia TiposEstructura", "models.py:164", "GEN-BD-003", "Activa"),
            ("tipo_estructura.DOM.1", "Catálogo oficial de estructuras válidas (JN, F, RF, F-10, SZ, BED, VN, CON, SE, F+10)", "Revisión Excel (Backend)", "Siempre que se declare estructura", "`ALERTA` · Rechaza códigos fuera de catálogo", "common.py:14", "EST-CAT-001", "Activa"),
            ("tipo_estructura.UNI.1", "Parte de la tupla de unicidad para detección de duplicados", "Revisión Excel (Backend)", "Evaluada en duplicidad de estructuras", "decisión en `profundidad.UNI.1`", "est_rules.py:120", "EST-DUP-001", "Referencia cruzada (decisión centralizada)"),
            ("tipo_estructura.CRU.1", "Habilita excepción en relación espesor vs abertura (F, RF, VN, SZ, F+10, BED)", "Revisión Excel (Backend)", "Evaluada en espesor de relleno", "decisión en `espesor.CRU.1`", "est_rules.py:184", "EST-REL-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "El backend define la lista canónica de estructuras en `common.py:14`, mientras que el frontend la consume del catálogo precargado en la grilla.",
        ],
        "verificar": [
            "Si las estructuras 'CON' (Contacto) y 'SE' (Sedimentaria) permiten espesor de relleno mayor a la abertura.",
        ]
    },
    {
        "group": "3.3 Características Físicas de la Junta",
        "key": "forma",
        "title": "Perfil Morfológico de la Junta",
        "bd_col": "dbo.LogueoEstructural.Forma",
        "bd_tipo": "Texto `VARCHAR(50)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Selector numérico 1-9 en grilla / 1-6 en backend",
        "rows": [
            ("forma.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:103", "EST-MAN-001", "Activa"),
            ("forma.OBL.2", "Validación de forma obligatoria en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:31, 37", "EST-MAN-002", "Activa"),
            ("forma.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si forma == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("forma.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(50)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena código/nombre de forma", "models.py:169", "GEN-BD-003", "Activa"),
            ("forma.DOM.1", "Catálogo oficial en backend: Plano (1) a Irregular (6)", "Revisión Excel (Backend)", "Siempre (si forma no está en 1..6 ni -1)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:177-180", "EST-CAT-002", "Activa"),
            ("forma.DOM.2", "Selector ampliado en frontend: 1 a 9 según FORMA_LABELS", "Grilla UI (Capa C / Implícita)", "Al desplegar opciones en celda", "Estructural · Opciones de clasificación geológica", "structuralColumns.tsx:52-63, 348", "EST-CAT-002", "Activa"),
            ("forma.LIM.1", "Clamping reactivo en UI a mínimo -1", "Grilla UI (Capa C / Implícita)", "Al escribir o cambiar valor en celda", "Silencioso · Autocorrección reactiva en UI", "useStructuralState.ts:187-195", "EST-CAT-002", "Activa"),
            ("forma.CRU.1", "Consistencia geológica entre perfil de Forma y coeficiente JRC10", "Motor QAQC (Frontend)", "Siempre que forma y jrc10 no sean nulos", "`ADVERTENCIA` · Notifica valores JRC fuera de rango típico", "qaQcRules.ts:575-590", "EST-JRC-003", "Activa"),
        ],
        "brechas": [
            "**Discrepancia crítica de catálogos:** El backend valida que la forma esté estrictamente entre 1 y 6 (`R210_FORMA`), mientras que el frontend ofrece 9 opciones morfológicas (`FORMA_LABELS`: 1 a 9). Si un geólogo elige formas 7, 8 o 9 en la web, el backend las marcará como inválidas.",
        ],
        "verificar": [
            "Alineación formal entre la tabla `VALID_FORMA` del backend y el diccionario `FORMA_LABELS` del frontend.",
        ]
    },
    {
        "group": "3.3 Características Físicas de la Junta",
        "key": "rugosidad",
        "title": "Rugosidad Superficial de la Junta",
        "bd_col": "dbo.LogueoEstructural.Rugosidad",
        "bd_tipo": "Texto `VARCHAR(50)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Selector numérico 0-9 en grilla / Excel",
        "rows": [
            ("rugosidad.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:104", "EST-MAN-001", "Activa"),
            ("rugosidad.OBL.2", "Validación de rugosidad obligatoria en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:31, 37", "EST-MAN-002", "Activa"),
            ("rugosidad.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si rugosidad == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("rugosidad.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(50)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena grado de rugosidad", "models.py:170", "GEN-BD-003", "Activa"),
            ("rugosidad.LIM.1", "Clamping reactivo en UI a rango [0, 9] o -1", "Grilla UI (Capa C / Implícita)", "Al escribir o cambiar valor en celda", "Silencioso · Clamping / Autocorrección reactiva en UI", "useStructuralState.ts:175-185", "EST-CAT-003", "Activa"),
        ],
        "brechas": [
            "La grilla UI fuerza valores enteros entre 0 y 9; si el usuario ingresa un valor superior, se ajusta silenciosamente a 9.",
        ],
        "verificar": [
            "Si la escala de rugosidad debe mapearse a descriptores textuales (Pulida, Lisa, Rugosa) al guardar en BD.",
        ]
    },
    {
        "group": "3.3 Características Físicas de la Junta",
        "key": "jrc10",
        "title": "Coeficiente de Rugosidad Barton (JRC10: 0 a 20)",
        "bd_col": "dbo.LogueoEstructural.JRC10",
        "bd_tipo": "Decimal `NUMERIC(5,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado a mano en grilla / Excel",
        "rows": [
            ("jrc10.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:105", "EST-MAN-001", "Activa"),
            ("jrc10.OBL.2", "Validación de JRC10 obligatorio en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:31, 37", "EST-MAN-002", "Activa"),
            ("jrc10.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si jrc10 == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("jrc10.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(5,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión física de JRC", "models.py:171", "GEN-BD-003", "Activa"),
            ("jrc10.LIM.1", "Límite superior máximo admitido (<= 20) en backend", "Revisión Excel (Backend)", "Siempre (si jrc10 > 20)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:171-172", "EST-JRC-001", "Activa"),
            ("jrc10.LIM.2", "Rango admisible [0, 20] o -1 en frontend", "Motor QAQC (Frontend)", "Siempre (si valor no es nulo)", "`CRITICA` · Bloquea guardado si fuera de rango", "qaQcRules.ts:496-508", "EST-JRC-001", "Activa"),
            ("jrc10.LIM.3", "Clamping reactivo en UI a rango entero [0, 20] o -1", "Grilla UI (Capa C / Implícita)", "Al escribir o cambiar valor en celda", "Silencioso · Clamping / Autocorrección reactiva en UI", "useStructuralState.ts:164-174", "EST-JRC-001", "Activa"),
            ("jrc10.LIM.4", "No negatividad de JRC10 (>= 0 o -1) en backend", "Revisión Excel (Backend)", "Siempre (si jrc10 < 0)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:173-174", "EST-JRC-002", "Activa"),
            ("jrc10.CRU.1", "Consistencia morfológica con Forma de junta", "Motor QAQC (Frontend)", "Evaluada en consistencia geológica", "decisión en `forma.CRU.1`", "qaQcRules.ts:581-588", "EST-JRC-003", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En backend el chequeo de límite superior (`R210`) y límite inferior (`R211`) son dos alertas separadas; en frontend están fusionadas en una sola regla crítica (`STRUCT_JRC10_RANGO`).",
        ],
        "verificar": [
            "Si se permiten mediciones con decimales de JRC10 (ej. 8.5) o si el clamping forzado a entero en `useStructuralState.ts:165` trunca datos legítimos.",
        ]
    },
    {
        "group": "3.3 Características Físicas de la Junta",
        "key": "abertura",
        "title": "Abertura de Junta (mm)",
        "bd_col": "dbo.LogueoEstructural.Abertura",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado a mano en grilla / Excel",
        "rows": [
            ("abertura.OBL.1", "Campo obligatorio para guardar discontinuidad; 0mm es válido", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:106", "EST-MAN-001", "Activa"),
            ("abertura.OBL.2", "Validación de abertura obligatoria en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:31, 37", "EST-MAN-002", "Activa"),
            ("abertura.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si abertura == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("abertura.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión milimétrica en BD", "models.py:172", "GEN-BD-003", "Activa"),
            ("abertura.LIM.1", "No negatividad en backend (abertura >= 0 o -1)", "Revisión Excel (Backend)", "Siempre (si abertura < -0.0001)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:135-136", "EST-RNG-005", "Activa"),
            ("abertura.LIM.2", "Clamping reactivo en UI a mínimo -1", "Grilla UI (Capa C / Implícita)", "Al escribir o cambiar valor en celda", "Silencioso · Clamping / Autocorrección reactiva en UI", "useStructuralState.ts:187-195", "EST-RNG-005", "Activa"),
            ("abertura.CRU.1", "Abertura debe ser mayor o igual al espesor de relleno", "Revisión Excel (Backend)", "Evaluada y decidida en columna espesor", "decisión en `espesor.CRU.1`", "est_rules.py:183-185", "EST-REL-001", "Referencia cruzada (decisión centralizada)"),
            ("abertura.CRU.2", "Alerta si existe tipo de relleno definido pero abertura es 0mm", "Revisión Excel (Backend)", "Evaluada en tipo de relleno", "decisión en `relleno1.CRU.2`", "est_rules.py:189-190", "EST-REL-003", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "El valor `0` es plenamente válido en abertura (junta cerrada / contacto sano), por lo que `isBlank` no debe bloquear el valor numérico cero.",
        ],
        "verificar": [
            "Umbral para considerar junta sellada vs abierta en las fórmulas geomecánicas de RMR.",
        ]
    },

    # -------------------------------------------------------------------------
    # 3.4 Relleno y Alteración
    # -------------------------------------------------------------------------
    {
        "group": "3.4 Relleno y Alteración",
        "key": "espesor",
        "title": "Espesor del Material de Relleno (mm)",
        "bd_col": "dbo.LogueoEstructural.EspesorRelleno",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado a mano en grilla / Excel",
        "rows": [
            ("espesor.OBL.1", "Campo obligatorio para guardar discontinuidad; 0mm es válido", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:108", "EST-MAN-001", "Activa"),
            ("espesor.OBL.2", "Validación de espesor obligatorio en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:32, 38", "EST-MAN-002", "Activa"),
            ("espesor.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si espesor == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("espesor.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión milimétrica en BD", "models.py:174", "GEN-BD-003", "Activa"),
            ("espesor.LIM.1", "No negatividad en backend (espesor >= 0 o -1)", "Revisión Excel (Backend)", "Siempre (si espesor < -0.0001)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:138-139", "EST-RNG-006", "Activa"),
            ("espesor.LIM.2", "Clamping reactivo en UI a mínimo -1", "Grilla UI (Capa C / Implícita)", "Al escribir o cambiar valor en celda", "Silencioso · Clamping / Autocorrección reactiva en UI", "useStructuralState.ts:187-195", "EST-RNG-006", "Activa"),
            ("espesor.CRU.1", "Espesor de relleno menor o igual a abertura excepto en fallas/vetas", "Motor QAQC (Frontend)", "Siempre que espesor > abertura", "`CRITICA` · Bloquea guardado (permite en F, RF, VN, SZ, F+10, BED)", "qaQcRules.ts:510-525", "EST-REL-001", "Activa"),
            ("espesor.CRU.2", "Alerta de espesor declarado con tipo de relleno limpio o CWF", "Motor QAQC (Frontend)", "Siempre que espesor > 0 y relleno sea limpio/CWF", "`ADVERTENCIA` · Notifica incoherencia geológica", "qaQcRules.ts:527-541", "EST-REL-002", "Activa"),
            ("espesor.CRU.3", "Alerta de tipo de relleno declarado con espesor cero", "Motor QAQC (Frontend)", "Evaluada en tipo de relleno", "decisión en `relleno1.CRU.3`", "qaQcRules.ts:559-573", "EST-REL-004", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "El código `R214` se encuentra duplicado en el backend: se utiliza en `est_rules.py:139` para validar espesor no negativo, y en `est_rules.py:344` para evaluar que la dureza de pared no supere la resistencia de la corrida.",
        ],
        "verificar": [
            "Separación formal del código `R214` en dos identificadores únicos en backend.",
        ]
    },
    {
        "group": "3.4 Relleno y Alteración",
        "key": "relleno1",
        "title": "Tipo Mineralógico de Relleno Principal",
        "bd_col": "dbo.LogueoEstructural.TipoRelleno1",
        "bd_tipo": "Texto `VARCHAR(100)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Selector de catálogo en grilla / Excel",
        "rows": [
            ("relleno1.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:109", "EST-MAN-001", "Activa"),
            ("relleno1.OBL.2", "Validación de relleno1 obligatorio en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:32, 38", "EST-MAN-002", "Activa"),
            ("relleno1.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si relleno1 == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("relleno1.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(100)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena código de relleno", "models.py:175", "GEN-BD-003", "Activa"),
            ("relleno1.DOM.1", "Catálogo oficial de minerales de relleno", "Revisión Excel (Backend)", "Siempre que se declare relleno", "`ALERTA` · Valida pertenencia a VALID_RELLENO", "common.py:12", "EST-CAT-005", "Activa"),
            ("relleno1.CRU.1", "Espesor declarado pero tipo sin definir o CWF", "Revisión Excel (Backend)", "Evaluada en espesor de relleno", "decisión en `espesor.CRU.2`", "est_rules.py:187-188", "EST-REL-002", "Referencia cruzada (decisión centralizada)"),
            ("relleno1.CRU.2", "Alerta si tipo de relleno definido pero abertura es 0mm", "Motor QAQC (Frontend)", "Siempre que relleno no sea limpio y abertura == 0", "`ADVERTENCIA` · Notifica advertencia geológica", "qaQcRules.ts:543-557", "EST-REL-003", "Activa"),
            ("relleno1.CRU.3", "Alerta si tipo de relleno definido pero espesor es 0mm", "Motor QAQC (Frontend)", "Siempre que relleno no sea limpio y espesor == 0", "`ADVERTENCIA` · Notifica advertencia geológica", "qaQcRules.ts:559-573", "EST-REL-004", "**Solo Frontend (falta regla en Backend)**"),
        ],
        "brechas": [
            "La regla `STRUCT_RELLENO_SIN_ESPESOR` (relleno declarado con espesor 0) existe en frontend con severidad `ADVERTENCIA`, pero no está implementada en backend `est_rules.py`.",
        ],
        "verificar": [
            "Tratamiento de juntas con tinción o pátina superficial sin espesor medible (ej. óxidos en película delgada).",
        ]
    },
    {
        "group": "3.4 Relleno y Alteración",
        "key": "relleno2",
        "title": "Tipo Mineralógico de Relleno Secundario",
        "bd_col": "dbo.LogueoEstructural.TipoRelleno2",
        "bd_tipo": "Texto `VARCHAR(100)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Selector de catálogo en grilla / Excel",
        "rows": [
            ("relleno2.OBL.1", "Campo opcional en interfaz web", "Motor QAQC (Frontend)", "Siempre", "Informativo · Opcional para guardado", "mandatoryRules.ts:110", "EST-MAN-001", "Activa"),
            ("relleno2.OBL.2", "Nulable en base de datos", "Base de Datos (SQL Server)", "Siempre", "Estructural · Admite nulo en BD", "models.py:176", "GEN-BD-003", "Activa"),
            ("relleno2.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(100)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena segundo mineral de relleno", "models.py:176", "GEN-BD-003", "Activa"),
            ("relleno2.DOM.1", "Catálogo oficial de minerales de relleno", "Revisión Excel (Backend)", "Siempre que se ingrese valor", "`ALERTA` · Valida pertenencia a VALID_RELLENO", "common.py:12", "EST-CAT-005", "Activa"),
        ],
        "brechas": [
            "No se exige coherencia entre relleno1 y relleno2 (un usuario podría ingresar el mismo mineral en ambos campos).",
        ],
        "verificar": [
            "Si debe prohibirse que `relleno2 == relleno1` cuando ambos están informados.",
        ]
    },
    {
        "group": "3.4 Relleno y Alteración",
        "key": "weathering",
        "title": "Grado de Intemperismo / Alteración de Paredes",
        "bd_col": "dbo.LogueoEstructural.GradoIntemperismo",
        "bd_tipo": "Texto `VARCHAR(50)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Selector de catálogo en grilla / Excel",
        "rows": [
            ("weathering.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:107", "EST-MAN-001", "Activa"),
            ("weathering.OBL.2", "Validación de intemperismo obligatorio en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:32, 38", "EST-MAN-002", "Activa"),
            ("weathering.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si weathering == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("weathering.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(50)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena grado de meteorización", "models.py:173", "GEN-BD-003", "Activa"),
            ("weathering.DOM.1", "Catálogo oficial W1 a W5 (UWF a CWF)", "Grilla UI (Capa C / Implícita)", "Al desplegar opciones en celda", "Estructural · Opciones de clasificación geológica", "structuralColumns.tsx:463", "EST-MAN-001", "Activa"),
        ],
        "brechas": [
            "No existe un cruce explícito que verifique consistencia entre el intemperismo de la discontinuidad y el intemperismo de la corrida general registrada en LGG.",
        ],
        "verificar": [
            "Si una estructura puede tener intemperismo menor que el de su corrida contenedora.",
        ]
    },

    # -------------------------------------------------------------------------
    # 3.5 Parámetros Geomecánicos y Litológicos
    # -------------------------------------------------------------------------
    {
        "group": "3.5 Parámetros Geomecánicos y Litológicos",
        "key": "lito1",
        "title": "Litología Principal de la Discontinuidad",
        "bd_col": "dbo.LogueoEstructural.Litologia1ID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Autocompletado reactivo desde LGG / Selector en grilla",
        "rows": [
            ("lito1.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:96", "EST-MAN-001", "Activa"),
            ("lito1.OBL.2", "Nulable en base de datos", "Base de Datos (SQL Server)", "Siempre", "Estructural · Admite nulo en tabla BD", "models.py:161", "GEN-BD-003", "Activa"),
            ("lito1.TIP.1", "Tipo y tamaño en BD: entero FK `Litologia1ID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Litologias", "models.py:161", "GEN-BD-003", "Activa"),
            ("lito1.CRU.1", "Litología de junta coincide con litologías de la corrida LGG", "Revisión Excel (Backend)", "Siempre que existan litologías declaradas", "`ADVERTENCIA` · Notifica discrepancia con corrida", "est_rules.py:312-325", "EST-CRO-001", "Activa"),
            ("lito1.TRN.1", "Autocompletado reactivo de litología al escribir profundidad", "Grilla UI (Capa C / Implícita)", "Al ingresar cota de profundidad en celda", "Silencioso · Autocompletado reactivo en UI", "useStructuralState.ts:108-109", "EST-TRN-001", "Activa"),
        ],
        "brechas": [
            "En frontend la litología se autocompleta con `lito1` de LGG, pero si el usuario la cambia manualmente no hay una regla QAQC reactiva que alerte si no coincide con la corrida.",
        ],
        "verificar": [
            "Reglas para estructuras de contacto litológico (ej. diques o vetas que marcan el límite entre dos unidades).",
        ]
    },
    {
        "group": "3.5 Parámetros Geomecánicos y Litológicos",
        "key": "lito2",
        "title": "Litología Secundaria de la Discontinuidad",
        "bd_col": "dbo.LogueoEstructural.Litologia2ID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Autocompletado reactivo desde LGG / Selector en grilla",
        "rows": [
            ("lito2.OBL.1", "Campo opcional en interfaz web", "Motor QAQC (Frontend)", "Siempre", "Informativo · Opcional para guardado", "mandatoryRules.ts:98", "EST-MAN-001", "Activa"),
            ("lito2.OBL.2", "Nulable en base de datos", "Base de Datos (SQL Server)", "Siempre", "Estructural · Admite nulo en tabla BD", "models.py:162", "GEN-BD-003", "Activa"),
            ("lito2.TIP.1", "Tipo y tamaño en BD: entero FK `Litologia2ID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Litologias", "models.py:162", "GEN-BD-003", "Activa"),
            ("lito2.CRU.1", "Evaluada en cruce multilitológico tradicional", "Revisión Excel (Backend)", "Solo si Formato Tradicional", "decisión en `lito1.CRU.1`", "est_rules.py:322", "EST-CRO-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En frontend se inicializa automáticamente con `-1`.",
        ],
        "verificar": [
            "Casos de uso para `lito2` en contactos geológicos.",
        ]
    },
    {
        "group": "3.5 Parámetros Geomecánicos y Litológicos",
        "key": "lito3",
        "title": "Litología Terciaria de la Discontinuidad",
        "bd_col": "dbo.LogueoEstructural.Litologia3ID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Autocompletado reactivo desde LGG / Selector en grilla",
        "rows": [
            ("lito3.OBL.1", "Campo opcional en interfaz web", "Motor QAQC (Frontend)", "Siempre", "Informativo · Opcional para guardado", "mandatoryRules.ts:99", "EST-MAN-001", "Activa"),
            ("lito3.OBL.2", "Nulable en base de datos", "Base de Datos (SQL Server)", "Siempre", "Estructural · Admite nulo en tabla BD", "models.py:163", "GEN-BD-003", "Activa"),
            ("lito3.TIP.1", "Tipo y tamaño en BD: entero FK `Litologia3ID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Litologias", "models.py:163", "GEN-BD-003", "Activa"),
        ],
        "brechas": [
            "Columna de uso excepcional, rara vez utilizada en logueos estándar.",
        ],
        "verificar": [
            "Relevancia de mantener tres niveles de litología en estructuras.",
        ]
    },
    {
        "group": "3.5 Parámetros Geomecánicos y Litológicos",
        "key": "dureza_pared",
        "title": "Dureza de Pared de la Estructura (ISRM R0-R6)",
        "bd_col": "dbo.LogueoEstructural.DurezaParedEstructura",
        "bd_tipo": "Texto `VARCHAR(100)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Autonormalizado desde LGG / Selector en grilla",
        "rows": [
            ("dureza_pared.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:111", "EST-MAN-001", "Activa"),
            ("dureza_pared.OBL.2", "Validación de dureza obligatoria en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:32, 38", "EST-MAN-002", "Activa"),
            ("dureza_pared.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si dureza == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("dureza_pared.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(100)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena grado de dureza ISRM", "models.py:177", "GEN-BD-003", "Activa"),
            ("dureza_pared.DOM.1", "Catálogo oficial de códigos ISRM válidos (R0 a R6)", "Revisión Excel (Backend)", "Siempre (si código no es válido)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:336-337", "EST-CAT-004", "Activa"),
            ("dureza_pared.CRU.1", "Incompatibilidad geológica: dureza de pared supera resistencia de corrida LGG", "Revisión Excel (Backend)", "Siempre que dureza > resistencia matriz", "`ADVERTENCIA` · Registra incompatibilidad geológica", "est_rules.py:342-344", "EST-CRO-002", "**Solo Backend (falta regla QAQC en Frontend)**"),
            ("dureza_pared.TRN.1", "Autonormalización reactiva desde resistencia LGG al hacer match", "Grilla UI (Capa C / Implícita)", "Al ingresar o editar cota de profundidad", "Silencioso · Autocompletado reactivo en UI", "useStructuralState.ts:112", "EST-TRN-001", "Activa"),
        ],
        "brechas": [
            "La regla `R214` (dureza de pared > resistencia de corrida) opera solo en backend. Un usuario puede asignar R5 en estructura dentro de una roca R2 en la web sin bloqueo previo.",
            "Código backend `R214` compartido con validación de espesor negativo (`GeometryAndAnglesRule:139`).",
        ],
        "verificar": [
            "Casos geológicos donde las paredes de una veta silicificada tienen mayor dureza que la roca huésped (ej. veta de cuarzo R5 en lutita R2).",
        ]
    },

    # -------------------------------------------------------------------------
    # 3.6 Metadatos y Control Operacional
    # -------------------------------------------------------------------------
    {
        "group": "3.6 Metadatos y Control Operacional",
        "key": "agua",
        "title": "Presencia de Agua en la Estructura",
        "bd_col": "dbo.LogueoEstructural.PresenciaAgua",
        "bd_tipo": "Texto `VARCHAR(50)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Selector de catálogo en grilla / Excel",
        "rows": [
            ("agua.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío o -1", "mandatoryRules.ts:112", "EST-MAN-001", "Activa"),
            ("agua.OBL.2", "Validación de agua obligatoria en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:32, 38", "EST-MAN-002", "Activa"),
            ("agua.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si agua == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("agua.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(50)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena estado de presencia de agua", "models.py:178", "GEN-BD-003", "Activa"),
            ("agua.DOM.1", "Catálogo oficial en UI (Seco, Húmedo, Goteo, Flujo)", "Grilla UI (Capa C / Implícita)", "Al desplegar opciones en celda", "Estructural · Opciones de clasificación hidrogeológica", "structuralColumns.tsx:616", "EST-MAN-001", "Activa"),
        ],
        "brechas": [
            "No se verifica consistencia entre el estado de agua en la estructura y el campo `agua_obs` de la corrida en LGG.",
        ],
        "verificar": [
            "Si la estructura puede reportar flujo continuo cuando la corrida general está registrada como seca.",
        ]
    },
    {
        "group": "3.6 Metadatos y Control Operacional",
        "key": "geotecnico",
        "title": "Geotécnico Responsable del Registro",
        "bd_col": "dbo.LogueoEstructural.GeotecnicoID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Heredado de cabecera / Selector en grilla",
        "rows": [
            ("geotecnico.OBL.1", "Campo obligatorio para guardar discontinuidad", "Motor QAQC (Frontend)", "Siempre (en toda fila no vacante)", "`CRITICA` · Bloquea guardado si está vacío", "mandatoryRules.ts:113", "EST-MAN-001", "Activa"),
            ("geotecnico.OBL.2", "Validación de geotécnico obligatorio en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:32, 38", "EST-MAN-002", "Activa"),
            ("geotecnico.OBL.3", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si geotecnico == -1)", "`SIN_INFORMACION` · Registra anomalía", "est_rules.py:62-68", "EST-MAN-003", "Activa"),
            ("geotecnico.TIP.1", "Tipo y tamaño en BD: entero FK `GeotecnicoID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Geotecnicos", "models.py:179", "GEN-BD-003", "Activa"),
        ],
        "brechas": [
            "En UI el geotécnico es un campo de texto / selector que se propaga automáticamente, pero en backend se exige en toda fila.",
        ],
        "verificar": [
            "Mapeo del nombre del geotécnico al ID correspondiente al sincronizar con SQL Server.",
        ]
    },
    {
        "group": "3.6 Metadatos y Control Operacional",
        "key": "comentario",
        "title": "Observaciones y Comentarios de la Estructura",
        "bd_col": "dbo.LogueoEstructural.IntervaloComentario",
        "bd_tipo": "Texto `VARCHAR(MAX)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Texto libre ingresado a mano",
        "rows": [
            ("comentario.OBL.1", "Campo opcional en interfaz web", "Motor QAQC (Frontend)", "Siempre", "Informativo · Opcional para guardado", "mandatoryRules.ts:114", "EST-MAN-001", "Activa"),
            ("comentario.OBL.2", "Nulable en base de datos", "Base de Datos (SQL Server)", "Siempre", "Estructural · Admite nulo en tabla BD", "models.py:180", "GEN-BD-003", "Activa"),
            ("comentario.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena texto libre descriptivo", "models.py:180", "GEN-BD-003", "Activa"),
        ],
        "brechas": [
            "No se sanitizan caracteres especiales ni comillas que pudieran interferir con exportaciones CSV o scripts SQL.",
        ],
        "verificar": [
            "Límite máximo de caracteres en base de datos para `IntervaloComentario`.",
        ]
    },
    {
        "group": "3.6 Metadatos y Control Operacional",
        "key": "campana",
        "title": "Campaña de Perforación Asociada",
        "bd_col": "dbo.LogueoEstructural.CampañaID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "No (`NOT NULL`)",
        "origen": "Metadato de contexto / Excel",
        "rows": [
            ("campana.OBL.1", "NOT NULL en base de datos", "Base de Datos (SQL Server)", "Siempre", "A BD · rechaza inserción (rollback)", "models.py:181", "GEN-BD-003", "Activa"),
            ("campana.OBL.2", "Campo obligatorio en backend", "Revisión Excel (Backend)", "Siempre (en toda fila con datos)", "`VACIO` · Registra anomalía en auditoría", "est_rules.py:32, 38", "EST-MAN-002", "Activa"),
            ("campana.TIP.1", "Tipo y tamaño en BD: entero FK `CampañaID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Campañas", "models.py:181", "GEN-BD-003", "Activa"),
            ("campana.LIM.1", "No negatividad del año de campaña en backend", "Revisión Excel (Backend)", "Siempre (si campana < 0)", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:141-143", "EST-RNG-007", "Activa"),
        ],
        "brechas": [
            "En la interfaz web la campaña no se ingresa fila por fila, sino que se hereda de la cabecera general del taladro.",
        ],
        "verificar": [
            "Asignación de `CampañaID` al insertar estructuras desde la UI.",
        ]
    },
    {
        "group": "3.6 Metadatos y Control Operacional",
        "key": "corrida_avance",
        "title": "Longitud de Avance de Corrida en Estructural (m)",
        "bd_col": "N/A (Metadato de control en Excel 2026)",
        "bd_tipo": "Decimal (Formato 2026)",
        "bd_null": "N/A",
        "origen": "Columna auxiliar en plantillas Excel 2026",
        "rows": [
            ("corrida_avance.LIM.1", "Longitud de corrida perforada debe ser positiva (> 0m)", "Revisión Excel (Backend)", "Solo si Formato 2026 y columna informada", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:293-294", "EST-AVN-001", "Dormida (solo Formato 2026)"),
            ("corrida_avance.LIM.2", "Longitud de corrida perforada excede límite crítico de 1.6m", "Revisión Excel (Backend)", "Solo si Formato 2026 y columna informada", "`ALERTA` · Registra anomalía en auditoría", "est_rules.py:295-296", "EST-AVN-002", "Dormida (solo Formato 2026)"),
            ("corrida_avance.CRU.1", "Discrepancia en longitud de avance: Estructural vs LGG", "Revisión Excel (Backend)", "Solo si Formato 2026 y columna informada", "`ALERTA` · Registra discrepancia con LGG", "est_rules.py:297-300", "EST-AVN-003", "Dormida (solo Formato 2026)"),
        ],
        "brechas": [
            "Reglas específicas de plantillas Excel 2026 para auditar que el avance declarado en estructural coincida con el avance de LGG (`R220`). No existen en UI.",
        ],
        "verificar": [
            "Si la columna `corrida_avance` se mantiene en el diseño final del Excel 2026.",
        ]
    },
    {
        "group": "3.6 Metadatos y Control Operacional",
        "key": "taladro",
        "title": "Identificador de Sondaje / Taladro",
        "bd_col": "dbo.LogueoEstructural.SondajeID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "No (`NOT NULL`)",
        "origen": "Contexto general de sesión / Cabecera",
        "rows": [
            ("taladro.OBL.1", "NOT NULL en base de datos", "Base de Datos (SQL Server)", "Siempre", "A BD · rechaza inserción (rollback)", "models.py:157", "GEN-BD-003", "Activa"),
            ("taladro.TIP.1", "Tipo y tamaño en BD: entero FK `SondajeID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Sondajes", "models.py:157", "GEN-BD-003", "Activa"),
            ("taladro.CRU.1", "Clave de partición para control de duplicados de estructuras", "Revisión Excel (Backend)", "Evaluada en duplicidad de estructuras", "decisión en `profundidad.UNI.1`", "est_rules.py:113", "EST-DUP-001", "Referencia cruzada (decisión centralizada)"),
            ("taladro.CRU.2", "Clave de vinculación para contención espacial en corridas de LGG", "Revisión Excel (Backend)", "Evaluada en contención espacial", "decisión en `profundidad.CRU.1`", "est_rules.py:204", "EST-CNT-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En la grilla UI el taladro se muestra como columna fija informativa.",
        ],
        "verificar": [
            "Mapeo del nombre del taladro al `SondajeID` al persistir registros.",
        ]
    },
]

