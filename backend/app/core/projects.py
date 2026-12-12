"""Canonical project scoping constants and FastAPI dependency helpers."""
from __future__ import annotations

from typing import Optional
from fastapi import Header, HTTPException, Query
from sqlalchemy import func


CANONICAL_PROJECTS = ("Ferrobamba", "Chalcobamba", "Charcas")
PROJECT_ALL_OPTION = "Todos"

_PROJECT_ALIASES = {
    "ferrobamba": "Ferrobamba",
    "chalcobamba": "Chalcobamba",
    "chalco": "Chalcobamba",
    "charcas": "Charcas",
}

_ALL_SCOPE_TOKENS = {"", "todos", "todas", "all", "todos los proyectos"}


def normalize_concrete_project(raw: Optional[str]) -> Optional[str]:
    """Return canonical project ('Ferrobamba', 'Chalcobamba', 'Charcas') or None."""
    if raw is None:
        return None
    key = " ".join(str(raw).strip().lower().split())
    return _PROJECT_ALIASES.get(key)


def parse_project_scope(raw: Optional[str], *, strict: bool = False) -> Optional[str]:
    """Resolve global selector value: None means 'Todos' (no project filter)."""
    if raw is None:
        return None
    cleaned = " ".join(str(raw).strip().lower().split())
    if cleaned in _ALL_SCOPE_TOKENS:
        return None
    canonical = _PROJECT_ALIASES.get(cleaned)
    if canonical is not None:
        return canonical
    if strict:
        raise HTTPException(
            status_code=400,
            detail=f"Proyecto '{raw}' no reconocido. Opciones válidas: {', '.join(CANONICAL_PROJECTS)} o {PROJECT_ALL_OPTION}.",
        )
    return str(raw).strip()


def resolve_request_project_scope(
    proyecto: Optional[str] = Query(None, description="Proyecto activo (Ferrobamba, Chalcobamba, Charcas o Todos)"),
    x_project_scope: Optional[str] = Header(None, alias="X-Project-Scope"),
) -> Optional[str]:
    """FastAPI dependency resolving the active project scope (query overrides header)."""
    if proyecto is not None and str(proyecto).strip() != "":
        return parse_project_scope(proyecto)
    if x_project_scope is not None and str(x_project_scope).strip() != "":
        return parse_project_scope(x_project_scope)
    return None


def apply_project_filter(query, column, scope_project: Optional[str]):
    """Apply equality filter when a concrete project is active (SARGable on MSSQL CI_AS)."""
    if not scope_project:
        return query
    dialect = getattr(getattr(getattr(query, "session", None), "bind", None), "dialect", None)
    if dialect is not None and dialect.name == "mssql":
        return query.filter(column == scope_project)
    return query.filter(func.lower(func.ltrim(func.rtrim(column))) == scope_project.lower())


def projects_match(record_project: Optional[str], scope_project: Optional[str]) -> bool:
    """Return True when scope is None ('Todos') or record belongs to scope_project."""
    if not scope_project:
        return True
    rec_canon = normalize_concrete_project(record_project)
    scope_canon = normalize_concrete_project(scope_project)
    if rec_canon and scope_canon:
        return rec_canon == scope_canon
    return (record_project or "").strip().lower() == scope_project.strip().lower()
