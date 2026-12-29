import { HanziGrid } from '@/components/hanzi/HanziGrid'
import type { LanguageCode } from '@/config/learning'
import { sessionText } from '@/i18n/session'
import type { Picture } from '@/modules/learning/view'

/** A word in the language being learned: Chinese in practice squares with its pinyin. */
export function ForeignWord({ language, term, reading }: { language: LanguageCode; term: string; reading: string }) {
  if (language === 'zh') {
    return (
      <div className="flex flex-col items-center gap-2">
        <HanziGrid text={term} size={Array.from(term).length > 2 ? 'sm' : 'lg'} />
        <p lang="zh-Latn-pinyin" className="text-xl">
          {reading}
        </p>
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <p lang="en" className="text-[2.75rem] leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere]">
        {term}
      </p>
      {reading && <p className="text-lg text-muted">/{reading}/</p>}
    </div>
  )
}

export function WordPicture({ picture }: { picture: Picture }) {
  if (picture.photo) {
    // The photo is private and served by our own route, so the image optimiser must not fetch it.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/anh/${picture.wordId}`} alt={sessionText.pictureOf} className="mx-auto max-h-48 rounded-card border border-line" />
  }
  if (!picture.emoji) return null
  return (
    <p aria-hidden="true" className="text-center text-[4rem] leading-none">
      {picture.emoji}
    </p>
  )
}
