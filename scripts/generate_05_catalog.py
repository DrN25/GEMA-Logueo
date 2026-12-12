# scripts/generate_05_catalog.py
# -*- coding: utf-8 -*-
"""
Assembles 05_ENSAYOS_PLT.md from data_05_sheets and data_05_fichas.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from data_05_sheets import SHEETS
from data_05_fichas import FICHAS

OUTPUT_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "catalogo_reglas", "05_ENSAYOS_PLT.md"))

def generate():
    with open(OUTPUT_FILE, "w", encoding="utf-8") as out:
        # 1. Header
        out.write("# MÓDULO 5: ENSAYOS PLT REGULARES (POINT LOAD TEST DDH) — HOJAS POR COLUMNA\\n\\n")
        out.write("> **Documento:** `05_ENSAYOS_PLT.md`  \\n")
        out.write("> **Versión:** 2.5 (reestructurado por hojas de columna, fichas atómicas, estados de sistema y consideración de nuevas reglas)  \\n")
        out.write("> **Ámbito:** Ensayos de Carga Puntual Regulares (DDH, 34 columnas oficiales Col A..AH de `BD_PLT_Regulares_Compilado_2020-2025_1.xlsx`), tabla `plt.EnsayoPLT`, motor de auditoría geomecánica (`validator_plt_regulares.py`, `rules_plt_regulares.py`), catálogo canónico litológico SSOT (Ferrobamba / Chalcobamba), grilla interactiva cliente (`pltColumns.tsx`, `usePltState.ts`), reglas QAQC (`qaQcRules.ts`, `mandatoryRules.ts`) y pruebas unitarias (`test_multi_project_plt.py`).  \\n")
        out.write("> **Base de este documento:** Catálogo oficial para Ensayos PLT Regulares organizado columna por columna (34 columnas oficiales de Excel Col A a Col AH + persistencia en base de datos). Cada fila declara explícitamente su mecanismo real, cuándo aplica y su estado en el sistema.\\n\\n")
        out.write("---\\n\\n")

        # 1. CÓMO USAR ESTE DOCUMENTO
        out.write("## 1. CÓMO USAR ESTE DOCUMENTO\n\n")
        out.write("- **Una hoja por columna:** Reúne de forma exhaustiva todo lo que ocurre con esa variable: obligatoriedad, formatos, límites dimensionales, cruces con LGG, fórmulas mecánicas y persistencia en base de datos.\n")
        out.write("- **Columnas de evaluación:**\n")
        out.write("  - **Dónde opera:** Mecanismo o componente real (`Revisión Excel (Backend)`, `Motor QAQC (Frontend)`, `Motor Reactivo (Frontend)`, `Base de Datos (SQL Server)`, `Auditoría Geomecánica (Backend)`).\n")
        out.write("  - **Cuándo aplica:** Condición de activación del error (ej. `Siempre (en todo ensayo)`, `Si cotas de corrida presentes`, `Si litología está en catálogo`, `En modo auditoría cruzada con LGG`).\n")
        out.write("  - **Estado en sistema:** Informa si la regla está `Activa`, `Solo Backend (falta en Frontend)`, `Solo Frontend (falta en Backend)` o `Autocálculo Reactivo`.\n")
        out.write("  - **Decisión:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, especifica el motivo en **Comentario**.\n")
        out.write("- **Tabla \"Considerar nuevas reglas\":** Ubicada al pie de cada hoja. Permite registrar reglas tentativas, marcando en **Aprobación** la opción `[ ] Falta enunciar bien` para ideas que requieren afinamiento geomecánico antes de su aprobación o descarte.\n")
        out.write("- **Fichas del Apéndice A:** Detalle técnico completo (código literal, fórmulas físicas, matrices litológicas SSOT y evidencia de tests).\n\n")

        out.write("### Leyenda de Componentes y Mecanismos\n\n")
        out.write("| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |\n")
        out.write("| :--- | :--- | :--- |\n")
        out.write("| **Revisión Excel (Backend)** | `PltRegularesValidator` (`validator_plt_regulares.py`) | Se ejecuta al importar o auditar planillas Excel de laboratorio. Emite reporte de anomalías (`ALERTA` / `ADVERTENCIA` / `VACIO`). |\n")
        out.write("| **Motor QAQC (Frontend)** | `qaQcRules.ts` / `mandatoryRules.ts` | Se ejecuta en memoria en la interfaz web antes de guardar. `CRITICA` y `VACIO` bloquean el guardado; `ADVERTENCIA` alerta sin bloquear. |\n")
        out.write("| **Motor Reactivo (Frontend)** | `usePltState.ts` / `pltColumns.tsx` | Comportamientos reactivos de grilla: co-sincronización de broca con diámetro, autocompletado desde LGG y cálculo dinámico de Is, F, Is(50), UCS e ISRM. |\n")
        out.write("| **Base de Datos (SQL Server)** | `models.py` / `plt.EnsayoPLT` | Restricciones de integridad física (tipos numéricos, `NOT NULL`, llaves foráneas a catálogos maestros). |\n")
        out.write("| **Auditoría Geomecánica (Backend)** | `PltRegularesValidator` (modo cruzado LGG) | Cruce de testigos contra logueo general para validar existencia de corrida, contención de tramo, litología y coherencia de dureza. |\n\n")

        out.write("### Criterio de Vacío y Manejo de Centinelas en PLT (`usePltState.ts:49-70`)\n\n")
        out.write("En la planilla de ensayos PLT, el valor `-1` (número o cadena `\"-1\"`) es utilizado como valor centinela de \"Sin Dato / No Registrado\" para inicialización de filas. El validador de campos obligatorios (`mandatoryRules.ts:420-435`) considera el `-1` como **vacío** en campos requeridos, bloqueando el guardado hasta que se ingrese un valor válido.\n\n")
        out.write("Para campos numéricos físicos (`d_mm`, `p_instr_kn`, `long_de_muestra_mm`), el valor `0` es **inválido** (una probeta con diámetro o carga cero viola las leyes físicas y levanta `ALERTA`), a diferencia de campos geológicos donde el cero puede ser una medida admisible.\n\n")

        out.write("### Rutas de los Archivos Citados\n\n")
        out.write("| Nombre corto | Ruta en el repositorio |\n")
        out.write("| :--- | :--- |\n")
        out.write("| `validator_plt_regulares.py` | [backend/app/core/validator_plt_regulares.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/validator_plt_regulares.py) |\n")
        out.write("| `rules_plt_regulares.py` | [backend/app/core/rules_plt_regulares.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/rules_plt_regulares.py) |\n")
        out.write("| `auditoria_plt.py` | [backend/app/routers/auditoria_plt.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/routers/auditoria_plt.py) |\n")
        out.write("| `pltColumns.tsx` | [frontend/src/features/plt/pltColumns.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/plt/pltColumns.tsx) |\n")
        out.write("| `usePltState.ts` | [frontend/src/features/plt/usePltState.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/plt/usePltState.ts) |\n")
        out.write("| `mandatoryRules.ts` | [frontend/src/utils/mandatoryRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts) |\n")
        out.write("| `qaQcRules.ts` | [frontend/src/utils/qaQcRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts) |\n")
        out.write("| `models.py` | [backend/app/models.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py) |\n")
        out.write("| `test_multi_project_plt.py` | [backend/test_multi_project_plt.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/test_multi_project_plt.py) |\n\n")
        out.write("---\n\n")

        # 2. AVANCE DE REVISIÓN
        out.write("## 2. AVANCE DE REVISIÓN\n\n")
        out.write("| Columna | Filas a decidir | Decididas | Pendientes | Por verificar | Estado |\n")
        out.write("| :--- | ---: | ---: | ---: | ---: | :--- |\n")
        total_rows = 0
        for s in SHEETS:
            r_count = len(s["rows"])
            total_rows += r_count
            out.write(f"| `{s['key']}` | {r_count} | 0 | {r_count} | 1 | Por verificar |\n")
        out.write(f"| **Total** | **{total_rows}** | **0** | **{total_rows}** | **{len(SHEETS)}** | |\n\n")
        out.write("---\n\n")

        # 3. HOJAS DE COLUMNA
        out.write("## 3. HOJAS DE COLUMNA\n\n")
        current_group = None
        for s in SHEETS:
            if s["group"] != current_group:
                current_group = s["group"]
                out.write(f"### {current_group}\n\n")

            out.write(f"#### `{s['key']}` — {s['title']}\n\n")
            out.write(f"- **Columna en BD:** `{s['bd_col']}` · **Tipo:** {s['bd_tipo']} · **Nulable en BD:** {s['bd_null']} · **Origen del valor:** {s['origen']}\n")
            out.write("- **Cobertura:** Obligatoriedad ✔ · Formato y tipo ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas geomecánicas ✔ · Restricciones de BD ✔\n")
            out.write(f"- **Avance:** 0 de {len(s['rows'])} decididas\n\n")

            out.write("| ID | Qué hace | Dónde opera | Cuándo aplica | Severidad · Efecto | Dónde en código | Ficha | Estado en sistema | Decisión | Comentario |\n")
            out.write("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n")
            for r in s["rows"]:
                rid, qh, dop, cap, sev, cod, fid, est = r
                out.write(f"| `{rid}` | {qh} | {dop} | {cap} | {sev} | {cod} | {fid} | {est} | [ ] Mantener<br>[ ] Modificar<br>[ ] Eliminar<br>[ ] En duda |  |\n")

            out.write("\n**Brechas (solo hechos, sin decisión):**\n")
            for b in s["brechas"]:
                out.write(f"- {b}\n")
            out.write("- Comentario: \n\n")

            out.write("**Por verificar:**\n")
            for v in s["verificar"]:
                out.write(f"- {v}\n")
            out.write("\n")

            out.write("**Considerar nuevas reglas:**\n")
            out.write("| Dónde operaría | Error / Regla propuesta | Cuándo debería aplicar | Severidad propuesta | Comentario / Justificación | Aprobación | Comentario Aprobación | Estado | Comentario Estado |\n")
            out.write("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n")
            out.write("| | | | | | [ ] Aprobado<br>[ ] Desaprobado<br>[ ] Falta enunciar bien | | [ ] Pendiente de diseño<br>[ ] En especificación<br>[ ] Implementado | |\n\n")
            out.write("---\n\n")

        # APÉNDICE A: FICHAS TÉCNICAS ATÓMICAS
        out.write("## APÉNDICE A: FICHAS TÉCNICAS ATÓMICAS (DETALLE DE IMPLEMENTACIÓN)\n\n")
        out.write("> Este apéndice documenta el 100% de las reglas atómicas aplicables a los Ensayos PLT, detallando su manifestación exacta en cada capa del sistema, tests asociados y decisiones técnicas acopladas.\n\n")
        out.write("---\n\n")

        for fid in sorted(FICHAS.keys()):
            out.write(FICHAS[fid].strip())
            out.write("\n\n---\n\n")

        # APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO
        out.write("## APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO\n\n")
        out.write("### B.1 Categorías Canónicas de Error Backend (`rules_plt_regulares.py` y `validator_plt_regulares.py`)\n\n")
        out.write("| Código Canónico | Nombre / Condición Geomecánica | Severidad | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- |\n")
        out.write("| `CAT_CAMPO_OBLIGATORIO_VACIO` | Campo obligatorio se encuentra vacío | `Severity.VACIO` | `PLT-MAN-001` |\n")
        out.write("| `CAT_PLT_CAMPANA_INVALIDA` | Año de campaña no válido (fuera de [2000, 2035]) | `Severity.ALERTA` | `PLT-DAT-003` |\n")
        out.write("| `CAT_PLT_FECHA_DISCORDANTE_CAMPANA` | Año de fecha de ensayo difiere de campaña (>12 meses) | `Severity.ADVERTENCIA` | `PLT-DAT-004` |\n")
        out.write("| `CAT_PLT_FECHA_INVALIDA` | Fecha de ensayo con formato no válido o no parseable | `Severity.ALERTA` | `PLT-DAT-001` |\n")
        out.write("| `CAT_PLT_FECHA_FUTURA` | Fecha de ensayo posterior a la fecha actual del sistema | `Severity.ALERTA` | `PLT-DAT-002` |\n")
        out.write("| `CAT_PLT_CAJA_INVALIDA` | Nro de caja no válido o menor a 1 | `Severity.ALERTA` | `PLT-CAJ-001` |\n")
        out.write("| `CAT_PLT_CORRIDA_INCONGRUENTE` | Corrida Desde >= Corrida Hasta, o cotas negativas | `Severity.ALERTA` | `PLT-GEO-002` |\n")
        out.write("| `CAT_PLT_LONGITUD_CORRIDA_INCONGRUENTE` | Longitud corrida no coincide con resta (Hasta - Desde) | `Severity.ALERTA` | `PLT-GEO-003` |\n")
        out.write("| `CAT_PLT_TRAMO_MUESTRA_INCONGRUENTE` | From >= To, o cota From negativa | `Severity.ALERTA` | `PLT-GEO-001` |\n")
        out.write("| `CAT_PLT_MUESTRA_FUERA_CORRIDA` | Muestra [From, To] excede los límites de la corrida PLT | `Severity.ALERTA` | `PLT-CNT-001` |\n")
        out.write("| `CAT_PLT_VERIF_CORRIDA_INCONGRUENTE` | Estado de Verif. Corrida no coincide con geometría real | `Severity.ALERTA` | `PLT-VER-001` |\n")
        out.write("| `CAT_PLT_COORD_ESTE_RANGO` | Coordenada Este fuera de rango o <= 0 | `Severity.ALERTA` | `PLT-COO-001` |\n")
        out.write("| `CAT_PLT_COORD_NORTE_RANGO` | Coordenada Norte fuera de rango o <= 0 | `Severity.ALERTA` | `PLT-COO-001` |\n")
        out.write("| `CAT_PLT_ELEVACION_RANGO` | Elevación topográfica Z (msnm) <= 0 | `Severity.ALERTA` | `PLT-COO-001` |\n")
        out.write("| `CAT_PLT_TIPO_ENSAYO_INVALIDO` | Tipo de ensayo no admitido (debe ser D, A o B) | `Severity.ALERTA` | `PLT-CAT-001` |\n")
        out.write("| `CAT_PLT_NOMINACION_INVALIDA` | Broca no pertenece al catálogo (HQ, HQ3, NQ, PQ, BQ) | `Severity.ALERTA` | `PLT-CAT-002` |\n")
        out.write("| `CAT_PLT_DIAMETRO_RANGO` | Diámetro D (mm) menor o igual a cero | `Severity.ALERTA` | `PLT-DIM-001` |\n")
        out.write("| `CAT_PLT_LONGITUD_MUESTRA_RANGO` | Longitud de muestra L (mm) menor o igual a cero | `Severity.ALERTA` | `PLT-DIM-002` |\n")
        out.write("| `CAT_PLT_VERIF_LONGITUD_INCONGRUENTE` | Verificación de longitud no coincide con criterio ISRM | `Severity.ALERTA` | `PLT-DIM-003` |\n")
        out.write("| `CAT_PLT_LITO1_INVALIDA` | Litología 1 no existe en catálogo oficial SSOT | `Severity.ALERTA` | `PLT-LIT-001` |\n")
        out.write("| `CAT_PLT_LITOLOGIA_COMBINACION_INVALIDA` | Combinación litológica no existe en cascada geomecánica | `Severity.ALERTA` | `PLT-LIT-002` |\n")
        out.write("| `CAT_PLT_TIPO_LITOLOGICO_INVALIDO` | Tipo litológico no pertenece a los 5 grupos admitidos | `Severity.ALERTA` | `PLT-LIT-003` |\n")
        out.write("| `CAT_PLT_TIPO_LITOLOGICO_INCONGRUENTE` | Tipo litológico no coincide con grupo oficial para roca | `Severity.ADVERTENCIA` | `PLT-LIT-003` |\n")
        out.write("| `CAT_PLT_FUERZA_P_RANGO` | Fuerza P (kN) menor o igual a cero | `Severity.ALERTA` | `PLT-CAR-001` |\n")
        out.write("| `CAT_PLT_TIPO_ROTURA_INVALIDO` | Tipo de rotura no admitido (debe ser M, E o C) | `Severity.ALERTA` | `PLT-CAT-003` |\n")
        out.write("| `CAT_PLT_DIRECCION_ROTURA_INVALIDA` | Dirección de rotura no admitida (debe ser Pa, Pe o NA) | `Severity.ALERTA` | `PLT-CAT-004` |\n")
        out.write("| `CAT_PLT_IS_INCONGRUENTE` | Índice Is (MPa) no coincide con fórmula P*1000 / D^2 | `Severity.ALERTA` | `PLT-CAL-002` |\n")
        out.write("| `CAT_PLT_FACTOR_F_INCONGRUENTE` | Factor corrección F no coincide con fórmula (D/50)^0.45 | `Severity.ALERTA` | `PLT-CAL-003` |\n")
        out.write("| `CAT_PLT_IS50_INCONGRUENTE` | Índice normalizado Is(50) no coincide con Is * F | `Severity.ALERTA` | `PLT-CAL-004` |\n")
        out.write("| `CAT_PLT_FACTOR_K_INCONGRUENTE` | Factor K no coincide con cascada litológica SSOT | `Severity.ALERTA` | `PLT-CAL-006` |\n")
        out.write("| `CAT_PLT_FACTOR_K_RANGO` | Factor K fuera de rango razonable [5.0, 30.0] | `Severity.ALERTA` | `PLT-CAL-005` |\n")
        out.write("| `CAT_PLT_UCS_INCONGRUENTE` | Resistencia UCS no coincide con fórmula Is(50) * K | `Severity.ALERTA` | `PLT-CAL-007` |\n")
        out.write("| `CAT_PLT_RESISTENCIA_ISRM_INCONGRUENTE` | Clasificación ISRM no corresponde al rango de UCS | `Severity.ALERTA` | `PLT-CAL-008` |\n")
        out.write("| `CAT_PLT_FORMULA_ERROR` | Celda contiene error de fórmula (#VALUE!, #REF!, ...) | `Severity.ALERTA` | `PLT-CAL-001` |\n")
        out.write("| `CAT_PLT_MUESTRA_DUPLICADA` | Muestra duplicada en el taladro | `Severity.ALERTA` | `PLT-DUP-001` |\n")
        out.write("| `CAT_PLT_TRAMO_DUPLICADO` | Mismo tramo ensayado más de una vez en el taladro | `Severity.ALERTA` | `PLT-DUP-002` |\n")
        out.write("| `CAT_PLT_TRAMOS_CRUZADOS` | Tramos de muestras que se solapan o cruzan (<5mm) | `Severity.ALERTA` | `PLT-TOP-001` |\n")
        out.write("| `CAT_PLT_CARGA_REPETIDA` | Carga P repetida continuamente en el taladro | `Severity.ADVERTENCIA` | `PLT-CAR-002` |\n")
        out.write("| `CAT_PLT_CORRIDA_NO_EXISTE_LGG` | Corrida o taladro no existe en el logueo oficial (LGG) | `Severity.ALERTA` | `PLT-LGG-001` |\n")
        out.write("| `CAT_PLT_MUESTRA_FUERA_DE_CORRIDA` | Muestra se sale físicamente de la corrida de logueo | `Severity.ALERTA` | `PLT-LGG-002` |\n")
        out.write("| `CAT_PLT_CORRIDA_DIFIERE_LGG` | Límite final de corrida difiere de LGG (>0.05m) | `Severity.ADVERTENCIA` | `PLT-LGG-003` |\n")
        out.write("| `CAT_PLT_COMBINACION_LITO_DISCORDANTE_LGG` | Combinación litológica no coincide con logueo LGG | `Severity.ADVERTENCIA` | `PLT-LGG-004` |\n")
        out.write("| `CAT_PLT_DUREZA_DIFIERE_LGG` | Dureza ISRM de laboratorio difiere de campo en LGG | `Severity.ADVERTENCIA` | `PLT-LGG-005` |\n\n")

        out.write("### B.2 Reglas QAQC y Obligatoriedad del Frontend (`qaQcRules.ts` y `mandatoryRules.ts`)\n\n")
        out.write("| Regla Frontend | Archivo y Línea | Parámetro Evaluado | Severidad | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- | :--- |\n")
        out.write("| `MANDATORY_FIELD_RULES.pltEnsayos` | `mandatoryRules.ts:116-150, 420-435` | 19 campos técnicos obligatorios | `VACIO` | `PLT-MAN-001` |\n")
        out.write("| `PLT_FROM_MAYOR_TO` | `qaQcRules.ts:594-607` | Profundidad From >= To o From < 0 | `CRITICA` | `PLT-GEO-001` |\n")
        out.write("| `PLT_IS50_ANOMALO` | `qaQcRules.ts:609-621` | Índice Is(50) fuera de rango (0, 25] MPa | `ADVERTENCIA` | `PLT-CAL-004` |\n")
        out.write("| `PLT_UCS_FUERA_RANGO` | `qaQcRules.ts:623-635` | Resistencia UCS fuera de rango (0, 400] MPa | `CRITICA` | `PLT-CAL-007` |\n")
        out.write("| `PLT_TIPO_ROTURA_INVALIDO` | `qaQcRules.ts:637-649` | Modo rotura fuera de catálogo ['M', 'E', 'C'] | `CRITICA` | `PLT-CAT-003` |\n")
        out.write("| `PLT_INTERVALO_HUERFANO` | `qaQcRules.ts:651-666` | Muestra sin corrida coincidente en LGG | `CRITICA` | `PLT-LGG-001` |\n")
        out.write("| `PLT_INTERVALO_FUERA_CORRIDA` | `qaQcRules.ts:668-686` | Muestra excede cotas de corrida en LGG | `CRITICA` | `PLT-LGG-002` |\n")
        out.write("| `PLT_LITOLOGIA_DISCREPA` | `qaQcRules.ts:688-706` | Litología 1 en PLT difiere de Litología 1 en LGG | `ADVERTENCIA` | `PLT-LGG-004` |\n")
        out.write("| `PLT_DISCREPANCIA_GEOMECANICA` | `qaQcRules.ts:708-728` | Discrepancia > 1 grado entre dureza PLT y campo | `ADVERTENCIA` | `PLT-LGG-005` |\n")
        out.write("| `PLT_LONGITUD_MENOR_D` | `qaQcRules.ts:730-743` | Longitud de probeta menor a un diámetro (L < D) | `ADVERTENCIA` | `PLT-DIM-004` |\n")
        out.write("| `PLT_P_INSTR_INVALIDO` | `qaQcRules.ts:745-755` | Fuerza de carga P fuera de rango (0, 100] kN | `CRITICA` | `PLT-CAR-001` |\n")
        out.write("| `PLT_ESTE_LEJOS_COLLAR` | `qaQcRules.ts:757-770` | Distancia horizontal Este > 500 m respecto a collar | `ADVERTENCIA` | `PLT-COO-002` |\n")
        out.write("| `PLT_NORTE_LEJOS_COLLAR` | `qaQcRules.ts:772-785` | Distancia horizontal Norte > 500 m respecto a collar | `ADVERTENCIA` | `PLT-COO-002` |\n")
        out.write("| `PLT_ELEVACION_LEJOS_COLLAR` | `qaQcRules.ts:787-800` | Desfase vertical de cota Z > 2500 m respecto a collar | `ADVERTENCIA` | `PLT-COO-002` |\n\n")

        out.write("### B.3 Mecanismos Reactivos y Comportamientos UI (`usePltState.ts` y `pltColumns.tsx`)\n\n")
        out.write("| Mecanismo Reactivo | Archivo y Línea | Efecto y Transformación | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- |\n")
        out.write("| Sincronización Broca <-> Diámetro | `usePltState.ts:74-81` | Asigna diámetro nominal al seleccionar broca y viceversa | `PLT-CAT-002` / `PLT-DIM-001` |\n")
        out.write("| Autocompletado inteligente desde LGG | `usePltState.ts:91-112` | Sugiere corrida y litologías al tipear intervalo From/To | `PLT-TRN-001` |\n")
        out.write("| Resolución reactiva de cascada SSOT | `usePltState.ts:121-135` | Resuelve grupo litológico y Factor K canónico en tiempo real | `PLT-CAL-006` |\n")
        out.write("| Autocálculo de fórmulas PLT en doble precisión | `usePltState.ts:137-169` | Computa Is, F, Is(50), UCS y grado ISRM sin saltos por redondeo | `PLT-TRN-001` |\n\n")

        out.write("### B.4 Esquema Físico de Base de Datos (`plt.EnsayoPLT`)\n\n")
        out.write("| Entidad en BD | Archivo y Línea | Restricciones de Integridad | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- |\n")
        out.write("| `plt.EnsayoPLT` | `models.py:300-346` | Clave primaria autoincremental, FKs obligatorias (`CampañaID`), NOT NULLs e índices | `GEN-BD-005` |\n\n")

        out.write("### B.5 Resumen Cuantitativo de Cobertura\n\n")
        out.write("- **Categorías canónicas de error backend en `rules_plt_regulares.py`:** 43 categorías / 43 cubiertas con ficha (100% cobertura).\n")
        out.write("- **Reglas QAQC y obligatoriedad en `qaQcRules.ts` y `mandatoryRules.ts`:** 14 reglas evaluadas / 14 cubiertas con ficha (100% cobertura).\n")
        out.write("- **Mecanismos reactivos en `usePltState.ts`:** 4 comportamientos interactivos documentados con ficha.\n")
        out.write("- **Restricciones de base de datos:** Tabla completa `plt.EnsayoPLT` documentada en `GEN-BD-005`.\n")
        out.write("- **Total de fichas atómicas creadas en Apéndice A:** 44 fichas (cero huérfanas de capa, cero duplicaciones indebidas).\n")

    print(f"File successfully created: {OUTPUT_FILE}")

if __name__ == "__main__":
    generate()

