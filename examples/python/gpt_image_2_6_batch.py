"""GPT Image 2.6 Batch API Example: Flare ($0.009) & Sunburst ($0.012), 77%-92% Off Official.

Multi-source high-volume image generation on standard OpenAI POST /v1/images/generations:
- gpt-image-2.6-flare:    $0.009 (1K / 2K) · $0.012 (4K) — ~1,111 images per $10 (83%-92% off official ref)
- gpt-image-2.6-sunburst: $0.012 (1K / 2K) · $0.016 (4K) — ~833 images per $10 (77%-89% off official ref)
- Zero monthly subscription · $5 minimum prepaid · automatic $0 refund on failed requests.

Full guide & pricing table:
  https://modelpop.dev/blog/how-to-use-gpt-image-2-6-api
  https://modelpop.dev/pricing/gpt-image-2.6-flare
"""

import os
import requests

API_KEY = os.environ["MODELPOP_API_KEY"]
BASE_URL = os.environ.get("MODELPOP_BASE_URL", "https://modelpop.dev").rstrip("/")
HEADERS = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json",
}

PROMPTS = [
    "Minimalist matte ceramic pour-over coffee dripper on warm limestone, studio daylight",
    "Clean isometric 3D icon of a glass cloud storage vault with soft cobalt rim light, white background",
    "Flat-lay editorial photo of matcha powder, bamboo whisk, and stoneware bowl on linen",
]


def run_batch(model: str = "gpt-image-2.6-flare", resolution: str = "2K") -> list[dict]:
    results = []
    for idx, prompt in enumerate(PROMPTS, start=1):
        resp = requests.post(
            f"{BASE_URL}/v1/images/generations",
            headers=HEADERS,
            json={
                "model": model,
                "prompt": prompt,
                "resolution": resolution,  # "1K" | "2K" | "4K"
                "n": 1,
            },
            timeout=120,
        )
        resp.raise_for_status()
        data = resp.json()
        print(f"[{idx}/{len(PROMPTS)}] {model} ({resolution}) -> ok")
        results.append(data)
    return results


if __name__ == "__main__":
    # 3 images @ 2K on gpt-image-2.6-flare = $0.027 total ($0.009 each)
    outputs = run_batch(model="gpt-image-2.6-flare", resolution="2K")
    print(f"Generated {len(outputs)} images.")
