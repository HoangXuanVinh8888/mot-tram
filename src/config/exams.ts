/**
 * Numbers for practice exams. None of the scores below is official: our papers are short and unreviewed,
 * and we are not affiliated with ETS, the IELTS partners or the HSK organisers.
 */
export const EXAM_KINDS = ['toeic', 'ielts', 'hsk'] as const
export type ExamKind = (typeof EXAM_KINDS)[number]

export const EXAM = {
  /** How often one recording may be played in exam mode. */
  maxPlays: 2,
  speechRate: 0.9,
  /** Answers that arrive this long after time ran out still count, for slow or dropped networks. */
  graceSeconds: 120,
  answerMaxLength: 200,
  startsPerDay: 40,
  /** Width of the score range, in standard errors of the share of right answers (Wilson interval). */
  rangeZ: 1,
  /** A TOEIC or IELTS skill gets no estimate when a smaller share of its questions was answered. */
  minAnsweredShare: 0.5,
  /** Parts that test grammar and vocabulary rather than comprehension. */
  grammarParts: { toeic: ['Part 5', 'Part 6'], ielts: [], hsk: [] } as Record<ExamKind, string[]>,
}

/**
 * TOEIC Listening and Reading are each reported from 5 to 495 in steps of 5.
 * Source: ETS, "TOEIC Listening and Reading Test Scores" (ets.org/toeic). ETS does not publish a raw
 * score conversion, so we scale the share of right answers in a straight line and show a range.
 */
export const TOEIC_SCALE = { min: 5, max: 495, step: 5 }

/**
 * IELTS raw mark (out of 40) needed for each band, Listening and Academic Reading.
 * Source: ielts.org, "IELTS scoring in detail" (approximate marks for bands 5, 6, 7 and 8). The half
 * bands, 4 and 9 follow the approximation commonly published by test centres. Real boundaries vary.
 */
export const IELTS_BANDS: Record<'listening' | 'reading', readonly (readonly [raw: number, band: number])[]> = {
  listening: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4]],
  reading: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4]],
}
export const IELTS_RAW_MAX = 40

/** HSK 1 passes at 120 of 200 points and HSK 2 at 180 of 300. Source: chinesetest.cn/HSK/1 and /HSK/2. */
export const HSK_PASS_PERCENT = 60

/** Free sample papers from the exam owners. We link to them because their questions may not be copied here. */
export const OFFICIAL_SAMPLES: { kind: ExamKind; title: string; url: string; note: string }[] = [
  { kind: 'toeic', title: 'TOEIC Listening & Reading', url: 'https://www.ets.org/toeic/test-takers/listening-reading/prepare/sample-test.html', note: 'Trang đề mẫu của ETS, tải PDF' },
  { kind: 'ielts', title: 'IELTS Academic', url: 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test', note: 'Câu hỏi mẫu của IELTS, có đáp án' },
  { kind: 'hsk', title: 'HSK 1', url: 'https://www.csuohio.edu/sites/default/files/HSK1.pdf', note: 'Đề mẫu PDF, trường Cleveland State lưu' },
  { kind: 'hsk', title: 'HSK 2', url: 'https://www.csuohio.edu/sites/default/files/HSK2.pdf', note: 'Đề mẫu PDF, trường Cleveland State lưu' },
  { kind: 'hsk', title: 'HSK 3', url: 'https://www.csuohio.edu/sites/default/files/HSK3.pdf', note: 'Đề mẫu PDF, trường Cleveland State lưu' },
  { kind: 'hsk', title: 'HSK 4', url: 'https://www.csuohio.edu/sites/default/files/HSK4.pdf', note: 'Đề mẫu PDF, trường Cleveland State lưu' },
]
