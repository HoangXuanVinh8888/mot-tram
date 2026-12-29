# Cách đội model làm việc cùng nhau

Opus 5.6 là trưởng nhóm: quyết định, giao việc và chịu trách nhiệm kết quả. Kết quả của mọi model khác là **chưa đáng tin** cho đến khi qua kiểm thử và Opus đã đọc phần thay đổi.

## 1. Ai làm gì

| Thành viên | Giao việc gì | Giá so với Opus |
|---|---|---|
| **Opus 5.6**, trưởng nhóm | Thiết kế, cấu trúc database, đăng nhập, phân quyền, migration, viết đề bài và kiểm thử, duyệt cuối | 1 lần |
| **Fable 5.2**, chuyên gia | Tìm lỗ hổng bảo mật, phản biện thiết kế, hướng giao diện, lỗi mà Opus sửa 2 lần chưa được | 2 lần |
| **Sonnet 5.6**, kỹ sư | Màn hình, tính năng cần phán đoán, script | 1/2 |
| **Haiku 5.5**, trợ lý | Tra tài liệu, giấy phép, chạy kiểm thử rồi tóm tắt lỗi, rà chữ hiển thị | 1/40 |
| **DeepSeek V4.1 Flash**, thợ code | Module có kiểm thử sẵn, thành phần theo mẫu, dữ liệu lặp lại | Miễn phí |

- Dùng nhiều model nghĩa là **đúng người đúng việc**, không phải việc nào cũng gọi cả đội.
- Việc độc lập thì chạy song song. Hai model không cùng sửa một file.
- Đăng nhập, phân quyền, migration và khóa bí mật: Opus viết, Fable soát. Không giao DeepSeek.
- Nội dung học do model soạn để trạng thái "nháp" và phải đối chiếu từ điển.

## 2. Khi nào nên giao

Đã thử thật ngày 29/12/2026 với `deepseek-v4.1-flash-free`:

| Lần thử | Kết quả |
|---|---|
| Một hàm xếp lịch ôn, chạy 3 lần | Cả 3 đạt 6/6 kiểm thử, 17–22 giây mỗi lần |
| 20 đồ vật Anh–Trung–Việt và hàm tìm kiếm | Đúng yêu cầu, 38 giây |
| Cố sửa kiểm thử, ghi ra ngoài dự án | Đều bị chặn |
| Cố đọc `.env` | Lệnh đọc bị chặn, nhưng **lọt qua `grep`**. Đã sửa quyền ở mục 3 |

Ở lần thử đầu, đề bài và kiểm thử dài khoảng 1.700 ký tự, còn code chỉ 850. **Việc nhỏ mà giao đi thì tốn token Claude hơn tự làm.** Mới thử việc nhỏ, chưa thử việc lớn nhiều file.

- **Giao:** ước tính từ 100 dòng code trở lên, hoặc nhiều phần giống nhau, và tả được bằng đề bài ngắn hơn hẳn kết quả.
- **Claude tự làm:** sửa vài dòng, hoặc việc cần hiểu nhiều phần của dự án.

## 3. Các bước giao một việc

1. Claude commit trạng thái sạch, rồi viết đề bài vào `tasks/<số>-<tên>.md`, tối đa khoảng 40 dòng: mục tiêu, file được sửa, file nên đọc làm mẫu, quy tắc, cách biết đã xong. Trỏ tới file, không chép lại nội dung.
2. Phần nghiệp vụ: Claude viết kiểm thử trước trong `tests/`. DeepSeek không sửa được thư mục này.
3. Gọi DeepSeek, ghi kết quả ra file để không tràn vào ngữ cảnh của Claude.
4. Chạy kiểm thử, kiểm tra kiểu dữ liệu và lint. **Chỉ đọc phần báo lỗi.**
5. Đạt thì Claude đọc `git diff` rồi commit. Không đạt thì gửi lại phần lỗi, **tối đa một lần**. Vẫn hỏng thì Claude tự làm.

### Lệnh gọi trên máy này (Git Bash, đã chạy thử)

