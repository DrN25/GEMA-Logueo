"""Pruebas backend para fotografías de cajas LGG y soporte de geólogo/photo_key por corrida."""
from __future__ import annotations

from datetime import datetime
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.database import get_db
from app.main import app
from app.routers import lgg_photos
from app.schemas import CorridaSchema


def test_lgg_photo_upload_list_replace_caption_and_delete(tmp_path, monkeypatch):
    test_dir = tmp_path / "lgg_cajas"
    monkeypatch.setattr(lgg_photos, "LGG_CAJAS_DIR", test_dir)
    client = TestClient(app)

    # 1. Inicialmente vacío
    res0 = client.get("/api/lgg-photos/FEGT25-999")
    assert res0.status_code == 200
    assert res0.json() == {"photos": {}}

    # 2. Subir foto válida PNG
    res_up = client.post(
        "/api/lgg-photos/FEGT25-999/id_101",
        files={"file": ("caja1.png", b"fakepngbytes", "image/png")},
        data={"caption": "Caja 01 · seco"},
    )
    assert res_up.status_code == 200
    body = res_up.json()
    assert body["run_key"] == "id_101"
    assert body["caption"] == "Caja 01 · seco"
    assert "/api/uploads/lgg_cajas/FEGT25-999/id_101.png" in body["url"]
    assert (test_dir / "FEGT25-999" / "id_101.png").is_file()

    # 3. Reemplazar con otra extensión (.jpg) limpia la anterior (.png)
    res_rep = client.post(
        "/api/lgg-photos/FEGT25-999/id_101",
        files={"file": ("caja1.jpg", b"fakejpgbytes", "image/jpeg")},
    )
    assert res_rep.status_code == 200
    assert not (test_dir / "FEGT25-999" / "id_101.png").exists()
    assert (test_dir / "FEGT25-999" / "id_101.jpg").is_file()

    # 4. Actualizar pie de foto y listar
    res_cap = client.post(
        "/api/lgg-photos/FEGT25-999/id_101/caption",
        json={"caption": "Caja 01 actualizada"},
    )
    assert res_cap.status_code == 200

    res_list = client.get("/api/lgg-photos/FEGT25-999")
    assert res_list.status_code == 200
    photos = res_list.json()["photos"]
    assert "id_101" in photos
    assert photos["id_101"]["caption"] == "Caja 01 actualizada"
    assert "/api/uploads/lgg_cajas/FEGT25-999/id_101.jpg" in photos["id_101"]["url"]

    # 5. Eliminar foto
    res_del = client.delete("/api/lgg-photos/FEGT25-999/id_101")
    assert res_del.status_code == 200
    assert not (test_dir / "FEGT25-999" / "id_101.jpg").exists()
    assert client.get("/api/lgg-photos/FEGT25-999").json() == {"photos": {}}


def test_lgg_photo_rejects_oversize_bad_ext_and_path_traversal(tmp_path, monkeypatch):
    monkeypatch.setattr(lgg_photos, "LGG_CAJAS_DIR", tmp_path / "lgg_cajas")
    client = TestClient(app)

    # > 5 MB
    oversize = b"x" * (5 * 1024 * 1024 + 10)
    res_big = client.post(
        "/api/lgg-photos/FEGT25-999/id_2",
        files={"file": ("big.png", oversize, "image/png")},
    )
    assert res_big.status_code == 400

    # Extensión inválida
    res_ext = client.post(
        "/api/lgg-photos/FEGT25-999/id_2",
        files={"file": ("script.exe", b"mz", "application/octet-stream")},
    )
    assert res_ext.status_code == 400

    # Clave con path traversal
    res_trav = client.post(
        "/api/lgg-photos/FEGT25-999/..evil",
        files={"file": ("ok.png", b"png", "image/png")},
    )
    assert res_trav.status_code == 400


