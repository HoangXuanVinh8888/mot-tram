'use client'

import Link from '@/components/ui/Link'
import { vi } from '@/i18n/vi'
import { ResendForm } from './ResendForm'

export type LinkType = 'email' | 'recovery'

/** What happened to an emailed link and how to get a new one. An unknown type offers both. */
export function BadLink({ type }: { type: LinkType | null }) {
  return (
    <div className="flex flex-col gap-4">
      <h1>{vi.confirm.badTitle}</h1>
      <p role="alert">{vi.confirm.badBody}</p>
      {type !== 'email' && (
        <>
          <p>{vi.confirm.recovery.badHelp}</p>
          <Link href="/quen-mat-khau" className="btn btn-main">
            {vi.confirm.newRecoveryLink}
          </Link>
        </>
      )}
      {type !== 'recovery' && (
        <>
          <p>{vi.confirm.email.badHelp}</p>
          <ResendForm label={vi.confirm.newLink} />
        </>
      )}
      <Link href="/dang-nhap" className="link self-start">
        {vi.confirm.goSignIn}
      </Link>
    </div>
  )
}
