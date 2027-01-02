# Chemistry: kế hoạch web học tiếng Anh và tiếng Trung cá nhân hóa

Trạng thái: **đã chốt** (29/12/2026). Phần mềm của giai đoạn 0 đến 4 đã viết xong và qua kiểm thử tự động. Còn chờ dùng thật để đạt điều kiện "xong" của từng giai đoạn, và chờ người giỏi ngoại ngữ duyệt đề. Giai đoạn 5 (AI trả phí) và 6 chưa làm.

Cập nhật cùng ngày: đổi tên thành **Chemistry**, làm lại toàn bộ giao diện ([DESIGN.md](DESIGN.md)); thêm học từ video YouTube, nghe thụ động, tra từ; chuẩn bị đưa web lên mạng bằng Tailscale ([DEPLOY.md](DEPLOY.md)).

**Những gì bạn đã chốt:**

- Người dùng đầu tiên là chính bạn: dân IT, cần tiếng Anh và tiếng Trung, lười và cần lộ trình rõ ràng. Sau đó mở cho người giống bạn.
- Có tiếng Anh **và** tiếng Trung ngay từ đầu. Ngôn ngữ khác tính sau.
- Có YOLO: chụp đồ vật để học từ, dùng bản nhận 601 loại đồ vật.
- **Công khai toàn bộ mã nguồn** theo giấy phép AGPL-3.0.
- Không tốn phí. Tính năng nào cần API trả tiền thì để sau.
- Claude Opus quyết định và chỉ đạo, Fable, Sonnet và Haiku làm các phần việc. Chi tiết ở [WORKFLOW.md](WORKFLOW.md).

## 1. Vấn đề cần giải quyết

Người lười không thiếu tài liệu. Họ bỏ cuộc vì phải tự quyết định học gì, phiên học quá dài, và nghỉ một hôm là thấy mình đã thất bại.

**Lời hứa của sản phẩm:** mở web, bấm một nút, học được ngay. Không phải chọn gì cả. Hôm lười nhất vẫn có phiên 2 phút.

**Đo thành công:**

| Giai đoạn dùng | Mục tiêu |
|---|---|
| Chính bạn dùng | Học ít nhất 4 ngày mỗi tuần, trong 3 tuần liên tiếp |
| 10–20 người giống bạn | Biết được bao nhiêu người còn học sau 7 và 30 ngày |
| Luôn theo dõi | Tỷ lệ nhớ từ khi đến hạn ôn, tỷ lệ hoàn thành phiên |

Nếu chính bạn không dùng nổi 3 tuần thì sửa vòng học trước, chưa làm thêm tính năng.

## 2. Học gì từ web khác

