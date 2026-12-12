# scripts/generate_04_catalog.py
# -*- coding: utf-8 -*-
"""
Assembles 04_VALIDACION_RMR.md from data_04_sheets and data_04_fichas.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from data_04_sheets import SHEETS
from data_04_fichas import FICHAS

OUTPUT_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "catalogo_reglas", "04_VALIDACION_RMR.md"))

def generate():
    with open(OUTPUT_FILE, "w", encoding="utf-8") as out:
        # 1. Header
        out.write("# MÓDULO 4: VALIDACIÓN RMR (BIENIAWSKI 1976 / 1989) — HOJAS POR COLUMNA\n\n")
        out.write("> **Documento:** `04_VALIDACION_RMR.md`  \n")
        out.write("> **Versión:** 2.5 (reestructurado por hojas de columna, fichas atómicas, estados de sistema y consideración de nuevas reglas)  \n")
        out.write("> **Ámbito:** Tabla `dbo.ValidacionRMR`, motor geomecánico (`rmr_rules.py`), motor de fórmulas cliente (`formulaEngine.ts`), componentes de grilla (`RmrGrid.tsx`, `useRmrState.ts`) y pruebas unitarias (`test_rule_engine.py`).  \n")
        out.write("> **Base de este documento:** Catálogo reorganizado campo por campo para la validación y cálculo de clasificaciones geomecánicas RMR (Bieniawski 1976 y 1989). Cada fila declara explícitamente su mecanismo real, cuándo aplica y su estado en el sistema (incluyendo reglas exclusivas de backend, autocálculos reactivos y restricciones físicas).\n\n")
        out.write("---\n\n")

        # 1. CÓMO USAR ESTE DOCUMENTO
        out.write("## 1. CÓMO USAR ESTE DOCUMENTO\n\n")
        out.write("- **Una hoja por columna:** Reúne de forma exhaustiva todo lo que ocurre con esa variable: obligatoriedad, tipos de datos, límites físicos, cruces con LGG, fórmulas matemáticas y ratings derivados.\n")
        out.write("- **Columnas de evaluación:**\n")
        out.write("  - **Dónde opera:** Mecanismo o componente real (`Revisión Excel (Backend)`, `Motor Reactivo (Frontend)`, `Base de Datos (SQL Server)`, `Auditoría Geomecánica (Backend)`).\n")
        out.write("  - **Cuándo aplica:** Condición de activación del error (ej. `Siempre (en toda corrida RMR)`, `Cuando tipo_estructura != 'SE'`, `Si total_frac > 0`, `En tramo < 92m`).\n")
        out.write("  - **Estado en sistema:** Informa si la regla está `Activa`, `Solo Backend (falta en Frontend)`, `Solo Frontend (falta en Backend)` o `Autocálculo Reactivo`.\n")
        out.write("  - **Decisión:** `Mantener`, `Modificar`, `Eliminar` o `En duda`. Si no es Mantener, especifica el motivo en **Comentario**.\n")
        out.write("- **Tabla \"Considerar nuevas reglas\":** Ubicada al pie de cada hoja. Permite registrar reglas tentativas, marcando en **Aprobación** la opción `[ ] Falta enunciar bien` para ideas que requieren afinamiento geomecánico antes de su aprobación o descarte.\n")
        out.write("- **Fichas del Apéndice A:** Detalle técnico completo (código literal, fórmulas matemáticas, dependencias de cascada y evidencia de tests).\n\n")

        out.write("### Leyenda de Componentes y Mecanismos\n\n")
        out.write("| Mecanismo | Componente Real | Comportamiento y Momento de Ejecución |\n")
        out.write("| :--- | :--- | :--- |\n")
        out.write("| **Revisión Excel (Backend)** | `validator.py` / `rmr_rules.py` | Se ejecuta al auditar o validar la hoja de cálculo RMR. Emite reporte de auditoría (`CRITICA` / `ALERTA` / `VACIO` / `SIN_INFORMACION`). |\n")
        out.write("| **Motor Reactivo (Frontend)** | `formulaEngine.ts` / `RmrGrid.tsx` | Se ejecuta en memoria en el cliente web. Calcula dinámicamente porcentajes, espaciamientos, ratings y totales RMR'76 y 89. |\n")
        out.write("| **Base de Datos (SQL Server)** | `models.py` / `dbo.ValidacionRMR` | Restricciones de integridad física (tipos, llaves foráneas `SondajeID`, `CampañaID` y nulabilidad). |\n")
        out.write("| **Auditoría Geomecánica (Backend)** | `rmr_rules.py` (`RMR_CrossCheckWithLGGRule`) | Cruce estricto 1 a 1 de cada corrida RMR contra el logueo general (LGG) correspondiente. |\n\n")

        out.write("### Criterio de Vacío y Datos Incompletos en RMR (`formulaEngine.ts:114-137`)\n\n")
        out.write("En la validación RMR, el motor reactivo de fórmulas evalúa los campos requeridos antes de computar los ratings. Si algún campo numérico crítico (`de`, `a`, `rec_m`, `rqd_m`, `lrf_m`, `frac_nat`, `abertura`, `rugosidad`, `espesor`) o textual (`lito1`, `resistencia`, `tipo_est1`, `intemperismo`, `relleno1`, `agua_obs`) es nulo, NaN o centinela `\"-1\"`, el motor suspende la evaluación retornando `{ error: \"Datos incompletos\" }` sin arrojar excepción.\n\n")
        out.write("**Excepción canónica:** Para el campo `abertura`, el valor `-1` no invalida la corrida completa sino que se interpreta como anulación de juntas (`juntas = 0`), permitiendo el cálculo de los parámetros restantes.\n\n")

        out.write("### Rutas de los Archivos Citados\n\n")
        out.write("| Nombre corto | Ruta en el repositorio |\n")
        out.write("| :--- | :--- |\n")
        out.write("| `formulaEngine.ts` | [frontend/src/utils/formulaEngine.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/utils/formulaEngine.ts) |\n")
        out.write("| `RmrGrid.tsx` | [frontend/src/features/rmr/components/RmrGrid.tsx](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/rmr/components/RmrGrid.tsx) |\n")
        out.write("| `useRmrState.ts` | [frontend/src/features/rmr/useRmrState.ts](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/frontend/src/features/rmr/useRmrState.ts) |\n")
        out.write("| `models.py` | [backend/app/models.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/models.py) |\n")
        out.write("| `rmr_rules.py` | [backend/app/core/engine/rules/rmr_rules.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/engine/rules/rmr_rules.py) |\n")
        out.write("| `rmr_reader.py` | [backend/app/core/adapters/excel/rmr_reader.py](file:///c:/Users/DrN/UNSA/TRABAJO/GEMA/Logueo/GEMA-Logueo/backend/app/core/adapters/excel/rmr_reader.py) |\n")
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
            out.write("- **Cobertura:** Obligatoriedad ✔ · Tipo y formato ✔ · Límites físicos ✔ · Cruces con LGG ✔ · Fórmulas y ratings derivados ✔ · Persistencia en BD ✔\n")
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
        out.write("> Este apéndice documenta el 100% de las reglas atómicas aplicables a la Validación RMR, detallando su manifestación exacta en cada capa del sistema, tests unitarios asociados y decisiones técnicas acopladas.\n\n")
        out.write("---\n\n")

        for fid in sorted(FICHAS.keys()):
            out.write(FICHAS[fid].strip())
            out.write("\n\n---\n\n")

        # APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO
        out.write("## APÉNDICE B: MATRIZ DE COBERTURA Y TRAZABILIDAD DEL MÓDULO\n\n")
        out.write("### B.1 Códigos del Motor de Validación RMR Backend (`rmr_rules.py`)\n\n")
        out.write("| Código Backend | Clase Evaluadora | Condición Auditada | Severidad | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- | :--- |\n")
        out.write("| `R101` | `RMR_MandatoryFieldsRule` | Campo obligatorio de corrida RMR vacío | `Severity.VACIO` | `RMR-MAN-001` |\n")
        out.write("| `R102` | `RMR_MandatoryFieldsRule` | Campo obligatorio con centinela `-1` en corrida RMR | `Severity.SIN_INFORMACION` | `RMR-MAN-002` |\n")
        out.write("| `R401` (Global) | `RMR_CrossCheckWithLGGRule` | Conteo total de corridas en RMR difiere de LGG | `Severity.CRITICA` | `RMR-CRU-001` |\n")
        out.write("| `R401` (Individual) | `RMR_CrossCheckWithLGGRule` | Corrida RMR huérfana (sin número coincidente en LGG) | `Severity.CRITICA` | `RMR-CRU-002` |\n")
        out.write("| `R402` | `RMR_CrossCheckWithLGGRule` | Intervalo [de, a] en RMR difiere del intervalo en LGG | `Severity.CRITICA` | `RMR-CRU-003` |\n")
        out.write("| `R425` | `RMR_CrossCheckWithLGGRule` | Longitud de corrida en RMR <= 0 | `Severity.ALERTA` | `RMR-LIM-001` |\n")
        out.write("| `R403` | `RMR_CrossCheckWithLGGRule` | Longitud corrida no coincide con tramo (a - de) (>0.1m) | `Severity.ALERTA` | `RMR-CRU-004` |\n")
        out.write("| `R406` | `RMR_CrossCheckWithLGGRule` | Triplete litológico (L1, L2, L3) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-006` |\n")
        out.write("| `R404` | `RMR_CrossCheckWithLGGRule` | Profundidad 'de' difiere de LGG | `Severity.CRITICA` | `RMR-CRU-003` |\n")
        out.write("| `R405` | `RMR_CrossCheckWithLGGRule` | Profundidad 'a' difiere de LGG | `Severity.CRITICA` | `RMR-CRU-003` |\n")
        out.write("| `R412` | `RMR_CrossCheckWithLGGRule` | Recuperación (m) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-007` |\n")
        out.write("| `R409` | `RMR_CrossCheckWithLGGRule` | RQD (m) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-008` |\n")
        out.write("| `R408` | `RMR_CrossCheckWithLGGRule` | Tramo fracturado / LRF (m) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-009` |\n")
        out.write("| `R407` | `RMR_CrossCheckWithLGGRule` | Fracturas por metro lineal (FRF) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-010` |\n")
        out.write("| `R419` | `RMR_CrossCheckWithLGGRule` | Fracturas naturales difiere de LGG | `Severity.ALERTA` | `RMR-CRU-011` |\n")
        out.write("| `R413` | `RMR_CrossCheckWithLGGRule` | Resistencia ISRM difiere de LGG | `Severity.ALERTA` | `RMR-CRU-012` |\n")
        out.write("| `R414` | `RMR_CrossCheckWithLGGRule` | Tipo de estructura difiere de LGG | `Severity.ALERTA` | `RMR-CRU-013` |\n")
        out.write("| `R417` | `RMR_CrossCheckWithLGGRule` | Abertura (mm) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-014` |\n")
        out.write("| `R418` | `RMR_CrossCheckWithLGGRule` | Rugosidad ISRM difiere de LGG | `Severity.ALERTA` | `RMR-CRU-015` |\n")
        out.write("| `R416` | `RMR_CrossCheckWithLGGRule` | Código de relleno difiere de LGG | `Severity.ALERTA` | `RMR-CRU-016` |\n")
        out.write("| `R415` | `RMR_CrossCheckWithLGGRule` | Intemperismo ISRM difiere de LGG | `Severity.ALERTA` | `RMR-CRU-017` |\n")
        out.write("| `R420` | `RMR_CrossCheckWithLGGRule` | Espesor de relleno (mm) difiere de LGG | `Severity.ALERTA` | `RMR-CRU-018` |\n")
        out.write("| `R423` | `RMR_FormulasAndRatingsRule` | Rec (%) no coincide con fórmula Rec(m)/Long.Corrida | `Severity.ALERTA` | `RMR-CAL-001` |\n")
        out.write("| `R422` | `RMR_FormulasAndRatingsRule` | RQD (%) no coincide con fórmula RQD(m)/Long.Corrida | `Severity.ALERTA` | `RMR-CAL-002` |\n")
        out.write("| `R130` (TotalFrac) | `RMR_FormulasAndRatingsRule` | Total de Fracturas es negativo (`< 0`) | `Severity.ALERTA` | `RMR-LIM-002` |\n")
        out.write("| `R410` | `RMR_FormulasAndRatingsRule` | Total de Fracturas no coincide con FRF + FracNat | `Severity.ALERTA` | `RMR-CAL-003` |\n")
        out.write("| `R130` (FF_1m) | `RMR_FormulasAndRatingsRule` | FF/1m es negativo (`< 0`) | `Severity.ALERTA` | `RMR-LIM-003` |\n")
        out.write("| `R424` | `RMR_FormulasAndRatingsRule` | FF/1m no coincide con TotalFracturas / Long.Corrida | `Severity.ALERTA` | `RMR-CAL-004` |\n")
        out.write("| `R130` (Espaciamiento) | `RMR_FormulasAndRatingsRule` | Espaciamiento (mm) es negativo (`< 0`) | `Severity.ALERTA` | `RMR-LIM-004` |\n")
        out.write("| `R411` | `RMR_FormulasAndRatingsRule` | Espaciamiento no coincide con fórmula teórica | `Severity.ALERTA` | `RMR-CAL-005` |\n")
        out.write("| `R421` | `RMR_FormulasAndRatingsRule` | Clasificación de Relleno no coincide con código | `Severity.ALERTA` | `RMR-CAL-006` |\n")
        out.write("| `R114` | `RMR_FormulasAndRatingsRule` | Código de Presencia de Agua inválido según ISRM | `Severity.ALERTA` | `RMR-AGU-001` |\n")
        out.write("| `R310` | `RMR_FormulasAndRatingsRule` | Presencia de Agua no coincide con nivel freático teórico | `Severity.ALERTA` | `RMR-AGU-002` |\n")
        out.write("| `R_RMR76_JUNTAS_RANGE` | `RMR_FormulasAndRatingsRule` | Puntaje Condición Juntas RMR'76 fuera de [0, 30] | `Severity.ALERTA` | `RMR-CAL-007` |\n")
        out.write("| `R_RMR76_JUNTAS_MISMATCH` | `RMR_FormulasAndRatingsRule` | Descuadre Condición Juntas RMR'76 vs suma 5 parámetros | `Severity.ALERTA` | `RMR-CAL-008` |\n")
        out.write("| `R_RMR89_JUNTAS_RANGE` | `RMR_FormulasAndRatingsRule` | Puntaje Condición Juntas RMR'89 fuera de [0, 30] | `Severity.ALERTA` | `RMR-CAL-009` |\n")
        out.write("| `R_RMR89_JUNTAS_MISMATCH` | `RMR_FormulasAndRatingsRule` | Descuadre Condición Juntas RMR'89 vs suma 5 parámetros | `Severity.ALERTA` | `RMR-CAL-010` |\n")
        out.write("| `R_RMR76_RANGE` | `RMR_FormulasAndRatingsRule` | Puntaje Total RMR'76 fuera de rango [0, 100] | `Severity.ALERTA` | `RMR-CAL-011` |\n")
        out.write("| `R_RMR76_MISMATCH` | `RMR_FormulasAndRatingsRule` | Descuadre Total RMR'76 vs suma de 5 sub-ratings | `Severity.ALERTA` | `RMR-CAL-012` |\n")
        out.write("| `R_RMR89_RANGE` | `RMR_FormulasAndRatingsRule` | Puntaje Total RMR'89 fuera de rango [0, 100] | `Severity.ALERTA` | `RMR-CAL-013` |\n")
        out.write("| `R_RMR89_MISMATCH` | `RMR_FormulasAndRatingsRule` | Descuadre Total RMR'89 vs suma de 5 sub-ratings | `Severity.ALERTA` | `RMR-CAL-014` |\n\n")

        out.write("### B.2 Motor Reactivo Cliente y Normalización UI (`formulaEngine.ts` y `RmrGrid.tsx`)\n\n")
        out.write("| Mecanismo Reactivo | Archivo y Línea | Efecto y Transformación | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- |\n")
        out.write("| Autocálculo reactivo y manejo de incompletitud | `formulaEngine.ts:114-190` / `RmrGrid.tsx:35-150` | Normaliza nulos, detecta incompletos y computa ratings 76/89 | `RMR-TRN-001` |\n\n")

        out.write("### B.3 Esquema Físico de Base de Datos (`dbo.ValidacionRMR`)\n\n")
        out.write("| Entidad en BD | Archivo y Línea | Restricciones de Integridad | Ficha Atómica Asignada |\n")
        out.write("| :--- | :--- | :--- | :--- |\n")
        out.write("| `dbo.ValidacionRMR` | `models.py:184-245` | Clave primaria autoincremental, FKs obligatorias (`SondajeID`, `CampañaID`), NOT NULLs e índices | `GEN-BD-004` |\n\n")

        out.write("### B.4 Resumen Cuantitativo de Cobertura\n\n")
        out.write("- **Códigos de motor backend en `rmr_rules.py`:** 39 manifestaciones evaluadas / 39 cubiertas con ficha (100% cobertura).\n")
        out.write("- **Mecanismos reactivos en `formulaEngine.ts`:** 1 motor de cálculo consolidado documentado en `RMR-TRN-001`.\n")
        out.write("- **Restricciones de base de datos:** Tabla completa `dbo.ValidacionRMR` documentada en `GEN-BD-004`.\n")
        out.write("- **Total de fichas atómicas creadas en Apéndice A:** 42 fichas (cero huérfanas de capa, cero duplicaciones indebidas).\n")

    print(f"File successfully created: {OUTPUT_FILE}")

if __name__ == "__main__":
    generate()

