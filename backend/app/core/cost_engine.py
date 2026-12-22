from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP
from typing import Any

from app.core.pricing_registry import PRICING_REGISTRY, get_model

MILLION = Decimal("1000000")


def _round_dec(val: Decimal, places: str) -> float:
    return float(val.quantize(Decimal(places), rounding=ROUND_HALF_UP))


def estimate_cost(
    model_id: str,
    input_tokens: int,
    output_tokens: int,
    requests_per_day: int = 1,
    cached_input_tokens: int = 0,
    active_days_per_month: int = 30,
    custom_input_per_1m: float | None = None,
    custom_output_per_1m: float | None = None,
) -> dict[str, Any]:
    model = get_model(model_id)
    if model is None and (custom_input_per_1m is None or custom_output_per_1m is None):
        raise ValueError(f"Unknown model_id: {model_id}")

    in_rate = Decimal(
        str(custom_input_per_1m if custom_input_per_1m is not None else model.input_per_1m)
    )
    out_rate = Decimal(
        str(custom_output_per_1m if custom_output_per_1m is not None else model.output_per_1m)
    )

    if model and custom_input_per_1m is None and model.cached_input_per_1m is not None:
        cached_rate = Decimal(str(model.cached_input_per_1m))
    else:
        cached_rate = in_rate

    safe_cached = min(max(0, cached_input_tokens), max(0, input_tokens))
    billable_input = Decimal(max(0, input_tokens - safe_cached))
    cached_dec = Decimal(safe_cached)
    output_dec = Decimal(max(0, output_tokens))

    input_cost = (billable_input / MILLION) * in_rate
    cached_cost = (cached_dec / MILLION) * cached_rate
    output_cost = (output_dec / MILLION) * out_rate

    per_request = input_cost + cached_cost + output_cost
    req_day = Decimal(max(1, requests_per_day))
    active_days = Decimal(min(31, max(1, active_days_per_month)))

    daily = per_request * req_day
    monthly = daily * active_days
    yearly = monthly * Decimal("12")
    monthly_tokens = (max(0, input_tokens) + max(0, output_tokens)) * int(req_day) * int(active_days)

    return {
        "model_id": model.id if model else "custom",
        "provider": model.provider if model else "Custom",
        "model_name": model.name if model else "Custom Pricing",
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "cached_input_tokens": safe_cached,
        "requests_per_day": int(req_day),
        "active_days_per_month": int(active_days),
        "monthly_tokens": monthly_tokens,
        "per_request_usd": _round_dec(per_request, "0.000001"),
        "daily_usd": _round_dec(daily, "0.0001"),
        "monthly_usd": _round_dec(monthly, "0.01"),
        "yearly_usd": _round_dec(yearly, "0.01"),
        "billing_rules": model.billing_rules if model else "Custom per-1M token rates.",
        "source_url": model.source_url if model else "",
        "verified_at": model.verified_at if model else "",
        "cached_supported": bool(model and model.cached_input_per_1m is not None),
        "breakdown": {
            "input_usd": _round_dec(input_cost, "0.000001"),
            "cached_input_usd": _round_dec(cached_cost, "0.000001"),
            "output_usd": _round_dec(output_cost, "0.000001"),
        },
    }


def compare_models(
    input_tokens: int,
    output_tokens: int,
    model_ids: list[str] | None = None,
    requests_per_day: int = 1,
    active_days_per_month: int = 30,
) -> list[dict[str, Any]]:
    targets = model_ids if model_ids else list(PRICING_REGISTRY.keys())
    results: list[dict[str, Any]] = []
    for mid in targets:
        model = get_model(mid)
        if not model:
            continue
        est = estimate_cost(
            mid,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            requests_per_day=requests_per_day,
            active_days_per_month=active_days_per_month,
        )
        est["context_window"] = model.context_window
        est["capabilities"] = list(model.capabilities)
        est["input_per_1m"] = model.input_per_1m
        est["output_per_1m"] = model.output_per_1m
        est["cached_input_per_1m"] = model.cached_input_per_1m
        est["family"] = model.family
        est["tokenizer"] = (
            "o200k_base"
            if ("gpt-4o" in model.id or "o3" in model.id)
            else model.tokenizer
        )
        results.append(est)

    results.sort(key=lambda r: r["per_request_usd"])
    return results
