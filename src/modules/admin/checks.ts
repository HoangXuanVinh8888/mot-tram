import { ANNOUNCEMENT_LIMITS, EXAM_LIMITS } from '@/config/admin'
import { LEVELS, type LanguageCode } from '@/config/learning'
import { normaliseAnswer, type QuestionKind } from '@/modules/exams/answers'
import { checkDeck, clean, tooLong, type FieldProblem } from '@/modules/decks/word'

const record = (input: unknown) => (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
/** Keeps line breaks, which passages and announcements need. */
const block = (value: unknown) => (typeof value === 'string' ? value.normalize('NFC').replace(/\r\n?/g, '\n').trim() : '')

export type QuestionDraft = { prompt: string; choices: string[]; accepted: string[]; explanation: string }
export type QuestionProblem = 'prompt' | 'choices' | 'repeated' | 'accepted' | 'explanation'

/** Same rules as scripts/check-exams.mjs: a question that breaks them cannot be marked fairly. */
export function checkQuestion(kind: QuestionKind, input: unknown): { value: QuestionDraft; problem: QuestionProblem | null } {
  const source = record(input)
  const list = (value: unknown) => (Array.isArray(value) ? value.map(block) : [])
  const value: QuestionDraft = {
    prompt: block(source.prompt),
    choices: kind === 'choice' ? list(source.choices) : [],
    accepted: list(source.accepted),
    explanation: block(source.explanation),
  }
  const problem = (): QuestionProblem | null => {
    if (!value.prompt || tooLong(value.prompt, EXAM_LIMITS.prompt)) return 'prompt'
    if (!value.explanation || tooLong(value.explanation, EXAM_LIMITS.explanation)) return 'explanation'
    const long = (items: string[]) => items.some((one) => !one || tooLong(one, EXAM_LIMITS.choice))
    if (kind === 'choice') {
      if (value.choices.length < 2 || value.choices.length > EXAM_LIMITS.choices || long(value.choices)) return 'choices'
      if (new Set(value.choices).size !== value.choices.length) return 'repeated'
      return value.accepted.length === 1 && value.choices.includes(value.accepted[0]!) ? null : 'accepted'
    }
    const usable = value.accepted.every((one) => normaliseAnswer(one) !== '')
    return value.accepted.length && value.accepted.length <= EXAM_LIMITS.accepted && !long(value.accepted) && usable ? null : 'accepted'
  }
  return { value, problem: problem() }
}

export function checkPassage(input: unknown) {
  const source = record(input)
  const value = { title: clean(source.title), body: block(source.body) }
  const ok = value.body !== '' && !tooLong(value.body, EXAM_LIMITS.passageBody) && !tooLong(value.title, EXAM_LIMITS.passageTitle)
  return { value, ok }
}

export function checkAnnouncement(input: unknown) {
  const source = record(input)
  const value = { title: clean(source.title), body: block(source.body) }
  const problem = (text: string, max: number): FieldProblem | undefined => (!text ? 'required' : tooLong(text, max) ? 'too_long' : undefined)
  const problems = { title: problem(value.title, ANNOUNCEMENT_LIMITS.title), body: problem(value.body, ANNOUNCEMENT_LIMITS.body) }
  return { value, problems, ok: !problems.title && !problems.body }
}

const TOPIC_MAX = 40
export function checkSharedDeck(language: LanguageCode, input: unknown) {
  const source = record(input)
  const { value, problems } = checkDeck(input)
  const level = clean(source.level)
  const topic = clean(source.topic)
  const ok = !Object.keys(problems).length && LEVELS[language].includes(level) && !tooLong(topic, TOPIC_MAX)
  return { value: { ...value, level, topic }, ok }
}

/** Enough to recognise an address in the log without keeping it after the account is gone. */
export function maskEmail(email: string): string {
  const [name = '', domain = ''] = email.split('@')
  return `${name.slice(0, 2)}***@${domain}`
}
