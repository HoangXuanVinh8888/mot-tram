/** Runs the detector away from the page so it stays responsive. Everything it loads is our own. */
import * as ort from 'onnxruntime-web/wasm'
import { VISION } from '@/config/vision'
import { decode, type Detection } from '@/modules/vision/detect'
import { toPlanar } from '@/modules/vision/letterbox'

export type ToWorker =
  | { type: 'load' }
  /** RGBA pixels of the letterboxed square. */
  | { type: 'detect'; id: number; pixels: ArrayBuffer; allowed: number[] }
export type FromWorker =
  | { type: 'progress'; bytes: number }
  | { type: 'ready' }
  | { type: 'result'; id: number; detections: Detection[]; ms: number }
  | { type: 'failed' }

const send = (message: FromWorker) => self.postMessage(message)

let downloaded = 0
async function download(url: string): Promise<Uint8Array> {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`)
  const chunks: Uint8Array[] = []
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    downloaded += value.length
    send({ type: 'progress', bytes: downloaded })
  }
  const all = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0))
  let at = 0
  for (const chunk of chunks) {
    all.set(chunk, at)
    at += chunk.length
  }
  return all
}

let session: Promise<ort.InferenceSession> | undefined
async function start() {
  downloaded = 0
  const [model, wasm] = await Promise.all([download(VISION.modelUrl), download(VISION.wasmUrl)])
  // One thread: more would require cross-origin isolation headers on the whole site.
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmBinary = wasm.buffer as ArrayBuffer
  return ort.InferenceSession.create(model, { executionProviders: ['wasm'] })
}

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  try {
    session ??= start()
    const model = await session
    if (data.type === 'load') return send({ type: 'ready' })
    const began = performance.now()
    const size = VISION.inputSize
    const input = new ort.Tensor('float32', toPlanar(new Uint8ClampedArray(data.pixels), size), [1, 3, size, size])
    const output = await model.run({ [model.inputNames[0]!]: input })
    const detections = decode(output[model.outputNames[0]!]!.data as Float32Array, { ...VISION, allowed: data.allowed })
    send({ type: 'result', id: data.id, detections, ms: Math.round(performance.now() - began) })
  } catch (error) {
    console.error(error)
    send({ type: 'failed' })
  }
}
