'use client'

import { Check, LogOut } from 'lucide-react'
import { useState } from 'react'
import { AVATARS, COMMUNITY } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { leaveCommunity, saveMember } from '@/server/community/actions'
import { Avatar, avatarGlyph } from './Avatar'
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
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        run(
          () => saveMember(values),
          () => setSaved(true),
        )
      }}
    >
      <Problem error={error} online={online} />
      <div className="flex items-center gap-3 rounded-btn bg-raised p-3">
        <Avatar avatar={values.avatar} size={52} className="!bg-surface" />
        <p className="min-w-0 leading-snug [overflow-wrap:anywhere]">
          <span className="block text-sm text-muted">{t.join.preview}</span>
          <span className="font-semibold">@{values.handle || t.join.handlePlaceholder}</span>
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="handle" className="font-medium">
          {t.join.handle}
        </label>
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center justify-center text-lg font-semibold text-muted">
            @
          </span>
          <input
            id="handle"
            className="input !pl-10"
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
        </div>
        <p id="handle-hint" className="text-sm text-muted">
          {t.join.handleHint}
        </p>
      </div>
      <fieldset>
        <legend className="mb-2 font-medium">{t.join.avatar}</legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2">
          {AVATARS.map((avatar) => (
            <label
              key={avatar}
              className="relative flex aspect-square cursor-pointer items-center justify-center rounded-full border-2 border-line bg-surface text-[1.625rem] leading-none transition-[transform,background-color,border-color] hover:-translate-y-0.5 hover:bg-raised has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-[3px] has-focus-visible:outline-offset-2 has-focus-visible:outline-en"
            >
              <input
                type="radio"
                name="avatar"
                value={avatar}
                aria-label={avatarGlyph(avatar)}
                className="absolute inset-0 cursor-pointer rounded-full opacity-0"
                checked={values.avatar === avatar}
                onChange={() => set({ avatar })}
              />
              <span aria-hidden="true">{avatarGlyph(avatar)}</span>
              {values.avatar === avatar && (
                <span aria-hidden="true" className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full bg-brand text-on-brand">
                  <Check size={13} strokeWidth={3.5} />
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="bio" className="font-medium">
          {t.join.bio}
        </label>
        <textarea id="bio" className={`${area} !min-h-20`} maxLength={COMMUNITY.bioMax} value={values.bio} onChange={(e) => set({ bio: e.target.value })} />
      </div>
      <button type="submit" className="btn btn-main" disabled={!ready || !values.handle}>
        {pending ? t.pending : current ? t.join.save : t.join.submit}
      </button>
      {current && (
        <p role="status" className="-mt-2 flex min-h-6 items-center gap-1.5 font-medium text-ok">
          {saved && (
            <>
              <Check aria-hidden="true" size={18} strokeWidth={3} />
              {t.join.saved}
            </>
          )}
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
      <h2 className="text-lg">{t.leave.title}</h2>
      {asking ? (
        <div className="flex flex-col items-start gap-3 rounded-btn border border-danger bg-danger-soft p-4">
          <p>{t.leave.warning}</p>
          <Problem error={error} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${small} btn-danger`} disabled={!ready} onClick={() => run(leaveCommunity)}>
              {pending ? t.pending : t.leave.confirm}
            </button>
            <button type="button" autoFocus className={small} onClick={() => setAsking(false)}>
              {t.leave.cancel}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-muted">{t.leave.lead}</p>
          <button type="button" className={small} disabled={!ready} onClick={() => setAsking(true)}>
            <LogOut aria-hidden="true" size={17} />
            {t.leave.button}
          </button>
        </>
      )}
    </section>
  )
}
