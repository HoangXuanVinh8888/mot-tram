'use client'

import { ChevronRight, Volume2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Segmented } from '@/components/audio/kit'
import { useSpeech } from '@/components/audio/useSpeech'
import { speakingText } from '@/i18n/speaking'
import { hanziText as t } from '@/i18n/hanzi'
import { hanCharacters } from '@/modules/hanzi/characters'
import { HanziGrid } from './HanziGrid'
import { Writer, type WriteMode } from './Writer'

const MODES = (['watch', 'trace', 'memory'] as const).map((value) => ({ value, label: t.modes[value] }))

export function HanziPractice({ characters }: { characters: string[] }) {
  const speech = useSpeech('zh')
  const [list, setList] = useState(characters)
  const [character, setCharacter] = useState(characters[0] ?? '')
  const [mode, setMode] = useState<WriteMode>('watch')
  const [typed, setTyped] = useState('')
  const [wrong, setWrong] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    const found = hanCharacters([typed])
    setWrong(!found.length)
    if (!found.length) return
    setList([...new Set([...found, ...list])])
    setCharacter(found[0]!)
    setTyped('')
  }

  return (
    <div className="flex flex-col gap-4">
      <ul aria-label={t.pick} className="flex max-h-[7.5rem] flex-wrap gap-2 overflow-y-auto rounded-btn bg-raised p-2">
        {list.map((item) => (
          <li key={item}>
            <button
              type="button"
              lang="zh-Hans"
              aria-pressed={item === character}
              onClick={() => setCharacter(item)}
              className={`h-12 w-12 cursor-pointer rounded-[12px] border-2 font-han text-2xl transition-colors ${item === character ? 'border-brand bg-brand-soft text-brand-ink' : 'border-transparent bg-surface hover:border-edge'}`}
            >
              {item}
            </button>
          </li>
        ))}
      </ul>

      <div className="card flex flex-col gap-4 sm:p-6">
        <div className="flex items-center gap-3">
          <HanziGrid text={character} size="sm" />
          <h2 className="min-w-0 flex-1">{t.current(character)}</h2>
          {speech.available === true && (
            <button type="button" className="btn btn-sm btn-auto shrink-0" onClick={() => speech.speak(character, { rate: 0.7 })}>
              <Volume2 aria-hidden="true" size={18} className="shrink-0" />
              {speakingText.sample}
            </button>
          )}
        </div>

        <Segmented label={t.mode} value={mode} options={MODES} onChange={setMode} />

        <Writer key={character} character={character} mode={mode} onMemory={() => setMode('memory')} />

        {list.length > 1 && (
          <button type="button" className="btn" onClick={() => setCharacter(list[(list.indexOf(character) + 1) % list.length]!)}>
            {t.nextCharacter}
            <ChevronRight aria-hidden="true" size={20} className="shrink-0" />
          </button>
        )}
      </div>

      <form onSubmit={submit} className="card flex flex-col gap-1.5">
        <label htmlFor="hanzi-typed" className="font-semibold">
          {t.typeLabel}
        </label>
        <div className="flex gap-2">
          <input
            id="hanzi-typed"
            lang="zh-Hans"
            className="input"
            value={typed}
            maxLength={40}
            onChange={(e) => setTyped(e.target.value)}
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? 'hanzi-error' : undefined}
          />
          <button type="submit" className="btn btn-auto shrink-0">
            {t.typeSubmit}
          </button>
        </div>
        {wrong && (
          <p id="hanzi-error" role="alert" className="font-semibold text-danger">
            {t.typeError}
          </p>
        )}
      </form>
    </div>
  )
}
