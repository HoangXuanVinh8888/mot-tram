import type { FieldErrorCode, FormErrorCode } from '@/modules/account/form-state'

export type FieldName = 'displayName' | 'email' | 'password' | 'confirmation'

const fieldErrors = {
  displayName: {
    required: 'Nhập tên bạn muốn hiển thị.',
    invalid: 'Tên có ký tự không dùng được. Gõ lại tên.',
    too_short: 'Tên cần ít nhất 1 ký tự.',
    too_long: 'Tên dài quá, tối đa 50 ký tự.',
    mismatch: 'Tên chưa khớp.',
  },
  email: {
    required: 'Nhập email của bạn.',
    invalid: 'Email chưa đúng dạng, ví dụ ban@vidu.com.',
    too_short: 'Email ngắn quá.',
    too_long: 'Email dài quá.',
    mismatch: 'Email chưa khớp.',
  },
  password: {
    required: 'Nhập mật khẩu.',
    invalid: 'Mật khẩu có ký tự không dùng được.',
    too_short: 'Mật khẩu cần ít nhất 8 ký tự.',
    too_long: 'Mật khẩu dài quá. Dùng tối đa 72 ký tự, ít hơn nếu gõ chữ có dấu.',
    mismatch: 'Mật khẩu chưa khớp.',
  },
  confirmation: {
    required: 'Nhập lại mật khẩu mới.',
    invalid: 'Mật khẩu có ký tự không dùng được.',
    too_short: 'Mật khẩu cần ít nhất 8 ký tự.',
    too_long: 'Mật khẩu dài quá.',
    mismatch: 'Hai lần nhập chưa giống nhau. Gõ lại ô này.',
  },
} satisfies Record<FieldName, Record<FieldErrorCode, string>>

const formErrors = {
  invalid_credentials: 'Email hoặc mật khẩu không đúng.',
  link_invalid: 'Liên kết đã hết hạn hoặc đã dùng rồi.',
  session_expired: 'Phiên đã hết hạn. Đăng nhập lại để tiếp tục.',
  same_password: 'Mật khẩu mới trùng mật khẩu cũ. Chọn mật khẩu khác.',
  banned: 'Tài khoản này đã bị khóa. Nếu bạn nghĩ có nhầm lẫn, hãy liên hệ người quản trị.',
  too_many_requests: 'Bạn thử hơi nhiều lần. Đợi vài phút rồi thử lại.',
  unavailable: 'Chưa kết nối được máy chủ. Nội dung bạn gõ vẫn còn, đợi một chút rồi gửi lại.',
} satisfies Record<FormErrorCode, string>

