# 06 — Bộ Prompt Thiết kế Chuẩn Xịn cho Stitch Design

> **Mẹo dùng Stitch ra giao diện cực đẹp:**
> 1. Hãy dán **Prompt 1 (Màn hình chính Desktop)** trước để Stitch chốt phong cách Design System.
> 2. Sau khi ưng bản Desktop, tạo màn hình tiếp theo trong cùng project Stitch bằng **Prompt 2 (Mobile)**, **Prompt 3 (Kho Voucher & Săn đơn)** và **Prompt 4 (Quản lý 30–100+ Acc & Đăng nhập)** để toàn bộ app đồng bộ 100% về màu sắc, bo góc và typography.
> 3. Không cần cài thư viện UI nặng — sau khi có thiết kế từ Stitch, mình sẽ code trực tiếp bằng **Tailwind CSS + Lucide Icons**.

---

## 🏆 Prompt 1 — Màn hình chính: "Nhận xu hôm nay" (Desktop — Quan trọng nhất)

Copy toàn bộ đoạn trong khung dưới đây dán vào Stitch:

```text
Design an ultra-refined, high-craft modern SaaS web application UI in Vietnamese called "Shopee Coin Manager" for power users managing 30 to 100+ Shopee accounts, daily coin farming tasks, and promotional vouchers.

Aesthetic & Design Direction:
- Visual vibe: Refined Warm Fintech & Modern Productivity SaaS (inspired by Linear, Stripe Dashboard, and Vercel) — sleek, calm, crisp, and effortlessly scannable even with high data density. Avoid clunky e-commerce clutter.
- Color System (Light Mode primary):
  - App Canvas Background: Soft warm alabaster (#F7F7F5)
  - Elevated Cards & Panels: Pure white (#FFFFFF) with hairline border (1px solid rgba(15, 23, 42, 0.07)) and ultra-soft ambient shadow (0 1px 2px rgba(0,0,0,0.03), 0 8px 24px -12px rgba(15,23,42,0.06))
  - Primary Brand Accent: Rich Vermilion-Coral gradient (#FF6433 to #EE4D2D) used sparingly for primary CTAs, active tab indicator, and progress bar fill
  - Coin Gold Accent: Warm Amber (#D97706 text, #F59E0B coin icon, soft #FEF3C7 subtle highlight)
  - Semantic Tinted Pills (soft, never harsh neon):
    - Completed: Mint tint (#ECFDF5 bg, #047857 text, #A7F3D0 border)
    - Urgent / Expiring < 48h: Warm Orange tint (#FFF7ED bg, #C2410C text, #FED7AA border)
    - Limited / Warning: Soft Rose tint (#FEF2F2 bg, #B91C1C text, #FECACA border)
- Typography: "Plus Jakarta Sans" for headings and crisp Vietnamese diacritics, paired with "Inter" using tabular-nums for all coin balances, VND values, and metrics.
- Corner Radius: 16px for major cards, 12px for toolbar containers, 8px–10px for interactive buttons and pills.

App Shell Layout (1440px Desktop):
1. Left Fixed Sidebar (248px, crisp white with hairline right border):
   - Brand Header: Custom glossy coral-orange squircle coin logo + "Shopee Coin" bold title + subtle "PRO TRACKER" micro-badge.
   - Navigation Menu (pill-style active state with soft coral tint #FFF1EE and #EE4D2D text):
     - "Tổng quan" (LayoutDashboard icon)
     - "Nhận xu hôm nay" (Zap icon, ACTIVE, right pill badge "47")
     - "Tài khoản" (Users icon, subtle muted count "85")
     - "Kho Voucher" (Ticket icon, orange dot indicator)
     - "Tìm acc mua hàng" (Sparkles icon)
   - Bottom Sidebar Footer:
     - "Cài đặt & Backup"
     - Compact synced user profile card ("minhhieudev@gmail.com" + green live dot "Supabase Synced" + logout icon).

2. Top Sticky Utility Bar (64px, frosted glass backdrop-blur):
   - Left: Page title "Nhận xu hôm nay" + subtle date pill "Thứ 7, 28/11 · Reset 00:00".
   - Right:
     - Subtle icon buttons: Sync refresh, Privacy Eye toggle ("Ẩn SĐT"), Moon icon (Dark Mode)
     - Primary gradient coral button: "+ Thêm tài khoản"

Main Content Area (Max-width 1180px, generous padding):
3. Top Bento KPI Strip (4 sleek cards in a single row, equal height):
   - Card 1 (Hero Progress): "Tiến độ hôm nay" — Big bold "38 / 85" + "44.7%" pill, sleek gradient coral-orange progress bar underneath, micro-caption "Còn 47 acc chưa xong".
   - Card 2 (Today's Earnings): "Xu kiếm hôm nay" — Gold coin icon + "+24.800 xu" + muted "≈ 24.800 đ" with tiny green "+12% so với hôm qua".
   - Card 3 (Total Portfolio): "Tổng quỹ xu" — "1.245.600 xu" (≈ 1.245.600 đ) across 85 accounts.
   - Card 4 (Urgent Alerts): "Cần chú ý" — Subtle warm-orange left accent, showing "3 mã sắp hết hạn (<48h)" and "2 acc có xu sắp hết hạn".

4. Sticky Filter & Control Toolbar (White rounded-xl bar):
   - Search input with magnifying glass ("Tìm tên acc, 4 số cuối SĐT, ghi chú...").
   - Segmented Filter Tabs: "Còn lượt (47)" (active dark slate pill), "Tất cả (85)", "Đã xong (38)".
   - Dropdown select: "Thiết bị: Tất cả (6)".
   - View toggle pill: "Nhóm theo thiết bị" (ON).

5. High-Density Device-Grouped Account List (Clean collapsible group containers):
   - Group Header 1: "LDPlayer-01" with device icon, subtle progress badge "Còn 3 / 10 acc", and a ghost button "Tick xong cả nhóm".
   - Inside Group 1 — 4 ultra-clean, tactile compact rows (58px height, crisp hairline dividers, subtle hover highlight):
     - Row 1: Account name "Acc Chính 01" + muted "..8912" | Flame streak pill "🔥 6 ngày" | Gold balance "🪙 45.200 xu" (subtle hover edit pencil) | Voucher pill "🎟️ 2 mã" | Right action cluster of 3 crisp tactile toggle buttons:
       - "[✓ Điểm danh +100]" (Mint completed state)
       - "[Live +300]" (Clean white bordered interactive button)
       - "[Video +200]" (Clean white bordered interactive button)
       - Icon-only lightning quick button "[⚡]" to mark all done.
     - Row 2: "Clone LD-02 · ..4401" | "🔥 3 ngày" | "🪙 18.900 xu" | Orange urgent pill "🎟️ 1 mã · 14h" | "[Điểm danh +100]" "[Live +300]" "[Video +200]" "[⚡]".
     - Row 3: "Clone LD-03 · ..1105" | "🔥 7 ngày" (gold fire) | "🪙 32.400 xu" | Muted "0 mã" | "[✓ Điểm danh +100]" "[✓ Live +300]" "[Video +200]" "[⚡]".
     - Row 4: "Clone LD-04 · ..7720" with subtle rose tag "Hạn chế Live" | "🔥 1 ngày" | "🪙 9.100 xu" | "🎟️ 1 mã" | "[Điểm danh +100]" "[Live · Khóa]" (disabled muted) "[Video +200]".
   - Group Header 2: "iPhone 15 Pro" with "Còn 2 / 8 acc" and 2 clean sample rows below.

Make every alignment razor-sharp, whitespace balanced, typography refined, and interactive states unmistakable.
```

