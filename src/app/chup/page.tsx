import '@fontsource/noto-sans-sc/400.css'
import { Camera } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHead } from '@/components/audio/kit'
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
      <PageHead icon={Camera} tone="gold" title={visionText.title} lead={visionText.lead} />
      <Chup labels={labels} languages={languages} />
    </AppShell>
  )
}
