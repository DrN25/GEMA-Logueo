import threading
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.core.audit_executor import get_executor_status, shutdown_audit_executor
from app.core.gzip_middleware import SelectiveGZipMiddleware
from app.database import engine
from app.routers import taladros, catalogs, calculations, auditoria, auditoria_plt, validation, reports, lgg_photos, plt_regulares


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        yield
    finally:
        shutdown_audit_executor()


app = FastAPI(
    title="Geolog Pro API",
    description="API Modularizada y Optimizada de Geolog Pro 2.0",
    version="2.0",
    lifespan=lifespan,
)

# Habilitar CORS para desarrollo local con Vite
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)
app.add_middleware(SelectiveGZipMiddleware, minimum_size=1024, compresslevel=4)

lgg_photos.UPLOADS_ROOT.mkdir(parents=True, exist_ok=True)
app.mount("/api/uploads", StaticFiles(directory=str(lgg_photos.UPLOADS_ROOT)), name="uploads")

# Incluir los sub-routers de la aplicación
app.include_router(plt_regulares.router)
app.include_router(taladros.router)
app.include_router(catalogs.router)
app.include_router(calculations.router)
app.include_router(auditoria.router)
app.include_router(auditoria_plt.router)
app.include_router(validation.router)
app.include_router(reports.router)
app.include_router(lgg_photos.router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Geolog Pro 2.0 API",
        "documentation": "/docs"
    }

_HEALTH_CACHE_LOCK = threading.Lock()
_HEALTH_LAST_OK_AT = 0.0
_HEALTH_OK_TTL_S = 10.0


@app.get("/api/health")
def health_check(fresh: bool = Query(False)):
    global _HEALTH_LAST_OK_AT
    now = time.monotonic()
    if not fresh:
        with _HEALTH_CACHE_LOCK:
            if _HEALTH_LAST_OK_AT > 0 and (now - _HEALTH_LAST_OK_AT) < _HEALTH_OK_TTL_S:
                return {"status": "ok", "db": "connected", "cached": True, "audit_executor": get_executor_status()}
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        with _HEALTH_CACHE_LOCK:
            _HEALTH_LAST_OK_AT = time.monotonic()
        return {"status": "ok", "db": "connected", "audit_executor": get_executor_status()}
    except Exception as exc:
        with _HEALTH_CACHE_LOCK:
            _HEALTH_LAST_OK_AT = 0.0
        raise HTTPException(status_code=503, detail=f"Database unreachable: {exc}")
