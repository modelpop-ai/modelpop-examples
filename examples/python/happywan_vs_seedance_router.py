"""Hybrid Production Video Router: Alibaba HappyWan (Wan 4) + ByteDance Seedance 2.5 on 1 API Key.

- Long-form continuous shots (2–45s), dialogue, crowd scenes, up to 70 multimodal refs,
  video edit/extend -> `happywan` ($0.028/s 480P, $0.056/s 720P = $0.28/5s, $0.112/s 1080P;
  44% below Alibaba Intl / Kie.ai, 32% below Alibaba Global, 34% below Protoface 480P).
- Native 4K hero commercial shots & peak motion-physics cuts -> `seedance-2.5-cn` (~$0.156/s 720p,
  native 4K ~$0.622/s, ~$0.93 for 5s reference video + 5s 720p output).

Both run behind ONE ModelPop AI API key, ONE unified `POST /v1/videos` endpoint,
and automatic $0 refunds on failed renders (https://modelpop.dev/api/public/reliability).

Full comparison:
https://modelpop.dev/blog/happywan-vs-seedance-2-5-video-api-pricing-comparison-2026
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


def submit_and_poll_video(payload: dict, poll_interval: int = 5, timeout: int = 600) -> dict:
    resp = requests.post(f"{BASE_URL}/v1/videos", headers=HEADERS, json=payload, timeout=60)
    resp.raise_for_status()
    job = resp.json()
    task_id = job.get("id") or job.get("task_id")
    if not task_id:
        return job

    deadline = time.time() + timeout
    while time.time() < deadline:
        poll = requests.get(f"{BASE_URL}/v1/videos/{task_id}", headers=HEADERS, timeout=30)
        poll.raise_for_status()
        data = poll.json()
        status = str(data.get("status", "")).lower()
        if status in ("completed", "succeeded"):
            return data
        if status in ("failed", "error", "cancelled"):
            raise RuntimeError(f"Video task {task_id} failed (automatically refunded to $0): {data}")
        time.sleep(poll_interval)
    raise TimeoutError(f"Timed out waiting for video task {task_id}")


if __name__ == "__main__":
    # 1) 15-second continuous scene with native audio -> HappyWan ($0.84 total @ 720P)
    happywan_job = submit_and_poll_video(
        {
            "model": "happywan",
            "prompt": "Continuous 15s handheld tracking shot through a neon-lit Kyoto alley after rain, natural ambient footsteps and distant chatter",
            "resolution": "720P",
            "duration": 15,
            "ratio": "16:9",
            "audio": True,
            "output_format": "mp4",
        }
    )
    print("HappyWan result:", happywan_job)

    # 2) Hero commercial macro cut -> Seedance 2.5 Native (-cn) on the exact same key
    seedance_job = submit_and_poll_video(
        {
            "model": "seedance-2.5-cn",
            "prompt": "Ultra-sharp commercial macro shot of espresso crema pouring into a glass cup, dramatic warm studio rim lighting",
            "seconds": "5",
            "metadata": {"resolution": "720p", "ratio": "16:9"},
        }
    )
    print("Seedance 2.5 result:", seedance_job)
