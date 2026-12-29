import { LEARNING } from '@/config/learning'

/** The level to offer after the first sessions, or null to stay. */
export function suggestLevel(input: { levels: readonly string[]; current: string; sessions: number; answered: number; correct: number }): string | null {
  const { levels, current, sessions, answered, correct } = input
  const at = levels.indexOf(current)
  if (at < 0 || sessions < LEARNING.levelCheck.sessions || !answered) return null
  const rate = correct / answered
  if (rate > LEARNING.levelCheck.up) return levels[at + 1] ?? null
  if (rate < LEARNING.levelCheck.down) return levels[at - 1] ?? null
  return null
}
