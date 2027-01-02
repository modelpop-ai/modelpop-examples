import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PIPELINE_PATH = path.join(__dirname, 'faceless-ai-video-pipeline.json')
const RESUME_PATH = path.join(__dirname, 'resume-timed-out-video-task.json')

const pipelineWorkflow = JSON.parse(fs.readFileSync(PIPELINE_PATH, 'utf8'))
const resumeWorkflow = JSON.parse(fs.readFileSync(RESUME_PATH, 'utf8'))

/**
 * Optional real gateway xAI plugin loader.
 * - Strictly driven by `process.env.MODELPOP_XAI_PLUGIN_PATH` (no hardcoded author machine paths).
 * - If unset/empty: returns `{ configured: false, plugin: null }` so parser tests explicitly `t.skip(...)`.
 * - If set to a missing or broken path: THROWS loudly (never silently skips).
 */
async function loadOptionalRealXaiPlugin() {
  const configuredPath = (process.env.MODELPOP_XAI_PLUGIN_PATH || '').trim()
  if (!configuredPath) {
    return { configured: false, plugin: null }
  }
  const resolved = path.resolve(configuredPath)
  if (!fs.existsSync(resolved)) {
    throw new Error(`MODELPOP_XAI_PLUGIN_PATH is set but file does not exist: ${resolved}`)
  }
  const plugin = await import(pathToFileURL(resolved).href)
  if (!plugin?.native?.createGeneration || !plugin?.native?.videoStatus || !plugin?.protocols?.openai_video?.decodeRequest) {
    throw new Error(`MODELPOP_XAI_PLUGIN_PATH did not export expected xAI plugin hooks: ${resolved}`)
  }
  return { configured: true, plugin }
}

function isPathInsideAllowedDirs(targetPath, allowedDirs) {
  if (!Array.isArray(allowedDirs) || allowedDirs.length === 0) return true
  const resolvedTarget = path.resolve(targetPath)
  return allowedDirs.some((dir) => {
    const resolvedDir = path.resolve(dir)
    const rel = path.relative(resolvedDir, resolvedTarget)
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
  })
}

/**
 * Deterministic offline n8n v1/2.x workflow simulator for mock testing.
 * Mirrors key n8n 2.x default security rules:
 * - `blockEnvAccess` (default: true, matching n8n 2.x `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`)
 * - `allowedFileDirs` (when set, mirrors n8n 2.x `N8N_RESTRICT_FILE_ACCESS_TO`)
 * - `headerAuthCredential` (mirrors n8n `httpHeaderAuth` credential injection)
 * - `writeFailureHook` (lets tests simulate sudden mid-run disk write failure AFTER preflight)
 * - Real `convertToFile (toJson)` JSON array `[{ ... }]` & `extractFromFile (fromJson)` `{ data: [...] }` shapes.
 *
 * NOTE: This is an offline mock simulator, not a full n8n server/UI runtime.
 */
