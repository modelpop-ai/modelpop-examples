/**
 * Zero-dependency ModelPop AI unified media client + 1-line drop-in adapters
 * for `@fal-ai/client` (`fal.subscribe`) and `replicate` (`replicate.run`).
 *
 * Verified directly against ModelPop AI's live `openai_video` task plugins:
 * - Sand AI (`magi-2`): integer `duration` (`4–30`, no `-1`), `1080P`, `ratio`, `generate_audio`, `images: [{url, role}]` (public `https://` only)
 * - Seedance (`seedance-2.5*`, `seedance-2.0*`): `seconds`, `size`, `images[]`, `input_reference`, `metadata.{resolution,ratio}`
 * - Wan (`wan3.0-video*`): `duration`, `resolution` (uppercase `720P`), `ratio`, `images[]`
 * - Grok (`grok-imagine-video-1.5`): `duration`, `resolution` (lowercase `720p`), `aspect_ratio`, `input_reference`
 * - MiniMax (`MiniMax-H3*`): `duration`, `resolution` (uppercase `768P`/`2K`/`4K`), `ratio`, `input_reference`
 *
 * Docs: https://modelpop.dev/docs/#/video
 * Live pricing: https://modelpop.dev/pricing
 */

export const DEFAULT_BASE_URL = 'https://modelpop.dev'

