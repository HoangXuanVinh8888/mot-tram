'use client'

import { Coffee, Play, Timer } from 'lucide-react'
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
    { value: 'exam', label: t.examMode, hint: t.examModeHint(minutes, EXAM.maxPlays), Icon: Timer },
    { value: 'practice', label: t.practiceMode, hint: t.practiceModeHint, Icon: Coffee },
  ] as const

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="flex flex-col gap-4"
    >
      <fieldset>
        <legend className="mb-3 text-xl font-semibold">{t.chooseMode}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {options.map(({ value, label, hint, Icon }) => (
            <label
              key={value}
              className="relative flex cursor-pointer items-start gap-3 rounded-card border-2 border-line bg-surface p-4 transition-colors hover:border-line-strong has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-[3px] has-focus-visible:outline-offset-2 has-focus-visible:outline-en"
            >
              <input
                type="radio"
                name="mode"
                className="absolute inset-0 cursor-pointer opacity-0"
                checked={mode === value}
                onChange={() => setMode(value)}
              />
              <span
                aria-hidden="true"
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${mode === value ? 'bg-brand text-on-brand' : 'bg-raised text-muted'}`}
              >
                <Icon size={22} />
              </span>
              <span className="min-w-0">
                <strong className="block text-lg">{label}</strong>
                <span className="text-muted">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <Alert tone="error">{t.errors[error]}</Alert>}
      {!online && <Alert tone="offline">{t.errors.failed}</Alert>}
      <button type="submit" className="btn btn-main" disabled={!hydrated || busy || !online}>
        <Play aria-hidden="true" size={20} fill="currentColor" />
        {t.start}
      </button>
    </form>
  )
}
