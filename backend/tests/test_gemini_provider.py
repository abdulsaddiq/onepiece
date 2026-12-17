import base64
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import patch

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.providers import gemini_provider  # noqa: E402
from app.providers.gemini_provider import GeminiProvider  # noqa: E402


class FakeAPIError(Exception):
    def __init__(self, message: str, code: int | None = None):
        super().__init__(message)
        self.code = code


class FakeTypes:
    class HttpOptions:
        def __init__(self, timeout: int | None = None):
            self.timeout = timeout

    class GenerateContentConfig:
        def __init__(self, system_instruction: str | None = None):
            self.system_instruction = system_instruction

    class Part:
        @staticmethod
        def from_text(text: str):
            return SimpleNamespace(text=text, inline_data=None)

        @staticmethod
        def from_bytes(data: bytes, mime_type: str):
            return SimpleNamespace(text=None, inline_data=SimpleNamespace(data=data, mime_type=mime_type))

    class Content:
        def __init__(self, role: str, parts: list):
            self.role = role
            self.parts = parts


class GeminiProviderTests(unittest.TestCase):
    def test_missing_api_key_raises_runtime_error(self):
        provider = GeminiProvider(api_key="", model="gemini-2.5-flash")
        with self.assertRaises(RuntimeError) as ctx:
            provider.generate([{"role": "user", "content": "Ahoy"}], "System prompt")
        self.assertIn("GEMINI_API_KEY", str(ctx.exception))

    def test_generate_preserves_history_system_instruction_and_images(self):
        captured = {}

        class FakeModels:
            def generate_content(self, *, model, contents, config):
                captured["model"] = model
                captured["contents"] = contents
                captured["config"] = config
                return SimpleNamespace(text="<think>hidden</think>Chart course to Water 7.")

        class FakeClient:
            def __init__(self, api_key=None, http_options=None):
                captured["api_key"] = api_key
                captured["http_options"] = http_options
                self.models = FakeModels()

        fake_genai = SimpleNamespace(Client=FakeClient)
        png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"
        png_b64 = base64.b64encode(png_bytes).decode("ascii")

        with (
            patch.object(gemini_provider, "genai", fake_genai),
            patch.object(gemini_provider, "types", FakeTypes),
            patch.object(gemini_provider, "genai_errors", SimpleNamespace(APIError=FakeAPIError)),
        ):
            provider = GeminiProvider(api_key="secret-test-key", model="gemini-2.5-flash")
            reply = provider.generate(
                messages=[
                    {"role": "user", "content": "Hello"},
                    {"role": "assistant", "content": "Greetings"},
                    {"role": "user", "content": "Inspect this chart", "images": [png_b64]},
                ],
                system_prompt="Subtle tone (Ope Ope no Mi): analytical.",
            )

        self.assertEqual(reply, "Chart course to Water 7.")
        self.assertEqual(captured["model"], "gemini-2.5-flash")
        self.assertEqual(captured["api_key"], "secret-test-key")
        self.assertEqual(captured["config"].system_instruction, "Subtle tone (Ope Ope no Mi): analytical.")
        self.assertEqual([c.role for c in captured["contents"]], ["user", "model", "user"])
        self.assertEqual(captured["contents"][2].parts[0].text, "Inspect this chart")
        self.assertEqual(captured["contents"][2].parts[1].inline_data.mime_type, "image/png")
        self.assertEqual(captured["contents"][2].parts[1].inline_data.data, png_bytes)

    def test_timeout_api_error_and_empty_response_raise_clean_runtime_errors(self):
        class TimeoutModels:
            def generate_content(self, **kwargs):
                raise TimeoutError("timed out")

        class ApiErrModels:
            def generate_content(self, **kwargs):
                raise FakeAPIError("quota exceeded secret-test-key", code=429)

        class EmptyModels:
            def generate_content(self, **kwargs):
                return SimpleNamespace(text="   ", candidates=[])

        def make_fake_genai(models_cls):
            return SimpleNamespace(Client=lambda **kw: SimpleNamespace(models=models_cls()))

        provider = GeminiProvider(api_key="secret-test-key", model="gemini-2.5-flash")

        with (
            patch.object(gemini_provider, "genai", make_fake_genai(TimeoutModels)),
            patch.object(gemini_provider, "types", FakeTypes),
            patch.object(gemini_provider, "genai_errors", SimpleNamespace(APIError=FakeAPIError)),
        ):
            with self.assertRaises(RuntimeError) as ctx:
                provider.generate([{"role": "user", "content": "Hi"}], "System")
            self.assertIn("timed out", str(ctx.exception))

        with (
            patch.object(gemini_provider, "genai", make_fake_genai(ApiErrModels)),
            patch.object(gemini_provider, "types", FakeTypes),
            patch.object(gemini_provider, "genai_errors", SimpleNamespace(APIError=FakeAPIError)),
        ):
            with self.assertRaises(RuntimeError) as ctx:
                provider.generate([{"role": "user", "content": "Hi"}], "System")
            self.assertIn("HTTP 429", str(ctx.exception))
            self.assertNotIn("secret-test-key", str(ctx.exception))

        with (
            patch.object(gemini_provider, "genai", make_fake_genai(EmptyModels)),
            patch.object(gemini_provider, "types", FakeTypes),
            patch.object(gemini_provider, "genai_errors", SimpleNamespace(APIError=FakeAPIError)),
        ):
            with self.assertRaises(RuntimeError) as ctx:
                provider.generate([{"role": "user", "content": "Hi"}], "System")
            self.assertIn("empty response", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