export const MODEL_ALIASES = Object.freeze({
  // Meta Muse Video 2.0 (Video — 720P $0.032/s, 4–30s, toggleable audio, 20 imgs / 5 videos / 5 audios $0 extra)
  'fal-ai/muse-video-2': 'muse-video-2',
  'fal-ai/meta/muse-video-2': 'muse-video-2',
  'meta/muse-video-2': 'muse-video-2',
  'meta/muse-video-2.0': 'muse-video-2',
  'muse-video-2.0': 'muse-video-2',

  // Sand AI Magi-2 (Video — native 1080P synchronized audio, 4–30s, 28% off fal.ai)
  'fal-ai/magi-2': 'magi-2',
  'fal-ai/magi-2/text-to-video': 'magi-2',
  'fal-ai/magi-2/image-to-video': 'magi-2',
  'fal-ai/sand-ai/magi-2': 'magi-2',
  'sand-ai/magi-2': 'magi-2',
  'sandai/magi-2': 'magi-2',
  'magi2': 'magi-2',

  // Seedance 2.5 / 2.0 (Video)
  'fal-ai/bytedance/seedance/v2.5/text-to-video': 'seedance-2.5',
  'fal-ai/bytedance/seedance/v2.5/image-to-video': 'seedance-2.5',
  'fal-ai/bytedance/seedance/v2.5/pro/text-to-video': 'seedance-2.5',
  'fal-ai/bytedance/seedance/v2.5/pro/image-to-video': 'seedance-2.5',
  'fal-ai/seedance-2.5': 'seedance-2.5',
  'doubao-seedance-2.5': 'seedance-2.5',
  'seedance-2.5-pro': 'seedance-2.5',
  'seedance-2.5-pro-cn': 'seedance-2.5-cn',
  'fal-ai/bytedance/seedance/v2.0/text-to-video': 'seedance-2.0',
  'fal-ai/bytedance/seedance/v2.0/image-to-video': 'seedance-2.0',
  'doubao-seedance-2.0': 'seedance-2.0',
  'seedance-2.0-pro': 'seedance-2.0',
  'seedance-2.0-pro-cn': 'seedance-2.0-cn',
  'doubao-seedance-2.0-fast': 'seedance-2.0-fast',

  // Alibaba HappyWan (Wan 4 / Black Falcon — Video, 2–45s, up to 50 ref images / 70 total ref assets)
  'alibaba/happywan': 'happywan',
  'alibaba/happywan/text-to-video': 'happywan',
  'alibaba/happywan/image-to-video': 'happywan',
  'alibaba/happywan/reference-to-video': 'happywan',
  'fal-ai/happywan': 'happywan',
  'wavespeedai/happywan': 'happywan',
  'protoface/happywan': 'happywan',
  'wan-4': 'happywan',
  'wan4': 'happywan',
  'black-falcon': 'happywan',

  // Wan 3.0 (Video)
  'fal-ai/wan/v3.0/text-to-video': 'wan3.0-video',
  'fal-ai/wan/v3.0/image-to-video': 'wan3.0-video',
  'fal-ai/wan-3.0': 'wan3.0-video',
  'wavespeedai/wan-3.0': 'wan3.0-video',
  'wan-video/wan-3.0': 'wan3.0-video',
  'fal-ai/wan/v3.0/prime': 'wan3.0-video-prime',

  // Grok Imagine Video 1.5 (Video)
  'fal-ai/grok-imagine-video': 'grok-imagine-video-1.5',
  'grok-imagine-1.5-video-ext': 'grok-imagine-video-1.5',
  'xai/grok-imagine-video-1.5': 'grok-imagine-video-1.5',

  // MiniMax H3 (Video)
  'fal-ai/minimax/video-01': 'MiniMax-H3',
  'fal-ai/minimax/hailuo-02/standard/text-to-video': 'MiniMax-H3',
  'fal-ai/minimax/hailuo-02/pro/text-to-video': 'MiniMax-H3-Max',
  'minimax/video-01': 'MiniMax-H3',
  'minimax-h3': 'MiniMax-H3',
  'minimax-h3-max': 'MiniMax-H3-Max',

  // GPT Image 2.6 / 2.5 (Image)
  'fal-ai/gpt-image-2.6': 'gpt-image-2.6-sunburst',
  'openai/gpt-image-2.6': 'gpt-image-2.6-sunburst',
  'fal-ai/gpt-image-2.6-flare': 'gpt-image-2.6-flare',
  'fal-ai/gpt-image-2.5': 'gpt-image-2.5-sunburst',

  // Google Nano Banana 3 / Pro / 2.1 (Image)
  'google/nano-banana-3': 'nano-banana-3',
  'fal-ai/nano-banana-3': 'nano-banana-3',
  'wavespeedai/nano-banana-3': 'nano-banana-3',
  'gemini-nano-banana-3': 'nano-banana-3',
  'fal-ai/nano-banana-pro': 'nano-banana-pro',
  'google/nano-banana-pro': 'nano-banana-pro',
  'gemini-3-pro-image-preview': 'nano-banana-pro',
  'fal-ai/nano-banana-2': 'nano-banana-2.1',
  'google/nano-banana-2': 'nano-banana-2.1',
  'gemini-3.1-flash-image-preview': 'nano-banana-2.1',

  // Seedream 5.5 (Image)
  'fal-ai/bytedance/seedream/v5': 'Seedream5.5',
  'bytedance/seedream-5.5': 'Seedream5.5',
  'seedream-5.5': 'Seedream5.5',

  // Midjourney (Image — no Discord required)
  'midjourney/v8.2': 'midjourney-imagine-v8.2',
  'midjourney/v7': 'midjourney-imagine-v7',
  'midjourney/imagine': 'midjourney-imagine',
})

const IMAGE_MODEL_PATTERNS = [
  /^gpt-image-/i,
  /^nano-banana-/i,
  /^seedream/i,
  /^midjourney-/i,
  /-image-/i,
]

export function resolveModelId(model) {
  if (!model || typeof model !== 'string') {
    throw new Error('ModelPop adapter: `model` must be a non-empty string')
  }
  const trimmed = model.trim()
  const withoutHash = trimmed.includes(':') ? trimmed.split(':')[0] : trimmed
  return (
    MODEL_ALIASES[withoutHash] ??
    MODEL_ALIASES[withoutHash.toLowerCase()] ??
    withoutHash
  )
}

export function isImageModel(model) {
  const canonical = resolveModelId(model)
  return IMAGE_MODEL_PATTERNS.some((re) => re.test(canonical))
}

