# Catálogo de Litologías Válidas y Factor K (Ferrobamba)

## 1. Reglas Generales de Uso

- **Alcance:** Catálogo maestro para el depósito Ferrobamba construido a partir de las dos tablas oficiales de leyenda (**T1**: tabla principal de colores; **T2**: tabla detallada por Unidad Geotécnica), más la excepción `QT` aprobada para LGG. Existen **105 combinaciones válidas**.
- **Orden estricto (cascada):** Primero se elige **Lito 1**, luego **Lito 2** y finalmente **Lito 3**. Cada elección restringe las opciones válidas del siguiente nivel.
- **Campos obligatorios y formato exacto:** Los tres campos son obligatorios y se usan en **MAYÚSCULAS** exactas (por ejemplo, `LMT_MG`). No se aceptan variaciones de escritura (`LMTM`, `LMT-M`, espacios) ni códigos fuera de este catálogo (como `GD` o `LA`).
- **Significado de `-`, vacío y `-1`:** El símbolo **`-`** en `Lito 3` significa explícitamente *sin subtipo litológico* (cuando la combinación lo define así). Un campo vacío (`""`) no es válido ni debe interpretarse como `-1` (*sin información*).
- **Leyenda de la columna `Fuente`:**
  - `T1`: Combinación definida en la Tabla 1 (colores).
  - `T2`: Combinación agregada desde la Tabla 2 (detalles).
  - `T1 + T2`: Combinación presente exactamente igual en ambas tablas.
  - `T1(Varios) + T2`: Combinación derivada de `Lito 3 = Varios` en T1 (expande a `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_C`, `LMT_U`), confirmada en T2.
  - `T1(Intrusivo) + T2`: Combinación derivada de `Lito 1 = Intrusivo` en T1 (expande a los 8 intrusivos), confirmada en T2.
  - `Excepción LGG`: Combinación `QT` (cuaternario) habilitada en todos los depósitos dentro de `SEDIMENTARIOS` con `Factor K = -1` (sin Factor K asignado).

---

## 2. Códigos Válidos y Grupos Geológicos

### Listas cerradas por columna

- **Lito 1 (16 códigos):** `AN`, `HBX`, `LMT`, `MBF1`, `MBF2`, `MBX`, `MZB`, `MZD`, `MZH`, `MZM`, `MZQ`, `OVD`, `QT`, `SHL`, `SND`, `TBX`
- **Lito 2 (24 códigos):** `AN`, `BX`, `EGT`, `EPG`, `ESK`, `GSK`, `HBX`, `HFL`, `LMT`, `MBC`, `MBF`, `MBL`, `MBX`, `MSK`, `MZB`, `MZD`, `MZH`, `MZM`, `MZQ`, `OVD`, `PSK`, `QT`, `QZT`, `TBX`
- **Lito 3 (26 códigos):** `-`, `HBX`, `LAM`, `LMT`, `LMT_C`, `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_U`, `MBF1`, `MBF2`, `MBF_P`, `MBX`, `MZB_EQ`, `MZB_P`, `MZD`, `MZH_1`, `MZH_2`, `MZM_F`, `MZM_M`, `MZQ`, `NR`, `OVD`, `QT`, `SHL_MA`, `TBX`

### Grupos geológicos

| Grupo Geológico | Combinaciones | Factor K de referencia |
| :--- | :---: | :---: |
| `INTRUSIVOS` | 17 | `9.31` |
| `SEDIMENTARIOS` | 12 | `14.84` (`QT`: `-1`) |
| `METAMORFICAS` | 32 | `12.63` |
| `BRECHAS` | 4 | `11.41` |
| `ENDOSKARN` | 40 | `9.87` |
| **Total** | **105** | — |

---

## 3. Árbol de Cascada `Lito 1 → Lito 2 → Lito 3`

Cada `Lito 1` habilita únicamente los `Lito 2` y `Lito 3` listados debajo:

- **`MZB`** *(9 combinaciones)*
  - `MZB` → `MZB_EQ` (`K = 8.29`), `MZB_P` (`K = 8.53`), `NR` (`K = 9.31`) `[INTRUSIVOS]`
  - `EPG` → `MZB_EQ`, `MZB_P`, `-` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZB_EQ`, `MZB_P`, `-` (`K = 9.87`) `[ENDOSKARN]`
- **`MBF1`** *(6 combinaciones)*
  - `MBF` → `MBF1` (`K = 9.20`), `NR` (`K = 9.31`) `[INTRUSIVOS]`
  - `EPG` → `MBF1`, `-` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MBF1`, `-` (`K = 9.87`) `[ENDOSKARN]`
