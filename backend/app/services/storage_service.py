from contextlib import contextmanager
from pathlib import Path
import tempfile
from typing import Iterator

try:
    from google.cloud import storage as gcs_storage
    from google.api_core.exceptions import NotFound as GCSNotFound
except ImportError:  # pragma: no cover - optional in local/test environments
    gcs_storage = None
    GCSNotFound = Exception


class BaseStorageBackend:
    def save_bytes(self, relative_key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
        raise NotImplementedError

    def read_bytes(self, storage_path: str) -> bytes:
        raise NotImplementedError

    def delete(self, storage_path: str | None) -> None:
        raise NotImplementedError

    def exists(self, storage_path: str) -> bool:
        raise NotImplementedError

    @contextmanager
    def open_local_path(self, storage_path: str, suffix: str = "") -> Iterator[Path]:
        raise NotImplementedError


class LocalStorageBackend(BaseStorageBackend):
    def __init__(self, root_dir: str):
        self.root_dir = Path(root_dir).resolve()

    def _resolve_key(self, relative_key: str) -> Path:
        self.root_dir.mkdir(parents=True, exist_ok=True)
        clean_key = relative_key.lstrip("/").replace("\\", "/")
        target = (self.root_dir / clean_key).resolve()
        if not target.is_relative_to(self.root_dir):
            raise ValueError("Invalid storage path.")
        return target

    def _resolve_existing(self, storage_path: str) -> Path:
        target = Path(storage_path).resolve()
        if not target.is_relative_to(self.root_dir):
            raise ValueError("Storage path is outside configured upload root.")
        return target

    def save_bytes(self, relative_key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
        target = self._resolve_key(relative_key)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return str(target)

    def read_bytes(self, storage_path: str) -> bytes:
        target = self._resolve_existing(storage_path)
        if not target.is_file():
            raise FileNotFoundError("Attachment file is missing from storage.")
        return target.read_bytes()

    def delete(self, storage_path: str | None) -> None:
        if not storage_path:
            return
        try:
            target = self._resolve_existing(storage_path)
            if target.is_file():
                target.unlink()
        except (OSError, ValueError):
            pass

    def exists(self, storage_path: str) -> bool:
        try:
            return self._resolve_existing(storage_path).is_file()
        except (OSError, ValueError):
            return False

    @contextmanager
    def open_local_path(self, storage_path: str, suffix: str = "") -> Iterator[Path]:
        target = self._resolve_existing(storage_path)
        if not target.is_file():
            raise FileNotFoundError("Attachment file is missing from storage.")
        yield target


class GCSStorageBackend(BaseStorageBackend):
    def __init__(self, bucket_name: str, prefix: str = "attachments"):
        self.bucket_name = (bucket_name or "").strip()
        self.prefix = (prefix or "attachments").strip("/ ")
        if not self.bucket_name:
            raise RuntimeError("GCS_BUCKET_NAME must be configured when STORAGE_BACKEND=gcs.")
        if gcs_storage is None:
            raise RuntimeError("google-cloud-storage package is not installed.")
        self._client = None

    def _bucket(self):
        if self._client is None:
            self._client = gcs_storage.Client()
        return self._client.bucket(self.bucket_name)

    def _blob_name(self, relative_key: str) -> str:
        clean_key = relative_key.lstrip("/").replace("\\", "/")
        return f"{self.prefix}/{clean_key}" if self.prefix else clean_key

    def _parse_blob_name(self, storage_path: str) -> str:
        prefix = f"gs://{self.bucket_name}/"
        if storage_path.startswith(prefix):
            return storage_path[len(prefix) :]
        if storage_path.startswith("gs://"):
            raise ValueError("Storage path references a different GCS bucket.")
        return storage_path.lstrip("/")

    def save_bytes(self, relative_key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
        blob_name = self._blob_name(relative_key)
        blob = self._bucket().blob(blob_name)
        blob.upload_from_string(data, content_type=content_type)
        return f"gs://{self.bucket_name}/{blob_name}"

    def read_bytes(self, storage_path: str) -> bytes:
        blob_name = self._parse_blob_name(storage_path)
        blob = self._bucket().blob(blob_name)
        try:
            return blob.download_as_bytes()
        except GCSNotFound as exc:
            raise FileNotFoundError("Attachment file is missing from GCS storage.") from exc

    def delete(self, storage_path: str | None) -> None:
        if not storage_path:
            return
        try:
            blob_name = self._parse_blob_name(storage_path)
            self._bucket().blob(blob_name).delete()
        except Exception:
            pass

    def exists(self, storage_path: str) -> bool:
        try:
            blob_name = self._parse_blob_name(storage_path)
            return bool(self._bucket().blob(blob_name).exists())
        except Exception:
            return False

    @contextmanager
    def open_local_path(self, storage_path: str, suffix: str = "") -> Iterator[Path]:
        data = self.read_bytes(storage_path)
        ext = suffix if suffix.startswith(".") else (f".{suffix}" if suffix else "")
        with tempfile.TemporaryDirectory(prefix="gl_gcs_") as tmp_dir:
            tmp_path = Path(tmp_dir) / f"object{ext}"
            tmp_path.write_bytes(data)
            yield tmp_path


def get_storage_backend() -> BaseStorageBackend:
    from ..core.config import settings

    backend = settings.storage_backend.strip().lower()
    if backend == "gcs":
        return GCSStorageBackend(settings.gcs_bucket_name, settings.gcs_prefix)
    return LocalStorageBackend(settings.upload_dir)


def get_backend_for_path(storage_path: str) -> BaseStorageBackend:
    from ..core.config import settings

    if (storage_path or "").startswith("gs://"):
        if settings.gcs_bucket_name:
            return GCSStorageBackend(settings.gcs_bucket_name, settings.gcs_prefix)
        bucket = storage_path[len("gs://") :].split("/", 1)[0]
        return GCSStorageBackend(bucket, settings.gcs_prefix)
    return LocalStorageBackend(settings.upload_dir)
