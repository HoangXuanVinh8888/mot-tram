# Đưa Chemistry lên mạng

Cách làm giống dự án văn bằng: web chạy bằng Docker **trên máy bạn**, Tailscale cho một địa chỉ `https://….ts.net` miễn phí. Web công khai có database riêng, tách khỏi database để thử (`npm run dev`).

Trong PowerShell, nếu `npm` bị chặn thì gõ `npm.cmd`.

## Lần đầu

1. Bật Docker Desktop.
2. Chạy `npm run web:up`. Lần đầu nó in một liên kết đăng nhập Tailscale: mở ra, dùng đúng tài khoản của dự án văn bằng, bấm đồng ý.
3. Chạy lại `npm run web:up`. Xong nó in địa chỉ web. Lúc này chỉ thiết bị trong mạng Tailscale của bạn vào được, để bạn xem trước.
4. Cài gửi thư (mục dưới).
5. Chạy `npm run web:open` để mọi người vào được. Tên mới có thể mất tới 10 phút mới mở được.

## Gửi thư xác nhận thật (Gmail, 0 đồng)

Chưa làm bước này thì chỉ bạn đăng ký được, vì thư nằm ở http://localhost:54334 trên máy bạn.

1. Nên tạo một Gmail riêng cho web, vì người nhận thấy địa chỉ này.
2. Bật xác minh 2 bước, rồi tạo **mật khẩu ứng dụng** tại https://myaccount.google.com/apppasswords.
3. Mở file `deploy/.env`, điền rồi lưu:

   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=ten-gmail@gmail.com
   SMTP_PASS=<dán 16 chữ cái Google vừa cho vào đây>
   SMTP_FROM=ten-gmail@gmail.com
   ```
4. Chạy lại `npm run web:open`. Lệnh này thử đăng nhập Gmail và báo ngay nếu mật khẩu sai.

Không gửi mật khẩu ứng dụng cho ai, kể cả dán vào chat với AI. File này không bao giờ lên GitHub. Gmail giới hạn số thư mỗi ngày, đủ cho giai đoạn đầu.

## Hằng ngày

| Lệnh | Để làm gì |
|---|---|
| `npm run web:status` | Xem web đang chạy và đang mở hay đóng |
| `npm run web:open` | Cập nhật web theo mã mới nhất và mở cho mọi người |
| `npm run web:close` | Đóng với Internet, web vẫn chạy trong mạng riêng |
| `npm run web:down` | Tắt hẳn, dữ liệu vẫn còn |

Sao lưu dữ liệu người dùng thật, trong PowerShell: `$env:STACK='public'; npm.cmd run db:backup; Remove-Item Env:STACK`. File nằm ở `backups/cong-khai/`. Nên chép một bản sang ổ khác.

## Trang quản trị

Nằm ở `/quan-tri`, chỉ người có quyền mới thấy. Quyền quản trị viên chỉ cấp được bằng lệnh trên máy chủ, với email đã đăng ký trên web:

```powershell
$env:STACK='public'; npm.cmd run db:admin -- add email@cua.ban; Remove-Item Env:STACK
```

Đổi `add` thành `remove` để gỡ quyền.

- **Quản trị viên** dùng được mọi mục. Khóa hoặc xóa tài khoản phải nhập lại mật khẩu.
- **Kiểm duyệt viên** chỉ xử lý báo cáo, không thấy email. Cấp bằng `db:moderator` thay cho `db:admin`.
- Mọi thay đổi được ghi vào Nhật ký, trang quản trị không sửa hay xóa được.
- Nội dung đã sửa trên trang quản trị được giữ nguyên khi cập nhật web.

Người kiểm duyệt: `$env:STACK='public'; npm.cmd run db:moderator -- add email@cua.ban; Remove-Item Env:STACK`.

## Web có sống mãi không?

- **Địa chỉ không hết hạn kiểu tên miền thuê**, miễn là bạn giữ tài khoản Tailscale, không đổi tên máy hay tên mạng.
- **Web chỉ sống khi máy bạn bật, có mạng, không ngủ và Docker Desktop đang chạy.** Tắt máy là web tắt; bật máy, đăng nhập Windows, Docker mở lên thì web tự chạy lại.
- **Tailscale bắt đăng nhập lại sau 180 ngày.** Muốn khỏi bị: vào https://login.tailscale.com/admin/machines, bấm dấu ba chấm cạnh máy `chemistry`, chọn **Disable key expiry**.
- Gói miễn phí của Tailscale chỉ cho mục đích phi thương mại và có giới hạn băng thông. Khi có nhiều người dùng hoặc muốn thu phí thì cần thuê máy chủ và tên miền riêng.

## Trước khi mở cho người lạ

- Đẩy mã mới nhất lên GitHub: giấy phép AGPL yêu cầu người dùng web lấy được đúng mã đang chạy.
- Đề và từ vựng do AI soạn, chưa có người duyệt; web có ghi rõ điều đó.
- Cấp quyền quản trị viên cho chính bạn để xử lý báo cáo và khóa tài khoản xấu.