- **`MBF2`** *(9 combinaciones)*
  - `MBF` → `MBF2` (`K = 10.73`), `MBF_P` (`K = 9.31`), `NR` (`K = 9.31`) `[INTRUSIVOS]`
  - `EPG` → `MBF2`, `MBF_P`, `-` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MBF2`, `MBF_P`, `-` (`K = 9.87`) `[ENDOSKARN]`
- **`MZM`** *(9 combinaciones)*
  - `MZM` → `MZM_F` (`K = 9.31`), `MZM_M` (`K = 8.61`), `NR` (`K = 9.31`) `[INTRUSIVOS]`
  - `EPG` → `MZM_F`, `MZM_M`, `-` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZM_F`, `MZM_M`, `-` (`K = 9.87`) `[ENDOSKARN]`
- **`MZH`** *(9 combinaciones)*
  - `MZH` → `MZH_1` (`K = 11.62`), `MZH_2` (`K = 9.31`), `NR` (`K = 9.31`) `[INTRUSIVOS]`
  - `EPG` → `MZH_1`, `MZH_2`, `-` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZH_1`, `MZH_2`, `-` (`K = 9.87`) `[ENDOSKARN]`
- **`MZD`** *(5 combinaciones)*
  - `MZD` → `MZD` (`K = 7.60`) `[INTRUSIVOS]`
  - `EPG` → `MZD`, `-` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZD`, `-` (`K = 9.87`) `[ENDOSKARN]`
