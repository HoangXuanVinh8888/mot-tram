'use client'

import Link from 'next/link'
import { Field } from '@/components/ui/Field'
import { vi } from '@/i18n/vi'
import { signIn } from '@/server/auth/actions'
import { FormAlerts, SubmitButton } from './parts'
import { ResendForm } from './ResendForm'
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
      {state.formError === 'email_not_confirmed' && email && <ResendForm key={email} email={email} />}
      <div className="flex flex-wrap justify-between gap-x-4">
        <Link href="/quen-mat-khau" className="link">
          {vi.signIn.forgot}
        </Link>
        <Link href="/dang-ky" className="link">
          {vi.signIn.signUp}
        </Link>
      </div>
    </div>
  )
}
