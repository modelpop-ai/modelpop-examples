"""Seedance 2.5 Two-Stage Video Pipeline: Draft on Flash (~$0.119/s), Ship Native 4K (~$0.62/s).

- Stage 1 (Fast Motion Drafts): `seedance-2.5-flash` — $5.50/1M tokens (~$0.119/s 720p, ~$0.594/5s;
  480p/720p max, ~21.4% below BytePlus official Flash $7.0/1M).
- Stage 2 (Production 720p/1080p or True Native 4K): `seedance-2.5-cn` —
  720p ~$0.156/s ($7.2/1M), 1080p ~$0.384/s ($7.9/1M), and self-serve verified native 4K
  (3840x2160 H.264 38.7 Mbps + AAC) at ~$0.62/s (~$2.51/4s, ~$3.11/5s; $3.2/1M tokens).
- Unified endpoint: POST https://modelpop.dev/v1/videos + GET /v1/videos/{task_id}
- Automatic $0 refund on moderation-blocked or failed jobs (https://modelpop.dev/api/public/reliability).

Full comparisons & docs:
  https://modelpop.dev/blog/cheapest-ai-video-generation-api-2026
  https://modelpop.dev/docs/compare/seedance-2-5-international-vs-cn.html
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


def run_seedance(model: str, prompt: str, seconds: int = 5, resolution: str = "720p", ratio: str = "16:9") -> dict:
    resp = requests.post(
        f"{BASE_URL}/v1/videos",
        headers=HEADERS,
        json={
            "model": model,
            "prompt": prompt,
            "seconds": str(seconds),
            "metadata": {"resolution": resolution, "ratio": ratio},
        },
        timeout=60,
    )
    resp.raise_for_status()
    job = resp.json()
    task_id = job.get("id") or job.get("task_id")
    if not task_id:
        return job

    print(f"Submitted {model} task_id={task_id} ({resolution}, {seconds}s)")
    deadline = time.time() + 600
    while time.time() < deadline:
        poll = requests.get(f"{BASE_URL}/v1/videos/{task_id}", headers=HEADERS, timeout=30)
        poll.raise_for_status()
        data = poll.json()
        status = str(data.get("status", "")).lower()
        if status in ("completed", "succeeded", "success", "done"):
            # Unified /v1/videos returns status metadata; fetch the MP4 via GET /v1/videos/{task_id}/content
            data.setdefault("content_url", f"{BASE_URL}/v1/videos/{task_id}/content")
            return data
        if status in ("failed", "failure", "error", "cancelled", "expired"):
            raise RuntimeError(f"Seedance task {task_id} failed (automatically refunded $0): {data}")
        time.sleep(6)
    raise TimeoutError(f"Timed out waiting for Seedance task {task_id}")


if __name__ == "__main__":
    prompt = "Commercial macro tracking shot of espresso crema pouring into a crystal glass, warm rim light, 24fps"

    # 1) Cheap motion test on seedance-2.5-flash (~$0.119/s @ 720p -> ~$0.594 for 5s)
    draft = run_seedance("seedance-2.5-flash", prompt=prompt, seconds=5, resolution="720p")
    print("Flash 720p draft:", draft)

    # 2) Final hero master on self-serve native 4K seedance-2.5-cn (~$0.62/s -> ~$2.51 for 4s)
    hero_4k = run_seedance("seedance-2.5-cn", prompt=prompt, seconds=4, resolution="4k")
    print("Native 4K hero:", hero_4k)
