import Link from '@/components/ui/Link'
import { vi } from '@/i18n/vi'

export function LinkExpired() {
  return (
    <div className="flex flex-col gap-4">
      <h1>{vi.reset.expiredTitle}</h1>
      <p role="alert">{vi.reset.expiredBody}</p>
      <Link href="/quen-mat-khau" className="btn btn-main">
        {vi.reset.newLink}
      </Link>
    </div>
  )
}
