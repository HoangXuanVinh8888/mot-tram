import type { InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; problem?: string }

export function Input({ id, label, problem, ...input }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input {...input} id={id} className="input" aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-error` : undefined} />
      {problem && (
        <p id={`${id}-error`} className="font-semibold text-danger">
          {problem}
        </p>
      )}
    </div>
  )
}
