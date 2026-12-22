#!/usr/bin/env python3
"""Claude Opus 5.6 ($1.25/$6.25 per 1M, -69% vs official) via ModelPop AI native /v1/messages.

Demonstrates:
  - 1M context, 128K output, always-on adaptive thinking (effort=low|medium|high|max)
  - Prompt caching ($0.0625/1M cache read — 95% off input tokens)
  - Optional failover to multi-tier claude-opus-5-5 on transient 429/5xx

Usage:
  export MODELPOP_API_KEY="sk-your-key"
  python examples/python/claude_opus_5_6_adaptive.py
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request

BASE_URL = os.environ.get("MODELPOP_BASE_URL", "https://modelpop.dev").rstrip("/")
API_KEY = os.environ.get("MODELPOP_API_KEY", "").strip()


def ask_claude(prompt: str, *, system: str, effort: str = "medium", model: str = "claude-opus-5-6") -> dict:
    if not API_KEY:
        raise SystemExit("Set MODELPOP_API_KEY first (create one at https://modelpop.dev)")
    payload = {
        "model": model,
        "max_tokens": 2048,
        "system": [{"type": "text", "text": system, "cache_control": {"type": "ephemeral"}}],
        "thinking": {"type": "adaptive"},
        "output_config": {"effort": effort},
        "messages": [{"role": "user", "content": prompt}],
    }
    req = urllib.request.Request(
        f"{BASE_URL}/v1/messages",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "x-api-key": API_KEY,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode("utf-8"))


if __name__ == "__main__":
    prompt = "List 3 concrete checks before deploying an idempotent payment webhook in Go."
    system = "You are a principal backend engineer. Be concise and exact."
    try:
        data = ask_claude(prompt, system=system, effort="medium", model="claude-opus-5-6")
    except urllib.error.HTTPError as err:
        if err.code in (429, 502, 503, 504):
            # Optional Day-1 failover to multi-tier claude-opus-5-5 at the same $1.25/$6.25 rate
            data = ask_claude(prompt, system=system, effort="medium", model="claude-opus-5-5")
        else:
            raise
    text = "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text")
    print(text)
    print("\nUsage:", json.dumps(data.get("usage", {})))
