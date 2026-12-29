import 'server-only'
import { LEARNING, LEVELS, type LanguageCode } from '@/config/learning'
import { suggestLevel } from '@/modules/learning/level'
import { getAdmin } from '@/server/admin'
import { getSupabase, type CurrentUser } from '@/server/auth/session'
import type { UserLanguage } from './data'
import type { StoredPlan } from './session'

export type LevelSuggestion = { language: LanguageCode; current: string; level: string; up: boolean }

/** After the first sessions of a language at its current level, offer another one until the person answers. */
async function check(user: CurrentUser, language: UserLanguage) {
  const db = await getSupabase()
  const sessions = await getAdmin()
    .from('study_sessions')
    .select('id, plan')
    .eq('user_id', user.id)
    .eq('language_code', language.code)
    .not('finished_at', 'is', null)
    .order('started_at')
    .limit(LEARNING.levelCheck.sessions)
  if (sessions.error) throw sessions.error
  const plans = sessions.data as { id: string; plan: StoredPlan }[]
  if (plans.length < LEARNING.levelCheck.sessions || plans.some((s) => s.plan.level !== language.level || s.plan.levelAnswer)) return null

  // Flashcards are self-rated, so only checked answers say something about the level.
  const attempts = await db
    .from('attempts')
    .select('correct')
    .eq('user_id', user.id)
    .in('session_id', plans.map((s) => s.id))
    .neq('activity', 'flashcard')
  if (attempts.error) throw attempts.error
  const levels = LEVELS[language.code]
  const level = suggestLevel({
    levels,
    current: language.level,
    sessions: plans.length,
    answered: attempts.data.length,
    correct: attempts.data.filter((a) => a.correct).length,
  })
  if (!level) return null
  const suggestion: LevelSuggestion = { language: language.code, current: language.level, level, up: levels.indexOf(level) > levels.indexOf(language.level) }
  return { suggestion, last: plans[plans.length - 1]! }
}

export async function levelSuggestion(user: CurrentUser, languages: UserLanguage[]): Promise<LevelSuggestion | null> {
  for (const language of languages) {
    const found = await check(user, language)
    if (found) return found.suggestion
  }
  return null
}

export async function answerLevel(user: CurrentUser, language: UserLanguage, accept: boolean): Promise<void> {
  const found = await check(user, language)
  if (!found) return
  const db = getAdmin()
  if (accept) {
    const { error } = await db.from('user_languages').update({ level: found.suggestion.level }).eq('user_id', user.id).eq('language_code', language.code)
    if (error) throw error
  }
  const { error } = await db
    .from('study_sessions')
    .update({ plan: { ...found.last.plan, levelAnswer: accept ? 'accepted' : 'declined' } })
    .eq('user_id', user.id)
    .eq('id', found.last.id)
  if (error) throw error
}
