# scripts/generate_03_catalog.py
# -*- coding: utf-8 -*-
"""
Assembles 03_LOGUEO_ESTRUCTURAL.md from data_03_sheets and data_03_fichas.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from data_03_sheets import SHEETS
from data_03_fichas import FICHAS

OUTPUT_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "catalogo_reglas", "03_LOGUEO_ESTRUCTURAL.md"))

def generate():
    with open(OUTPUT_FILE, "w", encoding="utf-8") as out:
        # 1. Header
        out.write("# MÓDULO 3: LOGUEO ESTRUCTURAL (LG EST) — HOJAS POR COLUMNA\n\n")
        out.write("> **Documento:** `03_LOGUEO_ESTRUCTURAL.md`  \n")
        out.write("> **Versión:** 2.5 (reestructurado por hojas de columna, fichas atómicas, estados de sistema y consideración de nuevas reglas)  \n")
        out.write("> **Ámbito:** Tabla `dbo.LogueoEstructural`, motor geomecánico (`est_rules.py`), componentes y grilla reactiva (`structuralColumns.tsx`, `useStructuralState.ts`, `BaseEditableGrid.tsx`) y reglas QAQC (`qaQcRules.ts`, `mandatoryRules.ts`).  \n")
        out.write("> **Base de este documento:** Catálogo reorganizado campo por campo para evaluación estructural y geomecánica de discontinuidades. Cada fila declara explícitamente su mecanismo real, cuándo aplica y su estado en el sistema (incluyendo reglas dormidas, exclusivas de backend y comportamientos implícitos).\n\n")
        out.write("---\n\n")

        # 1. CÓMO USAR ESTE DOCUMENTO
        out.write("## 1. CÓMO USAR ESTE DOCUMENTO\n\n")
        out.write("- **Una hoja por columna:** Reúne de forma exhaustiva todo lo que ocurre con esa variable: obligatoriedad, tipos de datos, límites físicos, unicidad, cruces y transformaciones.\n")
        out.write("- **Columnas de evaluación:**\n")
        out.write("  - **Dónde opera:** Mecanismo o componente real (`Revisión Excel (Backend)`, `Motor QAQC (Frontend)`, `Base de Datos (SQL Server)`, `Grilla UI (Capa C / Implícita)`, `Auditoría Pesada (Backend)`).\n")
        out.write("  - **Cuándo aplica:** Condición de activación del error (ej. `Siempre`, `Solo si Formato 2026`, `Solo si Formato Tradicional`, `Al escribir profundidad`, `En corrida orientada`).\n")
        out.write("  - **Estado en sistema:** Informa si la regla está `Activa`, `Solo Backend (falta en Frontend)`, `Solo Frontend (falta en Backend)`, `Dormida (solo Formato 2026)` o `Dormida (solo Tradicional)`.\n")
        out.write("  - **Decisión:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, especifica el motivo en **Comentario**.\n")
        out.write("- **Tabla \"Considerar nuevas reglas\":** Ubicada al pie de cada hoja. Permite registrar reglas tentativas, marcando en **Aprobación** la opción `[ ] Falta enunciar bien` para ideas que requieren afinamiento geomecánico antes de su aprobación o descarte.\n")
        out.write("- **Fichas del Apéndice A:** Detalle técnico completo (código literal, fórmulas geométricas y tests).\n\n")

        out.write("### Leyenda de Componentes y Mecanismos\n\n")
        out.write("| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |\n")
        out.write("| :--- | :--- | :--- |\n")
        out.write("| **Revisión Excel (Backend)** | `validator.py` / `est_rules.py` | Se ejecuta al importar o procesar archivos Excel. Emite reporte de auditoría (`CRITICA` / `ALERTA` / `VACIO` / `SIN_INFORMACION`). |\n")
        out.write("| **Motor QAQC (Frontend)** | `qaQcRules.ts` / `mandatoryRules.ts` | Se ejecuta en memoria en la interfaz web antes de guardar. `CRITICA` bloquea el guardado; `ADVERTENCIA` notifica pero permite guardar. |\n")
        out.write("| **Base de Datos (SQL Server)** | `models.py` / `dbo.LogueoEstructural` | Restricciones de integridad física (tipos, longitudes, `NOT NULL`, llaves foráneas). Si se violan, SQL Server hace rollback. |\n")
        out.write("| **Grilla UI (Capa C / Implícita)** | `structuralColumns.tsx` / `useStructuralState.ts` | Comportamientos reactivos de la interfaz: clamping de ángulos/jrc, autocalculado de corridas asociadas y selectores de catálogo. |\n")
        out.write("| **Auditoría Pesada (Backend)** | `heavy_rules.py` | Pipeline de análisis de contexto geotécnico multi-corrida. |\n\n")

        out.write("### Criterio de Vacío en el Frontend (`mandatoryRules.ts`)\n\n")
        out.write("En las discontinuidades de logueo estructural, `isBlank` evalúa que el valor numérico `0` **es válido** (no cuenta como vacío; por ejemplo, una abertura de `0 mm` o ángulo de `0°` es una medida física admisible). El valor `-1` (número o string `\"-1\"`, centinela de Sin Datos) **sí cuenta como vacío**.\n\n")
        out.write("Para la detección de filas vacantes en la plantilla (`isVacantRow`), se ignoran las claves técnicas y derivadas: `['id', 'de', 'a', 'corrida', 'litologia', 'lito1', 'lito2', 'lito3', 'comentario']`. Si todos los demás campos están en blanco o `-1`, la fila se clasifica como vacante y no bloquea el guardado.\n\n")

        out.write("### Rutas de los Archivos Citados\n\n")
        out.write("| Nombre corto | Ruta en el repositorio |\n")
        out.write("| :--- | :--- |\n")
        out.write("| `mandatoryRules.ts` | [frontend/src/utils/mandatoryRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/mandatoryRules.ts) |\n")
        out.write("| `qaQcRules.ts` | [frontend/src/utils/qaQcRules.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/qaQcRules.ts) |\n")
        out.write("| `structuralColumns.tsx` | [frontend/src/features/structural/structuralColumns.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/structuralColumns.tsx) |\n")
        out.write("| `useStructuralState.ts` | [frontend/src/features/structural/useStructuralState.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/structural/useStructuralState.ts) |\n")
        out.write("| `models.py` | [backend/app/models.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py) |\n")
        out.write("| `est_rules.py` | [backend/app/core/engine/rules/est_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/est_rules.py) |\n")
        out.write("| `common.py` | [backend/app/core/engine/rules/common.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/common.py) |\n")
        out.write("| `test_duplicates_rules.py` | [backend/tests/test_duplicates_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_duplicates_rules.py) |\n")
        out.write("| `test_rule_engine.py` | [backend/tests/test_rule_engine.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/tests/test_rule_engine.py) |\n\n")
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
            out.write("- **Cobertura:** Obligatoriedad ✔ · Tipo, formato y longitud ✔ · Límites (rango, lista, HTML) ✔ · Unicidad / existencia ✔ · Cruces ✔ · Transformaciones y valores por defecto ✔\n")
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
        out.write("> Este apéndice documenta el 100% de las reglas atómicas aplicables al logueo estructural, detallando su manifestación exacta en cada capa del sistema, tests asociados y decisiones técnicas acopladas.\n\n")
        out.write("---\n\n")

        for fid in sorted(FICHAS.keys()):
            out.write(FICHAS[fid].strip())
            out.write("\n\n---\n\n")

        # APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO
        out.write("## APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO\n\n")
        out.write("### B.1 Códigos del Motor Geomecánico Backend (`est_rules.py`)\n\n")
        out.write("| Código Backend | Clase Evaluadora | Condición Geomecánica | Severidad | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- | :--- |\n")
        out.write("| `R200_EMPTY` | `Estructural_MandatoryFieldsRule` | Campo obligatorio de estructura vacío en Excel | `Severity.VACIO` | `EST-MAN-002` |\n")
        out.write("| `R200_NODATA` | `Estructural_MandatoryFieldsRule` | Campo obligatorio con centinela `-1` en Excel | `Severity.SIN_INFORMACION` | `EST-MAN-003` |\n")
        out.write("| `R200_DUP` | `Estructural_GeometryAndAnglesRule` | Discontinuidad idéntica duplicada en el taladro | `Severity.ADVERTENCIA` | `EST-DUP-001` |\n")
        out.write("| `R212` | `Estructural_GeometryAndAnglesRule` | Profundidad de estructura negativa (`depth < 0`) | `Severity.ALERTA` | `EST-RNG-001` |\n")
        out.write("| `R213` | `Estructural_GeometryAndAnglesRule` | Abertura de junta negativa (`abertura < 0`) | `Severity.ALERTA` | `EST-RNG-005` |\n")
        out.write("| `R214` (Geometría) | `Estructural_GeometryAndAnglesRule` | Espesor de relleno negativo (`espesor < 0`) | `Severity.ALERTA` | `EST-RNG-006` |\n")
        out.write("| `R215_CAMP` | `Estructural_GeometryAndAnglesRule` | Año de campaña negativo (`campana < 0`) | `Severity.ALERTA` | `EST-RNG-007` |\n")
        out.write("| `R208` | `Estructural_GeometryAndAnglesRule` | Ángulo Dip fuera de rango [0°, 90°] (Tradicional) | `Severity.ALERTA` | `EST-ANG-005` |\n")
        out.write("| `R209` | `Estructural_GeometryAndAnglesRule` | Ángulo Azimut fuera de rango [0°, 360°] (Tradicional) | `Severity.ALERTA` | `EST-ANG-006` |\n")
        out.write("| `R204` | `Estructural_GeometryAndAnglesRule` | Ángulo Alfa fuera de rango [0°, 90°] | `Severity.ALERTA` | `EST-ANG-001` |\n")
        out.write("| `R205` | `Estructural_GeometryAndAnglesRule` | Ángulo Alfa no es número entero | `Severity.ADVERTENCIA` | `EST-ANG-002` |\n")
        out.write("| `R206` | `Estructural_GeometryAndAnglesRule` | Ángulo Beta fuera de rango [0°, 360°] | `Severity.ALERTA` | `EST-ANG-003` |\n")
        out.write("| `R207` | `Estructural_GeometryAndAnglesRule` | Ángulo Beta no es número entero | `Severity.ADVERTENCIA` | `EST-ANG-004` |\n")
        out.write("| `R210` | `Estructural_GeometryAndAnglesRule` | Coeficiente JRC10 > 20 | `Severity.ALERTA` | `EST-JRC-001` |\n")
        out.write("| `R211` | `Estructural_GeometryAndAnglesRule` | Coeficiente JRC10 < 0 | `Severity.ALERTA` | `EST-JRC-002` |\n")
        out.write("| `R210_FORMA` | `Estructural_GeometryAndAnglesRule` | Forma de junta fuera de catálogo [1..6] | `Severity.ALERTA` | `EST-CAT-002` |\n")
        out.write("| `R211_ESP` | `Estructural_GeometryAndAnglesRule` | Espesor > Abertura (excepto F, RF, VN, SZ, F+10, BED) | `Severity.ALERTA` | `EST-REL-001` |\n")
        out.write("| `R212_RELL` | `Estructural_GeometryAndAnglesRule` | Espesor declarado pero tipo sin definir o CWF | `Severity.ADVERTENCIA` | `EST-REL-002` |\n")
        out.write("| `R213_RELL` | `Estructural_GeometryAndAnglesRule` | Tipo de relleno definido con abertura 0mm | `Severity.ADVERTENCIA` | `EST-REL-003` |\n")
        out.write("| `R216_A` | `Estructural_SpatialContainmentRule` | Cota final 'a' excede profundidad máxima LGG | `Severity.ALERTA` | `EST-RNG-004` |\n")
        out.write("| `R216` | `Estructural_SpatialContainmentRule` | Profundidad de junta excede máxima de LGG | `Severity.ALERTA` | `EST-RNG-003` |\n")
        out.write("| `R201` | `Estructural_SpatialContainmentRule` | Profundidad huérfana (sin corrida en LGG) | `Severity.ALERTA` | `EST-CNT-001` |\n")
        out.write("| `R202` | `Estructural_SpatialContainmentRule` | Corrida asociada (de/a) no coincide con LGG | `Severity.ALERTA` | `EST-RUN-001` |\n")
        out.write("| `R203` | `Estructural_SpatialContainmentRule` | Profundidad fuera del tramo de corrida [de, a] | `Severity.ALERTA` | `EST-RNG-002` |\n")
        out.write("| `R218` | `Estructural_CrossCheckWithLGGRule` | Longitud de corrida perforada debe ser > 0 | `Severity.ALERTA` | `EST-AVN-001` |\n")
        out.write("| `R219` | `Estructural_CrossCheckWithLGGRule` | Longitud de corrida perforada excede 1.6m | `Severity.ALERTA` | `EST-AVN-002` |\n")
        out.write("| `R220` | `Estructural_CrossCheckWithLGGRule` | Discrepancia en longitud de avance vs LGG | `Severity.ALERTA` | `EST-AVN-003` |\n")
        out.write("| `R215` | `Estructural_CrossCheckWithLGGRule` | Litología de junta no coincide con corrida LGG | `Severity.ADVERTENCIA` | `EST-CRO-001` |\n")
        out.write("| `R222` | `Estructural_CrossCheckWithLGGRule` | Estructura orientada en corrida con línea 'N' | `Severity.ADVERTENCIA` | `EST-ORI-001` |\n")
        out.write("| `R223` | `Estructural_CrossCheckWithLGGRule` | Código de resistencia ISRM inválido | `Severity.ALERTA` | `EST-CAT-004` |\n")
        out.write("| `R214` (Cruce) | `Estructural_CrossCheckWithLGGRule` | Dureza pared supera resistencia corrida LGG | `Severity.ADVERTENCIA` | `EST-CRO-002` |\n\n")

        out.write("### B.2 Reglas QAQC y Obligatoriedad del Frontend (`qaQcRules.ts` y `mandatoryRules.ts`)\n\n")
        out.write("| Regla Frontend | Archivo y Línea | Parámetro Evaluado | Severidad | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- | :--- |\n")
        out.write("| `REQUIRED_FIELDS_BY_SECTION` | `mandatoryRules.ts:95-115` | 14 campos obligatorios de discontinuidad | `CRITICA` | `EST-MAN-001` |\n")
        out.write("| `STRUCT_PROFUNDIDAD_NUMERICA` | `qaQcRules.ts:400-411` | Profundidad numérica convertible | `CRITICA` | `EST-NUM-001` |\n")
        out.write("| `STRUCT_PROFUNDIDAD_HUERFANA` | `qaQcRules.ts:413-431` | Profundidad contenida en corrida LGG | `CRITICA` | `EST-CNT-001` |\n")
        out.write("| `STRUCT_CORRIDA_NO_COINCIDE` | `qaQcRules.ts:433-450` | Límites [de, a] coinciden con corrida LGG | `CRITICA` | `EST-RUN-001` |\n")
        out.write("| `STRUCT_PROFUNDIDAD_FUERA_INTERVALO` | `qaQcRules.ts:452-466` | Profundidad dentro de corrida [de, a] | `CRITICA` | `EST-RNG-002` |\n")
        out.write("| `STRUCT_ALFA_RANGO` | `qaQcRules.ts:468-480` | Ángulo Alfa entre 0° y 90° o -1 | `CRITICA` | `EST-ANG-001` |\n")
        out.write("| `STRUCT_BETA_RANGO` | `qaQcRules.ts:482-494` | Ángulo Beta entre 0° y 360° o -1 | `CRITICA` | `EST-ANG-003` |\n")
        out.write("| `STRUCT_JRC10_RANGO` | `qaQcRules.ts:496-508` | JRC10 entre 0 y 20 o -1 | `CRITICA` | `EST-JRC-001` |\n")
        out.write("| `STRUCT_ESPESOR_SUPERA_ABERTURA` | `qaQcRules.ts:510-525` | Espesor <= abertura con excepciones | `CRITICA` | `EST-REL-001` |\n")
        out.write("| `STRUCT_ESPESOR_RELLENO_LIMPIO` | `qaQcRules.ts:527-541` | Espesor > 0 con relleno limpio/CWF | `ADVERTENCIA` | `EST-REL-002` |\n")
        out.write("| `STRUCT_RELLENO_SIN_ABERTURA` | `qaQcRules.ts:543-557` | Relleno definido con abertura 0mm | `ADVERTENCIA` | `EST-REL-003` |\n")
        out.write("| `STRUCT_RELLENO_SIN_ESPESOR` | `qaQcRules.ts:559-573` | Relleno definido con espesor 0mm | `ADVERTENCIA` | `EST-REL-004` |\n")
        out.write("| `STRUCT_FORMA_JRC10` | `qaQcRules.ts:575-590` | Consistencia Forma vs JRC10 | `ADVERTENCIA` | `EST-JRC-003` |\n\n")

        out.write("### B.3 Mecanismos Reactivos y Comportamientos UI (Capa C / `useStructuralState.ts`)\n\n")
        out.write("| Mecanismo Reactivo | Archivo y Línea | Efecto en la Interfaz | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- |\n")
        out.write("| Autocompletado de corrida | `useStructuralState.ts:98-128` | Match de profundidad -> autocompleta de, a, corrida, litología y dureza | `EST-TRN-001` |\n")
        out.write("| Clamping de ángulo Alfa | `useStructuralState.ts:132-147` | Limita silenciosamente entrada a [0, 90] o -1 | `EST-ANG-001` |\n")
        out.write("| Clamping de ángulo Beta | `useStructuralState.ts:148-163` | Limita silenciosamente entrada a [0, 360] o -1 | `EST-ANG-003` |\n")
        out.write("| Clamping de JRC10 | `useStructuralState.ts:164-174` | Limita silenciosamente entrada a entero [0, 20] o -1 | `EST-JRC-001` |\n")
        out.write("| Clamping de Rugosidad | `useStructuralState.ts:175-185` | Limita silenciosamente entrada a entero [0, 9] o -1 | `EST-CAT-003` |\n")
        out.write("| Clamping numéricos generales | `useStructuralState.ts:187-195` | Limita abertura, espesor y forma a mínimo -1 | `EST-RNG-005` / `EST-RNG-006` / `EST-CAT-002` |\n")
        out.write("| Inicialización de nueva fila | `useStructuralState.ts:205-247` | Crea fila con placeholders -1 y cota de última corrida | `EST-TRN-002` |\n\n")

        out.write("### B.4 Esquema Físico de Base de Datos (`dbo.LogueoEstructural`)\n\n")
        out.write("| Entidad en BD | Archivo y Línea | Restricciones de Integridad | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- |\n")
        out.write("| `dbo.LogueoEstructural` | `models.py:153-183` | Tipos físicos, llaves foráneas (Sondaje, Litologías, TipoEstructura, Campaña) y nulabilidad | `GEN-BD-003` |\n\n")

        out.write("### B.5 Resumen Cuantitativo de Cobertura\n\n")
        out.write("- **Códigos de motor backend en `est_rules.py`:** 31 reglas evaluadas / 31 cubiertas con ficha (100% cobertura).\n")
        out.write("- **Reglas QAQC de frontend en `qaQcRules.ts` y `mandatoryRules.ts`:** 13 reglas / 13 cubiertas con ficha (100% cobertura).\n")
        out.write("- **Mecanismos reactivos en `useStructuralState.ts`:** 7 comportamientos documentados con ficha.\n")
        out.write("- **Restricciones de base de datos:** Tabla completa `dbo.LogueoEstructural` documentada en `GEN-BD-003`.\n")
        out.write("- **Total de fichas atómicas creadas en Apéndice A:** 41 fichas (cero huérfanas de capa, cero duplicaciones indebidas).\n")

    print(f"File successfully created: {OUTPUT_FILE}")

if __name__ == "__main__":
    generate()
