'use server'

import { randomInt } from 'node:crypto'
import { redirect } from 'next/navigation'
import { DUEL } from '@/config/community'
import { LANGUAGES, LEVELS, type LanguageCode } from '@/config/learning'
import type { CommunityError } from '@/i18n/community'
import { answer, deal, hasFinished, makeDuel, scoreOf, type DuelState } from '@/modules/community/duel'
import { isUuid } from '@/modules/community/text'
import { getAdmin } from '@/server/admin'
import type { CurrentUser } from '@/server/auth/session'
import { recordAttempt } from '@/server/learning/record'
import { fail, must, refusal, requireMember, type ActionResult } from './common'
import { duelFor, participant, type DuelRow } from './duels'
import { isFriend } from './people'

const random = () => randomInt(0, 2 ** 31) / 2 ** 31

export async function createDuel(other: string, language: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  if (!isUuid(other) || !(LANGUAGES as readonly string[]).includes(language)) return fail('invalid')
  if (!(await isFriend(other))) return fail('refused')

  const admin = getAdmin()
  const since = new Date(Date.now() - 86_400_000).toISOString()
  const today = await admin.from('duels').select('id', { count: 'exact', head: true }).eq('challenger_id', user.id).gt('created_at', since)
  if (today.error) return refusal(today.error)
  const open = await admin
    .from('duels')
    .select('id', { count: 'exact', head: true })
    .or(`and(challenger_id.eq.${user.id},opponent_id.eq.${other}),and(challenger_id.eq.${other},opponent_id.eq.${user.id})`)
    .is('finished_at', null)
  if (open.error) return refusal(open.error)
  if ((today.count ?? 0) >= DUEL.perDay || (open.count ?? 0) >= DUEL.openPerPair) return fail('duel_limit')

  // Shared words only, which both can see. The challenger's level first, any level if that is too few.
  const plan = must(await db.from('user_languages').select('level').eq('user_id', user.id).eq('language_code', language).maybeSingle())
  const level = (plan?.level as string | undefined) ?? LEVELS[language as LanguageCode][0]!
  const shared = () => db.from('words').select('id, term, reading, meaning_vi').is('owner_id', null).is('hidden_at', null).eq('language_code', language).limit(1000)
  let state: DuelState | null = null
  for (const query of [shared().eq('level', level), shared()]) {
    const words = (must(await query) ?? []).map((w) => ({ id: w.id, term: w.term, reading: w.reading, meaning: w.meaning_vi }))
    state = makeDuel(words, DUEL, random)
    if (state) break
  }
  if (!state) return fail('no_words')

  const created = await admin
    .from('duels')
    .insert({ challenger_id: user.id, opponent_id: other, language_code: language, questions: state })
    .select('id')
    .single()
  if (created.error) return refusal(created.error)
  const notice = await admin.from('notifications').insert({ user_id: other, actor_id: user.id, kind: 'duel_invite', target_id: created.data.id })
  if (notice.error) console.error('community: duel invite not notified', notice.error.code)
  redirect(`/cong-dong/dau-tu/${created.data.id}`)
}

type Opened = { row: DuelRow; user: CurrentUser; other: string }

async function openDuel(id: string): Promise<Opened | { error: CommunityError }> {
  const { user } = await requireMember()
  const row = await duelFor(id)
  if (!row) return { error: 'gone' }
  const other = row.challenger_id === user.id ? row.opponent_id : row.challenger_id
  if (!row.finished_at && !(await isFriend(other))) return { error: 'closed' }
  return { row, user, other }
}

/** Writes only if nobody else has written since `from` was read. */
async function save(id: string, from: DuelState, to: DuelState): Promise<boolean> {
  const { data, error } = await getAdmin()
    .from('duels')
    .update({ questions: { ...to, rev: from.rev + 1 } })
    .eq('id', id)
    .eq('questions->>rev', String(from.rev))
    .select('id')
  if (error) throw error
  return data.length > 0
}

/** When both have played: stores the scores once, and only the call that stored them gives points. */
async function finishIfBoth({ row, user, other }: Opened, state: DuelState) {
  if (row.finished_at || !hasFinished(state, user.id) || !hasFinished(state, other)) return
  const admin = getAdmin()
  const claimed = await admin
    .from('duels')
    .update({
      challenger_score: scoreOf(state, row.challenger_id),
      opponent_score: scoreOf(state, row.opponent_id),
      finished_at: new Date().toISOString(),
    })
    .eq('id', row.id)
    .is('finished_at', null)
    .or(participant(user.id))
    .select('id')
  if (claimed.error) throw claimed.error
  if (claimed.data.length === 0) return

  // The other id comes from the stored duel, never from the browser.
  const profile = must(await admin.from('profiles').select('timezone').eq('id', other).single())
  const players: CurrentUser[] = [user, { id: other, email: '', displayName: '', timezone: profile!.timezone as string }]
  for (const player of players) {
    for (const [index, given] of (state.progress[player.id]?.answers ?? []).entries()) {
      await recordAttempt(player, {
        languageCode: row.language_code,
        activity: 'duel',
        skill: 'vocab',
        wordId: state.questions[index]!.wordId,
        correct: given.correct,
        points: DUEL.pointsPerCorrect,
        responseMs: given.ms,
      })
    }
  }
  const notice = await admin.from('notifications').insert({ user_id: other, actor_id: user.id, kind: 'duel_result', target_id: row.id })
  if (notice.error) console.error('community: duel result not notified', notice.error.code)
}

export type Dealt =
  | { ok: true; question: { index: number; total: number; term: string; reading: string; choices: string[]; msLeft: number } | null }
  | { ok: false; error: CommunityError }

export async function dealQuestion(id: string): Promise<Dealt> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const opened = await openDuel(id)
    if ('error' in opened) return fail(opened.error)
    const { row, user } = opened
    if (row.finished_at) return { ok: true, question: null }
    const dealt = deal(row.questions, user.id, Date.now(), DUEL)
    if (dealt.state !== row.questions && !(await save(id, row.questions, dealt.state))) continue
    if (dealt.index === null) {
      await finishIfBoth(opened, dealt.state)
      return { ok: true, question: null }
    }
    const { term, reading, choices } = dealt.state.questions[dealt.index]!
    return {
      ok: true,
      question: { index: dealt.index, total: dealt.state.questions.length, term, reading, choices, msLeft: dealt.msLeft },
    }
  }
  return fail('unavailable')
}

export type Scored = { ok: true; correct: boolean; right: number; last: boolean } | { ok: false; error: CommunityError }

export async function answerQuestion(id: string, index: number, choice: number | null): Promise<Scored> {
  if (!Number.isInteger(index) || !(choice === null || (Number.isInteger(choice) && choice >= 0 && choice < DUEL.choices))) {
    await requireMember()
    return fail('invalid')
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const opened = await openDuel(id)
    if ('error' in opened) return fail(opened.error)
    const { row, user } = opened
    const scored = answer(row.questions, user.id, index, choice, Date.now(), DUEL)
    if (!scored) return fail('duplicate')
    if (!(await save(id, row.questions, scored.state))) continue
    await finishIfBoth(opened, scored.state)
    return { ok: true, correct: scored.correct, right: scored.right, last: hasFinished(scored.state, user.id) }
  }
  return fail('unavailable')
}
