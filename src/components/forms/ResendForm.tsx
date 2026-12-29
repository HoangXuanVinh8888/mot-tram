'use client'

import { Alert } from '@/components/ui/Alert'
import { Field } from '@/components/ui/Field'
import { vi } from '@/i18n/vi'
import { resendConfirmation } from '@/server/auth/actions'
import { FormAlerts, SubmitButton } from './parts'
import { useAccountForm } from './useAccountForm'

/** With `email` it is a single button; without it, the person types the address. */
export function ResendForm({ email, label }: { email?: string; label?: string }) {
  const { state, pending, online, formProps } = useAccountForm(resendConfirmation)

  return (
    <form {...formProps}>
      <FormAlerts error={state.formError} online={online} />
      {state.status === 'success' && <Alert tone="info">{vi.resend.done(state.values.email ?? '')}</Alert>}
      {email === undefined ? (
        <Field
          name="email"
          label={vi.fields.email}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={state.values.email}
          error={state.fieldErrors.email}
        />
      ) : (
        <input type="hidden" name="email" value={email} />
      )}
      <SubmitButton label={label ?? vi.resend.submit} pending={pending} online={online} secondary />
    </form>
  )
}
