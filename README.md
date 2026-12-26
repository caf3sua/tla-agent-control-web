# TLA Agent Control Web (React + TypeScript + Vite + TailwindCSS)

Giao diện Quản trị Phụ huynh & Admin cho hệ thống giám sát máy tính trẻ em, sẵn sàng deploy 1-click lên **Vercel**.

## Tính năng chính
- **2 cơ chế đăng nhập**:
  - Tài khoản **Admin / Username & Password** (quản trị hệ thống + quản lý thiết bị gia đình).
  - **Social Login qua Google** (`@react-oauth/google` — Google Identity Services).
- **Quản lý Gia đình**: Đặt Mã PIN Phụ huynh & Tổ hợp phím bí mật mở khóa Offline dưới PC.
- **Dashboard trực quan (tự động cập nhật mỗi 5s)**:
  - Theo dõi trạng thái **Online / Offline**, tiến độ thời gian dùng **Hôm nay** & **Từ đầu tháng đến nay (MTD)**.
  - Nút điều khiển nhanh: **Khóa màn hình ngay**, **Ngắt mạng Internet**, thưởng nhanh **+15p / +30p**, chế độ kiểm soát cài đặt phần mềm (*Đòi Mã PIN / Cấm toàn bộ / Cho phép*).
  - Tạo **Pairing Code 6 ký tự** ghép nối máy tính mới.
- **Báo cáo chi tiết**: Biểu đồ giờ dùng theo tháng, lịch sử duyệt Web (kể cả DNS ẩn danh), nhật ký cài/gỡ/chặn phần mềm & cảnh báo mở khóa Offline.

## Chạy Local Development
```powershell
npm install
npm run dev
```

## Deploy lên Vercel
1. Import repository `tla-agent-control-web` vào Vercel.
2. Khai báo Environment Variables:
   - `VITE_API_BASE_URL`: URL Vercel của `tla-agent-control-service` (không có dấu `/` cuối, ví dụ `https://tla-agent-control-service.vercel.app`)
   - `VITE_GOOGLE_CLIENT_ID`: Google OAuth 2.0 Web Client ID *(tùy chọn, dùng cho nút Đăng nhập Google)*
3. Bấm **Deploy** (`vercel.json` đã cấu hình sẵn SPA rewrite).
