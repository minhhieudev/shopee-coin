# 03 — Kiến trúc Kỹ thuật & Thiết kế UI/UX

## 1. Tech Stack chính thức

| Thành phần | Công nghệ | Lý do lựa chọn |
| :--- | :--- | :--- |
| **Frontend Framework** | **Vite + React 19 + TypeScript** | Khởi động nhanh, type-safe tuyệt đối, build nhẹ. |
| **Styling & Icons** | **Tailwind CSS v4 + Lucide React** | Giao diện sắc nét, theme *Warm Fintech Rewards* (light/dark) mượt trên PC và Mobile. |
| **State Management** | **Zustand** | Nhẹ, hỗ trợ Optimistic UI & lưu bền vững chế độ Local Admin (`localStorage` `scm_local_admin_v7`). |
| **Backend & Auth** | **Supabase (`@supabase/supabase-js`) + Local Admin** | Hỗ trợ đồng bộ Supabase PostgreSQL + Auth + RLS, và đăng nhập Local Admin (`admin` / `1234567`). |
| **Biểu đồ & QR** | **Recharts + `qrcode`** | Biểu đồ `By Phone` + `Activity (7d/30d)` và sinh mã QR quét trực tiếp từ link sản phẩm. |
| **Kiểm thử** | **Vitest + React Testing Library** | Kiểm thử đơn vị logic tính xu/deal và luồng UI tích hợp. |
| **Design Reference** | **Stitch MCP (`projects/10176990395536116306`)** | Executive Dashboard (`64999f42817a42ed9f00fb5ff6809390`) & Saved Products (`59bca04d951f4057b80fd36aecdd114f`). |

---

## 2. Cơ chế Đồng bộ & Lưu trữ (Optimistic UI + Local Admin)

1. **Optimistic UI với Supabase:** Khi đăng nhập bằng Supabase Email/Password, mọi thao tác chỉnh xu hoặc voucher cập nhật ngay trên Zustand store (< 50ms), đồng bộ song song lên Supabase và rollback nếu lỗi mạng.
2. **Local Admin Mode (`admin` / `1234567`):** Lưu toàn bộ trạng thái (`phones`, `accounts`, `customerGroups`, `savedProducts`, `vouchers`, `presets`, `transactions`) vào `localStorage` dưới key `scm_local_admin_v7` để thử nghiệm hoặc vận hành trực tiếp mà không hiện banner Demo Mode.

---

## 3. Cấu trúc thư mục dự án

```text
shoppe/
├── docs/                                # Bộ tài liệu thiết kế & roadmap
├── supabase/
│   └── schema.sql                       # File SQL tạo bảng, index & RLS policies
├── src/
│   ├── types/
│   │   └── index.ts                     # TypeScript interfaces (ShopeeAccount có withdrawnCoins)
│   ├── lib/
│   │   ├── supabase.ts                  # Khởi tạo Supabase client từ env
│   │   ├── mappers.ts                   # Map snake_case DB <-> camelCase TS
│   │   ├── demoData.ts                  # Dữ liệu khởi tạo thực tế (16 accs, vouchers, presets)
│   │   ├── date.ts                      # Xử lý dateKey GMT+7, kiểm tra hạn dùng
│   │   ├── calculator.ts                # Tính tổng xu, VNĐ, monogram, CSV export, Best Deal
│   │   └── csvImport.ts                 # Parser dán nhanh từ Excel / Google Sheets / CSV
│   ├── store/
│   │   └── useAppStore.ts               # Zustand store (Supabase + Local Admin scm_local_admin_v3)
│   ├── components/
│   │   ├── auth/
│   │   │   └── AuthView.tsx             # Đăng nhập Email/Username (admin hoặc Supabase)
│   │   ├── common/
│   │   │   └── ToastContainer.tsx       # Thông báo toast gọn nhẹ
│   │   ├── layout/
│   │   │   └── AppShell.tsx             # Fixed-viewport shell: Sidebar + Header + Privacy + Bottom Nav
│   │   ├── dashboard/
│   │   │   ├── DashboardView.tsx        # Executive Overview (4 KPIs, Action Center 3 tab, Breakdown)
│   │   │   └── CoinChart.tsx            # Grouped Bar Chart (By Device) + Area Chart (7d/30d)
│   │   ├── phones/
│   │   │   ├── PhonesView.tsx           # Quản lý Điện thoại -> Tài khoản Shopee & Gmail (Master-Detail)
│   │   │   └── PhoneModal.tsx           # Thêm / Sửa thông tin Điện thoại
│   │   ├── farming/
│   │   │   └── DailyFarmingView.tsx     # Màn hình Coin Tracker (Unwithdrawn / Withdrawn / Withdraw All)
│   │   ├── accounts/
│   │   │   ├── AccountsView.tsx         # Bảng Accounts mật độ cao, lọc đa tầng, bulk actions
│   │   │   ├── AccountModal.tsx         # Thêm / Sửa tài khoản (Unwithdrawn & Withdrawn)
│   │   │   ├── BulkImportModal.tsx      # Dán nhanh hàng loạt từ Excel/CSV
│   │   │   └── AccountDetailDrawer.tsx  # Chi tiết lịch sử xu & voucher của tài khoản
│   │   ├── vouchers/
│   │   │   └── VouchersView.tsx         # Voucher Tracker: đánh dấu Used/Not Used & thời gian trôi qua
│   │   ├── products/
│   │   │   ├── ProductsView.tsx         # Quản lý Link / QR sản phẩm theo từng Nhóm khách hàng
│   │   │   ├── CustomerGroupModal.tsx   # Thêm / Sửa nhóm khách hàng (Hiếu Minh, Hiếu Tino...)
│   │   │   ├── ProductModal.tsx         # Thêm / Sửa sản phẩm (URL + Upload/Paste ảnh QR)
│   │   │   └── QrPreviewModal.tsx       # Modal xem & tải mã QR quét nhanh (qrcode)
│   │   └── settings/
│   │       └── SettingsView.tsx         # Bảng Coin Sources, bảng Voucher Presets, Backup JSON
│   ├── __tests__/
│   │   ├── logic.test.ts                # Unit tests nghiệp vụ
│   │   └── appFlows.test.tsx            # Integration tests luồng UI chính
│   ├── index.css                        # Tokens Warm Fintech Rewards, .kpi-card-gradient, .card-surface
│   ├── App.tsx
│   └── main.tsx
├── .env.example
├── package.json
└── vite.config.ts
```

