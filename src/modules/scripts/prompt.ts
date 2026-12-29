export type PromptMistake = { given: string; expected: string; note?: string }
export type AiRequest = {
  kind: 'script' | 'writing'
  language: 'en' | 'zh'
  level: string
  title: string
  /** The situation of a script, or the task of a writing exercise. */
  task: string
  text: string
  mistakes: readonly PromptMistake[]
}

const clip = (value: string, max = 200) => (value.length > max ? `${value.slice(0, max)}…` : value).replaceAll(/\s+/g, ' ').trim()

/** A ready request, in Vietnamese, to paste into any chatbot. */
export function buildAiRequest(request: AiRequest): string {
  const language = request.language === 'en' ? 'tiếng Anh' : 'tiếng Trung (chữ giản thể)'
  const script = request.kind === 'script'
  const lines = [
    `Mình là người Việt đang học ${language}, trình độ ${request.level}.`,
    script ? 'Đây là kịch bản tập nói mình tự viết.' : 'Đây là bài viết của mình.',
    '',
    `${script ? 'Chủ đề' : 'Tiêu đề'}: ${clip(request.title) || '(chưa đặt)'}`,
    `${script ? 'Tình huống' : 'Đề bài'}: ${clip(request.task, 1000) || '(tự do)'}`,
    '',
    script ? 'Kịch bản:' : 'Bài viết:',
    '"""',
    request.text.trim() || '(mình chưa viết gì, hãy gợi ý cách bắt đầu)',
    '"""',
  ]
  if (request.mistakes.length) {
    lines.push('', 'Lỗi gần đây mình hay mắc:')
    for (const m of request.mistakes) lines.push(`- Mình viết "${clip(m.given) || '(bỏ trống)'}", đúng là "${clip(m.expected)}"${m.note ? ` (${clip(m.note)})` : ''}`)
  }
  lines.push(
    '',
    'Hãy giúp mình:',
    '1. Sửa lỗi, giải thích ngắn bằng tiếng Việt.',
    `2. Gợi ý cách nói tự nhiên hơn, vẫn vừa trình độ ${request.level}.`,
    script
      ? '3. Sau đó nhập vai người đối thoại trong tình huống này, nói từng câu một và chờ mình trả lời.'
      : '3. Cuối cùng cho mình một đề nhỏ tiếp theo để luyện đúng chỗ còn yếu.',
  )
  if (request.language === 'zh') lines.push('Kèm pinyin cho các câu tiếng Trung.')
  return lines.join('\n')
}
