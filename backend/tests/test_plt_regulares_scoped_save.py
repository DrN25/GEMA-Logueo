"""
Integration tests for decoupled Core vs PLT persistence and scoped SSOT validation
in GEMA-Logueo (POST /api/taladros?scope=core and GET/POST /api/ensayos-plt/registro).
"""
from datetime import datetime
from fastapi.testclient import TestClient

from app.main import app
from app import models
from app.database import get_db
from tests.test_plt_regulares_endpoints import _create_temp_sqlite_session, _seed_sample_data


def _seed_extended(db):
    _seed_sample_data(db)
    now = datetime(2025, 6, 15, 10, 0, 0)
    db.add(models.Turno(Codigo="D", Descripcion="Día", FechaRegistro=now))
    db.add(models.Turno(Codigo="N", Descripcion="Noche", FechaRegistro=now))
    db.add(models.TipoEstructura(CodigoEstructura="JN", NombreEstructura="Diaclasa", Descripcion="Diaclasa", FechaRegistro=now))
    db.add(models.Geotecnico(NombreCompleto="RM", FechaRegistro=now))
    s1 = db.query(models.Sondaje).filter_by(CodigoSondaje="FEGT25-001").first()
    db.add(
        models.LogueoGeotecnicoGeneral(
            SondajeID=s1.SondajeID,
            CampañaID=s1.CampañaID,
            NumeroRegistro=1,
            IntervaloDe=10.0,
            IntervaloA=13.0,
            LongitudRecuperada=2.9,
            SumaFragmentos10cm=2.2,
            LongitudRocaFracturada=0.0,
            SmallFrag_m=0.7,
            ResistenciaEstimada="R4",
            Litologia1ID=db.query(models.Litologia).filter_by(CodigoLitologia="LMT").first().LitologiaID,
            FechaRegistro=now,
        )
    )
    db.commit()


def _valid_plt_row(nro_muestra="M02"):
    return {
        "fecha": "2025-06-15",
        "nro_muestra": nro_muestra,
        "nro_caja": 4,
        "corrida_desde": 10.0,
        "corrida_hasta": 13.0,
        "from_m": 11.4,
        "to_m": 11.55,
        "verif_corrida": "OK",
        "long_de_corrida_m": 3.0,
        "este_m": 792005.0,
        "norte_m": 8441005.0,
        "elevacion_msnm": 4190.0,
        "long_de_muestra_mm": 150.0,
        "tipo_de_ensayo": "D",
        "diametro_taladro_nominacion": "HQ3",
        "litologia_1": "LMT",
        "litologia_2": "",
        "litologia_3": "",
        "tipo_litologico": "SEDIMENTARIAS",
        "d_mm": 60.9,
        "verif_de_longitud": "OK",
        "p_instr_kn": 18.0,
        "tipo_rotura_code": "M",
        "direccion_rotura_code": "NA",
        "ejecutadoPor": "RM",
        "is_mpa": 4.85,
        "fact_corr": 1.09,
        "is_50_mpa": 5.29,
        "factor_k": 12.63,
        "ucs": 66.81,
        "isrm_indice_r": "R4",
        "observaciones": "Ensayo de control",
    }


def _valid_core_payload():
    return {
        "name": "FEGT25-001",
        "proyecto": "Ferrobamba",
        "geologo": "RM",
        "diametro": "HQ3",
        "inclinacion": -60.0,
        "campana": "Campaña 2025",
        "fecha_registro": "2025-06-15",
        "collar_este_proyectado": 792000.0,
        "collar_norte_proyectado": 8441000.0,
        "collar_cota_proyectado": 4200.0,
        "prof_final_eoh_proyectada": 1.5,
        "collar_este": 792000.0,
        "collar_norte": 8441000.0,
        "collar_cota": 4200.0,
        "prof_final_eoh": 1.5,
        "turno": "D",
        "surveys": [{"depth": 0.0, "dip": 60.0, "azimuth": 120.0}],
        "corridas": [
            {
                "corrida": 1,
                "de": 0.0,
                "a": 1.5,
                "rec_m": 1.4,
                "rqd_m": 1.0,
                "lrf_m": 0.0,
                "frf": 0,
                "small_frag_m": 0.4,
                "lito1": "LMT",
                "lito2": "LMT",
                "lito3": "LMT",
                "resistencia": "R4",
                "tipo_est1": "JN",
                "tipo_est2": "-1",
                "frac_nat": 3,
                "frac_buz30": 1,
                "frac_buz60": 1,
                "frac_buz90": 1,
                "abertura": 0.5,
                "rugosidad": 6,
                "jrc10": 9.0,
                "intemperismo": "SWD",
                "relleno1": "-1",
                "relleno2": "-1",
                "espesor": 0.0,
                "agua_obs": "CDC",
                "geologo": "RM",
                "campana": "Campaña 2025",
            }
        ],
        "discontinuidades": [],
    }


