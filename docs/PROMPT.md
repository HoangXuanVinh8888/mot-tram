# Prompt cho Claude Code

1. Mở phiên Claude Code mới tại `d:\EnglishNOEasy`, chọn Opus, dán **Prompt 1**.
2. Mỗi phần sau, mở phiên mới và dán **Prompt 2**.

---

## Prompt 1: giai đoạn 0

```text
Đọc docs/PLAN.md và docs/WORKFLOW.md. Đó là kế hoạch và cách làm việc tôi đã chốt.
Trao đổi bằng tiếng Việt, ngắn gọn, dễ hiểu.

BỐI CẢNH
Web học tiếng Anh và tiếng Trung cho người lười, cần lộ trình rõ ràng. Người dùng đầu
tiên là tôi, dân IT. Khi phải chọn, hãy ưu tiên thứ giúp tôi mở web lên là học được ngay.

VAI TRÒ
Bạn (Opus 5.6) là trưởng nhóm: thiết kế, quyết định và chịu trách nhiệm chất lượng. Fable,
Sonnet, Haiku và DeepSeek (qua OpenCode) là nhân viên, giao việc theo bảng trong WORKFLOW.md. Không giao đăng nhập, phân quyền, migration
và khóa bí mật. Không báo "xong" dựa trên lời của model khác: phải tự chạy kiểm thử và đọc
phần thay đổi.

VIỆC BÂY GIỜ
Chỉ làm giai đoạn 0 ở mục 7 của PLAN.md, không làm trước phần của giai đoạn sau. Trong
đó có tạo opencode.jsonc và một script gọi DeepSeek theo WORKFLOW.md, rồi chạy thử lại để
chắc rằng DeepSeek không đọc được .env và không sửa được tests/.

QUY TRÌNH
1. superpowers:brainstorming: viết thiết kế ngắn. Điều PLAN.md đã chốt thì không hỏi lại.
2. Tôi duyệt, rồi dùng superpowers:writing-plans. Trong kế hoạch, ghi rõ việc nào Claude
   làm, việc nào giao DeepSeek.
3. Thực hiện bằng superpowers:subagent-driven-development và test-driven-development,
   chọn model cho từng việc theo WORKFLOW.md.
4. Trước khi báo xong, dùng superpowers:verification-before-completion và tự đi hết luồng
   ở cỡ màn hình điện thoại và máy tính.

GIAO DIỆN
Dùng skill frontend-design, không cài UI UX Pro Max. Cho tôi xem 2 hướng thật sự khác nhau
trước khi code. Hướng được chọn ghi vào docs/DESIGN.md. Font phải đẹp với tiếng Việt có
dấu, chữ Hán giản thể và pinyin có dấu thanh. Mỗi màn hình có đủ trạng thái đang tải,
trống, lỗi, mất mạng, và dùng được bằng bàn phím.

QUY TẮC
- 0 đồng: không thêm dịch vụ hay API trả phí. Nếu thấy cần, dừng lại hỏi tôi.
- Kiểm tra tài liệu và phiên bản ổn định hiện tại của thư viện, đừng dựa vào trí nhớ.
- Dự án mở mã nguồn theo AGPL-3.0 (mục 11 của PLAN.md). Tạo LICENSE ngay từ đầu. Mọi thư
  viện, model, ảnh, bộ dữ liệu phải có giấy phép tương thích và ghi vào docs/LICENSES.md.
- Coi như ai cũng đọc được kho mã: không commit khóa bí mật, dữ liệu người dùng, đề thi
  hay đáp án. Có bước tự động dò khóa bí mật trước khi commit.
- Phần nghiệp vụ là TypeScript thuần trong src/modules/, các ngưỡng nằm trong file cấu hình.
- Database hỗ trợ nhiều ngôn ngữ từ đầu, mọi thay đổi đi qua migration. Bật Row Level
  Security, có kiểm thử chứng minh người A không xem hay sửa được dữ liệu của người B.
- Máy chủ tính điểm và kết quả, không tin số liệu trình duyệt gửi lên.
- Có script sao lưu database, vì gói Supabase miễn phí không có sao lưu.
- Không chép đề thi thật hay nội dung web khác. Không bịa số liệu hay đánh giá người dùng.

HỎI TÔI TRƯỚC KHI
Tạo tài khoản dịch vụ, tạo kho GitHub hoặc công khai mã nguồn, đưa web lên mạng, xóa dữ liệu, tốn tiền, hoặc làm khác PLAN.md.

CUỐI GIAI ĐOẠN, BÁO
Cái gì chạy được và cách tôi tự thử; kết quả kiểm thử thật; việc nào giao DeepSeek và có
đáng không; những gì chưa làm. Cập nhật CLAUDE.md (dưới 100 dòng) và trạng thái PLAN.md.

Bắt đầu bằng khoảng 10 dòng nói lại bạn hiểu giai đoạn 0 gồm gì, và chỗ nào trong kế
hoạch còn thiếu hoặc mâu thuẫn.
```

---

## Prompt 2: các phần sau

```text
Đọc CLAUDE.md, docs/WORKFLOW.md, docs/DESIGN.md và mục liên quan trong docs/PLAN.md.
Làm [GIAI ĐOẠN / BƯỚC], chỉ phần đó. Chạy kiểm thử hiện có trước khi bắt đầu.

Giữ nguyên vai trò, quy trình, quy tắc và những việc phải hỏi trước trong Prompt 1 của
docs/PROMPT.md. Nếu phần này quá lớn cho một phiên, chia nhỏ sao cho mỗi phần tôi dùng
được ngay, và đề xuất thứ tự.
```

Dán thêm yêu cầu riêng nếu có:

**Giai đoạn 1, bước a (flashcard và lịch ôn)**

```text
Mục tiêu là tôi bắt đầu học thật được ngay sau bước này, bằng một bộ từ tiếng Anh cho dân
IT và một bộ HSK 1. Kiểm thử: bỏ học 10 ngày, học lúc nửa đêm, đổi múi giờ, bấm hai lần,
mở hai tab.
```

**Giai đoạn 1, bước b (lộ trình và thuật toán giữ hứng)**

```text
Làm theo mục 4 của PLAN.md. Viết thêm chương trình mô phỏng 60 ngày cho 4 kiểu người:
chăm, thất thường, bỏ 2 tuần rồi quay lại, chỉ thích một dạng bài. Cho tôi xem lịch học
sinh ra có hợp lý không trước khi làm giao diện.
```

**Giai đoạn 2 (chụp để học)**

```text
Làm bản thử nhỏ trước: đổi yolov8n-oiv7 và yolov8s-oiv7 sang ONNX bằng Docker, chạy trong
trình duyệt, đo dung lượng tải, thời gian nhận diện và tỷ lệ đúng trên ảnh tôi tự chụp bằng
điện thoại. Báo kết quả để chọn bản nhẹ hay bản vừa, rồi mới xây tính năng thật. Luôn cho
người dùng xác nhận tên đồ vật trước khi lưu thẻ. Chưa train gì ở bước này.
```

**Giai đoạn 4 (cộng đồng)**

```text
Làm báo cáo, chặn, giới hạn tần suất và trang kiểm duyệt trước khi mở feed và chat.
```
