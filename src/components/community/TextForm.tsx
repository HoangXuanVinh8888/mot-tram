'use client'

import { Send } from 'lucide-react'
import { useId, useState } from 'react'
import { communityText as t } from '@/i18n/community'
import type { ActionResult } from '@/server/community/common'
import { createComment, createPost } from '@/server/community/actions'
import { Avatar } from './Avatar'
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

export function PostComposer({ max, avatar }: { max: number; avatar: string }) {
  const [visibility, setVisibility] = useState('friends')
  const draft = useDraft((text) => createPost(text, visibility))
  return (
    <form onSubmit={draft.submit} className="card flex flex-col gap-3 p-4">
      <Problem error={draft.error} online={draft.online} />
      <div className="flex items-start gap-3">
        <Avatar avatar={avatar} size={44} className="max-[359px]:hidden" />
        <div className="min-w-0 flex-1">
          <label htmlFor="post" className="sr-only">
            {t.feed.write}
          </label>
          <textarea
            id="post"
            className={`${area} !min-h-20`}
            placeholder={t.feed.write}
            maxLength={max}
            value={draft.text}
            onChange={(e) => draft.setText(e.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <label className="flex min-w-0 flex-1 basis-48 items-center gap-2 text-sm font-medium text-muted">
          <span className="shrink-0">{t.feed.audience}</span>
          <select className="input !h-11 !w-auto min-w-0 flex-1 !text-base font-normal text-ink" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
            <option value="friends">{t.feed.friends}</option>
            <option value="everyone">{t.feed.everyone}</option>
          </select>
        </label>
        <button type="submit" className="btn btn-main btn-auto min-w-28 max-[400px]:w-full" disabled={!draft.ready || !draft.text.trim()}>
          <Send aria-hidden="true" size={18} />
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
      <label htmlFor={id} className="sr-only">
        {t.feed.comment}
      </label>
      <div className="flex items-start gap-2">
        <textarea
          id={id}
          rows={1}
          className={`${area} !min-h-[46px]`}
          placeholder={t.feed.comment}
          maxLength={max}
          value={draft.text}
          onChange={(e) => draft.setText(e.target.value)}
        />
        <button type="submit" className={`${small} shrink-0`} disabled={!draft.ready || !draft.text.trim()}>
          {draft.pending ? t.pending : t.feed.send}
        </button>
      </div>
    </form>
  )
}
