export const landingText = {
  // Non-breaking spaces keep each language name on one line.
  title: 'Mỗi ngày vài phút, tiếng Anh và tiếng Trung tự ngấm.',
  lead: 'Chemistry chọn sẵn bài cho hôm nay và nhắc lại đúng từ bạn sắp quên. Bạn chỉ cần bấm Học ngay.',
  signUp: 'Tạo tài khoản miễn phí',
  haveAccount: 'Tôi đã có tài khoản',
  signIn: 'Đăng nhập',

  reaction: {
    label: 'Thử trộn một từ tiếng Anh với một từ tiếng Trung',
    english: 'Tiếng Anh',
    chinese: 'Tiếng Trung',
    mix: (english: string, chinese: string) => `Trộn ${english} với ${chinese}`,
    hint: 'Bấm vào bình để trộn hai từ',
    mixing: 'Đang phản ứng',
    next: 'Trộn cặp khác',
    result: (meaning: string, english: string, chinese: string) => `Ra kết quả: ${meaning}. Tiếng Anh ${english}, tiếng Trung ${chinese}.`,
    caption: 'Một nghĩa, hai cách nói. Học một lần nhớ cả hai.',
  },

  dayTitle: 'Một ngày học trông thế nào',
  day: [
    { title: 'Mở Chemistry', body: 'Trang chủ đã chọn sẵn: hôm nay ôn từ nào, học thêm từ mới nào.' },
    { title: 'Bấm Học ngay', body: 'Chọn phiên 2, 10 hay 20 phút. Thẻ từ, nghe, gõ lại nối nhau, bạn không phải nghĩ xem làm gì tiếp.' },
    { title: 'Hôm sau quay lại', body: 'Từ sắp quên tự xuất hiện lại đúng lúc. Từ đã thuộc thì thưa dần.' },
  ],

  insideTitle: 'Bên trong có gì',
  inside: {
    words: { title: 'Thẻ từ có lịch ôn', body: 'Bộ từ theo trình độ, hoặc tự tạo bộ của bạn.' },
    dictation: { title: 'Nghe chép', body: 'Nghe một câu rồi gõ lại.' },
    speaking: { title: 'Luyện nói', body: 'Nói theo mẫu, thu âm, nghe lại chính mình.' },
    hanzi: { title: 'Viết chữ Hán', body: 'Tập từng nét trong ô tập viết.' },
    photo: { title: 'Chụp để học', body: 'Chụp đồ vật quanh bạn, lưu thành thẻ từ.' },
    exams: { title: 'Luyện đề', body: 'Đề mô phỏng TOEIC, IELTS và HSK, có sổ lỗi.' },
    game: { title: 'Chơi ghép từ', body: 'Ghép từ với nghĩa, có tính giờ.' },
    community: { title: 'Cộng đồng', body: 'Kết bạn, đấu từ, xem bảng xếp hạng.' },
  },

  topicsTitle: 'Bộ từ theo chủ đề bạn cần',
  topicsLead: 'Từ nhà cửa, ăn uống đến công việc IT. Chọn bộ nào, từ của bộ đó vào phiên học của bạn.',
  /** `slug` is a deck in content/decks; it picks the picture. */
  topics: [
    { slug: 'en-a2-travel', name: 'Du lịch' },
    { slug: 'zh-hsk1-an-uong', name: 'Ăn uống' },
    { slug: 'en-it-code', name: 'Viết code' },
    { slug: 'zh-hsk1-chao-hoi', name: 'Chào hỏi' },
    { slug: 'en-b1-feelings', name: 'Cảm xúc' },
    { slug: 'zh-hsk1-so-thoi-gian', name: 'Số và thời gian' },
    { slug: 'en-it-meetings', name: 'Họp nhóm IT' },
    { slug: 'zh-hsk1-gia-dinh-nha', name: 'Gia đình và nhà ở' },
  ],

  languagesTitle: 'Hai ngôn ngữ, một chỗ học',
  languagesLead: 'Học một hoặc cả hai. Bạn tự chia thời gian cho mỗi tiếng.',
  english: { name: 'Tiếng Anh', levels: 'Từ A1 đến B2', body: 'Từ vựng, nghe, nói, viết và đề mô phỏng TOEIC, IELTS.', sample: 'Good morning' },
  chinese: { name: 'Tiếng Trung', levels: 'Từ HSK1 đến HSK3', body: 'Chữ Hán kèm pinyin, thanh điệu, tập viết từng nét và đề HSK.', sample: '学', pinyin: 'xué', meaning: 'học' },

  freeTitle: 'Miễn phí và mã nguồn mở',
  freeBody: (license: string) =>
    `Chemistry không thu phí. Mã nguồn công khai theo giấy phép ${license}: ai cũng đọc, sửa và tự chạy được.`,

  footer: (license: string) => `Chemistry là phần mềm tự do, giấy phép ${license}.`,
  source: 'Mã nguồn',
  licenses: 'Giấy phép',
} as const

/** Word pairs for the flask on the landing page. Meanings and pinyin checked by hand. */
export const REACTIONS = [
  { english: 'apple', chinese: '苹果', pinyin: 'píngguǒ', meaning: 'quả táo', icon: 'apple' },
  { english: 'book', chinese: '书', pinyin: 'shū', meaning: 'quyển sách', icon: 'book' },
  { english: 'water', chinese: '水', pinyin: 'shuǐ', meaning: 'nước', icon: 'water' },
  { english: 'cat', chinese: '猫', pinyin: 'māo', meaning: 'con mèo', icon: 'cat' },
  { english: 'moon', chinese: '月亮', pinyin: 'yuèliang', meaning: 'mặt trăng', icon: 'moon' },
  { english: 'tea', chinese: '茶', pinyin: 'chá', meaning: 'trà', icon: 'tea' },
] as const
