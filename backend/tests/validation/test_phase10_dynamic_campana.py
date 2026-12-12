"""Tests for dynamic campaign handling, DB persistence without IDENTITY, and year rollover."""
from __future__ import annotations

from datetime import datetime
from unittest.mock import patch
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.core.campana_service import (
    current_calendar_year,
    ensure_campana_in_db,
    extract_campana_year,
    format_campana_name,
    get_dynamic_campanas_list,
    max_campana_year,
)
from app.database import get_db
from app.main import app
from app.validation.contracts import FieldStatus
from app.validation.evaluators.lgg_common import parse_campana_year


@pytest.fixture()
def campana_sqlite_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    ).execution_options(schema_translate_map={"dbo": None, "cat": None, "plt": None})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    models.Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    now = datetime.now()
    try:
        db.add_all([
            models.Campaña(CampañaID=1, NombreCampaña="Campaña 2019", FechaRegistro=now),
            models.Campaña(CampañaID=2, NombreCampaña="Campaña 2025", FechaRegistro=now),
            models.Campaña(CampañaID=3, NombreCampaña="Campaña 2026", FechaRegistro=now),
        ])
        db.commit()
    finally:
        db.close()

    def _override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        with TestClient(app) as client:
            yield client, TestingSessionLocal
    finally:
        app.dependency_overrides.clear()


def test_ensure_campana_creates_explicit_id_and_title_case(campana_sqlite_client):
    _, SessionLocal = campana_sqlite_client
    db = SessionLocal()
    try:
        c2027 = ensure_campana_in_db(db, "2027")
        assert c2027.CampañaID == 4
        assert c2027.NombreCampaña == "Campaña 2027"
        assert c2027.Estado == "Activa"
        db.commit()

        # Idempotente ante variantes de formato/mayúsculas
        c2027_dup = ensure_campana_in_db(db, "CAMPAÑA 2027")
        assert c2027_dup.CampañaID == 4
        assert db.query(models.Campaña).count() == 4
    finally:
        db.close()


def test_dynamic_list_auto_registers_new_calendar_year(campana_sqlite_client):
    _, SessionLocal = campana_sqlite_client
    db = SessionLocal()
    try:
        with patch("app.core.campana_service.current_calendar_year", return_value=2027):
            names = get_dynamic_campanas_list(db, ensure_current_year=True)
            assert "Campaña 2027" in names
            assert names == ["Campaña 2019", "Campaña 2025", "Campaña 2026", "Campaña 2027"]
    finally:
        db.close()


def test_catalogs_campanas_post_and_get_endpoints(campana_sqlite_client):
    client, _ = campana_sqlite_client

    res_get = client.get("/api/catalogs/campanas")
    assert res_get.status_code == 200
    assert "Campaña 2026" in res_get.json()
    assert f"Campaña {current_calendar_year()}" in res_get.json()

    res_post = client.post("/api/catalogs/campanas", json={"year": 2028})
    assert res_post.status_code == 200
    body = res_post.json()
    assert body["campana"] == "Campaña 2028"
    assert "Campaña 2028" in body["campanas"]

    # Año fuera de rango debe devolver 400
    res_bad = client.post("/api/catalogs/campanas", json={"year": max_campana_year() + 5})
    assert res_bad.status_code == 400


def test_parse_campana_year_supports_dynamic_upper_bound():
    with patch("app.core.campana_service.current_calendar_year", return_value=2027):
        assert max_campana_year() == 2037
        assert extract_campana_year("Campaña 2037") == 2037
        assert format_campana_name("2037") == "Campaña 2037"

        st_ok, yr_ok, bad_ok = parse_campana_year("Campaña 2037")
        assert (st_ok, yr_ok, bad_ok) == (FieldStatus.VALID, 2037, False)

        st_oob, _, bad_oob = parse_campana_year("2038")
        assert st_oob == FieldStatus.INVALID
        assert bad_oob is True
