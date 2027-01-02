# Chemistry

Web học tiếng Anh và tiếng Trung cho người lười, cần lộ trình rõ. Người dùng đầu tiên là chủ dự án. Trả lời bằng tiếng Việt, ngắn, dễ hiểu.

Đọc khi cần: `docs/PLAN.md` (phạm vi, giai đoạn), `docs/DESIGN.md` (giao diện), `docs/WORKFLOW.md` (chia việc cho các model), `docs/DEPLOY.md` (web công khai), `docs/LICENSES.md`.

## Lệnh

| Lệnh | Để làm gì |
|---|---|
| `npm run db:start` / `db:stop` | Bật, tắt database trong Docker (tự tạo khóa ở lần đầu) |
| `npm run dev` | Mở web tại http://localhost:3000 |
| `npm run start:phone` | Bản cho điện thoại cùng Wi-Fi |
| `npm run check` | Kiểu, lint, kiểm thử đơn vị |
| `npm run check:all` | Thêm phân quyền database, build, kiểm thử trình duyệt |
| `npm run db:migrate` | Chạy migration mới |
| `npm run db:seed` | Nạp từ vựng, tên đồ vật, đề thi từ `content/` |
| `node scripts/check-exams.mjs` | Kiểm khuôn đề thi trước khi nạp |
| `npm run db:admin -- add <email>` | Cấp quyền quản trị viên (trang `/quan-tri`) |
| `npm run db:moderator -- add <email>` | Thêm người kiểm duyệt cộng đồng |
| `npm run db:backup` / `db:restore -- <file>` | Sao lưu, khôi phục |
| `npm run web:up` / `web:open` / `web:close` / `web:down` | Web công khai: chạy riêng, mở ra Internet, đóng, tắt |

Email thử (xác nhận, quên mật khẩu) hiện ở http://localhost:54324.

## Cấu trúc

- `src/modules/`: nghiệp vụ, TypeScript thuần, không import React, Next hay Supabase.
- `src/config/`: mọi ngưỡng và hằng số.
- `src/server/`: đăng nhập, gọi database. Chỉ chạy ở máy chủ.
- `src/components/`, `src/app/`: giao diện. Chữ hiển thị nằm trong `src/i18n/`.
- `content/`: bộ từ và tên đồ vật. `content/private/` là đề thi, không bao giờ commit.
- `supabase/migrations/`: mọi thay đổi database. Không sửa migration đã commit.
- `deploy/`: Docker và Tailscale của web công khai. Database riêng (`chemistry-public`); đặt `STACK=public` để lệnh `db:*` trỏ vào đó.
- `tests/`: kiểm thử đơn vị và trình duyệt; `supabase/tests/`: phân quyền.

## Quy tắc bắt buộc

- **Kho mã sẽ công khai:** không commit khóa bí mật, dữ liệu người dùng, đề thi, đáp án. Không tắt hook commit.
- **0 đồng:** không thêm dịch vụ hay API trả phí. Cần thì hỏi trước.
- **Giấy phép AGPL-3.0:** thư viện, model, ảnh, dữ liệu mới phải tương thích và ghi vào `docs/LICENSES.md`.
- **Bảng mới** phải bật RLS, cấp quyền theo cột và có kiểm thử người A không đọc, không sửa được của người B.
- **Máy chủ** tính điểm và kiểm tra dữ liệu, không tin số liệu trình duyệt gửi lên.
- **`getAdmin()`** bỏ qua RLS: luôn lọc theo `user.id`. Ngoại lệ duy nhất là `src/server/quan-tri/`: mọi hàm ở đó gọi `requireAdmin()` hoặc `requireStaff()` trước, mọi thay đổi chạy trong `logged()`. Đáp án chỉ đọc qua nó và không gửi xuống trình duyệt trước khi trả lời.
- **Mỗi trang riêng tư** tự gọi `requireUser()`. `src/proxy.ts` chỉ làm mới phiên, không phải lớp bảo vệ.
- **Database** chỉ mở ở 127.0.0.1. Không dùng `supabase start`: lệnh đó mở cổng ra cả mạng.
- **Mỗi màn hình** có trạng thái đang tải, trống, lỗi, mất mạng và dùng được bằng bàn phím.
- **Hỏi trước khi** tạo tài khoản dịch vụ, tạo kho GitHub, công khai mã, đưa web lên mạng, xóa dữ liệu, tốn tiền, hoặc làm khác `docs/PLAN.md`.

## Dễ vấp

- Nội dung sửa trên trang quản trị có `edited_at`; `db:seed` bỏ qua các hàng đó. Muốn file trong `content/` thắng thì đặt `edited_at` về null.
- Dưới `src/app/quan-tri/` không có `loading.tsx`: có nó thì người lạ nhận mã 200 thay vì 404.
- Chạy kiểm thử đơn vị bằng `npm test`, không gọi thẳng `npx vitest`: từ đường dẫn `d:\` viết thường nó báo "no tests".
- Đăng ký không hỏi mật khẩu. Mật khẩu chọn khi mở thư xác nhận, để người lạ không giữ trước được email của người khác.
- TypeScript 6 và ESLint 9 là cố ý: bản lớn hơn chưa chạy với bộ lint của Next.
- Next 16 dùng `src/proxy.ts` thay cho `middleware.ts`.
- Playwright dùng Edge có sẵn, cổng 3100 và 3101. Muốn chạy nhanh với `npm run dev` đang mở: thêm `--config playwright.dev.config.ts`. Email thử có đuôi `@e2e-test.local` và tự bị xóa.
