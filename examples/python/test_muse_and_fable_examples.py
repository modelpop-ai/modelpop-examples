"""Offline unit tests for `muse_video_2_multimodal.py` and `claude_fable_5_2_adaptive.py` ($0 API cost)."""

from __future__ import annotations

import io
import json
import sys
import unittest
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import claude_fable_5_2_adaptive as fable  # noqa: E402
import muse_video_2_multimodal as muse  # noqa: E402


def _http_error(code: int, msg: str = "err") -> urllib.error.HTTPError:
    return urllib.error.HTTPError(
        url="https://modelpop.dev/v1/messages",
        code=code,
        msg=msg,
        hdrs=None,  # type: ignore[arg-type]
        fp=io.BytesIO(b"{}"),
    )


class TestMuseVideo2Multimodal(unittest.TestCase):
    def test_duration_bounds(self) -> None:
        muse.validate_muse2_params(4)
        muse.validate_muse2_params(30)
        for bad in (-1, 0, 3, 31, 5.5, True, False, "6"):
            with self.assertRaises(ValueError, msg=f"duration={bad!r} should fail"):
                muse.validate_muse2_params(bad)  # type: ignore[arg-type]

    def test_last_frame_requires_first_frame(self) -> None:
        with self.assertRaises(ValueError):
            muse.validate_muse2_params(6, last_frame="https://example.com/end.png")
        muse.validate_muse2_params(
            6,
            first_frame="https://example.com/start.png",
            last_frame="https://example.com/end.png",
        )

    def test_reference_count_limits(self) -> None:
        ok_imgs = [f"https://example.com/i{i}.png" for i in range(20)]
        ok_vids = [f"https://example.com/v{i}.mp4" for i in range(5)]
        ok_auds = [f"https://example.com/a{i}.mp3" for i in range(5)]
        muse.validate_muse2_params(6, images=ok_imgs, videos=ok_vids, audios=ok_auds)

        with self.assertRaises(ValueError):
            muse.validate_muse2_params(6, images=ok_imgs + ["https://example.com/extra.png"])
        with self.assertRaises(ValueError):
            muse.validate_muse2_params(6, videos=ok_vids + ["https://example.com/extra.mp4"])
        with self.assertRaises(ValueError):
            muse.validate_muse2_params(6, audios=ok_auds + ["https://example.com/extra.mp3"])

    def test_rejects_inline_data_and_http_urls(self) -> None:
        with self.assertRaises(ValueError):
            muse.validate_muse2_params(6, first_frame="data:image/png;base64,iVBORw0KGgo=")
        with self.assertRaises(ValueError):
            muse.validate_muse2_params(6, images=["http://example.com/a.png"])
        with self.assertRaises(ValueError):
            muse.validate_muse2_params(6, videos=["ftp://example.com/v.mp4"])

    def test_build_download_headers_auth_strip(self) -> None:
        self.assertEqual(
            muse.build_download_headers("https://modelpop.dev/v1/videos/t1/content", "sk-secret"),
            {"Authorization": "Bearer sk-secret"},
        )
        self.assertEqual(
            muse.build_download_headers("https://cdn.modelpop.dev/v1/media/o/abc.mp4", "sk-secret"),
            {"Authorization": "Bearer sk-secret"},
        )
        self.assertEqual(
            muse.build_download_headers("https://cdn.example.com/out.mp4", "sk-secret"),
            {},
        )
        self.assertEqual(
            muse.build_download_headers("http://modelpop.dev/v1/videos/t1/content", "sk-secret"),
            {},
        )
        self.assertEqual(
            muse.build_download_headers("https://evil-modelpop.dev/out.mp4", "sk-secret"),
            {},
        )

    def test_completed_with_error_object_raises(self) -> None:
        def fake_req(method: str, url: str, **kwargs):
            return {"id": "vid_123", "status": "completed", "error": {"message": "moderation blocked"}}

        with self.assertRaises(RuntimeError) as ctx:
            muse.generate_muse_video_2(
                "test prompt",
                api_key="sk-test",
                duration=6,
                request_fn=fake_req,
                download_fn=lambda *a, **kw: (_ for _ in ()).throw(AssertionError("should not download")),
            )
        self.assertIn("moderation blocked", str(ctx.exception))

    def test_timeout_raises_explicitly(self) -> None:
        ticks = iter([0.0, 500.0, 1300.0])

        def fake_req(method: str, url: str, **kwargs):
            return {"id": "vid_slow", "status": "processing"}

        with self.assertRaises(TimeoutError):
            muse.generate_muse_video_2(
                "test prompt",
                api_key="sk-test",
                duration=6,
                timeout_s=1260.0,
                request_fn=fake_req,
                download_fn=lambda *a, **kw: None,
                sleep_fn=lambda s: None,
                clock_fn=lambda: next(ticks),
            )

    def test_transient_poll_error_recovers_and_strips_cdn_auth(self) -> None:
        calls = {"n": 0}
        downloaded: dict[str, object] = {}
        seen_post_headers: dict[str, str] = {}

        def fake_req(method: str, url: str, **kwargs):
            if method == "POST":
                seen_post_headers.update(kwargs["headers"])
                return {"id": "vid_ok", "status": "queued"}
            calls["n"] += 1
            if calls["n"] == 1:
                raise json.JSONDecodeError("bad json", "{", 0)
            if calls["n"] == 2:
                raise urllib.error.URLError("transient reset")
            return {
                "id": "vid_ok",
                "status": "completed",
                "video": {"url": "https://cdn.thirdparty.example/vid_ok.mp4"},
            }

        def fake_dl(url: str, out_path: str, **kwargs):
            downloaded["url"] = url
            downloaded["headers"] = kwargs["headers"]

        res = muse.generate_muse_video_2(
            "sunrise cliffs",
            api_key="sk-test",
            duration=6,
            idempotency_key="shot-001",
            request_fn=fake_req,
            download_fn=fake_dl,
            sleep_fn=lambda s: None,
        )
        self.assertEqual(seen_post_headers["Idempotency-Key"], "shot-001")
        self.assertEqual(res["task_id"], "vid_ok")
        self.assertEqual(downloaded["url"], "https://cdn.thirdparty.example/vid_ok.mp4")
        self.assertEqual(downloaded["headers"], {})

    def test_multimodal_payload_contract(self) -> None:
        seen_payload: dict[str, object] = {}
        first = "https://example.com/start.png"
        last = "https://example.com/end.png"
        imgs = ["https://example.com/ref1.png", "https://example.com/ref2.png"]
        vids = ["https://example.com/cam.mp4"]
        auds = ["https://example.com/sfx.mp3"]

        def fake_req(method: str, url: str, **kwargs):
            if method == "POST":
                seen_payload.update(kwargs["payload"])
                return {"id": "vid_contract", "status": "completed", "video": {"url": "https://cdn.example.com/out.mp4"}}
            raise AssertionError(f"unexpected {method} {url}")

        muse.generate_muse_video_2(
            "camera orbit",
            api_key="sk-test",
            duration=6,
            generate_audio=False,
            first_frame=first,
            last_frame=last,
            images=imgs,
            videos=vids,
            audios=auds,
            request_fn=fake_req,
            download_fn=lambda *a, **kw: None,
        )
        self.assertEqual(seen_payload["model"], "muse-video-2")
        self.assertEqual(seen_payload["resolution"], "720P")
        self.assertEqual(seen_payload["duration"], 6)
        self.assertEqual(seen_payload["seconds"], "6")
        self.assertIs(seen_payload["generate_audio"], False)
        self.assertEqual(seen_payload["first_frame"], first)
        self.assertEqual(seen_payload["last_frame"], last)
        self.assertEqual(seen_payload["images"], imgs)
        self.assertEqual(seen_payload["videos"], vids)
        self.assertEqual(seen_payload["audios"], auds)
        self.assertNotIn("video_urls", seen_payload)
        self.assertNotIn("audio_urls", seen_payload)

    def test_poll_retries_502_but_fails_fast_on_401(self) -> None:
        # 502 transient gateway error during poll should recover cleanly
        calls = {"n": 0}

        def fake_req_502(method: str, url: str, **kwargs):
            if method == "POST":
                return {"id": "vid_502", "status": "queued"}
            calls["n"] += 1
            if calls["n"] == 1:
                raise _http_error(502, "Bad Gateway")
            return {"id": "vid_502", "status": "completed", "video": {"url": "https://cdn.example.com/ok.mp4"}}

        res = muse.generate_muse_video_2(
            "retry 502",
            api_key="sk-test",
            duration=6,
            request_fn=fake_req_502,
            download_fn=lambda *a, **kw: None,
            sleep_fn=lambda s: None,
        )
        self.assertEqual(res["task_id"], "vid_502")
        self.assertEqual(calls["n"], 2)

        # 401/404 during poll must NOT spin for 21 minutes — raise immediately
        poll_calls = {"n": 0}

        def fake_req_401(method: str, url: str, **kwargs):
            if method == "POST":
                return {"id": "vid_401", "status": "queued"}
            poll_calls["n"] += 1
            raise _http_error(401, "Unauthorized")

        with self.assertRaises(urllib.error.HTTPError) as ctx:
            muse.generate_muse_video_2(
                "fail fast 401",
                api_key="sk-test",
                duration=6,
                request_fn=fake_req_401,
                download_fn=lambda *a, **kw: None,
                sleep_fn=lambda s: None,
            )
        self.assertEqual(ctx.exception.code, 401)
        self.assertEqual(poll_calls["n"], 1)


