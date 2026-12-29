import 'server-only'
import type { ExamKind } from '@/config/exams'
import { LEARNING, type LanguageCode } from '@/config/learning'
import { attemptSkill, type QuestionKind } from '@/modules/exams/answers'
import { answeredEnough, estimate, grade, type Estimate, type Grade, type Skill } from '@/modules/exams/scoring'
import type { Mode } from '@/modules/exams/session'
import { getAdmin } from '@/server/admin'
import type { CurrentUser } from '@/server/auth/session'
import { recordAttempt, recordMistake } from '@/server/learning/record'

/** What is kept in exam_attempts.responses while a paper is open. */
export type Responses = { mode: Mode; answers: Record<string, string>; plays: Record<string, number> }
/** What is kept in exam_attempts.result. It holds no answer key. */
export type StoredResult = Omit<Grade, never> & { estimates: Estimate[]; answers: Record<string, string>; mode: Mode; first: boolean; points: number }

export type OpenAttempt = { id: string; exam_id: string; responses: Responses; started_at: string }

type QuestionRow = {
  id: string
  part: string
  skill: Skill
  kind: QuestionKind
  prompt: string
  exam_answers: { accepted: string[]; explanation: string } | { accepted: string[]; explanation: string }[] | null
}

/** Questions with their answer key. Server only: never pass `accepted` or `explanation` to the browser before submitting. */
export async function loadKey(examId: string) {
  const { data, error } = await getAdmin()
    .from('exam_questions')
    .select('id, part, skill, kind, prompt, position, exam_answers(accepted, explanation)')
    .eq('exam_id', examId)
    .order('position')
  if (error) throw error
  return (data as unknown as QuestionRow[]).map(({ exam_answers, ...question }) => {
    const answer = Array.isArray(exam_answers) ? exam_answers[0] : exam_answers
    return { ...question, accepted: answer?.accepted ?? [], explanation: answer?.explanation ?? '' }
  })
}

/**
 * Scores an open attempt once. The update only matches while it is not submitted, so of two submissions
 * sent together only one records points and mistakes.
 */
export async function finishAttempt(user: CurrentUser, attempt: OpenAttempt, answers: Record<string, string>): Promise<void> {
  const db = getAdmin()
  const exam = await db.from('exams').select('kind, language_code, title').eq('id', attempt.exam_id).single()
  if (exam.error) throw exam.error
  const kind = exam.data.kind as ExamKind
  const languageCode = exam.data.language_code as LanguageCode
  const questions = await loadKey(attempt.exam_id)
  const graded = grade(questions, answers)

  const earlier = await db
    .from('exam_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('exam_id', attempt.exam_id)
    .not('submitted_at', 'is', null)
  if (earlier.error) throw earlier.error
  const points = earlier.count ? 0 : LEARNING.points.normal

  const result: StoredResult = {
    ...graded,
    // HSK is a plain percentage of the whole paper, so blanks simply count as wrong there.
    estimates: estimate(kind, kind === 'hsk' ? graded.skills : answeredEnough(graded.skills, questions, answers)),
    answers,
    mode: attempt.responses.mode,
    first: !earlier.count,
    points: graded.correct * points,
  }
  const claimed = await db
    .from('exam_attempts')
    .update({ result, submitted_at: new Date().toISOString() })
    .eq('id', attempt.id)
    .eq('user_id', user.id)
    .is('submitted_at', null)
    .select('id')
  if (claimed.error) throw claimed.error
  if (!claimed.data.length) return

  for (const question of questions) {
    const given = answers[question.id]
    if (given === undefined) continue
    const correct = graded.marks[question.id] === true
    await recordAttempt(user, {
      languageCode,
      activity: 'exam',
      skill: attemptSkill(kind, question.part, question.skill),
      correct,
      points,
    })
    if (correct) continue
    await recordMistake(user, {
      languageCode,
      source: 'exam',
      sourceKey: `exam:${question.id}`,
      prompt: `${exam.data.title as string}: ${question.prompt}`,
      given,
      expected: question.accepted[0] ?? '',
      note: question.explanation,
    })
  }
}
