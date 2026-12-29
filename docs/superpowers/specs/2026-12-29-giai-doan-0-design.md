# Thiết kế giai đoạn 0: nền móng

Trạng thái: **đã duyệt** (29/12/2026)

## 1. Vì sao làm và làm gì

Tạo nền để giai đoạn 1 chỉ còn việc xây phần học. Người dùng đầu tiên là chủ dự án: người lười, dân IT, cần tiếng Anh và tiếng Trung.

**Có:** đăng ký, xác nhận email, đăng nhập, đăng xuất, quên và đặt lại mật khẩu, trang tài khoản, bộ giao diện nền, database có phân quyền, kiểm thử, sao lưu, giấy phép, quy trình đội model.

**Không có:** trang chủ, chọn ngôn ngữ học, bài test, flashcard, đăng nhập Google, xóa tài khoản, đưa web lên mạng. Không tạo màn hình trống hay nút chưa dùng được.

**Sẽ là thất bại nếu:** người A đọc được dữ liệu người B; khóa bí mật lọt vào kho mã; hoặc phải có tài khoản dịch vụ mới chạy được.

## 2. Chạy database ở đâu

| Cách | Được | Mất |
|---|---|---|
| **A. Supabase chạy trên máy bằng Docker (đề xuất)** | Không cần tài khoản, 0 đồng, thử thoải mái | Máy phải bật; điện thoại phải cùng Wi-Fi |
| B. Supabase miễn phí trên mạng | Dùng ở mọi nơi | Phải tạo tài khoản, tạm dừng sau 1 tuần không dùng |
| C. Postgres và thư viện đăng nhập riêng | Không phụ thuộc Supabase | Tự lo nhiều phần bảo mật |

A và B dùng chung migration nên chuyển sang B sau này không phải viết lại. Thời điểm hợp lý: cuối bước (a) của giai đoạn 1, khi bạn muốn học ngoài nhà.

## 3. Người dùng thấy gì

| Đường dẫn | Nội dung |
|---|---|
| `/` | Chuyển đến tài khoản nếu đã đăng nhập, chưa thì đến đăng nhập |
| `/dang-ky` | Tên hiển thị, email. Xong thì báo kiểm tra email |
| `/dang-nhap` | Email, mật khẩu |
| `/quen-mat-khau` | Nhập email để nhận liên kết |
| `/dat-lai-mat-khau` | Đặt mật khẩu mới, chỉ vào được từ liên kết còn hạn |
| `/xac-nhan` | Mở từ liên kết trong email. Người mới chọn mật khẩu ở đây; người quên mật khẩu bấm nút để sang trang đặt lại |
| `/giay-phep` | Giấy phép và mã nguồn |
| `/tai-khoan` | Xem email, sửa tên hiển thị, đăng xuất |

Chân trang có liên kết "Mã nguồn". Khi chưa có kho công khai, liên kết mở trang thông tin giấy phép trong web.

**Quy tắc:**
- Mật khẩu từ 8 ký tự. Tên hiển thị từ 1 đến 50 ký tự, bỏ khoảng trắng hai đầu.
- **Mật khẩu chỉ được chọn sau khi mở email** (đổi khi làm, 29/12/2026). Nếu hỏi lúc đăng ký, người lạ có thể đăng ký trước bằng email của bạn, chờ bạn xác nhận rồi vào bằng mật khẩu của họ.
- Phải xác nhận email rồi mới đăng nhập được. Trên máy, email rơi vào hộp thư thử nghiệm, không gửi ra ngoài.
- Đăng nhập sai chỉ báo "Email hoặc mật khẩu không đúng". Quên mật khẩu luôn trả lời giống nhau, để không lộ email nào đã đăng ký.
- Liên kết hết hạn hoặc đã dùng: nói rõ và có nút gửi lại.
- Đăng ký bằng email đã có cũng hiện cùng một thông báo "kiểm tra email".
- Đặt lại mật khẩu xong thì mọi thiết bị khác bị đăng xuất.
- Bấm gửi hai lần chỉ xử lý một lần. Lỗi thì giữ nguyên nội dung đã nhập, trừ mật khẩu.
- Mất mạng: hiện thông báo, khóa nút gửi, giữ nội dung. Có mạng lại thì tự mở. Học khi không có mạng để giai đoạn sau, vì cần HTTPS.

## 4. Cấu trúc

- Next.js 16, TypeScript **6.0** (bộ lint hiện chưa hỗ trợ bản 7), Tailwind 4, npm. Phiên bản chính xác khóa bằng `package-lock.json`.
- **Trình duyệt không gọi thẳng Supabase.** Mọi thao tác đi qua máy chủ Next.js, nên điện thoại chỉ cần cổng 3000.
- Máy chủ truy vấn bằng phiên của người dùng, **không dùng khóa quản trị**, để quy tắc phân quyền luôn có hiệu lực.
- Liên kết trong email dùng mẫu riêng, trỏ về web của mình. Mở liên kết thì hiện nút xác nhận; bấm nút máy chủ mới dùng mã, để phần mềm quét email không làm hỏng liên kết.
- Chữ hiển thị nằm trong `src/i18n/vi.ts`, chưa cần thư viện đa ngôn ngữ.

