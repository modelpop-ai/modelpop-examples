#!/usr/bin/env python3
"""Google Nano Banana 3 (nano-banana-3) 2K/4K generation & 14-image edit example on ModelPop AI.

Verified Dec 10, 2026 ModelPop rates (flat per image, zero watermarks, auto $0 failure refund):
  - 1K & 2K (e.g. 2720x1530 @ 16:9): $0.019/image (~526 images per $10) — 43%-68% off official/fal/WaveSpeedAI
  - 4K (e.g. 5440x3060 @ 16:9):      $0.024/image (~416 images per $10) — 79%-82% off official/fal/WaveSpeedAI

Full audited comparison & guide:
  https://modelpop.dev/blog/nano-banana-3-api-pricing-comparison-guide-2026
"""

import json
import os
import urllib.request
from typing import List, Optional

API_BASE = os.environ.get("MODELPOP_BASE_URL", "https://modelpop.dev")


def generate_nano_banana_3(
    prompt: str,
    *,
    resolution: str = "2K",
    aspect_ratio: str = "16:9",
    reference_images: Optional[List[str]] = None,
    response_format: str = "url",
    timeout: int = 150,
) -> dict:
    """Call nano-banana-3 via POST /v1/images/generations or /v1/images/edits (up to 14 refs)."""
    api_key = os.environ["MODELPOP_API_KEY"]
    endpoint = "/v1/images/edits" if reference_images else "/v1/images/generations"
    payload = {
        "model": "nano-banana-3",
        "prompt": prompt,
        "resolution": resolution,
        "aspect_ratio": aspect_ratio,
        "response_format": response_format,
        "n": 1,
    }
    if reference_images:
        if len(reference_images) > 14:
            raise ValueError("nano-banana-3 supports up to 14 reference images per request")
        payload["images"] = reference_images

    req = urllib.request.Request(
        f"{API_BASE}{endpoint}",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


if __name__ == "__main__":
    # 1) Native 2K product shot ($0.019 — same price as 1K!)
    result_2k = generate_nano_banana_3(
        "Studio product photo of a matte cobalt espresso cup on warm oak table, morning light, zero text artifacts",
        resolution="2K",
        aspect_ratio="16:9",
    )
    print("2K URL:", result_2k["data"][0]["url"])

    # 2) Multi-image reference compositing in true native 4K ($0.024)
    # result_4k = generate_nano_banana_3(
    #     "Composite the product from image 1 onto the editorial studio backdrop in image 2, preserve label typography",
    #     resolution="4K",
    #     aspect_ratio="16:9",
    #     reference_images=[
    #         "https://example.com/refs/product.png",
    #         "https://example.com/refs/backdrop.jpg",
    #     ],
    # )
    # print("4K URL:", result_4k["data"][0]["url"])
