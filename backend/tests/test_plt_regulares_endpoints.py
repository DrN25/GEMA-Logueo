"""
Tests de integración SQL/FastAPI para Ensayos PLT Regulares (routers/plt_regulares.py + aislamiento OrigenPLT).
Valida que registros OrigenPLT='IRREGULAR' nunca se filtren a /resumen, /search, /export, /picker o /api/taladros.
"""
from datetime import datetime
import io
import os
import tempfile
import openpyxl
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.main import app
from app import models
from app.database import get_db


def _create_temp_sqlite_session():
    tmpdir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
    main_db = os.path.join(tmpdir.name, "main.db")
    engine = create_engine(f"sqlite:///{main_db}", connect_args={"check_same_thread": False})

    schema_files = {
        "dbo": os.path.join(tmpdir.name, "dbo.db").replace("\\", "/"),
        "cat": os.path.join(tmpdir.name, "cat.db").replace("\\", "/"),
        "plt": os.path.join(tmpdir.name, "plt.db").replace("\\", "/"),
    }

    @event.listens_for(engine, "connect")
    def _attach(dbapi_conn, _rec):
        cur = dbapi_conn.cursor()
        for schema, path in schema_files.items():
            cur.execute("ATTACH DATABASE ? AS ?", (path, schema))
        cur.close()

    models.Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return tmpdir, engine, TestingSession