- **`MZQ`** *(5 combinaciones)*
  - `MZQ` → `MZQ` (`K = 12.29`) `[INTRUSIVOS]`
  - `EPG` → `MZQ`, `-` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZQ`, `-` (`K = 9.87`) `[ENDOSKARN]`
- **`AN`** *(5 combinaciones)*
  - `AN` → `LAM` (`K = 9.31`) `[INTRUSIVOS]`
  - `EPG` → `LAM`, `-` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `LAM`, `-` (`K = 9.87`) `[ENDOSKARN]`
- **`LMT`** *(37 combinaciones)*
  - `LMT` → `LMT_M` (`K = 14.74`), `LMT_MG` (`K = 14.25`), `LMT_S` (`K = 14.84`), `LMT_C` (`K = 16.83`), `LMT_U` (`K = 14.84`), `LMT` (`K = 14.84`), `NR` (`K = 14.84`) `[SEDIMENTARIOS]`
  - `GSK` → `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_C`, `LMT_U` (`K = 11.15`) `[METAMORFICAS]`
  - `PSK` → `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_C`, `LMT_U` (`K = 12.63`) `[METAMORFICAS]`
  - `MSK` → `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_C`, `LMT_U` (`K = 12.63`) `[METAMORFICAS]`
  - `ESK` → `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_C`, `LMT_U` (`K = 12.63`) `[METAMORFICAS]`
  - `MBC` → `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_C`, `LMT_U` (`K = 11.78`) `[METAMORFICAS]`
  - `MBL` → `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_C`, `LMT_U` (`K = 13.34`) `[METAMORFICAS]`
- **`SHL`** *(2 combinaciones)*
  - `HFL` → `SHL_MA` (`K = 14.84`) `[SEDIMENTARIOS]`, `-` (`K = 12.63`) `[METAMORFICAS]`
- **`OVD`** *(2 combinaciones)*
  - `OVD` → `OVD` (`K = 14.84`), `-` (`K = 14.84`) `[SEDIMENTARIOS]`
- **`QT`** *(2 combinaciones; excepción sin Factor K)*
  - `QT` → `QT` (`K = -1`), `-` (`K = -1`) `[SEDIMENTARIOS]`
- **`SND`** *(1 combinación)*
  - `QZT` → `-` (`K = 12.63`) `[METAMORFICAS]`
- **`TBX`** *(2 combinaciones)*
  - `TBX` → `TBX` (`K = 13.72`) `[BRECHAS]`
  - `BX` → `TBX` (`K = 13.72`) `[BRECHAS]`
- **`HBX`** *(1 combinación)*
  - `HBX` → `HBX` (`K = 11.41`) `[BRECHAS]`
- **`MBX`** *(1 combinación)*
  - `MBX` → `MBX` (`K = 11.41`) `[BRECHAS]`

---

## 4. Catálogo Maestro de las 105 Combinaciones Válidas y Factor K

| # | Grupo | Lito 1 | Lito 2 | Lito 3 | Factor K | Fuente |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| 1 | INTRUSIVOS | `MZB` | `MZB` | `MZB_EQ` | `8.29` | T1 + T2 |
| 2 | INTRUSIVOS | `MZB` | `MZB` | `MZB_P` | `8.53` | T1 + T2 |
| 3 | INTRUSIVOS | `MZB` | `MZB` | `NR` | `9.31` | T2 |
| 4 | INTRUSIVOS | `MBF1` | `MBF` | `MBF1` | `9.20` | T1 + T2 |
| 5 | INTRUSIVOS | `MBF1` | `MBF` | `NR` | `9.31` | T2 |
| 6 | INTRUSIVOS | `MBF2` | `MBF` | `MBF2` | `10.73` | T1 + T2 |
| 7 | INTRUSIVOS | `MBF2` | `MBF` | `MBF_P` | `9.31` | T1 + T2 |
| 8 | INTRUSIVOS | `MBF2` | `MBF` | `NR` | `9.31` | T2 |
| 9 | INTRUSIVOS | `MZM` | `MZM` | `MZM_F` | `9.31` | T1 + T2 |
| 10 | INTRUSIVOS | `MZM` | `MZM` | `MZM_M` | `8.61` | T1 + T2 |
| 11 | INTRUSIVOS | `MZM` | `MZM` | `NR` | `9.31` | T2 |
| 12 | INTRUSIVOS | `MZH` | `MZH` | `MZH_1` | `11.62` | T1 + T2 |
| 13 | INTRUSIVOS | `MZH` | `MZH` | `MZH_2` | `9.31` | T1 + T2 |
| 14 | INTRUSIVOS | `MZH` | `MZH` | `NR` | `9.31` | T2 |
| 15 | INTRUSIVOS | `MZD` | `MZD` | `MZD` | `7.60` | T1 + T2 |
| 16 | INTRUSIVOS | `MZQ` | `MZQ` | `MZQ` | `12.29` | T1 + T2 |
| 17 | INTRUSIVOS | `AN` | `AN` | `LAM` | `9.31` | T1 |
| 18 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_M` | `14.74` | T1 + T2 |
| 19 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_MG` | `14.25` | T1 + T2 |
| 20 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_S` | `14.84` | T1 + T2 |
| 21 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_C` | `16.83` | T1 + T2 |
| 22 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_U` | `14.84` | T1 |
| 23 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT` | `14.84` | T2 |
| 24 | SEDIMENTARIOS | `LMT` | `LMT` | `NR` | `14.84` | T2 |
| 25 | SEDIMENTARIOS | `SHL` | `HFL` | `SHL_MA` | `14.84` | T1 + T2 |
| 26 | SEDIMENTARIOS | `OVD` | `OVD` | `OVD` | `14.84` | T2 |
| 27 | SEDIMENTARIOS | `OVD` | `OVD` | `-` | `14.84` | T2 |
| 28 | SEDIMENTARIOS | `QT` | `QT` | `QT` | `-1` | Excepción LGG |
| 29 | SEDIMENTARIOS | `QT` | `QT` | `-` | `-1` | Excepción LGG |
| 30 | METAMORFICAS | `LMT` | `GSK` | `LMT_M` | `11.15` | T1(Varios) + T2 |
| 31 | METAMORFICAS | `LMT` | `GSK` | `LMT_MG` | `11.15` | T1(Varios) + T2 |
| 32 | METAMORFICAS | `LMT` | `GSK` | `LMT_S` | `11.15` | T1(Varios) + T2 |
| 33 | METAMORFICAS | `LMT` | `GSK` | `LMT_C` | `11.15` | T1(Varios) + T2 |
| 34 | METAMORFICAS | `LMT` | `GSK` | `LMT_U` | `11.15` | T1(Varios) + T2 |
| 35 | METAMORFICAS | `LMT` | `PSK` | `LMT_M` | `12.63` | T1(Varios) + T2 |
| 36 | METAMORFICAS | `LMT` | `PSK` | `LMT_MG` | `12.63` | T1(Varios) + T2 |
| 37 | METAMORFICAS | `LMT` | `PSK` | `LMT_S` | `12.63` | T1(Varios) + T2 |
| 38 | METAMORFICAS | `LMT` | `PSK` | `LMT_C` | `12.63` | T1(Varios) + T2 |
| 39 | METAMORFICAS | `LMT` | `PSK` | `LMT_U` | `12.63` | T1(Varios) + T2 |
| 40 | METAMORFICAS | `LMT` | `MSK` | `LMT_M` | `12.63` | T1(Varios) + T2 |
| 41 | METAMORFICAS | `LMT` | `MSK` | `LMT_MG` | `12.63` | T1(Varios) + T2 |
| 42 | METAMORFICAS | `LMT` | `MSK` | `LMT_S` | `12.63` | T1(Varios) + T2 |
| 43 | METAMORFICAS | `LMT` | `MSK` | `LMT_C` | `12.63` | T1(Varios) + T2 |
| 44 | METAMORFICAS | `LMT` | `MSK` | `LMT_U` | `12.63` | T1(Varios) + T2 |
| 45 | METAMORFICAS | `LMT` | `ESK` | `LMT_M` | `12.63` | T1(Varios) + T2 |
| 46 | METAMORFICAS | `LMT` | `ESK` | `LMT_MG` | `12.63` | T1(Varios) + T2 |
| 47 | METAMORFICAS | `LMT` | `ESK` | `LMT_S` | `12.63` | T1(Varios) + T2 |
| 48 | METAMORFICAS | `LMT` | `ESK` | `LMT_C` | `12.63` | T1(Varios) + T2 |
| 49 | METAMORFICAS | `LMT` | `ESK` | `LMT_U` | `12.63` | T1(Varios) + T2 |
| 50 | METAMORFICAS | `LMT` | `MBC` | `LMT_M` | `11.78` | T1(Varios) + T2 |
| 51 | METAMORFICAS | `LMT` | `MBC` | `LMT_MG` | `11.78` | T1(Varios) + T2 |
| 52 | METAMORFICAS | `LMT` | `MBC` | `LMT_S` | `11.78` | T1(Varios) + T2 |
| 53 | METAMORFICAS | `LMT` | `MBC` | `LMT_C` | `11.78` | T1(Varios) + T2 |
| 54 | METAMORFICAS | `LMT` | `MBC` | `LMT_U` | `11.78` | T1(Varios) + T2 |
| 55 | METAMORFICAS | `LMT` | `MBL` | `LMT_M` | `13.34` | T1(Varios) + T2 |
| 56 | METAMORFICAS | `LMT` | `MBL` | `LMT_MG` | `13.34` | T1(Varios) + T2 |
| 57 | METAMORFICAS | `LMT` | `MBL` | `LMT_S` | `13.34` | T1(Varios) + T2 |
| 58 | METAMORFICAS | `LMT` | `MBL` | `LMT_C` | `13.34` | T1(Varios) + T2 |
| 59 | METAMORFICAS | `LMT` | `MBL` | `LMT_U` | `13.34` | T1(Varios) + T2 |
| 60 | METAMORFICAS | `SHL` | `HFL` | `-` | `12.63` | T1 |
| 61 | METAMORFICAS | `SND` | `QZT` | `-` | `12.63` | T1 |
| 62 | BRECHAS | `TBX` | `TBX` | `TBX` | `13.72` | T1 + T2 |
| 63 | BRECHAS | `TBX` | `BX` | `TBX` | `13.72` | T2 |
| 64 | BRECHAS | `HBX` | `HBX` | `HBX` | `11.41` | T1 + T2 |
| 65 | BRECHAS | `MBX` | `MBX` | `MBX` | `11.41` | T1 + T2 |
| 66 | ENDOSKARN | `MZB` | `EPG` | `MZB_EQ` | `9.87` | T1(Intrusivo) + T2 |
| 67 | ENDOSKARN | `MZB` | `EPG` | `MZB_P` | `9.87` | T1(Intrusivo) + T2 |
| 68 | ENDOSKARN | `MZB` | `EPG` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 69 | ENDOSKARN | `MZB` | `EGT` | `MZB_EQ` | `9.87` | T1(Intrusivo) + T2 |
| 70 | ENDOSKARN | `MZB` | `EGT` | `MZB_P` | `9.87` | T1(Intrusivo) + T2 |
| 71 | ENDOSKARN | `MZB` | `EGT` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 72 | ENDOSKARN | `MBF1` | `EPG` | `MBF1` | `9.87` | T1(Intrusivo) + T2 |
| 73 | ENDOSKARN | `MBF1` | `EPG` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 74 | ENDOSKARN | `MBF1` | `EGT` | `MBF1` | `9.87` | T1(Intrusivo) + T2 |
| 75 | ENDOSKARN | `MBF1` | `EGT` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 76 | ENDOSKARN | `MBF2` | `EPG` | `MBF2` | `9.87` | T1(Intrusivo) + T2 |
| 77 | ENDOSKARN | `MBF2` | `EPG` | `MBF_P` | `9.87` | T1(Intrusivo) + T2 |
| 78 | ENDOSKARN | `MBF2` | `EPG` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 79 | ENDOSKARN | `MBF2` | `EGT` | `MBF2` | `9.87` | T1(Intrusivo) + T2 |
| 80 | ENDOSKARN | `MBF2` | `EGT` | `MBF_P` | `9.87` | T1(Intrusivo) + T2 |
| 81 | ENDOSKARN | `MBF2` | `EGT` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 82 | ENDOSKARN | `MZM` | `EPG` | `MZM_F` | `9.87` | T1(Intrusivo) + T2 |
| 83 | ENDOSKARN | `MZM` | `EPG` | `MZM_M` | `9.87` | T1(Intrusivo) + T2 |
| 84 | ENDOSKARN | `MZM` | `EPG` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 85 | ENDOSKARN | `MZM` | `EGT` | `MZM_F` | `9.87` | T1(Intrusivo) + T2 |
| 86 | ENDOSKARN | `MZM` | `EGT` | `MZM_M` | `9.87` | T1(Intrusivo) + T2 |
| 87 | ENDOSKARN | `MZM` | `EGT` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 88 | ENDOSKARN | `MZH` | `EPG` | `MZH_1` | `9.87` | T1(Intrusivo) + T2 |
| 89 | ENDOSKARN | `MZH` | `EPG` | `MZH_2` | `9.87` | T1(Intrusivo) + T2 |
| 90 | ENDOSKARN | `MZH` | `EPG` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 91 | ENDOSKARN | `MZH` | `EGT` | `MZH_1` | `9.87` | T1(Intrusivo) + T2 |
| 92 | ENDOSKARN | `MZH` | `EGT` | `MZH_2` | `9.87` | T1(Intrusivo) + T2 |
| 93 | ENDOSKARN | `MZH` | `EGT` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 94 | ENDOSKARN | `MZD` | `EPG` | `MZD` | `9.87` | T1(Intrusivo) + T2 |
| 95 | ENDOSKARN | `MZD` | `EPG` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 96 | ENDOSKARN | `MZD` | `EGT` | `MZD` | `9.87` | T1(Intrusivo) + T2 |
| 97 | ENDOSKARN | `MZD` | `EGT` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 98 | ENDOSKARN | `MZQ` | `EPG` | `MZQ` | `9.87` | T1(Intrusivo) + T2 |
| 99 | ENDOSKARN | `MZQ` | `EPG` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 100 | ENDOSKARN | `MZQ` | `EGT` | `MZQ` | `9.87` | T1(Intrusivo) + T2 |
| 101 | ENDOSKARN | `MZQ` | `EGT` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 102 | ENDOSKARN | `AN` | `EPG` | `LAM` | `9.87` | T1(Intrusivo) + T2 |
| 103 | ENDOSKARN | `AN` | `EPG` | `-` | `9.87` | T1(Intrusivo) + T2 |
| 104 | ENDOSKARN | `AN` | `EGT` | `LAM` | `9.87` | T1(Intrusivo) + T2 |
| 105 | ENDOSKARN | `AN` | `EGT` | `-` | `9.87` | T1(Intrusivo) + T2 |