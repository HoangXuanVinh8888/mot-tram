/** English is measured in words, Chinese in characters; punctuation counts in neither. */
export function writingLength(text: string, language: 'en' | 'zh'): number {
  if (language === 'zh') return text.match(/[\p{L}\p{N}]/gu)?.length ?? 0
  return text.match(/[\p{L}\p{N}]+(?:['’\-.,][\p{L}\p{N}]+)*/gu)?.length ?? 0
}
