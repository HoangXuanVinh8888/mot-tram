import type { Metadata } from 'next'
import { ForgotForm } from '@/components/forms/ForgotForm'
import { Column } from '@/components/ui/PageShell'
import { vi } from '@/i18n/vi'

export const metadata: Metadata = { title: vi.forgot.title }

export default function ForgotPage() {
  return (
    <Column>
      <ForgotForm />
    </Column>
  )
}