function detectVideoFamily(canonicalModel) {
  const lower = canonicalModel.toLowerCase()
  if (lower.includes('muse-video-2')) return 'muse2'
  if (lower === 'magi-2' || lower.startsWith('magi-')) return 'sandai'
  if (lower === 'happywan') return 'happywan'
  if (lower.includes('seedance')) return 'doubao'
  if (lower.startsWith('wan')) return 'alibaba'
  if (lower.includes('grok')) return 'xai'
  if (lower.includes('minimax') || lower.includes('hailuo')) return 'hailuo'
  return 'generic'
}

function normalizeDuration(value) {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const parsed = Number.parseFloat(String(value).replace(/s$/i, ''))
  return Number.isFinite(parsed) ? parsed : undefined
}

/**
 * Builds the exact `POST /v1/videos` JSON body accepted by each ModelPop video plugin
 * so `resolution`, `ratio`/`aspect_ratio`, `seconds`/`duration`, and `imageUrl` are
 * never silently dropped by upstream plugin decoders.
 */
export function buildUnifiedVideoBody(canonicalModel, { prompt, imageUrl, duration, resolution, ratio, extra = {} }) {
  const family = detectVideoFamily(canonicalModel)
  const normDuration = normalizeDuration(duration)
  const cleanExtra = { ...extra }

  if (family === 'muse2') {
    const dur = normDuration !== undefined ? normDuration : 5
    if (typeof duration === 'boolean' || !Number.isInteger(dur) || dur < 4 || dur > 30) {
      throw new Error(
        `Meta Muse Video 2.0 (${canonicalModel}) requires an integer duration between 4 and 30 seconds (got ${duration}; fractional durations and -1 are not supported).`
      )
    }
    if (resolution && String(resolution).trim().toUpperCase() !== '720P') {
      throw new Error(`Meta Muse Video 2.0 (${canonicalModel}) supports 720P resolution only (got ${resolution}).`)
    }
    const cleanImg = imageUrl ? String(imageUrl).trim() : ''
    const {
      generate_audio: audioOpt,
      last_frame: lastFrameOpt,
      last_frame_url: lastFrameUrlOpt,
      images: refImgsOpt,
      reference_images: refImgsAlias,
      videos: vidsOpt,
      video_urls: vidsAlias,
      audios: audsOpt,
      audio_urls: audsAlias,
      ...restExtra
    } = cleanExtra
    const lastFrame = String(lastFrameOpt || lastFrameUrlOpt || '').trim()
    const refs = [...new Set([...(Array.isArray(refImgsOpt) ? refImgsOpt : []), ...(Array.isArray(refImgsAlias) ? refImgsAlias : [])].map((u) => String(u || '').trim()).filter(Boolean))]
    const videos = [...new Set([...(Array.isArray(vidsOpt) ? vidsOpt : []), ...(Array.isArray(vidsAlias) ? vidsAlias : [])].map((u) => String(u || '').trim()).filter(Boolean))]
    const audios = [...new Set([...(Array.isArray(audsOpt) ? audsOpt : []), ...(Array.isArray(audsAlias) ? audsAlias : [])].map((u) => String(u || '').trim()).filter(Boolean))]
    if (lastFrame && !cleanImg) {
      throw new Error('Meta Muse Video 2.0 requires imageUrl (first_frame) whenever last_frame is set.')
    }
    for (const candidate of [cleanImg, lastFrame, ...refs, ...videos, ...audios]) {
      if (candidate && !/^https:\/\//i.test(candidate)) {
        throw new Error('Meta Muse Video 2.0 requires public https:// media URLs (inline data: URIs and non-HTTPS URLs are not supported).')
      }
    }
    if (refs.length > 20) throw new Error('Meta Muse Video 2.0 supports at most 20 reference images.')
    if (videos.length > 5) throw new Error('Meta Muse Video 2.0 supports at most 5 reference videos.')
    if (audios.length > 5) throw new Error('Meta Muse Video 2.0 supports at most 5 reference audios.')
    return {
      model: canonicalModel,
      prompt,
      duration: dur,
      seconds: String(dur),
      resolution: '720P',
      ...(ratio && ratio !== 'auto' && ratio !== 'adaptive' ? { aspect_ratio: ratio } : {}),
      generate_audio: typeof audioOpt === 'boolean' ? audioOpt : true,
      ...(cleanImg ? { first_frame: cleanImg } : {}),
      ...(lastFrame ? { last_frame: lastFrame } : {}),
      ...(refs.length > 0 ? { images: refs } : {}),
      ...(videos.length > 0 ? { videos } : {}),
      ...(audios.length > 0 ? { audios } : {}),
      ...restExtra,
    }
  }

  if (family === 'sandai') {
    const dur = normDuration !== undefined ? normDuration : 6
    if (typeof duration === 'boolean' || !Number.isInteger(dur) || dur < 4 || dur > 30) {
      throw new Error(
        `Sand AI Magi-2 (${canonicalModel}) requires an integer duration between 4 and 30 seconds (got ${duration}; fractional durations and -1 are not supported).`
      )
    }
    const cleanImg = imageUrl ? String(imageUrl).trim() : ''
    if (cleanImg && !/^https:\/\//i.test(cleanImg)) {
      throw new Error(
        'Sand AI Magi-2 requires public https:// image URLs (inline data: URIs and non-HTTPS URLs are not supported).'
      )
    }
    const { generate_audio: audioOpt, ...restExtra } = cleanExtra
    return {
      model: canonicalModel,
      prompt,
      duration: dur,
      seconds: String(dur),
      resolution: '1080P',
      ...(ratio && ratio !== 'auto' && ratio !== 'adaptive' ? { ratio } : {}),
      generate_audio: typeof audioOpt === 'boolean' ? audioOpt : true,
      ...(cleanImg ? { images: [{ url: cleanImg, role: 'first_frame' }] } : {}),
      ...restExtra,
    }
  }

  if (family === 'doubao') {
    const resLower = resolution ? String(resolution).trim().toLowerCase() : undefined
    const existingMeta =
      cleanExtra.metadata && typeof cleanExtra.metadata === 'object' && !Array.isArray(cleanExtra.metadata)
        ? { ...cleanExtra.metadata }
        : {}
    delete cleanExtra.metadata
    if (resLower && existingMeta.resolution === undefined) existingMeta.resolution = resLower
    if (ratio && existingMeta.ratio === undefined) existingMeta.ratio = ratio

    const body = {
      model: canonicalModel,
      prompt,
      ...(normDuration !== undefined ? { seconds: normDuration } : {}),
      ...(resLower ? { size: resLower } : {}),
      ...(imageUrl ? { images: [imageUrl], input_reference: imageUrl } : {}),
      ...(Object.keys(existingMeta).length > 0 ? { metadata: existingMeta } : {}),
      ...cleanExtra,
    }
    return body
  }

  if (family === 'xai') {
    const resLower = resolution ? String(resolution).trim().toLowerCase() : undefined
    return {
      model: canonicalModel,
      prompt,
      ...(normDuration !== undefined ? { duration: normDuration } : {}),
      ...(resLower ? { resolution: resLower } : {}),
      ...(ratio ? { aspect_ratio: ratio } : {}),
      ...(imageUrl ? { input_reference: imageUrl } : {}),
      ...cleanExtra,
    }
  }

  if (family === 'hailuo') {
    const resUpper = resolution ? String(resolution).trim().toUpperCase() : undefined
    const existingMeta =
      cleanExtra.metadata && typeof cleanExtra.metadata === 'object' && !Array.isArray(cleanExtra.metadata)
        ? { ...cleanExtra.metadata }
        : {}
    delete cleanExtra.metadata
    if (ratio && existingMeta.ratio === undefined) existingMeta.ratio = ratio
    return {
      model: canonicalModel,
      prompt,
      ...(normDuration !== undefined ? { duration: normDuration } : {}),
      ...(resUpper ? { resolution: resUpper } : {}),
      ...(ratio ? { ratio } : {}),
      ...(imageUrl ? { input_reference: imageUrl } : {}),
      ...(Object.keys(existingMeta).length > 0 ? { metadata: existingMeta } : {}),
      ...cleanExtra,
    }
  }

  if (family === 'happywan') {
    const resUpper = resolution ? String(resolution).trim().toUpperCase() : undefined
    return {
      model: canonicalModel,
      prompt,
      ...(normDuration !== undefined ? { duration: normDuration } : {}),
      ...(resUpper ? { resolution: resUpper } : {}),
      ...(ratio ? { ratio } : {}),
      ...(imageUrl ? { first_frame: imageUrl } : {}),
      ...cleanExtra,
    }
  }

  if (family === 'alibaba') {
    const resUpper = resolution ? String(resolution).trim().toUpperCase() : undefined
    return {
      model: canonicalModel,
      prompt,
      ...(normDuration !== undefined ? { duration: normDuration } : {}),
      ...(resUpper ? { resolution: resUpper } : {}),
      ...(ratio ? { ratio } : {}),
      ...(imageUrl ? { images: [imageUrl] } : {}),
      ...cleanExtra,
    }
  }

  return {
    model: canonicalModel,
    prompt,
    ...(normDuration !== undefined ? { seconds: normDuration } : {}),
    ...(resolution ? { resolution } : {}),
    ...(ratio ? { ratio } : {}),
    ...(imageUrl ? { input_reference: imageUrl } : {}),
    ...cleanExtra,
  }
}

