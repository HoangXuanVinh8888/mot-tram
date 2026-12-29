export const writingText = {
  title: 'Luyện viết',
  lead: 'Viết vài câu theo đề ngắn. Không chấm điểm, không ai soi.',
  promptsTitle: (level: string) => `Đề ở mức ${level}`,
  free: 'Viết tự do',
  freeTask: 'Viết điều bạn muốn, dài ngắn tùy bạn.',
  saved: 'Bài đã lưu',
  empty: 'Chưa có bài nào. Chọn một đề ở trên, viết hai câu cũng tính.',
  back: 'Về danh sách bài viết',
  newHeading: 'Bài mới',
  titleLabel: 'Tiêu đề',
  task: 'Đề bài',
  bodyLabel: 'Bài của bạn',
  starters: 'Câu mở đầu, bấm để chèn',
  phrases: 'Mẫu câu hữu ích, bấm để chèn',
  words: (n: number) => `${n} từ`,
  characters: (n: number) => `${n} chữ`,
  save: 'Lưu',
  saving: 'Đang lưu…',
  savedNow: 'Đã lưu.',
  restored: 'Đã khôi phục bản nháp chưa lưu trên máy này.',
  discard: 'Bỏ bản nháp',
  draftNote: 'Bản nháp tự giữ trên máy này cho đến khi bạn lưu.',
  offline: 'Đang không có mạng. Bài vẫn được giữ trên máy, có mạng rồi bấm Lưu.',
  errors: {
    invalid: 'Cần có tiêu đề, và bài không quá 10.000 ký tự.',
    tooFast: 'Bạn lưu nhiều quá trong một ngày. Mai thử lại nhé, bản nháp vẫn còn.',
    gone: 'Bài này không còn nữa. Chép phần chữ ra trước khi rời trang.',
    failed: 'Chưa lưu được. Bản nháp vẫn còn, thử lại nhé.',
  },
  remove: 'Xóa bài',
  removeConfirm: 'Xóa hẳn bài này? Không lấy lại được.',
  removeYes: 'Xóa hẳn',
  removeNo: 'Giữ lại',
  removeFailed: 'Chưa xóa được. Thử lại nhé.',
  checklist: 'Tự soát trước khi xong',
  checks: {
    en: ['Câu nào cũng có chủ ngữ và động từ.', 'Thì của động từ khớp với thời gian.', 'Danh từ đếm được có a, the hoặc số nhiều.', 'Đầu câu viết hoa, cuối câu có dấu.', 'Đọc to một lần, chỗ nào vấp thì sửa.'],
    zh: ['Thời gian và nơi chốn đứng trước động từ.', 'Đúng lượng từ (个, 本, 杯…).', 'Kiểm tra chỗ dùng 了, 过, 在.', 'Không nhầm các chữ gần giống nhau.', 'Đọc to một lần, chỗ nào vấp thì sửa.'],
  },
  copy: {
    button: 'Sao chép yêu cầu cho AI',
    explain: 'Dán vào chatbot bạn đang dùng để được sửa bài và nhập vai. Yêu cầu gồm bài của bạn, trình độ và vài lỗi gần đây.',
    done: 'Đã sao chép. Mở chatbot và dán vào.',
    manual: 'Máy không cho sao chép tự động. Chọn hết chữ trong ô dưới rồi chép tay.',
    show: 'Xem nội dung sẽ chép',
    box: 'Yêu cầu cho AI',
  },
} as const

type Prompt = { id: string; title: string; task: string; starter: string }

export const PROMPTS: Record<string, Prompt[]> = {
  A1: [
    { id: 'a1-me', title: 'Về bạn', task: 'Viết 3 câu giới thiệu: tên, công việc, một thứ bạn thích.', starter: 'My name is ' },
    { id: 'a1-desk', title: 'Bàn làm việc', task: 'Trên bàn bạn có gì? Viết 3 câu với "There is" và "There are".', starter: 'On my desk, there is ' },
    { id: 'a1-day', title: 'Một ngày', task: 'Viết 4 câu về việc bạn làm mỗi ngày.', starter: 'I get up at ' },
  ],
  A2: [
    { id: 'a2-yesterday', title: 'Hôm qua', task: 'Kể 5 câu về hôm qua, dùng quá khứ đơn.', starter: 'Yesterday I ' },
    { id: 'a2-message', title: 'Xin đến muộn', task: 'Nhắn cho nhóm: bạn sẽ đến muộn, vì sao, khi nào đến.', starter: 'Hi all, ' },
    { id: 'a2-weekend', title: 'Cuối tuần tới', task: 'Bạn định làm gì cuối tuần này? Dùng "going to".', starter: 'This weekend I am going to ' },
  ],
  B1: [
    { id: 'b1-bug', title: 'Báo lỗi', task: 'Mô tả một lỗi: bạn làm gì, mong đợi gì, thực tế ra sao.', starter: 'When I ' },
    { id: 'b1-learn', title: 'Điều mới học', task: 'Kể một điều bạn mới học và vì sao nó có ích.', starter: 'Recently I learned ' },
    { id: 'b1-opinion', title: 'Làm ở nhà hay đến chỗ làm', task: 'Bạn thích cách nào? Nêu hai lý do và một điểm trừ.', starter: 'I prefer ' },
  ],
  B2: [
    { id: 'b2-proposal', title: 'Đề xuất thay đổi', task: 'Đề xuất một thay đổi cho nhóm: vấn đề, cách làm, rủi ro.', starter: 'I would like to suggest ' },
    { id: 'b2-ai', title: 'Công cụ AI', task: 'Công cụ AI thay đổi công việc của bạn thế nào? Nêu cả hai mặt.', starter: 'Over the past year, ' },
    { id: 'b2-feedback', title: 'Góp ý khéo', task: 'Góp ý cho đồng nghiệp về một việc chưa ổn mà không làm họ buồn.', starter: 'I really liked how you ' },
  ],
  HSK1: [
    { id: 'h1-me', title: 'Về bạn', task: 'Viết 3 câu: tên, tuổi, bạn là người nước nào.', starter: '我叫' },
    { id: 'h1-family', title: 'Gia đình', task: 'Nhà bạn có mấy người, là những ai?', starter: '我家有' },
    { id: 'h1-like', title: 'Sở thích', task: 'Bạn thích ăn gì, uống gì, làm gì?', starter: '我喜欢' },
  ],
  HSK2: [
    { id: 'h2-day', title: 'Một ngày', task: 'Viết 5 câu về một ngày của bạn, có giờ giấc.', starter: '我每天早上' },
    { id: 'h2-weather', title: 'Thời tiết', task: 'Hôm nay thời tiết thế nào, bạn định làm gì?', starter: '今天天气' },
    { id: 'h2-shop', title: 'Mua đồ', task: 'Kể một lần mua đồ: mua gì, giá bao nhiêu, có đắt không.', starter: '昨天我买了' },
  ],
  HSK3: [
    { id: 'h3-work', title: 'Công việc', task: 'Công việc của bạn làm gì, điều gì khó nhất?', starter: '我的工作是' },
    { id: 'h3-trip', title: 'Chuyến đi', task: 'Kể một chuyến đi, dùng 先……然后……', starter: '去年我去了' },
    { id: 'h3-plan', title: 'Kế hoạch học', task: 'Vì sao bạn học tiếng Trung, mỗi tuần học thế nào?', starter: '我学中文是因为' },
  ],
}
