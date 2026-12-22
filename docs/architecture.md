# Toknix (TokenMeter) — Phase 1 Architecture

## Overview
Toknix is an LLM FinOps and Cost Intelligence platform split into a FastAPI backend (`backend/`) and a React + TypeScript + Tailwind CSS frontend (`frontend/`).

## Backend Modules
- **Centralized Pricing Registry** (`backend/app/core/pricing_registry.py`): Single versioned source of truth (`REGISTRY_VERSION`) storing per-1M input/output/cached rates, context windows, billing rules, source URLs, and verification dates across 10 AI providers.
- **Provider Tokenizer Adapters** (`backend/app/providers/`): Provider-specific adapter layer (`openai.py`, `anthropic.py`, `gemini.py`, `groq.py`) exposing exact vs estimated encoding metadata.
- **Token & Prompt Engine** (`backend/app/core/token_engine.py`): Exact BPE tokenization via `tiktoken`, token ID/hex-byte inspection, multi-encoding comparison (`cl100k_base`, `o200k_base`, `p50k_base`), section analysis, and rule-based prompt deduplication.
- **Cost & Comparison Engine** (`backend/app/core/cost_engine.py`): `Decimal`-precision request, daily, monthly, and annual cost projections with custom pricing overrides.

## Running Locally
```powershell
.\start.ps1
```
