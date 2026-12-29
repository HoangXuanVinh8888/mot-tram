'use client'

import { Eye, EyeOff } from 'lucide-react'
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
      <label htmlFor={name} className="font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          id={name}
          name={name}
          type={isPassword && shown ? 'text' : type}
          // Edge draws its own reveal button; hide it once ours is there.
          className={`input ${isPassword && hydrated ? 'pr-13 [&::-ms-reveal]:hidden' : ''}`}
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
            title={shown ? vi.hidePassword : vi.showPassword}
            className="absolute inset-y-1 right-1 flex w-11 cursor-pointer items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            {shown ? <EyeOff aria-hidden="true" size={20} /> : <Eye aria-hidden="true" size={20} />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className="font-medium text-danger">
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
