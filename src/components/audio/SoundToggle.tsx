'use client'

import { Volume2, VolumeX } from 'lucide-react'
import { soundText as t } from '@/i18n/sound'
import { Segmented } from './kit'
import { setSoundOn, useSoundOn } from './sounds'

/** A small icon button for the top of a practice screen. Pressed means sounds are on. */
export function SoundToggle({ className = '' }: { className?: string }) {
  const on = useSoundOn()
  const Icon = on ? Volume2 : VolumeX
  return (
    <button
      type="button"
      aria-label={t.name}
      aria-pressed={on}
      title={on ? t.isOn : t.isOff}
      onClick={() => setSoundOn(!on)}
      className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-raised hover:text-ink ${on ? 'text-en' : 'text-muted'} ${className}`}
    >
      <Icon aria-hidden="true" size={22} />
    </button>
  )
}

const OPTIONS = [
  { value: 'on', label: t.on, icon: Volume2 },
  { value: 'off', label: t.off, icon: VolumeX },
] as const

/** The same setting with words, for the account page. */
export function SoundSwitch() {
  const on = useSoundOn()
  return <Segmented label={t.name} value={on ? 'on' : 'off'} options={OPTIONS} onChange={(value) => setSoundOn(value === 'on')} className="w-44 max-w-full" />
}
