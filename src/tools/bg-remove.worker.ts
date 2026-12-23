/// <reference lib="webworker" />
import { AutoModel, AutoProcessor, RawImage, Tensor, env } from '@huggingface/transformers'
import {
  BG_MODELS,
  applyAlphaMaskToRgba,
  maskTensorToAlphaBytes,
  type BgModelMode,
} from '../core/bg-logic'

// Keep everything browser-cached; never attempt local /models FS reads.
env.allowLocalModels = false
env.allowRemoteModels = true
env.useBrowserCache = true

// Single-threaded WASM avoids requiring COOP/COEP SharedArrayBuffer headers
// across static hosts (GitHub Pages / Cloudflare Pages).
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.numThreads = 1
}

export type BgWorkerRequest = {
  id: number
  imageBlob: Blob
  mode: BgModelMode
}

export type BgWorkerMessage =
  | {
      id: number
      type: 'progress'
      stage: 'loading-model' | 'inferring' | 'compositing'
      percent: number
      detail: string
    }
  | {
      id: number
      type: 'done'
      blob: Blob
      width: number
      height: number
      device: 'webgpu' | 'wasm'
      elapsedMs: number
      mode: BgModelMode
    }
  | {
      id: number
      type: 'error'
      message: string
    }

type LoadedBundle = {
  model: Awaited<ReturnType<typeof AutoModel.from_pretrained>>
  processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>> | null
  device: 'webgpu' | 'wasm'
}

const bundleCache = new Map<BgModelMode, LoadedBundle>()

async function detectDevice(): Promise<'webgpu' | 'wasm'> {
  try {
    const nav = self.navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<unknown> } }
    if (!nav?.gpu?.requestAdapter) return 'wasm'
    const adapter = await nav.gpu.requestAdapter()
    return adapter ? 'webgpu' : 'wasm'
  } catch {
    return 'wasm'
  }
}

type ProgressPayload = {
  status?: string
  file?: string
  progress?: number
  loaded?: number
  total?: number
}

function getSessionIo(model: LoadedBundle['model']) {
  const m = model as unknown as {
    sessions?: { model?: { inputNames?: string[]; outputNames?: string[] } }
    session?: { inputNames?: string[]; outputNames?: string[] }
  }
  const session = m.sessions?.model ?? m.session
  return {
    inputName: session?.inputNames?.[0],
    outputName: session?.outputNames?.[0],
  }
}

async function getBundle(
  mode: BgModelMode,
  id: number,
  post: (msg: BgWorkerMessage) => void,
): Promise<LoadedBundle> {
  const cached = bundleCache.get(mode)
  if (cached) return cached

  const meta = BG_MODELS[mode]
  const preferredDevice = await detectDevice()
  const fileProgress = new Map<string, { loaded: number; total: number }>()

  const onProgress = (info: ProgressPayload) => {
    if (info.file && typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
      fileProgress.set(info.file, { loaded: info.loaded, total: info.total })
      let sumLoaded = 0
      let sumTotal = 0
      for (const entry of fileProgress.values()) {
        sumLoaded += entry.loaded
        sumTotal += entry.total
      }
      const pct = sumTotal > 0 ? Math.min(99, Math.round((sumLoaded / sumTotal) * 100)) : 0
      post({
        id,
        type: 'progress',
        stage: 'loading-model',
        percent: pct,
        detail: `Downloading ${meta.label} model (${meta.approxMB})… ${pct}%`,
      })
    } else if (typeof info.progress === 'number') {
      const pct = Math.min(99, Math.round(info.progress))
      post({
        id,
        type: 'progress',
        stage: 'loading-model',
        percent: pct,
        detail: `Preparing ${meta.label} model… ${pct}%`,
      })
    } else if (info.status === 'ready') {
      post({
        id,
        type: 'progress',
        stage: 'loading-model',
        percent: 98,
        detail: `Initializing ${meta.label} runtime…`,
      })
    }
  }

  post({
    id,
    type: 'progress',
    stage: 'loading-model',
    percent: 4,
    detail: `Loading ${meta.label} model (${meta.approxMB}, cached locally)…`,
  })

  const loadWithDevice = async (device: 'webgpu' | 'wasm'): Promise<LoadedBundle> => {
    const model = await AutoModel.from_pretrained(meta.repo, {
      dtype: meta.dtype,
      device,
      progress_callback: onProgress as never,
    })
    const processor =
      mode === 'portrait' ? await AutoProcessor.from_pretrained(meta.repo) : null
    return { model, processor, device }
  }

  let bundle: LoadedBundle
  try {
    bundle = await loadWithDevice(preferredDevice)
  } catch (err) {
    if (preferredDevice === 'webgpu') {
      // Fallback cleanly to WASM when WebGPU adapter fails shader compilation
      post({
        id,
        type: 'progress',
        stage: 'loading-model',
        percent: 15,
        detail: 'WebGPU unavailable — falling back to local WASM CPU…',
      })
      bundle = await loadWithDevice('wasm')
    } else {
      throw err
    }
  }

  bundleCache.set(mode, bundle)
  return bundle
}

