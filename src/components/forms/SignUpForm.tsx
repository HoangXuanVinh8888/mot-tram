'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { Field } from '@/components/ui/Field'
import { vi } from '@/i18n/vi'
import { signUp } from '@/server/auth/actions'
import { FormAlerts, SubmitButton } from './parts'
import { ResendForm } from './ResendForm'
import { useAccountForm } from './useAccountForm'

export function SignUpForm() {
  const { state, pending, online, formProps } = useAccountForm(signUp)
  const done = state.status === 'success'
  const heading = useRef<HTMLHeadingElement>(null)

  // The form disappears on success, so focus moves to what replaced it.
  useEffect(() => {
    if (done) heading.current?.focus()
  }, [done])

  if (done) {
    const email = state.values.email ?? ''
    return (
      <div className="flex flex-col gap-4">
        <h1 ref={heading} tabIndex={-1}>
          {vi.signUp.checkTitle}
        </h1>
        <p>{vi.signUp.checkBody(email)}</p>
        <ResendForm email={email} />
        <div className="flex flex-wrap justify-between gap-x-4">
          {/* A full load, so the form starts empty again. */}
          <a href="/dang-ky" className="link">
            {vi.signUp.restart}
          </a>
          <Link href="/dang-nhap" className="link">
            {vi.signUp.goSignIn}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1>{vi.signUp.title}</h1>
        <p className="text-muted">{vi.signUp.lead}</p>
      </div>
      <form {...formProps}>
        <FormAlerts error={state.formError} online={online} />
        <Field
          name="displayName"
          label={vi.fields.displayName}
          autoComplete="nickname"
          required
          defaultValue={state.values.displayName}
          error={state.fieldErrors.displayName}
        />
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
        <Field
          name="password"
          label={vi.fields.password}
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint={vi.passwordHint}
          error={state.fieldErrors.password}
        />
        <SubmitButton label={vi.signUp.submit} pending={pending} online={online} />
      </form>
      <Link href="/dang-nhap" className="link self-start">
        {vi.signUp.haveAccount}
      </Link>
    </div>
  )
}
