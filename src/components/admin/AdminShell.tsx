import type { ReactNode } from 'react'
import { OfflineNote } from '@/components/decks/OfflineNote'
import { AppShell } from '@/components/ui/AppShell'
import type { Width } from '@/components/ui/AppFrame'
import type { Role } from '@/server/quan-tri/role'
import { AdminNav } from './AdminNav'

/**
 * The frame of every page under /quan-tri. The page itself has already called requireAdmin() or
 * requireStaff(); `role` is what that returned, so a moderator only sees the one tab they can open.
 */
export function AdminShell({ role, children, width = 'wide' }: { role: Role; children: ReactNode; width?: Width }) {
  return (
    <AppShell width={width}>
      <AdminNav role={role} />
      {/* Said once here; buttons are simply disabled while offline. */}
      <OfflineNote />
      {children}
    </AppShell>
  )
}

/** Placeholder for the slow part of a page, shown after the role check has passed. */
export function Waiting({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton h-20 !rounded-card" />
      ))}
    </div>
  )
}
