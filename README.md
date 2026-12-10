# ModelPop AI — Unified AI API Examples

> **One API key, prepaid USD pay-as-you-go, $0 monthly subscription, $0 on failed image/video tasks.**  
> **Language:** English | [简体中文 (Chinese Guide)](./README.zh-CN.md)  
> Official site: [modelpop.dev](https://modelpop.dev) · [Live Pricing](https://modelpop.dev/pricing) · [Nano Banana 3 Pricing Audit](https://modelpop.dev/blog/nano-banana-3-api-pricing-comparison-guide-2026) · [HappyWan vs Seedance 2.5 Audit](https://modelpop.dev/blog/happywan-vs-seedance-2-5-video-api-pricing-comparison-2026) · [Best Cheap AI API Guide](https://modelpop.dev/blog/best-cheap-ai-api-gateway-2026) · [API Docs](https://modelpop.dev/docs/) · [Prompt Hub](https://modelpop.dev/prompts) · [Engineering Blog](https://modelpop.dev/blog) · [llms.txt](https://modelpop.dev/llms.txt) · [Creem Store](https://creem.io/stores/modelpop)

ModelPop AI is an independent, **cheap & reliable OpenAI- and Anthropic-compatible AI API proxy, relay, and unified gateway** offering a **growing catalog of flagship text, image, and video AI models** — including **Google Nano Banana 3**, **Alibaba HappyWan (Wan 4)**, **Midjourney V8.2 / V7 / Imagine (no Discord)**, **Seedance 2.5**, **Wan 3.0**, **Grok Imagine Video 1.5**, **MiniMax H3**, **GPT Image 2.6**, **NanoBanana Pro / 2.1**, **Seedream 5.5**, **Claude**, **GPT**, and **Gemini**.

- **Base URL:** `https://modelpop.dev/v1`
- **Authentication:** `Authorization: Bearer <MODELPOP_API_KEY>` (or `x-api-key` for `/v1/messages`, `x-goog-api-key` for `/v1beta/models/...`)
- **Billing:** One-time prepaid USD credit packs (`$10`, `$20`, `$50`, `$100`, `$200`, `$500`; `1 USD = 500,000 credits`) via Creem (Merchant of Record). Zero monthly subscription.
- **Reliability & Privacy:** Automatic `$0` refund on failed media generation jobs (live ledger proof: [`/api/public/reliability`](https://modelpop.dev/api/public/reliability) · [90-Day Independent Status](https://modelpop-ai.github.io/status/)) · No gateway media archiving · Optional Enterprise ZDR + DPA · Mandatory automated content safety moderation ([AUP](https://modelpop.dev/aup)).

---

## Verified 2026 Unit-Cost Highlights

All prices below match the live catalog at [`https://modelpop.dev/api/pricing`](https://modelpop.dev/api/pricing):

| Model | Modality | ModelPop Price (USD) | $10 Prepaid Output | Primary Endpoint |
| :--- | :--- | :--- | :--- | :--- |
| `midjourney-imagine` | Image | `$0.045` / 4-image grid | **222 grids (888 images)** | `POST /generations` (async) |
| `midjourney-imagine-v8.2` | Image | `$0.045/img` (1K) · `$0.056/img` (`--hd` 2K) | **4 separate HD images/call** | `POST /v1/images/generations` (sync) |
| `midjourney-imagine-v7` | Image | `$0.045/img` (1K, `--sref`/`--oref`/`--stop`) | **4 separate images/call** | `POST /v1/images/generations` (sync) |
| `gpt-image-2.6-flare` / `sunburst` | Image | Flare `$0.009` (1K/2K), `$0.012` (4K) · Sunburst `$0.012–$0.016` | **~1,111 images (Flare)** | `POST /v1/images/generations` |
| `nano-banana-3` (Google Flagship) | Image | 1K/2K `$0.019/img` · 4K `$0.024/img` (43%–82% off Google/WaveSpeedAI/fal.ai; transparency, layer split, 14 refs, 15 ratios) | **~526 (1K/2K) / ~416 (4K)** | `POST /v1/images/generations` & `/edits` |
| `nano-banana-pro` / `nano-banana-2.1` | Image | Pro `$0.024–$0.0295/img` · 2.1 `$0.018–$0.022/img` | **416 (1K) / 338 (4K)** | `POST /v1/images/generations` |
| `happywan` (Alibaba Wan 4) | Video | 480P `$0.028/s` · 720P `$0.056/s` (`$0.28/5s`) · 1080P `$0.112/s` (44% off official; 2–45s, native audio `$0` extra, 50 ref imgs) | **~35 clips (720P 5s)** | `POST /v1/videos` |
| `grok-imagine-video-1.5` | Video | 480p `$0.029/s` · 720p `$0.049/s` (`$0.245/5s`) · 1080p `$0.088/s` | **~40 clips (720p 5s)** | `POST /v1/videos/generations` |
| `wan3.0-video` / `wan3.0-video-prime` | Video | 720P `$0.058/s` (`$0.29/5s`) · Prime `$0.098/s` | **~34 clips (720P 5s)** | `POST /v1/videos` |
| `MiniMax-H3` / `MiniMax-H3-Max` | Video | H3: 768P `$0.037/s` · 1080P `$0.049/s` · 2K `$0.061/s` (extra ref images free) · H3-Max: `$0.076–$0.144/s` (`768P`–`4K`) | **~54 clips (H3 768P 5s)** | `POST /v1/videos` or `/v2/video_generation` |
| `seedance-2.5` / `-cn` | Video | Standard `$8.4/1M` tokens (`480p–1080p`) · Native `-cn` `$7.2/1M` (4K `$3.2/1M`) | Token-settled on frames | `POST /v1/videos` or `/api/v3/contents/generations/tasks` |

See the full live catalog at [modelpop.dev/pricing](https://modelpop.dev/pricing) or machine-readable [llms.txt](https://modelpop.dev/llms.txt).

---

## Quickstart

1. Sign up and create an API key at [modelpop.dev](https://modelpop.dev).
2. Export your key:

```bash
export MODELPOP_API_KEY="sk-your-key-here"
```

### 1. Midjourney API Without Discord (`midjourney-imagine` — cURL)

```bash
curl --fail-with-body --max-time 600 https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "midjourney-imagine",
    "prompt": "Minimalist Scandinavian architectural studio bathed in golden morning light, warm oak furniture, linen textures, 35mm editorial photography --ar 16:9 --stylize 250",
    "n": 1
  }'
```

*(Note: Pooled Midjourney renders typically take 3–9 minutes, so set HTTP client timeouts to ≥ 600s, keep `"n": 1`, and download returned URLs promptly—links expire in ~24h or pass `"response_format": "b64_json"`. Full guide: [Midjourney API Without Discord (2026)](https://modelpop.dev/blog/midjourney-api-without-discord-pricing-2026))*

### 2. Chat Completions (OpenAI SDK — Python)

```python
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["MODELPOP_API_KEY"],
    base_url="https://modelpop.dev/v1",
)

resp = client.chat.completions.create(
    model="gpt-6.2-astra",
    messages=[{"role": "user", "content": "Explain unified AI API gateways in 2 sentences."}],
)
print(resp.choices[0].message.content)
```

### 3. Image Generation (`gpt-image-2.6-flare` — cURL)

```bash
curl https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-image-2.6-flare",
    "prompt": "Minimalist studio product photography of a matte cobalt ceramic coffee mug on warm limestone, soft morning light",
    "size": "1024x1024",
    "n": 1
  }'
```

### 4. Video Generation (`grok-imagine-video-1.5` — cURL)

```bash
curl https://modelpop.dev/v1/videos/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "grok-imagine-video-1.5",
    "prompt": "Slow dolly-in shot of golden hour mist drifting over a quiet cedar forest lake, cinematic 24fps",
    "duration": 5,
    "resolution": "720p"
  }'
```

---

## Repository Structure

```text
adapters/
├── README.md                        # 1-line fal.subscribe() & replicate.run() migration guide
├── js/
│   ├── modelpop.mjs                 # Zero-dependency JS/TS unified /v1/videos + fal/Replicate shims
│   ├── modelpop.d.ts                # Full TypeScript definitions
│   └── modelpop.test.mjs            # Automated Node.js unit tests
└── python/
    ├── modelpop_adapters.py         # Zero-dependency Python unified /v1/videos + fal_client/replicate shims
    └── test_modelpop_adapters.py    # Automated Python unittest suite
examples/
├── curl/
│   └── quickstart.sh            # Chat, GPT Image, Midjourney & video cURL examples
├── python/
│   ├── requirements.txt
│   ├── chat_openai.py           # OpenAI Python SDK against ModelPop
│   ├── image_generation.py      # gpt-image-2.6-flare / nano-banana-pro
│   ├── midjourney_imagine.py    # midjourney-imagine 4-image grids (no Discord)
│   └── video_generation.py      # grok-imagine-video-1.5 / wan3.0-video
└── node/
    ├── package.json
    ├── chat_openai.mjs          # OpenAI Node SDK against ModelPop
    ├── image_generation.mjs     # Image generation via fetch
    ├── midjourney_imagine.mjs   # Midjourney 4-image grid via fetch (no Discord)
    └── video_generation.mjs     # Async video generation via fetch
└── integrations/
    ├── claude-code-cursor-dify.md  # Claude Code, Cursor, Cline, Dify, Open WebUI & LobeChat
    ├── langchain_chat.py           # LangChain ChatOpenAI drop-in example
    └── vercel_ai_sdk.ts            # Vercel AI SDK (@ai-sdk/openai) example
└── benchmark/
    └── verify_latency_and_parity.py # Independent latency, success-rate & JSON parity verifier
└── patterns/
    └── fallback_and_retry.py        # Automatic model switching (Claude -> GPT -> DeepSeek) + retry
└── tools/
    └── cost_calculator.py           # Live /api/pricing CLI cost & formula inspector
└── n8n/
    ├── README.md                    # 60-second n8n setup guide
    └── faceless-ai-video-pipeline.json # Importable n8n keyframe -> video workflow
```

## Links & Contact

- **Website:** [https://modelpop.dev](https://modelpop.dev)
- **Official MCP Server (Claude Code / Cursor / Claude Desktop):** [modelpop-ai/modelpop-mcp-server](https://github.com/modelpop-ai/modelpop-mcp-server) · [Glama Verified](https://glama.ai/mcp/servers/modelpop-ai/modelpop-mcp-server)
- **Best Cheap AI API Gateway Guide (2026):** [English](https://modelpop.dev/blog/best-cheap-ai-api-gateway-2026) · [简体中文](https://modelpop.dev/zh-CN/blog/best-cheap-ai-api-gateway-2026)
- **Live Pricing & Model Catalog:** [https://modelpop.dev/pricing](https://modelpop.dev/pricing)
- **Prompt Hub (Verified Demos & API Recipes):** [https://modelpop.dev/prompts](https://modelpop.dev/prompts)
- **Engineering Blog & Benchmarks:** [https://modelpop.dev/blog](https://modelpop.dev/blog)
- **Documentation & OpenAPI Spec:** [https://modelpop.dev/docs/](https://modelpop.dev/docs/) · [openapi.json](https://modelpop.dev/docs/openapi.json)
- **LLM-Readable Docs:** [llms.txt](https://modelpop.dev/llms.txt) · [llms-full.txt](https://modelpop.dev/llms-full.txt)
- **Community & Profiles:** [AlternativeTo](https://alternativeto.net/software/modelpop-ai/about/) · [SaaSHub](https://www.saashub.com/modelpop-ai-alternatives) · [Medium](https://medium.com/@modelpopdev) · [Hashnode](https://modelpopai.hashnode.dev) · [Dev.to](https://dev.to/modelpopai)
- **Prepaid Credit Packs (Creem):** [https://creem.io/stores/modelpop](https://creem.io/stores/modelpop)
- **Technical & Billing Support:** `support@modelpop.dev`
- **Enterprise & Partnerships:** `hi@modelpop.dev`

> **Independent Platform Disclaimer:** ModelPop AI is an independent API platform and is not affiliated with, endorsed by, or sponsored by OpenAI, Anthropic, Google, ByteDance, Midjourney, xAI, MiniMax, Alibaba, or any third-party model provider.

## License

MIT
