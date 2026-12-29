/** Fitting a photo into the model's square input, and boxes back onto the photo. */
export type Size = { width: number; height: number }
export type Box = { x: number; y: number; width: number; height: number }

export type Letterbox = {
  scale: number
  /** Size of the scaled photo inside the square. */
  width: number
  height: number
  padX: number
  padY: number
}

export function letterbox(photo: Size, size: number): Letterbox {
  const scale = Math.min(size / photo.width, size / photo.height)
  const width = Math.max(1, Math.round(photo.width * scale))
  const height = Math.max(1, Math.round(photo.height * scale))
  return { scale, width, height, padX: Math.floor((size - width) / 2), padY: Math.floor((size - height) / 2) }
}

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max)

/** From model input pixels to photo pixels, cut to the edges of the photo. */
export function toPhoto(box: Box, fit: Letterbox, photo: Size): Box {
  const x = clamp((box.x - fit.padX) / fit.scale, photo.width)
  const y = clamp((box.y - fit.padY) / fit.scale, photo.height)
  return {
    x,
    y,
    width: clamp((box.x + box.width - fit.padX) / fit.scale, photo.width) - x,
    height: clamp((box.y + box.height - fit.padY) / fit.scale, photo.height) - y,
  }
}

/** The size that fits within `maxSide` without ever enlarging. */
export function fitWithin(size: Size, maxSide: number): Size {
  const scale = Math.min(1, maxSide / Math.max(size.width, size.height))
  return { width: Math.max(1, Math.round(size.width * scale)), height: Math.max(1, Math.round(size.height * scale)) }
}

/** RGBA pixels of a square canvas to the planar 0..1 RGB the model reads. */
export function toPlanar(rgba: Uint8ClampedArray, size: number): Float32Array {
  const pixels = size * size
  const out = new Float32Array(pixels * 3)
  for (let i = 0; i < pixels; i++) {
    out[i] = rgba[i * 4]! / 255
    out[pixels + i] = rgba[i * 4 + 1]! / 255
    out[2 * pixels + i] = rgba[i * 4 + 2]! / 255
  }
  return out
}
