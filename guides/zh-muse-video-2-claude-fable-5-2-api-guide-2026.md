# Meta Muse Video 2.0 与 Claude Fable 5.2 API 工程接入指南（2026-12）

> 覆盖两个 2026 年 12 月刚上线的热门模型在生产环境里的真实计费坑、参数约束、异步队列轮询与零 400 兼容代码。所有单价均可通过免鉴权公开接口 `GET https://modelpop.dev/api/pricing` 实时核验。

---

## 一、核心痛点与实时单价对比

| 模型 ID | 协议 / 入口 | ModelPop AI 实价（0% 充值手续费） | 官方 / 市场参考价 | 核心工程亮点与边界 |
| :--- | :--- | :--- | :--- | :--- |
| **`muse-video-2`**（Meta Muse Video 2.0） | `POST /v1/videos` | **`$0.032/s` 一口价**（5s `$0.16` · `$10` 约跑 **62 条**） | Meta 官方 `$0.08/s` 输出 **+ `$0.08/s` 输入视频双重计费** · fal.ai `$0.04/s` | **比 Meta 官价省 60%、比 fal.ai 省 20%**；原生 `720P`（1280×720）+ 可开关原生音轨 `generate_audio`；**20 张参考图 / 5 段参考视频 / 5 段参考音频全部 `$0` 附加费**；`4–30` 整数秒（禁用 `-1`） |
| **`claude-fable-5-2`**（Anthropic Ultra 旗舰） | `POST /v1/messages` & `/v1/chat/completions` | **`$2.48` / `$12.40` / `$0.062` / `$3.10` (5m) / `$4.96` (1h)** 每 1M | 官方 `$8 / $40 / $0.20 / $10 / $16` | **全 5 维精确省 69%**；`1M` 上下文 / `128K` 输出；始终开启自适应思考（默认 `high`）；网关自动归一化旧版 `between_tools` / `disabled` / `temperature`（零 HTTP 400） |
| **`claude-opus-5-6`**（推荐 Day-1 备援） | `POST /v1/messages` & `/v1/chat/completions` | **`$1.25` / `$6.25` / `$0.0625`** 每 1M | 官方 `$4 / $20 / $0.20` | **全 5 维精确省 69%**；适合作为 `claude-fable-5-2` 遭遇 `429/5xx` 时的自动降级目标 |

> **透明队列与稳定性说明**：`muse-video-2` 目前走高性价比异步生产队列（典型渲染约 **`2–6 分钟`**），客户端请务必带 `Idempotency-Key`（24h 内重试不重复扣费）、轮询间隔 `10–15s`、超时设 `≥ 21 分钟`，**失败任务自动 `$0` 退回**。`claude-fable-5-2` 建议配合 `claude-opus-5-6` 做 `429/5xx` 自动 fallback。

---

## 二、`muse-video-2` 避坑与可直接运行的 cURL / Python

### 避开 Meta 官方「输入视频双重计费」陷阱
官方 Meta Model API 对图生/视频编辑类请求同时按 **`$0.08/s` 输出视频 + `$0.08/s` 输入视频** 收费。ModelPop AI 对 `muse-video-2` 按输出秒一口价 **`$0.032/s`** 结算，**参考图（≤20 张）、参考视频（≤5 段）、参考音频（≤5 段）全部 `$0` 附加费**。

### 生产接入 4 条必防陷阱
1. **时长必须为 `4–30` 整数秒**（禁用 `-1` 或小数如 `5.5`）；
2. **所有参考素材必须是公网 `https://` 链接**（拒收 `data:image/...;base64` 内联 URI），且传 `last_frame` 必须同时传 `first_frame`；
3. **`POST /v1/videos` 必须携带 `Idempotency-Key`**，避免网络超时重发导致重复扣费；
4. **切勿把 `Authorization: Bearer` 带到第三方 CDN 下载链接**——仅对 `https://modelpop.dev`（或 `*.modelpop.dev`）附带鉴权头，其余外链剥离 `Authorization`。

```bash
curl -sS https://modelpop.dev/v1/videos \
  -H "Authorization: Bearer $MODELPOP_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: muse2-demo-shot-001" \
  -d '{
    "model": "muse-video-2",
    "prompt": "Warm sunrise dolly shot over misty pine cliffs and gentle ocean surf, crisp wind and wave ambience",
    "duration": 6,
    "resolution": "720P",
    "aspect_ratio": "16:9",
    "generate_audio": true,
    "first_frame": "https://example.com/start.png"
  }'
```

完整零依赖 Python 封装（含前置 `$0` 参数校验、21 分钟有界轮询、瞬时错误重试、`completed`+`error` 假成功检测与下载鉴权剥离）见：[examples/python/muse_video_2_multimodal.py](../examples/python/muse_video_2_multimodal.py)。

---

## 三、`claude-fable-5-2` 原生 `/v1/messages` 调用与自动 Fallback

```bash
curl -sS https://modelpop.dev/v1/messages \
  -H "x-api-key: $MODELPOP_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "claude-fable-5-2",
    "max_tokens": 4096,
    "thinking": {"type": "adaptive"},
    "output_config": {"effort": "high"},
    "messages": [
      {"role": "user", "content": "设计一个可崩溃恢复的异步视频任务幂等状态机。"}
    ]
  }'
```

完整 Python 自动 fallback 示例（`429/500/502/503/504` 自动切换至 `claude-opus-5-6`，`400/401/403` 立即抛出）见：[examples/python/claude_fable_5_2_adaptive.py](../examples/python/claude_fable_5_2_adaptive.py)。

---

## 四、计费与相关入口

- **结算与退款口径**：预付美元 `$5 / $20 / $50 / $100`（`$0` 月费、0% 充值手续费），由 **Waffo Pancake MoR** 结算（支持 Visa / Mastercard / AMEX / JCB / Apple Pay / Google Pay / 支付宝 / **微信支付** 等 18 种方式）。**已消耗的 API 额度不可退款，仅剩余未消耗余额 14 天内可原路核退**；生图/视频技术失败自动 `$0` 退回。
- **在线试跑与文档**：[免登录 Web AI Studio (`zh-CN/studio`)](https://modelpop.dev/zh-CN/studio) · [`muse-video-2` 实时价目](https://modelpop.dev/pricing/muse-video-2) · [`claude-fable-5-2` 实时价目](https://modelpop.dev/pricing/claude-fable-5-2) · [Meta 模型专页](https://modelpop.dev/providers/meta)
