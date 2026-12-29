'use client'

import { Field } from '@/components/ui/Field'
import { vi } from '@/i18n/vi'
import { confirmLink } from '@/server/auth/actions'
import { BadLink, type LinkType } from './BadLink'
import { FormAlerts, SubmitButton } from './parts'
import { useAccountForm } from './useAccountForm'

/** The link is only used when the person presses the button. */
export function ConfirmForm({ type, token }: { type: LinkType; token: string }) {
  const { state, pending, online, formProps } = useAccountForm(confirmLink)
  if (state.formError === 'link_invalid') return <BadLink type={type} />
  const copy = vi.confirm[type]

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1>{copy.title}</h1>
        <p className="text-muted">{copy.lead}</p>
      </div>
      <form {...formProps}>
        <FormAlerts error={state.formError} online={online} />
        <input type="hidden" name="loai" value={type} />
        <input type="hidden" name="ma" value={token} />
        {type === 'email' && (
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
        )}
        <SubmitButton label={copy.submit} pending={pending} online={online} />
      </form>
    </div>
  )
}
