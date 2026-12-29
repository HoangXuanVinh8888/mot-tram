'use client'

import { useState, type FormEvent } from 'react'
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

export function PlanForm({ initial, exists }: { initial: Plan; exists: boolean }) {
  const [plan, setPlan] = useState(initial)
  const { run, pending, error, online, ready } = useAction<PlanError>()
  const set = (part: Partial<Plan>) => setPlan((old) => ({ ...old, ...part }))
  const shares = SHARES.includes(plan.primaryShare) ? SHARES : [...SHARES, plan.primaryShare].sort((a, b) => a - b)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    run(() => savePlan(plan))
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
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
      <Choices
        legend={t.days}
        name="days"
        value={plan.daysPerWeek}
        options={DAYS.map((n) => ({ value: n, label: t.daysOption(n) }))}
        onChange={(daysPerWeek) => set({ daysPerWeek })}
        row
      />
      <Choices
        legend={t.minutes}
        name="minutes"
        value={plan.minutes}
        options={SESSION_MINUTES.map((n) => ({ value: n, label: t.minutesOption(n) }))}
        onChange={(minutes) => set({ minutes })}
        row
      />
      <div className="flex flex-col gap-2">
        <label htmlFor="habit" className="text-xl font-bold">
          {t.habit}
        </label>
        <input
          id="habit"
          className="input"
          value={plan.habit}
          maxLength={HABIT_MAX}
          aria-describedby="habit-hint"
          onChange={(e) => set({ habit: e.target.value })}
        />
        <p id="habit-hint" className="text-sm text-muted">
          {t.habitHint}
        </p>
        <div className="flex flex-wrap gap-2">
          {t.habits.map((habit) => (
            <button
              key={habit}
              type="button"
              aria-pressed={plan.habit === habit}
              onClick={() => set({ habit: plan.habit === habit ? '' : habit })}
              className="min-h-11 cursor-pointer rounded border-[3px] border-ink bg-white px-3 font-semibold aria-pressed:bg-ink aria-pressed:text-white"
            >
              {habit}
            </button>
          ))}
        </div>
      </div>
      <Problem online={online} message={error ? t.errors[error] : null} />
      <button type="submit" className="btn btn-main" disabled={!ready}>
        {pending ? t.saving : exists ? t.save : t.next}
      </button>
    </form>
  )
}
