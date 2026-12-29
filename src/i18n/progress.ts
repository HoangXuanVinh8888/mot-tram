export const progressText = {
  title: 'Tiến độ',
  lead: 'Nghỉ vài hôm không mất gì cả. Cứ nhìn xem mình đang đi tới đâu.',
  editPlan: 'Sửa kế hoạch',
  empty: 'Bạn chưa trả lời câu nào nên chưa có gì để vẽ. Học thử một phiên 2 phút là có số liệu.',
  startNow: 'Vào học',
  week: 'Tuần này',
  goal: (days: number, goal: number) => (days >= goal ? `${days}/${goal} ngày. Đạt mục tiêu tuần rồi.` : `${days}/${goal} ngày.`),
  daysTitle: 'Số ngày học trong 8 tuần',
  daysRow: (days: number, goal: number) => `${days}/${goal} ngày${days >= goal ? ' ✓ đạt' : ''}`,
  timeTitle: 'Thời gian học',
  pointsTitle: 'Điểm',
  rememberedTitle: 'Số từ đang nhớ được',
  rememberedNote: 'Tính những từ mà lần trả lời gần nhất đến cuối tuần đó là đúng.',
  totals: (known: number, learning: number) => `Hiện có ${known} từ đã thuộc, ${learning} từ đang học.`,
  minutes: (seconds: number) => (seconds > 0 && seconds < 60 ? 'dưới 1 phút' : `${Math.round(seconds / 60)} phút`),
  points: (n: number) => `${n} điểm`,
  words: (n: number) => `${n} từ`,
  weekOf: (day: string) => `Tuần ${day.slice(8, 10)}/${day.slice(5, 7)}`,
  skillsTitle: 'Độ chính xác theo kỹ năng (30 ngày)',
  skillsEmpty: '30 ngày qua chưa có câu trả lời nào.',
  skillRow: (correct: number, answered: number) => `${Math.round((correct / answered) * 100)}% (${correct}/${answered})`,
  weakTitle: 'Điểm yếu',
  weakNone: (min: number, below: number) => `Chưa thấy điểm yếu nào. Một kỹ năng bị coi là yếu khi có từ ${min} câu trở lên và đúng dưới ${below}%.`,
  weak: 'Cần luyện thêm',
  dueTitle: 'Từ đến hạn ôn trong 7 ngày tới',
  dueEmpty: '7 ngày tới chưa có từ nào đến hạn.',
  today: 'Hôm nay',
  soon: 'Sắp đến hạn nhất',
  languages: { en: 'Tiếng Anh', zh: 'Tiếng Trung' },
  skills: {
    vocab: 'Từ vựng',
    listening: 'Nghe',
    reading: 'Đọc',
    spelling: 'Chính tả',
    speaking: 'Nói',
    writing: 'Viết',
    tone: 'Thanh điệu',
    pinyin: 'Pinyin',
    hanzi: 'Chữ Hán',
    grammar: 'Ngữ pháp',
  } as Record<string, string>,
} as const

/** 'grammar:past-simple' reads as "Ngữ pháp: past simple". */
export function skillName(skill: string): string {
  const [group = skill, detail] = skill.split(':')
  const name = progressText.skills[group] ?? group
  return detail ? `${name}: ${detail.replace(/-/g, ' ')}` : name
}
