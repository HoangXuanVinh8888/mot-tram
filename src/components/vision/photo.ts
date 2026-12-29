/** Canvas work. The chosen file never leaves the device. */
import { VISION } from '@/config/vision'
import { fitWithin, letterbox, type Box, type Letterbox } from '@/modules/vision/letterbox'

function canvas(width: number, height: number, fill: string) {
  const element = document.createElement('canvas')
  element.width = width
  element.height = height
  const context = element.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('no canvas')
  context.fillStyle = fill
  context.fillRect(0, 0, width, height)
  return { element, context }
}

/** Turned upright the way the camera meant (EXIF) and shrunk. Throws when the file is not a picture. */
export async function openPhoto(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const size = fitWithin(bitmap, VISION.photoMaxSide)
  const { element, context } = canvas(size.width, size.height, '#fff')
  context.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close()
  return element
}

export function modelInput(photo: HTMLCanvasElement): { pixels: ArrayBuffer; fit: Letterbox } {
  const size = VISION.inputSize
  const fit = letterbox(photo, size)
  // The grey that YOLO was trained to see around a picture.
  const { context } = canvas(size, size, 'rgb(114,114,114)')
  context.drawImage(photo, fit.padX, fit.padY, fit.width, fit.height)
  return { pixels: context.getImageData(0, 0, size, size).data.buffer as ArrayBuffer, fit }
}

const toBlob = (element: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => element.toBlob(resolve, type, quality))

/** The small picture kept on a card: the object with a little room around it, under 100 KB. */
export async function cardPicture(photo: HTMLCanvasElement, box: Box | null): Promise<Blob> {
  const area = box ?? { x: 0, y: 0, width: photo.width, height: photo.height }
  const margin = box ? Math.max(area.width, area.height) * 0.05 : 0
  const x = Math.max(0, area.x - margin)
  const y = Math.max(0, area.y - margin)
  const width = Math.max(1, Math.min(photo.width - x, area.width + 2 * margin))
  const height = Math.max(1, Math.min(photo.height - y, area.height + 2 * margin))
  const size = fitWithin({ width, height }, VISION.cardMaxSide)
  const { element, context } = canvas(size.width, size.height, '#fff')
  context.drawImage(photo, x, y, width, height, 0, 0, size.width, size.height)
  for (const quality of [0.85, 0.7, 0.55, 0.4]) {
    let blob = await toBlob(element, 'image/webp', quality)
    // Browsers that cannot write WebP answer with PNG instead.
    if (blob?.type !== 'image/webp') blob = await toBlob(element, 'image/jpeg', quality)
    if (blob && blob.size <= VISION.cardMaxBytes) return blob
  }
  throw new Error('picture too large')
}
