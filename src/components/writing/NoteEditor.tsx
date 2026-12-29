'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { writingText as t } from '@/i18n/writing'
import { writingLength } from '@/modules/scripts/count'
import { buildAiRequest, type PromptMistake } from '@/modules/scripts/prompt'
import { deleteNote, saveNote } from '@/server/notes/actions'
import { CopyForAi } from './CopyForAi'

type Fields = { title: string; prompt: string; body: string }

export type EditorProps = {
  /** A plain note has no word count and no request for a chatbot. */
  kind: 'note' | 'writing' | 'script'
  language: 'en' | 'zh'
  level: string
  /** Keeps one person's drafts apart from another's on a shared device. */
  userId: string
  id?: string
  /** What is saved, or what a new one starts with. */
  initial: Fields
  /** Which new draft this is, such as a topic id. */
  slot?: string
  /** Where the list lives; saved notes open at `${listPath}/<id>`. */
  listPath: string
  labels: { title: string; prompt: string; body: string }
  /** A script's situation is the person's to change; a writing task is not. */
  promptEditable?: boolean
  starters?: readonly string[]
  phrases?: readonly (readonly [string, string])[]
  checklist?: readonly string[]
  mistakes?: PromptMistake[]
}

export function NoteEditor(props: EditorProps) {
  // The draft lives in this browser, so the editor only starts once we are in it.
  return useHydrated() ? <Editor {...props} /> : <p role="status">…</p>
}

const same = (a: Fields, b: Fields) => a.title === b.title && a.prompt === b.prompt && a.body === b.body

function readDraft(key: string, initial: Fields): Fields | null {
  try {
    const draft = JSON.parse(localStorage.getItem(key) ?? 'null') as Fields | null
    if (!draft || [draft.title, draft.prompt, draft.body].some((value) => typeof value !== 'string')) return null
    return same(draft, initial) ? null : draft
  } catch {
    return null
  }
}

function writeDraft(key: string, fields: Fields | null) {
  try {
    if (fields) localStorage.setItem(key, JSON.stringify(fields))
    else localStorage.removeItem(key)
  } catch {
    // Storage full or blocked: the text is still on screen.
  }
}

