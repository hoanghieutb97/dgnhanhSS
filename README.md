# dgnhanhSS — Trang Đóng Gói (clone)

Next.js (App Router) app, clone của trang `/donggoi` trong `D:\dgnhanh`.

## Chạy

```bash
npm install
npm run dev     # http://localhost:7777  → tự chuyển tới /donggoi
```

## Cấu trúc

- `app/donggoi/page.jsx` — trang đóng gói (quét barcode, Pass All, Package, phím tắt Ctrl+Alt+2/3/6/9)
- `app/components/ImageViewer.jsx` — xem ảnh thiết kế, zoom bằng panzoom (Ctrl+Alt+1)
- `app/context/AuthContext.jsx`, `app/lib/auth.js` — lấy/lưu token vào localStorage
- `app/lib/barcodeService.js` — gọi các route `/api/*`, tự refresh token khi 401
- `app/api/*` — proxy sang `https://vendor.printway.io/api/v1` (kèm header Authorization)
- `constants/index.js` — endpoint, tài khoản đăng nhập, tiêu đề

Ghi chú: các trang khác của dự án gốc (In Label, In Tem, Admin, server in label) không được clone.
