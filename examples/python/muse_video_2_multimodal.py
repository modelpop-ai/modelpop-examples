#!/usr/bin/env python3
"""Meta Muse Video 2.0 (`muse-video-2`) via ModelPop AI `POST /v1/videos`.

Flat $0.032/s (720P 1280x720, 4-30s integer, toggleable native AAC audio) —
60% below Meta official ($0.08/s output + $0.08/s input video) and 20% below fal.ai ($0.04/s),
with up to 20 reference images, 5 reference videos, and 5 reference audios at $0 extra surcharge.

Day-1 async production queue note:
  - Typical render time is ~2-6 minutes; client timeout defaults to 1260s (21 min).
  - Always attach a deterministic `Idempotency-Key` so retries within 24h never double-bill.
  - Failed tasks auto-refund to $0.

Usage:
  export MODELPOP_API_KEY="sk-your-key"
  python examples/python/muse_video_2_multimodal.py
"""

from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from typing import Any, Callable, Sequence

BASE_URL = os.environ.get("MODELPOP_BASE_URL", "https://modelpop.dev").rstrip("/")
API_KEY = os.environ.get("MODELPOP_API_KEY", "").strip()

DONE_STATUSES = frozenset({"completed", "succeeded", "success", "done"})
FAIL_STATUSES = frozenset({"failed", "fail", "failure", "error", "expired", "cancelled", "canceled"})
RETRYABLE_POLL_CODES = frozenset({429, 500, 502, 503, 504})

MAX_IMAGES = 20
MAX_VIDEOS = 5
MAX_AUDIOS = 5
MIN_DURATION = 4
MAX_DURATION = 30
DEFAULT_POLL_INTERVAL_S = 12.0
DEFAULT_TIMEOUT_S = 1260.0


def _validate_https_url(url: str, field_name: str) -> None:
    if not isinstance(url, str) or not url.strip():
        raise ValueError(f"{field_name} must be a non-empty https:// URL")
    trimmed = url.strip()
    if trimmed.lower().startswith("data:"):
        raise ValueError(f"{field_name} must be a public https:// URL (inline data: base64 URIs are not accepted)")
    parsed = urllib.parse.urlsplit(trimmed)
    if parsed.scheme.lower() != "https" or not parsed.hostname:
        raise ValueError(f"{field_name} must use https:// scheme with a valid hostname: {trimmed!r}")


def validate_muse2_params(
    duration: int,
    *,
    first_frame: str | None = None,
    last_frame: str | None = None,
    images: Sequence[str] | None = None,
    videos: Sequence[str] | None = None,
    audios: Sequence[str] | None = None,
) -> None:
    """Validate `muse-video-2` constraints locally at $0 before issuing an API call."""
    if isinstance(duration, bool) or not isinstance(duration, int):
        raise ValueError(f"muse-video-2 requires an integer duration between {MIN_DURATION} and {MAX_DURATION}s")
    if not (MIN_DURATION <= duration <= MAX_DURATION):
        raise ValueError(f"muse-video-2 duration must be in {MIN_DURATION}..{MAX_DURATION}s (got {duration})")

    if last_frame and not first_frame:
        raise ValueError("last_frame requires first_frame to be set")

    if first_frame is not None:
        _validate_https_url(first_frame, "first_frame")
    if last_frame is not None:
        _validate_https_url(last_frame, "last_frame")

    img_list = list(images or ())
    vid_list = list(videos or ())
    aud_list = list(audios or ())

    if len(img_list) > MAX_IMAGES:
        raise ValueError(f"muse-video-2 supports at most {MAX_IMAGES} reference images (got {len(img_list)})")
    if len(vid_list) > MAX_VIDEOS:
        raise ValueError(f"muse-video-2 supports at most {MAX_VIDEOS} reference videos (got {len(vid_list)})")
    if len(aud_list) > MAX_AUDIOS:
        raise ValueError(f"muse-video-2 supports at most {MAX_AUDIOS} reference audios (got {len(aud_list)})")

    for i, u in enumerate(img_list):
        _validate_https_url(u, f"images[{i}]")
    for i, u in enumerate(vid_list):
        _validate_https_url(u, f"videos[{i}]")
    for i, u in enumerate(aud_list):
        _validate_https_url(u, f"audios[{i}]")


def build_download_headers(url: str, api_key: str) -> dict[str, str]:
    """Attach Bearer auth ONLY to https://modelpop.dev (or *.modelpop.dev) URLs."""
    parsed = urllib.parse.urlsplit(url)
    host = (parsed.hostname or "").lower().rstrip(".")
    if parsed.scheme.lower() == "https" and (host == "modelpop.dev" or host.endswith(".modelpop.dev")):
        return {"Authorization": f"Bearer {api_key}"}
    return {}


