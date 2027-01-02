'use client'

import { Megaphone, X } from 'lucide-react'
import { useAction } from '@/components/plan/useAction'
import { adminText as t } from '@/i18n/admin'
import { closeAnnouncement } from '@/server/quan-tri/announcement-actions'

type Item = { id: string; title: string; body: string }

/** The body is plain text from an admin: line breaks are kept, nothing in it is ever read as HTML. */
export function AnnouncementCard({ item, preview = false }: { item: Item; preview?: boolean }) {
  const { run, pending, error, ready } = useAction<string>()
  return (
    <article className="card flex items-start gap-3 !p-4">
      <Megaphone aria-hidden="true" size={22} className="mt-0.5 shrink-0 text-en" />
      <div className="min-w-0 grow [overflow-wrap:anywhere]">
        <h2 className="text-[1.0625rem]">{item.title}</h2>
        <p className="whitespace-pre-wrap text-muted">{item.body}</p>
        {error && (
          <p role="alert" className="mt-1 font-medium text-danger">
            {t.announce.closeFailed}
          </p>
        )}
      </div>
      <button
        type="button"
        className="-mt-1.5 -mr-1.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        aria-label={t.announce.closeOf(item.title)}
        title={t.announce.close}
        disabled={preview || !ready}
        aria-busy={pending}
        onClick={() => run(() => closeAnnouncement(item.id))}
      >
        <X aria-hidden="true" size={20} />
      </button>
    </article>
  )
}

export function Announcements({ items }: { items: Item[] }) {
  return (
    <section aria-label={t.announce.region} className="flex flex-col gap-3">
      {items.map((item) => (
        <AnnouncementCard key={item.id} item={item} />
      ))}
    </section>
  )
}
