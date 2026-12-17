# 02 — Mô hình Dữ liệu, SQL Schema (Supabase) & Quy tắc Nghiệp vụ

## 1. Sơ đồ quan hệ thực thể (ER Diagram)

Tất cả bảng dữ liệu đều gắn với `user_id` (liên kết tới `auth.users` của Supabase Auth) và được bảo vệ bằng **Row Level Security (RLS)**.

```mermaid
erDiagram
    AUTH_USERS ||--o{ SHOPEE_ACCOUNTS : "so huu"
    AUTH_USERS ||--o{ COIN_TASK_TYPES : "cau hinh"
    AUTH_USERS ||--o{ VOUCHER_PRESETS : "luu mau"
    SHOPEE_ACCOUNTS ||--o{ DAILY_TASK_LOGS : "co lich su nhan xu"
    SHOPEE_ACCOUNTS ||--o{ VOUCHERS : "so huu"
    SHOPEE_ACCOUNTS ||--o{ COIN_TRANSACTIONS : "ghi nhan bien dong"
    COIN_TASK_TYPES ||--o{ DAILY_TASK_LOGS : "thuoc loai nhiem vu"

    SHOPEE_ACCOUNTS {
        uuid id PK
        uuid user_id FK
        text name
        text username
        text phone_last4
        text device_name
        text status
        integer coin_balance
        integer expiring_coins
        date expiring_date
        integer checkin_streak
        date last_checkin_date
        text[] tags
        text notes
        integer sort_order
        timestamptz created_at
        timestamptz updated_at
    }

    COIN_TASK_TYPES {
        uuid id PK
        uuid user_id FK
        text key
        text label
        text icon
        integer default_coins
        integer max_daily_turns
        boolean is_active
        integer sort_order
    }

    DAILY_TASK_LOGS {
        uuid id PK
        uuid user_id FK
        uuid account_id FK
        uuid task_type_id FK
        date date_key
        integer completed_turns
        integer max_turns
        integer coins_earned
        boolean is_done
        timestamptz completed_at
    }

    VOUCHERS {
        uuid id PK
        uuid user_id FK
        uuid account_id FK
        text title
        text code
        text discount_type
        integer discount_value
        integer max_discount
        integer min_order_value
        text status
        timestamptz expires_at
        timestamptz used_at
        text notes
        timestamptz created_at
    }

    VOUCHER_PRESETS {
        uuid id PK
        uuid user_id FK
        text title
        text discount_type
        integer discount_value
        integer max_discount
        integer min_order_value
        timestamptz created_at
    }

    COIN_TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        uuid account_id FK
        text type
        integer amount
        integer balance_after
        text source
        text note
        timestamptz created_at
    }
```

---

## 2. TypeScript Schema (Frontend)

```ts
export type AccountStatus = 'active' | 'limited' | 'paused' | 'banned';
export type PhoneStatus = 'active' | 'maintenance' | 'inactive';

export interface PhoneDevice {
  id: string;
  userId: string;
  name: string;                  // VD: "iPhone 15 Pro", "Samsung S23"
  model?: string | null;         // VD: "iOS 18 · 256GB"
  simInfo?: string | null;       // VD: "Viettel ••••8912"
  status: PhoneStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShopeeAccount {
  id: string;
  userId: string;
  name: string;                  // VD: "Main Acc 01", "S23 Shop 01"
  gmail?: string | null;         // Gmail liên kết lưu trên điện thoại
  username?: string | null;
  phoneLast4?: string | null;
  deviceName?: string | null;    // Tên điện thoại đang lưu acc (VD: "iPhone 15 Pro")
  tags: string[];                // VD: ["Main", "Deal Hunter"]
  status: AccountStatus;

  coinBalance: number;           // Xu chưa rút (Unwithdrawn)
  withdrawnCoins: number;        // Xu đã rút (Withdrawn)
  withdrawnExpiringDate?: string | null; // Ngày hết hạn (chỉ áp dụng cho xu đã rút, YYYY-MM-DD)
  voucherUsed?: boolean;         // Đã đánh dấu dùng voucher chưa
  lastVoucherUsedAt?: string | null; // ISO timestamp lần đánh dấu gần nhất
  expiringCoins?: number | null;
  expiringDate?: string | null;  // YYYY-MM-DD

  checkinStreak: number;
  lastCheckinDate?: string | null; // YYYY-MM-DD

  notes?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type ProductStatus = 'pending' | 'ordered' | 'archived';

export interface CustomerGroup {
  id: string;
  userId: string;
  name: string;                  // VD: "Hiếu Minh", "Hiếu Tino"
  phone?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavedProduct {
  id: string;
  userId: string;
  customerGroupId: string;
  title: string;
  productUrl?: string | null;
  qrImageUrl?: string | null;    // Ảnh QR upload/dán URL hoặc Data URL
  price?: number | null;
  quantity: number;
  status: ProductStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AccountInput = Omit<
  ShopeeAccount,
  'id' | 'userId' | 'createdAt' | 'updatedAt' | 'sortOrder'
>;

export interface CoinTaskType {
  id: string;
  userId: string;
  key: 'checkin' | 'live' | 'video' | string;
  label: string;                 // "Điểm danh", "Shopee Live", "Shopee Video"
  icon: string;
  defaultCoins: number;
  maxDailyTurns: number;
  isActive: boolean;
  sortOrder: number;
}

export interface DailyTaskLog {
  id: string;
  userId: string;
  accountId: string;
  taskTypeId: string;
  dateKey: string;               // YYYY-MM-DD (GMT+7)
  completedTurns: number;
  maxTurns: number;
  coinsEarned: number;
  isDone: boolean;
  completedAt?: string | null;
}

export type VoucherDiscountType = 'percent' | 'fixed' | 'freeship';
export type VoucherStatus = 'available' | 'used' | 'expired';

export interface Voucher {
  id: string;
  userId: string;
  accountId: string;
  title: string;
  code?: string | null;
  discountType: VoucherDiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderValue: number;
  status: VoucherStatus;
  expiresAt?: string | null;
  usedAt?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface VoucherPreset {
  id: string;
  userId: string;
  title: string;
  discountType: VoucherDiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderValue: number;
  createdAt: string;
}

export type TransactionType = 'earn' | 'spend' | 'adjust' | 'expire';

export interface CoinTransaction {
  id: string;
  userId: string;
  accountId: string;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  source: string;
  note?: string | null;
  createdAt: string;
}
```

