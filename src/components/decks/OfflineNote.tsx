'use client'

import { Problem } from '@/components/plan/Problem'
import { useOnline } from '@/components/ui/useBrowser'

export function OfflineNote() {
  return <Problem online={useOnline()} message={null} />
}
