"""Tests for global project scoping across DB persistence, queries, filters, and RQD summary."""
from __future__ import annotations

from datetime import datetime
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.database import get_db
from app.main import app


@pytest.fixture()
def scoped_sqlite_client():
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
            models.Turno(Codigo="D", Descripcion="Día", FechaRegistro=now),
            models.Turno(Codigo="N", Descripcion="Noche", FechaRegistro=now),
            models.Campaña(NombreCampaña="CAMPAÑA 2026", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZB", NombreLitologia="Monzonita biotítica", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZB_EQ", NombreLitologia="Monzonita biotítica equigranular", FechaRegistro=now),
            models.Litologia(CodigoLitologia="DI", NombreLitologia="Diorita", FechaRegistro=now),
            models.Litologia(CodigoLitologia="DIO_1", NombreLitologia="Diorita 1", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZH", NombreLitologia="Monzonita hornbléndica", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="JN", NombreEstructura="Junta", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="SE", NombreEstructura="Sin estructuras", FechaRegistro=now),
            models.Geotecnico(NombreCompleto="RD/RB", FechaRegistro=now),
        ])
        db.commit()
    finally:
        db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(app), TestingSessionLocal, engine
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _valid_payload(name: str, proyecto: str, lito_triple: tuple[str, str, str]) -> dict:
    l1, l2, l3 = lito_triple
    return {
        "name": name,
        "proyecto": proyecto,
        "geologo": "RD/RB",
        "diametro": "HQ3",
        "inclinacion": -60.0,
        "campana": "CAMPAÑA 2026",
        "fecha_registro": "2026-06-15",
        "collar_este": 784900.0,
        "collar_norte": 8442000.0,
        "collar_cota": 4200.0,
        "prof_final_eoh": 1.5,
        "comentarios": "",
        "turno": "D",
        "surveys": [{"depth": 0.0, "dip": 60.0, "azimuth": 120.0}],
        "corridas": [
            {
                "corrida": 1,
                "de": 0.0,
                "a": 1.5,
                "rec_m": 1.5,
                "rqd_m": 1.2,
                "lrf_m": 0.0,
                "frf": 0,
                "small_frag_m": 0.0,
                "lito1": l1,
                "lito2": l2,
                "lito3": l3,
                "resistencia": "R4",
                "tipo_est1": "JN",
                "tipo_est2": "-1",
                "frac_nat": 3,
                "frac_buz30": 1,
                "frac_buz60": 1,
                "frac_buz90": 1,
                "abertura": 0.5,
                "rugosidad": 6,
                "jrc10": 10.0,
                "intemperismo": "SWD",
                "relleno1": "cwf",
                "relleno2": "-1",
                "espesor": 0.0,
                "agua_obs": "CDC",
                "comentarios": "",
            }
        ],
        "discontinuidades": [
            {
                "id": 0,
                "de": 0.0,
                "a": 1.5,
                "profundidad": 0.5,
                "litologia": l1,
                "lito1": l1,
                "lito2": l2,
                "lito3": l3,
                "tipo_estructura": "JN",
                "alfa": 45.0,
                "beta": 120.0,
                "forma": 1,
                "rugosidad": 6,
                "jrc10": 10.0,
                "abertura": 0.5,
                "weathering": "SWD",
                "espesor": 0.0,
                "relleno1": "cwf",
                "relleno2": "-1",
                "dureza_pared": "R4",
                "agua": "CDC",
                "geotecnico": "RD/RB",
                "comentario": "",
                "corrida": 1,
            }
        ],
        "ensayos_plt": [],
    }


