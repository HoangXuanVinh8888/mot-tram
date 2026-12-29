'use client'

import { Alert } from '@/components/ui/Alert'
import { vi } from '@/i18n/vi'
import type { FormErrorCode } from '@/modules/account/form-state'

export function FormAlerts({ error, online }: { error: FormErrorCode | null; online: boolean }) {
  return (
    <>
      {!online && (
        <Alert tone="offline">
          <strong className="block">{vi.offline.title}</strong>
          {vi.offline.body}
        </Alert>
      )}
      {error && <Alert tone="error">{vi.formErrors[error]}</Alert>}
    </>
  )
}

type SubmitProps = { label: string; pending: boolean; online: boolean; secondary?: boolean }

export function SubmitButton({ label, pending, online, secondary }: SubmitProps) {
  return (
    <button type="submit" className={secondary ? 'btn' : 'btn btn-main mt-2'} disabled={pending || !online}>
      {pending ? vi.pending : label}
    </button>
  )
}
