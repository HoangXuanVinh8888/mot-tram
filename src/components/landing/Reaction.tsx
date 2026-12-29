'use client'

import { Apple, BookOpen, Cat, Coffee, Droplet, Moon, Plus, RefreshCw, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Bubbles } from '@/components/brand/Bubbles'
import { Mascot } from '@/components/brand/Mascot'
import { REACTIONS, landingText } from '@/i18n/landing'

const t = landingText.reaction
const ICONS: Record<(typeof REACTIONS)[number]['icon'], LucideIcon> = { apple: Apple, book: BookOpen, water: Droplet, cat: Cat, moon: Moon, tea: Coffee }
const MIX_MS = 700

type Phase = 'idle' | 'mixing' | 'done'

/**
 * The one moving thing on the landing page: an English and a Chinese word drop into the flask
 * and come out as one meaning. It plays once by itself, then waits for a tap.
 */
export function Reaction() {
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pair = REACTIONS[index]!
  const Icon = ICONS[pair.icon]

  const mix = () => {
    setPhase('mixing')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setPhase('done'), MIX_MS)
  }
  const press = () => {
    if (phase === 'mixing') return
    if (phase === 'idle') return mix()
    setIndex((index + 1) % REACTIONS.length)
    setPhase('idle')
    clearTimeout(timer.current)
    timer.current = setTimeout(mix, 450)
  }

  useEffect(() => {
    timer.current = setTimeout(() => {
      setPhase('mixing')
      timer.current = setTimeout(() => setPhase('done'), MIX_MS)
    }, 1100)
    return () => clearTimeout(timer.current)
  }, [])

  const drop = phase === 'idle' ? '' : 'pointer-events-none scale-[0.2] opacity-0'
  return (
    <section aria-label={t.label} className="relative mx-auto flex w-full max-w-[28rem] flex-col items-center">
      <span aria-hidden="true" className="lab-glow absolute bottom-4 left-1/2 size-[22rem] max-w-[120%] -translate-x-1/2" />
      <Bubbles className="inset-x-0 bottom-14 h-[17rem] text-[13px] sm:-inset-x-6 sm:text-base" />
      <div className="relative z-10 flex h-[150px] w-full items-center justify-center">
        <div className={`flex items-center gap-3 ${phase === 'done' ? 'invisible' : ''}`} aria-hidden={phase === 'done'}>
          <div className={`reaction-word border-en/30 bg-en-soft transition duration-500 ease-in ${drop} ${phase === 'idle' ? '' : 'translate-x-[76px] translate-y-[170px]'}`}>
            <span className="text-sm font-medium text-en">{t.english}</span>
            <span className="text-2xl font-bold">{pair.english}</span>
          </div>
          <Plus aria-hidden="true" size={22} className={`text-muted transition-opacity ${phase === 'idle' ? '' : 'opacity-0'}`} />
          <div className={`reaction-word border-zh/30 bg-zh-soft transition duration-500 ease-in ${drop} ${phase === 'idle' ? '' : '-translate-x-[76px] translate-y-[170px]'}`}>
            <span className="text-sm font-medium text-zh">{t.chinese}</span>
            <span lang="zh-Hans" className="font-han text-2xl">
              {pair.chinese}
            </span>
          </div>
        </div>
        {phase === 'done' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex animate-pop items-center gap-4 rounded-card border border-line bg-surface py-4 pr-6 pl-4 shadow-float">
              <span className="flex size-[72px] shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                <Icon aria-hidden="true" size={40} strokeWidth={1.75} />
              </span>
              <span className="flex flex-col">
                <span className="text-2xl leading-tight font-bold">{pair.meaning}</span>
                <span className="mt-1 font-semibold text-en">{pair.english}</span>
                <span className="text-zh">
                  <span lang="zh-Hans" className="font-han">
                    {pair.chinese}
                  </span>{' '}
                  {pair.pinyin}
                </span>
              </span>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={press}
        aria-label={phase === 'done' ? t.next : t.mix(pair.english, pair.chinese)}
        className={`relative cursor-pointer rounded-[40px] px-6 pt-2 transition-transform duration-150 hover:scale-[1.03] active:scale-95 ${phase === 'mixing' ? 'reaction-shake' : ''}`}
      >
        {phase === 'done' && (
          <span aria-hidden="true" className="pointer-events-none absolute top-0 left-1/2 size-44 -translate-x-1/2 -translate-y-1/3">
            <span className="lab-ring block size-full" />
          </span>
        )}
        {phase !== 'idle' && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-6 flex justify-center gap-5">
            <span className="reaction-bubble size-3.5 bg-en" />
            <span className="reaction-bubble size-4 bg-brand [animation-delay:120ms]" />
            <span className="reaction-bubble size-2.5 bg-zh [animation-delay:240ms]" />
          </span>
        )}
        <Mascot mood={phase === 'done' ? 'happy' : 'hello'} size={250} />
      </button>

      <p role="status" className="sr-only">
        {phase === 'done' ? t.result(pair.meaning, pair.english, `${pair.chinese} ${pair.pinyin}`) : ''}
      </p>
      <div className="relative mt-1 flex min-h-12 items-center justify-center">
        {phase === 'done' ? (
          <button type="button" onClick={press} className="btn btn-auto btn-sm">
            <RefreshCw aria-hidden="true" size={18} />
            {t.next}
          </button>
        ) : (
          <p aria-hidden="true" className="text-center font-medium text-muted">
            {phase === 'idle' ? t.hint : t.mixing}
          </p>
        )}
      </div>
    </section>
  )
}
