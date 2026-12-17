# 05 — Hướng dẫn Tạo Project Supabase (Miễn phí, mất ~3 phút)

Để webapp đồng bộ dữ liệu giữa **Máy tính ↔ Điện thoại** và bảo mật bằng đăng nhập **Email + Mật khẩu**, bạn chỉ cần làm theo 4 bước ngắn sau:

---

## Bước 1: Tạo Project trên Supabase
1. Truy cập [https://supabase.com](https://supabase.com) và đăng nhập (nên dùng tài khoản GitHub hoặc Google).
2. Bấm nút **New project**.
3. Chọn Organization mặc định, điền:
   - **Name:** `shopee-coin-manager`
   - **Database Password:** Tự đặt 1 mật khẩu mạnh (lưu lại nếu cần, webapp không dùng mật khẩu này để chạy).
   - **Region:** Chọn **Southeast Asia (Singapore)** để tốc độ kết nối tại Việt Nam nhanh nhất.
4. Bấm **Create new project** và đợi khoảng 1–2 phút cho hệ thống khởi tạo xong.

---

## Bước 2: Tạo các bảng dữ liệu (Chạy file SQL)
1. Ở menu bên trái của Project vừa tạo, chọn mục **SQL Editor** (biểu tượng `>_`).
2. Bấm **New query**.
3. Mở file `supabase/schema.sql` trong thư mục dự án (hoặc copy đoạn SQL trong [02-DATA-MODEL.md](./02-DATA-MODEL.md)), dán vào khung soạn thảo.
4. Bấm nút **Run** (hoặc `Ctrl + Enter`). Thấy báo `Success. No rows returned` là đã tạo xong toàn bộ bảng và bảo mật RLS!

---

## Bước 3: Bật / Kiểm tra cấu hình Đăng nhập Email
1. Vào menu **Authentication** → **Providers** → **Email**.
2. Đảm bảo **Enable Email provider** đang bật.
3. *(Mẹo dùng nhanh cho cá nhân)*: Nếu bạn muốn đăng ký tài khoản xong là đăng nhập dùng được ngay mà **không cần chờ bấm link xác nhận trong email**, hãy tắt mục **Confirm email** rồi bấm **Save**.

---

## Bước 4: Lấy 2 dòng Key kết nối cho Webapp
1. Vào menu **Project Settings** (biểu tượng bánh răng ở góc dưới bên trái) → chọn **API** (hoặc **Data API**).
2. Copy 2 giá trị sau:
   - **Project URL** (dạng `https://xxxxxxxxxxxx.supabase.co`)
   - **anon / public key** (chuỗi ký tự dài bắt đầu bằng `eyJ...` hoặc `sb_publishable_...`)
3. Dán vào file `.env.local` ở thư mục gốc dự án:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

> [!IMPORTANT]
> Tuyệt đối không dùng `service_role` key ở phía trình duyệt — chỉ dùng `anon / public` key kết hợp với RLS đã cài sẵn ở Bước 2.
