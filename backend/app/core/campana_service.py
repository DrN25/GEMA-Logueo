from __future__ import annotations

import datetime
import re
from typing import Iterable, Optional

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import models

BASE_CAMPANA_YEAR = 2019
MIN_CAMPANA_YEAR = 2000
MIN_MAX_CAMPANA_YEAR = 2035


def current_calendar_year() -> int:
    """Devuelve el año calendario actual del sistema."""
    return datetime.date.today().year


def max_campana_year() -> int:
    """Devuelve el límite superior dinámico permitido para años de campaña."""
    return max(MIN_MAX_CAMPANA_YEAR, current_calendar_year() + 10)


def extract_campana_year(raw: object) -> Optional[int]:
    """Extrae un año numérico de 4 dígitos desde un texto tipo 'Campaña 2026' o '2026'."""
    if raw is None:
        return None
    text = str(raw).strip()
    if not text:
        return None
    match = re.search(r"\b(\d{4})\b", text)
    if not match:
        return None
    year = int(match.group(1))
    if MIN_CAMPANA_YEAR <= year <= max_campana_year():
        return year
    return None


def format_campana_name(raw: object) -> str:
    """Normaliza un año o nombre de campaña al formato estándar 'Campaña YYYY'."""
    year = extract_campana_year(raw)
    if year is not None:
        return f"Campaña {year}"
    text = str(raw or "").strip()
    if not text:
        return f"Campaña {current_calendar_year()}"
    return text


def build_default_campanas(
    start_year: int = BASE_CAMPANA_YEAR,
    end_year: Optional[int] = None,
) -> list[str]:
    """Construye la lista dinámica ordenada desde BASE_CAMPANA_YEAR hasta el año calendario actual."""
    target_end = max(start_year, end_year if end_year is not None else current_calendar_year())
    return [f"Campaña {year}" for year in range(start_year, target_end + 1)]


def sort_campanas(names: Iterable[str]) -> list[str]:
    """Ordena nombres de campaña deduplicados por año ascendente (y alfabético al final)."""
    seen: dict[str, str] = {}
    for raw in names:
        clean = format_campana_name(raw) if extract_campana_year(raw) is not None else str(raw or "").strip()
        if not clean:
            continue
        key = clean.casefold()
        if key not in seen:
            seen[key] = clean

    def _sort_key(label: str) -> tuple[int, int, str]:
        year = extract_campana_year(label)
        if year is not None:
            return (0, year, label.casefold())
        return (1, 0, label.casefold())

    return sorted(seen.values(), key=_sort_key)


def ensure_campana_in_db(db: Session, raw: object) -> models.Campaña:
    """
    Obtiene o registra una campaña en dbo.Campañas garantizando:
    - Nombre normalizado Title Case ('Campaña YYYY' cuando contiene año).
    - CampañaID explícito (dbo.Campañas.CampañaID no tiene IDENTITY en SQL Server).
    - Manejo seguro ante inserciones concurrentes.
    """
    clean_name = format_campana_name(raw)
    year = extract_campana_year(clean_name)

    existing = (
        db.query(models.Campaña)
        .filter(func.lower(models.Campaña.NombreCampaña) == clean_name.casefold())
        .first()
    )
    if existing:
        return existing

    # Respaldo si en BD hubiera variantes solo año o mayúsculas distintas
    if year is not None:
        candidates = db.query(models.Campaña).all()
        for row in candidates:
            if extract_campana_year(row.NombreCampaña) == year:
                return row

    next_id_val = (db.query(func.max(models.Campaña.CampañaID)).scalar() or 0) + 1
    fecha_inicio = datetime.date(year, 1, 1) if year is not None else datetime.date.today()
    fecha_fin = datetime.date(year, 12, 31) if year is not None else datetime.date.today()

    created = models.Campaña(
        CampañaID=int(next_id_val),
        NombreCampaña=clean_name,
        FechaInicio=fecha_inicio,
        FechaFin=fecha_fin,
        Estado="Activa",
        FechaRegistro=datetime.datetime.now(),
    )
    try:
        with db.begin_nested():
            db.add(created)
            db.flush()
        return created
    except IntegrityError:
        existing_retry = (
            db.query(models.Campaña)
            .filter(func.lower(models.Campaña.NombreCampaña) == clean_name.casefold())
            .first()
        )
        if existing_retry:
            return existing_retry
        # Si colisionó CampañaID por concurrencia, reintentar con MAX(CampañaID)+1 actualizado
        retry_id = (db.query(func.max(models.Campaña.CampañaID)).scalar() or 0) + 1
        created_retry = models.Campaña(
            CampañaID=int(retry_id),
            NombreCampaña=clean_name,
            FechaInicio=fecha_inicio,
            FechaFin=fecha_fin,
            Estado="Activa",
            FechaRegistro=datetime.datetime.now(),
        )
        db.add(created_retry)
        db.flush()
        return created_retry


def get_dynamic_campanas_list(db: Session, ensure_current_year: bool = True) -> list[str]:
    """
    Retorna la lista de campañas registradas en BD combinada con el año calendario actual,
    asegurando que la campaña del año en curso exista en dbo.Campañas.
    """
    if ensure_current_year:
        current_name = format_campana_name(current_calendar_year())
        exists = (
            db.query(models.Campaña)
            .filter(func.lower(models.Campaña.NombreCampaña) == current_name.casefold())
            .first()
        )
        if not exists:
            ensure_campana_in_db(db, current_name)
            db.commit()

    rows = db.query(models.Campaña).all()
    db_names = [row.NombreCampaña.strip() for row in rows if row.NombreCampaña]
    if not db_names:
        return build_default_campanas()
    return sort_campanas(db_names)
