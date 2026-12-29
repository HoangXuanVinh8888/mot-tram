import '@fontsource/noto-sans-sc/400.css'
import { GridLines } from './PracticeGrid'

const SIZE = {
  sm: 'h-16 w-16 text-[2.75rem]',
  md: 'h-24 w-24 text-[4.25rem]',
  lg: 'h-32 w-32 text-[5.75rem]',
} as const

type Props = {
  /** One or more characters; spaces are skipped. */
  text: string
  size?: keyof typeof SIZE
  className?: string
}

/** Chinese characters, each standing still in its own practice square. Works in server and client components. */
export function HanziGrid({ text, size = 'md', className = '' }: Props) {
  const characters = Array.from(text).filter((character) => character.trim() !== '')
  return (
    <div className={className}>
      <span className="sr-only" lang="zh-Hans">
        {text}
      </span>
      {/* The 2px padding keeps the overlapped borders inside the box. */}
      <div aria-hidden="true" lang="zh-Hans" className="flex flex-wrap pt-[2px] pl-[2px]">
        {characters.map((character, index) => (
          <span
            key={index}
            className={`relative -mt-[2px] -ml-[2px] grid shrink-0 place-items-center border-2 border-line-strong bg-surface leading-none ${SIZE[size]}`}
            style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
          >
            <GridLines />
            <span className="relative">{character}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
