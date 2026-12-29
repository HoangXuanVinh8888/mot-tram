import type { Metadata } from 'next'
import Link from 'next/link'
import { ProfileForm } from '@/components/forms/ProfileForm'
import { SignOutForm } from '@/components/forms/SignOutForm'
import { AppShell } from '@/components/ui/AppShell'
import { APP_LICENSE, SOURCE_URL } from '@/config/app'
import { vi } from '@/i18n/vi'
import { requireUser } from '@/server/auth/session'

export const metadata: Metadata = { title: vi.account.title }

export default async function AccountPage() {
  const user = await requireUser()
  return (
    <AppShell>
      <h1 className="mb-6">{vi.account.title}</h1>
      <div className="mb-6 flex flex-col gap-2">
        <Link href="/tien-do" className="btn btn-main">
          {vi.account.progress}
        </Link>
        <Link href="/bat-dau" className="btn">
          {vi.account.plan}
        </Link>
      </div>
      <dl className="mb-6">
        <dt className="font-semibold">{vi.fields.email}</dt>
        <dd className="text-lg [overflow-wrap:anywhere]">{user.email}</dd>
        <dd className="text-sm text-muted">{vi.account.emailNote}</dd>
      </dl>
      <ProfileForm displayName={user.displayName} />
      <hr className="my-6" />
      <SignOutForm />
      <p className="mt-8 flex flex-wrap items-center gap-x-4 text-sm text-muted">
        {vi.account.sourceNote(APP_LICENSE)}
        {SOURCE_URL && (
          <a href={SOURCE_URL} rel="noreferrer" className="link">
            {vi.shell.source}
          </a>
        )}
        <Link href="/giay-phep" className="link">
          {vi.account.licenses}
        </Link>
      </p>
    </AppShell>
  )
}
