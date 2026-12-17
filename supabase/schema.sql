create extension if not exists "pgcrypto";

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

create index if not exists idx_accounts_user_status on public.shopee_accounts(user_id, status);
create index if not exists idx_daily_logs_user_date on public.daily_task_logs(user_id, date_key);
create index if not exists idx_vouchers_user_status on public.vouchers(user_id, status);
create index if not exists idx_transactions_account_created on public.coin_transactions(account_id, created_at desc);

alter table public.shopee_accounts enable row level security;
alter table public.coin_task_types enable row level security;
alter table public.daily_task_logs enable row level security;
alter table public.vouchers enable row level security;
alter table public.voucher_presets enable row level security;
alter table public.coin_transactions enable row level security;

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
