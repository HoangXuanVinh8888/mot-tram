'use client'

import { ClipboardCheck } from 'lucide-react'
import Link from '@/components/ui/Link'
import { useState, type FormEvent } from 'react'
import type { LanguageCode } from '@/config/learning'
import { planText as t } from '@/i18n/plan'
import { choiceFor, levelFor, SELF_CHOICES, type SelfChoice } from '@/modules/plan/plan'
import { saveLevel, type PlanError } from '@/server/plan/actions'
import { Choices } from './Choices'
import { Problem } from './Problem'
import { useAction } from './useAction'

type Props = { language: LanguageCode; level: string; next: LanguageCode | null }

export function LevelForm({ language, level, next }: Props) {
  const [choice, setChoice] = useState<SelfChoice | null>(() => choiceFor(language, level))
  const { run, pending, error, online, ready } = useAction<PlanError>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (choice) run(() => saveLevel(language, choice, next))
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="card flex flex-col gap-3">
        <p className="chip self-start">{t.nowAt(level)}</p>
        <p className="text-muted">{t.testLead}</p>
        <Link href={`/kiem-tra/${language}${next ? `?tiep=${next}` : ''}`} className="btn">
          <ClipboardCheck aria-hidden="true" size={20} />
          {t.takeTest}
        </Link>
      </div>
      <form onSubmit={submit} className="card flex flex-col gap-4">
        <Choices
          legend={t.orPick}
          name="level"
          value={choice}
          options={SELF_CHOICES.map((value) => ({ value, label: `${t.choices[value]} (${levelFor(language, value)})` }))}
          onChange={setChoice}
        />
        <Problem online={online} message={error ? t.errors[error] : null} />
        <button type="submit" className="btn btn-main" disabled={!ready || !choice}>
          {pending ? t.saving : t.choose}
        </button>
      </form>
      <div className="flex flex-wrap gap-x-6">
        <Link href={next ? `/bat-dau/trinh-do?ngon-ngu=${next}` : '/'} className="link">
          {t.keep}
        </Link>
        <Link href="/bat-dau" className="link">
          {t.back}
        </Link>
      </div>
    </div>
  )
}
