import { Check, CheckCheck, Heart, type LucideIcon, MessageCircle, Swords, Trophy, UserCheck, UserPlus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
import { ActionButton } from '@/components/community/ActionButton'
import { CommunityShell } from '@/components/community/Shell'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { markNoticesRead } from '@/server/community/actions'
import { must, requireMember } from '@/server/community/common'
import { peopleByIds } from '@/server/community/people'

export const metadata: Metadata = { title: t.notices.title }

type Kind = keyof typeof t.notices.kinds
const LOOK: Record<Kind, { icon: LucideIcon; tone: string }> = {
  friend_request: { icon: UserPlus, tone: 'bg-en-soft text-en' },
  friend_accepted: { icon: UserCheck, tone: 'bg-ok-soft text-ok' },
  comment: { icon: MessageCircle, tone: 'bg-en-soft text-en' },
  reaction: { icon: Heart, tone: 'bg-brand-soft text-brand-ink' },
  duel_invite: { icon: Swords, tone: 'bg-brand-soft text-brand-ink' },
  duel_result: { icon: Trophy, tone: 'bg-gold-soft text-gold-ink' },
}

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

  const source = (kind: Kind, target: string | null, handle?: string) => {
    if (kind === 'friend_request') return '/cong-dong/ban-be'
    if (kind === 'friend_accepted') return handle ? `/cong-dong/nguoi/${handle}` : '/cong-dong/ban-be'
    if (kind === 'comment' || kind === 'reaction') return `/cong-dong/bai/${target}`
    return `/cong-dong/dau-tu/${target}`
  }

  return (
    <CommunityShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1>{t.notices.title}</h1>
        {rows.some((r) => !r.read_at) && (
          <ActionButton action={markNoticesRead.bind(null, undefined)}>
            <CheckCheck aria-hidden="true" size={17} />
            {t.notices.readAll}
          </ActionButton>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 px-5 py-9 text-center">
          <Mascot mood="sleepy" size={104} />
          <p className="mt-2 max-w-[26rem] text-muted">{t.notices.empty}</p>
        </div>
      ) : (
        <ul className="card divide-y divide-line !p-0">
          {rows.map((row) => {
            const actor = people.get(row.actor_id as string)
            const kind = row.kind as Kind
            const { icon: Icon, tone } = LOOK[kind] ?? LOOK.comment
            return (
              <li key={row.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 first:rounded-t-card last:rounded-b-card ${row.read_at ? '' : 'bg-brand-soft/50'}`}>
                <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-full ${tone}`}>
                  <Icon size={19} />
                </span>
                <div className="min-w-0 flex-1 basis-40">
                  <Link href={source(kind, row.target_id, actor?.handle)} className={`rounded-md [overflow-wrap:anywhere] hover:underline ${row.read_at ? '' : 'font-semibold'}`}>
                    {actor?.name ?? t.someone} {t.notices.kinds[kind]}
                  </Link>
                  <p className="flex items-center gap-2 text-sm text-muted">
                    {!row.read_at && <strong className="chip chip-brand !min-h-6 !px-2 !text-xs">{t.notices.isNew}</strong>}
                    {formatWhen(row.created_at, user.timezone)}
                  </p>
                </div>
                {!row.read_at && (
                  <ActionButton action={markNoticesRead.bind(null, row.id)} quiet>
                    <Check aria-hidden="true" size={16} />
                    {t.notices.read}
                  </ActionButton>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </CommunityShell>
  )
}