```
src/app/            màn hình; file xử lý ở đây chỉ gọi sang src/server
src/components/ui/  nút, ô nhập, thông báo, khung trang
src/modules/        nghiệp vụ thuần; giai đoạn 0 có kiểm tra dữ liệu tài khoản
src/server/         phiên đăng nhập, Supabase (không giao DeepSeek)
src/config/         các ngưỡng
src/i18n/vi.ts      chữ hiển thị
supabase/           migration và kiểm thử phân quyền
tests/              kiểm thử nghiệp vụ và luồng người dùng
scripts/            gọi DeepSeek, sao lưu, khôi phục
```

## 5. Database

- `languages`: `code` (`en`, `zh`), tên tiếng Việt, tên gốc, thứ tự. Người đã đăng nhập chỉ được đọc. Thêm ngôn ngữ mới là thêm một dòng.
- `profiles`: `id` nối với tài khoản, `display_name`, `timezone` (mặc định `Asia/Ho_Chi_Minh`), ngày tạo, ngày sửa. Tự tạo khi đăng ký.

Người dùng chỉ đọc hồ sơ của mình và chỉ sửa `display_name`, `timezone`. Không tự thêm hay xóa hồ sơ. Khách chưa đăng nhập không đọc được gì. Giới hạn theo cột dùng quyền cấp theo cột, vì phân quyền theo dòng không làm được. Độ dài tên và múi giờ hợp lệ được ràng buộc ngay trong database. Mỗi quy tắc có kiểm thử với hai người A và B.

## 6. An toàn và vận hành

- LICENSE AGPL-3.0 từ commit đầu. `docs/LICENSES.md` ghi giấy phép của thư viện và font.
- Trước mỗi commit tự động dò khóa bí mật. Dò thấy thì chặn commit.
- `npm run check`: kiểm tra kiểu, lint, kiểm thử nghiệp vụ. `npm run check:all` thêm phân quyền và luồng người dùng.
- `npm run backup` lưu database vào `backups/` (không đưa vào kho mã). `npm run restore` phải được chạy thử với dữ liệu thật của bản sao lưu.
- Bản sao lưu gồm cả bảng tài khoản, tức có mật khẩu đã băm. Phải giữ kín như mật khẩu.
- **Cổng database không được mở ra Wi-Fi.** Supabase trên máy dùng khóa mặc định ai cũng biết, nên các cổng chỉ nhận kết nối từ chính máy này. Kiểm chứng bằng cách kết nối qua địa chỉ Wi-Fi và phải bị từ chối. Không khóa được thì không thử trên điện thoại.
- Thử trên điện thoại: chạy bản build, email xác nhận mở trên máy tính. Kết nối qua Wi-Fi chưa mã hóa nên chỉ dùng **mật khẩu thử nghiệm** và Wi-Fi nhà. HTTPS có khi đưa web lên mạng.
- Nới giới hạn gửi email ở môi trường trên máy để kiểm thử chạy được. Khi lên mạng phải đặt lại, và giới hạn theo từng người dùng, vì mọi yêu cầu đều đến từ một máy chủ.
- Kho mã chỉ ở trên máy. Chưa tạo GitHub.

## 7. Giao diện

Hai hướng để chọn: [A, Vở ô ly](../../design/huong-a.html) và [B, Tuyến tàu](../../design/huong-b.html). **Đã chọn B**, chữ Hán đặt trong ô tập viết của A. Ghi vào `docs/DESIGN.md`. Hai bản mẫu có màn hình "Hôm nay" và flashcard để dễ hình dung; các màn hình đó **chưa làm** ở giai đoạn 0.

## 8. Ai làm gì

| Việc | Người làm | Người kiểm tra |
|---|---|---|
| Khung dự án, migration, đăng nhập, phân quyền | Opus | Fable, đọc độc lập để tìm lỗ hổng |
| Bộ giao diện nền và màn hình | Sonnet | Opus |
| Chữ hiển thị, hàm kiểm tra dữ liệu, các thành phần theo mẫu | DeepSeek | Kiểm thử của Opus, rồi Opus đọc |
| Script sao lưu, khôi phục | Sonnet | Opus chạy thử |
| Bảng giấy phép, tra tài liệu | Haiku | Opus xem ngẫu nhiên |
| Đi hết luồng và báo cáo | Opus | Bạn |

## 9. Xong khi

1. Đăng ký, xác nhận, đăng nhập, sửa tên, đăng xuất, đặt lại mật khẩu chạy được ở cỡ màn hình 390 px và 1280 px.
2. Kiểm thử chứng minh A không xem hay sửa được dữ liệu của B.
3. Cố commit một khóa giả thì bị chặn.
4. Sao lưu rồi khôi phục sang database trống cho ra đúng dữ liệu cũ.
5. DeepSeek không đọc được `.env` bằng bất kỳ công cụ nào, và chỉ sửa được `src/components/`, `src/modules/`, `src/i18n/`.
6. Từ thiết bị khác trong Wi-Fi không kết nối được vào database.
7. Bạn tự đăng nhập được trên điện thoại qua Wi-Fi.
