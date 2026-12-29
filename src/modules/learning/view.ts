/** Shapes passed from the server to the screens. Nothing here may carry the answer to an open question. */
import type { LanguageCode, SessionMinutes } from '@/config/learning'
import type { Activity } from './activity'

export type Face = { term: string; reading: string; meaning: string }
export type WordFace = Face & {
  wordId: string
  example: string
  exampleReading: string
  exampleVi: string
  emoji: string
  photo: boolean
}

export type Picture = Pick<WordFace, 'wordId' | 'emoji' | 'photo'>

export type ItemView = { index: number; isNew: boolean; language: LanguageCode } & (
  | { activity: 'flashcard'; term: string; reading: string; /** Back at the end of the session because it was starred. */ again: boolean }
  | { activity: 'choice'; term: string; reading: string; options: string[] }
  | { activity: 'reverse'; meaning: string; picture: Picture; options: { term: string; reading: string }[] }
  | { activity: 'typing'; meaning: string; picture: Picture }
  | { activity: 'listening'; term: string; reading: string; options: string[] }
)

export type Summary = {
  points: number
  right: number
  total: number
  dueSoon: number
  next: { term: string; meaning: string; days: number }[]
}

export type SessionState = {
  id: string
  language: LanguageCode
  minutes: SessionMinutes
  reason: string
  total: number
  item: ItemView | null
  summary: Summary | null
}

export type Feedback = { correct: boolean; points: number; word: WordFace; activity: Activity }

/** On a flashcard: `star` means not remembered yet, `known` means the person went on without turning it. */
export type Answer = { choice?: number; text?: string; star?: boolean; known?: boolean; responseMs?: number }
