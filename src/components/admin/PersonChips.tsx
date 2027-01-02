import { adminText as t } from '@/i18n/admin'
import type { PersonRow } from '@/server/quan-tri/people'

/** What is unusual about an account. An ordinary confirmed learner has no chip. */
export function PersonChips({ person, className = '' }: { person: Pick<PersonRow, 'confirmed' | 'banned' | 'role'>; className?: string }) {
  if (person.confirmed && !person.banned && !person.role) return null
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {!person.confirmed && <li className="chip chip-gold">{t.people.chips.unconfirmed}</li>}
      {person.banned && <li className="chip chip-danger">{t.people.chips.banned}</li>}
      {person.role && <li className="chip chip-en">{t.people.chips[person.role]}</li>}
    </ul>
  )
}
