from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.comparison import router as comparison_router
from app.api.v1.pricing import router as pricing_router
from app.api.v1.tokens import router as tokens_router

app = FastAPI(
    title="TokenMeter API",
    description="Know your AI costs before you spend.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tokens_router, prefix="/api/v1")
app.include_router(pricing_router, prefix="/api/v1")
app.include_router(comparison_router, prefix="/api/v1")


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


if __name__ == "__main__":
    import sys
    from pathlib import Path
    import uvicorn

    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)

