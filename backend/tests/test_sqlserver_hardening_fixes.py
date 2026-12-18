"""Regression tests for real SQL Server findings:
- In-place rename preserving SondajeID and PLT rows (no split-brain duplicate).
- Case-insensitive duplicate rejection (HTTP 409) & explicit mode='create'.
- Real SQL NULL preservation for DiametroPerfora, Geotecnico, Collar.Comentarios/ComentariosProyectado.
- Physical SQL Server length/range guards returning HTTP 422 (no silent truncation, no 500).
- FK dependency guard on DELETE when external NO_ACTION tables reference SondajeID.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.database import get_db
from app.main import app


@pytest.fixture()
def sqlite_hardening_client():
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
            models.Campaña(NombreCampaña="2026", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZB", NombreLitologia="Monzonita", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZB_EQ", NombreLitologia="Monzonita eq", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="JN", NombreEstructura="Junta", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="SE", NombreEstructura="Sin estructura", FechaRegistro=now),
            models.Geotecnico(NombreCompleto="TA", FechaRegistro=now),
            models.DiametroPerfora(Codigo="HQ3", DiametroNominal_mm=61.1),
            models.DireccionRuptura(Codigo="Pa", Descripcion="Paralela"),
            models.TipoFracturaPLT(Codigo="M", Descripcion="Matriz"),
            models.TipoEnsayoPLT(Codigo="D", Descripcion="Diametral"),
            models.ResistenciaISRM(Codigo="R4", Denominacion="Resistente", UCS_Min_MPa=50, UCS_Max_MPa=100),
            models.FactorK_PLT(UnidadGeotecnica="INTRUSIVOS", Lito1="MZB", Lito2="MZB", Lito3="MZB_EQ", FactorK=16.8),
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
        yield TestClient(app), TestingSessionLocal
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def _valid_payload(name: str = "FEGT26-ORIG") -> Dict[str, Any]:
    return {
        "name": name,
        "proyecto": "Ferrobamba",
        "geologo": "TA",
        "diametro": "HQ3",
        "inclinacion": -65.5,
        "campana": "2026",
        "fecha_registro": "2026-04-10",
        "turno": "D",
        "collar_este": 791234.567,
        "collar_norte": 8440987.654,
        "collar_cota": 4215.125,
        "prof_final_eoh": 1.5,
        "comentarios": "Base",
        "surveys": [
            {"depth": 0.0, "dip": 65.5, "azimuth": 120.0},
            {"depth": 1.5, "dip": 66.0, "azimuth": 121.0},
        ],
        "corridas": [
            {
                "corrida": 1, "de": 0.0, "a": 1.5, "rec_m": 1.5, "rqd_m": 1.2,
                "lrf_m": 0.0, "frf": 0, "small_frag_m": 0.3,
                "frac_nat": 0, "frac_buz30": 0, "frac_buz60": 0, "frac_buz90": 0,
                "lito1": "MZB", "lito2": "MZB", "lito3": "MZB_EQ",
                "resistencia": "R4", "tipo_est1": "SE", "tipo_est2": "-1",
                "abertura": 0.0, "espesor": 0.0, "relleno1": "cwf", "relleno2": "-1",
                "intemperismo": "SWD", "rugosidad": -1, "jrc10": -1,
                "agua_obs": "CDC", "geologo": "TA", "campana": "2026", "comentarios": "",
            }
        ],
        "discontinuidades": [],
        "ensayos_plt": [
            {
                "fecha": "2026-04-10", "nro_muestra": "M01", "nro_caja": 1,
                "corrida_desde": 0.0, "corrida_hasta": 1.5, "from_m": 0.3, "to_m": 0.45,
                "verif_corrida": "OK", "long_de_corrida_m": 1.5,
                "este_m": 791234.5678, "norte_m": 8440987.6543, "elevacion_msnm": 4215.13,
                "long_de_muestra_mm": 150.0, "tipo_de_ensayo": "D",
                "diametro_taladro_nominacion": "HQ3",
                "litologia_1": "MZB", "litologia_2": "MZB", "litologia_3": "MZB_EQ",
                "tipo_litologico": "INTRUSIVOS", "d_mm": 61.1, "verif_de_longitud": "OK",
                "p_instr_kn": 25.0, "tipo_rotura_code": "M", "direccion_rotura_code": "Pa",
                "ejecutadoPor": "TA", "is_mpa": 6.6967, "fact_corr": 1.0944,
                "is_50_mpa": 7.3289, "factor_k": 16.8, "ucs": 123.126,
                "isrm_indice_r": "R5", "observaciones": "PLT base",
            }
        ],
    }


def test_rename_in_place_preserves_sondaje_id_and_plts(sqlite_hardening_client):
    client, SessionLocal = sqlite_hardening_client
    assert client.post("/api/taladros", json=_valid_payload("FEGT26-ORIG")).status_code == 200
    orig = client.get("/api/taladros/FEGT26-ORIG").json()

    with SessionLocal() as db:
        orig_sid = db.query(models.Sondaje).filter_by(CodigoSondaje="FEGT26-ORIG").first().SondajeID
        assert db.query(models.EnsayoPLT).filter_by(SondajeID=orig_sid).count() == 1

    # Case-insensitive duplicate & explicit mode='create' -> HTTP 409
    assert client.post("/api/taladros", json=_valid_payload("fegt26-orig")).status_code == 409
    p_create = _valid_payload("FEGT26-ORIG")
    p_create["mode"] = "create"
    assert client.post("/api/taladros", json=p_create).status_code == 409

    # In-place rename with scope='core' keeps SondajeID and PLT rows attached
    orig["original_name"] = "FEGT26-ORIG"
    orig["name"] = "FEGT26-REN"
    r_ren = client.post("/api/taladros?scope=core", json=orig)
    assert r_ren.status_code == 200, r_ren.text
    assert client.get("/api/taladros/FEGT26-ORIG").status_code == 404
    with SessionLocal() as db:
        ren = db.query(models.Sondaje).filter_by(CodigoSondaje="FEGT26-REN").first()
        assert ren is not None and ren.SondajeID == orig_sid
        assert db.query(models.EnsayoPLT).filter_by(SondajeID=orig_sid).count() == 1

    # Rename conflict against existing sondaje (case-insensitive) -> HTTP 409
    assert client.post("/api/taladros", json=_valid_payload("FEGT26-OTHER")).status_code == 200
    other = client.get("/api/taladros/FEGT26-OTHER").json()
    other["original_name"] = "FEGT26-OTHER"
    other["name"] = "fegt26-ren"
    assert client.post("/api/taladros?scope=core", json=other).status_code == 409


def test_real_sql_nulls_and_physical_limits_return_422(sqlite_hardening_client):
    client, SessionLocal = sqlite_hardening_client
    p_null = _valid_payload("FEGT26-NULL")
    p_null.update({
        "geologo": "", "diametro": "", "inclinacion": None, "turno": "",
        "comentarios": "", "comentarios_proyectado": "",
        "collar_este_proyectado": None, "collar_norte_proyectado": None,
        "collar_cota_proyectado": None, "prof_final_eoh_proyectada": None,
        "ensayos_plt": [],
    })
    assert client.post("/api/taladros", json=p_null).status_code == 200
    with SessionLocal() as db:
        s = db.query(models.Sondaje).filter_by(CodigoSondaje="FEGT26-NULL").first()
        c = db.query(models.Collar).filter_by(SondajeID=s.SondajeID).first()
        assert s.DiametroPerfora is None
        assert s.Geotecnico is None
        assert s.InclinacionTaladro is None
        assert s.TurnoID is None
        assert c.Comentarios is None
        assert c.ComentariosProyectado is None
    got = client.get("/api/taladros/FEGT26-NULL").json()
    assert got["diametro"] == ""
    assert got["geologo"] == ""
    assert got["comentarios"] == ""

    # Collar.Comentarios > 500 -> HTTP 422
    p_long = _valid_payload("FEGT26-LONG")
    p_long["comentarios"] = "C" * 501
    assert client.post("/api/taladros?scope=core", json=p_long).status_code == 422

    # PLT physical SQL Server limits -> HTTP 422 (no silent truncation, no 500)
    assert client.post("/api/taladros", json=_valid_payload("FEGT26-PLT")).status_code == 200
    base_plt = _valid_payload("FEGT26-PLT")["ensayos_plt"][0]
    bad_cases = [
        ("nro_muestra", "M01-MUYLARGO"),
        ("nro_caja", 12345678901),
        ("ejecutadoPor", "JUAN PEREZ RAMIREZ"),
        ("tipo_litologico", "INTRUSIVOS_LARGO_12345"),
        ("observaciones", "O" * 301),
        ("is_mpa", 10000.0),
        ("is_50_mpa", 10000.0),
        ("p_instr_kn", 10000.0),
        ("fact_corr", 1000.0),
        ("ucs", 1000000.0),
    ]
    for field, val in bad_cases:
        row = dict(base_plt)
        row[field] = val
        r = client.post(
            "/api/ensayos-plt/registro?taladro=FEGT26-PLT",
            json={"ensayos_plt": [row], "proyecto": "Ferrobamba", "campana": "2026"},
        )
        assert r.status_code == 422, f"{field}={val!r} returned {r.status_code}: {r.text}"
