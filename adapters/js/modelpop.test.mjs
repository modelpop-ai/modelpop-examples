import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelPopClient, resolveModelId, ModelPopError } from './modelpop.mjs'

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
  assert.equal(resolveModelId('bytedance/seedream-5.5:abc123'), 'Seedream5.5')
  assert.equal(resolveModelId('midjourney/v8.2'), 'midjourney-imagine-v8.2')
})

test('fal.subscribe video submits to unified /v1/videos and auto-polls until completed', async () => {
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
    duration: 5,
    resolution: '720p',
    ratio: '16:9',
    image_url: 'https://example.com/frame.png',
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
