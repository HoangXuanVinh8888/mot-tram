# Giao diện Chemistry

Chemistry là nơi học tiếng Anh và tiếng Trung cho người lười. Ý chính: **mỗi buổi học là một phản ứng nhỏ**. Nhìn vào thấy sáng, gọn, muốn bấm; biết ngay phải bấm vào đâu.
Tham khảo cách sắp xếp của OpenQuiz và Parroto (menu trái, thẻ lớn, nút nổi khối, nhân vật vui). Không chép hình, chữ hay nhân vật của họ.

Token nằm trong `src/app/globals.css`. Chữ hiển thị nằm trong `src/i18n/`.

## Thương hiệu

- Tên: `APP_NAME` trong `src/config/app.ts`. Luôn đi kèm chữ "tiếng Anh, tiếng Trung" ở chỗ người lạ thấy lần đầu, để không ai tưởng là web môn Hóa.
- Logo: bình tam giác màu cam, chất lỏng bên trong là quyển sách mở màu xanh dương, nút bình là mũ tốt nghiệp xanh lá. Chữ "Chemistry" cam, nét rất đậm.
- Nhân vật: chính cái bình đó có mắt và miệng, SVG tự vẽ, có vài nét mặt (chào, vui, ngủ, buồn). Chỉ xuất hiện ở trang giới thiệu, đăng nhập, thẻ chính của trang chủ, màn trống, màn hoàn thành.

## Màu

Hai nền: sáng và tối, đổi bằng nút; mặc định theo máy. Chỉ dùng token, không viết mã màu trong component.

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `canvas` | #F5F7FB | #0F1526 | Nền trang |
| `surface` | #FFFFFF | #182136 | Thẻ, menu, ô nhập |
| `raised` | #EDF1F8 | #222D47 | Nền phụ, hover, khung chờ |
| `ink` | #172033 | #F1F4FA | Chữ |
| `muted` | #55617A | #A9B4CB | Chữ phụ |
| `line` | #DDE3EE | #2E3A57 | Viền 1px |
| `brand` | #FF7A1A | #FF8C38 | Hành động chính, mục đang chọn. Một nút cam mỗi màn hình |
| `en` | #1A66D6 | #78AEFF | Tiếng Anh, liên kết, vòng focus |
| `zh` | #07744A | #4FD197 | Tiếng Trung |
| `gold` | #F7B500 | #FFC83D | Điểm, thành tích |
| `danger` | #C92A3A | #FF8590 | Sai, nguy hiểm. Luôn kèm chữ hoặc biểu tượng |
| `ok` | #177A3C | #6FD98A | Đúng, đã lưu. Luôn kèm chữ hoặc biểu tượng |
| `edge` | #C3CDDF | #3B4A6E | Mép dưới nút phụ |
| `line-strong` | #8792AA | #6F7D9E | Viền ô nhập (đạt 3:1) |

Mỗi màu nhấn có bản `-soft` làm nền nhạt. `en`, `zh`, `danger`, `ok` dùng thẳng làm màu chữ trên `canvas`, `surface`, `raised` và trên bản `-soft` của chính nó; chữ đặt trên nền đặc của chúng là `on-solid`. `brand` và `gold` là màu nền: chữ trên nền cam là `on-brand` (#2B1400), chữ màu cam là `brand-ink` (#B4470A, tối: #FFA35C), chữ màu vàng là `gold-ink` (#7A5400, tối: #FFD466). Mép dưới nút cam là `brand-edge` (#C9540A, tối: #B9530F). Chữ đạt tương phản 4,5:1 ở cả hai nền.
Màu của logo và nhân vật cố định, không đổi theo nền: cam #FF7A1A, xanh dương #1F6FE5, xanh lá #1FAE6A và #12804C, vàng #F7B500. Chữ "Chemistry" dùng cam đậm hơn (#E4570A ở nền sáng) và chỉ ở cỡ 20px đậm trở lên.
Đỏ chỉ có nghĩa là sai hoặc nguy hiểm, không còn là màu tiếng Trung.

## Chữ

- Lexend (thiết kế cho dễ đọc, có tiếng Việt), 400, 500, 600, 700, 800. Noto Sans SC cho chữ Hán.
- 14 chú thích, 16 nội dung, 18 nút lớn, 20 tiêu đề mục, 30 tiêu đề trang, 44 trở lên chỉ ở trang giới thiệu.
- Viết hoa đầu câu. Không viết hoa toàn bộ, không nhãn nhỏ phía trên tiêu đề, không dấu chấm giữa để nối chữ, không emoji làm biểu tượng.

## Hình và nút

- Bội số của 4. Góc: nút và ô nhập 14px, thẻ 20px, nhãn nhỏ tròn hẳn. Viền 1px `line`. Bóng rất nhẹ, chỉ cho thứ nổi lên thật.
- Nút chính: cam, có **mép dưới đậm hơn 4px** như phím bấm. Hover: sáng lên một chút và nhấc 1px. Bấm: lún xuống, mép dưới biến mất. Nút phụ cùng hình dạng, nền `surface`, viền `line`. Nút chữ: không nền, hover có nền `raised`.
- Không bao giờ đảo thành đen trắng khi hover. Chuyển động 120 đến 180ms, chỉ `transform`, màu, độ mờ. Tôn trọng `prefers-reduced-motion`.
- Focus: vòng 3px màu `en`, cách 2px, thấy rõ ở cả hai nền. Vùng chạm tối thiểu 44px.
- Biểu tượng: `lucide-react`, nét 2px, luôn có chữ hoặc nhãn cho trình đọc màn hình.

## Bố cục

- Từ 1024px: menu trái cố định 264px, thu gọn được còn 76px. Dưới 1024px: thanh trên và 5 mục ở đáy.
- Menu: Trang chủ, Từ vựng, Luyện tập (mở ra các kỹ năng), Luyện đề, Cộng đồng, Tiến độ, Ghi chú. Dưới cùng: Tra từ, đổi nền, tên người dùng.
- Mỗi màn hình có một việc chính, thấy ngay không cần cuộn. Người mới luôn có một gợi ý "bấm vào đây trước".
- Dùng được ở 320px và khi phóng to 200%.
- Liên kết mã nguồn (giấy phép AGPL bắt buộc có): ở chân trang giới thiệu và trang Tài khoản. Không đặt ở màn đăng nhập.

## Chữ Hán

Chữ Hán trên flashcard và khi luyện viết luôn nằm trong ô tập viết: ô vuông viền liền, hai đường gạch đứt chia giữa.
