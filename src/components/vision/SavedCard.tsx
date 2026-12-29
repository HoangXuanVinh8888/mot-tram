'use client'

import { Volume2 } from 'lucide-react'
import Link from '@/components/ui/Link'
import { useEffect, useRef } from 'react'
import { Feedback } from '@/components/audio/kit'
import { useSpeech } from '@/components/audio/useSpeech'
import { HanziGrid } from '@/components/hanzi/HanziGrid'
import { visionText as t } from '@/i18n/vision'
import type { SavedCard as Card } from '@/server/vision/actions'

function Word({ card }: { card: Card }) {
  const { available, speak } = useSpeech(card.language)
  const chinese = card.language === 'zh'
  const name = t.languages[card.language]
  return (
    // A coloured edge says which language: blue for English, green for Chinese.
    <li className="flex flex-col items-start gap-2 rounded-btn bg-surface p-4">
      <p className={`chip ${chinese ? 'chip-zh' : 'chip-en'}`}>{name}</p>
      {chinese ? (
        <HanziGrid text={card.term} size="sm" />
      ) : (
        <p lang="en" className="text-[2rem] leading-tight font-bold">
          {card.term}
        </p>
      )}
      {card.reading && (
        <p lang={chinese ? 'zh-Latn-pinyin' : 'en'} className="text-lg">
          {card.reading}
        </p>
      )}
      <button type="button" className="btn btn-sm btn-auto" disabled={available === false} aria-label={t.listenTo(card.term)} onClick={() => speak(card.term)}>
        <Volume2 aria-hidden="true" size={18} className="shrink-0" />
        {t.listen}
      </button>
      {available === false && <p className="text-sm text-muted">{t.noVoice(name.replace('Tiếng', 'tiếng'))}</p>}
      {card.existed && <p className="text-sm text-muted">{t.existed}</p>}
    </li>
  )
}

export function SavedCard({ meaning, cards }: { meaning: string; cards: Card[] }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <Feedback ok title={t.savedTitle(meaning)} headingRef={heading}>
      <div className="flex flex-col gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- private bytes, the optimiser must not copy them */}
        <img src={`/anh/${cards[0]!.wordId}`} alt={t.savedAlt(meaning)} className="max-h-40 self-start rounded-[14px] border border-line bg-surface" />
        <ul className="flex flex-col gap-3">
          {cards.map((card) => (
            <Word key={card.wordId} card={card} />
          ))}
        </ul>
        <p>{t.savedWhere}</p>
        <Link href="/tu-vung" className="link self-start">
          {t.seeWords}
        </Link>
      </div>
    </Feedback>
  )
}
