import type { CSSProperties } from 'react'

type Tone = 'en' | 'zh' | 'brand'
const TONES: Record<Tone, string> = {
  en: 'border-en/60 bg-en/20 text-en',
  zh: 'border-zh/60 bg-zh/20 text-zh',
  brand: 'border-brand/60 bg-brand/25 text-brand-ink',
}

/** Where each bubble rests, in percent of the box around the flask. Sizes are in em, so the box's font size scales them. */
const BUBBLES: { text: string; tone: Tone; left: number; bottom: number; size: number; rise: number; wait: number; drift: number }[] = [
  { text: 'A', tone: 'en', left: 84, bottom: 46, size: 2.6, rise: 9, wait: 0, drift: 1 },
  { text: '文', tone: 'zh', left: 2, bottom: 54, size: 2.8, rise: 11, wait: 2.5, drift: -1 },
  { text: '', tone: 'brand', left: 22, bottom: 86, size: 0.9, rise: 7, wait: 1.2, drift: 0.6 },
  { text: 'b', tone: 'brand', left: 8, bottom: 14, size: 2.1, rise: 10, wait: 5, drift: -0.8 },
  { text: '学', tone: 'zh', left: 78, bottom: 80, size: 2.3, rise: 12, wait: 6.5, drift: 1.2 },
  { text: '', tone: 'en', left: 94, bottom: 18, size: 0.8, rise: 8, wait: 3.6, drift: 0.6 },
]

/**
 * Letters and characters drifting up beside the flask inside a `.lab` panel. The caller places and sizes the box.
 * Decoration only: the panel says the same thing in words.
 */
export function Bubbles({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute -z-10 ${className}`}>
      {BUBBLES.map((b, i) => (
        <span
          key={i}
          lang={b.tone === 'zh' ? 'zh-Hans' : undefined}
          className={`lab-bubble border ${TONES[b.tone]} ${b.tone === 'zh' ? 'font-han' : ''}`}
          style={
            {
              left: `${b.left}%`,
              bottom: `${b.bottom}%`,
              width: `${b.size}em`,
              height: `${b.size}em`,
              '--rise': `${b.rise}s`,
              '--wait': `${b.wait}s`,
              '--drift': `${b.drift}em`,
            } as CSSProperties
          }
        >
          <span style={{ fontSize: `${b.size * 0.48}em` }}>{b.text}</span>
        </span>
      ))}
    </span>
  )
}
