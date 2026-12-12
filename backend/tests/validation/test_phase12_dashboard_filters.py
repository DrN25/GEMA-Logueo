"""Tests for Phase 12 Dashboard Mapeo-parity metrics, counts, exact_order, and RQD/RMR range filters."""
from __future__ import annotations

from datetime import datetime
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.database import get_db
from app.main import app


@pytest.fixture()
def dashboard_sqlite_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    ).execution_options(schema_translate_map={"dbo": None, "cat": None, "plt": None})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    models.Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    now = datetime(2026, 6, 15, 10, 0, 0)
    try:
        camp = models.Campaña(NombreCampaña="CAMPAÑA 2026", FechaRegistro=now)
        geo = models.Geotecnico(NombreCompleto="RD/RB", FechaRegistro=now)
        est_type = models.TipoEstructura(CodigoEstructura="JN", NombreEstructura="Junta", FechaRegistro=now)
        db.add_all([camp, geo, est_type])
        db.flush()

        # Sondaje 1: DDH-01 (exact match candidate, high RQD 90%, RMR76=72, RMR89=68, 2 corridas, 2 estructuras, 1 PLT)
        s1 = models.Sondaje(
            SondajeID=1, CodigoSondaje="DDH-01", CampañaID=camp.CampañaID,
            DiametroPerfora="HQ3", InclinacionTaladro=-60.0, Proyecto="Ferrobamba",
            Geotecnico="RD/RB", FechaRegistro=now,
        )
        # Sondaje 2: Z-DDH-01 (substring match candidate, low RQD 40%, RMR76=35, RMR89=32, 1 corrida, 0 estructuras, 0 PLT)
        s2 = models.Sondaje(
            SondajeID=2, CodigoSondaje="Z-DDH-01", CampañaID=camp.CampañaID,
            DiametroPerfora="NQ3", InclinacionTaladro=-50.0, Proyecto="Chalcobamba",
            Geotecnico="CBA", FechaRegistro=now,
        )
        # Sondaje 3: DDH-01B (prefix match candidate, no ValidacionRMR, 1 corrida with RQD 50%)
        s3 = models.Sondaje(
            SondajeID=3, CodigoSondaje="DDH-01B", CampañaID=camp.CampañaID,
            DiametroPerfora="HQ3", InclinacionTaladro=-65.0, Proyecto="Charcas",
            Geotecnico="RD/RB", FechaRegistro=now,
        )
        db.add_all([s1, s2, s3])
        db.flush()

        db.add_all([
            models.LogueoGeotecnicoGeneral(
                SondajeID=1, NumeroRegistro=1, IntervaloDe=0.0, IntervaloA=2.0,
                LongitudRecuperada=2.0, SumaFragmentos10cm=1.8, CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
            models.LogueoGeotecnicoGeneral(
                SondajeID=1, NumeroRegistro=2, IntervaloDe=2.0, IntervaloA=4.0,
                LongitudRecuperada=2.0, SumaFragmentos10cm=1.8, CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
            models.LogueoGeotecnicoGeneral(
                SondajeID=2, NumeroRegistro=1, IntervaloDe=0.0, IntervaloA=2.0,
                LongitudRecuperada=1.5, SumaFragmentos10cm=0.8, CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
            models.LogueoGeotecnicoGeneral(
                SondajeID=3, NumeroRegistro=1, IntervaloDe=0.0, IntervaloA=2.0,
                LongitudRecuperada=1.8, SumaFragmentos10cm=1.0, CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
        ])

        db.add_all([
            models.ValidacionRMR(
                SondajeID=1, NumeroCorrida=1, IntervaloDe=0.0, IntervaloA=2.0, LongitudCorrida=2.0,
                RMR76_Total=70, RMR89_Total=66, CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
            models.ValidacionRMR(
                SondajeID=1, NumeroCorrida=2, IntervaloDe=2.0, IntervaloA=4.0, LongitudCorrida=2.0,
                RMR76_Total=74, RMR89_Total=70, CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
            models.ValidacionRMR(
                SondajeID=2, NumeroCorrida=1, IntervaloDe=0.0, IntervaloA=2.0, LongitudCorrida=2.0,
                RMR76_Total=35, RMR89_Total=32, CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
        ])

        db.add_all([
            models.LogueoEstructural(
                SondajeID=1, IntervaloDe=0.0, IntervaloA=2.0, TipoEstructuraID=est_type.TipoEstructuraID,
                CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
            models.LogueoEstructural(
                SondajeID=1, IntervaloDe=2.0, IntervaloA=4.0, TipoEstructuraID=est_type.TipoEstructuraID,
                CampañaID=camp.CampañaID, FechaRegistro=now,
            ),
        ])

        db.add(
            models.EnsayoPLT(
                CodigoMuestra="PLT-01", CampañaID=camp.CampañaID, SondajeID=1,
                FechaRegistro=now, OrigenPLT="REGULAR",
            )
        )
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
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_dashboard_metrics_counts_and_exact_search(dashboard_sqlite_client: TestClient):
    res = dashboard_sqlite_client.get("/api/taladros?q=DDH-01&search_global=true")
    assert res.status_code == 200
    items = res.json()["items"]
    assert [it["name"] for it in items] == ["DDH-01", "DDH-01B", "Z-DDH-01"]

    by_name = {it["name"]: it for it in items}
    assert by_name["DDH-01"]["rqd_pct"] == 90.0
    assert by_name["DDH-01"]["rmr_76"] == 72.0
    assert by_name["DDH-01"]["rmr_89"] == 68.0
    assert by_name["DDH-01"]["corridas_count"] == 2
    assert by_name["DDH-01"]["estructuras_count"] == 2
    assert by_name["DDH-01"]["plt_count"] == 1

    assert by_name["DDH-01B"]["rqd_pct"] == 50.0
    assert by_name["DDH-01B"]["rmr_76"] is None
    assert by_name["DDH-01B"]["rmr_89"] is None
    assert by_name["DDH-01B"]["estructuras_count"] == 0
    assert by_name["DDH-01B"]["plt_count"] == 0


def test_dashboard_range_filters_and_stats_parity(dashboard_sqlite_client: TestClient):
    res = dashboard_sqlite_client.get("/api/taladros?rqd_min=80&rmr76_min=70&rmr89_max=70")
    assert res.status_code == 200
    items = res.json()["items"]
    assert [it["name"] for it in items] == ["DDH-01"]

    stats_res = dashboard_sqlite_client.get("/api/taladros/dashboard-stats?rqd_min=80&rmr76_min=70&rmr89_max=70")
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["total_taladros"] == 1
    assert stats["rmr_76_promedio"] == 72.0
    assert stats["rmr_promedio"] == 68.0
    assert stats["rqd_promedio"] == 90.0
    assert stats["perf_total_m"] == 4.0

    # Sorting by rqd_pct asc puts 40.0 first
    sort_res = dashboard_sqlite_client.get("/api/taladros?order_by=rqd_pct&order_dir=asc")
    assert sort_res.status_code == 200
    assert [it["name"] for it in sort_res.json()["items"]] == ["Z-DDH-01", "DDH-01B", "DDH-01"]