---

## 📱 Prompt 2 — Phiên bản Mobile: "Cày xu 1 tay trên Điện thoại" (390px)

Dùng để Stitch tạo bản giao diện di động mượt như app native khi bạn vừa cầm điện thoại cày Shopee vừa chấm công:

```text
Design the Mobile App view (390x844 viewport) matching the exact "Shopee Coin Manager" Warm Fintech Light Mode Design System (#F7F7F5 canvas, #FFFFFF cards, #EE4D2D coral accent, #F59E0B coin gold, Plus Jakarta Sans + Inter).

Screen: "Nhận xu hôm nay" (Optimized for effortless 1-thumb tapping while farming Shopee on mobile):
1. Compact Sticky Top Header:
   - Left: Coral coin icon + "Nhận xu hôm nay" + tiny green sync dot.
   - Right: Privacy eye icon + Search icon + "+ Acc" compact pill.
2. Sleek Compact Progress Banner Card:
   - Single-line metric: "38 / 85 acc xong (45%)" on left, "+24.800 xu" in gold on right.
   - Thin 6px gradient coral progress bar below.
3. Horizontal Scrollable Filter Chips (no wrap):
   - "Còn lượt (47)" (active dark pill), "LDPlayer-01 (3)", "iPhone Chính (2)", "Xiaomi 02 (8)", "Đã xong".
4. Stacked Thumb-Friendly Account Cards (12px gap, 16px rounded corners, crisp white):
   - Card 1:
     - Top row: "Acc Chính 01 · ..8912" (bold) + "🔥 6" pill on left; "🪙 45.200 xu" (gold bold) on right.
     - Meta row: Subtle device tag "iPhone 15 Pro" + orange badge "🎟️ 1 mã · còn 14h".
     - Bottom 3-column Equal-Width Tap Buttons (44px tall for comfortable thumb tap):
       - "[✓ Đ.Danh]" (Mint filled completed state)
       - "[Live +300]" (Crisp outlined button)
       - "[Video +200]" (Crisp outlined button)
   - Card 2: "Clone LD-02 · ..4401", "🔥 3", "🪙 18.900 xu", "🎟️ 2 mã", with all 3 buttons pending + a small "⚡ Xong hết" text action.
   - Card 3: Partially visible at bottom to show smooth vertical scroll.
5. Frosted Glass Bottom Navigation Bar (4 tabs):
   - "Tổng quan", "Nhận xu" (Active coral icon + label + tiny red count dot), "Tài khoản", "Voucher".
```

