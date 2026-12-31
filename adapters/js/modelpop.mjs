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

  // ByteDance Seedance 2.6 & 2.6-Flash (Video — 4K + full Omni-Ref, 4–30s, 3-tier redundant)
  'fal-ai/bytedance/seedance/v2.6/text-to-video': 'seedance-2.6',
  'fal-ai/bytedance/seedance/v2.6/image-to-video': 'seedance-2.6',
  'fal-ai/seedance-2.6': 'seedance-2.6',
  'bytedance/seedance-2.6': 'seedance-2.6',
  'fal-ai/seedance-2.6-flash': 'seedance-2.6-flash',
  'bytedance/seedance-2.6-flash': 'seedance-2.6-flash',

  // Kling 4.5 Preview (Video — 1080P 4–45s continuous shots + stereo audio, 2-tier redundant)
  'fal-ai/kling-video/v4.5/text-to-video': 'kling-4.5-preview',
  'fal-ai/kling-video/v4.5/image-to-video': 'kling-4.5-preview',
  'fal-ai/kling-4.5': 'kling-4.5-preview',
  'kling/kling-4.5-preview': 'kling-4.5-preview',
  'kling-4.5': 'kling-4.5-preview',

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

  // Alibaba HappyWan (Wan 4 / Black Falcon — Video, 4–45s, up to 50 ref images / 70 total ref assets)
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
  'midjourney/v9': 'midjourney-imagine-v9',
  'midjourney-v9': 'midjourney-imagine-v9',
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

export const ASYNC_QUEUE_VIDEO_MODELS = new Set([
  'muse-video-2',
  'seedance-2.6',
  'seedance-2.6-flash',
  'kling-4.5-preview',
])

export function defaultVideoTimeoutMs(model) {
  const canonical = resolveModelId(model).toLowerCase()
  if (ASYNC_QUEUE_VIDEO_MODELS.has(canonical) || canonical.includes('kling-4.5') || canonical.includes('kling4.5')) {
    return 1_260_000 // 21 min for async production render queues
  }
  return 600_000
}

