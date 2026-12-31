# ModelPop AI (ModelPopAI) — Unified AI API Examples

[![ModelPop AI - One API for Seedance 2.6 4K, Kling 4.5 & 50+ AI models | Product Hunt](https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1369332&theme=light)](https://www.producthunt.com/products/modelpop-ai?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-modelpop-ai)

> **One API key, prepaid USD pay-as-you-go from $5 (Visa / Mastercard / AMEX / Apple Pay / Google Pay / Alipay / WeChat Pay + local wallets), $0 monthly subscription, 0% top-up fee, automatic $0 refunds on failed image/video jobs.**  
> **Language:** English | [简体中文 (Chinese Guide)](./README.zh-CN.md)  
> Official site: [ModelPop AI (ModelPopAI)](https://modelpop.dev/) · [**Web AI Studio (Live Browser Generator)**](https://modelpop.dev/studio) · [Live Pricing (58 Models · 12 Providers)](https://modelpop.dev/pricing) · [Midjourney V9 (`$0.049` 1K · `$0.075` 2K)](https://modelpop.dev/pricing/midjourney-imagine-v9) · [Meta Muse Video 2.0 (`$0.032/s`)](https://modelpop.dev/pricing/muse-video-2) · [Claude Fable 5.2 (`-69%`)](https://modelpop.dev/pricing/claude-fable-5-2) · [110 Verified Prompts & 13 API Hubs](https://modelpop.dev/prompts) · [`claude-opus-5-6-api`](https://github.com/modelpop-ai/claude-opus-5-6-api) · [`gpt-6-3-astra-api`](https://github.com/modelpop-ai/gpt-6-3-astra-api) · [`seedance-2-6-api`](https://github.com/modelpop-ai/seedance-2-6-api) · [`kling-4-5-api`](https://github.com/modelpop-ai/kling-4-5-api) · [`minimax-h3-api`](https://github.com/modelpop-ai/minimax-h3-api) · [`magi-2-api`](https://github.com/modelpop-ai/magi-2-api) · [`happywan-api`](https://github.com/modelpop-ai/happywan-api) · [`midjourney-rest-api`](https://github.com/modelpop-ai/midjourney-rest-api) · [`nano-banana-3-api`](https://github.com/modelpop-ai/nano-banana-3-api) · [Seedance 2.6 vs Kling 4.5 Guide](https://modelpop.dev/blog/seedance-2-6-vs-kling-4-5-api-pricing-guide-2026) · [Claude 5.6 Migration Guide](https://modelpop.dev/blog/claude-opus-5-6-vs-sonnet-5-6-api-pricing-migration-2026) · [Product Hunt Launch](https://www.producthunt.com/products/modelpop-ai) · [API Docs](https://modelpop.dev/docs/) · [llms.txt](https://modelpop.dev/llms.txt) · [Wallet Top-Up](https://modelpop.dev/wallet)

**ModelPop AI** is an independent, **pay-as-you-go OpenAI-, Anthropic-, and Gemini-compatible unified multimodal AI API gateway** offering curated frontier text, image, and video models behind a single USD wallet — including **Claude Fable 5.2 (`$2.48/$12.40`), Claude Opus 5.6 & Claude Sonnet 5.6 (1M context, 128K output, adaptive thinking, `-69%` vs official)**, **GPT-6.3 Astra**, **Meta Muse Video 2.0 (`muse-video-2`, `$0.032/s`, `-60%` vs Meta official, 20 imgs/5 videos/5 audios `$0` extra, 2-tier redundancy)**, **Seedance 2.6 / 2.6-Flash (full Omni-Ref incl. `@Video1` + native 4K, 3-tier redundancy)**, **Kling 4.5 Preview (`1080P` 4–45s continuous shots, 2-tier redundancy)**, **Sand AI Magi-2 (`magi-2`)**, **MiniMax-H3 / H3-Max**, **Seedance 2.5 (Flash, Standard & Native 4K CN)**, **GPT Image 2.6 (Flare & Sunburst)**, **Nano Banana Pro / 2.1 / 3**, **Alibaba HappyWan (Wan 4)**, **Wan 3.0**, **Grok Imagine Video 1.5**, and **Midjourney V9 / V8.2 / V7 / Imagine (no Discord)**.

- **Base URL:** `https://modelpop.dev/v1` (Anthropic `/v1/messages`, Gemini `/v1beta/models/...`, MiniMax `/v2/video_generation`)
- **Authentication:** `Authorization: Bearer <MODELPOP_API_KEY>` (or `x-api-key` for `/v1/messages`, `x-goog-api-key` for `/v1beta/models/...`)
- **Billing:** One-time prepaid USD credit packs starting from **`$5`** (`$5`, `$20`, `$50`, `$100`; `1 USD = 500,000 credits`) via **Waffo Pancake Merchant of Record** (**Visa, Mastercard, AMEX, JCB, Apple Pay, Google Pay, Alipay, WeChat Pay, PayPay, KakaoPay, Pix & more**). Zero monthly subscription, `0%` top-up fee, non-expiring credits; consumed API credits are non-refundable while remaining unused prepaid balance is refundable within 14 calendar days ([Refund Policy](https://modelpop.dev/refund-policy)).
- **Reliability & Privacy:** Native `Idempotency-Key` header on all media POSTs (`24h` cached replay at `$0` duplicate charge) · Automatic `$0` refund on failed media generation jobs (live ledger proof: [`/api/public/reliability`](https://modelpop.dev/api/public/reliability) · [90-Day Independent Status](https://modelpop-ai.github.io/status/)) · No gateway media archiving or model training · Optional Enterprise ZDR routing & DPA · Mandatory automated content safety moderation ([AUP](https://modelpop.dev/aup)).

---

## Verified 2026 Unit-Cost Highlights

All prices below match the live catalog at [`https://modelpop.dev/api/pricing`](https://modelpop.dev/api/pricing) (and daily open-source tracker at [modelpop-ai/benchmarks](https://github.com/modelpop-ai/benchmarks)):

| Model | Modality | ModelPop Live Price (USD) | $10 Prepaid Yield | Primary Endpoint |
| :--- | :--- | :--- | :--- | :--- |
| `gpt-6.3-astra` | LLM | **`$1.80` in / `$9.00` out / `$0.09` cache** per 1M (`-77.5%` vs `$8/$40` official) | **~2.78M tokens** (3:1 blend) | `POST /v1/chat/completions` & `/v1/responses` |
| `claude-fable-5-2` / `opus-5-6` / `sonnet-5-6` | LLM | Fable 5.2 `$2.48/$12.40` · Opus 5.6 `$1.25/$6.25` · Sonnet 5.6 `$0.62/$3.10` per 1M (`1M` ctx, `128K` out, `-69%` vs official) | **~2.0M–8.1M tokens** (3:1) | `POST /v1/messages` & `/v1/chat/completions` |
| `gemini-4-argon` / `deepseek-v4.1-flash` | LLM | Argon `$0.52/$2.60` (`-87%`) · DeepSeek Flash `$0.08/$0.32` per 1M | **~9.6M–71.4M tokens** (3:1) | `POST /v1/chat/completions` |
| `muse-video-2` (Meta Muse Video 2.0) | Video | **`$0.032/s`** (`$0.16/5s`, `720P` `4–30s`, toggleable native audio, up to 20 imgs/5 videos/5 audios `$0` extra, `-60%` vs Meta `$0.08/s` & `-20%` vs fal `$0.04/s`) | **~62 clips** (5s 720P) | `POST /v1/videos` |
| `magi-2` (Sand AI 1080p) | Video | **`$0.072/s`** (`$0.36/5s`, native 1080p audio-video, integer `4–30s`, up to 10 imgs / 5 videos / 5 audios, `-10%` vs official & `-28%` vs fal.ai) | **~27 clips** (5s 1080P) | `POST /v1/videos` |
| `MiniMax-H3` / `MiniMax-H3-Max` | Video | H3: 768P `$0.037/s` · 1080P `$0.049/s` · 2K `$0.061/s` (`4–15s`, **up to 9 ref imgs free**, no ref video) · H3-Max: `$0.076–$0.144/s` (`768P`–`4K`, `4–30s`, first 5 imgs free, ref video billed per input second at output rate) | **~54 clips** (H3 768P 5s) | `POST /v2/video_generation` & `/v1/videos` |
| `seedance-2.5-flash` | Video | `$5.50/1M` tokens (**`~$0.119/s` 720p**, `~$0.594/5s`; 480p/720p max, `-21.4%` vs BytePlus Flash) | **~16 clips** (5s 720p) | `POST /v1/videos` |
| `seedance-2.5-cn` / `seedance-2.5` | Video | CN: 720p **`~$0.156/s`** (`$7.2/1M`) · **Native 4K `~$0.62/s`** (`3840x2160` H.264, `$3.2/1M`) · Std: 720p **`~$0.181/s`** (`$8.4/1M`) | **~12 clips** (5s 720p) / **~3** (5s 4K) | `POST /v1/videos` |
| `grok-imagine-video-1.5` / `wan3.0-video` | Video | Grok 1.5: 480p `$0.029/s` · 720p `$0.049/s` (`$0.245/5s`) · Wan 3.0: 720P `$0.058/s` (`$0.29/5s`) | **~34–40 clips** (5s 720p) | `POST /v1/videos/generations` & `/v1/videos` |
| `happywan` (Alibaba Wan 4) | Video | 480P `$0.028/s` · 720P `$0.056/s` (`$0.28/5s`) · 1080P `$0.112/s` (`4–45s` int, native audio `$0` extra, up to 50 ref images / 70 total ref assets; ref/edit input video billed per second at output rate) | **~35 clips** (5s 720P) | `POST /v1/videos` |
| `gpt-image-2.6-flare` / `sunburst` | Image | Flare **`$0.011`** (1K/2K), **`$0.015`** (4K) · Sunburst **`$0.012`** (1K/2K), **`$0.016`** (4K) (`79%–90%` off) | **~909 images** (Flare) | `POST /v1/images/generations` |
| `nano-banana-2.1` / `nano-banana-pro` | Image | 2.1: **`$0.018`** (1K/2K), **`$0.022`** (4K) · Pro: **`$0.024`** (1K), **`$0.027`** (2K), **`$0.0295`** (4K) | **~416–555 images** (1K/2K) | `POST /v1/images/generations` |
| `nano-banana-3` | Image | 1K/2K `$0.019/img` · 4K `$0.024/img` (43%–82% off Google/WaveSpeedAI/fal.ai; transparency, 14 refs) | **~526 (1K/2K) / ~416 (4K)** | `POST /v1/images/generations` & `/edits` |
| `midjourney-imagine-v9` | Image | Sync **4 pre-split zero-watermark PNGs/call** (No Discord): **`$0.049/img × 4 = $0.196/call`** 1K (`--thinking` & `--q 2` `$0` extra) · **`$0.075/img × 4 = $0.300/call`** native 2K `--hd`; omit `n` or `n=1`/`n=4`; up to 4 ref imgs; `4K` rejected at `$0` | **~51 calls / ~204 PNGs (1K) · ~33 calls / ~132 PNGs (2K)** | `POST /v1/images/generations` (sync) |
| `midjourney-imagine` | Image | `$0.045` flat / 4-image async grid (No Discord) | **222 grids (888 images)** | `POST /generations` (async) |
| `midjourney-imagine-v8.2` / `v7` | Image | Sync 4-image calls: 1K `$0.045/img × 4` (**`$0.18/call`**) · V8.2 `--hd` 2K `$0.056/img × 4` (**`$0.224/call`**); V7 does **not** support `--hd`/`--cref`/`--stop` (HTTP 400, `$0`) | **55 calls (220 images)** | `POST /v1/images/generations` (sync) |

See the full live catalog at [modelpop.dev/pricing](https://modelpop.dev/pricing) or machine-readable [llms.txt](https://modelpop.dev/llms.txt).

## Verified Model Prompt & Production API Spec Hubs (110 Recipes · 13 Hubs)

Every per-model hub below includes real playable demos/outputs, copy-ready cURL & Python payloads, API parameter guardrails, and clean `Accept: text/markdown` responses ([browse full library](https://modelpop.dev/prompts)):

| Model Family | Prompt & API Spec Hub | ModelPop Live Rate |
| :--- | :--- | :--- |
| **ByteDance Seedance 2.6 & 2.6-Flash** | [modelpop.dev/prompts/model/seedance-2.6](https://modelpop.dev/prompts/model/seedance-2.6) | `$0.189 / $0.429 / $0.719/s` (Native 4K + Omni-Ref, 3-tier) |
| **Kling 4.5 Preview (45s 1080P)** | [modelpop.dev/prompts/model/kling-4.5](https://modelpop.dev/prompts/model/kling-4.5) | `$0.149/s` flat (`4–45s` stereo, 2-tier) |
| **Sand AI Magi-2** | [modelpop.dev/prompts/model/magi-2](https://modelpop.dev/prompts/model/magi-2) | `$0.072/s` (1080P native audio-video, `4–30s`) |
| **Alibaba HappyWan (Wan 4)** | [modelpop.dev/prompts/model/happywan](https://modelpop.dev/prompts/model/happywan) | `$0.028 / $0.056 / $0.112/s` (`4–45s`, audio `$0`) |
| **Google Nano Banana (3 / Pro / 2.1)** | [modelpop.dev/prompts/model/nano-banana](https://modelpop.dev/prompts/model/nano-banana) | `$0.018–$0.0295/img` (Native 1K/2K/4K, 14 refs) |
| **ByteDance Seedance 2.5** | [modelpop.dev/prompts/model/seedance-2.5](https://modelpop.dev/prompts/model/seedance-2.5) | `~$0.119/s` Flash · `~$0.622/s` Native 4K CN |
| **GPT Image 2.6 (Flare & Sunburst)** | [modelpop.dev/prompts/model/gpt-image-2.6](https://modelpop.dev/prompts/model/gpt-image-2.6) | `$0.011–$0.016/img` (`79%–90%` off) |
| **MiniMax-H3 & H3-Max** | [modelpop.dev/prompts/model/minimax-h3](https://modelpop.dev/prompts/model/minimax-h3) | `$0.037–$0.061/s` (768P–2K, 9 free refs) · `$0.144/s` 4K |
| **Wan 3.0 & Grok 1.5** | [wan-3.0](https://modelpop.dev/prompts/model/wan-3.0) · [grok-1.5](https://modelpop.dev/prompts/model/grok-1.5) | `$0.029–$0.116/s` · `$0.029–$0.088/s` |
| **Seedream 5.5 & Midjourney REST** | [seedream-5.5](https://modelpop.dev/prompts/model/seedream-5.5) · [midjourney](https://modelpop.dev/prompts/model/midjourney) | `$0.017–$0.029` · V9 `$0.049/$0.075` · `$0.045/grid` / `$0.18–$0.224` |
| **Frontier Coding & Agent LLMs** | [modelpop.dev/prompts/model/llm-agents](https://modelpop.dev/prompts/model/llm-agents) | Astra `$1.80/$9` · Opus 5.6/5.5 `$1.25/$6.25` |

---

## Quickstart & Flagship Pain-Point Recipes

1. Sign up and create an API key at [modelpop.dev](https://modelpop.dev) (starts from `$5` prepaid, `$0/mo`).
2. Export your key:

```bash
export MODELPOP_API_KEY="sk-your-key-here"
```

### 1. GPT-6.3 Astra API Pricing & Drop-In Migration (`gpt-6.3-astra` — Save 77.5%, Avoid 272k Cliff)

Run `gpt-6.3-astra` at **`$1.80` input / `$9.00` output / `$0.09` cached read per 1M** (`77.5%` below OpenAI's `$8/$40`, avoiding OpenRouter's `+5.5%` credit fee and official `>272k` `$16/$60` cliff). Use one of the 5 valid `reasoning_effort` values (`low`, `medium`, `high`, `xhigh`, `max`) and stream long coding outputs:

```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["MODELPOP_API_KEY"], base_url="https://modelpop.dev/v1")

resp = client.chat.completions.create(
    model="gpt-6.3-astra",
    reasoning_effort="medium",
    max_completion_tokens=1024,
    messages=[{"role": "user", "content": "Explain unified AI API gateways in 2 sentences."}],
)
print(resp.choices[0].message.content)
```

*(Runnable streaming + cost-tracker script: [`examples/python/gpt_6_3_astra_migration.py`](./examples/python/gpt_6_3_astra_migration.py) · Full migration & HTTP 400 breaking-change guide: [GPT-6.3 Astra API Pricing & Migration Guide (2026)](https://modelpop.dev/blog/gpt-6-3-astra-api-pricing-migration-guide-2026) · [Live Pricing](https://modelpop.dev/pricing/gpt-6.3-astra))*

### 2. MiniMax-H3 Video API (`$0.037–$0.061/s`, Up to 9 Free Reference Images)

Predictable per-second video billing (`768P $0.037/s`, `1080P $0.049/s`, `2K $0.061/s`) with **all up to 9 reference images billed at `$0` extra** and automatic `$0` failure refunds (need native 4K? Switch `model` to `MiniMax-H3-Max`):

```bash
curl -X POST https://modelpop.dev/v2/video_generation \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "MiniMax-H3",
    "content": [{"type": "text", "text": "Wide tracking shot of a sailboat cutting through calm indigo water at sunset, natural lens flare"}],
    "resolution": "1080P",
    "duration": 6,
    "ratio": "16:9"
  }'
# Poll: GET https://modelpop.dev/v2/query/video_generation/<TASK_ID>
```

*(Runnable async polling scripts: [`examples/python/minimax_h3_video.py`](./examples/python/minimax_h3_video.py) · [`examples/node/minimax_h3_video.mjs`](./examples/node/minimax_h3_video.mjs) · Full guide: [MiniMax-H3 Video API Guide](https://modelpop.dev/blog/how-to-use-minimax-h3-api) · [Live Pricing](https://modelpop.dev/pricing/MiniMax-H3))*

### 3. Nano Banana Pro & Nano Banana 2.1 Image API (`$0.018–$0.0295`, Native 1K/2K/4K)

Generate native 1K, 2K, or 4K images over standard `POST /v1/images/generations` — `nano-banana-2.1` (`$0.018` 1K/2K · `$0.022` 4K) for high-throughput assets and `nano-banana-pro` (`$0.024` 1K · `$0.027` 2K · `$0.0295` 4K) for hero quality:

```bash
curl https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "nano-banana-pro",
    "prompt": "Architectural exterior of a minimalist cedar and glass cabin overlooking a misty fjord at dawn, 35mm medium format",
    "resolution": "4K",
    "n": 1
  }'
```

*(Runnable script: [`examples/python/nano_banana_pro_and_2_1.py`](./examples/python/nano_banana_pro_and_2_1.py) · Live pricing: [Nano Banana Pro](https://modelpop.dev/pricing/nano-banana-pro) · [Nano Banana 2.1](https://modelpop.dev/pricing/nano-banana-2.1) · [Nano Banana Pricing Audit](https://modelpop.dev/blog/nano-banana-3-api-pricing-comparison-guide-2026))*

### 4. GPT Image 2.6 Cheap Batch API (`gpt-image-2.6-flare` `$0.011` & `sunburst` `$0.012`)

Save **79%–90%** on high-volume 1K/2K/4K image generation (`Flare`: `$0.011` 1K/2K · `$0.015` 4K; `Sunburst`: `$0.012` 1K/2K · `$0.016` 4K) using standard OpenAI image syntax:

```bash
curl https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-image-2.6-flare",
    "prompt": "Minimalist studio product photography of a matte cobalt ceramic coffee mug on warm limestone, soft morning light",
    "resolution": "2K",
    "n": 1
  }'
```

*(Runnable batch scripts: [`examples/python/gpt_image_2_6_batch.py`](./examples/python/gpt_image_2_6_batch.py) · [`examples/node/gpt_image_2_6_batch.mjs`](./examples/node/gpt_image_2_6_batch.mjs) · Full guide: [GPT Image 2.6 API Guide](https://modelpop.dev/blog/how-to-use-gpt-image-2-6-api) · [Live Pricing](https://modelpop.dev/pricing/gpt-image-2.6-flare))*

### 5. Seedance 2.5 Flash (`~$0.119/s`) & Self-Serve Native 4K (`~$0.62/s`) Video API

Iterate motion cheaply on `seedance-2.5-flash` (`~$0.119/s` at 720p, `~$0.594/5s`) and render final hero masters on `seedance-2.5-cn` (`~$0.156/s` at 720p, or self-serve verified native `3840x2160` H.264 4K at `~$0.62/s` — no enterprise sales form required), with automatic `$0` refunds on moderation-blocked or failed runs:

```bash
curl -X POST https://modelpop.dev/v1/videos \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: seedance-shot-001" \
  -d '{
    "model": "seedance-2.5-flash",
    "prompt": "Commercial macro tracking shot of espresso crema pouring into a crystal glass, warm rim light, 24fps",
    "seconds": "5",
    "metadata": {"resolution": "720p", "ratio": "16:9"}
  }'
# Poll: GET https://modelpop.dev/v1/videos/<TASK_ID> (switch model to "seedance-2.5-cn" & resolution "4k" for native 4K)
```

*(Runnable two-stage Flash → Native 4K pipeline: [`examples/python/seedance_2_5_flash_and_4k.py`](./examples/python/seedance_2_5_flash_and_4k.py) · Full benchmarks: [Cheapest AI Video Generation API (2026)](https://modelpop.dev/blog/cheapest-ai-video-generation-api-2026) · [Seedance 2.5 Global vs CN Docs](https://modelpop.dev/docs/compare/seedance-2-5-international-vs-cn.html))*

### 6. Midjourney API Without Discord (`midjourney-imagine-v9`, V8.2, V7 & Async Grid)

Call Midjourney directly over REST without Discord bots or monthly seats:

```bash
# Sync Midjourney V9 (4 pre-split zero-watermark PNGs/call: $0.049×4 = $0.196 1K incl. --thinking & --q 2 at $0; $0.075×4 = $0.300 native 2K --hd)
curl --fail-with-body --max-time 300 https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: mj-v9-001" \
  -d '{
    "model": "midjourney-imagine-v9",
    "prompt": "Minimalist Scandinavian architectural studio bathed in golden morning light, warm oak furniture, linen textures, 35mm editorial photography --ar 16:9 --thinking"
  }'

# Sync Midjourney V8.2 (4 separate images/call: $0.18 1K or $0.224 --hd 2K)
curl --fail-with-body --max-time 300 https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "midjourney-imagine-v8.2",
    "prompt": "Minimalist Scandinavian architectural studio bathed in golden morning light, warm oak furniture, linen textures, 35mm editorial photography --ar 16:9 --stylize 250"
  }'
```

*(Note: Sync `midjourney-imagine-v9` returns **4 pre-split zero-watermark PNGs per call** at `$0.049/img × 4 = $0.196/call` 1K (`--thinking` & `--q 2` at `$0` extra) or `$0.075/img × 4 = $0.300/call` native 2K `--hd`, accepts omit `n` or `n=1`/`n=4` and up to 4 reference images, and rejects `4K` or invalid `n` with HTTP 400 at `$0`; sync `midjourney-imagine-v8.2` returns 4 separate images per call at `$0.18/call` 1K or `$0.224/call` `--hd` 2K; `midjourney-imagine-v7` is 1K only and rejects `--hd`, `--cref`, and `--stop` with HTTP 400 at `$0` charge; async `midjourney-imagine` bills `$0.045` flat per 4-image grid — `47%` below `$0.085` third-party grid proxies. Live V9 pricing & guides: [Midjourney V9 Pricing](https://modelpop.dev/pricing/midjourney-imagine-v9) · [Midjourney V9 vs V8.2 Audit](https://modelpop.dev/blog/midjourney-v9-vs-v8-2-rest-api-without-discord-2026) · [Midjourney V8.2 vs V7 REST API Without Discord (2026)](https://modelpop.dev/blog/midjourney-v8-2-vs-v7-rest-api-without-discord-2026) · [Midjourney Async REST Guide](https://modelpop.dev/blog/midjourney-api-without-discord-pricing-2026))*

---

## Repository Structure

```text
adapters/
├── README.md                              # 1-line fal.subscribe() & replicate.run() migration guide
├── js/
│   ├── modelpop.mjs                       # Zero-dependency JS/TS unified /v1/videos + fal/Replicate shims
│   ├── modelpop.d.ts                      # Full TypeScript definitions
│   └── modelpop.test.mjs                  # Automated Node.js unit tests
└── python/
    ├── modelpop_adapters.py               # Zero-dependency Python unified /v1/videos + fal_client/replicate shims
    └── test_modelpop_adapters.py          # Automated Python unittest suite
examples/
├── curl/
│   └── quickstart.sh                      # GPT-6.3 Astra, GPT Image 2.6, Midjourney & video cURL examples
├── python/
│   ├── requirements.txt
│   ├── muse_video_2_multimodal.py         # Meta Muse Video 2.0 ($0.032/s, 20 imgs/5 vids/5 auds free) bounded poll
│   ├── claude_fable_5_2_adaptive.py       # Claude Fable 5.2 ($2.48/$12.40, -69%) adaptive + Opus 5.6 fallback
│   ├── claude_opus_5_6_adaptive.py        # Claude Opus 5.6 ($1.25/$6.25, -69%) adaptive + prompt caching
│   ├── test_muse_and_fable_examples.py    # Offline unittest suite ($0 API cost)
│   ├── gpt_6_3_astra_migration.py         # GPT-6.3 Astra ($1.80/$9.00, -77.5%) streaming + cost tracker
│   ├── minimax_h3_video.py                # MiniMax-H3 ($0.037-$0.061/s, 9 free ref imgs) async polling
│   ├── nano_banana_pro_and_2_1.py         # Nano Banana Pro ($0.024) & 2.1 ($0.018) native 1K/2K/4K
│   ├── gpt_image_2_6_batch.py             # GPT Image 2.6 Flare ($0.011) & Sunburst ($0.012) batch runner
│   ├── seedance_2_5_flash_and_4k.py       # Seedance 2.5 Flash (~$0.119/s) -> Native 4K CN (~$0.62/s) pipeline
│   ├── happywan_vs_seedance_router.py     # HappyWan (Wan 4) + Seedance 2.5 hybrid production video router
│   ├── nano_banana_3_edit_and_4k.py       # Nano Banana 3 2K/4K 14-ref edit script
│   ├── chat_openai.py                     # OpenAI Python SDK quickstart (gpt-6.3-astra)
│   ├── image_generation.py                # gpt-image-2.6-flare minimal request
│   ├── midjourney_imagine.py              # midjourney-imagine 4-image grids (no Discord)
│   └── video_generation.py                # grok-imagine-video-1.5 / wan3.0-video
├── node/
│   ├── package.json
│   ├── chat_openai.mjs                    # OpenAI Node SDK quickstart (gpt-6.3-astra)
│   ├── minimax_h3_video.mjs               # Zero-dependency MiniMax-H3 async video polling (Node 20+)
│   ├── gpt_image_2_6_batch.mjs            # Zero-dependency GPT Image 2.6 batch runner (Node 20+)
│   ├── image_generation.mjs               # Image generation via fetch
│   ├── midjourney_imagine.mjs             # Midjourney 4-image grid via fetch (no Discord)
│   └── video_generation.mjs               # Async video generation via fetch
├── integrations/
│   ├── claude-code-cursor-dify.md         # Claude Code, Cursor, Cline, Dify, Open WebUI & LobeChat
│   ├── langchain_chat.py                  # LangChain ChatOpenAI drop-in example (gpt-6.3-astra)
│   └── vercel_ai_sdk.ts                   # Vercel AI SDK (@ai-sdk/openai) example (gpt-6.3-astra)
├── benchmark/
│   └── verify_latency_and_parity.py       # Independent latency, success-rate & JSON parity verifier
├── patterns/
│   └── fallback_and_retry.py              # Automatic model switching (Claude -> GPT -> DeepSeek) + retry
├── tools/
│   └── cost_calculator.py                 # Live /api/pricing CLI cost & formula inspector
└── n8n/
    ├── README.md                          # 60-second n8n setup guide
    └── faceless-ai-video-pipeline.json    # Importable n8n keyframe -> video workflow
```

## Links & Contact

- **Website & Online Studio:** [https://modelpop.dev](https://modelpop.dev) · [Web AI Studio](https://modelpop.dev/studio) · [中文指南 (Chinese Engineering Guides)](./README.zh-CN.md)
- **Daily Open-Source Pricing Tracker:** [modelpop-ai/benchmarks](https://github.com/modelpop-ai/benchmarks) · [Hugging Face Space](https://huggingface.co/spaces/modelpop-ai/multimodal-ai-api-pricing-2026) · [Hugging Face Dataset](https://huggingface.co/datasets/modelpop-ai/multimodal-ai-api-pricing-2026)
- **Official Agent Skills (`npx skills add modelpop-ai/skills` · `v1.2.3`):** [modelpop-ai/skills](https://github.com/modelpop-ai/skills) · [**skills-hub.ai (Security Grade A · `100/100`)**](https://skills-hub.ai/skills/modelpop-api) (`npx @skills-hub-ai/cli install modelpop-api`)
- **Official MCP Server (`v1.1.12` · [mcptry `100/100`, `#1` in Design & Creative](https://mcptry.com/servers/io.github.modelpop-ai/modelpop-mcp-server)):** [modelpop-ai/modelpop-mcp-server](https://github.com/modelpop-ai/modelpop-mcp-server) · [Glama Verified](https://glama.ai/mcp/servers/modelpop-ai/modelpop-mcp-server) · Remote HTTP `https://modelpop.dev/mcp`
- **Official ComfyUI & n8n Integrations:** [comfyui-modelpop](https://github.com/modelpop-ai/comfyui-modelpop) *(`v1.0.4`, Registered in Official ComfyUI Manager — 1-click install!)* · [n8n-nodes-modelpop](https://github.com/modelpop-ai/n8n-nodes-modelpop) *(`v1.0.7` on npm)*
- **Audited Comparison Guides:** [ModelPop vs fal.ai](https://modelpop.dev/blog/modelpop-vs-fal-ai-video-image-api-2026) · [ModelPop vs Kie.ai / PiAPI / AIMLAPI](https://modelpop.dev/blog/modelpop-vs-kie-ai-piapi-aimlapi-2026) · [Avoid Monthly Credit Subscriptions](https://modelpop.dev/blog/why-ai-video-saas-should-avoid-monthly-credit-subscriptions-2026) · [Best Cheap AI API Gateway (2026)](https://modelpop.dev/blog/best-cheap-ai-api-gateway-2026)
- **Live Pricing & Model Catalog:** [https://modelpop.dev/pricing](https://modelpop.dev/pricing) · [Interactive Calculator](https://modelpop.dev/calculator)
- **Documentation & OpenAPI Spec:** [https://modelpop.dev/docs/](https://modelpop.dev/docs/) · [openapi.json](https://modelpop.dev/docs/openapi.json) · [llms.txt](https://modelpop.dev/llms.txt)
- **Community & Profiles:** [AlternativeTo](https://alternativeto.net/software/modelpop-ai/about/) · [SaaSHub](https://www.saashub.com/modelpop-ai-alternatives) · [Medium](https://medium.com/@modelpopdev) · [Hashnode](https://modelpopai.hashnode.dev)
- **Prepaid Credit Packs (Waffo Pancake MoR):** [https://modelpop.dev/wallet](https://modelpop.dev/wallet)
- **Technical & Billing Support:** `support@modelpop.dev`
- **Enterprise & Partnerships:** `hi@modelpop.dev`

> **Independent Platform Disclaimer:** ModelPop AI is an independent API platform and is not affiliated with, endorsed by, or sponsored by OpenAI, Anthropic, Google, ByteDance, Midjourney, xAI, MiniMax, Alibaba, or any third-party model provider.

## License

MIT
