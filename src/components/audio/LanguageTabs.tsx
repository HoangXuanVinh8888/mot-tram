import Link from 'next/link'
import type { LanguageCode } from '@/config/learning'

const NAMES: Record<LanguageCode, string> = { en: 'Tiếng Anh', zh: 'Tiếng Trung' }

/** Which line we are on: English has a round blue station, Chinese a square red one with a double line. */
export function LanguageTabs({ path, current }: { path: string; current: LanguageCode }) {
  return (
    <nav aria-label="Chọn ngôn ngữ" className="my-4 flex gap-2">
      {(['en', 'zh'] as const).map((language) => (
        <Link
          key={language}
          href={`${path}?ngon=${language}`}
          aria-current={language === current ? 'page' : undefined}
          className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded border-[3px] px-2 font-semibold ${
            language === current ? 'border-ink bg-ink text-white' : 'border-ink bg-white'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 bg-white ${language === 'en' ? 'rounded-full border-4 border-blue' : 'border-[6px] border-double border-red'}`}
          />
          {NAMES[language]}
        </Link>
      ))}
    </nav>
  )
}
