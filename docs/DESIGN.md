# Giao diện Chemistry

Chemistry là nơi học tiếng Anh và tiếng Trung cho người lười. Ý chính: **mỗi buổi học là một phản ứng nhỏ**. Nhìn vào thấy sáng, gọn, muốn bấm; biết ngay phải bấm vào đâu.
Tham khảo cách sắp xếp của OpenQuiz và Parroto (menu trái, thẻ lớn, nút nổi khối, nhân vật vui). Không chép hình, chữ hay nhân vật của họ.

Token nằm trong `src/app/globals.css`. Chữ hiển thị nằm trong `src/i18n/`.

## Thương hiệu

- Tên: `APP_NAME` trong `src/config/app.ts`. Luôn đi kèm chữ "tiếng Anh, tiếng Trung" ở chỗ người lạ thấy lần đầu, để không ai tưởng là web môn Hóa.
- Logo: bình tam giác màu cam, chất lỏng bên trong là quyển sách mở màu xanh dương, nút bình là mũ tốt nghiệp xanh lá. Chữ "Chemistry" cam, nét rất đậm.
- Nhân vật: chính cái bình đó có mắt và miệng, SVG tự vẽ, có vài nét mặt (chào, vui, ngủ, buồn). Chỉ xuất hiện ở trang giới thiệu, đăng nhập, thẻ chính của trang chủ, màn trống, màn hoàn thành, lời gợi ý đầu trang Luyện tập và Luyện đề, và cỡ nhỏ (48px) bên câu báo đúng, sai của phiên học và Nghe chép: vui khi đúng, an ủi khi sai, luôn kèm dấu tích hoặc dấu gạch chéo ở góc.

## Phòng thí nghiệm (điểm nhấn)

Mỗi trang chỉ có nhiều nhất một khối "phòng thí nghiệm": nền xanh đêm, ánh cam dưới bình, chữ cái và chữ Hán nổi lên như bọt (`Bubbles`). Dùng ở đầu trang giới thiệu, thẻ chính của trang chủ và màn hoàn thành buổi học (thêm tia lửa bay ra một lần). Không dùng ở chỗ khác; phần còn lại của trang giữ yên.

- Lớp `night lab`: `.night` ép bộ token nền tối cho mọi thứ bên trong ở cả hai nền, nên chữ, nút, nhãn vẫn dùng token và giữ tương phản đã kiểm; `.lab` là nền, góc 28px.
- Bọt chỉ đổi `transform` và `opacity`; tắt chuyển động thì bọt đứng yên, tia lửa không hiện.

## Tranh bộ từ

Mỗi bộ từ có sẵn có một tranh SVG riêng, tự vẽ trong `src/components/decks/DeckArt.tsx`, chọn theo `slug`. Bộ mới trong `content/decks` thì thêm một tranh ở đó. Bộ tự tạo dùng tranh quyển sổ và bút chì, bộ chưa có tranh dùng tranh xấp thẻ; nền của hai loại này chọn theo id.

- Tranh nằm trong hộp 120 x 96, hình khối phẳng, không viền đen. Màu cố định như nhân vật, thêm tím #7C5CE0. Chi tiết tối luôn nằm trên mảng sáng để đọc được ở cả hai nền.
- Nền tranh là một trong sáu dải `.art-band` (xanh trời, bạc hà, đào, nắng, tím nhạt, hồng), có bản nền tối. Hai bộ liền nhau theo thứ tự tên file trong `content/decks` không dùng chung một dải.
- Tranh chỉ để trang trí (`aria-hidden`); ngôn ngữ, trình độ, chủ đề luôn viết bằng chữ.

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
- Ô biểu tượng: nền `-soft` là mặc định; nền đặc (`IconTile solid`) chỉ dùng ở trang Luyện tập, mỗi nhóm kỹ năng một màu.
- Số cần so sánh giữa các thẻ (số câu, số phút của một đề) viết to, đậm, màu của ngôn ngữ; đơn vị viết nhỏ bên cạnh.
- Liên kết ra ngoài mở tab mới và luôn ghi rõ bằng chữ "Trang ngoài, mở tab mới".
- Biểu tượng: `lucide-react`, nét 2px, luôn có chữ hoặc nhãn cho trình đọc màn hình.

