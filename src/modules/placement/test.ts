import { PLACEMENT } from '@/config/session'

/** Levels are indexes, 0 the easiest. */
export type PlacementProgress = {
  level: number
  history: { level: number; correct: boolean }[]
  done: boolean
}

export const startPlacement = (levels: number): PlacementProgress => ({ level: Math.min(1, levels - 1), history: [], done: false })

export function answerStep(progress: PlacementProgress, correct: boolean, levels: number): PlacementProgress {
  const history = [...progress.history, { level: progress.level, correct }]
  const tail = history.slice(-PLACEMENT.upAfter)
  let level = progress.level
  if (!correct) level = Math.max(0, level - 1)
  else if (tail.length === PLACEMENT.upAfter && tail.every((a) => a.correct && a.level === progress.level)) level = Math.min(levels - 1, level + 1)

  const last = history.slice(-PLACEMENT.settledAfter)
  const settled =
    last.length === PLACEMENT.settledAfter &&
    (last.every((a) => a.correct && a.level === levels - 1) || last.every((a) => !a.correct && a.level === 0))
  return { level, history, done: settled || history.length >= PLACEMENT.maxQuestions }
}

/** The highest level answered well. */
export function estimate(progress: PlacementProgress, levels: number): number {
  for (let level = levels - 1; level > 0; level--) {
    const asked = progress.history.filter((a) => a.level === level)
    if (asked.length >= PLACEMENT.minAsked && asked.filter((a) => a.correct).length / asked.length >= PLACEMENT.knows) return level
  }
  return 0
}
