"""
ModelPop AI — Production Model Fallback & Exponential Backoff Retry Pattern
===========================================================================
Demonstrates automatic model switching (e.g., Claude -> GPT -> DeepSeek)
and transient error retry using a single OpenAI-compatible ModelPop API key.

Usage:
    export MODELPOP_API_KEY="sk-your-modelpop-key"
    python fallback_and_retry.py
"""
import os
import time
from openai import OpenAI, APIError, RateLimitError, APITimeoutError

MODEL_CHAIN = [
    "claude-sonnet-5-5",
    "gpt-6.2-sol",
    "deepseek-v4-pro",
]


def chat_with_fallback(prompt: str, max_retries_per_model: int = 2) -> tuple[str, str]:
    client = OpenAI(
        api_key=os.environ["MODELPOP_API_KEY"],
        base_url="https://modelpop.dev/v1",
        timeout=60.0,
    )
    last_err: Exception | None = None

    for model in MODEL_CHAIN:
        for attempt in range(1, max_retries_per_model + 1):
            try:
                resp = client.chat.completions.create(
                    model=model,
                    messages=[{"role": "user", "content": prompt}],
                )
                return model, (resp.choices[0].message.content or "").strip()
            except (RateLimitError, APITimeoutError, APIError) as exc:
                last_err = exc
                backoff = min(2 ** attempt, 8)
                print(f"[warn] {model} attempt {attempt} failed ({exc}); retrying in {backoff}s...")
                time.sleep(backoff)
        print(f"[fallback] Switching to next model after {model} exhausted retries...")

    raise RuntimeError(f"All models in chain failed. Last error: {last_err}")


if __name__ == "__main__":
    used_model, answer = chat_with_fallback("Explain circuit breakers in API gateways in 2 sentences.")
    print(f"Served by: {used_model}\n\n{answer}")
