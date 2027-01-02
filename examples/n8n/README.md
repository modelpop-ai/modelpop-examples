# n8n AI Image & Video Workflows (ModelPop AI)

Two native-HTTP **n8n** workflow templates (`Workflows → Import from File`) designed for **n8n 2.x default security settings**, **pre-flight spec & storage checks before paid calls**, **image-to-video fidelity**, and **crash/timeout-safe task recovery** without duplicate submissions:

1. **[`faceless-ai-video-pipeline.json`](./faceless-ai-video-pipeline.json)** — Runs pre-flight validation of model/endpoint/resolution/duration AND a real state-file write + read-back probe **before** calling any paid API; generates a keyframe image; validates a non-empty `https://` keyframe URL; submits the video task (supporting both native xAI `POST /v1/videos/generations` with `image: { url }` & `request_id`, and unified `POST /v1/videos` with model-specific payloads & `id`/`task_id`); **persists the task ID to disk before polling** (and surfaces `task_id` + manual recovery steps if a post-submit disk write suddenly fails); and polls `GET /v1/videos/{task_id}` safely without letting lookup errors erase confirmed results.
2. **[`resume-timed-out-video-task.json`](./resume-timed-out-video-task.json)** — **Poll-only recovery workflow (zero image `POST` nodes, zero video submit `POST` nodes)**. Reads a persisted state file or direct `task_id` in a brand-new execution (even after an n8n worker restart). If the saved file is already `succeeded` with a `video_url`, it returns the preserved result directly (`0` HTTP calls) unless `force_refresh = true`; even on forced refresh, HTTP `401`/`403`/`404`/`5xx` lookup errors never overwrite the confirmed `succeeded` record or wipe `video_url`.

---

## Deployment Prerequisites (n8n 2.x Security & Storage)

These templates are built for **self-hosted n8n 2.x with default security restrictions intact** — they do **not** read `$env` in expressions (blocked by default in n8n 2.x) and do **not** ask you to disable global security flags:

1. **Header Auth Credential (Required)**: Create one n8n **Header Auth** credential (`Name: Authorization`, `Value: Bearer sk-your-modelpop-key`) and bind it on all HTTP Request nodes in both workflows (`Generate Keyframe Image`, `Submit Video Task`, `Poll Video Status`). Never hardcode API keys in exported JSON.
2. **Explicit Persistent `state_dir` (Required for Self-Hosted Single-Worker Disk Persistence)**:
   - n8n 2.x restricts `Read/Write Files from Disk` (`N8N_RESTRICT_FILE_ACCESS_TO`) to the running user's `~/.n8n-files` directory by default (not `/tmp`).
   - Create an existing, writable, persistent directory inside your allowed folder (for example `/home/node/.n8n-files/modelpop-tasks` in official Docker deployments) and set `state_dir` in **Set Creative Brief** to that exact absolute path (do not use `~` or relative paths).
   - The workflow verifies write + read-back on `state_file` **before** calling `/v1/images/generations`, so a missing or disallowed path stops at **`0` paid calls**.
3. **n8n Cloud and multi-worker deployments**. [n8n Cloud file access](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.readwritefile/) is restricted to paths under `/home/node/`. Files may disappear between executions. Local files on one worker may also be inaccessible to another worker. On Cloud or multi-worker deployments, replace the `Convert to File` + `Read/Write Files from Disk` + `Extract from File` nodes with a shared durable store (Postgres, Supabase, Redis, Google Sheets, or Airtable) storing `{ task_id, poll_url, model, confirmed_status, video_url, submitted_at }`.

---

## Resume a job after a timeout

Open `resume-timed-out-video-task.json` and bind the same Header Auth credential. In **Set Recovery Input**, provide either the full path of the persisted `state_file` or the saved `task_id`. Leave `state_file` empty when using the ID directly. Run only the recovery workflow. It checks the existing job with GET. Running the main workflow again can incur new image and video charges.

If the submit response was lost and no task ID was returned, check your original execution and usage logs before retrying.

## Real Gateway Contract & Poll Safety Details

