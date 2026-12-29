import type { DiffPart } from '@/modules/dictation/compare'

type Props = {
  parts: DiffPart[]
  /** The words under a part that is not right. */
  labels: { missing: string; extra: string }
  lang?: string
}

/** The sentence word by word: a missing word in a red box, an extra word struck through in a dashed one. */
export function Diff({ parts, labels, lang }: Props) {
  return (
    <ul className="mt-1 flex flex-wrap items-start gap-x-1.5 gap-y-2 text-xl">
      {parts.map((part, i) => (
        <li
          key={i}
          className={`flex flex-col items-center rounded-[10px] px-2 py-0.5 ${
            part.status === 'ok' ? '' : part.status === 'missing' ? 'border-2 border-danger bg-surface' : 'border-2 border-dashed border-line-strong bg-surface'
          }`}
        >
          <span lang={lang} className={part.status === 'extra' ? 'line-through' : ''}>
            {part.text}
          </span>
          {part.status !== 'ok' && <span className={`text-sm font-semibold ${part.status === 'missing' ? 'text-danger' : 'text-muted'}`}>{labels[part.status]}</span>}
        </li>
      ))}
    </ul>
  )
}
