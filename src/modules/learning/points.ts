import { LEARNING } from '@/config/learning'
import { SESSION } from '@/config/session'

/** Points for a right answer, judged from the card before this answer. */
export function pointsFor(card: { stability: number; difficulty: number; lapses: number } | null): number {
  if (!card) return LEARNING.points.normal
  if (card.difficulty >= SESSION.hardDifficulty || card.lapses >= SESSION.hardLapses) return LEARNING.points.hard
  return card.stability >= SESSION.easyStability ? LEARNING.points.easy : LEARNING.points.normal
}
