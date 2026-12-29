import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/** The WebAssembly engine of onnxruntime-web, served from our own origin straight out of the installed package. */
const FILE = 'ort-wasm-simd-threaded.wasm'

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  if ((await params).file !== FILE) return new Response('Not found', { status: 404 })
  const bytes = await readFile(join(process.cwd(), 'node_modules', 'onnxruntime-web', 'dist', FILE))
  // The address carries the package version, so it may be kept for good.
  return new Response(bytes, { headers: { 'Content-Type': 'application/wasm', 'Cache-Control': 'public, max-age=31536000, immutable' } })
}
