import type { LanguageCode } from '@/config/learning'
import { homeText as t } from '@/i18n/home'
import type { weekRhythm } from '@/modules/learning/week'

/** The week as seven stations: English is one blue line with round stations, Chinese a red double line with square ones. */
export function WeekLine({ language, week }: { language: LanguageCode; week: ReturnType<typeof weekRhythm> }) {
  const zh = language === 'zh'
  return (
    <section aria-labelledby="week-title" className="rounded border-[3px] border-ink bg-white p-3">
      <h2 id="week-title">{t.week}</h2>
      <p className="mb-3">{t.weekCount(week.done, week.goal)}</p>
      <div className="relative">
        <div aria-hidden="true" className={`absolute inset-x-[7%] top-[9px] h-[14px] ${zh ? 'bg-red' : 'bg-blue'}`}>
          {zh && <div className="absolute inset-x-0 top-[5px] h-1 bg-white" />}
        </div>
        <ol className="relative grid grid-cols-7">
          {week.days.map((day, i) => (
            <li key={day.day} className="flex flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className={`grid h-8 w-8 place-items-center border-[3px] border-ink font-bold ${zh ? '' : 'rounded-full'} ${
                  day.studied ? 'bg-ink text-white' : 'bg-white'
                }`}
              >
                {day.studied ? '✓' : ''}
              </span>
              <span aria-hidden="true" className={`text-sm ${day.today ? 'font-bold underline decoration-[3px] underline-offset-4' : ''}`}>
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
