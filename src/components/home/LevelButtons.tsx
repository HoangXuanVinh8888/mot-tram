'use client'

import { useFormStatus } from 'react-dom'
import { useOnline } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { homeText as t } from '@/i18n/home'
import { respondToLevel } from '@/server/sessions/level-actions'

function Choices({ level }: { level: string }) {
  const { pending } = useFormStatus()
  const online = useOnline()
  return (
    <div className="flex flex-wrap gap-2">
      <button type="submit" name="answer" value="accept" className="btn btn-sm btn-auto grow" disabled={pending || !online}>
        {t.accept(level)}
      </button>
      <button type="submit" name="answer" value="decline" className="btn btn-sm btn-ghost btn-auto grow" disabled={pending || !online}>
        {t.decline}
      </button>
    </div>
  )
}

export function LevelButtons({ language, level }: { language: LanguageCode; level: string }) {
  return (
    <form action={respondToLevel}>
      <input type="hidden" name="language" value={language} />
      <Choices level={level} />
    </form>
  )
}
