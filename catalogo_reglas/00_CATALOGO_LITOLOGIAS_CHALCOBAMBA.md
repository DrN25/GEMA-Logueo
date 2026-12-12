# Catálogo de Litologías Válidas y Factor K (Chalcobamba)

## 1. Reglas Generales de Uso

- **Alcance:** Catálogo maestro para el depósito **Chalcobamba** (aplica también a **Charcas**) construido a partir de la tabla oficial de leyenda (**Hoja 1**, con `GSK = 11.15` corregido desde `11.5` y `LMT_Mg` estandarizado a `LMT_MG`), más las excepciones de cobertura `QT` y `OVD` aprobadas para LGG/Estructural. Existen **103 combinaciones válidas**. Ni `QT` ni `OVD` poseen Factor K asignado en la Hoja 1, por lo que se habilitan en `SEDIMENTARIOS` con `Factor K = -1`. (`NR` permanece fuera de catálogo).
- **Orden estricto (cascada):** Primero se elige **Lito 1**, luego **Lito 2** y finalmente **Lito 3**. Cada elección restringe las opciones válidas del siguiente nivel.
- **Campos obligatorios y formato exacto:** Los tres campos son obligatorios y se usan en **MAYÚSCULAS** exactas (por ejemplo, `LMT_MG`, `MZQ_1A`). No se aceptan variaciones de escritura (`LMTM`, `LMT-M`, espacios) ni códigos fuera de este catálogo.
- **Significado de `-`, vacío y `-1`:** El símbolo **`-`** en `Lito 3` significa explícitamente *sin subtipo litológico* (cuando la combinación lo define así). Un campo vacío (`""`) no es válido ni debe interpretarse como `-1` (*sin información*).
- **Leyenda de la columna `Fuente`:**
  - `Hoja 1`: Combinación directa de la tabla de Chalcobamba.
  - `Hoja 1 (HBX / LMT)`, `Hoja 1 (HBX / SHL)`, `Hoja 1 (HBX / varios)`, `Hoja 1 (MBX / varios)`: Expansión fiel de la barra `/` en `Lito 1` para brechas *crackle* e ígneas (los `varios` corresponden a los 5 intrusivos de Chalcobamba: `DI`, `MZM`, `MZH`, `MZB`, `MZQ`).
  - `Hoja 1 (Intrusivo)`: Expansión de `INTRUSIVO | EPG/EGT | varios` a los 5 intrusivos de Chalcobamba con sus propios subtipos `Lito 3`.
  - `Hoja 1 + Ferro`: Combinación `SHL | HFL | -` (`K = 12.63`, `METAMORFICAS`) alineada con `-` como en Ferrobamba para distinguir Hornfels (`12.63`) de `SHL | HFL | SHL_MA` (`14.84`, `SEDIMENTARIOS`).
  - `Excepción LGG`: Combinaciones de cobertura `QT` (cuaternario) y `OVD` (overburden) habilitadas en todos los depósitos dentro de `SEDIMENTARIOS` con `Factor K = -1` (sin Factor K asignado).

---

## 2. Códigos Válidos y Grupos Geológicos

### Listas cerradas por columna

- **Lito 1 (13 códigos):** `DI`, `HBX`, `LMT`, `MBX`, `MZB`, `MZH`, `MZM`, `MZQ`, `OVD`, `QT`, `SHL`, `SND`, `TBX`
- **Lito 2 (21 códigos):** `DI`, `EGT`, `EPG`, `ESK`, `GSK`, `HBX`, `HFL`, `LMT`, `MBC`, `MBL`, `MBX`, `MSK`, `MZB`, `MZH`, `MZM`, `MZQ`, `OVD`, `PSK`, `QT`, `QZT`, `TBX`
- **Lito 3 (38 códigos):** `-`, `DIO_1`, `DIO_2`, `DIO_P`, `HBX_CG`, `HBX_CI`, `HBX_CM`, `HBX_CP`, `HBX_CS`, `HBX_MG`, `HBX_MI`, `HBX_MM`, `HBX_MP`, `HBX_MS`, `HBX_P`, `HBX_U`, `LMT_C`, `LMT_M`, `LMT_MG`, `LMT_S`, `LMT_U`, `MBX`, `MZB_1`, `MZB_2`, `MZH`, `MZH_J`, `MZH_K`, `MZM_1`, `MZM_2`, `MZQ_1A`, `MZQ_1B`, `MZQ_2`, `MZQ_3A`, `MZQ_3B`, `OVD`, `QT`, `SHL_MA`, `TBX`

