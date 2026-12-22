from __future__ import annotations

from app.providers.base import BaseTokenizerAdapter, TokenizationMeta


class GeminiTokenizerAdapter(BaseTokenizerAdapter):
    provider = "Google"

    def get_encoding_name(self, model_id: str | None = None) -> str:
        return "cl100k_base"

    def get_meta(self, model_id: str | None = None) -> TokenizationMeta:
        return TokenizationMeta(
            provider=self.provider,
            encoding="cl100k_base",
            is_exact=False,
            note="Estimated via cl100k_base; exact Gemini counts require Google countTokens API.",
        )
