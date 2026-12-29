// Checks content/decks/zh-*.json against CC-CEDICT and the deck format.
// Usage: node scripts/check-chinese.mjs <path to cedict_1_0_ts_utf-8_mdbg.txt>
// CC-CEDICT is CC BY-SA 4.0. It is only read here, never copied into the repo.
// Exit code 1 when there are errors; warnings (neutral tone vs full tone) do not fail.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const decksDir = join(root, 'content', 'decks')
const cedictPath = process.argv[2]
if (!cedictPath || !existsSync(cedictPath)) {
  console.error('Usage: node scripts/check-chinese.mjs <path to cedict_1_0_ts_utf-8_mdbg.txt>')
  process.exit(2)
}

const HAN = /\p{Script=Han}/gu
const ERROR_WEIGHT = 1000

// Tone-marked vowels -> base letter and tone (1-4). ü is written v internally.
const MARK_INFO = new Map()
const VOWEL_MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', v: 'ǖǘǚǜ' }
for (const [base, marks] of Object.entries(VOWEL_MARKS)) {
  ;[...marks].forEach((ch, k) => MARK_INFO.set(ch, { base, tone: k + 1 }))
}
for (const [ch, base, tone] of [['ń', 'n', 2], ['ň', 'n', 3], ['ǹ', 'n', 4], ['ḿ', 'm', 2]]) MARK_INFO.set(ch, { base, tone })

// "ni3 hao3" -> { letters: "nihao", syllables: [{ letters: "ni", tone: 3 }, ...] }; tone 5 (neutral) becomes 0.
function parseNumbered(pinyin) {
  // Some glosses run syllables together ("zhi1dao5"): split after each tone digit.
  const syllables = pinyin.trim().replace(/([0-5])(?=[a-zA-Z])/g, "$1 ").split(/\s+/).map((s) => {
    const m = s.match(/^([a-zA-Z:]+)([0-5])?$/)
    if (!m) return null
    const letters = m[1].toLowerCase().replace('u:', 'v').replace('ü', 'v')
    const tone = m[2] === undefined || m[2] === '5' || m[2] === '0' ? 0 : Number(m[2])
    return { letters, tone }
  })
  if (syllables.some((s) => s === null)) return null
  return { letters: syllables.map((s) => s.letters).join(''), syllables }
}

// Tone-marked text -> letters (ü as v) and a tone per letter (0 when no mark).
function parseMarked(text) {
  const letters = []
  const tones = []
  for (const ch of text.normalize('NFC')) {
    const info = MARK_INFO.get(ch)
    if (info) {
      letters.push(info.base)
      tones.push(info.tone)
    } else if (/^[a-zü]$/i.test(ch)) {
      letters.push(ch.toLowerCase().replace('ü', 'v'))
      tones.push(0)
    }
  }
  return { letters: letters.join(''), tones }
}

const rangeTone = (tones, start, end) => {
  for (let k = start; k < end; k++) if (tones[k]) return tones[k]
  return 0
}

// Compares a marked reading with one dictionary reading. Returns the list of errors and warnings.
function compareSyllables(mine, dict) {
  const errors = []
  const warnings = []
  if (mine.letters !== dict.letters) return { errors: ['letters differ'], warnings }
  let pos = 0
  for (const syl of dict.syllables) {
    const end = pos + syl.letters.length
    const got = rangeTone(mine.tones, pos, end)
    if (got !== syl.tone) {
      if (got === 0 || syl.tone === 0) warnings.push(`${syl.letters}: neutral vs full tone`)
      else errors.push(`${syl.letters}: tone ${got} in text, dictionary tone ${syl.tone}`)
    }
    pos = end
  }
  return { errors, warnings }
}