---

## 3. SQL Schema cho Supabase (PostgreSQL + RLS)

File SQL gốc đã được lưu thành `supabase/schema.sql` trong dự án để chạy 1 lần trong **Supabase SQL Editor** (giữ nguyên tương thích ngược, không bị ghi đè):

> **Lưu ý mở rộng trên Supabase:** Nếu chuyển từ chế độ Local Admin (`admin`) sang đồng bộ hoàn toàn các trường mới (`withdrawn_coins`, `withdrawn_expiring_date`, `gmail`, `voucher_used`, `last_voucher_used_at`) lên Supabase PostgreSQL, có thể chạy migration bổ sung tùy chọn trong Supabase SQL Editor (`mappers.ts` đã đọc sẵn các trường này với giá trị mặc định an toàn):
> ```sql
> alter table public.shopee_accounts
>   add column if not exists withdrawn_coins integer not null default 0 check (withdrawn_coins >= 0),
>   add column if not exists withdrawn_expiring_date date,
>   add column if not exists gmail text,
>   add column if not exists voucher_used boolean not null default false,
>   add column if not exists last_voucher_used_at timestamptz;
> ```

```sql
-- Bật extension UUID nếu chưa có
create extension if not exists "pgcrypto";

-- 1. Bảng tài khoản Shopee
create table if not exists public.shopee_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  username text,
  phone_last4 text,
  device_name text,
  tags text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'limited', 'paused', 'banned')),
  coin_balance integer not null default 0 check (coin_balance >= 0),
  expiring_coins integer default 0,
  expiring_date date,
  checkin_streak integer not null default 0,
  last_checkin_date date,
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Bảng cấu hình nguồn nhận xu
create table if not exists public.coin_task_types (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  label text not null,
  icon text not null default 'coins',
  default_coins integer not null default 100,
  max_daily_turns integer not null default 1,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  unique (user_id, key)
);

-- 3. Bảng nhật ký nhận xu hàng ngày
create table if not exists public.daily_task_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.shopee_accounts(id) on delete cascade,
  task_type_id uuid not null references public.coin_task_types(id) on delete cascade,
  date_key date not null,
  completed_turns integer not null default 0,
  max_turns integer not null default 1,
  coins_earned integer not null default 0,
  is_done boolean not null default false,
  completed_at timestamptz,
  unique (account_id, task_type_id, date_key)
);

-- 4. Bảng voucher
create table if not exists public.vouchers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.shopee_accounts(id) on delete cascade,
  title text not null,
  code text,
  discount_type text not null default 'fixed' check (discount_type in ('percent', 'fixed', 'freeship')),
  discount_value integer not null default 0,
  max_discount integer,
  min_order_value integer not null default 0,
  status text not null default 'available' check (status in ('available', 'used', 'expired')),
  expires_at timestamptz,
  used_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

-- 5. Bảng mẫu voucher 1 chạm
create table if not exists public.voucher_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  discount_type text not null default 'fixed' check (discount_type in ('percent', 'fixed', 'freeship')),
  discount_value integer not null default 0,
  max_discount integer,
  min_order_value integer not null default 0,
  created_at timestamptz not null default now()
);

-- 6. Bảng lịch sử biến động xu
create table if not exists public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.shopee_accounts(id) on delete cascade,
  type text not null check (type in ('earn', 'spend', 'adjust', 'expire')),
  amount integer not null,
  balance_after integer not null,
  source text not null,
  note text,
  created_at timestamptz not null default now()
);

-- Indexes tối ưu cho quy mô 30-100+ tài khoản
create index if not exists idx_accounts_user_status on public.shopee_accounts(user_id, status);
create index if not exists idx_daily_logs_user_date on public.daily_task_logs(user_id, date_key);
create index if not exists idx_vouchers_user_status on public.vouchers(user_id, status);
create index if not exists idx_transactions_account_created on public.coin_transactions(account_id, created_at desc);

-- Bật Row Level Security (RLS) cho tất cả bảng
alter table public.shopee_accounts enable row level security;
alter table public.coin_task_types enable row level security;
alter table public.daily_task_logs enable row level security;
alter table public.vouchers enable row level security;
alter table public.voucher_presets enable row level security;
alter table public.coin_transactions enable row level security;

-- Policies: Người dùng chỉ đọc/ghi dữ liệu của chính mình
create policy "Users manage own accounts" on public.shopee_accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own task types" on public.coin_task_types
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own daily logs" on public.daily_task_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own vouchers" on public.vouchers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own voucher presets" on public.voucher_presets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own transactions" on public.coin_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

---

## 4. Bộ nhiệm vụ nhận xu mặc định (3 nguồn chính)

Khi người dùng mới đăng nhập lần đầu, app tự động khởi tạo 3 nguồn nhận xu mặc định trên Supabase (nếu chưa có):

| Key | Tên hiển thị | Số lượt/ngày | Xu gợi ý/lượt | Trạng thái mặc định |
| :--- | :--- | :---: | :---: | :---: |
| `checkin` | Điểm danh | 1 | 100 | Bật |
| `live` | Shopee Live | 1 | 300 | Bật |
| `video` | Shopee Video | 1 | 200 | Bật |

*(Trong trang Cài đặt, người dùng vẫn có thể chỉnh sửa mức xu gợi ý hoặc bật thêm nguồn tùy biến nếu muốn).*

---

## 5. Quy tắc nghiệp vụ quan trọng (Business Rules)

1. **Reset theo ngày (`dateKey` theo GMT+7):**
   - `dateKey` luôn tính theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`).
   - Sang ngày mới, app truy vấn `daily_task_logs` theo `dateKey = hôm nay`. Các acc chưa có bản ghi `is_done = true` cho đủ các nhiệm vụ đang bật tự động hiện ở trạng thái **Còn lượt hôm nay**.
