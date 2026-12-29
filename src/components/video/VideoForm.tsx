'use client'

import { CircleCheck, FileUp, ListOrdered } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Segmented } from '@/components/audio/kit'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { videoText as t } from '@/i18n/video'
import { parseTranscript, TRANSCRIPT_LIMITS, videoId } from '@/modules/video/transcript'
import { saveVideo, type VideoProblem } from '@/server/video/actions'
import { Thumb } from './Thumb'

const LANGUAGES = [
  { value: 'en', label: t.languages.en },
  { value: 'zh', label: t.languages.zh },
] as const

export function VideoForm({ address: firstAddress, language: firstLanguage }: { address: string; language: LanguageCode }) {
  const router = useRouter()
  const online = useOnline()
  const hydrated = useHydrated()
  const [address, setAddress] = useState(firstAddress)
  const [title, setTitle] = useState('')
  const [language, setLanguage] = useState<LanguageCode>(firstLanguage)
  const [transcript, setTranscript] = useState('')
  const [fileNote, setFileNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [problem, setProblem] = useState<VideoProblem | null>(null)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const id = videoId(address)
  const parsed = transcript.trim() ? parseTranscript(transcript) : null
  const wrong = (...reasons: VideoProblem[]) => (problem && reasons.includes(problem) ? true : undefined)

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0]
    event.target.value = ''
    if (!chosen) return
    if (chosen.size > TRANSCRIPT_LIMITS.input) return setFileNote({ ok: false, text: t.fileTooBig })
    try {
      const text = await chosen.text()
      if (text.length > TRANSCRIPT_LIMITS.input) return setFileNote({ ok: false, text: t.fileTooBig })
      setTranscript(text)
      setProblem(null)
      setFileNote({ ok: true, text: t.fileRead(chosen.name) })
      if (!title.trim()) setTitle(chosen.name.replace(/\.[^.]+$/, '').slice(0, 120))
    } catch {
      setFileNote({ ok: false, text: t.fileFailed })
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy || !online) return
    // The same checks run again on the server; these only save a round trip.
    if (!id) return setProblem('address')
    if (!title.trim()) return setProblem('title')
    if (!transcript.trim()) return setProblem('transcript_empty')
    setBusy(true)
    setProblem(null)
    try {
      const result = await saveVideo({ address, title, language, transcript })
      if (result.ok) return router.push(`/video/${result.id}`)
      setProblem(result.reason)
    } catch {
      setProblem('failed')
    }
    setBusy(false)
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <form onSubmit={submit} className="card flex flex-col gap-5 sm:p-6" noValidate>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label htmlFor="video-address" className="font-semibold">
              {t.addressLabel}
            </label>
            <input
              id="video-address"
              type="text"
              inputMode="url"
              className="input"
              value={address}
              maxLength={500}
              placeholder={t.addressHint}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={wrong('address')}
              aria-describedby="video-address-note"
              onChange={(event) => setAddress(event.target.value)}
            />
            <p id="video-address-note" role="status" className="flex min-h-6 items-center gap-1.5 text-sm font-semibold text-ok">
              {id && (
                <>
                  <CircleCheck aria-hidden="true" size={18} />
                  {t.goodAddress}
                </>
              )}
            </p>
          </div>
          {id && <Thumb videoId={id} language={language} className="w-full sm:mt-7 sm:w-40" />}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="video-title" className="font-semibold">
            {t.titleLabel}
          </label>
          <input
            id="video-title"
            className="input"
            value={title}
            maxLength={120}
            autoComplete="off"
            aria-invalid={wrong('title')}
            aria-describedby="video-title-hint"
            onChange={(event) => setTitle(event.target.value)}
          />
          <p id="video-title-hint" className="text-sm text-muted">
            {t.titleHint}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="font-semibold">
            {t.languageLabel}
          </p>
          <Segmented label={t.languageLabel} value={language} options={LANGUAGES} onChange={setLanguage} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="video-transcript" className="font-semibold">
            {t.transcriptLabel}
          </label>
          <textarea
            id="video-transcript"
            className="input font-mono text-base"
            rows={8}
            value={transcript}
            maxLength={TRANSCRIPT_LIMITS.input}
            spellCheck={false}
            aria-invalid={wrong('transcript_empty', 'transcript_no_times', 'transcript_long')}
            aria-describedby="video-transcript-hint video-transcript-count"
            onChange={(event) => {
              setTranscript(event.target.value)
              setFileNote(null)
            }}
          />
          <p id="video-transcript-hint" className="text-sm text-muted">
            {t.transcriptHint}
          </p>
          <p id="video-transcript-count" role="status" className={`min-h-6 text-sm font-semibold ${parsed?.ok ? 'text-ok' : 'text-danger'}`}>
            {parsed ? (parsed.ok ? t.preview(parsed.lines.length) : parsed.reason === 'no_times' ? t.previewTimes : '') : ''}
          </p>
          <input ref={file} type="file" name="transcript-file" accept=".srt,.vtt,.txt,text/vtt,text/plain" hidden onChange={readFile} />
          <button type="button" className="btn btn-sm btn-auto self-start" disabled={!hydrated} onClick={() => file.current?.click()}>
            <FileUp aria-hidden="true" size={18} />
            {t.file}
          </button>
          {fileNote && (
            <p role="status" className={`text-sm font-semibold ${fileNote.ok ? 'text-ok' : 'text-danger'}`}>
              {fileNote.text}
            </p>
          )}
        </div>

        {!online && <Alert tone="offline">{t.offline}</Alert>}
        {problem && <Alert tone="error">{t.errors[problem]}</Alert>}
        <button type="submit" className="btn btn-main" disabled={busy || !online || !hydrated}>
          {busy ? t.creating : t.create}
        </button>
      </form>

      <aside aria-labelledby="guide-title" className="card -order-1 border-en/40 bg-en-soft lg:order-none">
        <h2 id="guide-title" className="flex items-center gap-2">
          <ListOrdered aria-hidden="true" size={22} className="shrink-0 text-en" />
          {t.guideTitle}
        </h2>
        <ol className="mt-3 flex flex-col gap-3">
          {t.guide.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-en text-sm font-bold text-on-solid">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-muted">{t.guideNote}</p>
      </aside>
    </div>
  )
}
