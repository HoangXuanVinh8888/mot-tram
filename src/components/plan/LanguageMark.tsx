import type { LanguageCode } from '@/config/learning'

/** English: blue, one round station. Chinese: red double line, square station. */
export function LanguageMark({ language }: { language: LanguageCode }) {
  return (
    <svg viewBox="0 0 40 20" width="40" height="20" aria-hidden="true" className="shrink-0">
      {language === 'en' ? (
        <>
          <path d="M0 10h40" stroke="#0A4FA8" strokeWidth="6" />
          <circle cx="20" cy="10" r="7" fill="#fff" stroke="#000" strokeWidth="3" />
        </>
      ) : (
        <>
          <path d="M0 6.5h40M0 13.5h40" stroke="#B80F1C" strokeWidth="3" />
          <rect x="13.5" y="3.5" width="13" height="13" fill="#fff" stroke="#000" strokeWidth="3" />
        </>
      )}
    </svg>
  )
}