def _seed_sample_data(db):
    now = datetime(2025, 6, 15, 10, 0, 0)
    camp_2025 = models.Campaña(
        NombreCampaña="Campaña 2025", FechaInicio=now, Estado="Activa", FechaRegistro=now
    )
    camp_2024 = models.Campaña(
        NombreCampaña="Campaña 2024", FechaInicio=now, Estado="Cerrada", FechaRegistro=now
    )
    db.add_all([camp_2025, camp_2024])
    db.flush()

    lito_lmt = models.Litologia(CodigoLitologia="LMT", NombreLitologia="Caliza", FechaRegistro=now)
    lito_mzb = models.Litologia(CodigoLitologia="MZB", NombreLitologia="Monzonita", FechaRegistro=now)
    db.add_all([lito_lmt, lito_mzb])

    diam_hq3 = models.DiametroPerfora(Codigo="HQ3", DiametroNominal_mm=61.1, DiametroCore_mm=60.9)
    diam_hq = models.DiametroPerfora(Codigo="HQ", DiametroNominal_mm=63.5, DiametroCore_mm=63.5)
    db.add_all([diam_hq3, diam_hq])

    dir_pa = models.DireccionRuptura(Codigo="Pa", Descripcion="Paralela")
    dir_na = models.DireccionRuptura(Codigo="Na", Descripcion="No aplica")
    db.add_all([dir_pa, dir_na])

    frac_m = models.TipoFracturaPLT(Codigo="M", Descripcion="Matriz")
    frac_e = models.TipoFracturaPLT(Codigo="E", Descripcion="Estructura")
    db.add_all([frac_m, frac_e])

    isrm_r2 = models.ResistenciaISRM(Codigo="R2", UCS_Min_MPa=5.0, UCS_Max_MPa=25.0, Denominacion="Débil")
    isrm_r4 = models.ResistenciaISRM(Codigo="R4", UCS_Min_MPa=50.0, UCS_Max_MPa=100.0, Denominacion="Resistente")
    db.add_all([isrm_r2, isrm_r4])

    te_d = models.TipoEnsayoPLT(Codigo="D", Descripcion="Diametral")
    db.add(te_d)

    fk_sed = models.FactorK_PLT(UnidadGeotecnica="SEDIMENTARIAS", Lito1="LMT", FactorK=12.63)
    fk_int = models.FactorK_PLT(UnidadGeotecnica="INTRUSIVOS", Lito1="MZB", FactorK=9.2)
    db.add_all([fk_sed, fk_int])
    db.flush()

    s1 = models.Sondaje(
        SondajeID=1,
        CodigoSondaje="FEGT25-001",
        CampañaID=camp_2025.CampañaID,
        DiametroPerfora="HQ3",
        InclinacionTaladro=-60,
        Proyecto="Ferrobamba",
        Geotecnico="RM",
        FechaPerforacion=now,
        Estado="Activo",
        FechaRegistro=now,
    )
    s2 = models.Sondaje(
        SondajeID=2,
        CodigoSondaje="CHGT24-002",
        CampañaID=camp_2024.CampañaID,
        DiametroPerfora="HQ",
        InclinacionTaladro=-70,
        Proyecto="Chalcobamba",
        Geotecnico="SS",
        FechaPerforacion=now,
        Estado="Activo",
        FechaRegistro=now,
    )
    db.add_all([s1, s2])
    db.flush()

    c1 = models.Collar(
        SondajeID=1,
        CoordenadaEste=792000.0,
        CoordenadaNorte=8441000.0,
        Elevacion=4200.0,
        ProfundidadTotal=250.0,
        FechaRegistro=now,
    )
    c2 = models.Collar(
        SondajeID=2,
        CoordenadaEste=786000.0,
        CoordenadaNorte=8444000.0,
        Elevacion=4400.0,
        ProfundidadTotal=180.0,
        FechaRegistro=now,
    )
    db.add_all([c1, c2])
    db.flush()

    # 2 ensayos REGULAR + 1 ensayo IRREGULAR que NO debe filtrarse a ninguno de los endpoints
    p_reg_1 = models.EnsayoPLT(
        OrigenPLT="REGULAR",
        SondajeID=s1.SondajeID,
        CampañaID=camp_2025.CampañaID,
        FechaEnsayo=now,
        NroMuestra="M01",
        CodigoMuestra="FEGT25-001-M01",
        NroCaja=3,
        CorridaDesde_m=10.0,
        CorridaHasta_m=13.0,
        From_m=11.2,
        To_m=11.36,
        LongCorrida_m=3.0,
        LongMuestra_mm=160.0,
        Espesor_D_cm=6.09,
        MuestraValidaLong=True,
        TipoEnsayoPLT_ID=te_d.TipoEnsayoPLT_ID,
        DiametroID=diam_hq3.DiametroID,
        LitologiaID_1=lito_lmt.LitologiaID,
        TipoLitologico="SEDIMENTARIAS",
        FuerzaP_kN=18.5,
        FactorCorr=1.0944,
        Is_MPa=4.99,
        Is50_MPa=5.46,
        FactorK_ID=fk_sed.FactorK_ID,
        UCS_MPa=68.96,
        ResistenciaISRM_ID=isrm_r4.ResistenciaISRM_ID,
        TipoFracturaPLT_ID=frac_m.TipoFracturaPLT_ID,
        DireccionID=dir_na.DireccionID,
        EjecutadoPor="RM",
        FechaRegistro=now,
    )
    p_reg_2 = models.EnsayoPLT(
        OrigenPLT="REGULAR",
        SondajeID=s2.SondajeID,
        CampañaID=camp_2024.CampañaID,
        FechaEnsayo=now,
        NroMuestra="M01",
        CodigoMuestra="CHGT24-002-M01",
        NroCaja=18,
        CorridaDesde_m=80.0,
        CorridaHasta_m=83.0,
        From_m=81.0,
        To_m=81.18,
        LongCorrida_m=3.0,
        LongMuestra_mm=180.0,
        Espesor_D_cm=6.35,
        MuestraValidaLong=True,
        TipoEnsayoPLT_ID=te_d.TipoEnsayoPLT_ID,
        DiametroID=diam_hq.DiametroID,
        LitologiaID_1=lito_mzb.LitologiaID,
        TipoLitologico="INTRUSIVOS",
        FuerzaP_kN=7.2,
        FactorCorr=1.115,
        Is_MPa=1.79,
        Is50_MPa=1.99,
        FactorK_ID=fk_int.FactorK_ID,
        UCS_MPa=18.31,
        ResistenciaISRM_ID=isrm_r2.ResistenciaISRM_ID,
        TipoFracturaPLT_ID=frac_e.TipoFracturaPLT_ID,
        DireccionID=dir_pa.DireccionID,
        EjecutadoPor="SS",
        FechaRegistro=now,
    )
    # Registro IRREGULAR trampa con mismo SondajeID / Fecha para verificar aislamiento estricto
    p_irreg = models.EnsayoPLT(
        OrigenPLT="IRREGULAR",
        SondajeID=s1.SondajeID,
        CampañaID=camp_2025.CampañaID,
        FechaEnsayo=now,
        NroMuestra="A",
        CodigoMuestra="WW10-A",
        LongMuestra_mm=120.0,
        Espesor_D_cm=4.5,
        FuerzaP_kN=99.9,
        Is50_MPa=25.0,
        UCS_MPa=300.0,
        TipoFracturaPLT_ID=frac_m.TipoFracturaPLT_ID,
        EjecutadoPor="INTRUSO",
        FechaRegistro=now,
    )
    db.add_all([p_reg_1, p_reg_2, p_irreg])
    db.commit()


