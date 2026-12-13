"""Pruebas backend para fotografías de cajas LGG y soporte de geólogo/photo_key por corrida."""
from __future__ import annotations

from fastapi.testclient import TestClient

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
