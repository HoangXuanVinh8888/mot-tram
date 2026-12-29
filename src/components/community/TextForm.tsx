'use client'

import { useId, useState } from 'react'
import { communityText as t } from '@/i18n/community'
import type { ActionResult } from '@/server/community/common'
import { createComment, createPost } from '@/server/community/actions'
import { Problem } from './Problem'
import { area, small } from './styles'
import { useAction } from './useAction'

/** What was typed stays until the server has it. */
function useDraft(send: (text: string) => Promise<ActionResult>) {
  const action = useAction()
  const [text, setText] = useState('')
  return {
    ...action,
    text,
    setText,
    submit: (event: React.FormEvent) => {
      event.preventDefault()
      if (text.trim()) action.run(() => send(text), () => setText(''))
    },
  }
}

export function PostComposer({ max }: { max: number }) {
  const [visibility, setVisibility] = useState('friends')
  const draft = useDraft((text) => createPost(text, visibility))
  return (
    <form onSubmit={draft.submit} className="flex flex-col gap-3">
      <Problem error={draft.error} online={draft.online} />
      <label htmlFor="post" className="font-semibold">
        {t.feed.write}
      </label>
      <textarea id="post" className={area} maxLength={max} value={draft.text} onChange={(e) => draft.setText(e.target.value)} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col font-semibold">
          {t.feed.audience}
          <select className="input" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
            <option value="friends">{t.feed.friends}</option>
            <option value="everyone">{t.feed.everyone}</option>
          </select>
        </label>
        <button type="submit" className="btn btn-main !w-auto min-w-32 grow" disabled={!draft.ready || !draft.text.trim()}>
          {draft.pending ? t.pending : t.feed.submit}
        </button>
      </div>
    </form>
  )
}

export function CommentForm({ postId, max }: { postId: string; max: number }) {
  const id = useId()
  const draft = useDraft((text) => createComment(postId, text))
  return (
    <form onSubmit={draft.submit} className="flex flex-col gap-2">
      <Problem error={draft.error} />
      <label htmlFor={id} className="font-semibold">
        {t.feed.comment}
      </label>
      <div className="flex items-start gap-2">
        <textarea id={id} rows={2} className={`${area} !min-h-14`} maxLength={max} value={draft.text} onChange={(e) => draft.setText(e.target.value)} />
        <button type="submit" className={`${small} shrink-0`} disabled={!draft.ready || !draft.text.trim()}>
          {draft.pending ? t.pending : t.feed.send}
        </button>
      </div>
    </form>
  )
}