def test_promote_draft_photos_and_corrida_schema_per_run_geologo(tmp_path, monkeypatch):
    test_dir = tmp_path / "lgg_cajas"
    monkeypatch.setattr(lgg_photos, "LGG_CAJAS_DIR", test_dir)
    client = TestClient(app)

    res_up = client.post(
        "/api/lgg-photos/CHGT25-010/draft_abc123",
        files={"file": ("caja.webp", b"webpdata", "image/webp")},
        data={"caption": "Borrador caja 2"},
    )
    assert res_up.status_code == 200
    assert (test_dir / "CHGT25-010" / "draft_abc123.webp").is_file()

    promoted = lgg_photos.promote_draft_photos("CHGT25-010", {"draft_abc123": 9876})
    assert promoted == 1
    assert not (test_dir / "CHGT25-010" / "draft_abc123.webp").exists()
    assert (test_dir / "CHGT25-010" / "id_9876.webp").is_file()

    photos = client.get("/api/lgg-photos/CHGT25-010").json()["photos"]
    assert "id_9876" in photos
    assert photos["id_9876"]["caption"] == "Borrador caja 2"

    # CorridaSchema conserva geólogo independiente por corrida y photo_key
    c1 = CorridaSchema(corrida=1, de=0.0, a=1.5, geologo="JPEREZ", photo_key="draft_abc123")
    c2 = CorridaSchema(corrida=2, de=1.5, a=3.0, geologo="MLOPEZ", photo_key="id_9876")
    assert c1.geologo == "JPEREZ"
    assert c2.geologo == "MLOPEZ"
    assert c1.photo_key == "draft_abc123"


def test_geotecnicos_catalog_list_create_and_validation():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    ).execution_options(schema_translate_map={"dbo": None, "cat": None, "plt": None})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    models.Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        db.add_all([
            models.Geotecnico(NombreCompleto="jch", Estado="Activo", FechaRegistro=datetime.now()),
            models.Geotecnico(NombreCompleto="RD/RB", Estado="Activo", FechaRegistro=datetime.now()),
            models.Geotecnico(NombreCompleto="1234", Estado="Activo", FechaRegistro=datetime.now()),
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
            res_get = client.get("/api/catalogs/geotecnicos")
            assert res_get.status_code == 200
            assert res_get.json()["geotecnicos"] == ["JCH", "RD/RB"]

            res_post = client.post("/api/catalogs/geotecnicos", json={"nombre": "  mlopez  "})
            assert res_post.status_code == 200
            assert res_post.json()["geologo"] == "MLOPEZ"
            assert res_post.json()["geotecnicos"] == ["JCH", "MLOPEZ", "RD/RB"]

            # Duplicado insensible a mayúsculas no crea fila extra
            res_dup = client.post("/api/catalogs/geotecnicos", json={"nombre": "JCH"})
            assert res_dup.status_code == 200
            assert res_dup.json()["geotecnicos"] == ["JCH", "MLOPEZ", "RD/RB"]

            # Rechaza códigos numéricos puros o -1
            assert client.post("/api/catalogs/geotecnicos", json={"nombre": "9999"}).status_code == 400
            assert client.post("/api/catalogs/geotecnicos", json={"nombre": "-1"}).status_code == 400
    finally:
        app.dependency_overrides.pop(get_db, None)


def test_rename_and_delete_sondaje_photos_remaps_keys_and_captions(tmp_path, monkeypatch):
    test_dir = tmp_path / "lgg_cajas"
    monkeypatch.setattr(lgg_photos, "LGG_CAJAS_DIR", test_dir)
    client = TestClient(app)

    assert client.post(
        "/api/lgg-photos/OLD25-001/id_101",
        files={"file": ("c1.jpg", b"jpgbytes", "image/jpeg")},
        data={"caption": "Caja 1 antigua"},
    ).status_code == 200
    assert client.post(
        "/api/lgg-photos/OLD25-001/draft_abc",
        files={"file": ("c2.png", b"pngbytes", "image/png")},
        data={"caption": "Caja 2 borrador"},
    ).status_code == 200

    moved = lgg_photos.rename_sondaje_photos(
        "OLD25-001",
        "NEW25-001",
        {"id_101": 5001, "draft_abc": 5002},
    )
    assert moved == 2
    assert not (test_dir / "OLD25-001").exists()
    assert (test_dir / "NEW25-001" / "id_5001.jpg").is_file()
    assert (test_dir / "NEW25-001" / "id_5002.png").is_file()

    listed = client.get("/api/lgg-photos/NEW25-001").json()["photos"]
    assert listed["id_5001"]["caption"] == "Caja 1 antigua"
    assert listed["id_5002"]["caption"] == "Caja 2 borrador"

    lgg_photos.delete_sondaje_photos("NEW25-001")
    assert not (test_dir / "NEW25-001").exists()
