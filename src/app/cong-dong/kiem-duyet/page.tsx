import { redirect } from 'next/navigation'
import { requireStaff } from '@/server/quan-tri/role'

// The page moved into the admin area. No loading.tsx here on purpose: it would send 200 before "not found" is known.
export default async function OldModerationPage() {
  await requireStaff()
  redirect('/quan-tri/kiem-duyet')
}
