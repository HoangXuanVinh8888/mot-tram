import { ChevronRight } from 'lucide-react'
import Link from '@/components/ui/Link'
import type { Note } from '@/server/notes/data'

export function NoteList({ notes, path }: { notes: Note[]; path: string }) {
  return (
    <ul className="mt-3 flex flex-col gap-2">
      {notes.map((note) => (
        <li key={note.id}>
          <Link href={`${path}/${note.id}`} className="card card-link flex items-center gap-2 p-4">
            <span className="min-w-0 flex-1">
              <strong className="block text-lg leading-tight [overflow-wrap:anywhere]">{note.title}</strong>
              <span className="mt-1 line-clamp-1 text-muted" lang={note.language === 'en' ? 'en' : 'zh-Hans'}>
                {note.body}
              </span>
            </span>
            <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
