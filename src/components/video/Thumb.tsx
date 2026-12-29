'use client'

import { MonitorPlay } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { LanguageCode } from '@/config/learning'
import { videoText as t } from '@/i18n/video'

/** The video's picture from YouTube. Without network, or when the video is gone, a drawn stand-in. */
export function Thumb({ videoId, language, className = '' }: { videoId: string; language?: LanguageCode; className?: string }) {
  const [failed, setFailed] = useState(false)
  const image = useRef<HTMLImageElement>(null)

  // A picture that failed before this code ran never tells us, and a missing video answers with a tiny grey one.
  const judge = () => {
    const element = image.current
    if (element?.complete && element.naturalWidth <= 120) setFailed(true)
  }
  useEffect(judge, [videoId])

  return (
    <span className={`relative block aspect-video overflow-hidden rounded-[14px] ${language === 'zh' ? 'bg-zh-soft text-zh' : 'bg-en-soft text-en'} ${className}`}>
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <MonitorPlay aria-hidden="true" size={40} />
        {failed && <span className="text-sm font-semibold">{t.thumbMissing}</span>}
      </span>
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element -- a picture on YouTube's servers, shown as it is
        <img
          ref={image}
          key={videoId}
          src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={judge}
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </span>
  )
}
