# scripts/generate_06_catalog.py
# -*- coding: utf-8 -*-
"""
Ensamblador automático para 06_CRUCE_GENERAL_Y_EOH.md.
Combina data_06_sheets.py y data_06_fichas.py produciendo el catálogo oficial
con estructura de 8 hojas por variable cruzada, tabla de 10 columnas,
fichas atómicas completas, brechas comprobadas y control de decisiones.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from data_06_sheets import SHEETS
from data_06_fichas import FICHAS

OUTPUT_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "catalogo_reglas", "06_CRUCE_GENERAL_Y_EOH.md"))


def generate():
    with open(OUTPUT_FILE, "w", encoding="utf-8") as out:
        # 1. Header
        out.write("# MÓDULO 6: CRUCE GENERAL Y EOH — HOJAS POR VARIABLE CRUZADA\n\n")
        out.write("> **Documento:** `06_CRUCE_GENERAL_Y_EOH.md`  \n")
        out.write("> **Versión:** 2.5 (reestructurado por hojas de variable cruzada, fichas atómicas, decisiones de negocio D0-D9 y consideración de nuevas reglas)  \n")
        out.write("> **Ámbito:** Integridad espacial y cierre de perforación (*End of Hole* — EOH), cruce cuádruple entre Collar, Survey, Logueo General (LGG) y Logueo Estructural (LG EST), reglas de ausencia, integridad jerárquica y consistencia multiproyecto.  \n")
        out.write("> **Fuente de verdad:** Código fuente del sistema (`eoh_rules.py`, `rules.py`, `collar_survey_reader.py`, `ddh_excel_exporter.py`, `qaQcRules.ts`, `mandatoryRules.ts`, `models.py`). No se emplearon documentos `.md` externos.  \n\n")
        out.write("---\n\n")

        # RESUMEN DE CAMBIOS
        out.write("## RESUMEN DE CAMBIOS RESPECTO A LA VERSIÓN 2.0\n\n")
        out.write("1. **Reorganización por Variable Cruzada:** Se sustituyó el listado plano de fichas por 8 hojas específicas organizadas por campo de cruce (`collar_eoh`, `survey_max_depth`, `lgg_max_a`, `est_max_depth`, `rmr_taladro`, `collar_taladro`, `survey_taladro`, `proyecto_campana`).\n")
        out.write("2. **Matriz de 10 Columnas por Fila:** Cada manifestación técnica cuenta con sus 10 columnas obligatorias, declarando explícitamente su mecanismo real, condición de disparo, severidad, ficha atómica asociada y casillas de decisión.\n")
        out.write("3. **Separación Atómica Estricta:** Se independizaron reglas que antes se documentaban agrupadas: `R301` (cruce cuádruple de cotas), `R302` (ausencia de Collar), `R303` (ausencia de Survey), `R304` (EOH no numérico), `R305` (Survey sin lecturas numéricas), `R306` (Collar duplicado discrepante), `R307` (taladro huérfano sin LGG), `R216` / `R216_A` (profundidad estructural excede LGG) y `R159` (consistencia de proyecto).\n")
        out.write("4. **Incorporación de Fichas Informativas D8 y D4:** Se agregaron las fichas `EOH-INF-001` (inventario informativo de taladros presentes solo en Collar/Survey sin LGG) y `EOH-INF-002` (normalización de campaña única desde corridas LGG para suprimir falsos rótulos).\n")
        out.write("5. **Tabla 'Considerar nuevas reglas':** Incorporada al pie de cada una de las 8 hojas de variable con 9 columnas y opción `[ ] Falta enunciar bien` para registrar sugerencias geológicas en proceso de formulación.\n")
        out.write("6. **Centralización de Decisiones:** Las tablas de manifestaciones del Apéndice A eliminaron la columna de decisión; la decisión se toma exclusivamente en las tablas de la Sección 3.\n\n")
        out.write("---\n\n")

        # 1. CÓMO USAR ESTE DOCUMENTO
        out.write("## 1. CÓMO USAR ESTE DOCUMENTO\n\n")
        out.write("- **Una hoja por variable cruzada:** Cada hoja reúne exhaustivamente todas las reglas que evalúan esa variable técnica (obligatoriedad, cotas límite, unicidad, integridad referencial y cruces con otros módulos).\n")
        out.write("- **Una fila = una regla en una capa:** Permite auditar y decidir independientemente sobre el backend (`Revisión Excel`) y el frontend (`Motor QAQC`).\n")
        out.write("- **Decisión en cada fila:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, detalle el motivo en **Comentario**.\n")
        out.write("- **Filas 'Decisión en ...':** Indican que la regla afecta a múltiples variables y su decisión se centraliza en la hoja principal para evitar decisiones contradictorias.\n")
        out.write("- **Fichas del Apéndice A:** Detalle técnico completo (condición exacta, mensajes literales, código fuente y tests de verificación).\n\n")

        out.write("### Leyenda de Componentes y Mecanismos\n\n")
        out.write("| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |\n")
        out.write("| :--- | :--- | :--- |\n")
        out.write("| **Revisión Excel (Backend)** | `CrossModule_EOHRule` (`eoh_rules.py`) | Se ejecuta al procesar lotes de importación o auditoría general. Emite reporte consolidado (`ALERTA` / `VACIO` / `INFO`). |\n")
        out.write("| **Motor QAQC (Frontend)** | `qaQcRules.ts` / `mandatoryRules.ts` | Se ejecuta reactivamente en memoria en el navegador. `CRITICA` y `VACIO` bloquean el guardado; `ADVERTENCIA` notifica pero permite guardar. |\n")
        out.write("| **Base de Datos (SQL Server)** | `models.py` / `dbo.Collar`, `dbo.Survey`, `dbo.LogueoGeneral` | Restricciones de integridad referencial, tipos de datos y `NOT NULL`. |\n")
        out.write("| **Exportador Reporte Excel** | `ddh_excel_exporter.py` | Genera la pestaña `Cruce Collar-Survey` si al menos un archivo fue provisto (`D7`). |\n")
        out.write("| **Auditoría Estructural (Backend)** | `LogueoEstructuralRule` (`est_rules.py`) | Audita que ninguna discontinuidad supere el avance máximo del sondaje en LGG. |\n\n")

        out.write("### Criterio de Vacío y Tolerancia Paramétrica\n\n")
        out.write("- **Tolerancia Paramétrica EOH:** Fijada en `0.05` metros (5 centímetros) tanto en backend (`TOLERANCIA_EOH_METROS = 0.05`) como en frontend (`qaQcRules.ts:160`). Toda discrepancia absoluta menor o igual a 5 cm es aceptada como concordante.\n")
        out.write("- **Criterio de Vacío:** En `collar_eoh`, el valor `0` y `-1` cuentan como **vacío** (`isBlankOrZero` en `mandatoryRules.ts:352`). En `survey_max_depth`, el valor `0.0` es una cota admisible de inicio de pozo, mientras que `-1` y celdas no numéricas cuentan como vacío (`isBlank`).\n\n")

        out.write("### Rutas de los Archivos Citados\n\n")
        out.write("| Nombre corto | Ruta en el repositorio |\n")
        out.write("| :--- | :--- |\n")
        out.write("| `eoh_rules.py` | [backend/app/core/engine/rules/eoh_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/eoh_rules.py) |\n")
        out.write("| `rules.py` | [backend/app/core/rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules.py) |\n")
        out.write("| `est_rules.py` | [backend/app/core/engine/rules/est_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py) |\n")
        out.write("| `collar_survey_reader.py` | [backend/app/core/adapters/excel/collar_survey_reader.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/collar_survey_reader.py) |\n")
        out.write("| `ddh_excel_exporter.py` | [backend/app/services/ddh_excel_exporter.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/services/ddh_excel_exporter.py) |\n")
        out.write("| `qaQcRules.ts` | [frontend/src/utils/qaQcRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts) |\n")
        out.write("| `mandatoryRules.ts` | [frontend/src/utils/mandatoryRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts) |\n")
        out.write("| `models.py` | [backend/app/models.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py) |\n\n")
        out.write("---\n\n")

        # 2. MATRIZ GENERAL DE VALIDACIÓN CRUZADA
        out.write("## 2. MATRIZ GENERAL DE VALIDACIÓN CRUZADA Y CAMPOS EVALUADOS\n\n")
        out.write("### Tabla de Presencia Requerida y Obligatoriedad por Variable Cruzada\n\n")
        out.write("| Variable / Campo Cruzado | Regla Backend (código:línea) | Restricción BD | Frontend QAQC | Severidad | ¿0 y -1 cuentan como vacío? | Decisión |\n")
        out.write("| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n")
        out.write("| `collar_eoh` (Profundidad EOH Collar) | `eoh_rules.py:211-224` (`R304`) | `NOT NULL` (`dbo.Collar.ProfundidadTotal`) | `mandatoryRules.ts:352` | `VACIO` / `CRITICA` | 0 SÍ (`isBlankOrZero`), -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |\n")
        out.write("| `survey_max_depth` (Máxima profundidad Survey) | `eoh_rules.py:258-271` (`R305`) | `NOT NULL` (`dbo.Survey.ProfundidadMedida`) | `mandatoryRules.ts:55-61` | `VACIO` / `CRITICA` | 0 NO (cota válida), -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |\n")
        out.write("| `lgg_max_a` (Avance acumulado LGG) | `eoh_rules.py:108-132` (`R307`) | `NOT NULL` (`dbo.LogueoGeneral.A`) | `mandatoryRules.ts:40-45` | `ALERTA` / `CRITICA` | 0 SÍ (avance > 0 requerido), -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |\n")
        out.write("| `est_max_depth` (Profundidad Estructural) | `est_rules.py:230-235` (`R216`) | `NOT NULL` (`dbo.LogueoEstructural.Profundidad`) | `qaQcRules.ts:413-431` | `ALERTA` / `CRITICA` | 0 NO, -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |\n")
        out.write("| `rmr_taladro` (Taladro en RMR) | `eoh_rules.py:119-132` (`R307`) | Contexto de validación | N/A (batch backend) | `ALERTA` | N/A (texto) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |\n")
        out.write("| `collar_taladro` (Taladro en Collar) | `eoh_rules.py:176-189` (`R302`) | `NOT NULL` (`dbo.Sondajes.Taladro`) | `mandatoryRules.ts:34` | `ALERTA` / `CRITICA` | N/A (texto) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |\n")
        out.write("| `survey_taladro` (Taladro en Survey) | `eoh_rules.py:241-254` (`R303`) | `NOT NULL` (`dbo.Survey.Taladro`) | `mandatoryRules.ts:55` | `ALERTA` / `CRITICA` | N/A (texto) | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |\n")
        out.write("| `proyecto_campana` (Proyecto / Campaña) | `rules.py:632-636` (`R159`) | `NULL` (`dbo.Sondajes.Proyecto`) | `mandatoryRules.ts:35` | `ALERTA` / `CRITICA` | 0 SÍ (en campaña), -1 SÍ | [x] Mantener<br>[ ] Modificar<br>[ ] Eliminar |\n\n")

        out.write("### Avance de Revisión por Variable Cruzada\n\n")
        out.write("| Variable Cruzada | Filas Totales | Decididas | Pendientes | Por Verificar | Estado |\n")
        out.write("| :--- | ---: | ---: | ---: | ---: | :--- |\n")
        for s in SHEETS:
            tot = len(s["rows"])
            out.write(f"| `{s['key']}` ({s['title']}) | {tot} | 0 | {tot} | {len(s['verificar'])} | Pendiente |\n")
        out.write("\n---\n\n")

        # 3. HOJAS POR VARIABLE CRUZADA
        out.write("## 3. HOJAS POR VARIABLE CRUZADA\n\n")

        current_grp = ""
        for s in SHEETS:
            if s["group"] != current_grp:
                current_grp = s["group"]
                out.write(f"### {current_grp}\n\n")

            out.write(f"#### `{s['key']}` — {s['title']}\n\n")
            out.write(f"- **Columna en BD:** `{s['bd_col']}` · **Tipo:** `{s['bd_tipo']}` · **Nulable en BD:** {s['bd_null']} · **Origen del valor:** {s['origen']}\n")
            out.write(f"- **Avance:** 0 de {len(s['rows'])} decididas\n\n")

            # Tabla de 10 columnas
            out.write("| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |\n")
            out.write("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n")
            for r in s["rows"]:
                rid, que, donde, cuando, sev, cod, ficha, est = r
                if "Decisión en" in est:
                    dec = est
                    est_clean = "Referencia"
                else:
                    dec = "[ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda"
                    est_clean = est
                out.write(f"| `{rid}` | {que} | {donde} | {cuando} | {sev} | {cod} | {ficha} | {est_clean} | {dec} |  |\n")
            out.write("\n")

            # Brechas
            out.write("**Brechas (solo hechos, sin decisión):**\n")
            for b in s["brechas"]:
                out.write(f"- {b}\n")
            out.write("- Comentario: \n\n")

            # Por verificar
            out.write("**Por verificar:**\n")
            for v in s["verificar"]:
                out.write(f"- {v}\n")
            out.write("\n")

            # Considerar nuevas reglas
            out.write("**Considerar nuevas reglas:**\n")
            out.write("| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |\n")
            out.write("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n")
            out.write("| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |\n\n")
            out.write("---\n\n")

        # APÉNDICE A: FICHAS ATÓMICAS
        out.write("## APÉNDICE A: CATÁLOGO DE FICHAS ATÓMICAS\n\n")
        out.write("> Este apéndice contiene la especificación atómica detallada de las 11 fichas técnicas de Cruce General y EOH.\n")
        out.write("> Las decisiones de aceptación, modificación o descarte se toman exclusivamente en las tablas de la Sección 3.\n\n")
        out.write("---\n\n")

        for f in FICHAS:
            out.write(f"### {f['id']}: {f['title']}\n\n")
            out.write(f"**Usado en filas de hoja:** {f['usado_en']}\n\n")

            out.write("**1. Identificación y Columnas**\n")
            out.write(f"- **Columna Principal:** `{f['col_principal']}`\n")
            out.write(f"- **Columnas Relacionadas:** `{f['cols_relacionadas']}`\n")
            out.write(f"- **Tipo de Regla:** {f['tipo_regla']}\n")
            out.write(f"- **Celda(s) donde se Muestra el Error:** {f['celdas_error']}\n\n")

            out.write("**2. Definición Global y Dependencias**\n")
            out.write(f"- **Descripción:** {f['descripcion']}\n")
            out.write(f"- **Dependencias:** {f['dependencias']}\n")
            out.write(f"- **Estado Actual:** {f['estado_actual']}\n\n")

            out.write("**3. Tabla de Manifestaciones por Capa**\n\n")
            out.write("| Capa | Archivo : Línea | Función / Componente | Severidad | Condición / Umbral Exacto | Mensaje Literal al Usuario | Efecto Real | Relación con la Regla |\n")
            out.write("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n")
            for m in f["manifestaciones"]:
                capa, loc_str, loc_link, func, sev, cond, msg, ef, rel = m
                out.write(f"| **{capa}** | [{loc_str}]({loc_link}) | `{func}` | `{sev}` | `{cond}` | {msg} | {ef} | **{rel}** |\n")
            out.write("\n")

            out.write("**4. Relacionadas (no equivalentes)**\n")
            for r in f["relacionadas"]:
                out.write(f"- {r}\n")
            out.write("\n")

            out.write("**5. Tests que la Cubren**\n")
            for t in f["tests"]:
                capa_t, loc_t, link_t, desc_t = t
                out.write(f"- *{capa_t}:* [{loc_t}]({link_t}) — {desc_t}\n")
            out.write("\n")

            out.write("**6. Control de Cambios**\n")
            for c in f["control_cambios"]:
                out.write(f"- {c}\n")
            out.write("\n")

            out.write(f"**7. Decisiones Acopladas:** {f['decisiones_acopladas']}\n\n")
            out.write("---\n\n")

        # APÉNDICE B: BRECHAS DETECTADAS
        out.write("## APÉNDICE B: BRECHAS DETECTADAS (HECHOS VERIFICADOS)\n\n")
        out.write("1. **Asimetría de Severidad en Cruce EOH (`R301` vs `COLLAR_EOH_DISCREPA_LGG`):** En backend, una discrepancia mayor a 0.05m emite `ALERTA` (`eoh_rules.py:357`), lo cual permite completar la auditoría y generar reportes. En frontend, emite `ADVERTENCIA` (`qaQcRules.ts:145`) permitiendo guardar, pero si la lectura de Survey excede EOH oficial (`SURVEY_DEPTH_EXCEDE_EOH`), el frontend escala a `CRITICA` (`qaQcRules.ts:130`) y bloquea el guardado en modal.\n")
        out.write("2. **Omisión de Lecturas Intermedias Nulas en Survey (`R305`):** La regla `R305` solo se dispara si el 100% de las filas de Survey para un taladro carecen de profundidad numérica (`eoh_rules.py:255-256`). Filas individuales con `Depth` nulo intercaladas entre lecturas válidas son omitidas silenciosamente por el lector Excel sin alertar al usuario.\n")
        out.write("3. **Asimetría en Exceso de Profundidad Estructural (`R216` vs `STRUCT_PROFUNDIDAD_HUERFANA`):** En backend, si una estructura supera la profundidad máxima perforada en LGG, `R216` emite `ALERTA` no bloqueante (`est_rules.py:235`). En la interfaz web, cualquier estructura sin tramo de corrida válido en LGG dispara `STRUCT_PROFUNDIDAD_HUERFANA` con severidad `CRITICA` (`qaQcRules.ts:414`), impidiendo la persistencia en base de datos.\n")
        out.write("4. **Inexistencia de Validación de Proyectos en Tiempo Real (`R159`):** La regla `R159` está catalogada en backend (`rules.py:633`), pero no existe un motor de contrastación cruzada en el frontend ni una tabla foránea `cat.Proyectos` en SQL Server que verifique si el proyecto digitado pertenece al catálogo autorizado de operaciones.\n")
        out.write("5. **Operación Desacoplada sin Alerta de Archivo Faltante (`D0`):** Si el usuario no suministra los archivos de Collar o Survey, el sistema asigna el estado `NO_CARGADO` y suprime cualquier anomalía por taladro faltante, lo que podría permitir el cierre prematuro de sondajes sin verificar su trayectoria espacial.\n\n")
        out.write("---\n\n")

        # COBERTURA DEL MÓDULO
        out.write("## COBERTURA DEL MÓDULO Y VALIDACIÓN DE INTEGRIDAD\n\n")
        out.write("### Códigos Backend Mapeados\n\n")
        out.write("| Código Backend | Nombre de la Regla | Ficha Atómica Asociada | Cobertura en Catálogo |\n")
        out.write("| :--- | :--- | :--- | :--- |\n")
        out.write("| `R301` | Consistencia de Profundidad Final (EOH) | `EOH-CRU-001` | Completa (100%) |\n")
        out.write("| `R302` | No existe Collar para taladro en LGG | `EOH-CRU-002` | Completa (100%) |\n")
        out.write("| `R303` | No existe Survey para taladro en LGG | `EOH-CRU-003` | Completa (100%) |\n")
        out.write("| `R304` | Profundidad final EOH vacía en Collar | `EOH-CRU-004` | Completa (100%) |\n")
        out.write("| `R305` | Survey sin profundidades numéricas | `EOH-CRU-005` | Completa (100%) |\n")
        out.write("| `R306` | Collar duplicado con EOH discrepante | `EOH-CRU-006` | Completa (100%) |\n")
        out.write("| `R307` | Taladro huérfano sin LGG | `EOH-CRU-007` | Completa (100%) |\n")
        out.write("| `R216` | Profundidad estructural excede LGG | `EOH-CRU-008` | Completa (100%) |\n")
        out.write("| `R216_A` | Cota 'a' estructural excede LGG | `EOH-CRU-008` | Completa (100%) |\n")
        out.write("| `R159` | Proyecto no registrado o discrepante | `CRU-GEN-001` | Completa (100%) |\n\n")

        out.write("### Decisiones Arquitectónicas Implementadas\n\n")
        out.write("| Decisión | Descripción Técnica | Ubicación en Código |\n")
        out.write("| :--- | :--- | :--- |\n")
        out.write("| `D0` | Modo desacoplado ante ausencia de archivos Collar o Survey | `eoh_rules.py:170-172, 235-237` |\n")
        out.write("| `D1a` | Alerta explícita por taladro ausente en archivo provisto (`R302`, `R303`) | `eoh_rules.py:174-189, 239-254` |\n")
        out.write("| `D1b` | Registro de anomalía `VACIO` ante celda no numérica (`R304`, `R305`) | `eoh_rules.py:209-224, 256-271` |\n")
        out.write("| `D2` | Suspensión de evaluación ante duplicados discrepantes en Collar (`R306`) | `eoh_rules.py:191-207` |\n")
        out.write("| `D3` | LGG como lista maestra jerárquica del proyecto; alerta huérfanos (`R307`) | `eoh_rules.py:104-133` |\n")
        out.write("| `D4` | Normalización e inferencia de campaña única desde corridas LGG | `eoh_rules.py:19-46, 157-160` |\n")
        out.write("| `D7` | Creación condicional de hoja Excel `Cruce Collar-Survey` en reporte | `ddh_excel_exporter.py:29-80` |\n")
        out.write("| `D8` | Inventario informativo de taladros presentes solo en Collar/Survey | `eoh_rules.py:365-388` |\n")
        out.write("| `D9` | Estructuración de metadata diagnóstica `cruce_collar_survey` | `eoh_rules.py:75-102, 389` |\n")

    print(f"Catálogo generado con éxito: {OUTPUT_FILE}")


if __name__ == "__main__":
    generate()

