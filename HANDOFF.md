# 🤖 Agent Handoff — Shopee Coin Manager

Tài liệu tóm tắt toàn bộ ngữ cảnh hiện tại, kiến trúc đã triển khai, cấu hình Supabase/Local Admin và các quyết định thiết kế mới nhất.

## 1. Trạng thái hiện tại (Đã hoàn thiện & Kiểm thử)
- **Tình trạng:** Ứng dụng **Shopee Coin Manager** đã được triển khai hoàn chỉnh với **Vite + React 19 + TypeScript + Tailwind CSS v4 + Zustand + Recharts + Lucide React + `@supabase/supabase-js`**, vượt qua kiểm tra `npx tsc --noEmit`, `npm run build` và **12/12 unit & integration tests** (`npm test`).
- **Ngôn ngữ giao diện:** Toàn bộ UI của ứng dụng sử dụng **tiếng Anh chuẩn production** sạch sẽ (không chứa jargon kỹ thuật hay từ ngữ demo/mẫu trong giao diện chính).

## 2. Yêu cầu cốt lõi & Thiết kế UI đã chốt
- **Quản lý Điện thoại → Tài khoản Shopee (Gmail) (`PhonesView` & `PhoneModal`):**
  - Quản lý từng **điện thoại** (`PhoneDevice`: `name`, `model`, `simInfo`, `status`, `notes`) và các **tài khoản Shopee (kèm `gmail`)** được lưu trên điện thoại đó.
  - Bố cục Master–Detail: chọn điện thoại ở cột trái → xem/copy Gmail, sửa xu inline và thêm tài khoản gán sẵn điện thoại ở bảng bên phải.
- **Quản lý Sản phẩm theo Khách hàng (`ProductsView` — Stitch Screen `59bca04d951f4057b80fd36aecdd114f`):**
  - Tổ chức link sản phẩm và/hoặc mã QR theo từng **Nhóm khách hàng đặt tên** (`CustomerGroup`: `Hiếu Minh`, `Hiếu Tino`, `Ngọc Anh`...).
  - Tự động sinh mã QR bằng `qrcode` từ link Shopee, hỗ trợ upload/dán ảnh QR (`Ctrl+V`), xem modal QR lớn (`QrPreviewModal`) + tải về PNG, và đổi trạng thái `Pending` / `Ordered` 1 chạm.
- **Theo dõi Voucher đơn giản theo từng tài khoản (`VouchersView` — Voucher Tracker):**
  - Mỗi tài khoản chỉ quản lý cờ đã dùng voucher (`voucherUsed`: `Used` / `Not Used`) và mốc thời gian đánh dấu gần nhất (`lastVoucherUsedAt`), hiển thị thời gian trôi qua (`Just now`, `18m ago`, `2h 30m ago`, `2d 4h ago`, `Never`).
  - Hỗ trợ `Mark Used`, `Mark Again`, `Unmark`, lọc `All / Not Used / Used`, gom nhóm theo `Phone`, đồng thời hiển thị badge toggle nhanh ngay trong `PhonesView`, `AccountsView`, `AccountDetailDrawer` và `DashboardView`.
- **Executive Overview Dashboard:**
  - Thiết kế theo hệ thống màu **Warm Fintech Rewards** (Stitch MCP `projects/10176990395536116306/screens/64999f42817a42ed9f00fb5ff6809390`).
  - `CoinChart` (`By Phone` so sánh Unwithdrawn vs Withdrawn + `Activity 7d/30d`), `Action Center` 3 tab, `Phone Breakdown` và `Top 5 Accounts by Coins`.
- **Kiến trúc Bảng Cố Định Khung Nhìn (Fixed-Viewport Table Architecture):**
  - Trên desktop (`lg:h-dvh lg:overflow-hidden`), phần header, KPIs, thanh lọc, `<thead>` và footer tóm tắt/phân trang được ghim cố định — **chỉ `<tbody>` của bảng cuộn dọc**.
  - Áp dụng thống nhất trên `Coin Tracker`, `Accounts`, `Vouchers`, `Best Deal Finder` (fullPage) và các bảng cấu hình trong `Settings & Backup`.
- **Ngôn ngữ bề mặt thẻ (Warm Fintech Borders):**
  - Không dùng border dày màu ở cạnh trên/trái; dùng nền gradient nhẹ (`.kpi-card-gradient`) và viền mảnh 1px directional gradient (`.card-surface`) với hiệu ứng sáng nhẹ khi hover.

## 3. Cấu hình Supabase & Tài khoản Local Admin
- **File biến môi trường (`.env.local`) — KHÔNG GHI ĐÈ:**
  - `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` đã cấu hình sẵn.
- **Database Schema (`supabase/schema.sql`) — KHÔNG GHI ĐÈ:**
  - Gồm 6 bảng với RLS: `shopee_accounts`, `coin_task_types`, `daily_task_logs`, `vouchers`, `voucher_presets`, `coin_transactions`.
  - *Lưu ý đồng bộ:* Các trường mở rộng ở frontend như `withdrawnCoins`, `withdrawnExpiringDate` (chỉ áp dụng cho xu đã rút), `gmail`, `voucherUsed`, `lastVoucherUsedAt`, `phones`, `customerGroups`, `savedProducts` hiện được lưu bền vững ở `localStorage` (`scm_local_admin_v7`). Nếu chuyển hoàn toàn sang cloud sync trên Supabase PostgreSQL, có thể chạy thêm migration bổ sung các cột/bảng tương ứng (xem `docs/02-DATA-MODEL.md`).
- **Tài khoản Local Admin tạm thời (`admin` / `1234567`):**
  - Được điền sẵn mặc định trên `AuthView` (`Email or Username`: `admin`, `Password`: `1234567`), tự động nạp 4 điện thoại + 16 tài khoản + 3 nhóm khách hàng (`Hiếu Minh`, `Hiếu Tino`, `Ngọc Anh`) tại `localStorage` (`scm_local_admin_v7`) và ẩn banner Demo Mode.
- **Stitch MCP Project:**
  - Project ID: `10176990395536116306`
  - Executive Dashboard Screen ID: `64999f42817a42ed9f00fb5ff6809390`
  - Saved Products by Customer Screen ID: `59bca04d951f4057b80fd36aecdd114f`

## 4. Tài liệu liên quan
1. `docs/01-PRD.md` — Yêu cầu sản phẩm & luồng thao tác hiện tại.
2. `docs/02-DATA-MODEL.md` — TypeScript interfaces (`withdrawnCoins`), SQL schema & quy tắc nghiệp vụ.
3. `docs/03-ARCHITECTURE-AND-UI.md` — Tech stack, cấu trúc thư mục & chuẩn giao diện Fixed-Viewport.
4. `docs/04-VIBECODE-ROADMAP.md` — Trạng thái hoàn thành Sprint 1–3 & các bước mở rộng tiếp theo.

## 5. Bước tiếp theo (Tùy chọn khi vận hành / nâng cấp)
- Chạy migration bổ sung cột `withdrawn_coins` trên Supabase khi cần đồng bộ `Withdrawn Coins` giữa nhiều thiết bị qua tài khoản Supabase Email/Password.
- Deploy bản production (`npm run build`) lên Vercel/Cloudflare Pages để sử dụng trên cả máy tính và điện thoại.