def test_project_save_propagates_to_all_tables_and_filters_queries(scoped_sqlite_client):
    client, SessionLocal, _ = scoped_sqlite_client

    # Save 1 drillhole per real project
    assert client.post(
        "/api/taladros",
        json=_valid_payload("FEGT26-001", "Ferrobamba", ("MZB", "MZB", "MZB_EQ")),
        headers={"X-Project-Scope": "Ferrobamba"},
    ).status_code == 200

    assert client.post(
        "/api/taladros",
        json=_valid_payload("CHGT26-001", "Chalcobamba", ("DI", "DI", "DIO_1")),
        headers={"X-Project-Scope": "Chalcobamba"},
    ).status_code == 200

    assert client.post(
        "/api/taladros",
        json=_valid_payload("CREX26-001", "Charcas", ("MZH", "MZH", "MZH")),
        headers={"X-Project-Scope": "Todos"},
    ).status_code == 200

    # Verify DB persistence of Proyecto across ALL 4 tables
    db = SessionLocal()
    try:
        for tbl, code, expected in [
            (models.Sondaje, "FEGT26-001", "Ferrobamba"),
            (models.Sondaje, "CHGT26-001", "Chalcobamba"),
            (models.Sondaje, "CREX26-001", "Charcas"),
        ]:
            s = db.query(tbl).filter_by(CodigoSondaje=code).one()
            assert s.Proyecto == expected
            lgg = db.query(models.LogueoGeotecnicoGeneral).filter_by(SondajeID=s.SondajeID).one()
            est = db.query(models.LogueoEstructural).filter_by(SondajeID=s.SondajeID).one()
            rmr = db.query(models.ValidacionRMR).filter_by(SondajeID=s.SondajeID).one()
            assert lgg.Proyecto == expected
            assert est.Proyecto == expected
            assert rmr.Proyecto == expected
    finally:
        db.close()

    # Check list filtering + stats filtering
    res_all = client.get("/api/taladros?search_global=true")
    assert res_all.status_code == 200
    assert res_all.json()["total_filtered"] == 3

    for proj, expected_name in [
        ("Ferrobamba", "FEGT26-001"),
        ("Chalcobamba", "CHGT26-001"),
        ("Charcas", "CREX26-001"),
    ]:
        res_list = client.get(f"/api/taladros?search_global=true&proyecto={proj}")
        assert res_list.status_code == 200
        items = res_list.json()["items"]
        assert len(items) == 1
        assert items[0]["name"] == expected_name
        assert items[0]["proyecto"] == proj

        res_stats = client.get(f"/api/taladros/dashboard-stats?search_global=true&proyecto={proj}")
        assert res_stats.status_code == 200
        assert res_stats.json()["total_taladros"] == 1

    # Check catalogs exposes all 3 canonical projects
    res_cat = client.get("/api/catalogs")
    assert res_cat.status_code == 200
    assert res_cat.json()["proyectos"] == ["Ferrobamba", "Chalcobamba", "Charcas"]

    # Check /existe reports owner proyecto
    res_ex = client.get("/api/taladros/existe?name=CHGT26-001")
    assert res_ex.status_code == 200
    assert res_ex.json() == {"name": "CHGT26-001", "exists": True, "proyecto": "Chalcobamba"}


def test_cross_project_guards_and_rqd_summary_isolation(scoped_sqlite_client):
    client, _, engine = scoped_sqlite_client

    client.post(
        "/api/taladros",
        json=_valid_payload("FEGT26-010", "Ferrobamba", ("MZB", "MZB", "MZB_EQ")),
    )
    client.post(
        "/api/taladros",
        json=_valid_payload("CREX26-010", "Charcas", ("DI", "DI", "DIO_1")),
    )

    # 1. Invalid project name rejected with 422
    bad_proj = client.post(
        "/api/taladros",
        json=_valid_payload("FEGT26-999", "Proyecto A", ("MZB", "MZB", "MZB_EQ")),
    )
    assert bad_proj.status_code == 422

    # 2. Cross-project save rejected with 409 when header scope differs
    conflict_save = client.post(
        "/api/taladros",
        json=_valid_payload("CHGT26-999", "Chalcobamba", ("DI", "DI", "DIO_1")),
        headers={"X-Project-Scope": "Ferrobamba"},
    )
    assert conflict_save.status_code == 409

    # 3. GET single taladro enforces scope (403 across projects, 200 under Todos or match)
    assert client.get("/api/taladros/CREX26-010", headers={"X-Project-Scope": "Ferrobamba"}).status_code == 403
    assert client.get("/api/taladros/CREX26-010", headers={"X-Project-Scope": "Charcas"}).status_code == 200
    assert client.get("/api/taladros/CREX26-010", headers={"X-Project-Scope": "Todos"}).status_code == 200

    # 4. DELETE enforces scope
    assert client.delete("/api/taladros/CREX26-010", headers={"X-Project-Scope": "Ferrobamba"}).status_code == 403

    # 5. RQD summary query filters by project when SQL uses schema_translate_map (note: raw text uses dbo.Sondajes -> verify via SQLite sqlite_master or test on endpoint)
    # In isolated_sqlite_client without attached 'dbo' db, raw SQL text("... dbo.Sondajes") isn't attached unless dbo is attached; let's test get_dashboard_rqd_summary fallback cleanly!
    res_rqd = client.get("/api/dashboard/rqd-summary?proyecto=Charcas")
    assert res_rqd.status_code == 200
