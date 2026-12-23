"""Router para fotografías de cajas por corrida LGG (máximo 1 foto por corrida)."""
from __future__ import annotations

import json
import re
import shutil
import time
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

UPLOADS_ROOT = Path(__file__).resolve().parents[2] / "uploads"
LGG_CAJAS_DIR = UPLOADS_ROOT / "lgg_cajas"
ALLOWED_IMAGE_EXTS = ("jpg", "jpeg", "png", "webp", "bmp", "gif")
MAX_PHOTO_BYTES = 5 * 1024 * 1024

_SAFE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9._-]+$")

router = APIRouter(prefix="/api/lgg-photos", tags=["LGG Photos"])


def _safe_segment(raw: str, label: str, upper: bool = False) -> str:
    seg = str(raw or "").strip()
    if (
        not seg
        or ".." in seg
        or "/" in seg
        or "\\" in seg
        or not _SAFE_SEGMENT_RE.fullmatch(seg)
    ):
        raise HTTPException(
            status_code=400,
            detail=f"{label} inválido para almacenamiento de fotografías.",
        )
    return seg.upper() if upper else seg


def _sondaje_dir(sondaje: str) -> tuple[str, Path]:
    safe_sondaje = _safe_segment(sondaje, "Código de sondaje", upper=True)
    return safe_sondaje, LGG_CAJAS_DIR / safe_sondaje


def _read_metadata(dir_path: Path) -> Dict[str, Any]:
    meta_path = dir_path / "metadata.json"
    if not meta_path.exists():
        return {"captions": {}}
    try:
        data = json.loads(meta_path.read_text(encoding="utf-8"))
        captions = data.get("captions")
        if not isinstance(captions, dict):
            captions = {}
        return {"captions": {str(k): str(v or "") for k, v in captions.items()}}
    except Exception:
        return {"captions": {}}


def _write_metadata(dir_path: Path, metadata: Dict[str, Any]) -> None:
    dir_path.mkdir(parents=True, exist_ok=True)
    meta_path = dir_path / "metadata.json"
    meta_path.write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def _find_run_photo_file(dir_path: Path, run_key: str) -> Optional[Path]:
    if not dir_path.exists():
        return None
    for ext in ALLOWED_IMAGE_EXTS:
        candidate = dir_path / f"{run_key}.{ext}"
        if candidate.is_file():
            return candidate
    return None


@router.get("/{sondaje}")
def list_lgg_run_photos(sondaje: str) -> Dict[str, Dict[str, Dict[str, str]]]:
    """Lista las fotos de cajas registradas por clave de corrida para un sondaje."""
    safe_sondaje, dir_path = _sondaje_dir(sondaje)
    if not dir_path.exists():
        return {"photos": {}}

    metadata = _read_metadata(dir_path)
    captions = metadata.get("captions", {})
    photos: Dict[str, Dict[str, str]] = {}
    ts = int(time.time())

    for entry in sorted(dir_path.iterdir()):
        if not entry.is_file() or entry.name == "metadata.json":
            continue
        ext = entry.suffix.lstrip(".").lower()
        if ext not in ALLOWED_IMAGE_EXTS:
            continue
        run_key = entry.stem
        photos[run_key] = {
            "url": f"/api/uploads/lgg_cajas/{safe_sondaje}/{entry.name}?t={ts}",
            "caption": str(captions.get(run_key, "") or ""),
        }

    return {"photos": photos}


@router.post("/{sondaje}/{run_key}")
async def upload_lgg_run_photo(
    sondaje: str,
    run_key: str,
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
) -> Dict[str, Any]:
    """Sube o reemplaza la foto única de caja de una corrida (máx. 5 MB)."""
    import os
    from fastapi.concurrency import run_in_threadpool

    safe_sondaje, dir_path = _sondaje_dir(sondaje)
    safe_key = _safe_segment(run_key, "Clave de corrida")

    filename = str(file.filename or "")
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_IMAGE_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Formato no soportado. Permitidos: {', '.join(ALLOWED_IMAGE_EXTS)}.",
        )

    chunks = []
    total_read = 0
    while True:
        chunk = await file.read(256 * 1024)
        if not chunk:
            break
        total_read += len(chunk)
        if total_read > MAX_PHOTO_BYTES:
            raise HTTPException(
                status_code=400,
                detail="La fotografía supera el límite de 5 MB.",
            )
        chunks.append(chunk)
    contents = b"".join(chunks)

    target_name = f"{safe_key}.{ext}"

    def _persist_photo() -> str:
        dir_path.mkdir(parents=True, exist_ok=True)
        for old_ext in ALLOWED_IMAGE_EXTS:
            old_file = dir_path / f"{safe_key}.{old_ext}"
            if old_file.is_file():
                old_file.unlink()
        target_path = dir_path / target_name
        tmp_path = dir_path / f"{target_name}.tmp"
        tmp_path.write_bytes(contents)
        os.replace(tmp_path, target_path)

        metadata = _read_metadata(dir_path)
        captions = metadata.setdefault("captions", {})
        if caption is not None:
            saved_cap = str(caption).strip()
        else:
            saved_cap = str(captions.get(safe_key, "") or "")
        captions[safe_key] = saved_cap
        _write_metadata(dir_path, metadata)
        return saved_cap

    saved_caption = await run_in_threadpool(_persist_photo)

    return {
        "status": "success",
        "run_key": safe_key,
        "url": f"/api/uploads/lgg_cajas/{safe_sondaje}/{target_name}?t={int(time.time())}",
        "caption": saved_caption,
    }


