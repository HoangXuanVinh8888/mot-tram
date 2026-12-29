'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { EXAM } from '@/config/exams'
import { examText as t } from '@/i18n/exams'
import type { Mode } from '@/modules/exams/session'
import { startExam } from '@/server/exams/actions'

export function ExamStart({ slug, minutes }: { slug: string; minutes: number }) {
  const router = useRouter()
  const hydrated = useHydrated()
  const online = useOnline()
  const [mode, setMode] = useState<Mode>('exam')
  const [error, setError] = useState<keyof typeof t.errors | null>(null)
  const [busy, start] = useTransition()

  function submit() {
    setError(null)
    start(async () => {
      const reply = await startExam(slug, mode).catch(() => null)
      if (!reply?.ok) return setError(reply?.error ?? 'failed')
      router.refresh()
    })
  }

  const options = [
    { value: 'exam', label: t.examMode, hint: t.examModeHint(minutes, EXAM.maxPlays) },
    { value: 'practice', label: t.practiceMode, hint: t.practiceModeHint },
  ] as const

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="flex flex-col gap-4"
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">{t.chooseMode}</legend>
        {options.map((option) => (
          <label key={option.value} className="flex min-h-11 cursor-pointer items-start gap-3 rounded border-[3px] border-ink bg-white p-3">
            <input
              type="radio"
              name="mode"
              className="mt-1 h-5 w-5 accent-black"
              checked={mode === option.value}
              onChange={() => setMode(option.value)}
            />
            <span>
              <strong className="block">{option.label}</strong>
              <span className="text-muted">{option.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {error && <Alert tone="error">{t.errors[error]}</Alert>}
      {!online && <Alert tone="offline">{t.errors.failed}</Alert>}
      <button type="submit" className="btn btn-main" disabled={!hydrated || busy || !online}>
        {t.start}
      </button>
    </form>
  )
}
