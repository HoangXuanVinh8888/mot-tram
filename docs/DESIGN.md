# Giao diện Một Trạm

Hướng B "Tuyến tàu" (`design/huong-b.html`). Biển báo nhà ga: chữ rõ, viền đen, mỗi màn hình một việc chính.
Token nằm trong `src/app/globals.css` (`@theme`). Chữ hiển thị nằm trong `src/i18n/vi.ts`.

## Màu

| Token | Giá trị | Dùng cho |
|---|---|---|
| `ground` | #E9ECEF | Nền trang |
| `white` | #FFFFFF | Thanh trên, chân trang, ô nhập, bảng bản đồ |
| `ink` | #000000 | Chữ, viền, vòng focus |
| `muted` | #454C55 | Chữ phụ |
| `rail` | #AEB6BF | Nút bị khóa, khung chờ |
| `blue` | #0A4FA8 | Tuyến tiếng Anh |
| `red` | #B80F1C | Tuyến tiếng Trung, lỗi |
| `yellow` | #FFCC00 | Chỉ cho hành động chính |

Không đổ bóng trang trí, không chuyển màu. Lỗi luôn có chữ, không chỉ dựa vào màu.

## Chữ

- Overpass 400, 600, 700 (latin, latin-ext, vietnamese). Noto Sans SC chỉ nạp ở trang có chữ Hán.
- Cỡ (px): 14 chú thích, 16 nội dung, 18 ô nhập và nút phụ, 20 nút chính và đề mục, 32 tiêu đề trang, 40 khẩu hiệu.
- Viết hoa đầu câu. Không viết hoa toàn bộ.

## Khoảng cách và hình

- Bội số của 4: 4, 8, 12, 16, 24, 32, 48. Góc 4px. Viền 3px.
- Vùng chạm tối thiểu 44px. Cột nội dung tối đa 480px.
- Từ 1024px màn đăng nhập chia đôi; hẹp hơn thì một cột. Phải dùng được ở 320px và khi phóng to 200%.
- Focus: viền đen 4px cách 3px, lót trắng. Tôn trọng `prefers-reduced-motion`.

## Thành phần

| Thành phần | Khi nào dùng |
|---|---|
| `PageShell`, `Column` | Mọi trang: thanh trên, chân trang, một cột |
| `MapLayout` | Đăng nhập, đăng ký |
| `Logo` | Cạnh tên sản phẩm |
| `RouteMapSmall`, `RouteMapLarge`, `MapLegend` | Bản đồ trang trí |
| `Field` | Mọi ô nhập: nhãn, gợi ý, lỗi, hiện mật khẩu |
| `Alert` | `error` lỗi cả biểu mẫu, `info` kết quả, `offline` mất mạng |
| `SubmitButton`, `.btn`, `.btn-main` | Mỗi màn hình tối đa một nút vàng |
| `.link` | Lối đi phụ |
| `useAccountForm` | Mọi biểu mẫu gọi server action |
| `Loading`, `Unreachable` | Đang chờ, không tới được máy chủ |

## Luật bản đồ

- Tiếng Anh: nét liền, ga tròn. Tiếng Trung: nét đôi, ga vuông. Ga chuyển tuyến hình viên thuốc.
- Đường chỉ gấp 45 hoặc 90 độ. Nét 14px trên điện thoại, 18px trên máy tính (theo hệ tọa độ bản vẽ).
- Nhãn không bao giờ đè lên đường hay ga. Không đủ chỗ thì bỏ nhãn hoặc dời sang chú giải.
- Không ghi tên trạm cho bài học chưa có. Không tạo trạm bấm được khi chưa có nơi để đến.

## Chữ Hán

Đã quyết định: chữ Hán trên flashcard và khi luyện viết luôn nằm trong ô tập viết (ô ly / 田字格), như trong
`design/huong-a.html`: ô vuông viền liền, hai đường gạch đứt chia giữa ngang và dọc, chữ nằm giữa.
Phần còn lại vẫn theo hướng B. Ô này chưa được làm ở giai đoạn 0.