---

## 4. Thiết kế UI/UX & Chuẩn Hiển thị

### 4.1. Nguyên tắc giao diện mật độ cao & Cố định khung nhìn (Fixed-Viewport Tables)
- **Giao diện tiếng Anh chuẩn production:** Mọi nhãn menu (`Overview`, `Phones`, `Coin Tracker`, `Accounts`, `Vouchers`, `Products`, `Settings & Backup`) và nội dung đều gọn sạch, không có chữ quảng cáo hoặc jargon kỹ thuật.
- **Khung nhìn cố định trên Desktop (`lg:h-dvh lg:overflow-hidden`):**
  - Header (`h-12 lg:h-13`), dải thẻ KPI, thanh tìm kiếm/lọc, tiêu đề cột `<thead>` (sticky) và thanh footer tóm tắt/phân trang luôn **đứng yên cố định**.
  - **Chỉ duy nhất `<tbody>` của bảng cuộn dọc**, giúp không bị cuộn thừa cả trang hay lấn mất không gian làm việc.
- **Bề mặt thẻ Warm Fintech Rewards (`src/index.css`):**
  - Loại bỏ hoàn toàn border dày màu ở cạnh trên/trái.
  - **`.kpi-card-gradient`:** Nền gradient ấm (`#ffffff → #fffaf7 → #fff1ea` ở light mode), viền mảnh `1px` directional gradient, highlight nhẹ ở mép trên và sáng viền khi hover.
  - **`.card-surface`:** Nền sạch (`#ffffff` / `#131a2a` dark) kết hợp viền `1px` directional gradient đồng bộ toàn ứng dụng.
- **Inline Edit & Bulk Actions:**
  - Trên **Coin Tracker** và **Accounts**, người dùng bấm thẳng vào số `Unwithdrawn` hoặc `Withdrawn` để sửa tại chỗ, hoặc dùng `Withdraw All →` chuyển nhanh xu chưa rút sang đã rút.

### 4.2. Wireframe màn hình `Coin Tracker` (Fixed-Viewport Desktop)

```text
+------------------------------------------------------------------------------------+
| 🪙 Shopee Coin | Coin Tracker          [Thu, Dec 17] [🔄] [👁 Privacy] [🌙] [+ Add] |
+------------------------------------------------------------------------------------+
| [Total Portfolio: 604,200] [Unwithdrawn: 474,800] [Withdrawn: 129,400] [Attention] |
+------------------------------------------------------------------------------------+
| [Search account, phone...] [Device: All v] [Group by device] [With Unwithdrawn]    |
+------------------------------------------------------------------------------------+
| ACCOUNT          | UNWITHDRAWN | WITHDRAWN | TOTAL   | EXPIRING / VOUCHERS | ACTION|
|------------------|-------------|-----------|---------|---------------------|-------|
| ▼ iPhone 15 Pro  | 134,700     | 42,500    | 177,200 | 3 Accs              |       |
|  Main Acc 01     |  🪙 45,200  |  ✓ 15,000 |  60,200 | 🎟 2 · 11h          |Withdraw All →|
|  Mom's Acc       |  🪙 68,500  |  ✓ 21,000 |  89,500 | 2,400 exp · 🎟 1    |Withdraw All →|
|  ShopeeFood Sub  |  🪙 21,000  |  ✓  6,500 |  27,500 | —                   |Withdraw All →|
|   ... (chỉ phần tbody này cuộn dọc) ...                                           |
+------------------------------------------------------------------------------------+
| Showing 13 accounts · Total unwithdrawn: 474,800           Withdrawn total: 129,400|
+------------------------------------------------------------------------------------+
```
