# scripts/data_04_sheets.py
# -*- coding: utf-8 -*-
"""
Definitions for the 41 column sheets of Module 04 (Validación RMR).
"""

SHEETS = [
    # -------------------------------------------------------------------------
    # 4.1 Identificación y Geometría de Corrida
    # -------------------------------------------------------------------------
    {
        "group": "4.1 Identificación y Geometría de Corrida",
        "key": "sondaje",
        "title": "Identificador de Sondaje / Taladro",
        "bd_col": "dbo.ValidacionRMR.SondajeID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "No (`NOT NULL`)",
        "origen": "Cabecera / Contexto de Taladro",
        "rows": [
            ("sondaje.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:35, 62-68", "RMR-MAN-001", "Activa"),
            ("sondaje.OBL.2", "NOT NULL en base de datos", "Base de Datos (SQL Server)", "Siempre", "A BD · rechaza inserción (rollback)", "models.py:188", "GEN-BD-004", "Activa"),
            ("sondaje.TIP.1", "Tipo y tamaño en BD: entero FK `SondajeID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Sondajes", "models.py:188", "GEN-BD-004", "Activa"),
            ("sondaje.CRU.1", "Conteo total de corridas en RMR coincide con LGG para el taladro", "Revisión Excel (Backend)", "Siempre que existan corridas en RMR y LGG", "`ALERTA` · Registra discrepancia global de corridas", "rmr_rules.py:91-97", "RMR-CRU-001", "Activa"),
        ],
        "brechas": [
            "La validación RMR opera como pipeline de auditoría backend sobre archivos Excel importados; no existe un validador en cliente interactivo que impida digitar taladros no coincidentes.",
        ],
        "verificar": [
            "Mapeo de nombres de taladro alfanuméricos contra `SondajeID` en la tabla `dbo.ValidacionRMR`.",
        ]
    },
    {
        "group": "4.1 Identificación y Geometría de Corrida",
        "key": "corrida",
        "title": "Número Correlativo de Corrida",
        "bd_col": "dbo.ValidacionRMR.NumeroCorrida",
        "bd_tipo": "Entero `INT`",
        "bd_null": "No (`NOT NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("corrida.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:35, 62-68", "RMR-MAN-001", "Activa"),
            ("corrida.OBL.2", "NOT NULL en base de datos", "Base de Datos (SQL Server)", "Siempre", "A BD · rechaza inserción (rollback)", "models.py:191", "GEN-BD-004", "Activa"),
            ("corrida.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Número entero de corrida", "models.py:191", "GEN-BD-004", "Activa"),
            ("corrida.CRU.1", "Existencia de corrida homóloga en LGG", "Revisión Excel (Backend)", "Siempre (evalúa match biunívoco con LGG)", "`ALERTA` · Registra corrida inexistente en LGG", "rmr_rules.py:120-123", "RMR-CRU-002", "Activa"),
        ],
        "brechas": [
            "Si una corrida existe en RMR pero fue eliminada o renumerada en LGG, el backend emite `R401` de forma individual e interrumpe el cotejo de parámetros de dicha fila.",
        ],
        "verificar": [
            "Manejo de corridas con sub-tramos o remaniobramientos en RMR vs corridas continuas en LGG.",
        ]
    },
    {
        "group": "4.1 Identificación y Geometría de Corrida",
        "key": "logueador",
        "title": "Geotécnico / Logueador Responsable",
        "bd_col": "dbo.ValidacionRMR.LogueadorID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Cabecera",
        "rows": [
            ("logueador.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:35, 62-68", "RMR-MAN-001", "Activa"),
            ("logueador.OBL.2", "Detección de centinela (-1) en backend", "Revisión Excel (Backend)", "Siempre (si logueador == -1)", "`SIN_INFORMACION` · Registra anomalía", "rmr_rules.py:69-75", "RMR-MAN-002", "Activa"),
            ("logueador.TIP.1", "Tipo y tamaño en BD: entero FK `LogueadorID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Geotecnicos", "models.py:190", "GEN-BD-004", "Activa"),
        ],
        "brechas": [
            "En la base de datos `LogueadorID` es nulable, pero la regla de validación de auditoría `RMR_MandatoryFieldsRule` exige que esté informado obligatoriamente.",
        ],
        "verificar": [
            "Si el logueador de RMR puede ser un profesional distinto al geotécnico que realizó el logueo primario en LGG.",
        ]
    },
    {
        "group": "4.1 Identificación y Geometría de Corrida",
        "key": "de",
        "title": "Profundidad Inicial del Intervalo (m)",
        "bd_col": "dbo.ValidacionRMR.IntervaloDe",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "No (`NOT NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("de.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0m es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:36, 62-68", "RMR-MAN-001", "Activa"),
            ("de.OBL.2", "NOT NULL en base de datos", "Base de Datos (SQL Server)", "Siempre", "A BD · rechaza inserción (rollback)", "models.py:195", "GEN-BD-004", "Activa"),
            ("de.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión métrica en BD", "models.py:195", "GEN-BD-004", "Activa"),
            ("de.CRU.1", "Coincidencia exacta de cota Desde con corrida homóloga de LGG", "Revisión Excel (Backend)", "Siempre que existan cotas de/a", "`ALERTA` · Registra discrepancia de intervalo", "rmr_rules.py:128-131", "RMR-CRU-003", "Activa"),
        ],
        "brechas": [
            "Tolerancia de comparación: el backend compara `de` con tolerancia de 0.001 m (`abs(de - l_de) > 0.001`).",
        ],
        "verificar": [
            "Comportamiento si se importan cotas con redondeo a un solo decimal en Excel.",
        ]
    },
    {
        "group": "4.1 Identificación y Geometría de Corrida",
        "key": "a",
        "title": "Profundidad Final del Intervalo (m)",
        "bd_col": "dbo.ValidacionRMR.IntervaloA",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "No (`NOT NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("a.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:36, 62-68", "RMR-MAN-001", "Activa"),
            ("a.OBL.2", "NOT NULL en base de datos", "Base de Datos (SQL Server)", "Siempre", "A BD · rechaza inserción (rollback)", "models.py:196", "GEN-BD-004", "Activa"),
            ("a.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión métrica en BD", "models.py:196", "GEN-BD-004", "Activa"),
            ("a.CRU.1", "Coincidencia exacta de cota Hasta con corrida homóloga de LGG", "Revisión Excel (Backend)", "Siempre que existan cotas de/a", "decisión en `de.CRU.1`", "rmr_rules.py:128-131", "RMR-CRU-003", "Referencia cruzada (decisión centralizada)"),
            ("a.CRU.2", "Cota Hasta determina el régimen teórico de agua (CDC <92m, DPH <97m, WTM >=97m)", "Revisión Excel (Backend)", "Evaluada en presencia de agua", "decisión en `presencia_agua.CRU.1`", "rmr_rules.py:331-338", "RMR-AGU-002", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "La cota `a` se utiliza directamente en el cálculo geohidrológico de agua teórica en `rmr_rules.py:332` con umbrales fijos de 92m y 97m.",
        ],
        "verificar": [
            "Si los umbrales de nivel freático (92m y 97m) son específicos de un proyecto o configurables por taladro.",
        ]
    },
    {
        "group": "4.1 Identificación y Geometría de Corrida",
        "key": "long_corrida",
        "title": "Longitud de Avance de la Corrida (m)",
        "bd_col": "dbo.ValidacionRMR.LongitudCorrida",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Calculado `Hasta - Desde`",
        "rows": [
            ("long_corrida.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:37, 62-68", "RMR-MAN-001", "Activa"),
            ("long_corrida.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Define tipo de dato en BD", "models.py:197", "GEN-BD-004", "Activa"),
            ("long_corrida.LIM.1", "Positividad obligatoria de longitud de corrida (> 0 m)", "Revisión Excel (Backend)", "Siempre que longitud esté informada", "`ALERTA` · Registra longitud no positiva", "rmr_rules.py:137-138", "RMR-LIM-001", "Activa"),
            ("long_corrida.CRU.1", "Coincidencia geométrica con `Hasta - Desde` dentro de tolerancia de 0.1m", "Revisión Excel (Backend)", "Siempre que existan cotas de/a y long_corrida", "`ALERTA` · Registra inconsistencia geométrica", "rmr_rules.py:139-141", "RMR-CRU-004", "Activa"),
        ],
        "brechas": [
            "Tolerancia amplia de 0.1m al comparar `long_corrida` contra `a - de` (`R403`), admitiendo pequeñas discrepancias de digitación.",
        ],
        "verificar": [
            "Si la longitud de corrida debe ser calculada rígidamente como `a - de` sin permitir discrepancias manuales.",
        ]
    },

    # -------------------------------------------------------------------------
    # 4.2 Métricas de Recuperación y Fracturación
    # -------------------------------------------------------------------------
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "rec_m",
        "title": "Longitud de Testigo Recuperada (m)",
        "bd_col": "dbo.ValidacionRMR.Recuperacion",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("rec_m.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0m es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:37, 62-68", "RMR-MAN-001", "Activa"),
            ("rec_m.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión métrica en BD", "models.py:198", "GEN-BD-004", "Activa"),
            ("rec_m.CRU.1", "Coincidencia biunívoca con recuperación registrada en LGG", "Revisión Excel (Backend)", "Siempre que existan valores de recuperación", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:153-154", "RMR-CRU-006", "Activa"),
            ("rec_m.CAL.1", "Consistencia matemática con porcentaje `rec_pct = (rec_m / long_corrida) * 100`", "Revisión Excel (Backend)", "Evaluada en porcentaje de recuperación", "decisión en `rec_pct.CAL.1`", "rmr_rules.py:272-276", "RMR-CAL-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Tolerancia de 0.001m entre RMR y LGG (`abs(rec_m - l_rec) > 0.001`).",
        ],
        "verificar": [
            "Casos donde la recuperación fue modificada en gabinete en RMR sin sincronizar de vuelta a LGG.",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "rec_pct",
        "title": "Porcentaje de Recuperación de Testigo (%)",
        "bd_col": "dbo.ValidacionRMR.RecuperacionPorc",
        "bd_tipo": "Decimal `NUMERIC(5,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Calculado",
        "rows": [
            ("rec_pct.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0% es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:38, 62-68", "RMR-MAN-001", "Activa"),
            ("rec_pct.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(5,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión porcentual en BD", "models.py:199", "GEN-BD-004", "Activa"),
            ("rec_pct.CAL.1", "Consistencia con fórmula matemática `round((rec_m / long_corrida) * 100)`", "Revisión Excel (Backend)", "Siempre que rec_m y long_corrida > 0", "`ALERTA` · Registra discrepancia de fórmula (> 1%)", "rmr_rules.py:272-276", "RMR-CAL-001", "Activa"),
        ],
        "brechas": [
            "El backend tolera una diferencia de hasta 1.0% entre el porcentaje digitado y el calculado (`abs(rec_pct - exp_rec_pct) > 1.0`).",
        ],
        "verificar": [
            "Redondeo: la fórmula de backend aplica `round()` a enteros, permitiendo diferencias con redondeos a dos decimales.",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "rqd_m",
        "title": "Longitud de Fragmentos >10 cm / RQD (m)",
        "bd_col": "dbo.ValidacionRMR.RQD",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("rqd_m.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0m es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:38, 62-68", "RMR-MAN-001", "Activa"),
            ("rqd_m.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Metraje de RQD en BD", "models.py:200", "GEN-BD-004", "Activa"),
            ("rqd_m.CRU.1", "Coincidencia biunívoca con RQD (m) registrado en LGG", "Revisión Excel (Backend)", "Siempre que existan valores de RQD", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:159-160", "RMR-CRU-007", "Activa"),
            ("rqd_m.CAL.1", "Consistencia matemática con porcentaje `rqd_pct = (rqd_m / long_corrida) * 100`", "Revisión Excel (Backend)", "Evaluada en porcentaje RQD", "decisión en `rqd_pct.CAL.1`", "rmr_rules.py:279-283", "RMR-CAL-002", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Discrepancias detectadas con tolerancia estricta de 0.001 m.",
        ],
        "verificar": [
            "Consistencia entre `rqd_m` y `rec_m` (`rqd_m <= rec_m`).",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "rqd_pct",
        "title": "Porcentaje RQD (%)",
        "bd_col": "dbo.ValidacionRMR.RQDPorc",
        "bd_tipo": "Decimal `NUMERIC(5,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Calculado",
        "rows": [
            ("rqd_pct.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0% es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:38, 62-68", "RMR-MAN-001", "Activa"),
            ("rqd_pct.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(5,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Porcentaje RQD en BD", "models.py:201", "GEN-BD-004", "Activa"),
            ("rqd_pct.CAL.1", "Consistencia con fórmula matemática `round((rqd_m / long_corrida) * 100)`", "Revisión Excel (Backend)", "Siempre que rqd_m y long_corrida > 0", "`ALERTA` · Registra discrepancia de fórmula (> 1%)", "rmr_rules.py:279-283", "RMR-CAL-002", "Activa"),
        ],
        "brechas": [
            "Tolerancia de discrepancia de 1.0% en fórmula de RQD%.",
        ],
        "verificar": [
            "Mapeo directo del valor de `rqd_pct` al sub-rating de RQD en Bieniawski (3 a 20 puntos).",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "lrf_m",
        "title": "Longitud de Tramo Fracturado (LRF en m)",
        "bd_col": "dbo.ValidacionRMR.LongitudTramoFracturado",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("lrf_m.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0m es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:39, 62-68", "RMR-MAN-001", "Activa"),
            ("lrf_m.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Metraje de tramo fracturado", "models.py:202", "GEN-BD-004", "Activa"),
            ("lrf_m.CRU.1", "Coincidencia biunívoca con LRF registrado en LGG", "Revisión Excel (Backend)", "Siempre que existan valores de LRF", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:165-166", "RMR-CRU-008", "Activa"),
        ],
        "brechas": [
            "Tolerancia de 0.001 m al contrastar contra LGG.",
        ],
        "verificar": [
            "Si la presencia de LRF > 0 debe correlacionarse obligatoriamente con FRF > 0.",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "frf",
        "title": "Frecuencia de Fragmentación (FRF / Zonas Trituradas)",
        "bd_col": "dbo.ValidacionRMR.FRF",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("frf.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0 es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:39, 62-68", "RMR-MAN-001", "Activa"),
            ("frf.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena conteo/frecuencia FRF", "models.py:203", "GEN-BD-004", "Activa"),
            ("frf.CRU.1", "Coincidencia biunívoca con FRF registrado en LGG", "Revisión Excel (Backend)", "Siempre que existan valores de FRF", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:171-172", "RMR-CRU-009", "Activa"),
            ("frf.CAL.1", "Componente del balance de fracturas totales: `total_frac = frf + frac_nat`", "Revisión Excel (Backend)", "Evaluada en total de fracturas", "decisión en `total_frac.CAL.1`", "rmr_rules.py:291-296", "RMR-CAL-003", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En LGG el FRF se calcula a partir de LRF y diámetro del taladro; en RMR se audita que el valor coincida exactamente.",
        ],
        "verificar": [
            "Si el FRF en RMR admite valores flotantes o solo enteros.",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "frac_nat",
        "title": "Conteo de Fracturas Naturales",
        "bd_col": "dbo.ValidacionRMR.FracturasNaturales",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("frac_nat.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0 es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:40, 62-68", "RMR-MAN-001", "Activa"),
            ("frac_nat.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Conteo entero de fracturas", "models.py:204", "GEN-BD-004", "Activa"),
            ("frac_nat.CRU.1", "Coincidencia exacta con conteo de fracturas naturales en LGG", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:177-178", "RMR-CRU-010", "Activa"),
            ("frac_nat.CAL.1", "Componente del balance de fracturas totales: `total_frac = frf + frac_nat`", "Revisión Excel (Backend)", "Evaluada en total de fracturas", "decisión en `total_frac.CAL.1`", "rmr_rules.py:291-296", "RMR-CAL-003", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Comparación exacta de enteros: si `frac_nat` difiere por 1 unidad entre RMR y LGG, se emite `R408`.",
        ],
        "verificar": [
            "Casos donde fracturas de perforación fueron reclasificadas a naturales durante la auditoría RMR.",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "total_frac",
        "title": "Total de Fracturas de la Corrida (`FRF + FracNat`)",
        "bd_col": "dbo.ValidacionRMR.TotalFracturas",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Calculado `frf + frac_nat`",
        "rows": [
            ("total_frac.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0 es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:40, 62-68", "RMR-MAN-001", "Activa"),
            ("total_frac.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Conteo total en BD", "models.py:205", "GEN-BD-004", "Activa"),
            ("total_frac.LIM.1", "No negatividad de total de fracturas (>= 0)", "Revisión Excel (Backend)", "Siempre (si total_frac < 0)", "`ALERTA` · Registra conteo negativo", "rmr_rules.py:286-290", "RMR-LIM-002", "Activa"),
            ("total_frac.CAL.1", "Consistencia con ecuación de balance `total_frac == frf + frac_nat`", "Revisión Excel (Backend)", "Siempre que frf y frac_nat >= 0", "`ALERTA` · Registra descuadre en suma de fracturas", "rmr_rules.py:291-296", "RMR-CAL-003", "Activa"),
        ],
        "brechas": [
            "Mecanismo de supresión de cascada: si `frf` o `frac_nat` son negativos o están incompletos, el backend suprime la alerta de negatividad de `total_frac` (`rmr_rules.py:288`).",
        ],
        "verificar": [
            "Tratamiento de redondeo en caso de que `frf` contenga decimales.",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "ff_1m",
        "title": "Frecuencia de Fracturas por Metro (FF/1m)",
        "bd_col": "dbo.ValidacionRMR.FF_1m",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Calculado `total_frac / long_corrida`",
        "rows": [
            ("ff_1m.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0 es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:41, 62-68", "RMR-MAN-001", "Activa"),
            ("ff_1m.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Frecuencia lineal en BD", "models.py:206", "GEN-BD-004", "Activa"),
            ("ff_1m.LIM.1", "No negatividad de frecuencia lineal (>= 0)", "Revisión Excel (Backend)", "Siempre (si ff_1m < 0)", "`ALERTA` · Registra frecuencia negativa", "rmr_rules.py:299-303", "RMR-LIM-003", "Activa"),
            ("ff_1m.CAL.1", "Consistencia con fórmula `round(total_frac / long_corrida)` dentro de tol 1.0", "Revisión Excel (Backend)", "Siempre que total_frac > 0 y long_corrida > 0", "`ALERTA` · Registra discrepancia de fórmula", "rmr_rules.py:306-308", "RMR-CAL-004", "Activa"),
        ],
        "brechas": [
            "Tolerancia de discrepancia de 1.0 fractura/metro en backend.",
        ],
        "verificar": [
            "Si en tramos sin fracturas (`total_frac == 0`), `ff_1m` debe ser exactamente 0.0.",
        ]
    },
    {
        "group": "4.2 Métricas de Recuperación y Fracturación",
        "key": "espaciamiento_mm",
        "title": "Espaciamiento Medio de Discontinuidades (mm)",
        "bd_col": "dbo.ValidacionRMR.Espaciamiento",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Calculado",
        "rows": [
            ("espaciamiento_mm.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:41, 62-68", "RMR-MAN-001", "Activa"),
            ("espaciamiento_mm.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Espaciamiento físico en mm", "models.py:207", "GEN-BD-004", "Activa"),
            ("espaciamiento_mm.LIM.1", "No negatividad de espaciamiento (>= 0 mm)", "Revisión Excel (Backend)", "Siempre (si espaciamiento < 0)", "`ALERTA` · Registra espaciamiento negativo", "rmr_rules.py:311-315", "RMR-LIM-004", "Activa"),
            ("espaciamiento_mm.CAL.1", "Consistencia con fórmula de espaciamiento teórico dentro de tol 2.0 mm", "Revisión Excel (Backend)", "Siempre que total_frac >= 0 y long_corrida > 0", "`ALERTA` · Registra discrepancia de fórmula", "rmr_rules.py:316-320", "RMR-CAL-005", "Activa"),
        ],
        "brechas": [
            "Fórmula de espaciamiento teórico: si `round(total_frac) == 0`, espaciamiento = `round(long_corrida * 1000)`; si no, `round(long_corrida * 1000 / total_frac)`. Tolerancia: 2.0 mm.",
        ],
        "verificar": [
            "Límite máximo de espaciamiento en corridas homogéneas sin fracturas (tope teórico de 2000 mm o 3000 mm).",
        ]
    },

    # -------------------------------------------------------------------------
    # 4.3 Propiedades Físicas de la Roca y Discontinuidades
    # -------------------------------------------------------------------------
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "lito1",
        "title": "Litología Principal en RMR",
        "bd_col": "dbo.ValidacionRMR.Litologia1ID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("lito1.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:37, 62-68", "RMR-MAN-001", "Activa"),
            ("lito1.TIP.1", "Tipo y tamaño en BD: entero FK `Litologia1ID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Litologias", "models.py:192", "GEN-BD-004", "Activa"),
            ("lito1.CRU.1", "Combinación litológica (lito1, lito2, lito3) coincide exactamente con LGG", "Revisión Excel (Backend)", "Siempre que existan litologías declaradas", "`ALERTA` · Registra discrepancia litológica", "rmr_rules.py:146-148", "RMR-CRU-005", "Activa"),
        ],
        "brechas": [
            "El backend valida la tripleta `(r_l1, r_l2, r_l3) == (l_l1, l_l2, l_l3)` de forma estricta.",
        ],
        "verificar": [
            "Si se admite orden alterno en litologías secundarias (ej. Lito1/Lito3 vs Lito1/Lito2).",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "lito2",
        "title": "Litología Secundaria en RMR",
        "bd_col": "dbo.ValidacionRMR.Litologia2ID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("lito2.OBL.1", "Campo opcional en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre", "Informativo · Opcional", "rmr_rules.py:144", "RMR-CRU-005", "Activa"),
            ("lito2.TIP.1", "Tipo y tamaño en BD: entero FK `Litologia2ID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Litologias", "models.py:193", "GEN-BD-004", "Activa"),
            ("lito2.CRU.1", "Cruce litológico conjunto evaluado en lito1", "Revisión Excel (Backend)", "Evaluada en combinación litológica", "decisión en `lito1.CRU.1`", "rmr_rules.py:146-148", "RMR-CRU-005", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Mapeo de centinela `-1` o cadena vacía si no existe segunda litología.",
        ],
        "verificar": [
            "Normalización de códigos nulos entre RMR y LGG.",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "lito3",
        "title": "Litología Terciaria en RMR",
        "bd_col": "dbo.ValidacionRMR.Litologia3ID",
        "bd_tipo": "Entero FK `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("lito3.OBL.1", "Campo opcional en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre", "Informativo · Opcional", "rmr_rules.py:144", "RMR-CRU-005", "Activa"),
            ("lito3.TIP.1", "Tipo y tamaño en BD: entero FK `Litologia3ID`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Llave foránea hacia Litologias", "models.py:194", "GEN-BD-004", "Activa"),
            ("lito3.CRU.1", "Cruce litológico conjunto evaluado en lito1", "Revisión Excel (Backend)", "Evaluada en combinación litológica", "decisión en `lito1.CRU.1`", "rmr_rules.py:146-148", "RMR-CRU-005", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Columna de uso excepcional.",
        ],
        "verificar": [
            "Frecuencia de uso real de la tercera litología en proyectos corporativos.",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "resistencia",
        "title": "Grado de Resistencia de la Roca Matriz (ISRM R0-R6)",
        "bd_col": "dbo.ValidacionRMR.Resistencia",
        "bd_tipo": "Texto `VARCHAR(50)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("resistencia.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:41, 62-68", "RMR-MAN-001", "Activa"),
            ("resistencia.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(50)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Código de resistencia ISRM", "models.py:208", "GEN-BD-004", "Activa"),
            ("resistencia.CRU.1", "Coincidencia exacta con grado de resistencia registrado en LGG", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:183-184", "RMR-CRU-011", "Activa"),
            ("resistencia.CAL.1", "Determina sub-rating de resistencia en RMR'76 (0 a 15 pts) y RMR'89 (0 a 15 pts)", "Revisión Excel (Backend)", "Evaluada en sub-ratings Bieniawski", "decisión en `r76_resistencia.CAL.1`", "formulaEngine.ts:1-5", "RMR-TRN-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Comparación de texto insensible a mayúsculas/minúsculas pero sensible a espacios en blanco (`res != l_res`).",
        ],
        "verificar": [
            "Mapeo de resistencias intermedias (ej. 'R2-R3') si existieran en plantillas heredadas.",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "tipo_estructura",
        "title": "Tipo de Estructura Geológica Principal",
        "bd_col": "dbo.ValidacionRMR.TipoEstructura",
        "bd_tipo": "Texto `VARCHAR(100)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("tipo_estructura.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:42, 62-68", "RMR-MAN-001", "Activa"),
            ("tipo_estructura.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(100)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Almacena tipo estructural", "models.py:209", "GEN-BD-004", "Activa"),
            ("tipo_estructura.CRU.1", "Coincidencia con tipo de estructura principal registrado en LGG (`tipo_est1`)", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:189-190", "RMR-CRU-012", "Activa"),
            ("tipo_estructura.EXC.1", "Condición 'SE' (Sin Estructura) exime de obligatoriedad a relleno, abertura y espesor", "Revisión Excel (Backend)", "Solo si tipo_estructura == 'SE'", "Exención de regla · Permite vacíos en relleno/abertura", "rmr_rules.py:56-60", "RMR-MAN-001", "Activa"),
        ],
        "brechas": [
            "Cuando `tipo_estructura == 'SE'`, el motor backend exime automáticamente de validación de obligatoriedad a los campos de relleno, abertura y espesor.",
        ],
        "verificar": [
            "Si la estructura 'SE' debe forzar automáticamente abertura=0 y espesor=0 en la base de datos.",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "abertura_mm",
        "title": "Abertura de la Discontinuidad (mm)",
        "bd_col": "dbo.ValidacionRMR.Abertura",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("abertura_mm.OBL.1", "Campo obligatorio en RMR (eximido si tipo_estructura == 'SE')", "Revisión Excel (Backend)", "Siempre (salvo que tipo_estructura == 'SE')", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:42, 59-68", "RMR-MAN-001", "Activa"),
            ("abertura_mm.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión milimétrica en BD", "models.py:210", "GEN-BD-004", "Activa"),
            ("abertura_mm.CRU.1", "Coincidencia con abertura registrada en LGG dentro de tolerancia 0.001mm", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:195-196", "RMR-CRU-013", "Activa"),
            ("abertura_mm.CAL.1", "Determina sub-rating de abertura en condición de juntas RMR'76 y RMR'89", "Revisión Excel (Backend)", "Evaluada en sub-ratings Bieniawski", "decisión en `r76_juntas.CAL.1`", "formulaEngine.ts:57-73", "RMR-TRN-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Tolerancia estricta de 0.001 mm en cotejo biunívoco con LGG.",
        ],
        "verificar": [
            "Rangos de abertura en escala Bieniawski (<0.1 mm, 0.1-1 mm, 1-5 mm, >5 mm).",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "rugosidad",
        "title": "Rugosidad de la Junta",
        "bd_col": "dbo.ValidacionRMR.Rugosidad",
        "bd_tipo": "Texto `VARCHAR(50)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("rugosidad.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:43, 62-68", "RMR-MAN-001", "Activa"),
            ("rugosidad.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(50)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Código de rugosidad en BD", "models.py:211", "GEN-BD-004", "Activa"),
            ("rugosidad.CRU.1", "Coincidencia exacta con rugosidad registrada en LGG", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:201-202", "RMR-CRU-014", "Activa"),
            ("rugosidad.CAL.1", "Determina sub-rating de rugosidad en RMR'76 (0-6 pts) y RMR'89 (0-6 pts)", "Revisión Excel (Backend)", "Evaluada en sub-ratings Bieniawski", "decisión en `r76_juntas.CAL.1`", "formulaEngine.ts:14-21", "RMR-TRN-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En LGG la rugosidad puede registrarse como código numérico (1-9) o descriptor; el cotejo exige igualdad exacta de string.",
        ],
        "verificar": [
            "Estandarización de representaciones de rugosidad entre texto y número.",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "relleno",
        "title": "Tipo Mineralógico de Relleno en RMR",
        "bd_col": "dbo.ValidacionRMR.Relleno",
        "bd_tipo": "Texto `VARCHAR(100)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("relleno.OBL.1", "Campo obligatorio en RMR (eximido si tipo_estructura == 'SE')", "Revisión Excel (Backend)", "Siempre (salvo que tipo_estructura == 'SE')", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:43, 59-68", "RMR-MAN-001", "Activa"),
            ("relleno.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(100)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Mineral de relleno en BD", "models.py:212", "GEN-BD-004", "Activa"),
            ("relleno.CRU.1", "Coincidencia insensible a mayúsculas con relleno1 de LGG", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:207-208", "RMR-CRU-015", "Activa"),
            ("relleno.CAL.1", "Determina la clasificación canónica de relleno (Sin Relleno, Blando, Duro)", "Revisión Excel (Backend)", "Evaluada en clasificación de relleno", "decisión en `clasificacion_relleno.CAL.1`", "rmr_rules.py:323-328", "RMR-CAL-006", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Cotejo en minúsculas: `rel.lower() == l_rel.lower()`. Normaliza diferencias de mayúsculas.",
        ],
        "verificar": [
            "Mapeo de códigos no mineralógicos como 'CWF' o 'LIM' en el cruce.",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "clasificacion_relleno",
        "title": "Clasificación Geomecánica de Relleno (Blando / Duro / Sin Relleno)",
        "bd_col": "dbo.ValidacionRMR.ClasificacionRelleno",
        "bd_tipo": "Texto `VARCHAR(100)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Calculado",
        "rows": [
            ("clasificacion_relleno.OBL.1", "Campo obligatorio en RMR (eximido si tipo_estructura == 'SE')", "Revisión Excel (Backend)", "Siempre (salvo que tipo_estructura == 'SE')", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:43, 59-68", "RMR-MAN-001", "Activa"),
            ("clasificacion_relleno.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(100)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Clase geomecánica de relleno", "models.py:213", "GEN-BD-004", "Activa"),
            ("clasificacion_relleno.CAL.1", "Consistencia con tabla canónica de dureza mineral (CANONICAL_FILLING_CLASS)", "Revisión Excel (Backend)", "Siempre que relleno esté informado", "`ALERTA` · Registra clase de relleno incorrecta", "rmr_rules.py:326-328", "RMR-CAL-006", "Activa"),
        ],
        "brechas": [
            "Clasificación robusta: minerales duros (`FBX`, `QZ`, `SIO`, `SU`, `OX`, `ep`) se clasifican como Clase 2 (Duro); otros minerales no limpios como Clase 1 (Blando); vacío o cwf como Clase 3 (Sin relleno).",
        ],
        "verificar": [
            "Incorporación de umbral de espesor (<5 mm vs >5 mm) en la denominación textual de la clase.",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "espesor_relleno",
        "title": "Espesor del Relleno en RMR (mm)",
        "bd_col": "dbo.ValidacionRMR.EspesorRelleno",
        "bd_tipo": "Decimal `NUMERIC(10,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("espesor_relleno.OBL.1", "Campo obligatorio en RMR (eximido si tipo_estructura == 'SE')", "Revisión Excel (Backend)", "Siempre (salvo que tipo_estructura == 'SE')", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:44, 59-68", "RMR-MAN-001", "Activa"),
            ("espesor_relleno.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(10,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Espesor en mm", "models.py:216", "GEN-BD-004", "Activa"),
            ("espesor_relleno.CRU.1", "Coincidencia exacta con espesor registrado en LGG dentro de 0.001mm", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:213-214", "RMR-CRU-016", "Activa"),
        ],
        "brechas": [
            "Tolerancia de 0.001 mm en cotejo con LGG.",
        ],
        "verificar": [
            "Diferenciación entre relleno de 0 mm (sellado) y sin dato (-1).",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "intemperismo",
        "title": "Grado de Alteración / Meteorización de Paredes (W1-W5)",
        "bd_col": "dbo.ValidacionRMR.Intemperismo",
        "bd_tipo": "Texto `VARCHAR(50)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("intemperismo.OBL.1", "Campo obligatorio en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:44, 62-68", "RMR-MAN-001", "Activa"),
            ("intemperismo.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(50)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Código de alteración en BD", "models.py:214", "GEN-BD-004", "Activa"),
            ("intemperismo.CRU.1", "Coincidencia insensible a mayúsculas con intemperismo de LGG", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:219-220", "RMR-CRU-017", "Activa"),
            ("intemperismo.CAL.1", "Determina sub-rating de intemperismo en condición de juntas (0 a 6 pts)", "Revisión Excel (Backend)", "Evaluada en sub-ratings Bieniawski", "decisión en `r76_juntas.CAL.1`", "formulaEngine.ts:6-13", "RMR-TRN-001", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Cotejo en mayúsculas `weather.upper() == l_weather.upper()`.",
        ],
        "verificar": [
            "Mapeo de códigos de alteración alfanuméricos contra grados cuantitativos Bieniawski.",
        ]
    },
    {
        "group": "4.3 Propiedades Físicas de la Roca y Discontinuidades",
        "key": "jrc10",
        "title": "Coeficiente de Rugosidad Barton (JRC10)",
        "bd_col": "dbo.ValidacionRMR.JRC10",
        "bd_tipo": "Decimal `NUMERIC(5,2)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("jrc10.OBL.1", "Campo obligatorio en hoja de auditoría RMR; 0 es válido", "Revisión Excel (Backend)", "Siempre (en toda corrida RMR)", "`VACIO` · Registra anomalía en auditoría", "rmr_rules.py:44, 62-68", "RMR-MAN-001", "Activa"),
            ("jrc10.TIP.1", "Tipo y tamaño en BD: decimal `NUMERIC(5,2)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Precisión física de JRC", "models.py:215", "GEN-BD-004", "Activa"),
            ("jrc10.CRU.1", "Coincidencia exacta con JRC10 registrado en LGG", "Revisión Excel (Backend)", "Siempre que existan valores informados", "`ALERTA` · Registra discrepancia con LGG", "rmr_rules.py:225-226", "RMR-CRU-018", "Activa"),
        ],
        "brechas": [
            "Nota técnica en `formulaEngine.ts:117`: El parámetro JRC10 no se utiliza directamente en el cálculo matemático del RMR de Bieniawski (se preserva como auditoría de coincidencia con LGG).",
        ],
        "verificar": [
            "Si JRC10 debe mantenerse en la hoja de auditoría RMR o eliminarse por no ser componente del índice Bieniawski.",
        ]
    },

    # -------------------------------------------------------------------------
    # 4.4 Condición Hidrogeológica
    # -------------------------------------------------------------------------
    {
        "group": "4.4 Condición Hidrogeológica",
        "key": "presencia_agua",
        "title": "Condición Hidrogeológica de la Corrida",
        "bd_col": "dbo.ValidacionRMR.PresenciaAgua",
        "bd_tipo": "Texto `VARCHAR(50)`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Ingresado en Excel / Mapeado de LGG",
        "rows": [
            ("presencia_agua.OBL.1", "Campo opcional en hoja de auditoría RMR", "Revisión Excel (Backend)", "Siempre", "Informativo · Opcional", "rmr_rules.py:262", "RMR-AGU-001", "Activa"),
            ("presencia_agua.TIP.1", "Tipo y tamaño en BD: texto `VARCHAR(50)`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Código de agua en BD", "models.py:217", "GEN-BD-004", "Activa"),
            ("presencia_agua.DOM.1", "Validación de código de agua según norma ISRM (CDC, DPH, WTM, DGE, FGF)", "Revisión Excel (Backend)", "Siempre que presencia_agua no esté vacía", "`ALERTA` · Registra código de agua inválido", "rmr_rules.py:333-335", "RMR-AGU-001", "Activa"),
            ("presencia_agua.CRU.1", "Consistencia de presencia de agua con modelo hidrogeológico según profundidad", "Revisión Excel (Backend)", "Siempre que cota 'a' y presencia_agua estén informadas", "`ALERTA` · Discrepancia con modelo hidrogeológico", "rmr_rules.py:336-338", "RMR-AGU-002", "Activa"),
        ],
        "brechas": [
            "Modelo hidrogeológico en backend: si cota `a < 92.0m`, espera 'CDC' (Completamente Seco); si `a < 97.0m`, espera 'DPH' (Húmedo); si `a >= 97.0m`, espera 'WTM' (Nivel Freático / Flujo).",
        ],
        "verificar": [
            "Calibración de la cota de nivel freático por taladro o por campaña.",
        ]
    },

    # -------------------------------------------------------------------------
    # 4.5 Sub-Ratings y Clasificación Bieniawski RMR'76
    # -------------------------------------------------------------------------
    {
        "group": "4.5 Sub-Ratings y Clasificación Bieniawski RMR'76",
        "key": "r76_resistencia",
        "title": "Sub-Rating RMR'76: Resistencia Matriz (0 a 15 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR76_Resistencia",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel",
        "rows": [
            ("r76_resistencia.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación parcial en BD", "models.py:218", "GEN-BD-004", "Activa"),
            ("r76_resistencia.CAL.1", "Puntuación según resistencia ISRM (R0:0, R1:1, R2:2, R3:4, R4:7, R5:12, R6:15)", "Grilla UI (Capa C / Implícita)", "Al calcular RMR en fila", "Estructural · Sub-rating calculado", "formulaEngine.ts:1-5", "RMR-TRN-001", "Activa"),
            ("r76_resistencia.CRU.1", "Componente de la suma global RMR'76", "Revisión Excel (Backend)", "Evaluada en suma de RMR'76", "decisión en `rmr76.CAL.1`", "rmr_rules.py:394, 399", "RMR-CAL-012", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Puntuaciones normalizadas en `STRENGTH_RATINGS`.",
        ],
        "verificar": [
            "Correspondencia con valores de ensayo de carga puntual PLT cuando estén disponibles.",
        ]
    },
    {
        "group": "4.5 Sub-Ratings y Clasificación Bieniawski RMR'76",
        "key": "r76_rqd",
        "title": "Sub-Rating RMR'76: Calidad RQD (3 a 20 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR76_RQD",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel",
        "rows": [
            ("r76_rqd.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación parcial en BD", "models.py:219", "GEN-BD-004", "Activa"),
            ("r76_rqd.CAL.1", "Puntuación según porcentaje RQD (<25%:3, 25-50%:8, 50-75%:13, 75-90%:17, >90%:20)", "Grilla UI (Capa C / Implícita)", "Al calcular RMR en fila", "Estructural · Sub-rating calculado", "formulaEngine.ts:33-38", "RMR-TRN-001", "Activa"),
            ("r76_rqd.CRU.1", "Componente de la suma global RMR'76", "Revisión Excel (Backend)", "Evaluada en suma de RMR'76", "decisión en `rmr76.CAL.1`", "rmr_rules.py:395, 399", "RMR-CAL-012", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Escala idéntica entre RMR'76 y RMR'89.",
        ],
        "verificar": [
            "Valores en fronteras de intervalos (ej. exactamente 25%, 50%, 75%, 90%).",
        ]
    },
    {
        "group": "4.5 Sub-Ratings y Clasificación Bieniawski RMR'76",
        "key": "r76_espaciamiento",
        "title": "Sub-Rating RMR'76: Espaciamiento de Discontinuidades (5 a 30 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR76_Espaciamiento",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel",
        "rows": [
            ("r76_espaciamiento.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación parcial en BD", "models.py:220", "GEN-BD-004", "Activa"),
            ("r76_espaciamiento.CAL.1", "Puntuación según espaciamiento en mm (<60:5, 60-200:10, 200-600:15, 600-2000:25, >2000:30)", "Grilla UI (Capa C / Implícita)", "Al calcular RMR en fila", "Estructural · Sub-rating calculado", "formulaEngine.ts:40-44", "RMR-TRN-001", "Activa"),
            ("r76_espaciamiento.CRU.1", "Componente de la suma global RMR'76", "Revisión Excel (Backend)", "Evaluada en suma de RMR'76", "decisión en `rmr76.CAL.1`", "rmr_rules.py:396, 399", "RMR-CAL-012", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En RMR'76 el puntaje máximo por espaciamiento es 30 puntos; en RMR'89 el máximo es 20 puntos.",
        ],
        "verificar": [
            "Consistencia entre el espaciamiento calculado y el sub-rating asignado.",
        ]
    },
    {
        "group": "4.5 Sub-Ratings y Clasificación Bieniawski RMR'76",
        "key": "r76_juntas",
        "title": "Sub-Rating RMR'76: Condición de Juntas (0 a 25 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR76_CondicionJuntas",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel (Suma de Persistencia + Abertura + Rugosidad + Relleno + Alteración)",
        "rows": [
            ("r76_juntas.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación de juntas en BD", "models.py:226", "GEN-BD-004", "Activa"),
            ("r76_juntas.LIM.1", "Rango admisible de Condición de Juntas en RMR'76 [0, 25]", "Revisión Excel (Backend)", "Siempre que r76_juntas esté informado", "`ALERTA` · Registra puntaje fuera de rango", "rmr_rules.py:352-354", "RMR-CAL-007", "Activa"),
            ("r76_juntas.CAL.1", "Descuadre en Condición de Juntas: valor en Excel vs suma de 5 sub-parámetros", "Revisión Excel (Backend)", "Siempre que existan sub-parámetros informados", "`ALERTA` · Registra descuadre en suma de juntas", "rmr_rules.py:356-364", "RMR-CAL-008", "Activa"),
            ("r76_juntas.CRU.1", "Componente de la suma global RMR'76", "Revisión Excel (Backend)", "Evaluada en suma de RMR'76", "decisión en `rmr76.CAL.1`", "rmr_rules.py:397, 399", "RMR-CAL-012", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Si la celda de juntas está vacía pero sus 5 sub-parámetros están informados, el backend emite `R_RMR76_JUNTAS_MISMATCH` reportando omisión de cálculo (`rmr_rules.py:363`).",
        ],
        "verificar": [
            "Ponderación máxima de condición de juntas en RMR'76 (25 pts) vs RMR'89 (30 pts).",
        ]
    },
    {
        "group": "4.5 Sub-Ratings y Clasificación Bieniawski RMR'76",
        "key": "r76_agua",
        "title": "Sub-Rating RMR'76: Presencia de Agua Subterránea (0 a 10 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR76_PresenciaAgua",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel",
        "rows": [
            ("r76_agua.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación de agua en BD", "models.py:227", "GEN-BD-004", "Activa"),
            ("r76_agua.CAL.1", "Puntuación según condición de agua (CDC:10, DPH:7, WTM:4, DGE:2, FGF:0)", "Grilla UI (Capa C / Implícita)", "Al calcular RMR en fila", "Estructural · Sub-rating calculado", "formulaEngine.ts:95-104", "RMR-TRN-001", "Activa"),
            ("r76_agua.CRU.1", "Componente de la suma global RMR'76", "Revisión Excel (Backend)", "Evaluada en suma de RMR'76", "decisión en `rmr76.CAL.1`", "rmr_rules.py:398, 399", "RMR-CAL-012", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En RMR'76 el máximo puntaje de agua es 10 pts; en RMR'89 el máximo es 15 pts.",
        ],
        "verificar": [
            "Mapeo de observaciones de agua del perforista a sub-ratings geomecánicos.",
        ]
    },
    {
        "group": "4.5 Sub-Ratings y Clasificación Bieniawski RMR'76",
        "key": "rmr76",
        "title": "Puntuación Global Bieniawski RMR'76 (0 a 100)",
        "bd_col": "dbo.ValidacionRMR.RMR76_Total",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado en UI / Auditado en Excel",
        "rows": [
            ("rmr76.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación total RMR'76 en BD", "models.py:228", "GEN-BD-004", "Activa"),
            ("rmr76.LIM.1", "Rango admisible de puntuación global RMR'76 [0, 100]", "Revisión Excel (Backend)", "Siempre que rmr76 esté informado en Excel", "`ALERTA` · Registra puntaje fuera de rango", "rmr_rules.py:402-404", "RMR-CAL-011", "Activa"),
            ("rmr76.CAL.1", "Descuadre en RMR'76: valor en Excel vs suma de 5 sub-ratings registrados", "Revisión Excel (Backend)", "Siempre que rmr76 esté informado en Excel", "`ALERTA` · Registra descuadre aritmético (> 0.5)", "rmr_rules.py:405-407", "RMR-CAL-012", "Activa"),
            ("rmr76.TRN.1", "Cálculo reactivo y clasificación cualitativa de clase de roca en frontend", "Grilla UI (Capa C / Implícita)", "Al ingresar o recalcular parámetros en fila", "Estructural · Cálculo automático reactivo", "formulaEngine.ts:106-112, 172", "RMR-TRN-001", "Activa"),
        ],
        "brechas": [
            "Clasificación cualitativa: Muy Buena (81-100), Buena (61-80), Regular (41-60), Mala (21-40), Muy Mala (<21).",
        ],
        "verificar": [
            "Ajuste por orientación de discontinuidades respecto al eje de excavación (no aplicable a sondajes verticales pero relevante en túneles).",
        ]
    },

    # -------------------------------------------------------------------------
    # 4.6 Sub-Ratings y Clasificación Bieniawski RMR'89
    # -------------------------------------------------------------------------
    {
        "group": "4.6 Sub-Ratings y Clasificación Bieniawski RMR'89",
        "key": "r89_resistencia",
        "title": "Sub-Rating RMR'89: Resistencia Matriz (0 a 15 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR89_Resistencia",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel",
        "rows": [
            ("r89_resistencia.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación parcial en BD", "models.py:230", "GEN-BD-004", "Activa"),
            ("r89_resistencia.CAL.1", "Puntuación idéntica a RMR'76 según escala ISRM", "Grilla UI (Capa C / Implícita)", "Al calcular RMR en fila", "Estructural · Sub-rating calculado", "formulaEngine.ts:1-5", "RMR-TRN-001", "Activa"),
            ("r89_resistencia.CRU.1", "Componente de la suma global RMR'89", "Revisión Excel (Backend)", "Evaluada en suma de RMR'89", "decisión en `rmr89.CAL.1`", "rmr_rules.py:411, 416", "RMR-CAL-014", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Misma ponderación que en 1976.",
        ],
        "verificar": [
            "Puntaje asignado a roca R0 (0 puntos).",
        ]
    },
    {
        "group": "4.6 Sub-Ratings y Clasificación Bieniawski RMR'89",
        "key": "r89_rqd",
        "title": "Sub-Rating RMR'89: Calidad RQD (3 a 20 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR89_RQD",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel",
        "rows": [
            ("r89_rqd.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación parcial en BD", "models.py:231", "GEN-BD-004", "Activa"),
            ("r89_rqd.CAL.1", "Puntuación idéntica a RMR'76 según porcentaje RQD", "Grilla UI (Capa C / Implícita)", "Al calcular RMR en fila", "Estructural · Sub-rating calculado", "formulaEngine.ts:33-38", "RMR-TRN-001", "Activa"),
            ("r89_rqd.CRU.1", "Componente de la suma global RMR'89", "Revisión Excel (Backend)", "Evaluada en suma de RMR'89", "decisión en `rmr89.CAL.1`", "rmr_rules.py:412, 416", "RMR-CAL-014", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "Misma escala de 3 a 20 puntos.",
        ],
        "verificar": [
            "Comportamiento con RQD = 0 (3 puntos mínimos en Bieniawski).",
        ]
    },
    {
        "group": "4.6 Sub-Ratings y Clasificación Bieniawski RMR'89",
        "key": "r89_espaciamiento",
        "title": "Sub-Rating RMR'89: Espaciamiento de Discontinuidades (5 a 20 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR89_Espaciamiento",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel",
        "rows": [
            ("r89_espaciamiento.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación parcial en BD", "models.py:232", "GEN-BD-004", "Activa"),
            ("r89_espaciamiento.CAL.1", "Puntuación según espaciamiento en mm (<60:5, 60-200:8, 200-600:10, 600-2000:15, >2000:20)", "Grilla UI (Capa C / Implícita)", "Al calcular RMR en fila", "Estructural · Sub-rating calculado", "formulaEngine.ts:46-55", "RMR-TRN-001", "Activa"),
            ("r89_espaciamiento.CRU.1", "Componente de la suma global RMR'89", "Revisión Excel (Backend)", "Evaluada en suma de RMR'89", "decisión en `rmr89.CAL.1`", "rmr_rules.py:413, 416", "RMR-CAL-014", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En RMR'89 el tope es 20 puntos (en RMR'76 era 30 puntos). La redistribución asignó 5 puntos adicionales a condición de juntas y 5 a agua.",
        ],
        "verificar": [
            "Diferencias en clasificación final atribuibles al cambio de ponderación de espaciamiento.",
        ]
    },
    {
        "group": "4.6 Sub-Ratings y Clasificación Bieniawski RMR'89",
        "key": "r89_juntas",
        "title": "Sub-Rating RMR'89: Condición de Juntas (0 a 30 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR89_CondicionJuntas",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel (Suma de Persistencia + Abertura + Rugosidad + Relleno + Alteración)",
        "rows": [
            ("r89_juntas.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación de juntas en BD", "models.py:238", "GEN-BD-004", "Activa"),
            ("r89_juntas.LIM.1", "Rango admisible de Condición de Juntas en RMR'89 [0, 30]", "Revisión Excel (Backend)", "Siempre que r89_juntas esté informado", "`ALERTA` · Registra puntaje fuera de rango", "rmr_rules.py:378-380", "RMR-CAL-009", "Activa"),
            ("r89_juntas.CAL.1", "Descuadre en Condición de Juntas: valor en Excel vs suma de 5 sub-parámetros", "Revisión Excel (Backend)", "Siempre que existan sub-parámetros informados", "`ALERTA` · Registra descuadre en suma de juntas", "rmr_rules.py:382-390", "RMR-CAL-010", "Activa"),
            ("r89_juntas.CRU.1", "Componente de la suma global RMR'89", "Revisión Excel (Backend)", "Evaluada en suma de RMR'89", "decisión en `rmr89.CAL.1`", "rmr_rules.py:414, 416", "RMR-CAL-014", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En RMR'89 la condición de juntas suma hasta 30 puntos; incluye escalas más detalladas de abertura y relleno.",
        ],
        "verificar": [
            "Asignación de persistencia de junta en testigos de sondaje (donde la longitud visible está acotada al diámetro del testigo).",
        ]
    },
    {
        "group": "4.6 Sub-Ratings y Clasificación Bieniawski RMR'89",
        "key": "r89_agua",
        "title": "Sub-Rating RMR'89: Presencia de Agua Subterránea (0 a 15 pts)",
        "bd_col": "dbo.ValidacionRMR.RMR89_PresenciaAgua",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado / Excel",
        "rows": [
            ("r89_agua.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación de agua en BD", "models.py:239", "GEN-BD-004", "Activa"),
            ("r89_agua.CAL.1", "Puntuación según condición de agua (CDC:15, DPH:10, WTM:7, DGE:4, FGF:0)", "Grilla UI (Capa C / Implícita)", "Al calcular RMR en fila", "Estructural · Sub-rating calculado", "formulaEngine.ts:95-104", "RMR-TRN-001", "Activa"),
            ("r89_agua.CRU.1", "Componente de la suma global RMR'89", "Revisión Excel (Backend)", "Evaluada en suma de RMR'89", "decisión en `rmr89.CAL.1`", "rmr_rules.py:415, 416", "RMR-CAL-014", "Referencia cruzada (decisión centralizada)"),
        ],
        "brechas": [
            "En RMR'89 el máximo puntaje de agua es 15 puntos (roca completamente seca = 15).",
        ],
        "verificar": [
            "Consistencia entre el régimen hidrogeológico observado y el sub-rating de 15 puntos.",
        ]
    },
    {
        "group": "4.6 Sub-Ratings y Clasificación Bieniawski RMR'89",
        "key": "rmr89",
        "title": "Puntuación Global Bieniawski RMR'89 (0 a 100)",
        "bd_col": "dbo.ValidacionRMR.RMR89_Total",
        "bd_tipo": "Entero `INT`",
        "bd_null": "Sí (`NULL`)",
        "origen": "Calculado en UI / Auditado en Excel",
        "rows": [
            ("rmr89.TIP.1", "Tipo y tamaño en BD: entero `INT`", "Base de Datos (SQL Server)", "Siempre", "Estructural · Puntuación total RMR'89 en BD", "models.py:240", "GEN-BD-004", "Activa"),
            ("rmr89.LIM.1", "Rango admisible de puntuación global RMR'89 [0, 100]", "Revisión Excel (Backend)", "Siempre que rmr89 esté informado en Excel", "`ALERTA` · Registra puntaje fuera de rango", "rmr_rules.py:419-421", "RMR-CAL-013", "Activa"),
            ("rmr89.CAL.1", "Descuadre en RMR'89: valor en Excel vs suma de 5 sub-ratings registrados", "Revisión Excel (Backend)", "Siempre que rmr89 esté informado en Excel", "`ALERTA` · Registra descuadre aritmético (> 0.5)", "rmr_rules.py:422-424", "RMR-CAL-014", "Activa"),
            ("rmr89.TRN.1", "Cálculo reactivo y clasificación cualitativa de clase de roca en frontend", "Grilla UI (Capa C / Implícita)", "Al ingresar o recalcular parámetros en fila", "Estructural · Cálculo automático reactivo", "formulaEngine.ts:106-112, 185", "RMR-TRN-001", "Activa"),
        ],
        "brechas": [
            "Clasificación cualitativa estándar: Clase I Muy Buena (81-100), Clase II Buena (61-80), Clase III Regular (41-60), Clase IV Mala (21-40), Clase V Muy Mala (<21).",
        ],
        "verificar": [
            "Diferencias sistemáticas entre RMR'76 y RMR'89 en el macizo rocoso del yacimiento.",
        ]
    },
]

