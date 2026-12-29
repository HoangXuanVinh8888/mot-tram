'use client'

import { useRef } from 'react'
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
          {t.stop}
        </button>
      ) : (
        <button type="button" className="btn btn-main" onClick={start} disabled={state === 'asking'}>
          {url ? t.recordAgain : t.record}
        </button>
      )}
      <p role="status" className="font-semibold empty:hidden">
        {state === 'asking' ? t.asking : state === 'recording' ? t.recording : ''}
      </p>
      {error && <Alert tone="error">{t.mic[error]}</Alert>}
      {url && state !== 'recording' && (
        <>
          <audio ref={audio} controls src={url} aria-label={t.yours} className="w-full" />
          {sample && (
            <button type="button" className="btn" onClick={() => sample(() => void audio.current?.play())}>
              {t.both}
            </button>
          )}
        </>
      )}
      <p className="text-sm text-muted">{t.local}</p>
    </div>
  )
}
