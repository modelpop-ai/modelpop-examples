import test from 'node:test'
import assert from 'node:assert/strict'
import { buildUnifiedVideoBody, createModelPopClient, defaultVideoTimeoutMs, resolveModelId, ModelPopError } from './modelpop.mjs'

function makeMockFetch(routes) {
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined })
    const handler = routes.shift()
    if (!handler) throw new Error(`Unexpected fetch call: ${init.method ?? 'GET'} ${url}`)
    const res = typeof handler === 'function' ? handler(url, init) : handler
    return {
      ok: (res.status ?? 200) >= 200 && (res.status ?? 200) < 300,
      status: res.status ?? 200,
      text: async () => JSON.stringify(res.body ?? {}),
    }
  }
  return { fetchImpl, calls }
}

test('resolveModelId maps fal/Replicate/vendor aliases to live ModelPop canonical IDs', () => {
  assert.equal(resolveModelId('fal-ai/bytedance/seedance/v2.5/text-to-video'), 'seedance-2.5')
  assert.equal(resolveModelId('doubao-seedance-2.5'), 'seedance-2.5')
  assert.equal(resolveModelId('seedance-2.5'), 'seedance-2.5')
  assert.equal(resolveModelId('fal-ai/wan/v3.0/text-to-video'), 'wan3.0-video')
  assert.equal(resolveModelId('gemini-3-pro-image-preview'), 'nano-banana-pro')
  assert.equal(resolveModelId('google/nano-banana-3'), 'nano-banana-3')
  assert.equal(resolveModelId('fal-ai/nano-banana-3'), 'nano-banana-3')
  assert.equal(resolveModelId('wavespeedai/nano-banana-3'), 'nano-banana-3')
  assert.equal(resolveModelId('bytedance/seedream-5.5:abc123'), 'Seedream5.5')
  assert.equal(resolveModelId('midjourney/v9'), 'midjourney-imagine-v9')
  assert.equal(resolveModelId('midjourney-v9'), 'midjourney-imagine-v9')
  assert.equal(resolveModelId('midjourney-imagine-v9'), 'midjourney-imagine-v9')
  assert.equal(resolveModelId('midjourney/v8.2'), 'midjourney-imagine-v8.2')
})

test('buildUnifiedVideoBody emits exact backend-verified payloads for all 4 video families', () => {
  // 1. Seedance (doubao plugin): seconds + size + images[] + input_reference + metadata.{resolution,ratio}
  assert.deepEqual(
    buildUnifiedVideoBody('seedance-2.5', {
      prompt: 'Rain on neon street',
      imageUrl: 'https://example.com/f.png',
      duration: '5',
      resolution: '720P',
      ratio: '16:9',
    }),
    {
      model: 'seedance-2.5',
      prompt: 'Rain on neon street',
      seconds: 5,
      size: '720p',
      images: ['https://example.com/f.png'],
      input_reference: 'https://example.com/f.png',
      metadata: { resolution: '720p', ratio: '16:9' },
    }
  )

  // 2. Wan 3.0 (alibaba plugin): duration + uppercase resolution + ratio + images[]
  assert.deepEqual(
    buildUnifiedVideoBody('wan3.0-video', {
      prompt: 'Ocean waves',
      imageUrl: 'https://example.com/w.png',
      duration: 5,
      resolution: '720p',
      ratio: '16:9',
    }),
    {
      model: 'wan3.0-video',
      prompt: 'Ocean waves',
      duration: 5,
      resolution: '720P',
      ratio: '16:9',
      images: ['https://example.com/w.png'],
    }
  )

  // 3. Grok Imagine Video 1.5 (xai plugin): duration + lowercase resolution + aspect_ratio + input_reference
  assert.deepEqual(
    buildUnifiedVideoBody('grok-imagine-video-1.5', {
      prompt: 'Sunset ridge',
      imageUrl: 'https://example.com/g.png',
      duration: 5,
      resolution: '720P',
      ratio: '16:9',
    }),
    {
      model: 'grok-imagine-video-1.5',
      prompt: 'Sunset ridge',
      duration: 5,
      resolution: '720p',
      aspect_ratio: '16:9',
      input_reference: 'https://example.com/g.png',
    }
  )

  // 4. MiniMax H3 (hailuo plugin): duration + uppercase resolution + ratio + input_reference
  assert.deepEqual(
    buildUnifiedVideoBody('MiniMax-H3', {
      prompt: 'Studio headphones',
      imageUrl: 'https://example.com/m.png',
      duration: 5,
      resolution: '768p',
      ratio: '16:9',
    }),
    {
      model: 'MiniMax-H3',
      prompt: 'Studio headphones',
      duration: 5,
      resolution: '768P',
      ratio: '16:9',
      input_reference: 'https://example.com/m.png',
      metadata: { ratio: '16:9' },
    }
  )
})

