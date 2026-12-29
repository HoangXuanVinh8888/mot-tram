'use client'

import { useState } from 'react'
import { Field } from '@/components/ui/Field'
import { vi } from '@/i18n/vi'
import type { FormState } from '@/modules/account/form-state'
import { updateProfile } from '@/server/auth/actions'
import { FormAlerts, SubmitButton } from './parts'
import { useAccountForm } from './useAccountForm'

export function ProfileForm({ displayName }: { displayName: string }) {
  const { state, pending, online, formProps } = useAccountForm(updateProfile)
  /** The result the person has since typed over; its "saved" note no longer applies. */
  const [edited, setEdited] = useState<FormState | null>(null)
  const saved = state.status === 'success' && edited !== state && !pending

  return (
    <form {...formProps}>
      <FormAlerts error={state.formError} online={online} />
      <Field
        name="displayName"
        label={vi.fields.displayName}
        autoComplete="nickname"
        required
        defaultValue={state.values.displayName ?? displayName}
        error={state.fieldErrors.displayName}
        onChange={() => setEdited(state)}
      />
      <SubmitButton label={vi.account.save} pending={pending} online={online} />
      <p role="status" className="min-h-6 font-medium text-ok">
        {saved ? vi.account.saved : ''}
      </p>
    </form>
  )
}
