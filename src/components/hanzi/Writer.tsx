'use client'

import HanziWriter, { type CharacterJson } from 'hanzi-writer'
import { Check, ChevronLeft, ChevronRight, Play, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { playSound } from '@/components/audio/sounds'
import { Mascot } from '@/components/brand/Mascot'
import { Alert } from '@/components/ui/Alert'
import { hanziText as t } from '@/i18n/hanzi'
import { OUTLINE_SHADES, READY_FOR_MEMORY } from '@/modules/hanzi/characters'
import { GridLines } from './PracticeGrid'

export type WriteMode = 'watch' | 'trace' | 'memory'
type Loaded = CharacterJson | 'loading' | 'missing' | 'failed'

/** HanziWriter needs real colours, not CSS variables: read the theme's tokens when the board is built. */
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()
/** The model to trace, fainter at each step, in a grey that works on both themes. */
const faint = (step: number) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(token('muted').slice(at, at + 2), 16))
  return `rgba(${r}, ${g}, ${b}, ${[0.6, 0.42, 0.26][step]})`
}
const outlineShade = (successes: number) => faint(Math.min(Math.max(Math.floor(successes) || 0, 0), OUTLINE_SHADES.length - 1))

const SUCCESSES = 'mot-tram:hanzi:'
const successesOf = (character: string) => {
  try {
    return Number(localStorage.getItem(SUCCESSES + character)) || 0
  } catch {
    return 0
  }
}
const addSuccess = (character: string) => {
  try {
    localStorage.setItem(SUCCESSES + character, String(successesOf(character) + 1))
  } catch {
    // Without storage the model simply does not fade.
  }
}

const PADDING = 0.06

/** One character: watch its strokes, trace it over a faint model, or write it from memory. */
export function Writer({ character, mode, onMemory }: { character: string; mode: WriteMode; onMemory: () => void }) {
  const [data, setData] = useState<Loaded>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const abort = new AbortController()
    fetch(`/viet-chu-han/net/${encodeURIComponent(character)}`, { signal: abort.signal })
      .then(async (response) => {
        if (response.status === 404) return setData('missing')
        if (!response.ok) return setData('failed')
        setData((await response.json()) as CharacterJson)
      })
      .catch(() => {
        if (!abort.signal.aborted) setData('failed')
      })
    return () => abort.abort()
  }, [character, attempt])

  if (data === 'loading')
    return (
      <p role="status" className="skeleton mx-auto grid aspect-square w-full max-w-[26rem] place-items-center font-semibold text-muted">
        {t.loading}
      </p>
    )
  if (data === 'missing') return <Alert tone="info">{t.missing}</Alert>
  if (data === 'failed')
    return (
      <div className="flex flex-col gap-2">
        <Alert tone="error">{t.failed}</Alert>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setData('loading')
            setAttempt(attempt + 1)
          }}
        >
          {t.retry}
        </button>
      </div>
    )
  return <Board key={`${character}-${mode}`} character={character} data={data} mode={mode} onMemory={onMemory} />
}

