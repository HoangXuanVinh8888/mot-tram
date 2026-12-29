'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Detection } from '@/modules/vision/detect'
import type { FromWorker, ToWorker } from './detect.worker'

export type Detector =
  | { step: 'idle' }
  | { step: 'loading'; bytes: number }
  | { step: 'running' }
  | { step: 'done'; detections: Detection[]; ms: number }
  | { step: 'failed' }

/** The model is fetched the first time a picture is looked at, then kept while the page is open. */
export function useDetector() {
  const [state, setState] = useState<Detector>({ step: 'idle' })
  const worker = useRef<Worker | null>(null)
  const ready = useRef(false)
  const latest = useRef(0)

  const close = useCallback(() => {
    worker.current?.terminate()
    worker.current = null
    ready.current = false
  }, [])
  useEffect(() => close, [close])

  const detect = useCallback(
    (pixels: ArrayBuffer, allowed: number[]) => {
      const id = ++latest.current
      if (!worker.current) {
        worker.current = new Worker(new URL('./detect.worker.ts', import.meta.url), { type: 'module' })
      }
      const running = worker.current
      // A worker that failed is thrown away, so "try again" starts clean.
      const fail = () => {
        close()
        setState({ step: 'failed' })
      }
      running.onerror = fail
      running.onmessage = ({ data }: MessageEvent<FromWorker>) => {
        if (data.type === 'progress') setState({ step: 'loading', bytes: data.bytes })
        else if (data.type === 'ready') {
          ready.current = true
          setState({ step: 'running' })
        } else if (data.type === 'failed') fail()
        else if (data.id === latest.current) setState({ step: 'done', detections: data.detections, ms: data.ms })
      }
      setState(ready.current ? { step: 'running' } : { step: 'loading', bytes: 0 })
      if (!ready.current) running.postMessage({ type: 'load' } satisfies ToWorker)
      running.postMessage({ type: 'detect', id, pixels, allowed } satisfies ToWorker, [pixels])
    },
    [close],
  )

  return { state, detect }
}
