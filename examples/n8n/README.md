# n8n Ready-to-Import AI Image & Video Workflows (ModelPop AI)

Import `faceless-ai-video-pipeline.json` directly into **n8n** (`Workflows → Import from File`) to automate end-to-end keyframe image generation + image-to-video rendering using a single **ModelPop AI** API key (`$0` monthly fee, automatic `$0` refund on failed renders).

## Setup (60 Seconds)

1. Set the environment variable `MODELPOP_API_KEY="sk-your-key"` in your n8n instance (or replace `{{ $env.MODELPOP_API_KEY }}` in the HTTP Request header with an n8n Header Auth credential).
2. Import [`faceless-ai-video-pipeline.json`](./faceless-ai-video-pipeline.json).
3. Swap `image_model` and `video_model` in the **Set Creative Brief** node to any live model from [modelpop.dev/pricing](https://modelpop.dev/pricing):
   - **Batch Image:** `gpt-image-2.6-flare` (`$0.011/img` 1K/2K · `$0.015` 4K), `nano-banana-pro` (`$0.024–$0.0295/img`), or `midjourney-imagine-v8.2` (`$0.045/img` 1K, `--hd` native 2K `$0.056/img`, sync 4 separate HD images — no Discord bot).
   - **Video:** `magi-2` (`$0.072/s` 1080P native audio, 4–30s), `grok-imagine-video-1.5` (`$0.049/s` 720p), `wan3.0-video` (`$0.058/s` 720P), `MiniMax-H3` (`$0.037/s` 768P, 4–30s), or `seedance-2.5`.
4. Click **Test workflow**.

> Live pricing & full model specs: [https://modelpop.dev/pricing](https://modelpop.dev/pricing)