function Editor(props: EditorProps) {
  const { kind, language, level, id, initial, listPath, labels, mistakes = [] } = props
  const key = `mot-tram:draft:${props.userId}:${kind}:${id ?? `new-${language}-${props.slot ?? ''}`}`
  const router = useRouter()
  const online = useOnline()
  const [draft] = useState(() => readDraft(key, initial))
  const [restored, setRestored] = useState(draft !== null)
  const [saved, setSaved] = useState(initial)
  const [fields, setFields] = useState(draft ?? initial)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  function change(patch: Partial<Fields>) {
    const next = { ...fields, ...patch }
    setFields(next)
    setStatus('idle')
    writeDraft(key, same(next, saved) ? null : next)
  }

  const insert = (text: string) => change({ body: fields.body && !fields.body.endsWith('\n') ? `${fields.body}\n${text}` : fields.body + text })

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!online || status === 'saving') return
    if (!fields.title.trim()) return setError(t.errors.invalid)
    setError(null)
    setStatus('saving')
    const sent = fields
    try {
      const result = await saveNote({ kind, id, language, ...sent })
      if (!result.ok) {
        setStatus('idle')
        return setError(t.errors[result.reason])
      }
      writeDraft(key, null)
      setSaved(sent)
      setRestored(false)
      setStatus('saved')
      if (!id) router.replace(`${listPath}/${result.id}`)
    } catch {
      setStatus('idle')
      setError(t.errors.failed)
    }
  }

  async function remove() {
    if (!id) return
    setError(null)
    try {
      if (!(await deleteNote(kind, id)).ok) return setError(t.removeFailed)
      writeDraft(key, null)
      router.push(`${listPath}?ngon=${language}`)
    } catch {
      setError(t.removeFailed)
    }
  }

  const foreign = kind === 'note' ? undefined : language === 'en' ? 'en' : 'zh-Hans'
  const length = writingLength(fields.body, language)
  const chip = 'min-h-11 rounded border-[3px] border-ink bg-white px-3 py-1 text-left cursor-pointer hover:bg-ink hover:text-white'

  return (
    <div className="flex flex-col gap-4">
      {restored && (
        <Alert tone="info">
          <p>{t.restored}</p>
          <button
            type="button"
            className="link"
            onClick={() => {
              setFields(saved)
              setRestored(false)
              writeDraft(key, null)
            }}
          >
            {t.discard}
          </button>
        </Alert>
      )}

      <form onSubmit={save} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 font-semibold">
          {labels.title}
          <input className="input font-normal" value={fields.title} maxLength={120} onChange={(e) => change({ title: e.target.value })} />
        </label>
        {props.promptEditable ? (
          <label className="flex flex-col gap-1.5 font-semibold">
            {labels.prompt}
            <textarea
              className="rounded border-[3px] border-ink bg-white p-3 font-normal"
              rows={3}
              maxLength={1000}
              value={fields.prompt}
              onChange={(e) => change({ prompt: e.target.value })}
            />
          </label>
        ) : (
          fields.prompt && (
            <p>
              <strong>{labels.prompt}: </strong>
              {fields.prompt}
            </p>
          )
        )}

        {[
          { heading: t.starters, list: props.starters?.map((s) => [s, ''] as const) },
          { heading: t.phrases, list: props.phrases },
        ].map(
          ({ heading, list }) =>
            list && (
              <details key={heading} className="rounded border-[3px] border-ink bg-white px-3">
                <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{heading}</summary>
                <ul className="flex flex-col gap-2 pb-3">
                  {list.map(([text, meaning]) => (
                    <li key={text}>
                      <button type="button" className={`${chip} w-full`} onClick={() => insert(text)}>
                        <span lang={foreign} className="block text-lg">
                          {text}
                        </span>
                        {meaning && <span className="block text-sm">{meaning}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            ),
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="note-body" className="font-semibold">
            {labels.body}
          </label>
          <textarea
            id="note-body"
            lang={foreign}
            className="rounded border-[3px] border-ink bg-white p-3 text-lg"
            rows={10}
            maxLength={10000}
            value={fields.body}
            onChange={(e) => change({ body: e.target.value })}
            aria-describedby="note-count"
          />
          <p id="note-count" className="text-sm text-muted">
            {kind !== 'note' && `${language === 'en' ? t.words(length) : t.characters(length)}. `}
            {t.draftNote}
          </p>
        </div>

        {!online && <Alert tone="offline">{t.offline}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
        <button type="submit" className="btn btn-main" disabled={!online || status === 'saving'}>
          {status === 'saving' ? t.saving : t.save}
        </button>
        <p role="status" className="font-semibold empty:hidden">
          {status === 'saved' ? t.savedNow : ''}
        </p>
      </form>

      {props.checklist && (
        <fieldset>
          <legend className="text-xl font-bold">{t.checklist}</legend>
          {props.checklist.map((item) => (
            <label key={item} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" className="h-5 w-5 shrink-0 accent-black" />
              {item}
            </label>
          ))}
        </fieldset>
      )}

      {kind !== 'note' && (
        <CopyForAi
          build={() => buildAiRequest({ kind, language, level, title: fields.title, task: fields.prompt, text: fields.body, mistakes })}
        />
      )}

      {id &&
        (confirming ? (
          <div role="group" aria-label={t.remove} className="flex flex-col gap-2">
            <p className="font-semibold">{t.removeConfirm}</p>
            <button type="button" className="btn" onClick={remove} disabled={!online}>
              {t.removeYes}
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              {t.removeNo}
            </button>
          </div>
        ) : (
          <button type="button" className="link self-start text-red" onClick={() => setConfirming(true)}>
            {t.remove}
          </button>
        ))}
    </div>
  )
}
