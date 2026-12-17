import { describe, expect, it } from 'vitest'
import {
  formatTimeSince,
  getVietnamDateKey,
  getVietnamMonthKey,
  shiftDateKey,
  isVoucherEffectivelyExpired,
  isVoucherExpiringSoon,
  isCoinsExpiringSoon,
  isMonthlyCoinLimitReached,
} from '../lib/date'
import {
  computeVoucherDiscount,
  exportAccountsToCsv,
  findBestDeals,
  getAccountMonogram,
  maskEmail,
} from '../lib/calculator'
import { parseCsvAccounts, SAMPLE_CSV_TEMPLATE } from '../lib/csvImport'
import type { ShopeeAccount, Voucher } from '../types'

describe('date helpers (GMT+7)', () => {
  it('computes Vietnam GMT+7 dateKey accurately across UTC midnight', () => {
    const utcLate = new Date('2026-12-16T18:30:00.000Z')
    expect(getVietnamDateKey(utcLate)).toBe('2026-12-17')
    expect(shiftDateKey('2026-12-17', -1)).toBe('2026-12-16')
  })

  it('detects expiring <48h and expired vouchers', () => {
    const now = new Date('2026-12-16T12:00:00.000Z')
    const soonVoucher: Voucher = {
      id: 'v1',
      userId: 'u1',
      accountId: 'a1',
      title: '50% off max 30k',
      discountType: 'percent',
      discountValue: 50,
      maxDiscount: 30000,
      minOrderValue: 0,
      status: 'available',
      expiresAt: '2026-12-17T12:00:00.000Z',
      createdAt: now.toISOString(),
    }
    const pastVoucher: Voucher = {
      ...soonVoucher,
      id: 'v2',
      expiresAt: '2026-12-16T10:00:00.000Z',
    }
    const farVoucher: Voucher = {
      ...soonVoucher,
      id: 'v3',
      expiresAt: '2026-12-22T12:00:00.000Z',
    }

    expect(isVoucherExpiringSoon(soonVoucher, now)).toBe(true)
    expect(isVoucherEffectivelyExpired(soonVoucher, now)).toBe(false)
    expect(isVoucherEffectivelyExpired(pastVoucher, now)).toBe(true)
    expect(isVoucherExpiringSoon(farVoucher, now)).toBe(false)
  })

  it('detects withdrawn coins expiring within 7 days (withdrawn coins only)', () => {
    const baseDate = new Date('2026-12-16T05:00:00.000Z')
    const acc: ShopeeAccount = {
      id: 'a1',
      userId: 'u1',
      name: 'Main Acc 01',
      tags: [],
      status: 'active',
      coinBalance: 20000,
      withdrawnCoins: 3000,
      withdrawnExpiringDate: '2026-12-20',
      checkinStreak: 4,
      sortOrder: 1,
      createdAt: '',
      updatedAt: '',
    }
    expect(isCoinsExpiringSoon(acc, baseDate)).toBe(true)
    expect(isCoinsExpiringSoon({ ...acc, withdrawnExpiringDate: '2026-12-30' }, baseDate)).toBe(false)
    expect(isCoinsExpiringSoon({ ...acc, withdrawnCoins: 0 }, baseDate)).toBe(false)
  })

  it('formats elapsed time since latest voucher mark cleanly', () => {
    const now = new Date('2026-12-17T10:00:00.000Z')
    expect(formatTimeSince(null, now)).toBe('Never')
    expect(formatTimeSince('2026-12-17T09:59:45.000Z', now)).toBe('Just now')
    expect(formatTimeSince('2026-12-17T09:42:00.000Z', now)).toBe('18m ago')
    expect(formatTimeSince('2026-12-17T07:30:00.000Z', now)).toBe('2h 30m ago')
    expect(formatTimeSince('2026-12-15T06:00:00.000Z', now)).toBe('2d 4h ago')
  })

  it('tracks monthly coin limit and auto-resets when Vietnam month rolls over', () => {
    const decEndBeforeMidnightVn = new Date('2026-12-31T16:30:00.000Z') // 23:30 GMT+7 Dec 31
    const janStartAfterMidnightVn = new Date('2026-12-31T17:05:00.000Z') // 00:05 GMT+7 Jan 1

    expect(getVietnamMonthKey(decEndBeforeMidnightVn)).toBe('2026-12')
    expect(getVietnamMonthKey(janStartAfterMidnightVn)).toBe('2027-01')

    expect(isMonthlyCoinLimitReached({ monthlyCoinLimitMonth: null }, decEndBeforeMidnightVn)).toBe(
      false,
    )
    expect(
      isMonthlyCoinLimitReached({ monthlyCoinLimitMonth: '2026-12' }, decEndBeforeMidnightVn),
    ).toBe(true)
    expect(
      isMonthlyCoinLimitReached({ monthlyCoinLimitMonth: '2026-12' }, janStartAfterMidnightVn),
    ).toBe(false)
  })
})