async function runU2Netp(bundle: LoadedBundle, source: RawImage) {
  const SIZE = 320
  const resized = await source.resize(SIZE, SIZE)
  const channels = resized.channels
  const mean = [0.485, 0.456, 0.406]
  const std = [0.229, 0.224, 0.225]
  const area = SIZE * SIZE
  const floatData = new Float32Array(3 * area)
  for (let i = 0; i < area; i++) {
    const base = i * channels
    floatData[i] = (resized.data[base] / 255 - mean[0]) / std[0]
    floatData[area + i] = (resized.data[base + 1] / 255 - mean[1]) / std[1]
    floatData[area * 2 + i] = (resized.data[base + 2] / 255 - mean[2]) / std[2]
  }
  const { inputName, outputName } = getSessionIo(bundle.model)
  const inputKey = inputName || 'input.1'
  const inputTensor = new Tensor('float32', floatData, [1, 3, SIZE, SIZE])
  const outputs = (await bundle.model({ [inputKey]: inputTensor })) as Record<string, Tensor>
  const firstKey = outputName || Object.keys(outputs)[0]
  return outputs[firstKey]
}

async function runModnet(bundle: LoadedBundle, source: RawImage) {
  if (!bundle.processor) throw new Error('Portrait processor failed to initialize.')
  const { pixel_values } = (await bundle.processor(source)) as { pixel_values: Tensor }
  const { inputName, outputName } = getSessionIo(bundle.model)
  const inputKey = inputName || 'input'
  const outputs = (await bundle.model({ [inputKey]: pixel_values })) as Record<string, Tensor>
  const firstKey = outputName || 'output'
  return outputs[firstKey] || outputs[Object.keys(outputs)[0]]
}

function tensorToMaskDimensions(dims: readonly number[]): { height: number; width: number } {
  if (dims.length === 4) return { height: dims[2], width: dims[3] }
  if (dims.length === 3) return { height: dims[1], width: dims[2] }
  if (dims.length === 2) return { height: dims[0], width: dims[1] }
  throw new Error(`Unexpected mask tensor shape: [${dims.join(', ')}]`)
}

async function compositeCutoutBlob(
  imageBlob: Blob,
  maskBytes: Uint8Array,
  maskWidth: number,
  maskHeight: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(imageBlob)
  const width = bitmap.width
  const height = bitmap.height

  // Draw mask to OffscreenCanvas at model resolution so the GPU/canvas smoothly
  // resizes it up to the full original image resolution with bilinear filtering.
  const maskCanvas = new OffscreenCanvas(maskWidth, maskHeight)
  const maskCtx = maskCanvas.getContext('2d')
  if (!maskCtx) throw new Error('OffscreenCanvas is unavailable in this browser.')
  const maskImageData = maskCtx.createImageData(maskWidth, maskHeight)
  for (let i = 0; i < maskWidth * maskHeight; i++) {
    const idx = i * 4
    maskImageData.data[idx] = 255
    maskImageData.data[idx + 1] = 255
    maskImageData.data[idx + 2] = 255
    maskImageData.data[idx + 3] = maskBytes[i]
  }
  maskCtx.putImageData(maskImageData, 0, 0)

  const scaledMaskCanvas = new OffscreenCanvas(width, height)
  const scaledMaskCtx = scaledMaskCanvas.getContext('2d')
  if (!scaledMaskCtx) throw new Error('OffscreenCanvas is unavailable in this browser.')
  scaledMaskCtx.imageSmoothingEnabled = true
  scaledMaskCtx.imageSmoothingQuality = 'high'
  scaledMaskCtx.drawImage(maskCanvas, 0, 0, width, height)
  const scaledMaskData = scaledMaskCtx.getImageData(0, 0, width, height)

  const alpha = new Uint8Array(width * height)
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = scaledMaskData.data[i * 4 + 3]
  }

  const outCanvas = new OffscreenCanvas(width, height)
  const outCtx = outCanvas.getContext('2d')
  if (!outCtx) throw new Error('OffscreenCanvas is unavailable in this browser.')
  outCtx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const outImageData = outCtx.getImageData(0, 0, width, height)
  applyAlphaMaskToRgba(outImageData.data, alpha)
  outCtx.putImageData(outImageData, 0, 0)

  const blob = await outCanvas.convertToBlob({ type: 'image/png' })
  return { blob, width, height }
}

const workerScope = self as DedicatedWorkerGlobalScope

workerScope.onmessage = async (event: MessageEvent<BgWorkerRequest>) => {
  const { id, imageBlob, mode } = event.data
  const started = performance.now()
  const post = (msg: BgWorkerMessage) => workerScope.postMessage(msg)

  try {
    const bundle = await getBundle(mode, id, post)

    post({
      id,
      type: 'progress',
      stage: 'inferring',
      percent: 82,
      detail: `Removing background on-device (${bundle.device === 'webgpu' ? 'WebGPU' : 'WASM CPU'})…`,
    })

    const source = await RawImage.fromBlob(imageBlob)
    const rgbSource = source.channels === 3 ? source : source.rgb()
    const maskTensor =
      mode === 'object'
        ? await runU2Netp(bundle, rgbSource)
        : await runModnet(bundle, rgbSource)

    if (!maskTensor) throw new Error('Model returned an empty mask.')
    const { width: maskW, height: maskH } = tensorToMaskDimensions(maskTensor.dims)
    const alphaBytes = maskTensorToAlphaBytes(maskTensor.data as Float32Array | Uint8Array)

    post({
      id,
      type: 'progress',
      stage: 'compositing',
      percent: 94,
      detail: 'Applying smooth alpha cutout…',
    })

    const { blob, width, height } = await compositeCutoutBlob(imageBlob, alphaBytes, maskW, maskH)

    post({
      id,
      type: 'done',
      blob,
      width,
      height,
      device: bundle.device,
      elapsedMs: Math.round(performance.now() - started),
      mode,
    })
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Could not run local background removal in this browser.'
    post({ id, type: 'error', message })
  }
}
