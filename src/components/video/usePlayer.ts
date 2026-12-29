'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

export const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com'
/** `loading` until the player answers, `slow` when it has not after a while, `blocked` when it refuses the video. */
export type PlayerState = 'loading' | 'ready' | 'slow' | 'blocked'

const SLOW_MS = 10_000
/** Captions start a little late and end a little early compared with the voice. */
const LEAD = 0.15
const TAIL = 0.2

type Segment = { start: number; end: number; rate: number; armed: boolean; done?: () => void }

/**
 * Drives a YouTube player inside an iframe with messages, the way YouTube's own script does,
 * so nothing has to be loaded from YouTube into this page.
 */
export function usePlayer(frame: RefObject<HTMLIFrameElement | null>, active: boolean) {
  const [state, setState] = useState<PlayerState>('loading')
  const [playing, setPlaying] = useState(false)
  const segment = useRef<Segment | null>(null)
  const timer = useRef(0)

  const post = useCallback(
    (message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify({ ...message, id: 1, channel: 'widget' }), PLAYER_ORIGIN),
    [frame],
  )
  const command = useCallback((func: string, ...args: unknown[]) => post({ event: 'command', func, args }), [post])

  const finish = useCallback(() => {
    window.clearTimeout(timer.current)
    const current = segment.current
    segment.current = null
    if (!current) return
    command('pauseVideo')
    current.done?.()
  }, [command])

  useEffect(() => {
    if (!active) return
    let answered = false
    const asking = window.setInterval(() => !answered && post({ event: 'listening' }), 400)
    const slow = window.setTimeout(() => setState((now) => (now === 'loading' ? 'slow' : now)), SLOW_MS)

    function onMessage(event: MessageEvent) {
      if (event.origin !== PLAYER_ORIGIN || event.source !== frame.current?.contentWindow || typeof event.data !== 'string') return
      let data: { event?: string; info?: unknown }
      try {
        data = JSON.parse(event.data) as typeof data
      } catch {
        return
      }
      if (!answered && (data.event === 'onReady' || data.event === 'initialDelivery' || data.event === 'infoDelivery')) {
        answered = true
        command('addEventListener', 'onError')
        command('addEventListener', 'onStateChange')
        setState((now) => (now === 'blocked' ? now : 'ready'))
      }
      if (data.event === 'onError') {
        segment.current = null
        window.clearTimeout(timer.current)
        setPlaying(false)
        setState('blocked')
        return
      }
      const info = (data.event === 'onStateChange' ? { playerState: data.info } : data.info) as { currentTime?: unknown; playerState?: unknown } | null
      if (!info || typeof info !== 'object') return
      if (typeof info.playerState === 'number') setPlaying(info.playerState === 1 || info.playerState === 3)
      const current = segment.current
      if (!current || typeof info.currentTime !== 'number') return
      const time = info.currentTime
      // Reports from before the jump still arrive for a moment: wait until the player is inside the line.
      if (!current.armed) current.armed = time >= current.start - 1 && time < current.end
      if (!current.armed) return
      window.clearTimeout(timer.current)
      if (time >= current.end) finish()
      else if (info.playerState === 0) finish()
      // Paused by hand: the line is not over, it waits.
      else if (info.playerState !== 2) timer.current = window.setTimeout(finish, ((current.end - time) / current.rate) * 1000)
    }
    window.addEventListener('message', onMessage)
    return () => {
      window.clearInterval(asking)
      window.clearTimeout(slow)
      window.clearTimeout(timer.current)
      window.removeEventListener('message', onMessage)
      // The frame goes away with the network; the next one starts from nothing.
      segment.current = null
      setState('loading')
      setPlaying(false)
    }
  }, [active, command, finish, frame, post])

  /** Plays from `start` to `end` seconds, then pauses and calls `done`. */
  const playLine = useCallback(
    (start: number, end: number, rate: number, done?: () => void) => {
      window.clearTimeout(timer.current)
      segment.current = { start: Math.max(0, start - LEAD), end: end + TAIL, rate, armed: false, done }
      command('setPlaybackRate', rate)
      command('seekTo', segment.current.start, true)
      command('playVideo')
    },
    [command],
  )

  const pause = useCallback(() => {
    window.clearTimeout(timer.current)
    segment.current = null
    command('pauseVideo')
  }, [command])

  return { state, playing, playLine, pause }
}