---

## 🎟️ Prompt 3 — Màn hình "Kho Voucher & Tìm Acc mua hàng lợi nhất" (Desktop)

```text
Design the "Kho Voucher & Tìm Acc mua hàng lợi nhất" (Voucher Tracker & Best Deal Finder) screen in Vietnamese, matching the exact "Shopee Coin Manager" Warm Fintech Light Mode Design System (#F7F7F5 canvas, #FFFFFF cards, #EE4D2D coral accent, #F59E0B gold, Plus Jakarta Sans + Inter).

Keep the exact same Left Sidebar ("Kho Voucher" active) and Top Utility Bar.

Main Content Layout:
1. Hero Feature Card — "🎯 Tìm Acc mua hàng lợi nhất" (Subtle warm cream-to-white gradient card with soft coral border highlight):
   - Left side (Input):
     - Title "Tính nhanh tài khoản tiết kiệm nhất"
     - Clean large currency input box: "Giá trị đơn hàng dự kiến" showing "150.000 đ" + quick preset pills ("50k", "100k", "150k", "300k").
   - Right side (Live Top 3 Ranking Results — 3 crisp mini horizontal cards):
     - #1 Gold Trophy Badge: "Acc Chính 01 (iPhone 15)" — Big bold green "-65.000 đ" total savings | Breakdown tags: "Mã 50% max 30k (-30k)" + "Áp 35.000 xu" | CTA button "Dùng acc này".
     - #2 Silver Badge: "Clone LD-05 (LDPlayer-01)" — "-48.900 đ" | "Mã 20k đơn 0đ" + "Áp 28.900 xu".
     - #3 Bronze Badge: "Clone XM-02 (Xiaomi 01)" — "-35.000 đ" | "Freeship 0đ + 35.000 xu".

2. Quick 1-Tap Voucher Presets Strip:
   - Label "Mẫu mã hay gặp (Bấm để gán nhanh):" followed by sleek dashed-border pill chips: "+ Giảm 20k đơn 0đ", "+ 50% tối đa 30k", "+ Freeship 0đ", "+ Giảm 15k đơn 50k".
   - Right primary CTA button: "+ Gán mã cho nhiều acc".

3. Voucher Management Table Card:
   - Header filter tabs: "Chưa dùng (28)" (active), "Sắp hết hạn <48h (4)" (with pulsing orange dot), "Đã dùng (112)", "Hết hạn".
   - Clean high-density table with columns:
     - Tài khoản & Thiết bị
     - Tên mã & Loại ưu đãi (styled ticket badge with perforated-edge feel or soft tinted chip)
     - Điều kiện (VD: "Đơn tối thiểu 0đ · Tối đa 30k")
     - Hạn sử dụng (countdown pill: "Còn 11 giờ" in urgent orange-red, "Còn 5 ngày" in muted slate)
     - Thao tác: crisp 1-tap button "✓ Đã dùng" + edit/delete menu.
```

