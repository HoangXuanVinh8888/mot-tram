import { Check } from 'lucide-react'
import { homeText as t } from '@/i18n/home'
import type { weekRhythm } from '@/modules/learning/week'

/** The week as seven dots. Days are counted, never a chain that can break. */
type Numbers = { minutesToday: number; sessionsToday: number; known: number }

export function WeekLine({ week, numbers }: { week: ReturnType<typeof weekRhythm>; numbers: Numbers }) {
  return (
    <section aria-labelledby="week-title" className="card flex flex-col gap-3">
      <div>
        <h2 id="week-title">{t.week}</h2>
        <p className="text-muted">{t.weekCount(week.done, week.goal)}</p>
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {week.days.map((day, i) => (
          <li key={day.day} className="flex flex-col items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`grid aspect-square w-full max-w-10 place-items-center rounded-full border-2 ${
                day.studied ? 'border-ok bg-ok text-on-solid' : day.today ? 'border-dashed border-brand bg-brand-soft' : 'border-line bg-raised'
              }`}
            >
              {day.studied && <Check size={18} strokeWidth={3} />}
            </span>
            <span aria-hidden="true" className={`text-sm ${day.today ? 'font-bold text-ink' : 'text-muted'}`}>
              {t.dayNames[i]}
            </span>
            <span className="sr-only">
              {t.dayFull[i]}
              {day.today ? `, ${t.todayMark}` : ''}: {day.studied ? t.studied : t.notStudied}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted">{t.weekNote}</p>
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
        {(
          [
            [numbers.minutesToday, t.statMinutes],
            [numbers.sessionsToday, t.statSessions],
            [numbers.known, t.statKnown],
          ] as const
        ).map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
