'use client'

import { Check, ChevronLeft, ChevronRight, Captions, Eye, EyeOff, Headphones, Mic, RotateCcw, SkipForward, SquareArrowOutUpRight, Trash2, Turtle, Volume2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Feedback, MascotCard, Position, Segmented } from '@/components/audio/kit'
import { playSound } from '@/components/audio/sounds'
import { useSpeech } from '@/components/audio/useSpeech'
import { Diff } from '@/components/dictation/Diff'
import { Recorder } from '@/components/speaking/Recorder'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { videoText as t } from '@/i18n/video'
import { checkVideoLine, deleteVideo, type LineChecked } from '@/server/video/actions'
import type { VideoLesson as Lesson } from '@/server/video/data'
import { PLAYER_ORIGIN, usePlayer } from './usePlayer'

type Mode = 'dictation' | 'speaking'
type Result = Extract<LineChecked, { ok: true }> & { typed: string }

const MODES = [
  { value: 'dictation', label: t.modes.dictation, icon: Headphones },
  { value: 'speaking', label: t.modes.speaking, icon: Mic },
] as const
const SLOW = 0.75

/** Remembered per lesson on this device: some videos have the words painted into the picture. */
const hiddenKey = (id: string) => `video-hidden:${id}`
function wasHidden(id: string): boolean {
  try {
    return localStorage.getItem(hiddenKey(id)) === 'yes'
  } catch {
    return false
  }
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export function VideoLesson({ lesson }: { lesson: Lesson }) {
  const { lines, language } = lesson
  const lang = language === 'zh' ? 'zh-Hans' : 'en'
  const router = useRouter()
  const online = useOnline()
  const hydrated = useHydrated()
  const speech = useSpeech(language)
  const frame = useRef<HTMLIFrameElement>(null)
  const [mode, setMode] = useState<Mode>('dictation')
  const [hideChoice, setHideChoice] = useState<boolean | null>(null)
  // Only when the device can read the lines instead. The player is taken away, not covered: YouTube forbids covering it.
  const canHide = mode === 'dictation' && speech.available === true
  const hidden = canHide && (hideChoice ?? (hydrated && wasHidden(lesson.id)))
  const player = usePlayer(frame, hydrated && !hidden, mode === 'dictation')
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState('')
  const [results, setResults] = useState<Record<number, Result>>({})
  const [reveal, setReveal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [heard, setHeard] = useState(false)
  const [removing, setRemoving] = useState<'no' | 'asking' | 'failed'>('no')
  const resultHeading = useRef<HTMLHeadingElement>(null)

  const line = lines[index]
  const result = results[index]
  const video = online && !hidden && player.state === 'ready'
  // The device's own voice stands in when the video cannot play.
  const voice = !video && (hidden || !online || player.state !== 'loading') && speech.available === true
  const canListen = video || voice

  useEffect(() => {
    if (result) resultHeading.current?.focus()
  }, [result])

  function silence() {
    player.pause()
    speech.stop()
  }

  function hide(yes: boolean) {
    silence()
    setHideChoice(yes)
    try {
      if (yes) localStorage.setItem(hiddenKey(lesson.id), 'yes')
      else localStorage.removeItem(hiddenKey(lesson.id))
    } catch {
      // Private windows may refuse; the choice then lasts until the page is closed.
    }
  }

  function listen(at: number, rate: number, done?: () => void) {
    const target = lines[at]
    if (!target) return
    setHeard(true)
    if (video) return player.playLine(target.start, target.end, rate, done)
    speech.speak(target.text, { rate, onEnd: done })
  }

  function go(to: number) {
    silence()
    setTyped('')
    setFailed(false)
    setHeard(false)
    setIndex(to)
  }

  async function check(answer: string) {
    if (!line || busy || !online) return
    setBusy(true)
    setFailed(false)
    try {
      const checked = await checkVideoLine(lesson.id, index, answer)
      if (checked.ok) {
        silence()
        // Asking for the answer is not a mistake: no sound.
        if (checked.correct) playSound('right')
        else if (answer.trim()) playSound('wrong')
        setResults((all) => ({ ...all, [index]: { ...checked, typed: answer.trim() } }))
      } else setFailed(true)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (typed.trim()) void check(typed)
  }

  async function remove() {
    try {
      if (!(await deleteVideo(lesson.id)).ok) return setRemoving('failed')
      router.push('/video')
    } catch {
      setRemoving('failed')
    }
  }

  if (!lines.length) return <MascotCard mood="sad" title={t.errors.transcript_empty} />

  const listenButtons = (at: number) => (
    <div className="flex gap-2">
      <button type="button" className="btn px-3" disabled={!canListen} onClick={() => listen(at, 1)}>
        <Volume2 aria-hidden="true" size={20} className="shrink-0" />
        {heard ? t.replay : t.play}
      </button>
      <button type="button" className="btn px-3" disabled={!canListen} onClick={() => listen(at, SLOW)}>
        <Turtle aria-hidden="true" size={20} className="shrink-0" />
        {t.slow}
      </button>
    </div>
  )

  const problems = (
    <>
      {!online && mode === 'dictation' && <Alert tone="offline">{t.offlineCheck}</Alert>}
      {failed && <Alert tone="error">{t.error}</Alert>}
    </>
  )

  return (
    <div className="grid items-start gap-x-6 gap-y-4 xl:grid-cols-2 xl:grid-rows-[auto_1fr]">
      <div className="flex min-w-0 flex-col gap-4">
        {hidden ? (
          <div className="card flex flex-col items-center gap-3 py-8 text-center">
            <Headphones aria-hidden="true" size={40} className="text-muted" />
            <p role="status" className="font-semibold text-balance">
              {t.videoHidden}
            </p>
            <button type="button" className="btn btn-sm btn-auto" onClick={() => hide(false)}>
              <Eye aria-hidden="true" size={18} />
              {t.showVideo}
            </button>
          </div>
        ) : (
          <div className="relative aspect-video overflow-hidden rounded-card border border-line bg-raised">
            {hydrated && online && (
              <iframe
                ref={frame}
                title={t.player}
                src={`${PLAYER_ORIGIN}/embed/${lesson.videoId}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(window.location.origin)}`}
                // YouTube refuses to play when it cannot see which site embeds it.
                referrerPolicy="strict-origin-when-cross-origin"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            )}
            {(!hydrated || (online && player.state === 'loading')) && (
              <p role="status" className="skeleton pointer-events-none absolute inset-0 grid place-items-center !rounded-none font-semibold text-muted">
                {t.loadingPlayer}
              </p>
            )}
          </div>
        )}

        {canHide && !hidden && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="flex min-w-0 items-start gap-2 text-sm text-muted">
              <Captions aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
              {t.wordsInPicture}
            </p>
            <button type="button" className="btn btn-sm btn-auto" onClick={() => hide(true)}>
              <EyeOff aria-hidden="true" size={18} />
              {t.hideVideo}
            </button>
          </div>
        )}

        {hydrated && !hidden && (!online || player.state === 'slow' || player.state === 'blocked') && (
          <Alert tone={online ? 'info' : 'offline'}>
            <p className="font-semibold">{!online ? t.offlinePlayer : player.state === 'blocked' ? t.blocked : t.slowPlayer}</p>
            <p>{speech.available === false ? t.noVoice : t.useVoice}</p>
            {online && (
              <a href={`https://www.youtube.com/watch?v=${lesson.videoId}`} target="_blank" rel="noreferrer" className="link">
                {t.watchOnYoutube}
                <SquareArrowOutUpRight aria-hidden="true" size={16} />
              </a>
            )}
          </Alert>
        )}

      </div>

      <div className="flex min-w-0 flex-col gap-4 xl:col-start-2 xl:row-span-2 xl:row-start-1">
        <Segmented
          label={t.modeLabel}
          value={mode}
          options={MODES}
          onChange={(next) => {
            silence()
            setMode(next)
            // Speaking has no line after the last one.
            if (next === 'speaking' && !line) setIndex(lines.length - 1)
          }}
        />

        {!line ? (
          <MascotCard mood="happy" title={t.doneTitle} live>
            <button type="button" className="btn btn-main btn-auto" onClick={() => go(0)}>
              <RotateCcw aria-hidden="true" size={20} />
              {t.restart}
            </button>
          </MascotCard>
        ) : mode === 'dictation' ? (
          <div className="card flex flex-col gap-4 sm:p-6">
            <Position text={t.position(index + 1, lines.length)} at={index} of={lines.length} tone={language} />
            {listenButtons(index)}
            {voice && !hidden && <p className="text-sm text-muted">{t.voicePlaying}</p>}

            {!result ? (
              <form onSubmit={submit} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1.5 font-semibold">
                  {t.input}
                  <input
                    className="input font-normal"
                    lang={lang}
                    value={typed}
                    onChange={(event) => setTyped(event.target.value)}
                    maxLength={600}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </label>
                {problems}
                <button type="submit" className="btn btn-main" disabled={busy || !online || !typed.trim()}>
                  {busy ? t.checking : t.check}
                </button>
                <div className="flex flex-wrap justify-between gap-x-2">
                  <button type="button" className="btn btn-ghost btn-sm btn-auto text-muted" disabled={busy || !online} onClick={() => check('')}>
                    <Eye aria-hidden="true" size={18} />
                    {t.giveUp}
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm btn-auto text-muted" disabled={busy} onClick={() => go(index + 1)}>
                    {t.skip}
                    <SkipForward aria-hidden="true" size={18} />
                  </button>
                </div>
              </form>
            ) : (
              <>
                <Feedback face ok={result.correct} title={result.correct ? t.correct : result.typed ? t.wrong : t.shown} headingRef={resultHeading}>
                  {!result.correct && result.typed && (
                    <>
                      <p className="[overflow-wrap:anywhere]">
                        <strong>{t.yours}</strong> <span lang={lang}>{result.typed}</span>
                      </p>
                      <h3 className="mt-3 font-semibold">{t.diff}</h3>
                      <Diff parts={result.parts} labels={t} lang={lang} />
                    </>
                  )}
                  <h3 className="mt-3 font-semibold">{t.answer}</h3>
                  <p lang={lang} className="text-2xl [overflow-wrap:anywhere]">
                    {result.expected}
                  </p>
                </Feedback>
                {problems}
                <button
                  type="button"
                  className="btn btn-main"
                  onClick={() => {
                    if (index === lines.length - 1) playSound('done')
                    go(index + 1)
                  }}
                >
                  {t.next}
                  <ChevronRight aria-hidden="true" size={22} />
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="card flex flex-col gap-4 sm:p-6">
            <Position text={t.position(index + 1, lines.length)} at={index} of={lines.length} tone={language} />
            <p lang={lang} data-testid="line" className={`rounded-btn p-4 text-2xl [overflow-wrap:anywhere] ${language === 'zh' ? 'bg-zh-soft' : 'bg-en-soft'}`}>
              {line.text}
            </p>
            {listenButtons(index)}
            {voice && <p className="text-sm text-muted">{t.voicePlaying}</p>}
            {/* A new line starts with no recording. */}
            <Recorder key={index} sample={canListen ? (then) => listen(index, 1, then) : undefined} />
            <div className="flex gap-2">
              <button type="button" className="btn" disabled={index === 0} onClick={() => go(index - 1)}>
                <ChevronLeft aria-hidden="true" size={20} className="shrink-0" />
                {t.previous}
              </button>
              <button type="button" className="btn" disabled={index >= lines.length - 1} onClick={() => go(index + 1)}>
                {t.following}
                <ChevronRight aria-hidden="true" size={20} className="shrink-0" />
              </button>
            </div>
            <p className="text-sm text-muted">{t.speakHint}</p>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <section aria-labelledby="transcript-title" className="card p-0">
          <div className="flex items-center justify-between gap-2 border-b border-line py-2 pr-2 pl-5">
            <h2 id="transcript-title" className="flex flex-wrap items-baseline gap-x-2">
              {t.transcript}
              <span className="text-sm font-normal text-muted">{t.transcriptCount(lines.length)}</span>
            </h2>
            {mode === 'dictation' && (
              <button type="button" className="btn btn-ghost btn-sm btn-auto" aria-pressed={reveal} onClick={() => setReveal(!reveal)}>
                {reveal ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
                {t.reveal}
              </button>
            )}
          </div>
          <ol className="max-h-[22rem] overflow-y-auto p-2">
            {lines.map((item, i) => {
              const open = mode === 'speaking' || reveal || Boolean(results[i])
              return (
                <li key={i}>
                  <button
                    type="button"
                    aria-current={i === index ? 'true' : undefined}
                    onClick={() => go(i)}
                    className={`flex min-h-11 w-full cursor-pointer items-start gap-3 rounded-[10px] px-3 py-2 text-left transition-colors ${
                      i === index ? 'bg-brand-soft text-brand-ink' : 'hover:bg-raised'
                    }`}
                  >
                    <span className={`mt-0.5 w-10 shrink-0 text-sm font-semibold tabular-nums ${i === index ? '' : 'text-muted'}`}>{clock(item.start)}</span>
                    {open ? (
                      <span lang={lang} className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        {item.text}
                      </span>
                    ) : (
                      <span className={`min-w-0 flex-1 ${i === index ? '' : 'text-muted'}`}>{t.hiddenLine}</span>
                    )}
                    {results[i] && (
                      <span className={`mt-0.5 flex shrink-0 items-center ${results[i].correct ? 'text-ok' : 'text-muted'}`}>
                        <Check aria-hidden="true" size={18} strokeWidth={3} />
                        <span className="sr-only">{t.checkedMark}</span>
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ol>
        </section>

        {removing === 'no' ? (
          <button type="button" className="btn btn-ghost btn-sm btn-auto self-start text-danger" onClick={() => setRemoving('asking')}>
            <Trash2 aria-hidden="true" size={18} />
            {t.remove}
          </button>
        ) : (
          <div role="group" aria-label={t.remove} className="card flex flex-col gap-3">
            <p className="font-semibold">{t.removeConfirm}</p>
            {removing === 'failed' && <Alert tone="error">{t.removeFailed}</Alert>}
            <div className="flex gap-2">
              <button type="button" className="btn btn-danger btn-sm" disabled={!online} onClick={remove}>
                {t.removeYes}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setRemoving('no')}>
                {t.removeNo}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
