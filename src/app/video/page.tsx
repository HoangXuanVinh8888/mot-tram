import { ArrowRight, Link2, Lock, MonitorPlay, Play } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { MascotCard, Note, PageHead, segment } from '@/components/audio/kit'
import { AppShell } from '@/components/ui/AppShell'
import { Thumb } from '@/components/video/Thumb'
import { videoText as t } from '@/i18n/video'
import { requireUser } from '@/server/auth/session'
import { isLanguage } from '@/server/notes/languages'
import { listVideos } from '@/server/video/data'

export const metadata: Metadata = { title: t.title }

export default async function VideoListPage({ searchParams }: PageProps<'/video'>) {
  const user = await requireUser()
  const asked = (await searchParams).ngon
  const language = isLanguage(asked) ? asked : null
  const all = await listVideos(user)
  const videos = language ? all.filter((video) => video.language === language) : all
  const filters = [
    { href: '/video', label: t.all, on: !language, dot: '' },
    { href: '/video?ngon=en', label: t.languages.en, on: language === 'en', dot: 'bg-en' },
    { href: '/video?ngon=zh', label: t.languages.zh, on: language === 'zh', dot: 'bg-zh' },
  ]

  return (
    <AppShell wide>
      <PageHead icon={MonitorPlay} tone="en" title={t.title} lead={t.lead} />

      <section aria-labelledby="start-title" className="card mb-8 sm:p-6">
        <h2 id="start-title">{t.startTitle}</h2>
        <form action="/video/moi" className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <label htmlFor="dia-chi" className="sr-only">
              {t.addressLabel}
            </label>
            <div className="relative">
              <Link2 aria-hidden="true" size={20} className="pointer-events-none absolute top-4 left-4 text-muted" />
              <input
                id="dia-chi"
                name="dia-chi"
                type="text"
                inputMode="url"
                className="input pl-12"
                placeholder={t.addressHint}
                maxLength={500}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-main sm:w-auto sm:shrink-0">
            {t.continue}
            <ArrowRight aria-hidden="true" size={20} />
          </button>
        </form>
        <div className="mt-3">
          <Note icon={Lock}>{t.private}</Note>
        </div>
      </section>

      <section aria-labelledby="mine-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="mine-title">{t.mine}</h2>
          {all.length > 0 && (
            <nav aria-label={t.filter} className="flex w-full gap-1 rounded-btn bg-raised p-1 sm:w-auto">
              {filters.map((filter) => (
                <Link key={filter.href} href={filter.href} aria-current={filter.on ? 'page' : undefined} className={`${segment(filter.on)} sm:px-4`}>
                  {filter.dot && <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${filter.dot}`} />}
                  {filter.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        {videos.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <li key={video.id}>
                <Link href={`/video/${video.id}`} className="card card-link flex h-full flex-col gap-3 p-3">
                  <span className="relative block">
                    <Thumb videoId={video.videoId} language={video.language} />
                    <span aria-hidden="true" className="absolute right-2 bottom-2 grid size-10 place-items-center rounded-full bg-surface text-ink shadow-float">
                      <Play size={18} fill="currentColor" />
                    </span>
                    <span className="chip absolute top-2 left-2 bg-surface shadow-float">
                      <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${video.language === 'zh' ? 'bg-zh' : 'bg-en'}`} />
                      {t.languages[video.language]}
                    </span>
                  </span>
                  <strong className="line-clamp-2 px-1 pb-1 text-lg leading-snug [overflow-wrap:anywhere]">{video.title}</strong>
                </Link>
              </li>
            ))}
          </ul>
        ) : all.length ? (
          <MascotCard mood="sleepy" title={t.emptyFilter} />
        ) : (
          <MascotCard mood="hello" title={t.emptyTitle}>
            <p className="text-muted">{t.empty}</p>
          </MascotCard>
        )}
      </section>
    </AppShell>
  )
}
