# Giấy phép thư viện và dịch vụ

Dự án `mot-tram` dùng giấy phép AGPL-3.0-only (xem `LICENSE`). Kiểm tra ngày 2026-12-29 từ `package-lock.json` và `node_modules` trên máy Windows (npm 11, Node 26). Không phải tư vấn pháp lý.

## 1. Phụ thuộc trực tiếp (runtime)

| Gói | Phiên bản | Giấy phép | Dùng để |
|---|---|---|---|
| next | 16.5.3 | MIT | Framework web |
| react | 19.3.1 | MIT | Thư viện giao diện |
| react-dom | 19.3.1 | MIT | Render React trên trình duyệt |
| @supabase/supabase-js | 2.121.0 | MIT | Client gọi Supabase |
| @supabase/ssr | 0.12.7 | MIT | Session Supabase trong Next.js |
| server-only | 0.0.1 | MIT | Chặn import code server vào client |
| @fontsource/overpass | 6.0.1 | OFL-1.1 | Font chữ Latin |
| @fontsource/noto-sans-sc | 6.0.0 | OFL-1.1 | Font chữ Hán |

## 2. Phụ thuộc trực tiếp (dev)

| Gói | Phiên bản | Giấy phép | Dùng để |
|---|---|---|---|
| typescript | 6.0.3 | Apache-2.0 | Kiểm tra kiểu |
| vitest | 5.1.2 | MIT | Unit test |
| @playwright/test | 1.66.1 | Apache-2.0 | E2E test |
| @axe-core/playwright | 4.14.1 | MPL-2.0 | Kiểm tra accessibility |
| eslint | 9.39.5 | MIT | Lint |
| eslint-config-next | 16.5.3 | MIT | Luật lint Next.js |
| secretlint | 15.5.0 | MIT | Quét secret |
| tailwindcss | 4.3.5 | MIT | CSS |
| @tailwindcss/postcss | 4.3.5 | MIT | Plugin PostCSS |
| @types/node, @types/react, @types/react-dom | 26.6.12, 19.3.4, 19.3.0 | MIT | Kiểu TypeScript |

## 3. Gói gián tiếp theo giấy phép

- Runtime (84 gói gồm 8 trực tiếp, kể cả `@playwright/test`: peer tùy chọn của next, thực tế là gói dev): MIT 35, Apache-2.0 19, LGPL-3.0-or-later 10, Apache-2.0 AND LGPL-3.0-or-later 3, ISC 2, CC-BY-4.0 1, BSD-3-Clause 1, 0BSD 1, không rõ 4.
- Dev (457 gói gồm 11 trực tiếp): MIT 366, Apache-2.0 17, ISC 12, MPL-2.0 13, BSD-2-Clause 9, BlueOak-1.0.0 3, CC0-1.0 1, BSD-3-Clause 1, Python-2.0 1, PSF-2.0 1, không rõ 22.

## 4. Gói ngoài danh sách cho phép

Danh sách cho phép: MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, CC0-1.0, BlueOak-1.0.0, Unlicense, OFL-1.1.

- `caniuse-lite` 1.0.30001835 (runtime, đã cài), CC-BY-4.0: dữ liệu trình duyệt, cần ghi công khi phân phối.
- `@img/sharp-win32-*` (Apache-2.0 AND LGPL-3.0-or-later, `x64` đã cài) và 10 gói `@img/sharp-libvips-*` (LGPL-3.0-or-later, Linux/macOS): optional của next xử lý ảnh. Cần đánh giá nếu phân phối các build này.
- `lightningcss` 1.33.0 và 11 gói `lightningcss-*` (MPL-2.0, dev): MPL là copyleft cấp file. Chỉ dùng khi build và test.
- `axe-core` 4.14.1 (MPL-2.0, dev, đã cài): kiểm tra accessibility khi test.
- `argparse` 2.0.1 (Python-2.0) và 3.0.5 (PSF-2.0), dev, đã cài: giấy phép của Python. Chưa đối chiếu nội dung.
- Không rõ: `@opentelemetry/api`, `@next/safe-image-optimization-wasm32`, `babel-plugin-react-compiler`, `sass` (runtime); 22 gói dev gồm `eslint-plugin-import-x`, `@typescript/native`, `tsrs`, `@edge-runtime/vm`, 6 gói `@vitest/*`, `msw`, `happy-dom`, `jsdom`, `@vitejs/devtools`, `esbuild`, `less`, `sass-embedded`, `stylus`, `sugarss`, `terser`, `tsx`, `yaml`. Các gói này không có trong lockfile và không cài, npm ls báo thiếu. Chưa xác minh.

## 5. Docker image (supabase/local/compose.yml)

| Image | Dự án gốc | Giấy phép (repo chính thức) | Ghi chú |
|---|---|---|---|
| supabase/postgres:17.12.0.012 | supabase/postgres | PostgreSQL | Extension trong image có giấy phép riêng: chưa xác minh |
| supabase gotrue:v2.200.0 | supabase/auth | MIT | |
| postgrest:v16.8 | PostgREST | MIT | |
| mailpit:v1.31.3 | axllent/mailpit | MIT | |
| caddy:2-alpine | caddyserver/caddy | Apache-2.0 | Base image Alpine: chưa xác minh |

## 6. Dự kiến, chưa dùng

- Ultralytics YOLOv8, trọng số oiv7 (601 lớp): AGPL-3.0. Cần xác minh điều kiện trước khi dùng.
- CC-CEDICT (từ điển Trung-Anh): CC BY-SA. Nguồn ghi 3.0 hoặc 4.0, cần kiểm lại.
- Pexels API: điều khoản riêng, chưa đọc, chưa xác minh.

## 7. Quy tắc thêm thư viện, model, image, dataset

1. Ghi nguồn chính thức, phiên bản và giấy phép vào file này trước khi thêm.
2. Giấy phép trong danh sách cho phép (mục 4) thì được thêm. Nhóm khác hoặc không rõ thì hỏi chủ dự án trước.
3. Model, dataset, ảnh: ghi nguồn, giấy phép, điều kiện thương mại và ghi công. Docker image: ghi vào mục 5. Không dùng khi chưa rõ.
