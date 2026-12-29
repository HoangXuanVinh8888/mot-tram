'use client'

import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { vi, type FieldName } from '@/i18n/vi'
import type { FieldErrorCode } from '@/modules/account/form-state'
import { useHydrated } from './useBrowser'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'name' | 'id'> & {
  name: FieldName
  label: string
  error?: FieldErrorCode
  hint?: ReactNode
}

export function Field({ name, label, error, hint, type = 'text', ...input }: Props) {
  const [shown, setShown] = useState(false)
  const hydrated = useHydrated()
  const isPassword = type === 'password'
  const hintId = hint ? `${name}-hint` : undefined
  const errorId = error ? `${name}-error` : undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="font-semibold">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          {...input}
          id={name}
          name={name}
          type={isPassword && shown ? 'text' : type}
          // Edge draws its own reveal button; hide it once ours is there.
          className={`input ${isPassword && hydrated ? '[&::-ms-reveal]:hidden' : ''}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
          autoCapitalize={name === 'displayName' ? 'words' : 'none'}
          spellCheck={false}
        />
        {/* Without JavaScript the toggle could do nothing, so it only appears once it works. */}
        {isPassword && hydrated && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            aria-pressed={shown}
            aria-label={vi.showPasswordLabel}
            aria-controls={name}
            className="min-h-[52px] min-w-16 shrink-0 cursor-pointer rounded border-[3px] border-ink bg-white px-2 font-semibold hover:bg-ink hover:text-white"
          >
            {shown ? vi.hidePassword : vi.showPassword}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className="font-semibold text-red">
          {vi.fieldErrors[name][error]}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
