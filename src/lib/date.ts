import type { ShopeeAccount, Voucher } from '../types'

const VN_TZ = 'Asia/Ho_Chi_Minh'

const vnDateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: VN_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const enWeekdayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: VN_TZ,
  weekday: 'short',
})

const enMonthDayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: VN_TZ,
  month: 'short',
  day: 'numeric',
})

/**
 * Returns YYYY-MM-DD in Asia/Ho_Chi_Minh (GMT+7) timezone.
 */
export function getVietnamDateKey(date: Date = new Date()): string {
  return vnDateKeyFormatter.format(date)
}

/**
 * Returns YYYY-MM in Asia/Ho_Chi_Minh (GMT+7) timezone.
 */
export function getVietnamMonthKey(date: Date = new Date()): string {
  return getVietnamDateKey(date).slice(0, 7)
}

/**
 * True only if the account was marked as having hit its monthly coin limit
 * during the current Vietnam calendar month; auto-resets when the month rolls over.
 */
export function isMonthlyCoinLimitReached(
  account: { monthlyCoinLimitMonth?: string | null },
  date: Date = new Date(),
): boolean {
  if (!account.monthlyCoinLimitMonth) return false
  return account.monthlyCoinLimitMonth === getVietnamMonthKey(date)
}

/**
 * Shifts a YYYY-MM-DD dateKey by `offsetDays` (can be negative).
 */
export function shiftDateKey(dateKey: string, offsetDays: number): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day + offsetDays))
  return utc.toISOString().slice(0, 10)
}

export function getYesterdayVietnamDateKey(baseDate: Date = new Date()): string {
  return shiftDateKey(getVietnamDateKey(baseDate), -1)
}

export function getPastVietnamDateKeys(days: number, baseDate: Date = new Date()): string[] {
  const todayKey = getVietnamDateKey(baseDate)
  const keys: string[] = []
  for (let i = days - 1; i >= 0; i--) {
    keys.push(shiftDateKey(todayKey, -i))
  }
  return keys
}

export function formatVietnamHeaderDate(date: Date = new Date()): string {
  const weekday = enWeekdayFormatter.format(date)
  const monthDay = enMonthDayFormatter.format(date)
  return `${weekday}, ${monthDay} · Reset 00:00`
}

export function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const clean = dateStr.slice(0, 10)
  const parts = clean.split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export function formatDayMonth(dateKey: string): string {
  const parts = dateKey.split('-')
  if (parts.length !== 3) return dateKey
  return `${parts[1]}/${parts[2]}`
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    timeZone: VN_TZ,
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
    day: 'numeric',
  }).format(d)
}

export function getHoursUntil(iso?: string | null, now: Date = new Date()): number | null {
  if (!iso) return null
  const target = new Date(iso).getTime()
  if (Number.isNaN(target)) return null
  return (target - now.getTime()) / (1000 * 60 * 60)
}

export function isVoucherEffectivelyExpired(v: Voucher, now: Date = new Date()): boolean {
  if (v.status === 'expired') return true
  if (v.status !== 'available') return false
  if (!v.expiresAt) return false
  const hrs = getHoursUntil(v.expiresAt, now)
  return hrs !== null && hrs <= 0
}

export function isVoucherExpiringSoon(v: Voucher, now: Date = new Date()): boolean {
  if (v.status !== 'available' || !v.expiresAt) return false
  const hrs = getHoursUntil(v.expiresAt, now)
  return hrs !== null && hrs > 0 && hrs <= 48
}

export function isCoinsExpiringSoon(acc: ShopeeAccount, baseDate: Date = new Date()): boolean {
  if ((acc.withdrawnCoins ?? 0) <= 0 || !acc.withdrawnExpiringDate) return false
  const todayKey = getVietnamDateKey(baseDate)
  const limitKey = shiftDateKey(todayKey, 7)
  return acc.withdrawnExpiringDate.slice(0, 10) <= limitKey
}

export function formatTimeRemaining(iso?: string | null, now: Date = new Date()): string {
  if (!iso) return 'No expiry'
  const hrs = getHoursUntil(iso, now)
  if (hrs === null) return 'No expiry'
  if (hrs <= 0) return 'Expired'
  if (hrs < 1) {
    const mins = Math.max(1, Math.round(hrs * 60))
    return `${mins}m left`
  }
  if (hrs < 48) {
    return `${Math.ceil(hrs)}h left`
  }
  const days = Math.ceil(hrs / 24)
  return `${days}d left`
}

export function formatTimeSince(iso?: string | null, now: Date = new Date()): string {
  if (!iso) return 'Never'
  const ts = new Date(iso).getTime()
  if (Number.isNaN(ts)) return 'Never'
  const diffMs = Math.max(0, now.getTime() - ts)
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const totalHours = Math.floor(mins / 60)
  if (totalHours < 24) {
    const remMins = mins % 60
    return remMins > 0 ? `${totalHours}h ${remMins}m ago` : `${totalHours}h ago`
  }
  const days = Math.floor(totalHours / 24)
  const remHours = totalHours % 24
  return remHours > 0 ? `${days}d ${remHours}h ago` : `${days}d ago`
}

export function toLocalDatetimeInputValue(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
