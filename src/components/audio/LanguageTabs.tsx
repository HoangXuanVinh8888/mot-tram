import Link from '@/components/ui/Link'
import type { LanguageCode } from '@/config/learning'
import { segment } from './kit'

const NAMES: Record<LanguageCode, string> = { en: 'Tiếng Anh', zh: 'Tiếng Trung' }

/** Which language is shown: English carries a blue dot, Chinese a green one. */
export function LanguageTabs({ path, current }: { path: string; current: LanguageCode }) {
  return (
    <nav aria-label="Chọn ngôn ngữ" className="my-4 flex gap-1 rounded-btn bg-raised p-1">
      {(['en', 'zh'] as const).map((language) => (
        <Link key={language} href={`${path}?ngon=${language}`} aria-current={language === current ? 'page' : undefined} className={segment(language === current)}>
          <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${language === 'en' ? 'bg-en' : 'bg-zh'}`} />
          {NAMES[language]}
        </Link>
      ))}
    </nav>
  )
}