async function runN8nWorkflow(
  workflow,
  {
    briefOverrides = {},
    httpMock,
    blockEnvAccess = true,
    allowedFileDirs = null,
    headerAuthCredential = { name: 'Authorization', value: 'Bearer sk-test-dummy' },
    writeFailureHook = null,
  }
) {
  const nodesByName = new Map(workflow.nodes.map((n) => [n.name, n]))
  const outputsByNode = new Map()
  const trace = []
  const waits = []
  const calls = []

  function getLastJson(nodeName) {
    const arr = outputsByNode.get(nodeName)
    if (!arr || arr.length === 0) return {}
    return arr[arr.length - 1].json
  }

  function getFirstJson(nodeName) {
    const arr = outputsByNode.get(nodeName)
    if (!arr || arr.length === 0) return {}
    return arr[0].json
  }

  const guardedEnv = new Proxy(
    {},
    {
      get() {
        if (blockEnvAccess) {
          throw new Error('access to env vars denied')
        }
        return undefined
      },
    }
  )

  function evalExpr(expr, currentJson) {
    if (typeof expr !== 'string' || !expr.startsWith('=')) return expr
    const raw = expr.slice(1)
    const ctx = vm.createContext({
      $json: currentJson,
      $env: guardedEnv,
      $: (name) => ({
        first: () => ({ json: getFirstJson(name) }),
        last: () => ({ json: getLastJson(name) }),
      }),
      JSON,
      String,
      Number,
      Boolean,
      Math,
      Date,
      encodeURIComponent,
    })
    const fullMatch = raw.match(/^\{\{([\s\S]*)\}\}$/)
    if (fullMatch && !fullMatch[1].includes('{{')) {
      return vm.runInContext(`(${fullMatch[1].trim()})`, ctx)
    }
    return raw.replace(/\{\{([\s\S]*?)\}\}/g, (_, code) => {
      const val = vm.runInContext(`(${code.trim()})`, ctx)
      return val === undefined || val === null ? '' : String(val)
    })
  }

  function runCodeNode(node, currentItem) {
    const fn = new vm.Script(`(function($input, $json, $env, $) {\n${node.parameters.jsCode}\n})`)
    const sandbox = vm.createContext({
      JSON,
      String,
      Number,
      Boolean,
      Array,
      Object,
      Math,
      Date,
      RegExp,
      Error,
      encodeURIComponent,
    })
    const compiled = fn.runInContext(sandbox)
    const $input = {
      item: currentItem,
      first: () => currentItem,
      last: () => currentItem,
      all: () => [currentItem],
    }
    const $ = (name) => ({
      first: () => ({ json: getFirstJson(name) }),
      last: () => ({ json: getLastJson(name) }),
    })
    return compiled($input, currentItem.json, guardedEnv, $)
  }

  const trigger = workflow.nodes.find((n) => n.type === 'n8n-nodes-base.manualTrigger')
  assert.ok(trigger, 'Workflow must have a Manual Trigger')

  const queue = [{ nodeName: trigger.name, item: { json: {} }, binary: null }]
  let steps = 0
  let finalResult = null

  while (queue.length > 0) {
    steps += 1
    if (steps > 500) {
      throw new Error('Workflow execution exceeded 500-step safety guard (possible infinite loop)')
    }
    const { nodeName, item, binary } = queue.shift()
    const node = nodesByName.get(nodeName)
    assert.ok(node, `Missing node: ${nodeName}`)
    trace.push(nodeName)

    let outItem = item
    let outBinary = binary
    let branchIndex = 0

    if (node.type === 'n8n-nodes-base.manualTrigger') {
      outItem = { json: {} }
    } else if (node.type === 'n8n-nodes-base.set') {
      const obj = {}
      const list = node.parameters?.assignments?.assignments || []
      for (const a of list) {
        const overridePresent = Object.prototype.hasOwnProperty.call(briefOverrides, a.name)
        const val = overridePresent ? briefOverrides[a.name] : evalExpr(a.value, item.json)
        if (a.type === 'number') obj[a.name] = Number(val)
        else if (a.type === 'boolean') obj[a.name] = Boolean(val)
        else obj[a.name] = val
      }
      for (const [k, v] of Object.entries(briefOverrides)) {
        if (!(k in obj)) obj[k] = v
      }
      outItem = { json: obj }
    } else if (node.type === 'n8n-nodes-base.code') {
      outItem = runCodeNode(node, item)
    } else if (node.type === 'n8n-nodes-base.httpRequest') {
      const method = (node.parameters.method || 'GET').toUpperCase()
      const url = String(evalExpr(node.parameters.url, item.json))
      const headers = {}
      if (node.parameters.authentication === 'genericCredentialType' && node.parameters.genericAuthType === 'httpHeaderAuth') {
        assert.ok(headerAuthCredential?.name && headerAuthCredential?.value, `Node ${nodeName} requires httpHeaderAuth credential`)
        headers[headerAuthCredential.name] = headerAuthCredential.value
      }
      for (const h of node.parameters?.headerParameters?.parameters || []) {
        headers[h.name] = String(evalExpr(h.value, item.json))
      }
      let body = undefined
      if (node.parameters.sendBody) {
        const rawBody = evalExpr(node.parameters.jsonBody, item.json)
        body = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody
      }
      const fullResponse = Boolean(node.parameters?.options?.response?.response?.fullResponse)
      const neverError = Boolean(node.parameters?.options?.response?.response?.neverError)
      const continueOnErr = node.onError === 'continueRegularOutput'
      calls.push({ nodeName, method, url, headers, body })

      let resp
      try {
        resp = await httpMock({ nodeName, method, url, headers, body })
      } catch (err) {
        if (continueOnErr) {
          outItem = { json: { error: { message: err.message } } }
          resp = null
        } else {
          throw err
        }
      }
      if (resp !== null) {
        const statusCode = Number(resp.statusCode ?? 200)
        if (statusCode >= 400 && !neverError && !continueOnErr) {
          throw new Error(`HTTP ${statusCode} from ${method} ${url}`)
        }
        outItem = fullResponse
          ? { json: { statusCode, headers: resp.headers || {}, body: resp.body } }
          : { json: resp.body }
      }
    } else if (node.type === 'n8n-nodes-base.if') {
      const cond = node.parameters.conditions.conditions[0]
      const left = evalExpr(cond.leftValue, item.json)
      const right = evalExpr(cond.rightValue, item.json)
      let passed = false
      if (cond.operator.type === 'boolean' && cond.operator.operation === 'true') {
        passed = left === true
      } else if (cond.operator.type === 'string' && cond.operator.operation === 'equals') {
        passed = String(left) === String(right)
      } else {
        throw new Error(`Unsupported IF operator: ${JSON.stringify(cond.operator)}`)
      }
      branchIndex = passed ? 0 : 1
      outItem = item
    } else if (node.type === 'n8n-nodes-base.convertToFile') {
      assert.equal(node.parameters.operation, 'toJson')
      outBinary = Buffer.from(JSON.stringify([item.json], null, 2), 'utf8')
      outItem = item
    } else if (node.type === 'n8n-nodes-base.readWriteFile') {
      const continueOnErr = node.onError === 'continueRegularOutput'
      try {
        if (node.parameters.operation === 'write') {
          const fileName = String(evalExpr(node.parameters.fileName, item.json))
          assert.ok(binary, `Write File node ${nodeName} requires binary input`)
          if (!isPathInsideAllowedDirs(fileName, allowedFileDirs)) {
            throw new Error('Access to the file is not allowed.')
          }
          if (typeof writeFailureHook === 'function') {
            writeFailureHook({ nodeName, fileName })
          }
          // Mirror real n8n readWriteFile: parent dir must already exist (no implicit mkdir -p)
          if (!fs.existsSync(path.dirname(fileName))) {
            throw new Error(`ENOENT: no such file or directory, open '${fileName}'`)
          }
          fs.writeFileSync(fileName, binary)
          outItem = { json: { fileName } }
          outBinary = binary
        } else if (node.parameters.operation === 'read') {
          const fileSelector = String(evalExpr(node.parameters.fileSelector, item.json))
          if (!isPathInsideAllowedDirs(fileSelector, allowedFileDirs)) {
            throw new Error('Access to the file is not allowed.')
          }
          const buf = fs.readFileSync(fileSelector)
          outItem = { json: { fileName: fileSelector } }
          outBinary = buf
        } else {
          throw new Error(`Unsupported readWriteFile operation: ${node.parameters.operation}`)
        }
      } catch (err) {
        if (continueOnErr) {
          outItem = { json: { error: err.message } }
          outBinary = null
        } else {
          throw err
        }
      }
    } else if (node.type === 'n8n-nodes-base.extractFromFile') {
      assert.equal(node.parameters.operation, 'fromJson')
      assert.ok(binary, `ExtractFromFile node ${nodeName} requires binary input`)
      const parsed = JSON.parse(binary.toString('utf8'))
      outItem = { json: { data: parsed } }
      outBinary = null
    } else if (node.type === 'n8n-nodes-base.wait') {
      const amount = Number(evalExpr(node.parameters.amount, item.json))
      waits.push({ nodeName, amount, unit: node.parameters.unit })
      outItem = item
    } else {
      throw new Error(`Unsupported n8n node type: ${node.type}`)
    }

    if (!outputsByNode.has(nodeName)) outputsByNode.set(nodeName, [])
    outputsByNode.get(nodeName).push(outItem)
    finalResult = outItem.json

    const conns = workflow.connections?.[nodeName]?.main?.[branchIndex] || []
    for (const target of conns) {
      queue.push({ nodeName: target.node, item: outItem, binary: outBinary })
    }
  }

  const imagePosts = calls.filter((c) => c.method === 'POST' && c.url.includes('/v1/images/')).length
  const videoPosts = calls.filter((c) => c.method === 'POST' && c.url.includes('/v1/videos')).length
  const videoPolls = calls.filter((c) => c.method === 'GET' && c.url.includes('/v1/videos/')).length

  return { finalResult, trace, waits, calls, imagePosts, videoPosts, videoPolls }
}

