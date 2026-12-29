'use client'

import { Camera, Check, ImagePlus, Lock, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from 'react'
import { MascotCard, Note } from '@/components/audio/kit'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { VISION } from '@/config/vision'
import { visionText as t } from '@/i18n/vision'
import type { ObjectLabel } from '@/modules/vision/labels'
import { letterbox, toPhoto, type Box, type Letterbox } from '@/modules/vision/letterbox'
import { saveCard, type SaveResult } from '@/server/vision/actions'
import { ConfirmCard } from './ConfirmCard'
import { cardPicture, modelInput, openPhoto } from './photo'
import { SavedCard } from './SavedCard'
import { useDetector } from './useDetector'

type Photo = { id: number; canvas: HTMLCanvasElement; url: string; fit: Letterbox }
type Saved = Extract<SaveResult, { status: 'saved' }>

/** The whole photo, for something the model did not point at. */
const WHOLE = -1
const megabytes = (bytes: number) => Math.round(bytes / 1_000_000)

export function Chup({ labels, languages }: { labels: ObjectLabel[]; languages: LanguageCode[] }) {
  const hydrated = useHydrated()
  const online = useOnline()
  const { state, detect } = useDetector()
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [opening, setOpening] = useState(false)
  const [badPhoto, setBadPhoto] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const [saved, setSaved] = useState<Record<number, Saved>>({})
  const camera = useRef<HTMLInputElement>(null)
  const files = useRef<HTMLInputElement>(null)
  const photoCount = useRef(0)

  const byIndex = useMemo(() => new Map(labels.map((label) => [label.index, label])), [labels])
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo])

  const look = (chosen: Photo) => detect(modelInput(chosen.canvas).pixels, [...byIndex.keys()])

  async function open(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // So that choosing the same file again still counts.
    event.target.value = ''
    if (!file) return
    setOpening(true)
    setBadPhoto(false)
    try {
      const canvas = await openPhoto(file)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
      if (!blob) throw new Error('no picture')
      const next: Photo = { id: ++photoCount.current, canvas, url: URL.createObjectURL(blob), fit: letterbox(canvas, VISION.inputSize) }
      setPhoto(next)
      setPicked(null)
      setSaved({})
      look(next)
    } catch {
      setBadPhoto(true)
    } finally {
      setOpening(false)
    }
  }

  const objects =
    photo && state.step === 'done'
      ? state.detections.map((detection) => ({
          box: toPhoto(detection.box, photo.fit, photo.canvas),
          guesses: detection.guesses.flatMap((guess) => byIndex.get(guess.classIndex) ?? []),
        }))
      : []
  const searching = state.step === 'loading' || state.step === 'running'
  const selected = picked ?? (objects.length ? 0 : WHOLE)
  const current = selected === WHOLE ? null : objects[selected]
  const done = saved[selected]

  async function save(fields: Record<string, string>, box: Box | null): Promise<Extract<SaveResult, { status: 'error' }>['code'] | null> {
    if (!photo) return 'photo'
    const key = selected
    let picture: Blob
    try {
      picture = await cardPicture(photo.canvas, box)
    } catch {
      return 'photo'
    }
    const data = new FormData()
    data.set('photo', picture)
    for (const [name, value] of Object.entries(fields)) data.set(name, value)
    try {
      const result = await saveCard(data)
      if (result.status === 'error') return result.code
      setSaved((all) => ({ ...all, [key]: result }))
      return null
    } catch {
      return 'unavailable'
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {!online && <Alert tone="offline">{t.offline}</Alert>}

      <div className="card flex flex-col gap-3 sm:p-6">
        <input ref={camera} type="file" name="camera" accept="image/*" capture="environment" onChange={open} hidden />
        <input ref={files} type="file" name="file" accept="image/*" onChange={open} hidden />
        <button type="button" className={`btn ${photo ? '' : 'btn-main'}`} disabled={!hydrated || opening} onClick={() => camera.current?.click()}>
          <Camera aria-hidden="true" size={22} className="shrink-0" />
          {photo ? t.another : t.take}
        </button>
        <button type="button" className="btn" disabled={!hydrated || opening} onClick={() => files.current?.click()}>
          <ImagePlus aria-hidden="true" size={20} className="shrink-0" />
          {t.choose}
        </button>
        <Note icon={Lock}>{t.privacy}</Note>
      </div>

      {opening && (
        <p role="status" className="text-center font-semibold">
          {t.reading}
        </p>
      )}
      {badPhoto && <Alert tone="error">{t.badPhoto}</Alert>}
      {!photo && !opening && <MascotCard mood="hello" title={t.empty} />}

      {photo && (
        <>
          <div className="relative self-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- a blob that exists only on this device */}
            <img src={photo.url} alt={t.photoAlt} className="block max-h-[70vh] max-w-full rounded-[14px] border border-line bg-surface" />
            {/* Pointer shortcuts only: the list below is the way in for keyboards and screen readers. */}
            <div aria-hidden="true" className="absolute inset-[3px]">
              {objects
                .map((object, number) => ({ ...object, number }))
                // Small boxes are drawn last so they stay reachable inside big ones.
                .sort((a, b) => b.box.width * b.box.height - a.box.width * a.box.height)
                .map(({ box, number }) => (
                  <button
                    key={number}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setPicked(number)}
                    className={`absolute flex min-h-11 min-w-11 cursor-pointer items-start justify-start border-[3px] outline-2 outline-white ${
                      selected === number ? 'border-brand' : 'border-dashed border-black'
                    }`}
                    style={{
                      left: `${(box.x / photo.canvas.width) * 100}%`,
                      top: `${(box.y / photo.canvas.height) * 100}%`,
                      width: `${(box.width / photo.canvas.width) * 100}%`,
                      height: `${(box.height / photo.canvas.height) * 100}%`,
                    }}
                  >
                    <span className={`grid size-7 place-items-center font-bold ${selected === number ? 'bg-brand text-on-brand' : 'bg-white text-black'}`}>
                      {number + 1}
                    </span>
                  </button>
                ))}
            </div>
          </div>

          {state.step === 'loading' && (
            <div role="status" className="card">
              <p className="mb-2 font-semibold">{t.downloading(megabytes(state.bytes), megabytes(VISION.downloadBytes))}</p>
              <div aria-hidden="true" className="progress" style={{ '--value': `${Math.min(100, (state.bytes / VISION.downloadBytes) * 100)}%` } as CSSProperties} />
            </div>
          )}
          {state.step === 'running' && (
            <p role="status" className="skeleton p-4 text-center font-semibold">
              {t.detecting}
            </p>
          )}
          {state.step === 'failed' && (
            <Alert tone="error">
              <p className="mb-2">{online ? t.modelFailed : t.modelOffline}</p>
              <button type="button" className="btn btn-sm btn-auto" onClick={() => look(photo)}>
                <RotateCcw aria-hidden="true" size={18} className="shrink-0" />
                {t.retry}
              </button>
            </Alert>
          )}

          {state.step === 'done' && (
            <p role="status" className="font-semibold">
              {objects.length ? t.found(objects.length) : t.nothing}
            </p>
          )}
          {objects.length > 0 && (
            <ol aria-label={t.listTitle} className="flex flex-col gap-1 rounded-btn bg-raised p-1">
              {[...objects.keys(), WHOLE].map((number) => (
                <li key={number}>
                  <button
                    type="button"
                    aria-pressed={selected === number}
                    onClick={() => setPicked(number)}
                    className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[10px] border px-3 text-left font-semibold transition-colors ${selected === number ? 'border-brand bg-brand-soft text-brand-ink' : 'border-transparent hover:bg-surface'}`}
                  >
                    {number === WHOLE ? (
                      t.wholePhoto
                    ) : (
                      <>
                        <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-sm font-bold text-ink">
                          {number + 1}
                        </span>
                        {t.boxName(number + 1, objects[number]!.guesses[0]?.vi ?? '')}
                      </>
                    )}
                    {saved[number] && (
                      <span className="ml-auto flex shrink-0 items-center gap-1 text-sm text-ok">
                        <Check aria-hidden="true" size={16} strokeWidth={3} />
                        {t.savedMark}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ol>
          )}

          {!searching &&
            (done ? (
              <SavedCard key={`${photo.id}:${selected}`} meaning={done.meaning} cards={done.cards} />
            ) : (
              <ConfirmCard
                key={`${photo.id}:${selected}:${state.step}`}
                guesses={current?.guesses ?? []}
                labels={labels}
                languages={languages}
                online={online}
                focusOnMount={picked !== null}
                onSave={(fields) => save(fields, current?.box ?? null)}
              />
            ))}
        </>
      )}
    </div>
  )
}
