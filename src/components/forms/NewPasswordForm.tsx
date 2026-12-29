'use client'

import { Field } from '@/components/ui/Field'
import { vi } from '@/i18n/vi'
import { updatePassword } from '@/server/auth/actions'
import { LinkExpired } from './LinkExpired'
import { FormAlerts, SubmitButton } from './parts'
import { useAccountForm } from './useAccountForm'

export function NewPasswordForm({ email }: { email: string }) {
  const { state, pending, online, formProps } = useAccountForm(updatePassword)
  if (state.formError === 'link_invalid' || state.formError === 'session_expired') return <LinkExpired />

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1>{vi.reset.title}</h1>
        <p className="text-muted [overflow-wrap:anywhere]">{vi.reset.lead(email)}</p>
      </div>
      <form {...formProps}>
        <FormAlerts error={state.formError} online={online} />
        <Field
          name="password"
          label={vi.fields.newPassword}
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint={vi.passwordHint}
          error={state.fieldErrors.password}
        />
        <Field
          name="confirmation"
          label={vi.fields.confirmation}
          type="password"
          autoComplete="new-password"
          required
          error={state.fieldErrors.confirmation}
        />
        <SubmitButton label={vi.reset.submit} pending={pending} online={online} />
      </form>
    </div>
  )
}