function Board({ character, data, mode, onMemory }: { character: string; data: CharacterJson; mode: WriteMode; onMemory: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const target = useRef<HTMLDivElement>(null)
  const writer = useRef<HanziWriter | null>(null)
  const [size, setSize] = useState(0)
  /** Strokes shown while stepping through, or null when not stepping. */
  const [step, setStep] = useState<number | null>(null)
  const [round, setRound] = useState(0)
  const [note, setNote] = useState<{ text: string; tone: 'ok' | 'bad' | 'done' } | null>(null)
  const [done, setDone] = useState<number | null>(null)
  const total = data.strokes.length
  const ready = size > 0

  useEffect(() => {
    const element = box.current!
    const watch = new ResizeObserver(() => setSize(element.clientWidth))
    watch.observe(element)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    if (!ready) return
    const element = target.current!
    element.replaceChildren()
    const width = box.current!.clientWidth
    const next = HanziWriter.create(element, character, {
      width,
      height: width,
      padding: width * PADDING,
      charDataLoader: () => data,
      showCharacter: false,
      showOutline: mode !== 'memory',
      strokeColor: token('ink'),
      outlineColor: mode === 'trace' ? outlineShade(successesOf(character)) : faint(2),
      drawingColor: token('brand'),
      highlightColor: token('en'),
      drawingWidth: Math.max(width / 16, 12),
      showHintAfterMisses: 3,
    })
    writer.current = next
    if (mode !== 'watch')
      void next.quiz({
        onMistake: () => setNote({ text: t.mistake, tone: 'bad' }),
        onCorrectStroke: (stroke) => setNote({ text: t.progress(stroke.strokesRemaining), tone: 'ok' }),
        onComplete: (summary) => {
          addSuccess(character)
          playSound('right')
          setNote({ text: t.complete(summary.totalMistakes), tone: 'done' })
          setDone(successesOf(character))
        },
      })
    return () => {
      next.cancelQuiz()
      void next.pauseAnimation()
      writer.current = null
      element.replaceChildren()
    }
    // `size` is handled below without losing the strokes already written.
  }, [ready, character, data, mode, round])

  useEffect(() => {
    if (size > 0) writer.current?.updateDimensions({ width: size, height: size, padding: size * PADDING })
  }, [size])

  function animate() {
    setStep(null)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setStep(total)
    else void writer.current?.animateCharacter()
  }

  function goTo(next: number) {
    void writer.current?.hideCharacter({ duration: 0 })
    setStep(next)
  }

  const transform = size > 0 ? HanziWriter.getScalingTransform(size, size, size * PADDING).transform : ''

  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-muted">{mode === 'watch' ? t.strokes(total) : mode === 'trace' ? t.traceHint : t.memoryHint}</p>
      {mode !== 'watch' && <p className="sr-only">{t.keyboard}</p>}
      <div
        ref={box}
        data-testid="board"
        aria-label={`${t.write}: ${character}`}
        role="img"
        className={`relative mx-auto aspect-square w-full max-w-[26rem] overflow-hidden rounded-[18px] border-2 border-line-strong bg-surface select-none ${mode === 'watch' ? '' : 'touch-none'}`}
      >
        <GridLines />
        {/* Positioned so it sits above the grid lines. */}
        <div ref={target} className={`absolute inset-0 ${step === null ? '' : 'invisible'}`} />
        {step !== null && (
          <svg data-testid="steps" data-shown={step} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 h-full w-full">
            <g transform={transform}>
              {data.strokes.map((path, index) => (
                <path key={index} d={path} className={index < step - 1 ? 'fill-ink' : index === step - 1 ? 'fill-en' : 'fill-muted/25'} />
              ))}
            </g>
          </svg>
        )}
      </div>

      {mode === 'watch' ? (
        <>
          <button type="button" className="btn btn-main" onClick={animate}>
            <Play aria-hidden="true" size={20} fill="currentColor" className="shrink-0" />
            {t.animate}
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn" disabled={(step ?? 0) <= 0} onClick={() => goTo((step ?? 0) - 1)}>
              <ChevronLeft aria-hidden="true" size={20} className="shrink-0" />
              {t.previous}
            </button>
            <button type="button" className="btn" disabled={(step ?? 0) >= total} onClick={() => goTo((step ?? 0) + 1)}>
              {t.nextStroke}
              <ChevronRight aria-hidden="true" size={20} className="shrink-0" />
            </button>
          </div>
          <p role="status" className="text-center font-semibold empty:hidden">
            {step === null ? '' : t.stroke(step, total)}
          </p>
        </>
      ) : (
        <>
          <p
            role="status"
            className={`flex min-h-14 items-center justify-center gap-2 rounded-btn px-3 py-2 text-center font-semibold ${
              !note ? '' : note.tone === 'bad' ? 'bg-danger-soft text-danger' : 'bg-ok-soft text-ok'
            }`}
          >
            {note?.tone === 'done' && <Mascot mood="happy" size={40} still className="shrink-0" />}
            {note?.tone === 'ok' && <Check aria-hidden="true" size={20} strokeWidth={3} className="shrink-0" />}
            {note?.tone === 'bad' && <X aria-hidden="true" size={20} strokeWidth={3} className="shrink-0" />}
            {note?.text}
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setNote(null)
              setDone(null)
              setRound(round + 1)
            }}
          >
            <RotateCcw aria-hidden="true" size={20} className="shrink-0" />
            {t.again}
          </button>
          {mode === 'trace' && done !== null && done >= READY_FOR_MEMORY && (
            <Alert tone="info">
              <p>{t.ready}</p>
              <button type="button" className="link" onClick={onMemory}>
                {t.tryMemory}
              </button>
            </Alert>
          )}
        </>
      )}
    </div>
  )
}