// Dictionary
const cedictEntries = new Map() // simplified term -> [parsed readings]
const charReadings = new Map() // single Han character -> [parsed readings]
const line = /^(\S+) (\S+) \[([^\]]+)\] \//
for (const raw of readFileSync(cedictPath, 'utf8').split(/\r?\n/)) {
  if (raw.startsWith('#')) continue
  const m = raw.match(line)
  if (!m) continue
  const simp = m[2]
  // The gloss may list another pronunciation ("also pr. [yao4]"); both count as readings.
  const pinyins = [m[3], ...[...raw.matchAll(/also pr\. \[([^\]]+)\]/g)].map((x) => x[1])]
  for (const pinyin of pinyins) {
    const reading = parseNumbered(pinyin)
    if (!reading) continue
    if (!cedictEntries.has(simp)) cedictEntries.set(simp, [])
    cedictEntries.get(simp).push(reading)
    if ([...simp].length === 1) {
      if (!charReadings.has(simp)) charReadings.set(simp, [])
      charReadings.get(simp).push(reading)
    }
  }
}

// Term reading: best of all dictionary readings for the simplified term.
function checkTermReading(term, reading) {
  const candidates = cedictEntries.get(term) ?? []
  if (candidates.length === 0) return { errors: [`"${term}" is not in CC-CEDICT`], warnings: [] }
  const mine = parseMarked(reading.replace(/\s+/g, ''))
  let best = null
  for (const dict of candidates) {
    const res = compareSyllables(mine, dict)
    if (!best || res.errors.length < best.errors.length || (res.errors.length === best.errors.length && res.warnings.length < best.warnings.length)) best = res
    if (best.errors.length === 0 && best.warnings.length === 0) break
  }
  return best
}

// Example reading: each Han character needs one syllable from its dictionary readings, in order.
function checkExampleReading(example, exampleReading) {
  const chars = [...example].filter((c) => /\p{Script=Han}/u.test(c))
  const missing = chars.filter((c) => !charReadings.has(c))
  if (missing.length) return { errors: [`no dictionary reading for ${missing.join(' ')}`], warnings: [] }
  const mine = parseMarked(exampleReading)
  const L = mine.letters.length
  const n = chars.length
  const cost = Array.from({ length: n + 1 }, () => new Array(L + 1).fill(Infinity))
  cost[0][0] = 0
  for (let j = 0; j < n; j++) {
    for (let i = 0; i <= L; i++) {
      if (cost[j][i] === Infinity) continue
      for (const cand of charReadings.get(chars[j])) {
        const syl = cand.syllables[0]
        const end = i + syl.letters.length
        if (end > L || mine.letters.slice(i, end) !== syl.letters) continue
        const got = rangeTone(mine.tones, i, end)
        let add = 0
        if (got !== syl.tone) add = got === 0 || syl.tone === 0 ? 1 : ERROR_WEIGHT
        const next = cost[j][i] + add
        if (next < cost[j + 1][end]) cost[j + 1][end] = next
      }
    }
  }
  const total = cost[n][L]
  if (total === Infinity) {
    const unmatched = chars.filter((c) => !charReadings.get(c).some((r) => mine.letters.includes(r.letters)))
    return { errors: [`exampleReading does not fit the characters${unmatched.length ? ` (no match for ${[...new Set(unmatched)].join(' ')})` : ''}`], warnings: [] }
  }
  const errors = total >= ERROR_WEIGHT ? [`${Math.floor(total / ERROR_WEIGHT)} tone(s) in exampleReading differ from the dictionary`] : []
  const warnings = total % ERROR_WEIGHT > 0 ? [`${total % ERROR_WEIGHT} neutral vs full tone in exampleReading`] : []
  return { errors, warnings }
}

// Deck format
const LIMITS = { term: 80, reading: 120, meaning: 160, example: 300, exampleReading: 400 }
const errors = []
const warnings = []
const seenKeys = new Map()
const positions = new Map()
let totalWords = 0
const files = readdirSync(decksDir).filter((f) => /^zh-.*\.json$/.test(f)).sort()

