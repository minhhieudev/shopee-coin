export type AccountStatus = 'active' | 'limited' | 'paused' | 'banned'
export type PhoneStatus = 'active' | 'maintenance' | 'inactive'
export type ProductStatus = 'pending' | 'ordered' | 'archived'

export interface CustomerGroup {
  id: string
  userId: string
  name: string
  phone?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export interface CustomerGroupInput {
  name: string
  phone?: string | null
  notes?: string | null
}

export interface SavedProduct {
  id: string
  userId: string
  customerGroupId: string
  title: string
  productUrl?: string | null
  qrImageUrl?: string | null
  price?: number | null
  quantity: number
  status: ProductStatus
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export interface SavedProductInput {
  customerGroupId: string
  title: string
  productUrl?: string | null
  qrImageUrl?: string | null
  price?: number | null
  quantity?: number
  status?: ProductStatus
  notes?: string | null
}

export interface PhoneDevice {
  id: string
  userId: string
  name: string
  model?: string | null
  simInfo?: string | null
  status: PhoneStatus
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export interface PhoneDeviceInput {
  name: string
  model?: string | null
  simInfo?: string | null
  status?: PhoneStatus
  notes?: string | null
}

export interface ShopeeAccount {
  id: string
  userId: string
  name: string
  gmail?: string | null
  username?: string | null
  phoneLast4?: string | null
  deviceName?: string | null
  tags: string[]
  status: AccountStatus
  coinBalance: number
  withdrawnCoins: number
  withdrawnExpiringDate?: string | null
  voucherUsed?: boolean
  lastVoucherUsedAt?: string | null
  /** Vietnam calendar month ('YYYY-MM') when account reached its monthly coin-earning limit; auto-resets when month rolls over. */
  monthlyCoinLimitMonth?: string | null
  expiringCoins?: number | null
  expiringDate?: string | null
  checkinStreak: number
  lastCheckinDate?: string | null
  notes?: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface CoinTaskType {
  id: string
  userId: string
  key: 'checkin' | 'live' | 'video' | string
  label: string
  icon: string
  defaultCoins: number
  maxDailyTurns: number
  isActive: boolean
  sortOrder: number
}

export interface DailyTaskLog {
  id: string
  userId: string
  accountId: string
  taskTypeId: string
  dateKey: string
  completedTurns: number
  maxTurns: number
  coinsEarned: number
  isDone: boolean
  completedAt?: string | null
}

export type VoucherDiscountType = 'percent' | 'fixed' | 'freeship'
export type VoucherStatus = 'available' | 'used' | 'expired'

export interface Voucher {
  id: string
  userId: string
  accountId: string
  title: string
  code?: string | null
  discountType: VoucherDiscountType
  discountValue: number
  maxDiscount?: number | null
  minOrderValue: number
  status: VoucherStatus
  expiresAt?: string | null
  usedAt?: string | null
  notes?: string | null
  createdAt: string
}

export interface VoucherPreset {
  id: string
  userId: string
  title: string
  discountType: VoucherDiscountType
  discountValue: number
  maxDiscount?: number | null
  minOrderValue: number
  createdAt: string
}

export type TransactionType = 'earn' | 'spend' | 'adjust' | 'expire'

export interface CoinTransaction {
  id: string
  userId: string
  accountId: string
  type: TransactionType
  amount: number
  balanceAfter: number
  source: string
  note?: string | null
  createdAt: string
}

export interface AccountInput {
  name: string
  gmail?: string | null
  username?: string | null
  phoneLast4?: string | null
  deviceName?: string | null
  tags?: string[]
  status?: AccountStatus
  coinBalance?: number
  withdrawnCoins?: number
  withdrawnExpiringDate?: string | null
  voucherUsed?: boolean
  lastVoucherUsedAt?: string | null
  monthlyCoinLimitMonth?: string | null
  expiringCoins?: number | null
  expiringDate?: string | null
  checkinStreak?: number
  lastCheckinDate?: string | null
  notes?: string | null
  sortOrder?: number
}

export interface VoucherInput {
  title: string
  code?: string | null
  discountType: VoucherDiscountType
  discountValue: number
  maxDiscount?: number | null
  minOrderValue: number
  expiresAt?: string | null
  notes?: string | null
  status?: VoucherStatus
}

export interface VoucherPresetInput {
  title: string
  discountType: VoucherDiscountType
  discountValue: number
  maxDiscount?: number | null
  minOrderValue: number
}

export interface TaskTypeInput {
  key: string
  label: string
  icon?: string
  defaultCoins: number
  maxDailyTurns?: number
  isActive?: boolean
  sortOrder?: number
}

export type ActiveTab =
  | 'dashboard'
  | 'phones'
  | 'farming'
  | 'accounts'
  | 'vouchers'
  | 'products'
  | 'best-deal'
  | 'settings'

export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'info'
  message: string
}

export interface BestDealResult {
  account: ShopeeAccount
  bestVoucher: Voucher | null
  voucherDiscount: number
  usableCoins: number
  totalSavings: number
  finalPayable: number
}

export interface ParsedCsvAccount {
  name: string
  gmail?: string | null
  username: string | null
  phoneLast4: string | null
  deviceName: string | null
  coinBalance: number
  tags: string[]
  status: AccountStatus
  notes: string | null
}

export interface BackupPayload {
  version: number
  exportedAt: string
  phones?: PhoneDevice[]
  accounts: ShopeeAccount[]
  taskTypes: CoinTaskType[]
  vouchers: Voucher[]
  voucherPresets: VoucherPreset[]
  customerGroups?: CustomerGroup[]
  savedProducts?: SavedProduct[]
}
