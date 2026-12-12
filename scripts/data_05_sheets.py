# -*- coding: utf-8 -*-
"""
data_05_sheets.py
Contiene la estructura de 35 hojas de columna para el Módulo 05: Ensayos PLT.
"""

SHEETS = [
    # =========================================================================
    # GRUPO 5.1: IDENTIFICACIÓN Y METADATOS DE CAMPAÑA
    # =========================================================================
    {
        "group": "5.1 Identificación y Metadatos de Campaña",
        "key": "campana",
        "title": "Año de Campaña Geotécnica",
        "bd_col": "CampañaID",
        "bd_tipo": "INT",
        "bd_null": "NO",
        "origen": "Excel / Collar",
        "rows": [
            ("campana.OBL.1", "Campo Campaña obligatorio en planilla PLT", "Revisión Excel (Backend)", "Siempre (en todo ensayo)", "`VACIO` · Registra anomalía en auditoría", "validator_plt_regulares.py:501-502", "PLT-MAN-001", "Activa"),
            ("campana.RNG.1", "Año de campaña válido en rango geológico [2000, 2035]", "Revisión Excel (Backend)", "Siempre que Campaña esté presente", "`ALERTA` · Registra anomalía en auditoría", "validator_plt_regulares.py:503-504", "PLT-DAT-003", "Activa"),
            ("campana.CON.1", "Concordancia temporal entre Campaña y Fecha de ensayo", "Revisión Excel (Backend)", "Si Campaña y Fecha parseable están presentes", "`ADVERTENCIA` · Registra anomalía si desfase > 12 meses", "validator_plt_regulares.py:514-524", "PLT-DAT-004", "Activa"),
        ],
        "brechas": [
            "En el frontend React la campaña se hereda del collar de solo lectura (`pltColumns.tsx:85`), mientras que en Excel se audita explícitamente en cada fila."
        ],
        "verificar": [
            "Confirmar si la tolerancia de 12 meses hacia el año siguiente debe mantenerse o ajustarse a 6 meses."
        ]
    },
    {
        "group": "5.1 Identificación y Metadatos de Campaña",
        "key": "fecha",
        "title": "Fecha de Realización del Ensayo",
        "bd_col": "FechaEnsayo",
        "bd_tipo": "DATE",
        "bd_null": "SÍ",
        "origen": "Digitación manual",
        "rows": [
            ("fecha.OBL.1", "Campo Fecha obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:507-508 / mandatoryRules.ts:117, 420-435", "PLT-MAN-001", "Activa"),
            ("fecha.FMT.1", "Formato de fecha válido y parseable (YYYY-MM-DD / DD/MM/YYYY)", "Revisión Excel (Backend)", "Si fecha no está vacía", "`ALERTA` · Registra formato inválido", "validator_plt_regulares.py:509-510", "PLT-DAT-001", "Activa"),
            ("fecha.LIM.1", "Fecha de ensayo no puede ser posterior a la fecha actual", "Revisión Excel (Backend)", "Si fecha es parseable", "`ALERTA` · Fecha futura prohibida", "validator_plt_regulares.py:512-513", "PLT-DAT-002", "Activa"),
            ("fecha.CON.1", "Concordancia con año de campaña (tolerancia 12 meses)", "Revisión Excel (Backend)", "Si año de fecha difiere de campaña", "`ADVERTENCIA` · Desfase temporal", "validator_plt_regulares.py:514-524", "PLT-DAT-004", "Activa"),
        ],
        "brechas": [
            "El frontend cuenta con selector nativo `<input type='date'>` (`pltColumns.tsx:113`), lo que restringe el formato pero no valida fecha futura en tiempo real antes de guardar."
        ],
        "verificar": [
            "Verificar si se debe bloquear en UI la selección de fechas futuras con `max={today}`."
        ]
    },
    {
        "group": "5.1 Identificación y Metadatos de Campaña",
        "key": "taladro",
        "title": "Código Identificador del Sondaje",
        "bd_col": "SondajeID",
        "bd_tipo": "INT",
        "bd_null": "SÍ",
        "origen": "Contexto / Excel",
        "rows": [
            ("taladro.OBL.1", "Campo Taladro obligatorio", "Revisión Excel (Backend)", "Siempre", "`VACIO` · Registra anomalía", "validator_plt_regulares.py:491-492", "PLT-MAN-001", "Activa"),
            ("taladro.CRU.1", "Taladro debe existir en la base de datos de logueo (LGG)", "Auditoría Geomecánica (Backend)", "En modo auditoría cruzada", "`ALERTA` · Taladro no encontrado en LGG", "validator_plt_regulares.py:758-761", "PLT-LGG-001", "Activa"),
        ],
        "brechas": [
            "En la interfaz React el taladro es fijo según el sondaje seleccionado (`collar.name`), por lo que no es editable en la grilla."
        ],
        "verificar": [
            "Comprobar si en importación masiva de Excel se procesan archivos multi-taladro."
        ]
    },
    {
        "group": "5.1 Identificación y Metadatos de Campaña",
        "key": "nro_muestra",
        "title": "Identificador Único de la Muestra PLT",
        "bd_col": "CodigoMuestra / NroMuestra",
        "bd_tipo": "VARCHAR(20)",
        "bd_null": "NO",
        "origen": "Digitación manual / Autogenerado",
        "rows": [
            ("nro_muestra.OBL.1", "Campo Nro Muestra obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:493-494 / mandatoryRules.ts:118, 420-435", "PLT-MAN-001", "Activa"),
            ("nro_muestra.DUP.1", "Detección de muestra duplicada dentro del mismo taladro", "Revisión Excel (Backend)", "Dataset completo", "`ALERTA` · Muestra duplicada", "validator_plt_regulares.py:376-385", "PLT-DUP-001", "Activa"),
        ],
        "brechas": [
            "El frontend genera correlativos tipo `M01`, `M02` (`usePltState.ts:180`), pero no tiene regla QAQC reactiva para advertir duplicados si el usuario los edita manualmente."
        ],
        "verificar": [
            "Evaluar incorporación de validación de unicidad de muestra en cliente antes del envío."
        ]
    },
    {
        "group": "5.1 Identificación y Metadatos de Campaña",
        "key": "nro_caja",
        "title": "Número o Rango de Caja Portatestigo",
        "bd_col": "NroCaja",
        "bd_tipo": "VARCHAR(10)",
        "bd_null": "SÍ",
        "origen": "Digitación manual",
        "rows": [
            ("nro_caja.OBL.1", "Campo Nro Caja obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:496-497 / mandatoryRules.ts:119, 420-435", "PLT-MAN-001", "Activa"),
            ("nro_caja.FMT.1", "Formato de caja válido: entero positivo o rango (ej. 34-35)", "Revisión Excel (Backend)", "Si caja no está vacía", "`ALERTA` · Formato de caja inválido", "validator_plt_regulares.py:498-500", "PLT-CAJ-001", "Activa"),
        ],
        "brechas": [
            "En UI la columna tiene tipo `number` (`pltColumns.tsx:169`), lo que dificulta la entrada de rangos como `34-35` en interfaz gráfica."
        ],
        "verificar": [
            "Confirmar si en frontend debe cambiarse de tipo `number` a `text` para permitir rangos válidos."
        ]
    },
    {
        "group": "5.1 Identificación y Metadatos de Campaña",
        "key": "ejecutadoPor",
        "title": "Geotécnico o Técnico Responsable del Ensayo",
        "bd_col": "EjecutadoPor",
        "bd_tipo": "VARCHAR(15)",
        "bd_null": "SÍ",
        "origen": "Digitación manual",
        "rows": [
            ("ejecutadoPor.OBL.1", "Campo Ejecutado por obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:677-679 / mandatoryRules.ts:147, 420-435", "PLT-MAN-001", "Activa"),
        ],
        "brechas": [
            "No existe catálogo cerrado de técnicos o validación contra tabla de geólogos en backend ni frontend."
        ],
        "verificar": [
            "Consultar si se debe vincular con la tabla `dbo.Geotecnicos`."
        ]
    },

    # =========================================================================
    # GRUPO 5.2: CORRIDAS E INTERVALOS MÉTRICOS
    # =========================================================================
    {
        "group": "5.2 Corridas e Intervalos Métricos",
        "key": "corrida_desde",
        "title": "Profundidad Inicial de Corrida Perforada",
        "bd_col": "CorridaDesde_m",
        "bd_tipo": "NUMERIC(8, 3)",
        "bd_null": "SÍ",
        "origen": "Excel / Autocompletado LGG",
        "rows": [
            ("corrida_desde.OBL.1", "Campo Corrida Desde obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:531-532 / mandatoryRules.ts:120, 420-435", "PLT-MAN-001", "Activa"),
            ("corrida_desde.LIM.1", "Corrida Desde no puede ser negativa (`corrida_desde >= 0`)", "Revisión Excel (Backend)", "Si corrida_desde no está vacía", "`ALERTA` · Valor negativo prohibido", "validator_plt_regulares.py:533-535", "PLT-GEO-002", "Activa"),
            ("corrida_desde.CRU.1", "Corrida Desde debe coincidir con inicio de corrida en LGG", "Auditoría Geomecánica (Backend)", "En modo auditoría cruzada con LGG", "`ALERTA` · Corrida no existe en LGG", "validator_plt_regulares.py:776-778", "PLT-LGG-001", "Activa"),
        ],
        "brechas": [
            "El frontend autocompleta `corrida_desde` a partir del `from_m` si encuentra match en corridas cargadas (`usePltState.ts:94-96`)."
        ],
        "verificar": [
            "Verificar comportamiento cuando la muestra cae exactamente en el límite entre dos corridas."
        ]
    },
    {
        "group": "5.2 Corridas e Intervalos Métricos",
        "key": "corrida_hasta",
        "title": "Profundidad Final de Corrida Perforada",
        "bd_col": "CorridaHasta_m",
        "bd_tipo": "NUMERIC(8, 3)",
        "bd_null": "SÍ",
        "origen": "Excel / Autocompletado LGG",
        "rows": [
            ("corrida_hasta.OBL.1", "Campo Corrida Hasta obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:536-537 / mandatoryRules.ts:121, 420-435", "PLT-MAN-001", "Activa"),
            ("corrida_hasta.LIM.1", "Corrida Hasta debe ser estrictamente mayor a Corrida Desde", "Revisión Excel (Backend)", "Si ambas cotas están presentes", "`ALERTA` · Corrida Hasta <= Corrida Desde", "validator_plt_regulares.py:538-540", "PLT-GEO-002", "Activa"),
            ("corrida_hasta.CRU.1", "Cota final de corrida debe coincidir con corrida de LGG", "Auditoría Geomecánica (Backend)", "Cruce con LGG activo", "`ADVERTENCIA` · Discrepancia cota final vs LGG (>0.05m)", "validator_plt_regulares.py:785-789", "PLT-LGG-003", "Activa"),
        ],
        "brechas": [
            "Backend tolera 5 cm de discrepancia con LGG antes de emitir advertencia."
        ],
        "verificar": [
            "Confirmar si la tolerancia de 0.05m es la norma operativa oficial."
        ]
    },
    {
        "group": "5.2 Corridas e Intervalos Métricos",
        "key": "long_de_corrida_m",
        "title": "Longitud Calculada de Corrida Perforada",
        "bd_col": "LongCorrida_m",
        "bd_tipo": "NUMERIC(8, 3)",
        "bd_null": "SÍ",
        "origen": "Fórmula (Corrida Hasta - Corrida Desde)",
        "rows": [
            ("long_de_corrida_m.CAL.1", "Consistencia matemática: `Long. Corrida == Corrida Hasta - Corrida Desde`", "Revisión Excel (Backend)", "Si cotas de corrida están presentes", "`ALERTA` · Discrepancia de longitud (>0.02m)", "validator_plt_regulares.py:566-573", "PLT-GEO-003", "Activa"),
            ("long_de_corrida_m.TRN.1", "Autocálculo reactivo en interfaz cliente de solo lectura", "Motor Reactivo (Frontend)", "Al modificar c_desde o c_hasta", "Informativo · Actualiza celda automáticamente", "usePltState.ts:115", "PLT-GEO-003", "Activa"),
        ],
        "brechas": [
            "Tolerancia de 2 cm en backend para mitigar errores de redondeo de punto flotante de Excel."
        ],
        "verificar": [
            "Validar si la celda debe ser siempre de solo lectura en el Excel exportado."
        ]
    },
    {
        "group": "5.2 Corridas e Intervalos Métricos",
        "key": "from_m",
        "title": "Profundidad Inicial de la Muestra PLT",
        "bd_col": "From_m",
        "bd_tipo": "NUMERIC(8, 3)",
        "bd_null": "SÍ",
        "origen": "Digitación manual",
        "rows": [
            ("from_m.OBL.1", "Campo From obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:541-542 / mandatoryRules.ts:122, 420-435", "PLT-MAN-001", "Activa"),
            ("from_m.LIM.1", "Profundidad From no puede ser negativa (`From >= 0`)", "Revisión Excel / Frontend QAQC", "Siempre", "`ALERTA` · From negativo inválido", "validator_plt_regulares.py:543-545 / qaQcRules.ts:594-607", "PLT-GEO-001", "Activa"),
            ("from_m.DUP.1", "Mismo tramo físico ensayado más de una vez en el taladro", "Revisión Excel (Backend)", "Dataset completo", "`ALERTA` · Tramo duplicado", "validator_plt_regulares.py:388-397", "PLT-DUP-002", "Activa"),
            ("from_m.TOP.1", "Detección de tramos de muestras solapados o cruzados", "Revisión Excel (Backend)", "Dataset completo (tolerancia 5mm)", "`ALERTA` · Tramos cruzados", "validator_plt_regulares.py:404-416", "PLT-TOP-001", "Activa"),
            ("from_m.CNT.1", "Contención geométrica de muestra dentro de la corrida PLT", "Revisión Excel (Backend)", "Si cotas de muestra y corrida presentes", "`ALERTA` · Muestra excede corrida PLT", "validator_plt_regulares.py:552-557", "PLT-CNT-001", "Activa"),
            ("from_m.CRU.1", "Contención geométrica de muestra dentro de corrida LGG", "Auditoría Geomecánica / QAQC", "Cruce con LGG activo", "`ALERTA` / `CRITICA` · Muestra fuera de corrida LGG", "validator_plt_regulares.py:767-775 / qaQcRules.ts:668-686", "PLT-LGG-002", "Activa"),
        ],
        "brechas": [
            "Tanto el backend como el QAQC del frontend auditan la contención en corrida, asegurando que ninguna muestra quede en el aire."
        ],
        "verificar": [
            "Confirmar si la tolerancia de 5mm en cruce de tramos es adecuada para irregularidades de corte de testigo."
        ]
    },
    {
        "group": "5.2 Corridas e Intervalos Métricos",
        "key": "to_m",
        "title": "Profundidad Final de la Muestra PLT",
        "bd_col": "To_m",
        "bd_tipo": "NUMERIC(8, 3)",
        "bd_null": "SÍ",
        "origen": "Digitación manual",
        "rows": [
            ("to_m.OBL.1", "Campo To obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:546-547 / mandatoryRules.ts:123, 420-435", "PLT-MAN-001", "Activa"),
            ("to_m.LIM.1", "Profundidad To debe ser estrictamente mayor a From", "Revisión Excel / Frontend QAQC", "Siempre", "`ALERTA` / `CRITICA` · To <= From", "validator_plt_regulares.py:548-550 / qaQcRules.ts:594-607", "PLT-GEO-001", "Activa"),
            ("to_m.CNT.1", "Cota To contenida dentro del límite superior de la corrida PLT", "Revisión Excel (Backend)", "Si cotas presentes", "`ALERTA` · Muestra excede corrida PLT", "validator_plt_regulares.py:552-557", "PLT-CNT-001", "Activa"),
            ("to_m.CRU.1", "Cota To contenida dentro de corrida en LGG", "Auditoría Geomecánica (Backend)", "Cruce con LGG activo", "`ALERTA` · Muestra fuera de corrida LGG", "validator_plt_regulares.py:767-775", "PLT-LGG-002", "Activa"),
        ],
        "brechas": [
            "Regla estricta: `To > From` tanto en backend como frontend."
        ],
        "verificar": [
            "Verificar si se permite que `To - From` sea menor a 5 cm en casos de testigos rotos."
        ]
    },
    {
        "group": "5.2 Corridas e Intervalos Métricos",
        "key": "long_de_muestra_mm",
        "title": "Longitud Físico-Métrica de Muestra en Milímetros",
        "bd_col": "LongMuestra_mm",
        "bd_tipo": "NUMERIC(8, 2)",
        "bd_null": "SÍ",
        "origen": "Fórmula `(To - From) * 1000` / Medida",
        "rows": [
            ("long_de_muestra_mm.OBL.1", "Campo Longitud de Muestra obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:594-596 / mandatoryRules.ts:125, 420-435", "PLT-MAN-001", "Activa"),
            ("long_de_muestra_mm.LIM.1", "Longitud de muestra estrictamente positiva (`L > 0`)", "Revisión Excel (Backend)", "Siempre", "`ALERTA` · Longitud <= 0 prohibida", "validator_plt_regulares.py:597-599", "PLT-DIM-002", "Activa"),
            ("long_de_muestra_mm.TRN.1", "Autocálculo reactivo en UI a partir de cotas `(To - From) * 1000`", "Motor Reactivo (Frontend)", "Al escribir From o To", "Informativo · Autocalcula mm", "usePltState.ts:114", "PLT-DIM-002", "Activa"),
            ("long_de_muestra_mm.ESB.1", "Criterio de esbeltez estándar ISRM: `L >= 0.5 * D`", "Revisión Excel (Backend)", "Si L y D presentes", "`ALERTA` · Testigo no cumple esbeltez", "validator_plt_regulares.py:618-621", "PLT-DIM-003", "Activa"),
            ("long_de_muestra_mm.MIN.1", "Restricción crítica en frontend: Testigo menor a un diámetro (`L < D`)", "Motor QAQC (Frontend)", "Si L y D presentes", "`ADVERTENCIA` · Testigo menor a un diámetro", "qaQcRules.ts:730-743", "PLT-DIM-004", "Activa"),
        ],
        "brechas": [
            "Discrepancia de criterio: Backend exige `L >= 0.5 * D` (norma ISRM estándar diametral), mientras que el QAQC frontend advierte si `L < D` (norma estricta de laboratorio)."
        ],
        "verificar": [
            "Definir si se unifica el criterio en `L >= 0.5 * D` o se mantiene la advertencia estricta en `L < D`."
        ]
    },
    {
        "group": "5.2 Corridas e Intervalos Métricos",
        "key": "verif_corrida",
        "title": "Verificación de Contención en Corrida",
        "bd_col": "MuestraValidaAncho",
        "bd_tipo": "BIT / VARCHAR(10)",
        "bd_null": "SÍ",
        "origen": "Fórmula lógica OK / ERROR",
        "rows": [
            ("verif_corrida.CAL.1", "Concordancia entre texto reportado y contención física real", "Revisión Excel (Backend)", "Si cotas presentes", "`ALERTA` · Texto incongruente con geometría", "validator_plt_regulares.py:558-565", "PLT-VER-001", "Activa"),
            ("verif_corrida.TRN.1", "Autocálculo reactivo de estado OK / Error en grilla UI", "Motor Reactivo (Frontend)", "Reactivo en celda", "Informativo · Muestra ícono Check/X", "usePltState.ts:118 / pltColumns.tsx:206-220", "PLT-VER-001", "Activa"),
        ],
        "brechas": [
            "En Excel es columna de texto (`OK` / `ERROR`), mientras que en UI es un tooltip con ícono dinámico verde/rojo."
        ],
        "verificar": [
            "Confirmar persistencia en BD como booleano."
        ]
    },
    {
        "group": "5.2 Corridas e Intervalos Métricos",
        "key": "verif_de_longitud",
        "title": "Verificación de Longitud y Esbeltez del Testigo",
        "bd_col": "MuestraValidaLong",
        "bd_tipo": "BIT / VARCHAR(10)",
        "bd_null": "SÍ",
        "origen": "Fórmula lógica OK / CORTO",
        "rows": [
            ("verif_de_longitud.CAL.1", "Concordancia con criterio de esbeltez ISRM (`L >= 0.5 * D`)", "Revisión Excel (Backend)", "Si L y D presentes", "`ALERTA` · Estado incongruente con fórmula ISRM", "validator_plt_regulares.py:618-627", "PLT-DIM-003", "Activa"),
            ("verif_de_longitud.TRN.1", "Autocálculo reactivo en UI (`L > D` -> OK, else Error)", "Motor Reactivo (Frontend)", "Reactivo en celda", "Informativo · Ícono Check/X en grilla", "usePltState.ts:143 / pltColumns.tsx:419-433", "PLT-DIM-004", "Activa"),
        ],
        "brechas": [
            "Discrepancia entre fórmula backend (`0.5*D`) y UI frontend (`1.0*D`). Documentada en ficha."
        ],
        "verificar": [
            "Decidir si la verificación UI debe sincronizarse con `0.5*D` de la norma ISRM."
        ]
    },

    # =========================================================================
    # GRUPO 5.3: COORDENADAS ESPACIALES DEL ENSAYO
    # =========================================================================
    {
        "group": "5.3 Coordenadas Espaciales del Ensayo",
        "key": "este_m",
        "title": "Coordenada UTM Este del Ensayo",
        "bd_col": "CoordenadaEste",
        "bd_tipo": "NUMERIC(10, 4)",
        "bd_null": "SÍ",
        "origen": "Excel / Collar",
        "rows": [
            ("este_m.OBL.1", "Coordenada Este obligatoria", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:575-577 / mandatoryRules.ts:126, 420-435", "PLT-MAN-001", "Activa"),
            ("este_m.RNG.1", "Coordenada Este estrictamente positiva (`Este > 0`)", "Revisión Excel (Backend)", "Si este está presente", "`ALERTA` · Este <= 0 prohibido", "validator_plt_regulares.py:578-580", "PLT-COO-001", "Activa"),
            ("este_m.PROX.1", "Proximidad espacial respecto al collar del taladro (<= 500m)", "Motor QAQC (Frontend)", "Si collar_este disponible", "`ADVERTENCIA` · Ensayo alejado > 500m del collar", "qaQcRules.ts:757-770", "PLT-COO-002", "Activa"),
        ],
        "brechas": [
            "Frontend inicializa con el collar este (`usePltState.ts:186`)."
        ],
        "verificar": [
            "Comprobar si en taladros desviados profundos el Este puede alejarse más de 500m."
        ]
    },
    {
        "group": "5.3 Coordenadas Espaciales del Ensayo",
        "key": "norte_m",
        "title": "Coordenada UTM Norte del Ensayo",
        "bd_col": "CoordenadaNorte",
        "bd_tipo": "NUMERIC(11, 4)",
        "bd_null": "SÍ",
        "origen": "Excel / Collar",
        "rows": [
            ("norte_m.OBL.1", "Coordenada Norte obligatoria", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:581-583 / mandatoryRules.ts:127, 420-435", "PLT-MAN-001", "Activa"),
            ("norte_m.RNG.1", "Coordenada Norte estrictamente positiva (`Norte > 0`)", "Revisión Excel (Backend)", "Si norte está presente", "`ALERTA` · Norte <= 0 prohibido", "validator_plt_regulares.py:584-586", "PLT-COO-001", "Activa"),
            ("norte_m.PROX.1", "Proximidad espacial respecto al collar del taladro (<= 500m)", "Motor QAQC (Frontend)", "Si collar_norte disponible", "`ADVERTENCIA` · Ensayo alejado > 500m del collar", "qaQcRules.ts:772-785", "PLT-COO-002", "Activa"),
        ],
        "brechas": [
            "Mismo comportamiento de proximidad que en coordenada Este."
        ],
        "verificar": [
            "Verificar umbral de 500m en taladros sub-horizontales."
        ]
    },
    {
        "group": "5.3 Coordenadas Espaciales del Ensayo",
        "key": "elevacion_msnm",
        "title": "Elevación Topográfica Z (msnm)",
        "bd_col": "Elevacion",
        "bd_tipo": "NUMERIC(8, 2)",
        "bd_null": "SÍ",
        "origen": "Excel / Collar",
        "rows": [
            ("elevacion_msnm.OBL.1", "Elevación Z obligatoria", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:587-589 / mandatoryRules.ts:128, 420-435", "PLT-MAN-001", "Activa"),
            ("elevacion_msnm.RNG.1", "Elevación Z estrictamente positiva (`Elevacion > 0`)", "Revisión Excel (Backend)", "Si elevación presente", "`ALERTA` · Cota Z <= 0 prohibida", "validator_plt_regulares.py:590-592", "PLT-COO-001", "Activa"),
            ("elevacion_msnm.PROX.1", "Diferencia de cota con respecto al collar (<= 2500m)", "Motor QAQC (Frontend)", "Si collar_cota disponible", "`ADVERTENCIA` · Desfase altimétrico > 2500m", "qaQcRules.ts:787-800", "PLT-COO-002", "Activa"),
        ],
        "brechas": [
            "El collar_cota se inicializa por defecto en UI (`usePltState.ts:188`)."
        ],
        "verificar": [
            "Comprobar rango altimétrico de la operación (ej. 3500 - 4600 msnm)."
        ]
    },

    # =========================================================================
    # GRUPO 5.4: ESPECIFICACIONES FÍSICAS Y BROCA
    # =========================================================================
    {
        "group": "5.4 Especificaciones Físicas y Broca",
        "key": "tipo_de_ensayo",
        "title": "Modalidad de Ensayo de Carga Puntual",
        "bd_col": "TipoEnsayoPLT_ID",
        "bd_tipo": "INT FK",
        "bd_null": "SÍ",
        "origen": "Selector de catálogo",
        "rows": [
            ("tipo_de_ensayo.OBL.1", "Tipo de Ensayo obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:600-602 / mandatoryRules.ts:129, 420-435", "PLT-MAN-001", "Activa"),
            ("tipo_de_ensayo.CAT.1", "Pertenencia a catálogo oficial: D (Diametral), A (Axial), B (Bloques)", "Revisión Excel / Frontend UI", "Siempre", "`ALERTA` · Tipo no admitido", "validator_plt_regulares.py:603-605 / pltColumns.tsx:265-272", "PLT-CAT-001", "Activa"),
        ],
        "brechas": [
            "En frontend se ofrece opción 'I' (irregular), pero en backend se audita D, A, B."
        ],
        "verificar": [
            "Confirmar si los ensayos irregulares ('I') aplican a esta planilla o se canalizan por otro flujo."
        ]
    },
    {
        "group": "5.4 Especificaciones Físicas y Broca",
        "key": "diametro_taladro_nominacion",
        "title": "Nominación de Diámetro de Perforación",
        "bd_col": "DiametroID",
        "bd_tipo": "INT FK",
        "bd_null": "SÍ",
        "origen": "Selector de catálogo",
        "rows": [
            ("diametro_taladro_nominacion.OBL.1", "Diámetro de taladro obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:606-608 / mandatoryRules.ts:130, 420-435", "PLT-MAN-001", "Activa"),
            ("diametro_taladro_nominacion.CAT.1", "Pertenencia al catálogo oficial (HQ, HQ3, NQ, PQ, BQ)", "Revisión Excel / Frontend UI", "Siempre", "`ALERTA` · Nominación no admitida", "validator_plt_regulares.py:609-611 / pltColumns.tsx:274-281", "PLT-CAT-002", "Activa"),
            ("diametro_taladro_nominacion.TRN.1", "Sincronización automática bidireccional con `d_mm`", "Motor Reactivo (Frontend)", "Al seleccionar broca", "Informativo · Autocompleta diámetro nominal en mm", "usePltState.ts:74-81", "PLT-CAT-002", "Activa"),
        ],
        "brechas": [
            "HQ asigna 61.1 mm, NQ 47.6 mm, PQ 85.0 mm, BQ 36.5 mm automáticamente."
        ],
        "verificar": [
            "Validar si brocas métricas especiales requieren agregarse al catálogo."
        ]
    },
    {
        "group": "5.4 Especificaciones Físicas y Broca",
        "key": "d_mm",
        "title": "Diámetro Físico del Testigo en Milímetros",
        "bd_col": "Espesor_D_cm",
        "bd_tipo": "NUMERIC(5, 2)",
        "bd_null": "SÍ",
        "origen": "Digitación manual / Nominal",
        "rows": [
            ("d_mm.OBL.1", "Diámetro D (mm) obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:612-614 / mandatoryRules.ts:135, 420-435", "PLT-MAN-001", "Activa"),
            ("d_mm.LIM.1", "Diámetro D estrictamente positivo (`D > 0`)", "Revisión Excel / Frontend UI", "Siempre", "`ALERTA` · D <= 0 prohibido", "validator_plt_regulares.py:615-617 / pltColumns.tsx:405-411", "PLT-DIM-001", "Activa"),
            ("d_mm.TRN.1", "Co-sincronización con código de nominación de broca", "Motor Reactivo (Frontend)", "Al editar D (mm)", "Informativo · Sugiere nominación más cercana", "usePltState.ts:77-81", "PLT-DIM-001", "Activa"),
        ],
        "brechas": [
            "En base de datos la columna física se almacena en centímetros (`Espesor_D_cm`)."
        ],
        "verificar": [
            "Verificar la conversión de unidades (mm / 10) al persistir en base de datos."
        ]
    },

    # =========================================================================
    # GRUPO 5.5: LITOLOGÍA Y FACTOR K
    # =========================================================================
    {
        "group": "5.5 Litología y Factor K",
        "key": "litologia_1",
        "title": "Litología Primaria (Lito 1)",
        "bd_col": "LitologiaID_1",
        "bd_tipo": "INT FK",
        "bd_null": "SÍ",
        "origen": "Selector / LGG",
        "rows": [
            ("litologia_1.OBL.1", "Litología 1 obligatoria", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:633-635 / mandatoryRules.ts:131, 420-435", "PLT-MAN-001", "Activa"),
            ("litologia_1.CAT.1", "Pertenencia al catálogo litológico canónico SSOT (Ferrobamba / Chalcobamba)", "Revisión Excel (Backend)", "Siempre", "`ALERTA` · Litología 1 no pertenece a catálogo", "rules_plt_regulares.py:178-251, 257-404", "PLT-LIT-001", "Activa"),
            ("litologia_1.CRU.1", "Concordancia con litología de corrida en LGG", "Auditoría Geomecánica / QAQC", "Cruce con LGG activo", "`ADVERTENCIA` · Discrepancia Lito 1 vs LGG", "validator_plt_regulares.py:799-804 / qaQcRules.ts:688-706", "PLT-LGG-004", "Activa"),
        ],
        "brechas": [
            "Al escribir el tramo From/To en UI, la litología 1 se sugiere automáticamente desde LGG (`usePltState.ts:100`)."
        ],
        "verificar": [
            "Confirmar precedencia entre Ferrobamba y Chalcobamba al auditar taladros con nomenclaturas mixtas."
        ]
    },
    {
        "group": "5.5 Litología y Factor K",
        "key": "litologia_2",
        "title": "Litología Secundaria (Lito 2)",
        "bd_col": "LitologiaID_2",
        "bd_tipo": "INT FK",
        "bd_null": "SÍ",
        "origen": "Selector / LGG",
        "rows": [
            ("litologia_2.CAS.1", "Validación en cascada geomecánica (Lito 1-2-3)", "Revisión Excel (Backend)", "Si Lito 2 presente", "`ALERTA` · Combinación litológica no reconocida", "rules_plt_regulares.py:417-554", "PLT-LIT-002", "Activa"),
            ("litologia_2.CRU.1", "Concordancia con Lito 2 en corrida de LGG", "Auditoría Geomecánica (Backend)", "Cruce con LGG activo", "`ADVERTENCIA` · Roca L2 distinta a logueo", "validator_plt_regulares.py:806-809", "PLT-LGG-004", "Activa"),
        ],
        "brechas": [
            "Lito 2 no es obligatoria (`mandatoryRules.ts:132`), pero si se omite resuelve con `-` en la cascada."
        ],
        "verificar": [
            "Verificar si la ausencia de Lito 2 debe autocompletar con el código de Lito 1 en intrusivos homogéneos."
        ]
    },
    {
        "group": "5.5 Litología y Factor K",
        "key": "litologia_3",
        "title": "Litología Detallada (Lito 3)",
        "bd_col": "LitologiaID_3",
        "bd_tipo": "INT FK",
        "bd_null": "SÍ",
        "origen": "Selector / LGG",
        "rows": [
            ("litologia_3.CAS.1", "Validación en cascada geomecánica (Lito 1-2-3)", "Revisión Excel (Backend)", "Si Lito 3 presente", "`ALERTA` · Combinación litológica no reconocida", "rules_plt_regulares.py:417-554", "PLT-LIT-002", "Activa"),
            ("litologia_3.CRU.1", "Concordancia con Lito 3 en corrida de LGG", "Auditoría Geomecánica (Backend)", "Cruce con LGG activo", "`ADVERTENCIA` · Detalle L3 distinto a logueo", "validator_plt_regulares.py:810-815", "PLT-LGG-004", "Activa"),
        ],
        "brechas": [
            "La discordancia en L3 se ignora si alguna capa reporta `-`, `NR` o `VARIOS`."
        ],
        "verificar": [
            "Confirmar si las opciones con barra oblicua (`DIO/1`, `MBX/VARIOS`) deben normalizarse siempre a guion bajo."
        ]
    },
    {
        "group": "5.5 Litología y Factor K",
        "key": "tipo_litologico",
        "title": "Grupo Geológico Mayor del Testigo",
        "bd_col": "TipoLitologico",
        "bd_tipo": "VARCHAR(20)",
        "bd_null": "SÍ",
        "origen": "Derivado / Cascada litológica",
        "rows": [
            ("tipo_litologico.CAT.1", "Pertenencia a uno de los 5 grupos oficiales (INTRUSIVOS, SEDIMENTARIOS, METAMORFICAS, BRECHAS, ENDOSKARN)", "Revisión Excel (Backend)", "Siempre", "`ALERTA` · Grupo geológico no reconocido", "validator_plt_regulares.py:636-645", "PLT-LIT-003", "Activa"),
            ("tipo_litologico.CON.1", "Concordancia entre grupo digitado y grupo oficial de la cascada litológica", "Revisión Excel (Backend)", "Si tipo está presente", "`ADVERTENCIA` · Grupo no corresponde a la roca", "validator_plt_regulares.py:649-656", "PLT-LIT-003", "Activa"),
            ("tipo_litologico.TRN.1", "Asignación automática reactiva en UI mediante cascada geomecánica", "Motor Reactivo (Frontend)", "Al modificar L1, L2 o L3", "Informativo · Autocompleta grupo geológico", "usePltState.ts:109, 133", "PLT-LIT-003", "Activa"),
        ],
        "brechas": [
            "Compatibilidad especial: Se admite que Skarns sean clasificados indistintamente como Metamórficas o Intrusivos sin levantar alarma (`validator_plt_regulares.py:636-641`)."
        ],
        "verificar": [
            "Alinear nombres singulares/plurales en la interfaz."
        ]
    },
    {
        "group": "5.5 Litología y Factor K",
        "key": "factor_k",
        "title": "Factor K de Conversión Geomecánica",
        "bd_col": "FactorK_ID / FactorK",
        "bd_tipo": "NUMERIC(5, 2)",
        "bd_null": "NO en catálogo",
        "origen": "Tabla SSOT / Cascada",
        "rows": [
            ("factor_k.RNG.1", "Factor K dentro de rango físico razonable [5.0, 30.0]", "Revisión Excel (Backend)", "Si factor K presente", "`ALERTA` · Factor K fuera de rango geomecánico", "validator_plt_regulares.py:726-727", "PLT-CAL-005", "Activa"),
            ("factor_k.CAS.1", "Concordancia con el Factor K canónico asignado por la cascada litológica SSOT", "Revisión Excel (Backend)", "Si litología está en catálogo (tol. 0.05)", "`ALERTA` · Factor K digitado difiere del valor canónico", "validator_plt_regulares.py:728-732", "PLT-CAL-006", "Activa"),
            ("factor_k.TRN.1", "Autocompletado reactivo de Factor K canónico en tiempo real", "Motor Reactivo (Frontend)", "Al resolver cascada de Lito 1-2-3", "Informativo · Autocompleta K canónico", "usePltState.ts:110, 134", "PLT-CAL-006", "Activa"),
        ],
        "brechas": [
            "En Chalcobamba `MZH/MZH/MZH` resuelve K=11.62, mientras que en Ferrobamba resuelve K=9.31 (`test_multi_project_plt.py:72-74`)."
        ],
        "verificar": [
            "Confirmar que la detección de proyecto se realice siempre con éxito antes de auditar K."
        ]
    },

    # =========================================================================
    # GRUPO 5.6: PARÁMETROS DEL ENSAYO Y RUPTURA
    # =========================================================================
    {
        "group": "5.6 Parámetros del Ensayo y Ruptura",
        "key": "p_instr_kn",
        "title": "Carga de Ruptura Aplicada por el Manómetro (P en kN)",
        "bd_col": "FuerzaP_kN",
        "bd_tipo": "NUMERIC(8, 4)",
        "bd_null": "SÍ",
        "origen": "Medición manual",
        "rows": [
            ("p_instr_kn.OBL.1", "Carga P (kN) obligatoria", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:659-660 / mandatoryRules.ts:136, 420-435", "PLT-MAN-001", "Activa"),
            ("p_instr_kn.LIM.1", "Fuerza P estrictamente positiva (`P > 0`) y dentro de rango operativo (`P <= 100 kN`)", "Revisión Excel / Frontend QAQC", "Siempre", "`ALERTA` / `CRITICA` · Fuerza P inválida", "validator_plt_regulares.py:661-663 / qaQcRules.ts:745-755", "PLT-CAR-001", "Activa"),
            ("p_instr_kn.REP.1", "Detección de carga P repetida continuamente en el taladro (posible copia)", "Revisión Excel (Backend)", "Dataset completo", "`ADVERTENCIA` · Carga repetida continuamente", "validator_plt_regulares.py:152-154", "PLT-CAR-002", "Activa"),
        ],
        "brechas": [
            "Frontend valida `0 < P <= 100 kN`; backend valida `P > 0`."
        ],
        "verificar": [
            "Confirmar si 100 kN es la capacidad nominal máxima de las prensas de campo de la mina."
        ]
    },
    {
        "group": "5.6 Parámetros del Ensayo y Ruptura",
        "key": "tipo_rotura_code",
        "title": "Modo de Fracturamiento del Testigo",
        "bd_col": "TipoFracturaPLT_ID",
        "bd_tipo": "INT FK",
        "bd_null": "SÍ",
        "origen": "Selector de catálogo",
        "rows": [
            ("tipo_rotura_code.OBL.1", "Tipo de Rotura obligatorio", "Revisión Excel / Frontend", "Siempre", "`VACIO` · Bloquea guardado en UI", "validator_plt_regulares.py:664-666 / mandatoryRules.ts:137, 420-435", "PLT-MAN-001", "Activa"),
            ("tipo_rotura_code.CAT.1", "Pertenencia a modos canónicos: M (Matriz), E (Estructura), C (Combinada)", "Revisión Excel / Frontend QAQC", "Siempre", "`ALERTA` / `CRITICA` · Modo de rotura no admitido", "validator_plt_regulares.py:667-669 / qaQcRules.ts:637-649", "PLT-CAT-003", "Activa"),
        ],
        "brechas": [
            "En base de datos existe relación foránea con `cat.TipoFracturaPLT` (`models.py:311`)."
        ],
        "verificar": [
            "Comprobar si se admiten modos mixtos con guion o barra (`M-E`, `M/E`)."
        ]
    },
    {
        "group": "5.6 Parámetros del Ensayo y Ruptura",
        "key": "direccion_rotura_code",
        "title": "Dirección Preferencial de Ruptura Geológica",
        "bd_col": "DireccionID",
        "bd_tipo": "INT FK",
        "bd_null": "SÍ",
        "origen": "Selector de catálogo",
        "rows": [
            ("direccion_rotura_code.OBL.1", "Dirección de rotura obligatoria si el modo no es 'M' (Matriz)", "Revisión Excel / Frontend", "Si tipo_rotura != 'M'", "`VACIO` · Dirección obligatoria", "validator_plt_regulares.py:670-673 / mandatoryRules.ts:138, 420-435", "PLT-MAN-001", "Activa"),
            ("direccion_rotura_code.CAT.1", "Pertenencia al catálogo oficial (Pa: Paralela, Pe: Perpendicular, NA: No Aplica)", "Revisión Excel (Backend)", "Siempre", "`ALERTA` · Dirección no admitida", "validator_plt_regulares.py:674-676", "PLT-CAT-004", "Activa"),
        ],
        "brechas": [
            "Si la rotura es por matriz ('M'), la dirección no es exigida obligatoriamente."
        ],
        "verificar": [
            "Confirmar si para rotura 'M' debe autocompletarse con 'NA'."
        ]
    },

    # =========================================================================
    # GRUPO 5.7: ÍNDICES MECÁNICOS CALCULADOS
    # =========================================================================
    {
        "group": "5.7 Índices Mecánicos Calculados",
        "key": "is_mpa",
        "title": "Índice de Carga Puntual No Corregido (Is en MPa)",
        "bd_col": "Is_MPa",
        "bd_tipo": "NUMERIC(8, 4)",
        "bd_null": "SÍ",
        "origen": "Fórmula `(P * 1000) / D^2`",
        "rows": [
            ("is_mpa.CAL.1", "Consistencia matemática de fórmula: `Is == (P * 1000) / D^2`", "Revisión Excel (Backend)", "Si P y D están presentes", "`ALERTA` · Is difiere de fórmula", "validator_plt_regulares.py:688-697", "PLT-CAL-002", "Activa"),
            ("is_mpa.TRN.1", "Autocálculo reactivo en tiempo real con redondeo a 2 decimales", "Motor Reactivo (Frontend)", "Al ingresar P o D", "Informativo · Autocompleta Is", "usePltState.ts:147, 154", "PLT-CAL-002", "Activa"),
            ("is_mpa.ERR.1", "Detección de celdas corruptas con errores de Excel (#VALUE!, #REF!, #DIV/0!)", "Revisión Excel (Backend)", "Al parsear archivo Excel", "`ALERTA` · Error de celda en Excel", "validator_plt_regulares.py:56", "PLT-CAL-001", "Activa"),
        ],
        "brechas": [
            "Tolerancia de 0.05 MPa en backend para evitar falsas alarmas por redondeos intermedios."
        ],
        "verificar": [
            "Validar si la celda debe ser siempre bloqueada contra edición en Excel."
        ]
    },
    {
        "group": "5.7 Índices Mecánicos Calculados",
        "key": "fact_corr",
        "title": "Factor de Corrección por Tamaño de Testigo (F)",
        "bd_col": "FactorCorr / FactorF",
        "bd_tipo": "NUMERIC(7, 4)",
        "bd_null": "SÍ",
        "origen": "Fórmula `(D / 50)^0.45`",
        "rows": [
            ("fact_corr.CAL.1", "Consistencia matemática de fórmula: `Fact. Corr == (D / 50)^0.45`", "Revisión Excel (Backend)", "Si D > 0", "`ALERTA` · Factor F difiere de fórmula", "validator_plt_regulares.py:698-707", "PLT-CAL-003", "Activa"),
            ("fact_corr.TRN.1", "Autocálculo reactivo en tiempo real con redondeo a 3 decimales", "Motor Reactivo (Frontend)", "Al ingresar D (mm)", "Informativo · Autocompleta Fact. Corr", "usePltState.ts:148, 155", "PLT-CAL-003", "Activa"),
        ],
        "brechas": [
            "Para HQ (61.1 mm) el factor F teórico es aproximadamente 1.094."
        ],
        "verificar": [
            "Comprobar consistencia de 3 decimales en exportación Excel."
        ]
    },
    {
        "group": "5.7 Índices Mecánicos Calculados",
        "key": "is_50_mpa",
        "title": "Índice Normalizado a Diámetro de 50 mm (Is(50) en MPa)",
        "bd_col": "Is50_MPa",
        "bd_tipo": "NUMERIC(8, 4)",
        "bd_null": "SÍ",
        "origen": "Fórmula `Is * Fact. Corr`",
        "rows": [
            ("is_50_mpa.CAL.1", "Consistencia matemática de fórmula: `Is(50) == Is * Fact.Corr`", "Revisión Excel (Backend)", "Si Is y F están presentes", "`ALERTA` · Is(50) difiere de fórmula", "validator_plt_regulares.py:708-719", "PLT-CAL-004", "Activa"),
            ("is_50_mpa.RNG.1", "Rango de alerta para valores anómalos de Is(50) (`0 < Is(50) <= 25 MPa`)", "Motor QAQC (Frontend)", "Si Is(50) presente", "`ADVERTENCIA` · Is(50) fuera de rango operacional", "qaQcRules.ts:609-621", "PLT-CAL-004", "Activa"),
            ("is_50_mpa.TRN.1", "Autocálculo reactivo con precisión flotante continua", "Motor Reactivo (Frontend)", "Reactivo en celda", "Informativo · Autocompleta Is(50)", "usePltState.ts:149, 158", "PLT-CAL-004", "Activa"),
        ],
        "brechas": [
            "En versiones anteriores redondeos tempranos causaban discrepancias de 0.01 MPa; corregido mediante cálculo en doble precisión en UI."
        ],
        "verificar": [
            "Confirmar que no existan más diferencias entre frontend y backend."
        ]
    },
    {
        "group": "5.7 Índices Mecánicos Calculados",
        "key": "ucs",
        "title": "Resistencia a la Compresión Uniaxial Calculada (UCS en MPa)",
        "bd_col": "UCS_MPa",
        "bd_tipo": "NUMERIC(9, 3)",
        "bd_null": "SÍ",
        "origen": "Fórmula `Is(50) * Factor K`",
        "rows": [
            ("ucs.CAL.1", "Consistencia matemática de fórmula: `UCS == Is(50) * Factor K`", "Revisión Excel (Backend)", "Si Is(50) y K presentes", "`ALERTA` · UCS difiere de fórmula", "validator_plt_regulares.py:734-743", "PLT-CAL-007", "Activa"),
            ("ucs.RNG.1", "Rango admisible geomecánico de UCS (`0 < UCS <= 400 MPa`)", "Motor QAQC (Frontend)", "Si UCS presente", "`CRITICA` · UCS fuera de límites físicos", "qaQcRules.ts:623-635", "PLT-CAL-007", "Activa"),
            ("ucs.TRN.1", "Autocálculo reactivo en tiempo real con 2 decimales", "Motor Reactivo (Frontend)", "Reactivo en celda", "Informativo · Autocompleta UCS", "usePltState.ts:151, 161", "PLT-CAL-007", "Activa"),
        ],
        "brechas": [
            "El frontend bloquea con severidad `CRITICA` si UCS excede 400 MPa, ya que ninguna roca supera ese umbral físico."
        ],
        "verificar": [
            "Confirmar si en backend debe agregarse un límite superior semejante."
        ]
    },
    {
        "group": "5.7 Índices Mecánicos Calculados",
        "key": "isrm_indice_r",
        "title": "Clasificación Cualitativa de Resistencia ISRM (R0 a R6)",
        "bd_col": "ResistenciaISRM_ID",
        "bd_tipo": "INT FK",
        "bd_null": "SÍ",
        "origen": "Escala ISRM según UCS",
        "rows": [
            ("isrm_indice_r.CAL.1", "Concordancia entre grado ISRM reportado y rango oficial de UCS", "Revisión Excel (Backend)", "Si UCS está disponible", "`ALERTA` · Grado ISRM no coincide con UCS", "validator_plt_regulares.py:744-754", "PLT-CAL-008", "Activa"),
            ("isrm_indice_r.CRU.1", "Discrepancia geomecánica contra dureza visual estimada en campo en LGG", "Auditoría Geomecánica / QAQC", "Cruce con LGG activo (discrepancia > 1 grado)", "`ADVERTENCIA` · Dureza PLT vs campo difiere", "validator_plt_regulares.py:816-824 / qaQcRules.ts:708-728", "PLT-LGG-005", "Activa"),
            ("isrm_indice_r.TRN.1", "Clasificación automática reactiva en UI (Suelo, R0, R1, R2, R3, R4, R5, R6)", "Motor Reactivo (Frontend)", "Reactivo al cambiar UCS", "Informativo · Asigna grado ISRM", "usePltState.ts:34-43, 162", "PLT-CAL-008", "Activa"),
        ],
        "brechas": [
            "Tanto backend como frontend toleran 1 grado de diferencia geológica entre campo (ISRM manual) y ensayo de laboratorio (UCS medido)."
        ],
        "verificar": [
            "Verificar si discrepancias de 2 o más grados deben escalar a alerta crítica."
        ]
    },

    # =========================================================================
    # GRUPO 5.8: OBSERVACIONES Y METADATOS DE BASE DE DATOS
    # =========================================================================
    {
        "group": "5.8 Observaciones y Metadatos de BD",
        "key": "observaciones",
        "title": "Observaciones Geotécnicas Adicionales",
        "bd_col": "Observaciones",
        "bd_tipo": "VARCHAR(300)",
        "bd_null": "SÍ",
        "origen": "Digitación libre",
        "rows": [
            ("observaciones.OPC.1", "Campo observaciones opcional", "Revisión Excel / Frontend", "Opcional", "Informativo · Texto libre hasta 300 caracteres", "pltColumns.tsx:562-566 / mandatoryRules.ts:148", "GEN-BD-005", "Activa"),
        ],
        "brechas": [
            "No se aplican reglas de validación semántica sobre el texto libre."
        ],
        "verificar": [
            "Comprobar longitud máxima de 300 caracteres en la columna física de base de datos."
        ]
    },
    {
        "group": "5.8 Observaciones y Metadatos de BD",
        "key": "ensayo_bd",
        "title": "Restricciones de Integridad Física en Base de Datos para EnsayoPLT",
        "bd_col": "plt.EnsayoPLT (Tabla completa)",
        "bd_tipo": "TABLE",
        "bd_null": "Múltiples",
        "origen": "SQL Server (Esquema plt)",
        "rows": [
            ("ensayo_bd.GEN.1", "Restricciones de integridad física, claves primarias y foráneas en `plt.EnsayoPLT`", "Base de Datos (SQL Server)", "Al persistir registro", "`BLOQUEO` · Violación de integridad física o clave foránea", "models.py:300-346", "GEN-BD-005", "Activa"),
            ("ensayo_bd.TRN.1", "Motor reactivo cliente de cálculo, normalización y autocompletado inteligente", "Motor Reactivo (Frontend)", "En tiempo real en la grilla", "Informativo · Autocalcula 10 parámetros", "usePltState.ts:45-173", "PLT-TRN-001", "Activa"),
        ],
        "brechas": [
            "La tabla de base de datos reside en el esquema dedicado `plt.EnsayoPLT` con claves foráneas hacia catálogos maestros (`cat.TipoEnsayoPLT`, `cat.TipoFracturaPLT`, `cat.FactorK_PLT`)."
        ],
        "verificar": [
            "Verificar si la migración de base de datos contempla campos de auditoría de usuario y fecha de modificación."
        ]
    }
]

if __name__ == "__main__":
    total_sheets = len(SHEETS)
    total_rules = sum(len(s["rows"]) for s in SHEETS)
    print(f"Total Column Sheets in PLT: {total_sheets}")
    print(f"Total Rules to decide in PLT: {total_rules}")

