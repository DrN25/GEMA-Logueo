"""Option A Round-Trip Idempotency & Historical NULL Preservation Tests."""
from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Any, Dict

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.database import get_db
from app.main import app
from app.validation.adapters.payload_adapter import snapshot_from_payload
from app.validation.contracts import Operation
from app.validation.service import get_validation_service


@pytest.fixture()
def isolated_sqlite_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    ).execution_options(schema_translate_map={"dbo": None, "cat": None, "plt": None})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    models.Base.metadata.create_all(bind=engine)

    # Seed minimal required catalogs without touching SQL Server
    db = TestingSessionLocal()
    now = datetime.now()
    try:
        db.add_all([
            models.Turno(Codigo="D", Descripcion="Día", FechaRegistro=now),
            models.Turno(Codigo="N", Descripcion="Noche", FechaRegistro=now),
            models.Campaña(NombreCampaña="2026", FechaRegistro=now),
            models.Campaña(NombreCampaña="2025", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZB", NombreLitologia="Monzonita biotítica", FechaRegistro=now),
            models.Litologia(CodigoLitologia="MZB_EQ", NombreLitologia="Monzonita biotítica equigranular", FechaRegistro=now),
            models.Litologia(CodigoLitologia="OVD", NombreLitologia="Óxidos y venas", FechaRegistro=now),
            models.Litologia(CodigoLitologia="LMT", NombreLitologia="Caliza", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="JN", NombreEstructura="Junta", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="SE", NombreEstructura="Sin estructuras", FechaRegistro=now),
            models.TipoEstructura(CodigoEstructura="F-10", NombreEstructura="Falla < 10", FechaRegistro=now),
            models.Geotecnico(NombreCompleto="TA", FechaRegistro=now),
            models.Geotecnico(NombreCompleto="J.PEREZ", FechaRegistro=now),
            models.DiametroPerfora(Codigo="HQ3", DiametroNominal_mm=61.1),
            models.DiametroPerfora(Codigo="HQ", DiametroNominal_mm=63.5),
            models.DiametroPerfora(Codigo="NQ", DiametroNominal_mm=47.6),
            models.DireccionRuptura(Codigo="Pa", Descripcion="Paralela"),
            models.DireccionRuptura(Codigo="Pe", Descripcion="Perpendicular"),
            models.DireccionRuptura(Codigo="NA", Descripcion="No aplica"),
            models.TipoFracturaPLT(Codigo="M", Descripcion="Múltiple"),
            models.TipoFracturaPLT(Codigo="E", Descripcion="Simple"),
            models.TipoFracturaPLT(Codigo="C", Descripcion="Conoidal"),
            models.TipoEnsayoPLT(Codigo="D", Descripcion="Diametral"),
            models.TipoEnsayoPLT(Codigo="A", Descripcion="Axial"),
            models.ResistenciaISRM(Codigo="R0", Denominacion="Extremadamente débil", UCS_Min_MPa=0, UCS_Max_MPa=1),
            models.ResistenciaISRM(Codigo="R3", Denominacion="Media", UCS_Min_MPa=5, UCS_Max_MPa=50),
            models.ResistenciaISRM(Codigo="R4", Denominacion="Fuerte", UCS_Min_MPa=50, UCS_Max_MPa=100),
            models.FactorK_PLT(
                UnidadGeotecnica="INTRUSIVOS",
                Lito1="MZB",
                Lito2="MZB",
                Lito3="MZB_EQ",
                FactorK=8.29,
            ),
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


def _build_roundtrip_payload(name: str = "FEGT26-IDEMP") -> Dict[str, Any]:
    return {
        "name": name,
        "proyecto": "Ferrobamba",
        "geologo": "J.PEREZ",
        "diametro": "HQ3",
        "inclinacion": 0.0,
        "campana": "2026",
        "fecha_registro": "2026-03-01",
        "turno": "D",
        "collar_este_proyectado": None,
        "collar_norte_proyectado": 0.0,
        "collar_cota_proyectado": "",
        "prof_final_eoh_proyectada": None,
        "comentarios_proyectado": "",
        "collar_este": 790000.0,
        "collar_norte": 8440000.0,
        "collar_cota": 4200.0,
        "prof_final_eoh": 4.5,
        "comentarios": "",
        "surveys": [
            {"depth": 0.0, "dip": 0.0, "azimuth": 120.0},
            {"depth": "", "dip": "", "azimuth": ""},
            {"depth": 4.5, "dip": 61.5, "azimuth": 121.0},
        ],
        "corridas": [
            {
                "corrida": 1,
                "de": 0.0,
                "a": 1.5,
                "rec_m": 1.4,
                "rqd_m": -1,
                "lrf_m": -1,
                "frf": -1,
                "small_frag_m": 0.3,
                "frac_nat": -1,
                "frac_buz30": -1,
                "frac_buz60": -1,
                "frac_buz90": -1,
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "resistencia": "R4",
                "tipo_est1": "JN",
                "tipo_est2": "-1",
                "abertura": 0,
                "espesor": 0,
                "relleno1": "cwf",
                "relleno2": "-1",
                "intemperismo": "SWD",
                "rugosidad": 6,
                "jrc10": 10.5,
                "agua_obs": "CDC",
                "geologo": "J.PEREZ",
                "campana": "2026",
                "comentarios": "",
            },
            {
                "corrida": 2,
                "de": 1.5,
                "a": 3.0,
                "rec_m": 1.5,
                "rqd_m": 0.0,
                "lrf_m": 0.0,
                "frf": 0,
                "small_frag_m": -1,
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
                "abertura": 0.5,
                "espesor": 0.0,
                "relleno1": "ca",
                "relleno2": "-1",
                "intemperismo": "SWD",
                "rugosidad": 6,
                "jrc10": 8.0,
                "agua_obs": "CDC",
                "geologo": "J.PEREZ",
                "campana": "2026",
                "comentarios": "Nota corrida 2",
            },
            {
                "corrida": 3,
                "de": 3.0,
                "a": 4.5,
                "rec_m": 1.5,
                "rqd_m": 1.5,
                "lrf_m": 0.0,
                "frf": 0,
                "small_frag_m": 0.0,
                "frac_nat": 0,
                "frac_buz30": 0,
                "frac_buz60": 0,
                "frac_buz90": 0,
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "resistencia": "R4",
                "tipo_est1": "SE",
                "tipo_est2": "-1",
                "abertura": -1,
                "espesor": -1,
                "relleno1": "-1",
                "relleno2": "-1",
                "intemperismo": "SWD",
                "rugosidad": -1,
                "jrc10": -1,
                "agua_obs": "CDC",
                "geologo": "J.PEREZ",
                "campana": "2026",
                "comentarios": "",
            },
        ],
        "discontinuidades": [
            {
                "de": 0.0,
                "a": 1.5,
                "profundidad": 0.75,
                "litologia": "MZB",
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "tipo_estructura": "JN",
                "alfa": 45,
                "beta": 120,
                "dip": 42.57,
                "azimuth": 210.35,
                "forma": 3,
                "rugosidad": 6,
                "jrc10": 10.5,
                "abertura": 0,
                "weathering": "SWD",
                "espesor": 0,
                "relleno1": "cwf",
                "relleno2": "-1",
                "dureza_pared": "R4",
                "agua": "CDC",
                "geotecnico": "TA",
                "comentario": "",
                "corrida": 1,
            },
            {
                "de": 1.5,
                "a": 3.0,
                "profundidad": 2.1,
                "litologia": "MZB",
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "tipo_estructura": "F-10",
                "alfa": 50,
                "beta": 140,
                "dip": "",
                "azimuth": None,
                "forma": 2,
                "rugosidad": 6,
                "jrc10": 8.0,
                "abertura": 1.0,
                "weathering": "SWD",
                "espesor": 0.5,
                "relleno1": "ca",
                "relleno2": "-1",
                "dureza_pared": "R3",
                "agua": "CDC",
                "geotecnico": "TA",
                "comentario": "",
                "corrida": 2,
            },
            {
                "de": 3.0,
                "a": 4.5,
                "profundidad": -1,
                "litologia": "MZB",
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "tipo_estructura": "SE",
                "alfa": -1,
                "beta": -1,
                "dip": None,
                "azimuth": "",
                "forma": -1,
                "rugosidad": -1,
                "jrc10": -1,
                "abertura": -1,
                "weathering": "SWD",
                "espesor": -1,
                "relleno1": "-1",
                "relleno2": "-1",
                "dureza_pared": "R4",
                "agua": "CDC",
                "geotecnico": "TA",
                "comentario": "",
                "corrida": 3,
            },
        ],
        "ensayos_plt": [
            {
                "fecha": "2026-03-01",
                "nro_muestra": "M01",
                "nro_caja": 1,
                "corrida_desde": 0.0,
                "corrida_hasta": 1.5,
                "long_de_corrida_m": 1.5,
                "verif_corrida": "OK",
                "from_m": 0.2,
                "to_m": 0.35,
                "este_m": 790010.0,
                "norte_m": 8440010.0,
                "elevacion_msnm": 4205.0,
                "long_de_muestra_mm": 150.0,
                "verif_de_longitud": "OK",
                "tipo_de_ensayo": "D",
                "diametro_taladro_nominacion": "HQ",
                "d_mm": 63.5,
                "p_instr_kn": 15.0,
                "tipo_rotura_code": "M",
                "direccion_rotura_code": "Pa",
                "ejecutadoPor": "CBA",
                "is_mpa": 3.72,
                "fact_corr": 1.11,
                "is_50_mpa": 4.13,
                "factor_k": 8.29,
                "ucs": 34.24,
                "isrm_indice_r": "R3",
                "observaciones": "",
                "litologia_1": "MZB",
                "litologia_2": "MZB",
                "litologia_3": "MZB_EQ",
                "tipo_litologico": "INTRUSIVOS",
            }
        ],
    }


def test_post_get_roundtrip_idempotency_and_small_frag(isolated_sqlite_client):
    client, _ = isolated_sqlite_client
    payload = _build_roundtrip_payload()

    res_post = client.post("/api/taladros", json=payload)
    assert res_post.status_code == 200, res_post.text

    res_get = client.get(f"/api/taladros/{payload['name']}")
    assert res_get.status_code == 200, res_get.text
    loaded = res_get.json()

    # Collar: real 0.0 inclinacion and optional projected NULL/0.0 preserved
    assert loaded["inclinacion"] == 0.0
    assert loaded["collar_este_proyectado"] is None
    assert loaded["collar_norte_proyectado"] == 0.0
    assert loaded["collar_cota_proyectado"] is None
    assert loaded["prof_final_eoh_proyectada"] is None
    assert loaded["comentarios"] == ""

    # Surveys: completely vacant row omitted; valid rows including 0.0 preserved
    assert len(loaded["surveys"]) == 2
    assert loaded["surveys"][0]["depth"] == 0.0
    assert loaded["surveys"][0]["dip"] == 0.0
    assert loaded["surveys"][1]["depth"] == 4.5

    # LGG: SmallFrag_m persisted & reloaded; -1 vs 0 preserved; decimal jrc10 preserved
    c1, c2, c3 = loaded["corridas"]
    assert c1["small_frag_m"] == pytest.approx(0.3)
    assert c1["rqd_m"] == -1
    assert c1["lrf_m"] == -1
    assert c1["frf"] == -1
    assert c1["frac_nat"] == -1
    assert c1["frac_buz30"] == -1
    assert c1["frac_buz60"] == -1
    assert c1["frac_buz90"] == -1
    assert c1["abertura"] == 0.0
    assert c1["espesor"] == 0.0
    assert c1["jrc10"] == pytest.approx(10.5)
    assert c1["comentarios"] == ""

    assert c2["small_frag_m"] == -1
    assert c2["rqd_m"] == 0.0
    assert c2["lrf_m"] == 0.0
    assert c2["frf"] == 0
    assert c2["frac_buz30"] == 0
    assert c2["comentarios"] == "Nota corrida 2"

    assert c3["small_frag_m"] == 0.0

    # EST: dip & azimuth optional + decimal preserved; profundidad=-1 stays -1 (not de!)
    d1, d2, d3 = loaded["discontinuidades"]
    assert d1["profundidad"] == pytest.approx(0.75)
    assert d1["dip"] == pytest.approx(42.57)
    assert d1["azimuth"] == pytest.approx(210.35)
    assert d1["jrc10"] == pytest.approx(10.5)
    assert d1["comentario"] == ""

    assert d2["profundidad"] == pytest.approx(2.1)
    assert d2["dip"] is None
    assert d2["azimuth"] is None

    assert d3["profundidad"] == -1
    assert d3["dip"] is None
    assert d3["azimuth"] is None

    # PLT: full round-trip without fake defaults
    assert len(loaded["ensayos_plt"]) == 1
    p1 = loaded["ensayos_plt"][0]
    assert p1["corrida_desde"] == 0.0
    assert p1["corrida_hasta"] == 1.5
    assert p1["d_mm"] == pytest.approx(63.5)
    assert p1["factor_k"] == pytest.approx(8.29)
    assert p1["is_mpa"] == pytest.approx(3.72)
    assert p1["ucs"] == pytest.approx(34.24)
    assert p1["isrm_indice_r"] == "R3"
    assert p1["observaciones"] == ""

    # Re-evaluating GET response under PREVIEW produces can_save=True & second POST succeeds
    svc = get_validation_service()
    preview = svc.evaluate_taladro(snapshot_from_payload(loaded), Operation.PREVIEW)
    assert preview.can_save is True
    assert not [f for f in preview.findings if f.blocking]

    res_repost = client.post("/api/taladros", json=loaded)
    assert res_repost.status_code == 200, res_repost.text

    loaded_again = client.get(f"/api/taladros/{payload['name']}").json()
    assert loaded_again == loaded


def test_historical_nulls_preserved_without_fake_defaults_on_get(isolated_sqlite_client):
    client, SessionLocal = isolated_sqlite_client
    db = SessionLocal()
    now = datetime.now()
    try:
        camp = db.query(models.Campaña).filter_by(NombreCampaña="2026").first()
        turno = db.query(models.Turno).filter_by(Codigo="D").first()
        lito = db.query(models.Litologia).filter_by(CodigoLitologia="MZB").first()
        est_tipo = db.query(models.TipoEstructura).filter_by(CodigoEstructura="JN").first()
        diam = db.query(models.DiametroPerfora).filter_by(Codigo="HQ").first()
        sond = models.Sondaje(
            SondajeID=99,
            CodigoSondaje="FEGT26-HIST",
            CampañaID=camp.CampañaID,
            Proyecto="Ferrobamba",
            DiametroPerfora="HQ3",
            InclinacionTaladro=Decimal("0.0"),
            Observaciones=None,
            TurnoID=turno.TurnoID,
            FechaRegistro=now,
        )
        db.add(sond)
        db.flush()

        collar = models.Collar(
            SondajeID=sond.SondajeID,
            CoordenadaEste=Decimal("790000.0"),
            CoordenadaNorte=Decimal("8440000.0"),
            Elevacion=Decimal("4200.0"),
            ProfundidadTotal=Decimal("1.5"),
            CoordenadaEsteProyectado=None,
            Comentarios=None,
            FechaRegistro=now,
        )
        db.add(collar)

        lgg = models.LogueoGeotecnicoGeneral(
            SondajeID=sond.SondajeID,
            CampañaID=camp.CampañaID,
            NumeroRegistro=1,
            IntervaloDe=Decimal("0.0"),
            IntervaloA=Decimal("1.5"),
            LongitudRecuperada=None,  # mandatory allow_m1=False -> must stay None
            SumaFragmentos10cm=None,  # rqd_m allow_m1=True -> must map to -1.0
            LongitudRocaFracturada=None,  # lrf_m allow_m1=True -> must map to -1.0
            FRF=None,
            SmallFrag_m=None,
            Litologia1ID=lito.LitologiaID,
            Litologia2ID=None,        # allow_m1=False -> must stay "" (not "-1")
            Litologia3ID=None,
            TipoEstructura1ID=est_tipo.TipoEstructuraID,
            TipoEstructura2ID=None,
            NumFracturasNaturales=None,
            NumFracBuz30=None,
            NumFrac30a60=None,
            NumFracBuz60=None,
            Abertura=None,
            Rugosidad=None,
            JRC10=None,
            TipoRelleno2=None,
            Comentarios=None,
            FechaRegistro=now,
        )
        db.add(lgg)

        est = models.LogueoEstructural(
            SondajeID=sond.SondajeID,
            CampañaID=camp.CampañaID,
            IntervaloDe=Decimal("0.0"),
            IntervaloA=Decimal("1.5"),
            Profundidad=None,         # allow_m1=True -> must map to -1.0 (not de!)
            Dip=None,
            Azimuth=None,
            TipoEstructuraID=est_tipo.TipoEstructuraID,
            Litologia1ID=lito.LitologiaID,
            Litologia2ID=None,
            Litologia3ID=None,
            GeotecnicoID=None,        # allow_m1=False -> must stay "" (not "TA"!)
            IntervaloComentario=None,
            FechaRegistro=now,
        )
        db.add(est)

        plt_row = models.EnsayoPLT(
            CodigoMuestra="M01",
            CampañaID=camp.CampañaID,
            OrigenPLT="MANUAL",
            SondajeID=sond.SondajeID,
            NroMuestra="M01",
            NroCaja=1,
            From_m=Decimal("0.2"),
            To_m=Decimal("0.35"),
            DiametroID=diam.DiametroID,
            Espesor_D_cm=Decimal("0.0"),
            DiametroEquiv_cm=Decimal("0.0"),  # real 0.0 preserved
            TipoEnsayoPLT_ID=None,
            TipoFracturaPLT_ID=None,
            DireccionID=None,
            ResistenciaISRM_ID=None,
            FuerzaP_kN=None,
            Is_MPa=None,
            FactorCorr=None,
            Is50_MPa=None,
            FactorK_ID=None,
            UCS_MPa=None,
            Observaciones=None,
            FechaRegistro=now,
        )
        db.add(plt_row)
        db.commit()
    finally:
        db.close()

    res = client.get("/api/taladros/FEGT26-HIST")
    assert res.status_code == 200, res.text
    data = res.json()

    assert data["inclinacion"] == 0.0
    assert data["collar_este_proyectado"] is None
    assert data["comentarios"] == ""

    c = data["corridas"][0]
    assert c["rec_m"] is None
    assert c["rqd_m"] == -1.0
    assert c["lrf_m"] == -1.0
    assert c["frf"] == -1
    assert c["small_frag_m"] == -1.0
    assert c["lito2"] == ""
    assert c["lito3"] == ""
    assert c["tipo_est2"] == "-1"
    assert c["relleno2"] == "-1"
    assert c["frac_nat"] == -1
    assert c["jrc10"] == -1.0
    assert c["comentarios"] == ""

    d = data["discontinuidades"][0]
    assert d["profundidad"] == -1.0
    assert d["dip"] is None
    assert d["azimuth"] is None
    assert d["geotecnico"] == ""
    assert d["lito2"] == ""
    assert d["comentario"] == ""

    p = data["ensayos_plt"][0]
    assert p["d_mm"] == 0.0
    assert p["tipo_de_ensayo"] == ""
    assert p["tipo_rotura_code"] == ""
    assert p["direccion_rotura_code"] == ""
    assert p["isrm_indice_r"] == ""
    assert p["p_instr_kn"] is None
    assert p["is_mpa"] is None
    assert p["fact_corr"] is None
    assert p["is_50_mpa"] is None
    assert p["factor_k"] is None
    assert p["ucs"] is None
    assert p["observaciones"] == ""
