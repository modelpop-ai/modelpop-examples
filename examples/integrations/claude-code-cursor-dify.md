# Using ModelPop AI with Claude Code, Cursor, Cline & Codex

ModelPop AI exposes standard **OpenAI (`/v1`)** and **Anthropic (`/v1/messages`)** endpoints behind a single prepaid API key — zero monthly subscription, zero platform markup, non-expiring credits starting at `$5`.

- **Base URL (OpenAI-compatible):** `https://modelpop.dev/v1`
- **Base URL (Anthropic-compatible):** `https://modelpop.dev`
- **Live Pricing & Model IDs:** [https://modelpop.dev/pricing](https://modelpop.dev/pricing)

---

## 1. Claude Code (Anthropic Messages Protocol)

```bash
export ANTHROPIC_BASE_URL="https://modelpop.dev"
export ANTHROPIC_AUTH_TOKEN="sk-your-modelpop-key"
claude
```

## 2. Cursor / Cline / Roo Code / Continue.dev (OpenAI-Compatible `/v1`)

1. Open **Settings → Models → OpenAI API Key**.
2. Set **Override OpenAI Base URL** to `https://modelpop.dev/v1`.
3. Paste your `MODELPOP_API_KEY` (`sk-...`).
4. Add any enabled model ID from [modelpop.dev/pricing](https://modelpop.dev/pricing) (e.g., `gpt-6.3-astra`, `claude-opus-5-5`, `claude-sonnet-5-5`, `gemini-4-argon`, `deepseek-v4-pro`).

## 3. Dify / Open WebUI / LobeChat / NextChat

- **Provider Type:** OpenAI-API-Compatible
- **API Base URL:** `https://modelpop.dev/v1`
- **API Key:** `sk-your-modelpop-key`

> Full cost-reduction guide: [How to Cut Your Claude Code, Cursor & Cline API Bill](https://modelpop.dev/blog/cut-claude-code-cursor-api-bill-2026) · [中文接入文档](https://modelpop.dev/docs/zh/)
