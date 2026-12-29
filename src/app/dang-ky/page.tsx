import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SignUpForm } from '@/components/forms/SignUpForm'
import { MapLayout } from '@/components/ui/MapLayout'
import { vi } from '@/i18n/vi'
import { getUser } from '@/server/auth/session'

export const metadata: Metadata = { title: vi.signUp.title }

export default async function SignUpPage() {
  if (await getUser()) redirect('/tai-khoan')
  return (
    <MapLayout>
      <SignUpForm />
    </MapLayout>
  )
}
