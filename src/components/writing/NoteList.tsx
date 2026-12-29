import Link from 'next/link'
import type { Note } from '@/server/notes/data'

export function NoteList({ notes, path }: { notes: Note[]; path: string }) {
  return (
    <ul className="mt-2 border-t-[3px] border-ink">
      {notes.map((note) => (
        <li key={note.id} className="border-b-[3px] border-ink">
          <Link href={`${path}/${note.id}`} className="block min-h-11 px-2 py-3 hover:bg-white">
            <strong className="block [overflow-wrap:anywhere]">{note.title}</strong>
            <span className="line-clamp-1 text-muted" lang={note.language === 'en' ? 'en' : 'zh-Hans'}>
              {note.body}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
