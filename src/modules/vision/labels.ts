export type ObjectLabel = { index: number; en: string; zh: string; pinyin: string; vi: string }

/** Lower case without accents or tone marks, so "chuot" finds "chuột" and "shubiao" finds "shǔbiāo". */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().trim()
}

/** Names that contain the query, those that start with it (or have a word that does) first. */
export function searchLabels(labels: readonly ObjectLabel[], query: string, limit: number): ObjectLabel[] {
  const wanted = fold(query)
  if (!wanted) return []
  const tight = wanted.replaceAll(' ', '')
  const ranked = labels.flatMap((label) => {
    const names = [fold(label.vi), fold(label.en), label.zh, fold(label.pinyin).replaceAll(' ', '')]
    const rank = names.some((name) => name === wanted)
      ? 0
      : names.some((name) => name.startsWith(wanted) || name.includes(` ${wanted}`))
        ? 1
        : names.some((name) => name.includes(wanted)) || names[3]!.includes(tight)
          ? 2
          : -1
    return rank < 0 ? [] : [{ label, rank }]
  })
  return ranked
    .sort((a, b) => a.rank - b.rank || a.label.vi.length - b.label.vi.length)
    .slice(0, limit)
    .map((entry) => entry.label)
}
