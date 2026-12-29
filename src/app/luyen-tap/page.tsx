import { ArrowRight, AudioLines, Camera, Dumbbell, Gamepad2, Grid2x2, Headphones, Mic, MonitorPlay, PenLine, ScrollText, StickyNote, type LucideIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { IconTile, PageHead, type Tone } from '@/components/audio/kit'
import { Mascot } from '@/components/brand/Mascot'
import { AppShell } from '@/components/ui/AppShell'
import { practiceText as t } from '@/i18n/nav'
import { requireUser } from '@/server/auth/session'

export const metadata: Metadata = { title: t.title }

const ICONS: Record<string, LucideIcon> = {
  '/nghe-chep': Headphones,
  '/video': MonitorPlay,
  '/nghe-thu-dong': AudioLines,
  '/noi': Mic,
  '/noi/kich-ban': ScrollText,
  '/viet': PenLine,
  '/viet-chu-han': Grid2x2,
  '/ghi-chu': StickyNote,
  '/choi': Gamepad2,
  '/chup': Camera,
}
const TONES: Record<string, Tone> = { listen: 'en', speak: 'brand', write: 'zh', play: 'gold' }
const CHIPS: Record<Tone, string> = { en: 'chip-en', brand: 'chip-brand', zh: 'chip-zh', gold: 'chip-gold' }
const MARKS: Record<Tone, string> = { en: 'bg-en', brand: 'bg-brand', zh: 'bg-zh', gold: 'bg-gold' }

export default async function PracticePage() {
  await requireUser()
  return (
    <AppShell wide>
      <PageHead icon={Dumbbell} title={t.title} lead={t.lead} />

      <section aria-labelledby="first-title" className="card mb-8 flex flex-col items-center gap-4 border-brand/40 bg-linear-to-br from-brand-soft to-gold-soft sm:flex-row sm:gap-6 sm:p-6">
        <Mascot mood="hello" size={96} className="shrink-0" />
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <h2 id="first-title">{t.first.title}</h2>
          <p className="mt-1">{t.first.body}</p>
        </div>
        <Link href={t.first.href} className="btn btn-main sm:w-auto sm:shrink-0">
          {t.first.action}
          <ArrowRight aria-hidden="true" size={20} />
        </Link>
      </section>

      <div className="flex flex-col gap-8">
        {t.groups.map((group) => (
          <section key={group.id} aria-labelledby={`group-${group.id}`}>
            <h2 id={`group-${group.id}`} className="mb-3 flex items-center gap-2.5">
              <span aria-hidden="true" className={`h-5 w-1.5 rounded-full ${MARKS[TONES[group.id]!]}`} />
              {group.title}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="card card-link flex h-full flex-col gap-3">
                    <span className="flex items-center gap-3">
                      <IconTile icon={ICONS[item.href]!} tone={TONES[group.id]} solid />
                      <strong className="text-lg leading-tight">{item.title}</strong>
                    </span>
                    <span className="text-muted">{item.body}</span>
                    {item.tag && <span className={`chip mt-auto self-start ${CHIPS[TONES[group.id]!]}`}>{item.tag}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-8 text-muted">
        {t.more}{' '}
        <Link href="/luyen-de" className="link">
          {t.exams}
        </Link>{' '}
        {t.or}{' '}
        <Link href="/so-loi" className="link">
          {t.mistakes}
        </Link>
        .
      </p>
    </AppShell>
  )
}
