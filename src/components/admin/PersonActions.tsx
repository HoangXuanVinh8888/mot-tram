'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { Alert } from '@/components/ui/Alert'
import { adminText as t } from '@/i18n/admin'
import type { AdminError } from '@/server/quan-tri/common'
import { banPerson, deletePerson, sendPersonMail, unbanPerson } from '@/server/quan-tri/people-actions'
import { AdminButton, errorText } from './AdminButton'

type Person = { id: string; name: string; email: string; confirmed: boolean; banned: boolean }
type Props = {
  person: Person
  /** Why this account cannot be banned or deleted from here. */
  shield: 'self' | 'admin' | null
}

function Password({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {t.people.password}
      </label>
      <input
        id={id}
        type="password"
        autoComplete="current-password"
        required
        maxLength={200}
        className="input"
        aria-describedby={`${id}-hint`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={`${id}-hint`} className="text-sm text-muted">
        {t.people.passwordHint}
      </p>
    </div>
  )
}

/** Asks for the admin's own password, which is sent once and forgotten whatever the answer. */
function Ban({ person }: { person: Person }) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const { run, pending, error, setError, ready } = useAction<AdminError>()
  const close = () => {
    setPassword('')
    setError(null)
    setOpen(false)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const typed = password
    setPassword('')
    run(() => banPerson(person.id, typed), close)
  }
  if (!open)
    return (
      <button type="button" className="btn btn-auto btn-sm" onClick={() => setOpen(true)}>
        {t.people.ban}
      </button>
    )
  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-3 rounded-card border border-line bg-raised p-4">
      <h3 className="font-semibold">{t.people.banTitle(person.name)}</h3>
      <p>{t.people.banBody}</p>
      <Password id="ban-password" value={password} onChange={setPassword} />
      <Problem online message={errorText(error, t.people.passwordErrors)} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-danger btn-auto btn-sm" disabled={!ready || !password}>
          {pending ? t.pending : t.people.banYes}
        </button>
        <button type="button" className="btn btn-ghost btn-auto btn-sm" onClick={close}>
          {t.cancel}
        </button>
      </div>
    </form>
  )
}

function Delete({ person }: { person: Person }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { run, pending, error, setError, ready } = useAction<AdminError>()
  const close = () => {
    setPassword('')
    setEmail('')
    setError(null)
    setOpen(false)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const typed = password
    setPassword('')
    run(() => deletePerson(person.id, email, typed), () => router.push('/quan-tri/nguoi-dung'))
  }
  return (
    <section aria-labelledby="danger-title" className="mt-8 flex flex-col items-start gap-3 rounded-card border border-danger p-5">
      <h2 id="danger-title" className="text-danger">
        {t.people.danger}
      </h2>
      <p>{t.people.deleteBody}</p>
      {!open ? (
        <button type="button" className="btn btn-auto btn-sm text-danger" onClick={() => setOpen(true)}>
          {t.people.delete}
        </button>
      ) : (
        <form onSubmit={submit} className="flex w-full flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="delete-email" className="font-semibold [overflow-wrap:anywhere]">
              {t.people.deleteEmail(person.email)}
            </label>
            <input
              id="delete-email"
              type="text"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              required
              className="input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <Password id="delete-password" value={password} onChange={setPassword} />
          <Problem online message={errorText(error, t.people.passwordErrors)} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-danger btn-auto btn-sm" disabled={!ready || !password || !email.trim()}>
              {pending ? t.pending : t.people.deleteYes}
            </button>
            <button type="button" className="btn btn-ghost btn-auto btn-sm" onClick={close}>
              {t.cancel}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

export function PersonActions({ person, shield }: Props) {
  return (
    <>
      <section aria-labelledby="actions-title" className="card flex flex-col items-start gap-4">
        <h2 id="actions-title">{t.people.actions}</h2>
        {person.banned && <Alert tone="info">{t.people.banned}</Alert>}

        {person.banned ? (
          <p className="text-muted">{t.people.noMailBanned}</p>
        ) : (
          <div className="flex w-full flex-col items-start gap-1.5">
            <AdminButton action={sendPersonMail.bind(null, person.id)} done={t.people.sent(person.email)} errors={{ protected: t.people.noMailBanned }}>
              {person.confirmed ? t.people.sendReset : t.people.sendConfirm}
            </AdminButton>
            <p className="text-sm text-muted">{person.confirmed ? t.people.sendResetNote : t.people.sendConfirmNote}</p>
          </div>
        )}

        {shield ? (
          <p className="text-muted">{shield === 'self' ? t.people.protectedSelf : t.people.protectedAdmin}</p>
        ) : person.banned ? (
          <AdminButton action={unbanPerson.bind(null, person.id)} confirm={t.people.unbanConfirm} yes={t.people.unban}>
            {t.people.unban}
          </AdminButton>
        ) : (
          <Ban person={person} />
        )}
      </section>
      {!shield && <Delete person={person} />}
    </>
  )
}
