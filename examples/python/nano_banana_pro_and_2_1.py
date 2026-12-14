"""Nano Banana Pro & Nano Banana 2.1 API Example ($0.018-$0.0295/Image, Native 1K/2K/4K).

Multi-source high-throughput image generation behind OpenAI-compatible POST /v1/images/generations:
- nano-banana-2.1: $0.018 (1K / 2K) · $0.022 (4K) — ~555 2K images or ~454 4K images per $10
- nano-banana-pro: $0.024 (1K) · $0.027 (2K) · $0.0295 (4K) — ~416 1K images or ~338 4K images per $10
- Automatic $0 refund on failed image requests · $5 minimum prepaid USD pack · $0/mo subscription.

Live pricing & comparisons:
  https://modelpop.dev/pricing/nano-banana-pro
  https://modelpop.dev/pricing/nano-banana-2.1
  https://modelpop.dev/blog/nano-banana-3-api-pricing-comparison-guide-2026
"""

import os
import requests

API_KEY = os.environ["MODELPOP_API_KEY"]
BASE_URL = os.environ.get("MODELPOP_BASE_URL", "https://modelpop.dev").rstrip("/")
HEADERS = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json",
}


def generate_image(model: str, prompt: str, resolution: str = "2K") -> dict:
    resp = requests.post(
        f"{BASE_URL}/v1/images/generations",
        headers=HEADERS,
        json={
            "model": model,
            "prompt": prompt,
            "resolution": resolution,  # "1K" | "2K" | "4K"
            "n": 1,
        },
        timeout=180,
    )
    resp.raise_for_status()
    return resp.json()


if __name__ == "__main__":
    # 1) Fast everyday 2K asset with nano-banana-2.1 ($0.018/img)
    nb21 = generate_image(
        model="nano-banana-2.1",
        prompt="Editorial studio product shot of brushed titanium headphones on warm travertine stone, soft natural shadows",
        resolution="2K",
    )
    print("nano-banana-2.1 (2K, $0.018):", nb21)

    # 2) Print-ready native 4K hero image with nano-banana-pro ($0.0295/img)
    nbpro = generate_image(
        model="nano-banana-pro",
        prompt="Architectural exterior of a minimalist cedar and glass cabin overlooking a misty fjord at dawn, 35mm medium format",
        resolution="4K",
    )
    print("nano-banana-pro (4K, $0.0295):", nbpro)
