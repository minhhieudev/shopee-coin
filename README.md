# 🪙 Shopee Coin Manager

Webapp quản lý **điện thoại và các tài khoản Shopee (kèm Gmail)** được lưu trên từng điện thoại, theo dõi **số xu Chưa rút (`Unwithdrawn`) & Đã rút (`Withdrawn`)**, đánh dấu **trạng thái dùng Voucher kèm thời gian cách lần đánh dấu gần nhất**, và **Executive Overview Dashboard** — giao diện tiếng Anh hiện đại (*Warm Fintech Rewards*), cố định khung nhìn trên desktop và hỗ trợ Local Admin hoặc Supabase.

---

## ✨ Tính năng chính đã hoàn thiện

1. **Overview (`DashboardView` & `CoinChart`):**
   - **4 thẻ KPI tổng quan:** `Total Portfolio`, `Unwithdrawn Coins`, `Withdrawn Coins`, `Voucher Status`.
   - **Analytics Row:** Biểu đồ `Coin Distribution by Phone` (so sánh Unwithdrawn vs Withdrawn theo từng điện thoại) + toggle `Activity (7d/30d)`, đặt cạnh `Action Center` 3 tab (`Vouchers`, `Expiring`, `Withdraw`).
   - **Bottom Summary Tables:** `Phone Breakdown` và `Top 5 Accounts by Coins`.
2. **Phones (`PhonesView` & `PhoneModal`):**
   - Quản lý danh sách **điện thoại vật lý** (`iPhone 15 Pro`, `Samsung S23`, `Xiaomi 13`, `Redmi Note 12`...) kèm Model/OS, SIM/nhà mạng, trạng thái và ghi chú.
   - Bố cục Master–Detail: chọn bất kỳ điện thoại nào ở cột trái để xem toàn bộ **tài khoản Shopee & Gmail** được lưu trên điện thoại đó ở bảng bên phải, copy nhanh Gmail, thêm tài khoản tự gán sẵn điện thoại và sửa xu trực tiếp.
3. **Coin Tracker (`DailyFarmingView`):**
   - Theo dõi chi tiết cho từng tài khoản: **Unwithdrawn** (`coinBalance`), **Withdrawn** (`withdrawnCoins` kèm ngày hết hạn **`withdrawnExpiringDate`** chỉ áp dụng cho xu đã rút) và **Total**, hiển thị kèm **Gmail** và gom nhóm theo từng điện thoại (`Group by phone`).
   - Bấm trực tiếp vào số `Unwithdrawn`, `Withdrawn` hoặc ngày hết hạn xu đã rút để sửa tại chỗ (inline edit), hoặc bấm **`Withdraw All →`** để chuyển toàn bộ xu chưa rút sang đã rút chỉ với 1 chạm.
4. **Accounts (`AccountsView`, `AccountModal`, `BulkImportModal`, `AccountDetailDrawer`):**
   - Quản lý bảng tài khoản (tên gợi nhớ, **Gmail** có nút copy & ẩn khi bật Privacy Mode, SĐT 4 số cuối, **Phone** đang lưu, Tags, Status), **Paste Excel / CSV** hỗ trợ cột `Gmail` + `Phone`, **Export CSV** và Drawer xem chi tiết.
5. **Voucher Tracker (`VouchersView`):**
   - Đánh dấu trực tiếp tài khoản đã dùng voucher (`Used` / `Not Used`) chỉ với 1 chạm (`Mark Used`, `Mark Again`, `Unmark`).
   - Hiển thị **thời gian cách lần đánh dấu gần nhất** (`Just now`, `18m ago`, `2h 30m ago`, `2d 4h ago`, `Never`) kèm ngày giờ cụ thể và tự động cập nhật theo phút.
6. **Saved Products by Customer (`ProductsView`, `CustomerGroupModal`, `ProductModal`, `QrPreviewModal`):**
   - Quản lý danh sách **sản phẩm (Link Shopee & mã QR)** được phân nhóm theo từng **Khách hàng đặt tên** (`Hiếu Minh`, `Hiếu Tino`, `Ngọc Anh`...).
   - Dán link Shopee tự động sinh mã QR quét trực tiếp (`qrcode`) hoặc tải/dán ảnh QR riêng (`Ctrl+V`), copy/mở link nhanh, đổi trạng thái `Pending / Ordered` 1 chạm.
7. **Settings & Backup (`SettingsView`):**
   - Bảng cấu hình `Daily Coin Sources`, bảng `Voucher Presets` và công cụ `Export / Import JSON` (bao gồm cả Customer Groups & Saved Products) sao lưu dữ liệu.

---

## 🚀 Chạy dự án & Kiểm thử (Quick Start)

> Lưu ý: Đây là dự án **Vite + React + TypeScript** (dùng `npm`, không dùng `uv`).

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy dev server (mặc định http://localhost:5173 hoặc 5174)
npm run dev

# 3. Chạy kiểm thử tự động (Vitest: logic + UI flows)
npm test

# 4. Kiểm tra TypeScript & build production
npx tsc --noEmit
npm run build
```

### Tài khoản đăng nhập nhanh (Local Admin)
- **Username:** `admin`
- **Password:** `1234567`
- Dữ liệu phiên Local Admin được khởi tạo sẵn 4 điện thoại (`iPhone 15 Pro`, `Samsung S23`, `Xiaomi 13`, `Redmi Note 12`), 16 tài khoản Shopee (đầy đủ `Gmail`, `Unwithdrawn`, `Withdrawn` kèm ngày hết hạn xu đã rút, trạng thái & mốc dùng Voucher) và 3 nhóm khách hàng (`Hiếu Minh`, `Hiếu Tino`, `Ngọc Anh`) với 7 sản phẩm mẫu, lưu bền vững trên `localStorage` (`scm_local_admin_v7`).
- Ngoài ra, màn hình đăng nhập vẫn hỗ trợ **Email + Mật khẩu** qua **Supabase Auth** (cấu hình trong `.env.local` và `supabase/schema.sql`).

---

## 📚 Danh mục tài liệu

1. **[01-PRD.md](./docs/01-PRD.md)** — Yêu cầu sản phẩm: Coin Tracker (Chưa rút / Đã rút), Dashboard tổng quan, Voucher & Best Deal Finder.
2. **[02-DATA-MODEL.md](./docs/02-DATA-MODEL.md)** — Mô hình dữ liệu, TypeScript Schema (`ShopeeAccount` với `coinBalance` & `withdrawnCoins`), quy tắc nghiệp vụ & SQL Schema Supabase.
3. **[03-ARCHITECTURE-AND-UI.md](./docs/03-ARCHITECTURE-AND-UI.md)** — Kiến trúc **React 19 + Vite + Tailwind CSS v4 + Zustand + Recharts + Supabase**, thiết kế Fixed-Viewport Table & Warm Fintech Rewards UI.
4. **[04-VIBECODE-ROADMAP.md](./docs/04-VIBECODE-ROADMAP.md)** — Lộ trình triển khai & trạng thái hoàn thành các Sprint 1–3.
5. **[05-SUPABASE-SETUP.md](./docs/05-SUPABASE-SETUP.md)** — Hướng dẫn cấu hình Project Supabase, chạy SQL và lấy Key kết nối.
6. **[06-DESIGN-STITCH.md](./docs/06-DESIGN-STITCH.md)** — Tài liệu tham chiếu thiết kế UI với Stitch MCP.
