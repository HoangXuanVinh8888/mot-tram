import 'server-only'
import { LEARNING, type LanguageCode } from '@/config/learning'
import { dueByDay, skillReport, weeklyReport, type AnswerRow, type SessionRow } from '@/modules/progress/progress'
import { getAdmin } from '@/server/admin'
import { getSupabase, type CurrentUser } from '@/server/auth/session'
import { fetchAll } from '@/server/decks/all'
import { localDay } from '@/server/learning/record'

const SOON = 10

export async function readProgress(user: CurrentUser, now = new Date()) {
  const db = await getSupabase()
  const today = localDay(user.timezone, now)
  const horizon = new Date(now.getTime() + 8 * 86_400_000).toISOString()

  const [attempts, sessions, cards, skills, goal] = await Promise.all([
    // All of history: "words remembered" needs the last answer for every word.
    fetchAll<{ local_day: string; correct: boolean; points: number; word_id: string | null; session_id: string | null; response_ms: number | null }>(
      (from, to) =>
        db.from('attempts').select('local_day, correct, points, word_id, session_id, response_ms').eq('user_id', user.id).order('id').range(from, to),
    ),
    fetchAll<{ local_day: string; seconds: number; finished_at: string | null }>((from, to) =>
      db.from('study_sessions').select('local_day, seconds, finished_at').eq('user_id', user.id).order('id').range(from, to),
    ),
    fetchAll<{ word_id: string; state: number; due: string }>((from, to) =>
      db.from('review_cards').select('word_id, state, due').eq('user_id', user.id).order('due').order('word_id').range(from, to),
    ),
    getAdmin().rpc('skill_stats', { person: user.id, since: new Date(now.getTime() - LEARNING.weakSkill.days * 86_400_000).toISOString() }),
    db.from('learning_goals').select('days_per_week').eq('user_id', user.id).maybeSingle(),
  ])
  if (skills.error) throw skills.error
  if (goal.error) throw goal.error

  const answers: AnswerRow[] = attempts.map((row) => ({
    day: row.local_day,
    correct: row.correct,
    points: row.points,
    wordId: row.word_id,
    // Time inside a session is counted by the session itself.
    seconds: row.session_id ? 0 : (row.response_ms ?? 0) / 1000,
  }))
  const studied: SessionRow[] = sessions.map((row) => ({ day: row.local_day, seconds: row.seconds, finished: !!row.finished_at }))

  const started = cards.filter((card) => card.state !== 0)
  const dueDays = started.filter((card) => card.due < horizon).map((card) => localDay(user.timezone, new Date(card.due)))
  const soonCards = started.filter((card) => card.due < horizon).slice(0, SOON)
  let soon: { id: string; term: string; meaning: string; language: LanguageCode; day: string }[] = []
  if (soonCards.length) {
    const { data, error } = await db.from('words').select('id, term, meaning_vi, language_code').in('id', soonCards.map((card) => card.word_id))
    if (error) throw error
    soon = soonCards.flatMap((card) => {
      const word = data.find((row) => row.id === card.word_id)
      if (!word) return []
      return [{ id: card.word_id, term: word.term as string, meaning: word.meaning_vi as string, language: word.language_code as LanguageCode, day: localDay(user.timezone, new Date(card.due)) }]
    })
  }

  return {
    today,
    goal: (goal.data?.days_per_week as number | undefined) ?? 4,
    empty: !attempts.length && !studied.some((session) => session.finished),
    weeks: weeklyReport(answers, studied, today),
    known: cards.filter((card) => card.state === 2).length,
    learning: cards.filter((card) => card.state === 1 || card.state === 3).length,
    skills: skillReport(
      (skills.data as { language_code: string; skill: string; answered: number; correct: number }[]).map((row) => ({
        language: row.language_code,
        skill: row.skill,
        answered: Number(row.answered),
        correct: Number(row.correct),
      })),
      LEARNING.weakSkill,
    ),
    due: dueByDay(dueDays, today),
    soon,
  }
}
