from .base import BaseAIProvider


class MockAIProvider(BaseAIProvider):
    def generate(self, messages: list[dict], system_prompt: str) -> str:
        prompt = messages[-1]["content"] if messages else ""
        return (
            f"I’m on it. Based on your request — “{prompt[:160]}” — here’s a focused starting point:\n\n"
            "1. Define the desired outcome and constraints.\n"
            "2. Separate facts from assumptions.\n"
            "3. Compare the simplest approaches first.\n"
            "4. Implement incrementally and verify each step.\n\n"
            "This is a demo response. Connect an Ollama model in `.env` for generated answers."
        )
