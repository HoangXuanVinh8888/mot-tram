'use client'

import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { LANGUAGES, SESSION_MINUTES, type LanguageCode } from '@/config/learning'
import { planText as t } from '@/i18n/plan'
import { HABIT_MAX, type Plan } from '@/modules/plan/plan'
import { savePlan, type PlanError } from '@/server/plan/actions'
import { Choices } from './Choices'
import { LanguageMark } from './LanguageMark'
import { Problem } from './Problem'
import { useAction } from './useAction'

const SHARES = [50, 60, 70, 80, 90]
const DAYS = [1, 2, 3, 4, 5, 6, 7]

const languageLabel = (code: LanguageCode) => (
  <span className="flex items-center gap-2">
    <LanguageMark language={code} />
    {t.languages[code]}
  </span>
)

/** Someone new answers one short screen at a time; someone editing sees everything at once. */
export function PlanForm({ initial, exists }: { initial: Plan; exists: boolean }) {
  const [plan, setPlan] = useState(initial)
  const [step, setStep] = useState(0)
  const { run, pending, error, online, ready } = useAction<PlanError>()
  const set = (part: Partial<Plan>) => setPlan((old) => ({ ...old, ...part }))
  const shares = SHARES.includes(plan.primaryShare) ? SHARES : [...SHARES, plan.primaryShare].sort((a, b) => a - b)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [step])

  const sections: ReactNode[] = [
    <div key="languages" className="flex flex-col gap-6">
      <Choices
        legend={t.primary}
        name="primary"
        value={plan.primary}
        options={LANGUAGES.map((code) => ({ value: code, label: languageLabel(code) }))}
        onChange={(primary) => set({ primary, secondary: plan.secondary === primary ? plan.primary : plan.secondary })}
        row
      />
      <Choices<LanguageCode | 'none'>
        legend={t.secondary}
        name="secondary"
        value={plan.secondary ?? 'none'}
        options={[
          { value: 'none', label: t.none },
          ...LANGUAGES.filter((code) => code !== plan.primary).map((code) => ({ value: code, label: languageLabel(code) })),
        ]}
        onChange={(value) => set({ secondary: value === 'none' ? null : value })}
        row
      />
      {plan.secondary && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="share" className="font-semibold">
            {t.share}
          </label>
          <select id="share" className="input" value={plan.primaryShare} onChange={(e) => set({ primaryShare: Number(e.target.value) })}>
            {shares.map((share) => (
              <option key={share} value={share}>
                {t.shareOption(t.languages[plan.primary], share, t.languages[plan.secondary!])}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>,
    <div key="rhythm" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Choices
          legend={t.days}
          name="days"
          value={plan.daysPerWeek}
          options={DAYS.map((n) => ({ value: n, label: t.daysOption(n) }))}
          onChange={(daysPerWeek) => set({ daysPerWeek })}
          row
        />
        <p className="text-sm text-muted">{t.daysNote}</p>
      </div>
      <Choices
        legend={t.minutes}
        name="minutes"
        value={plan.minutes}
        options={SESSION_MINUTES.map((n) => ({ value: n, label: t.minutesOption(n) }))}
        onChange={(minutes) => set({ minutes })}
        row
      />
    </div>,
    <div key="habit" className="flex flex-col gap-2">
      <label htmlFor="habit" className="text-lg font-semibold">
        {t.habit}
      </label>
      <input id="habit" className="input" value={plan.habit} maxLength={HABIT_MAX} aria-describedby="habit-hint" onChange={(e) => set({ habit: e.target.value })} />
      <p id="habit-hint" className="text-sm text-muted">
        {t.habitHint}
      </p>
      <div className="flex flex-wrap gap-2">
        {t.habits.map((habit) => (
          <button key={habit} type="button" aria-pressed={plan.habit === habit} onClick={() => set({ habit: plan.habit === habit ? '' : habit })} className="btn btn-auto btn-sm">
            {habit}
          </button>
        ))}
      </div>
    </div>,
  ]
  const last = sections.length - 1
  const stepped = !exists
  const go = (to: number) => {
    moved.current = true
    setStep(to)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (stepped && step < last) go(step + 1)
    else run(() => savePlan(plan))
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {stepped ? (
        <div className="card flex flex-col gap-5 sm:!p-8">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-muted">{t.step(step + 1, sections.length)}</p>
            <div aria-hidden="true" className="progress !h-2" style={{ '--value': `${((step + 1) / sections.length) * 100}%` } as CSSProperties} />
            <h2 ref={heading} tabIndex={-1} className="mt-2 rounded-lg text-2xl font-bold">
              {t.steps[step]}
            </h2>
          </div>
          {sections[step]}
        </div>
      ) : (
        sections.map((section, i) => (
          <div key={i} className="card">
            {section}
          </div>
        ))
      )}
      <Problem online={online} message={error ? t.errors[error] : null} />
      <div className="flex flex-col gap-2">
        <button type="submit" className="btn btn-main min-h-[60px]" disabled={!ready}>
          {pending ? t.saving : exists ? t.save : step < last ? t.nextStep : t.next}
        </button>
        {stepped && step > 0 && (
          <button type="button" className="btn btn-ghost" onClick={() => go(step - 1)}>
            <ArrowLeft aria-hidden="true" size={18} />
            {t.prevStep}
          </button>
        )}
      </div>
    </form>
  )
}
