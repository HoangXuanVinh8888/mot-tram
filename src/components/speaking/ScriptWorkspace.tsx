'use client'

import { useState } from 'react'
import { NoteEditor, type EditorProps } from '@/components/writing/NoteEditor'
import { speakingText } from '@/i18n/speaking'
import { ScriptPractice } from './ScriptPractice'

const t = speakingText.scripts

/** A saved script: change it, or practise what is saved. */
export function ScriptWorkspace(props: EditorProps) {
  const [tab, setTab] = useState<'edit' | 'practise'>('edit')
  return (
    <>
      <div role="group" aria-label={t.title} className="mb-4 flex gap-2">
        {(['edit', 'practise'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={`min-h-11 flex-1 cursor-pointer rounded-btn border border-edge px-2 font-semibold ${tab === value ? 'border-brand bg-brand-soft text-brand-ink' : 'bg-surface hover:bg-raised'}`}
          >
            {t[value]}
          </button>
        ))}
      </div>
      {/* The editor stays mounted so unsaved text is never thrown away. */}
      <div hidden={tab !== 'edit'}>
        <NoteEditor {...props} />
      </div>
      {tab === 'practise' && <ScriptPractice language={props.language} body={props.initial.body} />}
    </>
  )
}
