import 'server-only'
import { weekStart } from '@/modules/community/time'
import { getAdmin } from '@/server/admin'
import { getSupabase, type CurrentUser } from '@/server/auth/session'
import { listDecks, withProgress, type DeckSummary } from '@/server/decks/read'
import { localDay } from '@/server/learning/record'
import type { UserLanguage } from '@/server/sessions/data'

/** Numbers for the top of the home page. */
export async function homeNumbers(user: CurrentUser) {
  const db = await getSupabase()
  const mine = (table: string) => db.from(table).select('user_id', { count: 'exact', head: true }).eq('user_id', user.id)
  const [due, known, mistakes, sessions, points] = await Promise.all([
    mine('review_cards').neq('state', 0).lte('due', new Date().toISOString()),
    mine('review_cards').eq('state', 2),
    mine('mistakes').is('resolved_at', null),
    db.from('study_sessions').select('seconds, finished_at').eq('user_id', user.id).eq('local_day', localDay(user.timezone)),
    getAdmin().rpc('points_since', { people: [user.id], since: weekStart(new Date(), user.timezone).toISOString() }),
  ])
  for (const { error } of [due, known, mistakes, sessions, points]) if (error) throw error
  return {
    due: due.count ?? 0,
    known: known.count ?? 0,
    mistakes: mistakes.count ?? 0,
    minutesToday: Math.round(sessions.data!.reduce((sum, row) => sum + (row.seconds as number), 0) / 60),
    sessionsToday: sessions.data!.filter((row) => row.finished_at !== null).length,
    pointsThisWeek: Number((points.data as { points: number }[] | null)?.[0]?.points ?? 0),
  }
}

/** Decks worth opening next: ones being learned and unfinished first, then new ones at the person's level. */
export async function suggestedDecks(user: CurrentUser, languages: UserLanguage[], perLanguage = 6): Promise<Record<string, DeckSummary[]>> {
  const levels = new Map(languages.map((language) => [language.code as string, language.level]))
  const decks = await withProgress(user.id, (await listDecks()).filter((deck) => levels.has(deck.language)))
  const rank = (deck: DeckSummary) => {
    const started = deck.total > deck.counts.new
    return (deck.learning ? 0 : 4) + (deck.level === levels.get(deck.language) ? 0 : 2) + (started ? 0 : 1)
  }
  const open = decks.filter((deck) => deck.total > 0 && deck.counts.known < deck.total).sort((a, b) => rank(a) - rank(b))
  return Object.fromEntries([...levels.keys()].map((code) => [code, open.filter((deck) => deck.language === code).slice(0, perLanguage)]))
}
