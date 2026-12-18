import type {
  AccountStatus,
  CoinTaskType,
  CoinTransaction,
  DailyTaskLog,
  ShopeeAccount,
  TransactionType,
  Voucher,
  VoucherDiscountType,
  VoucherPreset,
  VoucherStatus,
} from '../types'

export interface DbShopeeAccount {
  id: string
  user_id: string
  name: string
  gmail?: string | null
  username: string | null
  phone_last4: string | null
  device_name: string | null
  tags: string[] | null
  status: string
  coin_balance: number
  withdrawn_coins?: number | null
  withdrawn_expiring_date?: string | null
  voucher_used?: boolean | null
  last_voucher_used_at?: string | null
  expiring_coins: number | null
  expiring_date: string | null
  checkin_streak: number
  last_checkin_date: string | null
  notes: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface DbCoinTaskType {
  id: string
  user_id: string
  key: string
  label: string
  icon: string
  default_coins: number
  max_daily_turns: number
  is_active: boolean
  sort_order: number
}

export interface DbDailyTaskLog {
  id: string
  user_id: string
  account_id: string
  task_type_id: string
  date_key: string
  completed_turns: number
  max_turns: number
  coins_earned: number
  is_done: boolean
  completed_at: string | null
}

export interface DbVoucher {
  id: string
  user_id: string
  account_id: string
  title: string
  code: string | null
  discount_type: string
  discount_value: number
  max_discount: number | null
  min_order_value: number
  status: string
  expires_at: string | null
  used_at: string | null
  notes: string | null
  created_at: string
}

export interface DbVoucherPreset {
  id: string
  user_id: string
  title: string
  discount_type: string
  discount_value: number
  max_discount: number | null
  min_order_value: number
  created_at: string
}

export interface DbCoinTransaction {
  id: string
  user_id: string
  account_id: string
  type: string
  amount: number
  balance_after: number
  source: string
  note: string | null
  created_at: string
}

export function mapAccountFromDb(row: DbShopeeAccount): ShopeeAccount {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    gmail: row.gmail ?? (row.username?.includes('@') ? row.username : null),
    username: row.username,
    phoneLast4: row.phone_last4,
    deviceName: row.device_name,
    tags: row.tags ?? [],
    status: row.status as AccountStatus,
    coinBalance: row.coin_balance ?? 0,
    withdrawnCoins: row.withdrawn_coins ?? 0,
    withdrawnExpiringDate: row.withdrawn_expiring_date ?? row.expiring_date ?? null,
    voucherUsed: Boolean(row.voucher_used),
    lastVoucherUsedAt: row.last_voucher_used_at ?? null,
    expiringCoins: row.expiring_coins ?? 0,
    expiringDate: row.expiring_date,
    checkinStreak: row.checkin_streak ?? 0,
    lastCheckinDate: row.last_checkin_date,
    notes: row.notes,
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapTaskTypeFromDb(row: DbCoinTaskType): CoinTaskType {
  return {
    id: row.id,
    userId: row.user_id,
    key: row.key,
    label: row.label,
    icon: row.icon,
    defaultCoins: row.default_coins,
    maxDailyTurns: row.max_daily_turns,
    isActive: row.is_active,
    sortOrder: row.sort_order,
  }
}

export function mapDailyLogFromDb(row: DbDailyTaskLog): DailyTaskLog {
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    taskTypeId: row.task_type_id,
    dateKey: row.date_key,
    completedTurns: row.completed_turns,
    maxTurns: row.max_turns,
    coinsEarned: row.coins_earned,
    isDone: row.is_done,
    completedAt: row.completed_at,
  }
}

export function mapVoucherFromDb(row: DbVoucher): Voucher {
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    title: row.title,
    code: row.code,
    discountType: row.discount_type as VoucherDiscountType,
    discountValue: row.discount_value,
    maxDiscount: row.max_discount,
    minOrderValue: row.min_order_value,
    status: row.status as VoucherStatus,
    expiresAt: row.expires_at,
    usedAt: row.used_at,
    notes: row.notes,
    createdAt: row.created_at,
  }
}

export function mapVoucherPresetFromDb(row: DbVoucherPreset): VoucherPreset {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    discountType: row.discount_type as VoucherDiscountType,
    discountValue: row.discount_value,
    maxDiscount: row.max_discount,
    minOrderValue: row.min_order_value,
    createdAt: row.created_at,
  }
}

export function mapTransactionFromDb(row: DbCoinTransaction): CoinTransaction {
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    type: row.type as TransactionType,
    amount: row.amount,
    balanceAfter: row.balance_after,
    source: row.source,
    note: row.note,
    createdAt: row.created_at,
  }
}