2. **Tính chuỗi điểm danh (`checkinStreak`):**
   - Khi tick `checkin` hôm nay: nếu `lastCheckinDate === hôm qua` → `streak + 1`; nếu đã tick hôm nay → giữ nguyên; nếu bị đứt ngày → đặt lại `1`.
   - Khi **bỏ tick (Undo)** trong cùng ngày → trừ lại số xu đã cộng và khôi phục `checkinStreak`.
3. **Quản lý Xu Chưa rút & Đã rút (`Coin Tracker` & `Accounts`):**
   - **Cập nhật trực tiếp xu chưa rút (`setAccountCoinBalance`):** Khi sửa thẳng `coinBalance` (VD từ `12,000` thành `15,400`), app tự động tính `delta = +3,400` và ghi 1 dòng `CoinTransaction` (`type = 'adjust'`, `source = 'manual'`).
   - **Cập nhật trực tiếp xu đã rút (`setAccountWithdrawnCoins`):** Cho phép sửa trực tiếp `withdrawnCoins` của từng tài khoản ngay trên bảng.
   - **Rút toàn bộ xu (`withdrawAllCoins`):** Chuyển toàn bộ `coinBalance` (Unwithdrawn) cộng dồn vào `withdrawnCoins` (Withdrawn), đặt `coinBalance = 0` và tự động ghi `CoinTransaction` (`type = 'spend'`, `source = 'withdraw'`).
4. **Hết hạn Voucher & Cảnh báo:**
   - Voucher `available` có `expiresAt < hiện tại` tự động hiển thị là `expired` (và có thể đồng bộ cập nhật trạng thái).
   - Cảnh báo `< 48h` với Voucher sắp hết hạn; cảnh báo `< 7 ngày` với `expiringCoins > 0`.
5. **Thuật toán "Best Deal Finder":**
   - Lọc các acc `active`, tìm voucher `available` thỏa `minOrderValue <= orderValue` cho mức giảm cao nhất, cộng với `usableCoins = min(coinBalance, floor(orderValue * 0.5))` để xếp hạng tổng tiền tiết kiệm.