class TestClaudeFable52Adaptive(unittest.TestCase):
    def test_primary_success(self) -> None:
        seen: list[str] = []

        def fake_post(url: str, *, headers, payload, timeout):
            seen.append(payload["model"])
            return {"content": [{"type": "text", "text": "ok"}], "usage": {"input_tokens": 10}}

        model_used, data = fable.ask_claude_with_fallback(
            "hello",
            system="sys",
            api_key="sk-test",
            cache_ttl="1h",
            post_fn=fake_post,
        )
        self.assertEqual(model_used, "claude-fable-5-2")
        self.assertEqual(seen, ["claude-fable-5-2"])
        self.assertEqual(data["content"][0]["text"], "ok")

    def test_retries_fallback_on_429_and_503(self) -> None:
        for code in (429, 503):
            seen: list[str] = []

            def fake_post(url: str, *, headers, payload, timeout, _code=code):
                seen.append(payload["model"])
                if len(seen) == 1:
                    raise _http_error(_code)
                return {"content": [{"type": "text", "text": "fallback ok"}]}

            model_used, data = fable.ask_claude_with_fallback(
                "hello",
                system="sys",
                api_key="sk-test",
                post_fn=fake_post,
            )
            self.assertEqual(model_used, "claude-opus-5-6")
            self.assertEqual(seen, ["claude-fable-5-2", "claude-opus-5-6"])
            self.assertEqual(data["content"][0]["text"], "fallback ok")

    def test_reraises_400_without_fallback(self) -> None:
        seen: list[str] = []

        def fake_post(url: str, *, headers, payload, timeout):
            seen.append(payload["model"])
            raise _http_error(400, "Bad Request")

        with self.assertRaises(urllib.error.HTTPError) as ctx:
            fable.ask_claude_with_fallback("hello", system="sys", api_key="sk-test", post_fn=fake_post)
        self.assertEqual(ctx.exception.code, 400)
        self.assertEqual(seen, ["claude-fable-5-2"])


if __name__ == "__main__":
    unittest.main()
