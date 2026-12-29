import { LEARNING } from '@/config/learning'

export type SkillRow = { language: string; skill: string; answered: number; correct: number }

/** Rows may repeat a skill (one per activity); they are added up first. Weakest first. */
export function weakSkills(rows: SkillRow[]): SkillRow[] {
  const totals = new Map<string, SkillRow>()
  for (const row of rows) {
    const key = `${row.language} ${row.skill}`
    const t = totals.get(key)
    if (t) {
      t.answered += row.answered
      t.correct += row.correct
    } else totals.set(key, { ...row })
  }
  return [...totals.values()]
    .filter((t) => t.answered >= LEARNING.weakSkill.minAnswers && t.correct / t.answered < LEARNING.weakSkill.below)
    .sort((a, b) => a.correct / a.answered - b.correct / b.answered)
}