test('fal.subscribe video submits Seedance I2V to /v1/videos with exact doubao fields and auto-polls', async () => {
  const { fetchImpl, calls } = makeMockFetch([
    { status: 200, body: { id: 'vid_123', status: 'queued', progress: 0 } },
    { status: 200, body: { id: 'vid_123', status: 'in_progress', progress: 55 } },
    { status: 200, body: { id: 'vid_123', status: 'completed', progress: 100, video: { url: 'https://cdn.modelpop.dev/vid_123.mp4' } } },
  ])
  const client = createModelPopClient({ apiKey: 'sk-test', fetchImpl, pollIntervalMs: 1 })
  const statuses = []

  const result = await client.fal.subscribe('fal-ai/bytedance/seedance/v2.5/image-to-video', {
    input: {
      prompt: 'Cinematic golden hour over cedar lake',
      image_url: 'https://example.com/frame.png',
      duration: '5',
      resolution: '720p',
      aspect_ratio: '16:9',
    },
    onQueueUpdate: (u) => statuses.push(u.status),
  })

  assert.equal(result.requestId, 'vid_123')
  assert.equal(result.data.video.url, 'https://cdn.modelpop.dev/vid_123.mp4')
  assert.equal(result.data.video.content_url, 'https://modelpop.dev/v1/videos/vid_123/content')
  assert.deepEqual(statuses, ['QUEUED', 'IN_PROGRESS', 'COMPLETED'])

  assert.equal(calls.length, 3)
  assert.equal(calls[0].url, 'https://modelpop.dev/v1/videos')
  assert.deepEqual(calls[0].body, {
    model: 'seedance-2.5',
    prompt: 'Cinematic golden hour over cedar lake',
    seconds: 5,
    size: '720p',
    images: ['https://example.com/frame.png'],
    input_reference: 'https://example.com/frame.png',
    metadata: { resolution: '720p', ratio: '16:9' },
  })
  assert.equal(calls[1].url, 'https://modelpop.dev/v1/videos/vid_123')
})

test('fal.subscribe image routes to /v1/images/generations and returns fal-shaped images[]', async () => {
  const { fetchImpl, calls } = makeMockFetch([
    { status: 200, body: { created: 1733550000, data: [{ url: 'https://cdn.modelpop.dev/img_1.png' }] } },
  ])
  const client = createModelPopClient({ apiKey: 'sk-test', fetchImpl })

  const result = await client.fal.subscribe('fal-ai/nano-banana-pro', {
    input: { prompt: 'Studio ceramic cup', image_size: '1K', num_images: 1 },
  })

  assert.equal(calls[0].url, 'https://modelpop.dev/v1/images/generations')
  assert.equal(calls[0].body.model, 'nano-banana-pro')
  assert.equal(calls[0].body.size, '1K')
  assert.equal(result.data.images[0].url, 'https://cdn.modelpop.dev/img_1.png')
})

test('replicate.run returns video URL string for video models and URL array for image models', async () => {
  const { fetchImpl } = makeMockFetch([
    { status: 200, body: { id: 'wan_7', status: 'completed', video: { url: 'https://cdn.modelpop.dev/wan_7.mp4' } } },
    { status: 200, body: { data: [{ url: 'https://cdn.modelpop.dev/mj_1.png' }, { url: 'https://cdn.modelpop.dev/mj_2.png' }] } },
  ])
  const client = createModelPopClient({ apiKey: 'sk-test', fetchImpl, pollIntervalMs: 1 })

  const videoUrl = await client.replicate.run('wan-video/wan-3.0:deadbeef', {
    input: { prompt: 'Ocean waves at dawn', duration: 5, resolution: '720P' },
  })
  assert.equal(videoUrl, 'https://cdn.modelpop.dev/wan_7.mp4')

  const images = await client.replicate.run('midjourney/v8.2', {
    input: { prompt: 'Minimalist studio --ar 16:9 --hd' },
  })
  assert.deepEqual(images, ['https://cdn.modelpop.dev/mj_1.png', 'https://cdn.modelpop.dev/mj_2.png'])
})

