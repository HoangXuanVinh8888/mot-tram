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
            className={`flex min-h-12 cursor-pointer items-center gap-2 rounded border-[3px] border-ink bg-white px-3 font-semibold has-checked:shadow-[inset_0_-6px_0_#000] ${row ? 'grow justify-center' : ''}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-5 shrink-0 accent-black"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
