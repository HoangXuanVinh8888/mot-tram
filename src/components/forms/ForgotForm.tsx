'use client'

import Link from '@/components/ui/Link'
import { useEffect, useRef } from 'react'
import { Field } from '@/components/ui/Field'
import { vi } from '@/i18n/vi'
import { requestPasswordReset } from '@/server/auth/actions'
import { FormAlerts, SubmitButton } from './parts'
import { useAccountForm } from './useAccountForm'

export function ForgotForm() {
  const { state, pending, online, formProps } = useAccountForm(requestPasswordReset)
  const done = state.status === 'success'
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (done) heading.current?.focus()
  }, [done])

  return (
    <div className="flex flex-col gap-4">
      {done ? (
        <>
          <h1 ref={heading} tabIndex={-1}>
            {vi.forgot.doneTitle}
          </h1>
          <p>{vi.forgot.done(state.values.email ?? '')}</p>
          <a href="/quen-mat-khau" className="link self-start">
            {vi.forgot.again}
          </a>
        </>
      ) : (
        <>
          <div>
            <h1>{vi.forgot.title}</h1>
            <p className="text-muted">{vi.forgot.lead}</p>
          </div>
          <form {...formProps}>
            <FormAlerts error={state.formError} online={online} />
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
            <SubmitButton label={vi.forgot.submit} pending={pending} online={online} />
          </form>
        </>
      )}
      <Link href="/dang-nhap" className="link self-start">
        {vi.forgot.back}
      </Link>
    </div>
  )
}
