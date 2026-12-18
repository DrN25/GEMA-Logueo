# GEMA-Logueo (GeoLog Pro 2.0)

Sistema web para el **logueo geotécnico de testigos diamantinos**, cálculo continuo de **RMR '76 / '89**, registro de **estructuras orientadas**, **ensayos PLT regulares** y auditoría masiva de planillas Excel, alineado a la base de datos SQL Server **GEMA**.

**Stack principal:** FastAPI · SQLAlchemy · PyODBC / PyMSSQL · Pandas / OpenPyXL · python-docx / fpdf2 · React 19 · TypeScript · Vite · Tailwind CSS 3.4

---

## Acceso al sistema

| Modalidad | URL | Descripción |
|---|---|---|
| **Autohosteado (activo)** | https://gema-logueo.netlify.app | Instancia autohosteada y mantenida por nuestro equipo, lista para acceso directo |
| **Equipo host propio** | https://logueo.mapeogema.dpdns.org/ | Requiere instalación, configuración en un equipo host propio y mantenerlo encendido |
| **Solo local (`.bat`)** | http://localhost:5173 | Uso únicamente en la misma PC ejecutando `iniciar_proyecto.bat` |

---

## Funcionalidades principales

- **Collar, Survey y LGG (Logueo General):** gestión por proyectos (`Ferrobamba`, `Chalcobamba`, `Charcas`), control de continuidad de corridas, RQD, recuperación, fracturas, litologías en cascada, matriz Resistencia × Intemperismo y fotos por corrida.
- **Logueo Estructural (`EST`) y Validación RMR:** asociación espacial con corridas LGG, cálculo continuo Bieniawski '76 / '89, dashboard RQD e intervalos de espaciamiento.
- **Ensayos PLT Regulares:** vista interactiva por corrida/sondaje, vista tabla, resumen estadístico y consulta global paginada con exportación a plantilla Excel.
- **Auditoría Excel DDH/PLT y Reportes:** validación cruzada cuádruple (`Collar`, `Survey`, `LGG`, `EST`, `RMR`), auditoría masiva de Excel PLT y generación de informes individuales (`DOCX` / `PDF`) y partes diarios.

---

## Requisitos previos

| Herramienta | Versión / Detalle | Uso |
|---|---|---|
| **Python** | `3.11+` (recomendado; compatible con `3.10+`) | Backend FastAPI, auditorías y reportes |
| **Node.js / npm** | Node `18+` y npm `9+` | Frontend React + Vite |
| **SQL Server + ODBC** | MS SQL Server / Express + **ODBC Driver 17** (o **18**) for SQL Server | Base de datos principal `GEMA` (si falla la conexión, cae a SQLite local `geolog.db` + esquemas adjuntos) |
| **Docker** *(opcional)* | Docker + Docker Compose | Contenedor backend en puerto `8000` |

---

## Estructura del repositorio

```text
GEMA-Logueo/
├── docker-compose.yml          # Servicio backend en contenedor (puerto 8000)
├── iniciar_proyecto.bat        # Arranque automático en Windows (backend + frontend)
├── compartir_proyecto.bat      # Túnel Cloudflare para frontend + backend
├── backend/
│   ├── run.py                  # Punto de entrada local (uvicorn en 127.0.0.1:8000)
│   ├── requirements.txt        # Dependencias Python de producción
│   ├── requirements-dev.txt    # Dependencias de pruebas (pytest, httpx)
│   ├── Dockerfile              # Imagen python:3.11-slim + msodbcsql17
│   ├── tests/                  # Pruebas Pytest (validación SSOT, PLT, informes)
│   └── app/                    # Routers, modelos, motor SSOT y cálculo RMR/PLT
├── frontend/
│   ├── package.json            # Dependencias y scripts Vite/Vitest/TypeScript
│   ├── vite.config.ts          # Puerto 5173 + proxy /api -> 127.0.0.1:8000
│   └── src/                    # Módulos Collar, LGG, EST, RMR, PLT, Reportes
└── tests/                      # Pruebas JS/MJS de soporte (almacenamiento, registro)
```

---

## Configuración de variables de entorno

### 1. Backend (`backend/.env`)

| Variable | Requerida | Descripción |
|---|---|---|
| `HOST` / `PORT` | Opcional | Host y puerto de escucha local (por defecto `127.0.0.1` y `8000`). |
| `DATABASE_URL` | Opcional | Cadena SQLAlchemy completa (SQL Server o `sqlite:///...`). Si se omite, usa `DB_*`. |
| `DB_SERVER` | Sí *(SQL Server)* | Instancia SQL Server (por defecto `localhost\SQLEXPRESS`). |
| `DB_NAME` | Sí *(SQL Server)* | Nombre de la base de datos (por defecto `GEMA`). |
| `DB_TRUSTED` | Sí *(SQL Server)* | `yes` para autenticación integrada Windows; `no` para usuario/clave. |
| `DB_USER` / `DB_PASSWORD` | Si `DB_TRUSTED=no` | Credenciales SQL Server. |
| `DB_DRIVER` | Opcional | Driver ODBC alternativo si no están Driver 17/18. |

### 2. Frontend (`frontend/.env`)

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `VITE_API_BASE` | *(vacío)* | URL base explícita de la API (vacío usa proxy local `/api`). |
| `VITE_PROXY_TARGET` | `http://localhost:8000` | Destino al que Vite redirige `/api` en desarrollo. |

---

## Instalación y ejecución

### Opción 1: Inicio automático en Windows

Haz doble clic o ejecuta desde la raíz del proyecto:

```bat
iniciar_proyecto.bat
```

El script verifica `python` y `node`, crea `backend/venv`, instala `requirements.txt` y `node_modules` si no existen, libera los puertos `5173` y `8000`, inicia backend y frontend y abre `http://localhost:5173`.

- Para compartir temporalmente mediante Cloudflare Tunnel, usa `compartir_proyecto.bat`.

### Opción 2: Instalación manual (Windows / Linux / macOS)

1. **Clonar el repositorio:**
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd GEMA-Logueo
   ```

2. **Configurar e iniciar el Backend (`http://127.0.0.1:8000`):**
   ```bash
   cd backend
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # Linux/macOS:
   # source venv/bin/activate

   pip install -r requirements.txt
   python run.py
   ```
   Documentación interactiva Swagger disponible en `http://127.0.0.1:8000/docs` y chequeo en `GET /api/health`.

3. **Configurar e iniciar el Frontend (`http://127.0.0.1:5173`):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Opción 3: Backend con Docker

Requiere tener creada la red externa `gema_proxy` (`docker network create gema_proxy`) y el archivo `backend/.env`:

```bash
docker compose up -d --build
```

---

## Base de datos

- El backend intenta conectar primero vía `DATABASE_URL` y luego con **SQL Server** (`ODBC Driver 17`, `ODBC Driver 18` o `DB_DRIVER`).
- Si no logra conectarse a SQL Server, cae en SQLite local emulando los esquemas `dbo`, `cat` y `plt` (`backend/app/geolog.db`, `geolog_dbo.db`, `geolog_cat.db`, `geolog_plt.db`).
- Al iniciar con `python run.py`, valida y crea las tablas/columnas faltantes cuando aplica.

---

## Pruebas y compilación

```bash
# Tests backend (requiere requirements-dev.txt)
cd backend
pip install -r requirements-dev.txt
pytest -v

# Tests y compilación frontend
cd frontend
npm run test
npx vite build
npm run lint
```