def _default_request_json(
    method: str,
    url: str,
    *,
    headers: dict[str, str],
    payload: dict[str, Any] | None = None,
    timeout: float = 60.0,
) -> dict[str, Any]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _default_download(url: str, out_path: str, headers: dict[str, str], timeout: float = 180.0) -> None:
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp, open(out_path, "wb") as f:
        f.write(resp.read())


def generate_muse_video_2(
    prompt: str,
    *,
    api_key: str | None = None,
    base_url: str = BASE_URL,
    duration: int = 6,
    aspect_ratio: str = "16:9",
    generate_audio: bool = True,
    first_frame: str | None = None,
    last_frame: str | None = None,
    images: Sequence[str] | None = None,
    videos: Sequence[str] | None = None,
    audios: Sequence[str] | None = None,
    idempotency_key: str | None = None,
    out_path: str = "muse_video_2.mp4",
    poll_interval_s: float = DEFAULT_POLL_INTERVAL_S,
    timeout_s: float = DEFAULT_TIMEOUT_S,
    request_fn: Callable[..., dict[str, Any]] = _default_request_json,
    download_fn: Callable[..., None] = _default_download,
    sleep_fn: Callable[[float], None] = time.sleep,
    clock_fn: Callable[[], float] = time.monotonic,
) -> dict[str, Any]:
    """Submit, poll (bounded 21m timeout), verify errors, and download a `muse-video-2` clip."""
    key = (api_key if api_key is not None else API_KEY).strip()
    if not key:
        raise ValueError("Set MODELPOP_API_KEY first (create one at https://modelpop.dev)")

    validate_muse2_params(
        duration,
        first_frame=first_frame,
        last_frame=last_frame,
        images=images,
        videos=videos,
        audios=audios,
    )

    payload: dict[str, Any] = {
        "model": "muse-video-2",
        "prompt": prompt,
        "duration": duration,
        "seconds": str(duration),
        "resolution": "720P",
        "aspect_ratio": aspect_ratio,
        "generate_audio": bool(generate_audio),
    }
    if first_frame:
        payload["first_frame"] = first_frame
    if last_frame:
        payload["last_frame"] = last_frame
    if images:
        payload["images"] = list(images)
    if videos:
        payload["videos"] = list(videos)
    if audios:
        payload["audios"] = list(audios)

    base = base_url.rstrip("/")
    idem = idempotency_key or f"muse2-{uuid.uuid4().hex[:16]}"
    post_headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Idempotency-Key": idem,
    }
    get_headers = {
        "Authorization": f"Bearer {key}",
        "Accept": "application/json",
    }

    created = request_fn("POST", f"{base}/v1/videos", headers=post_headers, payload=payload, timeout=60.0)
    task_id = created.get("id")
    if not task_id:
        raise RuntimeError(f"POST /v1/videos did not return a task id: {created}")

    deadline = clock_fn() + timeout_s
    state = created
    while True:
        status = str(state.get("status", "queued")).lower()
        if status in DONE_STATUSES:
            # Moderation blocks or silent upstream faults can report status=completed with an error object.
            if state.get("error"):
                raise RuntimeError(f"Task {task_id} returned error: {state['error']}")
            video_url = (state.get("video") or {}).get("url") or f"{base}/v1/videos/{task_id}/content"
            download_headers = build_download_headers(video_url, key)
            download_fn(video_url, out_path, headers=download_headers, timeout=180.0)
            return {"task_id": task_id, "idempotency_key": idem, "video_url": video_url, "saved_to": out_path}

        if status in FAIL_STATUSES:
            raise RuntimeError(f"Task {task_id} failed (auto $0 refunded): {state}")

        if clock_fn() >= deadline:
            raise TimeoutError(
                f"Task {task_id} timed out after {timeout_s:.0f}s; poll GET {base}/v1/videos/{task_id} before retrying"
            )

        sleep_fn(poll_interval_s)
        try:
            state = request_fn("GET", f"{base}/v1/videos/{task_id}", headers=get_headers, timeout=60.0)
        except urllib.error.HTTPError as err:
            if err.code in RETRYABLE_POLL_CODES:
                continue
            raise
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
            continue


if __name__ == "__main__":
    result = generate_muse_video_2(
        "Warm sunrise dolly shot over misty pine cliffs and gentle ocean surf, crisp wind and wave ambience",
        duration=6,
        generate_audio=True,
    )
    print(json.dumps(result, indent=2))