for (const file of files) {
  const slug = file.replace(/\.json$/, '')
  const where = (word) => (word ? `${slug} / ${word}` : slug)
  let deck
  try {
    deck = JSON.parse(readFileSync(join(decksDir, file), 'utf8'))
  } catch (err) {
    errors.push(`${slug}: invalid JSON (${err.message})`)
    continue
  }
  if (deck.slug !== slug) errors.push(`${slug}: slug field "${deck.slug}" differs from file name`)
  if (deck.language !== 'zh') errors.push(`${slug}: language must be "zh"`)
  for (const key of ['title', 'description', 'topic']) {
    if (typeof deck[key] !== 'string' || !deck[key].trim()) errors.push(`${slug}: ${key} is required`)
  }
  if (!/^HSK[1-6]$/.test(deck.level ?? '')) errors.push(`${slug}: level must look like HSK1`)
  if (!Number.isInteger(deck.position) || deck.position < 1 || deck.position > 12) errors.push(`${slug}: position must be 1..12`)
  else {
    if (positions.has(deck.position)) errors.push(`${slug}: position ${deck.position} already used by ${positions.get(deck.position)}`)
    positions.set(deck.position, slug)
  }
  if (deck.reviewed !== false) errors.push(`${slug}: reviewed must be false`)
  if (!Array.isArray(deck.words)) {
    errors.push(`${slug}: words must be an array`)
    continue
  }
  if (deck.words.length !== 25) errors.push(`${slug}: ${deck.words.length} words, expected 25`)
  totalWords += deck.words.length

  const termsHere = new Set()
  for (const w of deck.words) {
    const name = where(w?.term)
    for (const key of ['term', 'reading', 'meaning', 'example', 'exampleReading', 'exampleVi']) {
      if (typeof w?.[key] !== 'string' || !w[key].trim()) errors.push(`${name}: ${key} is required`)
    }
    if (!w || typeof w !== 'object') continue
    if (w.sense !== undefined && !['2', '3'].includes(w.sense)) errors.push(`${name}: sense must be "2" or "3"`)
    if (w.emoji !== undefined && typeof w.emoji !== 'string') errors.push(`${name}: emoji must be a string`)
    for (const [key, max] of Object.entries(LIMITS)) {
      if (typeof w[key] === 'string' && w[key].length > max) errors.push(`${name}: ${key} has ${w[key].length} chars, limit ${max}`)
    }
    if (typeof w.term !== 'string') continue
    if (!/\p{Script=Han}/u.test(w.term)) errors.push(`${name}: term has no Chinese character`)

    const key = `${w.term}|${w.sense ?? '1'}`
    if (termsHere.has(key)) errors.push(`${name}: duplicate term in this deck`)
    termsHere.add(key)
    if (seenKeys.has(key)) errors.push(`${name}: same term and sense also in ${seenKeys.get(key)}`)
    else seenKeys.set(key, slug)

    const hanCount = (w.example ?? '').match(HAN)?.length ?? 0
    if (hanCount < 4 || hanCount > 12) errors.push(`${name}: example has ${hanCount} Chinese characters, need 4..12`)
    if (typeof w.example === 'string' && !w.example.includes(w.term)) errors.push(`${name}: example does not contain the term`)

    // Dictionary checks
    if (typeof w.reading === 'string' && typeof w.term === 'string') {
      const t = checkTermReading(w.term, w.reading)
      t.errors.forEach((e) => errors.push(`${name}: reading "${w.reading}": ${e}`))
      t.warnings.forEach((e) => warnings.push(`${name}: reading "${w.reading}": ${e}`))
    }
    if (typeof w.exampleReading === 'string' && typeof w.example === 'string') {
      const e = checkExampleReading(w.example, w.exampleReading)
      e.errors.forEach((msg) => errors.push(`${name}: exampleReading: ${msg}`))
      e.warnings.forEach((msg) => warnings.push(`${name}: exampleReading: ${msg}`))
    }
  }
}

if (positions.size !== files.length) errors.push(`expected ${files.length} decks with distinct positions`)
console.log(`Checked ${files.length} zh decks, ${totalWords} words, against ${cedictEntries.size} CC-CEDICT headwords.`)
for (const e of errors) console.log(`ERROR   ${e}`)
for (const w of warnings) console.log(`WARNING ${w}`)
console.log(`${errors.length} error(s), ${warnings.length} warning(s).`)
process.exit(errors.length ? 1 : 0)
