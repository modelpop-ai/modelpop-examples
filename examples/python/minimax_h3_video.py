"""MiniMax-H3 Video API Example: $0.037-$0.061/s + Up to 9 Free Reference Images.

- MiniMax-H3 (768P-2K): $0.037/s (768P) · $0.049/s (1080P) · $0.061/s (2K),
  4-30s fast-tier clips, ALL up to 9 reference images billed at $0 extra.
  (Need 4K? Switch model to "MiniMax-H3-Max": $0.076-$0.144/s across 768P-4K,
  first 5 reference images free, +$0.032 per extra image >5.)
- Submit endpoint: POST https://modelpop.dev/v2/video_generation
- Poll endpoint:   GET  https://modelpop.dev/v2/query/video_generation/{task_id}
- Failure policy:  Automatic $0 refund on failed jobs (https://modelpop.dev/api/public/reliability).

Full guide & pricing table:
  https://modelpop.dev/blog/how-to-use-minimax-h3-api
  https://modelpop.dev/pricing/MiniMax-H3
"""

import os
import time
import requests

API_KEY = os.environ["MODELPOP_API_KEY"]
BASE_URL = os.environ.get("MODELPOP_BASE_URL", "https://modelpop.dev").rstrip("/")
HEADERS = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json",
}


def generate_minimax_h3(
    prompt: str,
    resolution: str = "1080P",
    duration: int = 6,
    ratio: str = "16:9",
    reference_image_urls: list[str] | None = None,
    model: str = "MiniMax-H3",
    poll_interval: int = 6,
    timeout: int = 600,
) -> dict:
    content = [{"type": "text", "text": prompt}]
    for url in (reference_image_urls or [])[:9]:
        content.append({"type": "image_url", "image_url": {"url": url}})

    resp = requests.post(
        f"{BASE_URL}/v2/video_generation",
        headers=HEADERS,
        json={
            "model": model,
            "content": content,
            "resolution": resolution,  # MiniMax-H3: 768P | 1080P | 2K (4K via MiniMax-H3-Max)
            "duration": duration,
            "ratio": ratio,
        },
        timeout=60,
    )
    resp.raise_for_status()
    task_id = resp.json()["task_id"]
    print(f"Submitted {model} task_id={task_id} ({resolution}, {duration}s)")

    deadline = time.time() + timeout
    while time.time() < deadline:
        poll = requests.get(
            f"{BASE_URL}/v2/query/video_generation/{task_id}",
            headers=HEADERS,
            timeout=30,
        )
        poll.raise_for_status()
        body = poll.json()
        status = str(body.get("status", "")).lower()
        if status in ("success", "succeeded", "completed", "done"):
            return body
        if status in ("fail", "failed", "failure", "error", "cancelled", "expired"):
            raise RuntimeError(f"MiniMax-H3 task {task_id} failed (automatically refunded $0): {body}")
        time.sleep(poll_interval)
    raise TimeoutError(f"Timed out waiting for MiniMax-H3 task {task_id}")


if __name__ == "__main__":
    # 6s @ 1080P = $0.294 total ($0.049/s), up to 9 reference images included at $0 extra
    result = generate_minimax_h3(
        prompt="Wide tracking shot of a sailboat cutting through calm indigo water at sunset, natural lens flare",
        resolution="1080P",
        duration=6,
        ratio="16:9",
    )
    print("Completed:", result)
