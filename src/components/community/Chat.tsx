'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { COMMUNITY } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { olderMessages, pollChat, sendMessage } from '@/server/community/chat'
import type { Message } from '@/server/community/messages'
import { Problem } from './Problem'
import { ReportButton } from './ReportButton'
import { area, small, userText } from './styles'
import { useAction } from './useAction'

type Props = { other: string; name: string; initial: Message[]; more: boolean; canSend: boolean; timezone: string }

function merge(old: Message[], fresh: Message[]): Message[] {
  const byId = new Map([...old, ...fresh].map((m) => [m.id, m]))
  return [...byId.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
}

export function Chat({ other, name, initial, more, canSend, timezone }: Props) {
  const router = useRouter()
  const [messages, setMessages] = useState(initial)
  const [hasOlder, setHasOlder] = useState(more)
  const [allowed, setAllowed] = useState(canSend)
  const [draft, setDraft] = useState('')
  const { run, pending, error, online, ready } = useAction()
  const older = useAction()
  /** The text of a try that got no answer. */
  const lost = useRef<string | null>(null)
  const polling = useRef(false)
  const log = useRef<HTMLOListElement>(null)
  const stickToBottom = useRef(true)

  const poll = useCallback(async () => {
    if (polling.current || document.visibilityState !== 'visible' || !navigator.onLine) return
    polling.current = true
    try {
      const state = await pollChat(other)
      if (state) {
        setMessages((old) => merge(old, state.messages))
        setAllowed(state.canSend)
        // Clears the unread mark beside "Tin nhắn".
        if (state.marked > 0) router.refresh()
      }
    } catch {
      // The next round tries again; the offline notice covers a lost network.
    } finally {
      polling.current = false
    }
  }, [other, router])

  useEffect(() => {
    const first = setTimeout(poll, 0)
    const timer = setInterval(poll, COMMUNITY.pollMs)
    document.addEventListener('visibilitychange', poll)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [poll])

  const newest = messages.at(-1)?.id
  useEffect(() => {
    if (stickToBottom.current && log.current) log.current.scrollTop = log.current.scrollHeight
  }, [newest])

  const send = () => {
    if (!draft.trim() || !ready) return
    run(
      () => sendMessage(other, draft, lost.current === draft),
      () => {
        lost.current = null
        setDraft('')
        stickToBottom.current = true
        void poll()
      },
      () => {
        lost.current = draft
      },
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {hasOlder && (
        <button
          type="button"
          className={small}
          disabled={!older.ready}
          onClick={() =>
            older.run(async () => {
              const page = await olderMessages(other, messages[0]!.createdAt)
              if (!page) return { ok: false, error: 'unavailable' }
              stickToBottom.current = false
              setMessages((old) => merge(old, page.messages))
              setHasOlder(page.more)
              return { ok: true }
            })
          }
        >
          {t.chat.older}
        </button>
      )}
      <ol
        ref={log}
        role="log"
        aria-label={t.chat.log}
        tabIndex={0}
        className="flex max-h-[50dvh] min-h-40 flex-col gap-2 overflow-y-auto rounded border-[3px] border-ink bg-white p-3"
        onScroll={(e) => {
          const el = e.currentTarget
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
      >
        {messages.length === 0 && <li>{t.chat.noMessages}</li>}
        {messages.map((m) => (
          <li key={m.id} className={`max-w-[85%] rounded border-[3px] border-ink px-3 py-1 ${m.mine ? 'self-end bg-ground' : 'self-start'}`}>
            <p className="text-sm text-muted [overflow-wrap:anywhere]">
              <span className="font-semibold text-ink">{m.mine ? t.chat.me : name}</span> · {formatWhen(m.createdAt, timezone)}
            </p>
            <p className={userText}>{m.body}</p>
            {!m.mine && <ReportButton kind="message" targetId={m.id} max={COMMUNITY.reasonMax} />}
          </li>
        ))}
      </ol>
      <Problem error={error} online={online} />
      {!allowed && error !== 'refused' && <p className="font-semibold">{t.chat.closed}</p>}
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        <label className="flex min-w-0 grow flex-col font-semibold">
          {t.chat.input}
          <textarea
            rows={2}
            className={`${area} !min-h-14 font-normal`}
            maxLength={COMMUNITY.messageMax}
            value={draft}
            readOnly={pending}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              // Enter also confirms the characters being composed in a Chinese keyboard.
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send()
              }
            }}
          />
        </label>
        <button type="submit" className="btn btn-main !w-auto shrink-0" disabled={!ready || !allowed || !draft.trim()}>
          {pending ? t.pending : t.chat.send}
        </button>
      </form>
    </div>
  )
}
