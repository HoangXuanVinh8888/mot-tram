import '@fontsource/noto-sans-sc/400.css'
import type { Metadata } from 'next'
import { AppShell } from '@/components/ui/AppShell'
import { Chup } from '@/components/vision/Chup'
import { visionText } from '@/i18n/vision'
import { requireUser } from '@/server/auth/session'
import { learningLanguages, objectLabels } from '@/server/vision/data'

export const metadata: Metadata = { title: visionText.title }

export default async function CapturePage() {
  const user = await requireUser()
  const [labels, languages] = await Promise.all([objectLabels(), learningLanguages(user)])
  return (
    <AppShell>
      <h1>{visionText.title}</h1>
      <p className="mb-6 text-muted">{visionText.lead}</p>
      <Chup labels={labels} languages={languages} />
    </AppShell>
  )
}
