'use client'

import { useState } from 'react'
import { AVATARS, COMMUNITY } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { leaveCommunity, saveMember } from '@/server/community/actions'
import { Problem } from './Problem'
import { area, small } from './styles'
import { useAction } from './useAction'

type Values = { handle: string; avatar: string; bio: string }

/** Joins when there is no profile yet, otherwise edits it. */
export function MemberForm({ current }: { current?: Values }) {
  const { run, pending, error, online, ready } = useAction()
  const [values, setValues] = useState<Values>(current ?? { handle: '', avatar: AVATARS[0], bio: '' })
  const [saved, setSaved] = useState(false)
  const set = (change: Partial<Values>) => {
    setSaved(false)
    setValues({ ...values, ...change })
  }
  const badHandle = error === 'handle_invalid' || error === 'handle_taken'

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        run(
          () => saveMember(values),
          () => setSaved(true),
        )
      }}
    >
      <Problem error={error} online={online} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="handle" className="font-semibold">
          {t.join.handle}
        </label>
        <input
          id="handle"
          className="input"
          value={values.handle}
          maxLength={20}
          required
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={badHandle || undefined}
          aria-describedby="handle-hint"
          onChange={(e) => set({ handle: e.target.value.toLowerCase() })}
        />
        <p id="handle-hint" className="text-sm text-muted">
          {t.join.handleHint}
        </p>
      </div>
      <fieldset>
        <legend className="mb-1.5 font-semibold">{t.join.avatar}</legend>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((avatar) => (
            <label
              key={avatar}
              className="flex size-12 cursor-pointer items-center justify-center rounded-btn border-2 border-line bg-surface text-2xl transition-colors hover:bg-raised has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-[3px] has-focus-visible:outline-offset-2 has-focus-visible:outline-en"
            >
              <input
                type="radio"
                name="avatar"
                value={avatar}
                className="sr-only"
                checked={values.avatar === avatar}
                onChange={() => set({ avatar })}
              />
              {avatar}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="bio" className="font-semibold">
          {t.join.bio}
        </label>
        <textarea id="bio" className={area} maxLength={COMMUNITY.bioMax} value={values.bio} onChange={(e) => set({ bio: e.target.value })} />
      </div>
      <button type="submit" className="btn btn-main" disabled={!ready || !values.handle}>
        {pending ? t.pending : current ? t.join.save : t.join.submit}
      </button>
      {current && (
        <p role="status" className="min-h-6 font-bold">
          {saved ? t.join.saved : ''}
        </p>
      )}
    </form>
  )
}

export function LeaveCommunity() {
  const { run, pending, error, ready } = useAction()
  const [asking, setAsking] = useState(false)
  return (
    <section className="flex flex-col items-start gap-3">
      <h2>{t.leave.title}</h2>
      {asking ? (
        <>
          <p>{t.leave.warning}</p>
          <Problem error={error} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={small} disabled={!ready} onClick={() => run(leaveCommunity)}>
              {pending ? t.pending : t.leave.confirm}
            </button>
            <button type="button" autoFocus className={small} onClick={() => setAsking(false)}>
              {t.leave.cancel}
            </button>
          </div>
        </>
      ) : (
        <button type="button" className={small} disabled={!ready} onClick={() => setAsking(true)}>
          {t.leave.button}
        </button>
      )}
    </section>
  )
}
