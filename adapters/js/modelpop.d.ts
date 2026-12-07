export declare const DEFAULT_BASE_URL: string
export declare const MODEL_ALIASES: Readonly<Record<string, string>>

export interface QueueUpdateEvent {
  status: string
  progress?: number
  taskId: string
  raw: Record<string, unknown>
}

export interface ModelPopClientOptions {
  apiKey?: string
  baseUrl?: string
  fetchImpl?: typeof fetch
  pollIntervalMs?: number
  timeoutMs?: number
}

export interface GenerateVideoParams {
  model: string
  prompt: string
  imageUrl?: string
  image_url?: string
  duration?: number | string
  seconds?: number | string
  resolution?: string
  aspectRatio?: string
  aspect_ratio?: string
  ratio?: string
  onQueueUpdate?: (event: QueueUpdateEvent) => void
  pollIntervalMs?: number
  timeoutMs?: number
  extra?: Record<string, unknown>
}

export interface GenerateVideoResult {
  id: string
  model: string
  status: 'completed'
  videoUrl: string | undefined
  contentUrl: string
  raw: Record<string, unknown>
}

export interface GenerateImageParams {
  model: string
  prompt: string
  size?: string
  image_size?: string
  n?: number
  num_images?: number
  responseFormat?: 'url' | 'b64_json'
  response_format?: 'url' | 'b64_json'
  onQueueUpdate?: (event: QueueUpdateEvent) => void
  pollIntervalMs?: number
  timeoutMs?: number
  extra?: Record<string, unknown>
}

export interface GeneratedImageItem {
  url?: string
  b64_json?: string
  revised_prompt?: string
}

export interface GenerateImageResult {
  id?: string
  model: string
  images: GeneratedImageItem[]
  raw: Record<string, unknown>
}

export interface FalSubscribeOptions {
  input?: Record<string, unknown>
  onQueueUpdate?: (event: QueueUpdateEvent) => void
  pollInterval?: number
  timeoutMs?: number
}

export interface FalSubscribeResult {
  data: {
    video?: { url?: string; content_url?: string }
    images?: GeneratedImageItem[]
  }
  requestId: string
}

export interface ReplicateRunOptions {
  input?: Record<string, unknown>
  pollIntervalMs?: number
  timeoutMs?: number
}

export declare class ModelPopError extends Error {
  status?: number
  body?: unknown
  taskId?: string
  constructor(message: string, details?: { status?: number; body?: unknown; taskId?: string })
}

export declare function resolveModelId(model: string): string
export declare function isImageModel(model: string): boolean
export declare function buildUnifiedVideoBody(
  canonicalModel: string,
  params: {
    prompt: string
    imageUrl?: string
    duration?: number | string
    resolution?: string
    ratio?: string
    extra?: Record<string, unknown>
  }
): Record<string, unknown>

export declare function createModelPopClient(options?: ModelPopClientOptions): {
  generateVideo(params: GenerateVideoParams): Promise<GenerateVideoResult>
  generateImage(params: GenerateImageParams): Promise<GenerateImageResult>
  fal: {
    subscribe(endpointId: string, opts?: FalSubscribeOptions): Promise<FalSubscribeResult>
  }
  replicate: {
    run(modelRef: string, opts?: ReplicateRunOptions): Promise<string | string[] | undefined>
  }
  resolveModelId: typeof resolveModelId
}

export declare const fal: {
  subscribe(endpointId: string, opts?: FalSubscribeOptions): Promise<FalSubscribeResult>
}

export declare const replicate: {
  run(modelRef: string, opts?: ReplicateRunOptions): Promise<string | string[] | undefined>
}

export declare function generateVideo(params: GenerateVideoParams): Promise<GenerateVideoResult>
export declare function generateImage(params: GenerateImageParams): Promise<GenerateImageResult>
