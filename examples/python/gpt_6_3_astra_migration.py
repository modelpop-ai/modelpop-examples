"""GPT-6.3 Astra API Pricing & Drop-In Migration Example (ModelPop AI).

- Live USD rate: $1.80 input / $9.00 output / $0.09 cached read per 1M tokens
  (77.5% below OpenAI official $8/$40; avoids OpenRouter's +5.5% top-up fee).
- Supports 1.05M context window, both /v1/chat/completions and /v1/responses,
  streaming SSE, and 5 valid reasoning_effort levels:
  "low", "medium", "high", "xhigh", "max".
- Migration guardrails (rejected with HTTP 400 at $0 cost on gpt-6.3-astra):
  1) Replace reasoning.mode="pro" with reasoning.effort="xhigh" or "max"
  2) Remove legacy service_tier="ultrafast"
  3) Do NOT pass reasoning_effort="none" (use "low" instead)
- Set stream=True on high-effort coding prompts to avoid 120s idle timeouts.

Full guide & benchmarks:
  https://modelpop.dev/blog/gpt-6-3-astra-api-pricing-migration-guide-2026
  https://modelpop.dev/pricing/gpt-6.3-astra
"""

import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["MODELPOP_API_KEY"],
    base_url=os.environ.get("MODELPOP_BASE_URL", "https://modelpop.dev/v1"),
    timeout=300.0,
)

stream = client.chat.completions.create(
    model="gpt-6.3-astra",
    reasoning_effort="medium",  # valid: low | medium | high | xhigh | max
    max_completion_tokens=1024,
    stream=True,
    stream_options={"include_usage": True},
    messages=[
        {
            "role": "system",
            "content": "You are a senior systems engineer. Reply concisely with runnable code.",
        },
        {
            "role": "user",
            "content": "Write a 15-line Python context-compaction helper that triggers before 272k tokens.",
        },
    ],
)

for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)
    if getattr(chunk, "usage", None):
        u = chunk.usage
        in_tok = u.prompt_tokens or 0
        out_tok = u.completion_tokens or 0
        cost = (in_tok * 1.80 + out_tok * 9.00) / 1_000_000
        print(f"\n\n[usage] in={in_tok} out={out_tok} est_cost=${cost:.5f} (77.5% below $8/$40 official)")
