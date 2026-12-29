import type { LanguageCode } from '@/config/learning'

/** A small tile that says which language: a blue A for English, a green 文 for Chinese. The name is written next to it. */
export function LanguageMark({ language }: { language: LanguageCode }) {
  return language === 'en' ? (
    <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-en-soft font-bold text-en">
      A
    </span>
  ) : (
    <span aria-hidden="true" lang="zh-Hans" className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-zh-soft font-han text-lg leading-none text-zh">
      文
    </span>
  )
}
