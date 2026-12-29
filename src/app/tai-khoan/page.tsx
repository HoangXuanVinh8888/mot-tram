import type { Metadata } from 'next'
import { ProfileForm } from '@/components/forms/ProfileForm'
import { SignOutForm } from '@/components/forms/SignOutForm'
import { Column } from '@/components/ui/PageShell'
import { vi } from '@/i18n/vi'
import { requireUser } from '@/server/auth/session'

export const metadata: Metadata = { title: vi.account.title }

export default async function AccountPage() {
  const user = await requireUser()
  return (
    <Column>
      <h1 className="mb-6">{vi.account.title}</h1>
      <dl className="mb-6">
        <dt className="font-semibold">{vi.fields.email}</dt>
        <dd className="text-lg [overflow-wrap:anywhere]">{user.email}</dd>
        <dd className="text-sm text-muted">{vi.account.emailNote}</dd>
      </dl>
      <ProfileForm displayName={user.displayName} />
      <hr className="my-6 border-t-[3px] border-ink" />
      <SignOutForm />
    </Column>
  )
}
