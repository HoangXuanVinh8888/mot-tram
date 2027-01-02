'use server'

import { EXAM } from '@/config/exams'
import { isTooLate, type Mode } from '@/modules/exams/session'
import { getAdmin } from '@/server/admin'
import { requireUser, type CurrentUser } from '@/server/auth/session'
import { finishAttempt, type OpenAttempt } from './submit'

export type ExamError = 'gone' | 'expired' | 'busy' | 'failed'
type Reply<T = object> = ({ ok: true } & T) | { ok: false; error: ExamError }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG = /^[a-z0-9-]{1,80}$/
const fail = (error: ExamError) => ({ ok: false as const, error })

async function guarded<T>(work: () => Promise<Reply<T>>): Promise<Reply<T>> {
  try {
    return await work()
  } catch (error) {
    const code = (error as { code?: unknown }).code
    console.error('exam action failed:', code ?? error)
    return fail(code === 'P0429' ? 'busy' : 'failed')
  }
}

/** The person's attempt that is still open, with its paper's length, or null. */
async function openAttempt(user: CurrentUser, attemptId: unknown) {
  if (typeof attemptId !== 'string' || !UUID.test(attemptId)) return null
  const { data, error } = await getAdmin()
    .from('exam_attempts')
    .select('id, exam_id, responses, started_at, exams(minutes)')
    .eq('id', attemptId)
    .eq('user_id', user.id)
    .is('submitted_at', null)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const { exams, ...attempt } = data as unknown as OpenAttempt & { exams: { minutes: number } }
  const late = attempt.responses.mode === 'exam' && isTooLate(attempt.started_at, exams.minutes, new Date())
  return { attempt, late }
}

/** Keeps only strings for questions of this paper; a blank clears the answer. */
async function merged(examId: string, saved: Record<string, string>, sent: unknown): Promise<Record<string, string>> {
  const { data, error } = await getAdmin().from('exam_questions').select('id').eq('exam_id', examId)
  if (error) throw error
  const answers = { ...saved }
  if (typeof sent !== 'object' || sent === null) return answers
  const given = sent as Record<string, unknown>
  for (const { id } of data) {
    const value = given[id as string]
    if (typeof value !== 'string') continue
    if (value.trim()) answers[id as string] = value.slice(0, EXAM.answerMaxLength)
    else delete answers[id as string]
  }
  return answers
}

async function store(user: CurrentUser, attempt: OpenAttempt) {
  const { error } = await getAdmin()
    .from('exam_attempts')
    .update({ responses: attempt.responses })
    .eq('id', attempt.id)
    .eq('user_id', user.id)
    .is('submitted_at', null)
  if (error) throw error
}

export async function startExam(slug: string, mode: Mode): Promise<Reply> {
  const user = await requireUser()
  if (typeof slug !== 'string' || !SLUG.test(slug) || (mode !== 'exam' && mode !== 'practice')) return fail('gone')
  return guarded(async () => {
    const db = getAdmin()
    const exam = await db.from('exams').select('id, hidden_at').eq('slug', slug).maybeSingle()
    if (exam.error) throw exam.error
    if (!exam.data) return fail('gone')

    const open = await db
      .from('exam_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('exam_id', exam.data.id)
      .is('submitted_at', null)
    if (open.error) throw open.error
    if (open.count) return { ok: true }
    if (exam.data.hidden_at) return fail('gone')

    const recent = await db
      .from('exam_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gt('started_at', new Date(Date.now() - 86_400_000).toISOString())
    if (recent.error) throw recent.error
    if ((recent.count ?? 0) >= EXAM.startsPerDay) return fail('busy')

    const responses = { mode, answers: {}, plays: {} }
    const { error } = await db.from('exam_attempts').insert({ user_id: user.id, exam_id: exam.data.id, responses })
    // Two starts at once: the other one opened the paper.
    if (error && error.code !== '23505') throw error
    return { ok: true }
  })
}

export async function saveAnswers(attemptId: string, answers: Record<string, string>): Promise<Reply> {
  const user = await requireUser()
  return guarded(async () => {
    const found = await openAttempt(user, attemptId)
    if (!found) return fail('gone')
    if (found.late) return fail('expired')
    const { attempt } = found
    attempt.responses.answers = await merged(attempt.exam_id, attempt.responses.answers, answers)
    await store(user, attempt)
    return { ok: true }
  })
}

/** Counts one listen in exam mode, so a refresh does not give the recording back. */
export async function countPlay(attemptId: string, passageId: string): Promise<Reply> {
  const user = await requireUser()
  if (typeof passageId !== 'string' || !UUID.test(passageId)) return fail('gone')
  return guarded(async () => {
    const found = await openAttempt(user, attemptId)
    if (!found) return fail('gone')
    const { attempt } = found
    const passage = await getAdmin().from('exam_passages').select('id').eq('id', passageId).eq('exam_id', attempt.exam_id).maybeSingle()
    if (passage.error) throw passage.error
    if (!passage.data) return fail('gone')
    const used = attempt.responses.plays[passageId] ?? 0
    attempt.responses.plays[passageId] = Math.min(used + 1, EXAM.maxPlays)
    await store(user, attempt)
    return { ok: true }
  })
}

/** After time has run out only what was saved in time counts. */
export async function submitExam(attemptId: string, answers: Record<string, string>): Promise<Reply> {
  const user = await requireUser()
  return guarded(async () => {
    const found = await openAttempt(user, attemptId)
    // Already submitted (a double click, or another tab): the result page shows it.
    if (!found) return { ok: true }
    const { attempt, late } = found
    const final = late ? attempt.responses.answers : await merged(attempt.exam_id, attempt.responses.answers, answers)
    await finishAttempt(user, attempt, final)
    return { ok: true }
  })
}

export async function abandonExam(attemptId: string): Promise<Reply> {
  const user = await requireUser()
  if (typeof attemptId !== 'string' || !UUID.test(attemptId)) return fail('gone')
  return guarded(async () => {
    const { error } = await getAdmin().from('exam_attempts').delete().eq('id', attemptId).eq('user_id', user.id).is('submitted_at', null)
    if (error) throw error
    return { ok: true }
  })
}
