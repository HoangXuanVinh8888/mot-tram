export const isHanCharacter = (value: string) => Array.from(value).length === 1 && /^\p{Script=Han}$/u.test(value)

/** The Chinese characters of some texts, each once, in the order they appear. */
export function hanCharacters(texts: readonly string[], limit = 60): string[] {
  const found = new Set<string>()
  for (const text of texts)
    for (const character of text)
      if (isHanCharacter(character)) {
        found.add(character)
        if (found.size >= limit) return [...found]
      }
  return [...found]
}

/** The faint model to trace gets fainter each time the character is written right, down to the faintest. */
export const OUTLINE_SHADES = ['#9aa3ae', '#bcc3cb', '#d9dde2'] as const
export const outlineShade = (successes: number): string =>
  OUTLINE_SHADES[Math.min(Math.max(Math.floor(successes) || 0, 0), OUTLINE_SHADES.length - 1)]!
/** After this many successes, writing from memory is suggested. */
export const READY_FOR_MEMORY = OUTLINE_SHADES.length
