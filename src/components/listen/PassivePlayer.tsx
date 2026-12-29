'use client'

import { MoonStar, Pause, Play, RotateCcw, SkipBack, SkipForward, Sun } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { MascotCard, Note, Position, Segmented } from '@/components/audio/kit'
import { useSpeech } from '@/components/audio/useSpeech'
import { HanziGrid } from '@/components/hanzi/HanziGrid'
import { Alert } from '@/components/ui/Alert'
import type { LanguageCode } from '@/config/learning'
import { listenText as t } from '@/i18n/listen'
import type { ListenWord } from '@/server/listen/data'

type Phase = 'term' | 'meaning' | 'example'
type Lock = { release: () => Promise<void> }

const RATES = { slow: 0.75, normal: 1, fast: 1.25 } as const
type Speed = keyof typeof RATES
const SPEEDS = (['slow', 'normal', 'fast'] as const).map((value) => ({ value, label: t.speeds[value] }))
const REPEATS = (['1', '2', '3'] as const).map((value) => ({ value, label: t.repeats(Number(value)) }))
const SLEEPS = (['0', '5', '10', '20'] as const).map((value) => ({ value, label: value === '0' ? t.sleepOff : value }))

/** Silences between the parts, in milliseconds. `silent` is how long a part stays when nothing can be read aloud. */
const GAP = { repeat: 500, beforeMeaning: 900, afterMeaning: 600, afterWord: 1300, silent: 2200 }

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null)
const vietnameseVoice = () => synth()?.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('vi'))
function watchVoices(change: () => void) {
  synth()?.addEventListener?.('voiceschanged', change)
  return () => synth()?.removeEventListener?.('voiceschanged', change)
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export function PassivePlayer({ language, words }: { language: LanguageCode; words: ListenWord[] }) {
  const speech = useSpeech(language)
  const hasVietnamese = useSyncExternalStore(watchVoices, () => Boolean(vietnameseVoice()), () => false)
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('term')
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [finished, setFinished] = useState(false)
  const [speed, setSpeed] = useState<Speed>('normal')
  const [repeat, setRepeat] = useState<'1' | '2' | '3'>('1')
  const [sleep, setSleep] = useState<'0' | '5' | '10' | '20'>('0')
  const [left, setLeft] = useState(0)
  const [sleepOver, setSleepOver] = useState(false)
  const [awake, setAwake] = useState<'unknown' | 'held' | 'no'>('unknown')

  /** Every start and stop takes a new number; a reading that sees another number gives up. */
  const turn = useRef(0)
  const lock = useRef<Lock | null>(null)
  /** Seconds until the sleep timer stops the reading. It only runs while something plays. */
  const remaining = useRef(0)
  const settings = useRef({ rate: RATES[speed], repeat: Number(repeat) })
  useEffect(() => {
    settings.current = { rate: RATES[speed], repeat: Number(repeat) }
  }, [speed, repeat])

  const voice = speech.available === true
  const word = words[index]!
  const zh = language === 'zh'
  const lang = zh ? 'zh-Hans' : 'en'

  const holdScreen = useCallback(async () => {
    const wakeLock = (navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<Lock> } }).wakeLock
    if (!wakeLock) return setAwake('no')
    try {
      lock.current = await wakeLock.request('screen')
      setAwake('held')
    } catch {
      setAwake('no')
    }
  }, [])

  const stop = useCallback(() => {
    turn.current++
    synth()?.cancel()
    void lock.current?.release().catch(() => {})
    lock.current = null
    setPlaying(false)
  }, [])

  useEffect(() => stop, [stop])

  // The browser drops the lock when the page is hidden; take it again on return.
  useEffect(() => {
    if (!playing) return
    const back = () => document.visibilityState === 'visible' && void holdScreen()
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [playing, holdScreen])

  useEffect(() => {
    if (!playing || sleep === '0') return
    const timer = window.setInterval(() => {
      remaining.current = Math.max(0, remaining.current - 1)
      setLeft(remaining.current)
      if (remaining.current > 0) return
      stop()
      setSleepOver(true)
      setSleep('0')
    }, 1000)
    return () => window.clearInterval(timer)
  }, [playing, sleep, stop])

  function play(from: number) {
    const mine = ++turn.current
    const alive = () => turn.current === mine
    const wait = (ms: number) => new Promise<boolean>((resolve) => window.setTimeout(() => resolve(alive()), ms))
    /** Resolves when the words have been said. Some browsers never report the end, so a clock stands behind it. */
    const say = (text: string, inVietnamese = false) =>
      new Promise<boolean>((resolve) => {
        const { rate } = settings.current
        let over = false
        const end = () => {
          if (over) return
          over = true
          window.clearTimeout(guard)
          resolve(alive())
        }
        const guard = window.setTimeout(end, 4000 + (text.length * 400) / rate)
        if (!inVietnamese) return speech.speak(text, { rate, onEnd: end })
        const found = vietnameseVoice()
        const speaker = synth()
        if (!found || !speaker) return end()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.voice = found
        utterance.lang = found.lang
        utterance.rate = rate
        utterance.onend = end
        utterance.onerror = end
        speaker.cancel()
        speaker.speak(utterance)
      })

    setStarted(true)
    setFinished(false)
    setSleepOver(false)
    setPlaying(true)
    void holdScreen()
    void (async () => {
      for (let at = from; at < words.length; at++) {
        const item = words[at]!
        setIndex(at)
        setPhase('term')
        for (let time = 0; time < settings.current.repeat; time++) {
          if (!(await (voice ? say(item.term) : wait(GAP.silent)))) return
          if (!(await wait(GAP.repeat))) return
        }
        if (!(await wait(GAP.beforeMeaning))) return
        setPhase('meaning')
        if (!(await (voice && vietnameseVoice() ? say(item.meaning, true) : wait(GAP.silent)))) return
        if (!(await wait(GAP.afterMeaning))) return
        if (item.example) {
          setPhase('example')
          if (!(await (voice ? say(item.example) : wait(GAP.silent * 1.5)))) return
        }
        if (!(await wait(GAP.afterWord))) return
      }
      stop()
      setFinished(true)
    })()
  }

  function move(to: number) {
    const at = Math.min(Math.max(to, 0), words.length - 1)
    if (playing) return play(at)
    setIndex(at)
  }

  if (finished)
    return (
      <MascotCard mood="happy" title={t.doneTitle(words.length)} live>
        <button type="button" className="btn btn-main btn-auto" onClick={() => play(0)}>
          <RotateCcw aria-hidden="true" size={20} />
          {t.again}
        </button>
      </MascotCard>
    )

  // Paused, the whole card is there to read. Playing, each part arrives when it is read.
  const showMeaning = !playing || phase !== 'term'
  const showExample = !playing || phase === 'example'

  return (
    <div className="flex flex-col gap-4">
      {speech.available === false && <Alert tone="info">{t.noVoice}</Alert>}
      {sleepOver && <Alert tone="info">{t.sleepDone}</Alert>}

      <section aria-label={t.position(index + 1, words.length)} className="card flex flex-col gap-5 sm:p-6">
        <Position text={t.position(index + 1, words.length)} at={index + 1} of={words.length} tone={language} />

        <div className="flex min-h-[19rem] flex-col items-center justify-center gap-2 text-center">
          {zh ? (
            <HanziGrid text={word.term} size={Array.from(word.term).length > 2 ? 'sm' : 'md'} />
          ) : (
            <p lang="en" data-testid="term" className="text-[2.75rem] leading-tight font-bold [overflow-wrap:anywhere] sm:text-[3.25rem]">
              {word.term}
            </p>
          )}
          {word.reading && (
            <p lang={zh ? 'zh-Latn-pinyin' : 'en'} className="text-lg text-muted">
              {word.reading}
            </p>
          )}
          <p data-testid="meaning" className={`mt-1 min-h-9 text-2xl font-semibold ${zh ? 'text-zh' : 'text-en'} ${showMeaning ? 'animate-pop' : ''}`}>
            {showMeaning ? word.meaning : <span className="text-base font-normal text-muted">{t.meaningSoon}</span>}
          </p>
          {word.example && (
            <div className={`mt-2 w-full rounded-btn bg-raised p-3 ${showExample ? '' : 'invisible'}`}>
              <p lang={lang} className="text-lg [overflow-wrap:anywhere]">
                {word.example}
              </p>
              {word.exampleVi && <p className="text-muted">{word.exampleVi}</p>}
            </div>
          )}
        </div>

        <div className="flex items-start gap-2">
          <button type="button" className="btn btn-auto w-[52px] shrink-0 px-0" aria-label={t.previous} title={t.previous} disabled={index === 0} onClick={() => move(index - 1)}>
            <SkipBack aria-hidden="true" size={22} />
          </button>
          {playing ? (
            <button type="button" className="btn btn-main" onClick={stop}>
              <Pause aria-hidden="true" size={22} fill="currentColor" />
              {t.pause}
            </button>
          ) : (
            <button type="button" className="btn btn-main" disabled={speech.available === null} onClick={() => play(index)}>
              <Play aria-hidden="true" size={22} fill="currentColor" />
              {speech.available === null ? t.finding : started ? t.resume : t.play}
            </button>
          )}
          <button
            type="button"
            className="btn btn-auto w-[52px] shrink-0 px-0"
            aria-label={t.next}
            title={t.next}
            disabled={index >= words.length - 1}
            onClick={() => move(index + 1)}
          >
            <SkipForward aria-hidden="true" size={22} />
          </button>
        </div>

        <div className="flex flex-col gap-1.5 empty:hidden">
          {!started && voice && <p className="text-center text-sm text-muted">{t.tapFirst}</p>}
          {playing && sleep !== '0' && (
            <p role="timer" className="text-center font-semibold">
              {t.sleepLeft(clock(left))}
            </p>
          )}
          {playing && awake === 'held' && <Note icon={Sun}>{t.awake}</Note>}
          {playing && awake === 'no' && <Note icon={Sun}>{t.noAwake}</Note>}
        </div>
      </section>

      <section aria-labelledby="listen-settings" className="card flex flex-col gap-4">
        <h2 id="listen-settings">{t.settings}</h2>
        <div className="flex flex-col gap-1.5">
          <p className="font-semibold">{t.speed}</p>
          <Segmented label={t.speed} value={speed} options={SPEEDS} onChange={setSpeed} />
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="font-semibold">{t.repeat}</p>
          <Segmented label={t.repeat} value={repeat} options={REPEATS} onChange={setRepeat} />
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="flex items-center gap-2 font-semibold">
            <MoonStar aria-hidden="true" size={18} className="text-muted" />
            {t.sleep}
          </p>
          <Segmented
            label={t.sleep}
            value={sleep}
            options={SLEEPS}
            onChange={(value) => {
              setSleep(value)
              remaining.current = Number(value) * 60
              setLeft(remaining.current)
              setSleepOver(false)
            }}
          />
        </div>
        {voice && <p className="text-sm text-muted">{hasVietnamese ? t.viVoice : t.noViVoice}</p>}
      </section>
    </div>
  )
}
