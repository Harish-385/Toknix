from __future__ import annotations

from app.providers.anthropic import AnthropicTokenizerAdapter
from app.providers.base import BaseTokenizerAdapter
from app.providers.gemini import GeminiTokenizerAdapter
from app.providers.groq import GroqTokenizerAdapter
from app.providers.openai import OpenAITokenizerAdapter

_ADAPTERS: dict[str, BaseTokenizerAdapter] = {
    "openai": OpenAITokenizerAdapter(),
    "anthropic": AnthropicTokenizerAdapter(),
    "google": GeminiTokenizerAdapter(),
    "groq": GroqTokenizerAdapter(),
}


def get_provider_adapter(model_id: str | None = None, provider: str | None = None) -> BaseTokenizerAdapter:
    if provider and provider.lower() in _ADAPTERS:
        return _ADAPTERS[provider.lower()]

    mid = (model_id or "").lower()
    if "claude" in mid:
        return _ADAPTERS["anthropic"]
    if "gemini" in mid:
        return _ADAPTERS["google"]
    if "llama" in mid or "groq" in mid:
        return _ADAPTERS["groq"]
    return _ADAPTERS["openai"]
