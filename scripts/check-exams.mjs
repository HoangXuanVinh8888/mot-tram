// Checks the private exam papers before seeding: node scripts/check-exams.mjs [slug]
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('../content/private/exams/', import.meta.url))
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json') && (!process.argv[2] || f === `${process.argv[2]}.json`)) : []
const seen = new Map()
let problems = 0
for (const file of files) {
  const say = (text) => (problems++, console.log(`${file}: ${text}`))
  let exam
  try {
    exam = JSON.parse(readFileSync(dir + file, 'utf8'))
  } catch (error) {
    say(error.message)
    continue
  }
  if (`${exam.slug}.json` !== file) say('slug khác tên file')
  if (!['toeic', 'ielts', 'hsk'].includes(exam.kind)) say('kind sai')
  if (exam.language !== (exam.kind === 'hsk' ? 'zh' : 'en')) say('language sai')
  if (!(exam.minutes >= 1 && exam.minutes <= 240) || !exam.title || !exam.description) say('thiếu minutes, title hoặc description')
  if (exam.reviewed !== false) say('reviewed phải là false khi chưa có người duyệt')
  const passages = new Map((exam.passages ?? []).map((p) => [p.key, p]))
  if (passages.size !== (exam.passages ?? []).length) say('trùng key đoạn')
  const used = new Set()
  const keys = new Set()
  const spread = {}
  for (const q of exam.questions) {
    const at = `${q.key} (${q.part})`
    if (keys.has(q.key)) say(`${at} trùng key`)
    keys.add(q.key)
    if (!q.prompt || !q.explanation || !q.part) say(`${at} thiếu prompt, part hoặc explanation`)
    if (!['listening', 'reading'].includes(q.skill)) say(`${at} skill sai`)
    if (q.passage) {
      used.add(q.passage)
      if (!passages.has(q.passage)) say(`${at} trỏ tới đoạn không có`)
      else if (passages.get(q.passage).skill !== q.skill) say(`${at} khác skill với đoạn`)
    } else if (q.skill === 'listening') say(`${at} câu nghe không có đoạn`)
    if (q.kind === 'choice') {
      if (q.choices.length < 2 || new Set(q.choices).size !== q.choices.length) say(`${at} lựa chọn thiếu hoặc trùng`)
      if (q.accepted.length !== 1 || !q.choices.includes(q.accepted[0])) say(`${at} đáp án không nằm trong lựa chọn`)
      const place = q.choices.indexOf(q.accepted[0])
      spread[q.choices.length] ??= {}
      spread[q.choices.length][place] = (spread[q.choices.length][place] ?? 0) + 1
    } else if (q.kind === 'text') {
      if (q.choices.length || !q.accepted.length || q.accepted.some((a) => !a.trim())) say(`${at} câu điền thiếu đáp án`)
    } else say(`${at} kind sai`)
    const text = `${q.passage ? passages.get(q.passage)?.body : ''}|${q.prompt}|${q.choices.join('|')}`
    if (seen.has(text)) say(`${at} giống hệt ${seen.get(text)}`)
    seen.set(text, `${file} ${q.key}`)
  }
  for (const key of passages.keys()) if (!used.has(key)) say(`đoạn ${key} không có câu hỏi`)
  for (const [size, places] of Object.entries(spread)) {
    const counts = Array.from({ length: +size }, (_, i) => places[i] ?? 0)
    const total = counts.reduce((a, b) => a + b, 0)
    if (total >= 12 && Math.max(...counts) > (total / +size) * 1.7) say(`đáp án dồn một chỗ (${size} lựa chọn): ${counts.join('/')}`)
  }
  const parts = Object.entries(Object.groupBy(exam.questions, (q) => q.part)).map(([part, list]) => `${part}=${list.length}`)
  console.log(`${file}: ${exam.questions.length} câu, ${exam.minutes} phút; ${parts.join(', ')}`)
}
console.log(problems ? `${problems} lỗi` : 'ĐẠT')
process.exit(problems ? 1 : 0)
