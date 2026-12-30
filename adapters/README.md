# 1-Line Drop-In Migration Adapters (`fal.subscribe` · `replicate.run` · Unified `/v1/videos`)

Switch existing **`@fal-ai/client`** or **`replicate`** video & image pipelines to **ModelPop AI** with a **1-line import swap** — zero external dependencies, built-in async polling, automatic `$0` refund on failed jobs, and unified `POST /v1/videos` + `POST /v1/images/generations` routing across all live flagship models.

> **Live catalog & pricing:** [modelpop.dev/pricing](https://modelpop.dev/pricing) · **Video API Docs:** [modelpop.dev/docs/#/video](https://modelpop.dev/docs/#/video)

---

## 1. Migrate from `@fal-ai/client` in 1 Line (Node.js / TypeScript)

```diff
- import { fal } from "@fal-ai/client";
+ import { fal } from "./adapters/js/modelpop.mjs";

// Uses process.env.MODELPOP_API_KEY automatically
const result = await fal.subscribe("fal-ai/bytedance/seedance/v2.5/image-to-video", {
  input: {
    prompt: "Slow cinematic tracking shot of rain on neon Tokyo pavement, 35mm film",
    image_url: "https://example.com/start-frame.png",
    duration: "5",
    resolution: "720p",
    aspect_ratio: "16:9",
  },
  onQueueUpdate: (u) => console.log(u.status, u.progress),
});

console.log(result.data.video.url);
```

## 2. Migrate from `fal_client` / `replicate` in 1 Line (Python)

```diff
- import fal_client
+ from adapters.python.modelpop_adapters import fal_client

result = fal_client.subscribe(
    "fal-ai/bytedance/seedance/v2.5/text-to-video",
    arguments={
        "prompt": "Golden hour mist drifting over a quiet cedar forest lake",
        "duration": "5",
        "resolution": "720p",
        "aspect_ratio": "16:9",
    },
)
print(result["video"]["url"])
```

```diff
- import replicate
+ from adapters.python.modelpop_adapters import replicate

video_url = replicate.run(
    "wan-video/wan-3.0",
    input={"prompt": "Slow-motion espresso pouring into a clear glass cup", "duration": 5, "resolution": "720P"},
)
print(video_url)
```

---

## 3. Swap Any Video Model by Changing Only `model` (Unified `/v1/videos`)

Under the hood, ModelPop AI unifies **Seedance 2.5**, **Seedance 2.0**, **Wan 3.0**, **Grok Imagine Video 1.5**, and **MiniMax H3** behind one OpenAI-standard `POST /v1/videos` + `GET /v1/videos/{id}` interface (while still preserving native vendor passthrough endpoints if you ever need vendor-only options):

```js
import { generateVideo } from "./adapters/js/modelpop.mjs";

// Switch between "seedance-2.5", "seedance-2.0", "wan3.0-video", "wan3.0-video-prime",
// "grok-imagine-video-1.5", "MiniMax-H3", or "MiniMax-H3-Max" with zero code changes:
const clip = await generateVideo({
  model: "seedance-2.5",
  prompt: "Aerial drone glide over coastal cliffs at sunrise, 24fps film grain",
  duration: 5,
  resolution: "720p",
  ratio: "16:9",
});

console.log(clip.videoUrl);
```

---

## 4. Built-In Model Alias Mapping (Live ModelPop Canonical IDs)

You can pass either ModelPop's live canonical model ID directly **or** common `fal.ai` / `Replicate` / vendor IDs:

| External / Legacy ID | Live ModelPop Model ID | Endpoint Used |
| :--- | :--- | :--- |
| `fal-ai/bytedance/seedance/v2.5/*`, `doubao-seedance-2.5` | `seedance-2.5` | `POST /v1/videos` |
| `fal-ai/bytedance/seedance/v2.0/*`, `doubao-seedance-2.0` | `seedance-2.0` | `POST /v1/videos` |
| `fal-ai/wan/v3.0/*`, `wan-video/wan-3.0`, `wavespeedai/wan-3.0` | `wan3.0-video` | `POST /v1/videos` |
| `fal-ai/grok-imagine-video`, `grok-imagine-1.5-video-ext` | `grok-imagine-video-1.5` | `POST /v1/videos` |
| `fal-ai/minimax/video-01`, `fal-ai/minimax/hailuo-02/*` | `MiniMax-H3` / `MiniMax-H3-Max` | `POST /v1/videos` |
| `fal-ai/gpt-image-2.6`, `openai/gpt-image-2.6` | `gpt-image-2.6-sunburst` | `POST /v1/images/generations` |
| `fal-ai/gpt-image-2.6-flare` | `gpt-image-2.6-flare` | `POST /v1/images/generations` |
| `fal-ai/gpt-image-2.5` | `gpt-image-2.5-sunburst` | `POST /v1/images/generations` |
| `fal-ai/nano-banana-pro`, `gemini-3-pro-image-preview` | `nano-banana-pro` | `POST /v1/images/generations` |
| `fal-ai/nano-banana-2`, `gemini-3.1-flash-image-preview` | `nano-banana-2.1` | `POST /v1/images/generations` |
| `fal-ai/bytedance/seedream/v5`, `bytedance/seedream-5.5` | `Seedream5.5` | `POST /v1/images/generations` |
| `midjourney/v9`, `midjourney-v9` | `midjourney-imagine-v9` | `POST /v1/images/generations` |
| `midjourney/v8.2` / `midjourney/v7` | `midjourney-imagine-v8.2` / `midjourney-imagine-v7` | `POST /v1/images/generations` |
| `midjourney/imagine` | `midjourney-imagine` | `POST /generations` (async) |

---

## Run Adapter Unit Tests Locally

```bash
# Node.js 18+ (zero dependencies)
node --test adapters/js/modelpop.test.mjs

# Python 3.9+ (zero dependencies)
python -m unittest discover -s adapters/python -p "test_*.py" -v
```
