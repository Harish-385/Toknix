from __future__ import annotations

from app.providers.base import BaseTokenizerAdapter, TokenizationMeta


class OpenAITokenizerAdapter(BaseTokenizerAdapter):
    provider = "OpenAI"

    def get_encoding_name(self, model_id: str | None = None) -> str:
        if model_id and ("gpt-4o" in model_id or "o3" in model_id or "gpt-4.1" in model_id):
            return "o200k_base"
        return "cl100k_base"

    def get_meta(self, model_id: str | None = None) -> TokenizationMeta:
        enc = self.get_encoding_name(model_id)
        return TokenizationMeta(
            provider=self.provider,
            encoding=enc,
            is_exact=True,
            note="Exact local BPE tokenization via tiktoken.",
        )
