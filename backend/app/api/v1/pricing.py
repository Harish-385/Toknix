from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.core.cost_engine import estimate_cost
from app.core.pricing_registry import REGISTRY_VERSION, list_models, list_providers

router = APIRouter(tags=["pricing"])


class CostEstimateRequest(BaseModel):
    model_id: str = Field(..., description="Model ID from pricing registry")
    input_tokens: int = Field(..., ge=0)
    output_tokens: int = Field(..., ge=0)
    requests_per_day: int = Field(default=1, ge=1)
    cached_input_tokens: int = Field(default=0, ge=0)
    active_days_per_month: int = Field(default=30, ge=1, le=31)
    custom_input_per_1m: float | None = Field(default=None, ge=0)
    custom_output_per_1m: float | None = Field(default=None, ge=0)


@router.get("/pricing")
def get_pricing(provider: str | None = Query(default=None)) -> dict:
    return {
        "version": REGISTRY_VERSION,
        "models": list_models(provider=provider),
    }


@router.get("/models")
def get_models(provider: str | None = Query(default=None)) -> dict:
    return {"models": list_models(provider=provider)}


@router.get("/providers")
def get_providers() -> dict:
    return {"providers": list_providers()}


@router.post("/cost/estimate")
def estimate_cost_endpoint(payload: CostEstimateRequest) -> dict:
    try:
        return estimate_cost(
            model_id=payload.model_id,
            input_tokens=payload.input_tokens,
            output_tokens=payload.output_tokens,
            requests_per_day=payload.requests_per_day,
            cached_input_tokens=payload.cached_input_tokens,
            active_days_per_month=payload.active_days_per_month,
            custom_input_per_1m=payload.custom_input_per_1m,
            custom_output_per_1m=payload.custom_output_per_1m,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
