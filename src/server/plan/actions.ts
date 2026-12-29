'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { beginnerLevel, isLanguage, isSelfChoice, levelFor, parsePlan, sharesOf } from '@/modules/plan/plan'
import { getAdmin } from '@/server/admin'
import { requireUser } from '@/server/auth/session'
import { readPlan } from './read'

export type PlanError = 'invalid' | 'unavailable' | 'not_found'
export type PlanResult = { error: PlanError }

/** Saves the plan. Languages that stay keep their level; new ones start at beginner until chosen or tested. */
export async function savePlan(input: unknown): Promise<PlanResult> {
  const user = await requireUser()
  const plan = parsePlan(input)
  if (!plan) return { error: 'invalid' }

  const before = await readPlan(user.id)
  const shares = sharesOf(plan)
  const added = shares.filter((row) => !before.levels[row.language]).map((row) => row.language)
  const db = getAdmin()
  try {
    const goal = await db.from('learning_goals').upsert({
      user_id: user.id,
      days_per_week: plan.daysPerWeek,
      minutes_per_day: plan.minutes,
      habit: plan.habit,
      updated_at: new Date().toISOString(),
    })
    if (goal.error) throw goal.error

    // Only one row may be primary, so free that place before swapping.
    const freed = await db.from('user_languages').update({ is_primary: false }).eq('user_id', user.id)
    if (freed.error) throw freed.error
    const saved = await db.from('user_languages').upsert(
      shares.map((row) => ({
        user_id: user.id,
        language_code: row.language,
        is_primary: row.isPrimary,
        share: row.share,
        level: before.levels[row.language] ?? beginnerLevel(row.language),
      })),
      { onConflict: 'user_id,language_code' },
    )
    if (saved.error) throw saved.error
    const dropped = await db
      .from('user_languages')
      .delete()
      .eq('user_id', user.id)
      .not('language_code', 'in', `(${shares.map((row) => row.language).join(',')})`)
    if (dropped.error) throw dropped.error
  } catch (error) {
    console.error('plan not saved:', (error as { code?: string }).code)
    return { error: 'unavailable' }
  }

  revalidatePath('/', 'layout')
  const [first, ...rest] = added
  if (!first) redirect('/')
  redirect(`/bat-dau/trinh-do?ngon-ngu=${first}${rest[0] ? `&tiep=${rest[0]}` : ''}`)
}

export async function saveLevel(language: unknown, choice: unknown, next: unknown): Promise<PlanResult> {
  const user = await requireUser()
  if (!isLanguage(language) || !isSelfChoice(choice)) return { error: 'invalid' }
  const { data, error } = await getAdmin()
    .from('user_languages')
    .update({ level: levelFor(language, choice) })
    .eq('user_id', user.id)
    .eq('language_code', language)
    .select('language_code')
  if (error) {
    console.error('level not saved:', error.code)
    return { error: 'unavailable' }
  }
  if (!data.length) return { error: 'not_found' }
  revalidatePath('/', 'layout')
  redirect(isLanguage(next) && next !== language ? `/bat-dau/trinh-do?ngon-ngu=${next}` : '/')
}
