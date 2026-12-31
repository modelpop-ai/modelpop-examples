import json
import unittest
from typing import Any, Dict, List, Optional, Tuple

from modelpop_adapters import (
    ModelPopClient,
    ModelPopError,
    build_unified_video_body,
    default_video_timeout,
    resolve_model_id,
)


class ModelPopAdaptersTests(unittest.TestCase):
    def _mock_transport(self, responses: List[Tuple[int, Dict[str, Any]]]):
        calls: List[Dict[str, Any]] = []
        queue = list(responses)

        def transport(
            method: str,
            url: str,
            headers: Dict[str, str],
            body: Optional[Dict[str, Any]],
            timeout: float,
        ) -> Tuple[int, str]:
            calls.append({"method": method, "url": url, "headers": headers, "body": body})
            status, payload = queue.pop(0)
            return status, json.dumps(payload)

        return transport, calls

    def test_resolve_model_id(self) -> None:
        self.assertEqual(resolve_model_id("fal-ai/bytedance/seedance/v2.5/text-to-video"), "seedance-2.5")
        self.assertEqual(resolve_model_id("doubao-seedance-2.5"), "seedance-2.5")
        self.assertEqual(resolve_model_id("seedance-2.5"), "seedance-2.5")
        self.assertEqual(resolve_model_id("fal-ai/wan/v3.0/text-to-video"), "wan3.0-video")
        self.assertEqual(resolve_model_id("gemini-3-pro-image-preview"), "nano-banana-pro")
        self.assertEqual(resolve_model_id("google/nano-banana-3"), "nano-banana-3")
        self.assertEqual(resolve_model_id("fal-ai/nano-banana-3"), "nano-banana-3")
        self.assertEqual(resolve_model_id("wavespeedai/nano-banana-3"), "nano-banana-3")
        self.assertEqual(resolve_model_id("wan-video/wan-3.0:sha256"), "wan3.0-video")
        self.assertEqual(resolve_model_id("midjourney/v9"), "midjourney-imagine-v9")
        self.assertEqual(resolve_model_id("midjourney-v9"), "midjourney-imagine-v9")
        self.assertEqual(resolve_model_id("midjourney-imagine-v9"), "midjourney-imagine-v9")
        self.assertEqual(resolve_model_id("midjourney/v8.2"), "midjourney-imagine-v8.2")

    def test_build_unified_video_body_all_four_plugins(self) -> None:
        self.assertEqual(
            build_unified_video_body(
                "seedance-2.5",
                prompt="Rain on neon street",
                image_url="https://example.com/f.png",
                duration="5s",
                resolution="720P",
                ratio="16:9",
            ),
            {
                "model": "seedance-2.5",
                "prompt": "Rain on neon street",
                "seconds": 5,
                "size": "720p",
                "images": ["https://example.com/f.png"],
                "input_reference": "https://example.com/f.png",
                "metadata": {"resolution": "720p", "ratio": "16:9"},
            },
        )
        self.assertEqual(
            build_unified_video_body(
                "wan3.0-video",
                prompt="Ocean waves",
                image_url="https://example.com/w.png",
                duration=5,
                resolution="720p",
                ratio="16:9",
            ),
            {
                "model": "wan3.0-video",
                "prompt": "Ocean waves",
                "duration": 5,
                "resolution": "720P",
                "ratio": "16:9",
                "images": ["https://example.com/w.png"],
            },
        )
        self.assertEqual(
            build_unified_video_body(
                "grok-imagine-video-1.5",
                prompt="Sunset ridge",
                image_url="https://example.com/g.png",
                duration=5,
                resolution="720P",
                ratio="16:9",
            ),
            {
                "model": "grok-imagine-video-1.5",
                "prompt": "Sunset ridge",
                "duration": 5,
                "resolution": "720p",
                "aspect_ratio": "16:9",
                "input_reference": "https://example.com/g.png",
            },
        )
        self.assertEqual(
            build_unified_video_body(
                "MiniMax-H3",
                prompt="Studio headphones",
                image_url="https://example.com/m.png",
                duration=5,
                resolution="768p",
                ratio="16:9",
            ),
            {
                "model": "MiniMax-H3",
                "prompt": "Studio headphones",
                "duration": 5,
                "resolution": "768P",
                "ratio": "16:9",
                "input_reference": "https://example.com/m.png",
                "metadata": {"ratio": "16:9"},
            },
        )

    def test_fal_subscribe_video_unified_polling(self) -> None:
        transport, calls = self._mock_transport(
            [
                (200, {"id": "vid_99", "status": "queued", "progress": 0}),
                (200, {"id": "vid_99", "status": "completed", "progress": 100, "video": {"url": "https://cdn.modelpop.dev/vid_99.mp4"}}),
            ]
        )
        client = ModelPopClient(api_key="sk-test", poll_interval=0.001, transport=transport)
        events: List[str] = []

        out = client.fal_subscribe(
            "fal-ai/bytedance/seedance/v2.5/image-to-video",
            arguments={
                "prompt": "Neon rain over Tokyo alley",
                "image_url": "https://example.com/start.png",
                "duration": "5s",
                "resolution": "720p",
                "aspect_ratio": "16:9",
            },
            on_queue_update=lambda ev: events.append(ev["status"]),
        )

        self.assertEqual(out["video"]["url"], "https://cdn.modelpop.dev/vid_99.mp4")
        self.assertEqual(out["video"]["content_url"], "https://modelpop.dev/v1/videos/vid_99/content")
        self.assertEqual(events, ["QUEUED", "COMPLETED"])
        self.assertEqual(calls[0]["url"], "https://modelpop.dev/v1/videos")
        self.assertEqual(
            calls[0]["body"],
            {
                "model": "seedance-2.5",
                "prompt": "Neon rain over Tokyo alley",
                "seconds": 5,
                "size": "720p",
                "images": ["https://example.com/start.png"],
                "input_reference": "https://example.com/start.png",
                "metadata": {"resolution": "720p", "ratio": "16:9"},
            },
        )
        self.assertEqual(calls[1]["url"], "https://modelpop.dev/v1/videos/vid_99")

    def test_replicate_run_image_and_video(self) -> None:
        transport, calls = self._mock_transport(
            [
                (200, {"id": "grok_1", "status": "completed", "video": {"url": "https://cdn.modelpop.dev/grok_1.mp4"}}),
                (200, {"data": [{"url": "https://cdn.modelpop.dev/gpt_img_1.png"}]}),
            ]
        )
        client = ModelPopClient(api_key="sk-test", poll_interval=0.001, transport=transport)

        vid_url = client.replicate_run(
            "xai/grok-imagine-video-1.5",
            input={"prompt": "Golden sunset ridge", "duration": 5, "resolution": "720p", "aspect_ratio": "16:9"},
        )
        self.assertEqual(vid_url, "https://cdn.modelpop.dev/grok_1.mp4")
        self.assertEqual(calls[0]["body"]["aspect_ratio"], "16:9")

        img_urls = client.replicate_run(
            "fal-ai/gpt-image-2.6",
            input={"prompt": "Isometric gateway icon", "size": "1K"},
        )
        self.assertEqual(img_urls, ["https://cdn.modelpop.dev/gpt_img_1.png"])
        self.assertEqual(calls[1]["body"]["model"], "gpt-image-2.6-sunburst")

    def test_failed_video_raises_modelpop_error(self) -> None:
        transport, _ = self._mock_transport(
            [
                (200, {"id": "vid_err", "status": "queued"}),
                (200, {"id": "vid_err", "status": "failed", "error": {"message": "Upstream timeout"}}),
            ]
        )
        client = ModelPopClient(api_key="sk-test", poll_interval=0.001, transport=transport)
        with self.assertRaises(ModelPopError) as ctx:
            client.generate_video(model="MiniMax-H3", prompt="test", duration=5)
        self.assertEqual(ctx.exception.task_id, "vid_err")

    def test_magi2_aliases_and_strict_guards(self) -> None:
        self.assertEqual(resolve_model_id("fal-ai/magi-2"), "magi-2")
        self.assertEqual(resolve_model_id("fal-ai/magi-2/image-to-video"), "magi-2")
        self.assertEqual(resolve_model_id("sand-ai/magi-2"), "magi-2")

        self.assertEqual(
            build_unified_video_body(
                "magi-2",
                prompt="Rain-slicked Taipei night market wok chef",
                image_url="https://example.com/start.png",
                duration="6s",
                ratio="16:9",
            ),
            {
                "model": "magi-2",
                "prompt": "Rain-slicked Taipei night market wok chef",
                "duration": 6,
                "seconds": "6",
                "resolution": "1080P",
                "ratio": "16:9",
                "generate_audio": True,
                "images": [{"url": "https://example.com/start.png", "role": "first_frame"}],
            },
        )
        for bad_dur in (-1, 3, 31, 5.5, "5.5s", True):
            with self.assertRaises(ValueError):
                build_unified_video_body("magi-2", prompt="x", duration=bad_dur)
        for bad_url in ("data:image/png;base64,AAA", "DATA:image/png;base64,AAA", "http://example.com/a.png"):
            with self.assertRaises(ValueError):
                build_unified_video_body("magi-2", prompt="x", duration=6, image_url=bad_url)

    def test_muse_video_2_aliases_and_strict_guards(self) -> None:
        self.assertEqual(resolve_model_id("fal-ai/muse-video-2"), "muse-video-2")
        self.assertEqual(resolve_model_id("meta/muse-video-2.0"), "muse-video-2")
        self.assertEqual(
            build_unified_video_body(
                "muse-video-2",
                prompt="Coastal sunrise aerial glide",
                image_url="https://example.com/start.png",
                duration="6s",
                ratio="16:9",
                extra={
                    "last_frame": "https://example.com/end.png",
                    "video_urls": ["https://example.com/v1.mp4"],
                    "audio_urls": ["https://example.com/a1.mp3"],
                    "generate_audio": True,
                },
            ),
            {
                "model": "muse-video-2",
                "prompt": "Coastal sunrise aerial glide",
                "duration": 6,
                "seconds": "6",
                "resolution": "720P",
                "aspect_ratio": "16:9",
                "generate_audio": True,
                "first_frame": "https://example.com/start.png",
                "last_frame": "https://example.com/end.png",
                "videos": ["https://example.com/v1.mp4"],
                "audios": ["https://example.com/a1.mp3"],
            },
        )
        for bad_dur in (-1, 3, 31, 5.5, True):
            with self.assertRaises(ValueError):
                build_unified_video_body("muse-video-2", prompt="x", duration=bad_dur)
        with self.assertRaises(ValueError):
            build_unified_video_body("muse-video-2", prompt="x", duration=5, resolution="1080P")
        with self.assertRaises(ValueError):
            build_unified_video_body("muse-video-2", prompt="x", duration=5, extra={"video_urls": ["http://x.com/v.mp4"]})

    def test_default_video_timeout_async_queue_vs_fast(self) -> None:
        self.assertEqual(default_video_timeout("muse-video-2"), 1260.0)
        self.assertEqual(default_video_timeout("fal-ai/meta/muse-video-2"), 1260.0)
        self.assertEqual(default_video_timeout("seedance-2.6"), 1260.0)
        self.assertEqual(default_video_timeout("seedance-2.6-flash"), 1260.0)
        self.assertEqual(default_video_timeout("kling-4.5-preview"), 1260.0)
        self.assertEqual(default_video_timeout("fal-ai/kling-4.5"), 1260.0)
        self.assertEqual(default_video_timeout("happywan"), 600.0)
        self.assertEqual(default_video_timeout("magi-2"), 600.0)

    def test_seedance_2_6_and_flash_contracts(self) -> None:
        self.assertEqual(resolve_model_id("fal-ai/bytedance/seedance/v2.6/text-to-video"), "seedance-2.6")
        self.assertEqual(resolve_model_id("bytedance/seedance-2.6-flash"), "seedance-2.6-flash")
        self.assertEqual(
            build_unified_video_body(
                "seedance-2.6",
                prompt="Follow camera movement in @Video1",
                image_url="https://example.com/char.png",
                duration="6s",
                resolution="4K",
                ratio="16:9",
                extra={
                    "reference_images": ["https://example.com/style.png"],
                    "video_urls": ["https://example.com/motion.mp4"],
                    "audio_urls": ["https://example.com/voice.mp3"],
                },
            ),
            {
                "model": "seedance-2.6",
                "prompt": "Follow camera movement in @Video1",
                "duration": 6,
                "seconds": "6",
                "resolution": "4k",
                "aspect_ratio": "16:9",
                "images": ["https://example.com/char.png", "https://example.com/style.png"],
                "videos": ["https://example.com/motion.mp4"],
                "audios": ["https://example.com/voice.mp3"],
            },
        )
        with self.assertRaises(ValueError):
            build_unified_video_body("seedance-2.6-flash", prompt="x", duration=5, resolution="4k")
        with self.assertRaises(ValueError):
            build_unified_video_body("seedance-2.6", prompt="x", duration=-1)
        with self.assertRaises(ValueError):
            build_unified_video_body("seedance-2.6", prompt="x", duration=5, extra={"generate_audio": False})
        with self.assertRaises(ValueError):
            build_unified_video_body(
                "seedance-2.6",
                prompt="x",
                duration=5,
                image_url="https://example.com/a.png",
                extra={"last_frame": "https://example.com/b.png", "video_urls": ["https://example.com/v.mp4"]},
            )

    def test_kling_4_5_preview_contracts(self) -> None:
        self.assertEqual(resolve_model_id("fal-ai/kling-video/v4.5/image-to-video"), "kling-4.5-preview")
        self.assertEqual(resolve_model_id("kling-4.5"), "kling-4.5-preview")
        self.assertEqual(
            build_unified_video_body(
                "kling-4.5-preview",
                prompt="Continuous 15-second courtyard tracking shot",
                image_url="https://example.com/start.png",
                duration=15,
                resolution="1080p",
                ratio="16:9",
                extra={"end_image_url": "https://example.com/end.png"},
            ),
            {
                "model": "kling-4.5-preview",
                "prompt": "Continuous 15-second courtyard tracking shot",
                "duration": 15,
                "seconds": "15",
                "resolution": "1080P",
                "aspect_ratio": "16:9",
                "start_image_url": "https://example.com/start.png",
                "end_image_url": "https://example.com/end.png",
            },
        )
        with self.assertRaises(ValueError):
            build_unified_video_body("kling-4.5-preview", prompt="a" * 2501, duration=10)
        with self.assertRaises(ValueError):
            build_unified_video_body("kling-4.5-preview", prompt="x", duration=46)
        with self.assertRaises(ValueError):
            build_unified_video_body("kling-4.5-preview", prompt="x", duration=10, resolution="720P")
        with self.assertRaises(ValueError):
            build_unified_video_body("kling-4.5-preview", prompt="x", duration=10, extra={"video_urls": ["https://example.com/v.mp4"]})
        with self.assertRaises(ValueError):
            build_unified_video_body("kling-4.5-preview", prompt="x", duration=10, extra={"end_image_url": "https://example.com/e.png"})

    def test_async_midjourney_and_muse_fal_subscribe(self) -> None:
        transport, calls = self._mock_transport(
            [
                (200, {"id": "mj_1", "status": "SUBMITTED"}),
                (200, {"id": "mj_1", "status": "SUCCESS", "imageUrl": "https://modelpop.dev/v1/media/mj_1.png"}),
                (200, {"id": "muse_1", "status": "completed", "video": {"url": "https://modelpop.dev/v1/media/muse_1.mp4"}}),
            ]
        )
        client = ModelPopClient(api_key="sk-test", poll_interval=0.001, transport=transport)
        mj_out = client.generate_image(model="midjourney-imagine", prompt="Brutalist library")
        self.assertEqual(mj_out["images"], [{"url": "https://modelpop.dev/v1/media/mj_1.png"}])
        muse_out = client.fal_subscribe(
            "fal-ai/muse-video-2",
            arguments={"prompt": "Mist over pines", "duration": 5, "resolution": "720P", "generate_audio": False},
        )
        self.assertEqual(muse_out["request_id"], "muse_1")
        self.assertEqual(calls[2]["body"]["generate_audio"], False)

    def test_happywan_muse_seedance_minimax_live_gateway_guards(self) -> None:
        with self.assertRaises(ValueError):
            build_unified_video_body("muse-video-2", prompt="x", duration=5, ratio="9:21")
        flf = build_unified_video_body(
            "muse-video-2",
            prompt="x",
            duration=5,
            image_url="https://e.com/a.png",
            extra={"last_frame": "https://e.com/b.png", "generate_audio": False},
        )
        self.assertTrue(flf["generate_audio"])

        for bad_dur in (-1, 2, 3, 46):
            with self.assertRaises(ValueError):
                build_unified_video_body("happywan", prompt="x", duration=bad_dur)
        with self.assertRaises(ValueError):
            build_unified_video_body("happywan", prompt="x", duration=5, resolution="4K")
        with self.assertRaises(ValueError):
            build_unified_video_body(
                "happywan",
                prompt="x",
                duration=5,
                image_url="https://e.com/a.jpg",
                extra={"reference_images": ["https://e.com/b.jpg"]},
            )

        with self.assertRaises(ValueError):
            build_unified_video_body("seedance-2.5", prompt="x", duration=3)
        s25 = build_unified_video_body(
            "seedance-2.5",
            prompt="x",
            duration=5,
            image_url="https://e.com/a.png",
            extra={"metadata": {"content": [{"type": "image_url", "image_url": {"url": "https://e.com/a.png"}, "role": "first_frame"}]}},
        )
        self.assertNotIn("input_reference", s25)

        with self.assertRaises(ValueError):
            build_unified_video_body("MiniMax-H3", prompt="x", duration=5, resolution="4K")
        with self.assertRaises(ValueError):
            build_unified_video_body("MiniMax-H3", prompt="x", duration=16)
        with self.assertRaises(ValueError):
            build_unified_video_body("MiniMax-H3", prompt="x", duration=5, extra={"video_urls": ["https://e.com/v.mp4"]})
        h3_max = build_unified_video_body("MiniMax-H3-Max", prompt="x", duration=20, resolution="4K", ratio="16:9")
        self.assertEqual(h3_max["resolution"], "4K")


if __name__ == "__main__":
    unittest.main()