// ============================================================================
// PART A — Portable Offline Workflow Mock Tests (Always Run, Zero External Repo)
// ============================================================================

test('1. n8n 2.x default security hygiene: zero $env refs, Header Auth creds (no duplicate Authorization), zero secrets, zero POST in recovery', () => {
  for (const [label, wf] of [
    ['faceless-ai-video-pipeline.json', pipelineWorkflow],
    ['resume-timed-out-video-task.json', resumeWorkflow],
  ]) {
    assert.equal(wf.active, false, `${label} must ship inactive`)
    assert.equal(wf.settings?.executionOrder, 'v1', `${label} must use executionOrder v1`)
    const raw = JSON.stringify(wf)
    assert.doesNotMatch(raw, /\$env\b/, `${label} must NOT access $env (blocked by default in n8n 2.x)`)
    assert.doesNotMatch(raw, /sk-[A-Za-z0-9]{16,}/, `${label} must not embed real API keys`)
    assert.doesNotMatch(raw, /require\(['"]fs['"]\)/, `${label} Code nodes must not rely on require('fs')`)

    const ids = new Set()
    const names = new Set()
    for (const n of wf.nodes) {
      assert.ok(!ids.has(n.id), `${label} duplicate node id ${n.id}`)
      assert.ok(!names.has(n.name), `${label} duplicate node name ${n.name}`)
      ids.add(n.id)
      names.add(n.name)

      if (n.type === 'n8n-nodes-base.httpRequest') {
        assert.equal(n.parameters.authentication, 'genericCredentialType', `${label}/${n.name} must use genericCredentialType`)
        assert.equal(n.parameters.genericAuthType, 'httpHeaderAuth', `${label}/${n.name} must use httpHeaderAuth`)
        assert.ok(n.credentials?.httpHeaderAuth, `${label}/${n.name} must declare httpHeaderAuth credential placeholder`)
        const headerNames = (n.parameters?.headerParameters?.parameters || []).map((h) => String(h.name).toLowerCase())
        assert.ok(!headerNames.includes('authorization'), `${label}/${n.name} must not duplicate manual Authorization header`)
      }
    }
    for (const [src, cfg] of Object.entries(wf.connections || {})) {
      assert.ok(names.has(src), `${label} unknown connection source ${src}`)
      for (const branch of cfg.main || []) {
        for (const edge of branch) {
          assert.ok(names.has(edge.node), `${label} unknown connection target ${edge.node}`)
        }
      }
    }
  }

  // Structural zero-POST guarantee on recovery workflow
  const resumeHttpNodes = resumeWorkflow.nodes.filter((n) => n.type === 'n8n-nodes-base.httpRequest')
  assert.equal(resumeHttpNodes.length, 1)
  assert.equal(resumeHttpNodes[0].parameters.method, 'GET')
  const resumeRaw = JSON.stringify(resumeWorkflow)
  assert.ok(!resumeRaw.includes('/v1/images/generations'))
  assert.ok(!resumeRaw.includes('/v1/videos/generations'))
})

test('2. Pre-flight storage guards stop at 0 paid calls: missing state_dir, disallowed dir (n8n 2.x restriction), and missing parent dir', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-allowed-'))
  const blockedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-blocked-'))
  try {
    let httpCount = 0
    const mock = async () => {
      httpCount += 1
      return { statusCode: 200, body: {} }
    }

    // 2a. Default empty state_dir fails before any HTTP call (with blockEnvAccess: true)
    await assert.rejects(
      () => runN8nWorkflow(pipelineWorkflow, { allowedFileDirs: [allowedDir], httpMock: mock }),
      /state_dir is empty/
    )
    assert.equal(httpCount, 0)

    // 2b. Relative or tilde path fails before any HTTP call
    await assert.rejects(
      () =>
        runN8nWorkflow(pipelineWorkflow, {
          briefOverrides: { state_dir: '~/.n8n-files' },
          allowedFileDirs: [allowedDir],
          httpMock: mock,
        }),
      /clean absolute path/
    )
    assert.equal(httpCount, 0)

    // 2c. Explicit directory outside n8n 2.x allowed folder fails in preflight write probe BEFORE any paid call
    await assert.rejects(
      () =>
        runN8nWorkflow(pipelineWorkflow, {
          briefOverrides: { state_dir: blockedDir },
          allowedFileDirs: [allowedDir],
          httpMock: mock,
        }),
      /Access to the file is not allowed/
    )
    assert.equal(httpCount, 0, 'Disallowed directory must fail in preflight BEFORE image/video POSTs')

    // 2d. Non-existent directory inside allowed folder fails in preflight BEFORE any paid call
    await assert.rejects(
      () =>
        runN8nWorkflow(pipelineWorkflow, {
          briefOverrides: { state_dir: path.join(allowedDir, 'does-not-exist') },
          allowedFileDirs: [allowedDir],
          httpMock: mock,
        }),
      /ENOENT/
    )
    assert.equal(httpCount, 0)
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
    fs.rmSync(blockedDir, { recursive: true, force: true })
  }
})

test('3. Pre-flight video spec validation blocks ALL invalid model/resolution/duration/mode combinations BEFORE paid image generation (0 image POSTs, 0 video POSTs)', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-preflight-specs-'))
  try {
    const invalidCases = [
      { name: 'Unlisted ID grok-imagine-video', overrides: { video_model: 'grok-imagine-video', video_endpoint_mode: 'native_xai', resolution: '720p', duration: 5 }, err: /unsupported video_model/ },
      { name: 'Unlisted ID grok-imagine-video-1.5-lite', overrides: { video_model: 'grok-imagine-video-1.5-lite', video_endpoint_mode: 'native_xai', resolution: '720p', duration: 5 }, err: /unsupported video_model/ },
      { name: 'MiniMax-H3 default 720p', overrides: { video_model: 'MiniMax-H3', video_endpoint_mode: 'unified_videos', resolution: '720p', duration: 5 }, err: /MiniMax-H3.*768P, 1080P, 2K/ },
      { name: 'seedance-2.6 480p', overrides: { video_model: 'seedance-2.6', video_endpoint_mode: 'unified_videos', resolution: '480p', duration: 5 }, err: /seedance-2\.6.*720p, 1080p, 4k/ },
      { name: 'seedance-2.6-flash 4K', overrides: { video_model: 'seedance-2.6-flash', video_endpoint_mode: 'unified_videos', resolution: '4K', duration: 5 }, err: /seedance-2\.6-flash.*720p, 1080p/ },
      { name: 'happywan 4K', overrides: { video_model: 'happywan', video_endpoint_mode: 'unified_videos', resolution: '4K', duration: 5 }, err: /happywan.*480P, 720P, 1080P/ },
      { name: 'muse-video-2 1080p (no silent downgrade)', overrides: { video_model: 'muse-video-2', video_endpoint_mode: 'unified_videos', resolution: '1080p', duration: 5 }, err: /muse-video-2.*720P.*fixed/ },
      { name: 'kling-4.5-preview 720p (no silent upgrade)', overrides: { video_model: 'kling-4.5-preview', video_endpoint_mode: 'unified_videos', resolution: '720p', duration: 5 }, err: /kling-4\.5-preview.*1080P.*fixed/ },
      { name: 'grok-imagine-video-1.5 2K', overrides: { video_model: 'grok-imagine-video-1.5', video_endpoint_mode: 'native_xai', resolution: '2K', duration: 5 }, err: /grok-imagine-video-1\.5.*480p, 720p, 1080p/ },
      { name: 'muse-video-2 9:21 ratio', overrides: { video_model: 'muse-video-2', video_endpoint_mode: 'unified_videos', resolution: '720P', duration: 5, aspect_ratio: '9:21' }, err: /aspect_ratio/ },
      { name: 'happywan 2s duration', overrides: { video_model: 'happywan', video_endpoint_mode: 'unified_videos', resolution: '720P', duration: 2 }, err: /4-45s/ },
      { name: 'muse-video-2 on native_xai', overrides: { video_model: 'muse-video-2', video_endpoint_mode: 'native_xai', resolution: '720P', duration: 5 }, err: /unified_videos/ },
    ]

    for (const tc of invalidCases) {
      let httpCount = 0
      await assert.rejects(
        () =>
          runN8nWorkflow(pipelineWorkflow, {
            briefOverrides: { state_dir: allowedDir, ...tc.overrides },
            allowedFileDirs: [allowedDir],
            httpMock: async () => {
              httpCount += 1
              return { statusCode: 200, body: {} }
            },
          }),
        tc.err,
        `Case '${tc.name}' must fail in preflight`
      )
      assert.equal(httpCount, 0, `Case '${tc.name}' MUST send 0 image POSTs and 0 video POSTs`)
    }
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('4. Native xAI happy path sends image:{url} (never top-level image_url), authenticates via Header Auth, saves state before poll, and delivers video', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-xai-mock-'))
  try {
    const keyframeUrl = 'https://cdn.example.test/kf-001.png'
    let submitBody = null
    let stateExistsAtFirstPoll = false

    const res = await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: { state_dir: allowedDir, poll_interval_seconds: 1, max_attempts: 5 },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url, headers, body }) => {
        assert.equal(headers.Authorization, 'Bearer sk-test-dummy')
        if (method === 'POST' && url.endsWith('/v1/images/generations')) {
          return { statusCode: 200, body: { data: [{ url: keyframeUrl }] } }
        }
        if (method === 'POST' && url.endsWith('/v1/videos/generations')) {
          submitBody = body
          return { statusCode: 200, body: { request_id: 'req_xai_mock_001' } }
        }
        if (method === 'GET' && url.endsWith('/v1/videos/req_xai_mock_001')) {
          const files = fs.readdirSync(allowedDir).filter((f) => f.endsWith('.json'))
          if (files.length === 1) {
            const raw = JSON.parse(fs.readFileSync(path.join(allowedDir, files[0]), 'utf8'))
            stateExistsAtFirstPoll = Array.isArray(raw) && raw[0]?.task_id === 'req_xai_mock_001'
          }
          return {
            statusCode: 200,
            body: { status: 'done', video: { url: 'https://modelpop.dev/v1/media/o/xai-001.mp4' } },
          }
        }
        throw new Error(`Unexpected call ${method} ${url}`)
      },
    })

    assert.equal(stateExistsAtFirstPoll, true, 'Task ID must be persisted BEFORE first GET poll')
    assert.equal(res.imagePosts, 1)
    assert.equal(res.videoPosts, 1)
    assert.equal(res.videoPolls, 1)
    assert.deepEqual(submitBody.image, { url: keyframeUrl })
    assert.equal(submitBody.image_url, undefined)
    assert.equal(res.finalResult.confirmed_status, 'succeeded')
    assert.equal(res.finalResult.outcome, 'succeeded')
    assert.equal(res.finalResult.task_id, 'req_xai_mock_001')
    assert.equal(res.finalResult.video_url, 'https://modelpop.dev/v1/media/o/xai-001.mp4')
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('5. Empty/missing or plain-http keyframe URL blocks video submission BEFORE any video POST', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-empty-kf-'))
  try {
    for (const badUrl of ['', 'http://insecure.example.test/kf.png']) {
      let videoPostCount = 0
      await assert.rejects(
        () =>
          runN8nWorkflow(pipelineWorkflow, {
            briefOverrides: { state_dir: allowedDir },
            allowedFileDirs: [allowedDir],
            httpMock: async ({ method, url }) => {
              if (method === 'POST' && url.endsWith('/v1/images/generations')) {
                return { statusCode: 200, body: { data: [{ url: badUrl }] } }
              }
              if (method === 'POST' && url.includes('/v1/videos')) {
                videoPostCount += 1
                return { statusCode: 200, body: { request_id: 'should-never-happen' } }
              }
              throw new Error(`Unexpected call ${method} ${url}`)
            },
          }),
        /Keyframe image URL is missing or not a valid https:\/\//
      )
      assert.equal(videoPostCount, 0)
    }
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('6. Sudden disk write failure AFTER video submit preserves and exposes task_id + manual recovery instructions (0 polls, 0 resubmits)', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-post-write-fail-'))
  try {
    const res = await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: { state_dir: allowedDir, poll_interval_seconds: 1, max_attempts: 3 },
      allowedFileDirs: [allowedDir],
      writeFailureHook: ({ nodeName }) => {
        // Preflight write passes, then disk suddenly fails during Persist Initial Task State
        if (nodeName === 'Persist Initial Task State (Before Poll)') {
          throw new Error('ENOSPC: no space left on device')
        }
      },
      httpMock: async ({ method, url }) => {
        if (method === 'POST' && url.endsWith('/v1/images/generations')) {
          return { statusCode: 200, body: { data: [{ url: 'https://cdn.example.test/kf.png' }] } }
        }
        if (method === 'POST' && url.endsWith('/v1/videos/generations')) {
          return { statusCode: 200, body: { request_id: 'req_must_not_lose_777' } }
        }
        throw new Error(`Unexpected call ${method} ${url}`)
      },
    })

    assert.equal(res.imagePosts, 1)
    assert.equal(res.videoPosts, 1)
    assert.equal(res.videoPolls, 0)
    assert.equal(res.finalResult.outcome, 'persist_failed_manual_recovery_required')
    assert.equal(res.finalResult.persisted_before_poll, false)
    assert.equal(res.finalResult.task_id, 'req_must_not_lose_777')
    assert.equal(res.finalResult.manual_recovery.task_id, 'req_must_not_lose_777')
    assert.equal(res.finalResult.manual_recovery.mcp_tool.name, 'modelpop_get_generation_task')
    assert.match(res.finalResult.storage_error, /ENOSPC/)
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('7. Unified /v1/videos valid models emit exact model-specific I2V schemas & accept id/task_id', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-unified-'))
  try {
    const cases = [
      { model: 'muse-video-2', res: '720P', expectedKey: 'first_frame', receipt: { id: 'vid_muse_01', status: 'queued' } },
      { model: 'seedance-2.6', res: '720p', expectedKey: 'images', receipt: { task_id: 'vid_sd26_02', status: 'queued' } },
      { model: 'kling-4.5-preview', res: '1080P', expectedKey: 'start_image_url', receipt: { id: 'vid_k45_03', status: 'queued' } },
      { model: 'happywan', res: '720P', expectedKey: 'first_frame', receipt: { id: 'vid_hw_04', status: 'queued' } },
      { model: 'MiniMax-H3', res: '768P', expectedKey: 'input_reference', receipt: { id: 'vid_h3_05', status: 'queued' } },
    ]
    for (const tc of cases) {
      let submitted = null
      const kf = `https://cdn.example.test/${tc.model}.png`
      const out = await runN8nWorkflow(pipelineWorkflow, {
        briefOverrides: {
          state_dir: allowedDir,
          video_model: tc.model,
          video_endpoint_mode: 'unified_videos',
          resolution: tc.res,
          duration: 5,
          poll_interval_seconds: 1,
          max_attempts: 4,
        },
        allowedFileDirs: [allowedDir],
        httpMock: async ({ method, url, body }) => {
          if (method === 'POST' && url.endsWith('/v1/images/generations')) {
            return { statusCode: 200, body: { data: [{ url: kf }] } }
          }
          if (method === 'POST' && url.endsWith('/v1/videos')) {
            submitted = body
            return { statusCode: 200, body: tc.receipt }
          }
          if (method === 'GET' && url.includes('/v1/videos/')) {
            return {
              statusCode: 200,
              body: { status: 'completed', video_url: `https://modelpop.dev/v1/media/o/${tc.model}.mp4` },
            }
          }
          throw new Error(`Unexpected call ${method} ${url}`)
        },
      })
      assert.equal(out.finalResult.outcome, 'succeeded')
      assert.equal(out.finalResult.confirmed_status, 'succeeded')
      assert.ok(submitted && submitted[tc.expectedKey], `${tc.model} missing expected key ${tc.expectedKey}`)
    }
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('8. Submit timeout, missing task receipt, unrelated upstream IDs, and HTTP 200 error envelope all stop with 0 polls & 0 resubmits', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-submit-edge-'))
  try {
    // 8a. Missing receipt with unrelated upstream IDs
    const r1 = await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: { state_dir: allowedDir, id: 'brief-unrelated-999' },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url }) => {
        if (method === 'POST' && url.endsWith('/v1/images/generations')) {
          return { statusCode: 200, body: { id: 'img-unrelated-888', data: [{ url: 'https://cdn.example.test/kf.png' }] } }
        }
        return { statusCode: 200, body: { status: 'accepted_without_id' } }
      },
    })
    assert.equal(r1.videoPolls, 0)
    assert.equal(r1.finalResult.task_id, null)
    assert.equal(r1.finalResult.outcome, 'submit_ambiguous_or_failed')

    // 8b. Submit network timeout
    const r2 = await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: { state_dir: allowedDir },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url }) => {
        if (method === 'POST' && url.endsWith('/v1/images/generations')) {
          return { statusCode: 200, body: { data: [{ url: 'https://cdn.example.test/kf.png' }] } }
        }
        throw new Error('ETIMEDOUT while waiting for submit response')
      },
    })
    assert.equal(r2.videoPolls, 0)
    assert.equal(r2.finalResult.outcome, 'submit_ambiguous_or_failed')

    // 8c. HTTP 200 business error envelope carrying non-receipt id
    const r3 = await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: { state_dir: allowedDir },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url }) => {
        if (method === 'POST' && url.endsWith('/v1/images/generations')) {
          return { statusCode: 200, body: { data: [{ url: 'https://cdn.example.test/kf.png' }] } }
        }
        return { statusCode: 200, body: { id: 'err-id-1', error: { message: 'insufficient balance' } } }
      },
    })
    assert.equal(r3.videoPolls, 0)
    assert.equal(r3.finalResult.outcome, 'submit_ambiguous_or_failed')
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('9. Timeout (HTTP 202) -> Restart -> Recovery finishes with 0 POSTs; direct task_id recovery also sends 0 POSTs', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-restart-'))
  try {
    const firstRun = await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: { state_dir: allowedDir, poll_interval_seconds: 1, max_attempts: 2 },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url }) => {
        if (method === 'POST' && url.endsWith('/v1/images/generations')) {
          return { statusCode: 200, body: { data: [{ url: 'https://cdn.example.test/kf.png' }] } }
        }
        if (method === 'POST' && url.endsWith('/v1/videos/generations')) {
          return { statusCode: 200, body: { request_id: 'req_restart_123' } }
        }
        return { statusCode: 202, body: { status: 'pending', progress: 25 } }
      },
    })
    assert.equal(firstRun.finalResult.outcome, 'timed_out')
    assert.equal(firstRun.finalResult.confirmed_status, 'pending')
    const stateFile = firstRun.finalResult.state_file
    assert.ok(fs.existsSync(stateFile))

    let pollCount = 0
    const resumed = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { state_file: stateFile, poll_interval_seconds: 1, max_attempts: 4 },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url }) => {
        assert.equal(method, 'GET')
        assert.ok(url.endsWith('/v1/videos/req_restart_123'))
        pollCount += 1
        if (pollCount === 1) return { statusCode: 202, body: '' }
        return { statusCode: 200, body: { status: 'done', video: { url: 'https://modelpop.dev/v1/media/o/recovered.mp4' } } }
      },
    })
    assert.equal(resumed.imagePosts, 0)
    assert.equal(resumed.videoPosts, 0)
    assert.equal(resumed.videoPolls, 2)
    assert.equal(resumed.finalResult.confirmed_status, 'succeeded')
    assert.equal(resumed.finalResult.outcome, 'succeeded')
    assert.equal(resumed.finalResult.video_url, 'https://modelpop.dev/v1/media/o/recovered.mp4')

    // Direct task_id recovery without state_file
    const direct = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { task_id: 'req_direct_456', poll_interval_seconds: 1, max_attempts: 2 },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url }) => {
        assert.equal(method, 'GET')
        assert.ok(url.endsWith('/v1/videos/req_direct_456'))
        return { statusCode: 200, body: { status: 'done', video: { url: 'https://modelpop.dev/v1/media/o/direct.mp4' } } }
      },
    })
    assert.equal(direct.imagePosts, 0)
    assert.equal(direct.videoPosts, 0)
    assert.equal(direct.finalResult.outcome, 'succeeded')
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('10. Poll lookup 401/403/404 NEVER marks task failed or overwrites confirmed succeeded state/video_url (both workflows + file before/after check)', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-poll-4xx-'))
  try {
    // 10a. Pipeline GET 401 on pending task -> poll_lookup_error (NOT failed), preserves task_id, 0 resubmits
    const p401 = await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: { state_dir: allowedDir, poll_interval_seconds: 1, max_attempts: 3 },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url }) => {
        if (method === 'POST' && url.endsWith('/v1/images/generations')) {
          return { statusCode: 200, body: { data: [{ url: 'https://cdn.example.test/kf.png' }] } }
        }
        if (method === 'POST' && url.endsWith('/v1/videos/generations')) {
          return { statusCode: 200, body: { request_id: 'req_pipe_401' } }
        }
        return { statusCode: 401, body: { error: { message: 'Invalid API key' } } }
      },
    })
    assert.equal(p401.videoPosts, 1)
    assert.equal(p401.videoPolls, 1)
    assert.equal(p401.finalResult.outcome, 'poll_lookup_error')
    assert.equal(p401.finalResult.lookup_status, 'http_4xx_error')
    assert.equal(p401.finalResult.confirmed_status, 'submitted')
    assert.equal(p401.finalResult.task_id, 'req_pipe_401')
    assert.ok(p401.finalResult.last_poll_response?.error)

    // 10b. Recovery GET 401/403/404 (incl. empty-body 404) on direct task_id -> poll_lookup_error, NOT failed
    for (const [code, body] of [
      [401, { error: { message: 'Unauthorized' } }],
      [403, { error: { message: 'Forbidden' } }],
      [404, { error: { message: 'Not found' } }],
      [404, ''],
    ]) {
      const r = await runN8nWorkflow(resumeWorkflow, {
        briefOverrides: { task_id: `req_err_${code}`, poll_interval_seconds: 1, max_attempts: 3 },
        allowedFileDirs: [allowedDir],
        httpMock: async () => ({ statusCode: code, body }),
      })
      assert.equal(r.imagePosts, 0)
      assert.equal(r.videoPosts, 0)
      assert.equal(r.videoPolls, 1, `HTTP ${code} must stop immediately without retry storm`)
      assert.equal(r.finalResult.outcome, 'poll_lookup_error')
      assert.equal(r.finalResult.lookup_status, 'http_4xx_error')
      assert.notEqual(r.finalResult.confirmed_status, 'failed')
      assert.equal(r.finalResult.task_id, `req_err_${code}`)
    }

    // 10c. Already-succeeded state file -> default recovery returns preserved success directly (0 GETs, 0 POSTs, file unchanged!)
    const succeededStateFile = path.join(allowedDir, 'already-succeeded.json')
    const initialSucceededPayload = [
      {
        task_id: 'req_done_999',
        confirmed_status: 'succeeded',
        outcome: 'succeeded',
        video_url: 'https://modelpop.dev/v1/media/o/confirmed-good.mp4',
      },
    ]
    const beforeContent = JSON.stringify(initialSucceededPayload, null, 2)
    fs.writeFileSync(succeededStateFile, beforeContent, 'utf8')

    const defaultReopen = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { state_file: succeededStateFile, poll_interval_seconds: 1, max_attempts: 2 },
      allowedFileDirs: [allowedDir],
      httpMock: async () => {
        throw new Error('Default recovery of already-succeeded state_file must not issue HTTP requests')
      },
    })
    assert.equal(defaultReopen.imagePosts, 0)
    assert.equal(defaultReopen.videoPosts, 0)
    assert.equal(defaultReopen.videoPolls, 0)
    assert.equal(defaultReopen.finalResult.confirmed_status, 'succeeded')
    assert.equal(defaultReopen.finalResult.outcome, 'succeeded')
    assert.equal(defaultReopen.finalResult.lookup_status, 'skipped_already_succeeded')
    assert.equal(defaultReopen.finalResult.video_url, 'https://modelpop.dev/v1/media/o/confirmed-good.mp4')
    assert.equal(fs.readFileSync(succeededStateFile, 'utf8'), beforeContent, 'State file must be byte-for-byte unchanged')

    // 10d. Already-succeeded state file with force_refresh=true hitting HTTP 401 -> preserves confirmed_status='succeeded', preserves video_url, leaves file byte-for-byte unchanged!
    const forced401 = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { state_file: succeededStateFile, force_refresh: true, poll_interval_seconds: 1, max_attempts: 2 },
      allowedFileDirs: [allowedDir],
      httpMock: async () => ({ statusCode: 401, body: { error: { message: 'Expired key' } } }),
    })
    assert.equal(forced401.imagePosts, 0)
    assert.equal(forced401.videoPosts, 0)
    assert.equal(forced401.videoPolls, 1)
    assert.equal(forced401.finalResult.outcome, 'poll_lookup_error')
    assert.equal(forced401.finalResult.confirmed_status, 'succeeded')
    assert.equal(forced401.finalResult.video_url, 'https://modelpop.dev/v1/media/o/confirmed-good.mp4')
    assert.equal(
      fs.readFileSync(succeededStateFile, 'utf8'),
      beforeContent,
      '401 on force_refresh MUST NOT overwrite already-succeeded state file on disk'
    )
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('11. Explicit remote failure (HTTP 200), completed_no_artifact (moderated), intermittent vs consecutive poll errors, and path-traversal guards', async () => {
  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-outcomes-'))
  try {
    // 11a. Explicit remote failure -> confirmed_status='failed', outcome='failed', 0 resubmits
    const failRun = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { task_id: 'req_remote_fail', poll_interval_seconds: 1, max_attempts: 3 },
      allowedFileDirs: [allowedDir],
      httpMock: async () => ({ statusCode: 200, body: { status: 'failed', error: { message: 'prompt policy violation' } } }),
    })
    assert.equal(failRun.videoPosts, 0)
    assert.equal(failRun.finalResult.confirmed_status, 'failed')
    assert.equal(failRun.finalResult.outcome, 'failed')

    // 11b. Completed without playable video URL -> completed_no_artifact (never succeeded)
    const modRun = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { task_id: 'req_mod_empty', poll_interval_seconds: 1, max_attempts: 3 },
      allowedFileDirs: [allowedDir],
      httpMock: async () => ({ statusCode: 200, body: { status: 'done', video: { respect_moderation: false } } }),
    })
    assert.equal(modRun.finalResult.confirmed_status, 'completed_no_artifact')
    assert.equal(modRun.finalResult.outcome, 'completed_no_artifact')
    assert.equal(modRun.finalResult.video_url, null)

    // 11c. Intermittent 503 recovers; consecutive 502 aborts preserving task_id
    let n = 0
    const recRun = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { task_id: 'req_intermittent', poll_interval_seconds: 1, max_attempts: 5, max_consecutive_errors: 3 },
      allowedFileDirs: [allowedDir],
      httpMock: async () => {
        n += 1
        if (n <= 2) return { statusCode: 503, body: { error: { message: 'temporary unavailable' } } }
        return { statusCode: 200, body: { status: 'done', video: { url: 'https://modelpop.dev/v1/media/o/ok.mp4' } } }
      },
    })
    assert.equal(recRun.finalResult.outcome, 'succeeded')

    const abortRun = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { task_id: 'req_consec_502', poll_interval_seconds: 1, max_attempts: 6, max_consecutive_errors: 3 },
      allowedFileDirs: [allowedDir],
      httpMock: async () => ({ statusCode: 502, body: 'Bad Gateway' }),
    })
    assert.equal(abortRun.videoPolls, 3)
    assert.equal(abortRun.finalResult.outcome, 'poll_error_aborted')
    assert.notEqual(abortRun.finalResult.confirmed_status, 'failed')
    assert.equal(abortRun.finalResult.task_id, 'req_consec_502')

    // 11d. Path traversal task_id rejected & tampered state_file poll_url neutralized
    await assert.rejects(
      () =>
        runN8nWorkflow(resumeWorkflow, {
          briefOverrides: { task_id: '../admin/secret' },
          allowedFileDirs: [allowedDir],
          httpMock: async () => ({ statusCode: 200, body: {} }),
        }),
      /Invalid task_id format/
    )

    const tamperFile = path.join(allowedDir, 'tamper.json')
    fs.writeFileSync(
      tamperFile,
      JSON.stringify([{ task_id: 'req_tamper_01', poll_url: 'https://modelpop.dev/v1/videos/../../api/user/self' }]),
      'utf8'
    )
    let polledUrl = null
    const tamperRun = await runN8nWorkflow(resumeWorkflow, {
      briefOverrides: { state_file: tamperFile, poll_interval_seconds: 1, max_attempts: 2 },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ url }) => {
        polledUrl = url
        return { statusCode: 200, body: { status: 'done', video: { url: 'https://modelpop.dev/v1/media/o/safe.mp4' } } }
      },
    })
    assert.equal(polledUrl, 'https://modelpop.dev/v1/videos/req_tamper_01')
    assert.equal(tamperRun.finalResult.outcome, 'succeeded')
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

