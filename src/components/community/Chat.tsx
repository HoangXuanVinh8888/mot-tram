'use client'

import { ArrowLeft, ChevronUp, Send } from 'lucide-react'
import Link from '@/components/ui/Link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { COMMUNITY } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { olderMessages, pollChat, sendMessage } from '@/server/community/chat'
import type { Message } from '@/server/community/messages'
import { Avatar } from './Avatar'
import { Problem } from './Problem'
import { ReportButton } from './ReportButton'
import { small, userText } from './styles'
import { useAction } from './useAction'

type Props = {
  other: string
  name: string
  handle: string
  avatar: string
  /** False for someone who left or blocked: there is no profile to open. */
  profile: boolean
  initial: Message[]
  more: boolean
  canSend: boolean
  timezone: string
}

function merge(old: Message[], fresh: Message[]): Message[] {
  const byId = new Map([...old, ...fresh].map((m) => [m.id, m]))
  return [...byId.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
}

/**
 * The whole conversation in one screen: who, the messages, and the box to write in, which stays at the bottom.
 * The height leaves room for the app's bars: 56px on top and the tabs below on phones, the page padding on wide screens.
 */
export function Chat({ other, name, handle, avatar, profile, initial, more, canSend, timezone }: Props) {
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

  const who = (
    <>
      <Avatar avatar={avatar} size={40} />
      <span className="flex min-w-0 flex-col leading-snug">
        <span className="truncate text-lg font-semibold">
          <span className="sr-only">{t.chat.withPrefix} </span>
          {name}
        </span>
        <span className="truncate text-sm font-normal text-muted">@{handle}</span>
      </span>
    </>
  )

  return (
    <div className="card -mb-9 flex h-[calc(100dvh-9.75rem-env(safe-area-inset-bottom))] min-h-[22rem] flex-col overflow-hidden !p-0 lg:mb-0 lg:h-[calc(100dvh-5rem)]">
      <div className="flex shrink-0 items-center gap-1 border-b border-line py-2 pr-3 pl-1.5">
        <Link href="/cong-dong/tin-nhan" aria-label={t.chat.back} title={t.chat.back} className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-ink">
          <ArrowLeft aria-hidden="true" size={20} />
        </Link>
        <h1 className="min-w-0 flex-1 !text-base !font-normal !tracking-normal">
          {profile ? (
            <Link href={`/cong-dong/nguoi/${handle}`} className="flex min-h-11 items-center gap-2.5 rounded-xl">
              {who}
            </Link>
          ) : (
            <span className="flex min-h-11 items-center gap-2.5">{who}</span>
          )}
        </h1>
      </div>

      <ol
        ref={log}
        role="log"
        aria-label={t.chat.log}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain bg-canvas/60 px-3 py-4 sm:px-4"
        onScroll={(e) => {
          const el = e.currentTarget
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
      >
        {hasOlder && (
          <li className="mb-2 self-center">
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
              <ChevronUp aria-hidden="true" size={17} />
              {t.chat.older}
            </button>
          </li>
        )}
        {messages.length === 0 && allowed && (
          <li className="m-auto flex max-w-[16rem] flex-col items-center gap-3 text-center text-muted">
            <Avatar avatar={avatar} size={64} className="!bg-surface" />
            {t.chat.noMessages}
          </li>
        )}
        {messages.map((m, index) => {
          const next = messages[index + 1]
          /** The time is said once for a run of messages from one side. */
          const last = !next || next.mine !== m.mine || Date.parse(next.createdAt) - Date.parse(m.createdAt) > 5 * 60_000
          return (
            <li key={m.id} className={`flex max-w-[88%] flex-col sm:max-w-[75%] ${m.mine ? 'items-end self-end' : 'items-start self-start'} ${last ? 'mb-2' : ''}`}>
              <div className="grid max-w-full grid-cols-[minmax(0,auto)_auto] items-center gap-x-1 [&>details[open]]:col-span-2">
                <div className={`max-w-full min-w-0 rounded-[20px] px-3.5 py-2 ${m.mine ? 'bg-brand-soft' : 'border border-line bg-surface'} ${last ? (m.mine ? 'rounded-br-md' : 'rounded-bl-md') : ''}`}>
                  <span className="sr-only">{m.mine ? t.chat.me : name}: </span>
                  <p className={userText}>{m.body}</p>
                </div>
                {!m.mine && <ReportButton kind="message" targetId={m.id} max={COMMUNITY.reasonMax} label={t.chat.reportMessage} iconOnly />}
              </div>
              <p className={`px-1 text-xs text-muted ${last ? '' : 'sr-only'}`}>{formatWhen(m.createdAt, timezone)}</p>
            </li>
          )
        })}
      </ol>

      <div className="flex shrink-0 flex-col gap-2 border-t border-line p-3">
        <Problem error={older.error ?? error} online={online} />
        {!allowed && error !== 'refused' && <p className="rounded-btn bg-raised p-3 text-sm font-medium">{t.chat.closed}</p>}
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            send()
          }}
        >
          <label htmlFor="chat-input" className="sr-only">
            {t.chat.input}
          </label>
          <textarea
            id="chat-input"
            rows={1}
            className="input !h-auto max-h-32 !min-h-[52px] flex-1 resize-none py-3"
            placeholder={t.chat.placeholder}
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
          <button type="submit" aria-label={t.chat.send} title={t.chat.send} className="btn btn-main btn-auto shrink-0 !px-4" disabled={!ready || !allowed || !draft.trim()}>
            <Send aria-hidden="true" size={20} />
            <span aria-hidden="true" className="max-sm:hidden">
              {pending ? t.pending : t.chat.send}
            </span>
          </button>
        </form>
        <p className="text-xs text-muted max-lg:hidden">{t.chat.hint}</p>
      </div>
    </div>
  )
}
