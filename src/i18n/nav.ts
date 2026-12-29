export const navText = {
  label: 'Các phần chính',
  today: 'Hôm nay',
  words: 'Từ vựng',
  practice: 'Luyện tập',
  community: 'Cộng đồng',
  me: 'Tôi',
} as const

export const practiceText = {
  title: 'Luyện tập',
  lead: 'Chọn một thứ bạn thấy muốn làm.',
  items: [
    { href: '/chup', title: 'Chụp để học', body: 'Chụp đồ vật quanh bạn, lưu thành thẻ từ.' },
    { href: '/nghe-chep', title: 'Nghe chép', body: 'Nghe một câu rồi gõ lại.' },
    { href: '/noi', title: 'Luyện nói', body: 'Nói theo mẫu, thu âm, tập kịch bản của bạn.' },
    { href: '/viet', title: 'Luyện viết', body: 'Viết theo đề ngắn, lưu lại để xem tiến bộ.' },
    { href: '/viet-chu-han', title: 'Viết chữ Hán', body: 'Tập từng nét trong ô ly.' },
    { href: '/choi', title: 'Chơi ghép từ', body: 'Ghép từ với nghĩa, tính giờ.' },
    { href: '/luyen-de', title: 'Luyện đề', body: 'Đề mô phỏng TOEIC, IELTS và HSK.' },
    { href: '/so-loi', title: 'Sổ lỗi', body: 'Xem lại những câu bạn từng sai.' },
    { href: '/ghi-chu', title: 'Ghi chú', body: 'Ghi lại điều muốn nhớ, chỉ mình bạn đọc được.' },
  ],
} as const
