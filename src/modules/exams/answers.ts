import { EXAM, type ExamKind } from '@/config/exams'

export type QuestionKind = 'choice' | 'text'

/** Typed answers are compared without case, extra spaces or punctuation; numbers keep their decimals. */
export function normaliseAnswer(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d)[.:,](?=\d)/g, '$1\u0001')
    .replace(/['’]/g, '')
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replaceAll('\u0001', '.')
    .replace(/\s+/g, ' ')
    .replace(/(\p{Script=Han}) (?=\p{Script=Han})/gu, '$1')
    .trim()
}

export function isCorrect(kind: QuestionKind, given: string | undefined, accepted: readonly string[]): boolean {
  if (given === undefined) return false
  if (kind === 'choice') return accepted.includes(given)
  const answer = normaliseAnswer(given)
  return answer !== '' && accepted.some((one) => normaliseAnswer(one) === answer)
}

/** The skill an exam answer trains, as stored with the attempt. */
export function attemptSkill(kind: ExamKind, part: string, skill: 'listening' | 'reading'): string {
  return skill === 'reading' && EXAM.grammarParts[kind].includes(part) ? 'grammar' : skill
}
