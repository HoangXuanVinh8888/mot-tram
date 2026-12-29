import Link from '@/components/ui/Link'
import type { Person } from '@/server/community/common'
import { Avatar } from './Avatar'

export function PersonLine({ person, link = true, size = 40 }: { person: Pick<Person, 'handle' | 'name' | 'avatar'>; link?: boolean; size?: number }) {
  const body = (
    <>
      <Avatar avatar={person.avatar} size={size} />
      <span className="flex min-w-0 flex-col leading-snug [overflow-wrap:anywhere]">
        <span className="font-semibold group-hover:underline">{person.name}</span>
        <span className="text-sm text-muted">@{person.handle}</span>
      </span>
    </>
  )
  return link ? (
    <Link href={`/cong-dong/nguoi/${person.handle}`} className="group inline-flex min-h-11 min-w-0 items-center gap-3 rounded-xl">
      {body}
    </Link>
  ) : (
    <span className="inline-flex min-h-11 min-w-0 items-center gap-3">{body}</span>
  )
}