### Grupos geológicos

| Grupo Geológico | Combinaciones | Rango Factor K |
| :--- | :---: | :---: |
| `INTRUSIVOS` | 15 | `7.60 – 12.29` |
| `SEDIMENTARIOS` | 10 | `14.25 – 16.83` (`QT`, `OVD`: `-1`) |
| `METAMORFICAS` | 20 | `11.15 – 13.34` |
| `BRECHAS` | 28 | `11.41 – 13.72` |
| `ENDOSKARN` | 30 | `9.87` |
| **Total** | **103** | — |

---

## 3. Árbol de Cascada `Lito 1 → Lito 2 → Lito 3`

Cada `Lito 1` habilita únicamente los `Lito 2` y `Lito 3` listados debajo:

- **`DI`** *(11 combinaciones)*
  - `DI` → `DIO_1` (`K = 7.60`), `DIO_2` (`K = 7.60`), `DIO_P` (`K = 7.60`) `[INTRUSIVOS]`
  - `EPG` → `DIO_1`, `DIO_2`, `DIO_P` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `DIO_1`, `DIO_2`, `DIO_P` (`K = 9.87`) `[ENDOSKARN]`
  - `HBX` → `HBX_CI` (`K = 11.41`) `[BRECHAS]`
  - `MBX` → `MBX` (`K = 11.41`) `[BRECHAS]`
- **`MZM`** *(8 combinaciones)*
  - `MZM` → `MZM_1` (`K = 8.61`), `MZM_2` (`K = 9.31`) `[INTRUSIVOS]`
  - `EPG` → `MZM_1`, `MZM_2` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZM_1`, `MZM_2` (`K = 9.87`) `[ENDOSKARN]`
  - `HBX` → `HBX_CI` (`K = 11.41`) `[BRECHAS]`
  - `MBX` → `MBX` (`K = 11.41`) `[BRECHAS]`
- **`MZH`** *(11 combinaciones)*
  - `MZH` → `MZH` (`K = 11.62`), `MZH_K` (`K = 9.31`), `MZH_J` (`K = 9.31`) `[INTRUSIVOS]`
  - `EPG` → `MZH`, `MZH_K`, `MZH_J` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZH`, `MZH_K`, `MZH_J` (`K = 9.87`) `[ENDOSKARN]`
  - `HBX` → `HBX_CI` (`K = 11.41`) `[BRECHAS]`
  - `MBX` → `MBX` (`K = 11.41`) `[BRECHAS]`
