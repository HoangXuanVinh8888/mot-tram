import 'server-only'
import type { ExamKind } from '@/config/exams'
import type { LanguageCode } from '@/config/learning'
import type { QuestionKind } from '@/modules/exams/answers'
import type { Skill } from '@/modules/exams/scoring'
import { isTooLate, remainingSeconds } from '@/modules/exams/session'
import type { CurrentUser } from '@/server/auth/session'
import { getSupabase } from '@/server/auth/session'
import { finishAttempt, loadKey, type OpenAttempt, type StoredResult } from './submit'

export type ExamSummary = {
  id: string
  slug: string
  kind: ExamKind
  language: LanguageCode
  title: string
  description: string
  minutes: number
  reviewed: boolean
  questions: number
}
export type ExamQuestion = { id: string; passageId: string | null; part: string; skill: Skill; kind: QuestionKind; prompt: string; choices: string[] }
export type ExamPassage = { id: string; skill: Skill; title: string; body: string }
export type PastAttempt = { id: string; submittedAt: string; result: StoredResult }

const EXAM_COLUMNS = 'id, slug, kind, language_code, title, description, minutes, reviewed, exam_questions(count)'

type ExamRow = Omit<ExamSummary, 'language' | 'questions'> & { language_code: LanguageCode; exam_questions: { count: number }[] }
const toSummary = ({ language_code, exam_questions, ...exam }: ExamRow): ExamSummary => ({
  ...exam,
  language: language_code,
  questions: exam_questions[0]?.count ?? 0,
})

/** The best finished attempt, preferring timed ones over practice. */
function best(attempts: PastAttempt[]): PastAttempt | null {
  const timed = attempts.filter((one) => one.result.mode === 'exam')
  const share = (one: PastAttempt) => one.result.correct / Math.max(one.result.total, 1)
  return (timed.length ? timed : attempts).reduce<PastAttempt | null>((top, one) => (!top || share(one) > share(top) ? one : top), null)
}

export async function listExams() {
  const db = await getSupabase()
  const [exams, attempts] = await Promise.all([
    // Someone who has taken a hidden paper may still open it, but it is no longer offered.
    db.from('exams').select(EXAM_COLUMNS).is('hidden_at', null).order('position').order('title'),
    db.from('exam_attempts').select('id, exam_id, result, submitted_at').order('started_at', { ascending: false }).limit(500),
  ])
  if (exams.error) throw exams.error
  if (attempts.error) throw attempts.error
  return (exams.data as unknown as ExamRow[]).map((row) => {
    const mine = attempts.data.filter((one) => one.exam_id === row.id)
    const done = mine
      .filter((one) => one.submitted_at && one.result)
      .map((one) => ({ id: one.id as string, submittedAt: one.submitted_at as string, result: one.result as StoredResult }))
    return { ...toSummary(row), best: best(done), open: mine.some((one) => !one.submitted_at) }
  })
}

async function examBySlug(slug: string): Promise<ExamSummary | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null
  const db = await getSupabase()
  const { data, error } = await db.from('exams').select(EXAM_COLUMNS).eq('slug', slug).maybeSingle()
  if (error) throw error
  return data ? toSummary(data as unknown as ExamRow) : null
}

async function paper(examId: string) {
  const db = await getSupabase()
  const [questions, passages] = await Promise.all([
    db.from('exam_questions').select('id, passage_id, part, skill, kind, prompt, choices').eq('exam_id', examId).order('position'),
    db.from('exam_passages').select('id, skill, title, body').eq('exam_id', examId).order('position'),
  ])
  if (questions.error) throw questions.error
  if (passages.error) throw passages.error
  return {
    questions: questions.data.map(({ passage_id, ...question }) => ({ ...question, passageId: passage_id }) as ExamQuestion),
    passages: passages.data as ExamPassage[],
  }
}

/**
 * Everything the paper's page needs. An attempt whose time ran out long ago is submitted here with
 * what was saved, and reported as `finished`.
 */
export async function examPage(user: CurrentUser, slug: string) {
  const exam = await examBySlug(slug)
  if (!exam) return null
  const db = await getSupabase()
  const { data, error } = await db
    .from('exam_attempts')
    .select('id, exam_id, responses, result, started_at, submitted_at')
    .eq('exam_id', exam.id)
    .order('started_at', { ascending: false })
    .limit(50)
  if (error) throw error
  const open = data.find((one) => !one.submitted_at) as OpenAttempt | undefined
  const history = data.filter((one) => one.submitted_at).map((one) => ({ id: one.id as string, submittedAt: one.submitted_at as string, result: one.result as StoredResult }))
  if (!open) return { exam, history, running: null, finished: null }

  const now = new Date()
  const timed = open.responses.mode === 'exam'
  if (timed && isTooLate(open.started_at, exam.minutes, now)) {
    await finishAttempt(user, open, open.responses.answers)
    return { exam, history, running: null, finished: open.id }
  }
  const running = {
    attemptId: open.id,
    mode: open.responses.mode,
    answers: open.responses.answers,
    plays: open.responses.plays,
    remaining: timed ? remainingSeconds(open.started_at, exam.minutes, now) : null,
    ...(await paper(exam.id)),
  }
  return { exam, history, running, finished: null }
}

/** A submitted attempt of this person, with the answer key. Null for anything else. */
export async function examResult(slug: string, attemptId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) return null
  const exam = await examBySlug(slug)
  if (!exam) return null
  const db = await getSupabase()
  // Row level security: only the person's own attempt comes back.
  const { data, error } = await db.from('exam_attempts').select('result, submitted_at').eq('id', attemptId).eq('exam_id', exam.id).maybeSingle()
  if (error?.code === '22P02') return null
  if (error) throw error
  if (!data?.submitted_at || !data.result) return null
  const [{ questions, passages }, key] = await Promise.all([paper(exam.id), loadKey(exam.id)])
  const answers = new Map(key.map((one) => [one.id, one]))
  return {
    exam,
    result: data.result as StoredResult,
    passages,
    questions: questions.map((question) => ({
      ...question,
      right: answers.get(question.id)?.accepted[0] ?? '',
      explanation: answers.get(question.id)?.explanation ?? '',
    })),
  }
}
