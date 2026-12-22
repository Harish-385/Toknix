from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
import tiktoken


@dataclass(frozen=True)
class TokenizationMeta:
    provider: str
    encoding: str
    is_exact: bool
    note: str


class BaseTokenizerAdapter(ABC):
    provider: str

    @abstractmethod
    def get_encoding_name(self, model_id: str | None = None) -> str:
        ...

    @abstractmethod
    def get_meta(self, model_id: str | None = None) -> TokenizationMeta:
        ...

    def get_encoding(self, model_id: str | None = None) -> tiktoken.Encoding:
        name = self.get_encoding_name(model_id)
        try:
            return tiktoken.get_encoding(name)
        except Exception:
            return tiktoken.get_encoding("cl100k_base")
