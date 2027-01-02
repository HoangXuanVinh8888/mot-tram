'use client'

import { useState, type FormEvent } from 'react'
import { AnnouncementCard } from '@/components/home/Announcements'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { ANNOUNCEMENT_LIMITS } from '@/config/admin'
import { adminText as t } from '@/i18n/admin'
import { checkAnnouncement } from '@/modules/admin/checks'
import type { AdminError } from '@/server/quan-tri/common'
import { sendAnnouncement } from '@/server/quan-tri/announcement-actions'
import { errorText } from './AdminButton'

const EMPTY = { title: '', body: '' }

function Count({ id, used, max }: { id: string; used: number; max: number }) {
  return (
    <p id={id} className={`text-sm tabular-nums ${used > max ? 'font-semibold text-danger' : 'text-muted'}`}>
      {t.count(used, max)}
    </p>
  )
}

export function AnnouncementForm() {
  const [draft, setDraft] = useState(EMPTY)
  const [asking, setAsking] = useState(false)
  const [sent, setSent] = useState(false)
  const [problems, setProblems] = useState<ReturnType<typeof checkAnnouncement>['problems']>({ title: undefined, body: undefined })
  const { run, pending, error, ready } = useAction<AdminError>()
  const checked = checkAnnouncement(draft)
  const change = (next: typeof draft) => {
    setDraft(next)
    setAsking(false)
    setSent(false)
  }
  const message = (problem: 'required' | 'too_long' | undefined) => (problem === 'required' ? t.required : problem ? t.tooLong : undefined)

  const ask = (event: FormEvent) => {
    event.preventDefault()
    setProblems(checked.problems)
    setAsking(checked.ok)
  }
  const send = () =>
    run(
      () => sendAnnouncement(draft),
      () => {
        setDraft(EMPTY)
        setAsking(false)
        setSent(true)
      },
    )

  return (
    <form onSubmit={ask} noValidate className="card flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ann-title" className="font-semibold">
          {t.announce.heading}
        </label>
        <input
          id="ann-title"
          className="input"
          value={draft.title}
          aria-invalid={problems.title ? true : undefined}
          aria-describedby="ann-title-count"
          onChange={(e) => change({ ...draft, title: e.target.value })}
        />
        <div className="flex flex-wrap justify-between gap-x-3">
          <p className="font-semibold text-danger">{message(problems.title)}</p>
          <Count id="ann-title-count" used={[...checked.value.title].length} max={ANNOUNCEMENT_LIMITS.title} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ann-body" className="font-semibold">
          {t.announce.body}
        </label>
        <textarea
          id="ann-body"
          className="input !h-auto py-2.5"
          rows={5}
          value={draft.body}
          aria-invalid={problems.body ? true : undefined}
          aria-describedby="ann-body-count ann-body-hint"
          onChange={(e) => change({ ...draft, body: e.target.value })}
        />
        <div className="flex flex-wrap justify-between gap-x-3">
          <p className="font-semibold text-danger">{message(problems.body)}</p>
          <Count id="ann-body-count" used={[...checked.value.body].length} max={ANNOUNCEMENT_LIMITS.body} />
        </div>
        <p id="ann-body-hint" className="text-sm text-muted">
          {t.announce.bodyHint}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">{t.announce.preview}</h3>
        {checked.value.title || checked.value.body ? (
          <div className="rounded-card bg-canvas p-3" inert>
            <AnnouncementCard item={{ id: 'preview', ...checked.value }} preview />
          </div>
        ) : (
          <p className="text-muted">{t.announce.previewEmpty}</p>
        )}
      </div>

      <Problem online message={errorText(error)} />
      {sent && (
        <p role="status" className="font-semibold text-ok">
          {t.announce.sentOk}
        </p>
      )}
      {asking ? (
        <div role="group" aria-label={t.announce.send} className="flex flex-col gap-3 rounded-btn bg-raised p-3.5">
          <p className="font-medium">{t.announce.confirm}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-main btn-auto btn-sm" disabled={!ready} onClick={send}>
              {pending ? t.pending : t.announce.sendYes}
            </button>
            <button type="button" autoFocus className="btn btn-ghost btn-auto btn-sm" onClick={() => setAsking(false)}>
              {t.cancel}
            </button>
          </div>
        </div>
      ) : (
        <button type="submit" className="btn btn-auto btn-sm self-start" disabled={!ready}>
          {t.announce.send}
        </button>
      )}
    </form>
  )
}