function detectVideoFamily(canonicalModel) {
  const lower = canonicalModel.toLowerCase()
  if (lower.includes('muse-video-2')) return 'muse2'
  if (lower === 'seedance-2.6' || lower === 'seedance-2.6-flash') return 'seedance26'
  if (lower.includes('kling-4.5') || lower.includes('kling4.5')) return 'kling45'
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
    const cleanRatio = ratio ? String(ratio).trim() : ''
    const allowedMuseRatios = new Set(['16:9', '9:16', '1:1', '4:3', '3:4', '21:9'])
    if (cleanRatio && !['auto', 'adaptive'].includes(cleanRatio.toLowerCase()) && !allowedMuseRatios.has(cleanRatio)) {
      throw new Error(
        `Meta Muse Video 2.0 (${canonicalModel}) supports aspect ratios 16:9, 9:16, 1:1, 4:3, 3:4, or 21:9 only (got ${ratio}; 9:21 is not supported).`
      )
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
      ...(cleanRatio && !['auto', 'adaptive'].includes(cleanRatio.toLowerCase()) ? { aspect_ratio: cleanRatio } : {}),
      // First+last frame interpolation requires synchronized native audio.
      generate_audio: lastFrame ? true : (typeof audioOpt === 'boolean' ? audioOpt : true),
      ...(cleanImg ? { first_frame: cleanImg } : {}),
      ...(lastFrame ? { last_frame: lastFrame } : {}),
      ...(refs.length > 0 ? { images: refs } : {}),
      ...(videos.length > 0 ? { videos } : {}),
      ...(audios.length > 0 ? { audios } : {}),
      ...restExtra,
    }
  }

  if (family === 'seedance26') {
    const isFlash = canonicalModel.toLowerCase() === 'seedance-2.6-flash'
    const maxImgs = isFlash ? 10 : 30
    const maxVids = isFlash ? 5 : 10
    const maxAuds = isFlash ? 5 : 10
    const dur = normDuration !== undefined ? normDuration : 5
    if (typeof duration === 'boolean' || !Number.isInteger(dur) || dur < 4 || dur > 30) {
      throw new Error(`${canonicalModel} requires an integer duration between 4 and 30 seconds (got ${duration}; auto/-1 is not supported).`)
    }
    const normRes = resolution ? String(resolution).trim().toLowerCase() : '720p'
    const allowedRes = isFlash ? ['720p', '1080p'] : ['720p', '1080p', '4k']
    if (!allowedRes.includes(normRes)) {
      throw new Error(`${canonicalModel} supports ${allowedRes.join('/')} only (got ${resolution}).`)
    }
    const cleanImg = imageUrl ? String(imageUrl).trim() : ''
    const {
      last_frame: lastFrameOpt,
      last_frame_url: lastFrameUrlOpt,
      images: refImgsOpt,
      reference_images: refImgsAlias,
      videos: vidsOpt,
      video_urls: vidsAlias,
      audios: audsOpt,
      audio_urls: audsAlias,
      generate_audio: audioOpt,
      ...restExtra
    } = cleanExtra
    if (audioOpt === false) {
      throw new Error(`${canonicalModel} always generates native stereo audio (generate_audio=false is not supported).`)
    }
    const lastFrame = String(lastFrameOpt || lastFrameUrlOpt || '').trim()
    const refs = [...new Set([...(Array.isArray(refImgsOpt) ? refImgsOpt : []), ...(Array.isArray(refImgsAlias) ? refImgsAlias : [])].map((u) => String(u || '').trim()).filter(Boolean))]
    const videos = [...new Set([...(Array.isArray(vidsOpt) ? vidsOpt : []), ...(Array.isArray(vidsAlias) ? vidsAlias : [])].map((u) => String(u || '').trim()).filter(Boolean))]
    const audios = [...new Set([...(Array.isArray(audsOpt) ? audsOpt : []), ...(Array.isArray(audsAlias) ? audsAlias : [])].map((u) => String(u || '').trim()).filter(Boolean))]
    if (lastFrame && !cleanImg) throw new Error(`${canonicalModel} requires imageUrl (first_frame) whenever last_frame is set.`)
    if (lastFrame && (refs.length > 0 || videos.length > 0)) {
      throw new Error(`${canonicalModel} does not allow mixing first/last frame with reference images or videos.`)
    }
    for (const candidate of [cleanImg, lastFrame, ...refs, ...videos, ...audios]) {
      if (candidate && !/^https:\/\//i.test(candidate)) {
        throw new Error(`${canonicalModel} requires public https:// media URLs.`)
      }
    }
    if (videos.length > maxVids) throw new Error(`${canonicalModel} supports at most ${maxVids} reference videos.`)
    if (audios.length > maxAuds) throw new Error(`${canonicalModel} supports at most ${maxAuds} reference audios.`)
    const body = {
      model: canonicalModel,
      prompt,
      duration: dur,
      seconds: String(dur),
      resolution: normRes,
      ...(ratio && ratio !== 'auto' ? { aspect_ratio: ratio } : {}),
      ...restExtra,
    }
    if (lastFrame) {
      body.first_frame = cleanImg
      body.last_frame = lastFrame
    } else if (cleanImg || refs.length > 0) {
      const allImgs = [...new Set([cleanImg, ...refs].filter(Boolean))]
      if (allImgs.length > maxImgs) throw new Error(`${canonicalModel} supports at most ${maxImgs} reference images.`)
      body.images = allImgs
    }
    if (videos.length > 0) body.videos = videos
    if (audios.length > 0) body.audios = audios
    return body
  }

  if (family === 'kling45') {
    if (String(prompt || '').trim().length > 2500) {
      throw new Error(`Kling 4.5 Preview (${canonicalModel}) prompt must be at most 2500 characters.`)
    }
    const dur = normDuration !== undefined ? normDuration : 5
    if (typeof duration === 'boolean' || !Number.isInteger(dur) || dur < 4 || dur > 45) {
      throw new Error(`Kling 4.5 Preview (${canonicalModel}) requires an integer duration between 4 and 45 seconds (got ${duration}).`)
    }
    if (resolution && String(resolution).trim().toUpperCase() !== '1080P') {
      throw new Error(`Kling 4.5 Preview (${canonicalModel}) supports 1080P resolution only (got ${resolution}).`)
    }
    const cleanImg = imageUrl ? String(imageUrl).trim() : ''
    const { last_frame: lastFrameOpt, last_frame_url: lastFrameUrlOpt, end_image_url: endImgOpt, videos: vidsOpt, video_urls: vidsAlias, audios: audsOpt, audio_urls: audsAlias, generate_audio: audioOpt, ...restExtra } = cleanExtra
    if (audioOpt === false) throw new Error('Kling 4.5 Preview always generates native stereo audio.')
    if ((Array.isArray(vidsOpt) && vidsOpt.length) || (Array.isArray(vidsAlias) && vidsAlias.length) || (Array.isArray(audsOpt) && audsOpt.length) || (Array.isArray(audsAlias) && audsAlias.length)) {
      throw new Error('Kling 4.5 Preview does not support reference video or audio.')
    }
    const endImg = String(endImgOpt || lastFrameOpt || lastFrameUrlOpt || '').trim()
    if (endImg && !cleanImg) throw new Error('Kling 4.5 Preview requires start_image_url (imageUrl) when end_image_url is set.')
    for (const candidate of [cleanImg, endImg]) {
      if (candidate && !/^https:\/\//i.test(candidate)) throw new Error('Kling 4.5 Preview requires public https:// image URLs.')
    }
    return {
      model: canonicalModel,
      prompt,
      duration: dur,
      seconds: String(dur),
      resolution: '1080P',
      ...(ratio && ratio !== 'auto' && ratio !== 'adaptive' ? { aspect_ratio: ratio } : {}),
      ...(cleanImg ? { start_image_url: cleanImg } : {}),
      ...(endImg ? { end_image_url: endImg } : {}),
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
    const lower = canonicalModel.toLowerCase()
    const maxDur = lower.includes('1.5') || lower.includes('1.0') ? 12 : lower.includes('2.0') ? 15 : 30
    if (duration !== undefined && duration !== null && duration !== '') {
      if (typeof duration === 'boolean' || !Number.isInteger(normDuration) || (normDuration !== -1 && (normDuration < 4 || normDuration > maxDur))) {
        throw new Error(`${canonicalModel} requires an integer duration between 4 and ${maxDur} seconds (or -1 for auto; got ${duration}).`)
      }
    }
    const resLower = resolution ? String(resolution).trim().toLowerCase() : undefined
    const existingMeta =
      cleanExtra.metadata && typeof cleanExtra.metadata === 'object' && !Array.isArray(cleanExtra.metadata)
        ? { ...cleanExtra.metadata }
        : {}
    delete cleanExtra.metadata
    if (resLower && existingMeta.resolution === undefined) existingMeta.resolution = resLower
    if (ratio && existingMeta.ratio === undefined) existingMeta.ratio = ratio

    const hasMetaContent = Array.isArray(existingMeta.content) && existingMeta.content.length > 0
    const body = {
      model: canonicalModel,
      prompt,
      ...(normDuration !== undefined ? { seconds: normDuration } : {}),
      ...(resLower ? { size: resLower } : {}),
      ...(imageUrl && !hasMetaContent ? { images: [imageUrl], input_reference: imageUrl } : {}),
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
    const lower = canonicalModel.toLowerCase()
    const isH3Max = lower.includes('h3-max') || lower.includes('h3_max')
    const maxDur = isH3Max ? 30 : 15
    if (duration !== undefined && duration !== null && duration !== '') {
      if (typeof duration === 'boolean' || !Number.isInteger(normDuration) || normDuration < 4 || normDuration > maxDur) {
        throw new Error(`${canonicalModel} requires an integer duration between 4 and ${maxDur} seconds (got ${duration}).`)
      }
    }
    const resUpper = resolution ? String(resolution).trim().toUpperCase() : undefined
    const allowedRes = isH3Max ? ['768P', '1080P', '2K', '4K'] : ['768P', '1080P', '2K']
    if (resUpper && !allowedRes.includes(resUpper)) {
      const hint = !isH3Max && resUpper === '4K' ? ' (use MiniMax-H3-Max for 4K)' : ''
      throw new Error(`${canonicalModel} supports ${allowedRes.join(', ')} resolution only${hint} (got ${resolution}).`)
    }
    const refVids = [
      ...(Array.isArray(cleanExtra.videos) ? cleanExtra.videos : []),
      ...(Array.isArray(cleanExtra.video_urls) ? cleanExtra.video_urls : []),
    ].filter(Boolean)
    if (!isH3Max && refVids.length > 0) {
      throw new Error('MiniMax-H3 does not support reference videos (use MiniMax-H3-Max for reference video input).')
    }
    const existingMeta =
      cleanExtra.metadata && typeof cleanExtra.metadata === 'object' && !Array.isArray(cleanExtra.metadata)
        ? { ...cleanExtra.metadata }
        : {}
    delete cleanExtra.metadata
    if (ratio && existingMeta.ratio === undefined) existingMeta.ratio = ratio
    const hasMetaContent = Array.isArray(existingMeta.content) && existingMeta.content.length > 0
    return {
      model: canonicalModel,
      prompt,
      ...(normDuration !== undefined ? { duration: normDuration } : {}),
      ...(resUpper ? { resolution: resUpper } : {}),
      ...(ratio ? { ratio } : {}),
      ...(imageUrl && !hasMetaContent ? { input_reference: imageUrl } : {}),
      ...(Object.keys(existingMeta).length > 0 ? { metadata: existingMeta } : {}),
      ...cleanExtra,
    }
  }

  if (family === 'happywan') {
    if (duration !== undefined && duration !== null && duration !== '') {
      if (typeof duration === 'boolean' || !Number.isInteger(normDuration) || normDuration < 4 || normDuration > 45) {
        throw new Error(
          `HappyWan (${canonicalModel}) requires an integer duration between 4 and 45 seconds (got ${duration}; auto/-1 is not supported).`
        )
      }
    }
    const resUpper = resolution ? String(resolution).trim().toUpperCase() : undefined
    if (resUpper && !['480P', '720P', '1080P'].includes(resUpper)) {
      throw new Error(`HappyWan (${canonicalModel}) supports 480P, 720P, or 1080P resolution only (got ${resolution}).`)
    }
    const cleanImg = imageUrl ? String(imageUrl).trim() : ''
    const lastFrame = String(cleanExtra.last_frame || cleanExtra.last_frame_url || '').trim()
    if (lastFrame && !cleanImg) {
      throw new Error(`HappyWan (${canonicalModel}) requires imageUrl (first_frame) whenever last_frame is set.`)
    }
    const refImgs = [...new Set((Array.isArray(cleanExtra.reference_images) ? cleanExtra.reference_images : []).map((u) => String(u || '').trim()).filter(Boolean))]
    const videos = [...new Set([...(Array.isArray(cleanExtra.videos) ? cleanExtra.videos : []), ...(Array.isArray(cleanExtra.video_urls) ? cleanExtra.video_urls : [])].map((u) => String(u || '').trim()).filter(Boolean))]
    const audios = [...new Set([...(Array.isArray(cleanExtra.audios) ? cleanExtra.audios : []), ...(Array.isArray(cleanExtra.audio_urls) ? cleanExtra.audio_urls : [])].map((u) => String(u || '').trim()).filter(Boolean))]
    for (const candidate of [cleanImg, lastFrame, ...refImgs, ...videos, ...audios]) {
      if (candidate && !/^https:\/\//i.test(candidate)) {
        throw new Error(`HappyWan (${canonicalModel}) requires public https:// media URLs.`)
      }
    }
    const frameSet = new Set([cleanImg, lastFrame].filter(Boolean))
    if (frameSet.size > 0) {
      if (videos.length > 0 || audios.length > 0) {
        throw new Error(`HappyWan (${canonicalModel}) cannot mix first_frame/last_frame with reference videos or audios.`)
      }
      if (refImgs.some((u) => !frameSet.has(u))) {
        throw new Error(`HappyWan (${canonicalModel}) cannot mix first_frame/last_frame with different reference_images URLs.`)
      }
      delete cleanExtra.reference_images
    }
    return {
      model: canonicalModel,
      prompt,
      ...(normDuration !== undefined ? { duration: normDuration } : {}),
      ...(resUpper ? { resolution: resUpper } : {}),
      ...(ratio ? { ratio } : {}),
      ...(cleanImg ? { first_frame: cleanImg } : {}),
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
  const explicitDefaultTimeoutMs = options.timeoutMs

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
      timeoutMs,
      extra = {},
    } = params

    const canonicalModel = resolveModelId(model)
    const effectiveTimeoutMs = timeoutMs ?? explicitDefaultTimeoutMs ?? defaultVideoTimeoutMs(canonicalModel)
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

    const deadline = Date.now() + effectiveTimeoutMs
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
        throw new ModelPopError(`Timed out waiting for video task ${taskId} after ${effectiveTimeoutMs}ms`, { taskId, body: latest })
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
      timeoutMs,
      extra = {},
    } = params

    const canonicalModel = resolveModelId(model)
    const effectiveTimeoutMs = timeoutMs ?? explicitDefaultTimeoutMs ?? defaultVideoTimeoutMs(canonicalModel)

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
      const deadline = Date.now() + effectiveTimeoutMs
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
          timeoutMs: opts.timeoutMs ?? explicitDefaultTimeoutMs,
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
        timeoutMs: opts.timeoutMs ?? explicitDefaultTimeoutMs,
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
          timeoutMs: opts.timeoutMs ?? explicitDefaultTimeoutMs,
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
        timeoutMs: opts.timeoutMs ?? explicitDefaultTimeoutMs,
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