---

## 👥 Prompt 4 — Quản lý 30–100+ Tài khoản (Bulk Import) & Màn hình Đăng nhập

### 4A. Màn hình "Danh sách Tài khoản" (High-Density Table + Floating Bulk Bar)
```text
Design the "Quản lý Tài khoản" (30-100+ Accounts Management) screen in Vietnamese, matching the exact "Shopee Coin Manager" Warm Fintech Light Mode Design System.

1. Top Header Actions:
   - Secondary outlined button: "📥 Dán từ Excel / CSV" (Bulk Import)
   - Primary coral button: "+ Thêm tài khoản"
2. Filter Toolbar: Search input, Device dropdown, Tag filter pills ("Tất cả", "Acc chính", "Cụm LD", "Săn mã"), Status filter ("Hoạt động", "Hạn chế", "Tạm nghỉ").
3. Crisp High-Density Data Table (with multi-select checkboxes):
   - Columns: Checkbox | Tài khoản & SĐT (..8912) | Thiết bị / Nhóm | Trạng thái (soft dot badge) | Số dư Xu (gold tabular numbers with inline quick-edit affordance) | Xu sắp hết hạn | Chuỗi điểm danh | Voucher chưa dùng | Thao tác (Xem chi tiết Drawer).
   - Show 2 rows checked (highlighted with soft coral tint #FFF8F6).
4. Floating Dark Slate Bottom Bulk Action Bar (centered pill bar hovering at bottom of screen, #0F172A bg, white text, rounded-full, crisp shadow):
   - "Đã chọn 12 tài khoản" | Divider | Buttons: "🎟️ Gán Voucher hàng loạt", "🏷️ Gắn nhóm", "⚙️ Đổi trạng thái", "Bỏ chọn".
```

### 4B. Màn hình Đăng nhập / Đăng ký (`AuthView`)
```text
Design an ultra-clean, high-trust Login & Register screen in Vietnamese for "Shopee Coin Manager" using the same Warm Fintech Design System.

- Background: Soft alabaster (#F7F7F5) with a very subtle warm coral radial glow behind the card.
- Centered white card (max-width 420px, 24px rounded corners, hairline border, refined soft shadow).
- Top: Glossy coral squircle Coin icon + bold title "Shopee Coin Manager" + muted subtitle "Quản lý 30–100+ tài khoản · Đồng bộ PC & Điện thoại".
- Segmented tab switcher: "Đăng nhập" (active) | "Đăng ký".
- Clean input fields with subtle icons: "Email", "Mật khẩu" (with eye toggle).
- Full-width Vermilion-Coral gradient button "Đăng nhập" (48px tall, rounded-xl).
- Bottom subtle trust note with shield icon: "Dữ liệu được mã hóa & bảo vệ riêng tư qua Supabase RLS".
```
