from pathlib import Path
import uuid
from fastapi import HTTPException, UploadFile

from ..core.config import settings
from .storage_service import get_backend_for_path, get_storage_backend

ALLOWED_MEDIA: dict[str, dict] = {
    ".jpg": {"media_type": "image", "mimes": {"image/jpeg", "image/jpg"}},
    ".jpeg": {"media_type": "image", "mimes": {"image/jpeg", "image/jpg"}},
    ".png": {"media_type": "image", "mimes": {"image/png"}},
    ".webp": {"media_type": "image", "mimes": {"image/webp"}},
    ".mp4": {"media_type": "video", "mimes": {"video/mp4"}},
    ".webm": {"media_type": "video", "mimes": {"video/webm", "audio/webm"}},
    ".mov": {"media_type": "video", "mimes": {"video/quicktime"}},
    ".mp3": {"media_type": "audio", "mimes": {"audio/mpeg", "audio/mp3"}},
    ".wav": {"media_type": "audio", "mimes": {"audio/wav", "audio/x-wav", "audio/wave"}},
    ".m4a": {"media_type": "audio", "mimes": {"audio/mp4", "audio/x-m4a", "audio/aac"}},
    ".ogg": {"media_type": "audio", "mimes": {"audio/ogg", "application/ogg"}},
    ".pdf": {"media_type": "document", "mimes": {"application/pdf"}},
    ".txt": {"media_type": "document", "mimes": {"text/plain"}},
    ".docx": {
        "media_type": "document",
        "mimes": {"application/vnd.openxmlformats-officedocument.wordprocessingml.document"},
    },
    ".csv": {"media_type": "document", "mimes": {"text/csv", "application/csv", "text/plain"}},
    ".xlsx": {
        "media_type": "document",
        "mimes": {"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"},
    },
}

CHUNK_SIZE = 64 * 1024


def get_upload_root() -> Path:
    root = Path(settings.upload_dir).resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def get_max_size_for_media(media_type: str) -> int:
    limits = {
        "image": settings.max_image_size_bytes,
        "video": settings.max_video_size_bytes,
        "audio": settings.max_audio_size_bytes,
        "document": settings.max_document_size_bytes,
    }
    return limits.get(media_type, settings.max_document_size_bytes)


def _validate_magic_bytes(ext: str, header: bytes) -> bool:
    if not header:
        return ext in {".txt", ".csv"}
    if ext in {".jpg", ".jpeg"}:
        return header.startswith(b"\xff\xd8\xff")
    if ext == ".png":
        return header.startswith(b"\x89PNG\r\n\x1a\n")
    if ext == ".webp":
        return header[:4] == b"RIFF" and header[8:12] == b"WEBP"
    if ext == ".pdf":
        return header.startswith(b"%PDF-")
    if ext in {".docx", ".xlsx"}:
        return header.startswith(b"PK\x03\x04")
    if ext in {".mp4", ".mov", ".m4a"}:
        return len(header) >= 8 and header[4:8] == b"ftyp"
    if ext == ".webm":
        return header.startswith(b"\x1a\x45\xdf\xa3")
    if ext == ".wav":
        return header[:4] == b"RIFF" and header[8:12] == b"WAVE"
    if ext == ".ogg":
        return header.startswith(b"OggS")
    if ext == ".mp3":
        return header.startswith(b"ID3") or (len(header) >= 2 and header[0] == 0xFF and (header[1] & 0xE0) == 0xE0)
    if ext in {".txt", ".csv"}:
        if b"\x00" in header:
            return False
        try:
            header.decode("utf-8")
            return True
        except UnicodeDecodeError:
            return False
    return True


async def save_upload_file(file: UploadFile) -> dict:
    raw_name = Path(file.filename or "upload").name
    ext = Path(raw_name).suffix.lower()
    if ext not in ALLOWED_MEDIA:
        raise HTTPException(status_code=400, detail=f"Unsupported file extension: '{ext or 'none'}'.")

    spec = ALLOWED_MEDIA[ext]
    media_type = spec["media_type"]
    content_type = (file.content_type or "").split(";")[0].strip().lower()
    if content_type and content_type not in spec["mimes"]:
        raise HTTPException(
            status_code=400,
            detail=f"MIME type '{content_type}' does not match extension '{ext}'.",
        )
    if ext == ".webm" and content_type == "audio/webm":
        media_type = "audio"

    max_size = get_max_size_for_media(media_type)
    stored_filename = f"{uuid.uuid4().hex}{ext}"
    relative_key = f"{media_type}/{stored_filename}"

    total_size = 0
    first_chunk = b""
    chunks: list[bytes] = []
    while True:
        chunk = await file.read(CHUNK_SIZE)
        if not chunk:
            break
        if not first_chunk:
            first_chunk = chunk[:32]
            if not _validate_magic_bytes(ext, first_chunk):
                raise HTTPException(
                    status_code=400,
                    detail=f"File content does not match '{ext}' format.",
                )
        total_size += len(chunk)
        if total_size > max_size:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds maximum allowed size of {max_size // (1024 * 1024)} MB for {media_type}.",
            )
        chunks.append(chunk)

    mime_type = content_type or next(iter(spec["mimes"]))
    try:
        storage_path = get_storage_backend().save_bytes(relative_key, b"".join(chunks), content_type=mime_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to store uploaded file.") from exc

    return {
        "original_filename": raw_name[:255],
        "stored_filename": stored_filename,
        "mime_type": mime_type,
        "file_extension": ext,
        "file_size": total_size,
        "media_type": media_type,
        "storage_path": storage_path,
    }


def safe_delete_file(storage_path: str | None) -> None:
    if not storage_path:
        return
    try:
        get_backend_for_path(storage_path).delete(storage_path)
    except Exception:
        pass
