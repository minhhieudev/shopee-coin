import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Award,
  Check,
  Gauge,
  Package,
  RotateCcw,
  Smartphone,
  Ticket,
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import {
  formatNumber,
  formatVnd,
  getAccountMonogram,
  maskAccountName,
} from '../../lib/calculator'
import {
  formatShortDate,
  formatTimeSince,
  getVietnamMonthKey,
  isCoinsExpiringSoon,
  isMonthlyCoinLimitReached,
} from '../../lib/date'
import { getPhoneThumb } from '../common/AppSelect'
import { CoinChart } from './CoinChart'

type ActionTab = 'vouchers' | 'expiring' | 'limit'

export function DashboardView() {
  const accounts = useAppStore((s) => s.accounts)
  const phones = useAppStore((s) => s.phones)
  const savedProducts = useAppStore((s) => s.savedProducts)
  const customerGroups = useAppStore((s) => s.customerGroups)
  const privacyMode = useAppStore((s) => s.privacyMode)

  const setActiveTab = useAppStore((s) => s.setActiveTab)
  const setSelectedDrawerAccountId = useAppStore((s) => s.setSelectedDrawerAccountId)
  const markAccountVoucherUsed = useAppStore((s) => s.markAccountVoucherUsed)
  const setAccountMonthlyLimitReached = useAppStore((s) => s.setAccountMonthlyLimitReached)

  const [actionTab, setActionTab] = useState<ActionTab>('vouchers')
  const currentMonthKey = getVietnamMonthKey()

  const stats = useMemo(() => {
    const totalCoins = accounts.reduce((sum, a) => sum + (a.coinBalance || 0), 0)
    const totalWithdrawn = accounts.reduce((sum, a) => sum + (a.withdrawnCoins || 0), 0)
    const totalCombined = totalCoins + totalWithdrawn
    const withdrawnPct = totalCombined > 0 ? Math.round((totalWithdrawn / totalCombined) * 100) : 0
    const unwithdrawnPct = totalCombined > 0 ? 100 - withdrawnPct : 0

    const voucherUsedCount = accounts.filter((a) => Boolean(a.voucherUsed)).length
    const voucherUsedPct =
      accounts.length > 0 ? Math.round((voucherUsedCount / accounts.length) * 100) : 0
    const unusedVoucherAccounts = accounts.filter((a) => !a.voucherUsed)

    const expiringCoinAccounts = accounts
      .filter((a) => isCoinsExpiringSoon(a))
      .sort((a, b) =>
        (a.withdrawnExpiringDate ?? '').localeCompare(b.withdrawnExpiringDate ?? ''),
      )
    const expiringCoinsTotal = expiringCoinAccounts.reduce(
      (sum, a) => sum + Math.max(0, a.withdrawnCoins ?? 0),
      0,
    )

    const monthlyLimitAccounts = accounts.filter((a) => isMonthlyCoinLimitReached(a))
    const monthlyLimitPct =
      accounts.length > 0 ? Math.round((monthlyLimitAccounts.length / accounts.length) * 100) : 0

    const pendingProductsCount = savedProducts.filter((p) => p.status === 'pending').length

    return {
      totalCoins,
      totalWithdrawn,
      totalCombined,
      withdrawnPct,
      unwithdrawnPct,
      voucherUsedCount,
      voucherUsedPct,
      unusedVoucherAccounts,
      expiringCoinAccounts,
      expiringCoinsTotal,
      monthlyLimitAccounts,
      monthlyLimitPct,
      pendingProductsCount,
      urgentTotal: unusedVoucherAccounts.length + expiringCoinAccounts.length,
    }
  }, [accounts, savedProducts])

  const phoneFleet = useMemo(() => {
    const map = new Map<string, { count: number; coins: number; withdrawn: number }>()
    let unassigned = { count: 0, coins: 0, withdrawn: 0 }

    for (const acc of accounts) {
      const dev = acc.deviceName?.trim()
      const coins = Math.max(0, acc.coinBalance || 0)
      const withdrawn = Math.max(0, acc.withdrawnCoins || 0)
      if (!dev) {
        unassigned.count += 1
        unassigned.coins += coins
        unassigned.withdrawn += withdrawn
        continue
      }
      const cur = map.get(dev) ?? { count: 0, coins: 0, withdrawn: 0 }
      cur.count += 1
      cur.coins += coins
      cur.withdrawn += withdrawn
      map.set(dev, cur)
    }

    const deviceRows = phones.map((p) => {
      const st = map.get(p.name) ?? { count: 0, coins: 0, withdrawn: 0 }
      return {
        id: p.id,
        name: p.name,
        model: p.model ?? '',
        thumb: getPhoneThumb(p.name),
        ...st,
      }
    })

    // Sort devices with most coins / accounts first, preserving registry order for zero-count devices
    deviceRows.sort(
      (a, b) =>
        b.coins + b.withdrawn - (a.coins + a.withdrawn) || b.count - a.count,
    )

    return {
      unassigned,
      devices: deviceRows.slice(0, 5),
    }
  }, [accounts, phones])

  const topAccounts = useMemo(
    () =>
      [...accounts]
        .sort(
          (a, b) =>
            b.coinBalance + (b.withdrawnCoins ?? 0) - (a.coinBalance + (a.withdrawnCoins ?? 0)),
        )
        .slice(0, 5),
    [accounts],
  )

  const maxTopTotal = useMemo(() => {
    const first = topAccounts[0]
    if (!first) return 1
    return Math.max(1, first.coinBalance + (first.withdrawnCoins ?? 0))
  }, [topAccounts])

  const rankBadgeClass = (idx: number) => {
    if (idx === 0) return 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/60'
    if (idx === 1) return 'bg-slate-200/80 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
    if (idx === 2) return 'bg-orange-100 text-orange-700 border-orange-300 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-700/60'
    return 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700'
  }

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0 lg:overflow-hidden">
      {/* Row 1: Compact Portfolio Hero + 3 Crisp KPI Cards */}
      <div className="shrink-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left 5-Col Portfolio Summary Card */}
        <div className="lg:col-span-5 kpi-card-gradient rounded-2xl px-4 py-3 relative overflow-hidden flex flex-col justify-between gap-2.5">
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Total Portfolio
                </span>
                {stats.expiringCoinAccounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActionTab('expiring')}
                    className="px-2 py-0.5 rounded-full border border-rose-400/80 bg-transparent text-[10px] font-semibold text-rose-600 hover:bg-rose-50/70 dark:border-rose-400/60 dark:text-rose-300 dark:hover:bg-rose-950/40 transition-colors cursor-pointer tabular-nums-inter"
                  >
                    Exp &lt;7d: {formatNumber(stats.expiringCoinsTotal)} ({stats.expiringCoinAccounts.length})
                  </button>
                )}
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums-inter leading-tight mt-0.5">
                {formatNumber(stats.totalCombined)}{' '}
                <span className="text-xs font-semibold text-slate-400">coins</span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums-inter truncate mt-0.5">
                ≈ {formatVnd(stats.totalCombined)} · {accounts.length} accs · {phones.length} phones
              </p>
            </div>

            <div className="flex flex-col items-end gap-1 shrink-0 text-right tabular-nums-inter">
              <button
                type="button"
                onClick={() => setActiveTab('accounts')}
                className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white dark:bg-slate-900/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 transition-colors cursor-pointer"
              >
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mr-1.5">Unwithdrawn</span>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  {formatNumber(stats.totalCoins)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('accounts')}
                className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white dark:bg-slate-900/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 transition-colors cursor-pointer"
              >
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mr-1.5">
                  Withdrawn ({stats.withdrawnPct}%)
                </span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {formatNumber(stats.totalWithdrawn)}
                </span>
              </button>
            </div>
          </div>

          <div className="relative h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden flex">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${stats.withdrawnPct}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-[#FF6433] to-amber-400 transition-all duration-300"
              style={{ width: `${stats.unwithdrawnPct}%` }}
            />
          </div>
        </div>

        {/* Right 7-Col: 3 Compact Operational KPI Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Card 1: Voucher Status */}
          <div className="kpi-card-gradient rounded-2xl px-3.5 py-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Voucher Status
                </span>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums-inter mt-0.5 leading-tight">
                  {stats.voucherUsedCount} / {accounts.length}
                </p>
              </div>
              <span className="w-9 h-9 rounded-xl border bg-rose-100/80 border-rose-300/60 text-rose-600 dark:bg-rose-950/60 dark:border-rose-700/60 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" strokeWidth={2.2} />
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${stats.voucherUsedPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] tabular-nums-inter">
                <span className="text-[#EE4D2D] dark:text-[#FF8566] font-semibold">
                  {stats.unusedVoucherAccounts.length} not used
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('vouchers')}
                  className="font-semibold text-[#EE4D2D] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  Vouchers <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Card 2: Monthly Limit */}
          <div className="kpi-card-gradient rounded-2xl px-3.5 py-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Monthly Limit
                  </span>
                  <span className="px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums-inter">
                    {currentMonthKey}
                  </span>
                </div>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums-inter mt-0.5 leading-tight">
                  {stats.monthlyLimitAccounts.length} / {accounts.length}
                </p>
              </div>
              <span className="w-9 h-9 rounded-xl border bg-amber-100/80 border-amber-300/60 text-amber-600 dark:bg-amber-950/60 dark:border-amber-700/60 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Gauge className="w-5 h-5" strokeWidth={2.2} />
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${stats.monthlyLimitPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 font-medium">Resets next mo</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('accounts')}
                  className="font-semibold text-[#EE4D2D] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  Accounts <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Card 3: Saved Products */}
          <div className="kpi-card-gradient rounded-2xl px-3.5 py-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Saved Products
                </span>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums-inter mt-0.5 leading-tight">
                  {stats.pendingProductsCount}{' '}
                  <span className="text-xs font-semibold text-slate-400">pending</span>
                </p>
              </div>
              <span className="w-9 h-9 rounded-xl border bg-indigo-100/80 border-indigo-300/60 text-indigo-600 dark:bg-indigo-950/60 dark:border-indigo-700/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" strokeWidth={2.2} />
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums-inter">
                <span>{savedProducts.length} items</span>
                <span>·</span>
                <span>{customerGroups.length} customers</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                  Links &amp; QR
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="font-semibold text-[#EE4D2D] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  Products <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Equal-Height Analytics Row (7-Col Bar Chart + 5-Col Action Center) */}
      <div className="lg:flex-[1.15] lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-7 min-h-0">
          <CoinChart />
        </div>

        <div className="lg:col-span-5 card-surface rounded-2xl p-3.5 sm:p-4 flex flex-col min-h-0 overflow-hidden gap-2.5">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Action Center
              </h3>
              {stats.urgentTotal > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 text-[11px] font-semibold tabular-nums-inter">
                  {stats.urgentTotal} alerts
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('accounts')}
              className="text-xs font-semibold text-[#EE4D2D] hover:underline cursor-pointer"
            >
              Accounts &amp; Coins →
            </button>
          </div>

          {/* 3 Clean Segmented Tabs */}
          <div className="grid grid-cols-3 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 gap-1 shrink-0 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setActionTab('vouchers')}
              className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer truncate tabular-nums-inter ${
                actionTab === 'vouchers'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Vouchers ({stats.unusedVoucherAccounts.length})
            </button>
            <button
              type="button"
              onClick={() => setActionTab('expiring')}
              className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer truncate tabular-nums-inter ${
                actionTab === 'expiring'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Expiring ({stats.expiringCoinAccounts.length})
            </button>
            <button
              type="button"
              onClick={() => setActionTab('limit')}
              className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer truncate tabular-nums-inter ${
                actionTab === 'limit'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Limit ({stats.monthlyLimitAccounts.length})
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
            {actionTab === 'vouchers' &&
              (stats.unusedVoucherAccounts.length > 0 ? (
                stats.unusedVoucherAccounts.slice(0, 8).map((acc) => {
                  const mono = getAccountMonogram(acc.name)
                  return (
                    <div
                      key={acc.id}
                      className="px-2.5 py-2 rounded-xl hover:bg-slate-50/90 dark:hover:bg-slate-800/50 flex items-center justify-between gap-2.5 text-xs transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDrawerAccountId(acc.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span
                          className={`w-7 h-7 rounded-lg ${mono.colorClass} text-[10px] font-extrabold flex items-center justify-center shrink-0`}
                        >
                          {mono.text}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate hover:text-[#EE4D2D]">
                            {maskAccountName(acc.name, privacyMode)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums-inter truncate">
                            {acc.deviceName || 'Unassigned Phone'} · Last:{' '}
                            {formatTimeSince(acc.lastVoucherUsedAt)}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void markAccountVoucherUsed(acc.id)}
                        className="px-2.5 h-7.5 rounded-lg border border-green-500 bg-transparent text-green-600 hover:bg-green-50/70 hover:border-green-600 dark:border-green-400 dark:text-green-400 dark:hover:bg-green-950/30 font-semibold shrink-0 inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Check className="w-3 h-3" />
                        Mark Used
                      </button>
                    </div>
                  )
                })
              ) : (
                <div className="h-full flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400">
                  <Check className="w-7 h-7 text-emerald-500 mb-1.5" />
                  All accounts have been marked as voucher used.
                </div>
              ))}

            {actionTab === 'expiring' &&
              (stats.expiringCoinAccounts.length > 0 ? (
                stats.expiringCoinAccounts.map((acc) => {
                  const mono = getAccountMonogram(acc.name)
                  return (
                    <div
                      key={acc.id}
                      className="px-2.5 py-2 rounded-xl hover:bg-slate-50/90 dark:hover:bg-slate-800/50 flex items-center justify-between gap-2.5 text-xs transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg ${mono.colorClass} text-[10px] font-extrabold flex items-center justify-center shrink-0`}
                        >
                          {mono.text}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate">
                            {maskAccountName(acc.name, privacyMode)}
                          </p>
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold tabular-nums-inter truncate">
                            {formatNumber(acc.withdrawnCoins ?? 0)} withdrawn · Exp{' '}
                            {formatShortDate(acc.withdrawnExpiringDate)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedDrawerAccountId(acc.id)}
                        className="px-2.5 h-7.5 rounded-lg border border-indigo-600/80 bg-transparent text-indigo-700 hover:bg-indigo-50/70 dark:border-indigo-400/75 dark:text-indigo-300 dark:hover:bg-indigo-950/30 font-semibold shrink-0 cursor-pointer transition-colors"
                      >
                        Details
                      </button>
                    </div>
                  )
                })
              ) : (
                <div className="h-full flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400">
                  <Check className="w-7 h-7 text-emerald-500 mb-1.5" />
                  No withdrawn coins expiring within 7 days.
                </div>
              ))}

            {actionTab === 'limit' &&
              (stats.monthlyLimitAccounts.length > 0 ? (
                stats.monthlyLimitAccounts.map((acc) => {
                  const mono = getAccountMonogram(acc.name)
                  return (
                    <div
                      key={acc.id}
                      className="px-2.5 py-2 rounded-xl hover:bg-slate-50/90 dark:hover:bg-slate-800/50 flex items-center justify-between gap-2.5 text-xs transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDrawerAccountId(acc.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span
                          className={`w-7 h-7 rounded-lg ${mono.colorClass} text-[10px] font-extrabold flex items-center justify-center shrink-0`}
                        >
                          {mono.text}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate hover:text-[#EE4D2D]">
                            {maskAccountName(acc.name, privacyMode)}
                          </p>
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium tabular-nums-inter truncate">
                            Reached for {currentMonthKey} · Resets next mo
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void setAccountMonthlyLimitReached(acc.id, false)}
                        className="px-2.5 h-7.5 rounded-lg border border-rose-500 bg-transparent text-rose-600 hover:bg-rose-50/70 dark:border-rose-400 dark:text-rose-400 dark:hover:bg-rose-950/30 font-semibold shrink-0 inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Clear
                      </button>
                    </div>
                  )
                })
              ) : (
                <div className="h-full flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400">
                  <Check className="w-7 h-7 text-emerald-500 mb-1.5" />
                  No accounts have reached the {currentMonthKey} coin limit.
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Row 3: Phone Fleet Breakdown (7 cols) + Top 5 Accounts Leaderboard (5 cols) */}
      <div className="lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Phone Fleet Overview */}
        <div className="lg:col-span-7 card-surface rounded-2xl overflow-hidden flex flex-col min-h-0">
          <div className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#EE4D2D]" />
              Phone Fleet
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums-inter">
                {phones.length} phones
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('phones')}
              className="text-xs font-semibold text-[#EE4D2D] hover:underline cursor-pointer"
            >
              Manage phones →
            </button>
          </div>

          {phoneFleet.unassigned.count > 0 && (
            <div className="shrink-0 px-4 sm:px-5 py-1.5 bg-amber-50/60 dark:bg-amber-950/20 border-b border-amber-200/60 dark:border-amber-800/40 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-700 dark:text-slate-300 tabular-nums-inter">
                <strong className="text-amber-700 dark:text-amber-400">
                  Unassigned Pool:
                </strong>{' '}
                {phoneFleet.unassigned.count} accounts ·{' '}
                {formatNumber(phoneFleet.unassigned.coins)} unwithdrawn ·{' '}
                {formatNumber(phoneFleet.unassigned.withdrawn)} withdrawn
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('phones')}
                className="font-semibold text-[#EE4D2D] hover:underline cursor-pointer"
              >
                Assign in Phones →
              </button>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-800/95 backdrop-blur-xs border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2">Phone</th>
                  <th className="px-3 py-2 text-center">Accounts</th>
                  <th className="px-3 py-2 text-right">Unwithdrawn</th>
                  <th className="px-3 py-2 text-right">Withdrawn</th>
                  <th className="hidden sm:table-cell px-4 py-2 text-right">Withdrawn %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                {phoneFleet.devices.map((dev) => {
                  const total = dev.coins + dev.withdrawn
                  const pct = total > 0 ? Math.round((dev.withdrawn / total) * 100) : 0
                  return (
                    <tr
                      key={dev.id}
                      onClick={() => setActiveTab('phones')}
                      className="hover:bg-[#FAFAF9] dark:hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {dev.thumb ? (
                            <img
                              src={dev.thumb}
                              alt={dev.name}
                              className="w-7 h-7 object-contain shrink-0 mix-blend-multiply dark:mix-blend-normal"
                            />
                          ) : (
                            <Smartphone className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {dev.name}
                            </p>
                            {dev.model && (
                              <p className="text-[10px] text-slate-400 truncate">{dev.model}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center text-xs text-slate-600 dark:text-slate-300 tabular-nums-inter font-semibold">
                        {dev.count}
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums-inter">
                        {formatNumber(dev.coins)}
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
                        {formatNumber(dev.withdrawn)}
                      </td>
                      <td className="hidden sm:table-cell px-4 py-2 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <div className="w-14 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums-inter w-8 text-right">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top 5 Accounts Leaderboard */}
        <div className="lg:col-span-5 card-surface rounded-2xl overflow-hidden flex flex-col min-h-0">
          <div className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              Top 5 Accounts by Coins
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('accounts')}
              className="text-xs font-semibold text-[#EE4D2D] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-800/95 backdrop-blur-xs border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="pl-4 pr-2 py-2 w-10">#</th>
                  <th className="px-2 py-2">Account</th>
                  <th className="px-3 py-2 text-right">Unwithdrawn</th>
                  <th className="px-4 py-2 text-right">Withdrawn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                {topAccounts.map((acc, idx) => {
                  const mono = getAccountMonogram(acc.name)
                  const total = acc.coinBalance + (acc.withdrawnCoins ?? 0)
                  const sharePct = Math.max(8, Math.round((total / maxTopTotal) * 100))
                  return (
                    <tr
                      key={acc.id}
                      onClick={() => setSelectedDrawerAccountId(acc.id)}
                      className="hover:bg-[#FAFAF9] dark:hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="pl-4 pr-2 py-2">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-lg border text-[11px] font-extrabold tabular-nums-inter ${rankBadgeClass(idx)}`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg ${mono.colorClass} text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums-inter`}
                          >
                            {mono.text}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {maskAccountName(acc.name, privacyMode)}
                            </p>
                            <div className="mt-1 h-1 w-full max-w-[110px] rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#FF6433] to-emerald-500"
                                style={{ width: `${sharePct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums-inter">
                        {formatNumber(acc.coinBalance)}
                      </td>
                      <td className="px-4 py-2 text-right text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums-inter">
                        {formatNumber(acc.withdrawnCoins ?? 0)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