## Bố cục

- Từ 1024px: menu trái cố định 264px, thu gọn được còn 76px. Dưới 1024px: thanh trên và 5 mục ở đáy.
- Menu: Trang chủ, Từ vựng, Luyện tập (mở ra các kỹ năng), Luyện đề, Cộng đồng, Tiến độ, Ghi chú. Dưới cùng: Tra từ, đổi nền, tên người dùng.
- Mỗi màn hình có một việc chính, thấy ngay không cần cuộn. Người mới luôn có một gợi ý "bấm vào đây trước".
- Dùng được ở 320px và khi phóng to 200%.
- Liên kết mã nguồn (giấy phép AGPL bắt buộc có): ở chân trang giới thiệu và trang Tài khoản. Không đặt ở màn đăng nhập.

## Âm báo

Ba tiếng ngắn tự tổng hợp bằng Web Audio trong `src/components/audio/sounds.ts`, không có file âm thanh: đúng (ba nốt đi lên), sai (hai nốt đi xuống, nhẹ, không bao giờ là tiếng còi), xong một lượt (kèn nhỏ). Gọi `playSound` ở nơi kết quả vừa về, không gọi trong effect, để không kêu hai lần hay kêu lại khi tải lại trang.

- Âm chỉ nhắc lại điều màn hình đã nói bằng chữ, biểu tượng và màu. Không có âm trong Luyện đề và thẻ tự chấm.
- Mặc định bật. Tắt, bật ở trang Tài khoản hoặc nút loa trên thanh đầu phiên học; lưu ở máy (`localStorage`, khóa `sound`).
- Câu báo đúng bắt đầu bằng "Đúng rồi", câu báo sai có "Tiếc quá". Mỗi loại có vài câu, chọn theo số thứ tự câu hỏi. Không trách người học.

## Chữ Hán

Chữ Hán trên flashcard và khi luyện viết luôn nằm trong ô tập viết: ô vuông viền liền, hai đường gạch đứt chia giữa.

## Thẻ từ

- Chạm vào thẻ để lật (420ms, chậm hơn chuyển động khác để trông như thẻ thật; tắt chuyển động thì chỉ đổi mặt).
- Một nút đi tiếp. Chưa lật mà đi tiếp nghĩa là đã biết: từ mới đó không bị hỏi lại trong phiên.
- Ngôi sao ở góc nghĩa là chưa nhớ: từ lặp lại cuối phiên, tối đa 2 lần, và được ôn sớm hơn.
- Thẻ không có nút "Nghe chậm": có iPhone đọc hai tốc độ như nhau.

## Video YouTube

- Nghe chép thì tắt phụ đề của YouTube, vì đó là đáp án. Không được che trình phát (YouTube cấm); video có chữ in sẵn trong hình thì gỡ hẳn trình phát ra và để máy đọc.
- Lệnh tắt phụ đề không có trong tài liệu YouTube nên có thể ngừng chạy. Kiểm thử tự động dùng trình phát giả: sửa phần này thì thử lại với video thật.

## Trang quản trị

- Cùng ngôn ngữ hình ảnh với phần người học nhưng đặc và lặng hơn: bảng, số, chip; không có linh vật hay hiệu ứng.
- Việc khó hoàn tác không bao giờ xong trong một lần bấm: hỏi lại tại chỗ, khóa và xóa tài khoản phải nhập mật khẩu.
- Mỗi lúc chỉ mở một biểu mẫu sửa trên trang bộ từ và trang đề thi.
- Chữ nằm trong `src/i18n/admin.ts`. Thêm một loại việc vào nhật ký thì thêm câu mô tả ở đó.