@router.post("/{sondaje}/{run_key}/caption")
def update_lgg_run_photo_caption(
    sondaje: str,
    run_key: str,
    payload: Dict[str, Any],
) -> Dict[str, Any]:
    """Actualiza el pie de foto / comentario de una foto de corrida."""
    _, dir_path = _sondaje_dir(sondaje)
    safe_key = _safe_segment(run_key, "Clave de corrida")
    caption = str(payload.get("caption", "") or "").strip()

    metadata = _read_metadata(dir_path)
    metadata.setdefault("captions", {})[safe_key] = caption
    _write_metadata(dir_path, metadata)
    return {"status": "success", "run_key": safe_key, "caption": caption}


@router.delete("/{sondaje}/{run_key}")
def delete_lgg_run_photo(sondaje: str, run_key: str) -> Dict[str, Any]:
    """Elimina la fotografía asociada a una corrida."""
    _, dir_path = _sondaje_dir(sondaje)
    safe_key = _safe_segment(run_key, "Clave de corrida")

    if dir_path.exists():
        for ext in ALLOWED_IMAGE_EXTS:
            candidate = dir_path / f"{safe_key}.{ext}"
            if candidate.is_file():
                candidate.unlink()
        metadata = _read_metadata(dir_path)
        captions = metadata.get("captions", {})
        if safe_key in captions:
            captions.pop(safe_key, None)
            _write_metadata(dir_path, metadata)

    return {"status": "success", "run_key": safe_key}


def promote_draft_photos(sondaje_code: str, draft_to_id: Dict[str, int]) -> int:
    """Promueve fotos guardadas con clave temporal `draft_*` a `id_<LogueoGeneralID>` tras persistir."""
    if not draft_to_id:
        return 0
    try:
        _, dir_path = _sondaje_dir(sondaje_code)
    except HTTPException:
        return 0

    if not dir_path.exists():
        return 0

    metadata = _read_metadata(dir_path)
    captions = metadata.setdefault("captions", {})
    promoted = 0

    for raw_draft, run_id in draft_to_id.items():
        if run_id is None:
            continue
        try:
            safe_draft = _safe_segment(raw_draft, "Clave borrador")
        except HTTPException:
            continue
        target_key = f"id_{int(run_id)}"
        draft_file = _find_run_photo_file(dir_path, safe_draft)
        if draft_file is not None:
            for ext in ALLOWED_IMAGE_EXTS:
                existing_target = dir_path / f"{target_key}.{ext}"
                if existing_target.is_file():
                    existing_target.unlink()
            draft_file.rename(dir_path / f"{target_key}{draft_file.suffix.lower()}")
            promoted += 1
        if safe_draft in captions:
            captions[target_key] = captions.pop(safe_draft, "")

    if promoted > 0:
        _write_metadata(dir_path, metadata)
    return promoted


def rename_sondaje_photos(
    old_sondaje: str,
    new_sondaje: str,
    key_remap: Optional[Dict[str, int]] = None,
) -> int:
    """Mueve la carpeta de fotografías tras renombrar un sondaje y remapea claves antiguas/borrador a los nuevos IDs."""
    try:
        old_safe, old_dir = _sondaje_dir(old_sondaje)
        new_safe, new_dir = _sondaje_dir(new_sondaje)
    except HTTPException:
        return 0

    if old_safe == new_safe or not old_dir.exists():
        return 0

    new_dir.mkdir(parents=True, exist_ok=True)
    old_meta = _read_metadata(old_dir)
    old_captions = old_meta.get("captions", {})
    new_meta = _read_metadata(new_dir)
    new_captions = new_meta.setdefault("captions", {})

    moved = 0
    handled_stems: set[str] = set()

    for entry in sorted(old_dir.iterdir()):
        if not entry.is_file() or entry.name == "metadata.json":
            continue
        ext = entry.suffix.lstrip(".").lower()
        if ext not in ALLOWED_IMAGE_EXTS:
            continue
        stem = entry.stem
        handled_stems.add(stem)
        mapped_id = key_remap.get(stem) if key_remap else None
        target_key = f"id_{int(mapped_id)}" if mapped_id is not None else stem

        for candidate_ext in ALLOWED_IMAGE_EXTS:
            existing_target = new_dir / f"{target_key}.{candidate_ext}"
            if existing_target.is_file():
                existing_target.unlink()

        shutil.move(str(entry), str(new_dir / f"{target_key}.{ext}"))
        if stem in old_captions:
            new_captions[target_key] = old_captions[stem]
        moved += 1

    for stem, cap_val in old_captions.items():
        if stem in handled_stems:
            continue
        mapped_id = key_remap.get(stem) if key_remap else None
        target_key = f"id_{int(mapped_id)}" if mapped_id is not None else stem
        new_captions.setdefault(target_key, cap_val)

    if moved > 0 or new_captions:
        _write_metadata(new_dir, new_meta)

    shutil.rmtree(old_dir, ignore_errors=True)
    return moved


def delete_sondaje_photos(sondaje_code: str) -> None:
    """Elimina la carpeta de fotografías de un sondaje borrado definitivamente."""
    try:
        _, dir_path = _sondaje_dir(sondaje_code)
    except HTTPException:
        return
    if dir_path.exists():
        shutil.rmtree(dir_path, ignore_errors=True)
