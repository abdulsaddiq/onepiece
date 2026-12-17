import re
import httpx
from .base import BaseAIProvider


class OllamaProvider(BaseAIProvider):
    def __init__(self, base_url: str, model: str):
        self.base_url = base_url.rstrip("/")
        self.model = model

    def generate(self, messages: list[dict], system_prompt: str, model: str | None = None) -> str:
        target_model = model or self.model
        effective_system = system_prompt if "/no_think" in system_prompt else f"{system_prompt}\n/no_think"
        payload = {
            "model": target_model,
            "messages": [{"role": "system", "content": effective_system}, *messages],
            "stream": False,
            "think": False,
        }
        try:
            response = httpx.post(f"{self.base_url}/api/chat", json=payload, timeout=120)
            response.raise_for_status()
            data = response.json()
        except httpx.ConnectError as exc:
            raise RuntimeError(f"Could not connect to Ollama at {self.base_url}.") from exc
        except httpx.TimeoutException as exc:
            raise RuntimeError(f"Ollama timed out waiting for model '{target_model}'.") from exc
        except httpx.HTTPStatusError as exc:
            raise RuntimeError(f"Ollama returned HTTP {exc.response.status_code} for model '{target_model}'.") from exc
        except ValueError as exc:
            raise RuntimeError("Ollama returned a malformed JSON response.") from exc
        except httpx.HTTPError as exc:
            raise RuntimeError("Ollama request failed.") from exc

        content = data.get("message", {}).get("content", "")
        if not isinstance(content, str):
            raise RuntimeError("Ollama returned an invalid message format.")

        cleaned = re.sub(r"<think>.*?</think>", "", content, flags=re.DOTALL)
        if "</think>" in cleaned:
            cleaned = cleaned.rsplit("</think>", 1)[-1]
        cleaned = re.sub(r"<think>.*$", "", cleaned, flags=re.DOTALL).strip()
        if not cleaned:
            raise RuntimeError(f"Ollama model '{self.model}' returned an empty response.")
        return cleaned
