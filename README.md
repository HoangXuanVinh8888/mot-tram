<img src="src/app/icon.svg" alt="" width="72">

# Chemistry

Web học tiếng Anh và tiếng Trung, dành cho người lười cần lộ trình rõ ràng. Mỗi ngày vài phút.

- **Học mỗi ngày:** phiên 2, 10 hoặc 20 phút được xếp sẵn; lịch ôn theo thuật toán FSRS; đếm nhịp tuần chứ không bắt giữ chuỗi ngày.
- **Từ vựng:** 700 từ Anh và Trung có sẵn, tự tạo bộ từ, nhập và xuất CSV.
- **Chụp để học:** nhận đồ vật ngay trong trình duyệt bằng YOLO, bạn xác nhận rồi lưu thành thẻ.
- **Kỹ năng:** nghe chép, nói theo mẫu, tập kịch bản, viết theo đề, viết chữ Hán trong ô ly.
- **Học từ video:** dán liên kết YouTube và bản chép lời của nó để nghe chép và nói theo từng câu.
- **Nghe thụ động, tra từ:** nghe từ đang học khi rảnh tay; tìm theo chữ, pinyin hoặc nghĩa tiếng Việt.
- **Luyện đề:** khung làm đề TOEIC, IELTS, HSK và sổ lỗi. Đề thi không nằm trong kho mã này.
- **Cộng đồng, không bắt buộc:** bạn bè, bảng tin, chat, xếp hạng, đấu từ.

Nội dung do AI soạn và chưa có người duyệt. Điểm thi chỉ là ước tính, không liên kết với ETS, IELTS hay HSK. Xem thêm [kế hoạch](docs/PLAN.md).

## Chạy trên máy

Cần [Node.js](https://nodejs.org) 22 trở lên và [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
npm install
npm run db:start   # database, chỉ máy bạn truy cập được; tự tạo khóa ở lần đầu
npm run db:seed    # nạp bộ từ có sẵn
npm run dev        # http://localhost:3000
```

Thư xác nhận khi thử nằm ở http://localhost:54324, không gửi ra ngoài.

| Lệnh | Để làm gì |
|---|---|
| `npm run check:all` | Chạy toàn bộ kiểm thử (dùng trình duyệt Microsoft Edge) |
| `npm run start:phone` | Mở trên điện thoại cùng Wi-Fi |
| `npm run db:backup` | Sao lưu database |
| `npm run db:admin -- add <email>` | Cho một tài khoản quyền quản trị viên |
| `npm run db:moderator -- add <email>` | Cho một tài khoản quyền kiểm duyệt cộng đồng |

Đưa lên mạng: [docs/DEPLOY.md](docs/DEPLOY.md).

## Giấy phép

[AGPL-3.0](LICENSE). Bạn được dùng, sửa và chia sẻ; nếu cho người khác dùng bản đã sửa qua mạng thì phải công bố mã nguồn của bản đó. Thư viện và dữ liệu đi kèm: [docs/LICENSES.md](docs/LICENSES.md).
