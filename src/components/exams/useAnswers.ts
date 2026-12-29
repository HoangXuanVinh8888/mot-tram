'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { saveAnswers, type ExamError } from '@/server/exams/actions'

type Answers = Record<string, string>

const storageKey = (attemptId: string) => `exam:${attemptId}`

/** Answers the server has not confirmed yet, kept in this browser across a refresh. */
function readPending(attemptId: string): Answers {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey(attemptId)) ?? '{}')
    return typeof value === 'object' && value !== null ? (value as Answers) : {}
  } catch {
    return {}
  }
}

function writePending(attemptId: string, pending: Answers) {
  try {
    if (Object.keys(pending).length) localStorage.setItem(storageKey(attemptId), JSON.stringify(pending))
    else localStorage.removeItem(storageKey(attemptId))
  } catch {
    // Storage full or blocked: the answers still live in memory and go to the server.
  }
}

export function useAnswers(attemptId: string, saved: Answers) {
  const [answers, setAnswers] = useState<Answers>(() => ({ ...saved, ...readPending(attemptId) }))
  const [state, setState] = useState<'saved' | 'saving' | 'unsaved'>('saved')
  const [error, setError] = useState<ExamError | null>(null)
  const pending = useRef<Answers>(null)
  pending.current ??= readPending(attemptId)
  const busy = useRef(false)
  const timer = useRef<number>(undefined)

  const flush = useCallback(async () => {
    const waiting = pending.current!
    if (busy.current || !Object.keys(waiting).length) return
    busy.current = true
    setState('saving')
    // Again for what was typed while the last request was on its way.
    while (Object.keys(waiting).length) {
      const sent = { ...waiting }
      const reply = await saveAnswers(attemptId, sent).catch(() => null)
      if (!reply?.ok) {
        busy.current = false
        setState('unsaved')
        setError(reply && reply.error !== 'failed' ? reply.error : null)
        return
      }
      for (const [id, value] of Object.entries(sent)) if (waiting[id] === value) delete waiting[id]
      writePending(attemptId, waiting)
    }
    busy.current = false
    setError(null)
    setState('saved')
  }, [attemptId])

  const answer = useCallback(
    (questionId: string, value: string, wait = 0) => {
      setAnswers((old) => ({ ...old, [questionId]: value }))
      pending.current![questionId] = value
      writePending(attemptId, pending.current!)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => void flush(), wait)
    },
    [attemptId, flush],
  )

  // Retry what is still waiting: on return of the network and every few seconds.
  useEffect(() => {
    const retry = () => void flush()
    retry()
    window.addEventListener('online', retry)
    const every = window.setInterval(retry, 5000)
    return () => {
      window.removeEventListener('online', retry)
      window.clearInterval(every)
      window.clearTimeout(timer.current)
    }
  }, [flush])

  const forget = useCallback(() => writePending(attemptId, {}), [attemptId])

  return { answers, answer, state, error, forget }
}
