import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionButton } from '@/components/community/ActionButton'
import { CommunityShell } from '@/components/community/Shell'
import { card } from '@/components/community/styles'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { markNoticesRead } from '@/server/community/actions'
import { must, requireMember } from '@/server/community/common'
import { peopleByIds } from '@/server/community/people'

export const metadata: Metadata = { title: t.notices.title }

export default async function NoticesPage() {
  const { user, db } = await requireMember()
  const rows =
    must(
      await db
        .from('notifications')
        .select('id, actor_id, kind, target_id, created_at, read_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50),
    ) ?? []
  const people = await peopleByIds(rows.flatMap((r) => (r.actor_id ? [r.actor_id as string] : [])))

  const source = (kind: keyof typeof t.notices.kinds, target: string | null, handle?: string) => {
    if (kind === 'friend_request') return '/cong-dong/ban-be'
    if (kind === 'friend_accepted') return handle ? `/cong-dong/nguoi/${handle}` : '/cong-dong/ban-be'
    if (kind === 'comment' || kind === 'reaction') return `/cong-dong/bai/${target}`
    return `/cong-dong/dau-tu/${target}`
  }

  return (
    <CommunityShell>
      <h1 className="mb-4">{t.notices.title}</h1>
      {rows.length === 0 && <p>{t.notices.empty}</p>}
      {rows.some((r) => !r.read_at) && (
        <div className="mb-3">
          <ActionButton action={markNoticesRead.bind(null, undefined)}>{t.notices.readAll}</ActionButton>
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {rows.map((row) => {
          const actor = people.get(row.actor_id as string)
          const kind = row.kind as keyof typeof t.notices.kinds
          return (
            <li key={row.id} className={`${card} flex flex-wrap items-center justify-between gap-2`}>
              <div className="min-w-0">
                <Link href={source(kind, row.target_id, actor?.handle)} className="link [overflow-wrap:anywhere]">
                  {actor?.name ?? t.someone} {t.notices.kinds[kind]}
                </Link>
                <p className="text-sm text-muted">
                  {!row.read_at && <strong className="mr-2 text-ink">{t.notices.isNew}</strong>}
                  {formatWhen(row.created_at, user.timezone)}
                </p>
              </div>
              {!row.read_at && <ActionButton action={markNoticesRead.bind(null, row.id)}>{t.notices.read}</ActionButton>}
            </li>
          )
        })}
      </ul>
    </CommunityShell>
  )
}
