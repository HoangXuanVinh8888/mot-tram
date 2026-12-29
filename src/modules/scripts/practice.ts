export type PracticeLine = { speaker: string; text: string }
export type HideLevel = 'full' | 'hint' | 'none'
type Language = 'en' | 'zh'

/** One line to practise per written line; long paragraphs are cut after sentences. A leading "A:" is the speaker. */
export function practiceLines(body: string): PracticeLine[] {
  return body.split(/\n+/).flatMap((raw) => {
    const [, speaker = '', rest = ''] = raw.trim().match(/^([^:：.!?。！？]{1,16}[:：])?\s*(.*)$/u) ?? []
    const sentences = rest.length > 80 ? (rest.match(/[^.!?。！？]+[.!?。！？]*["'”’」]?\s*/gu) ?? [rest]) : [rest]
    return sentences.map((s) => s.trim()).filter(Boolean).map((text) => ({ speaker, text }))
  })
}

/**
 * The line as shown at a hiding step. 'hint' keeps the first letter of each English word, or the first
 * two characters of each Chinese clause. Punctuation stays so the shape of the sentence is visible.
 */
export function maskLine(text: string, language: Language, level: HideLevel): string {
  if (level === 'full') return text
  if (level === 'none') return ''
  if (language === 'en') return text.replace(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu, (word) => word[0] + '_'.repeat(Math.min(word.length - 1, 8)))
  let inClause = 0
  return Array.from(text, (character) => {
    if (!/[\p{L}\p{N}]/u.test(character)) {
      inClause = 0
      return character
    }
    return inClause++ < 2 ? character : '□'
  }).join('')
}
