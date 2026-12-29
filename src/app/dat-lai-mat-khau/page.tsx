import type { Metadata } from 'next'
import { LinkExpired } from '@/components/forms/LinkExpired'
import { NewPasswordForm } from '@/components/forms/NewPasswordForm'
import { Column } from '@/components/ui/PageShell'
import { vi } from '@/i18n/vi'
import { canSetNewPassword, getUser } from '@/server/auth/session'

export const metadata: Metadata = { title: vi.reset.title }

export default async function NewPasswordPage() {
  const user = (await canSetNewPassword()) ? await getUser() : null
  return <Column>{user ? <NewPasswordForm email={user.email} /> : <LinkExpired />}</Column>
}