export const vi = {
  fieldErrors,
  formErrors,
  fields: {
    displayName: 'Tên hiển thị',
    email: 'Email',
    password: 'Mật khẩu',
    newPassword: 'Mật khẩu mới',
    confirmation: 'Nhập lại mật khẩu mới',
  },
  passwordHint: 'Ít nhất 8 ký tự.',
  showPassword: 'Hiện',
  hidePassword: 'Ẩn',
  showPasswordLabel: 'Hiện mật khẩu',
  pending: 'Đang gửi',
  offline: {
    title: 'Đang mất mạng.',
    body: 'Kiểm tra Wi-Fi hoặc dữ liệu di động. Nội dung bạn gõ vẫn còn ở đây.',
  },
  shell: {
    source: 'Mã nguồn',
    home: 'về trang đầu',
    tagline: 'Học tiếng Anh và tiếng Trung, mỗi ngày vài phút.',
    signIn: 'Đăng nhập',
  },
  signUp: {
    title: 'Tạo tài khoản',
    lead: 'Chỉ cần tên và email. Mật khẩu chọn sau, khi bạn mở thư xác nhận.',
    say: 'Chào bạn! Mình là bình Chemistry. Tạo tài khoản xong là học được ngay.',
    submit: 'Tạo tài khoản',
    haveAccount: 'Đã có tài khoản?',
    signIn: 'Đăng nhập',
    checkTitle: 'Kiểm tra email',
    checkBody: (email: string) =>
      `Mở thư gửi tới ${email} và bấm liên kết để chọn mật khẩu. Không thấy thì xem mục thư rác. Nếu email này đã có tài khoản, hãy đăng nhập.`,
    restart: 'Sai email? Nhập lại',
    goSignIn: 'Đến trang đăng nhập',
  },
  signIn: {
    title: 'Đăng nhập',
    lead: 'Nhập email và mật khẩu của bạn.',
    say: 'Chào bạn quay lại! Hôm nay mình học vài phút nhé.',
    submit: 'Đăng nhập',
    forgot: 'Quên mật khẩu',
    signUp: 'Tạo tài khoản mới',
    noAccount: 'Chưa có tài khoản?',
  },
  resend: {
    submit: 'Gửi lại thư xác nhận',
    done: (email: string) => `Đã yêu cầu gửi lại tới ${email}. Thư có thể mất một phút mới tới.`,
  },
  forgot: {
    title: 'Quên mật khẩu',
    lead: 'Nhập email để nhận liên kết đặt mật khẩu mới.',
    submit: 'Gửi liên kết',
    doneTitle: 'Kiểm tra email',
    done: (email: string) =>
      `Nếu ${email} có tài khoản, thư đặt lại mật khẩu đang trên đường tới. Nhớ xem cả mục thư rác.`,
    again: 'Nhập email khác',
    back: 'Quay lại đăng nhập',
  },
  confirm: {
    email: {
      title: 'Xác nhận email',
      lead: 'Chọn mật khẩu để hoàn tất đăng ký.',
      submit: 'Hoàn tất đăng ký',
      badHelp: 'Nếu bạn đã xác nhận rồi thì cứ đăng nhập. Chưa thì nhập email để nhận liên kết mới.',
    },
    recovery: {
      title: 'Đặt lại mật khẩu',
      lead: 'Bấm nút bên dưới, sau đó bạn chọn mật khẩu mới.',
      submit: 'Tiếp tục đặt mật khẩu',
      badHelp: 'Xin một liên kết mới, rồi mở thư mới nhất.',
    },
    badTitle: 'Liên kết không dùng được',
    badBody: 'Liên kết thiếu thông tin, đã hết hạn hoặc đã dùng rồi.',
    newLink: 'Gửi liên kết mới',
    newRecoveryLink: 'Xin liên kết đặt lại mật khẩu',
    goSignIn: 'Đến trang đăng nhập',
  },
  reset: {
    title: 'Mật khẩu mới',
    lead: (email: string) => `Cho tài khoản ${email}. Đổi xong, các thiết bị khác sẽ bị đăng xuất.`,
    submit: 'Lưu mật khẩu mới',
    expiredTitle: 'Liên kết đã hết hạn',
    expiredBody: 'Trang này chỉ mở được trong ít phút sau khi bạn bấm liên kết trong thư.',
    newLink: 'Xin liên kết mới',
  },
  account: {
    title: 'Tài khoản',
    progress: 'Xem tiến độ',
    plan: 'Đổi mục tiêu và ngôn ngữ',
    emailNote: 'Email dùng để đăng nhập, chưa đổi được ở đây.',
    save: 'Lưu tên',
    saved: 'Đã lưu',
    signOut: 'Đăng xuất',
    sourceNote: (license: string) => `Phần mềm tự do, giấy phép ${license}.`,
    licenses: 'Giấy phép',
    signOutFailed: 'Chưa đăng xuất được vì không kết nối được máy chủ. Thử lại sau một chút.',
    loading: 'Đang tải',
  },
  license: {
    title: 'Giấy phép và mã nguồn',
    intro: (app: string, license: string) => `${app} là phần mềm tự do, phát hành theo giấy phép ${license}.`,
    rightsTitle: 'Bạn được làm gì',
    rights: [
      'Dùng phần mềm cho bất cứ việc gì.',
      'Đọc và sửa mã nguồn.',
      'Chia sẻ bản gốc hoặc bản đã sửa.',
    ],
    dutiesTitle: 'Bạn cần làm gì khi chia sẻ',
    duties: [
      'Giữ nguyên giấy phép và ghi công tác giả.',
      'Công bố mã nguồn của bản đã sửa theo cùng giấy phép.',
      'Nếu cho người khác dùng bản đã sửa qua mạng, họ cũng phải lấy được mã nguồn đó.',
    ],
    warranty: 'Phần mềm được cung cấp nguyên trạng, không kèm bảo hành.',
    fullText: 'Bản đầy đủ bằng tiếng Anh',
    sourceTitle: 'Mã nguồn',
    sourceLink: 'Mở kho mã nguồn',
    sourceMissing: 'Kho mã nguồn công khai chưa có. Khi có, liên kết sẽ nằm ở đây.',
    fontsTitle: 'Font chữ và biểu tượng',
    fonts: [
      'Lexend, giấy phép SIL Open Font License 1.1 (OFL-1.1).',
      'Noto Sans SC, giấy phép SIL Open Font License 1.1 (OFL-1.1).',
      'Biểu tượng Lucide, giấy phép ISC.',
    ],
  },
  notFound: {
    title: 'Không có trang này',
    body: 'Đường dẫn có thể bị gõ sai.',
    home: 'Về trang đầu',
  },
  error: {
    title: 'Không kết nối được máy chủ',
    body: 'Kiểm tra mạng, đợi một chút rồi thử lại.',
    retry: 'Thử lại',
  },
} as const
