import type { Metadata } from 'next'
import { BadLink, type LinkType } from '@/components/forms/BadLink'
import { ConfirmForm } from '@/components/forms/ConfirmForm'
import { Column } from '@/components/ui/PageShell'
import { vi } from '@/i18n/vi'

type Props = { searchParams: Promise<{ loai?: string | string[]; ma?: string | string[] }> }

const linkType = (value: unknown): LinkType | null => (value === 'email' || value === 'recovery' ? value : null)

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const type = linkType((await searchParams).loai)
  return { title: type ? vi.confirm[type].title : vi.confirm.badTitle, robots: { index: false } }
}

/** Loading this page changes nothing: mail scanners open links, only a person presses the button. */
export default async function ConfirmPage({ searchParams }: Props) {
  const { loai, ma } = await searchParams
  const type = linkType(loai)
  return (
    <Column>
      {type && typeof ma === 'string' && ma ? <ConfirmForm type={type} token={ma} /> : <BadLink type={type} />}
    </Column>
  )
}
