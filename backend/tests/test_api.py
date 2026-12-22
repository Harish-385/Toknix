from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health() -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_pricing_and_models() -> None:
    res = client.get("/api/v1/pricing")
    assert res.status_code == 200
    data = res.json()
    assert "version" in data
    assert len(data["models"]) >= 18
    for model in data["models"]:
        assert model["source_url"].startswith("https://")
        assert model["verified_at"]
        assert model["billing_rules"]

    providers_res = client.get("/api/v1/providers")
    assert providers_res.status_code == 200
    provider_names = {p["provider"] for p in providers_res.json()["providers"]}
    expected = {
        "OpenAI",
        "Anthropic",
        "Google",
        "Groq",
        "DeepSeek",
        "Mistral AI",
        "xAI",
        "OpenRouter",
        "Ollama",
        "Hugging Face",
    }
    assert expected.issubset(provider_names)


def test_token_count_and_analyze() -> None:
    res = client.post(
        "/api/v1/tokens/count",
        json={"text": "Hello world!", "encoding": "cl100k_base"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["tokens"] == 3
    assert body["vocab_size"] > 0
    assert body["is_exact"] is True
    assert len(body["token_details"]) == 3
    assert len(body["tokenizer_comparison"]) == 3

    claude_res = client.post(
        "/api/v1/tokens/count",
        json={"text": "Hello world!", "model": "claude-3-7-sonnet"},
    )
    assert claude_res.status_code == 200
    assert claude_res.json()["is_exact"] is False

    analyze = client.post(
        "/api/v1/tokens/analyze",
        json={
            "prompt": "# System Role\nHelper\n\n# Context\nRepeated sentence for test coverage. Repeated sentence for test coverage."
        },
    )
    assert analyze.status_code == 200
    a_body = analyze.json()
    assert len(a_body["sections"]) == 2
    assert a_body["optimized_tokens"] <= a_body["total_tokens"]


def test_cost_estimate_and_compare() -> None:
    est = client.post(
        "/api/v1/cost/estimate",
        json={
            "model_id": "gpt-4o-mini",
            "input_tokens": 1000,
            "output_tokens": 500,
            "requests_per_day": 100,
            "cached_input_tokens": 0,
            "active_days_per_month": 22,
        },
    )
    assert est.status_code == 200
    assert est.json()["per_request_usd"] > 0
    assert est.json()["active_days_per_month"] == 22

    custom = client.post(
        "/api/v1/cost/estimate",
        json={
            "model_id": "custom",
            "input_tokens": 10000,
            "output_tokens": 2000,
            "requests_per_day": 100,
            "custom_input_per_1m": 2.0,
            "custom_output_per_1m": 8.0,
        },
    )
    assert custom.status_code == 200
    assert custom.json()["per_request_usd"] == 0.036

    cmp_res = client.post(
        "/api/v1/models/compare",
        json={"input_tokens": 1000, "output_tokens": 500, "requests_per_day": 100},
    )
    assert cmp_res.status_code == 200
    results = cmp_res.json()["results"]
    assert len(results) >= 18
    assert results[0]["per_request_usd"] <= results[-1]["per_request_usd"]
