import { MonitorPlay } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageHead } from '@/components/audio/kit'
import { AppShell } from '@/components/ui/AppShell'
import { VideoLesson } from '@/components/video/VideoLesson'
import { videoText as t } from '@/i18n/video'
import { requireUser } from '@/server/auth/session'
import { getVideo } from '@/server/video/data'

export const metadata: Metadata = { title: t.title }

export default async function VideoLessonPage({ params }: PageProps<'/video/[id]'>) {
  const user = await requireUser()
  const lesson = await getVideo(user, (await params).id)
  if (!lesson) notFound()
  return (
    <AppShell width="full">
      <PageHead icon={MonitorPlay} tone={lesson.language} title={lesson.title} lead={t.private} back={{ href: '/video', label: t.back }} />
      <VideoLesson key={lesson.id} lesson={lesson} />
    </AppShell>
  )
}
