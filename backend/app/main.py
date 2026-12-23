from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.database import engine
from app.routers import taladros, catalogs, calculations, auditoria, auditoria_plt, validation, reports, lgg_photos, plt_regulares

app = FastAPI(
    title="Geolog Pro API",
    description="API Modularizada y Optimizada de Geolog Pro 2.0",
    version="2.0"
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
app.add_middleware(GZipMiddleware, minimum_size=1024)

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

@app.get("/api/health")
def health_check():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "ok", "db": "connected"}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unreachable: {exc}")