def _make_client():
    tmpdir, _engine, TestingSession = _create_temp_sqlite_session()
    with TestingSession() as db:
        _seed_extended(db)

    def _override_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_db
    return tmpdir, TestingSession, TestClient(app)


def test_core_errors_do_not_block_plt_save_or_preview():
    tmpdir, _TS, client = _make_client()
    try:
        # Core has blocking errors (empty collar & invalid corrida rec_m > length),
        # while PLT row is completely valid.
        broken_core_preview = {
            "name": "FEGT25-001",
            "proyecto": "Ferrobamba",
            "collar": {},
            "corridas": [{"corrida": 1, "de": 10.0, "a": 13.0, "rec_m": 5.0, "lito1": "LMT", "resistencia": "R4"}],
            "ensayos_plt": [_valid_plt_row("M02")],
        }
        r_plt_prev = client.post("/api/validation/taladro/preview?scope=plt", json=broken_core_preview)
        assert r_plt_prev.status_code == 200
        data_plt = r_plt_prev.json()
        assert data_plt["can_save"] is True
        assert all(f["module"] == "PLT" for f in data_plt["issues"])

        # Saving standalone PLT must succeed even if body carries invalid LGG or no Core at all
        r_plt_save = client.post(
            "/api/ensayos-plt/registro?taladro=FEGT25-001",
            json={"ensayos_plt": [_valid_plt_row("M02")]},
        )
        assert r_plt_save.status_code == 200, r_plt_save.text
        saved_json = r_plt_save.json()
        assert saved_json["taladro"] == "FEGT25-001"
        assert len(saved_json["ensayos_plt"]) == 1
        assert saved_json["ensayos_plt"][0]["nro_muestra"] == "M02"
        assert saved_json["ensayos_plt"][0]["id"] is not None

        # GET standalone PLT must return the persisted row
        r_plt_get = client.get("/api/ensayos-plt/registro?taladro=FEGT25-001")
        assert r_plt_get.status_code == 200
        assert len(r_plt_get.json()["ensayos_plt"]) == 1
        assert r_plt_get.json()["ensayos_plt"][0]["nro_muestra"] == "M02"
    finally:
        app.dependency_overrides.clear()
        tmpdir.cleanup()


def test_plt_errors_do_not_block_core_save_and_db_plt_stays_intact():
    tmpdir, _TS, client = _make_client()
    try:
        payload = _valid_core_payload()
        # Attach a critically broken PLT row in payload; scope=core must ignore it and preserve DB PLT M01
        payload["ensayos_plt"] = [
            {"nro_muestra": "", "from_m": 15.0, "to_m": 10.0, "d_mm": -5.0}
        ]

        r_core_prev = client.post("/api/validation/taladro/preview?scope=core", json=payload)
        assert r_core_prev.status_code == 200
        assert all(f["module"] != "PLT" for f in r_core_prev.json()["issues"])

        r_core_save = client.post("/api/taladros?scope=core", json=payload)
        assert r_core_save.status_code == 200, r_core_save.text

        # Pre-existing DB PLT M01 for FEGT25-001 must remain completely untouched
        r_plt_get = client.get("/api/ensayos-plt/registro?taladro=FEGT25-001")
        assert r_plt_get.status_code == 200
        rows = r_plt_get.json()["ensayos_plt"]
        assert len(rows) == 1
        assert rows[0]["nro_muestra"] == "M01"
    finally:
        app.dependency_overrides.clear()
        tmpdir.cleanup()


def test_plt_save_rejects_broken_plt_with_422():
    tmpdir, _TS, client = _make_client()
    try:
        broken_plt = _valid_plt_row("M99")
        broken_plt["from_m"] = 20.0
        broken_plt["to_m"] = 12.0  # Invalid: From >= To

        r = client.post(
            "/api/ensayos-plt/registro?taladro=FEGT25-001",
            json={"ensayos_plt": [broken_plt]},
        )
        assert r.status_code == 422
        detail = r.json()["detail"]
        assert len(detail["issues"]) > 0
        assert all(issue["module"] == "PLT" for issue in detail["issues"])
    finally:
        app.dependency_overrides.clear()
        tmpdir.cleanup()


def test_plt_save_returns_404_when_taladro_missing():
    tmpdir, _TS, client = _make_client()
    try:
        r = client.post(
            "/api/ensayos-plt/registro?taladro=NO_EXISTE_99",
            json={"ensayos_plt": [_valid_plt_row("M01")]},
        )
        assert r.status_code == 404
    finally:
        app.dependency_overrides.clear()
        tmpdir.cleanup()
