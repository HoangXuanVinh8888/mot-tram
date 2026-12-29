import { MessageCircle, Search, Swords } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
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

type GroupProps = { title: string; people: Person[]; empty?: string; actions: (p: Person) => ReactNode; link?: boolean; highlight?: boolean }

function Group({ title, people, empty, actions, link, highlight }: GroupProps) {
  if (people.length === 0 && !empty) return null
  return (
    <section className="mt-7">
      <h2 className="mb-3 flex items-center gap-2">
        {title}
        {people.length > 0 && <span className={`chip ${highlight ? 'chip-brand' : ''}`}>{people.length}</span>}
      </h2>
      {people.length === 0 ? (
        <p className="card text-muted">{empty}</p>
      ) : (
        <ul className={`card divide-y divide-line !py-1 ${highlight ? 'border-brand/50' : ''}`}>
          {people.map((person) => (
            <li key={person.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
              <PersonLine person={person} link={link} />
              <div className="flex flex-wrap items-start gap-2">{actions(person)}</div>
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
    <ActionButton action={removeFriend.bind(null, p.id)} confirm={t.friends.unfriendAsk} quiet>
      {t.friends.unfriend}
    </ActionButton>
  )
  const add = (p: Person) => <ActionButton action={addFriend.bind(null, p.id)}>{t.friends.add}</ActionButton>
  const answer = (p: Person) => (
    <>
      <ActionButton action={addFriend.bind(null, p.id)}>{t.friends.accept}</ActionButton>
      <ActionButton action={removeFriend.bind(null, p.id)} quiet>
        {t.friends.decline}
      </ActionButton>
    </>
  )
  const cancel = (p: Person) => (
    <ActionButton action={removeFriend.bind(null, p.id)} quiet>
      {t.friends.cancel}
    </ActionButton>
  )

  return (
    <CommunityShell>
      <h1 className="mb-4">{t.friends.title}</h1>
      <form role="search" className="card flex flex-col gap-1.5 p-4">
        <label htmlFor="tim" className="font-medium">
          {t.friends.search}
        </label>
        <div className="flex items-start gap-2">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" size={19} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <input id="tim" name="tim" type="search" className="input !pl-11" defaultValue={term} maxLength={21} autoCapitalize="none" spellCheck={false} aria-describedby="tim-hint" />
          </div>
          <button type="submit" className="btn btn-main btn-auto shrink-0">
            {t.friends.searchButton}
          </button>
        </div>
        <p id="tim-hint" className={`text-sm ${found === null ? 'font-medium text-danger' : 'text-muted'}`}>
          {t.friends.searchShort}
        </p>
      </form>

      {found && (
        <Group
          title={t.friends.results}
          people={found}
          empty={t.friends.noResults}
          actions={(p) => ({ friend: unfriend, outgoing: cancel, incoming: answer, none: add })[relation(p.id)](p)}
        />
      )}
      <Group title={t.friends.incoming} people={pick(links.incoming)} actions={answer} highlight />
      <Group title={t.friends.outgoing} people={pick(links.outgoing)} actions={cancel} />
      <Group
        title={t.friends.list}
        people={pick(links.friends)}
        empty={t.friends.empty}
        actions={(p) => (
          <>
            <Link href={`/cong-dong/tin-nhan/${p.handle}`} className={small}>
              <MessageCircle aria-hidden="true" size={17} />
              {t.friends.message}
            </Link>
            <Link href={`/cong-dong/dau-tu?ban=${p.id}`} className={small}>
              <Swords aria-hidden="true" size={17} />
              {t.friends.challenge}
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