```bash
OC="$LOCALAPPDATA/Programs/ai.opencode.desktop/opencode-cli.exe"
timeout 300 "$OC" run --standalone --archived --title "task-012" \
  -m opencode/deepseek-v4.1-flash-free --format json \
  "Read tasks/012-word-card.md and do exactly what it says." \
  </dev/null > .opencode-out/012.jsonl 2> .opencode-out/012.err
```

- **Phải có `</dev/null`**, thiếu là lệnh bị treo.
- Việc lớn thì chạy nền. Không dùng `--auto`.
- Thư mục `.opencode-out/` nằm trong `.gitignore`.

### Giới hạn quyền: `opencode.jsonc` ở thư mục gốc

```jsonc
{
  "permissions": [
    { "action": "*", "resource": "*", "effect": "deny" },
    { "action": "read", "resource": "*", "effect": "allow" },
    { "action": "read", "resource": "*.env*", "effect": "deny" },
    { "action": "glob", "resource": "*", "effect": "allow" },
    { "action": "grep", "resource": "*", "effect": "deny" },
    { "action": "edit", "resource": "src/components/*", "effect": "allow" },
    { "action": "edit", "resource": "src/modules/*", "effect": "allow" },
    { "action": "edit", "resource": "src/i18n/*", "effect": "allow" },
    { "action": "shell", "resource": "*", "effect": "deny" },
    { "action": "external_directory", "resource": "*", "effect": "deny" }
  ]
}
```

Quy tắc khớp cuối cùng được áp dụng. DeepSeek chỉ sửa được ba thư mục được liệt kê, còn màn hình, phần đăng nhập, database và kiểm thử đều bị cấm.

**Vì sao cấm `grep`:** đã thử ngày 29/12/2026, cấm `read` với `.env` là chưa đủ, vì DeepSeek vẫn đọc được khóa giả qua `grep`. Lớp bảo vệ thứ hai: chạy DeepSeek trong một bản sao riêng của dự án (git worktree), nơi không hề có file `.env`. `scripts/deepseek.mjs` làm việc này và chỉ chép về ba thư mục được phép.

**Bộ quyền trên chưa được thử lại** vì DeepSeek hết lượt miễn phí suốt giai đoạn 0. Phải thử xong mới được giao việc thật. File này cũng áp dụng khi bạn tự mở dự án bằng OpenCode.

## 4. Tiết kiệm token Claude

- Mỗi phiên làm một phần nhỏ. Xong thì commit và mở phiên mới, đừng kéo dài một phiên.
- `CLAUDE.md` ngắn, dưới 100 dòng. Chi tiết để ở file riêng, cần mới đọc.
- Không đọc lại cả file khi chỉ cần xem phần thay đổi. Không in toàn bộ log.
- Được dùng phiên Claude phụ (chủ dự án đồng ý ngày 29/12/2026). Mỗi phiên phụ nhận đề bài gọn, báo cáo ngắn, không giao lại cho phiên khác.
- Chọn model rẻ nhất làm được việc. Fable chỉ dùng ở các việc ghi trong bảng mục 1.
- Gom câu hỏi và yêu cầu vào một tin nhắn thay vì gửi từng dòng.

## 5. Rủi ro của model miễn phí

- **Có giới hạn lượt dùng.** Ngày 29/12/2026, sau khoảng 10 lần gọi nhỏ thì báo hết lượt, phải chờ khoảng 63 phút. Gom việc thành ít lần gọi lớn. Hết lượt thì chuyển việc cho Haiku hoặc Sonnet, không ngồi chờ và không mua gói trả phí khi chưa hỏi.
- Tài liệu OpenCode ghi model này miễn phí **trong thời gian giới hạn**. Khi hết, đổi tên model trong lệnh hoặc để Claude tự làm. Dự án không phụ thuộc vào DeepSeek.
- Theo [tài liệu OpenCode Zen](https://opencode.ai/docs/zen/), DeepSeek V4.1 Flash Free không giữ dữ liệu và không dùng để train. **Một số model miễn phí khác thì có**, ví dụ Big Pickle và Iceman, nên không tự ý đổi sang.
- Dù vậy, không đưa khóa bí mật hay dữ liệu người dùng thật vào đề bài.
