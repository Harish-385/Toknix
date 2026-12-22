from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.core.token_engine import analyze_prompt, count_tokens

router = APIRouter(prefix="/tokens", tags=["tokens"])


class TokenCountRequest(BaseModel):
    text: str = Field(..., description="Text, prompt, or code to tokenize")
    model: str | None = Field(default=None, description="Optional model ID for encoding selection")
    encoding: str | None = Field(default=None, description="Explicit tiktoken encoding override")


class PromptAnalyzeRequest(BaseModel):
    prompt: str = Field(..., description="Prompt text to analyze by section")
    model: str | None = Field(default=None, description="Optional model ID")
    encoding: str | None = Field(default=None, description="Optional encoding override")


@router.post("/count")
def count_tokens_endpoint(payload: TokenCountRequest) -> dict:
    return count_tokens(
        payload.text,
        model=payload.model,
        encoding_override=payload.encoding,
    )


@router.post("/analyze")
def analyze_prompt_endpoint(payload: PromptAnalyzeRequest) -> dict:
    return analyze_prompt(
        payload.prompt,
        model=payload.model,
        encoding_override=payload.encoding,
    )