describe('calculator & Best Deal Finder', () => {
  const now = new Date('2026-12-16T12:00:00.000Z')
  const acc1: ShopeeAccount = {
    id: 'a1',
    userId: 'u1',
    name: 'Main Acc 01',
    tags: [],
    status: 'active',
    coinBalance: 80000,
    withdrawnCoins: 15000,
    checkinStreak: 5,
    sortOrder: 1,
    createdAt: '',
    updatedAt: '',
  }
  const acc2: ShopeeAccount = {
    id: 'a2',
    userId: 'u1',
    name: 'Clone LD-02',
    tags: [],
    status: 'active',
    coinBalance: 40000,
    withdrawnCoins: 0,
    checkinStreak: 1,
    sortOrder: 2,
    createdAt: '',
    updatedAt: '',
  }
  const accPaused: ShopeeAccount = {
    id: 'a3',
    userId: 'u1',
    name: 'Paused Acc',
    tags: [],
    status: 'paused',
    coinBalance: 999999,
    withdrawnCoins: 0,
    checkinStreak: 10,
    sortOrder: 3,
    createdAt: '',
    updatedAt: '',
  }

  const vAcc1Far: Voucher = {
    id: 'v1',
    userId: 'u1',
    accountId: 'a1',
    title: '50% off max 50k',
    discountType: 'percent',
    discountValue: 50,
    maxDiscount: 50000,
    minOrderValue: 0,
    status: 'available',
    expiresAt: '2026-12-25T12:00:00.000Z',
    createdAt: now.toISOString(),
  }

  const vAcc2Urgent: Voucher = {
    id: 'v2',
    userId: 'u1',
    accountId: 'a2',
    title: '20k off min 0',
    discountType: 'fixed',
    discountValue: 20000,
    maxDiscount: null,
    minOrderValue: 0,
    status: 'available',
    expiresAt: '2026-12-17T06:00:00.000Z',
    createdAt: now.toISOString(),
  }

  it('computes discount with minOrderValue and maxDiscount cap', () => {
    expect(computeVoucherDiscount(vAcc1Far, 150000)).toBe(50000)
    expect(computeVoucherDiscount(vAcc1Far, 60000)).toBe(30000)
    expect(computeVoucherDiscount({ ...vAcc2Urgent, minOrderValue: 100000 }, 80000)).toBe(0)
  })

  it('ranks deals by max savings and supports prioritizeExpiring toggle', () => {
    const normalDeals = findBestDeals([acc1, acc2, accPaused], [vAcc1Far, vAcc2Urgent], 150000, now, {
      prioritizeExpiring: false,
    })
    expect(normalDeals).toHaveLength(2)
    expect(normalDeals[0].account.id).toBe('a1')
    expect(normalDeals[0].totalSavings).toBe(125000)

    const urgentFirstDeals = findBestDeals([acc1, acc2, accPaused], [vAcc1Far, vAcc2Urgent], 150000, now, {
      prioritizeExpiring: true,
    })
    expect(urgentFirstDeals[0].account.id).toBe('a2')
  })

  it('generates clean monograms, masks Gmail, and exports valid CSV', () => {
    expect(getAccountMonogram('Main Acc 01').text).toBe('M01')
    expect(maskEmail('hieu.main01@gmail.com', false)).toBe('hieu.main01@gmail.com')
    expect(maskEmail('hieu.main01@gmail.com', true)).toBe('hi•••@gmail.com')
    const csv = exportAccountsToCsv([{ ...acc1, gmail: 'hieu.main01@gmail.com' }, acc2])
    expect(csv).toContain('Main Acc 01')
    expect(csv).toContain('hieu.main01@gmail.com')
    expect(csv).toContain('80000')
  })
})

describe('CSV / Excel paste importer', () => {
  it('parses sample TSV template cleanly with Gmail & Phone', () => {
    const result = parseCsvAccounts(SAMPLE_CSV_TEMPLATE)
    expect(result.errors).toHaveLength(0)
    expect(result.rows).toHaveLength(4)
    expect(result.rows[0].name).toBe('Main Acc 01')
    expect(result.rows[0].gmail).toBe('hieu.main01@gmail.com')
    expect(result.rows[0].deviceName).toBe('iPhone 15 Pro')
    expect(result.rows[0].coinBalance).toBe(45200)
    expect(result.rows[0].tags).toEqual(['Main', 'Priority'])
    expect(result.rows[3].status).toBe('limited')
  })

  it('remains backwards compatible with 8-column pastes without Gmail', () => {
    const legacy = `Acc 1\tuser1\t8912\tiPhone 15 Pro\t12000\tMain\tActive\tNote`
    const result = parseCsvAccounts(legacy)
    expect(result.errors).toHaveLength(0)
    expect(result.rows[0].gmail).toBeNull()
    expect(result.rows[0].deviceName).toBe('iPhone 15 Pro')
    expect(result.rows[0].coinBalance).toBe(12000)
  })
})
