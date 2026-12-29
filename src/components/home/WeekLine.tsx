import type { LanguageCode } from '@/config/learning'
import { homeText as t } from '@/i18n/home'
import type { weekRhythm } from '@/modules/learning/week'

/** The week as seven dots on a line, in the colour of the language being learnt. */
export function WeekLine({ language, week }: { language: LanguageCode; week: ReturnType<typeof weekRhythm> }) {
  const zh = language === 'zh'
  return (
    <section aria-labelledby="week-title" className="card">
      <h2 id="week-title">{t.week}</h2>
      <p className="mb-3">{t.weekCount(week.done, week.goal)}</p>
      <div className="relative">
        <div aria-hidden="true" className="absolute inset-x-[7%] top-[14px] h-1 rounded-full bg-raised" />
        <ol className="relative grid grid-cols-7">
          {week.days.map((day, i) => (
            <li key={day.day} className="flex flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className={`grid size-8 place-items-center rounded-full border-2 font-bold ${
                  day.studied ? (zh ? 'border-zh bg-zh text-on-solid' : 'border-en bg-en text-on-solid') : 'border-edge bg-surface'
                }`}
              >
                {day.studied ? '✓' : ''}
              </span>
              <span aria-hidden="true" className={`text-sm ${day.today ? 'font-bold underline decoration-2 underline-offset-4' : ''}`}>
                {t.dayNames[i]}
              </span>
              <span className="sr-only">
                {t.dayFull[i]}
                {day.today ? `, ${t.todayMark}` : ''}: {day.studied ? t.studied : t.notStudied}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
