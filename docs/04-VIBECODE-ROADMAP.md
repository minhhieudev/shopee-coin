# 04 — Lộ trình Triển khai & Trạng thái Hoàn thành (Roadmap)

Lộ trình triển khai thực tế của **Shopee Coin Manager** (Vite + React 19 + TypeScript + Tailwind CSS v4 + Zustand + Recharts + Supabase + Vitest).

---

## 🚀 Sprint 1: Nền tảng, Auth & Quản lý Tài khoản
**Trạng thái:** Đã hoàn thành

- [x] Khởi tạo dự án **Vite + React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons + Zustand + Recharts + `@supabase/supabase-js`**.
- [x] Thiết lập `supabase/schema.sql` & `.env.example` (kèm hướng dẫn trong `docs/05-SUPABASE-SETUP.md`).
- [x] Xây dựng **AuthView**: Hỗ trợ đăng nhập **Email / Username** (`admin` / `1234567` cho Local Admin mode lưu bền vững tại `scm_local_admin_v3`, và Supabase Email/Password Auth).
- [x] Xây dựng **AppShell**: Layout cố định khung nhìn trên desktop (`lg:h-dvh lg:overflow-hidden`), Sidebar gọn, Bottom Nav mobile, Refresh, Privacy Mode, Dark Mode, nút `+ Add Account`.
- [x] Xây dựng **Executive Overview Dashboard (`DashboardView` + `CoinChart`)**:
  - 4 thẻ KPI gradient (`.kpi-card-gradient`): `Total Portfolio`, `Unwithdrawn Coins`, `Withdrawn Coins`, `Vouchers & Alerts`.
  - Biểu đồ `Coin Distribution by Device Cluster` (`By Device` Grouped Bar Chart + toggle `Activity 7d/30d`).
  - `Action Center` 3 tab (`Expiring Vouchers`, `Expiring Coins`, `Pending Withdrawals`) và bảng `Device Cluster Breakdown`, `Top 5 Accounts by Coins`.
- [x] Xây dựng **AccountsView** mật độ cao (chỉ `<tbody>` cuộn dọc, sticky `<thead>`, pinned footer):
  - Tìm kiếm tức thì (`Ctrl+K`), lọc theo `Device`, `Tags`, `Status`, quick chips.
  - Inline Edit xu chưa rút / đã rút, **BulkImportModal** (`Paste Excel / CSV`), **Export CSV** (kèm cột `Withdrawn Coins`), và Bulk Actions.

---

## ⚡ Sprint 2: Coin Tracker (Chưa rút / Đã rút) & Kho Voucher
**Trạng thái:** Đã hoàn thành

- [x] Xây dựng **Coin Tracker (`DailyFarmingView`)** theo mô hình quản lý xu thực tế:
  - Theo dõi rõ ràng **Unwithdrawn** (`coinBalance`), **Withdrawn** (`withdrawnCoins`) và **Total** cho từng tài khoản.
  - Cho phép **Inline Edit** trực tiếp cả `Unwithdrawn` và `Withdrawn`, kèm nút **`Withdraw All →`** chuyển toàn bộ xu chưa rút sang đã rút và ghi `CoinTransaction`.
  - Bộ lọc `With Unwithdrawn`, `All`, `All Withdrawn`, sắp xếp cột và gom nhóm `Group by device`.
- [x] Xây dựng **VouchersView**:
  - Bảng voucher cố định header/footer, lọc `Available`, `Expiring (< 48h)`, `Used`, `Expired`.
  - Hỗ trợ **Voucher Presets**, **Bulk Assign** nhiều tài khoản, **Mark Used**, và thanh **Quick Best Deal Check** 1 dòng.
- [x] Xây dựng **AccountDetailDrawer**: Xem nhanh số dư Unwithdrawn/Withdrawn, voucher khả dụng và lịch sử giao dịch xu của từng tài khoản.

---

## ✨ Sprint 3: Best Deal Finder, Settings, Chuẩn hóa UI & Kiểm thử
**Trạng thái:** Đã hoàn thành

- [x] **Best Deal Finder:** Nhập giá trị đơn hàng → xếp hạng đầy đủ trong bảng cố định khung nhìn (`Rank`, `Account`, `Device`, `Best Voucher`, `Voucher Save`, `Coins Used`, `Total Save`, `Net Pay`).
- [x] **SettingsView:** Trình bày dạng bảng sạch sẽ cho `Daily Coin Sources` và `Voucher Presets`, kèm **Export / Import JSON** sao lưu dữ liệu.
- [x] **Chuẩn hóa Visual & Copy toàn app:**
  - Chuyển 100% UI sang **tiếng Anh chuẩn production**.
  - Áp dụng hệ thống thẻ **Warm Fintech Rewards** (`.kpi-card-gradient` + viền 1px directional gradient trên `.card-surface`, loại bỏ border dày cạnh trên/trái).
- [x] **Kiểm thử & Build:** Hoàn thiện bộ test tự động Vitest (`src/__tests__/logic.test.ts` & `src/__tests__/appFlows.test.tsx` — 12/12 tests pass), xác minh `npx tsc --noEmit` và `npm run build`.

---

## 🌐 Bước tiếp theo (Tùy chọn khi mở rộng)
- Chạy migration bổ sung cột `withdrawn_coins` trên Supabase SQL Editor nếu cần đồng bộ số xu đã rút giữa nhiều thiết bị qua tài khoản Supabase Auth.
- Deploy bản production (`npm run build`) lên **Vercel** để sử dụng trên cả máy tính và điện thoại.
