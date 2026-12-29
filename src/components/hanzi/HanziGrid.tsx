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
      {/* The 3px padding keeps the overlapped borders inside the box. */}
      <div aria-hidden="true" lang="zh-Hans" className="flex flex-wrap pt-[3px] pl-[3px]">
        {characters.map((character, index) => (
          <span
            key={index}
            className={`relative -mt-[3px] -ml-[3px] grid shrink-0 place-items-center border-[3px] border-ink bg-white leading-none ${SIZE[size]}`}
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
