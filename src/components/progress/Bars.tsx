type Row = { key: string; label: string; value: number; text: string }
type Tone = 'en' | 'zh'
const FILL: Record<Tone, string> = { en: 'bg-en', zh: 'bg-zh' }

/** Horizontal bars as a list: the number is always written, the bar only helps the eye. */
export function Bars({ rows, max, label, tone = 'en' }: { rows: Row[]; max?: number; label: string; tone?: Tone }) {
  const top = max ?? Math.max(1, ...rows.map((row) => row.value))
  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.key} className="flex flex-col gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span>{row.label}</span>
            <span className="text-sm font-semibold tabular-nums">{row.text}</span>
          </div>
          <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-raised">
            <div className={`h-full rounded-full ${FILL[tone]}`} style={{ width: `${Math.min(100, (row.value / top) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

type Column = {
  key: string
  /** Under the column, short. */
  label: string
  /** On top of the column, short. */
  mark: string
  value: number
  /** The whole thing in words, for screen readers. */
  text: string
}

/**
 * One series over time as columns, oldest on the left. Every column carries its number, so the picture
 * is also the table. `goal` draws a dashed line at that value.
 */
export function Columns({ columns, max, label, goal }: { columns: Column[]; max?: number; label: string; goal?: { value: number; label: string } }) {
  const top = Math.max(max ?? 0, goal?.value ?? 0, 1, ...columns.map((column) => column.value))
  const last = columns.length - 1
  return (
    <div className="flex flex-col gap-2">
      {goal && (
        <p aria-hidden="true" className="flex items-center gap-2 text-sm text-muted">
          <span className="w-6 border-t-2 border-dashed border-line-strong" />
          {goal.label}
        </p>
      )}
      <ol aria-label={label} className="relative grid h-44 auto-cols-fr grid-flow-col items-end gap-1 border-b border-line-strong pt-6 sm:gap-2">
        {goal && (
          <li
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-line-strong"
            style={{ bottom: `calc(${goal.value / top} * (100% - 1.5rem))` }}
          />
        )}
        {columns.map((column, i) => (
          <li key={column.key} className="relative flex h-full min-w-0 flex-col items-center justify-end">
            <span className="sr-only">{column.text}</span>
            <span aria-hidden="true" className={`mb-1 text-xs tabular-nums sm:text-sm ${i === last ? 'font-bold' : 'text-muted'}`}>
              {column.mark}
            </span>
            <span
              aria-hidden="true"
              className="w-full max-w-7 shrink-0 rounded-t-[4px] bg-en"
              style={{ height: `max(2px, ${(column.value / top) * 100}%)` }}
            />
          </li>
        ))}
      </ol>
      <ol aria-hidden="true" className="grid auto-cols-fr grid-flow-col gap-1 sm:gap-2">
        {columns.map((column, i) => (
          <li key={column.key} className={`min-w-0 text-center text-xs sm:text-sm ${i === last ? 'font-bold' : 'text-muted'}`}>
            {column.label}
          </li>
        ))}
      </ol>
    </div>
  )
}
