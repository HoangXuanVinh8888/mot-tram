import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SignUpForm } from '@/components/forms/SignUpForm'
import { AuthLayout } from '@/components/ui/AuthLayout'
import { vi } from '@/i18n/vi'
import { getUser } from '@/server/auth/session'

export const metadata: Metadata = { title: vi.signUp.title }

export default async function SignUpPage() {
  if (await getUser()) redirect('/')
  return (
    <AuthLayout say={vi.signUp.say}>
      <SignUpForm />
    </AuthLayout>
  )
}
