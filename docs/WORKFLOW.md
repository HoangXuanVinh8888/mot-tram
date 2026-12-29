# Cách đội model làm việc cùng nhau

Opus 5.6 là trưởng nhóm: quyết định, giao việc và chịu trách nhiệm kết quả. Kết quả của mọi model khác là **chưa đáng tin** cho đến khi qua kiểm thử và Opus đã đọc phần thay đổi.

## Ai làm gì

| Thành viên | Giao việc gì | Giá so với Opus |
|---|---|---|
| **Opus 5.6**, trưởng nhóm | Thiết kế, cấu trúc database, đăng nhập, phân quyền, migration, viết đề bài, duyệt cuối | 1 lần |
| **Fable 5.2**, chuyên gia | Toàn bộ thiết kế giao diện, tìm lỗ hổng bảo mật, phản biện thiết kế, lỗi mà Opus sửa 2 lần chưa được | 2 lần |
| **Sonnet 5.6**, kỹ sư | Tính năng, thuật toán, script | 1/2 |
| **Haiku 5.5**, trợ lý | Nội dung học bản nháp, tra tài liệu, giấy phép, rà chữ hiển thị | 1/40 |

DeepSeek đã bỏ ngày 29/12/2026 theo yêu cầu của chủ dự án: hết lượt miễn phí quá nhanh.

## Quy tắc

- Việc độc lập thì chạy song song. Hai model không cùng sửa một file.
- Đăng nhập, phân quyền, migration và khóa bí mật: Opus viết, Fable soát.
- Việc nhỏ thì Opus tự làm: viết đề bài có khi tốn hơn viết code.
- Đề bài gồm mục tiêu, file được sửa, file nên đọc làm mẫu, quy tắc và cách biết đã xong. Trỏ tới file, không chép lại nội dung.
- Nhân viên không commit. Opus chạy kiểm thử, đọc thay đổi rồi mới commit.
- Nội dung học do model soạn là bản nháp: phải đối chiếu từ điển và ghi rõ trạng thái đã duyệt hay chưa.
