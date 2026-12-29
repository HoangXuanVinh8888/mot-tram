import { EXAM, HSK_PASS_PERCENT, IELTS_BANDS, IELTS_RAW_MAX, TOEIC_SCALE, type ExamKind } from '@/config/exams'
import { isCorrect, type QuestionKind } from './answers'

export type Skill = 'listening' | 'reading'
export type GradedQuestion = { id: string; part: string; skill: Skill; kind: QuestionKind; accepted: readonly string[] }
export type Tally = { name: string; correct: number; total: number }
export type Grade = {
  correct: number
  total: number
  marks: Record<string, boolean>
  parts: Tally[]
  skills: Tally[]
}

export type Estimate =
  | { scale: 'toeic'; skill: Skill; low: number; high: number }
  /** `null` means below the lowest band we have a mark for. */
  | { scale: 'ielts'; skill: Skill; low: number | null; high: number | null }
  | { scale: 'hsk'; percent: number; passMark: number; passed: boolean }

function add(list: Tally[], name: string, correct: boolean): void {
  let tally = list.find((one) => one.name === name)
  if (!tally) list.push((tally = { name, correct: 0, total: 0 }))
  tally.total += 1
  if (correct) tally.correct += 1
}

export function grade(questions: readonly GradedQuestion[], answers: Readonly<Record<string, string>>): Grade {
  const result: Grade = { correct: 0, total: questions.length, marks: {}, parts: [], skills: [] }
  for (const question of questions) {
    const correct = isCorrect(question.kind, answers[question.id], question.accepted)
    result.marks[question.id] = correct
    if (correct) result.correct += 1
    add(result.parts, question.part, correct)
    add(result.skills, question.skill, correct)
  }
  return result
}

/** Wilson score interval: how far the real share of right answers may be from this short paper's. */
export function interval(correct: number, total: number, z = EXAM.rangeZ): { low: number; high: number } {
  if (total <= 0) return { low: 0, high: 1 }
  const p = correct / total
  const scale = 1 + (z * z) / total
  const centre = p + (z * z) / (2 * total)
  const spread = z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total))
  return {
    low: correct <= 0 ? 0 : Math.max(0, (centre - spread) / scale),
    high: correct >= total ? 1 : Math.min(1, (centre + spread) / scale),
  }
}

/** The skills with enough answers to say anything about. A mostly blank paper is not a low score. */
export function answeredEnough(
  skills: readonly Tally[],
  questions: readonly Pick<GradedQuestion, 'id' | 'skill'>[],
  answers: Readonly<Record<string, string>>,
): Tally[] {
  return skills.filter((one) => {
    const answered = questions.filter((question) => question.skill === one.name && answers[question.id]?.trim()).length
    return answered >= one.total * EXAM.minAnsweredShare
  })
}

export function bandFor(skill: Skill, raw: number): number | null {
  return IELTS_BANDS[skill].find(([needed]) => raw >= needed)?.[1] ?? null
}

const toeicScore = (share: number) => {
  const { min, max, step } = TOEIC_SCALE
  return Math.min(max, Math.max(min, Math.round((min + share * (max - min)) / step) * step))
}

export function estimate(kind: ExamKind, skills: readonly Tally[]): Estimate[] {
  if (kind === 'hsk') {
    const total = skills.reduce((sum, one) => sum + one.total, 0)
    const correct = skills.reduce((sum, one) => sum + one.correct, 0)
    const percent = total ? Math.round((correct / total) * 100) : 0
    return [{ scale: 'hsk', percent, passMark: HSK_PASS_PERCENT, passed: percent >= HSK_PASS_PERCENT }]
  }
  return skills.map((one): Estimate => {
    const skill = one.name as Skill
    const { low, high } = interval(one.correct, one.total)
    if (kind === 'toeic') return { scale: 'toeic', skill, low: toeicScore(low), high: toeicScore(high) }
    return {
      scale: 'ielts',
      skill,
      low: bandFor(skill, Math.round(low * IELTS_RAW_MAX)),
      high: bandFor(skill, Math.round(high * IELTS_RAW_MAX)),
    }
  })
}
