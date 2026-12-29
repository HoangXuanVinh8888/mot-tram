import 'server-only'
import { weekStart } from '@/modules/community/time'
import { getAdmin } from '@/server/admin'
import { must, requireMember, type Person } from './common'
import { friendLinks, peopleByIds } from './people'

export async function weeklyBoard(): Promise<{ person: Person; points: number; me: boolean }[]> {
  const { user, me } = await requireMember()
  const ids = (await friendLinks()).friends
  const people = await peopleByIds(ids)
  const totals = must(
    await getAdmin().rpc('points_since', { people: [user.id, ...ids], since: weekStart(new Date(), user.timezone).toISOString() }),
  ) as { user_id: string; points: number }[] | null
  const points = new Map((totals ?? []).map((t) => [t.user_id, Number(t.points)]))
  return [me, ...ids.flatMap((id) => people.get(id) ?? [])]
    .map((person) => ({ person, points: points.get(person.id) ?? 0, me: person.id === user.id }))
    .sort((a, b) => b.points - a.points || a.person.name.localeCompare(b.person.name, 'vi'))
}