function extractVideoUrl(payload, baseUrl, taskId) {
  return (
    payload?.video?.url ??
    payload?.content?.video_url ??
    payload?.content?.url ??
    payload?.task?.content?.url ??
    payload?.video_url ??
    payload?.metadata?.video_url ??
    (taskId ? `${baseUrl}/v1/videos/${encodeURIComponent(taskId)}/content` : undefined)
  )
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export class ModelPopError extends Error {
  constructor(message, { status, body, taskId } = {}) {
    super(message)
    this.name = 'ModelPopError'
    this.status = status
    this.body = body
    this.taskId = taskId
  }
}

export function createModelPopClient(options = {}) {
  const apiKey = options.apiKey ?? process.env.MODELPOP_API_KEY
  const baseUrl = (options.baseUrl ?? process.env.MODELPOP_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '')
  const fetchImpl = options.fetchImpl ?? globalThis.fetch
  const defaultPollIntervalMs = options.pollIntervalMs ?? 5000
  const defaultTimeoutMs = options.timeoutMs ?? 600_000

  if (typeof fetchImpl !== 'function') {
    throw new Error('ModelPop adapter requires global `fetch` (Node 18+) or `options.fetchImpl`')
  }

  function authHeaders(extra = {}) {
    if (!apiKey) {
      throw new Error('Missing MODELPOP_API_KEY. Set process.env.MODELPOP_API_KEY or pass { apiKey }.')
    }
    return {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...extra,
    }
  }

  async function requestJson(path, init = {}) {
    const url = path.startsWith('http') ? path : `${baseUrl}${path}`
    const res = await fetchImpl(url, init)
    const text = await res.text()
    let data
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      data = { raw: text }
    }
    if (!res.ok) {
      const msg = data?.error?.message || data?.message || `HTTP ${res.status}: ${text.slice(0, 300)}`
      throw new ModelPopError(msg, { status: res.status, body: data })
    }
    return data
  }

  async function generateVideo(params) {
    const {
      model,
      prompt,
      imageUrl,
      image_url,
      duration,
      seconds,
      resolution,
      aspectRatio,
      aspect_ratio,
      ratio,
      onQueueUpdate,
      pollIntervalMs = defaultPollIntervalMs,
      timeoutMs = defaultTimeoutMs,
      extra = {},
    } = params

    const canonicalModel = resolveModelId(model)
    const body = buildUnifiedVideoBody(canonicalModel, {
      prompt,
      imageUrl: imageUrl ?? image_url,
      duration: seconds ?? duration,
      resolution,
      ratio: ratio ?? aspectRatio ?? aspect_ratio,
      extra,
    })

    const created = await requestJson('/v1/videos', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    })

    const taskId = created.id ?? created.task_id ?? created.request_id
    if (!taskId) {
      throw new ModelPopError('Video submit response did not include a task id', { body: created })
    }

    const deadline = Date.now() + timeoutMs
    let latest = created

    while (true) {
      const status = String(latest.status ?? 'queued').toLowerCase()
      if (typeof onQueueUpdate === 'function') {
        onQueueUpdate({
          status: status === 'completed' || status === 'succeeded' ? 'COMPLETED' : status.toUpperCase(),
          progress: latest.progress ?? 0,
          taskId,
          raw: latest,
        })
      }

      if (status === 'completed' || status === 'succeeded' || status === 'done') {
        const contentUrl = `${baseUrl}/v1/videos/${encodeURIComponent(taskId)}/content`
        const videoUrl = extractVideoUrl(latest, baseUrl, taskId)
        return {
          id: taskId,
          model: canonicalModel,
          status: 'completed',
          videoUrl,
          contentUrl,
          raw: latest,
        }
      }

      if (status === 'failed' || status === 'error' || status === 'expired' || status === 'cancelled') {
        const errMsg = latest?.error?.message || `Video task ${taskId} ended with status "${status}" (auto-refunded to $0)`
        throw new ModelPopError(errMsg, { body: latest, taskId })
      }

      if (Date.now() >= deadline) {
        throw new ModelPopError(`Timed out waiting for video task ${taskId} after ${timeoutMs}ms`, { taskId, body: latest })
      }

      await sleep(pollIntervalMs)
      latest = await requestJson(`/v1/videos/${encodeURIComponent(taskId)}`, {
        method: 'GET',
        headers: authHeaders(),
      })
    }
  }

  async function generateImage(params) {
    const {
      model,
      prompt,
      size,
      image_size,
      n,
      num_images,
      responseFormat,
      response_format,
      onQueueUpdate,
      pollIntervalMs = defaultPollIntervalMs,
      timeoutMs = defaultTimeoutMs,
      extra = {},
    } = params

    const canonicalModel = resolveModelId(model)

    if (canonicalModel === 'midjourney-imagine') {
      const created = await requestJson('/generations', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ model: canonicalModel, prompt, n: n ?? num_images ?? 1, ...extra }),
      })
      const taskId = created.id ?? created.task_id
      if (!taskId) {
        throw new ModelPopError('Midjourney async submit did not return task id', { body: created })
      }
      const deadline = Date.now() + timeoutMs
      let latest = created
      while (true) {
        const status = String(latest.status ?? 'SUBMITTED').toUpperCase()
        if (typeof onQueueUpdate === 'function') {
          onQueueUpdate({ status, taskId, raw: latest })
        }
        if (status === 'SUCCESS' || status === 'COMPLETED' || status === 'SUCCEEDED') {
          const urls = [
            latest.imageUrl,
            latest.image_url,
            ...(Array.isArray(latest.data) ? latest.data.map((d) => d?.url).filter(Boolean) : []),
          ].filter(Boolean)
          return {
            id: taskId,
            model: canonicalModel,
            images: urls.map((url) => ({ url })),
            raw: latest,
          }
        }
        if (status === 'FAILURE' || status === 'FAILED' || status === 'ERROR') {
          throw new ModelPopError(latest?.failReason || `Midjourney task ${taskId} failed (auto-refunded to $0)`, {
            taskId,
            body: latest,
          })
        }
        if (Date.now() >= deadline) {
          throw new ModelPopError(`Timed out waiting for Midjourney task ${taskId}`, { taskId, body: latest })
        }
        await sleep(pollIntervalMs)
        latest = await requestJson(`/generations/${encodeURIComponent(taskId)}`, {
          method: 'GET',
          headers: authHeaders(),
        })
      }
    }

    const body = {
      model: canonicalModel,
      prompt,
      ...(size || image_size ? { size: size ?? image_size } : {}),
      ...(n ?? num_images ? { n: n ?? num_images } : {}),
      ...(responseFormat || response_format ? { response_format: responseFormat ?? response_format } : {}),
      ...extra,
    }

    const res = await requestJson('/v1/images/generations', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    })

    const images = Array.isArray(res.data)
      ? res.data.map((item) => ({
          url: item.url,
          b64_json: item.b64_json,
          revised_prompt: item.revised_prompt,
        }))
      : []

    return {
      model: canonicalModel,
      images,
      raw: res,
    }
  }

  const fal = {
    async subscribe(endpointId, opts = {}) {
      const input = opts.input ?? {}
      const canonicalModel = resolveModelId(endpointId)

      if (isImageModel(canonicalModel)) {
        const { prompt, image_size, size, num_images, n, response_format, ...rest } = input
        const out = await generateImage({
          model: canonicalModel,
          prompt,
          size: size ?? (typeof image_size === 'string' ? image_size : undefined),
          n: n ?? num_images,
          response_format,
          onQueueUpdate: opts.onQueueUpdate,
          pollIntervalMs: opts.pollInterval ?? defaultPollIntervalMs,
          timeoutMs: opts.timeoutMs ?? defaultTimeoutMs,
          extra: rest,
        })
        return {
          data: { images: out.images },
          requestId: out.id ?? out.raw?.created?.toString() ?? 'sync',
        }
      }

      const { prompt, image_url, duration, seconds, resolution, aspect_ratio, ratio, ...rest } = input
      const out = await generateVideo({
        model: canonicalModel,
        prompt,
        imageUrl: image_url,
        duration: seconds ?? duration,
        resolution,
        ratio: ratio ?? aspect_ratio,
        onQueueUpdate: opts.onQueueUpdate,
        pollIntervalMs: opts.pollInterval ?? defaultPollIntervalMs,
        timeoutMs: opts.timeoutMs ?? defaultTimeoutMs,
        extra: rest,
      })

      return {
        data: {
          video: {
            url: out.videoUrl,
            content_url: out.contentUrl,
          },
        },
        requestId: out.id,
      }
    },
  }

  const replicate = {
    async run(modelRef, opts = {}) {
      const input = opts.input ?? {}
      const canonicalModel = resolveModelId(modelRef)

      if (isImageModel(canonicalModel)) {
        const { prompt, size, aspect_ratio, num_outputs, n, ...rest } = input
        const out = await generateImage({
          model: canonicalModel,
          prompt,
          size,
          n: n ?? num_outputs,
          pollIntervalMs: opts.pollIntervalMs ?? defaultPollIntervalMs,
          timeoutMs: opts.timeoutMs ?? defaultTimeoutMs,
          extra: { ...(aspect_ratio ? { aspect_ratio } : {}), ...rest },
        })
        return out.images.map((img) => img.url ?? img.b64_json).filter(Boolean)
      }

      const { prompt, image, image_url, duration, seconds, resolution, aspect_ratio, ratio, ...rest } = input
      const out = await generateVideo({
        model: canonicalModel,
        prompt,
        imageUrl: image_url ?? image,
        duration: seconds ?? duration,
        resolution,
        ratio: ratio ?? aspect_ratio,
        pollIntervalMs: opts.pollIntervalMs ?? defaultPollIntervalMs,
        timeoutMs: opts.timeoutMs ?? defaultTimeoutMs,
        extra: rest,
      })
      return out.videoUrl
    },
  }

  return {
    generateVideo,
    generateImage,
    fal,
    replicate,
    resolveModelId,
    buildUnifiedVideoBody,
  }
}

let defaultClient
function getDefaultClient() {
  if (!defaultClient) {
    defaultClient = createModelPopClient()
  }
  return defaultClient
}

export const fal = {
  subscribe(endpointId, opts) {
    return getDefaultClient().fal.subscribe(endpointId, opts)
  },
}

export const replicate = {
  run(modelRef, opts) {
    return getDefaultClient().replicate.run(modelRef, opts)
  },
}

export function generateVideo(params) {
  return getDefaultClient().generateVideo(params)
}

export function generateImage(params) {
  return getDefaultClient().generateImage(params)
}