// ============================================================================
// PART B — Optional Real Gateway `xai/plugin.js` Contract Verification
// Explicitly skipped (never fake-passed!) unless `MODELPOP_XAI_PLUGIN_PATH` is set.
// ============================================================================

test('12. [Optional Gateway Parser] Real xai/plugin.js native & unified decoders prove image:{url}/input_reference -> image_to_video (old image_url -> text_to_video)', async (t) => {
  const { configured, plugin: xaiPlugin } = await loadOptionalRealXaiPlugin()
  if (!configured) {
    t.skip('MODELPOP_XAI_PLUGIN_PATH not set — skipping optional local gateway xai/plugin.js decoder check')
    return
  }

  const allowedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-n8n-real-xai-'))
  try {
    const kf = 'https://cdn.example.test/real-xai-kf.png'
    let nativeBody = null
    await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: { state_dir: allowedDir, poll_interval_seconds: 1, max_attempts: 2 },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url, body }) => {
        if (method === 'POST' && url.endsWith('/v1/images/generations')) return { statusCode: 200, body: { data: [{ url: kf }] } }
        if (method === 'POST' && url.endsWith('/v1/videos/generations')) {
          nativeBody = body
          return { statusCode: 200, body: xaiPlugin.native.videoCreated({}, { task_id: 'req_real_native_1' }) }
        }
        return { statusCode: 200, body: { status: 'done', video: { url: 'https://modelpop.dev/v1/media/o/real-n.mp4' } } }
      },
    })

    const parsedNew = xaiPlugin.native.createGeneration({ body: { kind: 'json', value: nativeBody } })
    assert.equal(parsedNew.action, 'image_to_video')
    assert.deepEqual(parsedNew.requestBody.image, { url: kf })

    const legacyBroken = { ...nativeBody, image_url: kf }
    delete legacyBroken.image
    const parsedOld = xaiPlugin.native.createGeneration({ body: { kind: 'json', value: legacyBroken } })
    assert.equal(parsedOld.action, 'text_to_video')
    assert.equal(parsedOld.requestBody.image, undefined)

    // Unified /v1/videos grok-imagine-video-1.5
    let unifiedBody = null
    await runN8nWorkflow(pipelineWorkflow, {
      briefOverrides: {
        state_dir: allowedDir,
        video_model: 'grok-imagine-video-1.5',
        video_endpoint_mode: 'unified_videos',
        resolution: '720p',
        duration: 5,
        poll_interval_seconds: 1,
        max_attempts: 2,
      },
      allowedFileDirs: [allowedDir],
      httpMock: async ({ method, url, body }) => {
        if (method === 'POST' && url.endsWith('/v1/images/generations')) return { statusCode: 200, body: { data: [{ url: kf }] } }
        if (method === 'POST' && url.endsWith('/v1/videos')) {
          unifiedBody = body
          return { statusCode: 200, body: { id: 'vid_real_unified_1', status: 'queued' } }
        }
        return { statusCode: 200, body: { status: 'completed', video_url: 'https://modelpop.dev/v1/media/o/real-u.mp4' } }
      },
    })
    const decodedUnified = xaiPlugin.protocols.openai_video.decodeRequest({
      model: 'grok-imagine-video-1.5',
      upstreamModel: 'grok-imagine-video-1.5',
      body: { kind: 'json', value: unifiedBody },
    })
    assert.equal(decodedUnified.action, 'image_to_video')
    assert.deepEqual(decodedUnified.requestBody.image, { url: kf })
  } finally {
    fs.rmSync(allowedDir, { recursive: true, force: true })
  }
})

