from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import engine
from app.routers import taladros, catalogs, calculations, auditoria, auditoria_plt, validation, reports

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
)

# Incluir los sub-routers de la aplicación
app.include_router(taladros.router)
app.include_router(catalogs.router)
app.include_router(calculations.router)
app.include_router(auditoria.router)
app.include_router(auditoria_plt.router)
app.include_router(validation.router)
app.include_router(reports.router)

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
