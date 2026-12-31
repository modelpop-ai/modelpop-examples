# ModelPop AI — 统一多模态 AI API 接入示例（便宜好用的 AI API 中转站与聚合网关）

> **一把 API Key · 零月费 · 零平台抽成 · `$5` 起一次性预付永不过期（Waffo Pancake MoR，支持微信支付 WeChat Pay / 支付宝 Alipay / Apple Pay / Google Pay / Visa & Mastercard 等 18 种全球及本地支付） · 生图/生视频失败自动全额退费 (`$0`) · 已消耗额度不可退、剩余未消耗余额 14 天内可原路核退。**  
> **语言:** [English](./README.md) | 简体中文  
> 官网：[modelpop.dev/zh-CN](https://modelpop.dev/zh-CN/) · [**Web AI Studio 在线创作（免登录可预览实时报价）**](https://modelpop.dev/zh-CN/studio) · [实时价格目录（58 款模型 · 12 大厂商）](https://modelpop.dev/zh-CN/pricing) · [Midjourney V9（`$0.049` 1K · `$0.075` 2K）](https://modelpop.dev/zh-CN/pricing/midjourney-imagine-v9) · [Meta Muse Video 2.0 (`$0.032/s`)](https://modelpop.dev/zh-CN/pricing/muse-video-2) · [Claude Fable 5.2 (`-69%`)](https://modelpop.dev/zh-CN/pricing/claude-fable-5-2) · [Seedance 2.6 vs Kling 4.5 横评](https://modelpop.dev/zh-CN/blog/seedance-2-6-vs-kling-4-5-api-pricing-guide-2026) · [Claude 5.6 迁移实测](https://modelpop.dev/zh-CN/blog/claude-opus-5-6-vs-sonnet-5-6-api-pricing-migration-2026) · [`claude-opus-5-6-api`](https://github.com/modelpop-ai/claude-opus-5-6-api) · [`seedance-2-6-api`](https://github.com/modelpop-ai/seedance-2-6-api) · [`kling-4-5-api`](https://github.com/modelpop-ai/kling-4-5-api) · [`gpt-6-3-astra-api`](https://github.com/modelpop-ai/gpt-6-3-astra-api) · [`minimax-h3-api`](https://github.com/modelpop-ai/minimax-h3-api) · [`magi-2-api`](https://github.com/modelpop-ai/magi-2-api) · [`happywan-api`](https://github.com/modelpop-ai/happywan-api) · [`midjourney-rest-api`](https://github.com/modelpop-ai/midjourney-rest-api) · [`nano-banana-3-api`](https://github.com/modelpop-ai/nano-banana-3-api) · [Product Hunt 发布页](https://www.producthunt.com/products/modelpop-ai) · [中文文档](https://modelpop.dev/docs/zh/) · [提示词库](https://modelpop.dev/zh-CN/prompts) · [中文 llms-zh.txt](https://modelpop.dev/llms-zh.txt)

**ModelPop AI** 是一个面向全球与中文开发者的独立多模态 AI API 聚合网关，完全兼容 OpenAI (`/v1`)、Anthropic (`/v1/messages`) 与 Gemini 协议。只需一个账号与一把 Key，即可统一调用持续扩充的旗舰文本、图像与视频模型：

- **旗舰文本与编程模型**：`gpt-6.3-astra`（`$1.80/$9.00/$0.09` per 1M，比官价低 77.5%）、**`claude-fable-5-2`（`$2.48/$12.40`）、`claude-opus-5-6`（`$1.25/$6.25`）与 `claude-sonnet-5-6`（`$0.62/$3.10`）**（Anthropic 全系旗舰，1M 上下文 / 128K 输出 / 常驻自适应思考，全 5 维直省 69%，网关自动兼容 `between_tools` 零 400 升级）、Claude Opus/Sonnet 5.5、Gemini 4 Argon、DeepSeek V4、Grok 4.7 —— 可直接作为 **Claude Code / Cursor / Cline / Codex / Dify / NextChat** 的稳定省钱中转。
- **免 Discord Midjourney REST API（全系 4 款模型）**：
  - `midjourney-imagine-v9`（同步最新 V9）：单次直出 **4 张独立无水印高清成图**，**`$0.049/张 × 4 = $0.196/次`**（1K，内置 `--thinking` 与 `--q 2` 均 **`$0` 加价**）或 **`$0.075/张 × 4 = $0.300/次`**（`--hd` 原生 2K）；可省略 `n` 或传 `n=1`/`n=4`，支持最多 4 张参考图，`4K` 与非法 `n` 直接返 HTTP 400 且 `$0` 扣费；
  - `midjourney-imagine`（异步四宫格）：固定 **$0.045 / 组四宫格**（4 张图，`$10` 可生成 222 组共 888 张图）；
  - `midjourney-imagine-v8.2`（同步旗舰 V8.2）：单次直出 4 张独立高清图，**`$0.18/次`**（1K，`$0.045/张 × 4`）或 **`$0.224/次`**（`--hd` 原生 2K，`$0.056/张 × 4`）；
  - `midjourney-imagine-v7`（同步经典 V7）：单次直出 4 张 1K 独立图（**`$0.18/次`**），支持 `--sref`/`--oref`（明确不支持 `--hd`、`--cref`、`--stop`，误传返回 HTTP 400 且 `$0` 扣费）。
- **高性价比批量生图与视频生成 API**：**Meta Muse Video 2.0（`muse-video-2`）**（原生 720P `4–30s` + 可开关同步原声 + 最多 **20 张参考图 / 5 段参考视频 / 5 段参考音频全部 `$0` 附加费**，一口价 **`$0.032/s`**，`$10` 约出 62 条 5 秒成片，比 Meta 官价省 60%、比 fal.ai 省 20%）、**Seedance 2.6 / 2.6-Flash**（4–30s 原生立体声、全模态 Omni-Ref 含 `@Video1`：`2.6` 720p `$0.189/s` · 1080p `$0.429/s` · 真 4K `$0.719/s`、`2.6-Flash` 720p `$0.119/s` · 1080p `$0.269/s`，比官价省 25%–33%）、**Kling 4.5 Preview**（`1080P` 4–45s 一镜到底音画同出，统一价 `$0.149/s`，比官价省 24%–39%）、**Sand AI Magi-2 (`magi-2`，多源容灾)**（原生 1080p 音画同出、4–30s 整数时长、支持最多 10 图 / 5 视频 / 5 音频参考，`$0.072/s`，比官价省 10%、比 fal.ai 省 28%）、**MiniMax-H3**（768P `$0.037/s` · 1080P `$0.049/s` · 2K `$0.061/s`，`4–15s` 且**最多 9 张参考图全免**；`4K`、`4–30s` 与按输入秒计费的参考视频可用 `MiniMax-H3-Max`）、**Seedance 2.5**（Flash 720p `~$0.119/s` · CN 720p `~$0.156/s` · 多源跨站容灾真 4K `~$0.62/s`）、**GPT Image 2.6**（Flare `$0.011` 1K/2K · `$0.015` 4K / Sunburst `$0.012`）、**NanoBanana Pro / 2.1**（`$0.018–$0.0295`）、**HappyWan（Wan 4，`happywan`，多源跨站容灾）**（480P `$0.028/s` · 720P `$0.056/s` · 1080P `$0.112/s`，4–45 秒单次直出，原生音频 `$0`）、Wan 3.0、Grok Imagine Video 1.5（`$0.029/s` 起）。
- **幂等防重扣 & 公开可靠性证明**：所有媒体 POST 接口原生支持 **`Idempotency-Key`** 请求头（24 小时重放 `$0` 零重复扣费）· 失败任务自动 `$0` 退回：[`GET /api/public/reliability`](https://modelpop.dev/api/public/reliability) · [90 天独立状态监控](https://modelpop-ai.github.io/status/) · [开源基准看板](https://modelpop-ai.github.io/benchmarks/)。
- **110 条实盘提示词与 13 个分模型 API 专题库（支持 `Accept: text/markdown`）**：[提示词总库](https://modelpop.dev/zh-CN/prompts) · [Seedance 2.6 专题](https://modelpop.dev/zh-CN/prompts/model/seedance-2.6) · [Kling 4.5 专题](https://modelpop.dev/zh-CN/prompts/model/kling-4.5) · [Sand AI Magi-2 专题](https://modelpop.dev/zh-CN/prompts/model/magi-2) · [HappyWan (Wan 4) 专题](https://modelpop.dev/zh-CN/prompts/model/happywan) · [Nano Banana 3 / Pro 专题](https://modelpop.dev/zh-CN/prompts/model/nano-banana) · [Seedance 2.5 专题](https://modelpop.dev/zh-CN/prompts/model/seedance-2.5) · [MiniMax-H3 专题](https://modelpop.dev/zh-CN/prompts/model/minimax-h3) · [GPT Image 2.6 专题](https://modelpop.dev/zh-CN/prompts/model/gpt-image-2.6) · [Midjourney 免 Discord 专题](https://modelpop.dev/zh-CN/prompts/model/midjourney)。

---

## 为什么选择 ModelPop AI（OpenRouter / fal.ai / Replicate 替代方案）

| 对比维度 | ModelPop AI | 传统多平台直连 | OpenRouter / 常见中转 | fal.ai / Replicate |
| :--- | :--- | :--- | :--- | :--- |
| **覆盖模态** | **文本 + 图像 + 视频 + Midjourney** 一站式 | 需分别注册 5–8 家账号 | 偏重文本，缺视频与 Midjourney | 偏重视觉，缺顶级文本编程模型 |
| **月费与抽成** | **$0 月费 · 0% 平台抽成** | 各家独立账单 | 常见 5%–5.5% 充值手续费 | 按算力秒数/次计费 |
| **预付余额与支付** | **`$5` 起一次性预付，永不过期（Waffo Pancake MoR，支持微信支付 WeChat Pay / 支付宝 Alipay / Apple Pay / Google Pay / 外卡等 18 种支付方式）** | 多数需绑定海外信用卡自动续费 | 预付余额（外卡为主） | 预付或后付（外卡为主） |
| **失败任务退款** | **生图/生视频失败自动全额退费 (`$0`)**；已消耗额度不可退，剩余未消耗余额 14 天内可原路核退 | 视厂商而定 | 视上游而定 | 部分失败仍扣算力费 |
| **在线调试台** | 免登录即可预览实时报价的 **[Web AI Studio 在线创作](https://modelpop.dev/zh-CN/studio)**（视频 / 生图 / 对话一键试算与调优） | 分散在各自后台 | 基础聊天界面 | 独立 Playground |

---

## 30 秒快速接入

1. 前往 [modelpop.dev/zh-CN](https://modelpop.dev/zh-CN/) 注册并创建 API Key。
2. 在环境变量或工具设置中填入：
   - **Base URL**: `https://modelpop.dev/v1`
   - **API Key**: `sk-你的密钥`

### 1. 免 Discord 调用 Midjourney（同步 V9 / V8.2 & 异步四宫格）

```bash
# 同步最新 V9（单次直出 4 张独立无水印图：1K $0.049×4=$0.196 含 --thinking 零加价，--hd 2K $0.075×4=$0.300）
curl --fail-with-body --max-time 300 https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: mj-v9-001" \
  -d '{
    "model": "midjourney-imagine-v9",
    "prompt": "Minimalist Scandinavian architectural studio bathed in golden morning light, 35mm editorial photography --ar 16:9 --thinking"
  }'

# 同步 V8.2（单次直出 4 张图：1K $0.18/次，--hd 2K $0.224/次）
curl --fail-with-body --max-time 300 https://modelpop.dev/v1/images/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: mj-v82-001" \
  -d '{
    "model": "midjourney-imagine-v8.2",
    "prompt": "Minimalist Scandinavian architectural studio bathed in golden morning light, 35mm editorial photography --ar 16:9 --stylize 250"
  }'

# 异步四宫格（$0.045/组，提交后轮询 GET https://modelpop.dev/generations/<TASK_ID>）
curl --fail-with-body https://modelpop.dev/generations \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: mj-async-001" \
  -d '{
    "model": "midjourney-imagine",
    "prompt": "Minimalist Scandinavian architectural studio bathed in golden morning light, 35mm editorial photography --ar 16:9",
    "n": 1
  }'
```

*(提示：同步 `midjourney-imagine-v7` 为 1K 且不支持 `--hd`/`--cref`/`--stop`；完整中文教程：[2026 免 Discord Midjourney API 价格与接入指南](https://modelpop.dev/zh-CN/blog/midjourney-api-without-discord-pricing-2026))*

### 2. Python OpenAI SDK 接入示例

```python
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["MODELPOP_API_KEY"],
    base_url="https://modelpop.dev/v1",
)

resp = client.chat.completions.create(
    model="gpt-6.3-astra",
    reasoning_effort="medium",
    max_completion_tokens=512,
    messages=[{"role": "user", "content": "用两句话介绍统一多模态 AI API 网关的优势。"}],
)
print(resp.choices[0].message.content)
```

### 3. 1 行代码平替 `fal.subscribe` / `replicate.run`（JS/TS & Python 零依赖适配器）

如果你已在项目里接入了 `fal.ai` 或 `Replicate`，可以直接使用 [`adapters/`](./adapters/README.md) 中的零依赖适配层，改 1 行 import 即可切换到 ModelPop 统一的 `POST /v1/videos` 与 `POST /v1/images/generations`（内置自动轮询与常见外部模型别名映射）：

```js
// Before: import { fal } from "@fal-ai/client";
import { fal } from "./adapters/js/modelpop.mjs";

const res = await fal.subscribe("fal-ai/bytedance/seedance/v2.5/image-to-video", {
  input: { prompt: "Slow tracking shot in golden hour", image_url: "https://example.com/frame.png", duration: "5", resolution: "720p" },
});
console.log(res.data.video.url);
```

---

## 中文工程实战指南（`guides/`）

- **Meta Muse Video 2.0 与 Claude Fable 5.2 API 工程接入指南（2026-12，避开官方输入视频双计费、21 分钟有界轮询与 `429/5xx` 自动降级）**：[`guides/zh-muse-video-2-claude-fable-5-2-api-guide-2026.md`](./guides/zh-muse-video-2-claude-fable-5-2-api-guide-2026.md)（配套单测脚本：[`muse_video_2_multimodal.py`](./examples/python/muse_video_2_multimodal.py) · [`claude_fable_5_2_adaptive.py`](./examples/python/claude_fable_5_2_adaptive.py)）
- **2026 实测：Seedance 2.6 原生 4K vs 可灵 Kling 4.5 45s vs 阿里通义万相 4（HappyWan）视频 API 价格与防重扣轮询架构**：[`guides/zh-seedance-2-6-kling-4-5-happywan-video-api-2026.md`](./guides/zh-seedance-2-6-kling-4-5-happywan-video-api-2026.md)
- **Claude Opus 5.6 / Sonnet 5.6 接入 Claude Code 实测：全 5 维缓存定价拆解与 `between_tools` 报 400 服务端根治方案**：[`guides/zh-claude-5-6-claude-code-migration-2026.md`](./guides/zh-claude-5-6-claude-code-migration-2026.md)
- **2026 视频与生图 API 生产踩坑实录（Seedance 2.5 / MiniMax-H3 / HappyWan / GPT Image 2.6 + 幂等防重扣 + ComfyUI）**：[`guides/2026-video-image-api-comfyui-zh.md`](./guides/2026-video-image-api-comfyui-zh.md)

## 相关链接

- **官网（中文） & 免登录在线试价工作台**：[https://modelpop.dev/zh-CN/](https://modelpop.dev/zh-CN/) · [**Web AI Studio 在线创作**](https://modelpop.dev/zh-CN/studio)
- **2026 好用便宜的 AI API 网站完整指南**：[https://modelpop.dev/zh-CN/blog/best-cheap-ai-api-gateway-2026](https://modelpop.dev/zh-CN/blog/best-cheap-ai-api-gateway-2026)
- **实时价格目录 & 厂商聚合页（12 大厂商）**：[https://modelpop.dev/zh-CN/pricing](https://modelpop.dev/zh-CN/pricing) · [Meta Muse Video](https://modelpop.dev/zh-CN/providers/meta) · [字节跳动全系](https://modelpop.dev/zh-CN/providers/bytedance) · [Anthropic 全系](https://modelpop.dev/zh-CN/providers/anthropic)
- **中文技术文档 & 中文 `/llms-zh.txt`**：[https://modelpop.dev/docs/zh/](https://modelpop.dev/docs/zh/) · [https://modelpop.dev/llms-zh.txt](https://modelpop.dev/llms-zh.txt)
- **官方 Agent Skills & 生态插件**：[modelpop-ai/skills](https://github.com/modelpop-ai/skills)（`npx skills add modelpop-ai/skills`）· [**skills-hub.ai（安全评级 A · 100/100）**](https://skills-hub.ai/skills/modelpop-api)（`npx @skills-hub-ai/cli install modelpop-api`）· [modelpop-mcp-server](https://github.com/modelpop-ai/modelpop-mcp-server)（**mcptry `100/100` #1**）· [comfyui-modelpop](https://github.com/modelpop-ai/comfyui-modelpop)（ComfyUI Manager 官方库）· [n8n-nodes-modelpop](https://github.com/modelpop-ai/n8n-nodes-modelpop)
- **第三方社区档案**：[AlternativeTo](https://alternativeto.net/software/modelpop-ai/about/) · [SaaSHub](https://www.saashub.com/modelpop-ai-alternatives) · [Medium](https://medium.com/@modelpopdev) · [Hashnode](https://modelpopai.hashnode.dev) · [稀土掘金](https://juejin.cn/user/1721152311132746)
- **技术与账单支持**：`support@modelpop.dev`
