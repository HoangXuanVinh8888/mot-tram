import type { ReactNode } from 'react'
import { AppShell } from '@/components/ui/AppShell'
import { unreadCounts } from '@/server/community/counts'
import { SubNav } from './SubNav'

/** `bare` leaves out the row of sections, for the chat, which needs the whole height. */
export async function CommunityShell({ children, bare = false }: { children: ReactNode; bare?: boolean }) {
  const counts = bare ? null : await unreadCounts()
  return (
    <AppShell>
      {counts && <SubNav counts={counts} />}
      {children}
    </AppShell>
  )
}
