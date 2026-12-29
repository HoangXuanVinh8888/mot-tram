import type { ReactNode } from 'react'
import { AppShell } from '@/components/ui/AppShell'
import { unreadCounts } from '@/server/community/counts'
import { SubNav } from './SubNav'

export async function CommunityShell({ children }: { children: ReactNode }) {
  const counts = await unreadCounts()
  return (
    <AppShell>
      <SubNav counts={counts} />
      {children}
    </AppShell>
  )
}
