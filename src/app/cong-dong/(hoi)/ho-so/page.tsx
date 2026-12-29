import type { Metadata } from 'next'
import { LeaveCommunity, MemberForm } from '@/components/community/MemberForm'
import { CommunityShell } from '@/components/community/Shell'
import { communityText as t } from '@/i18n/community'
import { requireMember } from '@/server/community/common'

export const metadata: Metadata = { title: t.join.editTitle }

export default async function CommunityProfilePage() {
  const { me } = await requireMember()
  return (
    <CommunityShell>
      <h1 className="mb-3">{t.join.editTitle}</h1>
      <p className="mb-4">{t.join.visible}</p>
      <MemberForm current={{ handle: me.handle, avatar: me.avatar, bio: me.bio }} />
      <hr className="my-6 border-t-[3px] border-ink" />
      <LeaveCommunity />
    </CommunityShell>
  )
}
