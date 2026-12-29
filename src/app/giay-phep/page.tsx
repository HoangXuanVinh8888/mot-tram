import type { Metadata } from 'next'
import { Column } from '@/components/ui/PageShell'
import { APP_LICENSE, APP_NAME, SOURCE_URL } from '@/config/app'
import { vi } from '@/i18n/vi'

export const metadata: Metadata = { title: vi.license.title }

function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-6">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

export default function LicensePage() {
  const copy = vi.license
  return (
    <Column>
      <div className="flex flex-col gap-3">
        <h1>{copy.title}</h1>
        <p>{copy.intro(APP_NAME, APP_LICENSE)}</p>
        <h2 className="mt-4">{copy.rightsTitle}</h2>
        <List items={copy.rights} />
        <h2 className="mt-4">{copy.dutiesTitle}</h2>
        <List items={copy.duties} />
        <p>{copy.warranty}</p>
        <a href="https://www.gnu.org/licenses/agpl-3.0.html" rel="noreferrer" className="link self-start">
          {copy.fullText}
        </a>
        <h2 className="mt-4">{copy.sourceTitle}</h2>
        {SOURCE_URL ? (
          <a href={SOURCE_URL} rel="noreferrer" className="link self-start">
            {copy.sourceLink}
          </a>
        ) : (
          <p>{copy.sourceMissing}</p>
        )}
        <h2 className="mt-4">{copy.fontsTitle}</h2>
        <List items={copy.fonts} />
      </div>
    </Column>
  )
}