| Web | Nên học | Chỗ mình làm khác |
|---|---|---|
| [Parroto](https://parroto.app/) | Nghe chép, nói nhại theo, học từ trong ngữ cảnh, đấu từ vựng | Trang chủ chỉ giới thiệu tiếng Anh |
| [OpenQuiz.ai](https://openquiz.ai/vi/hoc-tieng-anh-mien-phi/) | Lộ trình rõ, tạo thẻ từ ảnh, dùng thử không cần đăng nhập | Lộ trình cá nhân nằm trong gói trả phí |

Ba điểm khác biệt: **học song song Anh–Trung cho dân IT**, **chụp đồ vật quanh mình để học**, và **thuật toán giữ hứng cho người lười**.

## 3. Luồng chính

```
Đăng ký → chọn ngôn ngữ chính và phụ → chọn số ngày/tuần và số phút
        → Làm bài test?  Có: test ngắn, độ khó tự điều chỉnh
                         Không: chọn 1 trong 3 mức
        → Lộ trình → [Học ngay] → phiên hôm nay → kết quả → tự xếp phiên sau
```

Bài test và mức trình độ tính **riêng cho từng ngôn ngữ**: có thể biết khá tiếng Anh nhưng mới bắt đầu tiếng Trung.

| Khi bỏ qua test | Tiếng Anh bắt đầu | Tiếng Trung bắt đầu |
|---|---|---|
| Mới bắt đầu | A1 | Pinyin, HSK 1 |
| Biết một số từ | A2 | HSK 2 |
| Master | B2 | HSK 5 |

Ba phiên đầu dò lại trình độ: đúng trên 85% thì đề nghị lên mức, dưới 50% thì đề nghị xuống. Người dùng quyết định.

## 4. Thuật toán giữ hứng cho người lười

Tất cả chạy bằng quy tắc trong code: **miễn phí, giải thích được, kiểm thử được**. Các con số là giá trị khởi đầu, sẽ chỉnh theo dữ liệu thật của bạn.

### 4.1. Chọn hoạt động tiếp theo

```
điểm = 50% ích lợi học tập + 30% mức hứng thú + 20% mới lạ
```

| Thành phần | Cách tính |
|---|---|
| Ích lợi học tập | Từ sắp quên và điểm yếu được điểm cao |
| Mức hứng thú | Tỷ lệ bạn làm hết khi gặp dạng bài đó, tính nặng hơn cho các lần gần đây |
| Mới lạ | Dạng bài hoặc chủ đề lâu chưa gặp |

- Không xếp cùng một dạng bài quá 2 lần liên tiếp.
- 10% số lượt dành để thử dạng khác, tránh kẹt mãi với một dạng.
- **Không tối ưu theo thời gian ở lại web.** Một dạng bài vui nhưng hôm sau quên hết sẽ bị giảm điểm.

### 4.2. Các cơ chế khác

- **Độ khó vừa sức:** giữ tỷ lệ đúng khoảng 80–85%. Sai 3 câu liên tiếp thì xen một câu dễ.
- **Ba cỡ phiên:** 2 phút, 10 phút, 20 phút. Vừa học đủ 2 phút là tính ngày đó có học, muốn học tiếp thì bấm thêm.
- **Nhịp tuần thay cho chuỗi ngày:** mục tiêu là "4 trên 7 ngày", nghỉ một hôm không mất gì. Bản trước tôi đề xuất chuỗi ngày kèm ngày nghỉ phép, nay đổi lại: [bài tổng hợp này](https://thedecisionlab.com/insights/consumer-insights/streak-creep-the-perils-of-too-much-gamification) dẫn nghiên cứu cho thấy người bị đứt chuỗi dễ bỏ hẳn hơn, và chuỗi sửa lại được thì kém động lực.
- **Nghỉ lâu quay lại:** vắng 3 ngày thì phiên đầu chỉ 2 phút, toàn từ đã gần thuộc. Bài cũ không dồn lại mà rải ra các ngày sau.
- **Gắn vào thói quen có sẵn:** lúc đăng ký chọn "sau khi pha cà phê" hoặc "trước khi mở máy làm việc". Nhắc tối đa một lần mỗi ngày, lời nhắc không trách móc.
- **Cho thấy vì sao:** mỗi phiên có một dòng như "Hôm nay ôn 8 từ sắp quên và luyện thanh 3".
- **Điểm:** nhớ được từ khó thì nhiều điểm, làm lại câu dễ thì ít.

### 4.3. Học hai ngôn ngữ mà không rối

- Mỗi phiên chỉ dùng một ngôn ngữ.
- Chia theo tuần, mặc định 70% ngôn ngữ chính, 30% ngôn ngữ phụ, chỉnh được.
- Tuần bận thì giảm từ mới của cả hai, nhưng vẫn ôn để không quên.

### 4.4. Lịch ôn và điểm yếu

- **Lịch ôn:** FSRS qua thư viện `ts-fsrs`. Trong [một phép đo trên khoảng 350 triệu lượt ôn](https://expertium.github.io/Benchmark.html), FSRS-6 dự đoán tốt hơn SM-2 với 99,6% người dùng, dù tác giả lưu ý phép so sánh không hoàn toàn công bằng.
- **Điểm yếu:** mỗi câu gắn nhãn kỹ năng ("quá khứ đơn", "thanh 2 và thanh 3"). Có ít nhất 8 lượt trong 30 ngày và đúng dưới 60% thì thành điểm yếu.

## 5. Chụp để học (YOLO)

**Luồng:** chụp bàn làm việc → web khoanh từng đồ vật → bấm vào "chuột" → hiện *mouse* / *鼠标 shǔbiāo* → lưu thành thẻ học, **dùng chính ảnh bạn chụp**. Có thể làm game "tìm quanh phòng 3 đồ vật có tên tiếng Trung sau".

### Có cần gom ảnh để train không?

**Bản đầu không cần train.** Dùng model đã train sẵn và chạy ngay trong trình duyệt: không tốn tiền máy chủ, ảnh không rời máy người dùng.

**Đã chọn: [YOLOv8 train sẵn trên Open Images V7](https://docs.ultralytics.com/datasets/detect/open-images-v7/)**, nhận 601 loại, giấy phép AGPL-3.0. Phương án còn lại là YOLOX (80 loại, Apache-2.0), giữ làm dự phòng.

| Bản | Số tham số | Độ chính xác (mAP50-95) | Dùng khi |
|---|---|---|---|
| `yolov8n-oiv7` | 3,5 triệu | 18,4 | Mặc định trên điện thoại |
| `yolov8s-oiv7` | 11,4 triệu | 27,7 | Nếu điện thoại chạy đủ nhanh |

Bản nhẹ sẽ nhận sai khá nhiều. Vì vậy web **luôn hỏi lại** "Đây có phải là chuột máy tính?", đưa ra vài lựa chọn khác, và cho tự gõ tên. Chỉ lưu thẻ sau khi người dùng xác nhận, để không học nhầm từ.

- Cần đổi model sang định dạng ONNX **một lần**. Việc này cần Python, máy bạn chưa có, nên làm trong Docker (đã cài) hoặc Google Colab.
- Trong 601 loại có những loại không hợp để học (quá chung như "Vật thể", hoặc trùng nhau). Cần lọc và dịch tay danh sách này sang Anh–Trung–Việt.

### Muốn nhận thêm đồ vật thì gom ảnh miễn phí ở đâu

Làm được, và để sau khi bản đầu đã chạy:

1. **[Open Images V7](https://storage.googleapis.com/openimages/web/factsfigures_v7.html):** chính là bộ dữ liệu của model trên. Dùng khi muốn train kỹ hơn cho vài loại hay bị nhận sai. Nhãn theo CC BY 4.0, ảnh được liệt kê theo CC BY 2.0; Google khuyên tự kiểm tra giấy phép từng ảnh. **Chỉ tải các loại cần dùng**, vì cả bộ cần khoảng 561 GB.
2. **Ảnh bạn tự chụp:** ổ cắm, sạc, tai nghe, màn hình... Bạn giữ bản quyền nên an toàn nhất. Bắt đầu với khoảng 100–200 ảnh mỗi loại.
3. **Không lấy ảnh từ Google Images hay Pinterest**, vì không rõ bản quyền. Pexels chỉ dùng làm ảnh minh họa, vì điều khoản API có hạn chế việc gom dữ liệu để train.

Máy bạn dùng card AMD tích hợp, không có card NVIDIA, nên train tại máy sẽ rất chậm. Khi cần thì dùng GPU miễn phí trên mạng như Google Colab hoặc Kaggle, có giới hạn giờ dùng.

## 6. Phần nói: bản miễn phí và bản để sau

| Miễn phí, làm được | Tốn phí, để sau |
|---|---|
| Nghe mẫu bằng giọng đọc có sẵn của trình duyệt | AI nhập vai trò chuyện |
| Thu âm, nghe lại và so với mẫu; bản thu nằm trên máy | Chấm phát âm từng âm |
| Trình duyệt nghe bạn nói rồi hiện chữ nó nghe được | AI sửa kịch bản |
| Tự viết kịch bản, tập nói, che dần từng phần | Chấm band IELTS Nói và Viết |

Giới hạn của bản miễn phí:

- Nhận giọng nói của trình duyệt [hỗ trợ không đều](https://caniuse.com/speech-recognition), và Chrome gửi âm thanh lên máy chủ để xử lý. Cần xin phép người dùng, và luôn có cách học khác khi không dùng được.
- "Máy nghe đúng chữ" không có nghĩa là phát âm chuẩn. Web phải nói rõ, không hiển thị như điểm phát âm. Với thanh điệu tiếng Trung càng dễ sai, vì máy tự đoán theo ngữ cảnh.

**Mẹo không tốn tiền:** nút "Sao chép yêu cầu cho AI". Web soạn sẵn yêu cầu gồm kịch bản, trình độ và lỗi hay mắc, bạn dán vào Claude hoặc chatbot đang dùng để được sửa bài và nhập vai.

Lưu ý: gói Claude dùng để **làm** web, không dùng làm AI **bên trong** web được.

## 7. Các giai đoạn

| Giai đoạn | Có gì | Xong khi |
|---|---|---|
| **0. Nền móng** | Khung dự án, database, đăng ký/đăng nhập, giao diện nền, kiểm thử | Đăng ký, đăng nhập, đăng xuất chạy được trên điện thoại và máy tính |
| **1. Học mỗi ngày** | Trang chủ, test hoặc chọn mức, lộ trình, bộ từ, khám phá bộ từ, flashcard có ảnh, lịch ôn, thuật toán giữ hứng, một game, mục tiêu, thời gian, tiến độ, hồ sơ, nhập nội dung. Tiếng Anh cho dân IT và HSK 1 | Bạn dùng đạt mục tiêu 3 tuần ở mục 1 |
| **2. Chụp, nói, viết** | YOLO, nghe chép, nói nhại, kịch bản nói, luyện viết, luyện viết chữ Hán trong **ô ly** (ô điền tự có nét mờ để viết theo, rồi mờ dần) | Chụp bàn làm việc và tạo được thẻ học hai ngôn ngữ |
| **3. Luyện đề** | TOEIC Nghe–Đọc, IELTS Nghe–Đọc, HSK; sổ lỗi | Có ít nhất một đề đã duyệt cho mỗi loại |
| **4. Cộng đồng** | Bạn bè, feed, ghi chú, chat, thông báo, bảng xếp hạng, đấu từ, báo cáo/chặn/kiểm duyệt | Có 10–20 người dùng thật |
| **Quản trị** (duyệt 02/01/2027) | Tổng quan, người dùng, kiểm duyệt, bộ từ, đề thi, thông báo, hệ thống, nhật ký tại `/quan-tri` | Tự xử lý người dùng và nội dung mà không cần sửa database bằng tay |
| **5. AI trả phí (tùy chọn)** | Hội thoại, chatbot, sửa kịch bản, chấm phát âm, chấm Viết/Nói | Bạn đồng ý mức chi, và có trần chi tiêu |
| **6. Mở rộng** | Thêm ngôn ngữ; thu phí dịch vụ nếu muốn | Có người dùng muốn trả tiền |

Giai đoạn 1 khá lớn nên chia ba bước: (a) học bằng flashcard và lịch ôn, (b) lộ trình và thuật toán giữ hứng, (c) trang chủ, khám phá, game, tiến độ. Hết bước (a) là bạn bắt đầu học thật được.

**Đề thi:** không chép đề IELTS, TOEIC, HSK thật. [IELTS](https://ielts.org/legal/ielts-copyright-and-trade-mark-statement) và [ETS](https://www.ets.org/legal/permissions/licensing.html) đều yêu cầu có văn bản cho phép. Tự soạn đề mô phỏng, nhờ người giỏi duyệt, và ghi "điểm ước tính". IELTS Nghe/Đọc quy đổi theo [mốc gần đúng đã công bố](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail): band 5/6/7/8 cần khoảng 16/23/30/35 câu đúng phần Nghe.

**HSK:** kỳ thi đang chuyển sang [chuẩn 3.0 với 9 cấp](https://hskstory.com/guides/what-is-hsk-30). Dùng danh sách từ chính thức của chuẩn mới, kiểm tra lại trước khi nhập.

## 8. Công nghệ

- **Next.js + TypeScript + Tailwind**, một dự án chứa cả giao diện và máy chủ. Ưu tiên điện thoại, cài được lên màn hình chính.
- **Supabase**: Postgres, đăng nhập, lưu file. Mỗi người chỉ đọc được dữ liệu của mình.
- **Phần nghiệp vụ** (lịch ôn, xếp phiên, điểm, điểm yếu, chấm đề) là TypeScript thuần trong `src/modules/`. Dễ kiểm thử.
- **YOLOv8 bản Open Images** chạy trong trình duyệt bằng ONNX Runtime Web. Cần làm một bản thử nhỏ trên điện thoại trước khi xây thật.

Phương án đã cân nhắc: tách máy chủ riêng bằng NestJS (thêm một dự án phải bảo trì), làm app Flutter trước (khó chia sẻ, phải qua duyệt cửa hàng).

**Nhóm bảng chính:**

- Người dùng: `profiles`, `user_languages`, `learning_goals`
- Nội dung: `languages`, `words`, `word_senses`, `media_assets`, `decks`, `deck_items`, `lessons`, `skill_tags`
- Học tập: `review_cards`, `review_logs`, `daily_sessions`, `session_items`, `attempts`, `skill_mastery`, `activity_preferences`, `mistakes`
- Chụp để học: `object_labels` (tên đồ vật nối với từ Anh và Trung), `user_photos`
- Để sau: đề thi, cộng đồng, AI

## 9. Chi phí

Mục tiêu giai đoạn 0–4: **0 đồng**.

| Thứ cần | Bản miễn phí | Giới hạn cần biết |
|---|---|---|
| Database | [Supabase Free](https://supabase.com/pricing) | 500 MB, 1 GB file, **không có sao lưu**, tạm dừng sau 1 tuần không hoạt động. Cần tự sao lưu mỗi tuần |
| Ảnh minh họa | [Pexels](https://www.pexels.com/api/documentation/) | 200 lượt/giờ, 20.000 lượt/tháng, phải ghi nguồn |
| Nhận diện đồ vật, giọng đọc | Chạy trong trình duyệt | Chất lượng tùy máy |
| Đưa web lên mạng | Gói miễn phí của dịch vụ hosting | Xem điều khoản trước khi thu phí; nhiều gói miễn phí không cho kinh doanh |
| Từ điển tiếng Trung | [CC-CEDICT](https://cc-cedict.org/wiki/) | Phải ghi nguồn và chia sẻ lại phần chỉnh sửa. Nghĩa bằng tiếng Anh, nên cần thêm nghĩa tiếng Việt |

Nếu sau này bật AI: một người dùng nhiều tốn khoảng $1,3–1,6 mỗi tháng, phần lớn là tiền chấm phát âm. Đây là ước tính của tôi, chưa đo thực tế.

## 10. Giao diện và an toàn

- **Frontend Design** làm chính, đi cùng **Superpowers**. Đã xem lại UI UX Pro Max: không cài, vì nó cần Python và cũng tự chọn màu, font như Frontend Design. Các quy tắc chất lượng hữu ích của nó (tương phản, vùng chạm, chuyển động) đã có trong DESIGN.md.
- Chữ Hán, pinyin có dấu và tiếng Việt đều phải hiển thị đẹp. Đây là tiêu chí chọn font đầu tiên.
- Ảnh chụp để học: nhận diện trên máy người dùng, chỉ tải lên khi bấm lưu thẻ. Xóa được bất cứ lúc nào.
- Khi mở cho người khác: cần chính sách quyền riêng tư theo [Luật Bảo vệ dữ liệu cá nhân](https://luattri.com/library/luat/91-2025-qh15-bao-ve-du-lieu-ca-nhan), chức năng xóa tài khoản và tải dữ liệu.

## 11. Mở mã nguồn: cần làm gì

Theo cách hiểu thận trọng, toàn bộ web dùng giấy phép AGPL-3.0. Đây không phải tư vấn pháp lý.

- Có file `LICENSE` (AGPL-3.0) từ commit đầu tiên, và liên kết "Mã nguồn" ở chân trang web. Mã nguồn công khai phải đúng với bản đang chạy.
- Vẫn được thu phí, nhưng người khác có quyền lấy mã nguồn về tự chạy. Lợi thế khi đó nằm ở nội dung, dữ liệu học và cộng đồng.
- **Không nằm trong kho mã công khai:** khóa bí mật, dữ liệu người dùng, ảnh người dùng chụp, đề thi và đáp án. Đề và đáp án chỉ để trong database.
- Từ điển, ảnh và âm thanh có giấy phép riêng, ghi trong `docs/LICENSES.md`.
- Mọi thư viện thêm vào phải tương thích với AGPL-3.0.
- Muốn đóng mã nguồn sau này thì phải mua giấy phép của Ultralytics hoặc đổi sang YOLOX. Phần nhận diện nằm sau một lớp riêng để đổi được, nhưng phần mã đã công khai thì không thu hồi được.

Tên sản phẩm: **Chemistry**, do bạn chọn. Vì tên này nghĩa là Hóa học, chỗ người lạ thấy lần đầu luôn ghi rõ là học tiếng Anh và tiếng Trung. Cần tra cứu nhãn hiệu trước khi kinh doanh.
