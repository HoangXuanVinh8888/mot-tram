import Link from 'next/link'
import type { Person } from '@/server/community/common'

export function PersonLine({ person, link = true }: { person: Person; link?: boolean }) {
  const body = (
    <>
      <span aria-hidden="true" className="text-2xl">
        {person.avatar}
      </span>
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="font-bold">{person.name}</span> <span className="text-sm text-muted">@{person.handle}</span>
      </span>
    </>
  )
  return link ? (
    <Link href={`/cong-dong/nguoi/${person.handle}`} className="inline-flex min-h-11 min-w-0 items-center gap-2 hover:underline">
      {body}
    </Link>
  ) : (
    <span className="inline-flex min-h-11 min-w-0 items-center gap-2">{body}</span>
  )
}
