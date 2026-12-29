'use client'

import { Mic, PenLine } from 'lucide-react'
import { useState } from 'react'
import { Segmented } from '@/components/audio/kit'
import { NoteEditor, type EditorProps } from '@/components/writing/NoteEditor'
import { speakingText } from '@/i18n/speaking'
import { ScriptPractice } from './ScriptPractice'

const t = speakingText.scripts
const TABS = [
  { value: 'edit', label: t.edit, icon: PenLine },
  { value: 'practise', label: t.practise, icon: Mic },
] as const

/** A saved script: change it, or practise what is saved. */
export function ScriptWorkspace(props: EditorProps) {
  const [tab, setTab] = useState<'edit' | 'practise'>('edit')
  return (
    <>
      <Segmented label={t.title} value={tab} options={TABS} onChange={setTab} className="mb-4" />
      {/* The editor stays mounted so unsaved text is never thrown away. */}
      <div hidden={tab !== 'edit'}>
        <NoteEditor {...props} />
      </div>
      {tab === 'practise' && <ScriptPractice language={props.language} body={props.initial.body} />}
    </>
  )
}