- **`MZB`** *(8 combinaciones)*
  - `MZB` → `MZB_1` (`K = 9.20`), `MZB_2` (`K = 7.60`) `[INTRUSIVOS]`
  - `EPG` → `MZB_1`, `MZB_2` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZB_1`, `MZB_2` (`K = 9.87`) `[ENDOSKARN]`
  - `HBX` → `HBX_CI` (`K = 11.41`) `[BRECHAS]`
  - `MBX` → `MBX` (`K = 11.41`) `[BRECHAS]`
- **`MZQ`** *(17 combinaciones)*
  - `MZQ` → `MZQ_1A`, `MZQ_1B`, `MZQ_2`, `MZQ_3A`, `MZQ_3B` (`K = 12.29`) `[INTRUSIVOS]`
  - `EPG` → `MZQ_1A`, `MZQ_1B`, `MZQ_2`, `MZQ_3A`, `MZQ_3B` (`K = 9.87`) `[ENDOSKARN]`
  - `EGT` → `MZQ_1A`, `MZQ_1B`, `MZQ_2`, `MZQ_3A`, `MZQ_3B` (`K = 9.87`) `[ENDOSKARN]`
  - `HBX` → `HBX_CI` (`K = 11.41`) `[BRECHAS]`
  - `MBX` → `MBX` (`K = 11.41`) `[BRECHAS]`
- **`LMT`** *(26 combinaciones)*
  - `LMT` → `LMT_M` (`K = 14.74`), `LMT_MG` (`K = 14.25`), `LMT_S` (`K = 14.84`), `LMT_C` (`K = 16.83`), `LMT_U` (`K = 14.84`) `[SEDIMENTARIOS]`
  - `GSK` → `LMT_M`, `LMT_S`, `LMT_U` (`K = 11.15`) `[METAMORFICAS]`
  - `PSK` → `LMT_MG`, `LMT_S`, `LMT_U` (`K = 12.63`) `[METAMORFICAS]`
  - `MSK` → `LMT_MG`, `LMT_M`, `LMT_U` (`K = 12.63`) `[METAMORFICAS]`
  - `ESK` → `LMT_M`, `LMT_MG`, `LMT_U` (`K = 12.63`) `[METAMORFICAS]`
  - `MBC` → `LMT_MG`, `LMT_S`, `LMT_M` (`K = 11.78`) `[METAMORFICAS]`
  - `MBL` → `LMT_MG`, `LMT_S`, `LMT_M` (`K = 13.34`) `[METAMORFICAS]`
  - `HBX` → `HBX_CM`, `HBX_CG`, `HBX_CP` (`K = 11.41`) `[BRECHAS]`
- **`SHL`** *(3 combinaciones)*
  - `HFL` → `SHL_MA` (`K = 14.84`) `[SEDIMENTARIOS]`, `-` (`K = 12.63`) `[METAMORFICAS]`
  - `HBX` → `HBX_CS` (`K = 11.41`) `[BRECHAS]`
- **`SND`** *(1 combinación)*
  - `QZT` → `-` (`K = 12.63`) `[METAMORFICAS]`
- **`TBX`** *(1 combinación)*
  - `TBX` → `TBX` (`K = 13.72`) `[BRECHAS]`
- **`HBX`** *(12 combinaciones)*
  - `HBX` → `HBX_MM`, `HBX_MG`, `HBX_MP`, `HBX_MI`, `HBX_MS`, `HBX_P`, `HBX_CM`, `HBX_CG`, `HBX_CP`, `HBX_CI`, `HBX_CS`, `HBX_U` (`K = 11.41`) `[BRECHAS]`
- **`MBX`** *(1 combinación)*
  - `MBX` → `MBX` (`K = 11.41`) `[BRECHAS]`
- **`OVD`** *(2 combinaciones; excepción sin Factor K)*
  - `OVD` → `OVD` (`K = -1`), `-` (`K = -1`) `[SEDIMENTARIOS]`
- **`QT`** *(2 combinaciones; excepción sin Factor K)*
  - `QT` → `QT` (`K = -1`), `-` (`K = -1`) `[SEDIMENTARIOS]`

---

## 4. Catálogo Maestro de las 103 Combinaciones Válidas y Factor K

| # | Grupo | Lito 1 | Lito 2 | Lito 3 | Factor K | Fuente |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| 1 | INTRUSIVOS | `DI` | `DI` | `DIO_1` | `7.60` | Hoja 1 |
| 2 | INTRUSIVOS | `DI` | `DI` | `DIO_2` | `7.60` | Hoja 1 |
| 3 | INTRUSIVOS | `DI` | `DI` | `DIO_P` | `7.60` | Hoja 1 |
| 4 | INTRUSIVOS | `MZM` | `MZM` | `MZM_1` | `8.61` | Hoja 1 |
| 5 | INTRUSIVOS | `MZM` | `MZM` | `MZM_2` | `9.31` | Hoja 1 |
| 6 | INTRUSIVOS | `MZH` | `MZH` | `MZH` | `11.62` | Hoja 1 |
| 7 | INTRUSIVOS | `MZH` | `MZH` | `MZH_K` | `9.31` | Hoja 1 |
| 8 | INTRUSIVOS | `MZH` | `MZH` | `MZH_J` | `9.31` | Hoja 1 |
| 9 | INTRUSIVOS | `MZB` | `MZB` | `MZB_1` | `9.20` | Hoja 1 |
| 10 | INTRUSIVOS | `MZB` | `MZB` | `MZB_2` | `7.60` | Hoja 1 |
| 11 | INTRUSIVOS | `MZQ` | `MZQ` | `MZQ_1A` | `12.29` | Hoja 1 |
| 12 | INTRUSIVOS | `MZQ` | `MZQ` | `MZQ_1B` | `12.29` | Hoja 1 |
| 13 | INTRUSIVOS | `MZQ` | `MZQ` | `MZQ_2` | `12.29` | Hoja 1 |
| 14 | INTRUSIVOS | `MZQ` | `MZQ` | `MZQ_3A` | `12.29` | Hoja 1 |
| 15 | INTRUSIVOS | `MZQ` | `MZQ` | `MZQ_3B` | `12.29` | Hoja 1 |
| 16 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_M` | `14.74` | Hoja 1 |
| 17 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_MG` | `14.25` | Hoja 1 |
| 18 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_S` | `14.84` | Hoja 1 |
| 19 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_C` | `16.83` | Hoja 1 |
| 20 | SEDIMENTARIOS | `LMT` | `LMT` | `LMT_U` | `14.84` | Hoja 1 |
| 21 | SEDIMENTARIOS | `SHL` | `HFL` | `SHL_MA` | `14.84` | Hoja 1 |
| 22 | SEDIMENTARIOS | `QT` | `QT` | `QT` | `-1` | Excepción LGG |
| 23 | SEDIMENTARIOS | `QT` | `QT` | `-` | `-1` | Excepción LGG |
| 24 | METAMORFICAS | `LMT` | `GSK` | `LMT_M` | `11.15` | Hoja 1 |
| 25 | METAMORFICAS | `LMT` | `GSK` | `LMT_S` | `11.15` | Hoja 1 |
| 26 | METAMORFICAS | `LMT` | `GSK` | `LMT_U` | `11.15` | Hoja 1 |
| 27 | METAMORFICAS | `LMT` | `PSK` | `LMT_MG` | `12.63` | Hoja 1 |
| 28 | METAMORFICAS | `LMT` | `PSK` | `LMT_S` | `12.63` | Hoja 1 |
| 29 | METAMORFICAS | `LMT` | `PSK` | `LMT_U` | `12.63` | Hoja 1 |
| 30 | METAMORFICAS | `LMT` | `MSK` | `LMT_MG` | `12.63` | Hoja 1 |
| 31 | METAMORFICAS | `LMT` | `MSK` | `LMT_M` | `12.63` | Hoja 1 |
| 32 | METAMORFICAS | `LMT` | `MSK` | `LMT_U` | `12.63` | Hoja 1 |
| 33 | METAMORFICAS | `LMT` | `ESK` | `LMT_M` | `12.63` | Hoja 1 |
| 34 | METAMORFICAS | `LMT` | `ESK` | `LMT_MG` | `12.63` | Hoja 1 |
| 35 | METAMORFICAS | `LMT` | `ESK` | `LMT_U` | `12.63` | Hoja 1 |
| 36 | METAMORFICAS | `LMT` | `MBC` | `LMT_MG` | `11.78` | Hoja 1 |
| 37 | METAMORFICAS | `LMT` | `MBC` | `LMT_S` | `11.78` | Hoja 1 |
| 38 | METAMORFICAS | `LMT` | `MBC` | `LMT_M` | `11.78` | Hoja 1 |
| 39 | METAMORFICAS | `LMT` | `MBL` | `LMT_MG` | `13.34` | Hoja 1 |
| 40 | METAMORFICAS | `LMT` | `MBL` | `LMT_S` | `13.34` | Hoja 1 |
| 41 | METAMORFICAS | `LMT` | `MBL` | `LMT_M` | `13.34` | Hoja 1 |
| 42 | METAMORFICAS | `SHL` | `HFL` | `-` | `12.63` | Hoja 1 + Ferro |
| 43 | METAMORFICAS | `SND` | `QZT` | `-` | `12.63` | Hoja 1 |
| 44 | BRECHAS | `TBX` | `TBX` | `TBX` | `13.72` | Hoja 1 |
| 45 | BRECHAS | `HBX` | `HBX` | `HBX_MM` | `11.41` | Hoja 1 |
| 46 | BRECHAS | `HBX` | `HBX` | `HBX_MG` | `11.41` | Hoja 1 |
| 47 | BRECHAS | `HBX` | `HBX` | `HBX_MP` | `11.41` | Hoja 1 |
| 48 | BRECHAS | `HBX` | `HBX` | `HBX_MI` | `11.41` | Hoja 1 |
| 49 | BRECHAS | `HBX` | `HBX` | `HBX_MS` | `11.41` | Hoja 1 |
| 50 | BRECHAS | `HBX` | `HBX` | `HBX_P` | `11.41` | Hoja 1 |
| 51 | BRECHAS | `HBX` | `HBX` | `HBX_CM` | `11.41` | Hoja 1 |
| 52 | BRECHAS | `LMT` | `HBX` | `HBX_CM` | `11.41` | Hoja 1 (HBX / LMT) |
| 53 | BRECHAS | `HBX` | `HBX` | `HBX_CG` | `11.41` | Hoja 1 |
| 54 | BRECHAS | `LMT` | `HBX` | `HBX_CG` | `11.41` | Hoja 1 (HBX / LMT) |
| 55 | BRECHAS | `HBX` | `HBX` | `HBX_CP` | `11.41` | Hoja 1 |
| 56 | BRECHAS | `LMT` | `HBX` | `HBX_CP` | `11.41` | Hoja 1 (HBX / LMT) |
| 57 | BRECHAS | `HBX` | `HBX` | `HBX_CI` | `11.41` | Hoja 1 |
| 58 | BRECHAS | `DI` | `HBX` | `HBX_CI` | `11.41` | Hoja 1 (HBX / varios) |
| 59 | BRECHAS | `MZM` | `HBX` | `HBX_CI` | `11.41` | Hoja 1 (HBX / varios) |
| 60 | BRECHAS | `MZH` | `HBX` | `HBX_CI` | `11.41` | Hoja 1 (HBX / varios) |
| 61 | BRECHAS | `MZB` | `HBX` | `HBX_CI` | `11.41` | Hoja 1 (HBX / varios) |
| 62 | BRECHAS | `MZQ` | `HBX` | `HBX_CI` | `11.41` | Hoja 1 (HBX / varios) |
| 63 | BRECHAS | `HBX` | `HBX` | `HBX_CS` | `11.41` | Hoja 1 |
| 64 | BRECHAS | `SHL` | `HBX` | `HBX_CS` | `11.41` | Hoja 1 (HBX / SHL) |
| 65 | BRECHAS | `HBX` | `HBX` | `HBX_U` | `11.41` | Hoja 1 |
| 66 | BRECHAS | `MBX` | `MBX` | `MBX` | `11.41` | Hoja 1 |
| 67 | BRECHAS | `DI` | `MBX` | `MBX` | `11.41` | Hoja 1 (MBX / varios) |
| 68 | BRECHAS | `MZM` | `MBX` | `MBX` | `11.41` | Hoja 1 (MBX / varios) |
| 69 | BRECHAS | `MZH` | `MBX` | `MBX` | `11.41` | Hoja 1 (MBX / varios) |
| 70 | BRECHAS | `MZB` | `MBX` | `MBX` | `11.41` | Hoja 1 (MBX / varios) |
| 71 | BRECHAS | `MZQ` | `MBX` | `MBX` | `11.41` | Hoja 1 (MBX / varios) |
| 72 | ENDOSKARN | `DI` | `EPG` | `DIO_1` | `9.87` | Hoja 1 (Intrusivo) |
| 73 | ENDOSKARN | `DI` | `EPG` | `DIO_2` | `9.87` | Hoja 1 (Intrusivo) |
| 74 | ENDOSKARN | `DI` | `EPG` | `DIO_P` | `9.87` | Hoja 1 (Intrusivo) |
| 75 | ENDOSKARN | `DI` | `EGT` | `DIO_1` | `9.87` | Hoja 1 (Intrusivo) |
| 76 | ENDOSKARN | `DI` | `EGT` | `DIO_2` | `9.87` | Hoja 1 (Intrusivo) |
| 77 | ENDOSKARN | `DI` | `EGT` | `DIO_P` | `9.87` | Hoja 1 (Intrusivo) |
| 78 | ENDOSKARN | `MZM` | `EPG` | `MZM_1` | `9.87` | Hoja 1 (Intrusivo) |
| 79 | ENDOSKARN | `MZM` | `EPG` | `MZM_2` | `9.87` | Hoja 1 (Intrusivo) |
| 80 | ENDOSKARN | `MZM` | `EGT` | `MZM_1` | `9.87` | Hoja 1 (Intrusivo) |
| 81 | ENDOSKARN | `MZM` | `EGT` | `MZM_2` | `9.87` | Hoja 1 (Intrusivo) |
| 82 | ENDOSKARN | `MZH` | `EPG` | `MZH` | `9.87` | Hoja 1 (Intrusivo) |
| 83 | ENDOSKARN | `MZH` | `EPG` | `MZH_K` | `9.87` | Hoja 1 (Intrusivo) |
| 84 | ENDOSKARN | `MZH` | `EPG` | `MZH_J` | `9.87` | Hoja 1 (Intrusivo) |
| 85 | ENDOSKARN | `MZH` | `EGT` | `MZH` | `9.87` | Hoja 1 (Intrusivo) |
| 86 | ENDOSKARN | `MZH` | `EGT` | `MZH_K` | `9.87` | Hoja 1 (Intrusivo) |
| 87 | ENDOSKARN | `MZH` | `EGT` | `MZH_J` | `9.87` | Hoja 1 (Intrusivo) |
| 88 | ENDOSKARN | `MZB` | `EPG` | `MZB_1` | `9.87` | Hoja 1 (Intrusivo) |
| 89 | ENDOSKARN | `MZB` | `EPG` | `MZB_2` | `9.87` | Hoja 1 (Intrusivo) |
| 90 | ENDOSKARN | `MZB` | `EGT` | `MZB_1` | `9.87` | Hoja 1 (Intrusivo) |
| 91 | ENDOSKARN | `MZB` | `EGT` | `MZB_2` | `9.87` | Hoja 1 (Intrusivo) |
| 92 | ENDOSKARN | `MZQ` | `EPG` | `MZQ_1A` | `9.87` | Hoja 1 (Intrusivo) |
| 93 | ENDOSKARN | `MZQ` | `EPG` | `MZQ_1B` | `9.87` | Hoja 1 (Intrusivo) |
| 94 | ENDOSKARN | `MZQ` | `EPG` | `MZQ_2` | `9.87` | Hoja 1 (Intrusivo) |
| 95 | ENDOSKARN | `MZQ` | `EPG` | `MZQ_3A` | `9.87` | Hoja 1 (Intrusivo) |
| 96 | ENDOSKARN | `MZQ` | `EPG` | `MZQ_3B` | `9.87` | Hoja 1 (Intrusivo) |
| 97 | ENDOSKARN | `MZQ` | `EGT` | `MZQ_1A` | `9.87` | Hoja 1 (Intrusivo) |
| 98 | ENDOSKARN | `MZQ` | `EGT` | `MZQ_1B` | `9.87` | Hoja 1 (Intrusivo) |
| 99 | ENDOSKARN | `MZQ` | `EGT` | `MZQ_2` | `9.87` | Hoja 1 (Intrusivo) |
| 100 | ENDOSKARN | `MZQ` | `EGT` | `MZQ_3A` | `9.87` | Hoja 1 (Intrusivo) |
| 101 | ENDOSKARN | `MZQ` | `EGT` | `MZQ_3B` | `9.87` | Hoja 1 (Intrusivo) |
| 102 | SEDIMENTARIOS | `OVD` | `OVD` | `OVD` | `-1` | Excepción LGG |
| 103 | SEDIMENTARIOS | `OVD` | `OVD` | `-` | `-1` | Excepción LGG |