/** Reading what YOLOv8 answers: one column per candidate box, rows cx, cy, w, h, then one score per class. */
import type { Box } from './letterbox'

export type Guess = { classIndex: number; score: number }
/** `guesses` is best first and never empty. */
export type Detection = { box: Box; guesses: Guess[] }

export type DecodeOptions = {
  classCount: number
  /** Classes worth learning. Scores of all others are ignored. */
  allowed: readonly number[]
  minScore: number
  nmsIou: number
  sameObjectIou: number
  maxObjects: number
  guesses: number
}

export function iou(a: Box, b: Box): number {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
  if (width <= 0 || height <= 0) return 0
  const shared = width * height
  return shared / (a.width * a.height + b.width * b.height - shared)
}

/** Best first; a box is dropped when a better one of the same class covers it. */
export function nmsPerClass<T extends { box: Box; classIndex: number; score: number }>(candidates: T[], maxIou: number): T[] {
  const kept: T[] = []
  for (const candidate of [...candidates].sort((a, b) => b.score - a.score)) {
    if (!kept.some((other) => other.classIndex === candidate.classIndex && iou(other.box, candidate.box) > maxIou)) {
      kept.push(candidate)
    }
  }
  return kept
}

/** Boxes are in model input pixels. */
export function decode(output: Float32Array, options: DecodeOptions): Detection[] {
  const rows = 4 + options.classCount
  if (output.length % rows !== 0) throw new Error('unexpected model output')
  const columns = output.length / rows
  const at = (row: number, column: number) => output[row * columns + column]!

  const candidates: { box: Box; classIndex: number; score: number; column: number }[] = []
  for (let column = 0; column < columns; column++) {
    let classIndex = -1
    let score = options.minScore
    for (const index of options.allowed) {
      const value = at(4 + index, column)
      if (value >= score) {
        score = value
        classIndex = index
      }
    }
    if (classIndex < 0) continue
    const width = at(2, column)
    const height = at(3, column)
    candidates.push({ box: { x: at(0, column) - width / 2, y: at(1, column) - height / 2, width, height }, classIndex, score, column })
  }

  const objects: { box: Box; scores: Map<number, number>; column: number }[] = []
  for (const { box, classIndex, score, column } of nmsPerClass(candidates, options.nmsIou)) {
    const same = objects.find((object) => iou(object.box, box) > options.sameObjectIou)
    if (same) same.scores.set(classIndex, Math.max(score, same.scores.get(classIndex) ?? 0))
    else objects.push({ box, scores: new Map([[classIndex, score]]), column })
  }

  return objects.slice(0, options.maxObjects).map(({ box, scores, column }) => {
    // Fill up with the runners-up of the winning box, however unsure: they are only suggestions.
    const others = options.allowed
      .filter((index) => !scores.has(index))
      .map((index) => ({ classIndex: index, score: at(4 + index, column) }))
      .sort((a, b) => b.score - a.score)
    const named = [...scores].map(([classIndex, score]) => ({ classIndex, score })).sort((a, b) => b.score - a.score)
    return { box, guesses: [...named, ...others].slice(0, options.guesses) }
  })
}
