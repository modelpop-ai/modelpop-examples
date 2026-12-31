"""Zero-dependency ModelPop AI unified media client + 1-line drop-in adapters
for `fal_client.subscribe(...)` and `replicate.run(...)`.

Verified directly against ModelPop AI's live `openai_video` task plugins:
- Sand AI (`magi-2`): integer `duration` (`4–30`, no `-1`), `1080P`, `ratio`, `generate_audio`, `images: [{url, role}]` (public `https://` only)
- Seedance (`seedance-2.5*`, `seedance-2.0*`): `seconds`, `size`, `images[]`, `input_reference`, `metadata.{resolution,ratio}`
- Wan (`wan3.0-video*`): `duration`, `resolution` (uppercase `720P`), `ratio`, `images[]`
- Grok (`grok-imagine-video-1.5`): `duration`, `resolution` (lowercase `720p`), `aspect_ratio`, `input_reference`
- MiniMax (`MiniMax-H3*`): `duration`, `resolution` (uppercase `768P`/`2K`/`4K`), `ratio`, `input_reference`

Docs: https://modelpop.dev/docs/#/video
Live pricing: https://modelpop.dev/pricing
"""

from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable, Dict, List, Optional, Tuple, Union

DEFAULT_BASE_URL = "https://modelpop.dev"

MODEL_ALIASES: Dict[str, str] = {
    # Meta Muse Video 2.0 (Video — 720P $0.032/s, 4–30s, toggleable audio, 20 imgs / 5 videos / 5 audios $0 extra)
    "fal-ai/muse-video-2": "muse-video-2",
    "fal-ai/meta/muse-video-2": "muse-video-2",
    "meta/muse-video-2": "muse-video-2",
    "meta/muse-video-2.0": "muse-video-2",
    "muse-video-2.0": "muse-video-2",
    # ByteDance Seedance 2.6 & 2.6-Flash (Video — 4K + full Omni-Ref, 4–30s, 3-tier redundant)
    "fal-ai/bytedance/seedance/v2.6/text-to-video": "seedance-2.6",
    "fal-ai/bytedance/seedance/v2.6/image-to-video": "seedance-2.6",
    "fal-ai/seedance-2.6": "seedance-2.6",
    "bytedance/seedance-2.6": "seedance-2.6",
    "fal-ai/seedance-2.6-flash": "seedance-2.6-flash",
    "bytedance/seedance-2.6-flash": "seedance-2.6-flash",
    # Kling 4.5 Preview (Video — 1080P 4–45s continuous shots + stereo audio, 2-tier redundant)
    "fal-ai/kling-video/v4.5/text-to-video": "kling-4.5-preview",
    "fal-ai/kling-video/v4.5/image-to-video": "kling-4.5-preview",
    "fal-ai/kling-4.5": "kling-4.5-preview",
    "kling/kling-4.5-preview": "kling-4.5-preview",
    "kling-4.5": "kling-4.5-preview",
    # Sand AI Magi-2 (Video — native 1080P synchronized audio, 4–30s, 28% off fal.ai)
    "fal-ai/magi-2": "magi-2",
    "fal-ai/magi-2/text-to-video": "magi-2",
    "fal-ai/magi-2/image-to-video": "magi-2",
    "fal-ai/sand-ai/magi-2": "magi-2",
    "sand-ai/magi-2": "magi-2",
    "sandai/magi-2": "magi-2",
    "magi2": "magi-2",
    # Seedance 2.5 / 2.0 (Video)
    "fal-ai/bytedance/seedance/v2.5/text-to-video": "seedance-2.5",
    "fal-ai/bytedance/seedance/v2.5/image-to-video": "seedance-2.5",
    "fal-ai/bytedance/seedance/v2.5/pro/text-to-video": "seedance-2.5",
    "fal-ai/bytedance/seedance/v2.5/pro/image-to-video": "seedance-2.5",
    "fal-ai/seedance-2.5": "seedance-2.5",
    "doubao-seedance-2.5": "seedance-2.5",
    "seedance-2.5-pro": "seedance-2.5",
    "seedance-2.5-pro-cn": "seedance-2.5-cn",
    "fal-ai/bytedance/seedance/v2.0/text-to-video": "seedance-2.0",
    "fal-ai/bytedance/seedance/v2.0/image-to-video": "seedance-2.0",
    "doubao-seedance-2.0": "seedance-2.0",
    "seedance-2.0-pro": "seedance-2.0",
    "seedance-2.0-pro-cn": "seedance-2.0-cn",
    "doubao-seedance-2.0-fast": "seedance-2.0-fast",
    # Alibaba HappyWan (Wan 4 / Black Falcon — Video, 4–45s, up to 50 ref images / 70 total ref assets)
    "alibaba/happywan": "happywan",
    "alibaba/happywan/text-to-video": "happywan",
    "alibaba/happywan/image-to-video": "happywan",
    "alibaba/happywan/reference-to-video": "happywan",
    "fal-ai/happywan": "happywan",
    "wavespeedai/happywan": "happywan",
    "protoface/happywan": "happywan",
    "wan-4": "happywan",
    "wan4": "happywan",
    "black-falcon": "happywan",
    # Wan 3.0 (Video)
    "fal-ai/wan/v3.0/text-to-video": "wan3.0-video",
    "fal-ai/wan/v3.0/image-to-video": "wan3.0-video",
    "fal-ai/wan-3.0": "wan3.0-video",
    "wavespeedai/wan-3.0": "wan3.0-video",
    "wan-video/wan-3.0": "wan3.0-video",
    "fal-ai/wan/v3.0/prime": "wan3.0-video-prime",
    # Grok Imagine Video 1.5 (Video)
    "fal-ai/grok-imagine-video": "grok-imagine-video-1.5",
    "grok-imagine-1.5-video-ext": "grok-imagine-video-1.5",
    "xai/grok-imagine-video-1.5": "grok-imagine-video-1.5",
    # MiniMax H3 (Video)
    "fal-ai/minimax/video-01": "MiniMax-H3",
    "fal-ai/minimax/hailuo-02/standard/text-to-video": "MiniMax-H3",
    "fal-ai/minimax/hailuo-02/pro/text-to-video": "MiniMax-H3-Max",
    "minimax/video-01": "MiniMax-H3",
    "minimax-h3": "MiniMax-H3",
    "minimax-h3-max": "MiniMax-H3-Max",
    # GPT Image 2.6 / 2.5 (Image)
    "fal-ai/gpt-image-2.6": "gpt-image-2.6-sunburst",
    "openai/gpt-image-2.6": "gpt-image-2.6-sunburst",
    "fal-ai/gpt-image-2.6-flare": "gpt-image-2.6-flare",
    "fal-ai/gpt-image-2.5": "gpt-image-2.5-sunburst",
    # Google Nano Banana 3 / Pro / 2.1 (Image)
    "google/nano-banana-3": "nano-banana-3",
    "fal-ai/nano-banana-3": "nano-banana-3",
    "wavespeedai/nano-banana-3": "nano-banana-3",
    "gemini-nano-banana-3": "nano-banana-3",
    "fal-ai/nano-banana-pro": "nano-banana-pro",
    "google/nano-banana-pro": "nano-banana-pro",
    "gemini-3-pro-image-preview": "nano-banana-pro",
    "fal-ai/nano-banana-2": "nano-banana-2.1",
    "google/nano-banana-2": "nano-banana-2.1",
    "gemini-3.1-flash-image-preview": "nano-banana-2.1",
    # Seedream 5.5 (Image)
    "fal-ai/bytedance/seedream/v5": "Seedream5.5",
    "bytedance/seedream-5.5": "Seedream5.5",
    "seedream-5.5": "Seedream5.5",
    # Midjourney (Image — no Discord required)
    "midjourney/v9": "midjourney-imagine-v9",
    "midjourney-v9": "midjourney-imagine-v9",
    "midjourney/v8.2": "midjourney-imagine-v8.2",
    "midjourney/v7": "midjourney-imagine-v7",
    "midjourney/imagine": "midjourney-imagine",
}

