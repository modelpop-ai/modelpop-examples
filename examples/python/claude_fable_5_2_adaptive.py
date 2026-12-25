#!/usr/bin/env python3
"""Claude Fable 5.2 ($2.48/$12.40 per 1M, -69% vs official) via ModelPop AI native `/v1/messages`.

Demonstrates:
  - 1M context, 128K output, always-on adaptive thinking (default effort: high)
  - 5-dimension prompt caching ($0.062/1M cache read, $3.10/1M 5m write, $4.96/1M 1h write)
  - Automatic Day-1 retryable fallback to `claude-opus-5-6` on HTTP 429/500/502/503/504
    (client errors 400/401/403 are re-raised immediately)

Usage:
  export MODELPOP_API_KEY="sk-your-key"
  python examples/python/claude_fable_5_2_adaptive.py
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from typing import Any, Callable

BASE_URL = os.environ.get("MODELPOP_BASE_URL", "https://modelpop.dev").rstrip("/")
API_KEY = os.environ.get("MODELPOP_API_KEY", "").strip()
RETRYABLE_HTTP_CODES = frozenset({429, 500, 502, 503, 504})
VALID_EFFORTS = frozenset({"low", "medium", "high", "xhigh", "max"})


def _default_post_messages(
    url: str,
    *,
    headers: dict[str, str],
    payload: dict[str, Any],
    timeout: float = 180.0,
) -> dict[str, Any]:
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def ask_claude(
    prompt: str,
    *,
    system: str,
    effort: str = "high",
    model: str = "claude-fable-5-2",
    max_tokens: int = 4096,
    cache_ttl: str | None = None,
    api_key: str | None = None,
    base_url: str = BASE_URL,
    post_fn: Callable[..., dict[str, Any]] = _default_post_messages,
) -> dict[str, Any]:
    """Call ModelPop AI native Anthropic `/v1/messages` with adaptive thinking and ephemeral cache."""
    key = (api_key if api_key is not None else API_KEY).strip()
    if not key:
        raise ValueError("Set MODELPOP_API_KEY first (create one at https://modelpop.dev)")
    if effort not in VALID_EFFORTS:
        raise ValueError(f"effort must be one of {sorted(VALID_EFFORTS)} (got {effort!r})")

    cache_control: dict[str, str] = {"type": "ephemeral"}
    if cache_ttl is not None:
        if cache_ttl not in ("5m", "1h"):
            raise ValueError(f"cache_ttl must be '5m' or '1h' (got {cache_ttl!r})")
        cache_control["ttl"] = cache_ttl

    payload: dict[str, Any] = {
        "model": model,
        "max_tokens": max_tokens,
        "system": [{"type": "text", "text": system, "cache_control": cache_control}],
        "thinking": {"type": "adaptive"},
        "output_config": {"effort": effort},
        "messages": [{"role": "user", "content": prompt}],
    }
    headers = {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
    }
    return post_fn(f"{base_url.rstrip('/')}/v1/messages", headers=headers, payload=payload, timeout=180.0)


def ask_claude_with_fallback(
    prompt: str,
    *,
    system: str,
    effort: str = "high",
    primary: str = "claude-fable-5-2",
    fallback: str = "claude-opus-5-6",
    max_tokens: int = 4096,
    cache_ttl: str | None = None,
    api_key: str | None = None,
    base_url: str = BASE_URL,
    post_fn: Callable[..., dict[str, Any]] = _default_post_messages,
) -> tuple[str, dict[str, Any]]:
    """Try `primary` first; fall back to `fallback` ONLY on retryable HTTP 429/5xx errors."""
    for idx, model_id in enumerate((primary, fallback)):
        try:
            data = ask_claude(
                prompt,
                system=system,
                effort=effort,
                model=model_id,
                max_tokens=max_tokens,
                cache_ttl=cache_ttl,
                api_key=api_key,
                base_url=base_url,
                post_fn=post_fn,
            )
            return model_id, data
        except urllib.error.HTTPError as err:
            if idx == 0 and err.code in RETRYABLE_HTTP_CODES:
                continue
            raise
    raise RuntimeError("Unreachable fallback state")


if __name__ == "__main__":
    used_model, data = ask_claude_with_fallback(
        "Design a crash-safe SQLite state machine for idempotent async video generation jobs.",
        system="You are a principal backend engineer. Be concise and exact.",
        effort="high",
    )
    text = "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text")
    print(f"[model={used_model}]\n{text}")
    print("\nUsage:", json.dumps(data.get("usage", {})))
