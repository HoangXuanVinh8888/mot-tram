import type { Metadata } from 'next'
import { LinkExpired } from '@/components/forms/LinkExpired'
import { NewPasswordForm } from '@/components/forms/NewPasswordForm'
import { Column } from '@/components/ui/PageShell'
import { vi } from '@/i18n/vi'
import { canSetNewPassword } from '@/server/auth/session'

export const metadata: Metadata = { title: vi.reset.title }

export default async function NewPasswordPage() {
  const allowed = await canSetNewPassword()
  return <Column>{allowed ? <NewPasswordForm /> : <LinkExpired />}</Column>
}