test('13. [Optional Gateway Parser] Real xai/plugin.js videoStatus contract parity (HTTP 202 pending, done+video, moderated done without url, failed)', async (t) => {
  const { configured, plugin: xaiPlugin } = await loadOptionalRealXaiPlugin()
  if (!configured) {
    t.skip('MODELPOP_XAI_PLUGIN_PATH not set — skipping optional local gateway xai/plugin.js videoStatus check')
    return
  }

  const pendingResp = xaiPlugin.native.videoStatus({}, { status: 'IN_PROGRESS', progress: '42%' })
  assert.equal(pendingResp.__status, 202)
  assert.equal(pendingResp.__body.status, 'pending')

  const failedResp = xaiPlugin.native.videoStatus({}, { status: 'FAILURE', fail_reason: 'upstream timeout' })
  assert.equal(failedResp.status, 'failed')

  let n = 0
  const run = await runN8nWorkflow(resumeWorkflow, {
    briefOverrides: { task_id: 'req_xai_contract_99', poll_interval_seconds: 1, max_attempts: 4 },
    httpMock: async () => {
      n += 1
      if (n === 1) return { statusCode: pendingResp.__status, body: pendingResp.__body }
      return {
        statusCode: 200,
        body: xaiPlugin.native.videoStatus(
          {},
          { status: 'SUCCESS', data: { status: 'done', video: { url: 'https://modelpop.dev/v1/media/o/xai-99.mp4' } } }
        ),
      }
    },
  })
  assert.equal(run.imagePosts, 0)
  assert.equal(run.videoPosts, 0)
  assert.equal(run.finalResult.outcome, 'succeeded')
  assert.equal(run.finalResult.video_url, 'https://modelpop.dev/v1/media/o/xai-99.mp4')
})
