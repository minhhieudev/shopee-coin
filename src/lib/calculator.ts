import type { BestDealResult, ShopeeAccount, Voucher } from '../types'
import { isVoucherEffectivelyExpired, isVoucherExpiringSoon } from './date'

const enNumberFormatter = new Intl.NumberFormat('en-US')

export function formatNumber(value: number): string {
  return enNumberFormatter.format(Math.round(value || 0))
}

export function formatVnd(value: number): string {
  return `${formatNumber(value)} ₫`
}

export function maskAccountName(name: string, privacyMode: boolean): string {
  if (!privacyMode) return name
  const trimmed = name.trim()
  if (trimmed.length <= 2) return '•••'
  return `${trimmed.slice(0, 2)}••••`
}

export function maskPhone(last4?: string | null, privacyMode?: boolean): string {
  if (!last4) return ''
  if (privacyMode) return '••••'
  return `..${last4}`
}

export function maskEmail(email?: string | null, privacyMode?: boolean): string {
  const clean = (email ?? '').trim()
  if (!clean) return ''
  if (!privacyMode) return clean
  const atIdx = clean.indexOf('@')
  if (atIdx <= 0) return '••••@gmail.com'
  const local = clean.slice(0, atIdx)
  const domain = clean.slice(atIdx)
  const prefix = local.slice(0, Math.min(2, local.length))
  return `${prefix}•••${domain}`
}

export function computeVoucherDiscount(voucher: Voucher, orderValue: number): number {
  if (orderValue <= 0 || orderValue < (voucher.minOrderValue || 0)) {
    return 0
  }

  if (voucher.discountType === 'percent') {
    const raw = Math.floor((orderValue * voucher.discountValue) / 100)
    const cap =
      voucher.maxDiscount && voucher.maxDiscount > 0 ? voucher.maxDiscount : Number.MAX_SAFE_INTEGER
    return Math.min(raw, cap, orderValue)
  }

  if (voucher.discountType === 'freeship') {
    const val = voucher.discountValue > 0 ? voucher.discountValue : (voucher.maxDiscount ?? 0)
    return Math.min(val, orderValue)
  }

  // 'fixed'
  return Math.min(voucher.discountValue, orderValue)
}

export function formatVoucherBadge(v: Voucher): string {
  if (v.discountType === 'percent') {
    const maxPart = v.maxDiscount ? ` max ${formatCompactK(v.maxDiscount)}` : ''
    return `${v.discountValue}% off${maxPart}`
  }
  if (v.discountType === 'freeship') {
    return v.discountValue > 0 ? `Freeship ${formatCompactK(v.discountValue)}` : 'Freeship'
  }
  return `${formatCompactK(v.discountValue)} off`
}

export function formatCompactK(amount: number): string {
  if (amount >= 1000 && amount % 1000 === 0) {
    return `${amount / 1000}k`
  }
  return formatVnd(amount)
}

const MONOGRAM_PALETTES = [
  'bg-[#FFF1EE] text-[#EE4D2D] dark:bg-[#EE4D2D]/20 dark:text-[#FF8566]',
  'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  'bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
]

export function getAccountMonogram(name: string): { text: string; colorClass: string } {
  const clean = name.trim()
  const sanitized = clean.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF\s]/g, ' ').trim()
  const words = sanitized.split(/\s+/).filter(Boolean)
  let text = 'AC'
  if (words.length >= 2) {
    const last = words[words.length - 1]
    const digits = last.match(/\d+/)
    if (digits) {
      text = `${words[0].charAt(0)}${digits[0].slice(-2)}`.toUpperCase().slice(0, 3)
    } else {
      text = `${words[0].charAt(0)}${last.charAt(0)}`.toUpperCase()
    }
  } else if (clean.length > 0) {
    text = clean.slice(0, 2).toUpperCase()
  }

  let hash = 0
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0
  }
  const colorClass = MONOGRAM_PALETTES[hash % MONOGRAM_PALETTES.length]
  return { text, colorClass }
}