_IMAGE_PATTERNS = (
    re.compile(r"^gpt-image-", re.I),
    re.compile(r"^nano-banana-", re.I),
    re.compile(r"^seedream", re.I),
    re.compile(r"^midjourney-", re.I),
    re.compile(r"-image-", re.I),
)


class ModelPopError(RuntimeError):
    """Raised on HTTP errors, failed generation jobs (auto-refunded to $0), or timeouts."""

    def __init__(
        self,
        message: str,
        *,
        status: Optional[int] = None,
        body: Any = None,
        task_id: Optional[str] = None,
    ) -> None:
        super().__init__(message)
        self.status = status
        self.body = body
        self.task_id = task_id


def resolve_model_id(model: str) -> str:
    if not isinstance(model, str) or not model.strip():
        raise ValueError("ModelPop adapter: `model` must be a non-empty string")
    cleaned = model.strip()
    if ":" in cleaned:
        cleaned = cleaned.split(":", 1)[0]
    return MODEL_ALIASES.get(cleaned) or MODEL_ALIASES.get(cleaned.lower()) or cleaned


def is_image_model(model: str) -> bool:
    canonical = resolve_model_id(model)
    return any(p.search(canonical) for p in _IMAGE_PATTERNS)


ASYNC_QUEUE_VIDEO_MODELS = frozenset({
    "muse-video-2",
    "seedance-2.6",
    "seedance-2.6-flash",
    "kling-4.5-preview",
})


def default_video_timeout(model: str) -> float:
    canonical = resolve_model_id(model).lower()
    if canonical in ASYNC_QUEUE_VIDEO_MODELS or "kling-4.5" in canonical or "kling4.5" in canonical:
        return 1260.0  # 21 min for async production render queues
    return 600.0


def _detect_video_family(canonical_model: str) -> str:
    lower = canonical_model.lower()
    if "muse-video-2" in lower:
        return "muse2"
    if lower in ("seedance-2.6", "seedance-2.6-flash"):
        return "seedance26"
    if "kling-4.5" in lower or "kling4.5" in lower:
        return "kling45"
    if lower == "magi-2" or lower.startswith("magi-"):
        return "sandai"
    if lower == "happywan":
        return "happywan"
    if "seedance" in lower:
        return "doubao"
    if lower.startswith("wan"):
        return "alibaba"
    if "grok" in lower:
        return "xai"
    if "minimax" in lower or "hailuo" in lower:
        return "hailuo"
    return "generic"


