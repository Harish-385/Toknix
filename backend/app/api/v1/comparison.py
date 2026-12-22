from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.core.cost_engine import compare_models

router = APIRouter(prefix="/models", tags=["comparison"])


class ModelCompareRequest(BaseModel):
    input_tokens: int = Field(..., ge=0)
    output_tokens: int = Field(..., ge=0)
    model_ids: list[str] | None = Field(default=None, description="Optional subset of model IDs")
    requests_per_day: int = Field(default=1, ge=1)
    active_days_per_month: int = Field(default=30, ge=1, le=31)


@router.post("/compare")
def compare_models_endpoint(payload: ModelCompareRequest) -> dict:
    return {
        "input_tokens": payload.input_tokens,
        "output_tokens": payload.output_tokens,
        "results": compare_models(
            input_tokens=payload.input_tokens,
            output_tokens=payload.output_tokens,
            model_ids=payload.model_ids,
            requests_per_day=payload.requests_per_day,
            active_days_per_month=payload.active_days_per_month,
        ),
    }
