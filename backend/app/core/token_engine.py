from __future__ import annotations

import re
from typing import Any

import tiktoken

from app.providers import get_provider_adapter

SUPPORTED_ENCODINGS = ("cl100k_base", "o200k_base", "p50k_base")
MAX_TOKEN_DETAILS = 1500


def _resolve_encoding_name(
    model: str | None = None, encoding_override: str | None = None
) -> str:
    if encoding_override and encoding_override in SUPPORTED_ENCODINGS:
        return encoding_override
    return get_provider_adapter(model_id=model).get_encoding_name(model)


def _get_encoding(
    model: str | None = None, encoding_override: str | None = None
) -> tuple[tiktoken.Encoding, str]:
    encoding_name = _resolve_encoding_name(model, encoding_override)
    try:
        return tiktoken.get_encoding(encoding_name), encoding_name
    except Exception:
        return tiktoken.get_encoding("cl100k_base"), "cl100k_base"


def count_tokens(
    text: str,
    model: str | None = None,
    encoding_override: str | None = None,
) -> dict[str, Any]:
    enc, encoding_name = _get_encoding(model, encoding_override)
    adapter_meta = get_provider_adapter(model_id=model).get_meta(model)
    vocab_size = enc.n_vocab

    comparison: list[dict[str, Any]] = []
    for cmp_name in SUPPORTED_ENCODINGS:
        try:
            cmp_enc = tiktoken.get_encoding(cmp_name)
            cmp_ids = cmp_enc.encode(text) if text else []
            cmp_count = len(cmp_ids)
            comparison.append(
                {
                    "encoding": cmp_name,
                    "tokens": cmp_count,
                    "vocab_size": cmp_enc.n_vocab,
                    "chars_per_token": round(len(text) / cmp_count, 2) if cmp_count else 0.0,
                }
            )
        except Exception:
            continue

    if not text:
        return {
            "tokens": 0,
            "characters": 0,
            "words": 0,
            "lines": 0,
            "chars_per_token": 0.0,
            "encoding": encoding_name,
            "vocab_size": vocab_size,
            "is_exact": True if encoding_override else adapter_meta.is_exact,
            "tokenizer_note": adapter_meta.note,
            "token_details": [],
            "truncated_details": False,
            "tokenizer_comparison": comparison,
        }

    token_ids = enc.encode(text)
    tok_count = len(token_ids)
    truncated = tok_count > MAX_TOKEN_DETAILS
    details: list[dict[str, Any]] = []

    for idx, tid in enumerate(token_ids[:MAX_TOKEN_DETAILS]):
        raw_bytes = enc.decode_single_token_bytes(tid)
        details.append(
            {
                "index": idx,
                "id": tid,
                "bytes_hex": " ".join(f"{b:02x}" for b in raw_bytes),
                "bytes_list": list(raw_bytes),
                "text": raw_bytes.decode("utf-8", errors="replace"),
            }
        )

    return {
        "tokens": tok_count,
        "characters": len(text),
        "words": len(text.split()),
        "lines": len(text.splitlines()),
        "chars_per_token": round(len(text) / tok_count, 2) if tok_count else 0.0,
        "encoding": encoding_name,
        "vocab_size": vocab_size,
        "is_exact": True if encoding_override else adapter_meta.is_exact,
        "tokenizer_note": adapter_meta.note,
        "token_details": details,
        "truncated_details": truncated,
        "tokenizer_comparison": comparison,
    }


_KNOWN_SECTIONS = {
    "system": "System Role",
    "system role": "System Role",
    "role": "System Role",
    "context": "Context",
    "background": "Context",
    "instructions": "Instructions",
    "instruction": "Instructions",
    "task": "Instructions",
    "examples": "Examples",
    "example": "Examples",
    "few-shot": "Examples",
    "output": "Output Format",
    "output format": "Output Format",
    "format": "Output Format",
}


def _normalize_section_label(raw_heading: str) -> str:
    cleaned = raw_heading.strip().rstrip(":").lower()
    return _KNOWN_SECTIONS.get(cleaned, raw_heading.strip())


