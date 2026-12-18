"""Exhaustive field-by-field CRUD, roundtrip, NULL preservation & isolation tests for GEMA-Logueo."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.core.migration_service import GemaMigrationEngine
from app.database import get_db
from app.main import app


@pytest.fixture()
def sqlite_client():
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
            models.Campaña(NombreCampaña="2025", FechaRegistro=now),
            models.Campaña(NombreCampaña="2026", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZB", NombreLitologia="Monzonita biotítica", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZB_EQ", NombreLitologia="Monzonita biotítica equigranular", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZM", NombreLitologia="Monzonita mixta", FechaRegistro=now),
            models.Litologia(CodigoLitologia="HBX", NombreLitologia="Brecha hidrotermal", FechaRegistro=now),
            models.Litologia(CodigoLitologia="LMT", NombreLitologia="Caliza", FechaRegistro=now),
            models.Litologia(CodigoLitologia="OVD", NombreLitologia="Óxidos y venas", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="JN", NombreEstructura="Junta", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="F-10", NombreEstructura="Falla < 10", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="VN", NombreEstructura="Veta", FechaRegistro=now),
            models.Geotecnico(NombreCompleto="J.PEREZ", FechaRegistro=now),
            models.Geotecnico(NombreCompleto="TA", FechaRegistro=now),
            models.Geotecnico(NombreCompleto="RB", FechaRegistro=now),
            models.DiametroPerfora(Codigo="HQ3", DiametroNominal_mm=61.1),
            models.DiametroPerfora(Codigo="NQ", DiametroNominal_mm=47.6),
            models.DiametroPerfora(Codigo="HQ", DiametroNominal_mm=63.5),
            models.DireccionRuptura(Codigo="Pa", Descripcion="Paralela"),
            models.DireccionRuptura(Codigo="Pe", Descripcion="Perpendicular"),
            models.DireccionRuptura(Codigo="NA", Descripcion="No aplica"),
            models.TipoFracturaPLT(Codigo="M", Descripcion="Matriz"),
            models.TipoFracturaPLT(Codigo="E", Descripcion="Estructura"),
            models.TipoFracturaPLT(Codigo="C", Descripcion="Combinada"),
            models.TipoEnsayoPLT(Codigo="D", Descripcion="Diametral"),
            models.TipoEnsayoPLT(Codigo="A", Descripcion="Axial"),
            models.ResistenciaISRM(Codigo="R0", Denominacion="Extremadamente débil", UCS_Min_MPa=0, UCS_Max_MPa=1),
            models.ResistenciaISRM(Codigo="R3", Denominacion="Moderadamente resistente", UCS_Min_MPa=25, UCS_Max_MPa=50),
            models.ResistenciaISRM(Codigo="R4", Denominacion="Resistente", UCS_Min_MPa=50, UCS_Max_MPa=100),
            models.FactorK_PLT(UnidadGeotecnica="INTRUSIVOS", Lito1="MZB", Lito2="MZB", Lito3="MZB_EQ", FactorK=8.29),
            models.FactorK_PLT(UnidadGeotecnica="BRECHAS", Lito1="HBX", Lito2="HBX", Lito3=None, FactorK=11.41),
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


def _base_payload(name: str = "FEGT26-CRUD") -> Dict[str, Any]:
    return {
        "name": name,
        "proyecto": "Ferrobamba",
        "geologo": "J.PEREZ",
        "diametro": "HQ3",
        "inclinacion": -65.5,
        "campana": "2026",
        "fecha_registro": "2026-04-10",
        "turno": "D",
        "collar_este_proyectado": 791000.125,
        "collar_norte_proyectado": 8441000.25,
        "collar_cota_proyectado": 4210.5,
        "prof_final_eoh_proyectada": 5.0,
        "comentarios_proyectado": "Proy base",
        "collar_este": 790000.123,
        "collar_norte": 8440000.456,
        "collar_cota": 4200.75,
        "prof_final_eoh": 3.0,
        "comentarios": "Oficial base",
        "surveys": [
            {"depth": 0.0, "dip": -65.5, "azimuth": 120.0},
            {"depth": 3.0, "dip": -66.0, "azimuth": 121.5},
        ],
        "corridas": [
            {
                "corrida": 1,
                "de": 0.0,
                "a": 1.5,
                "rec_m": 1.4,
                "rqd_m": 1.1,
                "lrf_m": 0.1,
                "frf": 3,
                "small_frag_m": 0.2,
                "frac_nat": 3,
                "frac_buz30": 1,
                "frac_buz60": 1,
                "frac_buz90": 1,
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "resistencia": "R4",
                "tipo_est1": "JN",
                "tipo_est2": "VN",
                "abertura": 0.5,
                "espesor": 0.1,
                "relleno1": "ca",
                "relleno2": "ox",
                "intemperismo": "SWD",
                "rugosidad": 6,
                "jrc10": 10.5,
                "agua_obs": "CDC",
                "geologo": "J.PEREZ",
                "campana": "2026",
                "comentarios": "Corrida 1 base",
            },
            {
                "corrida": 2,
                "de": 1.5,
                "a": 3.0,
                "rec_m": 1.5,
                "rqd_m": 1.3,
                "lrf_m": 0.0,
                "frf": 0,
                "small_frag_m": 0.1,
                "frac_nat": 2,
                "frac_buz30": 0,
                "frac_buz60": 1,
                "frac_buz90": 1,
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "resistencia": "R3",
                "tipo_est1": "JN",
                "tipo_est2": "-1",
                "abertura": 0.0,
                "espesor": 0.0,
                "relleno1": "c",
                "relleno2": "-1",
                "intemperismo": "FR",
                "rugosidad": 4,
                "jrc10": 8.0,
                "agua_obs": "SD",
                "geologo": "TA",
                "campana": "2026",
                "comentarios": "Corrida 2 base",
            },
        ],
        "discontinuidades": [
            {
                "de": 0.0,
                "a": 1.5,
                "profundidad": 0.75,
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "tipo_estructura": "JN",
                "alfa": 45.0,
                "beta": 120.0,
                "dip": 42.5,
                "azimuth": 210.25,
                "forma": 3,
                "rugosidad": 6,
                "jrc10": 10.5,
                "abertura": 0.5,
                "weathering": "SWD",
                "espesor": 0.1,
                "relleno1": "ca",
                "relleno2": "ox",
                "dureza_pared": "R4",
                "agua": "CDC",
                "geotecnico": "TA",
                "comentario": "Est 1 base",
                "campana": "2026",
                "corrida": 1,
            }
        ],
        "ensayos_plt": [
            {
                "fecha": "2026-04-10",
                "nro_muestra": "M01",
                "nro_caja": 1,
                "corrida_desde": 0.0,
                "corrida_hasta": 1.5,
                "from_m": 0.3,
                "to_m": 0.45,
                "verif_corrida": "OK",
                "long_de_corrida_m": 1.5,
                "este_m": 790000.123,
                "norte_m": 8440000.456,
                "elevacion_msnm": 4200.75,
                "long_de_muestra_mm": 150.0,
                "tipo_de_ensayo": "D",
                "diametro_taladro_nominacion": "HQ3",
                "litologia_1": "MZB",
                "litologia_2": "MZB",
                "litologia_3": "MZB_EQ",
                "tipo_litologico": "INTRUSIVOS",
                "d_mm": 61.1,
                "verif_de_longitud": "OK",
                "p_instr_kn": 25.0,
                "tipo_rotura_code": "M",
                "direccion_rotura_code": "Pa",
                "ejecutadoPor": "TA",
                "is_mpa": 6.6967,
                "fact_corr": 1.0944,
                "is_50_mpa": 7.3289,
                "factor_k": 8.29,
                "ucs": 60.757,
                "isrm_indice_r": "R4",
                "observaciones": "PLT base",
            }
        ],
    }


def _approx_or_eq(actual: Any, expected: Any) -> bool:
    if isinstance(expected, float):
        return actual is not None and float(actual) == pytest.approx(expected, abs=1e-4)
    return actual == expected


def test_collar_and_survey_every_field_crud_and_null_preservation(sqlite_client):
    client, SessionLocal = sqlite_client
    payload = _base_payload("FEGT26-COLLAR")
    assert client.post("/api/taladros", json=payload).status_code == 200

    # Verify NULL preservation on optional Collar fields (no RD/RB, -60.0, D, HQ3 fabrication)
    null_payload = _base_payload("FEGT26-NULLS")
    null_payload.update({
        "geologo": "",
        "diametro": "",
        "inclinacion": None,
        "turno": "",
        "collar_este_proyectado": None,
        "collar_norte_proyectado": None,
        "collar_cota_proyectado": None,
        "prof_final_eoh_proyectada": None,
        "comentarios_proyectado": "",
        "comentarios": "",
        "ensayos_plt": [],
        "discontinuidades": [],
    })
    res_null = client.post("/api/taladros", json=null_payload)
    assert res_null.status_code == 200, res_null.text
    got_null = client.get("/api/taladros/FEGT26-NULLS").json()
    assert got_null["geologo"] == ""
    assert got_null["diametro"] == ""
    assert got_null["inclinacion"] is None
    assert got_null["turno"] == ""
    assert got_null["collar_este_proyectado"] is None
    assert got_null["collar_norte_proyectado"] is None
    assert got_null["collar_cota_proyectado"] is None
    assert got_null["prof_final_eoh_proyectada"] is None

    db = SessionLocal()
    try:
        sond = db.query(models.Sondaje).filter_by(CodigoSondaje="FEGT26-NULLS").first()
        assert sond.InclinacionTaladro is None
        assert sond.TurnoID is None
        assert db.query(models.Geotecnico).filter_by(NombreCompleto="RD/RB").first() is None
        eng = GemaMigrationEngine(db)
        assert eng.resolve_factor_k_and_id("", "", "") == (None, None)
        assert eng.resolve_factor_k_and_id("NO_EXISTE", None, None) == (None, None)
    finally:
        db.close()

    # Check list_taladros returns empty/None without fake defaults
    listed = client.get("/api/taladros?search_global=true&q=FEGT26-NULLS").json()["items"]
    assert listed[0]["geologo"] == ""
    assert listed[0]["inclinacion"] is None

    # Update EVERY Collar scalar field one at a time
    collar_updates = {
        "proyecto": "Chalcobamba",
        "geologo": "RB",
        "diametro": "NQ",
        "inclinacion": -72.25,
        "campana": "2025",
        "turno": "N",
        "collar_este_proyectado": 792111.111,
        "collar_norte_proyectado": 8442222.222,
        "collar_cota_proyectado": 4255.25,
        "prof_final_eoh_proyectada": 12.5,
        "comentarios_proyectado": "Proy editado",
        "collar_este": 790555.333,
        "collar_norte": 8440555.666,
        "collar_cota": 4205.5,
        "prof_final_eoh": 3.0,
        "comentarios": "Oficial editado",
    }
    current = client.get("/api/taladros/FEGT26-COLLAR").json()
    for field, new_val in collar_updates.items():
        current[field] = new_val
        r = client.post("/api/taladros?scope=core", json=current)
        assert r.status_code == 200, f"Collar field {field} failed: {r.text}"
        reloaded = client.get("/api/taladros/FEGT26-COLLAR").json()
        assert _approx_or_eq(reloaded[field], new_val), f"Collar {field}: {reloaded[field]} != {new_val}"
        current = reloaded

    # Update EVERY Survey field (depth, dip, azimuth) + Add + Delete
    survey_updates = {"depth": 0.5, "dip": -64.25, "azimuth": 125.75}
    for sfield, sval in survey_updates.items():
        current["surveys"][0][sfield] = sval
        assert client.post("/api/taladros?scope=core", json=current).status_code == 200
        reloaded = client.get("/api/taladros/FEGT26-COLLAR").json()
        assert _approx_or_eq(reloaded["surveys"][0][sfield], sval), f"Survey {sfield}"
        current = reloaded

    # Add 3rd Survey & delete 1st Survey
    current["surveys"].append({"depth": 2.0, "dip": -65.0, "azimuth": 122.0})
    assert client.post("/api/taladros?scope=core", json=current).status_code == 200
    reloaded = client.get("/api/taladros/FEGT26-COLLAR").json()
    assert len(reloaded["surveys"]) == 3
    removed_id = reloaded["surveys"][0]["id"]
    reloaded["surveys"].pop(0)
    assert client.post("/api/taladros?scope=core", json=reloaded).status_code == 200
    after_del = client.get("/api/taladros/FEGT26-COLLAR").json()
    assert len(after_del["surveys"]) == 2
    assert all(s["id"] != removed_id for s in after_del["surveys"])

    # Delete entire Taladro
    assert client.delete("/api/taladros/FEGT26-NULLS").status_code == 200
    assert client.get("/api/taladros/FEGT26-NULLS").status_code == 404


def test_lgg_corrida_every_field_crud(sqlite_client):
    client, _ = sqlite_client
    payload = _base_payload("FEGT26-LGG")
    assert client.post("/api/taladros", json=payload).status_code == 200
    current = client.get("/api/taladros/FEGT26-LGG").json()

    lgg_updates = {
        "corrida": 99,
        "rec_m": 1.35,
        "rqd_m": 1.05,
        "lrf_m": 0.25,
        "frf": 6,
        "small_frag_m": 0.15,
        "lito1": "MZM",
        "lito2": "HBX",
        "lito3": "LMT",
        "resistencia": "R3",
        "tipo_est1": "F-10",
        "tipo_est2": "VN",
        "frac_nat": 4,
        "frac_buz30": 2,
        "frac_buz60": 1,
        "frac_buz90": 1,
        "abertura": 1.25,
        "rugosidad": 5,
        "jrc10": 9.5,
        "intemperismo": "MWD",
        "relleno1": "cl",
        "relleno2": "ca",
        "espesor": 0.2,
        "agua_obs": "WET",
        "geologo": "RB",
        "campana": "2025",
        "comentarios": "LGG editado",
    }
    for field, val in lgg_updates.items():
        current["corridas"][0][field] = val
        r = client.post("/api/taladros?scope=core", json=current)
        assert r.status_code == 200, f"LGG {field} failed: {r.text}"
        reloaded = client.get("/api/taladros/FEGT26-LGG").json()
        assert _approx_or_eq(reloaded["corridas"][0][field], val), f"LGG {field}: {reloaded['corridas'][0][field]} != {val}"
        current = reloaded

    # Update interval bounds de/a separately on last run + update EOH to stay consistent
    current["corridas"][1]["a"] = 2.8
    current["prof_final_eoh"] = 2.8
    current["surveys"][1]["depth"] = 2.8
    assert client.post("/api/taladros?scope=core", json=current).status_code == 200
    reloaded = client.get("/api/taladros/FEGT26-LGG").json()
    assert reloaded["corridas"][1]["a"] == pytest.approx(2.8)

    # Delete corrida #2
    del_id = reloaded["corridas"][1]["id"]
    reloaded["corridas"].pop(1)
    reloaded["prof_final_eoh"] = 1.5
    reloaded["surveys"][1]["depth"] = 1.5
    assert client.post("/api/taladros?scope=core", json=reloaded).status_code == 200
    after_del = client.get("/api/taladros/FEGT26-LGG").json()
    assert len(after_del["corridas"]) == 1
    assert after_del["corridas"][0]["id"] != del_id


def test_est_discontinuidad_every_field_crud_and_orphan_corrida_null(sqlite_client):
    client, SessionLocal = sqlite_client
    payload = _base_payload("FEGT26-EST")
    assert client.post("/api/taladros", json=payload).status_code == 200
    current = client.get("/api/taladros/FEGT26-EST").json()

    est_updates = {
        "profundidad": 0.9,
        "lito1": "HBX",
        "lito2": "MZM",
        "lito3": "OVD",
        "tipo_estructura": "F-10",
        "alfa": 52.5,
        "beta": 145.25,
        "dip": 61.5,
        "azimuth": 195.75,
        "forma": 2,
        "rugosidad": 5,
        "jrc10": 9.0,
        "abertura": 1.5,
        "weathering": "MWD",
        "espesor": 0.35,
        "relleno1": "cl",
        "relleno2": "ca",
        "dureza_pared": "R3",
        "agua": "WET",
        "geotecnico": "RB",
        "comentario": "EST editado",
        "campana": "2025",
    }
    for field, val in est_updates.items():
        current["discontinuidades"][0][field] = val
        r = client.post("/api/taladros?scope=core", json=current)
        assert r.status_code == 200, f"EST {field} failed: {r.text}"
        reloaded = client.get("/api/taladros/FEGT26-EST").json()
        assert _approx_or_eq(reloaded["discontinuidades"][0][field], val), f"EST {field}: {reloaded['discontinuidades'][0][field]} != {val}"
        current = reloaded

    # Verify de/a moves discontinuidad into corrida 2 on roundtrip
    current["discontinuidades"][0]["de"] = 1.5
    current["discontinuidades"][0]["a"] = 3.0
    current["discontinuidades"][0]["profundidad"] = 2.2
    assert client.post("/api/taladros?scope=core", json=current).status_code == 200
    moved = client.get("/api/taladros/FEGT26-EST").json()
    assert moved["discontinuidades"][0]["corrida"] == 2

    # Verify orphan DB EST keeps corrida=None (NOT invented 1)
    db = SessionLocal()
    try:
        sond = db.query(models.Sondaje).filter_by(CodigoSondaje="FEGT26-EST").first()
        db.add(models.LogueoEstructural(
            SondajeID=sond.SondajeID,
            CampañaID=sond.CampañaID,
            IntervaloDe=99.0,
            IntervaloA=100.0,
            Profundidad=99.5,
            FechaRegistro=datetime.now(),
        ))
        db.commit()
    finally:
        db.close()
    got_orphan = client.get("/api/taladros/FEGT26-EST").json()
    orphan_row = [d for d in got_orphan["discontinuidades"] if d["de"] == 99.0][0]
    assert orphan_row["corrida"] is None

    # Delete orphan EST
    orphan_id = orphan_row["id"]
    got_orphan["discontinuidades"] = [d for d in got_orphan["discontinuidades"] if d["id"] != orphan_id]
    assert client.post("/api/taladros?scope=core", json=got_orphan).status_code == 200
    final = client.get("/api/taladros/FEGT26-EST").json()
    assert len(final["discontinuidades"]) == 1


def test_plt_regular_every_field_crud_82_row_isolation_and_nulls(sqlite_client):
    client, SessionLocal = sqlite_client
    payload = _base_payload("CHGT25-003")

    # Seed 82 PLT rows matching 4-decimal SQL Server precision
    rows_82: List[Dict[str, Any]] = []
    base_plt = payload["ensayos_plt"][0]
    for i in range(82):
        r = dict(base_plt)
        r["nro_muestra"] = f"M{i + 1:02d}"
        r["nro_caja"] = i + 1
        r["is_mpa"] = round(6.5 + i * 0.0123, 4)
        r["fact_corr"] = 1.0944
        r["is_50_mpa"] = round(r["is_mpa"] * 1.0944, 4)
        r["ucs"] = round(r["is_50_mpa"] * 8.29, 3)
        rows_82.append(r)

    payload["ensayos_plt"] = []
    assert client.post("/api/taladros", json=payload).status_code == 200
    res_save_82 = client.post(
        "/api/ensayos-plt/registro?taladro=CHGT25-003",
        json={"ensayos_plt": rows_82, "proyecto": "Ferrobamba", "campana": "2026"},
    )
    assert res_save_82.status_code == 200, res_save_82.text
    saved = res_save_82.json()["ensayos_plt"]
    assert len(saved) == 82

    # Edit EVERY PLT field one by one on row #0 ONLY and assert rows #1..#81 stay 100% untouched
    plt_updates = {
        "fecha": "2026-05-01",
        "nro_muestra": "M01-ED",
        "nro_caja": 77,
        "corrida_desde": 0.0,
        "corrida_hasta": 1.5,
        "from_m": 0.35,
        "to_m": 0.55,
        "long_de_corrida_m": 1.5,
        "este_m": 790111.2222,
        "norte_m": 8440333.4444,
        "elevacion_msnm": 4215.75,
        "long_de_muestra_mm": 200.0,
        "tipo_de_ensayo": "A",
        "diametro_taladro_nominacion": "NQ",
        "litologia_1": "HBX",
        "litologia_2": "HBX",
        "litologia_3": "",
        "tipo_litologico": "BRECHAS",
        "d_mm": 47.6,
        "verif_de_longitud": "OK",
        "p_instr_kn": 31.25,
        "tipo_rotura_code": "E",
        "direccion_rotura_code": "Pe",
        "ejecutadoPor": "RB",
        "is_mpa": 13.7923,
        "fact_corr": 0.9779,
        "is_50_mpa": 13.4875,
        "factor_k": 11.41,
        "ucs": 153.892,
        "isrm_indice_r": "R5",
        "observaciones": "Editado 1 fila",
    }

    current = saved
    for field, val in plt_updates.items():
        current[0][field] = val
        resp = client.post(
            "/api/ensayos-plt/registro?taladro=CHGT25-003",
            json={"ensayos_plt": current, "proyecto": "Ferrobamba", "campana": "2026"},
        )
        assert resp.status_code == 200, f"PLT {field} failed: {resp.text}"
        reloaded = client.get("/api/ensayos-plt/registro?taladro=CHGT25-003").json()["ensayos_plt"]
        if field == "factor_k":
            # Backend derives FactorK_ID dynamically from litologia_1/2/3 (HBX -> 11.41)
            assert reloaded[0]["factor_k"] == pytest.approx(11.41)
        elif field == "verif_de_longitud":
            assert reloaded[0]["verif_de_longitud"] == "OK"
        else:
            assert _approx_or_eq(reloaded[0][field], val), f"PLT {field}: {reloaded[0][field]} != {val}"
        # Row 81 must retain its exact 4-decimal Is_MPa and original observations without mutation
        assert reloaded[81]["is_mpa"] == pytest.approx(rows_82[81]["is_mpa"], abs=1e-4)
        assert reloaded[81]["ucs"] == pytest.approx(rows_82[81]["ucs"], abs=1e-3)
        assert reloaded[81]["observaciones"] == "PLT base"
        current = reloaded

    # NULL preservation inside plt.EnsayoPLT (blank strings -> SQL NULL, no fake defaults)
    current[1]["observaciones"] = ""
    current[1]["ejecutadoPor"] = ""
    current[1]["tipo_litologico"] = ""
    current[1]["direccion_rotura_code"] = ""
    current[1]["litologia_1"] = ""
    current[1]["litologia_2"] = ""
    current[1]["litologia_3"] = ""
    assert client.post(
        "/api/ensayos-plt/registro?taladro=CHGT25-003",
        json={"ensayos_plt": current, "proyecto": "Ferrobamba", "campana": "2026"},
    ).status_code == 200
    db = SessionLocal()
    try:
        p1 = db.query(models.EnsayoPLT).filter_by(EnsayoPLT_ID=current[1]["id"]).first()
        assert p1.Observaciones is None
        assert p1.EjecutadoPor is None
        assert p1.TipoLitologico is None
        assert p1.DireccionID is None
        assert p1.FactorK_ID is None
    finally:
        db.close()

    # Delete row #0 (now at index 0) -> 81 rows remain and IDs #1..#81 intact
    deleted_id = current[0]["id"]
    after_pop = current[1:]
    res_del = client.post(
        "/api/ensayos-plt/registro?taladro=CHGT25-003",
        json={"ensayos_plt": after_pop, "proyecto": "Ferrobamba", "campana": "2026"},
    )
    assert res_del.status_code == 200
    remaining = res_del.json()["ensayos_plt"]
    assert len(remaining) == 81
    assert all(r["id"] != deleted_id for r in remaining)

