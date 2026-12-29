import 'server-only'
import type { LanguageCode, SessionMinutes } from '@/config/learning'
import { DEFAULT_PLAN, type Plan } from '@/modules/plan/plan'
import { getSupabase } from '@/server/auth/session'

export type SavedPlan = { plan: Plan; levels: Partial<Record<LanguageCode, string>>; exists: boolean }

export async function readPlan(userId: string): Promise<SavedPlan> {
  const db = await getSupabase()
  const [languages, goal] = await Promise.all([
    db.from('user_languages').select('language_code, is_primary, level, share').eq('user_id', userId),
    db.from('learning_goals').select('days_per_week, minutes_per_day, habit').eq('user_id', userId).maybeSingle(),
  ])
  if (languages.error) throw languages.error
  if (goal.error) throw goal.error
  const primary = languages.data.find((row) => row.is_primary)
  const secondary = languages.data.find((row) => !row.is_primary)
  const levels: SavedPlan['levels'] = {}
  for (const row of languages.data) levels[row.language_code as LanguageCode] = row.level as string
  return {
    exists: !!primary,
    levels,
    plan: {
      primary: (primary?.language_code as LanguageCode) ?? DEFAULT_PLAN.primary,
      secondary: (secondary?.language_code as LanguageCode) ?? null,
      primaryShare: secondary && primary ? Math.min(99, Math.max(1, primary.share as number)) : DEFAULT_PLAN.primaryShare,
      daysPerWeek: (goal.data?.days_per_week as number) ?? DEFAULT_PLAN.daysPerWeek,
      minutes: (goal.data?.minutes_per_day as SessionMinutes) ?? DEFAULT_PLAN.minutes,
      habit: (goal.data?.habit as string) ?? '',
    },
  }
}
