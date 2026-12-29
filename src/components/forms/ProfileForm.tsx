'use client'

import { Check } from 'lucide-react'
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
      <div className="flex flex-wrap items-center gap-x-4">
        <div className="max-sm:w-full sm:min-w-40">
          <SubmitButton label={vi.account.save} pending={pending} online={online} />
        </div>
        <p role="status" className={`flex min-h-6 items-center gap-1.5 font-medium text-ok ${saved ? 'animate-pop' : ''}`}>
          {saved && (
            <>
              <Check aria-hidden="true" size={18} strokeWidth={3} />
              {vi.account.saved}
            </>
          )}
        </p>
      </div>
    </form>
  )
}
