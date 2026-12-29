import { Alert } from '@/components/ui/Alert'
import { vi } from '@/i18n/vi'

/** The offline banner and the last failure of a form. */
export function Problem({ online, message }: { online: boolean; message: string | null }) {
  return (
    <>
      {!online && (
        <Alert tone="offline">
          <strong className="block">{vi.offline.title}</strong>
          {vi.offline.body}
        </Alert>
      )}
      {message && <Alert tone="error">{message}</Alert>}
    </>
  )
}
