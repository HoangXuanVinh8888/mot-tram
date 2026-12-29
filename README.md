<img src="docs/design/logo/mark.svg" alt="" width="72">

# Một Trạm

Web học tiếng Anh và tiếng Trung, dành cho người lười cần lộ trình rõ ràng. Đi từng trạm một.

Dự án đang được xây. Hiện có phần tài khoản; phần học đang làm. Xem [kế hoạch](docs/PLAN.md).

## Chạy trên máy

Cần [Node.js](https://nodejs.org) 22 trở lên và [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
npm install
npm run db:start   # database, chỉ máy bạn truy cập được; tự tạo khóa ở lần đầu
npm run dev        # http://localhost:3000
```

Thư xác nhận khi thử nằm ở http://localhost:54324, không gửi ra ngoài.

| Lệnh | Để làm gì |
|---|---|
| `npm run check:all` | Chạy toàn bộ kiểm thử (dùng trình duyệt Microsoft Edge) |
| `npm run start:phone` | Mở trên điện thoại cùng Wi-Fi |
| `npm run db:backup` | Sao lưu database |

## Giấy phép

[AGPL-3.0](LICENSE). Bạn được dùng, sửa và chia sẻ; nếu cho người khác dùng bản đã sửa qua mạng thì phải công bố mã nguồn của bản đó. Thư viện và dữ liệu đi kèm: [docs/LICENSES.md](docs/LICENSES.md).