- **Pre-Flight Model/Spec Guard (`0` Paid Calls on Invalid Input)**: Endpoint mode (`native_xai` vs `unified_videos`), video model, integer duration, exact allowed resolutions (no silent resolution override on fixed-tier models like `muse-video-2` `720P`, `kling-4.5-preview` `1080P`, or `magi-2` `1080P`), and aspect ratio are validated **before** generating the keyframe image.
- **No Silent First-Frame Loss on Native xAI (`POST /v1/videos/generations`)**: `grok-imagine-video-1.5` on `/v1/videos/generations` parses `image: { url }` (or an `image` string), **not** top-level `image_url`. Sending `image_url` silently falls back to `text_to_video`. `Validate Keyframe & Build Video Payload` enforces a non-empty `https://` keyframe URL and sends `image: { url }` in `native_xai` mode, or model-specific fields (`first_frame`, `images`, `start_image_url`, `input_reference`) in `unified_videos` mode.
- **Native `request_id` vs Unified `id` / `task_id`**: Native `/v1/videos/generations` returns `request_id`; unified `/v1/videos` returns `id` / `task_id`. `Extract & Prepare Task State` reads **strictly from the submit HTTP node's own response** (never picking up unrelated upstream node IDs) and writes task state to disk **before** entering the Wait → Poll loop. If the disk write fails unexpectedly after submit, the workflow stops cleanly and prints `task_id`, `poll_url`, `idempotency_key`, and manual recovery steps instead of hiding the ID.
- **Separate Confirmed Video State (`confirmed_status`) vs Poll Lookup Status (`lookup_status`)**:
  - `HTTP 400/401/403/404/422` on `GET /v1/videos/{task_id}` → `outcome: "poll_lookup_error"` (`lookup_status: "http_4xx_error"`). **Never** rewrites `confirmed_status` to `"failed"` and **never** erases a confirmed `video_url` or overwrites an already-succeeded state file; stops with `0` resubmits and prompts you to check credentials / `task_id`.
  - `HTTP 202` (including empty body) / `pending` / `queued` / `in_progress` → keeps polling up to `max_attempts`, then exits with `outcome: "timed_out"` preserving `task_id` and `state_file` (never falsely marked failed, never resubmitted).
  - `done` / `completed` **with** playable video URL → `confirmed_status: "succeeded"`, `outcome: "succeeded"`.
  - `done` / `completed` **without** a playable video URL (e.g., moderated/filtered output) → `outcome: "completed_no_artifact"` (never misreported as delivered, never resubmitted; note xAI's moderation policy settles blocked requests per provider rules).
  - `HTTP 200` explicit `failed` / `expired` / `cancelled` → `confirmed_status: "failed"`, `outcome: "failed"`, `0` resubmits (verify final credit release / settlement in your ModelPop Usage Logs).
  - Submit timeout / missing task ID / HTTP `200` error envelope → stops cleanly (`outcome: "submit_ambiguous_or_failed"`) with the `Idempotency-Key` so you can inspect ModelPop Usage Logs before retrying.

---

## Model Setup & Live Rates Reference

In **Set Creative Brief**, configure `video_model`, `video_endpoint_mode`, `resolution`, `duration`, and `state_dir` (verify live rates anytime at [modelpop.dev/pricing](https://modelpop.dev/pricing)):

- **Native xAI default (`video_endpoint_mode = "native_xai"`)**: `grok-imagine-video-1.5` (`480p` `$0.029/s` · `720p` `$0.049/s` · `1080p` `$0.088/s`, `1–15s`) on `POST /v1/videos/generations`.
- **Unified `/v1/videos` (`video_endpoint_mode = "unified_videos"`)**:
  - `happywan` (`480P` `$0.028/s` · `720P` `$0.056/s` · `1080P` `$0.112/s`, `4–45s`)
  - `muse-video-2` (fixed `720P` `$0.032/s`, `4–30s`, `$0` ref surcharge)
  - `seedance-2.6` (`720p` `$0.189/s` · `1080p` `$0.429/s` · `4k` `$0.719/s` no ref video, `4–30s`) / `seedance-2.6-flash` (`720p`/`1080p` only)
  - `kling-4.5-preview` (fixed `1080P` `$0.149/s`, `4–45s`)
  - `magi-2` (fixed `1080P` `$0.072/s`, `4–30s`)
  - `MiniMax-H3` (`768P` `$0.037/s` · `1080P` `$0.049/s` · `2K` `$0.061/s`, `4–15s`; no `720p` or `4K`) / `MiniMax-H3-Max` (`768P`–`4K`, `4–30s`)
  - `seedance-2.5` (`480p`/`720p`/`1080p`) / `seedance-2.5-cn` (`480p`/`720p`/`1080p`/`4k`)
- **Keyframe Image**: `gpt-image-2.6-flare` (`$0.011` 1K/2K · `$0.015` 4K), `nano-banana-3` (`$0.019` 1K/2K · `$0.024` 4K), `Seedream5.5` (`$0.017`/`$0.029`), or `midjourney-imagine-v9` (`$0.049×4 = $0.196` 1K / `$0.075×4 = $0.300` 2K `--hd`, 4 separate PNGs/call).

---

## Using MCP or `n8n-nodes-modelpop` With the Same Recovery Pattern

- **MCP (Hosted `https://modelpop.dev/mcp` or `modelpop-mcp-server@1.1.14`)**: Reuse the existing **`modelpop_get_generation_task`** tool directly to resume any saved video `task_id` / `request_id` — **do not call `modelpop_generate_video` again** just to check an older job:
  ```json
  {
    "name": "modelpop_get_generation_task",
    "arguments": {
      "task_type": "video",
      "task_id": "<saved-request_id-or-task_id>"
    }
  }
  ```
- **Community Node (`n8n-nodes-modelpop@1.0.9`) Honest Boundaries**: When `Wait For Video Completion` is enabled, `n8n-nodes-modelpop@1.0.9` schedules up to `126 × 10s = 1,260s` (~21 min) of waits for `muse-video-2` / `seedance-2.6` / `kling-4.5-preview` (plus HTTP round-trip time), includes the `taskId` when polling exhausts, rethrows the raw error after 10 consecutive poll errors, and generates a fresh `Idempotency-Key` if you re-execute the node. For long-queue resilience, toggle **`Wait For Video Completion = OFF`**, save the returned `id` / `task_id` immediately, and recover via [`resume-timed-out-video-task.json`](./resume-timed-out-video-task.json) or MCP `modelpop_get_generation_task`.

---

## Offline Mock Verification (`$0`, Zero Live API Calls)

Run the portable offline mock test suite (validates n8n 2.x default security hygiene, Header Auth credentials, pre-flight spec & storage guards with `0` paid calls, post-submit write-failure recovery output, `401`/`403`/`404` state preservation, restart recovery with `0` POSTs, and all edge cases):

```bash
node --test examples/n8n/test_n8n_workflows.mjs
```

- **Portable Mode (default)**: Runs all portable offline workflow mock tests and explicitly marks optional gateway-source `xai/plugin.js` parser tests as `skipped` when `MODELPOP_XAI_PLUGIN_PATH` is not set.
- **Optional Real Gateway Parser Verification**: If you have the ModelPop gateway repository locally, pass `MODELPOP_XAI_PLUGIN_PATH=/path/to/plugins/tasks/xai/plugin.js` to also execute the real gateway `xai/plugin.js` decoder & `videoStatus` parity tests (an invalid explicit path fails loudly instead of silently skipping).
- **Testing Boundary**: `test_n8n_workflows.mjs` uses an in-process workflow simulator enforcing n8n 2.x `$env` and file-access restrictions; it does not replace running inside a real self-hosted n8n instance or calling live paid APIs.

> Live pricing & reliability telemetry: [https://modelpop.dev/pricing](https://modelpop.dev/pricing) · [https://modelpop.dev/api/public/reliability](https://modelpop.dev/api/public/reliability)