def test_plt_regulares_endpoints_and_origin_isolation():
    tmpdir, engine, TestingSession = _create_temp_sqlite_session()
    db = TestingSession()
    _seed_sample_data(db)
    db.close()

    def _override_get_db():
        session = TestingSession()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        client = TestClient(app)

        # 1. Picker debe venir ANTES de /api/taladros/{name} y contar solo REGULAR
        res_picker = client.get("/api/taladros/picker")
        assert res_picker.status_code == 200, res_picker.text
        picker_items = {it["codigo"]: it for it in res_picker.json()["items"]}
        assert picker_items["FEGT25-001"]["plt_count"] == 1
        assert picker_items["CHGT24-002"]["plt_count"] == 1

        # 2. Resumen total y aislado de IRREGULAR
        res_resumen = client.get("/api/ensayos-plt/resumen")
        assert res_resumen.status_code == 200, res_resumen.text
        r = res_resumen.json()
        assert r["total_ensayos"] == 2
        assert r["cobertura"]["sondajes"] == 2
        assert r["metricas_tipo_m"]["ensayos"] == 1
        assert r["metricas_tipo_m"]["ucs_prom"] == 69.0 or abs(r["metricas_tipo_m"]["ucs_prom"] - 69.0) <= 0.1
        assert r["geometria"]["validez_long_ok"] == 2
        assert r["tipo_rotura"]["M"] == 1
        assert r["tipo_rotura"]["E"] == 1
        assert all(rec["codigo_muestra"] != "WW10-A" for rec in r["recientes"])

        # Filtro por proyecto en Resumen
        res_fbb = client.get("/api/ensayos-plt/resumen?proyecto=Ferrobamba")
        assert res_fbb.status_code == 200
        assert res_fbb.json()["total_ensayos"] == 1

        # 3. Search con filtros (proyecto, campaña, diametro, tipo_litologico SEDIMENTARIOS alias, q)
        res_search = client.get("/api/ensayos-plt/search")
        assert res_search.status_code == 200
        s_data = res_search.json()
        assert s_data["total_global"] == 2
        assert s_data["total_filtered"] == 2
        assert all(it["codigo_muestra"] != "WW10-A" for it in s_data["items"])

        res_sed = client.get("/api/ensayos-plt/search?tipo_litologico=SEDIMENTARIOS&diametro=HQ3")
        assert res_sed.status_code == 200
        assert res_sed.json()["total_filtered"] == 1
        assert res_sed.json()["items"][0]["d_mm"] == 60.9
        assert res_sed.json()["items"][0]["val_long"] == "OK"

        # 4. Get taladro individual también aislado de IRREGULAR
        res_tal = client.get("/api/taladros/FEGT25-001")
        assert res_tal.status_code == 200, res_tal.text
        plts = res_tal.json()["ensayos_plt"]
        assert len(plts) == 1
        assert plts[0]["nro_muestra"] == "M01"

        # 5. Export Excel válido con plantilla oficial PLT_R y sin WW10-A
        res_exp = client.get("/api/ensayos-plt/export")
        assert res_exp.status_code == 200
        assert "GT_PLT_REGULAR.xlsx" in res_exp.headers.get("content-disposition", "")
        wb = openpyxl.load_workbook(io.BytesIO(res_exp.content))
        assert wb.sheetnames == ["PLT_R_FBB", "PLT_R_CHB"]
        ws_fbb = wb["PLT_R_FBB"]
        ws_chb = wb["PLT_R_CHB"]
        assert ws_fbb.cell(row=2, column=3).value == "FEGT25-001"
        assert ws_fbb.cell(row=2, column=4).value == "M01"
        assert ws_fbb.cell(row=2, column=35).value == '=C2&"-"&D2'
        assert ws_fbb.cell(row=2, column=36).value == "Ferrobamba"
        assert ws_chb.cell(row=2, column=3).value == "CHGT24-002"
        assert ws_chb.cell(row=2, column=36).value == "Chalcobamba"
        all_taladros = [ws_fbb.cell(row=2, column=3).value, ws_chb.cell(row=2, column=3).value]
        assert "WW10-A" not in all_taladros
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()
        tmpdir.cleanup()
