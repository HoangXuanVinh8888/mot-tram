'use client'

import { Lock, Mic, Repeat, Square } from 'lucide-react'
import { useRef } from 'react'
import { Note } from '@/components/audio/kit'
import { Alert } from '@/components/ui/Alert'
import { speakingText as t } from '@/i18n/speaking'
import { useRecorder } from './useRecorder'

type Props = {
  /** Plays the model sentence, then calls `then`. Absent when there is no voice. */
  sample?: (then: () => void) => void
}

export function Recorder({ sample }: Props) {
  const { state, url, error, start, stop } = useRecorder()
  const audio = useRef<HTMLAudioElement>(null)

  return (
    <div className="flex flex-col gap-3">
      {state === 'recording' ? (
        <button type="button" className="btn btn-main" onClick={stop}>
          <Square aria-hidden="true" size={18} fill="currentColor" className="shrink-0" />
          {t.stop}
        </button>
      ) : (
        <button type="button" className="btn btn-main" onClick={start} disabled={state === 'asking'}>
          <Mic aria-hidden="true" size={22} className="shrink-0" />
          {url ? t.recordAgain : t.record}
        </button>
      )}
      <p role="status" className="flex items-center justify-center gap-2 font-semibold empty:hidden">
        {state === 'recording' && <span aria-hidden="true" className="size-3 shrink-0 animate-pulse rounded-full bg-danger" />}
        {state === 'asking' ? t.asking : state === 'recording' ? t.recording : ''}
      </p>
      {error && <Alert tone="error">{t.mic[error]}</Alert>}
      {url && state !== 'recording' && (
        <div className="flex flex-col gap-3 rounded-btn bg-raised p-3">
          <audio ref={audio} controls src={url} aria-label={t.yours} className="w-full" />
          {sample && (
            <button type="button" className="btn btn-sm" onClick={() => sample(() => void audio.current?.play())}>
              <Repeat aria-hidden="true" size={18} className="shrink-0" />
              {t.both}
            </button>
          )}
        </div>
      )}
      <Note icon={Lock}>{t.local}</Note>
    </div>
  )
}
