import type { ReactNode } from 'react'

type Props<T> = {
  legend: string
  name: string
  value: T | null
  options: readonly { value: T; label: ReactNode }[]
  onChange: (value: T) => void
  /** Short answers sit side by side. */
  row?: boolean
}

/** A radio group drawn as big tiles. The dot stays visible, so colour is not the only sign. */
export function Choices<T extends string | number>({ legend, name, value, options, onChange, row }: Props<T>) {
  return (
    <fieldset>
      <legend className="mb-2 text-xl font-bold">{legend}</legend>
      <div className={row ? 'flex flex-wrap gap-2' : 'flex flex-col gap-2'}>
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-btn border-2 border-line bg-surface px-3 font-semibold transition-colors hover:bg-raised has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-ink ${row ? 'grow justify-center' : ''}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-5 shrink-0 accent-brand"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
