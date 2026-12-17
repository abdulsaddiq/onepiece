from abc import ABC, abstractmethod


class BaseAIProvider(ABC):
    @abstractmethod
    def generate(self, messages: list[dict], system_prompt: str) -> str:
        raise NotImplementedError

