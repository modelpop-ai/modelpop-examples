# ModelPop AI — Unified AI API Examples

> **One API key, prepaid USD pay-as-you-go, $0 monthly subscription, $0 on failed image/video tasks.**  
> Official site: [modelpop.dev](https://modelpop.dev) · [Live Pricing](https://modelpop.dev/pricing) · [API Docs](https://modelpop.dev/docs/) · [Prompt Hub](https://modelpop.dev/prompts) · [llms.txt](https://modelpop.dev/llms.txt) · [Creem Store](https://creem.io/stores/modelpop)

ModelPop AI is a unified OpenAI- and Anthropic-compatible API gateway covering **43 enabled text, image, and video AI models** — including **Grok Imagine Video 1.5**, **Wan 3.0**, **MiniMax H3**, **Seedance 2.5 Pro**, **GPT Image 2.6**, **NanoBanana Pro / 2.1**, **Claude**, **GPT**, and **Gemini**.

- **Base URL:** `https://modelpop.dev/v1`
- **Authentication:** `Authorization: Bearer <MODELPOP_API_KEY>` (or `x-api-key` for `/v1/messages`, `x-goog-api-key` for `/v1beta/models/...`)
- **Billing:** One-time prepaid USD credit packs (`$10`, `$20`, `$50`, `$100`, `$200`, `$500`; `1 USD = 500,000 credits`) via Creem (Merchant of Record). No monthly subscription.
- **Reliability & Privacy:** Automatic `$0` refund on failed media generation jobs · Zero Data Retention (ZDR) · Unified content safety moderation ([AUP](https://modelpop.dev/aup)).

---

## Verified 2026 Unit-Cost Highlights

All prices below match the live catalog at [`https://modelpop.dev/api/pricing`](https://modelpop.dev/api/pricing):

| Model | Modality | ModelPop Price (USD) | Primary Endpoint |
| :--- | :--- | :--- | :--- |
| `grok-imagine-video-1.5` | Video | 480p `$0.029/s` · 720p `$0.049/s` (`$0.245/5s`) · 1080p `$0.088/s` | `POST /v1/videos/generations` |
| `wan3.0-video` / `wan3.0-video-prime` | Video | 720P `$0.058/s` (`$0.29/5s`) · Prime `$0.098/s` | `POST /v1/videos` |
| `MiniMax-H3` / `MiniMax-H3-Max` | Video | 768P `$0.066/s` (`$0.33/5s`) · 2K `$0.106/s` · 4K `$0.128/s` | `POST /v2/video_generation` |
| `seedance-2.5-pro` / `-cn` | Video | Standard `$8.4/1M` tokens (`480p–1080p`) · Native `-cn` `$7.2/1M` (4K `$3.2/1M`) | `POST /api/v3/contents/generations/tasks` |
| `gpt-image-2.6-flare` / `sunburst` | Image | Flare `$0.009` (1K/2K), `$0.012` (4K) · Sunburst `$0.012–$0.016` | `POST /v1/images/generations` |
| `nano-banana-pro` / `nano-banana-2.1` | Image | Pro `$0.024–$0.0295/img` · 2.1 `$0.018–$0.022/img` | `POST /v1/images/generations` |

See the full live catalog (43 models) at [modelpop.dev/pricing](https://modelpop.dev/pricing) or machine-readable [llms.txt](https://modelpop.dev/llms.txt).

---

## Quickstart

1. Sign up and create an API key at [modelpop.dev](https://modelpop.dev).
2. Export your key:

```bash
export MODELPOP_API_KEY="sk-your-key-here"
```

### 1. Chat Completions (OpenAI SDK — Python)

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

### 2. Image Generation (`gpt-image-2.6-flare` — cURL)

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

### 3. Video Generation (`grok-imagine-video-1.5` — cURL)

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
examples/
├── curl/
│   └── quickstart.sh          # Chat, image, and video cURL examples
├── python/
│   ├── requirements.txt
│   ├── chat_openai.py         # OpenAI Python SDK against ModelPop
│   ├── image_generation.py    # gpt-image-2.6-flare / nano-banana-pro
│   └── video_generation.py    # grok-imagine-video-1.5 / wan3.0-video
└── node/
    ├── package.json
    ├── chat_openai.mjs        # OpenAI Node SDK against ModelPop
    ├── image_generation.mjs   # Image generation via fetch
    └── video_generation.mjs   # Async video generation via fetch
```

## Links & Support

- **Website:** [https://modelpop.dev](https://modelpop.dev)
- **Live Pricing & Model Catalog:** [https://modelpop.dev/pricing](https://modelpop.dev/pricing)
- **Documentation & OpenAPI Spec:** [https://modelpop.dev/docs/](https://modelpop.dev/docs/) · [openapi.json](https://modelpop.dev/docs/openapi.json)
- **LLM-Readable Docs:** [llms.txt](https://modelpop.dev/llms.txt) · [llms-full.txt](https://modelpop.dev/llms-full.txt)
- **Prepaid Credit Packs (Creem):** [https://creem.io/stores/modelpop](https://creem.io/stores/modelpop)
- **Support:** `support@modelpop.dev`

## License

MIT
