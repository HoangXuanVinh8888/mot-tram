type Row = { key: string; label: string; value: number; text: string }

/** Horizontal bars as a list: the number is always written, the bar only helps the eye. */
export function Bars({ rows, max, label }: { rows: Row[]; max?: number; label: string }) {
  const top = max ?? Math.max(1, ...rows.map((row) => row.value))
  return (
    <ul aria-label={label} className="flex flex-col gap-2">
      {rows.map((row) => (
        <li key={row.key}>
          <div className="flex flex-wrap justify-between gap-x-3">
            <span>{row.label}</span>
            <strong>{row.text}</strong>
          </div>
          <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-raised">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (row.value / top) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
