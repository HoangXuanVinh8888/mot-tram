import { ArrowUpRight, Check, CodeXml, type LucideIcon, Scale, Share2, Type } from 'lucide-react'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Column } from '@/components/ui/PageShell'
import { APP_LICENSE, APP_NAME, SOURCE_URL } from '@/config/app'
import { vi } from '@/i18n/vi'

export const metadata: Metadata = { title: vi.license.title }

function Section({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-line pt-5">
      <h2 className="flex items-center gap-2.5 text-lg">
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-raised text-muted">
          <Icon size={18} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <Check aria-hidden="true" size={18} strokeWidth={2.5} className="mt-[3px] shrink-0 text-ok" />
          {item}
        </li>
      ))}
    </ul>
  )
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} rel="noreferrer" className="link self-start">
      {children}
      <ArrowUpRight aria-hidden="true" size={17} />
    </a>
  )
}

export default function LicensePage() {
  const copy = vi.license
  return (
    <Column>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="chip chip-en self-start">{APP_LICENSE}</span>
          <h1>{copy.title}</h1>
          <p className="text-muted">{copy.intro(APP_NAME, APP_LICENSE)}</p>
        </div>
        <Section icon={Scale} title={copy.rightsTitle}>
          <List items={copy.rights} />
        </Section>
        <Section icon={Share2} title={copy.dutiesTitle}>
          <List items={copy.duties} />
          <p className="text-sm text-muted">{copy.warranty}</p>
          <Out href="https://www.gnu.org/licenses/agpl-3.0.html">{copy.fullText}</Out>
        </Section>
        <Section icon={CodeXml} title={copy.sourceTitle}>
          {SOURCE_URL ? <Out href={SOURCE_URL}>{copy.sourceLink}</Out> : <p>{copy.sourceMissing}</p>}
        </Section>
        <Section icon={Type} title={copy.fontsTitle}>
          <List items={copy.fonts} />
        </Section>
      </div>
    </Column>
  )
}
