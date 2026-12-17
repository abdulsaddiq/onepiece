from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.services import storage_service  # noqa: E402
from app.services.storage_service import GCSStorageBackend, LocalStorageBackend  # noqa: E402


class StorageServiceTests(unittest.TestCase):
    def test_local_storage_save_read_delete_and_path_confinement(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            backend = LocalStorageBackend(tmpdir)
            saved_path = backend.save_bytes("document/sample.txt", b"Grand Line Log", "text/plain")
            self.assertTrue(backend.exists(saved_path))
            self.assertEqual(backend.read_bytes(saved_path), b"Grand Line Log")
            with backend.open_local_path(saved_path, suffix=".txt") as local_path:
                self.assertEqual(local_path.read_bytes(), b"Grand Line Log")

            with self.assertRaises(ValueError):
                backend.save_bytes("../../escape.txt", b"bad", "text/plain")

            with self.assertRaises(ValueError):
                backend.read_bytes("/etc/passwd")

            backend.delete(saved_path)
            self.assertFalse(backend.exists(saved_path))

    def test_gcs_storage_save_read_open_local_and_delete(self):
        store: dict[str, bytes] = {}

        class FakeBlob:
            def __init__(self, name: str):
                self.name = name

            def upload_from_string(self, data: bytes, content_type: str = ""):
                store[self.name] = data

            def download_as_bytes(self) -> bytes:
                if self.name not in store:
                    raise KeyError(self.name)
                return store[self.name]

            def exists(self) -> bool:
                return self.name in store

            def delete(self):
                store.pop(self.name, None)

        class FakeBucket:
            def blob(self, name: str):
                return FakeBlob(name)

        class FakeClient:
            def bucket(self, bucket_name: str):
                return FakeBucket()

        fake_gcs = SimpleNamespace(Client=FakeClient)
        with (
            patch.object(storage_service, "gcs_storage", fake_gcs),
            patch.object(storage_service, "GCSNotFound", KeyError),
        ):
            backend = GCSStorageBackend("my-bucket", prefix="attachments")
            uri = backend.save_bytes("image/chart.png", b"png-data", "image/png")
            self.assertEqual(uri, "gs://my-bucket/attachments/image/chart.png")
            self.assertTrue(backend.exists(uri))
            self.assertEqual(backend.read_bytes(uri), b"png-data")

            with backend.open_local_path(uri, suffix=".png") as tmp_path:
                self.assertTrue(tmp_path.is_file())
                self.assertEqual(tmp_path.read_bytes(), b"png-data")
            self.assertFalse(tmp_path.exists())

            backend.delete(uri)
            self.assertFalse(backend.exists(uri))


if __name__ == "__main__":
    unittest.main()
