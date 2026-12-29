import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ActionButton } from '@/components/community/ActionButton'
import { PersonLine } from '@/components/community/PersonLine'
import { CommunityShell } from '@/components/community/Shell'
import { small } from '@/components/community/styles'
import { communityText as t } from '@/i18n/community'
import { addFriend, removeFriend, setBlock } from '@/server/community/actions'
import { requireMember, type Person } from '@/server/community/common'
import { blockedIds, friendLinks, namesFromHistory, peopleByIds, searchMembers } from '@/server/community/people'

export const metadata: Metadata = { title: t.friends.title }

type GroupProps = { title: string; people: Person[]; empty?: string; actions: (p: Person) => ReactNode; link?: boolean }

function Group({ title, people, empty, actions, link }: GroupProps) {
  if (people.length === 0 && !empty) return null
  return (
    <section className="mt-6">
      <h2 className="mb-2">{title}</h2>
      {people.length === 0 ? (
        <p>{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {people.map((person) => (
            <li key={person.id} className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-rail pb-2">
              <PersonLine person={person} link={link} />
              <div className="flex flex-wrap gap-2">{actions(person)}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default async function FriendsPage({ searchParams }: { searchParams: Promise<{ tim?: string }> }) {
  await requireMember()
  const term = (await searchParams).tim
  const [links, blocked] = await Promise.all([friendLinks(), blockedIds()])
  const [people, hidden, found] = await Promise.all([
    peopleByIds([...links.friends, ...links.incoming, ...links.outgoing]),
    namesFromHistory(blocked),
    typeof term === 'string' && term ? searchMembers(term) : undefined,
  ])
  const pick = (ids: string[], from = people) => ids.flatMap((id) => from.get(id) ?? [])
  const relation = (id: string) =>
    links.friends.includes(id) ? 'friend' : links.outgoing.includes(id) ? 'outgoing' : links.incoming.includes(id) ? 'incoming' : 'none'

  const unfriend = (p: Person) => (
    <ActionButton action={removeFriend.bind(null, p.id)} confirm={t.friends.unfriendAsk}>
      {t.friends.unfriend}
    </ActionButton>
  )
  const add = (p: Person) => <ActionButton action={addFriend.bind(null, p.id)}>{t.friends.add}</ActionButton>
  const answer = (p: Person) => (
    <>
      <ActionButton action={addFriend.bind(null, p.id)}>{t.friends.accept}</ActionButton>
      <ActionButton action={removeFriend.bind(null, p.id)}>{t.friends.decline}</ActionButton>
    </>
  )
  const cancel = (p: Person) => <ActionButton action={removeFriend.bind(null, p.id)}>{t.friends.cancel}</ActionButton>

  return (
    <CommunityShell>
      <h1 className="mb-4">{t.friends.title}</h1>
      <form role="search" className="flex items-end gap-2">
        <label className="flex min-w-0 grow flex-col font-semibold">
          {t.friends.search}
          <input name="tim" type="search" className="input" defaultValue={term} maxLength={21} autoCapitalize="none" spellCheck={false} />
        </label>
        <button type="submit" className="btn btn-main !w-auto shrink-0">
          {t.friends.searchButton}
        </button>
      </form>

      {found === null && <p className="mt-3">{t.friends.searchShort}</p>}
      {found && (
        <Group
          title={t.friends.results}
          people={found}
          empty={t.friends.noResults}
          actions={(p) => ({ friend: unfriend, outgoing: cancel, incoming: answer, none: add })[relation(p.id)](p)}
        />
      )}
      <Group title={t.friends.incoming} people={pick(links.incoming)} actions={answer} />
      <Group title={t.friends.outgoing} people={pick(links.outgoing)} actions={cancel} />
      <Group
        title={t.friends.list}
        people={pick(links.friends)}
        empty={t.friends.empty}
        actions={(p) => (
          <>
            <Link href={`/cong-dong/tin-nhan/${p.handle}`} className={small}>
              {t.friends.message}
            </Link>
            {unfriend(p)}
          </>
        )}
      />
      <Group
        title={t.friends.blocked}
        link={false}
        people={pick(blocked, hidden)}
        actions={(p) => <ActionButton action={setBlock.bind(null, p.id, false)}>{t.friends.unblock}</ActionButton>}
      />
    </CommunityShell>
  )
}
