'use client'

import Link from '@/components/ui/Link'
import { Field } from '@/components/ui/Field'
import { vi } from '@/i18n/vi'
import { signIn } from '@/server/auth/actions'
import { FormAlerts, SubmitButton } from './parts'
import { useAccountForm } from './useAccountForm'

export function SignInForm() {
  const { state, pending, online, formProps } = useAccountForm(signIn)
  const email = state.values.email

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1>{vi.signIn.title}</h1>
        <p className="text-muted">{vi.signIn.lead}</p>
      </div>
      <form {...formProps}>
        <FormAlerts error={state.formError} online={online} />
        <Field
          name="email"
          label={vi.fields.email}
          type="email"
          inputMode="email"
          autoComplete="username"
          required
          defaultValue={email}
          error={state.fieldErrors.email}
        />
        <Field
          name="password"
          label={vi.fields.password}
          type="password"
          autoComplete="current-password"
          required
          error={state.fieldErrors.password}
        />
        <SubmitButton label={vi.signIn.submit} pending={pending} online={online} />
      </form>
      <Link href="/quen-mat-khau" className="link self-start">
        {vi.signIn.forgot}
      </Link>
      <p className="flex flex-wrap items-center gap-x-2 border-t border-line pt-3 text-muted">
        {vi.signIn.noAccount}
        <Link href="/dang-ky" className="link">
          {vi.signIn.signUp}
        </Link>
      </p>
    </div>
  )
}
