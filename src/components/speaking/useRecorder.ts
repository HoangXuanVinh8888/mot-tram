'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export type MicError = 'insecure' | 'unsupported' | 'denied' | 'nomic' | 'failed'
const MAX_MS = 30_000

/** Records in memory only: the recording is a local object URL and is dropped when the page is left. */
export function useRecorder() {
  const [state, setState] = useState<'idle' | 'asking' | 'recording'>('idle')
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<MicError | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const kept = useRef<string | null>(null)
  const alive = useRef(true)

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }, [])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stop()
      if (kept.current) URL.revokeObjectURL(kept.current)
    }
  }, [stop])

  const start = useCallback(async () => {
    setError(null)
    if (!window.isSecureContext) return setError('insecure')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return setError('unsupported')
    setState('asking')
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const tracks = stream.getTracks()
      const release = () => tracks.forEach((track) => track.stop())
      if (!alive.current) return release()
      const chunks: Blob[] = []
      const next = new MediaRecorder(stream)
      const timer = window.setTimeout(() => next.state === 'recording' && next.stop(), MAX_MS)
      next.ondataavailable = (event) => chunks.push(event.data)
      next.onstop = () => {
        window.clearTimeout(timer)
        release()
        if (!alive.current) return
        if (kept.current) URL.revokeObjectURL(kept.current)
        kept.current = URL.createObjectURL(new Blob(chunks, { type: next.mimeType }))
        setUrl(kept.current)
        setState('idle')
      }
      next.start()
      recorder.current = next
      setState('recording')
    } catch (cause) {
      stream?.getTracks().forEach((track) => track.stop())
      const name = cause instanceof DOMException ? cause.name : ''
      setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' ? 'nomic' : 'failed')
      setState('idle')
    }
  }, [])

  return { state, url, error, start, stop }
}
