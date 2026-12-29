import { HanziGrid } from '@/components/hanzi/HanziGrid'
import type { LanguageCode } from '@/config/learning'
import { sessionText } from '@/i18n/session'
import type { Picture, WordFace } from '@/modules/learning/view'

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

/** `small` is for the back of a flashcard, where everything has to fit one phone screen. */
export function WordPicture({ picture, small = false }: { picture: Picture; small?: boolean }) {
  if (picture.photo) {
    // The photo is private and served by our own route, so the image optimiser must not fetch it.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/anh/${picture.wordId}`} alt={sessionText.pictureOf} className={`mx-auto rounded-card border border-line ${small ? 'max-h-24' : 'max-h-48'}`} />
  }
  if (!picture.emoji) return null
  return (
    <p aria-hidden="true" className={`text-center leading-none ${small ? 'text-[2.75rem]' : 'text-[4rem]'}`}>
      {picture.emoji}
    </p>
  )
}

/** The example sentence of a word, its reading and what it means. Nothing when the word has none. */
export function WordExample({ word, language, small = false }: { word: WordFace; language: LanguageCode; small?: boolean }) {
  if (!word.example) return null
  const quiet = small ? 'text-sm text-muted' : 'text-muted'
  return (
    <>
      <p lang={language === 'zh' ? 'zh-Hans' : 'en'} className={small ? (language === 'zh' ? 'text-lg leading-snug' : 'leading-snug') : 'text-lg'}>
        {word.example}
      </p>
      {word.exampleReading && <p className={quiet}>{word.exampleReading}</p>}
      <p className={quiet}>{word.exampleVi}</p>
    </>
  )
}
