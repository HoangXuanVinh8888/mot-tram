/** One caption: seconds from the start of the video, and what is said. */
export type Line = { start: number; end: number; text: string }
export type Parsed = { ok: true; lines: Line[] } | { ok: false; reason: 'empty' | 'no_times' }

export const TRANSCRIPT_LIMITS = { lines: 400, lineLength: 300, input: 100_000 } as const

/** The 11 characters that identify a YouTube video, from any usual form of its address. */
export function videoId(address: string): string | null {
  const value = address.trim()
  if (/^[\w-]{11}$/.test(value)) return value
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '')
  const parts = url.pathname.split('/').filter(Boolean)
  let id: string | null | undefined = null
  if (host === 'youtu.be') id = parts[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com')
    id = parts[0] === 'watch' ? url.searchParams.get('v') : ['shorts', 'embed', 'live', 'v'].includes(parts[0] ?? '') ? parts[1] : null
  return id && /^[\w-]{11}$/.test(id) ? id : null
}

const CLOCK = String.raw`(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?`
const RANGE = new RegExp(`^(${CLOCK})\\s*-->\\s*(${CLOCK})`)
const STAMP = new RegExp(`^\\[?(${CLOCK})\\]?(?=\\s|$)\\s*(.*)$`)
/** YouTube repeats each time in words for screen readers, and copying brings it along. */
const SPOKEN_TIME = /^(?:\d+\s*(?:hours?|minutes?|seconds?|giờ|phút|giây|小时|分钟|秒(?:钟)?)[,\s]*)+$/i

const HOURS = String.raw`(?:1\s*hour(?!s)|\d+\s*(?:hours|giờ|小时))`
const MINUTES = String.raw`(?:1\s*minute(?!s)|\d+\s*(?:minutes|phút|分钟))`
const SECONDS = String.raw`(?:1\s*second|\d+\s*(?:seconds|giây|秒钟|秒))`
/** Some browsers copy the time, the time in words and the caption with nothing between them: "0:1313 giâyHello". */
const GLUED = new RegExp(`^((?:\\d{1,2}:)?\\d{1,2}:\\d{2})\\s*((?:${HOURS}[,\\s]*)?(?:${MINUTES}[,\\s]*)?(?:${SECONDS})?)[,\\s]*(.*)$`, 'i')
/** Chapter titles sit between captions and are not spoken. */
const CHAPTER = /^(?:phân cảnh|chương|chapter|章节|第)\s*\d+\s*章?\s*[:：]/i

/** The time and the words of a row, when the time in words says the same as the clock. */
function glued(row: string): { start: number; text: string } | null {
  const match = row.match(GLUED)
  if (!match?.[2]) return null
  const start = seconds(match[1]!)
  const spoken = [...match[2].matchAll(/(\d+)\s*(hour|giờ|小时|minute|phút|分钟)?/gi)].reduce(
    (total, [, count, unit]) => total + Number(count) * (!unit ? 1 : /hour|giờ|小时/i.test(unit) ? 3600 : 60),
    0,
  )
  return spoken === start ? { start, text: match[3]! } : null
}

function seconds(clock: string): number {
  return clock.replace(',', '.').split(':').reduce((total, part) => total * 60 + Number(part), 0)
}

const clean = (text: string) =>
  text
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

/** Sound notes such as [Music] cannot be typed as an answer. */
const isNoise = (text: string) => !/[\p{L}\p{N}]/u.test(text.replace(/\[[^\]]*\]|\([^)]*\)|♪[^♪]*♪/g, ''))

/** Reads .srt and .vtt files, and the transcript copied from the YouTube page. */
export function parseTranscript(input: string): Parsed {
  const rows = input.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).map((row) => row.trim())
  if (!rows.some(Boolean)) return { ok: false, reason: 'empty' }

  const subtitleFile = rows.some((row) => RANGE.test(row))
  const found: { start: number; end: number | null; text: string[] }[] = []
  rows.forEach((row, i) => {
    const range = row.match(RANGE)
    if (range) {
      found.push({ start: seconds(range[1]!), end: seconds(range[2]!), text: [] })
      return
    }
    if (subtitleFile) {
      // The number above each time in an .srt file.
      if (/^\d+$/.test(row) && RANGE.test(rows[i + 1] ?? '')) return
    } else {
      if (CHAPTER.test(row)) return
      const joined = glued(row)
      if (joined) {
        found.push({ start: joined.start, end: null, text: joined.text ? [joined.text] : [] })
        return
      }
      const stamp = row.match(STAMP)
      if (stamp) {
        found.push({ start: seconds(stamp[1]!), end: null, text: stamp[2] ? [stamp[2]] : [] })
        return
      }
    }
    const last = found.at(-1)
    if (!last || !row || (!last.text.length && SPOKEN_TIME.test(row))) return
    last.text.push(row)
  })
  if (!found.length) return { ok: false, reason: 'no_times' }

  const lines: Line[] = []
  const inOrder = found.sort((a, b) => a.start - b.start)
  inOrder.forEach((item, i) => {
    const text = clean(item.text.join(' ')).slice(0, TRANSCRIPT_LIMITS.lineLength)
    if (!text || isNoise(text) || lines.length >= TRANSCRIPT_LIMITS.lines) return
    // Automatic captions show the same words twice while they scroll.
    if (lines.at(-1)?.text === text) return
    const next = inOrder.slice(i + 1).find((other) => other.start > item.start)?.start
    const end = item.end ?? next ?? item.start + 5
    lines.push({ start: item.start, end: Math.max(end, item.start + 0.5), text })
  })
  return lines.length ? { ok: true, lines } : { ok: false, reason: 'empty' }
}
