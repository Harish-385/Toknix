from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any


REGISTRY_VERSION = "2026-12-14"


@dataclass(frozen=True)
class ModelPricing:
    id: str
    provider: str
    name: str
    family: str
    context_window: int
    input_per_1m: float
    output_per_1m: float
    cached_input_per_1m: float | None
    capabilities: tuple[str, ...]
    billing_rules: str
    source_url: str
    verified_at: str
    category: str = "General"
    tokenizer: str = "cl100k_base"

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["capabilities"] = list(self.capabilities)
        return data


PRICING_REGISTRY: dict[str, ModelPricing] = {
    "gpt-4o": ModelPricing(
        id="gpt-4o",
        provider="OpenAI",
        name="GPT-4o",
        family="GPT",
        context_window=128_000,
        input_per_1m=2.50,
        output_per_1m=10.00,
        cached_input_per_1m=1.25,
        capabilities=("text", "vision", "tools", "json"),
        billing_rules="Billed per 1M input/output tokens; 50% discount on cached input.",
        source_url="https://openai.com/api/pricing/",
        verified_at="2026-12-01",
    ),
    "gpt-4o-mini": ModelPricing(
        id="gpt-4o-mini",
        provider="OpenAI",
        name="GPT-4o mini",
        family="GPT",
        context_window=128_000,
        input_per_1m=0.15,
        output_per_1m=0.60,
        cached_input_per_1m=0.075,
        capabilities=("text", "vision", "tools", "json"),
        billing_rules="Billed per 1M input/output tokens; 50% discount on cached input.",
        source_url="https://openai.com/api/pricing/",
        verified_at="2026-12-01",
    ),
    "o3-mini": ModelPricing(
        id="o3-mini",
        provider="OpenAI",
        name="o3-mini",
        family="GPT",
        context_window=200_000,
        input_per_1m=1.10,
        output_per_1m=4.40,
        cached_input_per_1m=0.55,
        capabilities=("reasoning", "tools", "json"),
        billing_rules="Reasoning tokens are billed as output tokens.",
        source_url="https://openai.com/api/pricing/",
        verified_at="2026-12-01",
    ),
    "claude-3-7-sonnet": ModelPricing(
        id="claude-3-7-sonnet",
        provider="Anthropic",
        name="Claude 3.7 Sonnet",
        family="Claude",
        context_window=200_000,
        input_per_1m=3.00,
        output_per_1m=15.00,
        cached_input_per_1m=0.30,
        capabilities=("text", "vision", "tools", "reasoning"),
        billing_rules="Billed per 1M tokens; prompt caching reads at 10% of base input.",
        source_url="https://www.anthropic.com/pricing",
        verified_at="2026-12-01",
    ),
    "claude-3-5-haiku": ModelPricing(
        id="claude-3-5-haiku",
        provider="Anthropic",
        name="Claude 3.5 Haiku",
        family="Claude",
        context_window=200_000,
        input_per_1m=0.80,
        output_per_1m=4.00,
        cached_input_per_1m=0.08,
        capabilities=("text", "tools", "fast"),
        billing_rules="Billed per 1M tokens; prompt caching reads at 10% of base input.",
        source_url="https://www.anthropic.com/pricing",
        verified_at="2026-12-01",
    ),
    "gemini-2.5-pro": ModelPricing(
        id="gemini-2.5-pro",
        provider="Google",
        name="Gemini 2.5 Pro",
        family="Gemini",
        context_window=1_000_000,
        input_per_1m=1.25,
        output_per_1m=10.00,
        cached_input_per_1m=0.31,
        capabilities=("text", "vision", "audio", "reasoning", "tools"),
        billing_rules="Standard tier up to 200k context; 2x rate above 200k tokens.",
        source_url="https://ai.google.dev/pricing",
        verified_at="2026-12-01",
    ),
    "gemini-2.5-flash": ModelPricing(
        id="gemini-2.5-flash",
        provider="Google",
        name="Gemini 2.5 Flash",
        family="Gemini",
        context_window=1_000_000,
        input_per_1m=0.15,
        output_per_1m=0.60,
        cached_input_per_1m=0.0375,
        capabilities=("text", "vision", "fast", "tools"),
        billing_rules="Billed per 1M input/output tokens.",
        source_url="https://ai.google.dev/pricing",
        verified_at="2026-12-01",
    ),
    "llama-3.3-70b-versatile": ModelPricing(
        id="llama-3.3-70b-versatile",
        provider="Groq",
        name="Llama 3.3 70B",
        family="Hosted open-weight models",
        context_window=128_000,
        input_per_1m=0.59,
        output_per_1m=0.79,
        cached_input_per_1m=None,
        capabilities=("text", "tools", "fast"),
        billing_rules="Flat rate per 1M input/output tokens on Groq LPU.",
        source_url="https://groq.com/pricing/",
        verified_at="2026-12-01",
    ),
    "llama-3.1-8b-instant": ModelPricing(
        id="llama-3.1-8b-instant",
        provider="Groq",
        name="Llama 3.1 8B Instant",
        family="Hosted open-weight models",
        context_window=128_000,
        input_per_1m=0.05,
        output_per_1m=0.08,
        cached_input_per_1m=None,
        capabilities=("text", "fast"),
        billing_rules="Flat rate per 1M input/output tokens on Groq LPU.",
        source_url="https://groq.com/pricing/",
        verified_at="2026-12-01",
    ),
    "deepseek-chat": ModelPricing(
        id="deepseek-chat",
        provider="DeepSeek",
        name="DeepSeek V3",
        family="DeepSeek",
        context_window=64_000,
        input_per_1m=0.27,
        output_per_1m=1.10,
        cached_input_per_1m=0.07,
        capabilities=("text", "tools", "json"),
        billing_rules="Billed per 1M tokens; cache hit discount on repeated prefixes.",
        source_url="https://api-docs.deepseek.com/quick_start/pricing",
        verified_at="2026-12-01",
    ),
    "deepseek-reasoner": ModelPricing(
        id="deepseek-reasoner",
        provider="DeepSeek",
        name="DeepSeek R1",
        family="DeepSeek",
        context_window=64_000,
        input_per_1m=0.55,
        output_per_1m=2.19,
        cached_input_per_1m=0.14,
        capabilities=("reasoning", "text"),
        billing_rules="Chain-of-thought reasoning tokens are billed at the output rate.",
        source_url="https://api-docs.deepseek.com/quick_start/pricing",
        verified_at="2026-12-01",
    ),
    "mistral-large-latest": ModelPricing(
        id="mistral-large-latest",
        provider="Mistral AI",
        name="Mistral Large",
        family="Mistral",
        context_window=128_000,
        input_per_1m=2.00,
        output_per_1m=6.00,
        cached_input_per_1m=None,
        capabilities=("text", "tools", "json"),
        billing_rules="Billed per 1M input/output tokens.",
        source_url="https://mistral.ai/technology/#pricing",
        verified_at="2026-12-01",
    ),
    "mistral-small-latest": ModelPricing(
        id="mistral-small-latest",
        provider="Mistral AI",
        name="Mistral Small",
        family="Mistral",
        context_window=32_000,
        input_per_1m=0.20,
        output_per_1m=0.60,
        cached_input_per_1m=None,
        capabilities=("text", "fast", "json"),
        billing_rules="Billed per 1M input/output tokens.",
        source_url="https://mistral.ai/technology/#pricing",
        verified_at="2026-12-01",
    ),
    "grok-3": ModelPricing(
        id="grok-3",
        provider="xAI",
        name="Grok 3",
        family="Grok",
        context_window=131_072,
        input_per_1m=3.00,
        output_per_1m=15.00,
        cached_input_per_1m=0.75,
        capabilities=("text", "reasoning", "tools"),
        billing_rules="Billed per 1M input/output tokens; cached input billed at 25%.",
        source_url="https://docs.x.ai/docs/models",
        verified_at="2026-12-01",
    ),
    "grok-3-mini": ModelPricing(
        id="grok-3-mini",
        provider="xAI",
        name="Grok 3 Mini",
        family="Grok",
        context_window=131_072,
        input_per_1m=0.30,
        output_per_1m=0.50,
        cached_input_per_1m=None,
        capabilities=("text", "reasoning", "fast"),
        billing_rules="Billed per 1M input/output tokens.",
        source_url="https://docs.x.ai/docs/models",
        verified_at="2026-12-01",
    ),
    "openrouter/auto": ModelPricing(
        id="openrouter/auto",
        provider="OpenRouter",
        name="OpenRouter Auto Router",
        family="Multiple providers",
        context_window=200_000,
        input_per_1m=1.50,
        output_per_1m=5.00,
        cached_input_per_1m=None,
        capabilities=("text", "routing", "tools"),
        billing_rules="Dynamic routing across upstream providers; billed at selected model rate plus platform fee.",
        source_url="https://openrouter.ai/docs/features/model-routing",
        verified_at="2026-12-01",
    ),
    "openrouter/llama-3.3-70b": ModelPricing(
        id="openrouter/llama-3.3-70b",
        provider="OpenRouter",
        name="Llama 3.3 70B (OpenRouter)",
        family="Multiple providers",
        context_window=128_000,
        input_per_1m=0.38,
        output_per_1m=0.40,
        cached_input_per_1m=None,
        capabilities=("text", "tools"),
        billing_rules="Pass-through rate from lowest-cost healthy upstream provider.",
        source_url="https://openrouter.ai/models",
        verified_at="2026-12-01",
    ),
    "ollama/llama3.2": ModelPricing(
        id="ollama/llama3.2",
        provider="Ollama",
        name="Llama 3.2 (Local)",
        family="Local models",
        context_window=128_000,
        input_per_1m=0.00,
        output_per_1m=0.00,
        cached_input_per_1m=None,
        capabilities=("text", "local", "private"),
        billing_rules="Local execution — $0.00 API fee; actual cost depends on local GPU/CPU electricity & hardware.",
        source_url="https://ollama.com/library/llama3.2",
        verified_at="2026-12-01",
    ),
    "ollama/qwen2.5-coder": ModelPricing(
        id="ollama/qwen2.5-coder",
        provider="Ollama",
        name="Qwen 2.5 Coder (Local)",
        family="Local models",
        context_window=32_768,
        input_per_1m=0.00,
        output_per_1m=0.00,
        cached_input_per_1m=None,
        capabilities=("code", "local", "private"),
        billing_rules="Local execution — $0.00 API fee; zero external token billing.",
        source_url="https://ollama.com/library/qwen2.5-coder",
        verified_at="2026-12-01",
    ),
    "hf/llama-3.3-70b-instruct": ModelPricing(
        id="hf/llama-3.3-70b-instruct",
        provider="Hugging Face",
        name="Llama 3.3 70B Instruct",
        family="Open-weight models",
        context_window=128_000,
        input_per_1m=0.72,
        output_per_1m=0.72,
        cached_input_per_1m=None,
        capabilities=("text", "open-weight"),
        billing_rules="Billed per 1M tokens via Hugging Face Inference Providers; dedicated endpoints billed hourly.",
        source_url="https://huggingface.co/pricing",
        verified_at="2026-12-01",
    ),
    "hf/qwen2.5-72b-instruct": ModelPricing(
        id="hf/qwen2.5-72b-instruct",
        provider="Hugging Face",
        name="Qwen 2.5 72B Instruct",
        family="Open-weight models",
        context_window=128_000,
        input_per_1m=0.40,
        output_per_1m=0.40,
        cached_input_per_1m=None,
        capabilities=("text", "code", "open-weight"),
        billing_rules="Billed per 1M tokens via Hugging Face Inference Providers.",
        source_url="https://huggingface.co/pricing",
        verified_at="2026-12-01",
    ),
}


def get_model(model_id: str) -> ModelPricing | None:
    return PRICING_REGISTRY.get(model_id)


def list_models(provider: str | None = None) -> list[dict[str, Any]]:
    models = PRICING_REGISTRY.values()
    if provider:
        models = [m for m in models if m.provider.lower() == provider.lower()]
    return [m.to_dict() for m in models]


def list_providers() -> list[dict[str, Any]]:
    by_provider: dict[str, list[ModelPricing]] = {}
    for model in PRICING_REGISTRY.values():
        by_provider.setdefault(model.provider, []).append(model)
    return [
        {
            "provider": provider,
            "family": items[0].family,
            "model_count": len(items),
            "models": [m.id for m in items],
        }
        for provider, items in by_provider.items()
    ]
