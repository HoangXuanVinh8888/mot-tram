import Link from 'next/link'
import type { LanguageCode } from '@/config/learning'

const NAMES: Record<LanguageCode, string> = { en: 'Tiếng Anh', zh: 'Tiếng Trung' }

/** Which language is shown: English carries a blue dot, Chinese a green one. */
export function LanguageTabs({ path, current }: { path: string; current: LanguageCode }) {
  return (
    <nav aria-label="Chọn ngôn ngữ" className="my-4 flex gap-2">
      {(['en', 'zh'] as const).map((language) => (
        <Link
          key={language}
          href={`${path}?ngon=${language}`}
          aria-current={language === current ? 'page' : undefined}
          className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-btn border px-2 font-semibold transition-colors ${
            language === current ? (language === 'en' ? 'border-en bg-en-soft text-en' : 'border-zh bg-zh-soft text-zh') : 'border-edge bg-surface hover:bg-raised'
          }`}
        >
          <span
            aria-hidden="true"
            className={`size-3 shrink-0 rounded-full ${language === 'en' ? 'bg-en' : 'bg-zh'}`}
          />
          {NAMES[language]}
        </Link>
      ))}
    </nav>
  )
}
