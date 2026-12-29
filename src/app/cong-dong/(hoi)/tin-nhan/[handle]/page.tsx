import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Chat } from '@/components/community/Chat'
import { CommunityShell } from '@/components/community/Shell'
import { communityText as t } from '@/i18n/community'
import { requireMember } from '@/server/community/common'
import { chatPartner, history } from '@/server/community/messages'
import { isFriend } from '@/server/community/people'

export const metadata: Metadata = { title: t.chat.title }

export default async function ChatPage({ params }: { params: Promise<{ handle: string }> }) {
  const { user } = await requireMember()
  const person = await chatPartner((await params).handle)
  if (!person) notFound()
  const [{ messages, more }, canSend] = await Promise.all([history(person.id), isFriend(person.id)])
  return (
    <CommunityShell>
      <Link href="/cong-dong/tin-nhan" className="link">
        {t.chat.back}
      </Link>
      <h1 className="mb-3 [overflow-wrap:anywhere]">{t.chat.with(person.name)}</h1>
      <Chat key={person.id} other={person.id} name={person.name} initial={messages} more={more} canSend={canSend} timezone={user.timezone} />
    </CommunityShell>
  )
}
