import { Check, ChevronLeft, X, type LucideIcon } from 'lucide-react'
import Link from '@/components/ui/Link'
import type { CSSProperties, ReactNode, Ref } from 'react'
import { Mascot, type Mood } from '@/components/brand/Mascot'

/** The pieces every practice screen shares, so they read as one family. No hooks: usable on both sides. */

export type Tone = 'brand' | 'en' | 'zh' | 'gold'
export const TONE: Record<Tone, string> = {
  brand: 'bg-brand-soft text-brand-ink',
  en: 'bg-en-soft text-en',
  zh: 'bg-zh-soft text-zh',
  gold: 'bg-gold-soft text-gold-ink',
}

/** The same tones as full fills, for the few tiles that should stand out. */
export const SOLID: Record<Tone, string> = {
  brand: 'bg-brand text-on-brand',
  en: 'bg-en text-on-solid',
  zh: 'bg-zh text-on-solid',
  gold: 'bg-gold text-on-brand',
}

export function IconTile({ icon: Icon, tone = 'brand', size = 'md', solid = false }: { icon: LucideIcon; tone?: Tone; size?: 'md' | 'lg'; solid?: boolean }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-2xl ${size === 'lg' ? 'size-14' : 'size-12'} ${(solid ? SOLID : TONE)[tone]}`}>
      <Icon size={size === 'lg' ? 28 : 24} />
    </span>
  )
}

type HeadProps = {
  icon: LucideIcon
  tone?: Tone
  title: string
  lead?: ReactNode
  /** Where this screen came from, shown above the title. */
  back?: { href: string; label: string }
}

export function PageHead({ icon, tone, title, lead, back }: HeadProps) {
  return (
    <header className="mb-5">
      {back && (
        <Link href={back.href} className="btn btn-ghost btn-auto btn-sm mb-2 -ml-3 text-muted">
          <ChevronLeft aria-hidden="true" size={20} />
          {back.label}
        </Link>
      )}
      <div className="flex items-start gap-4">
        <IconTile icon={icon} tone={tone} size="lg" />
        <div className="min-w-0">
          <h1 className="[overflow-wrap:anywhere]">{title}</h1>
          {lead && <p className="mt-1 text-muted">{lead}</p>}
        </div>
      </div>
    </header>
  )
}

type Option<T extends string> = { value: T; label: string; icon?: LucideIcon }

/** A row of choices where one is on. Buttons with `aria-pressed`, so the name is the label alone. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
}: {
  label: string
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={`flex gap-1 rounded-btn bg-raised p-1 ${className}`}>
      {options.map(({ value: item, label: text, icon: Icon }) => (
        <button key={item} type="button" aria-pressed={value === item} onClick={() => onChange(item)} className={segment(value === item)}>
          {Icon && <Icon aria-hidden="true" size={18} className="shrink-0" />}
          {text}
        </button>
      ))}
    </div>
  )
}

export const segment = (on: boolean) =>
  `flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-2 text-center leading-tight font-semibold transition-colors ${
    on ? 'border-edge bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]' : 'border-transparent text-muted hover:bg-surface/60 hover:text-ink'
  }`

/** "Câu 3/10" with a bar. The text carries the meaning; the bar is decoration. */
export function Position({ text, at, of, tone = 'brand' }: { text: string; at: number; of: number; tone?: Tone }) {
  const bar = tone === 'en' ? 'progress-en' : tone === 'zh' ? 'progress-zh' : ''
  return (
    <div className="flex items-center gap-3">
      <p className="shrink-0 text-sm font-semibold text-muted">{text}</p>
      <div aria-hidden="true" className={`progress h-2 flex-1 ${bar}`} style={{ '--value': `${of ? (at / of) * 100 : 0}%` } as CSSProperties} />
    </div>
  )
}

/**
 * The flask reacts to a result: glad or consoling. The tick or cross on its corner keeps the icon,
 * so right and wrong are still said by colour, icon and words.
 */
export function ResultFace({ ok, size = 48 }: { ok: boolean; size?: number }) {
  const Icon = ok ? Check : X
  return (
    <span aria-hidden="true" className={`relative shrink-0 ${ok ? 'result-cheer' : 'result-console'}`}>
      <Mascot mood={ok ? 'happy' : 'sad'} size={size} still />
      <span className={`absolute -right-1 -bottom-0.5 grid size-[22px] place-items-center rounded-full text-on-solid ring-2 ring-surface ${ok ? 'bg-ok' : 'bg-danger'}`}>
        <Icon size={14} strokeWidth={3.5} />
      </span>
    </span>
  )
}

type FeedbackProps = {
  ok: boolean
  title: string
  headingRef?: Ref<HTMLHeadingElement>
  /** Show the flask's face instead of the plain icon. */
  face?: boolean
  children?: ReactNode
}

/** Right or wrong, said three ways: colour, icon and words. */
export function Feedback({ ok, title, headingRef, face = false, children }: FeedbackProps) {
  const Icon = ok ? Check : X
  return (
    <section className={`animate-pop rounded-card border-2 p-4 sm:p-5 ${ok ? 'border-ok bg-ok-soft' : 'border-danger bg-danger-soft'}`}>
      <div className="flex items-center gap-3">
        {face ? (
          <ResultFace ok={ok} />
        ) : (
          <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full text-on-solid ${ok ? 'bg-ok' : 'bg-danger'}`}>
            <Icon size={24} strokeWidth={3} />
          </span>
        )}
        <h2 ref={headingRef} tabIndex={-1} className={`rounded-md ${ok ? 'text-ok' : 'text-danger'}`}>
          {title}
        </h2>
      </div>
      {children && <div className="mt-3">{children}</div>}
    </section>
  )
}

/** The mascot with a few words: an empty list, or the end of a round. */
export function MascotCard({ mood, title, children, live = false }: { mood: Mood; title: string; children?: ReactNode; live?: boolean }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-5 py-8 text-center">
      <Mascot mood={mood} size={112} />
      <p role={live ? 'status' : undefined} className="text-xl font-semibold text-balance">
        {title}
      </p>
      {children}
    </div>
  )
}

/** A quiet line that says the truth about privacy or points. */
export function Note({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-muted">
      <Icon aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}