test('generateVideo throws ModelPopError when task fails (auto-refunded to $0)', async () => {
  const { fetchImpl } = makeMockFetch([
    { status: 200, body: { id: 'vid_fail', status: 'queued' } },
    { status: 200, body: { id: 'vid_fail', status: 'failed', error: { message: 'Safety check rejected prompt' } } },
  ])
  const client = createModelPopClient({ apiKey: 'sk-test', fetchImpl, pollIntervalMs: 1 })

  await assert.rejects(
    () => client.generateVideo({ model: 'MiniMax-H3', prompt: 'test', duration: 5 }),
    (err) => err instanceof ModelPopError && err.taskId === 'vid_fail' && /Safety check/.test(err.message)
  )
})

test('magi-2 aliases & sandai video builder enforce 1080P, 4-30s int, generate_audio & strict https://', () => {
  assert.equal(resolveModelId('fal-ai/magi-2'), 'magi-2')
  assert.equal(resolveModelId('fal-ai/magi-2/image-to-video'), 'magi-2')
  assert.equal(resolveModelId('sand-ai/magi-2'), 'magi-2')

  assert.deepEqual(
    buildUnifiedVideoBody('magi-2', {
      prompt: 'Rain-slicked Taipei night market wok chef',
      imageUrl: 'https://example.com/start.png',
      duration: '6s',
      ratio: '16:9',
    }),
    {
      model: 'magi-2',
      prompt: 'Rain-slicked Taipei night market wok chef',
      duration: 6,
      seconds: '6',
      resolution: '1080P',
      ratio: '16:9',
      generate_audio: true,
      images: [{ url: 'https://example.com/start.png', role: 'first_frame' }],
    }
  )

  for (const badDur of [-1, 3, 31, 5.5, '5.5s', true]) {
    assert.throws(() => buildUnifiedVideoBody('magi-2', { prompt: 'x', duration: badDur }), /4 and 30/)
  }
  for (const badUrl of ['data:image/png;base64,AAA', 'DATA:image/png;base64,AAA', 'http://example.com/a.png']) {
    assert.throws(() => buildUnifiedVideoBody('magi-2', { prompt: 'x', duration: 6, imageUrl: badUrl }), /https:\/\//)
  }
})

test('muse-video-2 aliases & builder enforce 720P, 4-30s int, first/last frame, videos/audios & https://', () => {
  assert.equal(resolveModelId('fal-ai/muse-video-2'), 'muse-video-2')
  assert.equal(resolveModelId('meta/muse-video-2.0'), 'muse-video-2')

  assert.deepEqual(
    buildUnifiedVideoBody('muse-video-2', {
      prompt: 'Coastal sunrise aerial glide',
      imageUrl: 'https://example.com/start.png',
      duration: '6s',
      ratio: '16:9',
      extra: {
        last_frame: 'https://example.com/end.png',
        video_urls: ['https://example.com/v1.mp4'],
        audio_urls: ['https://example.com/a1.mp3'],
        generate_audio: true,
      },
    }),
    {
      model: 'muse-video-2',
      prompt: 'Coastal sunrise aerial glide',
      duration: 6,
      seconds: '6',
      resolution: '720P',
      aspect_ratio: '16:9',
      generate_audio: true,
      first_frame: 'https://example.com/start.png',
      last_frame: 'https://example.com/end.png',
      videos: ['https://example.com/v1.mp4'],
      audios: ['https://example.com/a1.mp3'],
    }
  )
  assert.throws(() => buildUnifiedVideoBody('muse-video-2', { prompt: 'x', duration: -1 }), /4 and 30/)
  assert.throws(() => buildUnifiedVideoBody('muse-video-2', { prompt: 'x', duration: 5, resolution: '1080p' }), /720P/)
  assert.throws(() => buildUnifiedVideoBody('muse-video-2', { prompt: 'x', duration: 5, extra: { video_urls: ['http://x.com/v.mp4'] } }), /https:\/\//)
})

test('defaultVideoTimeoutMs returns 21-min (1260s) budget for async-queue video models and 10-min for fast models', () => {
  assert.equal(defaultVideoTimeoutMs('muse-video-2'), 1_260_000)
  assert.equal(defaultVideoTimeoutMs('fal-ai/meta/muse-video-2'), 1_260_000)
  assert.equal(defaultVideoTimeoutMs('seedance-2.6'), 1_260_000)
  assert.equal(defaultVideoTimeoutMs('seedance-2.6-flash'), 1_260_000)
  assert.equal(defaultVideoTimeoutMs('kling-4.5-preview'), 1_260_000)
  assert.equal(defaultVideoTimeoutMs('fal-ai/kling-4.5'), 1_260_000)
  assert.equal(defaultVideoTimeoutMs('happywan'), 600_000)
  assert.equal(defaultVideoTimeoutMs('magi-2'), 600_000)
  assert.equal(defaultVideoTimeoutMs('MiniMax-H3'), 600_000)
})

test('seedance-2.6 / 2.6-flash aliases & builder enforce 4-30s int, 4K flagship-only, Omni-Ref & mutual exclusion', () => {
  assert.equal(resolveModelId('fal-ai/bytedance/seedance/v2.6/text-to-video'), 'seedance-2.6')
  assert.equal(resolveModelId('bytedance/seedance-2.6-flash'), 'seedance-2.6-flash')

  assert.deepEqual(
    buildUnifiedVideoBody('seedance-2.6', {
      prompt: 'Follow camera movement in @Video1',
      imageUrl: 'https://example.com/char.png',
      duration: '6s',
      resolution: '4K',
      ratio: '16:9',
      extra: {
        reference_images: ['https://example.com/style.png'],
        video_urls: ['https://example.com/motion.mp4'],
        audio_urls: ['https://example.com/voice.mp3'],
      },
    }),
    {
      model: 'seedance-2.6',
      prompt: 'Follow camera movement in @Video1',
      duration: 6,
      seconds: '6',
      resolution: '4k',
      aspect_ratio: '16:9',
      images: ['https://example.com/char.png', 'https://example.com/style.png'],
      videos: ['https://example.com/motion.mp4'],
      audios: ['https://example.com/voice.mp3'],
    }
  )

  assert.throws(() => buildUnifiedVideoBody('seedance-2.6-flash', { prompt: 'x', duration: 5, resolution: '4k' }), /720p\/1080p/)
  assert.throws(() => buildUnifiedVideoBody('seedance-2.6', { prompt: 'x', duration: -1 }), /4 and 30/)
  assert.throws(() => buildUnifiedVideoBody('seedance-2.6', { prompt: 'x', duration: 5, extra: { generate_audio: false } }), /stereo audio/)
  assert.throws(
    () => buildUnifiedVideoBody('seedance-2.6', { prompt: 'x', duration: 5, imageUrl: 'https://example.com/a.png', extra: { last_frame: 'https://example.com/b.png', video_urls: ['https://example.com/v.mp4'] } }),
    /mixing/
  )
})

test('kling-4.5-preview aliases & builder enforce 1080P, 4-45s, 2500-char limit & start/end frame guards', () => {
  assert.equal(resolveModelId('fal-ai/kling-video/v4.5/image-to-video'), 'kling-4.5-preview')
  assert.equal(resolveModelId('kling-4.5'), 'kling-4.5-preview')

  assert.deepEqual(
    buildUnifiedVideoBody('kling-4.5-preview', {
      prompt: 'Continuous 15-second courtyard tracking shot',
      imageUrl: 'https://example.com/start.png',
      duration: 15,
      resolution: '1080p',
      ratio: '16:9',
      extra: { end_image_url: 'https://example.com/end.png' },
    }),
    {
      model: 'kling-4.5-preview',
      prompt: 'Continuous 15-second courtyard tracking shot',
      duration: 15,
      seconds: '15',
      resolution: '1080P',
      aspect_ratio: '16:9',
      start_image_url: 'https://example.com/start.png',
      end_image_url: 'https://example.com/end.png',
    }
  )

  assert.throws(() => buildUnifiedVideoBody('kling-4.5-preview', { prompt: 'a'.repeat(2501), duration: 10 }), /2500/)
  assert.throws(() => buildUnifiedVideoBody('kling-4.5-preview', { prompt: 'x', duration: 46 }), /4 and 45/)
  assert.throws(() => buildUnifiedVideoBody('kling-4.5-preview', { prompt: 'x', duration: 10, resolution: '720P' }), /1080P/)
  assert.throws(() => buildUnifiedVideoBody('kling-4.5-preview', { prompt: 'x', duration: 10, extra: { video_urls: ['https://example.com/v.mp4'] } }), /reference video/)
  assert.throws(() => buildUnifiedVideoBody('kling-4.5-preview', { prompt: 'x', duration: 10, extra: { end_image_url: 'https://example.com/e.png' } }), /start_image_url/)
})

test('fal.subscribe with muse-video-2 executes without default timeout reference errors', async () => {
  const { fetchImpl, calls } = makeMockFetch([
    { status: 200, body: { id: 'muse_42', status: 'completed', video: { url: 'https://modelpop.dev/v1/media/muse_42.mp4' } } },
  ])
  const client = createModelPopClient({ apiKey: 'sk-test', fetchImpl, pollIntervalMs: 1 })
  const out = await client.fal.subscribe('fal-ai/muse-video-2', {
    input: { prompt: 'Mist rolling over pine cliffs', duration: 5, resolution: '720P', aspect_ratio: '16:9', generate_audio: false },
  })
  assert.equal(out.requestId, 'muse_42')
  assert.equal(calls[0].body.model, 'muse-video-2')
  assert.equal(calls[0].body.generate_audio, false)
})

test('happywan, muse-video-2 9:21/FLF audio, seedance-2.5 & MiniMax-H3 guards match live gateway', () => {
  assert.throws(() => buildUnifiedVideoBody('muse-video-2', { prompt: 'x', duration: 5, ratio: '9:21' }), /9:21/)
  const flf = buildUnifiedVideoBody('muse-video-2', {
    prompt: 'x',
    duration: 5,
    imageUrl: 'https://e.com/a.png',
    extra: { last_frame: 'https://e.com/b.png', generate_audio: false },
  })
  assert.equal(flf.generate_audio, true)

  assert.throws(() => buildUnifiedVideoBody('happywan', { prompt: 'x', duration: -1 }), /4 and 45/)
  assert.throws(() => buildUnifiedVideoBody('happywan', { prompt: 'x', duration: 3 }), /4 and 45/)
  assert.throws(() => buildUnifiedVideoBody('happywan', { prompt: 'x', duration: 5, resolution: '4K' }), /480P/)
  assert.throws(() => buildUnifiedVideoBody('happywan', { prompt: 'x', duration: 5, imageUrl: 'https://e.com/a.jpg', extra: { reference_images: ['https://e.com/b.jpg'] } }), /cannot mix/)

  assert.throws(() => buildUnifiedVideoBody('seedance-2.5', { prompt: 'x', duration: 3 }), /4 and 30/)
  const s25 = buildUnifiedVideoBody('seedance-2.5', {
    prompt: 'x',
    duration: 5,
    imageUrl: 'https://e.com/a.png',
    extra: { metadata: { content: [{ type: 'image_url', image_url: { url: 'https://e.com/a.png' }, role: 'first_frame' }] } },
  })
  assert.equal(s25.input_reference, undefined)

  assert.throws(() => buildUnifiedVideoBody('MiniMax-H3', { prompt: 'x', duration: 5, resolution: '4K' }), /MiniMax-H3-Max/)
  assert.throws(() => buildUnifiedVideoBody('MiniMax-H3', { prompt: 'x', duration: 16 }), /4 and 15/)
  assert.throws(() => buildUnifiedVideoBody('MiniMax-H3', { prompt: 'x', duration: 5, extra: { video_urls: ['https://e.com/v.mp4'] } }), /MiniMax-H3-Max/)
  const h3Max = buildUnifiedVideoBody('MiniMax-H3-Max', { prompt: 'x', duration: 20, resolution: '4K', ratio: '16:9' })
  assert.equal(h3Max.resolution, '4K')
})
