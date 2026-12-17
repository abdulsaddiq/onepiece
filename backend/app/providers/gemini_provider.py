import base64
import re

try:
    from google import genai
    from google.genai import errors as genai_errors
    from google.genai import types
except ImportError:  # pragma: no cover - handled gracefully when SDK is absent
    genai = None
    genai_errors = None
    types = None

from .base import BaseAIProvider


def _detect_image_mime(raw_bytes: bytes) -> str:
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        return "image/webp"
    return "image/jpeg"


def _extract_response_text(response) -> str:
    text = getattr(response, "text", None)
    if isinstance(text, str) and text.strip():
        return text

    candidates = getattr(response, "candidates", None) or []
    parts_text: list[str] = []
    for candidate in candidates:
        content = getattr(candidate, "content", None)
        parts = getattr(content, "parts", None) or []
        for part in parts:
            part_text = getattr(part, "text", None)
            if isinstance(part_text, str) and part_text:
                parts_text.append(part_text)
    return "".join(parts_text)


class GeminiProvider(BaseAIProvider):
    def __init__(self, api_key: str, model: str = "gemini-2.5-flash", timeout_sec: float = 120.0):
        self.api_key = (api_key or "").strip()
        self.model = (model or "gemini-2.5-flash").strip() or "gemini-2.5-flash"
        self.timeout_sec = timeout_sec

    def _build_contents(self, messages: list[dict]) -> list:
        contents = []
        for msg in messages:
            raw_role = (msg.get("role") or "user").strip().lower()
            role = "model" if raw_role in {"assistant", "model"} else "user"
            parts = []

            text = msg.get("content")
            if isinstance(text, str) and text:
                parts.append(types.Part.from_text(text=text))

            for img_b64 in msg.get("images") or []:
                if not isinstance(img_b64, str) or not img_b64:
                    continue
                try:
                    raw_bytes = base64.b64decode(img_b64)
                except ValueError:
                    continue
                parts.append(types.Part.from_bytes(data=raw_bytes, mime_type=_detect_image_mime(raw_bytes)))

            if not parts:
                parts.append(types.Part.from_text(text=""))

            contents.append(types.Content(role=role, parts=parts))
        return contents

    def generate(self, messages: list[dict], system_prompt: str, model: str | None = None) -> str:
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured. Set GEMINI_API_KEY in backend/.env.")
        if genai is None or types is None:
            raise RuntimeError("google-genai package is not installed. Run 'pip install google-genai'.")

        target_model = (model or self.model).strip() or "gemini-2.5-flash"
        contents = self._build_contents(messages)
        config = types.GenerateContentConfig(system_instruction=system_prompt) if system_prompt else None

        try:
            http_options = types.HttpOptions(timeout=int(self.timeout_sec * 1000))
            client = genai.Client(api_key=self.api_key, http_options=http_options)
            response = client.models.generate_content(
                model=target_model,
                contents=contents,
                config=config,
            )
        except TimeoutError as exc:
            raise RuntimeError(f"Gemini timed out waiting for model '{target_model}'.") from exc
        except Exception as exc:
            if genai_errors is not None and isinstance(exc, genai_errors.APIError):
                status = getattr(exc, "code", None)
                status_text = f"HTTP {status}" if status else "API error"
                raise RuntimeError(f"Gemini returned {status_text} for model '{target_model}'.") from exc
            exc_name = exc.__class__.__name__.lower()
            if "timeout" in exc_name:
                raise RuntimeError(f"Gemini timed out waiting for model '{target_model}'.") from exc
            if "connect" in exc_name or isinstance(exc, OSError):
                raise RuntimeError("Could not connect to Gemini API.") from exc
            raise RuntimeError(f"Gemini request failed for model '{target_model}'.") from exc

        content = _extract_response_text(response)
        if not isinstance(content, str):
            raise RuntimeError("Gemini returned an invalid response format.")

        cleaned = re.sub(r"<think>.*?</think>", "", content, flags=re.DOTALL).strip()
        if not cleaned:
            raise RuntimeError(f"Gemini model '{target_model}' returned an empty response.")
        return cleaned
