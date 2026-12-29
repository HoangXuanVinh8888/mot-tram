'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { HanziGrid } from '@/components/hanzi/HanziGrid'
import { visionText as t } from '@/i18n/vision'
import type { SavedCard as Card } from '@/server/vision/actions'

function Word({ card }: { card: Card }) {
  const { available, speak } = useSpeech(card.language)
  const chinese = card.language === 'zh'
  const name = t.languages[card.language]
  return (
    // English: one blue line, round station. Chinese: red double line, square station.
    <li className={`flex flex-col items-start gap-2 pl-4 ${chinese ? 'border-l-[9px] border-double border-red' : 'border-l-[6px] border-blue'}`}>
      <p className="flex items-center gap-2 text-sm font-semibold">
        <span aria-hidden="true" className={`size-3 border-[3px] ${chinese ? 'border-red' : 'rounded-full border-blue'}`} />
        {name}
      </p>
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
      <button type="button" className="btn !w-auto !min-h-11" disabled={available === false} aria-label={t.listenTo(card.term)} onClick={() => speak(card.term)}>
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
    <section className="flex flex-col gap-4">
      <h2 ref={heading} tabIndex={-1}>
        {t.savedTitle(meaning)}
      </h2>
      {/* eslint-disable-next-line @next/next/no-img-element -- private bytes, the optimiser must not copy them */}
      <img src={`/anh/${cards[0]!.wordId}`} alt={t.savedAlt(meaning)} className="max-h-40 self-start border-[3px] border-ink bg-white" />
      <ul className="flex flex-col gap-6">
        {cards.map((card) => (
          <Word key={card.wordId} card={card} />
        ))}
      </ul>
      <p>{t.savedWhere}</p>
      <Link href="/tu-vung" className="link self-start">
        {t.seeWords}
      </Link>
    </section>
  )
}
