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
      <legend className="mb-2.5 text-lg font-semibold">{legend}</legend>
      <div className={row ? 'flex flex-wrap gap-2' : 'flex flex-col gap-2'}>
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-btn border-2 border-line bg-surface px-3.5 font-medium transition-colors hover:border-line-strong hover:bg-raised has-checked:border-brand has-checked:bg-brand-soft has-checked:font-semibold has-checked:text-brand-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-en ${row ? 'grow justify-center' : ''}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-5 shrink-0 accent-brand focus-visible:outline-none"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
