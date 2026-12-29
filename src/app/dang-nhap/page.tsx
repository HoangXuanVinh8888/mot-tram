import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SignInForm } from '@/components/forms/SignInForm'
import { MapLayout } from '@/components/ui/MapLayout'
import { vi } from '@/i18n/vi'
import { getUser } from '@/server/auth/session'

export const metadata: Metadata = { title: vi.signIn.title }

export default async function SignInPage() {
  if (await getUser()) redirect('/tai-khoan')
  return (
    <MapLayout>
      <SignInForm />
    </MapLayout>
  )
}