def analyze_prompt(
    prompt: str,
    model: str | None = None,
    encoding_override: str | None = None,
) -> dict[str, Any]:
    """Split an explicitly structured prompt into sections and run rule-based diagnostics."""
    enc, encoding_name = _get_encoding(model, encoding_override)

    if not prompt.strip():
        return {
            "total_tokens": 0,
            "characters": 0,
            "words": 0,
            "chars_per_token": 0.0,
            "encoding": encoding_name,
            "sections": [],
            "recommendations": ["Provide a prompt to analyze token distribution."],
            "opportunities": [],
            "optimized_prompt": "",
            "optimized_tokens": 0,
            "reduction_pct": 0.0,
        }

    # Check if prompt uses explicit Markdown headings
    has_headings = bool(re.search(r"(?m)^#{1,4}\s+\S+", prompt))
    sections: list[dict[str, Any]] = []
    prompt_stripped = prompt.strip()
    total_tokens = len(enc.encode(prompt_stripped))

    if has_headings:
        raw_blocks = re.split(r"(?m)(?=^#{1,4}\s+\S+)", prompt_stripped)
        for idx, block in enumerate(raw_blocks, start=1):
            cleaned = block.strip()
            if not cleaned:
                continue
            first_line = cleaned.splitlines()[0]
            if first_line.startswith("#"):
                heading_text = first_line.lstrip("# ").strip()
                label = _normalize_section_label(heading_text)[:48]
            else:
                label = "General Content"
            tok_count = len(enc.encode(cleaned))
            sections.append(
                {
                    "index": idx,
                    "label": label,
                    "tokens": tok_count,
                    "characters": len(cleaned),
                    "preview": cleaned[:120] + ("..." if len(cleaned) > 120 else ""),
                }
            )
    else:
        sections.append(
            {
                "index": 1,
                "label": "General Content",
                "tokens": total_tokens,
                "characters": len(prompt_stripped),
                "preview": prompt_stripped[:120]
                + ("..." if len(prompt_stripped) > 120 else ""),
            }
        )

    section_sum = sum(s["tokens"] for s in sections) or total_tokens
    for sec in sections:
        sec["percentage"] = (
            round((sec["tokens"] / section_sum) * 100, 1) if section_sum else 0.0
        )
        sec["is_heavy"] = sec["percentage"] >= 35.0 and len(sections) > 1

    opportunities: list[dict[str, Any]] = []

    # 1. Duplicate sentence / repeated content detection (preserve newlines)
    optimized_text = prompt_stripped
    lines_out: list[str] = []
    seen_sentences: set[str] = set()
    duplicate_count = 0

    for line in optimized_text.splitlines():
        if not line.strip():
            lines_out.append("")
            continue
        sentences = re.split(r"(?<=[.!?])[ \t]+", line)
        kept: list[str] = []
        for sent in sentences:
            norm = re.sub(r"\s+", " ", sent.strip().lower())
            if len(norm) > 20 and norm in seen_sentences:
                duplicate_count += 1
                continue
            if len(norm) > 20:
                seen_sentences.add(norm)
            kept.append(sent)
        if kept:
            lines_out.append(" ".join(kept))

    deduped_text = "\n".join(lines_out).strip()
    if duplicate_count > 0:
        optimized_text = deduped_text
        dup_tokens = max(1, total_tokens - len(enc.encode(optimized_text)))
        opportunities.append(
            {
                "category": "Duplicate Content",
                "issue": f"Detected {duplicate_count} repeated sentence(s) in the prompt.",
                "suggestion": "Remove duplicated context sentences to avoid paying twice for identical information.",
                "savings_tokens": dup_tokens,
            }
        )

    # 2. Collapse excessive blank lines & redundant politeness filler
    compact_text = re.sub(r"\n{3,}", "\n\n", optimized_text)
    compact_text = re.sub(
        r"\b(please kindly|kindly|please note that|in order to)\b",
        lambda m: "to" if m.group(0).lower() == "in order to" else "",
        compact_text,
        flags=re.IGNORECASE,
    )
    compact_text = re.sub(r"[ \t]{2,}", " ", compact_text).strip()
    if len(compact_text) < len(optimized_text):
        filler_saved = max(
            1, len(enc.encode(optimized_text)) - len(enc.encode(compact_text))
        )
        optimized_text = compact_text
        opportunities.append(
            {
                "category": "Redundant Phrasing",
                "issue": "Detected verbose phrasing or extra whitespace.",
                "suggestion": "Tighten filler phrases and collapse repeated blank lines.",
                "savings_tokens": filler_saved,
            }
        )

    # 3. Excessive context check
    heavy = [s for s in sections if s["is_heavy"]]
    if heavy:
        opportunities.append(
            {
                "category": "Excessive Context",
                "issue": f"Section '{heavy[0]['label']}' accounts for {heavy[0]['percentage']}% ({heavy[0]['tokens']} tokens).",
                "suggestion": "Summarize static background or move it into a cached prefix / retrieval step.",
                "savings_tokens": max(10, round(heavy[0]["tokens"] * 0.3)),
            }
        )

    if not opportunities:
        opportunities.append(
            {
                "category": "Balanced",
                "issue": "No duplicate sentences or excessive whitespace detected.",
                "suggestion": "Prompt structure is concise. Consider evaluating output length limits if further reduction is needed.",
                "savings_tokens": 0,
            }
        )

    optimized_tokens = len(enc.encode(optimized_text)) if optimized_text else 0
    reduction_pct = (
        round(((total_tokens - optimized_tokens) / total_tokens) * 100, 1)
        if total_tokens and optimized_tokens < total_tokens
        else 0.0
    )

    recommendations = [f"{op['issue']} {op['suggestion']}" for op in opportunities]

    return {
        "total_tokens": total_tokens,
        "characters": len(prompt),
        "words": len(prompt.split()),
        "chars_per_token": round(len(prompt) / total_tokens, 2) if total_tokens else 0.0,
        "encoding": encoding_name,
        "sections": sections,
        "recommendations": recommendations,
        "opportunities": opportunities,
        "optimized_prompt": optimized_text,
        "optimized_tokens": optimized_tokens,
        "reduction_pct": reduction_pct,
    }