export function exportAccountsToCsv(accounts: ShopeeAccount[]): string {
  const escape = (val: string | number | null | undefined) => {
    const s = String(val ?? '')
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  const header = [
    'Account Name',
    'Gmail',
    'Username',
    'Phone Last 4',
    'Phone',
    'Unwithdrawn Coins',
    'Withdrawn Coins',
    'Withdrawn Expiry Date',
    'Voucher Used',
    'Last Voucher Marked',
    'Check-in Streak',
    'Tags',
    'Status',
    'Notes',
  ].join(',')

  const rows = accounts.map((a) =>
    [
      escape(a.name),
      escape(a.gmail),
      escape(a.username),
      escape(a.phoneLast4),
      escape(a.deviceName),
      a.coinBalance,
      a.withdrawnCoins ?? 0,
      escape(a.withdrawnExpiringDate ?? ''),
      a.voucherUsed ? 'Yes' : 'No',
      escape(a.lastVoucherUsedAt ?? ''),
      a.checkinStreak,
      escape(a.tags.join('; ')),
      escape(a.status),
      escape(a.notes),
    ].join(','),
  )

  return `\uFEFF${header}\n${rows.join('\n')}`
}

export interface FindBestDealsOptions {
  prioritizeExpiring?: boolean
}

/**
 * Ranks active accounts by total savings = best eligible voucher discount + usable Shopee coins (up to 50% of order value).
 */
export function findBestDeals(
  accounts: ShopeeAccount[],
  vouchers: Voucher[],
  orderValue: number,
  now: Date = new Date(),
  options: FindBestDealsOptions = {},
): BestDealResult[] {
  if (orderValue <= 0) return []

  const prioritizeExpiring = Boolean(options.prioritizeExpiring)
  const vouchersByAccount = new Map<string, Voucher[]>()
  for (const v of vouchers) {
    if (v.status !== 'available' || isVoucherEffectivelyExpired(v, now)) continue
    const list = vouchersByAccount.get(v.accountId)
    if (list) list.push(v)
    else vouchersByAccount.set(v.accountId, [v])
  }

  const maxCoinsByRule = Math.floor(orderValue * 0.5)
  const results: Array<BestDealResult & { hasUrgentVoucher: boolean }> = []

  for (const account of accounts) {
    if (account.status !== 'active') continue

    const accountVouchers = vouchersByAccount.get(account.id) ?? []
    let bestVoucher: Voucher | null = null
    let bestDiscount = 0
    let bestIsUrgent = false

    for (const v of accountVouchers) {
      const discount = computeVoucherDiscount(v, orderValue)
      if (discount <= 0) continue
      const isUrgent = isVoucherExpiringSoon(v, now)

      if (prioritizeExpiring) {
        const betterUrgency = isUrgent && !bestIsUrgent
        const sameUrgencyBetterDiscount = isUrgent === bestIsUrgent && discount > bestDiscount
        if (!bestVoucher || betterUrgency || sameUrgencyBetterDiscount) {
          bestDiscount = discount
          bestVoucher = v
          bestIsUrgent = isUrgent
        }
      } else if (discount > bestDiscount) {
        bestDiscount = discount
        bestVoucher = v
        bestIsUrgent = isUrgent
      }
    }

    const usableCoins = Math.min(Math.max(0, account.coinBalance), maxCoinsByRule)
    const totalSavings = Math.min(orderValue, bestDiscount + usableCoins)
    const finalPayable = Math.max(0, orderValue - totalSavings)

    if (totalSavings <= 0 && account.coinBalance <= 0 && !bestVoucher) {
      continue
    }

    results.push({
      account,
      bestVoucher,
      voucherDiscount: bestDiscount,
      usableCoins,
      totalSavings,
      finalPayable,
      hasUrgentVoucher: bestIsUrgent,
    })
  }

  results.sort((a, b) => {
    if (prioritizeExpiring && a.hasUrgentVoucher !== b.hasUrgentVoucher) {
      return a.hasUrgentVoucher ? -1 : 1
    }
    if (b.totalSavings !== a.totalSavings) return b.totalSavings - a.totalSavings
    if (b.voucherDiscount !== a.voucherDiscount) return b.voucherDiscount - a.voucherDiscount
    return b.account.coinBalance - a.account.coinBalance
  })

  return results.map(({ hasUrgentVoucher: _ignored, ...deal }) => deal)
}
