import { Alert } from '@/components/ui/Alert'
import { communityText as t, type CommunityError } from '@/i18n/community'

export function Problem({ error, online = true }: { error: CommunityError | null; online?: boolean }) {
  return (
    <>
      {!online && <Alert tone="offline">{t.offline}</Alert>}
      {error && <Alert tone="error">{t.errors[error]}</Alert>}
    </>
  )
}