def _normalize_duration(value: Any) -> Optional[Union[int, float]]:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return value
    raw = str(value).strip().rstrip("sS")
    try:
        num = float(raw)
        return int(num) if num.is_integer() else num
    except ValueError:
        return None


def build_unified_video_body(
    canonical_model: str,
    *,
    prompt: str,
    image_url: Optional[str] = None,
    duration: Optional[Union[int, float, str]] = None,
    resolution: Optional[str] = None,
    ratio: Optional[str] = None,
    extra: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Build the exact `POST /v1/videos` JSON body accepted by each ModelPop video plugin."""
    family = _detect_video_family(canonical_model)
    norm_dur = _normalize_duration(duration)
    clean_extra = dict(extra or {})

    if family == "muse2":
        if isinstance(duration, bool):
            raise ValueError(f"Meta Muse Video 2.0 ({canonical_model}) requires an integer duration between 4 and 30 seconds.")
        dur = 5 if norm_dur is None else norm_dur
        if not isinstance(dur, int) or dur < 4 or dur > 30:
            raise ValueError(
                f"Meta Muse Video 2.0 ({canonical_model}) requires an integer duration between 4 and 30 seconds "
                f"(got {duration!r}; fractional durations and -1 are not supported)."
            )
        if resolution and resolution.strip().upper() != "720P":
            raise ValueError(f"Meta Muse Video 2.0 ({canonical_model}) supports 720P resolution only (got {resolution!r}).")
        clean_ratio = str(ratio or "").strip()
        allowed_muse_ratios = ("16:9", "9:16", "1:1", "4:3", "3:4", "21:9")
        if clean_ratio and clean_ratio.lower() not in ("auto", "adaptive") and clean_ratio not in allowed_muse_ratios:
            raise ValueError(
                f"Meta Muse Video 2.0 ({canonical_model}) supports aspect ratios {', '.join(allowed_muse_ratios)} "
                f"only (got {ratio!r}; 9:21 is not supported)."
            )
        clean_img = str(image_url or "").strip()
        audio_opt = clean_extra.pop("generate_audio", True)
        last_frame = str(clean_extra.pop("last_frame", "") or clean_extra.pop("last_frame_url", "") or "").strip()
        refs_raw = list(clean_extra.pop("images", []) or []) + list(clean_extra.pop("reference_images", []) or [])
        vids_raw = list(clean_extra.pop("videos", []) or []) + list(clean_extra.pop("video_urls", []) or [])
        auds_raw = list(clean_extra.pop("audios", []) or []) + list(clean_extra.pop("audio_urls", []) or [])
        refs = list(dict.fromkeys(str(u).strip() for u in refs_raw if str(u or "").strip()))
        videos = list(dict.fromkeys(str(u).strip() for u in vids_raw if str(u or "").strip()))
        audios = list(dict.fromkeys(str(u).strip() for u in auds_raw if str(u or "").strip()))
        if last_frame and not clean_img:
            raise ValueError("Meta Muse Video 2.0 requires image_url (first_frame) whenever last_frame is set.")
        for candidate in [clean_img, last_frame, *refs, *videos, *audios]:
            if candidate and not candidate.lower().startswith("https://"):
                raise ValueError("Meta Muse Video 2.0 requires public https:// media URLs (inline data: URIs and non-HTTPS URLs are not supported).")
        if len(refs) > 20:
            raise ValueError("Meta Muse Video 2.0 supports at most 20 reference images.")
        if len(videos) > 5:
            raise ValueError("Meta Muse Video 2.0 supports at most 5 reference videos.")
        if len(audios) > 5:
            raise ValueError("Meta Muse Video 2.0 supports at most 5 reference audios.")
        payload = {
            "model": canonical_model,
            "prompt": prompt,
            "duration": dur,
            "seconds": str(dur),
            "resolution": "720P",
            # First+last frame interpolation requires synchronized native audio.
            "generate_audio": True if last_frame else (bool(audio_opt) if isinstance(audio_opt, bool) else True),
        }
        if clean_ratio and clean_ratio.lower() not in ("auto", "adaptive"):
            payload["aspect_ratio"] = clean_ratio
        if clean_img:
            payload["first_frame"] = clean_img
        if last_frame:
            payload["last_frame"] = last_frame
        if refs:
            payload["images"] = refs
        if videos:
            payload["videos"] = videos
        if audios:
            payload["audios"] = audios
        payload.update(clean_extra)
        return payload

    if family == "seedance26":
        is_flash = canonical_model.lower() == "seedance-2.6-flash"
        max_imgs, max_vids, max_auds = (10, 5, 5) if is_flash else (30, 10, 10)
        if isinstance(duration, bool):
            raise ValueError(f"{canonical_model} requires an integer duration between 4 and 30 seconds.")
        dur = 5 if norm_dur is None else norm_dur
        if not isinstance(dur, int) or dur < 4 or dur > 30:
            raise ValueError(f"{canonical_model} requires an integer duration between 4 and 30 seconds (got {duration!r}).")
        norm_res = resolution.strip().lower() if resolution else "720p"
        allowed_res = ("720p", "1080p") if is_flash else ("720p", "1080p", "4k")
        if norm_res not in allowed_res:
            raise ValueError(f"{canonical_model} supports {'/'.join(allowed_res)} only (got {resolution!r}).")
        if clean_extra.pop("generate_audio", None) is False:
            raise ValueError(f"{canonical_model} always generates native stereo audio.")
        clean_img = str(image_url or "").strip()
        last_frame = str(clean_extra.pop("last_frame", "") or clean_extra.pop("last_frame_url", "") or "").strip()
        refs_raw = list(clean_extra.pop("images", []) or []) + list(clean_extra.pop("reference_images", []) or [])
        vids_raw = list(clean_extra.pop("videos", []) or []) + list(clean_extra.pop("video_urls", []) or [])
        auds_raw = list(clean_extra.pop("audios", []) or []) + list(clean_extra.pop("audio_urls", []) or [])
        refs = list(dict.fromkeys(str(u).strip() for u in refs_raw if str(u or "").strip()))
        videos = list(dict.fromkeys(str(u).strip() for u in vids_raw if str(u or "").strip()))
        audios = list(dict.fromkeys(str(u).strip() for u in auds_raw if str(u or "").strip()))
        if last_frame and not clean_img:
            raise ValueError(f"{canonical_model} requires image_url (first_frame) whenever last_frame is set.")
        if last_frame and (refs or videos):
            raise ValueError(f"{canonical_model} does not allow mixing first/last frame with reference images or videos.")
        for candidate in [clean_img, last_frame, *refs, *videos, *audios]:
            if candidate and not candidate.lower().startswith("https://"):
                raise ValueError(f"{canonical_model} requires public https:// media URLs.")
        if len(videos) > max_vids:
            raise ValueError(f"{canonical_model} supports at most {max_vids} reference videos.")
        if len(audios) > max_auds:
            raise ValueError(f"{canonical_model} supports at most {max_auds} reference audios.")
        payload = {"model": canonical_model, "prompt": prompt, "duration": dur, "seconds": str(dur), "resolution": norm_res}
        if ratio and ratio.lower() != "auto":
            payload["aspect_ratio"] = ratio
        if last_frame:
            payload["first_frame"] = clean_img
            payload["last_frame"] = last_frame
        elif clean_img or refs:
            all_imgs = list(dict.fromkeys(u for u in [clean_img, *refs] if u))
            if len(all_imgs) > max_imgs:
                raise ValueError(f"{canonical_model} supports at most {max_imgs} reference images.")
            payload["images"] = all_imgs
        if videos:
            payload["videos"] = videos
        if audios:
            payload["audios"] = audios
        payload.update(clean_extra)
        return payload

    if family == "kling45":
        if len(prompt.strip()) > 2500:
            raise ValueError(f"Kling 4.5 Preview ({canonical_model}) prompt must be at most 2500 characters.")
        if isinstance(duration, bool):
            raise ValueError(f"Kling 4.5 Preview ({canonical_model}) requires an integer duration between 4 and 45 seconds.")
        dur = 5 if norm_dur is None else norm_dur
        if not isinstance(dur, int) or dur < 4 or dur > 45:
            raise ValueError(f"Kling 4.5 Preview ({canonical_model}) requires an integer duration between 4 and 45 seconds (got {duration!r}).")
        if resolution and resolution.strip().upper() != "1080P":
            raise ValueError(f"Kling 4.5 Preview ({canonical_model}) supports 1080P resolution only (got {resolution!r}).")
        if clean_extra.pop("generate_audio", None) is False:
            raise ValueError("Kling 4.5 Preview always generates native stereo audio.")
        if clean_extra.pop("videos", None) or clean_extra.pop("video_urls", None) or clean_extra.pop("audios", None) or clean_extra.pop("audio_urls", None):
            raise ValueError("Kling 4.5 Preview does not support reference video or audio.")
        clean_img = str(image_url or "").strip()
        end_img = str(clean_extra.pop("end_image_url", "") or clean_extra.pop("last_frame", "") or clean_extra.pop("last_frame_url", "") or "").strip()
        if end_img and not clean_img:
            raise ValueError("Kling 4.5 Preview requires start_image_url (image_url) when end_image_url is set.")
        for candidate in [clean_img, end_img]:
            if candidate and not candidate.lower().startswith("https://"):
                raise ValueError("Kling 4.5 Preview requires public https:// image URLs.")
        payload = {"model": canonical_model, "prompt": prompt, "duration": dur, "seconds": str(dur), "resolution": "1080P"}
        if ratio and ratio.lower() not in ("auto", "adaptive"):
            payload["aspect_ratio"] = ratio
        if clean_img:
            payload["start_image_url"] = clean_img
        if end_img:
            payload["end_image_url"] = end_img
        payload.update(clean_extra)
        return payload

    if family == "sandai":
        if isinstance(duration, bool):
            raise ValueError(f"Sand AI Magi-2 ({canonical_model}) requires an integer duration between 4 and 30 seconds.")
        dur = 6 if norm_dur is None else norm_dur
        if not isinstance(dur, int) or dur < 4 or dur > 30:
            raise ValueError(
                f"Sand AI Magi-2 ({canonical_model}) requires an integer duration between 4 and 30 seconds "
                f"(got {duration!r}; fractional durations and -1 are not supported)."
            )
        clean_img = str(image_url or "").strip()
        if clean_img and not clean_img.lower().startswith("https://"):
            raise ValueError(
                "Sand AI Magi-2 requires public https:// image URLs (inline data: URIs and non-HTTPS URLs are not supported)."
            )
        audio_opt = clean_extra.pop("generate_audio", True)
        payload = {
            "model": canonical_model,
            "prompt": prompt,
            "duration": dur,
            "seconds": str(dur),
            "resolution": "1080P",
            "generate_audio": bool(audio_opt) if isinstance(audio_opt, bool) else True,
        }
        if ratio and ratio.lower() not in ("auto", "adaptive"):
            payload["ratio"] = ratio
        if clean_img:
            payload["images"] = [{"url": clean_img, "role": "first_frame"}]
        payload.update(clean_extra)
        return payload

    if family == "doubao":
        lower = canonical_model.lower()
        max_dur = 12 if ("1.5" in lower or "1.0" in lower) else (15 if "2.0" in lower else 30)
        if duration is not None and duration != "":
            if isinstance(duration, bool) or not isinstance(norm_dur, int) or (norm_dur != -1 and (norm_dur < 4 or norm_dur > max_dur)):
                raise ValueError(f"{canonical_model} requires an integer duration between 4 and {max_dur} seconds (or -1 for auto; got {duration!r}).")
        res_lower = resolution.strip().lower() if resolution else None
        existing_meta = dict(clean_extra.pop("metadata")) if isinstance(clean_extra.get("metadata"), dict) else {}
        if res_lower and "resolution" not in existing_meta:
            existing_meta["resolution"] = res_lower
        if ratio and "ratio" not in existing_meta:
            existing_meta["ratio"] = ratio
        has_meta_content = isinstance(existing_meta.get("content"), list) and len(existing_meta["content"]) > 0
        payload: Dict[str, Any] = {"model": canonical_model, "prompt": prompt}
        if norm_dur is not None:
            payload["seconds"] = norm_dur
        if res_lower:
            payload["size"] = res_lower
        if image_url and not has_meta_content:
            payload["images"] = [image_url]
            payload["input_reference"] = image_url
        if existing_meta:
            payload["metadata"] = existing_meta
        payload.update(clean_extra)
        return payload

    if family == "xai":
        payload = {"model": canonical_model, "prompt": prompt}
        if norm_dur is not None:
            payload["duration"] = norm_dur
        if resolution:
            payload["resolution"] = resolution.strip().lower()
        if ratio:
            payload["aspect_ratio"] = ratio
        if image_url:
            payload["input_reference"] = image_url
        payload.update(clean_extra)
        return payload

    if family == "hailuo":
        lower = canonical_model.lower()
        is_h3_max = "h3-max" in lower or "h3_max" in lower
        max_dur = 30 if is_h3_max else 15
        if duration is not None and duration != "":
            if isinstance(duration, bool) or not isinstance(norm_dur, int) or norm_dur < 4 or norm_dur > max_dur:
                raise ValueError(f"{canonical_model} requires an integer duration between 4 and {max_dur} seconds (got {duration!r}).")
        res_upper = resolution.strip().upper() if resolution else None
        allowed_res = ("768P", "1080P", "2K", "4K") if is_h3_max else ("768P", "1080P", "2K")
        if res_upper and res_upper not in allowed_res:
            hint = " (use MiniMax-H3-Max for 4K)" if not is_h3_max and res_upper == "4K" else ""
            raise ValueError(f"{canonical_model} supports {', '.join(allowed_res)} resolution only{hint} (got {resolution!r}).")
        ref_vids = list(clean_extra.get("videos") or []) + list(clean_extra.get("video_urls") or [])
        if not is_h3_max and ref_vids:
            raise ValueError("MiniMax-H3 does not support reference videos (use MiniMax-H3-Max for reference video input).")
        existing_meta = dict(clean_extra.pop("metadata")) if isinstance(clean_extra.get("metadata"), dict) else {}
        if ratio and "ratio" not in existing_meta:
            existing_meta["ratio"] = ratio
        has_meta_content = isinstance(existing_meta.get("content"), list) and len(existing_meta["content"]) > 0
        payload = {"model": canonical_model, "prompt": prompt}
        if norm_dur is not None:
            payload["duration"] = norm_dur
        if res_upper:
            payload["resolution"] = res_upper
        if ratio:
            payload["ratio"] = ratio
        if image_url and not has_meta_content:
            payload["input_reference"] = image_url
        if existing_meta:
            payload["metadata"] = existing_meta
        payload.update(clean_extra)
        return payload

    if family == "happywan":
        if duration is not None and duration != "":
            if isinstance(duration, bool) or not isinstance(norm_dur, int) or norm_dur < 4 or norm_dur > 45:
                raise ValueError(
                    f"HappyWan ({canonical_model}) requires an integer duration between 4 and 45 seconds "
                    f"(got {duration!r}; auto/-1 is not supported)."
                )
        res_upper = resolution.strip().upper() if resolution else None
        if res_upper and res_upper not in ("480P", "720P", "1080P"):
            raise ValueError(f"HappyWan ({canonical_model}) supports 480P, 720P, or 1080P resolution only (got {resolution!r}).")
        clean_img = str(image_url or "").strip()
        last_frame = str(clean_extra.get("last_frame") or clean_extra.get("last_frame_url") or "").strip()
        if last_frame and not clean_img:
            raise ValueError(f"HappyWan ({canonical_model}) requires image_url (first_frame) whenever last_frame is set.")
        ref_imgs = list(dict.fromkeys(str(u).strip() for u in (clean_extra.get("reference_images") or []) if str(u or "").strip()))
        videos = list(dict.fromkeys(str(u).strip() for u in (list(clean_extra.get("videos") or []) + list(clean_extra.get("video_urls") or [])) if str(u or "").strip()))
        audios = list(dict.fromkeys(str(u).strip() for u in (list(clean_extra.get("audios") or []) + list(clean_extra.get("audio_urls") or [])) if str(u or "").strip()))
        for candidate in [clean_img, last_frame, *ref_imgs, *videos, *audios]:
            if candidate and not candidate.lower().startswith("https://"):
                raise ValueError(f"HappyWan ({canonical_model}) requires public https:// media URLs.")
        frame_set = {u for u in (clean_img, last_frame) if u}
        if frame_set:
            if videos or audios:
                raise ValueError(f"HappyWan ({canonical_model}) cannot mix first_frame/last_frame with reference videos or audios.")
            if any(u not in frame_set for u in ref_imgs):
                raise ValueError(f"HappyWan ({canonical_model}) cannot mix first_frame/last_frame with different reference_images URLs.")
            clean_extra.pop("reference_images", None)
        payload = {"model": canonical_model, "prompt": prompt}
        if norm_dur is not None:
            payload["duration"] = norm_dur
        if res_upper:
            payload["resolution"] = res_upper
        if ratio:
            payload["ratio"] = ratio
        if clean_img:
            payload["first_frame"] = clean_img
        payload.update(clean_extra)
        return payload

    if family == "alibaba":
        payload = {"model": canonical_model, "prompt": prompt}
        if norm_dur is not None:
            payload["duration"] = norm_dur
        if resolution:
            payload["resolution"] = resolution.strip().upper()
        if ratio:
            payload["ratio"] = ratio
        if image_url:
            payload["images"] = [image_url]
        payload.update(clean_extra)
        return payload

    payload = {"model": canonical_model, "prompt": prompt}
    if norm_dur is not None:
        payload["seconds"] = norm_dur
    if resolution:
        payload["resolution"] = resolution
    if ratio:
        payload["ratio"] = ratio
    if image_url:
        payload["input_reference"] = image_url
    payload.update(clean_extra)
    return payload


def _extract_video_url(payload: Dict[str, Any], base_url: str, task_id: str) -> str:
    candidates = [
        (payload.get("video") or {}).get("url") if isinstance(payload.get("video"), dict) else None,
        (payload.get("content") or {}).get("video_url") if isinstance(payload.get("content"), dict) else None,
        (payload.get("content") or {}).get("url") if isinstance(payload.get("content"), dict) else None,
        ((payload.get("task") or {}).get("content") or {}).get("url") if isinstance(payload.get("task"), dict) else None,
        payload.get("video_url"),
        (payload.get("metadata") or {}).get("video_url") if isinstance(payload.get("metadata"), dict) else None,
    ]
    for c in candidates:
        if isinstance(c, str) and c.strip():
            return c
    return f"{base_url}/v1/videos/{urllib.parse.quote(task_id, safe='')}/content"


def _default_transport(
    method: str,
    url: str,
    headers: Dict[str, str],
    body: Optional[Dict[str, Any]],
    timeout: float,
) -> Tuple[int, str]:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace") if exc.fp else str(exc)
        return exc.code, err_body


class ModelPopClient:
    """Zero-dependency client for ModelPop AI's unified `/v1/videos` & `/v1/images/generations` APIs."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        poll_interval: float = 5.0,
        timeout: Optional[float] = None,
        transport: Optional[Callable[[str, str, Dict[str, str], Optional[Dict[str, Any]], float], Tuple[int, str]]] = None,
    ) -> None:
        self.api_key = api_key or os.environ.get("MODELPOP_API_KEY")
        self.base_url = (base_url or os.environ.get("MODELPOP_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
        self.poll_interval = poll_interval
        self.timeout = timeout if timeout is not None else 600.0
        self._explicit_timeout = timeout
        self._transport = transport or _default_transport

    def _headers(self) -> Dict[str, str]:
        if not self.api_key:
            raise ValueError("Missing MODELPOP_API_KEY. Set os.environ['MODELPOP_API_KEY'] or pass api_key=...")
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "User-Agent": "modelpop-adapters-python/1.1",
        }

    def _request_json(self, method: str, path: str, body: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        url = path if path.startswith("http") else f"{self.base_url}{path}"
        status, text = self._transport(method, url, self._headers(), body, self.timeout)
        try:
            data = json.loads(text) if text else {}
        except json.JSONDecodeError:
            data = {"raw": text}
        if not (200 <= status < 300):
            err_msg = (
                (data.get("error") or {}).get("message")
                if isinstance(data, dict) and isinstance(data.get("error"), dict)
                else data.get("message") if isinstance(data, dict) else None
            ) or f"HTTP {status}: {text[:300]}"
            raise ModelPopError(err_msg, status=status, body=data)
        return data

    def generate_video(
        self,
        *,
        model: str,
        prompt: str,
        image_url: Optional[str] = None,
        duration: Optional[Union[int, float, str]] = None,
        resolution: Optional[str] = None,
        ratio: Optional[str] = None,
        on_queue_update: Optional[Callable[[Dict[str, Any]], None]] = None,
        poll_interval: Optional[float] = None,
        timeout: Optional[float] = None,
        extra: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        canonical = resolve_model_id(model)
        payload = build_unified_video_body(
            canonical,
            prompt=prompt,
            image_url=image_url,
            duration=duration,
            resolution=resolution,
            ratio=ratio,
            extra=extra,
        )

        created = self._request_json("POST", "/v1/videos", payload)
        task_id = created.get("id") or created.get("task_id") or created.get("request_id")
        if not task_id:
            raise ModelPopError("Video submit response missing task id", body=created)

        effective_timeout = (
            timeout
            if timeout is not None
            else (self._explicit_timeout if self._explicit_timeout is not None else default_video_timeout(canonical))
        )
        deadline = time.monotonic() + effective_timeout
        interval = poll_interval if poll_interval is not None else self.poll_interval
        latest = created

        while True:
            status = str(latest.get("status") or "queued").lower()
            if on_queue_update is not None:
                on_queue_update(
                    {
                        "status": "COMPLETED" if status in {"completed", "succeeded", "done"} else status.upper(),
                        "progress": latest.get("progress", 0),
                        "task_id": task_id,
                        "raw": latest,
                    }
                )
            if status in {"completed", "succeeded", "done"}:
                content_url = f"{self.base_url}/v1/videos/{urllib.parse.quote(task_id, safe='')}/content"
                video_url = _extract_video_url(latest, self.base_url, task_id)
                return {
                    "id": task_id,
                    "model": canonical,
                    "status": "completed",
                    "video_url": video_url,
                    "content_url": content_url,
                    "raw": latest,
                }
            if status in {"failed", "error", "expired", "cancelled"}:
                err_obj = latest.get("error")
                msg = (
                    err_obj.get("message")
                    if isinstance(err_obj, dict) and err_obj.get("message")
                    else f'Video task {task_id} ended with status "{status}" (auto-refunded to $0)'
                )
                raise ModelPopError(msg, body=latest, task_id=task_id)
            if time.monotonic() >= deadline:
                raise ModelPopError(f"Timed out waiting for video task {task_id}", task_id=task_id, body=latest)
            time.sleep(interval)
            latest = self._request_json("GET", f"/v1/videos/{urllib.parse.quote(task_id, safe='')}")

    def generate_image(
        self,
        *,
        model: str,
        prompt: str,
        size: Optional[str] = None,
        n: Optional[int] = None,
        response_format: Optional[str] = None,
        on_queue_update: Optional[Callable[[Dict[str, Any]], None]] = None,
        poll_interval: Optional[float] = None,
        timeout: Optional[float] = None,
        extra: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        canonical = resolve_model_id(model)

        if canonical == "midjourney-imagine":
            payload: Dict[str, Any] = {"model": canonical, "prompt": prompt, "n": n or 1}
            if extra:
                payload.update(extra)
            created = self._request_json("POST", "/generations", payload)
            task_id = created.get("id") or created.get("task_id")
            if not task_id:
                raise ModelPopError("Midjourney submit missing task id", body=created)
            effective_timeout = (
                timeout
                if timeout is not None
                else (self._explicit_timeout if self._explicit_timeout is not None else default_video_timeout(canonical))
            )
            deadline = time.monotonic() + effective_timeout
            interval = poll_interval if poll_interval is not None else self.poll_interval
            latest = created
            while True:
                status = str(latest.get("status") or "SUBMITTED").upper()
                if on_queue_update is not None:
                    on_queue_update({"status": status, "task_id": task_id, "raw": latest})
                if status in {"SUCCESS", "COMPLETED", "SUCCEEDED"}:
                    urls: List[str] = []
                    for key in ("imageUrl", "image_url"):
                        if isinstance(latest.get(key), str) and latest[key]:
                            urls.append(latest[key])
                    if isinstance(latest.get("data"), list):
                        for item in latest["data"]:
                            if isinstance(item, dict) and item.get("url"):
                                urls.append(item["url"])
                    return {"id": task_id, "model": canonical, "images": [{"url": u} for u in urls], "raw": latest}
                if status in {"FAILURE", "FAILED", "ERROR"}:
                    raise ModelPopError(
                        latest.get("failReason") or f"Midjourney task {task_id} failed (auto-refunded to $0)",
                        task_id=task_id,
                        body=latest,
                    )
                if time.monotonic() >= deadline:
                    raise ModelPopError(f"Timed out waiting for Midjourney task {task_id}", task_id=task_id, body=latest)
                time.sleep(interval)
                latest = self._request_json("GET", f"/generations/{urllib.parse.quote(task_id, safe='')}")

        payload = {"model": canonical, "prompt": prompt}
        if size:
            payload["size"] = size
        if n is not None:
            payload["n"] = n
        if response_format:
            payload["response_format"] = response_format
        if extra:
            payload.update(extra)

        res = self._request_json("POST", "/v1/images/generations", payload)
        images = [
            {k: item[k] for k in ("url", "b64_json", "revised_prompt") if k in item}
            for item in (res.get("data") or [])
            if isinstance(item, dict)
        ]
        return {"model": canonical, "images": images, "raw": res}

    def fal_subscribe(
        self,
        application: str,
        *,
        arguments: Optional[Dict[str, Any]] = None,
        on_queue_update: Optional[Callable[[Dict[str, Any]], None]] = None,
        poll_interval: Optional[float] = None,
        timeout: Optional[float] = None,
    ) -> Dict[str, Any]:
        args = dict(arguments or {})
        canonical = resolve_model_id(application)
        if is_image_model(canonical):
            prompt = args.pop("prompt", "")
            size = args.pop("size", None) or (args.pop("image_size", None) if isinstance(args.get("image_size"), str) else None)
            n = args.pop("n", None) or args.pop("num_images", None)
            resp_fmt = args.pop("response_format", None)
            out = self.generate_image(
                model=canonical,
                prompt=prompt,
                size=size,
                n=n,
                response_format=resp_fmt,
                on_queue_update=on_queue_update,
                poll_interval=poll_interval,
                timeout=timeout,
                extra=args or None,
            )
            return {"images": out["images"], "request_id": out.get("id") or "sync"}

        prompt = args.pop("prompt", "")
        image_url = args.pop("image_url", None)
        duration = args.pop("seconds", None) if "seconds" in args else args.pop("duration", None)
        resolution = args.pop("resolution", None)
        ratio = args.pop("ratio", None) or args.pop("aspect_ratio", None)
        out = self.generate_video(
            model=canonical,
            prompt=prompt,
            image_url=image_url,
            duration=duration,
            resolution=resolution,
            ratio=ratio,
            on_queue_update=on_queue_update,
            poll_interval=poll_interval,
            timeout=timeout,
            extra=args or None,
        )
        return {
            "video": {"url": out["video_url"], "content_url": out["content_url"]},
            "request_id": out["id"],
        }

    def replicate_run(
        self,
        ref: str,
        *,
        input: Optional[Dict[str, Any]] = None,
        poll_interval: Optional[float] = None,
        timeout: Optional[float] = None,
    ) -> Union[str, List[str]]:
        args = dict(input or {})
        canonical = resolve_model_id(ref)
        if is_image_model(canonical):
            prompt = args.pop("prompt", "")
            size = args.pop("size", None)
            n = args.pop("n", None) or args.pop("num_outputs", None)
            out = self.generate_image(
                model=canonical,
                prompt=prompt,
                size=size,
                n=n,
                poll_interval=poll_interval,
                timeout=timeout,
                extra=args or None,
            )
            return [img.get("url") or img.get("b64_json", "") for img in out["images"] if img.get("url") or img.get("b64_json")]

        prompt = args.pop("prompt", "")
        image_url = args.pop("image_url", None) or args.pop("image", None)
        duration = args.pop("seconds", None) if "seconds" in args else args.pop("duration", None)
        resolution = args.pop("resolution", None)
        ratio = args.pop("ratio", None) or args.pop("aspect_ratio", None)
        out = self.generate_video(
            model=canonical,
            prompt=prompt,
            image_url=image_url,
            duration=duration,
            resolution=resolution,
            ratio=ratio,
            poll_interval=poll_interval,
            timeout=timeout,
            extra=args or None,
        )
        return out["video_url"]


class _FalCompat:
    def subscribe(
        self,
        application: str,
        arguments: Optional[Dict[str, Any]] = None,
        *,
        on_queue_update: Optional[Callable[[Dict[str, Any]], None]] = None,
        **kwargs: Any,
    ) -> Dict[str, Any]:
        return ModelPopClient().fal_subscribe(
            application, arguments=arguments, on_queue_update=on_queue_update, **kwargs
        )


class _ReplicateCompat:
    def run(self, ref: str, input: Optional[Dict[str, Any]] = None, **kwargs: Any) -> Union[str, List[str]]:
        return ModelPopClient().replicate_run(ref, input=input, **kwargs)


fal_client = _FalCompat()
replicate = _ReplicateCompat()


def generate_video(**kwargs: Any) -> Dict[str, Any]:
    return ModelPopClient().generate_video(**kwargs)


def generate_image(**kwargs: Any) -> Dict[str, Any]:
    return ModelPopClient().generate_image(**kwargs)
