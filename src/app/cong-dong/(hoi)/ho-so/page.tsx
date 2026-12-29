import type { Metadata } from 'next'
import { LeaveCommunity, MemberForm } from '@/components/community/MemberForm'
import { CommunityShell } from '@/components/community/Shell'
import { Alert } from '@/components/ui/Alert'
import { communityText as t } from '@/i18n/community'
import { requireMember } from '@/server/community/common'

export const metadata: Metadata = { title: t.join.editTitle }

export default async function CommunityProfilePage() {
  const { me } = await requireMember()
  return (
    <CommunityShell>
      <h1 className="mb-4">{t.join.editTitle}</h1>
      <div className="card flex flex-col gap-5 sm:p-6">
        <Alert tone="info">{t.join.visible}</Alert>
        <MemberForm current={{ handle: me.handle, avatar: me.avatar, bio: me.bio }} />
      </div>
      <div className="card mt-5 sm:p-6">
        <LeaveCommunity />
      </div>
    </CommunityShell>
  )
}
